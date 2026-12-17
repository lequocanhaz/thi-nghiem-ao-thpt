import assert from 'node:assert/strict';
import {practice,normalize,torque} from '../dist/l3/moment-practice.js';
import {practice as old} from '../dist/l3/torque-angle-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(s,a)=>{
  const result=practice.apply(Object.freeze(s),a);
  assert.ok(practice.validate(result.state),JSON.stringify(a));
  return result.state;
};
const reject=(s,a)=>assert.equal(practice.apply(s,a).state,undefined);
const fit=(s,part)=>act(s,{type:'part',part});
const read=s=>act(s,{type:'read'});
const slide=(s,value)=>act(s,{type:'slide',value});
const pull=(s,force,angle)=>act(s,{type:'pull',angle,force});
const near=(a,b,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
assert.equal(practice.id,'torque_angle');
assert.deepEqual(practice.columns,old.columns);
const initial=practice.initial();
assert.deepEqual(initial,old.initial());
reject(initial,{type:'slide',value:90});
reject(initial,{type:'pull',force:20,angle:90});
let rig=initial;
const order=['arm','tether','meter'];
for(const part of order){
  for(const wrong of order)if(wrong!==part)reject(rig,{type:'part',part:wrong});
  reject(rig,{type:'read'});
  assert.equal(practice.measure(rig),null);
  assert(!practice.canRecord(rig));
  rig=fit(rig,part);
  reject(rig,{type:'part',part});
}
for(const [key,value] of [['distance',19],['distance',301],['distance',20.1],['force',-1],['force',61],
    ['angle',-1],['angle',91],['angle',1.5],['angle',null],['angle',NaN],['angle','30'],['sampled',1],
    ['constructor',0]]){
  reject(rig,{type:'set',key,value});
  assert(!practice.validate({...rig,[key]:value}));
}
reject(rig,{type:'set',key:'sampled',value:true});
reject(rig,{type:'slide',value:301});
reject(rig,{type:'pull',force:60,angle:91});
reject(rig,{type:'pull',force:.5,angle:0});
assert(!practice.canRecord(rig));
const sample=read(rig);
assert(practice.canRecord(sample));
const expected={angle:30,lengthM:1,forceN:10,armM:.5,perpendicularN:5,torqueNm:5};
assert.deepEqual(practice.measure(sample),expected);
assert.equal(practice.measure(rig),null);
assert(!practice.validateReading(rig,expected));
const saved=practice.afterRecord(sample);
assert(!practice.canRecord(saved));
assert(practice.validate(saved));
assert(!practice.validate({...saved,meter:false}));
assert(!practice.validate({...saved,sampled:true}));
assert(!practice.validate({...saved,recorded:false}));
assert.deepEqual(practice.measure(saved),expected);
assert(practice.validateReading(saved,expected));
assert.deepEqual(read(saved),sample);
assert.deepEqual(act(saved,{type:'clear'}),initial);
assert.equal(practice.measure(act(saved,{type:'set',key:'distance',value:120})),null);
assert.equal(practice.measure(slide(saved,20)),null);
assert.equal(practice.measure(pull(saved,20,90)),null);
assert.equal(practice.measure(read(pull(saved,20,0))).torqueNm,0);
assert.equal(practice.measure(read(pull(saved,0,90))).torqueNm,0);
assert.equal(practice.measure(read(pull(slide(saved,300),60,90))).torqueNm,90);

// Independent half-angle construction. Compare the live quantities and the
// individual rounded outputs to avoid deriving torque from a rounded arm.
const nearRow=(a,b)=>near(a,b,.000500001);
let cases=0;
for(const ticks of [20,21,42,75,99,100,149,207,299,300]){
  const point=slide(rig,ticks);
  for(const force of [0,1,2,7,19,20,29,33,59,60])for(let angle=0;angle<=90;angle++){
    const ready=pull(point,force,angle),p=torque(ready),r=ticks/100,F=force/2;
    const t=Math.tan(angle*Math.PI/360);
    const d=r*2*t/(1+t*t),transverse=F*2*t/(1+t*t);
    assert.equal(p.distance,r);
    assert.equal(p.angle,angle);
    assert.equal(p.force,F);
    near(p.arm,d);
    near(p.perpendicular,transverse);
    near(p.moment,d*F);
    near(p.moment,r*transverse);
    const captured=read(ready),row=practice.measure(captured);
    assert.equal(row.lengthM,r);
    assert.equal(row.angle,angle);
    assert.equal(row.forceN,F);
    nearRow(row.armM,d);
    nearRow(row.perpendicularN,transverse);
    nearRow(row.torqueNm,F*d);
    assert.deepEqual(row,old.measure(captured));
    cases++;
  }
}

// v105 allowed partial setups out of order. They remain valid stored data,
// while an unfinished rig resumes from the first missing step in the UI.
const session=createPracticeSession(old),run=session.runs[0];
const restore=()=>parsePracticeSession(serializePracticeSession(session),practice);
run.notes.prediction='M = 5 N·m';
const recordedAt='2026-12-17T00:00:00.000Z';
run.readings.push({recordedAt,state:sample,values:old.measure(sample)});
for(let mask=0;mask<8;mask++){
  run.state=old.initial();
  for(const [i,part] of order.entries())if(mask&(1<<i))run.state=old.apply(run.state,{type:'part',part}).state;
  assert.deepEqual(restore(),session);
  let s=restore().runs[0].state;
  const view=normalize(s);
  assert(view.arm||!view.tether);
  assert(view.tether||!view.meter);
  for(const part of order)if(!view[part])s=fit(s,part);
  assert.deepEqual(s,rig);
}
run.state=saved;
run.readings.push({recordedAt,state:saved,values:expected});
assert.deepEqual(restore(),session);
assert.equal(exportPracticeCSV(restore(),practice).split('\r\n').length,3);
for(const {key} of practice.columns){
  run.readings[1].values={...expected,[key]:expected[key]+.1};
  assert.throws(restore,/Reading/);
}
console.log('PASS torque_angle v179:',cases,'settings, assembly order, zero and maximum torque, repeat, legacy snapshots, notebook validation.');
