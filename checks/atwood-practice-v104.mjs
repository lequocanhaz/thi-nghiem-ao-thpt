import assert from 'node:assert/strict';
import {practice} from '../dist/l3/atwood-practice.js';

const ready={...practice.initial(),left:true,right:true,gate:'right',zero:true};
assert.equal(practice.apply(practice.initial(),{type:'release'}).state,undefined);
assert.equal(practice.apply({...ready,gate:'left'},{type:'release'}).state,undefined);
assert.equal(practice.apply({...ready,zero:false},{type:'release'}).state,undefined);
let checked=0;
const masses=[2,15, ...Array.from({length:29},(_,i)=>20+10*i),1499,1500];
for(const m1 of masses)for(const m2 of masses)for(const distance of [10,40,90]){
  const setup={...ready,m1,m2,distance,gate:m1>m2?'left':'right'};
  const run=practice.apply(setup,{type:'release'}).state;
  if(m1===m2){assert.equal(run,undefined);continue;}
  const acc=9.81*(m2-m1)/(m2+m1);
  const time=Math.sqrt(distance*.02/Math.abs(acc));
  assert.equal(practice.apply(run,{type:'hit',seconds:time*.95}).state,undefined);
  assert.equal(practice.apply(run,{type:'mass',key:'m2',value:10}).state,undefined);
  const finish=practice.apply(run,{type:'hit',seconds:time+.001}).state;
  const row=practice.measure(finish);
  assert.ok(Math.abs(row.timeS-time)<=.000051);
  assert.ok(Math.abs(row.acceleration-acc)<=.000051);
  const tension=m1*.01*(9.81+acc);
  assert.ok(Math.abs(row.tensionN-tension)<=.000051);
  assert.ok(practice.validateReading(finish,row));
  assert.ok(!practice.validateReading(finish,{...row,timeS:row.timeS+.001}));
  checked++;
}
console.log(`PASS Atwood ${checked} independent flight readings, both directions, equal masses, blocked gates and boundaries.`);
