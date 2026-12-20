import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {practice,flow} from '../dist/l3/reynolds-practice.js';
const {initial,change,reject,notebook}=testing(practice);
reject(initial,'start','water','read',fit('dye'),set('flowMlS',0),set('flowMlS',81),set('collectTime',21),set('tempC',25));
const rig=change(initial,fit('pipe'),fit('dye'),fit('cylinder'));
reject(rig,'inject',fit('pipe'));
const wet=change(rig,'water');
reject(wet,'start',fit('cylinder'));
const ready=change(wet,'inject');
const rows=[];
for(const [temp,nu] of [[10,1.307],[20,1.004],[30,.801],[40,.658]]){
  const s=change(ready,set('tempC',temp));
  for(const re of [2299.99,2300.01,3999.99,4000.01]){
    const q=re*nu*Math.PI*10/4000;
    assert.equal(flow(s,q).regime,re<2300?1:re<4000?2:3);
  }
  for(let q=1;q<=80;q++){
    const active=change(s,set('flowMlS',q),'start');
    reject(active,'read','start','inject','water',set('tempC',10));
    assert.equal(change(active,'stop').volumeMl,0);
    const state=change(active,'finish','read');
    const row=practice.measure(state);
    // 1 mL = 1000 mm³. Divide collected volume by area and time.
    const speed=1000*q/(25*Math.PI),re=speed*10/nu;
    assert.deepEqual(row,{flowMlS:q,re:Math.round(re),regime:re<2300?1:re<4000?2:3,volumeMl:5*q,
      timeS:5,diameterMm:10,velocity:Number((speed/1000).toFixed(5)),tempC:temp,nu});
    assert.equal(practice.validate({...state,volumeMl:5*q+1}),false);
    rows.push(state);
  }
}
const full=change(ready,set('flowMlS',25),set('collectTime',20),'start','finish','read');
assert.equal(practice.measure(full).volumeMl,500);
assert.deepEqual(change(full,'start','finish','read'),full);
reject(change(full,set('flowMlS',26)),'start');
assert.equal(practice.measure(change(full,'water')),null);
notebook(rows[0],full);
console.log('PASS 320 water flow readings, transition limits, overflow, repeatability and notebook');
