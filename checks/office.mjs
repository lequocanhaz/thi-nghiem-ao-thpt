import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {transform} from 'esbuild';
import {secureHTML,policyForHTML} from '../scripts/harden-published-pages.mjs';

const base=new URL('../dist/office/',import.meta.url);
const read=f=>readFileSync(new URL(f,base),'utf8');
const html=read('index.html'),policy=policyForHTML(html);
assert.equal(secureHTML(html),html);
for(const clause of ["connect-src 'self'","script-src 'self'","frame-src 'none'","object-src 'none'","worker-src 'self'"]){
  assert(policy.split('; ').includes(clause));
}
assert(!/unsafe-eval|https:/.test(policy));
assert(read('../index.html').includes('<a href="office/">Quanh Office</a>'));
assert(!/<(?:script|link)\b[^>]+office\//.test(read('../index.html')));
const sw=read('sw.js');
for(const f of readdirSync(fileURLToPath(base))){
  if(!/\.(js|css)$/.test(f))continue;
  const source=read(f);
  await transform(source,{loader:f.endsWith('.js')?'js':'css',target:'esnext'});
  if(f!=='sw.js')assert(sw.includes("'"+f+"'"),'Uncached asset '+f);
  for(const [,url] of source.matchAll(/(?:from\s*|import\s*\()\s*'([^']+)'/g)){
    assert(url.startsWith('./')&&existsSync(new URL(url,base)),url);
  }
}
const notes=read('THIRD_PARTY_NOTICES.txt');
assert(notes.includes('MIT License')&&notes.includes('SIL OPEN FONT LICENSE'));
for(const f of ['katex.min.js','katex.min.css']){
  const vendor=new URL('../vendor/katex/'+f,base);
  assert(existsSync(vendor),'Run npm run office:prepare');
  assert(readFileSync(vendor).equals(readFileSync(new URL('../../node_modules/katex/dist/'+f,base))));
}
console.log('PASS Office policy, module packaging, offline assets and notices');
