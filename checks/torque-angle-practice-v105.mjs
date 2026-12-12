import assert from 'node:assert/strict';
import {practice} from '../dist/l3/torque-angle-practice.js';

let state=practice.initial();
function apply(action){
  const result=practice.apply(state,action);
  assert.ok(result.state,JSON.stringify(action));
  state=result.state;
  assert.ok(practice.validate(state));
}
for(const part of ['arm','tether','meter']){
  assert.equal(practice.apply(state,{type:'read'}).state,undefined);
  apply({type:'part',part});
}
assert.equal(practice.apply(state,{type:'slide',value:301}).state,undefined);
assert.equal(practice.apply(state,{type:'pull',force:60,angle:91}).state,undefined);
let cases=0;
for(const distance of [20,42,80,100,168,206,300]){
  for(const force of [0,1,10,23,48,60]){
    for(const angle of [0,1,15,30,45,60,85,90]){
      apply({type:'slide',value:distance});
      apply({type:'pull',force,angle});
      assert.equal(practice.measure(state),null);
      apply({type:'read'});
      const row=practice.measure(state);
      const horizontal=distance/100, transverse=Math.cos(Math.PI*(90-angle)/180);
      assert.ok(Math.abs(row.armM-horizontal*transverse)<=.00051);
      assert.ok(Math.abs(row.perpendicularN-force*transverse/2)<=.00051);
      assert.ok(Math.abs(row.torqueNm-(force/2)*horizontal*transverse)<=.00051);
      assert.ok(practice.validateReading(state,row));
      assert.ok(!practice.validateReading(state,{...row,torqueNm:row.torqueNm+.1}));
      cases++;
    }
  }
}
console.log(`PASS torque angle: ${cases} independent torque, moment-arm and transverse-force observations`);
