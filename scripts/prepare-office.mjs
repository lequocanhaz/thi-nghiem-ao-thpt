// Use the same offline assets in local checkouts and Pages. No postinstall scripts.
import {copyFileSync,readFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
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

const pdf=resolve(root,'node_modules/pdfjs-dist'),out=resolve(root,'dist/vendor/pdfjs');
assert.equal(pkg(pdf).version,pkg(root).devDependencies['pdfjs-dist']);
assert.equal(pkg(pdf).license,'Apache-2.0');
// No PDF scripting, external URLs, native binaries, source maps or WebAssembly.
const assets=['LICENSE','build/pdf.min.mjs','build/pdf.worker.min.mjs',
 ...['standard_fonts','cmaps','wasm'].flatMap(dir=>readdirSync(resolve(pdf,dir)).sort()
  .filter(name=>/^(?:[\w-]+\.(?:bcmap|ttf|pfb)|LICENSE(?:_(?:FOXIT|LIBERATION|(?:PDFJS_)?(?:OPENJPEG|JBIG2)))?|(?:openjpeg|jbig2)_nowasm_fallback\.js)$/.test(name))
  .map(name=>dir+'/'+name))];
for(const f of assets){
 const dest=resolve(out,f);
 mkdirSync(dirname(dest),{recursive:true});
 copyFileSync(resolve(pdf,f),dest);
}
writeFileSync(resolve(out,'offline.json'),JSON.stringify(assets));
console.log('Prepared local PDF.js',pkg(pdf).version,assets.length,'assets');
