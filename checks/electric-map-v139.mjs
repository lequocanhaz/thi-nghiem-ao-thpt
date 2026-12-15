import assert from 'node:assert/strict';
import {charge, fieldAt, fieldLines, SOURCE_KEYS, sourceKeys} from '../dist/l3/electric-map.js';
import {atPoint, pairForce} from '../dist/l3/electric-screen.js';
import {practice as tv} from '../dist/l3/electric-tv.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV} from '../dist/l3/practice-session.js';

const bounds = {xmin: -19, xmax: 19, ymin: -11, ymax: 11};
const act = (s, action) => {
  const before = structuredClone(s), next = tv.apply(s, action).state;
  assert.deepEqual(s, before);
  assert.equal(tv.validate(next), true, JSON.stringify(action));
  return next;
};
const reject = (s, action) => {
  const before = structuredClone(s);
  assert.equal(tv.apply(s, action).state, undefined);
  assert.deepEqual(s, before);
};
const add = (piece, q, xM, yM) => ({type: 'add-charge', piece, q, point: {xM, yM}});
const move = (piece, xM, yM) => ({type: 'place-piece', piece, point: {xM, yM}});
const remove = piece => ({type: 'return-piece', piece});
const empty = act(tv.initial(), {type: 'preset', value: 'empty'});
assert.deepEqual(empty.probe, {xM: 0, yM: 0});
assert.deepEqual(sourceKeys(empty), []);
assert.equal(tv.measure(empty), null);
assert.equal(SOURCE_KEYS.length, 12);

// An independently evaluated Coulomb sum in SI units. Use polar coordinates
// for the vector projections to avoid copying the implementation.
function expected(sources, x = 0, y = 0) {
  let ex = 0, ey = 0, V = 0, nearest = Infinity;
  for (const [q, xM, yM] of sources) {
    const r = Math.hypot(x - xM, y - yM), angle = Math.atan2(y - yM, x - xM);
    const flux = 8.9875517923 * q;
    nearest = Math.min(nearest, r);
    V += flux / r;
    ex += flux * Math.cos(angle) / r ** 2;
    ey += flux * Math.sin(angle) / r ** 2;
  }
  return {ex, ey, E: Math.hypot(ex, ey), V, nearest};
}
const close = (actual, reference) => assert.ok(Math.abs(actual - reference) < 1e-8, actual + ' vs ' + reference);
const layout = [
  [2, -.05, 0], [-2, .05, 0], [-1, 0, .05], [3, 0, -.05],
  [-4, -.08, .05], [1, .08, -.05], [5, -.08, -.05], [-2, .08, .05],
  [2, -.11, .01], [-1, .11, -.02], [-3, -.18, -.10], [4, .18, .10],
];
const states = [];
let state = empty;
for (const [index, [q,x,y]] of layout.entries()) {
  const key = SOURCE_KEYS[index];
  state = act(state, add(key, q, x, y));
  states.push(state);
  const reading = tv.measure(state), field = fieldAt(state, 0, 0), ideal = expected(layout.slice(0, index + 1));
  assert.equal(reading.sourceCount, index + 1);
  assert.deepEqual(atPoint(state), field);
  if (index > 1) assert.equal(pairForce(state), null);
  assert.equal(charge(state, key), q);
  assert.equal(fieldAt(state, x * 100, y * 100), null);
  assert.deepEqual(field.parts.map(p => p.piece), SOURCE_KEYS.slice(0, index + 1));
  for (const k of ['ex','ey','E','V']) close(field[k], ideal[k]);
  assert.equal(reading.fieldNPerC, Math.round(ideal.E));
  assert.equal(reading.exNPerC, Math.round(ideal.ex) || 0);
  assert.equal(reading.eyNPerC, Math.round(ideal.ey) || 0);
  assert.equal(reading.potential, Math.round(ideal.V * 10) / 10);
  assert.equal(reading.nearestDistanceM, Number(ideal.nearest.toFixed(3)));
}

const moved = act(state, move('sourceL', .12, -.06));
assert.equal(charge(moved, 'sourceL'), 4);
assert.notEqual(tv.measure(moved).fieldNPerC, tv.measure(state).fieldNPerC);
const reversed = act(moved, {type:'set-polarity', piece:'sourceL', sign:-1});
const adjusted = act(reversed, {type:'set-strength', piece:'sourceL', value:1});
assert.deepEqual(adjusted.sourceL, {xM:.12, yM:-.06, q:-1});
assert.deepEqual(act(adjusted, {type:'preset', value:'like'}), act(tv.initial(), {type:'preset', value:'like'}));
reject(state, add('sourceM', 2, 0, .08));
reject(state, add('sourceL', 2, 0, .08));
reject(state, move('sourceC', .05, .019));
reject(state, move('sourceC', .02, .02 + .0005));
reject(state, move('sourceC', .181, 0));
assert.equal(act(state, move('sourceC', .05, .02)).sourceC.yM, .02);
for (const q of [0, 1.5, -6, 6, '1', NaN, null]) {
  reject(empty, add('sourceC', q, .01, .08));
  assert.equal(tv.validate({...state, sourceC: {...state.sourceC, q}}), false);
}
assert.equal(tv.validate({...state, sourceC: {...state.sourceC, other: 1}}), false);
const removed = act(state, remove('sourceC'));
assert.equal(Object.hasOwn(removed, 'sourceC'), false);
assert.equal(tv.measure(removed).sourceCount, 11);
assert.deepEqual(act(removed, add('sourceC', ...layout[2])), state);
const single = act(act(states[2], remove('sourceA')), remove('sourceB'));
assert.deepEqual(sourceKeys(single), ['sourceC']);
assert.equal(tv.measure(single).eyNPerC, 3595);
assert.equal(Math.round(atPoint(single).ey), 3595);
assert.equal(atPoint(act(single, move('probe', 0, .039))), null);
assert.equal(tv.measure(act(single, move('probe', 0, .039))), null);
assert.ok(tv.measure(act(single, move('probe', 0, .038))));
assert.equal(tv.measure(act(single, move('probe', 0, .05))), null);
for (const s of [single, states[1], states[2], state]) {
  const count = density => fieldLines(s, bounds, {density}).length;
  assert.ok(count(.65) < count(1.4));
}

// Check each line segment against the superposed vector at its midpoint.
// A connected trajectory is ordered from positive to negative, and in
// particular cannot be duplicated by integrating backwards from the sink.
let segments = 0;
for (const s of [states[2],states[3],states[5],states[8],state,adjusted,removed]) {
  for (const density of [.65, 1, 1.4]) {
    const paths = fieldLines(s, bounds, {density});
    const directions = new Set();
    for (const piece of sourceKeys(s)) {
      const terminal = charge(s, piece) > 0 ? 0 : -1;
      const ends = paths.filter(line => {
        const [x,y] = line.at(terminal);
        return Math.hypot(x - s[piece].xM * 100, y - s[piece].yM * 100) < 1e-8;
      });
      assert.ok(ends.length, 'missing field lines on ' + piece);
      for (const line of ends) {
        const [x,y] = line.at(terminal === 0 ? 1 : -2);
        const key = piece + ':' + Math.atan2(y - 100*s[piece].yM, x - 100*s[piece].xM).toFixed(5);
        assert.ok(!directions.has(key), 'repeated charge tangent');
        directions.add(key);
      }
    }
    for (const path of paths) {
      assert.ok(path.length > 1);
      for (const [x,y] of path) assert.ok(Math.abs(x) <= 19 + 1e-9 && Math.abs(y) <= 11 + 1e-9);
      for (let i = 1; i < path.length; i++) {
        const [x,y] = path[i], [a,b] = path[i-1], dx = x-a, dy = y-b;
        const {ex,ey,E} = fieldAt(s, (x+a)/2, (y+b)/2);
        assert.ok(dx*ex + dy*ey > .99 * Math.hypot(dx, dy)*E, 'backwards line');
        segments++;
      }
    }
  }
}

const archive = createPracticeSession(tv), run = archive.runs[0];
const record = state => ({recordedAt:'2026-12-15T06:00:00.000Z', state, values:tv.measure(state)});
run.readings.push(record(tv.initial()));
assert.deepEqual(tv.csvColumns(archive), []);
run.state = adjusted;
run.readings.push(record(state), record(adjusted), record(single));
const read = () => parsePracticeSession(serializePracticeSession(archive), tv);
assert.deepEqual(read(), archive);
const csv = exportPracticeCSV(archive,tv).slice(1).split('\r\n').map(line=>line.slice(1,-1).split('","'));
const cell = (row, name) => csv[row][csv[0].indexOf(name)];
assert.equal(cell(1, 'xC (m)'), '');
assert.equal(cell(2, 'qC (nC)'), '-1');
assert.equal(cell(2, 'xA (m)'), '-0.05');
assert.equal(cell(2, 'yL (m)'), '0.1');
assert.equal(cell(3, 'xL (m)'), '0.12');
assert.equal(cell(3, 'qL (nC)'), '-1');
assert.equal(cell(4, 'xA (m)'), '');
assert.equal(cell(4, 'xC (m)'), '0');
run.readings.at(-1).values.fieldNPerC++;
assert.throws(read, /Reading/);
console.log(`PASS electric TV v139: 1–12 signed sources, ${segments} oriented segments, 1 mm dragging, 12 mm guard, mixed-session CSV/JSON.`);
