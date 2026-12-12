import assert from 'node:assert/strict';
import {practice, observeSpring} from '../dist/l3/hooke-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV, validValues} from '../dist/l3/practice-session.js';

const action = (state, type, fields={}) => practice.apply(state,{type,...fields});
const near = (actual, expected, tolerance=1e-10) => assert.ok(Math.abs(actual-expected) <= tolerance, `${actual} != ${expected}`);
const start = Object.freeze(practice.initial());
Object.freeze(start.weights);
assert.equal(observeSpring(start).status,'missing');
assert.equal(practice.measure(start),null);
assert.equal(action(start,'hang',{grams:50}).state,undefined);
assert.equal(action(start,'zero',{zeroMm:0}).state,undefined);
assert.equal(action(start,'invalid-drop').state,undefined);
assert.equal(action(start,'choose').state,undefined);
const installed = Object.freeze(action(start,'spring').state);
assert.equal(observeSpring(installed).status,'align');
assert.equal(observeSpring(installed).rulerMm,-12);
assert.equal(practice.measure(installed),null);
assert.deepEqual(action(installed,'spring').state,start);
for (const zeroMm of [12.5,-21,31,NaN,null,'0']) assert.equal(action(installed,'zero',{zeroMm}).state,undefined);
for (const grams of [0,20,300,450.1,'50',Infinity,NaN]) assert.equal(action(installed,'hang',{grams}).state,undefined);
for (const invalid of [null,[],{...start,weights:[50]},{...installed,weights:[,]},{...installed,weights:[50,50]},
  {...installed,weights:[100,50]},{...installed,weights:[20]},{...installed,springInstalled:1},{...installed,zeroMm:'0'}]) {
  assert.equal(practice.validate(invalid),false);
  assert.equal(practice.measure(invalid),null);
}

const fixture = new Map([[50,.020],[100,.041],[150,.061],[200,.082],[250,.102],[300,.123],[350,.143]]);
const session = createPracticeSession(practice);
let cases = 0;
const weights = [50,100,200,450];
for (let zeroMm = -20; zeroMm <= 30; zeroMm++) {
  const calibrated = Object.freeze(action(installed,'zero',{zeroMm}).state);
  assert.equal(observeSpring(calibrated).rulerMm,0-zeroMm);
  assert.equal(practice.measure(calibrated),null);
  for (let combination=0; combination<16; combination++) {
    const selected = weights.filter((_,index) => (combination & (1<<index)) !== 0);
    const hanging = selected.reduce((state,grams) => action(state,'hang',{grams}).state,calibrated);
    assert.equal(practice.validate(hanging),true);
    const grams = selected.reduce((sum,grams) => sum+grams,0);
    const observation = observeSpring(hanging);
    near(observation.forceN,.00981*grams);
    near(observation.extensionMm,observation.forceN/.024);
    const values = practice.measure(hanging);
    if (!selected.length) {
      assert.equal(observation.status,zeroMm === 0 ? 'empty' : 'align');
      assert.equal(values,null);
    } else {
      const first = selected[0];
      assert.equal(action(hanging,'hang',{grams:first}).state,undefined);
      assert.equal(action(hanging,'zero',{zeroMm:0}).state,undefined);
      assert.equal(action(hanging,'spring').state,undefined);
      assert.deepEqual(action(hanging,'return',{grams:first}).state.weights,selected.slice(1));
      if (selected.includes(450)) {
        assert.equal(observation.status,'overload');
        assert.equal(observation.travelMm,170);
        assert.equal(values,null);
      } else if (zeroMm !== 0) {
        assert.equal(observation.status,'misaligned');
        assert.equal(values,null);
      } else {
        assert.equal(observation.status,'ready');
        assert.equal(validValues(practice,values),true);
        assert.equal(values.extensionM,fixture.get(grams));
        near(values.addedMassKg,grams/1000);
        near(values.forceN,.00981*grams);
        near(values.extensionM,observation.extensionMm/1000,.0005);
        session.runs[0].state = hanging;
        session.runs[0].readings.push({recordedAt:'2026-12-01T00:00:00.000Z',values,state:hanging});
        const recovered = action(action(hanging,'hang',{grams:450}).state,'return',{grams:450}).state;
        assert.deepEqual(recovered,hanging);
        assert.deepEqual(practice.measure(recovered),values);
      }
    }
    assert.deepEqual(hanging.weights,selected);
    assert.deepEqual(calibrated.weights,[]);
    cases++;
  }
}

const sealed = parsePracticeSession(serializePracticeSession(session),practice);
assert.deepEqual(sealed,session);
assert.match(exportPracticeCSV(sealed,practice),/"forceN \(N\)","extensionM \(m\)","addedMassKg \(kg\)"/);
const plot = sealed.runs[0].readings.map(row => row.values);
assert.equal(plot.length,7);
const slope = plot.reduce((sum,row) => sum+row.extensionM*row.forceN,0) / plot.reduce((sum,row) => sum+row.extensionM**2,0);
near(slope,24,.04);
console.log(`PASS Hooke: ${cases} ruler-and-weight combinations, force and measured extension, overload recovery, notebook and graph slope.`);
