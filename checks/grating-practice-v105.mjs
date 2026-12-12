import assert from 'node:assert/strict';
import {diffractionOrder,hasGratingSignal,practice} from '../dist/l3/grating-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const radians=Math.PI/180;
const act=(state,type,value)=>{
  const result=practice.apply(state,{type,value});
  assert.ok(practice.validate(result.state),JSON.stringify({type,value,result}));
  return result.state;
};
const refuse=(state,type,value,pattern)=>{
  const result=practice.apply(state,{type,value});
  assert.equal(result.state,undefined);
  if(pattern) assert.match(result.message[1],pattern);
};

const empty=practice.initial();
refuse(empty,'read',null,/fit/i);
refuse(empty,'lines',500);
refuse(empty,'bearingTenth',0);
const fitted=act(act(empty,'plate'),'detector');
refuse(fitted,'read',null,/switch/i);
const ready=act(fitted,'light');
const unaligned=act(ready,'bearingTenth',900);
refuse(unaligned,'read',null,/move/i);
for(const [type,value] of [['lines',90],['lines',510.5],['lines',1010],['wavelengthNm',379],['wavelengthNm',760],
  ['order',0],['order',4],['bearingTenth',-1],['bearingTenth',901],['bearingTenth',null]]) refuse(ready,type,value);

let cases=0,absent=0;
for(let lines=100;lines<=1000;lines+=10) {
  for(const wavelengthNm of [380,430,500,550,630,750]) {
    for(let order=1;order<=3;order++) {
      const state=act(act(act(ready,'lines',lines),'wavelengthNm',wavelengthNm),'order',order);
      const target=diffractionOrder(state);
      const ratio=order*wavelengthNm/(1e6/lines);
      if(ratio>1+1e-12) {
        absent++;
        assert.equal(target.angle,null);
        assert.equal(hasGratingSignal(act(state,'bearingTenth',900)),false);
        refuse(state,'read',null,/absent/i);
        continue;
      }
      const angleTenth=Math.round(Math.asin(Math.min(1,ratio))/radians*10);
      assert.ok(Math.abs(Math.sin(target.angle*radians)-ratio)<1e-12);
      const tuned=act(state,'bearingTenth',angleTenth);
      const s=act(tuned,'read');
      const values=practice.measure(s);
      assert.equal(values.angleDeg,angleTenth/10);
      assert.equal(values.order,order);
      assert.equal(values.linesPerMm,lines);
      assert.ok(Math.abs(values.spacingUm-1000/lines)<=.00005+1e-10);
      const inferred=1e6*Math.sin(values.angleDeg*radians)/(order*lines);
      assert.ok(Math.abs(values.measuredWavelengthNm-inferred)<.050001);
      assert.equal(practice.validateReading(s,values),true);
      assert.equal(practice.validateReading(s,{...values,extra:1}),false);
      assert.equal(practice.measure(act(s,'light')),null);
      assert.deepEqual(practice.measure(act(s,'read')),values);
      cases++;
    }
  }
}

const boundary=act(act(act(ready,'lines',1000),'wavelengthNm',500),'order',2);
const observed=act(act(boundary,'bearingTenth',900),'read');
assert.deepEqual(practice.measure(observed),{angleDeg:90,measuredWavelengthNm:500,wavelengthNm:500,order:2,linesPerMm:1000,spacingUm:1});
assert.equal(practice.validate({...observed,bearingTenth:894}),false);
const bad=act(observed,'order',3);
assert.equal(practice.measure(bad),null);
refuse(bad,'read',null,/absent/i);

const session=createPracticeSession(practice);
session.runs[0].state=observed;
session.runs[0].readings.push({state:observed,values:practice.measure(observed),recordedAt:'2026-12-04T12:00:00.000Z'});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.ok(exportPracticeCSV(session,practice).includes('"measuredWavelengthNm (nm)"'));
const changed=structuredClone(session);
changed.runs[0].readings[0].values.angleDeg=85;
assert.throws(()=>parsePracticeSession(serializePracticeSession(changed),practice),/Reading/);
console.log(`PASS diffraction grating: ${cases} valid angular/wavelength readings, ${absent} impossible orders, grazing limit, aperture and notebook checks`);
