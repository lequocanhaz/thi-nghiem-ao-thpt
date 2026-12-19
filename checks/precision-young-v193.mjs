import assert from 'node:assert/strict';
import {testing,close,fit,set} from './precision-support.mjs';
import {youngPractice as m,pattern,nearest} from '../dist/l3/precision-young.js';
import {youngPractice as old} from '../dist/l3/slit-optics-practice.js';
const {initial,change,reject,notebook,catalog}=testing(m);
const step=sign=>({type:'step-fringe',sign}),x=v=>set('probe',v);
reject(initial,'mark','lamp',x(0),step(1),set('plate',25));
const dark=change(initial,fit('laser'),set('plate',400),'screen');
reject(dark,'mark',step(-1));
const light=change(dark,'lamp');
reject(light,'screen',fit('laser'),set('plate',null),x(12010),x(-12100),x(5),set('wavelength',751),step(2));
reject(change(light,x(1030)),'mark');
const marked=change(light,'mark');
reject(marked,'mark');
reject(change(marked,step(1),step(1)),'mark');
const one=change(marked,step(1),'mark');
assert.equal(m.measure(one).spacingMm,2.06);
const two=change(one,'clear',x(0),set('distance',200),'mark',step(-1),'mark');
assert.equal(m.measure(two).spacingMm,2.75);
assert.equal(m.measure(change(two,set('wavelength',650))),null);
assert.equal(nearest(light,2083),2060);
assert.equal(nearest(light,-2083),-2060);
let good=0,beyond=0;
for(const nm of [380,450,550,630,750])for(const sep of [100,200,400,700,1000])
 for(const cm of [50,100,150,200,300])for(const sign of [-1,1]){
  const s=change(light,set('plate',sep),set('wavelength',nm),set('distance',cm));
  const spacing=nm*1e-9*cm*.01/(sep*1e-6);
  close(pattern(s).scaleUm,spacing*1e6);
  close(pattern(s).along(spacing*5e5),0);
  close(pattern(s).along(spacing*1e6),1);
  if(spacing>.012015){reject(s,'mark',step(sign));beyond++;continue;}
  const measured=change(s,'mark',step(sign),'mark');
  const v=m.measure(measured);
  close(v.spacingMm,spacing*1e3,.005001);
  close(v.distanceM,cm/100);
  close(v.apertureMm,sep/1000);
  assert.equal(m.measure(change(measured,'lamp')),null);good++;
 }
notebook(one,two,old);
catalog('giao thoa khe young','Bản hai khe','laser','khoang van','fringe spacing');
console.log('PASS Young · '+good+' neighbouring pairs, '+beyond+' off-screen trials, dark and wrong-order checks, v1, search');
