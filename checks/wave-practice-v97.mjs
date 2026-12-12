import assert from 'node:assert/strict';
import {practice, stringDisplacementM, waveSpeedMPerS} from '../dist/l3/wave-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV, validValues} from '../dist/l3/practice-session.js';

const start = practice.initial();
const apply = (state, type, properties = {}) => practice.apply(state,{type,...properties});
const near = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual-expected)<=tolerance, `${actual} ≠ ${expected}`);

assert.equal(practice.validate(start), true);
assert.equal(practice.measure(start), null);
assert.equal(apply(start,'emit').state, undefined, 'The source requires an attached detector');
assert.equal(apply(start,'capture',{elapsedS:1}).state, undefined);
for (const detectorMm of [null,0,299,302,2801,Infinity,NaN,'300']) {
  assert.equal(apply(start,'attach-detector',{detectorMm}).state,undefined);
}
for (const bad of [null,[],{...start,phase:'running'},{...start,tensionMilliN:0},{...start,frequencyHz:1},{...start,result:123}]) {
  assert.equal(practice.validate(bad),false);
}
assert.equal(apply(start,'set-frequency',{frequencyHz:5}).state,undefined);
assert.equal(apply(start,'set-tension',{tensionMilliN:130}).state,undefined);

let cases = 0;
for (const [tensionMilliN, speed] of [[40,1],[90,1.5],[160,2]]) {
  near(waveSpeedMPerS(tensionMilliN),speed);
  for (const frequencyHz of [2,3,4]) {
    const settings = apply(apply(start,'set-tension',{tensionMilliN}).state,'set-frequency',{frequencyHz}).state;
    for (let detectorMm=300; detectorMm<=2800; detectorMm+=50) {
      const installed = apply(settings,'attach-detector',{detectorMm}).state;
      const running = apply(installed,'emit').state;
      const positionM = detectorMm / 1000;
      const firstCrest = positionM/speed + 1/(2*frequencyHz);
      const secondCrest = positionM/speed + 3/(2*frequencyHz);
      assert.equal(practice.measure(running),null);
      assert.equal(apply(running,'capture',{elapsedS:firstCrest}).state,undefined);
      assert.equal(apply(running,'capture',{elapsedS:secondCrest+2}).state,undefined);
      assert.equal(apply(running,'emit').state,undefined,'No second launch is allowed while a pulse travels');
      assert.equal(apply(running,'detach-detector').state,undefined);
      assert.equal(apply(running,'set-frequency',{frequencyHz}).state,undefined);
      assert.equal(apply(running,'set-tension',{tensionMilliN}).state,undefined);
      assert.equal(apply(running,'attach-detector',{detectorMm}).state,undefined);
      assert.equal(practice.measure(apply(running,'stop').state),null);
      near(stringDisplacementM(running,positionM,firstCrest),.012);
      near(stringDisplacementM(running,positionM,secondCrest),.012);
      near(stringDisplacementM(running,positionM,positionM/speed+1/frequencyHz),0);
      near(stringDisplacementM(running,positionM,positionM/speed-.02),0);
      near(stringDisplacementM(running,positionM,positionM/speed+2/frequencyHz+.02),0);
      const captured = apply(running,'capture',{elapsedS:secondCrest+1e-10}).state;
      assert.equal(practice.validate(captured),true);
      const reading = practice.measure(captured);
      assert.ok(validValues(practice,reading));
      near(reading.distanceM,positionM);
      near(reading.travelTimeS,positionM/speed,.00050001);
      near(reading.periodS,1/frequencyHz,.00050001);
      near(reading.speedMPerS,speed,.012);
      near(reading.wavelengthM,speed/frequencyHz,.01);
      near(reading.tensionN,tensionMilliN/1000);
      assert.equal(practice.measure(apply(captured,'attach-detector',{detectorMm}).state),null);
      assert.equal(practice.measure(apply(captured,'emit').state),null);
      assert.equal(apply(captured,'capture',{elapsedS:secondCrest+1e-10}).state,undefined);
      assert.equal(practice.measure(apply(captured,'detach-detector').state),null);
      cases++;
    }
  }
}
assert.deepEqual(start,{detectorMm:null,tensionMilliN:90,frequencyHz:3,phase:'setup'});

const session = createPracticeSession(practice);
const run = session.runs[0];
const capture = apply(apply(apply(start,'attach-detector',{detectorMm:1500}).state,'emit').state,'capture',{elapsedS:1.5}).state;
run.state = capture;
run.readings.push({recordedAt:'2026-12-01T00:00:00.000Z',state:capture,values:practice.measure(capture)});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/"distanceM \(m\)".*"wavelengthM \(m\)"/);
const invalidRun = structuredClone(session);
invalidRun.runs[0].state.detectorMm = 0;
assert.throws(() => parsePracticeSession(serializePracticeSession(invalidRun),practice),/Run/);
const invalidRow = structuredClone(session);
invalidRow.runs[0].readings[0].state = {...capture,phase:'waiting'};
assert.throws(() => parsePracticeSession(serializePracticeSession(invalidRow),practice),/Reading/);
console.log(`PASS wave: ${cases} detector/frequency/tension combinations, retarded pulses, timing and instrument resolution, action guards, immutable state, JSON and CSV.`);
