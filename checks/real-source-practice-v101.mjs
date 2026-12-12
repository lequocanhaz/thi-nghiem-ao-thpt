import assert from 'node:assert/strict';
import {practice} from '../dist/l3/real-source-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
function act(s,type,action={}){
  const result=practice.apply(s,{type,...action});
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function rejected(s,type,expected,action={}){
  const result=practice.apply(s,{type,...action});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],expected);
}
const set=(s,knob,value)=>act(s,'setting',{knob,value});
const clip=(state,probe,post)=>act(state,'probe',{clip:probe,post});
const init=practice.initial();
rejected(init,'read',/source/i);
const source=act(init,'source');
rejected(source,'switch',/external load/i);
rejected(source,'read',/both/i);
const positive=clip(source,'positive','pos');
rejected(clip(positive,'negative','pos'),'read',/same/i);
const ready=clip(positive,'negative','neg');
const loaded=act(ready,'load');
rejected(clip(loaded,'negative','r1'),'read',/across/i);
assert.deepEqual(practice.measure(act(ready,'read')),{
  currentA:0,terminalV:6,emfV:6,internalOhm:1,loadOhm:5,closed:0,loadW:0,lostW:0
});
const zero=act(loaded,'switch');
rejected(zero,'source',/open/i);
rejected(zero,'setting',/open/i,{knob:'resistance',value:100});
rejected(zero,'setting',/unavailable/i,{knob:'loadOhm',value:3});

function close(observed,expected){
  assert.ok(Math.abs(observed-expected)<5.1e-8*Math.max(1,Math.abs(expected)),observed+' != '+expected);
}
let cases=0;
for(const emf of [10,600,1335,6000]){
  for(const internal of [1,5,100,2500]){
    for(const external of [2,500,3502,10000]){
      const active=set(set(set(loaded,'emf',emf),'resistance',internal),'loadOhm',external);
      for(const closed of [false,true]){
        for(const reversed of [false,true]){
          const model=closed?act(active,'switch'):active;
          const paired=reversed?clip(clip(model,'positive','neg'),'negative','pos'):model;
          const read=act(paired,'read');
          const row=practice.measure(read);
          const e=emf/100,r=internal/100,l=external/100;
          const i=closed?e/(r+l):0;
          close(row.currentA,i);
          close(row.terminalV,(reversed?-1:1)*(e-r*i));
          close(row.loadW,i*i*l);
          close(row.lostW,i*i*r);
          assert.equal(row.closed,Number(closed));
          assert.ok(practice.validateReading(read,row));
          assert.ok(!practice.validateReading(read,{...row,terminalV:row.terminalV+.01}));
          assert.equal(practice.measure(clip(read,'positive',null)),null);
          cases++;
        }
      }
    }
  }
}
const state=act(zero,'read');
const session=createPracticeSession(practice);
session.runs[0].state=state;
session.runs[0].readings.push({recordedAt:new Date().toISOString(),values:practice.measure(state),state});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/terminalV \(V\)/);
console.log('PASS real source:',cases,'independent open/closed, energy and probe readings plus session and invalid-state checks.');
