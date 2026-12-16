import assert from 'node:assert/strict';
import {practice as rc} from '../dist/l3/capacitor-practice.js';
import {indicator} from '../dist/l3/capacitor-model.js';

const dark = {direction:'off', level:0};
// A v158 notebook carried only three leads. Its R-only data must still
// validate even though the old separately powered indicator was removed.
let state=rc.initial();
function act(type,options={}){
  const next=rc.apply(state,{type,...options});
  assert.ok(rc.validate(next.state),JSON.stringify(next));
  state=next.state;
  return rc.preview(state);
}
const flip=mode=>act('switch',{mode});
const read=()=>indicator(rc.preview(state).ledA);
for(const part of ['selector','resistor','capacitor','meter'])act('fit',{part});
for(const [lead,terminal] of [['orange','common'],['blue','positive'],['probe','ground']]){
  act('connect',{lead,terminal});
}
delete state.links.red;
delete state.links.black;
assert.ok(rc.validate(state));
flip('discharge');
assert.deepEqual(read(),dark);
flip('charge');
assert.deepEqual(read(),dark);
const sample=act('time',{quarters:4});
assert.ok(Math.abs(sample.current-.003/Math.E)<1e-12);
assert.ok(Math.abs(sample.uc-6*(1-1/Math.E))<1e-12);
assert.deepEqual(read(),dark);
assert.equal(rc.canRecord(state),false); // Probe on ground
assert.equal(flip('off').uc,sample.uc);
assert.deepEqual(read(),dark);
act('connect',{lead:'probe',terminal:'positive'});
act('setting',{key:'supplyV',value:1});
// K selects the supply but the stored voltage exceeds it.
const backflow=flip('charge');
assert.equal(backflow.uc,sample.uc);
assert.ok(Math.abs(backflow.current-(1-sample.uc)/2000)<1e-12);
assert.deepEqual(read(),dark);
flip('discharge');
assert.deepEqual(read(),dark);
const late=act('time',{quarters:40});
assert.ok(late.uc>0 && late.current<0);
assert.deepEqual(read(),dark);
assert.ok(rc.canRecord(state));
console.log('PASS capacitor v158: legacy R path, probe and reverse current without phantom LED current');
