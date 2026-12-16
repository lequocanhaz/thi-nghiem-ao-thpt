import assert from 'node:assert/strict';
import {practice} from '../dist/l3/capacitor-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const connect = (lead, terminal) => ({type:'connect',lead,terminal});
const setting = (key, value) => ({type:'setting',key,value});
const flip = mode => ({type:'switch',mode});
const step = quarters => ({type:'step',quarters});
const sample = {type:'sample'};
const apply = (state, action) => {
  const result = practice.apply(state,action);
  assert.ok(practice.validate(result.state),JSON.stringify(action) + ' ' + JSON.stringify(result));
  return result.state;
};
const blocked = (state,action,reason) => {
  const result = practice.apply(state,action);
  assert.ok(!result.state,JSON.stringify(action));
  if (reason) assert.match(result.message[1],reason);
};
// The original v98 bench already has all four modules on its board.
const fresh = ['selector','resistor','capacitor','meter'].reduce(
  (state,part)=>apply(state,{type:'fit',part}),practice.initial());
assert.equal(practice.measure(fresh),null);
blocked(fresh,flip('charge'),/open/);
blocked(fresh,step(1),/open/);
blocked(fresh,sample,/open/);
blocked(fresh,setting('supplyV',13));
blocked(fresh,setting('capacitanceUf',1050));
blocked(apply(fresh,connect('blue','input')),flip('charge'),/short/);
blocked(apply(fresh,connect('orange','ground')),connect('blue','positive'),/bypass/);

// Patch D directly to C− to reproduce the original R-only discharge path.
const linked = apply(apply(apply(fresh,connect('orange','common')),connect('blue','positive')),connect('red','ground'));
const chargeWithoutProbe = apply(linked,flip('charge'));
blocked(chargeWithoutProbe,sample,/probe/);
blocked(chargeWithoutProbe,connect('probe','positive'),/before rewiring/);
blocked(chargeWithoutProbe,setting('resistanceOhm',3500),/before rewiring/);
const wrongProbe = apply(apply(linked,connect('probe','ground')),flip('charge'));
blocked(wrongProbe,sample,/probe/);
const ready = apply(linked,connect('probe','positive'));
const reversed = apply(apply(apply(fresh,connect('blue','common')),connect('orange','positive')),connect('probe','input'));
assert.equal(practice.measure(apply(apply(reversed,flip('charge')),sample)).voltageV,0);

function oracle(state, tau, target, start, units) {
  const read = practice.measure(apply(state,sample));
  const voltage = target + (start - target) * Math.exp(-units);
  assert.ok(Math.abs(read.timeS - tau * units) <= .00000501);
  assert.ok(Math.abs(read.voltageV - voltage) <= .00050001);
  assert.ok(Math.abs(read.currentMa - (target - voltage) / state.resistanceOhm * 1000) <= .00050001);
  const energyMj = .5 * state.capacitanceUf * 1e-3 * voltage ** 2;
  assert.ok(Math.abs(read.energyMj - energyMj) <= .00050001);
  return read;
}

let trials = 0;
for (const supply of [1,6.5,12]) for (const resistance of [1000,3500,10000]) for (const capacitance of [100,1100,2000]) {
  let setup = apply(ready,setting('supplyV',supply));
  setup = apply(setup,setting('resistanceOhm',resistance));
  setup = apply(setup,setting('capacitanceUf',capacitance));
  const tau = resistance * capacitance * 1e-6;
  let charging = apply(setup,flip('charge'));
  for (let quarter = 0; quarter <= 40; quarter++) {
    const read = oracle(charging,tau,supply,0,quarter/4);
    assert.equal(read.mode,1);
    if (quarter < 40) charging = apply(charging,step(1));
    trials++;
  }
  blocked(charging,step(1),/10/);
  const prepared = apply(apply(setup,flip('charge')),step(4));
  const chargedV = supply * (1 - Math.exp(-1));
  const open = apply(prepared,flip('off'));
  assert.ok(Math.abs(open.startV - chargedV) < 1e-12);
  assert.equal(practice.measure(open),null);
  blocked(open,setting('capacitanceUf',capacitance === 100 ? 200 : 100),/Discharge/);
  let discharging = apply(open,flip('discharge'));
  for (let quarter = 0; quarter <= 40; quarter++) {
    const read = oracle(discharging,tau,0,chargedV,quarter/4);
    assert.equal(read.mode,-1);
    if (quarter < 40) discharging = apply(discharging,step(1));
    trials++;
  }
}

const observed = apply(apply(apply(ready,flip('charge')),step(4)),sample);
assert.equal(practice.measure(observed).voltageV,3.793);
assert.equal(practice.measure(apply(observed,step(1))),null);
const session = createPracticeSession(practice);
session.runs[0].state = observed;
session.runs[0].readings = [{recordedAt:'2026-12-01T09:00:00.000Z',state:observed,values:practice.measure(observed)}];
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/"voltageV \(V\)"/);
session.runs[0].readings[0].values.voltageV = 5;
assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
console.log('PASS capacitor: ' + trials + ' RC samples, open and bypass protection, continuity on switching, quantized instruments, and validated notebook export.');
