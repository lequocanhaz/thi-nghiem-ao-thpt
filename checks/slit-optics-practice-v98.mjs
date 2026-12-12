import assert from 'node:assert/strict';
import {youngPractice, diffractionPractice} from '../dist/l3/slit-optics-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';
import {experiments} from '../dist/experiments.js';

const wavelengthChoices=[380,550,750];
const distances=[50,80,150,230,300];
const scale=(wavelengthNm,distanceCm,apertureUm)=>wavelengthNm*distanceCm/(100000*apertureUm);
const probe=mm=>Math.round(mm*100)*10;

function apply(practice,state,type,value) {
  const next=practice.apply(state,{type,value});
  assert.ok(next.state,`${practice.id}: ${type} ${value}`);
  return next.state;
}

function setup(practice,wavelength,aperture,cm) {
  let state=practice.initial();
  for (const [type,value] of [['wavelength',wavelength],['plate',aperture],['screen'],['distance',cm],['lamp']]) {
    state=apply(practice,state,type,value);
  }
  return state;
}

function mark(practice,state,x) {
  return apply(practice,apply(practice,state,'probe',probe(x)),'mark');
}

function near(actual,expected,tolerance) {
  assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} vs ${expected} ±${tolerance}`);
}

let validCases=0, unavailableCases=0;
for(const [practice,plates,extent] of [[youngPractice,[100,250,400,650,1000],12],[diffractionPractice,[50,80,150,310,500],20]]) {
  const single=practice.id==='diffraction';
  const catalog=experiments.find(experiment=>experiment.id===practice.id);
  assert.ok(catalog?.title);
  const empty=practice.initial();
  assert.ok(practice.validate(empty));
  assert.equal(practice.measure(empty),null);
  assert.equal(practice.apply(empty,{type:'mark'}).state,undefined);
  assert.equal(practice.apply(empty,{type:'probe',value:10}).state,undefined);
  assert.equal(practice.apply(empty,{type:'plate',value:102}).state,undefined);
  assert.equal(practice.apply(empty,{type:'wavelength',value:800}).state,undefined);
  assert.equal(practice.apply(empty,{type:'distance',value:150}).state,undefined);
  assert.equal(practice.validate({...empty,secondUm:100}),false);
  for (const wavelength of wavelengthChoices) for (const aperture of plates) for (const cm of distances) {
    const reference=scale(wavelength,cm,aperture)*1000;
    const configured=setup(practice,wavelength,aperture,cm);
    const action={type:'mark'};
    assert.equal(practice.measure(configured),null);
    if (reference>extent+.015) {
      assert.equal(practice.apply(configured,action).state,undefined);
      unavailableCases++;
      continue;
    }
    const phaseError=apply(practice,configured,'probe',probe(reference*(single?.5:.25)));
    assert.equal(practice.apply(phaseError,action).state,undefined);
    const left=mark(practice,configured,single?-reference:0);
    assert.equal(practice.measure(left),null);
    assert.equal(practice.apply(left,action).state,undefined);
    const recorded=mark(practice,left,reference);
    assert.ok(practice.validate(recorded));
    const values=practice.measure(recorded);
    assert.equal(values.wavelengthNm,wavelength);
    assert.equal(values.apertureMm,aperture/1000);
    assert.equal(values.distanceM,cm/100);
    assert.equal(values.leftMm,probe(single?-reference:0)/1000);
    assert.equal(values.rightMm,probe(reference)/1000);
    near(single?values.halfWidthMm:values.spacingMm,reference,.005001);
    if (single) near(values.centralWidthMm,2*reference,.010001);
    const swapped=mark(practice,mark(practice,configured,reference),single?-reference:0);
    assert.deepEqual(practice.measure(swapped),values);
    assert.equal(practice.measure(apply(practice,recorded,'lamp')),null);
    assert.equal(practice.measure(apply(practice,recorded,'clear')),null);
    assert.equal(practice.measure(apply(practice,recorded,'wavelength',wavelength===380?550:380)),null);
    assert.equal(practice.measure(apply(practice,recorded,'distance',cm===300?290:cm+10)),null);
    assert.equal(practice.measure(apply(practice,recorded,'screen')),null);
    assert.equal(practice.measure(apply(practice,recorded,'plate',null)),null);
    assert.equal(practice.validate({...recorded,secondUm:recorded.firstUm}),false);
    validCases++;
  }
  const setupDefault=setup(practice,550,single?150:400,150);
  const first=mark(practice,setupDefault,single?-5.5:0);
  const finalState=mark(practice,first,single?5.5:2.06);
  const measurement=practice.measure(finalState);
  assert.equal(single?measurement.centralWidthMm:measurement.spacingMm,single?11:2.06);
  const revised=apply(practice,finalState,'probe',30);
  assert.deepEqual(practice.measure(revised),measurement,'moving the probe keeps recorded marks');
  assert.equal(practice.validateReading(finalState,null),false);
  const session=createPracticeSession(practice);
  session.runs[0].state=finalState;
  session.runs[0].readings.push({state:finalState,values:measurement,recordedAt:'2026-12-01T00:00:00.000Z'});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.match(exportPracticeCSV(session,practice),single?/centralWidthMm \(mm\)/:/spacingMm \(mm\)/);
  session.runs[0].readings[0].values={...measurement,apertureMm:80};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
assert.ok(validCases>100);
assert.ok(unavailableCases>0);
console.log(`PASS Young and single slit: ${validCases} manual two-mark measurements, ${unavailableCases} patterns beyond the screen, configuration invalidation, and notebook JSON/CSV checks`);
