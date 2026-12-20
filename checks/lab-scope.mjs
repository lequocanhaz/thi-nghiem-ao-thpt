// Test selection using metadata and a disposable Git history, without
// rendering a catalogue or running the unrelated labs used as examples.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {changes,labIndex,selectLabs} from '../scripts/lab-scope.mjs';

const index=await labIndex();
const select=(files,requested=[],lines=[])=>selectLabs(index,{files,requested,lines});
assert.deepEqual(select(['CODEX_HANDOFF.md']),[]);
assert.deepEqual(select(['dist/l3/travel-three.js','dist/l3/travel-lab-practice.css',
  'dist/l3/practice-runner.js','checks/browser-travel-v153.py','dist/previews/v153/wave.webp'],
  [],[{file:'dist/app.js',line:"  gas:'ideal-gas',wave:'travel-lab',"}]),['wave']);
assert.deepEqual(select(['dist/l3/ohm-practice.js','dist/l3/travel-model.js']),['ohm','wave']);
assert.deepEqual(select(['dist/audio/vi/wave.mp3']),['wave']);
assert.deepEqual(select(['dist/l3/charles-three.js']),['isobaric']);
assert.deepEqual(select(['dist/l3/vaporization-model.js']),['vaporization']);
for(const id of ['laser_time','spectrometer','rutherford','surface_tension','reynolds']){
  const file='checks/'+id.replaceAll('_','-')+'-v194.mjs';
  assert.deepEqual(select([file]),[id]);
  assert.ok(index.labs.get(id).tests.includes(file));
}
assert.deepEqual(select(['dist/l3/rail-model.js'],['acceleration']),['acceleration']);
assert.deepEqual(select(['dist/l3/heat-lab-model.js'],['calorimetry']),['calorimetry']);
assert.deepEqual(select(['checks/heat-lab-v149.mjs'],['phasechange']),['phasechange']);
assert.throws(()=>select(['checks/rail-practice-v135.mjs']),/matching lab ID/);
assert.throws(()=>select(['dist/l3/rail-model.js'],['wave']),/matching lab ID/);
assert.throws(()=>select(['dist/l3/unmapped.js']),/matching lab ID/);
assert.throws(()=>select([],['__proto__']),/Unknown lab/);
assert.throws(()=>select([],[' , ']),/at least one/);
assert.throws(()=>changes({GITHUB_ACTIONS:'true'}),/CHECK_BASE/);
assert.throws(()=>changes({CHECK_BASE:'--stat'}),/Invalid comparison/);
assert.throws(()=>changes({CHECK_LABS:' , '}),/at least one/);
assert.deepEqual(selectLabs(index,changes({CHECK_LABS:'wave,ohm wave'})),['ohm','wave']);
assert.deepEqual(select([],[],[
  {file:'dist/extended-catalog.js',line:"  l('uniform',"},
  {file:'dist/discovery-catalog.js',line:"lab('freefall',"},
  {file:'dist/expansion-catalog.js',line:" add('vector_sum',"},
  {file:'dist/experiments.js',line:" {id:'wave',"},
  {file:'dist/lessons/batch-01.js',line:"ohm|Bài giảng"}
]),['freefall','ohm','uniform','vector_sum','wave']);
assert.ok(index.labs.get('wave').tests.includes('checks/travel-model-v153.mjs'));
assert.ok(!index.labs.get('wave').tests.some(file=>file.includes('wave-plate')));

const cwd=mkdtempSync(join(tmpdir(),'quanh-scope-'));
try{
  const git=(...args)=>execFileSync('git',['-c','user.name=Fixture',
    '-c','user.email=test@example.invalid','-c','commit.gpgsign=false',
    '-c','core.autocrlf=false',...args],{cwd,encoding:'utf8'}).trim();
  const put=(file,value='')=>writeFileSync(join(cwd,file),value);
  git('init','-q');
  git('config','core.autocrlf','false');
  mkdirSync(join(cwd,'dist','l3'),{recursive:true});
  put('dist/expansion-catalog.js',"add('wave', 1)\n");
  git('add','.');
  git('commit','-qm','base');
  const base=git('rev-parse','HEAD');
  put('dist/expansion-catalog.js',"add('wave', 2)\n");
  put('dist/l3/rail-model.js');
  git('add','dist/l3/rail-model.js');
  put('dist/l3/ohm-practice.js');
  const local=changes({},cwd);
  assert.equal(local.files.length,3);
  assert.deepEqual(selectLabs(index,{...local,requested:['uniform']}),['ohm','uniform','wave']);
  const explicit=changes({},cwd,['wave']);
  assert.equal(explicit.files.length,3);
  assert.deepEqual(selectLabs(index,explicit),['wave']);
  git('add','.');
  git('commit','-qm','mixed change','-m','Labs: uniform');
  assert.deepEqual(selectLabs(index,changes({},cwd)),['ohm','uniform','wave']);
  put('dist/l3/charles-three.js');
  git('add','.');
  git('commit','-qm','one more lab');
  assert.deepEqual(selectLabs(index,changes({},cwd)),['isobaric']);
  assert.deepEqual(selectLabs(index,changes({CHECK_BASE:base},cwd)),['isobaric','ohm','uniform','wave']);
}finally{
  rmSync(cwd,{recursive:true,force:true});
}
console.log('PASS lab selection, shared files, working tree, commit ranges and explicit IDs');
