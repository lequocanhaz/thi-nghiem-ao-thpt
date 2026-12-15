import assert from 'node:assert/strict';
import {practice as p,motion,parts} from '../dist/l3/newton-dynamics-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const apply=(s,a)=>{
  const next=p.apply(s,a).state;
  assert.ok(p.validate(next),JSON.stringify(a));
  return next;
};
const reject=(s,action)=>assert.equal(p.apply(s,action).state,undefined);
const approx=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} != ${y}`);
let ready=p.initial();
assert.equal(p.id,'newton');
assert.notEqual(p.sessionKey,'quanh-practice-newton-v1');
for(const part of parts){
  assert.equal(p.measure(ready),null);
  reject(ready,{type:'release'});
  for(const wrong of parts)if(wrong!==part)reject(ready,{type:'attach',part:wrong});
  ready=apply(ready,{type:'attach',part});
}
for(const value of [24,66,45.5,null,'36',Infinity])reject(ready,{type:'setting',key:'b',value});
const changed=apply(ready,{type:'move',from:'load',to:'hung'});
assert.equal(motion(changed).total,motion(ready).total);
assert.ok(motion(changed).a>motion(ready).a);
const heavier=apply(changed,{type:'move',from:'bank',to:'load'});
approx(motion(heavier).force,motion(changed).force);
assert.ok(motion(heavier).a<motion(changed).a);
reject(heavier,{type:'move',from:'bank',to:'load'});
reject(ready,{type:'move',from:'load',to:'constructor'});
assert.deepEqual(apply(heavier,{type:'disassemble'}),p.initial());
assert.ok(!p.validate({...ready,recorded:true}));
assert.ok(!p.validate({...ready,load:5}));
let valid=0,blocked=0;
for(let load=0;load<=6;load++)for(let hung=0;hung<=6-load;hung++)for(let b=25;b<=65;b++){
  const moving=apply({...ready,load,hung,b},{type:'release'});
  const r=motion(moving);
  const M=.25+.01*load,m=.02+.01*hung;
  // Independent balance of forces and energy at each flag edge.
  const a=9.81/(1+M/m),v=x=>Math.sqrt(2*a*x);
  approx(r.a,a);approx(r.force,m*9.81);approx(r.tension,m*(9.81-a));
  approx(r.duration,v(.68)/a);approx(r.at(r.duration*2),.68);
  approx(r.at(r.duration/2),.17);approx(r.at(-1),0);
  for(const [gate,x] of [[r.A,.18],[r.B,b/100]]){
    approx(gate.v,(v(x)+v(x+.05))/2);
    approx(gate.blocked,.1/(v(x)+v(x+.05)));
  }
  reject(moving,{type:'finish',elapsedS:r.duration*.9});
  reject(moving,{type:'move',from:'hung',to:'bank'});
  reject(moving,{type:'setting',key:'b',value:40});
  assert.equal(p.measure(moving),null);
  const done=apply(moving,{type:'finish',elapsedS:r.duration}),reading=p.measure(done);
  if(b>=63){assert.equal(reading,null);blocked++;continue}
  valid++;
  approx(r.measured,a);
  assert.equal(reading.acceleration,+a.toFixed(3));
  assert.ok(p.validateReading(done,reading));
  assert.ok(!p.validateReading(done,{...reading,intervalMs:0}));
}
assert.equal(valid,1064);assert.equal(blocked,84);
const session=createPracticeSession(p),run=session.runs[0];
run.state=ready;
for(let n=0;n<2;n++){
  const moving=apply(run.state,{type:'release'});
  const done=apply(moving,{type:'finish',elapsedS:motion(moving).duration});
  assert.ok(p.canRecord(done));
  run.state=p.afterRecord(done);
  run.readings.push({state:run.state,values:p.measure(done),recordedAt:new Date().toISOString()});
}
const saved=parsePracticeSession(serializePracticeSession(session),p);
assert.equal(saved.runs[0].readings.length,2);
assert.equal(saved.runs[0].readings[0].values.acceleration,1.226);
assert.equal(p.canRecord(saved.runs[0].state),false);
assert.deepEqual(apply(saved.runs[0].state,{type:'reset'}),ready);
run.readings[0].values.speedA=200;
assert.throws(()=>parsePracticeSession(serializePracticeSession(session),p));
console.log('PASS Newton II: 7 assembly steps, 1064 valid trials, 84 blocked readings, repeat and restore.');
