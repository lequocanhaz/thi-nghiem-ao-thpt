import assert from 'node:assert/strict';
import {practice,circularPose,circularAligned,circularAperture} from '../dist/l3/circular-practice.js';
import {drawPanel} from '../dist/l3/circular-lab-panel.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function apply(state,action){
  const result=practice.apply(Object.freeze(state),action);
  assert.ok(practice.validate(result.state),JSON.stringify(action));
  return result.state;
}
const reject=(state,action)=>assert.equal(practice.apply(state,action).state,undefined);
const change=(state,key,value)=>apply(state,{type:'setting',key,value});
const start=s=>apply(s,{type:'start'});
const finish=s=>apply(s,{type:'finish',elapsedS:4*Math.PI*s.radius/s.v});
const near=(a,b,epsilon=1e-10)=>assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b);
const reset=practice.initial();
assert.deepEqual(reset,{arm:false,locked:false,gate:null,span:.5,radius:.3,v:1.2,m:.2,phase:'setup'});
let bench=reset;
for(const part of ['arm','mass','gate']){
  reject(bench,{type:'start'});
  assert.equal(practice.canRecord(bench),false);
  bench=apply(bench,{type:'fit',part});
}
assert.equal(bench.gate,bench.radius);
assert(circularAligned(bench));
reject(bench,{type:'gate',radius:.51});
reject(bench,{type:'setting',key:'v',value:1.21});
reject(bench,{type:'setting',key:'radius',value:.51});

const running=start(bench);
const T=Math.PI/2;
for(const [t,pulses,x,z] of [
  [0,0,.3,0],[T/4,0,0,.3],[T/2,0,-.3,0],[.75*T,0,0,-.3],
  [T,1,.3,0],[1.5*T,1,-.3,0],[2*T,2,.3,0],[5*T,2,.3,0]
]){
  const p=circularPose(running,t);
  near(p.t,Math.min(t,2*T));
  assert.equal(p.pulses,pulses);
  near(p.x,x);
  near(p.z,z);
  near(p.omega,4);
}
for(const elapsedS of [T,2*T-.001,NaN,Infinity,3*T])reject(running,{type:'finish',elapsedS});
reject(running,{type:'setting',key:'m',value:.4});
assert.equal(practice.measure(running),null);
assert.deepEqual(apply(running,{type:'cancel'}),bench);

const captured=finish(running);
assert.equal(practice.canRecord(captured),true);
assert.equal(circularPose(captured).pulses,2);
const expected={speedSquared:1.44,forceN:.96,radiusM:.3,speedMs:1.2,massKg:.2,
  accelerationMs2:4.8,periodS:1.571,sampleTimeS:3.142};
assert.deepEqual(practice.measure(captured),expected);
const recorded=practice.afterRecord(captured);
assert(practice.validate(recorded));
assert(!practice.canRecord(recorded));
assert.deepEqual(practice.measure(recorded),expected);
assert(!practice.validate({...running,recorded:true}));
assert(!practice.validate({...recorded,recorded:1}));
assert.deepEqual(finish(start(recorded)),captured);
const doubleSpeed=change(recorded,'v',2.4);
assert.equal(practice.measure(doubleSpeed),null);
assert(!Object.hasOwn(doubleSpeed,'recorded'));
const fast=finish(start(doubleSpeed));
near(practice.measure(fast).forceN,4*expected.forceN);
near(practice.measure(fast).periodS,T/2,.0005);
near(practice.measure(finish(start(change(recorded,'m',.4)))).forceN,2*expected.forceN);
assert.deepEqual(apply(fast,{type:'defaults'}),bench);
assert.deepEqual(apply(fast,{type:'clear'}),reset);

assert.equal(circularAperture(.5),.015);
assert(circularAligned(apply(bench,{type:'gate',radius:.31})));
const shifted=change(recorded,'radius',.15);
const missed=finish(start(shifted));
assert.equal(missed.phase,'missed');
assert.equal(circularPose(missed).pulses,0);
assert.equal(practice.measure(missed),null);
assert(!practice.canRecord(missed));
assert(!practice.validate({...missed,phase:'captured'}));
const fixed=apply(missed,{type:'gate',radius:.15});
near(practice.measure(finish(start(fixed))).forceN,2*expected.forceN);

for(const radius of [.05,.15,.5]){
  const s=start(apply(change(bench,'radius',radius),{type:'gate',radius}));
  const period=2*Math.PI*radius/s.v;
  assert.equal(circularPose(s,period-1e-8).pulses,0);
  assert.equal(circularPose(s,period).pulses,1);
  assert.equal(circularPose(s,2*period-1e-8).pulses,1);
  assert.equal(circularPose(s,2*period).pulses,2);
}

const limits=apply(bench,{type:'span',value:15});
const lightest=change(change(change(limits,'radius',15),'m',.01),'v',.1);
const tiny=finish(start(apply(lightest,{type:'gate',radius:15})));
const values=practice.measure(tiny);
near(values.forceN,.01*.1**2/15,5e-9);
const legacy={...values,forceN:0};
assert(practice.validateReading(tiny,legacy));
assert(!practice.validateReading(practice.afterRecord(tiny),legacy));
const session=createPracticeSession(practice);
session.runs[0].state=recorded;
for(const [state,reading] of [[tiny,legacy],[recorded,expected]]){
  session.runs[0].readings.push({state,values:reading,recordedAt:'2026-12-17T00:00:00.000Z'});
}
const restored=parsePracticeSession(serializePracticeSession(session),practice);
assert.deepEqual(restored,session);
assert(!practice.canRecord(restored.runs[0].state));

// Check the text sent to the drawing surface. The real WebGL rendering is
// tested separately in a browser.
function labels(s,en=false,t){
  const labels=[];
  const ctx={fillRect(){},fillText(msg){labels.push(msg)},arc(){},beginPath(){},fill(){},
    lineTo(){},moveTo(){},stroke(){},setLineDash(){}};
  drawPanel(ctx,s,circularPose(s,t),en);
  return labels.join(' ');
}
assert.match(labels(reset),/Lắp tay quay/);
assert.match(labels(running,true,T),/Pulses\s+1 \/ 2/);
assert.match(labels(captured),/T = 1,571 s/);
assert.match(labels(captured,true),/ω = 4.00 rad\/s/);
assert.match(labels(missed),/Căn lại cổng quang/);
assert.doesNotMatch(labels(missed),/F =|T =|ω =/);
console.log('PASS circular v175: assembly, two gate events, timing, projection, force, limits, repeat, legacy and recorded data.');
