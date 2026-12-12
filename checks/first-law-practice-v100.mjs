import assert from 'node:assert/strict';
import {evaluateFirstLawPractice,practice} from '../dist/l3/first-law-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const R = 8.314462618;
const heatCapacity = n => 3*n*R/2;
const initial = practice.initial();
const close = (a,b,epsilon=1e-8) => assert.ok(Math.abs(a-b)<=epsilon, a+' differs from '+b);
let numericCases = 0;
let railCases = 0;

function act(state,type,payload={}) {
  const copy = structuredClone(state);
  const result = practice.apply(state,{type,...payload});
  assert.ok(result.state,result.message?.[1]);
  assert.deepEqual(state,copy);
  assert.ok(practice.validate(result.state));
  return result.state;
}

function error(state,type,payload,pattern) {
  const copy = structuredClone(state);
  const result = practice.apply(state,{type,...payload});
  assert.equal(result.state,undefined);
  assert.deepEqual(state,copy);
  assert.match(result.message[1],pattern);
}

function fill(amount) {
  return act(act(act(initial,'piston'),'charge',{amount}),'probe');
}

function heatMode(state,jacket) {
  return act(act(state,'jacket',{mode:jacket}),'latch');
}

function free(state) {
  return act(act(state,'jacket',{mode:null}),'latch');
}

function transfer(state,type,energy) {
  let remaining = Math.abs(energy);
  while(remaining) {
    const joules = Math.min(100,remaining);
    state = act(state,type,{joules:type==='work' ? Math.sign(energy)*joules : joules});
    remaining -= joules;
  }
  return state;
}

assert.equal(practice.id,'firstlaw');
assert.ok(practice.validate(initial));
assert.equal(evaluateFirstLawPractice(initial),null);
assert.equal(practice.measure(initial),null);
error(initial,'charge',{amount:20},/Fit the piston/);
error(initial,'sample',{},/Fit the piston/);
error(act(initial,'piston'),'charge',{amount:11},/invalid/);
error(act(initial,'piston'),'sample',{},/gas sample/);

let state = fill(20);
error(act(state,'probe'),'sample',{},/thermometer/);
error(state,'sample',{},/Transfer heat/);
error(state,'heat',{joules:50},/jacket before/);
state = act(state,'jacket',{mode:'hot'});
error(state,'heat',{joules:50},/Lock the piston/);
error(state,'work',{joules:50},/Remove the thermal jacket/);
state = act(state,'latch');
error(state,'work',{joules:50},/Release the latch/);
error(state,'heat',{joules:-50},/invalid/);
state = act(state,'heat',{joules:100});
assert.equal(practice.measure(state),null);
close(evaluateFirstLawPractice(state).volumeL,4);
state = act(free(state),'work',{joules:50});
const combined = act(state,'sample');
const observed = evaluateFirstLawPractice(combined);
const combinedRow = practice.measure(combined);
assert.equal(combinedRow.heatJ,100);
assert.equal(combinedRow.workOnJ,50);
assert.equal(combinedRow.deltaUJ,150);
assert.equal(combinedRow.temperatureK,360.1);
close(combinedRow.internalJ,heatCapacity(.2)*300+150,.0051);
close(observed.temperatureK*observed.volumeL**(2/3),(300+100/heatCapacity(.2))*4**(2/3));
assert.ok(observed.volumeL<4);
assert.equal(practice.measure(act(combined,'probe')),null);
assert.equal(practice.measure(act(combined,'work',{joules:-10})),null);
assert.ok(!practice.validateReading(combined,{...combinedRow,heatJ:110}));
assert.ok(!practice.validate({...combined,packets:[...combined.packets,{kind:'heat',joules:10,extra:true}]}));

state = transfer(heatMode(fill(20),'hot'),'heat',150);
const heatOnly = act(state,'sample');
const heatOnlyRow = practice.measure(heatOnly);
assert.equal(heatOnlyRow.temperatureK,combinedRow.temperatureK);
assert.equal(heatOnlyRow.internalJ,combinedRow.internalJ);
assert.equal(heatOnlyRow.deltaUJ,combinedRow.deltaUJ);
assert.equal(heatOnlyRow.volumeL,4);
assert.ok(heatOnlyRow.volumeL>combinedRow.volumeL);

state = transfer(fill(10),'work',-150);
state = transfer(heatMode(state,'cold'),'heat',-200);
const cold = act(state,'sample');
const coldRow = practice.measure(cold);
assert.equal(coldRow.temperatureK,19.4);
assert.equal(coldRow.deltaUJ,-350);
assert.ok(coldRow.volumeL>8);
error(cold,'heat',{joules:50},/temperature to or below 0 K/);
assert.ok(!practice.validate({...state,packets:[...state.packets,{kind:'heat',joules:-50}]}));
const coolThenExpand = transfer(heatMode(fill(10),'cold'),'heat',-200);
state = act(free(coolThenExpand),'work',{joules:-100});
error(state,'work',{joules:-50},/leave the volume scale/);
state = transfer(heatMode(fill(20),'hot'),'heat',300);
error(state,'heat',{joules:10},/allowed heat or work range/);
error(fill(20),'work',{joules:-105},/invalid/);
assert.deepEqual(act(fill(20),'piston'),{...initial,probe:true});

for (let amount=10; amount<=50; amount+=2) {
  const n = amount/100;
  const C = heatCapacity(n);
  for (const heatJ of [-200,-150,-100,-50,0,50,100,150,300]) {
    const heated = heatJ === 0 ? fill(amount)
      : free(transfer(heatMode(fill(amount),heatJ<0?'cold':'hot'),'heat',heatJ));
    const afterHeatK = 300+heatJ/C;
    close(evaluateFirstLawPractice(heated).temperatureK,afterHeatK);
    close(evaluateFirstLawPractice(heated).volumeL,4);
    for (const workOnJ of [-150,-100,-50,0,50,100,150]) {
      if (heatJ===0 && workOnJ===0) continue;
      const expectedTemperature = 300+(heatJ+workOnJ)/C;
      const expectedVolume = 4*(afterHeatK/expectedTemperature)**1.5;
      if (expectedVolume<1 || expectedVolume>18) {
        let before = heated;
        let remaining = Math.abs(workOnJ);
        while (remaining) {
          const step = Math.min(100,remaining);
          const result = practice.apply(before,{type:'work',joules:Math.sign(workOnJ)*step});
          if (!result.state) {
            assert.match(result.message[1],/leave the volume scale/);
            railCases++;
            break;
          }
          before=result.state;
          remaining-=step;
        }
        assert.ok(remaining>0,'out-of-scale combinations must be stopped');
        continue;
      }
      const ready = act(transfer(heated,'work',workOnJ),'sample');
      const result = evaluateFirstLawPractice(ready);
      const row = practice.measure(ready);
      close(result.temperatureK,expectedTemperature);
      close(result.volumeL,expectedVolume);
      close(result.pressureKPa*expectedVolume,n*R*expectedTemperature);
      close(result.internalJ, C*expectedTemperature);
      close(row.temperatureK,expectedTemperature,.0501);
      assert.equal(row.deltaUJ,heatJ+workOnJ);
      numericCases++;
    }
  }
}
const session = createPracticeSession(practice);
session.runs[0].state = cold;
session.runs[0].readings = [[combined,combinedRow],[heatOnly,heatOnlyRow],[cold,coldRow]].map(([readingState,values])=>({
  recordedAt:'2026-12-02T08:00:00.000Z',state:readingState,values,
}));
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/workOnJ \(J\)/);
const forged=structuredClone(session);
forged.runs[0].readings[0].values.deltaUJ=156;
assert.throws(()=>parsePracticeSession(serializePracticeSession(forged),practice));
console.log('PASS first law:',numericCases,'independent energy and volume cases,',railCases,'rail stops, guards to 0 K, persisted readings and exports.');
