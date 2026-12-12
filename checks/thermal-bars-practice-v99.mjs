import assert from 'node:assert/strict';
import {heattransferPractice as heat, thermalexpansionPractice as expansion} from '../dist/l3/thermal-bars-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const rowTime = '2026-12-02T09:00:00.000Z';
const fit = (tool,slot=tool) => ({type:'fit',tool,slot});
const set = (key,value) => ({type:'setting',key,value});
const event = type => ({type});
function accepted(lab,state,action) {
  const snapshot = JSON.stringify(state);
  const result = lab.apply(state,action);
  assert.ok(result?.state,lab.id + ' ' + JSON.stringify(action));
  assert.equal(JSON.stringify(state),snapshot);
  assert.ok(lab.validate(result.state));
  return result.state;
}
function blocked(lab,state,action,copy) {
  const result = lab.apply(state,action);
  assert.equal(result.state,undefined,JSON.stringify(action));
  if (copy) assert.match(result.message[1],copy);
}
function assemble(lab,state) {
  for (const tool of Object.keys(state.mounted)) state = accepted(lab,state,fit(tool));
  return state;
}
function thermalSteps(lab,state,count) {
  for (let index = 0; index < count; index++) state = accepted(lab,state,event('thermal-step'));
  return state;
}
function settleExpansion(state) {
  const target = state.powered ? state.targetC * 1000 : 20_000;
  for (let guard = 0; state.temperatureMc !== target; guard++) {
    assert.ok(guard < 30);
    const before = Math.abs(state.temperatureMc - target);
    state = thermalSteps(expansion,state,1);
    assert.ok(Math.abs(state.temperatureMc - target) < before);
  }
  return state;
}
function assertClose(value,reference,tolerance) {
  assert.ok(Math.abs(value - reference) <= tolerance,JSON.stringify({value,reference,tolerance}));
}

const noExpansion = expansion.initial(), noHeat = heat.initial();
for (const [lab,empty] of [[expansion,noExpansion],[heat,noHeat]]) {
  assert.equal(lab.measure(empty),null);
  assert.ok(lab.validate(empty));
  blocked(lab,empty,event('power'),/all the equipment/);
  blocked(lab,empty,event('sample'),/all the equipment/);
  blocked(lab,empty,fit('bar',Object.keys(empty.mounted)[1]),/labeled slot/);
  blocked(lab,empty,fit(Object.keys(empty.mounted)[1]),/bar on its supports/);
  blocked(lab,empty,set('__proto__',10));
  assert.equal(lab.validate({...empty,sampled:true}),false);
  assert.equal(lab.validate({...empty,mounted:{...empty.mounted,extra:true}}),false);
}
blocked(expansion,noExpansion,set('targetC',205));
blocked(expansion,noExpansion,set('lengthCm',25));
const expInstalled = assemble(expansion,noExpansion);
blocked(expansion,expInstalled,event('power'),/zero the indicator/);
blocked(expansion,expInstalled,set('alpha',24),/Remove the bar/);
let active = accepted(expansion,accepted(expansion,expInstalled,event('zero')),event('power'));
blocked(expansion,active,event('sample'),/stabilize/);
blocked(expansion,active,fit('bar'),/Turn off/);
active = settleExpansion(active);
const expSample = accepted(expansion,active,event('sample'));
assert.deepEqual(expansion.measure(expSample),{
  temperatureC:100,extensionMm:.96,lengthM:1,alphaMicro:12,lengthNowM:1.00096,
});
const cooled = accepted(expansion,expSample,event('power'));
assert.equal(expansion.measure(cooled),null);
blocked(expansion,cooled,fit('bar'),/cool to 20/);
const expelled = accepted(expansion,settleExpansion(cooled),fit('bar'));
assert.equal(expelled.zeroed,false);
assert.ok(Object.values(expelled.mounted).every(value=>!value));
const expRetargeted = accepted(expansion,expSample,set('targetC',150));
assert.equal(expansion.measure(expRetargeted),null);
blocked(expansion,expRetargeted,event('sample'),/stabilize/);
assert.equal(expansion.measure(accepted(expansion,settleExpansion(expRetargeted),event('sample'))).extensionMm,1.56);

let expansionCases = 0;
for (const lengthCm of [20,40,70,100,160,200]) for (const alpha of [5,10,12,17,24,30]) for (const targetC of [20,25,100,155,200]) {
  let state = noExpansion;
  for (const [key,value] of Object.entries({lengthCm,alpha,targetC})) state = accepted(expansion,state,set(key,value));
  state = accepted(expansion,assemble(expansion,state),event('zero'));
  state = settleExpansion(accepted(expansion,state,event('power')));
  const values = expansion.measure(accepted(expansion,state,event('sample')));
  const metres = lengthCm / 100;
  const deltaMetres = alpha * (targetC - 20) * metres / 1_000_000;
  assertClose(values.extensionMm,deltaMetres * 1000,.00050001);
  assertClose(values.lengthNowM,metres + deltaMetres,.00000050001);
  assert.equal(values.temperatureC,targetC);
  expansionCases++;
}

let heating = accepted(heat,assemble(heat,noHeat),event('power'));
blocked(heat,heating,event('start-window'),/stabilize/);
blocked(heat,heating,event('sample'),/stabilize/);
heating = thermalSteps(heat,heating,7);
blocked(heat,heating,event('sample'),/Start timing/);
heating = accepted(heat,heating,event('start-window'));
blocked(heat,heating,event('sample'),/five simulated seconds/);
let timing = accepted(heat,accepted(heat,heating,event('window-step')),event('window-step'));
const heatSample = accepted(heat,timing,event('sample'));
assert.deepEqual(heat.measure(heatSample),{
  timeS:10,energyJ:128,powerW:12.8,gradientKPerM:160,
  hotC:100,coldC:20,lengthM:.5,areaCm2:4,conductivityWPerMK:200,
});
assert.equal(heatSample.timing,false);
blocked(heat,heatSample,event('window-step'));
timing = accepted(heat,heatSample,set('hotC',150));
assert.equal(timing.elapsedS,0);
assert.equal(heat.measure(timing),null);
blocked(heat,timing,event('sample'),/stabilize/);
assert.equal(heat.validate({...heatSample,timing:true}),false);
assert.equal(heat.validate({...heatSample,mounted:{...heatSample.mounted,heatMeter:false}}),false);

let conductionCases = 0;
for (const lengthCm of [10,40,50,100]) for (const areaDeci of [10,25,40,100])
  for (const conductivity of [10,120,200,400]) for (const [hotC,coldC] of [[40,35],[75,0],[100,20],[150,30]]) {
    let state = noHeat;
    for (const [key,value] of Object.entries({lengthCm,areaDeci,conductivity,hotC,coldC})) state = accepted(heat,state,set(key,value));
    state = thermalSteps(heat,accepted(heat,assemble(heat,state),event('power')),7);
    state = accepted(heat,state,event('start-window'));
    const deltaT = hotC - coldC;
    const meters = lengthCm * .01;
    const expectedPower = conductivity * (areaDeci / 100_000) * deltaT / meters;
    for (let seconds = 5; seconds <= 60; seconds += 5) {
      state = accepted(heat,state,event('window-step'));
      const values = heat.measure(accepted(heat,state,event('sample')));
      assert.equal(values.timeS,seconds);
      assertClose(values.energyJ,expectedPower * seconds,.05000001);
      assertClose(values.powerW,expectedPower,.00500001);
      assertClose(values.gradientKPerM,deltaT / meters,.05000001);
      conductionCases++;
    }
    assert.equal(state.timing,false);
    blocked(heat,state,event('window-step'));
  }

for (const [lab,state,key] of [[expansion,expSample,'extensionMm'],[heat,heatSample,'energyJ']]) {
  const session = createPracticeSession(lab);
  session.runs[0].state = state;
  session.runs[0].readings.push({recordedAt:rowTime,state,values:lab.measure(state)});
  session.runs[0].notes.prediction = 'Giữ thiết lập rồi thay biến.';
  const exported = serializePracticeSession(session);
  assert.deepEqual(parsePracticeSession(exported,lab),session);
  assert.ok(exportPracticeCSV(session,lab).includes(key));
  session.runs[0].readings[0].values[key] += 1;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),lab),/Reading/);
}
console.log('PASS thermal bars:',expansionCases,'expansion model cases and',conductionCases,'steady conduction samples, with bounds, staged apparatus, and verified notebook rows.');
