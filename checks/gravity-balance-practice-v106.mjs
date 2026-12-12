import assert from 'node:assert/strict';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
import {fractionDistance,distanceFraction,forceRanges,forceResolution,practice} from '../dist/l3/gravity-balance-practice.js';

function apply(state,action){
  const result=practice.apply(state,action);
  assert.ok(result.state,JSON.stringify(action));
  assert.ok(practice.validate(result.state));
  return result.state;
}
const act=(s,type,argument={})=>apply(s,{type,...argument});
const blocked=(state,action)=>assert.equal(practice.apply(state,action).state,undefined);
const setting=(state,key,value)=>act(state,'setting',{key,value});
const initial=practice.initial();
blocked(initial,{type:'sample'});
blocked(initial,{type:'zero'});
blocked(initial,{type:'move'});
blocked(initial,{type:'setting',key:'distance',value:3001});
blocked(initial,{type:'setting',key:'m1',value:0});
blocked(initial,{type:'range',value:forceRanges.length});
const fitted=act(act(initial,'install',{part:'test'}),'install',{part:'source'});
blocked(act(fitted,'move'),{type:'zero'});
blocked(act(fitted,'disturbance'),{type:'zero'});
const baseline=act(act(fitted,'zero'),'move');
blocked(act(baseline,'disturbance'),{type:'sample'});
blocked(setting(baseline,'m2',301),{type:'sample'});

let sample;
const counts={overlap:0,strong:0,weak:0,captured:0};
for(const A of [1,20,200,1000,5000]) for(const B of [1,16,300,700,5000]) {
  const tared=act(setting(setting(fitted,'m1',A),'m2',B),'zero');
  for(const rTicks of [4,5,10,20,37,100,200,400,1200,3000]) {
    const r=rTicks/200, a=A/10,b=B/10;
    assert.ok(Math.abs(fractionDistance(distanceFraction(r))-r)<1e-12);
    const force=6.67430e-11*a*b/(r*r)*1e6;
    const sphereVolume=mass=>mass/19300;
    const radius=mass=>(sphereVolume(mass)/(4*Math.PI/3))**(1/3);
    for(let range=0;range<forceRanges.length;range++){
      let state=act(act(setting(tared,'distance',rTicks),'range',{value:range}),'move');
      const issue=r<=radius(a)+radius(b)?'overlap':force>forceRanges[range]?'strong':force<forceResolution(range)?'weak':'captured';
      counts[issue]++;
      if(issue!=='captured'){blocked(state,{type:'sample'});continue;}
      assert.equal(practice.measure(state),null);
      state=act(state,'sample');
      blocked(state,{type:'finish',seconds:1.99});
      blocked(state,{type:'range',value:range});
      state=act(state,'finish',{seconds:2});
      const row=practice.measure(state), division=forceRanges[range]/20000;
      assert.ok(Math.abs(row.forceUN-force)<=division/2+5.1e-10);
      assert.ok(Math.abs(row.ratio-row.forceUN*r*r)<=5.1e-10);
      assert.ok(Math.abs(row.inverseSquare-r**-2)<=Math.max(1,r**-2)*5.1e-10);
      assert.equal(row.distance,r);
      assert.equal(row.resolutionUN,division);
      assert.ok(practice.validateReading(state,row));
      assert.ok(!practice.validateReading(state,{...row,forceUN:row.forceUN+1}));
      const retry=act(act(state,'sample'),'finish',{seconds:2});
      assert.deepEqual(practice.measure(retry),row);
      sample={state,values:row,recordedAt:'2026-12-04T00:00:00.000Z'};
    }
  }
}
const session=createPracticeSession(practice);
session.runs[0].readings.push(sample);
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
console.log('PASS gravity balance:',counts,'inverse-square oracle, tungsten contact, calibrated range, repeat and persistence');
