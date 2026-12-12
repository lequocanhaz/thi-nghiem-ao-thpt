import assert from 'node:assert/strict';
import {evaluateIsobaricPractice, practice} from '../dist/l3/isobaric-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const R = 8.314462618;
const chamberArea = .01;
const airPressurePa = 80000;
const read = {type:'sample'};

function act(state, type, updates = {}) {
  const before = structuredClone(state);
  const result = practice.apply(state,{type,...updates});
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  assert.deepEqual(state,before);
  return result.state;
}

function rejects(state, type, expected, updates = {}) {
  const result = practice.apply(state,{type,...updates});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],expected);
}

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual-expected) <= tolerance,actual+' should be '+expected);
}

function settle(state, temperatureK, loadN, amountMol) {
  const pressurePa = airPressurePa + loadN / chamberArea;
  let steps = 0;
  let previous = evaluateIsobaricPractice(state).temperatureK;
  while (previous !== temperatureK) {
    assert.equal(practice.measure(state),null);
    state = act(state,'advance');
    const observed = evaluateIsobaricPractice(state);
    if (!state.latch) {
      close(observed.pressureKPa*1000,pressurePa);
      close(pressurePa * observed.volumeL/1000,amountMol*R*observed.temperatureK);
    }
    assert.ok(Math.abs(observed.temperatureK-temperatureK)<Math.abs(previous-temperatureK));
    assert.ok(++steps < 20);
    previous = observed.temperatureK;
  }
  return state;
}

let state = practice.initial();
assert.equal(practice.id,'isobaric');
assert.equal(practice.measure(state),null);
assert.equal(evaluateIsobaricPractice(state),null);
rejects(state,'sample',/Fit the piston/);
rejects(state,'charge',/Fit the piston/,{charge:10});
rejects(state,'load',/Fit the piston/,{step:1});
state = act(state,'piston');
rejects(state,'sample',/fill the cylinder/);
rejects(state,'charge',/current setup/,{charge:4});
rejects(state,'charge',/current setup/,{charge:31});
rejects(state,'load',/load limit/,{step:-1});
state = act(state,'charge',{charge:10});
rejects(state,'sample',/Fit the thermometer/);
state = act(state,'thermometer');
rejects(state,'sample',/jacket temperature/);
rejects(state,'jacket',/current setup/,{temperature:299});
state = act(state,'load',{step:4});
state = act(state,'jacket',{temperature:400});
rejects(state,'sample',/thermal equilibrium/);
assert.equal(practice.validate({...state,sampled:true}),false);
assert.equal(evaluateIsobaricPractice(state).temperatureK,300);
state = settle(state,400,200,.1);
state = act(state,'sample');
const first = practice.measure(state);
assert.deepEqual(first,{temperatureK:400,volumeL:3.33,pressureKPa:100,ratioLPerK:.008325,expansionWorkJ:83.14,amountMol:.1,loadN:200});
assert.ok(practice.validateReading(state,first));
assert.ok(!practice.validateReading(state,{...first,volumeL:4}));
assert.ok(!practice.validateReading(state,{...first,source:'wrong'}));
assert.deepEqual(act(state,'sample'),state);
assert.deepEqual(act(state,'jacket',{temperature:400}),state);

const free = state;
state = act(state,'latch');
assert.equal(practice.measure(state),null);
const lockedVolume = evaluateIsobaricPractice(state).volumeL;
state = settle(act(state,'jacket',{temperature:600}),600,200,.1);
close(evaluateIsobaricPractice(state).volumeL,lockedVolume);
close(evaluateIsobaricPractice(state).pressureKPa,150);
rejects(state,'sample',/piston is locked/);
state = act(state,'latch');
close(evaluateIsobaricPractice(state).pressureKPa,100);
close(evaluateIsobaricPractice(state).volumeL,lockedVolume*1.5);
assert.equal(practice.measure(state),null);
state = act(state,'sample');
const second = practice.measure(state);
assert.equal(second.volumeL,4.99);
assert.equal(second.temperatureK,600);
assert.equal(second.expansionWorkJ,249.43);

const noProbe = act(state,'thermometer');
assert.equal(practice.measure(noProbe),null);
rejects(noProbe,'sample',/Fit the thermometer/);
const noJacket = act(state,'disconnect');
assert.equal(practice.measure(noJacket),null);
rejects(noJacket,'sample',/jacket temperature/);
assert.equal(settle(noJacket,300,200,.1).temperatureMK,300000);
const reset = act(state,'piston');
assert.deepEqual(reset,{...practice.initial(),thermometer:true});
rejects(reset,'advance',/current setup/);
assert.equal(practice.validate({...reset,load:1}),false);
assert.equal(practice.validate({...reset,latch:{load:1,temperatureMK:300000}}),false);
assert.equal(practice.validate({...reset,jacketK:300}),false);
assert.equal(practice.validate({...reset,temperatureMK:300001}),false);
assert.equal(practice.validate({...state,latch:{load:25,temperatureMK:300000},sampled:false}),false);

let samples = 0;
for (const charge of [5,6,10,15,20,25,30]) {
  for (const units of [0,1,4,8,12,16,24]) {
    let setup = act(act(practice.initial(),'piston'),'thermometer');
    setup = act(setup,'charge',{charge});
    for (let remaining=units; remaining>0;) {
      const step = Math.min(remaining,4) === 3 ? 2 : Math.min(remaining,4);
      setup = act(setup,'load',{step});
      remaining -= step;
    }
    if (units===24) rejects(setup,'load',/load limit/,{step:1});
    for (const temperature of [200,210,250,300,350,500,600]) {
      const loadN = units*50, amount = charge*.01;
      setup = settle(act(setup,'jacket',{temperature:temperature}),temperature,loadN,amount);
      assert.equal(practice.measure(setup),null);
      setup = act(setup,read.type);
      const row = practice.measure(setup);
      const expectedL = amount*R*temperature/(80+loadN/chamberArea/1000);
      close(row.volumeL,expectedL,.005001);
      close(row.ratioLPerK,amount*R/row.pressureKPa,.005001/temperature+.000000501);
      close(row.expansionWorkJ,amount*R*(temperature-300),.005001);
      assert.equal(row.temperatureK,temperature);
      assert.equal(row.loadN,loadN);
      assert.equal(row.pressureKPa,80+units*5);
      samples++;
    }
  }
}
const session = createPracticeSession(practice);
session.runs[0].state = state;
session.runs[0].readings = [[free,first],[state,second]].map(([readingState,values]) => ({
  recordedAt:'2026-12-01T14:00:00.000Z',state:readingState,values,
}));
const serialized = serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(serialized,practice),session);
assert.match(exportPracticeCSV(session,practice),/volumeL \(L\)/);
const altered = structuredClone(session);
altered.runs[0].readings[0].values.pressureKPa = 80;
assert.throws(()=>parsePracticeSession(serializePracticeSession(altered),practice));
console.log('PASS isobaric piston:',samples,'independent pV=nRT and work cases, thermal steps, latch, pressure bounds, notebook and exports.');
