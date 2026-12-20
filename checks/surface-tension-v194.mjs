import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {practice,peakForce,tension,trace,breakAt} from '../dist/l3/surface-tension-practice.js';
const {initial,change,reject,notebook}=testing(practice);
reject(initial,fit('ring'),fit('tare'),fit('read'),'tare','dip','start','read','finish',
  set('diameterMm',19),set('diameterMm',61),set('tempC',9),set('tempC',41),set('liquid',0),set('liquid','1'));
const dry=change(initial,fit('gauge'),fit('ring'),fit('dish'));
reject(dry,'dip','start','read',fit('gauge'));
const tared=change(dry,'tare');
reject(tared,'start','read');
const immersed=change(tared,'dip');
reject(immersed,'tare','read',fit('dish'),set('diameterMm',50),set('tempC',24),set('liquid',2));
assert.deepEqual(change(immersed,'dip'),tared);
const pulling=change(immersed,'start');
reject(pulling,'dip','start','read',fit('ring'),set('liquid',1));
assert.deepEqual(change(pulling,'stop'),tared);
const held=change(pulling,'finish');
assert.equal(practice.measure(held),null);
const first=change(held,'read');
assert.deepEqual(practice.measure(first),{diameterMm:40,forceMn:18.28,gammaMnM:72.73,liquid:1,temperatureC:20});
assert.deepEqual(change(first,'dip','start','finish','read'),first);
const swapped=change(first,set('diameterMm',30));
reject(swapped,'dip','start','read');
const second=change(swapped,'tare','dip','start','finish','read');
assert.equal(practice.measure(second).forceMn,13.71);
assert.equal(practice.measure(second).gammaMnM,72.73);
notebook(first,second);
for(const invalid of [{gauge:false},{liquid:9},{ring:false},{tare:false},{dipped:true},{dish:false},{peakMn:4},
  {tempC:23},{diameterMm:30},{phase:'idle'},{peakMn:'18.28'}]){
  assert.equal(practice.validate({...first,...invalid}),false,JSON.stringify(invalid));
}
const heat=change(first,set('tempC',40));
reject(heat,'start','read');
assert.equal(heat.peakMn,0);
assert.equal(practice.measure(heat),null);
// Tabulated water values from IAPWS R1-76. Use the full two circumferences
// in mm and convert the force reading back with no access to model helpers.
let cases=0;
for(const [liquid,table] of [[1,[[10,74.22],[20,72.74],[30,71.19],[40,69.60]]],
                             [2,[[10,23.222],[20,22.39],[30,21.558],[40,20.726]]]]){
  let previous=Infinity;
  for(const [temperature,sigma] of table){
    const start=change(tared,set('liquid',liquid),set('tempC',temperature));
    close(tension(start),sigma,.011);assert.ok(tension(start)<previous);previous=tension(start);
    for(let d=20;d<=60;d++){
      const setup=change(start,set('diameterMm',d),'tare','dip');
      const state=change(setup,'start','finish','read');
      const row=practice.measure(state);
      close(row.forceMn,2*Math.PI*d*sigma/1000,.01);
      close(row.gammaMnM,1000*row.forceMn/(2*Math.PI*d),.00501);
      assert.equal(row.temperatureC,temperature);assert.equal(row.liquid,liquid);
      assert.equal(trace(setup,0),0);close(trace(setup,breakAt),peakForce(state));
      assert.ok(trace(setup,.5)>0&&trace(setup,.5)<row.forceMn);
      assert.equal(trace(setup,breakAt+.001),0);
      cases++;
    }
  }
}
console.log('PASS',cases,'ring pulls, dry tare, film rupture, repeat, immersion interlocks and notebook');
