import assert from 'node:assert/strict';
import {practice} from '../dist/l3/sound-level-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const action = (type,value) => ({type,value});
const blocked = (state, type, value) => assert.ok(!practice.apply(state,action(type,value)).state);
function after(state,type,value) {
  const trial = practice.apply(state,action(type,value)).state;
  assert.ok(practice.validate(trial));
  return trial;
}

const fresh = practice.initial();
assert.equal(practice.measure(fresh),null);
blocked(fresh,'read');
blocked(fresh,'signal','reference');
blocked(fresh,'position',0);
const source = after(fresh,'mount-source');
const fitted = after(source,'mount-mic');
blocked(fitted,'mount-source');
blocked(fitted,'position',21);
blocked(fitted,'level',-121);
blocked(fitted,'level',-19);
blocked(fitted,'level',-80.1);
const reference = after(fitted,'signal','reference');
blocked(reference,'calibrate');
const aligned = after(reference,'position',0);
blocked(aligned,'read');
blocked(after(aligned,'signal','off'),'calibrate');
const calibrated = after(aligned,'calibrate');
blocked(calibrated,'read');
const sample = after(calibrated,'signal','sample');
for (const outside of [-20,-5,5,20]) blocked(after(sample,'position',outside),'read');

let count = 0;
for (const position of [-4,0,4]) {
  for (let tenths=-120;tenths<=-20;tenths++) {
    const adjusted = after(after(sample,'position',position),'level',tenths);
    assert.equal(practice.measure(adjusted),null);
    const read = after(adjusted,'read');
    const row = practice.measure(read);
    const intensity = Math.pow(10,tenths / 10);
    const ratio = intensity / 1e-12;
    assert.equal(row.micCm,position);
    assert.ok(Math.abs(row.decibels - 10*Math.log10(ratio))<1e-10);
    assert.ok(Math.abs(row.intensityMicro/intensity/1e6 - 1)<1e-12);
    assert.ok(Math.abs(row.ratio/ratio - 1)<1e-12);
    assert.equal(practice.measure(after(read,'signal','off')),null);
    count++;
  }
}

const state = after(sample,'read');
const readings = [{recordedAt:'2026-12-02T10:00:00.000Z',state,values:practice.measure(state)}];
assert.equal(readings[0].values.decibels,60);
assert.equal(practice.measure(after(after(state,'level',-50),'read')).decibels,70);
const session = createPracticeSession(practice);
session.runs[0].state = state;
session.runs[0].readings = readings;
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/"decibels \(dB\)"/);
readings[0].values.decibels = 64;
assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
console.log('PASS intensity meter: ' + count + ' independent levels with reference alignment and validated data persistence.');
