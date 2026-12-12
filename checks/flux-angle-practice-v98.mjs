import assert from 'node:assert/strict';
import {experiments} from '../dist/experiments.js';
import {evaluate} from '../dist/models.js';
import {practice} from '../dist/l3/flux-angle-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function change(state, type, value) {
  const previous = structuredClone(state);
  const next = practice.apply(state,{type,value});
  assert.deepEqual(state,previous);
  assert(practice.validate(next.state), JSON.stringify(next));
  return next.state;
}

function reject(state, type, value, reason) {
  const refused = practice.apply(state,{type,value});
  assert.equal(refused.state,undefined);
  assert.match(refused.message[1],reason);
}

function closeTo(value, expected, tolerance) {
  assert(Math.abs(value - expected) <= tolerance, `${value} differs from ${expected}`);
}

assert(experiments.some(({id}) => id === practice.id));
const empty = practice.initial();
assert(practice.validate(empty));
assert.equal(practice.measure(empty),null);
reject(empty,'read-flux',null,/Fit the magnetic poles/);
reject(empty,'reverse-field',null,/Fit the magnetic poles/);
reject(empty,'rotate',80,/Fit a loop/);
reject(empty,'fit-loop',5000,/invalid/);
reject(empty,'select-field',-500,/invalid/);
assert(!practice.validate({...empty,read:true}));
assert(!practice.validate({...empty,orientationDeg:180.5}));
assert(!practice.validate({...empty,polarity:0}));

const fitted = change(empty,'toggle-poles');
reject(fitted,'read-flux',null,/Fit a loop/);
const ready = change(fitted,'fit-loop',100);
const onlyLoop = change(ready,'toggle-poles');
reject(onlyLoop,'read-flux',null,/Fit the magnetic poles/);
reject(ready,'rotate',181,/invalid/);
reject(ready,'rotate',Math.PI,/invalid/);
reject(ready,'something-else',null,/invalid/);

const aligned = change(ready,'rotate',0);
const first = change(aligned,'read-flux');
assert.deepEqual(practice.measure(first), {
  angleDeg:0, fluxMicroWb:5000, fieldT:.5, loopAreaCm2:100,
  projectedAreaCm2:100, orientationDeg:0, polarity:1
});
const reverse = change(first,'reverse-field');
assert.equal(practice.measure(reverse),null);
assert.equal(reverse.orientationDeg,0);
assert.equal(practice.measure(change(reverse,'read-flux')).fluxMicroWb,-5000);
assert.equal(practice.measure(change(first,'fit-loop',50)),null);
assert.equal(practice.measure(change(first,'fit-loop',null)),null);
assert.equal(practice.measure(change(first,'select-field',300)),null);
assert.equal(practice.measure(change(first,'rotate',45)),null);
assert.equal(practice.measure(change(first,'toggle-poles')),null);

let cases = 0;
for (const area of [25,50,100,150,200]) for (const fieldMilliT of [100,200,300,500,750,1000]) {
  const unturned = change(change(ready,'fit-loop',area),'select-field',fieldMilliT);
  const field = fieldMilliT / 1000;
  for (let orientation = 0; orientation <= 180; orientation++) {
    const forward = change(unturned,'rotate',orientation);
    const reversed = change(forward,'reverse-field');
    const a = practice.measure(change(forward,'read-flux'));
    const b = practice.measure(change(reversed,'read-flux'));
    assert.equal(a.angleDeg,orientation);
    assert.equal(b.angleDeg,180 - orientation);
    assert.equal(a.orientationDeg,b.orientationDeg);
    assert.equal(a.fieldT,b.fieldT);
    assert.equal(a.fluxMicroWb,-b.fluxMicroWb || 0);
    assert.equal(a.projectedAreaCm2,-b.projectedAreaCm2 || 0);
    for (const reading of [a,b]) {
      const old = evaluate('flux_angle',{angle:reading.angleDeg,field,area});
      closeTo(reading.fluxMicroWb,old.flux * 1000,.50000001);
      closeTo(reading.projectedAreaCm2,old.projection,.05000001);
      const expectedWb = field * area / 10000 * Math.cos(reading.angleDeg * Math.PI / 180);
      closeTo(reading.fluxMicroWb / 1e6,expectedWb,.000000500001);
      if (reading.angleDeg === 90) {
        assert.equal(reading.fluxMicroWb,0);
        assert.equal(reading.projectedAreaCm2,0);
      }
      assert(Math.abs(reading.projectedAreaCm2) <= area);
      cases++;
    }
  }
}

const session = createPracticeSession(practice);
session.runs[0].state = first;
const values = practice.measure(first);
session.runs[0].readings.push({recordedAt:'2026-12-01T12:00:00.000Z',state:first,values});
assert(practice.validateReading(first,values));
assert(!practice.validateReading(first,{...values,fluxMicroWb:0}));
assert(!practice.validateReading(first,{...values,extra:'not a measurement'}));
assert(!practice.validateReading(empty,values));
const raw = serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(raw,practice),session);
assert.match(exportPracticeCSV(session,practice),/"fluxMicroWb \(µWb\)"/);
session.runs[0].readings[0].values.fieldT = .3;
assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
console.log(`PASS flux angle: ${cases} readings match signed magnetic flux and projected area, plus setup, pole reversal, and notebook validation.`);
