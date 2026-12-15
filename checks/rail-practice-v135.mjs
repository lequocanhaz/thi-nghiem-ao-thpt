import assert from 'node:assert/strict';
import {reading} from '../dist/l3/rail-model.js';
import {uniformPractice,accelerationPractice,uniformInstantPractice,accelerationInstantPractice} from '../dist/l3/rail-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';
const requested=process.argv.slice(2);
const pairs=[[uniformPractice,uniformInstantPractice],[accelerationPractice,accelerationInstantPractice]]
  .filter(([p])=>!requested.length||requested.includes(p.id));
assert.ok(pairs.length,'Expected uniform or acceleration');
for(const pair of pairs){
 const [average,instant]=pair;
 assert.equal(average.id,instant.id);
 assert.equal(average.sessionKey,'quanh-practice-'+average.id+'-rail-mean-v1');
 assert.equal(instant.sessionKey,'quanh-practice-'+instant.id+'-rail-instant-v1');
 for(const p of pair){
  const isInstant=p===instant;
  const other=isInstant?average:instant;
  const session=createPracticeSession(p),run=session.runs[0];
  const attempt=(type,other={})=>p.apply(run.state,{type,...other}).state;
  const act=(type,other={})=>{
    const state=attempt(type,other);
    assert.ok(state&&p.validate(state),type);
    run.state=state;
  };
  const reject=(type,other)=>assert.equal(attempt(type,other),undefined,type);
  assert.ok(p.validate(run.state));
  assert.equal(p.measure(run.state),null);
  assert.notEqual(p.sessionKey,'quanh-practice-'+p.id+'-v1');
  reject('release');reject('place',{part:'rail'});
  for(const part of ['stand','rail','a','b','timer'])act('place',{part});
  reject('remove',{part:'rail'});
  reject('place',{part:'wa',socket:2});
  act('place',{part:'wa',socket:1});
  act('place',{part:'wb',socket:2});
  reject('release');reject('finish');
  reject('caliper',{gap:32.1});reject('caliper',{gap:31.9});
  if(isInstant){
    reject('place',{part:'ball'});
    act('caliper',{gap:32});
  }else{
    reject('caliper',{gap:32});
    act('place',{part:'ball'});
    assert.ok(!('diameter' in run.state));
  }
  act('adjust',{key:'b',value:10});reject('release');
  act('adjust',{key:'b',value:30});reject('release');
  act('adjust',{key:'b',value:75});
  act('release');assert.equal(p.measure(run.state),null);
  assert.equal(p.restoreState(run.state).phase,'idle');
  reject('adjust',{key:'a',value:19});reject('remove',{part:'a'});
  act('finish');
  const values=p.measure(run.state);
  assert.equal(run.state.mode,isInstant?'instant':'average');
  assert.deepEqual(Object.keys(values).sort(),p.columns.map(c=>c.key).sort());
  assert.equal(other.measure(run.state),null);
  assert.equal(other.validate(run.state),false);
  assert.equal(values.angleDeg,p.id==='uniform'?0:10);
  if(isInstant){
    assert.equal(values.diameterMm,32);
    assert.ok(Math.abs(values.speedAMs-.032/values.blockAS)<1e-7);
    assert.ok(Math.abs(values.speedBMs-.032/values.blockBS)<1e-7);
    assert.ok(!('meanMs' in values)&&!('timeS' in values));
  }else{
    assert.equal(values.distanceM,.5);
    assert.ok(Math.abs(values.meanMs-.5/values.timeS)<1e-7);
    assert.ok(!('diameterMm' in values)&&!('blockAS' in values)&&!('speedAMs' in values));
  }
  run.readings.push({recordedAt:new Date().toISOString(),state:structuredClone(run.state),values});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),p),session);
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),other));
  const csv=exportPracticeCSV(session,p);
  assert.match(csv,isInstant?/diameterMm \(mm\).*blockAS \(s\).*speedAMs \(m\/s\)/:/meanMs \(m\/s\)/);
  assert.doesNotMatch(csv,isInstant?/meanMs|timeS|distanceM/:/diameterMm|blockAS|speedBMs/);
  const corrupt=structuredClone(session);
  corrupt.runs[0].readings[0].values[isInstant?'speedBMs':'meanMs']=9;
  assert.throws(()=>parsePracticeSession(JSON.stringify(corrupt),p));
  act('adjust',{key:'a',value:20});assert.equal(p.measure(run.state),null);
  act('remove',{part:'a'});assert.ok(!run.state.built.wa);reject('release');
  act('assemble');assert.equal(run.state.a,20);act('adjust',{key:'a',value:25});
  if(isInstant){reject('release');act('caliper',{gap:32})}
  act('release');act('finish');
  assert.deepEqual(p.measure(run.state),values);
  act('clear');assert.deepEqual(run.state,p.initial());
  // An archived v135 reading retains its original precision and notes
  // when projected into either notebook. Corrupt discarded fields also fail.
  const legacy=structuredClone(session);
  const original=legacy.runs[0];
  original.notes.prediction='Test data';
  for(const state of [original.state,original.readings[0].state]){
    delete state.mode;
    state.diameter=state.built.ball?32:null;
  }
  original.readings[0].values=reading(original.readings[0].state);
  const restored=parsePracticeSession(serializePracticeSession(legacy),p).runs[0];
  assert.deepEqual(restored.readings[0],run.readings[0]);
  assert.deepEqual(restored.state,p.initial());
  assert.equal(restored.notes.prediction,'Test data');
  original.readings[0].values[isInstant?'meanMs':'speedBMs']=10;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(legacy),p));
 }
}
console.log('PASS rail v136:',pairs.length*2,'practices, assembly, separate gate timers and notebooks, cross-mode guards, v135 imports, repeats, CSV.');
