import assert from 'node:assert/strict';
import {practice as p, simulate} from '../dist/l3/horizontal-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';
import {inMotion} from '../dist/l3/practice-clock.js';
import {createReplay} from '../dist/l3/practice-replay.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const ready=p.initial();
const release={type:'release'}, reset={type:'reset'};
const setting=(key,value)=>({type:'setting',key,value});
function accept(state,action){
  const next=p.apply(Object.freeze(state),action).state;
  assert.ok(p.validate(next));
  return next;
}
function reject(state,action){
  const result=p.apply(Object.freeze(state),action);
  assert.equal(result.state,undefined);
  assert.equal(result.message.length,2);
}

assert.equal(p.id,'horizontal');
assert.equal(p.sessionKey,'quanh-practice-horizontal-pair-v1');
assert.equal(p.measure(ready),null);
assert.deepEqual(ready,{heightCm:80,speedMs:3,targetCm:121,phase:'ready'});
for(const [key,value] of [['heightCm',19],['heightCm',100.5],['heightCm',50.1],['speedMs',.49],
  ['speedMs',3.3],['speedMs',2.04],['targetCm',9],['targetCm',149],['targetCm',NaN],
  ['heightCm','80'],['targetCm',Infinity],['phase','missed'],['unknown',1]]){
  reject(ready,setting(key,value));
  assert.equal(p.validate({...ready,[key]:value}),false);
}
assert.equal(p.validate(null),false);
assert.equal(p.validate({}),false);
reject(ready,{type:'finish',elapsedS:.404});
const flying=accept(ready,release);
assert.ok(inMotion(flying));
assert.equal(p.measure(flying),null);
reject(flying,release);
reject(flying,setting('heightCm',42));
for(const elapsedS of [NaN,Infinity,-.1,.25,.9,null])reject(flying,{type:'finish',elapsedS});
assert.deepEqual(accept(flying,reset),ready);
const finish={type:'finish',elapsedS:.4038550218769218};
const done=accept(flying,finish);
assert.ok(!inMotion(done));
reject(done,finish);
const first=p.measure(done);
assert.deepEqual(first,{
  speedMs:3,rangeM:1.212,timeS:.404,heightM:.8,vxMs:3,vyMs:-3.962,
  trayM:1.21,offsetM:.002,freeFallS:.404,hit:1
});
assert.deepEqual(p.measure(accept(accept(done,release),finish)),first);
assert.equal(p.measure(accept(done,setting('speedMs',1))),null);
assert.deepEqual(accept(done,reset),ready);
const miss=accept(accept(accept(done,setting('targetCm',140)),release),finish);
assert.equal(p.measure(miss).hit,0);
assert.equal(p.measure(miss).offsetM,-.188);
assert.equal(p.measure(miss).timeS,first.timeS);

// Sample every selectable height and speed. Obtain fall time independently
// from energy and average speed. Integrate each flight from velocity samples.
let count=0;
for(let cm=20;cm<=100;cm++){
  const h=cm/100;
  const verticalSpeed=Math.sqrt(2*9.81*h);
  const expectedTime=2*h/verticalSpeed;
  for(let tick=10;tick<=65;tick++){
    const v=tick/20;
    const state={heightCm:cm,speedMs:v,targetCm:121,phase:'ready'};
    const plan=simulate(state);
    close(plan.duration,expectedTime);
    close(plan.rangeM,v*expectedTime);
    assert.ok(plan.rangeM<=1.5);
    assert.deepEqual(plan.at(-1),{x:0,y:h,vx:v,vy:0});
    const landing=plan.at(plan.duration);
    assert.deepEqual(plan.at(plan.duration+.1),landing);
    assert.equal(landing.y,0);
    close(landing.x,plan.rangeM);
    close(landing.vy,-verticalSpeed);
    const dt=expectedTime/12;
    let x=0,y=h,vy=0;
    for(let i=1;i<=12;i++){
      x+=v*dt;
      y+=(vy-9.81*dt/2)*dt;
      vy-=9.81*dt;
      const point=plan.at(i*dt);
      close(point.x,x);close(point.y,y);
      close(point.vx,v);close(point.vy,vy);
    }
    const values=p.measure(accept(accept(state,release),{type:'finish',elapsedS:expectedTime}));
    assert.equal(values.timeS,values.freeFallS);
    assert.equal(values.rangeM,+x.toFixed(3));
    count++;
  }
}

// Verify both edges using a synthetic height that gives exactly 120 cm of
// range. It is intentionally between two notches of the student height dial.
for(const targetCm of [115.999,116,124,124.001]){
  const plan=simulate({...ready,heightCm:78.48,targetCm});
  close(plan.offsetCm,120-targetCm);
  assert.equal(plan.hit,targetCm===116||targetCm===124);
}
const nearEdge=p.measure({heightCm:21,speedMs:1.45,targetCm:26,phase:'done'});
assert.equal(nearEdge.offsetM,.04);
assert.equal(nearEdge.hit,0,'A 4.0025 cm miss cannot be rounded into a hit');

// The shared replay must not mutate the saved trial or duplicate readings.
const session=createPracticeSession(p), run=session.runs[0];
run.state=done;
run.readings=[done,miss].map(state=>({state,values:p.measure(state),recordedAt:'2026-01-02T03:04:05.000Z'}));
const saved=serializePracticeSession(session);
const queue=new Map();
let id=0;
const clock={
  setTimeout(fn){queue.set(++id,fn);return id},
  clearTimeout(n){queue.delete(n)},
  setPreview(){},
  delivering:true,speed:.25
};
const replay=createReplay({clock,practice:p,current:()=>run.state,apparatus:()=>null,
  draw:s=>assert.ok(p.validate(s)),onCycle(){}});
replay.accepted(ready,flying,release);
replay.accepted(flying,done,finish);
replay.toggle();
queue.get(id)();
assert.deepEqual(replay.state(),flying);
assert.equal(replay.intercept(finish),true);
replay.stop();
assert.deepEqual(replay.state(),done);
assert.equal(serializePracticeSession(session),saved);
assert.deepEqual(parsePracticeSession(saved,p),session);
const csv=exportPracticeCSV(session,p);
assert.equal(csv.split('\r\n').length,3);
for(const {key,unit} of p.columns){
  assert.ok(csv.includes(`"${key} (${unit})"`));
  const bad=JSON.parse(saved);
  bad.runs[0].readings[0].values[key]+=1;
  assert.throws(()=>parsePracticeSession(JSON.stringify(bad),p),/Reading/);
}
console.log('PASS paired horizontal launch: '+count+' flights, free fall, target edges, reset, repeat, replay, CSV and JSON.');
