import assert from 'node:assert/strict';
import {practice as rc} from '../dist/l3/capacitor-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

let s=rc.initial();
function act(type,options={}){
  const result=rc.apply(s,{type,...options});
  assert.ok(rc.validate(result.state),JSON.stringify(result));
  s=result.state;
}
const wire=(lead,terminal)=>act('connect',{lead,terminal});
const flip=mode=>act('switch',{mode});
const stop=(quarters,turns=0,firstEnd=20)=>act('time',{quarters,turns,firstEnd});
const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-12,v+' != '+w);
assert.ok(rc.apply(s,{type:'fit',part:'meter'}).message);
for(const part of ['selector','resistor','capacitor','meter']){
  assert.ok(rc.apply(s,{type:'connect',lead:'blue',terminal:'positive'}).message);
  act('fit',{part});
}
wire('orange','common');wire('blue','positive');wire('probe','output');wire('red','ground');
flip('charge');
for(const quarters of [-.01,NaN,Infinity,41])assert.ok(rc.apply(s,{type:'time',quarters}).message);
for(const turns of [-1,1.5,Infinity])assert.ok(rc.apply(s,{type:'time',quarters:0,turns}).message);
stop(1.235);
const expected=6*(1-Math.exp(-1.235/4));
close(rc.preview(s).uc,expected);
assert.equal(rc.measure(s).timeS,.6175);
flip('discharge');
close(rc.preview(s).uc,expected);
close(rc.preview(s).current,-expected/2000);
stop(4);
close(rc.preview(s).uc,expected/Math.E);
flip('off');
close(rc.preview(s).uc,expected/Math.E);
close(rc.preview(s).current,0);
act('reset');flip('charge');
const origin=s;
for(const turns of [1,2,3,10,11,12,51,500,501]){
  s=origin;
  stop(2.5,turns,32);
  let u=0,phase=1;
  for(let i=0;i<turns;i++){
    u=6*phase+(u-6*phase)*Math.exp(i===0?-8:-5);
    phase=1-phase;
  }
  close(s.startV,u);
  close(rc.preview(s).uc,6*phase+(u-6*phase)*Math.exp(-.625));
  assert.equal(rc.measure(s).mode,phase?1:-1);
}
const saved=rc.afterRecord(s);
assert.ok(rc.validate(saved)&&!rc.canRecord(saved));
s=saved;
act('resume',{quarters:s.quarters});
assert.equal(rc.measure(s),null);
stop(3);
assert.equal(rc.canRecord(s),true);
assert.equal(rc.measure(saved).mode,-1);

// An authentic pre-assembly snapshot has neither kit nor saved.
const old={switchMode:'charge',quarters:4,startV:0,sampled:true,supplyV:6,resistanceOhm:2000,
  capacitanceUf:1000,links:{orange:'common',blue:'positive',probe:'positive'}};
const session=createPracticeSession(rc);
session.runs[0].state=old;
session.runs[0].readings.push({state:old,recordedAt:'2026-12-01T11:00:00.000Z',values:{
  timeS:2,voltageV:3.793,currentMa:1.104,energyMj:7.192,supplyV:6,resistanceOhm:2000,capacitanceUf:1000,mode:1}});
const restored=parsePracticeSession(serializePracticeSession(session),rc);
assert.deepEqual(restored,session);
s=restored.runs[0].state;
flip('discharge');
close(s.startV,6*(1-Math.exp(-1)));
act('clear');
assert.deepEqual(s,rc.initial());
console.log('PASS capacitor: manual assembly, fractional clock, continuity, loops up to 501 flips and v98 notebook');
