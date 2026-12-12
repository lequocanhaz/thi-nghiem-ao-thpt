import assert from 'node:assert/strict';
import {venturiPractice,poiseuillePractice} from '../dist/l3/pipe-flow-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

function change(practice,state,type,payload = {}) {
  const before = structuredClone(state);
  const result = practice.apply(state,{type,...payload});
  assert.ok(result.state,JSON.stringify(result));
  assert.deepEqual(state,before);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function reject(practice,state,type,payload = {}) {
  const result = practice.apply(state,{type,...payload});
  assert.equal(result.state,undefined);
  assert.ok(result.message);
}
function setup(practice) {
  return change(practice,change(practice,practice.initial(),'fit'),'prime');
}
function withSetting(practice,state,key,value) {
  return change(practice,state,'setting',{key,value});
}
function near(value,expected) {
  assert.ok(Math.abs(value-expected) <= Math.max(1e-12,Math.abs(expected)*1e-7),
    'Expected '+expected+' but got '+value);
}
function roundTrip(practice,state,exampleKey) {
  const session = createPracticeSession(practice);
  const run = session.runs[0];
  run.state = state;
  run.readings.push({recordedAt:'2026-12-02T10:00:00.000Z',values:practice.measure(state),state});
  const text = serializePracticeSession(session);
  assert.deepEqual(parsePracticeSession(text,practice),session);
  assert.match(exportPracticeCSV(session,practice),new RegExp(exampleKey));
  const forged = JSON.parse(text);
  forged.runs[0].readings[0].values[exampleKey] += 1;
  assert.throws(()=>parsePracticeSession(JSON.stringify(forged),practice),/Reading/);
}

const venturi = venturiPractice;
const connect = (state,hose,port)=>change(venturi,state,'connect',{hose,port});
reject(venturi,venturi.initial(),'read');
reject(venturi,venturi.initial(),'connect',{hose:'high',port:'inlet'});
const base = setup(venturi);
reject(venturi,base,'zero');
let ready = connect(connect(base,'high','inlet'),'low','throat');
reject(venturi,change(venturi,ready,'power'),'zero');
ready = change(venturi,ready,'zero');
reject(venturi,ready,'read');
ready = change(venturi,ready,'power');
reject(venturi,connect(ready,'low','outlet'),'read');
reject(venturi,connect(ready,'low','inlet'),'read');
reject(venturi,connect(ready,'low',null),'read');
assert.equal(venturi.measure(ready),null);
let venturiCount = 0;
for (const ratio of [10,11,15,20,25,35,40]) {
  for (const speed of [1,10,30,100,155,300,975,1500]) {
    for (const port of ['inlet','outlet']) {
      for (const sign of [1,-1]) {
        let trial = withSetting(venturi,withSetting(venturi,ready,'ratio',ratio),'speed',speed);
        trial = connect(trial,'high',sign === 1 ? port : 'throat');
        trial = connect(trial,'low',sign === 1 ? 'throat' : port);
        trial = change(venturi,trial,'read');
        const actual = venturi.measure(trial);
        const upstream = speed/100;
        const neck = upstream*ratio/10;
        const pressurePa = sign*1000*((neck*neck-upstream*upstream)/2);
        near(actual.throatSpeedMS,neck);
        near(actual.pressureDropKPa,pressurePa/1000);
        near(actual.waterHeadM,pressurePa/(1000*9.81));
        assert.equal(venturi.measure(change(venturi,trial,'power')),null);
        venturiCount++;
      }
    }
  }
}
roundTrip(venturi,change(venturi,ready,'read'),'pressureDropKPa');

const capillary = poiseuillePractice;
reject(capillary,capillary.initial(),'collect');
let capillaryCount = 0;
let lastCapillary;
for (const radius of [10,16,30,50,60,80]) {
  for (const pressure of [10,30,55,100]) {
    for (const viscosity of [10,20,38,100]) {
      for (const length of [20,70,100,300]) {
        let trial = change(capillary,capillary.initial(),'fit');
        for (const [key,value] of Object.entries({radius,pressure,viscosity,length})) {
          trial = withSetting(capillary,trial,key,value);
        }
        trial = change(capillary,change(capillary,trial,'prime'),'power');
        reject(capillary,trial,'collect');
        trial = change(capillary,trial,'cup');
        reject(capillary,trial,'collect');
        const position = Math.round(44+36*((length/100-.2)/2.8));
        trial = change(capillary,trial,'position',{value:position});
        reject(capillary,trial,'finish');
        trial = change(capillary,trial,'collect');
        assert.equal(capillary.measure(trial),null);
        assert.equal(change(capillary,trial,'position',{value:12}).collecting,false);
        trial = change(capillary,trial,'finish');
        const actual = capillary.measure(trial);
        const tubeRadiusM = radius/100000;
        const etaPaS = viscosity/10000;
        const vmax = pressure/(4*etaPaS*(length/100))*tubeRadiusM**2;
        const mean = vmax/2;
        const flowM3S = Math.PI*tubeRadiusM**2*mean;
        near(actual.flowUlS,flowM3S*1e9);
        near(actual.centerSpeedMmS,vmax*1000);
        near(actual.collectedUl,flowM3S*2e9);
        near(actual.reynolds,1000*mean*2*tubeRadiusM/etaPaS);
        assert.ok(actual.reynolds < 2300);
        assert.equal(capillary.measure(change(capillary,trial,'power')),null);
        lastCapillary = trial;
        capillaryCount++;
      }
    }
  }
}
assert.equal(withSetting(capillary,lastCapillary,'radius',30).powered,false);
roundTrip(capillary,lastCapillary,'flowUlS');
console.log('PASS pipe-flow practice:',venturiCount,'independent Venturi configurations and',capillaryCount,'independent Poiseuille samples with blocked invalid states and exports.');
