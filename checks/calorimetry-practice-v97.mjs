import assert from 'node:assert/strict';
import {applyCalorimetry, calorimetryProfile, measureCalorimetry, practice} from '../dist/l3/calorimetry-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(state, type, fields = {}) {
  const answer = applyCalorimetry(state, {type, ...fields});
  assert.ok(answer.state, JSON.stringify({state, type, fields, message: answer.message}));
  assert.equal(practice.validate(answer.state), true);
  return answer.state;
}

function refuse(state, type, fields = {}) {
  const answer = applyCalorimetry(state, {type, ...fields});
  assert.equal(answer.state, undefined);
  assert.equal(answer.message.length, 2);
}

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' != ' + expected);
}

const initial = Object.freeze(practice.initial());
assert.equal(measureCalorimetry(initial), null);
assert.equal(calorimetryProfile(initial).probeC, null);
refuse(initial, 'stir');
refuse(initial, 'wait');
refuse(initial, 'pour', {source: '__proto__'});
refuse(initial, 'configure-source', {field: 'depthMm', value: 5});
refuse(initial, 'configure-source', {field: 'warmC', value: '60'});
refuse(initial, 'configure-source', {field: 'coolMl', value: -10});
refuse(initial, 'configure-source', {field: 'warmMl', value: 900});
for (const depthMm of [NaN, Infinity, -1, 153, 30.5, '50']) {
  refuse(initial, 'move-probe', {depthMm});
  assert.equal(calorimetryProfile({...initial, depthMm}), null);
}
for (const modification of [
  {warmC: 20}, {warmC: Infinity}, {waitS: 10}, {stirS: NaN},
  {coolPoured: 1}, {warmPoured: null}, {coolMl: 500}
]) {
  assert.equal(practice.validate({...initial, ...modification}), false);
  assert.equal(measureCalorimetry({...initial, ...modification}), null);
}

const firstPour = act(initial, 'pour', {source: 'warm'});
assert.equal(calorimetryProfile(firstPour).surfaceMm, 120);
assert.equal(calorimetryProfile(act(firstPour, 'move-probe', {depthMm: 120})).probeC, null);
assert.equal(calorimetryProfile(act(firstPour, 'move-probe', {depthMm: 121})).probeC, 60);
assert.equal(measureCalorimetry(act(firstPour, 'move-probe', {depthMm: 130})), null);
refuse(firstPour, 'pour', {source: 'warm'});
refuse(firstPour, 'configure-source', {field: 'warmC', value: 80});
refuse(firstPour, 'wait');
const both = act(firstPour, 'pour', {source: 'cool'});
assert.equal(calorimetryProfile(both).surfaceMm, 80);
assert.equal(calorimetryProfile(both).boundaryMm, 120);
assert.equal(calorimetryProfile(act(both, 'move-probe', {depthMm: 100})).probeC, 60);
const lower = act(both, 'move-probe', {depthMm: 140});
assert.equal(calorimetryProfile(lower).probeC, 20);
assert.equal(measureCalorimetry(lower), null);
const stirredOnce = act(lower, 'stir');
const waitedOnce = act(lower, 'wait');
assert.ok(calorimetryProfile(stirredOnce).differenceC < calorimetryProfile(waitedOnce).differenceC);

const stir = (state, n) => {
  for (let step = 0; step < n; step++) state = act(state, 'stir');
  return state;
};
const mixed = stir(lower, 3);
assert.deepEqual(measureCalorimetry(mixed), {
  predictedC: 40, observedC: 40, coolMl: 100, warmMl: 100, coolC: 20, warmC: 60, elapsedS: 30
});
assert.equal(measureCalorimetry(act(mixed, 'move-probe', {depthMm: 80})), null);
let passivelyMixed = lower;
let waits = 0;
while (!measureCalorimetry(passivelyMixed) && waits < 60) {
  passivelyMixed = act(passivelyMixed, 'wait');
  waits++;
}
assert.ok(measureCalorimetry(passivelyMixed));
assert.ok(waits > 3);
assert.equal(measureCalorimetry(passivelyMixed).predictedC, 40);
const atLimit = stir(lower, 60);
refuse(atLimit, 'stir');
refuse(atLimit, 'wait');
assert.equal(practice.validate({...atLimit, waitS: 10}), false);

let cases = 0;
for (const coolMl of [50, 100, 150, 175]) {
  for (const warmMl of [50, 100, 150, 175]) {
    for (const coolC of [10, 15, 20, 25]) {
      for (const warmC of [40, 50, 60, 70, 80]) {
        let configured = initial;
        for (const [field, value] of Object.entries({coolMl, warmMl, coolC, warmC})) {
          configured = act(configured, 'configure-source', {field, value});
        }
        const pourBoth = (first, second) => act(act(configured, 'pour', {source: first}), 'pour', {source: second});
        assert.deepEqual(pourBoth('cool', 'warm'), pourBoth('warm', 'cool'));
        let mixture = act(pourBoth('cool', 'warm'), 'move-probe', {depthMm: 152});
        close(calorimetryProfile(mixture).probeC, coolC);
        const expectedChamberRiseMm = (coolMl + warmMl) * .4;
        close(160 - calorimetryProfile(mixture).surfaceMm, expectedChamberRiseMm);
        const inputJ = 4.186 * coolMl * coolC + 4.186 * warmMl * warmC;
        for (let step = 0; step < 4; step++) {
          const profile = calorimetryProfile(mixture);
          const heatGainedJ = 4.186 * coolMl * (profile.coolC - coolC);
          const heatLostJ = 4.186 * warmMl * (warmC - profile.warmC);
          close(heatGainedJ, heatLostJ, 1e-8);
          assert.ok(heatGainedJ >= -1e-8);
          close(profile.equilibriumC, inputJ / (4.186 * (coolMl + warmMl)));
          assert.ok(profile.coolC <= profile.equilibriumC && profile.equilibriumC <= profile.warmC);
          if (step < 3) {
            const next = act(mixture, 'stir');
            assert.ok(calorimetryProfile(next).differenceC < profile.differenceC);
            mixture = next;
          }
        }
        const values = measureCalorimetry(mixture);
        assert.ok(values);
        assert.equal(values.elapsedS, 30);
        close(values.predictedC, values.observedC, .2);
        cases++;
      }
    }
  }
}

const session = createPracticeSession(practice);
const run = session.runs[0];
run.state = mixed;
run.notes.analysis = 'Phần nguội thu lượng nhiệt bằng phần ấm tỏa ra.';
run.readings.push({
  recordedAt: '2026-12-01T00:00:00.000Z', values: measureCalorimetry(mixed), state: mixed
});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session), practice), session);
run.readings[0].values.observedC = 199;
assert.throws(() => parsePracticeSession(serializePracticeSession(session), practice), /Reading/);
assert.deepEqual(initial, practice.initial());
console.log('PASS v97 water calorimetry: ' + cases + ' controlled mixtures, energy conservation, local thermometer, active/passive equilibration, dry probe and strict saved rows.');
