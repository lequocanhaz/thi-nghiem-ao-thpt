import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {practice,rate,impact,countAt} from '../dist/l3/rutherford-practice.js';
const {initial,change,reject,notebook}=testing(practice);
reject(initial,'start','lid','finish','read',set('angleDeg',19),set('angleDeg',151),set('energyMeV',4.01),
  set('energyMeV',8.1),set('countTime',4),set('countTime',61),set('material',12));
const rig=change(initial,fit('source'),fit('foil'),fit('detector'));
reject(rig,'start');
const ready=change(rig,'lid');
reject(ready,fit('foil'),set('material',13),'read');
const active=change(ready,'start');
reject(active,'lid','read','start',set('angleDeg',45));
assert.equal(change(active,'stop').phase,'idle');
assert.equal(change({...ready,seed:4294967295},'start').seed,1);
close(rate(ready),20.70512068);
const states=[];
for(const z of [13,79])for(const E of [4,5,8])for(const theta of [20,60,90,150]){
  const s=change(rig,set('material',z),set('energyMeV',E),set('angleDeg',theta),set('countTime',60),'lid','start');
  // Derive cross section in SI via b/sin(theta) * |db/dtheta|.
  const a=8.9875517923e9*z*1.602176634e-19/(E*1e6),angle=theta*Math.PI/180;
  const b=a/Math.tan(angle/2),db=a/(1-Math.cos(angle));
  const expected=b*db/Math.sin(angle)*1e22*1e8*.01;
  close(rate(s)/expected,1,1e-7);
  close(impact(s)/(b*1e15),1,1e-7);
  let n=0;
  for(let i=0;i<=512;i++){
    const current=countAt(s,i/512);
    assert.ok(Number.isSafeInteger(current)&&current>=n);
    n=current;
  }
  const done=change(s,'finish');
  assert.equal(done.count,n);
  assert.equal(practice.measure(done),null);
  assert.equal(practice.validate({...done,count:n+1}),false);
  const state=change(done,'read'),row=practice.measure(state);
  close(row.rate,n/60,.0000501);
  close(row.expected,expected,.00006);
  assert.equal(row.energyMeV,E);
  assert.equal(row.material,z);
  assert.equal(row.count,n);
  states.push(state);
}
assert.ok(states.some(s=>s.count>100000));
const repeated=change(active,'finish','read');
assert.deepEqual(change(structuredClone(active),'finish','read'),repeated);
assert.notEqual(change(repeated,'start').seed,repeated.seed);
let sum=0,sum2=0;
const trials=2000,mu=20.70512068*10;
for(let seed=1;seed<=trials;seed++){
  const n=countAt({...active,seed},1);
  sum+=n;sum2+=n*n;
}
close(sum/trials,mu,5*Math.sqrt(mu/trials));
close(sum2/trials-(sum/trials)**2,mu,5*Math.sqrt((mu+2*mu**2)/trials));
const sparse=change(rig,set('material',13),set('angleDeg',150),set('energyMeV',8),set('countTime',5),'lid','start','finish','read');
assert.equal(practice.measure(sparse).count,0);
notebook(sparse,states.at(-4));
console.log('PASS 24 SI scattering checks, 2000 seeded counts, monotonic acquisition and notebook');
