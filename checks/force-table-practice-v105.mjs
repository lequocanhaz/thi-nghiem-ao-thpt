import assert from 'node:assert/strict';
import {createPractice} from '../dist/l3/force-table-practice.js';

const round=n=>Math.round(n*1e3)/1e3;
let cases=0;
for(const id of ['vector_sum','vector_components']){
  const practice=createPractice(id), sum=id==='vector_sum';
  let state=practice.initial();
  assert.equal(practice.measure(state),null);
  assert.equal(practice.apply(state,{type:'read'}).state,undefined);
  assert.equal(practice.apply(state,{type:'pull',part:'first',force:12,angle:20}).state,undefined);
  function apply(action){
    const result=practice.apply(state,action);
    assert.ok(result.state,JSON.stringify(action));
    state=result.state;
    assert.ok(practice.validate(state));
  }
  for(const part of sum?['first','second','meter']:['first','sensorX','sensorY'])apply({type:'part',part});
  for(const a of [0,1,6,19,41,59,60]){
    for(const b of sum?[0,1,8,31,59,60]:[0]){
      for(const angle of [0,1,15,30,45,60,75,89,90]){
        apply({type:'set',key:'forceA',value:a});
        if(sum)apply({type:'set',key:'forceB',value:b});
        apply({type:'set',key:'angle',value:angle});
        assert.equal(practice.measure(state),null);
        apply({type:'read'});
        const rad=angle*Math.acos(-1)/180;
        const {fx,fy,result}=practice.measure(state);
        assert.ok(Math.abs(fx-round(sum?(a+b*Math.cos(rad))/2:a*Math.cos(rad)/2))<=.00101);
        assert.ok(Math.abs(fy-round((sum?b:a)*Math.sin(rad)/2))<=.00101);
        const expected=sum?Math.sqrt(a*a+b*b+2*a*b*Math.cos(rad))/2:a/2;
        assert.ok(Math.abs(result-round(expected))<=.00101);
        assert.ok(practice.validateReading(state,practice.measure(state)));
        assert.ok(!practice.validateReading(state,{...practice.measure(state),result:result+1}));
        cases++;
      }
    }
  }
  assert.equal(practice.apply(state,{type:'set',key:'angle',value:91}).state,undefined);
}
console.log(`PASS force table: ${cases} independent readings, prerequisites, endpoint and repeat checks`);
