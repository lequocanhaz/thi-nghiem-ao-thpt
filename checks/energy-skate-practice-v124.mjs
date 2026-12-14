import assert from 'node:assert/strict';
import {energyPractice as lab} from '../dist/l3/energy-skate-practice.js';
import {energyPractice as tower} from '../dist/l3/mechanical-events-practice.js';
import {skateAt} from '../dist/l3/energy-sample.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function act(s,action,model=lab){
  const original=structuredClone(s);
  const {state}=model.apply(s,action);
  assert.deepEqual(original,s);
  assert.ok(state&&model.validate(state));
  return state;
}
const start=lab.initial();
assert.equal(lab.measure(start),null);
for(const progress of [null,-.2,'1',NaN,1.01,Infinity]){
  assert.equal(lab.apply(start,{type:'seek',progress}).state,undefined);
  assert.equal(lab.validate({...start,progress}),false);
}
const session=createPracticeSession(lab), run=session.runs[0];
const record=(state,values)=>run.readings.push({state,values,recordedAt:'2026-01-01T00:00:00.000Z'});
let old=tower.initial();
for(const action of [{type:'fit',part:'mass'},{type:'fit',part:'latch'},{type:'mount',key:'gateM'},
  {type:'start'},{type:'finish',elapsedS:Math.sqrt(12/9.81)}])old=act(old,action,tower);
record(old,tower.measure(old));
run.state=old;
const parse=doc=>parsePracticeSession(serializePracticeSession(doc),lab);
assert.deepEqual(parse(session),session);
const restored=lab.restoreState(old);
assert.deepEqual(restored.previousDrop,old);
assert.equal(lab.measure(restored),null);
for(const progress of [0,.25,.5,.75,1,.5]){
  const state=act(restored,{type:'seek',progress});
  const reading=lab.measure(state);
  assert.ok(lab.validateReading(state,reading));
  const fraction=Math.sin(progress*Math.PI);
  assert.ok(Math.abs(reading.kineticJ-1962*fraction)<=.000501);
  assert.ok(Math.abs(reading.potentialJ-1962*(1-fraction))<=.000501);
  assert.equal(reading.totalJ,1962);
  assert.equal(lab.validateReading(state,{...reading,timeS:reading.timeS+.001}),false);
  record(state,reading);
  run.state=state;
}
assert.deepEqual(parse(session),session);
assert.equal(exportPracticeCSV(session,lab).split('\r\n').length,8);
const forged=structuredClone(session);
forged.runs[0].readings[2].state.progress=.75;
assert.throws(()=>parse(forged),/Reading/);
assert.deepEqual(run.readings[3],run.readings.at(-1));
const motion=act(run.state,{type:'start'});
assert.equal(lab.measure(motion),null);
assert.equal(lab.apply(motion,{type:'setting',key:'massKg',value:1}).state,undefined);
assert.equal(lab.apply(motion,{type:'finish',elapsedS:1}).state,undefined);
const paused=act(motion,{type:'pause',progress:.73});
assert.equal(lab.measure(paused).timeS,Number(skateAt(motion.settings,.73).timeS.toFixed(3)));
const end=act(act(paused,{type:'start'}),{type:'finish',elapsedS:skateAt(motion.settings,1).timeS});
assert.equal(end.progress,1);
assert.equal(act(end,{type:'start'}).progress,0);
const midReplay=act(end,{type:'pause',progress:.5});
assert.equal(lab.measure(midReplay).kineticJ,1962);
assert.equal(lab.measure(midReplay).heightM,0);
assert.equal(lab.apply(start,{type:'pause',progress:.5}).state,undefined);
for(const [key,value] of [['massKg',101],['releaseM',.11],['x',3]]){
  assert.equal(lab.apply(end,{type:'setting',key,value}).state,undefined);
}
assert.equal(lab.measure(act(end,{type:'setting',key:'releaseM',value:10})),null);
console.log('PASS v124 five marks, pause and restart, settings, old measurements, forged data, JSON and CSV.');
