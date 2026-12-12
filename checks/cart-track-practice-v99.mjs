import assert from 'node:assert/strict';
import {accelerationPractice, firstCartArrival, inclinePractice, newtonPractice, uniformPractice} from '../dist/l3/cart-track-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const variants=[
  [uniformPractice,['cart','launcher']],
  [accelerationPractice,['cart','launcher','drive']],
  [newtonPractice,['cart','drive']],
  [inclinePractice,['surface','cart']],
];
const [uniform,acceleration,newton,incline]=variants.map(([practice])=>practice);
const required=Object.fromEntries(variants.map(([practice,parts])=>[practice.id,parts]));
const install=part=>({type:'install',part});
const gate=(gate,tick)=>({type:'gate',gate,tick});
const setting=(key,value)=>({type:'setting',key,value});
const limit=value=>({type:'limit',value});
const trigger=value=>({type:'trigger',value});
const release={type:'release'};
const finish=elapsedS=>({type:'finish',elapsedS});
const assertNear=(actual,expected,tolerance)=>assert.ok(Math.abs(actual-expected)<=tolerance,{actual,expected,tolerance});

function accept(practice,state,action) {
  const original=structuredClone(state);
  const next=practice.apply(state,action).state;
  assert.equal(practice.validate(next),true,practice.id+' '+JSON.stringify(action));
  assert.deepEqual(state,original);
  return next;
}

function reject(practice,state,action,copy) {
  const answer=practice.apply(state,action);
  assert.equal(answer.state,undefined,practice.id+' '+JSON.stringify(action));
  assert.equal(answer.message.length,2);
  if(copy) assert.match(answer.message[1],copy);
}

function assemble(practice,settings=[],ticks=[1,4]) {
  let state=practice.initial();
  for(const part of required[practice.id]) state=accept(practice,state,install(part));
  state=accept(practice,state,gate('first',ticks[0]));
  state=accept(practice,state,gate('second',ticks[1]));
  for(const [key,value] of settings) state=accept(practice,state,setting(key,value));
  return state;
}

// Independent oracle brackets the first intersection with either bumper.
// Split at the turning point so an earlier crossing cannot be skipped.
function bumperTime(v0,a,time) {
  const position=t=>v0*t+a*t*t/2;
  const reversal=a<0?-v0/a:Infinity;
  const points=reversal>0&&reversal<time?[0,reversal,time]:[0,time];
  for(let i=1;i<points.length;i++) {
    let low=points[i-1], high=points[i];
    if (Math.abs(position(high))<5) continue;
    for(let iteration=0;iteration<62;iteration++) {
      const middle=(low+high)/2;
      if(Math.abs(position(middle))>=5) high=middle;
      else low=middle;
    }
    return high;
  }
  return time;
}

let timedSamples=0;
function sample(practice,settings,v0,a,time,extras={}) {
  const t=bumperTime(v0,a,time);
  const setup=accept(practice,assemble(practice,settings),limit(time));
  assert.equal(practice.measure(setup),null);
  const running=accept(practice,setup,release);
  assert.equal(practice.measure(running),null);
  reject(practice,running,finish(t/2),/progress/);
  reject(practice,running,gate('first',3),/progress/);
  const state=accept(practice,running,finish(t));
  assert.equal(state.phase,'sampled');
  const reading=practice.measure(state);
  assertNear(reading.timeS,t,.0005001);
  assertNear(reading.positionM,v0*t+a*t*t/2,.005001);
  assertNear(reading.velocityMs,v0+a*t,.005001);
  if('accelerationMs2' in reading) assertNear(reading.accelerationMs2,a,.005001);
  for(const [key,value] of Object.entries(extras)) assertNear(reading[key],value,.0005001);
  assert.equal(practice.validateReading(state,reading),true);
  timedSamples++;
  return {state,reading};
}

for(const [practice,parts] of variants) {
  let state=practice.initial();
  assert.equal(practice.validate(state),true);
  reject(practice,state,release,/0 mark/);
  reject(practice,state,gate('first',0));
  reject(practice,state,gate('second',10));
  reject(practice,state,finish(1));
  if(practice.id==='incline') reject(practice,state,install('cart'),/equipment/);
  else reject(practice,state,install(parts[1]),/0 mark/);
  for(const part of parts) state=accept(practice,state,install(part));
  reject(practice,state,release,/both photogates/);
  state=accept(practice,state,gate('first',3));
  reject(practice,state,gate('second',3),/different/);
  state=accept(practice,state,gate('first',null));
  assert.equal(state.first,null);
  assert.equal(practice.validate({...state,phase:'sampled'}),false);
}
assert.equal(firstCartArrival(0,0,1),Infinity);
assert.equal(firstCartArrival(2,0,-1),Infinity);
assertNear(firstCartArrival(2,-2,1),1,1e-12);
assertNear(firstCartArrival(2,-2,-3),3,1e-12);
assert.equal(firstCartArrival(2,-2,1.0001),Infinity);
assertNear(firstCartArrival(25,.01,.5),.01999992000064,1e-13);
reject(uniform,uniform.initial(),setting('launchSpeedMs',25.01));
reject(acceleration,acceleration.initial(),setting('accelerationMs2',-10.01));
reject(newton,newton.initial(),setting('massKg',.04));
reject(newton,newton.initial(),setting('forceN',75.05));
reject(incline,incline.initial(),setting('angleDeg',4));
reject(incline,incline.initial(),setting('frictionMu',.71));

for(const v0 of [0,.01,.5,2,7,25]) for(const time of [.25,1,2,10]) {
  sample(uniform,[['launchSpeedMs',v0]],v0,0,time,{launchSpeedMs:v0});
}
for(const v0 of [0,.01,1.2,2,7,25]) for(const a of [-10,-2,-1,0,1,3,15]) {
  for(const time of [.5,1,3,5]) sample(acceleration,[['launchSpeedMs',v0],['accelerationMs2',a]],v0,a,time);
}
for(const mass of [.05,.5,2,5,25]) for(const force of [-75,-15,-.05,0,.5,4,75]) {
  for(const time of [.25,1,4]) sample(newton,[['massKg',mass],['forceN',force]],0,force/mass,time,{massKg:mass,forceN:force});
}
for(const angle of [5,15,25,40]) for(const mu of [0,.15,.28,.7]) for(const mass of [.05,1,15]) {
  const radians=angle*Math.PI/180;
  const normalN=mass*9.81*Math.cos(radians);
  const downhillN=mass*9.81*Math.sin(radians);
  const frictionN=Math.min(downhillN,mu*normalN);
  for(const time of [.5,1,4]) {
    sample(incline,[['angleDeg',angle],['frictionMu',mu],['massKg',mass]],0,(downhillN-frictionN)/mass,time,
      {angleDeg:angle,frictionMu:mu,massKg:mass,normalN,frictionN});
  }
}

function gated(practice,settings,ticks,maxTime,stop,ready) {
  const setup=accept(practice,accept(practice,assemble(practice,settings,ticks),trigger('gate')),limit(maxTime));
  const running=accept(practice,setup,release);
  const state=accept(practice,running,finish(stop));
  assert.equal(state.phase,ready?'sampled':'missed');
  assert.equal(practice.validate({...state,phase:ready?'missed':'sampled'}),false);
  const values=practice.measure(state);
  if(!ready) assert.equal(values,null);
  return {state,values};
}
const first= gated(uniform,[['launchSpeedMs',2]],[1,4],2,1,true);
assert.deepEqual(first.values,{timeS:1,positionM:2,velocityMs:2,launchSpeedMs:2});
const second=gated(uniform,[['launchSpeedMs',2]],[1,6],2,1.5,true);
assert.equal(second.values.positionM,3);
assert.equal(second.values.timeS,1.5);
gated(uniform,[['launchSpeedMs',2]],[4,1],2,2,false);
gated(uniform,[['launchSpeedMs',0]],[1,4],2,2,false);
gated(uniform,[['launchSpeedMs',2]],[1,6],1,1,false);
assertNear(gated(acceleration,[['accelerationMs2',-2]],[1,2],2,1,true).values.velocityMs,0,1e-12);
const reverse=gated(acceleration,[['accelerationMs2',-2]],[1,-6],4,3,true);
assert.equal(reverse.values.velocityMs,-4);
const pullLeft=gated(newton,[['forceN',-4]],[-1,-4],2,Math.SQRT2,true);
assert.equal(pullLeft.values.positionM,-2);
assert.equal(pullLeft.values.accelerationMs2,-2);
assert.equal(gated(incline,[['angleDeg',5],['frictionMu',.7]],[1,4],2,2,false).values,null);

for (const [practice] of variants) {
  const setup=assemble(practice);
  const run=accept(practice,setup,release);
  const state=accept(practice,run,finish(1));
  const values=practice.measure(state);
  const session=createPracticeSession(practice);
  session.runs[0].state=state;
  session.runs[0].notes.prediction='Ghi dấu vận tốc.';
  session.runs[0].readings=[{values,state,recordedAt:'2026-12-02T12:00:00.000Z'}];
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.ok(exportPracticeCSV(session,practice).includes('"timeS (s)"'));
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),variants.find(([other])=>other!==practice)[0]),/identity/);
  session.runs[0].readings[0].values={...values,velocityMs:values.velocityMs+.01};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
console.log('PASS 4 cart labs: '+timedSamples+' independent timed samples, 9 gate/reversal cases, invalid setups and strict notebook recovery.');
