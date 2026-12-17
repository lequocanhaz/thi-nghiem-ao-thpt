import assert from 'node:assert/strict';
import {practice,vector_sumPractice,normalize,resultant} from '../dist/l3/vector-sum-practice.js';
import {vector_sumPractice as old} from '../dist/l3/force-table-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(s,action)=>{
  const {state}=practice.apply(Object.freeze(s),action);
  assert.ok(practice.validate(state),JSON.stringify(action));
  return state;
};
const reject=(s,action)=>assert.equal(practice.apply(s,action).state,undefined);
const set=(s,key,value)=>act(s,{type:'set',key,value});
const install=(s,part)=>act(s,{type:'part',part});
const align=s=>act(s,{type:'align'});
const read=s=>act(s,{type:'read'});
const near=(a,b,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
assert.equal(practice,vector_sumPractice);
assert.equal(practice.id,'vector_sum');
assert.deepEqual(practice.columns,old.columns);
const empty=practice.initial();
let ready=empty;
for(const part of ['ring','first','second','meter']){
  for(const wrong of ['ring','first','second','meter'])if(part!==wrong)reject(ready,{type:'part',part:wrong});
  reject(ready,{type:'read'});
  reject(ready,{type:'align'});
  reject(ready,{type:'set',key:'a',value:2});
  assert.equal(practice.measure(ready),null);
  assert.equal(practice.canRecord(ready),false);
  ready=install(ready,part);
}
assert(!resultant(ready).balanced);
reject(ready,{type:'part',part:'meter'});
reject(ready,{type:'read'});
for(const [key,value] of [['a',-1],['a',.05],['b',30.1],['b',NaN],['angle',1.2],['angle',181],
    ['c',60.01],['c',.005],['beta',179.9],['beta',360.1],['beta',180.05],['beta','180'],['beta',null],
    ['first',1],['recorded',true],['constructor',0]]){
  reject(ready,{type:'set',key,value});
  assert(!practice.validate({...ready,[key]:value}));
}
const aligned=align(ready);
assert.equal(aligned.c,5);
assert.equal(aligned.beta,233.1);
near(resultant(aligned).direction,53.13010235415598);
assert.equal(practice.measure(aligned),null);
assert(!practice.canRecord(aligned));
const sample=read(aligned);
assert(practice.canRecord(sample));
const expected={angle:90,forceA:3,forceB:4,fx:3,fy:4,result:5};
assert.deepEqual(practice.measure(sample),expected);
const saved=practice.afterRecord(sample);
assert(practice.validate(saved));
assert(!practice.canRecord(saved));
assert(practice.validateReading(saved,expected));
assert(!practice.validateReading(aligned,expected));
assert(!practice.validateReading(saved,{...expected,result:4.99}));
assert(!practice.validate({...saved,second:false}));
assert(!practice.validate({...saved,sampled:true}));
assert(!practice.validate({...saved,beta:200}));
assert(!practice.validate({...ready,sampled:true}));
assert.deepEqual(read(saved),sample);
assert.deepEqual(act(saved,{type:'clear'}),empty);
assert.equal(practice.measure(set(saved,'a',3.1)),null);
assert.equal(practice.measure(set(sample,'beta',231)),null);

// Even an exact magnitude is not enough when the direction is wrong.
const together=set(set(aligned,'angle',0),'c',7);
reject(together,{type:'read'});
const horizontal=set(together,'beta',180);
near(resultant(horizontal).error,0);
near(resultant(set(horizontal,'c',6.94)).error,.06);
assert(practice.canRecord(read(set(horizontal,'c',6.94))));
reject(set(horizontal,'c',6.93),{type:'read'});
assert.deepEqual(practice.measure(read(horizontal)),{...expected,angle:0,fx:7,fy:0,result:7});
const opposite=align(set(saved,'angle',180));
assert.equal(opposite.beta,360);
assert.equal(resultant(opposite).direction,180);
assert.equal(resultant(opposite).fx,-1);
const cancellation=align(set(opposite,'a',4));
assert.equal(resultant(cancellation).direction,null);
assert.equal(cancellation.c,0);
assert.equal(practice.measure(read(set(cancellation,'beta',271))).result,0);

// Reference: cosine rule and independent half-angle projection identities.
// Every integer included angle, with loads spanning both scales, including zero,
// near cancellation, unequal obtuse pairs, and the maximum combined load.
const loads=[0,.1,.5,2.7,3,4,9.9,29.9,30];
let count=0;
for(const a of loads)for(const b of loads)for(let angle=0;angle<=180;angle++){
  const test=align({...ready,a,b,angle});
  const p=resultant(test),v=practice.measure(read(test));
  const half=angle*Math.PI/360;
  const rx=a+b*(1-2*Math.sin(half)**2),ry=b*2*Math.sin(half)*Math.cos(half);
  const magnitude=Math.sqrt(Math.max(0,a*a+b*b+2*a*b*Math.cos(2*half)));
  near(p.fx,rx);near(p.fy,ry);near(p.result,magnitude);
  near(v.fx,rx,.000500001);near(v.fy,ry,.000500001);near(v.result,magnitude,.000500001);
  near(test.c,magnitude,.005000001);
  if(magnitude===0)assert.equal(p.direction,null);
  else{
    const theta=Math.acos(Math.min(1,Math.max(-1,rx/magnitude)))*180/Math.PI;
    near(p.direction,theta,.00002);
    near(test.beta,theta+180,.05002);
  }
  const e=(test.beta-180)*Math.PI/180;
  near(p.dx,rx-test.c*Math.cos(e));near(p.dy,ry-test.c*Math.sin(e));
  assert(p.balanced&&p.error<=.06);
  count++;
}

// Restore mixed snapshots from both instruments without rewriting the originals.
const session=createPracticeSession(old),run=session.runs[0];
const restore=()=>parsePracticeSession(serializePracticeSession(session),practice);
const recordedAt='2026-12-17T00:00:00.000Z';
run.notes.prediction='3 N + 4 N';
run.state=old.apply(run.state,{type:'part',part:'meter'}).state;
assert.deepEqual(restore(),session);
let legacy=run.state;
for(const part of ['first','second'])legacy=old.apply(legacy,{type:'part',part}).state;
legacy=old.apply(legacy,{type:'read'}).state;
run.readings.push({state:legacy,values:old.measure(legacy),recordedAt});
assert.deepEqual(restore(),session);
const converted=normalize(legacy);
assert(practice.validate(converted));
assert.deepEqual(practice.measure(converted),old.measure(legacy));
assert.deepEqual(practice.measure(practice.afterRecord(legacy)),old.measure(legacy));
run.state=saved;
run.readings.push({state:saved,values:expected,recordedAt});
assert.deepEqual(restore(),session);
assert.equal(exportPracticeCSV(restore(),practice).split('\r\n').length,3);
run.readings[1].state={...saved,c:4};
assert.throws(restore,/Reading/);
console.log('PASS vector_sum v177:',count,'settings, assembly, residual, cancellation, repeat, v105 and v177 notebook.');
