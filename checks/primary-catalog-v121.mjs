import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {experiments} from '../dist/experiments.js?v=59';

// Exercise the actual lazy import tables without booting a browser or creating
// an alternate inventory. Resolve each relative module from the owning file.
async function imports(file,select,exports){
  const url=new URL(file,import.meta.url);
  const source=select(readFileSync(url,'utf8')).replace(/import\('(.+?)'\)/g,
    (_,path)=>'import('+JSON.stringify(new URL(path,url).href)+')');
  const module=source+'\nexport {'+exports+'};';
  return import('data:text/javascript;base64,'+Buffer.from(module).toString('base64'));
}
const {practiceLoaders,practiceStyles}=await imports('../dist/app.js',text=>
  text.slice(text.indexOf('const practiceLoaders ='),text.indexOf('const directEntryLabel =')),'practiceLoaders,practiceStyles');
const {models}=await imports('../dist/l3/practice-view.js',text=>
  text.slice(0,text.indexOf('export function mountPracticeView')),'models');
const catalog=experiments.map(e=>e.id).sort();
assert.equal(catalog.length,300);
assert.deepEqual(Object.keys(practiceLoaders).sort(),[...catalog,'vaporization'].sort());
const {vaporizationPractice}=await practiceLoaders.vaporization();
assert.equal(vaporizationPractice.id,'vaporization');
assert.equal(typeof vaporizationPractice.mount,'function');
assert.equal(typeof (await import('../dist/l3/heat-lab-three.js')).build,'function');
assert.deepEqual(Object.keys(models).sort(),catalog);
for(const id of catalog){
  const module=await practiceLoaders[id]();
  const m=module.practice??module[id+'Practice'];
  assert.equal(m?.id,id);
  const initial=m.initial();
  assert.equal(m.validate(structuredClone(initial)),true,id+' initial configuration');
  assert.ok(Array.isArray(m.columns)&&m.columns.length>=2,id+' measurement columns');
  assert.ok(m.columns.every(c=>c.key&&c.label?.[0]&&c.label?.[1]),id+' bilingual columns');
  for(const name of ['mount','apply','measure'])assert.equal(typeof m[name],'function',id+' '+name);
  const spec=models[id];
  const renderer=await spec.load();
  assert.equal(typeof renderer[spec.exportName??'mountBench3D'],'function',id+' 3D mount');
  assert.ok(existsSync(new URL('../dist/l3/'+(practiceStyles[id]||id)+'-practice.css',import.meta.url)),id+' apparatus style');
}
console.log('PASS 300 original IDs match all primary models, bilingual columns, valid initial states, styles and WebGL entry points.');
