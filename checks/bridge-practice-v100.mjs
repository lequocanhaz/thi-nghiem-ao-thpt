import assert from 'node:assert/strict';
import {bridgePractice as bridge,unbalanced_bridgePractice as loadedBridge} from '../dist/l3/bridge-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function send(practice,state,type,argument={}) {
  return practice.apply(state,{type,...argument});
}
function accept(practice,state,type,argument) {
  const result=send(practice,state,type,argument);
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function reject(practice,state,type,message,argument) {
  const result=send(practice,state,type,argument);
  assert.equal(result.state,undefined);
  assert.match(result.message[1],message);
}
const res=['r1','r2','r3','r4'];
const set=(practice,state,key,value)=>accept(practice,state,'setting',{key,value});
const probe=(practice,state,key,node)=>accept(practice,state,'place',{probe:key,node});
const attach=(practice,state)=>probe(practice,probe(practice,state,'red','A'),'black','B');
const slots=practice=>res.reduce((state,key)=>accept(practice,state,'fit',{key}),practice.initial());
const tolerance=.000500001;
const close=(a,b)=>assert.ok(Math.abs(a-b)<tolerance,a+' differs from '+b);

for (const practice of [bridge,loadedBridge]) {
  const blank=practice.initial();
  reject(practice,blank,'power',/all four/);
  reject(practice,blank,'read',/Switch on/);
  reject(practice,blank,'setting',/before adjusting/,{key:'r1',value:60});
  assert.equal(practice.measure(blank),null);
  const assembled=slots(practice);
  const on=accept(practice,assembled,'power');
  reject(practice,on,'fit',/Switch off/,{key:'r4'});
  reject(practice,on,'read',/Connect both/);
  reject(practice,probe(practice,probe(practice,on,'red','A'),'black','A'),'read',/one node/);
  reject(practice,probe(practice,probe(practice,on,'red','B'),'black','A'),'read',/reversed/);
  reject(practice,probe(practice,probe(practice,on,'red','P'),'black','N'),'read',/two midpoints/);
  const ready=attach(practice,on);
  assert.equal(practice.measure(ready),null);
  const read=accept(practice,ready,'read');
  assert.ok(practice.measure(read));
  assert.ok(practice.validateReading(read,practice.measure(read)));
  assert.equal(practice.measure(probe(practice,read,'red','P')),null);
  assert.equal(practice.measure(set(practice,read,'r4',30)),null);
  assert.equal(practice.measure({...read,red:'P'}),null);
  const session=createPracticeSession(practice);
  session.runs[0].state=read;
  session.runs[0].readings.push({recordedAt:'2026-12-02T00:00:00.000Z',values:practice.measure(read),state:read});
  const recovered=parsePracticeSession(serializePracticeSession(session),practice);
  assert.deepEqual(recovered,session);
  assert.match(exportPracticeCSV(recovered,practice),/r4 \(Ω\)/);
  session.runs[0].readings[0].values.aV+=.001;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}

function take(practice,state) {
  const read=accept(practice,state,'read');
  return practice.measure(read);
}

const idealReady=attach(bridge,accept(bridge,slots(bridge),'power'));
let idealCount=0;
for (const u of [.1,6,12,60]) {
  for (const r1 of [.5,20,500]) for (const r2 of [.5,40,500]) {
    for (const r3 of [.5,30,500]) for (const r4 of [.5,60,500]) {
      let state=set(bridge,idealReady,'sourceV',u);
      for (const [key,value] of Object.entries({r1,r2,r3,r4})) state=set(bridge,state,key,value);
      const row=take(bridge,state);
      const a=u/(r1/r2+1),b=u/(r3/r4+1);
      close(row.aV,a);
      close(row.bV,b);
      close(row.differenceV,a-b);
      idealCount++;
    }
  }
}

const finiteReady=attach(loadedBridge,accept(loadedBridge,slots(loadedBridge),'power'));
reject(loadedBridge,finiteReady,'setting',/unavailable/,{key:'sourceV',value:10});
let finiteCount=0;
for (const meterOhm of [1,25,100,500,2500]) {
  for (const r1 of [1,30,500]) for (const r2 of [1,40,500]) {
    for (const r3 of [1,50,500]) for (const r4 of [1,60,500]) {
      let state=set(loadedBridge,finiteReady,'meterOhm',meterOhm);
      for (const [key,value] of Object.entries({r1,r2,r3,r4})) state=set(loadedBridge,state,key,value);
      const row=take(loadedBridge,state);
      // Solve the independent two-node conductance matrix by Cramer's rule.
      const a=1/r1+1/r2+1/meterOhm;
      const d=1/r3+1/r4+1/meterOhm;
      const entry=-1/meterOhm;
      const det=a*d-entry*entry;
      const va=(12/r1*d-entry*12/r3)/det;
      const vb=(a*12/r3-entry*12/r1)/det;
      close(row.aV,va);
      close(row.bV,vb);
      close(row.meterMa,(va-vb)/meterOhm*1000);
      close(row.openDifferenceV,12*r2/(r1+r2)-12*r4/(r3+r4));
      finiteCount++;
    }
  }
}
assert.equal(take(bridge,set(bridge,idealReady,'r4',60)).differenceV,0);
assert.equal(take(bridge,set(bridge,idealReady,'r4',90)).differenceV,-.5);
for (const meterOhm of [1,100,2500]) {
  const balance=set(loadedBridge,set(loadedBridge,finiteReady,'r1',25),'r4',80);
  assert.equal(take(loadedBridge,set(loadedBridge,balance,'meterOhm',meterOhm)).meterMa,0);
}
console.log('PASS Wheatstone and loaded bridge:',idealCount,'independent ideal cases and',finiteCount,'independent nodal cases');
