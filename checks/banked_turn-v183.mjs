import assert from 'node:assert/strict';
import {banked_turnPractice as lab,orbitSample} from '../dist/l3/orbit-mechanics-practice.js';

let state=lab.initial();
assert.equal(lab.apply(state,{type:'fit',key:'probe'}).state,undefined);
assert.equal(lab.apply(state,{type:'fit',key:'car'}).state,undefined);
state=lab.apply(state,{type:'fit',key:'track'}).state;
assert.equal(lab.apply(state,{type:'fit',key:'probe'}).state,undefined);
state=lab.apply(state,{type:'fit',key:'car'}).state;
state=lab.apply(state,{type:'fit',key:'probe'}).state;
state=lab.apply(state,{type:'zero'}).state;
for(const [key,value] of Object.entries({radius:30,angle:30,trial:13.035}))
  state=lab.apply(state,{type:'set',key,value}).state;
state=lab.apply(state,{type:'start'}).state;
const sample=orbitSample('banked_turn',state.params);
state=lab.apply(state,{type:'finish',seconds:sample.duration}).state;
const row=lab.measure(state);
assert.ok(row);
assert.ok(Math.abs(row.latAccel)<.001);
assert.equal(lab.validateReading(state,row),true);
console.log('PASS banked_turn: ordered track/car/probe assembly and no-slip sample');
