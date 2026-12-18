import assert from 'node:assert/strict';
import {vaporizationPractice as lab,parts,hints,read} from '../dist/l3/vaporization-model.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';
import {experiments} from '../dist/practice-catalog.js';
import {collectionEntries} from '../dist/library-selection-v77.js';
import {matchesSearch,searchTerms} from '../dist/catalog-search.js';

const entries=collectionEntries(experiments);
// The v156 resonance tube and v168 spring bench both belong to this selection.
assert.equal(entries.length,73);
for(const id of ['closed_pipe','spring_period',lab.id])assert.ok(entries.some(e=>e.id===id),id);
assert.equal(new Set(experiments.map(e=>e.id)).size,301);
const card=entries.find(e=>e.id===lab.id);
for(const query of ['do nhiet hoa hoi rieng cua nuoc','hóa hơi','oát kế','vaporization','boiling water']){
  assert.ok(matchesSearch(card,searchTerms(query)),query);
}
const a=lab.initial();
const act=(s,type,other={})=>lab.apply(s,{type,...other}).state;
const at=(s,time)=>act(act(s,'start'),'pause',{time});
let ready=a;
assert.deepEqual(parts('vapor'),['vessel','heater','probe','tare','water','red','black','outRed','outBlack']);
for(const key of parts('vapor')){
  assert.equal(act(ready,'start'),undefined);
  assert.equal(act(ready,'part',{key:key==='red'?'black':'red'}),undefined);
  assert.equal(lab.canRecord(ready),false);
  assert.ok(hints('vapor',key).every(Boolean));
  ready=act(ready,'part',{key});
  assert.ok(lab.validate(ready));
}
assert.equal(read(ready).temp,80);
assert.ok(Math.abs(read(ready).boil-348.3333333333333)<1e-8);
const {boil}=read(ready);
for(const time of [boil/2,boil,boil+.1]){
  const s=at(ready,time);
  assert.ok(!lab.canRecord(s));
  assert.equal(read(s).remaining,200);
  assert.equal(lab.measure(s),null);
  if(time<=boil)assert.equal(read(s).energy,0);
}
assert.equal(read(at(ready,boil/2)).temp,90);
const first=at(ready,boil+120);
const second=at(first,boil+240);
assert.equal(lab.measure(first).remainingG,197.5);
assert.equal(lab.measure(second).remainingG,194.9);
assert.equal(lab.measure(second).energyJ,11520);
assert.equal(lab.measure(first).latentHeat,2304000);
assert.deepEqual(lab.measure(at(act(second,'reset'),boil+120)),lab.measure(first));
assert.ok(!lab.canRecord(lab.afterRecord(first)));
assert.ok(lab.canRecord(at(lab.afterRecord(first),boil+240)));
assert.deepEqual(act(first,'clear'),a);
assert.equal(act(first,'set',{key:'mass',value:140}),undefined);
assert.equal(act(ready,'set',{key:'power',value:61}),undefined);
assert.equal(act(ready,'set',{key:'mass',value:110}),undefined);
assert.equal(act(ready,'set',{key:'duration',value:0}),undefined);
for(const time of [Infinity,NaN,-1,boil+901])assert.equal(at(ready,time),undefined);
const session=createPracticeSession(lab);
const run=session.runs[0];
run.state=lab.afterRecord(second);
run.notes.prediction='Khối lượng giảm khi nước sôi.';
for(const state of [first,second])run.readings.push({state,values:lab.measure(state),recordedAt:'2026-12-16T00:00:00.000Z'});
const saved=parsePracticeSession(serializePracticeSession(session),lab);
assert.deepEqual(saved.runs[0].readings.map(x=>x.values),run.readings.map(x=>x.values));
assert.match(exportPracticeCSV(saved,lab),/2304000/);
assert.deepEqual(lab.columns.slice(0,2).map(c=>c.key),['timeS','remainingG']);
run.readings[0].values.remainingG=195;
assert.throws(()=>parsePracticeSession(serializePracticeSession(session),lab),/Reading/);
let count=0;
for(let mass=120;mass<=300;mass+=10)for(let power=12;power<=60;power++)for(let duration=120;duration<=900;duration+=60){
  const s={...ready,mass,power,duration};
  const done=act(act(s,'start'),'finish');
  const v=lab.measure(done);
  const fraction=power*duration/2260000;
  assert.equal(v.tempC,100);
  assert.equal(v.timeS,duration);
  assert.equal(v.energyJ,power*duration);
  assert.ok(Math.abs(v.remainingG-(mass-1000*fraction))<=.05000001);
  assert.equal(v.latentHeat,Math.round(power*duration/(v.initialG-v.remainingG)*1000+1e-7));
  assert.ok(v.remainingG>=96.1 && v.lossG>0);
  assert.equal(Math.round(10*(v.remainingG+v.lossG)),10*mass);
  count++;
}
console.log('PASS v150 · water vaporization · warm-up excluded, tare, invalid assembly, precision, repeats, CSV, notebook, graph and '+count+' settings');
