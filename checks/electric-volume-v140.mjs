import assert from 'node:assert/strict';
import {practice as volume, sample, pairForce3D} from '../dist/l3/electric-volume.js';
import {practice as tv} from '../dist/l3/electric-tv.js';
import {practice as tray} from '../dist/l3/electric-practice.js';
import {charge, SOURCE_KEYS} from '../dist/l3/electric-map.js';
import {
  createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV,
} from '../dist/l3/practice-session.js';

const at = (xM, yM, zM) => ({xM, yM, zM});
const move = (piece, ...xyz) => ({type:'place-piece', piece, point:at(...xyz)});
const add = (piece, q, ...xyz) => ({type:'add-charge', piece, q, point:at(...xyz)});
const preset = value => act(volume.initial(), {type:'preset', value});
const reverse = (piece, sign) => ({type:'set-polarity', piece, sign});
const remove = piece => ({type:'return-piece', piece});
const act = (state, action) => {
  const before = structuredClone(state);
  const result = volume.apply(state, action);
  assert.deepEqual(state, before);
  assert.ok(volume.validate(result.state), JSON.stringify({action, result}));
  return result.state;
};
const reject = (state, action) => {
  const before = structuredClone(state);
  assert.equal(volume.apply(state, action).state, undefined);
  assert.deepEqual(state, before);
};
const almost = (a, b) => assert.ok(Math.abs(a-b) <= 1e-8, a + ' vs ' + b);
const k = 8.9875517923e9;
const initial = volume.initial();
assert.equal(volume.validate(initial), true);
assert.deepEqual(initial.sourceA, at(-.126, -.032, .12));
assert.deepEqual(initial.sourceB, at(.126, .032, .18));
assert.equal(sample(initial).parts.length, 2);
const dipole = preset('dipole'), like = preset('like'), single = preset('single'), empty = preset('empty');
assert.equal(sample(empty), null);
assert.equal(volume.measure(empty), null);
assert.equal(volume.measure(like).potential, 719);
assert.equal(sample(like).E, 0);
assert.equal(volume.measure(dipole).exNPerC, 14380);
assert.equal(volume.measure(dipole).potential, 0);
assert.equal(volume.measure(preset('negative')).potential, -359.5);
assert.equal(pairForce3D(single), null);
almost(pairForce3D(dipole).nN, -k * 4e-9 / .01);
almost(pairForce3D(dipole).x, -pairForce3D(like).x);
assert.ok(pairForce3D(like).x < 0);

const ceiling = act(single, move('sourceA', .34, -.18, .30));
const near = act(ceiling, move('probe', .34, -.18, .289));
assert.equal(sample(near), null);
assert.equal(volume.measure(near), null);
reject(near, {type:'read-field'});
const boundary = act(near, move('probe', .34, -.18, .288));
assert.equal(volume.measure(boundary).nearestDistanceM, .012);
assert.equal(volume.measure(boundary).probeZM, .288);
assert.equal(volume.measure(boundary).ezNPerC, Math.round(-k * 2e-9 / .012 ** 2));
const read = act(boundary, {type:'read-field'});
assert.equal(read.read, true);
assert.equal(act(read, move('sourceA', .34, -.18, .299)).read, false);
const lower = act(single, move('probe', 0, 0, .18));
const higher = act(single, move('probe', 0, 0, .21));
almost(sample(lower).ez, sample(higher).ez * 4);
almost(sample(lower).V, sample(higher).V * 2);
const vertical = act(ceiling, add('sourceB', -3, .34, -.18, .28));
const f = pairForce3D(vertical);
almost(f.nN, -k * 6e-9 / .02 ** 2);
almost(f.z, f.nN);
assert.equal(f.x, 0);
assert.equal(f.y, 0);
assert.ok(pairForce3D(act(vertical, reverse('sourceB', 1))).z > 0);
reject(vertical, move('sourceB', .34, -.18, .281));
for (const p of [[.341,0,.1],[0,-.181,.1],[0,0,.009],[0,0,.301],[.0005,.1,.11],
  [0,0,.1001],[0,0,NaN],[0,Infinity,.15],[0,0,'0.1']]) reject(initial, move('sourceA', ...p));
for (const q of [0, '2', undefined, 1.5, -6, NaN]) reject(empty, add('sourceL', q, 0, 0, .20));
reject(empty, add('sourceM', 1, 0, 0, .20));
reject(single, add('sourceA', 2, 0, .1, .2));
reject(single, {type:'place-piece',piece:'probe',point:{xM:0,yM:.05}});
reject(single, {type:'set-strength',piece:'sourceA',value:6});
reject(single, reverse('sourceA', 0));

// Independent spherical-coordinate projection of the Coulomb vectors.
const layout = [
  [1,-.34,.18,.01],[-5,.34,-.18,.30],[3,.10,-.10,.10],[-4,.03,.04,.15],
  [2,.165,.032,.29],[-2,.012,.02,.231],[-1,.22,.06,.30],[1,.20,.14,.21],
  [5,.02,.13,.17],[-3,.032,-.001,.15],[2,.14,.09,.10],[-3,-.19,-.13,.185],
];
let many = empty, ex = 0, ey = 0, ez = 0, V = 0;
for (const [i,[q,x,y,z]] of layout.entries()) {
  many = act(many, add(SOURCE_KEYS[i], q, x, y, z));
  const p = sample(many);
  const a = Math.atan2(-y, -x), b = Math.atan2(.15-z, Math.hypot(x,y));
  const r = Math.sqrt(x*x + y*y + (.15-z)**2);
  const F = k * q * 1e-9 / (r*r);
  ex += F * Math.cos(a) * Math.cos(b);
  ey += F * Math.sin(a) * Math.cos(b);
  ez += F * Math.sin(b);
  V += F * r;
  almost(p.ex, ex); almost(p.ey, ey); almost(p.ez, ez); almost(p.V, V);
  almost(p.E, Math.sqrt(ex**2 + ey**2 + ez**2));
  assert.equal(p.parts.length, i+1);
  assert.ok(p.parts.every((part,j) => part.piece === SOURCE_KEYS[j]));
  assert.equal(volume.measure(many).sourceCount, i+1);
}
const moved = act(many, move('sourceL', -.19, -.13, .30));
assert.equal(charge(moved, 'sourceL'), -3);
const changed = act(act(moved, reverse('sourceL', 1)), {type:'set-strength',piece:'sourceL',value:4});
assert.equal(charge(changed, 'sourceL'), 4);
assert.notEqual(volume.measure(many).fieldNPerC, volume.measure(changed).fieldNPerC);
const missingA = act(changed, remove('sourceA'));
assert.equal(pairForce3D(missingA), null);
assert.equal(volume.measure(missingA).sourceCount, 11);
assert.equal(Object.hasOwn(act(missingA, remove('sourceL')), 'sourceL'), false);
assert.deepEqual(act(changed, {type:'preset', value:'like'}), like);

const restore = s => parsePracticeSession(serializePracticeSession(s), volume);
const row = (practice, state) => ({state, values:practice.measure(state), recordedAt:'2026-12-15T07:00:00.000Z'});
const archive = createPracticeSession(volume);
archive.runs[0].readings.push(row(volume, initial), row(volume, vertical), row(volume, many), row(volume, missingA));
archive.runs[0].state = missingA;
assert.deepEqual(restore(archive), archive);
for (const key of ['ezNPerC', 'probeZM', 'potential', 'fieldNPerC']) {
  const corrupted = structuredClone(archive);
  corrupted.runs[0].readings[0].values[key] += .001;
  assert.throws(() => restore(corrupted), /Reading/);
}

const old = createPracticeSession(tv);
const planar = tv.apply(tv.initial(), {type:'add-charge', piece:'sourceC', point:{xM:.18,yM:.10}, q:-3}).state;
const log = old.runs[0];
log.state = planar;
log.notes.prediction = 'Dữ liệu mặt phẳng';
log.readings.push(row(tray, {...tray.initial(), sourceA:{xM:0,yM:0},probe:{xM:.05,yM:0},read:true}), row(tv,planar));
const next = restore(old), upgraded = next.runs[0];
assert.deepEqual(upgraded.notes, log.notes);
assert.deepEqual(upgraded.readings[1].state, planar);
assert.deepEqual(upgraded.readings[1].values, {...tv.measure(planar), ezNPerC:0, probeZM:0});
assert.equal(upgraded.readings[0].values.potential, 359.5);
assert.equal(upgraded.state.sourceC.q, -3);
assert.equal(upgraded.state.probe.zM, .15);
assert.equal(volume.measure(upgraded.state).fieldNPerC, tv.measure(planar).fieldNPerC);
upgraded.readings.push(row(volume,many), row(volume,missingA));
assert.deepEqual(restore(next), next);
const csv = exportPracticeCSV(next, volume).slice(1).split('\r\n').map(line => line.slice(1,-1).split('","'));
const cell = (i, label) => csv[i][csv[0].indexOf(label)];
assert.equal(cell(1,'zA (m)'), '0');
assert.equal(cell(1,'zC (m)'), '');
assert.equal(cell(2,'qC (nC)'), '-3');
assert.equal(cell(3,'zL (m)'), '0.185');
assert.equal(cell(4,'zA (m)'), '');
assert.equal(cell(4,'qL (nC)'), '4');
console.log('PASS electric projector v140: 3D Coulomb sum, 1–12 charges, pair forces, 30 cm ceiling, 12/20 mm guards and mixed historical CSV/JSON.');
