import assert from 'node:assert/strict';
import {plan,current,collisionModel as lab} from '../dist/l3/collision-model.js';
import {collisionPractice as old} from '../dist/l3/mechanical-events-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
function act(s,type,details={}){
  const result=lab.apply(s,{type,...details});
  assert.ok(lab.validate(result.state),JSON.stringify(result));
  return result.state;
}
function reject(s,type,details={}){
  const result=lab.apply(s,{type,...details});
  assert.equal(result.state,undefined);
  assert.ok(result.message[0]&&result.message[1]);
}

let ready=lab.initial();
for(let i=0;i<5;i++){
  assert.equal(lab.measure(ready),null);
  reject(ready,'start');
  reject(ready,'fit',{index:(i+1)%5});
  reject(ready,'set',{key:'m1',value:1});
  ready=act(ready,'fit',{index:i});
}
assert.equal(ready.step,5);
for(const [key,value] of [['x1',1.44],['x2',2.12],['u1',.831],['u2',-1.21],['m1',.2],['m2',1.25],['e',.8],['step',1],['__proto__',{}]])reject(ready,'set',{key,value});
const apart=act(ready,'set',{key:'u1',value:-.65});
reject(apart,'start');
assert.equal(lab.validate({...apart,phase:'done'}),false);
const active=act(ready,'start');
assert.equal(plan(ready).at(.94).hit,true);
assert.equal(lab.measure(active),null);
reject(active,'set',{key:'e',value:0});
reject(active,'finish',{elapsedS:.5});
assert.deepEqual(act(active,'reset'),ready);
assert.deepEqual(act(active,'clear'),lab.initial());

const done=act(active,'finish',{elapsedS:plan(active).duration});
const first=lab.measure(done);
assert.deepEqual(first,{
  pBefore:.1,pAfter:.1,before1Ms:.8,before2Ms:-.2,after1Ms:-.533,after2Ms:.467,
  mass1Kg:.25,mass2Kg:.5,restitution:1,kBeforeJ:.09,kAfterJ:.09,lostJ:0,timeS:.94,impactM:1.342
});
const recorded=lab.afterRecord(done);
assert.ok(lab.validate(recorded)&&!lab.canRecord(recorded));
assert.equal(lab.canRecord(act(recorded,'set',{key:'m1',value:.25})),false);
assert.deepEqual(lab.measure(act(act(act(recorded,'reset'),'start'),'finish')),first);
const stuck=act(act(act(recorded,'set',{key:'e',value:0}),'start'),'finish');
assert.ok(lab.canRecord(stuck));
assert.equal(lab.measure(stuck).after1Ms,lab.measure(stuck).after2Ms);
assert.ok(lab.measure(stuck).lostJ>0);
assert.deepEqual(act(stuck,'defaults'),ready);

const caseFor=changes=>plan({...ready,m2:.25,x1:.4,x2:1.5,u1:1,u2:0,...changes});
const elastic=caseFor({});
near(elastic.tHit,.92);
near(elastic.v1,0);
near(elastic.v2,1);
near(caseFor({e:.55}).v1,.225);
near(caseFor({m2:.75,e:0}).v2,.25);
near(caseFor({e:0,u2:-1}).after.K,0);
near(caseFor({x2:.70}).tHit,.12);
assert.ok(caseFor({x1:.09,x2:2.11,u2:-1}).valid);
for(const cfg of [{x1:0},{x2:2.12},{x2:.58},{x2:.69},{x2:2.02},{u1:.5,u2:.4},{u1:0},{u1:.5,u2:.8},{e:-.1},{m1:0},{m2:NaN}]){
  const p=caseFor(cfg);
  assert.ok(!p.valid&&p.reason&&p.reasonEn);
}

// Independent impulse calculation, with measurements on both sides of impact.
let tested=0;
const speeds=[-1.2,-.8,-.55,-.22,-.01,0,.01,.09,.33,.67,.8,1.2];
for(const m1 of [.25,.5,.75,1])for(const m2 of [.25,.5,.75,1])
for(const u1 of speeds)for(const u2 of speeds)for(const e of [0,.55,1]){
  const s={...ready,m1,m2,u1,u2,e},p=plan(s);
  if(!p.valid)continue;
  tested++;
  const reduced=m1*m2/(m1+m2),impulse=reduced*(1+e)*(u1-u2);
  near(p.v1,u1-impulse/m1);
  near(p.v2,u2+impulse/m2);
  near(p.before.p,p.after.p);
  near(p.before.K-p.after.K,.5*reduced*(1-e**2)*(u1-u2)**2);
  assert.ok(p.duration-p.tHit>=.12-1e-10&&p.duration-p.tHit<=1.6+1e-10);
  for(const t of [0,p.tHit-1e-6,p.tHit,p.duration]){
    const a=p.at(t);
    assert.equal(a.hit,t>=p.tHit);
    assert.ok(a.x1>=.09-1e-10&&a.x2<=2.11+1e-10&&a.x2-a.x1>=.18-1e-10);
    near(m1*a.v1+m2*a.v2,p.before.p);
    near(m1*a.x1+m2*a.x2,m1*s.x1+m2*s.x2+p.before.p*t);
    if(t===p.tHit)near(a.x2-a.x1,.18);
  }
  const row=lab.measure({...s,phase:'done'});
  assert.equal(row.pBefore,row.pAfter);
  assert.ok(row.lostJ>=0);
}
assert.ok(tested>1000);

// Retain the previous detector readings with their original coordinates.
// Add a new measurement to the same notebook, then restore and export it.
const original=old.initial();
for(const k of Object.keys(original.fitted))original.fitted[k]=true;
original.markerSet={gateA:true,gateB:true};
original.settings.before1Ms=1;
original.phase='sampled';
const session=createPracticeSession(old);
const trial=session.runs[0];
const row=(state,values)=>({recordedAt:'2026-12-17T00:00:00.000Z',state,values});
trial.state=original;
trial.notes.prediction='Động lượng của hệ không đổi.';
trial.readings.push(row(original,old.measure(original)));
const roundtrip=s=>parsePracticeSession(serializePracticeSession(s),lab);
const migrated=roundtrip(session);
assert.deepEqual(migrated,session);
assert.deepEqual(current(migrated.runs[0].state),lab.initial());
assert.deepEqual(act(original,'fit',{index:0}),{...lab.initial(),step:1});
trial.state=recorded;
trial.readings.push(row(done,first));
assert.deepEqual(roundtrip(session),session);
const lines=exportPracticeCSV(session,lab).split('\r\n');
assert.equal(lines.length,3);
assert.ok(lines[1].endsWith('"",""')&&lines[2].endsWith('"0.5","1.62"'));
for(const i of [0,1]){
  const altered=structuredClone(session);
  altered.runs[0].readings[i].values.pAfter+=.01;
  assert.throws(()=>roundtrip(altered),/Reading/);
}
console.log('PASS collision v165 ·',tested,'valid trials, impulse, energy, contact time, limits, assembly, repeated trials and legacy notebook');
