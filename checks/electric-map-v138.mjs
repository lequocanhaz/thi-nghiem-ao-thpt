import assert from 'node:assert/strict';
import {practice, observeElectricPractice} from '../dist/l3/electric-practice.js';
import {fieldAt, fieldLines} from '../dist/l3/electric-map.js';
import {practice as tv} from '../dist/l3/electric-tv.js';
import {pairForce} from '../dist/l3/electric-screen.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV} from '../dist/l3/practice-session.js';

const k = 8.9875517923e9;
const blank = {...practice.initial(), tv: true};
const apply = (s, action) => {
  const previous = structuredClone(s);
  const {state} = practice.apply(s, action);
  assert.equal(practice.validate(state), true, JSON.stringify(action));
  assert.deepEqual(s, previous);
  return state;
};
const preset = value => apply(blank, {type: 'preset', value});
const sample = state => apply(state, {type: 'read-field'});
const strength = (piece, value) => ({type: 'set-strength', piece, value});
const position = (piece, xM, yM = 0) => ({type: 'place-piece', piece, point: {xM, yM}});
const close = (got, expected, tolerance = 1e-8) => {
  assert.ok(Math.abs(got - expected) <= tolerance, `${got} vs ${expected}`);
};

const dipole = preset('dipole'), like = preset('like'), single = preset('single'), negative = preset('negative');
assert.deepEqual(preset('empty'), blank);
assert.equal(fieldAt(dipole, 5, 0), null);
assert.equal(fieldAt(single, 0, 0), null);
assert.equal(fieldAt(blank, 1, 2).E, 0);
const reference = k * 2e-9 / .05 ** 2;
for (const [state, expected, volts] of [
  [single, reference, k * 2e-9 / .05], [negative, -reference, -k * 2e-9 / .05],
  [dipole, 2 * reference, 0], [like, 0, k * 4e-9 / .05],
]) {
  assert.equal(state.tv, true);
  const p = fieldAt(state, state.probe.xM * 100, state.probe.yM * 100);
  close(p.ex, expected);
  close(p.ey, 0);
  close(p.E, Math.abs(expected));
  close(p.V, volts);
  assert.equal(practice.measure(state), null);
  const result = practice.measure(sample(state));
  assert.equal(result.exNPerC, Math.round(expected));
  assert.equal(result.fieldNPerC, Math.round(Math.abs(expected)));
}

const strong = apply(sample(dipole), strength('sourceA', 5));
assert.equal(practice.measure(strong), null);
assert.equal(apply(sample(strong), strength('sourceA', 5)).read, true);
for (const bad of [0, -2, 1.5, 6, null, '2', NaN]) {
  assert.equal(practice.apply(dipole, strength('sourceA', bad)).state, undefined);
  assert.equal(practice.validate({...dipole, bNC: bad}), false);
}
assert.equal(practice.apply(single, strength('probe', 1)).state, undefined);
assert.equal(practice.apply(single, {type: 'preset', value: 'unknown'}).state, undefined);
assert.equal(practice.validate({...dipole, tv: 'true'}), false);
assert.equal(practice.validate({...dipole, unknown: 0}), false);
assert.equal(practice.apply(single, position('probe', .0005)).state, undefined);
assert.equal(practice.apply(single, position('probe', .181)).state, undefined);
assert.equal(practice.apply(single, position('probe', 0, -.101)).state, undefined);
assert.equal(practice.apply(practice.initial(), position('sourceA', .001)).state, undefined);
assert.equal(practice.apply(single, position('sourceB', .019)).state, undefined);
assert.ok(apply(single, position('sourceB', .02)).sourceB);
assert.ok(apply(single, position('probe', -.18, .1)).probe);
const edge = apply(single, position('sourceA', .176, -.1));
assert.equal(observeElectricPractice(apply(edge, position('probe', .165, -.1))), null);
close(observeElectricPractice(apply(edge, position('probe', .164, -.1))).fieldNPerC, k * 2e-9 / .012 ** 2);

// Oblique unequal charges: check independent analytical components, potential
// gradient and the on-screen preview vs the instrument sample.
const oblique = apply(apply(apply(strong, position('sourceA', -.031, .04)),
  position('sourceB', .039, .03)), position('probe', -.001));
const map = fieldAt(oblique, -.1, 0);
const scale = k * 1e-9 / .05 ** 2;
close(map.ex, scale * (5 * .6 + 2 * .8));
close(map.ey, scale * (-5 * .8 + 2 * .6));
close(map.V, k * 3e-9 / .05);
assert.deepEqual(map.parts.map(p => p.piece), ['sourceA', 'sourceB']);
close(observeElectricPractice(oblique).fieldNPerC, map.E);
const h = .00001, voltage = (x, y) => fieldAt(oblique, x, y).V;
close((voltage(-.1 - h, 0) - voltage(-.1 + h, 0)) * 100 / (2 * h), map.ex, .001);
close((voltage(-.1, -h) - voltage(-.1, h)) * 100 / (2 * h), map.ey, .001);

const bounds = {xmin: -19, xmax: 19, ymin: -11, ymax: 11};
let segments = 0;
for (const state of [blank, single, negative, dipole, like, oblique, {...oblique, aSign: -1},
  {...oblique, aSign: -1, bSign: 1, aNC: 1, bNC: 4}, {...edge, bNC: 5, sourceB: {xM: .156, yM: -.1}}]) {
  const paths = fieldLines(state, bounds);
  if (state === blank) assert.equal(paths.length, 0);
  for (const [point, q] of [[state.sourceA, state.aSign * (state.aNC ?? 2)], [state.sourceB, state.bSign * (state.bNC ?? 2)]]) {
    if (!point) continue;
    const incident = paths.filter(line => {
      const [x, y] = line.at(q > 0 ? 0 : -1);
      return Math.hypot(x - 100 * point.xM, y - 100 * point.yM) < 1e-9;
    });
    assert.equal(incident.length, 8 * Math.abs(q));
  }
  for (const path of paths) {
    assert.ok(path.length > 1);
    for (const [x, y] of path) assert.ok(Math.abs(x) <= 19 + 1e-9 && Math.abs(y) <= 11 + 1e-9);
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1], [x1, y1] = path[i];
      const dx = x1 - x0, dy = y1 - y0;
      const {ex, ey, E} = fieldAt(state, (x0 + x1) / 2, (y0 + y1) / 2);
      assert.ok(dx * ex + dy * ey > .99 * Math.hypot(dx, dy) * E, 'arrow follows E');
      segments++;
    }
  }
}
const session = createPracticeSession(practice);
session.runs[0].state = sample(oblique);
const legacy = {...practice.initial(), sourceA: single.sourceA, probe: single.probe};
for (const state of [sample(legacy), sample(oblique)]) {
  session.runs[0].readings.push({state, recordedAt: '2026-12-15T00:00:00.000Z', values: practice.measure(state)});
}
const restored = parsePracticeSession(serializePracticeSession(session), practice);
assert.deepEqual(restored.runs[0].readings.map(row => row.values), session.runs[0].readings.map(row => row.values));

assert.deepEqual(tv.initial(), dipole);
assert.equal(tv.measure(dipole).exNPerC, 14380);
assert.equal(tv.measure(dipole).potential, 0);
assert.equal(tv.measure(like).fieldNPerC, 0);
assert.equal(tv.measure(like).potential, 719);
assert.equal(tv.measure(negative).potential, -359.5);
assert.equal(tv.measure(single).qB, 0);
assert.equal(tv.measure(blank), null);
assert.equal(tv.measure(apply(single, position('probe', .011))), null);
assert.ok(tv.measure(apply(single, position('probe', .012))));
assert.equal(tv.measure(oblique).qA, 5);
assert.equal(tv.measure(oblique).qB, -2);
assert.equal(tv.measure(oblique).potential, 539.3);
assert.equal(pairForce(single), null);
const attractive = pairForce(dipole), repulsive = pairForce(like);
close(attractive.nN, -k * (2e-9) ** 2 / .1 ** 2 * 1e9);
close(repulsive.nN, -attractive.nN);
close(attractive.dx, 1);
close(attractive.dy, 0);
const diagonal = pairForce(oblique);
close(diagonal.nN, -k * 5e-9 * 2e-9 / (.07 ** 2 + .01 ** 2) * 1e9);
close(diagonal.dy / diagonal.dx, -1 / 7);

const old = createPracticeSession(practice);
old.runs[0].notes.prediction = 'E giảm theo khoảng cách.';
old.runs[0].readings.push(session.runs[0].readings[0]);
old.runs[0].state = {...legacy, probe: null, sourceB: {xM: .05, yM: 0}};
const restore = s => parsePracticeSession(serializePracticeSession(s), tv);
const migrated = restore(old);
const current = migrated.runs[0];
assert.deepEqual(current.notes, old.runs[0].notes);
assert.equal(current.state.tv, true);
assert.deepEqual(current.state.probe, {xM: -.05, yM: 0});
assert.deepEqual(current.readings[0].state, old.runs[0].readings[0].state);
assert.deepEqual(current.readings[0].values,
  {...old.runs[0].readings[0].values, qA: 2, qB: 0, potential: 359.5});
assert.deepEqual(restore(createPracticeSession(practice)).runs[0].state, dipole);
current.readings.push({recordedAt: '2026-12-15T11:00:00.000Z', state: oblique, values: tv.measure(oblique)});
assert.deepEqual(restore(migrated), migrated, 'new and old measurements survive repeated reloads');
const csv = exportPracticeCSV(migrated, tv);
assert.ok(csv.includes('"qA (nC)","qB (nC)","potential (V)"'));
assert.ok(csv.endsWith('"5","-2","539.3"'));
const corrupt = structuredClone(migrated);
corrupt.runs[0].readings[1].values.qA = -5;
assert.throws(() => restore(corrupt), /Reading/);
const badOld = structuredClone(old);
badOld.runs[0].state.sourceB.xM = .15;
assert.throws(() => restore(badOld), /Run/);
console.log(`PASS electric map v138: signed superposition, potential, Coulomb forces, TV bounds, 12 mm limit, ${segments} oriented segments, old/new sessions and CSV.`);
