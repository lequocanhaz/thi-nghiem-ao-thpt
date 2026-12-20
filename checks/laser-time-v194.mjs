import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {practice} from '../dist/l3/laser-time-practice.js';
const {initial,change,reject,notebook}=testing(practice);
const wire=(lead,post)=>({type:'wire',lead,post});
reject(initial,'mark','start','finish','read',wire('red','A'),fit('invalid'),set('distanceCm',29),set('offsetMm',11));
const rig=change(initial,fit('source'),fit('scope'),fit('mirror'));
reject(change(rig,wire('red','B'),wire('black','A')),'mark');
reject(change(rig,wire('red','A'),wire('black','A')),'mark');
const wired=change(rig,wire('red','A'),wire('black','B'));
reject(wired,'start',fit('scope'),set('distanceCm',201),set('distanceCm',31.5));
reject(change(wired,set('distanceCm',81)),'mark');
for(const mm of [-10,-3,3,10])reject(change(wired,set('offsetMm',mm)),'mark');
const speed=299792458/1.00027;
const arrival=cm=>Math.round(150+cm*2e9/speed);
const readings=[];
for(const ref of [30,55,80]){
  const zero=change(wired,set('distanceCm',ref),'mark');
  reject(change(zero,set('distanceCm',ref+19)),'start');
  for(const d of [ref+20,150,200])for(const offset of [-2,0,2]){
    const active=change(zero,set('distanceCm',d),set('offsetMm',offset),'start');
    reject(active,'read','peak',set('distanceCm',140),'start');
    assert.equal(change(active,'stop').phase,'idle');
    const done=change(active,'finish');
    reject(done,'read',set('cursorNs',16.01),set('cursorNs',.005));
    const t=arrival(d),t0=arrival(ref);
    reject(change(done,set('cursorNs',(t-1)/100)),'read');
    const state=change(done,set('cursorNs',t/100),'read');
    const row=practice.measure(state);
    const delay=(t-t0)/100;
    assert.deepEqual(row,{deltaM:(d-ref)/100,delayNs:delay,speedKmS:Math.round((d-ref)*20000/delay),
      distanceCm:d,refCm:ref,timeNs:t/100,refNs:t0/100,offsetMm:offset});
    close(delay,2e7*(d-ref)/speed,.0100001);
    assert.deepEqual(practice.measure(change(state,'start','finish','peak','read')),row);
    assert.equal(practice.measure(change(state,wire('black',null))),null);
    assert.equal(practice.validate({...state,offsetMm:3}),false);
    readings.push(state);
  }
}
notebook(readings[0],readings.at(-1));
console.log('PASS 27 round-trip laser captures, alignment, delay quantization, replay and notebook');
