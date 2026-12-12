import assert from 'node:assert/strict';
import {catchObservation,practice} from '../dist/l3/pendulum-catcher-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function change(state,action) {
  const old=JSON.stringify(state);
  const result=practice.apply(state,action);
  assert.ok(result.state,result.message?.[1]||JSON.stringify(action));
  assert.equal(JSON.stringify(state),old);
  assert.equal(practice.validate(result.state),true);
  return result.state;
}
function rejected(state,action,message) {
  const result=practice.apply(state,action);
  assert.equal(result.state,undefined);
  assert.match(result.message[1],message);
  assert.equal(practice.measure(state),null);
}
const near=(actual,expected,limit)=>assert.ok(Math.abs(actual-expected)<=limit,actual+' differs from '+expected);
const initial=practice.initial();
rejected(initial,{type:'release'},/set up/i);
rejected(initial,{type:'fit',part:'ball'},/fit the ramp/i);
rejected(initial,{type:'fit',part:'ruler'},/hang the cup/i);
let bench=initial;
for(const part of ['pendulum','ramp','ball','gate','ruler']) bench=change(bench,{type:'fit',part});
rejected(bench,{type:'release'},/zero the height gauge/i);
bench=change(bench,{type:'zero'});
for(const offsetMm of [-40,-8,8,40]) {
  let miss=change(bench,{type:'setting',key:'offsetMm',value:offsetMm});
  assert.equal(catchObservation(miss),null);
  miss=change(miss,{type:'release'});
  assert.equal(practice.measure(miss),null);
  rejected(miss,{type:'setting',key:'offsetMm',value:0},/tracking/i);
  miss=change(miss,{type:'finish'});
  assert.equal(miss.phase,'missed');
  assert.equal(practice.measure(miss),null);
  assert.equal(practice.validate({...miss,phase:'sampled'}),false);
}
let count=0;
for(const ballG of [10,20,50,73,150]) {
  for(const cupG of [100,200,308,500]) {
    for(const dropCm of [3,5,12,18,24]) {
      for(const offsetMm of [-7,0,7]) {
        let setup=bench;
        for (const [key,value] of Object.entries({ballG,cupG,dropCm,offsetMm})) setup=change(setup,{type:'setting',key,value});
        const ball=ballG/1000,cup=cupG/1000;
        const drop=dropCm/100;
        const incoming=Math.sqrt(19.62*drop);
        const joined=ball/(ball+cup)*incoming;
        const kineticLoss=cup/(ball+cup)*ball*9.81*drop;
        const riseMm=drop*(ball/(ball+cup))**2*1000;
        let measured=change(setup,{type:'release'});
        assert.equal(practice.measure(measured),null);
        measured=change(measured,{type:'finish'});
        const reading=practice.measure(measured);
        near(reading.incomingMs,incoming,.0005001);
        near(reading.commonMs,joined,.0005001);
        near(reading.riseMm,riseMm,.0050001);
        near(reading.lostJ,kineticLoss,.00005001);
        near(reading.beforeMomentum,ball*incoming,.00005001);
        assert.equal(reading.beforeMomentum,reading.afterMomentum);
        assert.equal(practice.validateReading(measured,{...reading,riseMm:reading.riseMm+.02}),false);
        const session=createPracticeSession(practice);
        session.runs[0].state=measured;
        session.runs[0].readings=[{recordedAt:'2025-01-02T03:04:05.000Z',state:measured,values:reading}];
        assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
        assert.equal(exportPracticeCSV(session,practice).split('\r\n').length,2);
        count++;
      }
    }
  }
}
console.log('PASS ball-catching pendulum: '+count+' cases of momentum, ramp speed, peak rise, kinetic loss and saved readings.');
