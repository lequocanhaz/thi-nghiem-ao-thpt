import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {practice,spectrum} from '../dist/l3/spectrometer-practice.js';
const {initial,change,reject,notebook}=testing(practice);
reject(initial,'lamp','start','dark',fit('fibre'),set('gas',3),set('integrationMs',11));
const setup=change(initial,fit('lamp'),fit('spectrometer'),fit('fibre'));
reject(setup,fit('lamp'),'read','start');
reject(change(setup,'lamp'),'start','dark',set('gas',2),fit('fibre'));
const rows=[];
for(const [gas,peaks] of [[1,[397,410,434,486,656]],[2,[389,403,447,471,492,502,588,668,707,728]],[10,[533,540,633]],[80,[405,436,546,578]]]){
  const rig=change(setup,set('gas',gas),'dark');
  assert.equal(change(rig,set('integrationMs',60)).dark,false);
  assert.equal(change(rig,set('gas',1)).dark,false);
  const running=change(rig,'lamp','start');
  reject(running,'start','read','next','lamp',set('wavelengthNm',500));
  assert.equal(change(running,'stop').phase,'idle');
  const done=change(running,'finish');
  reject(done,'read',set('wavelengthNm',379),set('wavelengthNm',760.5));
  reject(change(done,set('wavelengthNm',760)),'read');
  for(const nm of peaks){
    const state=change(done,set('wavelengthNm',nm),'read');
    const row=practice.measure(state);
    assert.equal(row.wavelengthNm,nm);
    close(row.energyEv,6.62607015e-34*299792458/(nm*1e-9*1.602176634e-19),.00050001);
    assert.equal(row.darkCounts,53);
    assert.equal(row.fwhmNm,3);
    assert.ok(row.intensity>0&&row.intensity+row.darkCounts<4095);
    assert.equal(practice.measure(change(state,'next')),null);
    rows.push(state);
  }
  const clipped=change(setup,set('gas',gas),set('integrationMs',200),'dark','lamp','start','finish');
  assert.ok(spectrum(clipped).clipped);
  reject(clipped,'next','read');
  assert.equal(practice.validate({...clipped,wavelengthNm:peaks[0],read:true}),false);
}
const h=rows[4];
assert.deepEqual(practice.measure(change(h,'start','finish','next','read')),practice.measure(h));
assert.equal(practice.measure(h).energyEv,1.890);
assert.equal(practice.validate({...h,wavelengthNm:655}),false);
notebook(h,rows.at(-1));
console.log('PASS CCD peaks, merged mercury doublet, photon energy, dark frames, clipping and notebook');
