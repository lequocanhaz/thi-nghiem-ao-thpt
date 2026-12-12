import assert from 'node:assert/strict';
import {measuredPolarization,polarizationChannels,practice} from '../dist/l3/wave-plate-practice.js';

function update(state,type,value){
  const result=practice.apply(state,{type,value});
  assert.ok(result.state,JSON.stringify({type,value,message:result.message}));
  assert.ok(practice.validate(result.state));
  return result.state;
}

let state=practice.initial();
assert.equal(practice.measure(state),null);
assert.equal(practice.apply(state,{type:'sample'}).state,undefined);
assert.equal(practice.apply(state,{type:'quarter'}).state,undefined);
state=update(update(state,'plate'),'meter');
state=update(state,'power');
assert.equal(practice.apply(state,{type:'zero'}).state,undefined);
state=update(update(update(state,'power'),'zero'),'power');
state=update(state,'channel',4);
assert.equal(practice.apply(state,{type:'sample'}).state,undefined);
state=update(state,'quarter');
assert.equal(practice.apply(state,{type:'phaseDeg',value:91}).state,undefined);

const rad=Math.PI/180;
function independent(a,d){
  // Project the complex Jones components onto the six analyser eigenvectors.
  const x=Math.cos(a*rad);
  const yReal=Math.sin(a*rad)*Math.cos(d*rad);
  const yImag=-Math.sin(a*rad)*Math.sin(d*rad);
  return [x*x,yReal*yReal+yImag*yImag,((x+yReal)**2+yImag*yImag)/2,
    ((x-yReal)**2+yImag*yImag)/2,((x-yImag)**2+yReal*yReal)/2,
    ((x+yImag)**2+yReal*yReal)/2];
}

let count=0;
for(const angle of [0,1,15,30,45,60,75,89,90]){
  for(const phase of [0,5,45,90,135,180,225,270,315,355,360]){
    state=update(update(state,'angleDeg',angle),'phaseDeg',phase);
    assert.equal(practice.measure(state),null);
    const actual=polarizationChannels(state);
    const expected=independent(angle,phase);
    for(const [index,intensity] of expected.entries()){
      assert.ok(Math.abs(intensity-actual[index])<=.0000501);
      state=update(update(state,'channel',index),'sample');
    }
    const row=practice.measure(state);
    assert.ok(practice.validateReading(state,row));
    assert.ok(!practice.validateReading(state,{...row,stokes3:row.stokes3+.1}));
    assert.ok(Math.abs(row.stokes3-Math.sin(2*angle*rad)*Math.sin(phase*rad))<=.0001001);
    if(angle===45&&phase===90){
      assert.deepEqual(actual,[.5,.5,.5,.5,1,0]);
      assert.equal(measuredPolarization(state).majorAxisDeg,null);
      assert.equal(row.ellipticityDeg,45);
    }
    if(angle===45&&phase===270){
      assert.deepEqual(actual,[.5,.5,.5,.5,0,1]);
      assert.equal(row.ellipticityDeg,-45);
    }
    count++;
  }
}
state=update(state,'quarter');
assert.equal(state.samples,0b001111);
assert.equal(practice.measure(state),null);
assert.equal(practice.apply(state,{type:'sample'}).state,undefined);
state=update(state,'meter');
assert.deepEqual([state.zero,state.quarter,state.samples],[false,false,0]);
console.log(`PASS wave plate: ${count} Jones comparisons with six channels, circular handedness, endpoints, prerequisites and archive guards`);
