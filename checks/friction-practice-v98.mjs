import assert from 'node:assert/strict';
import {experiments} from '../dist/experiments.js';
import {practice} from '../dist/l3/friction-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function move(state,type,value) {
  const result=practice.apply(state,{type,value});
  assert.ok(result.state,`${type} ${value} was rejected`);
  assert.ok(practice.validate(result.state));
  return result.state;
}
const refused=(state,type,value)=>assert.equal(practice.apply(state,{type,value}).state,undefined,`${type} ${value} should be rejected`);
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.000051,`${actual} vs ${expected}`);
const empty=practice.initial();
assert.ok(experiments.some(e=>e.id==='friction'));
assert.equal(practice.measure(empty),null);
assert.equal(practice.validate({...empty,surface:['smooth']}),false);
assert.equal(practice.validate({...empty,phase:'sampled'}),false);
for(const [type,value] of [['place'],['attach'],['pull'],['force',1],['mass',51],['mass',4],['mass',NaN],['surface','air'],['sample']]) refused(empty,type,value);

function mount(surface,step,massTenths) {
  let s=move(empty,'surface',surface);
  if(surface==='custom') s=move(s,'coefficient',step);
  s=move(s,'mass',massTenths);
  s=move(s,'place');
  refused(s,'force',10);
  refused(s,'pull');
  return move(s,'attach');
}

let staticCases=0, slidingCases=0, endStopCases=0;
for (const [surface,coefficient] of [['smooth',.1],['rough',.3],['custom',0],['custom',.22],['custom',.8]]) {
  for (const massTenths of [5,12,20,35,50]) {
    const ready=mount(surface,Math.round(coefficient*50),massTenths);
    const mass=massTenths/10;
    refused(ready,'force',61);
    refused(ready,'force',-1);
    for(const twiceForce of [0,1,3,7,12,19,30,44,59,60]) {
      const applied=move(ready,'force',twiceForce);
      const pulling=move(applied,'pull');
      assert.equal(practice.measure(pulling),null);
      refused(pulling,'force',10);
      refused(pulling,'surface','smooth');
      refused(pulling,'detach');
      const sampled=move(pulling,'sample');
      const values=practice.measure(sampled);
      const force=twiceForce/2;
      const limitingForce=mass*9.81*coefficient;
      const friction=force<=limitingForce ? force : limitingForce;
      const acceleration=(force-friction)/mass;
      const time=acceleration>10?Math.sqrt(10/acceleration):1;
      assert.equal(values.forceN,force);
      assert.equal(values.massKg,mass);
      assert.equal(values.mu,coefficient);
      close(values.frictionN,friction);
      close(values.acceleration,acceleration);
      close(values.timeS,time);
      close(values.speed,acceleration*time);
      close(values.distanceM,.5*acceleration*time*time);
      assert.ok(values.distanceM<=5);
      if (acceleration>10) endStopCases++;
      if (acceleration===0) staticCases++;
      else slidingCases++;
      assert.equal(practice.measure(move(sampled,'detach')),null);
      assert.equal(practice.measure(move(sampled,'force',0)),null);
      assert.equal(practice.measure(move(sampled,'surface','rough')),null);
      const removed=move(sampled,'remove');
      assert.equal(removed.attached,false);
      assert.equal(removed.placed,false);
      refused(removed,'pull');
    }
  }
}

const small=move(move(move(mount('smooth',5,20),'force',8),'pull'),'sample');
const heavy=move(move(move(mount('custom',40,50),'force',60),'pull'),'sample');
assert.deepEqual(practice.measure(heavy),{forceN:30,acceleration:0,frictionN:30,massKg:5,mu:.8,timeS:1,speed:0,distanceM:0});
const session=createPracticeSession(practice);
session.runs[0].state=heavy;
for(const state of [small,heavy]) session.runs[0].readings.push({state,values:practice.measure(state),recordedAt:'2026-12-01T00:00:00.000Z'});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/frictionN \(N\)/);
session.runs[0].readings[0].values={...session.runs[0].readings[0].values,frictionN:127};
assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
console.log(`PASS friction: ${staticCases} static, ${slidingCases} sliding (${endStopCases} rail-end), assembly/overload rejection and notebook restoration`);
