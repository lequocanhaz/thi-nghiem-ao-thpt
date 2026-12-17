// Mirror the Pages KaTeX copy step in a local checkout. No network or postinstall scripts.
import {copyFileSync,readFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=resolve(root,'node_modules/katex'),target=resolve(root,'dist/vendor/katex');
const pkg=name=>JSON.parse(readFileSync(resolve(name,'package.json'),'utf8'));
assert.equal(pkg(source).version,pkg(root).devDependencies.katex);
assert.equal(pkg(source).license,'MIT');
mkdirSync(resolve(target,'fonts'),{recursive:true});
const files=['katex.min.js','katex.min.css',...readdirSync(resolve(source,'dist/fonts'))
  .filter(f=>/^KaTeX_[\w-]+\.(?:woff2?|ttf)$/.test(f)).map(f=>'fonts/'+f)];
for(const f of files)copyFileSync(resolve(source,'dist',f),resolve(target,f));
console.log('Prepared local KaTeX',pkg(source).version,files.length,'assets');
