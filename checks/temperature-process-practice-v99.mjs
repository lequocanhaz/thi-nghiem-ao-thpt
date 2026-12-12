import assert from 'node:assert/strict';
import {phasechangePractice as ice,newton_coolingPractice as cooling} from '../dist/l3/temperature-process-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const fit = (tool,slot=tool) => ({type:'fit',tool,slot});
const set = (key,value) => ({type:'setting',key,value});
const probe = position => ({type:'probe',position});
const op = type => ({type});
const advance = step => ({type:'advance',step});
const near = (value,expected,tolerance) => assert.ok(Math.abs(value-expected) <= tolerance,JSON.stringify({value,expected,tolerance}));
function act(lab,state,action) {
  const before = JSON.stringify(state);
  const result = lab.apply(state,action);
  assert.ok(result.state,JSON.stringify({action,result}));
  assert.ok(lab.validate(result.state),JSON.stringify(result.state));
  assert.equal(JSON.stringify(state),before);
  return result.state;
}
function reject(lab,state,action,text) {
  const result = lab.apply(state,action);
  assert.equal(result.state,undefined);
  if (text) assert.match(result.message[1],text);
}
function fitAll(lab,state = lab.initial()) {
  for (const tool of Object.keys(state.fitted)) state = act(lab,state,fit(tool));
  return state;
}

for (const lab of [ice,cooling]) {
  const empty = lab.initial();
  assert.equal(lab.measure(empty),null);
  reject(lab,empty,op('start'),/first/);
  reject(lab,empty,fit('vessel','sample'),/labeled slot/);
  reject(lab,empty,fit('sample'),/vessel before/);
  reject(lab,empty,probe('wall'),/vessel before/);
  reject(lab,empty,advance('fine'),/heater|bath/);
  const withCup = act(lab,empty,fit('vessel'));
  reject(lab,withCup,fit('lid'),/Load the sample/);
  const withSample = act(lab,withCup,fit('sample'));
  reject(lab,withSample,probe('sample'),/Fit the lid/);
  const fitted = fitAll(lab);
  reject(lab,fitted,op('sample'),/heater|bath/);
  const begun = act(lab,fitted,op('start'));
  reject(lab,begun,set('initialC',lab===ice?-12:84),/Reset the sample/);
  reject(lab,begun,fit('vessel'),/Reset the sample/);
  reject(lab,begun,advance('direct-clock'));
  reject(lab,begun,op('sample'),/outside the vessel/);
  const onWall = act(lab,begun,probe('wall'));
  reject(lab,onWall,op('sample'),/touches the vessel wall/);
  const inserted = act(lab,onWall,probe('sample'));
  const first = act(lab,inserted,op('sample'));
  assert.equal(lab.measure(first).timeS,0);
  assert.equal(lab.measure(first).temperatureC,lab.initial().initialC);
  assert.equal(lab.measure(act(lab,first,probe('out'))),null);
  assert.equal(lab.validate({...first,fitted:{...first.fitted,lid:false}}),false);
  assert.equal(lab.validate({...first,probe:'wall'}),false);
  assert.equal(lab.validate({...first,phase:'running'}),false);
  const reset = act(lab,act(lab,first,advance('coarse')),op('reset'));
  assert.deepEqual(reset.fitted,fitted.fitted);
  assert.equal(reset.phase,'setup');
  assert.equal(reset.timeMs,0);
  assert.equal(lab.measure(reset),null);
  const removedCup = act(lab,reset,fit('vessel'));
  assert.equal(removedCup.probe,'out');
  assert.equal(removedCup.fitted.sample,false);
}
reject(ice,ice.initial(),set('massG',15));
reject(ice,ice.initial(),set('powerW',510));
reject(cooling,cooling.initial(),set('rateHundredths',3));
reject(cooling,cooling.initial(),set('roomC',40));

let frozen = fitAll(ice);
frozen = act(ice,frozen,probe('sample'));
frozen = act(ice,frozen,op('start'));
const early = act(ice,frozen,advance('coarse'));
assert.deepEqual([ice.measure(act(ice,early,op('sample'))).timeS,ice.measure(act(ice,early,op('sample'))).temperatureC],[5,-.48]);
const halfway = act(ice,early,advance('coarse'));
const plateau = act(ice,halfway,op('sample'));
assert.deepEqual(ice.measure(plateau),{timeS:10,temperatureC:0,energyJ:2000,meltedPercent:5.7,massKg:.05,powerW:200,initialC:-10});

const visits = {solid:0,melting:0,liquid:0};
let cases = 0;
for (const massG of [20,50,100]) for (const powerW of [50,200,500]) for (const initialC of [-30,-10,-5]) {
  let state = ice.initial();
  for (const [key,value] of Object.entries({massG,powerW,initialC})) state = act(ice,state,set(key,value));
  state = act(ice,act(ice,fitAll(ice,state),probe('sample')),op('start'));
  const mass = massG*.001, warm = 2100*mass*(-initialC), melt = 334000*mass;
  const end = (warm+melt+4180*mass*80)/powerW;
  while (true) {
    const measured = ice.measure(act(ice,state,op('sample')));
    const elapsed = Math.min(end,state.timeMs*.001), energy = powerW*elapsed;
    const meltFraction = Math.min(1,Math.max(0,(energy-warm)/melt));
    const expected = energy < warm ? initialC+energy/(mass*2100) : energy < warm+melt ? 0 : (energy-warm-melt)/(mass*4180);
    visits[energy<warm?'solid':energy<warm+melt?'melting':'liquid']++;
    near(measured.timeS,elapsed,.000500001);
    near(measured.energyJ,energy,.05000001);
    near(measured.temperatureC,expected,.00500001);
    near(measured.meltedPercent,meltFraction*100,.05000001);
    cases++;
    if (state.phase === 'done') {
      assert.equal(measured.temperatureC,80);
      assert.equal(measured.meltedPercent,100);
      reject(ice,state,advance('fine'),/end/);
      break;
    }
    state = act(ice,act(ice,state,op('clock')),advance('direct-clock'));
    if (state.phase === 'running') state = act(ice,state,op('clock'));
  }
}
assert.ok(Object.values(visits).every(count=>count>0));

let coolingCases = 0, coolReading;
for (const initialC of [40,80,100]) for (const roomC of [10,25,35]) for (const rateHundredths of [2,10,28,50]) {
  let state = cooling.initial();
  for (const [key,value] of Object.entries({initialC,roomC,rateHundredths})) state = act(cooling,state,set(key,value));
  state = act(cooling,act(cooling,fitAll(cooling,state),probe('sample')),op('start'));
  const k = rateHundredths*.01, difference = initialC - roomC, end = 5/k;
  let previous = Infinity;
  while (true) {
    const sampled = act(cooling,state,op('sample'));
    const values = cooling.measure(sampled);
    const elapsed = Math.min(end,state.timeMs*.001);
    const expected = difference * Math.exp(-k*elapsed);
    near(values.timeS,elapsed,.00050001);
    near(values.temperatureC,roomC+expected,.00500001);
    near(values.differenceC,expected,.00500001);
    near(values.coolingCPerS,k*expected,.00050001);
    assert.ok(values.differenceC <= previous && values.temperatureC > roomC);
    previous = values.differenceC;
    coolingCases++;
    if (state.phase === 'done') {
      coolReading = sampled;
      reject(cooling,state,advance('coarse'),/end/);
      break;
    }
    state = act(cooling,act(cooling,state,op('clock')),advance('direct-clock'));
    if (state.phase === 'running') state = act(cooling,state,op('clock'));
  }
}

for (const [lab,state] of [[ice,plateau],[cooling,coolReading]]) {
  const session = createPracticeSession(lab);
  session.runs[0].state = state;
  session.runs[0].notes.conclusion = 'Mô hình và số đo được đối chiếu.';
  session.runs[0].readings.push({recordedAt:'2026-12-02T09:00:00.000Z',state,values:lab.measure(state)});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),lab),session);
  assert.ok(exportPracticeCSV(session,lab).includes('temperatureC (°C)'));
  session.runs[0].readings[0].values.temperatureC += 1;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),lab),/Reading/);
}
console.log('PASS temperature processes:',cases,'phase-change samples',visits,'and',coolingCases,'cooling samples, with setup, timing bounds and verified session data.');
