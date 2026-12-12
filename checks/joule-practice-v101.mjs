import assert from 'node:assert/strict';
import {practice} from '../dist/l3/joule-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(state,type,fields={}) {
  const result=practice.apply(state,{type,...fields});
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function reject(state,type,witness,fields={}) {
  const result=practice.apply(state,{type,...fields});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],witness);
}
const initial=practice.initial();
reject(initial,'read',/water/);
const filled=act(initial,'water');
reject(filled,'power',/heating element/);
const fitted=act(filled,'heater');
reject(fitted,'power',/circuit is open/);
const one=act(fitted,'wire',{clip:'plus',post:'A'});
reject(act(one,'wire',{clip:'minus',post:'A'}),'power',/same terminal/);
const circuit=act(one,'wire',{clip:'minus',post:'B'});
reject(circuit,'duration',/switch on/i,{seconds:1});
reject(act(circuit,'probe',{value:20}),'read',/thermometer/);
reject(act(circuit,'probe',{value:0}),'read',/thermometer/);
const ready=act(circuit,'probe',{value:5});
const baseline=act(ready,'read');
assert.equal(practice.measure(baseline).temperatureC,20);
assert.equal(practice.measure(baseline).currentA,0);
assert.equal(practice.measure(baseline).powerW,0);
assert.equal(practice.measure({...circuit,read:true}),null);
reject(act(ready,'power'),'heater',/switch off/i);
let rows=0;
for (const voltageHalf of [2,7,12,24]) {
  for (const ohms of [2,7,10,30]) {
    for (const massGram of [50,100,250,500]) {
      let state=ready;
      for(const [key,value] of Object.entries({massGram,ohms,voltageHalf})) state=act(state,'setting',{key,value});
      state=act(state,'power');
      let clock=0;
      for(const seconds of [0,.5,17,60,111,120]) {
        while(clock<seconds) {
          const step=[10,5,1,.5].find(n=>n<=seconds-clock);
          state=act(state,'duration',{seconds:step});
          clock+=step;
        }
        const sampled=act(state,'read');
        const row=practice.measure(sampled);
        const power=(voltageHalf/2)**2/ohms;
        const heat=power*seconds;
        assert.equal(row.seconds,seconds);
        assert.ok(Math.abs(row.powerW-power)<.0000051);
        assert.ok(Math.abs(row.heatJ-heat)<.000051);
        assert.ok(Math.abs(row.temperatureC-(20+heat/(massGram/1000*4180)))<.000051);
        assert.ok(practice.validateReading(sampled,row));
        assert.equal(practice.validateReading(sampled,{...row,heatJ:row.heatJ+1}),false);
        const cold=act(sampled,'power');
        assert.equal(practice.measure(cold),null);
        const switchedOff=practice.measure(act(cold,'read'));
        assert.deepEqual(switchedOff,{...row,currentA:0,powerW:0});
        if(seconds) reject(cold,'setting',/new trial/, {key:'massGram',value:500});
        assert.equal(act(cold,'water').seconds,0);
        rows++;
      }
      reject(state,'duration',/120-second/, {seconds:10});
    }
  }
}
const session=createPracticeSession(practice);
session.runs[0].state=baseline;
session.runs[0].readings.push({recordedAt:new Date().toISOString(),state:baseline,values:practice.measure(baseline)});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.match(exportPracticeCSV(session,practice),/temperatureC \(°C\)/);
console.log('PASS Joule heater:',rows,'independent current, time, heat and temperature cases; short, wet-probe and state-gating checks');
