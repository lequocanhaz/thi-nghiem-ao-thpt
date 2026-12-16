import assert from 'node:assert/strict';
import {rc, read, range, labels, parts, evaluateIdealGasPractice} from '../dist/l3/ideal-gas-model.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV} from '../dist/l3/practice-session.js';

const R = 8.314462618;
const lock = id => ({type: 'lock', id});
const set = (id, value) => ({type: 'set', id, value});
const valve = {type: 'toggle-valve'}, pump = {type: 'pump-dose'}, vent = {type: 'vent-dose'};
const reset = {type: 'reset'}, clear = {type: 'clear'};
const almost = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' vs ' + expected);

function act(state, ...actions) {
  for (const action of actions) {
    const result = rc.apply(Object.freeze(state), action);
    assert.ok(result.state, JSON.stringify({state, action, error: result.message}));
    state = result.state;
    assert.equal(rc.validate(state), true, JSON.stringify(state));
  }
  return state;
}

function reject(state, action) {
  const result = rc.apply(Object.freeze(state), action);
  assert.equal(result.state, undefined, JSON.stringify(action));
  assert.ok(result.message[0] && result.message[1]);
}

function physical(state) {
  const s = read(state);
  assert.ok(s.T >= 200 && s.T <= 500 && s.V >= 2 && s.V <= 10);
  almost(s.P * s.V, s.n * R * s.T);
  almost(s.rms, Math.sqrt(3 * R * s.T / s.molar));
  const si = evaluateIdealGasPractice(state);
  almost(si.pressurePa, s.P * 1000);
  almost(si.volumeM3, s.V / 1000);
  almost(si.rmsMps, s.rms);
  return s;
}

assert.equal(rc.id, 'gas');
assert.deepEqual(parts, ['cylinder', 'piston', 'gauge', 'heater', 'hose']);
assert.equal(labels.length, parts.length);
assert.ok(labels.every(pair => pair[0] && pair[1]));
assert.deepEqual(rc.columns.map(c => [c.key, c.unit]),
  [['volumeL', 'L'], ['pressureKPa', 'kPa'], ['temperatureK', 'K'], ['amountMol', 'mol']]);

const blank = rc.initial();
let built = blank;
for (const [kit, part] of parts.entries()) {
  assert.equal(read(built).kit, kit);
  assert.equal(rc.canRecord(built), false);
  assert.equal(rc.measure(built), null);
  reject(built, {type: 'fit', part: parts[(kit + 1) % parts.length]});
  for (const action of [set('V', 3), lock('P'), valve, pump]) reject(built, action);
  built = act(built, {type: 'fit', part});
}
assert.deepEqual(physical(built), {
  kit: 5, lock: 'T', T: 300, V: 6, n: .24, P: .24 * R * 300 / 6, molar: .039948,
  open: false, saved: false, rms: Math.sqrt(3 * R * 300 / .039948)
});
assert.equal(rc.canRecord(built), true);
assert.deepEqual(rc.measure(built), {volumeL: 6, pressureKPa: 99.8, temperatureK: 300, amountMol: .24});
assert.deepEqual(rc.measure(act(built, set('V', 3))), {volumeL: 3, pressureKPa: 199.5, temperatureK: 300, amountMol: .24});
assert.deepEqual(rc.measure(act(built, lock('V'), set('T', 450))), {volumeL: 6, pressureKPa: 149.7, temperatureK: 450, amountMol: .24});
assert.deepEqual(rc.measure(act(built, lock('P'), set('T', 450))), {volumeL: 9, pressureKPa: 99.8, temperatureK: 450, amountMol: .24});
for (const action of [null, {}, {type: 'fit'}, set('T', 400), set('V', NaN), set('V', '4'), set('P', Infinity),
  set('n', .48), lock('n'), pump, vent, {type: 'set-amount', amountMol: .01}]) reject(built, action);
for (const bad of [null, {}, {...built, kit: 6}, {...built, kit: 2.5}, {...built, lock: 'n'}, {...built, V: 1},
  {...built, P: 99.8}, {...built, T: 501}, {...built, n: .241}, {...built, molar: .04}, {...built, open: 0},
  {...built, volumeM3: .006}, {...blank, saved: true}, {...blank, open: true}]) {
  assert.equal(rc.validate(bad), false);
  assert.equal(rc.measure(bad), null);
  assert.equal(evaluateIdealGasPractice(bad), null);
}

const saved = rc.afterRecord(built);
assert.equal(read(saved).saved, true);
assert.equal(rc.canRecord(saved), false);
assert.equal(rc.canRecord(act(saved, lock('P'), set('T', 300), valve, valve)), false);
assert.equal(rc.canRecord(act(saved, set('V', 6.00001))), false);
assert.equal(rc.canRecord(act(saved, set('V', 6.1))), true);
const open = act(saved, lock('P'), valve);
assert.equal(rc.canRecord(open), false);
assert.equal(rc.measure(open), null);
assert.equal(rc.afterRecord(open), open);
for (const action of [lock('T'), set('T', 410)]) reject(open, action);
const charged = act(open, pump, valve);
assert.equal(rc.canRecord(charged), true);
assert.equal(physical(charged).n, .28);
assert.equal(read(charged).V, 6);
assert.equal(read(charged).T, 300);
assert.equal(read(charged).P, read(act(charged, set('T', 380))).P);
assert.deepEqual(act(charged, reset), built);
assert.deepEqual(act(charged, clear), blank);

let exact = act(built, set('P', 110.1234567), lock('P'));
for (let i = 0; i < 1000; i++) {
  exact = act(exact, i % 2 ? set('T', 200 + (i * 47) % 301) : set('V', 2 + ((i * 3.13) % 8)));
  assert.equal(physical(exact).P, 110.1234567);
}

// Exercise all dose levels, both ends of the slider domains, and the
// isobaric corners at which the piston and thermostat cannot move further.
let cylinder = act(built, valve);
for (let i = 0; i < 5; i++) cylinder = act(cylinder, vent);
reject(cylinder, vent);
let changes = 0;
for (let dose = 1; dose <= 12; dose++) {
  if (dose > 1) cylinder = act(cylinder, pump);
  assert.equal(physical(cylinder).n, dose / 25);
  const closed = act(cylinder, valve);
  for (const V of [2, 3.43, 6, 8.98, 10]) for (const T of [200, 278.15, 300, 485, 500]) {
    const base = act(closed, set('V', V), lock('V'), set('T', T));
    const {P, n} = read(base), nR = n * R;
    for (const fixed of ['T', 'V', 'P']) {
      const state = act(base, lock(fixed));
      const expected = fixed === 'T' ? {V: [2, 10], P: [nR * T / 10, nR * T / 2]}
        : fixed === 'V' ? {T: [200, 500], P: [nR * 200 / V, nR * 500 / V]}
        : {T: [Math.max(200, P * 2 / nR), Math.min(500, P * 10 / nR)],
           V: [Math.max(2, nR * 200 / P), Math.min(10, nR * 500 / P)]};
      reject(state, set(fixed, read(state)[fixed]));
      for (const [id, limits] of Object.entries(expected)) {
        const [lo, hi] = range(state, id);
        almost(lo, limits[0]);
        almost(hi, limits[1]);
        assert.ok(lo <= hi);
        assert.deepEqual(range(read(state), id), [lo, hi]);
        for (const value of [lo - 10, lo, (lo + hi) / 2, hi, hi + 10]) {
          const result = physical(act(state, set(id, value)));
          assert.equal(result[fixed], read(state)[fixed]);
          almost(result[id], Math.max(lo, Math.min(hi, value)));
          assert.equal(result.n, n);
          changes++;
        }
      }
    }
  }
}
reject(cylinder, pump);

const v94 = {volumeM3: .006053214};
const v97 = {volumeM3: .004, doses: 8, temperatureMK: 350000, bathK: 350, valveOpen: false, sampled: true};
for (const old of [v94, v97, {...v97, sampled: false, temperatureMK: 314123}]) {
  const before = physical(old);
  assert.equal(before.kit, 5);
  assert.equal(before.molar, .028);
  const next = act(old, lock('P'), set('T', 400));
  assert.equal(physical(next).molar, .028);
  assert.equal(read(next).P, before.P);
  assert.equal(rc.canRecord(next), true);
  assert.equal(read(act(next, valve, pump, valve, reset, clear)).molar, .028);
}
const session = createPracticeSession(rc);
const run = session.runs[0];
run.state = saved;
run.notes.analysis = 'Khảo sát khí lí tưởng';
for (const state of [v94, v97, rc.afterRecord(v94), rc.afterRecord(v97), saved, rc.afterRecord(exact)]) {
  run.readings.push({recordedAt: '2026-12-01T00:00:00.000Z', state, values: rc.measure(state)});
}
assert.deepEqual(run.readings[0].values, run.readings[2].values);
assert.deepEqual(run.readings[1].values, run.readings[3].values);
assert.deepEqual(parsePracticeSession(serializePracticeSession(session), rc), session);
assert.equal(exportPracticeCSV(session, rc).split('\r\n')[0].split(',').length, 7);
run.readings.at(-1).values.pressureKPa += .1;
assert.throws(() => parsePracticeSession(serializePracticeSession(session), rc), /Reading/);

console.log('PASS gas v160:', changes, 'slider moves, 1000 isobaric adjustments, 12 charges, Ar speed, manual recording, and v94/v97 notebooks.');
