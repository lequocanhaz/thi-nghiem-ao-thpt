import assert from 'node:assert/strict';
import {testing,close} from './precision-support.mjs';
import {bridgePractice as m,balanced,potential} from '../dist/l3/precision-bridge.js';
import {bridgePractice as old} from '../dist/l3/bridge-practice.js';

const {initial,change,reject,notebook,catalog}=testing(m);
const set=(key,value)=>({type:'setting',key,value});
const pair=(positive,negative)=>[{type:'lead',lead:'positive',post:positive},{type:'lead',lead:'negative',post:negative}];
const probes=(red,black)=>[{type:'place',probe:'red',node:red},{type:'place',probe:'black',node:black}];
reject(initial,'read','power',set('r1',30));
const empty=change(initial,...['r1','r2','r3','r4'].map(key=>({type:'fit',key})));
reject(empty,'power');
for(const p of [['P',null],['N','N'],['P','P'],['N','P']])reject(change(empty,...pair(...p)),'power');
const on=change(empty,...pair('P','N'),'power');
reject(on,'read',...pair(null,null),{type:'fit',key:'r4'},set('r4',501),set('r4',.1),set('sourceV',.11));
for(const p of [['B','A'],['A','A'],['P','N'],['A',null]])reject(change(on,...probes(...p)),'read');
const ready=change(on,...probes('A','B'));
assert.equal(m.measure(ready),null);
const one=change(ready,'read'),two=change(one,set('r4',60),'read');
assert.equal(m.measure(one).differenceV,.4);
assert.ok(balanced(two));
assert.equal(m.measure(two).differenceV,0);
assert.equal(m.measure(change(two,set('r4',75))),null);
assert.ok(m.measure(change(two,set('r4',75),'read')).differenceV<0);
const below=change(one,set('sourceV',.1),...['r1','r2','r3'].map(k=>set(k,500)),set('r4',495),'read');
assert.ok(!balanced(below)&&m.measure(below).differenceV===0&&potential(below).volts>0);
let count=0;
for(const u of [.1,6,60])for(const r1 of [.5,20,500])for(const r2 of [.5,40,500])
 for(const r3 of [.5,30,500])for(const r4 of [.5,45,60,500]){
  const s=change(ready,set('sourceV',u),set('r1',r1),set('r2',r2),set('r3',r3),set('r4',r4),'read');
  const expected=u*(r2*r3-r1*r4)/((r1+r2)*(r3+r4));
  close(potential(s).volts,expected);
  close(m.measure(s).differenceV,expected,.00050001);
  count++;
 }
notebook(one,two,old);
catalog('Wheatstone','cầu điện trở','von ke','biến trở','resistance bridge');
console.log('PASS bridge · '+count+' dividers, open/short/polarity, resolution, readings, v1, search');
