import assert from 'node:assert/strict';
import {practice,circularAligned,circularSample} from '../dist/l3/circular-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const apply=(state,action)=>{
  const result=practice.apply(state,action);
  assert.ok(result.state,JSON.stringify(action));
  assert.ok(practice.validate(result.state));
  return result.state;
};
const set=(state,key,value)=>apply(state,{type:'setting',key,value});
// Exercise a v104 setup and its original off-axis gate after the bench upgrade.
const fresh={...practice.initial(),span:3,radius:1.5,v:3,m:.5};
assert.equal(practice.apply(fresh,{type:'start'}).state,undefined);
assert.equal(practice.apply(fresh,{type:'fit',part:'mass'}).state,undefined);
assert.equal(practice.apply(fresh,{type:'span',value:.5}).state,undefined);
assert.equal(practice.apply(fresh,{type:'setting',key:'radius',value:3.01}).state,undefined);
assert.equal(practice.apply(fresh,{type:'setting',key:'m',value:.005}).state,undefined);
assert.equal(practice.measure(fresh),null);
const mounted=['arm','mass','gate'].reduce((s,part)=>apply(s,{type:'fit',part}),fresh);
const fitted=apply(mounted,{type:'gate',radius:.9});
assert.equal(fitted.gate,.9);
const bad=apply(fitted,{type:'start'});
assert.equal(practice.apply(bad,{type:'finish',elapsedS:0}).state,undefined);
const missed=apply(bad,{type:'finish',elapsedS:2*Math.PI});
assert.equal(missed.phase,'missed');
assert.equal(practice.measure(missed),null);
assert.equal(practice.validate({...missed,phase:'captured'}),false);

let count=0, last;
for(const radius of [.05,.5,1.5,3,5,15]) {
  for(const speed of [.1,.6,3,6,30]) {
    for(const mass of [.01,.5,2,10]) {
      let state=apply(fitted,{type:'span',value:15});
      state=set(set(set(state,'radius',radius),'v',speed),'m',mass);
      state=apply(state,{type:'gate',radius});
      assert.equal(circularAligned(state),true);
      state=apply(state,{type:'start'});
      const period=2*Math.PI*radius/speed;
      const quarter=circularSample(state,period/4);
      assert.ok(Math.abs(quarter.x)<1e-10);
      assert.ok(Math.abs(quarter.z-radius)<1e-10);
      assert.equal(practice.apply(state,{type:'setting',key:'v',value:6}).state,undefined);
      state=apply(state,{type:'finish',elapsedS:2*period});
      const reading=practice.measure(state);
      assert.ok(Math.abs(reading.periodS-period)<=.00050000001);
      assert.ok(Math.abs(reading.sampleTimeS-2*period)<=.00050000001);
      assert.ok(Math.abs(reading.accelerationMs2-speed**2/radius)<=.00005000001);
      assert.ok(Math.abs(reading.forceN-mass*speed**2/radius)<=.00005000003);
      assert.ok(practice.validateReading(state,reading));
      assert.equal(practice.validateReading(state,{...reading,forceN:reading.forceN+1}),false);
      last={state,values:reading,recordedAt:'2026-12-04T00:00:00.000Z'};
      count++;
    }
  }
}

const session=createPracticeSession(practice);
session.runs[0].readings.push(last);
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
session.runs[0].readings[0].values.periodS+=1;
assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice));
console.log('PASS circular:',count,'independent radius-speed-mass combinations, phase/gate validation, notebook recovery.');
