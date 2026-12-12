import assert from 'node:assert/strict';
import {experiments} from '../dist/experiments.js';
import {solenoidPractice, wire_fieldPractice} from '../dist/l3/magnetic-field-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const benches = [wire_fieldPractice, solenoidPractice];

function change(bench, state, type, properties) {
  const before = structuredClone(state);
  const result = bench.apply(state, {type, ...properties});
  assert.deepEqual(state, before, 'an operation leaves its input untouched');
  assert(bench.validate(result.state), JSON.stringify(result));
  return result.state;
}

function rejected(bench, state, type, properties, reason) {
  const result = bench.apply(state, {type, ...properties});
  assert.equal(result.state, undefined);
  assert.match(result.message[1], reason);
}

function connect(bench, state, reverse = false) {
  state = change(bench, state, 'connect-lead', {lead:'positive', post:reverse ? 'B' : 'A'});
  state = change(bench, state, 'connect-lead', {lead:'negative', post:reverse ? 'A' : 'B'});
  return change(bench, state, 'toggle-current');
}

function read(bench, state) {
  assert.equal(bench.measure(state), null);
  return bench.measure(change(bench, state, 'read-probe'));
}

function closeTo(value, expected, tolerance = .050000001) {
  assert(Math.abs(value - expected) <= tolerance, `${value} differs from ${expected}`);
}

for (const bench of benches) {
  assert(experiments.some(({id}) => id === bench.id));
  const free = bench.initial();
  assert(bench.validate(free));
  assert.equal(bench.measure(free), null);
  rejected(bench, free, 'toggle-current', {}, /Open circuit/);
  rejected(bench, free, 'read-probe', {}, /Close the switch/);
  rejected(bench, free, 'move-probe', {value:Infinity}, /Check your operation/);
  rejected(bench, free, 'connect-lead', {lead:'constructor', post:'B'}, /Check your operation/);
  rejected(bench, free, 'connect-lead', {lead:'negative', post:'C'}, /Check your operation/);
  rejected(bench, free, 'move-probe', {value:4.5}, /Check your operation/);
  rejected(bench, free, 'turn-probe', {value:270}, /Check your operation/);
  rejected(bench, free, 'select-current', {value:-1}, /Check your operation/);
  assert(!bench.validate({...free, closed:true}));
  assert(!bench.validate({...free, read:true}));

  let short = change(bench, free, 'connect-lead', {lead:'positive', post:'A'});
  short = change(bench, short, 'connect-lead', {lead:'negative', post:'A'});
  rejected(bench, short, 'toggle-current', {}, /shorted/);
  short = change(bench, short, 'disconnect-lead', {lead:'negative'});
  assert(short.negative === null);
  rejected(bench, short, 'toggle-current', {}, /Open circuit/);

  let powered = connect(bench, free);
  rejected(bench, powered, 'connect-lead', {lead:'negative', post:'A'}, /Open the switch/);
  rejected(bench, powered, 'disconnect-lead', {lead:'negative'}, /Open the switch/);
  powered = change(bench, powered, 'read-probe');
  const ready = bench.measure(powered);
  assert(bench.validateReading(powered, ready));
  assert(!bench.validateReading(powered, {...ready, fieldMicroT:ready.fieldMicroT + 1}));
  assert(!bench.validateReading(powered, {...ready, extra:1}));
  assert(!bench.validateReading(free, ready));
  assert.equal(bench.measure(change(bench, powered, 'move-probe', {value:12})), null);
  assert.equal(bench.measure(change(bench, powered, 'turn-probe', {value:90})), null);
  assert.equal(bench.measure(change(bench, powered, 'select-current', {value:5})), null);
  assert.equal(bench.measure(change(bench, powered, 'toggle-current')), null);

  const session = createPracticeSession(bench);
  session.runs[0].state = powered;
  session.runs[0].readings.push({recordedAt:'2026-12-01T10:00:00.000Z', values:ready, state:powered});
  const exported = serializePracticeSession(session);
  assert.deepEqual(parsePracticeSession(exported, bench), session);
  assert.match(exportPracticeCSV(session, bench), /"fieldMicroT \(µT\)"/);
  const forged = JSON.parse(exported);
  forged.runs[0].readings[0].values.fieldMicroT += 1;
  assert.throws(() => parsePracticeSession(JSON.stringify(forged), bench), /Reading/);
}

const wire = wire_fieldPractice;
const wirePowered = connect(wire, wire.initial());
for (const cm of [0, 1]) {
  const near = change(wire, wirePowered, 'move-probe', {value:cm});
  rejected(wire, near, 'read-probe', {}, /too close/);
  assert.equal(wire.measure(near), null);
}
rejected(wire, wirePowered, 'move-probe', {value:21}, /Check your operation/);
rejected(wire, wirePowered, 'select-winding', {value:700}, /Check your operation/);
assert.equal(read(wire, wirePowered).fieldMicroT, 5);

let wireCases = 0;
let coilCases = 0;
for (let currentA = 0; currentA <= 5; currentA++) {
  const setCurrent = (bench, state) => change(bench, state, 'select-current', {value:currentA});
  const wireForward = setCurrent(wire, wirePowered);
  const wireReverse = setCurrent(wire, connect(wire, wire.initial(), true));
  for (let cm = 2; cm <= 20; cm++) {
    const position = (bench, state) => change(bench, state, 'move-probe', {value:cm});
    const fwd = position(wire, wireForward);
    const rev = position(wire, wireReverse);
    const a = read(wire, fwd);
    const b = read(wire, rev);
    assert.equal(a.positionM, cm / 100);
    assert.equal(b.currentA, -currentA || 0);
    assert.equal(a.fieldMicroT, -b.fieldMicroT || 0);
    // Ampère's law circulation around a straight wire: ∮ B dl = µ₀I.
    closeTo(a.fieldMicroT * cm, 20 * currentA, .05 * cm + 1e-9);
    assert.equal(read(wire, change(wire, fwd, 'turn-probe', {value:90})).fieldMicroT, 0);
    assert.equal(read(wire, change(wire, fwd, 'turn-probe', {value:180})).fieldMicroT, b.fieldMicroT);
    wireCases += 4;
  }
  for (const turns of [300, 500, 700]) {
    const coil = solenoidPractice;
    const selected = change(coil, coil.initial(), 'select-winding', {value:turns});
    const coilForward = setCurrent(coil, connect(coil, selected));
    const coilReverse = setCurrent(coil, connect(coil, selected, true));
    rejected(coil, coilForward, 'select-winding', {value:300}, /Open the switch/);
    for (const cm of [-30, -13, 13, 30]) {
      const outside = change(coil, coilForward, 'move-probe', {value:cm});
      rejected(coil, outside, 'read-probe', {}, /middle of the coil/);
    }
    for (const cm of [-12, -7, 0, 7, 12]) {
      const fwd = change(coil, coilForward, 'move-probe', {value:cm});
      const rev = change(coil, coilReverse, 'move-probe', {value:cm});
      const a = read(coil, fwd);
      const b = read(coil, rev);
      assert.equal(a.positionM, cm / 100);
      assert.equal(a.turns, turns);
      // 2.5132741229 µT per amp-turn, an independent conversion for 0.50 m.
      closeTo(a.fieldMicroT, 2.5132741229 * turns * currentA);
      assert.equal(a.fieldMicroT, -b.fieldMicroT || 0);
      assert.equal(read(coil, change(coil, fwd, 'turn-probe', {value:90})).fieldMicroT, 0);
      coilCases += 3;
    }
  }
}

const coil = solenoidPractice;
assert.equal(read(coil, connect(coil, coil.initial())).fieldMicroT, 2513.3);
assert.notEqual(wire.id, coil.id);
assert.throws(() => parsePracticeSession(serializePracticeSession(createPracticeSession(wire)), coil), /Session identity/);
console.log(`PASS two direct magnetic benches: ${wireCases} wire and ${coilCases} solenoid readings, sign/projection/limits, genuine circuit setup and notebook validation.`);
