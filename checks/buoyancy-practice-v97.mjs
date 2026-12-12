import assert from 'node:assert/strict';
import {applyBuoyancy, buoyancyForces, measureBuoyancy, practice} from '../dist/l3/buoyancy-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(state, type, fields = {}) {
  const result = applyBuoyancy(state, {type, ...fields});
  assert.ok(result.state, JSON.stringify({state, type, fields, message: result.message}));
  assert.equal(practice.validate(result.state), true);
  return result.state;
}

function refused(state, type, fields = {}) {
  const result = applyBuoyancy(state, {type, ...fields});
  assert.equal(result.state, undefined);
  assert.equal(result.message.length, 2);
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' != ' + expected);
}

const fresh = Object.freeze(practice.initial());
assert.ok(practice.validate(fresh));
assert.equal(measureBuoyancy(fresh), null);
assert.equal(buoyancyForces(fresh), null);
refused(fresh, 'zero-scale');
refused(fresh, 'hang-sample', {sample: 'dense'});
refused(fresh, 'move-hook', {positionMm: 40});

const mounted = act(fresh, 'mount-scale');
const unzeroed = act(mounted, 'hang-sample', {sample: 'dense'});
assert.equal(measureBuoyancy(unzeroed), null);
assert.equal(buoyancyForces(unzeroed).displacedCm3, 0);
refused(unzeroed, 'zero-scale');
refused(unzeroed, 'air-reference');
refused(unzeroed, 'move-hook', {positionMm: 20});

const zeroed = act(act(unzeroed, 'unhook-sample'), 'zero-scale');
const dry = act(zeroed, 'hang-sample', {sample: 'dense'});
refused(dry, 'move-hook', {positionMm: 20});
const noBath = act(dry, 'air-reference');
assert.equal(noBath.airN, 1.77);
assert.equal(measureBuoyancy(noBath), null);
refused(noBath, 'move-hook', {positionMm: 20});
refused(noBath, 'fill-bath', {liquid: 'constructor'});
const ready = act(noBath, 'fill-bath', {liquid: 'water'});

assert.deepEqual(measureBuoyancy(ready), {
  displacedCm3: 0, buoyancyN: 0, airN: 1.77, scaleN: 1.77, densityKgM3: 1000
});
const half = act(ready, 'move-hook', {positionMm: 40});
assert.deepEqual(measureBuoyancy(half), {
  displacedCm3: 50, buoyancyN: .49, airN: 1.77, scaleN: 1.28, densityKgM3: 1000
});
const fullyImmersed = act(ready, 'move-hook', {positionMm: 80});
assert.deepEqual(measureBuoyancy(fullyImmersed), {
  displacedCm3: 100, buoyancyN: .99, airN: 1.77, scaleN: .78, densityKgM3: 1000
});
assert.deepEqual(measureBuoyancy(act(ready, 'move-hook', {positionMm: 105})), measureBuoyancy(fullyImmersed));
refused(half, 'air-reference');
refused(half, 'unhook-sample');
refused(half, 'fill-bath', {liquid: 'brine'});
for (const positionMm of [-46, 106, 22.3, NaN, Infinity, '20']) {
  refused(ready, 'move-hook', {positionMm});
  assert.equal(practice.validate({...ready, positionMm}), false);
}
for (const mutation of [
  {sample: 'constructor'}, {liquid: 'toString'}, {scaleMounted: false},
  {airN: -1.77}, {airN: 1.78}, {airN: NaN}, {zeroed: false},
  {liquid: null, positionMm: 40}, {airN: null, positionMm: 40}
]) {
  assert.equal(practice.validate({...ready, ...mutation}), false);
  assert.equal(buoyancyForces({...ready, ...mutation}), null);
  assert.equal(measureBuoyancy({...ready, ...mutation}), null);
}

const lifted = act(half, 'move-hook', {positionMm: -1});
const brine = act(lifted, 'fill-bath', {liquid: 'brine'});
assert.deepEqual(measureBuoyancy(act(brine, 'move-hook', {positionMm: 40})), {
  displacedCm3: 50, buoyancyN: .59, airN: 1.77, scaleN: 1.18, densityKgM3: 1200
});

const procedure = (sample, liquid) => act(
  act(act(zeroed, 'hang-sample', {sample}), 'fill-bath', {liquid}),
  'air-reference'
);
let modelStates = 0;
for (const [sample, massGrams] of [['dense', 180], ['light', 95]]) {
  for (const [liquid, gramsPerCm3] of [['water', 1], ['brine', 1.2]]) {
    const setup = procedure(sample, liquid);
    let previousTension = Infinity;
    for (let positionMm = -45; positionMm <= 105; positionMm++) {
      const state = act(setup, 'move-hook', {positionMm});
      const forces = buoyancyForces(state);
      const requestedCm3 = Math.min(100, Math.max(0, positionMm * 5 / 4));
      const displacedCm3 = Math.min(requestedCm3, massGrams / gramsPerCm3);
      const displacedMassGrams = displacedCm3 * gramsPerCm3;
      const remainingMassGrams = Math.max(0, massGrams - displacedMassGrams);
      near(forces.displacedCm3, displacedCm3);
      near(forces.weightN, massGrams * .00981);
      near(forces.buoyantN, displacedMassGrams * .00981);
      near(forces.tensionN, remainingMassGrams * .00981);
      near(forces.weightN, forces.buoyantN + forces.tensionN);
      assert.ok(forces.tensionN >= 0 && forces.tensionN <= previousTension + 1e-12);
      assert.equal(forces.samplePositionMm <= state.positionMm + 1e-9, true);
      assert.equal(measureBuoyancy(state) === null, remainingMassGrams < 1e-9);
      previousTension = forces.tensionN;
      modelStates++;
    }
  }
}

const lightWater = procedure('light', 'water');
const exactFloat = act(lightWater, 'move-hook', {positionMm: 76});
near(buoyancyForces(exactFloat).samplePositionMm, 76);
near(buoyancyForces(exactFloat).tensionN, 0);
assert.equal(measureBuoyancy(exactFloat), null);
const lightBrine = procedure('light', 'brine');
const floating = act(lightBrine, 'move-hook', {positionMm: 100});
const floatingForces = buoyancyForces(floating);
assert.equal(floatingForces.slack, true);
assert.equal(floatingForces.tensionN, 0);
near(floatingForces.displacedCm3, 95 / 1.2);
near(floatingForces.samplePositionMm, 76 / 1.2);
assert.equal(measureBuoyancy(floating), null);
assert.ok(measureBuoyancy(act(floating, 'move-hook', {positionMm: 60})));

const session = createPracticeSession(practice);
const run = session.runs[0];
run.state = floating;
run.notes.conclusion = 'Dây chùng khi mẫu nổi.';
run.readings.push({
  recordedAt: '2026-12-01T00:00:00.000Z', values: measureBuoyancy(half), state: half
});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session), practice), session);
run.readings[0].values.scaleN = -1;
assert.throws(() => parsePracticeSession(serializePracticeSession(session), practice), /Reading/);
run.readings[0].values = measureBuoyancy(half);
run.state = {...floating, airN: -1};
assert.throws(() => parsePracticeSession(serializePracticeSession(session), practice));
assert.deepEqual(fresh, practice.initial());
console.log('PASS v97 buoyancy: ' + modelStates + ' rail states, setup/tare and air reading, pure water and brine, exact float threshold, blocked slack readings, and persisted notebook.');
