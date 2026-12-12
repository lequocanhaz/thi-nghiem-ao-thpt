import assert from 'node:assert/strict';
import {practice} from '../dist/l3/capillary-rise-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

function transition(state,type,fields={}) {
  const before = structuredClone(state);
  const result = practice.apply(state,{type,...fields});
  assert.ok(result.state,JSON.stringify(result));
  assert.deepEqual(state,before);
  assert.equal(practice.validate(result.state),true);
  return result.state;
}
function reject(state,type,fields={}) {
  const result = practice.apply(state,{type,...fields});
  assert.equal(result.state,undefined);
  assert.equal(result.message.length,2);
  return result.message[1];
}
const setting = (state,key,value)=>transition(state,'setting',{key,value});
const aim = (state,type,value)=>transition(state,type,{value});
const start = practice.initial();
assert.match(reject(start,'read'),/Fit/);
assert.match(reject(transition(start,'fit'),'dip'),/Fill/);
const ready = transition(transition(transition(start,'fit'),'fill'),'ruler');
const settling = transition(ready,'dip');
assert.match(reject(settling,'read'),/Wait/);
assert.match(reject(settling,'setting',{key:'angle',value:120}),/Lift/);
assert.match(reject(settling,'fill'),/Lift/);
const settled = transition(settling,'settle');
assert.match(reject(settled,'read'),/Align/);
assert.match(reject(aim(settled,'zero',0),'read'),/cursor/);
assert.equal(practice.measure({ ...settling,sampled:true }),null);
assert.equal(practice.validate({ ...start,phase:'settled' }),false);
assert.equal(practice.validate({ ...start,tension:2001 }),false);

let count = 0;
let lastState;
let positive = 0;
let negative = 0;
let neutral = 0;
for (const radius of [10,15,25,50,95,100,150,200]) {
  for (const angle of [0,16,30,74,88,90,92,120,140]) {
    for (const tension of [10,100,200,360,800,2000]) {
      let trial = transition(start,'fit');
      for (const [key,value] of Object.entries({radius,angle,tension})) trial = setting(trial,key,value);
      trial = transition(transition(trial,'fill'),'ruler');
      const sigma = tension/5000;
      const perimeter = 2*Math.PI*(radius/100000);
      const section = Math.PI*(radius/100000)**2;
      const force = perimeter*sigma*Math.cos(angle*Math.PI/180);
      const physicalHeightMm = force/(1000*9.81*section)*1000;
      const pressure = force/section;
      const step = Math.abs(physicalHeightMm)<=50 ? 1 : Math.abs(physicalHeightMm)<=200 ? 4 : 17;
      trial = transition(transition(trial,'dip'),'settle');
      if (step!==1) {
        assert.match(reject(trial,'read'),/outside/);
        trial = aim(trial,'range',step===4 ? 1 : 2);
      }
      trial = aim(trial,'zero',0);
      trial = aim(trial,'cursor',Math.round(physicalHeightMm/step));
      assert.equal(practice.measure(trial),null);
      trial = transition(trial,'read');
      const row = practice.measure(trial);
      assert.ok(Math.abs(row.predictedHeightMm-physicalHeightMm)<5.1e-6);
      assert.ok(Math.abs(row.measuredHeightMm-physicalHeightMm)<=step/2+1e-9);
      assert.ok(Math.abs(row.laplacePa-pressure)<5.1e-6);
      assert.equal(row.scaleDivisionMm,step);
      assert.equal(row.radiusMm,radius/100);
      assert.equal(practice.measure(transition(trial,'dip')),null);
      assert.equal(practice.validateReading(trial,row),true);
      assert.equal(practice.validateReading(trial,{...row,measuredHeightMm:row.measuredHeightMm+1}),false);
      if (angle<90) positive++;
      else if (angle>90) negative++;
      else neutral++;
      lastState=trial;
      count++;
    }
  }
}
const session = createPracticeSession(practice);
session.runs[0].state = lastState;
session.runs[0].readings.push({state:lastState,recordedAt:'2026-12-02T08:00:00.000Z',values:practice.measure(lastState)});
const exported = serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(exported,practice),session);
assert.match(exportPracticeCSV(session,practice),/measuredHeightMm \(mm\)/);
const forged = JSON.parse(exported);
forged.runs[0].readings[0].values.laplacePa += 2;
assert.throws(()=>parsePracticeSession(JSON.stringify(forged),practice),/Reading/);
console.log('PASS capillary rise:',count,'independent vertical force balances, '+positive+' rising, '+negative+' depressed, '+neutral+' neutral, plus ruler, range and persistence guards.');
