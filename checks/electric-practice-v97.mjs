import assert from 'node:assert/strict';
import {observeElectricPractice, practice} from '../dist/l3/electric-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, validValues} from '../dist/l3/practice-session.js';

const referenceK = 8.9875517923e9;
const referenceCharge = 2e-9;
const start = practice.initial();
const act = (state, action) => {
  const before = structuredClone(state);
  const updated = practice.apply(state, action).state;
  assert.ok(updated, `expected ${action.type} to succeed`);
  assert.equal(practice.validate(updated), true);
  assert.deepEqual(state, before, 'the previous configuration is immutable');
  return updated;
};
const place = (state, piece, xM, yM) => act(state, {type: 'place-piece', piece, point: {xM, yM}});
const read = state => act(state, {type: 'read-field'});
const invalid = (state, action, message) => {
  const before = structuredClone(state);
  const result = practice.apply(state, action);
  assert.equal(result.state, undefined);
  assert.match(result.message[1], message);
  assert.deepEqual(state, before);
};
const compare = (value, expected, tolerance = 1e-9) => {
  assert.ok(Math.abs(value - expected) <= tolerance, `${value} differs from ${expected}`);
};

assert.equal(practice.id, 'electric');
assert.equal(practice.validate(start), true);
assert.equal(observeElectricPractice(start), null);
assert.equal(practice.measure(start), null);
invalid(start, {type: 'read-field'}, /at least one source/);
invalid(start, {type: 'place-piece', piece: 'sourceA', point: {xM: .123, yM: 0}}, /1 cm grid/);
invalid(start, {type: 'place-piece', piece: 'sourceA', point: {xM: .003, yM: 0}}, /1 cm grid/);
invalid(start, {type: 'place-piece', piece: 'sourceA', point: {xM: Number.NaN, yM: 0}}, /1 cm grid/);
invalid(start, {type: 'place-piece', piece: 'unexpected', point: {xM: 0, yM: 0}}, /invalid/);
invalid(start, {type: 'set-polarity', piece: 'sourceA', sign: 0}, /invalid/);
invalid(start, {type: 'set-polarity', piece: 'probe', sign: 1}, /invalid/);

const source = place(start, 'sourceA', 0, 0);
invalid(source, {type: 'read-field'}, /before reading/);
invalid(source, {type: 'place-piece', piece: 'sourceB', point: {xM: .01, yM: 0}}, /2 cm apart/);
invalid(place(source, 'probe', .01, 0), {type: 'read-field'}, /too close/);
invalid(place(source, 'probe', 0, 0), {type: 'read-field'}, /too close/);
assert.equal(practice.validate({...place(source, 'probe', 0, 0), read: true}), false);

let gridReadings = 0;
for (let ix = -10; ix <= 10; ix++) {
  for (let iy = -10; iy <= 10; iy++) {
    const xM = ix / 100, yM = iy / 100;
    const r = Math.sqrt(xM * xM + yM * yM);
    if (r < .012) continue;
    const positioned = place(source, 'probe', xM, yM);
    assert.equal(practice.measure(positioned), null, 'placement is not a recorded probe reading');
    const state = read(positioned);
    const physical = observeElectricPractice(state);
    const expectedMagnitude = referenceK * referenceCharge / (r * r);
    compare(physical.nearestDistanceM, r);
    compare(physical.fieldNPerC, expectedMagnitude);
    compare(physical.exNPerC, expectedMagnitude * xM / r);
    compare(physical.eyNPerC, expectedMagnitude * yM / r);
    const reading = practice.measure(state);
    assert.equal(validValues(practice, reading), true);
    compare(reading.fieldNPerC, expectedMagnitude, .5 + 1e-9);
    compare(reading.nearestDistanceM, r, .0005 + 1e-9);
    assert.equal(reading.sourceCount, 1);
    gridReadings++;
  }
}

const inverseSquare3 = observeElectricPractice(place(source, 'probe', .03, 0)).fieldNPerC;
const inverseSquare6 = observeElectricPractice(place(source, 'probe', .06, 0)).fieldNPerC;
compare(inverseSquare3 / inverseSquare6, 4);

let paired = place(place(place(start, 'sourceA', -.04, 0), 'sourceB', .04, 0), 'probe', 0, 0);
let pairReading = read(paired);
const opposite = observeElectricPractice(pairReading);
compare(opposite.exNPerC, 2 * referenceK * referenceCharge / .04 ** 2);
compare(opposite.eyNPerC, 0);
assert.equal(practice.measure(pairReading).sourceCount, 2);

paired = act(pairReading, {type: 'set-polarity', piece: 'sourceB', sign: 1});
assert.equal(practice.measure(paired), null, 'changing the source invalidates the sampled reading');
pairReading = read(paired);
const same = practice.measure(pairReading);
assert.equal(same.fieldNPerC, 0);
assert.equal(same.exNPerC, 0);
assert.equal(same.eyNPerC, 0);
assert.equal(practice.measure(place(pairReading, 'probe', 0, 0)).fieldNPerC, 0, 'a no-op placement retains the sampled reading');
assert.equal(practice.measure(place(pairReading, 'probe', .01, .01)), null);
assert.equal(practice.measure(act(pairReading, {type: 'return-piece', piece: 'sourceA'})), null);
const negative = act(start, {type: 'set-polarity', piece: 'sourceA', sign: -1});
const inward = practice.measure(read(place(place(negative, 'sourceA', 0, 0), 'probe', 0, .04)));
assert.equal(inward.exNPerC, 0);
assert.equal(inward.eyNPerC, -Math.round(referenceK * referenceCharge / .04 ** 2));

const session = createPracticeSession(practice);
session.runs[0].state = pairReading;
session.runs[0].readings.push({recordedAt: '2026-12-01T00:00:00.000Z', state: pairReading, values: same});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session), practice), session);
const corrupt = structuredClone(session);
corrupt.runs[0].state.sourceA.xM = 12;
assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Run/);
corrupt.runs[0].state = {...start, read: true};
assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Run/);

console.log(`PASS electric field V97: ${gridReadings} independent single-source samples, inverse-square law, signed superposition, physical placement, instrument gating and session validation.`);
