import assert from 'node:assert/strict';
import {practice, fallDurationS, ballClearanceM} from '../dist/l3/freefall-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV, validValues} from '../dist/l3/practice-session.js';

const apply = (state, type, parameters = {}) => practice.apply(state,{type,...parameters});
const near = (value, expected, tolerance = 1e-10) => assert.ok(Math.abs(value-expected) <= tolerance, `${value} differs from ${expected}`);
const setup = Object.freeze(practice.initial());

assert.equal(practice.validate(setup),true);
assert.equal(practice.measure(setup),null);
assert.equal(apply(setup,'release').state,undefined,'The ball starts in the tray');
assert.equal(apply(setup,'impact',{elapsedS:1}).state,undefined);
for (const heightCm of [0,19,22,201,Infinity,NaN,'100',null]) {
  assert.equal(apply(setup,'height',{heightCm}).state,undefined);
  assert.equal(practice.validate({heightCm,phase:'armed'}),false);
}
for (const invalid of [null,[],{...setup,phase:'stopped'},{...setup,timeS:0}]) {
  assert.equal(practice.validate(invalid),false);
  assert.equal(practice.measure(invalid),null);
}

const independentFixture = new Map([[20,.202],[50,.319],[100,.452],[150,.553],[200,.639]]);
const session = createPracticeSession(practice);
const recordedAt = '2026-12-01T00:00:00.000Z';
for (let heightCm=20; heightCm<=200; heightCm+=5) {
  const heightM = heightCm / 100;
  const armed = Object.freeze(apply(setup,'load').state);
  assert.equal(practice.measure(armed),null);
  assert.equal(apply(armed,'load').state,undefined);
  const clamped = Object.freeze(apply(armed,'height',{heightCm}).state ?? armed);
  assert.equal(clamped.heightCm,heightCm);
  assert.equal(clamped.phase,'armed','The magnet keeps holding the ball while it moves');
  assert.equal(armed.heightCm,100,'Changing the apparatus preserves the previous snapshot');
  const falling = Object.freeze(apply(clamped,'release').state);
  assert.equal(practice.measure(falling),null);
  assert.equal(apply(falling,'release').state,undefined);
  assert.equal(apply(falling,'load').state,undefined);
  assert.equal(apply(falling,'height',{heightCm:195}).state,undefined);

  const durationS = fallDurationS(heightM);
  near(heightM / (durationS ** 2),4.905);
  for (const ratio of [0,.25,.5,.75,1]) {
    near(ballClearanceM(heightM,durationS * ratio),heightM * (1 - ratio ** 2));
  }
  near(ballClearanceM(heightM,-2),heightM);
  near(ballClearanceM(heightM,2),0);
  for (const elapsedS of [NaN, Infinity, 0, durationS - .000001, durationS + 2]) {
    assert.equal(apply(falling,'impact',{elapsedS}).state,undefined);
  }

  const landed = Object.freeze(apply(falling,'impact',{elapsedS:durationS}).state);
  assert.equal(apply(landed,'impact',{elapsedS:durationS}).state,undefined);
  assert.equal(apply(landed,'release').state,undefined);
  assert.equal(practice.measure(apply(landed,'load').state),null);
  const changedHeight = heightCm === 200 ? 195 : heightCm + 5;
  assert.deepEqual(apply(landed,'height',{heightCm:changedHeight}).state,{heightCm:changedHeight,phase:'empty'});
  const values = practice.measure(landed);
  assert.equal(values.heightM,heightM);
  if (independentFixture.has(heightCm)) assert.equal(values.timeS,independentFixture.get(heightCm));
  near(values.timeS,durationS,.0005);
  near(values.timeSquaredS2,values.timeS ** 2,.0000005);
  assert.deepEqual(practice.measure(apply(falling,'impact',{elapsedS:durationS+.1}).state),values,'Frame latency is not sensor latency');
  assert.equal(validValues(practice,values),true);
  session.runs[0].state = landed;
  session.runs[0].readings.push({recordedAt,state:landed,values});
}

const notes = session.runs[0].notes;
notes.prediction = 'h ∝ t²';
const data = session.runs[0].readings.map(({values}) => values);
assert.equal(data.length,37);
const final = parsePracticeSession(serializePracticeSession(session),practice);
assert.deepEqual(final,session);
assert.match(exportPracticeCSV(final,practice),/"heightM \(m\)","timeS \(s\)","timeSquaredS2 \(s²\)"/);
const sum = numbers => numbers.reduce((total, value) => total + value,0);
const fitThroughOrigin = sum(data.map(row => row.heightM * row.timeSquaredS2)) /
  sum(data.map(row => row.timeSquaredS2 ** 2));
near(2 * fitThroughOrigin,9.81,.01);
console.log('PASS freefall: 37 release heights, analytical trajectory and timer resolution, invalid actions, state, notebook and recovery of g.');
