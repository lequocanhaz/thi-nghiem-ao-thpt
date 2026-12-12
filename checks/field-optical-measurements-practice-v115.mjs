import assert from 'node:assert/strict';
import {photoelasticityPractice as film,em_plane_wavePractice as field,poynting_energyPractice as energy,
  filmTransmission,planeSample,scanDurationS} from '../dist/l3/field-optical-measurements-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const c=299792458, eps=8.8541878128e-12;
const apply=(practice,s,type,value)=>{
  const result=practice.apply(s,{type,value});
  assert.equal(practice.validate(result.state),true,JSON.stringify({type,value,result}));
  return result.state;
};
const reject=(practice,s,type,value,match)=>{
  const result=practice.apply(s,{type,value});
  assert.equal(result.state,undefined);
  if(match) assert.match(result.message[1],match);
};
const enable=(practice,state,ops)=>ops.reduce((s,type)=>apply(practice,s,type),state);
const near=(actual,expected,abs=1e-7)=>assert.ok(Math.abs(actual-expected)<=Math.max(abs,Math.abs(expected)*6e-8),`${actual} != ${expected}`);

let filmBase=enable(film,film.initial(),['analyser','power']);
reject(film,filmBase,'zero',null,/90°/);
filmBase=apply(film,filmBase,'analyserDeg',90);
near(filmTransmission(filmBase),0);
reject(film,apply(film,filmBase,'specimen'),'zero',null,/remove/i);
filmBase=apply(film,filmBase,'zero');
reject(film,filmBase,'stressMPa',4,/close/i);
let filmCount=0, filmObserved;
for(const thicknessHalfMm of [2,7,10,20]) {
  for(const coefficientFifths of [5,15,30]) {
    let s=apply(film,filmBase,'thicknessHalfMm',thicknessHalfMm);
    s=apply(film,s,'coefficientFifths',coefficientFifths);
    s=apply(film,s,'specimen');
    reject(film,s,'read',null,/close/i);
    s=apply(film,s,'clamp');
    reject(film,s,'specimen',null,/release/i);
    for(let stressMPa=0;stressMPa<=30;stressMPa++) {
      const loaded=apply(film,s,'stressMPa',stressMPa);
      filmObserved=apply(film,loaded,'read');
      const row=film.measure(filmObserved), deltaN=coefficientFifths/5*1e-6*stressMPa;
      const phase=2*Math.PI*deltaN*(thicknessHalfMm/2000)/550e-9;
      near(row.transmission,(1-Math.cos(phase))/2);
      near(row.phaseRad,phase);
      near(row.deltaMicroN,deltaN*1e6);
      near(filmTransmission(loaded),row.transmission);
      assert.equal(film.measure(apply(film,filmObserved,'analyserDeg',89)),null);
      filmCount++;
    }
  }
}

let fieldBase=enable(field,field.initial(),['electric','magnetic','power']);
reject(field,fieldBase,'read',null,/align/i);
fieldBase=enable(field,fieldBase,['electricOnY','magneticOnZ']);
let fieldCount=0, fieldObserved;
for(const amplitude of [1,30,100]) {
  for(const frequencyMHz of [100,300,640,1000]) {
    const s=apply(field,apply(field,fieldBase,'amplitudeVm',amplitude),'frequencyMHz',frequencyMHz);
    for(let tick=0;tick<=60;tick++) {
      const placed=apply(field,s,'position20',tick);
      fieldObserved=apply(field,placed,'read');
      const row=field.measure(fieldObserved), wavelength=c/(frequencyMHz*1e6);
      const electric=amplitude*Math.cos(2*Math.PI*tick/(20*wavelength));
      near(row.electricVm,electric);
      near(row.magneticNt,electric/c*1e9);
      near(row.wavelengthM,wavelength);
      assert.equal(Math.sign(row.electricVm),Math.sign(row.magneticNt));
      near(planeSample(placed,tick/20).magnetic,row.magneticNt);
      fieldCount++;
    }
  }
}

let energyBase=enable(energy,energy.initial(),['receiver','power']);
reject(energy,energyBase,'read',null,/align/i);
energyBase=apply(energy,energyBase,'align');
const running=apply(energy,energyBase,'scan');
reject(energy,running,'complete',scanDurationS-.1,/scanning/i);
reject(energy,running,'amplitudeVm',400,/scanning/i);
assert.equal(energy.measure(apply(energy,running,'stop')),null);
let energyCount=0, energyObserved;
for(const amplitude of [1,50,100,200,1000]) {
  let s=apply(energy,energyBase,'amplitudeVm',amplitude);
  s=apply(energy,apply(energy,s,'scan'),'complete',scanDurationS);
  assert.equal(energy.measure(s),null);
  for(let phaseDeg=0;phaseDeg<=360;phaseDeg+=5) {
    energyObserved=apply(energy,apply(energy,s,'phaseDeg',phaseDeg),'read');
    const row=energy.measure(energyObserved), average=eps*c*amplitude**2/2;
    near(row.instantWm2,2*average*Math.cos(phaseDeg*Math.PI/180)**2);
    near(row.averageWm2,average);
    near(row.densityMicroJm3,eps*amplitude**2/2*1e6);
    assert.equal(energy.measure(apply(energy,energyObserved,'power')),null);
    energyCount++;
  }
}

for(const [practice,state,fieldKey] of [[film,filmObserved,'transmission'],[field,fieldObserved,'electricVm'],[energy,energyObserved,'averageWm2']]) {
  const measured=practice.measure(state);
  const repeated=apply(practice,state,'read');
  assert.deepEqual(practice.measure(repeated),measured);
  assert.equal(practice.validateReading(state,{...measured,extra:1}),false);
  const session=createPracticeSession(practice), run=session.runs[0];
  run.state=state;
  run.readings.push({state,values:measured,recordedAt:'2026-12-06T12:00:00.000Z'});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.ok(exportPracticeCSV(session,practice).includes('"'+fieldKey));
  run.readings[0].values={...measured,[fieldKey]:measured[fieldKey]+1};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
console.log(`PASS ${filmCount} photoelastic readings, ${fieldCount} signed E/B readings and ${energyCount} instantaneous/mean/density readings with independent oracles and guards`);
