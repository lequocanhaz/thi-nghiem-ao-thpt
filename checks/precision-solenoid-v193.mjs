import assert from 'node:assert/strict';
import {testing,close,fit,set} from './precision-support.mjs';
import {solenoidPractice as m,fieldReading} from '../dist/l3/precision-solenoid.js';
import {solenoidPractice as old} from '../dist/l3/magnetic-field-practice.js';
const {initial,change,reject,notebook,catalog}=testing(m);
const power='toggle-current',read='read-probe';
const wire=(lead,post)=>({type:'connect-lead',lead,post});
const plus=p=>wire('positive',p),minus=p=>wire('negative',p);
const turn=a=>set('turn-probe',a),move=x=>set('move-probe',x);
reject(initial,fit('hall'),minus('A'),read,power,turn(90),move(0));
const coil=change(initial,fit('coil'));
reject(coil,read,power);
const open=change(coil,fit('hall'),plus('A'));
reject(open,power,fit('coil'));
reject(change(open,minus('A')),power);
const on=change(open,minus('B'),power);
reject(on,set('select-winding',700),plus('B'),fit('coil'),fit('hall'),set('select-current',6),turn(45),move(31));
const one=change(on,read),two=change(one,turn(180),read);
assert.equal(m.measure(one).fieldMicroT,2513.3);
assert.equal(m.measure(two).fieldMicroT,-2513.3);
assert.equal(m.measure(change(two,turn(90),read)).fieldMicroT,0);
for(const x of [-30,-13,13,30]){
  const outside=change(one,move(x));
  assert.equal(fieldReading(outside),null);assert.equal(m.measure(outside),null);reject(outside,read);
}
let count=0;
for(const sign of [1,-1])for(const N of [300,500,700])for(let I=0;I<=5;I++)
 for(const angle of [0,90,180])for(const x of [-12,0,12]){
  const s=change(open,plus(sign>0?'A':'B'),minus(sign>0?'B':'A'),set('select-winding',N),
    set('select-current',I),move(x),turn(angle),power);
  assert.equal(m.measure(s),null);
  const measured=m.measure(change(s,read));
  close(measured.fieldMicroT,sign*.4*Math.PI*I*N*Math.cos(Math.PI*angle/180)/.5,.05000001);
  close(measured.currentA,I*sign);close(measured.positionM,x/100);
  assert.equal(measured.fieldMicroT,fieldReading(s));count++;
 }
notebook(one,two,old);
catalog('đầu dò Hall','dau do Hall','teslameter','ống dây lõi không khí');
console.log('PASS solenoid · '+count+' signed Hall readings, limits, wiring, v1, search');
