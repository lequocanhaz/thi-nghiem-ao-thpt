import assert from 'node:assert/strict';
import {practice as rc} from '../dist/l3/capacitor-practice.js';
import {indicator} from '../dist/l3/capacitor-model.js';

const dark = {direction:'off', level:0};
for(const sign of [1,-1]){
  assert.deepEqual(indicator(sign*.999e-6),dark);
  const direction=sign>0?'charge':'discharge';
  let previous=0;
  for(const amps of [1e-6,1e-5,1e-4,1e-3,3e-3,12e-3]){
    const light=indicator(sign*amps);
    assert.equal(light.direction,direction);
    assert.ok(light.level>previous && light.level<=1);
    assert.equal(light.level,indicator(-sign*amps).level);
    previous=light.level;
  }
  assert.equal(previous,1);
}

let state=rc.initial();
function act(type,options={}){
  const next=rc.apply(state,{type,...options});
  assert.ok(rc.validate(next.state),JSON.stringify(next));
  state=next.state;
  return rc.preview(state);
}
const flip=mode=>act('switch',{mode});
const read=()=>indicator(rc.preview(state).current);
for(const part of ['selector','resistor','capacitor','meter'])act('fit',{part});
for(const [lead,terminal] of [['orange','common'],['blue','positive'],['probe','ground']]){
  act('connect',{lead,terminal});
}
flip('discharge');
assert.deepEqual(read(),dark);
flip('charge');
assert.equal(read().direction,'charge');
const initial=read().level;
const sample=act('time',{quarters:4});
assert.ok(Math.abs(sample.current-.003/Math.E)<1e-12);
assert.ok(Math.abs(sample.uc-6*(1-1/Math.E))<1e-12);
assert.ok(initial>read().level && read().level>0);
assert.equal(rc.canRecord(state),false); // Probe on ground
assert.equal(flip('off').uc,sample.uc);
assert.deepEqual(read(),dark);
act('connect',{lead:'probe',terminal:'positive'});
act('setting',{key:'supplyV',value:1});
// K selects the supply but the stored voltage exceeds it.
const backflow=flip('charge');
assert.equal(backflow.uc,sample.uc);
assert.ok(Math.abs(backflow.current-(1-sample.uc)/2000)<1e-12);
assert.equal(read().direction,'discharge');
flip('discharge');
assert.equal(read().direction,'discharge');
const late=act('time',{quarters:40});
assert.ok(late.uc>0 && late.current<0);
assert.deepEqual(read(),dark);
assert.ok(rc.canRecord(state));
console.log('PASS capacitor LED: both polarities, open circuit, threshold, dimming, probe and reverse current');
