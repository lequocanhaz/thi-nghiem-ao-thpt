import assert from 'node:assert/strict';
import {brakingMark,brakingPlan,brakingTick,practice} from '../dist/l3/braking-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function apply(state,action) {
  const result=practice.apply(state,action);
  assert.ok(result.state,JSON.stringify(action));
  assert.ok(practice.validate(result.state));
  return result.state;
}

const setting=(s,key,value)=>apply(s,{type:'setting',key,value});
const install=(s,part)=>apply(s,{type:'install',part});
const blocked=(s,action)=>assert.equal(practice.apply(s,action).state,undefined);
const near=(a,b,tolerance)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} vs ${b}`);
const initial=practice.initial();
blocked(initial,{type:'start'});
blocked(initial,{type:'install',part:'brake'});
blocked(initial,{type:'setting',key:'speed',value:.09});
blocked(initial,{type:'setting',key:'deceleration',value:50.02});
blocked(initial,{type:'gate',tick:100});
const ready=install(install(initial,'cart'),'brake');
blocked(ready,{type:'start'});

const cover={captured:0,beyond:0,before:0};
let sample;
for(const speed of [.1,.5,1,5,12.5,30,150]) {
  for(const deceleration of [.1,.2,1,5,10,50]) {
    for(const span of [.01,.5,2,25,250,2500,125000]) {
      for(const tick of [1,25,100,500,1000]) {
        let state=setting(setting(ready,'speed',speed),'deceleration',deceleration);
        state=apply(state,{type:'span',value:span});
        state=apply(install(state,'gate'),{type:'gate',tick});
        assert.equal(brakingTick(brakingMark(tick,span),span),tick);
        const distance=speed**2/(2*deceleration);
        const time=speed/deceleration;
        const at=tick*span/1000;
        const beyond=distance>span+1e-10, missed=at>distance+1e-10;
        const expected=beyond?'beyond':missed?'before':'captured';
        cover[expected]++;
        const plan=brakingPlan(state);
        near(plan.summary.stopDistance,distance,1e-9);
        near(plan.summary.stopTime,time,1e-9);
        assert.equal(plan.issue,expected==='captured'?null:expected);
        near(speed*plan.filmTime-deceleration*plan.filmTime**2/2,Math.min(span,distance),1e-8);
        if(plan.gateTime===null)assert.ok(missed);
        else near(speed*plan.gateTime-deceleration*plan.gateTime**2/2,at,1e-8);

        state=apply(state,{type:'start'});
        assert.equal(practice.measure(state),null);
        blocked(state,{type:'gate',tick});
        blocked(state,{type:'finish',seconds:plan.filmTime/2});
        state=apply(state,{type:'finish',seconds:plan.filmTime});
        const reading=practice.measure(state);
        if(expected!=='captured'){assert.equal(reading,null);continue;}
        near(reading.distanceM,distance,.000005000001);
        near(reading.timeS,time,.000500001);
        assert.ok(practice.validateReading(state,reading));
        assert.ok(!practice.validateReading(state,{...reading,distanceM:reading.distanceM+1}));
        const repeat=apply(apply(state,{type:'start'}),{type:'finish',seconds:plan.filmTime});
        assert.deepEqual(practice.measure(repeat),reading);
        sample={state,values:reading,recordedAt:'2026-12-04T00:00:00.000Z'};
      }
    }
  }
}
assert.ok(Object.values(cover).every(Boolean));
const session=createPracticeSession(practice);
session.runs[0].readings.push(sample);
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
console.log('PASS braking',cover,'independent kinematics, gate timing, run limits, repeat and session validation');
