import assert from 'node:assert/strict';
import {practice,vector_componentsPractice,components} from '../dist/l3/vector-components-practice.js';
import {vector_componentsPractice as original} from '../dist/l3/force-table-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(state,action)=>{
  const result=practice.apply(Object.freeze(state),action);
  assert.ok(practice.validate(result.state),JSON.stringify(action));
  return result.state;
};
const reject=(s,a)=>assert.equal(practice.apply(s,a).state,undefined);
const install=(s,part)=>act(s,{type:'part',part});
const read=s=>act(s,{type:'read'});
const pull=(s,force,angle)=>act(s,{type:'pull',part:'first',force,angle});
const near=(a,b,epsilon=1e-10)=>assert.ok(Math.abs(a-b)<=epsilon,a+' ≠ '+b);
assert.equal(practice,vector_componentsPractice);
assert.equal(practice.id,'vector_components');
const empty=practice.initial();
assert.deepEqual(empty,original.initial());
assert.deepEqual(practice.columns,original.columns);
reject(empty,{type:'pull',part:'first',force:10,angle:30});
reject(empty,{type:'part',part:'sensorX'});
let s=empty;
for(const part of ['first','sensorX','sensorY']){
  reject(s,{type:'read'});
  if(part!=='sensorY')reject(s,{type:'part',part:'sensorY'});
  assert.equal(practice.measure(s),null);
  assert(!practice.canRecord(s));
  s=install(s,part);
  reject(s,{type:'part',part});
}
assert.equal(practice.measure(s),null);
assert(!practice.canRecord(s));
for(const [key,value] of [['forceA',-1],['forceA',61],['forceA',2.5],['angle',-1],['angle',91],['angle',10.5],['angle',NaN],['forceB',20]]){
  reject(s,{type:'set',key,value});
}
reject(s,{type:'pull',part:'first',force:20,angle:91});
reject(s,{type:'pull',part:'sensorY',force:20,angle:35});

assert.equal(practice.measure(practice.afterRecord(s)),null);
const sample=read(s);
const values={angle:30,forceA:10,fx:8.66,fy:5,result:10};
assert.deepEqual(practice.measure(sample),values);
assert(practice.canRecord(sample));
assert(practice.validateReading(sample,values));
assert(!practice.validateReading(s,values));
const saved=practice.afterRecord(sample);
assert.equal(saved.sampled,false);
assert(practice.validate(saved));
assert(!practice.canRecord(saved));
assert(practice.validateReading(saved,values));
assert.deepEqual(practice.measure(saved),values);
assert(!practice.validate({...saved,sensorY:false}));
assert(!practice.validate({...saved,recorded:false}));
assert(!practice.validate({...saved,sampled:true}));
assert.deepEqual(read(saved),sample);
assert.deepEqual(act(saved,{type:'clear'}),empty);
assert.equal(practice.measure(act(saved,{type:'set',key:'angle',value:0})),null);
assert.deepEqual(practice.measure(read(pull(saved,20,45))),{...values,angle:45,fx:7.071,fy:7.071});

let count=0;
for(let step=0;step<=60;step++){
  for(let angle=0;angle<=90;angle++){
    const changed=pull(saved,step,angle);
    assert.equal(practice.measure(changed),null);
    assert(!practice.canRecord(changed));
    const displayed=components(changed);
    const reading=practice.measure(read(changed));
    const F=step/2;
    // Independent reference using the tangent half-angle identities.
    const t=Math.tan(angle*Math.PI/360);
    const x=F*(1-t*t)/(1+t*t),y=F*2*t/(1+t*t);
    assert.equal(displayed.force,F);
    assert.equal(displayed.angle,angle);
    near(displayed.fx,x);
    near(displayed.fy,y);
    near(reading.fx,x,.000500001);
    near(reading.fy,y,.000500001);
    assert.equal(reading.forceA,F);
    assert.equal(reading.result,F);
    assert.equal(reading.angle,angle);
    near(Math.hypot(reading.fx,reading.fy),F,.000708);
    count++;
  }
}
assert.deepEqual(components(pull(s,60,90)),{angle:90,force:30,fx:0,fy:30});

// The old apparatus permitted arbitrary installation order. Continue a partially
// assembled board without dropping the old notes, rows or their original settings.
const session=createPracticeSession(original);
const run=session.runs[0];
run.notes.prediction='Fₓ = Fᵧ';
run.state=original.apply(empty,{type:'part',part:'sensorY'}).state;
const recordedAt='2026-12-17T00:00:00.000Z';
run.readings.push({state:sample,values:original.measure(sample),recordedAt});
const restore=()=>parsePracticeSession(serializePracticeSession(session),practice);
assert.deepEqual(restore(),session);
assert.deepEqual(install(install(restore().runs[0].state,'first'),'sensorX'),s);
run.state=saved;
run.readings.push({state:saved,values,recordedAt});
assert.deepEqual(restore(),session);
assert.deepEqual(read(restore().runs[0].state),sample);
assert.equal(exportPracticeCSV(restore(),practice).split('\r\n').length,3);
run.readings[1].values={...values,fx:-values.fx};
assert.throws(restore,/Reading/);
console.log('PASS vector_components v176:',count,'settings, assembly order, repeat, v105 notebook, saved data and invalid readings.');
