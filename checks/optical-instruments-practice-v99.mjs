import assert from 'node:assert/strict';
import {mirrorRayHeading, mirror_rotationPractice, polarizationPractice} from '../dist/l3/optical-instruments-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const exact = (actual,expected,tolerance=1e-9) => assert.ok(Math.abs(actual-expected)<=tolerance, actual+' versus '+expected);
const command = type => ({type});
const part = part => ({type:'fit',part});
const turn = value => ({type:'turn',value});
const pointDetector = value => ({type:'detector',value});
const incident = value => ({type:'incident',value});
const perform = (practice,state,action) => {
  const result = practice.apply(state,action);
  assert.ok(practice.validate(result.state),JSON.stringify(action)+' '+JSON.stringify(result));
  return result.state;
};
const reject = (practice,state,action,pattern) => {
  const result = practice.apply(state,action);
  assert.equal(result.state,undefined);
  if (pattern) assert.match(result.message[1],pattern);
};
const assemble = practice => [part('source'),part('piece'),part('receiver'),command('power')]
  .reduce((state,action)=>perform(practice,state,action),practice.initial());
const read = (practice,state) => perform(practice,state,command('read'));

const pol = polarizationPractice;
const empty = pol.initial();
assert.equal(pol.measure(empty),null);
reject(pol,empty,command('power'),/source/i);
reject(pol,empty,turn(5),/analyser/i);
reject(pol,empty,command('read'),/source/i);
reject(pol,perform(pol,empty,part('source')),command('read'),/analyser/i);
const unwired = perform(pol,perform(pol,empty,part('source')),part('piece'));
reject(pol,unwired,command('read'),/meter/i);
const configuredPol = assemble(pol);
reject(pol,perform(pol,configuredPol,command('power')),command('read'),/off/);
for (const out of [-12,180.1,181,Infinity,'45']) reject(pol,configuredPol,turn(out),/invalid/i);
for (const out of [0,101,4.1,'80',NaN]) reject(pol,configuredPol,incident(out),/invalid/i);
assert.equal(pol.validate({...empty,lit:true}),false);
assert.equal(pol.validate({...empty,read:true}),false);
assert.equal(pol.validate({...empty,extra:0}),false);

let polarSamples = 0;
for (const input of [1,27,80,100]) {
  let state = perform(pol,configuredPol,incident(input));
  for (let angle=0;angle<=180;angle++) {
    state = perform(pol,state,turn(angle));
    assert.equal(pol.measure(state),null);
    const measured = read(pol,state);
    const row = pol.measure(measured);
    const expected = input * (1 + Math.cos(2 * angle * Math.PI / 180)) / 2;
    assert.equal(row.angleDeg,angle);
    assert.equal(row.incidentWm2,input);
    exact(row.transmittedWm2,expected,0.05000000001);
    exact(row.transmittedWm2*10,Math.round(row.transmittedWm2*10));
    exact(row.transmittedFraction,row.transmittedWm2/input,.00005000001);
    if ([0,45,90,135,180].includes(angle)) {
      assert.equal(row.transmittedWm2,[input,input/2,0,input/2,input][angle/45]);
    }
    assert.equal(pol.validateReading(measured,row),true);
    assert.equal(pol.validateReading(measured,{...row,transmittedWm2:row.transmittedWm2+1}),false);
    assert.equal(pol.validateReading(measured,{...row,arbitrary:3}),false);
    polarSamples++;
  }
}
const polObserved = read(pol,perform(pol,configuredPol,turn(45)));
assert.equal(pol.measure(perform(pol,polObserved,part('receiver'))),null);
assert.equal(pol.measure(perform(pol,polObserved,incident(63))),null);

const mirror = mirror_rotationPractice;
const mirrorBase = assemble(mirror);
reject(mirror,mirror.initial(),pointDetector(1),/detector/i);
reject(mirror,mirrorBase,command('read'),/reference/i);
assert.equal(mirror.validate({...mirror.initial(),zeroed:true}),false);
assert.equal(mirror.validate({...mirrorBase,read:true}),false);
reject(mirror,perform(mirror,mirrorBase,turn(1)),command('zero'),/0°/);
reject(mirror,perform(mirror,mirrorBase,pointDetector(1)),command('zero'),/0°/);
reject(mirror,perform(mirror,mirrorBase,command('power')),command('zero'),/off/);
for (const angle of [-1,30.1,31,NaN]) reject(mirror,mirrorBase,turn(angle),/invalid/i);
for (const angle of [-1,65.1,66,NaN]) reject(mirror,mirrorBase,pointDetector(angle),/invalid/i);
const calibrated = perform(mirror,mirrorBase,command('zero'));
let mirrorSamples = 0;
for (let angle=0;angle<=30;angle++) {
  exact(mirrorRayHeading(angle)-30,2*angle);
  const rotated = perform(mirror,calibrated,turn(angle));
  assert.equal(mirror.measure(rotated),null);
  for (let cursor=0;cursor<=65;cursor++) {
    const moved = perform(mirror,rotated,pointDetector(cursor));
    if (Math.abs(cursor-2*angle)>1) {
      reject(mirror,moved,command('read'),/misses the detector/i);
      assert.equal(mirror.validate({...moved,read:true}),false);
      continue;
    }
    const observed = read(mirror,moved);
    const row = mirror.measure(observed);
    assert.deepEqual(row,{mirrorDeg:angle,deviationDeg:cursor});
    assert.equal(mirror.validateReading(observed,row),true);
    mirrorSamples++;
  }
}
const mirrorObserved = read(mirror,perform(mirror,perform(mirror,calibrated,turn(15)),pointDetector(30)));
const unmountedMirror = perform(mirror,mirrorObserved,part('piece'));
assert.equal(unmountedMirror.zeroed,false);
assert.equal(mirror.measure(unmountedMirror),null);
assert.equal(mirror.measure(perform(mirror,mirrorObserved,pointDetector(31))),null);

for (const [practice,observed] of [[pol,polObserved],[mirror,mirrorObserved]]) {
  const session = createPracticeSession(practice);
  const run = session.runs[0];
  run.state = observed;
  run.notes.prediction = 'Dự đoán từ mô hình vật lí.';
  const row = {state:observed,values:practice.measure(observed),recordedAt:'2026-12-02T10:00:00.000Z'};
  run.readings.push(row);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.ok(exportPracticeCSV(session,practice).includes('"'+practice.id+'"'));
  const altered = cloneRow => {
    const modified = structuredClone(session);
    const entries = modified.runs[0].readings;
    entries[0] = structuredClone(entries[0]);
    cloneRow(entries[0]);
    assert.throws(()=>parsePracticeSession(serializePracticeSession(modified),practice),/Reading/);
  };
  altered(entry=>{entry.values[practice.columns[0].key]++;});
  altered(entry=>{entry.state.lit=false;});
}
console.log('PASS optical instruments: '+polarSamples+' Malus readings and '+mirrorSamples+
  ' centred and aperture-edge mirror readings, assembly/zero/beam invalidation, and strict notebook round trips.');
