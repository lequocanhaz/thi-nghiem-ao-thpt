import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {practice, circuitLoad, observeCircuit} from '../dist/l3/ohm-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const connections = {
  source:'ammeterP', ammeter:'resistorP', return:'sourceN', voltageP:'resistorP', voltageN:'resistorN'
};
const wired = {...practice.initial(), connections};
const toggle = (state, key) => practice.apply(state, {type:'switch', key}).state;
const k2 = toggle(wired,'k2');
const both = toggle(k2,'k1');
assert.deepEqual(observeCircuit(wired), {status:'open',current:0,voltage:6});
assert.equal(practice.measure(wired), null);
assert.equal(circuitLoad(wired).resistance, Infinity);
assert.equal(circuitLoad(k2).resistance, 10);
assert.equal(circuitLoad(toggle(both,'k2')).resistance, 5);
assert.equal(circuitLoad(both).resistance, 10/3);
assert.equal(practice.measure(both).current, 1.8);
assert.equal(practice.measure({...both, supplyV:9}).current, 2.7);
assert.equal(practice.measure({...k2, supplyV:9}).current, .9);
assert.equal(practice.measure({...k2, resistance:20}).current, .3);
assert.equal(practice.measure({...k2, resistance:2, supplyV:12}).current, 6);
assert.equal(practice.measure({...k2, resistance:2, supplyV:12, rangeA:3}), null);
assert.equal(observeCircuit({...both, resistance:2, supplyV:12}).status, 'overload');
assert.equal(observeCircuit({...both, resistance:2, supplyV:12}).voltage, 12);
const unplugged = {...k2,connections:{...connections,voltageN:null}};
assert.equal(observeCircuit(unplugged).current,.6);
assert.equal(observeCircuit(unplugged).voltage,undefined);
assert.equal(practice.measure(unplugged),null);
const commonRail = {...k2,connections:{...connections,voltageN:'resistorP'}};
assert.equal(observeCircuit(commonRail).voltage,0);
assert.equal(practice.measure(commonRail),null);
assert.equal(practice.apply(k2,{type:'switch', key:'x'}).state, undefined);
for (const invalid of [{k1:3},{k2:0},{closed:false},{rangeA:null},{rangeA:'6'},{rangeA:'3 A'}]) {
  assert.equal(practice.validate({...k2,...invalid}), false);
}

let runs=0, blocked=0;
for (const rangeA of ['auto',3,6]) {
  for (const k1 of [false,true]) for (const k2 of [false,true]) {
    for (let resistance=2; resistance<=30; resistance++) {
      for (let supplyV=0; supplyV<=12; supplyV+=.25) {
        const state = {...wired, supplyV,resistance,k1,k2,closed:k1||k2,rangeA};
        // Reference solution by Kirchhoff's current law. Do not reuse the
        // workbench's equivalent resistance to derive any expected current.
        const amps = (k1 ? supplyV/10 + supplyV/10 : 0) + (k2 ? supplyV/resistance : 0);
        const limit = rangeA==='auto' ? amps>3 ? 6 : 3 : rangeA;
        const reading = practice.measure(state);
        assert.equal(circuitLoad(state).rangeA,limit);
        if (!state.closed || amps>limit) {
          assert.equal(observeCircuit(state).status, !state.closed ? 'open' : 'overload');
          assert.equal(reading,null);
          blocked++;
        } else {
          assert.ok(Math.abs(reading.current - amps) <= .00050000001);
          assert.equal(reading.voltage,supplyV);
          if (amps>0) assert.ok(Math.abs(reading.resistance - supplyV/amps) < 1e-10);
          assert.deepEqual(practice.measure(structuredClone(state)),reading);
          runs++;
        }
      }
    }
  }
}

// Reject bad placements even when K1, rather than K2, supplies the load.
for (const [next, status] of [
  [{source:'sourceN'},'short'], [{ammeter:'sourceN'},'short'],
  [{source:null},'loop'], [{source:'resistorP',ammeter:null},'series'],
  [{voltageP:'resistorN',voltageN:'resistorP'},'polarity'], [{voltageN:null},'parallel']
]) {
  const trial = {...toggle(wired,'k1'),connections:{...connections,...next}};
  assert.equal(observeCircuit(trial).status,status);
  assert.equal(practice.measure(trial),null);
  assert.equal(practice.apply(trial,{type:'disconnect',lead:'source'}).state,undefined);
}
const legacy = {supplyV:9,resistance:10,closed:true,connections};
assert.equal(circuitLoad(legacy).k2,true);
assert.equal(practice.measure(legacy).current,.9);
const session = createPracticeSession(practice);
session.runs[0].state=both;
for (const state of [legacy,k2,both]) {
  session.runs[0].readings.push({state,values:practice.measure(state),recordedAt:new Date().toISOString()});
}
assert.deepEqual(parsePracticeSession(serializePracticeSession(session), practice),session);

// The same immutable state feeds the two views. Simulate actions coming from
// the 3D controls as well as the keyboard and 2D branch controls.
const {document,window}=parseHTML('<main></main>');
window.HTMLCanvasElement.prototype.getContext=()=>null;
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{
  get() {return this.selectedValue??'';}, set(v) {this.selectedValue=v;}
});
globalThis.ResizeObserver=class {observe(){} disconnect(){}};
const host=document.querySelector('main'), q=s=>host.querySelector(s);
let state=practice.initial();
const dispatch=action=>{
  const next=practice.apply(state,action).state;
  if (!next) return false;
  state=next;
  ui.paint(state);
  return true;
};
const ui=practice.mount(host,{getState:()=>state,dispatch,t:labels=>labels[0]});
const click=s=>q(s).click();
function chord(key) {
  const event=new window.Event('keydown',{bubbles:true,cancelable:true});
  event.ctrlKey=true;
  event.key=key;
  q('[data-ohm-switch]').dispatchEvent(event);
  assert.ok(event.defaultPrevented);
}
const seen=[];
const stop=ui.onSelection(id=>seen.push(id));
ui.selectLead('source');
click('[data-ohm-terminal="ammeterP"]');
assert.equal(state.connections.source,'ammeterP');
assert.deepEqual(seen,['source',null]);
chord('z');
assert.equal(state.connections.source,null);
chord('y');
assert.equal(state.connections.source,'ammeterP');
for (const [lead,terminal] of Object.entries(connections).slice(1)) dispatch({type:'connect',lead,terminal});
click('[data-ohm-switch]');
assert.equal(practice.measure(state).current,.6);
click('[data-ohm-k1]');
assert.equal(practice.measure(state).current,1.8);
click('[data-ohm-undo]');
assert.equal(practice.measure(state).current,.6);
click('[data-ohm-redo]');
assert.equal(practice.measure(state).current,1.8);
chord('z');
dispatch({type:'set',key:'supplyV',value:9});
assert.equal(q('[data-ohm-redo]').disabled,true);
assert.equal(practice.measure(state).current,.9);
dispatch({type:'set',key:'resistance',value:2});
assert.equal(circuitLoad(state).rangeA,6);
const range=q('[data-ohm-range]');
range.value='3';
range.dispatchEvent(new window.Event('change',{bubbles:true}));
assert.equal(q('.ohm-circuit-status').dataset.level,'danger');
assert.equal(practice.measure(state),null);
chord('z');
assert.equal(practice.measure(state).current,4.5);
stop();
ui.destroy();
console.log('PASS Ohm v122 • '+runs+' valid and repeated readings, '+blocked+' blocked cases, legacy import, invalid connections, selection, range, undo and redo.');
