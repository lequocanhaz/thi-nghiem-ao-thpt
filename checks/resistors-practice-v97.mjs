import assert from 'node:assert/strict';
import {inspectResistorWiring, parallelPractice, seriesPractice} from '../dist/l3/resistors-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, validValues} from '../dist/l3/practice-session.js';

const points = ['N', 'P', 'R1A', 'R1B', 'R2A', 'R2B'];
const allowedLeads = points.flatMap((from, index) => points.slice(index + 1).map(to => [from, to]));
const r1 = ['R1A', 'R1B'];
const r2 = ['R2A', 'R2B'];

function reachable(from, to, edges) {
  const visited = new Set([from]);
  const pending = [from];
  while (pending.length) {
    const node = pending.shift();
    if (node === to) return true;
    for (const [first, second] of edges) {
      if (first !== node && second !== node) continue;
      const adjacent = first === node ? second : first;
      if (visited.has(adjacent)) continue;
      visited.add(adjacent);
      pending.push(adjacent);
    }
  }
  return false;
}

function expectedTopology(leads) {
  if (reachable('P', 'N', leads)) return 'short';
  if (reachable(...r1, leads) || reachable(...r2, leads)) return 'bypass';
  const firstAlone = reachable('P', 'N', [...leads, r1]);
  const secondAlone = reachable('P', 'N', [...leads, r2]);
  if (firstAlone && secondAlone) return 'parallel';
  if (firstAlone || secondAlone) return 'incomplete';
  return reachable('P', 'N', [...leads, r1, r2]) ? 'series' : 'open';
}

const act = (practice, state, action) => {
  const old = structuredClone(state);
  const result = practice.apply(state, action);
  assert.ok(result.state, `expected ${practice.id} ${action.type} to succeed`);
  assert.equal(practice.validate(result.state), true);
  assert.deepEqual(state, old, 'the previous bench state is immutable');
  return result.state;
};
const reject = (practice, state, action, message) => {
  const old = structuredClone(state);
  const result = practice.apply(state, action);
  assert.equal(result.state, undefined);
  assert.match(result.message[1], message);
  assert.deepEqual(state, old);
};
const toggle = {type: 'toggle-switch'};
const connect = (from, to) => ({type: 'connect', from, to});
const disconnect = (from, to) => ({type: 'disconnect', from, to});
const component = (name, value) => ({type: 'select-component', component: name, value});
const wire = (practice, leads, initial = practice.initial()) => leads.reduce((state, [from, to]) => act(practice, state, connect(from, to)), initial);
const regularSeries = [['P', 'R1A'], ['R1B', 'R2A'], ['R2B', 'N']];
const flippedSeries = [['P', 'R2B'], ['R2A', 'R1B'], ['R1A', 'N']];
const regularParallel = [['P', 'R1A'], ['N', 'R1B'], ['P', 'R2A'], ['N', 'R2B']];
const indirectParallel = [['R1A', 'P'], ['R2B', 'R1A'], ['N', 'R2A'], ['R2A', 'R1B']];

const topologyCounts = {};
const seriesStart = seriesPractice.initial();
for (let mask = 0; mask < 2 ** allowedLeads.length; mask++) {
  const wires = allowedLeads.filter((_, bit) => mask & (1 << bit));
  const state = {...seriesStart, wires};
  const expected = expectedTopology(wires);
  assert.equal(inspectResistorWiring(state), expected, `unexpected topology for ${JSON.stringify(wires)}`);
  topologyCounts[expected] = (topologyCounts[expected] || 0) + 1;
  for (const practice of [seriesPractice, parallelPractice]) {
    assert.equal(practice.validate(state), true);
    assert.equal(practice.measure(state), null);
    const canPower = expected === practice.id;
    assert.equal(practice.validate({...state, closed: true}), canPower, `wrong restored switch state for ${expected}`);
    assert.equal(Boolean(practice.apply(state, toggle).state?.closed), canPower, `wrong switch response for ${expected}`);
  }
}
assert.deepEqual(Object.keys(topologyCounts).sort(), ['bypass', 'incomplete', 'open', 'parallel', 'series', 'short']);

const close = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) <= tolerance + 1e-9, `${actual} differs from ${expected}`);
let checkedMeasurements = 0;
for (const [practice, good, alternate, wrong] of [
  [seriesPractice, regularSeries, flippedSeries, regularParallel],
  [parallelPractice, regularParallel, indirectParallel, regularSeries],
]) {
  const start = practice.initial();
  reject(practice, start, toggle, /open/);
  reject(practice, start, connect('P', 'P'), /different post/);
  reject(practice, start, connect('P', 'bogus'), /invalid/);
  reject(practice, start, component('supplyV', Infinity), /invalid/);
  reject(practice, start, component(['supplyV'], 3), /invalid/);
  reject(practice, start, component('r1Ohm', 0), /invalid/);
  reject(practice, start, disconnect('R1A', 'P'), /invalid/);
  reject(practice, wire(practice, wrong), toggle, /requires/);
  reject(practice, wire(practice, [['P', 'R1A'], ['R1A', 'N']]), toggle, /shorted/);
  reject(practice, wire(practice, [['R2A', 'R2B']]), toggle, /bypassed/);
  reject(practice, wire(practice, [['P', 'R1A'], ['R1B', 'N']]), toggle, /only one resistor/i);
  reject(practice, wire(practice, [good[0]]), connect(good[0][1], good[0][0]), /already/);
  assert.equal(practice.validate({...start, closed: 'false'}), false);
  assert.equal(practice.validate({...start, wires: [['P', 'N']]}), false, 'stored wire endpoints use canonical order');
  assert.equal(practice.validate({...start, wires: [['N', 'P'], ['N', 'P']]}), false);
  assert.equal(practice.validate({...start, wires: Array(1)}), false);
  assert.equal(practice.validate({...start, wires: ['N:P']}), false);
  assert.equal(practice.validate({...start, wires: [['N', 'N']]}), false);
  assert.equal(practice.validate({...start, wires: [['N', 'undefined']]}), false);

  const wired = wire(practice, good);
  const powered = act(practice, wired, toggle);
  reject(practice, powered, disconnect(...good[0]), /open the switch/i);
  reject(practice, powered, component('r1Ohm', 20), /open the switch/i);
  assert.deepEqual(act(practice, powered, toggle), wired);
  assert.equal(practice.measure(act(practice, powered, toggle)), null);
  assert.equal(practice.measure(act(practice, wired, disconnect(...good[0]))), null);
  assert.deepEqual(practice.measure(act(practice, wire(practice, alternate), toggle)), practice.measure(powered));
  const expectedDefault = practice.id === 'series' ? [2, .2, 4, .2, .2, 30] : [6, .6, 6, .3, .9, 6.67];
  const defaultReading = practice.measure(powered);
  assert.deepEqual(['v1V', 'i1A', 'v2V', 'i2A', 'totalA', 'equivalentOhm'].map(key => defaultReading[key]), expectedDefault);

  for (const supply of [3, 6, 9, 12]) {
    for (const first of [5, 10, 20, 30]) {
      for (const second of [5, 10, 20, 30]) {
        let setup = act(practice, wired, component('supplyV', supply));
        setup = act(practice, setup, component('r1Ohm', first));
        setup = act(practice, setup, component('r2Ohm', second));
        setup = act(practice, setup, toggle);
        const reading = practice.measure(setup);
        const isSeries = practice.id === 'series';
        const voltage1 = isSeries ? supply * first / (first + second) : supply;
        const voltage2 = isSeries ? supply - voltage1 : supply;
        const current1 = voltage1 / first;
        const current2 = voltage2 / second;
        const supplyCurrent = isSeries ? current1 : current1 + current2;
        assert.equal(validValues(practice, reading), true);
        assert.equal(practice.validateReading(setup, reading), true);
        assert.equal(practice.validateReading(setup, null), false);
        assert.equal(practice.validateReading(setup, {...reading, totalA: reading.totalA + .001}), false);
        assert.equal(practice.validateReading(wired, reading), false);
        assert.deepEqual([reading.supplyV, reading.r1Ohm, reading.r2Ohm], [supply, first, second]);
        close(reading.v1V, voltage1, .005);
        close(reading.v2V, voltage2, .005);
        close(reading.i1A, current1, .0005);
        close(reading.i2A, current2, .0005);
        close(reading.totalA, supplyCurrent, .0005);
        close(reading.equivalentOhm, supply / supplyCurrent, .005);
        checkedMeasurements++;
      }
    }
  }

  const session = createPracticeSession(practice);
  const row = {recordedAt: '2026-12-01T00:00:00.000Z', state: powered, values: defaultReading};
  session.runs[0].state = powered;
  session.runs[0].readings.push(row);
  const restored = parsePracticeSession(serializePracticeSession(session), practice);
  assert.deepEqual(restored, session);
  assert.deepEqual(practice.measure(restored.runs[0].state), row.values);
  const corrupt = structuredClone(session);
  corrupt.runs[0].state = {...corrupt.runs[0].state, wires: []};
  assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Run/);
  corrupt.runs[0].state = wired;
  assert.equal(parsePracticeSession(serializePracticeSession(corrupt), practice).runs[0].state.closed, false);
  corrupt.runs[0].readings[0].state = {...wired, wires: [], closed: true};
  assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Reading/);
  corrupt.runs[0].readings[0].state = wired;
  assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Reading/);
  corrupt.runs[0].readings[0] = {...row, values: {...row.values, i2A: row.values.i2A + .001}};
  assert.throws(() => parsePracticeSession(serializePracticeSession(corrupt), practice), /Reading/);
}

console.log(`Resistor wiring practice passed all ${2 ** allowedLeads.length} wire layouts and ${checkedMeasurements} numerical readings.`);
