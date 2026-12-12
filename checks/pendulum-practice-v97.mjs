import assert from 'node:assert/strict';
import {pendulumAngle, pendulumPasses, practice} from '../dist/l3/pendulum-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const must = (state,action) => {
  const next = practice.apply(state,action).state;
  assert.ok(practice.validate(next),JSON.stringify(action));
  return next;
};
const fresh = practice.initial();
assert.ok(!practice.apply(fresh,{type:'release'}).state);
assert.ok(!practice.apply(fresh,{type:'aim',degrees:0}).state);
assert.ok(!practice.apply(fresh,{type:'pull',degrees:10}).state);
const ready = must(must(fresh,{type:'hang',massG:500}),{type:'mount'});
assert.ok(!practice.apply(ready,{type:'hang',massG:2000}).state);
assert.ok(!practice.apply(ready,{type:'length',lengthCm:51}).state);
assert.ok(!practice.apply(ready,{type:'pull',degrees:-16}).state);
assert.ok(!practice.apply(ready,{type:'release'}).state);
const pull = must(ready,{type:'pull',degrees:10});
const miss = must(pull,{type:'release'});
assert.equal(pendulumPasses(miss),null);
assert.ok(!practice.apply(miss,{type:'complete',seconds:30}).state);
assert.ok(!practice.apply(miss,{type:'length',lengthCm:50}).state);
assert.equal(practice.measure(miss),null);
assert.deepEqual(must(miss,{type:'hold'}),ready);
for (const degrees of [-10,10]) {
  const atTurn = must(must(pull,{type:'aim',degrees}),{type:'release'});
  assert.equal(pendulumPasses(atTurn),null);
  assert.equal(practice.measure(atTurn),null);
}

let trials = 0;
for (let lengthCm = 50; lengthCm <= 200; lengthCm += 10) {
  const expectedPeriod = 2 * Math.PI * Math.sqrt(lengthCm / 981);
  for (const massG of [250,500,750]) for (const angle of [-15,-7,3,14]) {
    for (let gate = -Math.abs(angle) + 1; gate < Math.abs(angle); gate++) {
      let state = must(ready,{type:'length',lengthCm});
      state = must(state,{type:'hang',massG});
      state = must(state,{type:'aim',degrees:gate});
      state = must(state,{type:'pull',degrees:angle});
      const swinging = must(state,{type:'release'});
      assert.equal(practice.measure(swinging),null);
      const passes = pendulumPasses(swinging);
      assert.ok(passes[0] > 0 && passes[0] < expectedPeriod);
      for (const t of passes) {
        assert.ok(Math.abs(pendulumAngle(swinging,t)-gate) < 1e-10);
        assert.ok(pendulumAngle(swinging,t-1e-5) > gate);
        assert.ok(pendulumAngle(swinging,t+1e-5) < gate);
      }
      assert.ok(!practice.apply(swinging,{type:'complete',seconds:passes[2] - .0001}).state);
      const completed = must(swinging,{type:'complete',seconds:passes[2]});
      const measured = practice.measure(completed);
      assert.equal(measured.lengthM,lengthCm / 100);
      assert.equal(measured.massKg,massG / 1000);
      assert.equal(measured.launchDeg,Math.abs(angle));
      assert.ok(Math.abs(measured.periodS - expectedPeriod) <= .0005);
      assert.ok(Math.abs(measured.periodSquaredS2 / measured.lengthM - 4 * Math.PI ** 2 / 9.81) < .004);
      assert.deepEqual(practice.measure(must(swinging,{type:'complete',seconds:passes[2] + 1})),measured);
      trials++;
    }
  }
}
const running = must(must(pull,{type:'aim',degrees:0}),{type:'release'});
const state = must(running,{type:'complete',seconds:7});
const session = createPracticeSession(practice);
session.runs[0].state = state;
session.runs[0].readings = [{state,recordedAt:'2026-12-01T10:00:00.000Z',values:practice.measure(state)}];
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/periodS \(s\)/);
session.runs[0].readings[0].state = running;
assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
console.log(`PASS v97 simple pendulum: ${trials} instrument runs, both launch sides, same-direction crossings, early/failed acquisition, independent period oracle, repeated measurements and session validation.`);
