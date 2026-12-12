import assert from 'node:assert/strict';
import {horizontalPractice as horizontal, projectilePractice as projectile} from '../dist/l3/ball-flight-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const scales=[{span:2,step:.02},{span:12,step:.1},{span:80,step:.5},{span:400,step:2}];
const install=part=>({type:'install',part});
const setting=(key,value)=>({type:'setting',key,value});
const venue=value=>({type:'venue',value});
const tray=tick=>({type:'tray',tick});
const finish=elapsedS=>({type:'finish',elapsedS});
const load={type:'load'}, release={type:'release'};

function accepted(practice,state,action) {
  const before=structuredClone(state);
  const result=practice.apply(state,action);
  assert.equal(practice.validate(result.state),true,practice.id+' '+JSON.stringify(action));
  assert.deepEqual(state,before);
  return result.state;
}
function rejected(practice,state,action,message) {
  const result=practice.apply(state,action);
  assert.equal(result.state,undefined,practice.id+' '+JSON.stringify(action));
  if(message) assert.match(result.message[1],message);
}
const within=(actual,wanted,tolerance)=>assert.ok(Math.abs(actual-wanted)<=tolerance,JSON.stringify({actual,wanted,tolerance}));
function setup(practice,scale,fields) {
  let state=accepted(practice,practice.initial(),venue(scale));
  state=accepted(practice,state,install('source'));
  state=accepted(practice,state,install('tray'));
  state=accepted(practice,state,load);
  for(const [key,value] of Object.entries(fields)) state=accepted(practice,state,setting(key,value));
  return state;
}
function launch(practice,state,time,caught) {
  assert.equal(practice.measure(state),null);
  const flying=accepted(practice,state,release);
  rejected(practice,flying,finish(time/2),/Wait/);
  rejected(practice,flying,finish(time+1),/Wait/);
  rejected(practice,flying,tray(5),/Wait/);
  assert.equal(practice.measure(flying),null);
  const ended=accepted(practice,flying,finish(time));
  assert.equal(ended.phase,caught?'caught':'missed');
  assert.equal(ended.loaded,false);
  assert.equal(practice.validate({...ended,phase:caught?'missed':'caught'}),false);
  if(!caught) assert.equal(practice.measure(ended),null);
  return ended;
}

for(const practice of [horizontal,projectile]) {
  const empty=practice.initial();
  rejected(practice,empty,load,/stand before loading/);
  rejected(practice,empty,release,/stand before loading/);
  rejected(practice,empty,tray(2),/Install the sensor tray/);
  rejected(practice,empty,venue(4));
  assert.equal(practice.validate({...empty,tray:-1}),false);
  const mounted=accepted(practice,empty,install('source'));
  rejected(practice,mounted,release,/Load the ball/);
  rejected(practice,accepted(practice,mounted,load),release,/Install the sensor tray/);
  rejected(practice,empty,setting('speedMs',.13));
}
rejected(horizontal,horizontal.initial(),setting('heightM',75.05));
rejected(projectile,projectile.initial(),setting('angleDeg',81));
rejected(horizontal,setup(horizontal,1,{heightM:6.05}),release,/wider scale/);
rejected(projectile,setup(projectile,1,{speedMs:60,angleDeg:80}),release,/wider scale/);

const t5=Math.sqrt(10/9.81);
const wrongTray=setup(horizontal,1,{heightM:5,speedMs:4});
launch(horizontal,wrongTray,t5,false);
launch(horizontal,setup(horizontal,1,{heightM:5,speedMs:50}),t5,false);
const ordinary=accepted(horizontal,wrongTray,tray(40));
assert.equal(launch(horizontal,ordinary,t5,true).phase,'caught');
launch(horizontal,accepted(horizontal,wrongTray,tray(42)),t5,true);
launch(horizontal,accepted(horizontal,wrongTray,tray(43)),t5,false);
const moved=accepted(horizontal,ordinary,venue(2));
assert.equal(moved.tray,null);
assert.equal(moved.loaded,true);
rejected(horizontal,moved,release,/Install the sensor tray/);

let samples=0;
function take(practice,fields,answer) {
  const choice=scales.findIndex(scale=>answer.range<=scale.span&&answer.peak<=scale.span/2);
  assert.ok(choice>=0);
  const where=Math.round(answer.range/scales[choice].step);
  const state=accepted(practice,setup(practice,choice,fields),tray(where));
  const ended=launch(practice,state,answer.time,true);
  const observed=practice.measure(ended);
  within(observed.timeS,answer.time,.0005001);
  within(observed.rangeM,answer.range,.005001);
  if(practice.id==='projectile') within(observed.peakM,answer.peak,.005001);
  else {
    within(observed.vxMs,fields.speedMs,.005001);
    within(observed.vyMs,-9.81*answer.time,.005001);
  }
  assert.equal(practice.validateReading(ended,observed),true);
  samples++;
  return {ended,observed};
}

for(const heightM of [.1,.15,1,5,23.45,75]) for(const speedMs of [.1,.12,4,9.8,12.88,50]) {
  const time=Math.sqrt(2*heightM/9.81);
  take(horizontal,{heightM,speedMs},{time,range:time*speedMs,peak:heightM});
}
function angles(speedMs,angleDeg) {
  const a=angleDeg*Math.PI/180;
  const time=2*speedMs*Math.sin(a)/9.81;
  const range=speedMs*speedMs*Math.sin(2*a)/9.81;
  const peak=(speedMs*Math.sin(a))**2/(2*9.81);
  return take(projectile,{speedMs,angleDeg},{time,range,peak});
}
for(const speedMs of [.2,.22,1,4,8,15,60]) for(const angleDeg of [10,25,30,45,60,75,80]) angles(speedMs,angleDeg);
const low=angles(8,30), middle=angles(8,45), high=angles(8,60);
assert.equal(low.observed.rangeM,high.observed.rangeM);
assert.ok(low.observed.timeS<high.observed.timeS&&middle.observed.rangeM>low.observed.rangeM);

for(const [practice,end] of [
  [horizontal,{ended:launch(horizontal,ordinary,t5,true)}],
  [projectile,middle],
]) {
  const state=end.ended, values=practice.measure(state);
  const session=createPracticeSession(practice);
  session.runs[0].state=state;
  session.runs[0].notes.prediction='Dự đoán điểm rơi.';
  session.runs[0].readings=[{state,values,recordedAt:'2026-12-04T12:00:00.000Z'}];
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.ok(exportPracticeCSV(session,practice).includes('"rangeM (m)"'));
  session.runs[0].readings[0].values={...values,rangeM:values.rangeM+.01};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
console.log('PASS 2 ball-flight labs: '+samples+' independent captured flights, missed and ceiling/scale cases, and strict saved readings.');
