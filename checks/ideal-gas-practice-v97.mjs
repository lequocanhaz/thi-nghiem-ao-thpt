import assert from 'node:assert/strict';
import {evaluateIdealGasPractice, practice} from '../dist/l3/ideal-gas-practice.js';
import {practice as oldBench} from '../dist/l3/gas-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, validValues} from '../dist/l3/practice-session.js';

const R = 8.314462618;
const piston = volumeM3 => ({type: 'move-piston', volumeM3});
const bath = bathK => ({type: 'choose-bath', bathK});
const valve = {type: 'toggle-valve'};
const pump = {type: 'pump-dose'};
const vent = {type: 'vent-dose'};
const thermal = {type: 'thermal-step'};
const sample = {type: 'sample'};
const exactReading = (state, v, t, n) => {
  const physical = evaluateIdealGasPractice(state);
  assert.ok(physical);
  assert.deepEqual([physical.volumeM3, physical.temperatureK, physical.amountMol], [v, t, n]);
  assert.ok(Math.abs(physical.pressurePa - n * R * t / v) < 1e-8);
  assert.ok(Math.abs(physical.rmsMps - Math.sqrt(3 * R * t / .028)) < 1e-9);
  return physical;
};

function act(state, action) {
  const before = structuredClone(state);
  const result = practice.apply(state, action);
  assert.ok(result.state, `expected ${action.type}`);
  assert.equal(practice.validate(result.state), true);
  assert.deepEqual(state, before);
  return result.state;
}

function reject(state, action, pattern) {
  const before = structuredClone(state);
  const result = practice.apply(state, action);
  assert.equal(result.state, undefined);
  assert.match(result.message[1], pattern);
  assert.deepEqual(state, before);
}

function settle(state, target) {
  let steps = 0;
  while (state.temperatureMK !== target * 1000) {
    const old = state.temperatureMK / 1000;
    reject(state, sample, /temperature to settle|charging valve/);
    state = act(state, thermal);
    const actual = state.temperatureMK / 1000;
    const remaining = Math.abs(actual - target);
    assert.ok(remaining < Math.abs(old - target));
    assert.ok(Math.abs(actual - (target + (old - target) / Math.exp(.625))) <= (remaining === 0 ? .051 : .000501));
    exactReading(state, state.volumeM3, actual, state.doses / 25);
    assert.equal(practice.measure(state), null);
    assert.ok(++steps <= 15);
  }
  reject(state, thermal, /invalid/);
  return state;
}

const start = {volumeM3: .006, doses: 6, temperatureMK: 300000, bathK: 300, valveOpen: false, sampled: false};
assert.equal(practice.id, 'gas');
assert.deepEqual(practice.columns.map(({key}) => key), ['volumeL', 'pressureKPa', 'temperatureK', 'amountMol']);
assert.equal(practice.measure(start), null);
const atSixL = exactReading(start, .006, 300, .24);
assert.deepEqual(practice.measure(act(start, sample)), {volumeL: 6, pressureKPa: 99.8, temperatureK: 300, amountMol: .24});
reject(start, pump, /open the charging valve/i);
reject(start, vent, /open the charging valve/i);
for (const action of [piston(.001), piston(.011), piston(Infinity), bath(0), bath('350'), {type: 'set-amount', amountMol: .4}]) {
  reject(start, action, /invalid/);
}
for (const bad of [null, {}, {...start, doses: 0}, {...start, temperatureMK: 250001.1}, {...start, bathK: 300000},
  {...start, amountMol: .24}, {...start, valveOpen: true, sampled: true}, {...start, bathK: 350, sampled: true}]) {
  assert.equal(practice.validate(bad), false);
  assert.equal(evaluateIdealGasPractice(bad), null);
}

let compressed = act(act(start, sample), piston(.003));
assert.equal(practice.measure(compressed), null);
assert.ok(Math.abs(exactReading(compressed, .003, 300, .24).pressurePa / atSixL.pressurePa - 2) < 1e-12);
compressed = act(compressed, sample);
assert.deepEqual(practice.measure(compressed), {volumeL: 3, pressureKPa: 199.5, temperatureK: 300, amountMol: .24});
assert.deepEqual(act(compressed, piston(.003)), compressed);

let warming = act(compressed, bath(450));
assert.equal(evaluateIdealGasPractice(warming).temperatureK, 300);
assert.equal(practice.measure(warming), null);
warming = settle(warming, 450);
const at450 = exactReading(warming, .003, 450, .24);
assert.ok(Math.abs(at450.pressurePa / evaluateIdealGasPractice(compressed).pressurePa - 1.5) < 1e-12);
assert.ok(Math.abs(at450.rmsMps / atSixL.rmsMps - Math.sqrt(1.5)) < 1e-12);
assert.equal(practice.measure(warming), null);
const hottest = act(warming, sample);
assert.deepEqual(practice.measure(hottest), {volumeL: 3, pressureKPa: 299.3, temperatureK: 450, amountMol: .24});
const cooled = settle(act(hottest, bath(250)), 250);
assert.equal(evaluateIdealGasPractice(cooled).rmsMps < atSixL.rmsMps, true);

let filling = act(hottest, valve);
reject(filling, sample, /close the charging valve/i);
filling = act(filling, pump);
exactReading(filling, .003, 450, .28);
filling = act(filling, vent);
assert.deepEqual(evaluateIdealGasPractice(filling), at450);
while (filling.doses < 12) filling = act(filling, pump);
reject(filling, pump, /maximum/);
const filled = act(act(filling, valve), sample);
const doubled = exactReading(filled, .003, 450, .48);
assert.equal(doubled.rmsMps, at450.rmsMps);
assert.ok(Math.abs(doubled.pressurePa / at450.pressurePa - 2) < 1e-12);
assert.equal(practice.measure(filled).amountMol, .48);
filling = act(filled, valve);
while (filling.doses > 1) filling = act(filling, vent);
reject(filling, vent, /minimum/);
exactReading(act(filling, valve), .003, 450, .04);

const session = createPracticeSession(oldBench);
session.runs[0].state = {volumeM3: .006053214};
for (const volumeM3 of [.002, .00217, .0049627, .006053214, .01]) {
  const state = {volumeM3};
  assert.equal(practice.validate(state), true);
  exactReading(state, volumeM3, 300, .24);
  const oldValues = oldBench.measure(state);
  assert.deepEqual(practice.measure(state), oldValues);
  assert.equal(practice.validateReading(state, oldValues), true);
  session.runs[0].readings.push({recordedAt: '2026-12-01T00:00:00.000Z', state, values: oldValues});
}
const migrated = parsePracticeSession(serializePracticeSession(session), practice);
assert.deepEqual(migrated, session, 'previous sessions remain byte-compatible after parsing');
const changedFromLegacy = act(migrated.runs[0].state, piston(.006));
assert.equal(practice.measure(changedFromLegacy), null);
exactReading(changedFromLegacy, .006, 300, .24);

const fresh = createPracticeSession(practice);
fresh.runs[0].state = filled;
const values = practice.measure(filled);
assert.equal(validValues(practice, values), true);
fresh.runs[0].readings.push({recordedAt: '2026-12-01T00:00:00.000Z', state: filled, values});
assert.deepEqual(parsePracticeSession(serializePracticeSession(fresh), practice), fresh);
fresh.runs[0].readings[0].values = {...values, amountMol: .24};
assert.throws(() => parsePracticeSession(serializePracticeSession(fresh), practice), /Reading/);

console.log('Ideal gas practice passed independent pV = nRT and molecular-speed checks, pump/bleed limits, thermal transitions, and old notebook compatibility.');
