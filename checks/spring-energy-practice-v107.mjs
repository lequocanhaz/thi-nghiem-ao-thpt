import assert from 'node:assert/strict';
import {practice} from '../dist/l3/spring-energy-practice.js';

let state=practice.initial();
function apply(action){
  const result=practice.apply(state,action);
  assert.ok(result.state,JSON.stringify(action));
  state=result.state;
  assert.ok(practice.validate(state));
}
assert.equal(practice.apply(state,{type:'pull',value:12}).state,undefined);
assert.equal(practice.apply(state,{type:'read'}).state,undefined);
apply({type:'spring'});
apply({type:'sensor'});
apply({type:'pull',value:11});
assert.equal(practice.apply(state,{type:'zero'}).state,undefined);
assert.equal(practice.apply(state,{type:'read'}).state,undefined);
apply({type:'pull',value:0});

let cases=0;
for(const stiffness of [10,22,50,91,132,186,200]){
  apply({type:'stiffness',value:stiffness});
  apply({type:'zero'});
  for(const centimetres of [0,1,2,5,9,14,20,27,32,41,47,50]){
    apply({type:'pull',value:centimetres});
    assert.equal(practice.measure(state),null);
    apply({type:'read'});
    const data=practice.measure(state);
    const displacement=centimetres/100;
    let work=0;
    for(let strut=0;strut<40;strut++){
      work+=stiffness*displacement*(strut+.5)/40*displacement/40;
    }
    assert.ok(Math.abs(data.workJ-work)<=.00005001);
    assert.ok(Math.abs(data.forceN-stiffness*displacement)<=.00005001);
    assert.ok(Math.abs(data.meanForceN-data.forceN/2)<=.00005001);
    assert.ok(practice.validateReading(state,data));
    cases++;
  }
  apply({type:'pull',value:0});
}
console.log(`PASS spring energy: ${cases} independent force integrals, zero-tension boundary, guard and repeat`);
