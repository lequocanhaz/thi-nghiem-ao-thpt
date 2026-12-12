import assert from 'node:assert/strict';
import {voltage_dividerPractice, potentiometerPractice} from '../dist/l3/divider-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(p,s,type,details={}) {
  const result = p.apply(s,{type,...details});
  assert.ok(result.state,result.message?.[1]);
  assert.equal(p.validate(result.state),true);
  return result.state;
}
function reject(p,s,type,match,details={}) {
  const result = p.apply(s,{type,...details});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],match);
}
function set(p,s,key,value) {
  return act(p,s,'setting',{key,value});
}
function wire(p,s,red='tap',black='return') {
  return act(p,act(p,s,'lead',{clip:'red',post:red}),'lead',{clip:'black',post:black});
}
function close(a,b) {
  assert.ok(Math.abs(a-b) <= 5.1e-8*Math.max(1,Math.abs(b)),a + ' ≠ ' + b);
}
function sample(p,s) {
  const powered = s.powered ? s : act(p,s,'power');
  assert.equal(p.measure(powered),null);
  const read = act(p,powered,'read');
  const row = p.measure(read);
  assert.equal(p.validateReading(read,row),true);
  assert.equal(p.validateReading(read,{...row,outputV:row.outputV+1}),false);
  return row;
}
function fitted(p) {
  const initial = p.initial();
  reject(p,initial,'read',/fit/i);
  reject(p,initial,'power',/fit/i);
  const state = act(p,act(p,initial,'panel'),'supply');
  reject(p,state,'read',/both/i);
  reject(p,wire(p,state,'tap','tap'),'read',/same/i);
  reject(p,wire(p,state,'source','return'),'read',/between/i);
  const ready = wire(p,state);
  reject(p,ready,'read',/switch on/i);
  return ready;
}

const divider = voltage_dividerPractice;
const unwiredLoad = fitted(divider);
let dividerCount = 0;
for (const supplyTicks of [0,1,240,258,2400]) {
  for (const r1 of [1,100,731,5000]) {
    for (const r2 of [1,200,1024,5000]) {
      for (const load of [1,500,10000]) {
        for (const attached of [false,true]) {
          let state = set(divider,set(divider,set(divider,set(divider,unwiredLoad,'supplyV',supplyTicks),'r1',r1),'r2',r2),'load',load);
          if (attached) state = act(divider,state,'load');
          const supplyV = supplyTicks/20;
          const lowerResistance = attached ? r2*load/(r2+load) : r2;
          const expected = supplyV/(1+r1/lowerResistance);
          const row = sample(divider,state);
          close(row.outputV,expected);
          close(row.lowerEquivalentOhm,lowerResistance);
          close(row.supplyMa,supplyV/(r1+lowerResistance)*1000);
          close(row.loadMa,attached?expected/load*1000:0);
          assert.equal(row.withLoad,Number(attached));
          close(sample(divider,wire(divider,state,'return','tap')).outputV,-expected);
          dividerCount++;
        }
      }
    }
  }
}
const litDivider = act(divider,unwiredLoad,'power');
reject(divider,litDivider,'load',/switch off/i);
reject(divider,litDivider,'setting',/switch off/i,{key:'r1',value:110});
const readDivider = act(divider,litDivider,'read');
assert.equal(divider.measure(act(divider,readDivider,'lead',{clip:'red',post:'source'})),null);

const pot = potentiometerPractice;
const mountedPot = fitted(pot);
let potCount = 0;
for (const v of [0,1,240,1234,2400]) {
  for (const total of [1,20,399,500]) {
    const state = set(pot,set(pot,mountedPot,'supplyV',v),'total',total);
    for (let wiper=0;wiper<=50;wiper++) {
      const placed = act(pot,state,'wiper',{value:wiper});
      const m = sample(pot,placed);
      const ratio=wiper/50;
      const voltage=v/20;
      close(m.outputV,ratio*voltage);
      close(m.lowerOhm,total*ratio);
      close(m.upperOhm,total*(1-ratio));
      close(m.supplyMa,voltage/total*1000);
      assert.equal(m.wiperPercent,wiper*2);
      potCount++;
    }
  }
}
assert.equal(pot.measure(act(pot,act(pot,act(pot,mountedPot,'power'),'read'),'wiper',{value:40})),null);

for(const [practice,state] of [[divider,unwiredLoad],[pot,mountedPot]]) {
  const session=createPracticeSession(practice);
  const active=act(practice,act(practice,state,'power'),'read');
  const row={state:active,values:practice.measure(active),recordedAt:new Date().toISOString()};
  session.runs[0].state=active;
  session.runs[0].readings.push(row);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].readings,[row]);
  assert.match(exportPracticeCSV(session,practice),/outputV \(V\)/);
}
console.log('PASS two divider benches:',dividerCount,'voltage-divider configurations in both probe directions and',potCount,'potentiometer configurations, setup guards and archives.');
