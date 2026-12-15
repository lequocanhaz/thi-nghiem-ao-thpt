// Fast path for one lesson or a small set of edited lessons.
// The exhaustive, opt-in suite is still scripts/check.mjs.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {transform} from 'esbuild';
import {changes,isTooling,labIndex,root,selectLabs} from './lab-scope.mjs';

process.chdir(root);
const args=process.argv.slice(2);
const ids=args.filter(value=>value!=='--list');
const diff=changes(process.env,root,ids);
const index=await labIndex();
const selected=selectLabs(index,diff);
const tasks=new Map();
for(const id of selected){
  for(const file of index.labs.get(id).tests){
    if(!tasks.has(file))tasks.set(file,[]);
    tasks.get(file).push(id);
  }
}
if(diff.files.some(isTooling))
  tasks.set('checks/lab-scope.mjs',[]);

console.log('Labs:',selected.join(', ')||'none (shared files only)');
console.log('Dedicated tests:',[...tasks.keys()].join(', ')||'none');
if(args.includes('--list'))process.exit(0);

async function checkLab(id){
  const {entry,css,view,mount,files,tests}=index.labs.get(id);
  const load=file=>import(pathToFileURL(resolve(root,file)).href);
  assert.ok(view,id+' missing 3D entry');
  for(const file of [css,...files])assert.ok(existsSync(file),id+' missing '+file);
  const [module,scene,session]=await Promise.all([load(entry),load(view),load('dist/l3/practice-session.js')]);
  const lab=module.practice??module[id+'Practice'];
  assert.equal(lab?.id,id);
  assert.equal(typeof scene[mount],'function',id+' 3D mount');
  for(const key of ['initial','validate','apply','measure','mount'])assert.equal(typeof lab[key],'function',id+' '+key);
  assert.ok(lab.columns.length>=2 && lab.columns.every(c=>c.key&&c.label?.[0]&&c.label?.[1]),id+' bilingual readings');
  const trial=session.createPracticeSession(lab);
  const state=trial.runs[0].state;
  assert.ok(lab.validate(structuredClone(state)),id+' invalid initial state');
  const values=lab.measure(structuredClone(state));
  if(values!=null)assert.ok(session.validValues(lab,values),id+' invalid measurement');
  const restored=session.parsePracticeSession(session.serializePracticeSession(trial),lab);
  assert.equal(restored.labId,id);
  assert.ok(lab.validate(restored.runs[0].state),id+' invalid saved state');
  console.log('PASS #lab/'+id,'model, 3D entry, CSS, initial data and notebook'+
    (tests.length?'':' (no separate physics suite)'));
}

// No catalogue-wide DOM renders. Validate just the modified assets, including
// shared code and thumbnails, even in a commit that also contains a lab.
async function checkFile(file){
  if(!existsSync(file))return;
  if(/\.(?:m?js|css)$/.test(file)){
    const result=await transform(readFileSync(file,'utf8'),{
      sourcefile:file,loader:file.endsWith('.css')?'css':'js',target:'esnext'
    });
    for(const warning of result.warnings)console.warn(file,warning.text);
  }
  if(/^dist\/previews\/.+\.webp$/.test(file)){
    const buf=readFileSync(file);
    assert.equal(buf.toString('ascii',0,4),'RIFF',file);
    assert.equal(buf.toString('ascii',8,12),'WEBP',file);
    const type=buf.toString('ascii',12,16);
    const size=type==='VP8 '?[buf.readUInt16LE(26)&16383,buf.readUInt16LE(28)&16383]:
      type==='VP8X'?[1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)]:
      type==='VP8L'?[1+(buf.readUInt32LE(21)&16383),1+((buf.readUInt32LE(21)>>>14)&16383)]:[];
    assert.deepEqual(size,[640,400],file);
  }
}
function runTest([file,targets]){
  return new Promise((ok,fail)=>{
    // Pass only validated IDs as separate arguments. Never evaluate a
    // filename, PR title or commit message through a shell.
    const child=spawn(process.execPath,[file,...targets],{cwd:root,stdio:'inherit'});
    child.once('error',fail);
    child.once('close',(code,signal)=>code===0?ok():fail(Error(file+' failed: '+(signal||code))));
  });
}
await Promise.all(diff.files.map(checkFile));
await Promise.all(selected.map(checkLab));
const queue=[...tasks];
async function worker(){
  while(queue.length)await runTest(queue.shift());
}
await Promise.all(Array.from({length:Math.min(queue.length,3)},worker));
console.log('PASS scoped check · '+selected.length+' lab(s), '+tasks.size+' test file(s)');
