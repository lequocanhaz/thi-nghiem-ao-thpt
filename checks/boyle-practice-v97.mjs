import assert from 'node:assert/strict';
import {practice} from '../dist/l3/boyle-practice.js';
import {practice as gas} from '../dist/l3/gas-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const initial = practice.initial();
assert.equal(practice.id,'boyle');
assert.notEqual(practice.id,gas.id);
assert.ok(practice.validate(initial));
assert.equal(practice.measure({volumeM3:0}),null);
assert.ok(!practice.apply(initial,{type:'move-piston',volumeM3:.011}).state);
const expectedProduct = .24 * 8.314462618 * 300;
for(let volumeL=2;volumeL<=10;volumeL+=.5){
  const {state} = practice.apply(initial,{type:'move-piston',volumeM3:volumeL/1000});
  const reading = practice.measure(state);
  assert.equal(reading.volumeL,volumeL);
  assert.equal(reading.inverseVolume,1/volumeL);
  assert.ok(Math.abs(reading.pressureKPa*reading.volumeL-expectedProduct)<=reading.volumeL*.051);
}
const small = practice.measure({volumeM3:.004});
const large = practice.measure({volumeM3:.008});
assert.ok(Math.abs(small.pressureKPa/large.pressureKPa-2)<.003);
const saved = serializePracticeSession(createPracticeSession(practice));
assert.equal(parsePracticeSession(saved,practice).labId,'boyle');
assert.throws(()=>parsePracticeSession(saved,gas));
console.log('PASS v97 Boyle: 17 piston positions, quantization, inverse-volume graph, ratio of pressures, end stop and lab-specific sessions.');
