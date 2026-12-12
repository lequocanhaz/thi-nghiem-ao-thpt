import assert from 'node:assert/strict';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
import {practice,ranges,spans,verticalPose} from '../dist/l3/vertical-circle-practice.js';

function act(state,type,data={}){
  const result=practice.apply(state,{type,...data});
  assert.ok(result.state,JSON.stringify(data));
  assert.ok(practice.validate(result.state));
  return result.state;
}
const setting=(s,key,value)=>act(s,'setting',{key,value});
const blocked=(s,type,data={})=>assert.equal(practice.apply(s,{type,...data}).state,undefined);
const unset=practice.initial();
blocked(unset,'start');
blocked(unset,'install',{part:'load'});
blocked(unset,'zero');
blocked(unset,'setting',{key:'radius',value:510});
blocked(unset,'span',{value:.5});
let armed=unset;
for(const part of ['cord','load','probe'])armed=act(armed,'install',{part});
blocked(armed,'start');
armed=act(armed,'zero');

let sample;
const coverage={slack:0,threshold:0,taut:0,overload:0};
for(const mass of [2,100,500,2500]) for(const radius of [3,10,34,107,436,945,1500]) {
  const r=radius/100,m=mass/100;
  const neededSpan=spans.find(span=>span>=r);
  let ready=act(armed,'span',{value:15});
  ready=act(setting(setting(ready,'mass',mass),'radius',radius),'span',{value:neededSpan});
  for(const speed of [0,40,104,145,227,326,327,328,520,625,1490,3000]){
    const v=speed/50;
    const margin=v*v-9.81*r;
    const tension=Math.max(0,m*margin/r);
    const cordCode=Math.abs(margin)<1e-11?0:Math.sign(margin);
    const input=setting(ready,'speed',speed);
    for(let range=0;range<ranges.length;range++){
      const state=act(input,'range',{value:range});
      if(tension>ranges[range]){blocked(state,'start');coverage.overload++;continue;}
      assert.equal(practice.measure(state),null);
      const playing=act(state,'start');
      blocked(playing,'finish',{progress:.99});
      blocked(playing,'range',{value:range});
      const latched=act(playing,'finish',{progress:1});
      const row=practice.measure(latched), resolution=ranges[range]/20000;
      assert.equal(row.cordMode,cordCode);
      assert.ok(Math.abs(row.tensionN-tension)<=resolution/2+.00005001);
      assert.ok(Math.abs(row.minimumMs-Math.sqrt(9.81*r))<=.000005001);
      assert.ok(Math.abs(row.radialDemand-v*v/r)<=.000005001);
      assert.equal(row.radiusM,r);
      assert.equal(row.divisionN,resolution);
      for(const progress of [.15,.4,.8,1]){
        const pose=verticalPose(latched,progress);
        if(cordCode>=0){
          assert.ok(Math.abs(Math.hypot(pose.x,pose.y)-r)<1e-12);
          assert.equal(pose.slack,0);
        }else{
          assert.ok(Math.hypot(pose.x,pose.y)<r&&pose.slack>0);
          if(v)assert.ok(Math.abs(pose.y-r+4.905*(pose.x/v)**2)<1e-12);
          else assert.equal(pose.x,0);
        }
      }
      coverage[cordCode<0?'slack':cordCode===0?'threshold':'taut']++;
      assert.ok(practice.validateReading(latched,row));
      assert.ok(!practice.validateReading(latched,{...row,tensionN:row.tensionN+1}));
      const repeat=act(act(latched,'start'),'finish',{progress:1});
      assert.deepEqual(practice.measure(repeat),row);
      sample={state:latched,values:row,recordedAt:'2026-12-04T00:00:00.000Z'};
    }
  }
}
assert.ok(Object.values(coverage).every(Boolean));
const session=createPracticeSession(practice);
session.runs[0].readings.push(sample);
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
console.log('PASS vertical circle:',coverage,'independent tension, exact threshold, slack trajectory, repeat and session');
