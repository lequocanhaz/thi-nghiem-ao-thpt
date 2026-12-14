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
const T=skateAt(motion.settings,1).timeS;
const outbound=act(paused,{type:'start'});
assert.equal(lab.apply(outbound,{type:'finish',elapsedS:T,leg:1}).state,undefined);
assert.equal(lab.apply(outbound,{type:'finish',elapsedS:T,leg:2}).state,undefined);
assert.equal(lab.apply(outbound,{type:'finish',leg:'2'}).state,undefined);
const crest=act(outbound,{type:'pause',progress:1,leg:1});
assert.equal(lab.measure(crest).speedMs,0);
assert.equal(lab.measure(crest).timeS,Number(T.toFixed(3)));
const rightMark=act(start,{type:'seek',progress:1});
assert.equal(rightMark.leg,1);
assert.equal(act(rightMark,{type:'start'}).progress,1);
const returning=act(crest,{type:'start'});
assert.equal(returning.leg,1);
assert.equal(returning.progress,1);
const homeward=act(returning,{type:'pause',progress:.73,leg:1});
const result=lab.measure(homeward);
assert.equal(result.timeS,Number((2*T-skateAt(motion.settings,.73).timeS).toFixed(3)));
assert.deepEqual({...result,timeS:lab.measure(paused).timeS},lab.measure(paused));
record(homeward,result);
run.state=homeward;
assert.deepEqual(parse(session),session);
assert.equal(exportPracticeCSV(session,lab).split('\r\n').length,9);
const wrongLeg=structuredClone(session);
wrongLeg.runs[0].readings.at(-1).state.leg=0;
assert.throws(()=>parse(wrongLeg),/Reading/);
const resumed=act(parse(session).runs[0].state,{type:'start'});
assert.equal(resumed.leg,1);
assert.equal(resumed.progress,.73);
const end=act(resumed,{type:'finish',leg:2,elapsedS:2*T});
assert.equal(end.progress,0);
assert.equal(end.leg,2);
assert.equal(lab.measure(end).timeS,Number((2*T).toFixed(3)));
assert.equal(lab.measure(end).speedMs,0);
assert.equal(act(end,{type:'start'}).leg,0);
const nextLap=act(outbound,{type:'pause',progress:.5,leg:3});
assert.equal(lab.measure(nextLap).timeS,Number((3.5*T).toFixed(3)));
const again=act(nextLap,{type:'start'});
assert.equal(again.leg,3);
assert.equal(lab.apply(again,{type:'finish',elapsedS:2*T,leg:2}).state,undefined);
assert.equal(act(again,{type:'finish',elapsedS:4*T,leg:4}).progress,0);
for(const leg of [-1,.5,NaN,null,'1',Infinity]){
  assert.equal(lab.validate({...homeward,leg}),false);
  assert.equal(lab.apply(outbound,{type:'pause',progress:.5,leg}).state,undefined);
}
assert.equal(lab.validate({...start,leg:2}),false);
assert.equal(lab.validate({...rightMark,leg:0}),false);
// A v124 notebook can contain both one-way skate readings and a v123 drop.
const legacy=structuredClone(session);
legacy.runs[0].readings.pop();
for(const row of legacy.runs[0].readings)delete row.state.leg;
legacy.runs[0].state=legacy.runs[0].readings[5].state;
assert.deepEqual(parse(legacy),legacy);
const legacyTurn=act(legacy.runs[0].state,{type:'start'});
assert.equal(legacyTurn.progress,1);
assert.equal(legacyTurn.leg,1);
assert.equal(lab.apply(start,{type:'pause',progress:.5}).state,undefined);
for(const [key,value] of [['massKg',101],['releaseM',.11],['x',3]]){
  assert.equal(lab.apply(end,{type:'setting',key,value}).state,undefined);
}
assert.equal(lab.measure(act(end,{type:'setting',key:'releaseM',value:10})),null);
console.log('PASS five marks, round trips, return pause/resume, v123/v124 import, forged data, settings, JSON and CSV.');
