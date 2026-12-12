import assert from 'node:assert/strict';
import {airy_patternPractice,newton_ringsPractice,ringExperiments,ringSample,thin_filmPractice}
  from '../dist/l3/interference-ring-practice.js';

const models=[thin_filmPractice,newton_ringsPractice,airy_patternPractice];
const near=(got,want,delta)=>assert.ok(Math.abs(got-want)<=delta,JSON.stringify({got,want,delta}));
let count=0;
function clearApertureIntensity(u){
  // Fourier transform of a uniformly lit disk, reduced to a diameter integral.
  // The substituted variable removes the endpoint singularity of the chord length.
  let total=0;
  const points=2048;
  for(let i=0;i<points;i++){
    const angle=(i+.5)*Math.PI/(2*points);
    total+=Math.cos(u*Math.sin(angle))*Math.cos(angle)**2;
  }
  return (2*total/points)**2;
}
for(const p of models){
  let current=p.initial();
  function apply(action){
    const result=p.apply(current,action);
    assert.ok(result.state,JSON.stringify(action));
    current=result.state;
    assert.ok(p.validate(current));
  }
  assert.equal(p.apply(current,{type:'read'}).state,undefined);
  assert.equal(p.apply(current,{type:'power'}).state,undefined);
  assert.equal(p.apply(current,{type:'align'}).state,undefined);
  for(const part of ['source','sample','receiver']){
    assert.equal(p.apply(current,{type:'read'}).state,undefined);
    apply({type:'fit',part});
  }
  apply({type:'power'});
  assert.equal(p.apply(current,{type:'read'}).state,undefined);
  apply({type:'align'});
  const configs=Object.entries(ringExperiments[p.id].fields);
  for(let i=0;i<125;i++){
    const requested=[];
    const ticks=[i%5,Math.floor(i/5)%5,Math.floor(i/25)%5];
    for(const [column,[key,range]] of configs.entries()){
      const value=Math.round(range.min+(range.max-range.min)*ticks[column]/4);
      apply({type:'setting',key,value});
      requested.push(value/range.scale);
    }
    assert.equal(p.measure(current),null);
    apply({type:'read'});
    const row=p.measure(current);
    assert.ok(p.validateReading(current,row));
    assert.ok(!p.validateReading(current,{...row,intensity:-4}));
    const [a,b,wavelength]=requested;
    if(p===thin_filmPractice){
      const depthPhase=2*Math.PI*b*a/wavelength;
      near(row.intensity,Math.sin(depthPhase)**2,5.1e-9);
      near(row.opticalPathNm,2*a*b,5.1e-5);
      near(row.phaseRad,2*depthPhase+Math.PI,5.1e-8);
    }else if(p===newton_ringsPractice){
      const order=a*a/(wavelength*.001*b);
      near(row.order,order,5.1e-8);
      near(row.intensity,Math.sin(Math.PI*order)**2,5.1e-9);
      near(row.firstDarkMm,Math.sqrt(wavelength*.001*b),5.1e-7);
      assert.equal(ringSample(p.id,current,0),0);
    }else{
      const u=Math.PI*b*a/(wavelength*.001*Math.sqrt(1+(a/1000)**2));
      near(row.argument,u,5.1e-8);
      near(row.intensity,clearApertureIntensity(u),5.1e-9);
      near(row.firstDarkMm,1.22*wavelength*.001/b,5.1e-7);
      assert.equal(ringSample(p.id,current,0),1);
    }
    count++;
  }
  apply({type:'fit',part:'sample'});
  assert.equal(current.aligned,false);
  assert.equal(p.measure(current),null);
}
console.log(`PASS v110 interference rings: ${count} analytic or Fourier-profile configurations, phase and optical alignment, state validation and units`);
