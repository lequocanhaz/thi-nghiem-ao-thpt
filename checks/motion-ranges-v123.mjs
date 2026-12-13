import assert from 'node:assert/strict';
import {
  uniformPractice as uniform, accelerationPractice as acceleration,
  newtonPractice as newton, inclinePractice as incline, firstCartArrival
} from '../dist/l3/cart-track-practice.js';
import {energyPractice as energy, collisionPractice as collision} from '../dist/l3/mechanical-events-practice.js';
import {
  relative_motionPractice as relative, average_speedPractice as average, drag_fallPractice as drag,
  observatoryPose
} from '../dist/l3/motion-observatory-practice.js';
import {
  createPracticeSession, serializePracticeSession, parsePracticeSession, exportPracticeCSV
} from '../dist/l3/practice-session.js';

function perform(lab, state, action) {
  const next=lab.apply(state,action).state;
  assert.ok(lab.validate(next), lab.id+' '+JSON.stringify(action));
  return next;
}
function reject(lab, state, action) {
  assert.equal(lab.apply(state,action).state,undefined,lab.id+' '+JSON.stringify(action));
}
function near(a,b,epsilon=1e-7) {
  assert.ok(Math.abs(a-b)<epsilon, a+' vs '+b);
}
function capture(lab, ready, seconds) {
  const clock=Array.isArray(lab.fields) ? 'elapsed' : 'elapsedS';
  const start=ready.trigger ? 'release' : 'start';
  const finish=t=>({type:'finish',[clock]:t});
  const session=createPracticeSession(lab);
  const run=session.runs[0];
  let state=ready;
  for(let i=0;i<2;i++){
    const busy=perform(lab,state,{type:start});
    assert.equal(lab.measure(busy),null);
    reject(lab,busy,finish(seconds/2));
    state=perform(lab,busy,finish(seconds));
    const values=lab.measure(state);
    assert.ok(values && lab.validateReading(state,values));
    run.state=state;
    run.readings.push({recordedAt:new Date(1700000000000+i*1000).toISOString(),state,values});
  }
  assert.deepEqual(run.readings[0].values,run.readings[1].values);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),lab),session);
  assert.ok(exportPracticeCSV(session,lab).includes(lab.columns[0].key));
  return run.readings[0].values;
}

const setting=(key,value)=>({type:'setting',key,value});
function rail(lab, params, seconds, ticks=[1,2]){
  const parts=lab===incline ? ['surface','cart'] :
    lab===newton ? ['cart','drive'] :
    lab===acceleration ? ['cart','launcher','drive'] : ['cart','launcher'];
  let s=lab.initial();
  for(const part of parts)s=perform(lab,s,{type:'install',part});
  for(const [key,value] of Object.entries(params))s=perform(lab,s,setting(key,value));
  s=perform(lab,s,{type:'gate',gate:'first',tick:ticks[0]});
  s=perform(lab,s,{type:'gate',gate:'second',tick:ticks[1]});
  return perform(lab,s,{type:'limit',value:seconds});
}

for(const lab of [uniform,acceleration,newton,incline]){
  reject(lab,lab.initial(),{type:'limit',value:0});
  reject(lab,lab.initial(),{type:'limit',value:31});
}
reject(uniform,uniform.initial(),setting('launchSpeedMs',-25.01));
reject(acceleration,acceleration.initial(),setting('accelerationMs2',25.01));
reject(newton,newton.initial(),setting('massKg',50.01));
reject(incline,incline.initial(),setting('massKg',30.01));
assert.equal(capture(uniform,rail(uniform,{launchSpeedMs:-25},.05),.05).positionM,-1.25);
assert.equal(capture(uniform,rail(uniform,{launchSpeedMs:-.1},30),30).positionM,-3);
assert.equal(capture(uniform,rail(uniform,{launchSpeedMs:-25},30),.2).positionM,-5);
assert.equal(firstCartArrival(0,0,-1),Infinity);
near(firstCartArrival(-25,.01,-.5),1/(25+Math.sqrt(625-.01)),1e-13);
const reverse=rail(acceleration,{launchSpeedMs:-2,accelerationMs2:2},30,[-1,6]);
const hit=capture(acceleration,perform(acceleration,reverse,{type:'trigger',value:'gate'}),3);
assert.equal(hit.positionM,3);
assert.equal(hit.velocityMs,4);
assert.equal(capture(acceleration,rail(acceleration,{launchSpeedMs:-25,accelerationMs2:25},.1),.1).velocityMs,-22.5);
const heavy=capture(newton,rail(newton,{massKg:50,forceN:.5},10),10);
assert.equal(heavy.positionM,.5);
assert.equal(heavy.velocityMs,.1);
const still=capture(incline,rail(incline,{massKg:30,angleDeg:30,frictionMu:.7},10),10);
assert.equal(still.positionM,0);
near(still.normalN,30*9.81*Math.sqrt(3)/2,.00051);

function observatory(lab,params,t){
  let s=lab.initial();
  for(const key of Object.keys(lab.parts))s=perform(lab,s,{type:'fit',key});
  s=perform(lab,s,{type:'zero'});
  for(const f of lab.fields){
    for(const value of [f.min-f.step,f.max+f.step,NaN,Infinity])reject(lab,s,{type:'set',key:f.key,value});
    s=perform(lab,s,{type:'set',key:f.key,value:params[f.key]});
  }
  return capture(lab,s,t);
}
const carts={speed:-20,frame:20,t:30};
const pair=observatory(relative,carts,30);
assert.equal(pair.offset,-1200);
assert.equal(pair.relative,-40);
assert.equal(observatoryPose(relative.id,carts,.5).position,-300);
const legs={distance:500,v1:.5,v2:40};
const journey=observatory(average,legs,1012.5);
near(journey.average,1000/1012.5);
near(observatoryPose(average.id,legs,1001/1012.5).position,540);
const strongDrag={mass:.1,drag:5,t:.1};
const shortFall=observatory(drag,strongDrag,.1);
near(shortFall.v,.1962*(1-Math.exp(-5)));
near(observatoryPose(drag.id,strongDrag,.5).velocity,.1962*(1-Math.exp(-2.5)));
const air=observatory(drag,{mass:10,drag:.05,t:30},30);
const terminal=9.81*10/.05;
near(air.terminal,terminal);
near(air.v,terminal*-Math.expm1(-30/200));
near(air.x,terminal*(30+200*Math.expm1(-30/200)));

function event(lab,params,t){
  let s=lab.initial();
  for(const part of lab.parts)s=perform(lab,s,{type:'fit',part});
  for(const key of lab.markers)if(!s.markerSet[key])s=perform(lab,s,{type:'mount',key});
  for(const [key,value] of Object.entries(params)){
    reject(lab,s,setting(key,lab.fields[key].max+lab.fields[key].step));
    s=perform(lab,s,setting(key,value));
  }
  return capture(lab,s,t);
}
const fall=event(energy,{massKg:50,releaseM:100,gateM:0},Math.sqrt(200/9.81));
assert.equal(fall.kineticJ,49050);
assert.equal(fall.potentialJ,0);
const bounce=event(collision,{mass1Kg:30,mass2Kg:30,before1Ms:25,before2Ms:-25},6/50);
assert.equal(bounce.pBefore,bounce.pAfter);
assert.equal(bounce.after1Ms,-25);
assert.equal(bounce.after2Ms,25);
assert.equal(bounce.kAfterJ,18750);
const mirror=event(collision,{mass1Kg:30,mass2Kg:30,before1Ms:24,before2Ms:-25},6/49);
assert.equal(mirror.pBefore,-30);
assert.equal(mirror.pAfter,-30);
console.log('PASS 9 motion benches: new ranges, stops, reversals, timing guards, duplicate trials and CSV/JSON.');
