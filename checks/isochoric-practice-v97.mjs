import assert from 'node:assert/strict';
import {evaluateIsochoricPractice, practice} from '../dist/l3/isochoric-practice.js';
import {createPracticeSession, createRun, parsePracticeSession, serializePracticeSession, validValues} from '../dist/l3/practice-session.js';

const R = 8.314462618;
const heldVolume = 4e-3;
const roomTemperature = 293;
const gasAtRoomTemperature = .1;
const manifoldPressure = gasAtRoomTemperature * R * roomTemperature / heldVolume;
const setBath = bathK => ({type: 'insert-bath', bathK});
const toggleSensor = instrument => ({type: 'toggle-instrument', instrument});
const valve = {type: 'toggle-valve'};
const checkSeal = {type: 'verify-seal'};
const sample = {type: 'sample'};
const thermalStep = {type: 'thermal-step'};
const lift = {type: 'remove-bath'};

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

const close = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

function settle(state, expectedTemperature, trappedAmount) {
  let increments = 0;
  let observed = evaluateIsochoricPractice(state);
  while (observed.temperatureK !== expectedTemperature) {
    reject(state, sample, /settle|valve is open|temperature bath/);
    const previous = observed;
    state = act(state, thermalStep);
    observed = evaluateIsochoricPractice(state);
    assert.equal(practice.measure(state), null);
    assert.equal(observed.volumeM3, heldVolume);
    assert.equal(observed.expansionWorkJ, 0);
    assert.ok(Math.abs(observed.temperatureK - expectedTemperature) < Math.abs(previous.temperatureK - expectedTemperature));
    assert.equal(Math.sign(observed.temperatureK - previous.temperatureK), Math.sign(expectedTemperature - previous.temperatureK));
    if (observed.temperatureK !== expectedTemperature) {
      const expectedStep = expectedTemperature + (previous.temperatureK - expectedTemperature) / Math.exp(.625);
      close(observed.temperatureK, expectedStep, .000501);
    }
    if (trappedAmount === null) {
      close(observed.pressurePa, manifoldPressure, 1e-8);
      close(observed.amountMol, manifoldPressure * heldVolume / (R * observed.temperatureK), 1e-14);
    } else {
      close(observed.amountMol, trappedAmount, 1e-14);
      close(observed.pressurePa, trappedAmount * R * observed.temperatureK / heldVolume, 1e-8);
    }
    increments++;
    assert.ok(increments <= 13, 'a bath reaches equilibrium within 13 steps');
  }
  reject(state, thermalStep, /invalid/);
  return {state, increments};
}

function prepare(temp = roomTemperature) {
  let state = practice.initial();
  state = act(state, toggleSensor('thermometer'));
  state = act(state, toggleSensor('pressureGauge'));
  if (temp !== roomTemperature) {
    state = act(state, setBath(temp));
    state = settle(state, temp, null).state;
  }
  return act(act(state, valve), checkSeal);
}

assert.equal(practice.id, 'isochoric');
const initial = practice.initial();
assert.equal(practice.validate(initial), true);
assert.equal(practice.measure(initial), null);
reject(initial, sample, /valve is open/);
reject(initial, checkSeal, /close the charging valve/i);
reject(initial, toggleSensor('unknown'), /invalid/);
reject(initial, setBath(280), /invalid/);
reject(initial, setBath('313'), /invalid/);
reject(initial, {type: 'set-volume', volumeM3: .006}, /invalid/);
assert.equal(practice.validate({...initial, volumeM3: .006}), false);
assert.equal(practice.validate({...initial, temperatureMK: NaN}), false);
assert.equal(practice.validate({...initial, temperatureMK: 277000}), false);
assert.equal(practice.validate({...initial, sealMK: '293000'}), false);
assert.equal(practice.validate({...initial, bathK: 299}), false);
assert.equal(practice.validate({...initial, thermometer: 1}), false);
assert.equal(practice.validate({...initial, verified: true}), false);
assert.equal(practice.validate({...initial, sampled: true}), false);
assert.equal(evaluateIsochoricPractice({...initial, sampled: true}), null);

let state = act(initial, valve);
reject(state, sample, /check the seal/i);
state = act(state, checkSeal);
reject(state, sample, /both the thermometer and pressure gauge/);
state = act(state, toggleSensor('thermometer'));
reject(state, sample, /both the thermometer and pressure gauge/);
state = act(state, toggleSensor('pressureGauge'));
reject(state, sample, /temperature bath/);

const collected = [];
let totalIncrements = 0;
for (const bath of [278, 293, 313, 333, 353, 278, 353]) {
  const oldTemperature = evaluateIsochoricPractice(state).temperatureK;
  state = act(state, setBath(bath));
  assert.equal(evaluateIsochoricPractice(state).temperatureK, oldTemperature, 'placing the reservoir does not set gas temperature');
  assert.equal(practice.measure(state), null);
  assert.equal(practice.validate({...state, sampled: true}), false);
  const resting = settle(state, bath, gasAtRoomTemperature);
  assert.ok(resting.increments > 0);
  totalIncrements += resting.increments;
  assert.equal(practice.measure(resting.state), null, 'equilibrium does not sample the instruments');
  state = act(resting.state, sample);
  const reading = practice.measure(state);
  assert.equal(validValues(practice, reading), true);
  assert.equal(practice.validateReading(state, reading), true);
  assert.equal(practice.validateReading(state, {...reading, pressureKPa: 0}), false);
  assert.equal(reading.temperatureK, bath);
  close(reading.pressureKPa * 1000, gasAtRoomTemperature * R * bath / heldVolume, 50 + 1e-8);
  close(reading.ratioKPaPerK, gasAtRoomTemperature * R / (heldVolume * 1000), .05 / bath + .000005);
  assert.equal(reading.amountMol, .1);
  assert.equal(reading.volumeL, 4);
  assert.equal(reading.expansionWorkJ, 0);
  assert.deepEqual(act(state, setBath(bath)), state);
  collected.push({recordedAt: '2026-12-01T00:00:00.000Z', state, values: reading});
}
assert.equal(collected[1].values.pressureKPa, 60.9);
assert.equal(collected[4].values.pressureKPa, 73.4);
assert.deepEqual(collected[0].values, collected[5].values);
assert.deepEqual(collected[4].values, collected[6].values);

const removedSensor = act(state, toggleSensor('pressureGauge'));
assert.equal(practice.measure(removedSensor), null);
const restoredSensor = act(removedSensor, toggleSensor('pressureGauge'));
assert.equal(practice.measure(restoredSensor), null, 'reconnecting needs another explicit sample');
const dry = act(state, lift);
assert.equal(practice.measure(dry), null);
const nearRoom = settle(dry, roomTemperature, gasAtRoomTemperature).state;
reject(nearRoom, sample, /temperature bath/);
const tracking = act(state, setBath(278));
const partial = act(tracking, thermalStep);
const changedTarget = act(partial, setBath(333));
assert.equal(evaluateIsochoricPractice(changedTarget).temperatureK, evaluateIsochoricPractice(partial).temperatureK);
assert.equal(practice.measure(changedTarget), null);
settle(changedTarget, 333, gasAtRoomTemperature);

state = act(state, valve);
assert.equal(practice.measure(state), null);
reject(state, sample, /valve is open/);
close(evaluateIsochoricPractice(state).pressurePa, manifoldPressure, 1e-8);
const restocked = act(act(state, valve), checkSeal);
const expectedAmount = manifoldPressure * heldVolume / (R * 353);
close(evaluateIsochoricPractice(restocked).amountMol, expectedAmount, 1e-14);
const coolestAgain = settle(act(restocked, setBath(278)), 278, expectedAmount).state;
assert.ok(practice.measure(act(coolestAgain, sample)).pressureKPa < collected[0].values.pressureKPa);

const hotCharge = prepare(333);
const hotChargeAmount = manifoldPressure * heldVolume / (R * 333);
const nextReadingState = act(settle(act(hotCharge, setBath(293)), 293, hotChargeAmount).state, sample);
const session = createPracticeSession(practice);
session.runs[0].state = nearRoom;
session.runs[0].readings.push(...collected);
const trial = createRun(practice);
assert.deepEqual(trial.state, initial);
trial.state = nextReadingState;
trial.readings.push({recordedAt: '2026-12-01T00:01:00.000Z', state: nextReadingState, values: practice.measure(nextReadingState)});
session.runs.push(trial);
assert.equal(session.runs[1].readings[0].values.pressureKPa, 53.6);
const restored = parsePracticeSession(serializePracticeSession(session), practice);
assert.deepEqual(restored, session);
assert.deepEqual(practice.measure(restored.runs[1].state), trial.readings[0].values);

const forged = structuredClone(session);
forged.runs[1].readings[0].values.pressureKPa += .1;
assert.throws(() => parsePracticeSession(serializePracticeSession(forged), practice), /Reading/);
forged.runs[1].readings[0] = {...trial.readings[0], state: {...trial.state, sampled: false}};
assert.throws(() => parsePracticeSession(serializePracticeSession(forged), practice), /Reading/);
forged.runs[1].state = {...trial.state, temperatureMK: 292000};
assert.throws(() => parsePracticeSession(serializePracticeSession(forged), practice), /Run/);

console.log(`Isochoric practice passed ${totalIncrements} timed relaxation steps across repeated baths, fixed-volume readings, seal/refill and notebook verification.`);
