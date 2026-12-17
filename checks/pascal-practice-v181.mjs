import assert from 'node:assert/strict';
import {practice,normalize,nextStep,observe} from '../dist/l3/pascal-practice.js';
import {practice as previous} from '../dist/l3/hydraulic-press-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession}
  from '../dist/l3/practice-session.js';

const actions=['input','output','hose','gauge','fill','valve'];
const flags=['input','output','hose','gauge','filled','open'];
function change(s,type,details={}){
  const result=practice.apply(Object.freeze(s),{type,...details});
  assert.ok(practice.validate(result.state),JSON.stringify({type,details,result}));
  return result.state;
}
function reject(s,type,details={}){
  const result=practice.apply(Object.freeze(s),{type,...details});
  assert.equal(result.state,undefined,type);
  assert.ok(result.message[0]&&result.message[1],type);
}
const move=(s,value)=>change(s,'stroke',{value});
const set=(s,key,value)=>change(s,'setting',{key,value});
const near=(x,y,tolerance=.000500001)=>assert.ok(Math.abs(x-y)<=tolerance,x+' ≠ '+y);

assert.equal(practice.id,'hydraulic_press');
assert.deepEqual(practice.columns,previous.columns);
const initial=practice.initial();
assert.deepEqual(initial,{v:181,input:false,output:false,hose:false,gauge:false,filled:false,
  open:false,sampled:false,small:80,large:120,force:400,stroke:0});
assert.equal(practice.measure(initial),null);
assert.equal(practice.canRecord(initial),false);

// Exactly one prefix per step is safe to resume on a newly assembled v181 bench.
for(let mask=0;mask<64;mask++){
  const flagsAtMask=Object.fromEntries(flags.map((key,i)=>[key,Boolean(mask&(1<<i))]));
  const state={...initial,...flagsAtMask};
  assert.equal(practice.validate(state),[0,1,3,7,15,31,63].includes(mask));
  assert.equal(practice.validate({...state,stroke:1,sampled:true}),mask===63);
}
const stages=[initial];
for(const [i,type] of actions.entries()){
  const s=stages[i];
  assert.equal(nextStep(s),type);
  reject(s,'read');
  reject(s,'stroke',{value:60});
  for(const other of actions.slice(i+1))reject(s,other);
  const next=change(s,type);
  assert.deepEqual(next,{...s,[flags[i]]:true});
  stages.push(next);
}
const ready=stages.at(-1);
assert.equal(nextStep(ready),null);
for(const [i,type] of actions.entries())assert.deepEqual(change(ready,type),stages[i]);
assert.deepEqual(change(ready,'clear'),initial);
assert.deepEqual(change(set(ready,'force',800),'clear'),{...initial,force:800});
assert.deepEqual(observe(ready),{inputForceN:0,outputForceN:0,pressureKPa:0,
  smallAreaCm2:4,largeAreaCm2:12,ratio:3,inputStrokeMm:0,outputStrokeMm:0});
assert.equal(observe(ready,7.5).outputStrokeMm,2.5);
assert.equal(observe(ready,7.5).pressureKPa,50);
assert.equal(ready.stroke,0);
reject(ready,'read');
const unloaded=set(ready,'force',0);
reject(unloaded,'stroke',{value:1});
reject(unloaded,'read');
assert.equal(practice.validate({...unloaded,stroke:1}),false);
for(const value of [-1,.5,91,NaN,Infinity,'10',null])reject(ready,'stroke',{value});
for(const [key,value] of [['small',1],['large',99],['small',201],['large',5001],['force',3001],
  ['force',-1],['force',Infinity],['force',2.1],['small','10'],['stroke',1],['constructor',1],[['small'],2]]){
  reject(ready,'setting',{key,value});
}
for(const s of [null,[],{},false,{...ready,v:180},{...ready,extra:0},{...ready,stroke:91},
  {...ready,hose:'on'},{...ready,sampled:true},{...ready,hose:false,stroke:50}]){
  assert.equal(practice.validate(s),false);
  assert.equal(practice.measure(s),null);
  assert.equal(practice.canRecord(s),false);
  assert.equal(practice.validateReading(s,{}),false);
  assert.equal(practice.apply(s,{type:'read'}).state,undefined);
}

// Standard exercise. Resetting the stroke releases the load and unlocks the settings.
const held=move(ready,60);
assert.equal(practice.measure(held),null);
assert.equal(practice.canRecord(held),false);
for(const type of [...actions,'clear','setting'])reject(held,type,{key:'force',value:1});
const first=change(held,'read');
const firstRow={inputForceN:20,outputForceN:60,pressureKPa:50,smallAreaCm2:4,largeAreaCm2:12,
  ratio:3,inputStrokeMm:60,outputStrokeMm:20};
assert.equal(practice.canRecord(first),true);
assert.deepEqual(practice.measure(first),firstRow);
assert.deepEqual(practice.measure(change(first,'read')),firstRow);
assert.deepEqual(practice.measure(move(first,60)),firstRow);
assert.equal(practice.measure(move(first,59)),null);
assert.deepEqual(move(first,0),ready);
const second=change(move(set(move(first,0),'large',240),60),'read');
assert.deepEqual(practice.measure(second),{...firstRow,outputForceN:120,largeAreaCm2:24,ratio:6,outputStrokeMm:10});
assert.deepEqual(observe(second,0),{...observe(ready),largeAreaCm2:24,ratio:6});

// Independent SI calculation including the equal-area limit, maximum gain
// and conservation of work/volume to the notebook's 0.001-unit resolution.
let cases=0;
for(const small of [2,3,20,53,80,127,200]){
  for(const large of [100,120,235,240,987,1997,5000]){
    for(const force of [1,12,199,400,703,2999,3000]){
      const s=set(set(set(ready,'small',small),'large',large),'force',force);
      const a1=small*5e-6,a2=large*1e-5,f1=force*.05,p=f1/a1;
      for(const mm of [1,2,13,30,45,60,89,90]){
        const sample=change(move(s,mm),'read');
        const row=practice.measure(sample);
        assert.ok(practice.validateReading(sample,row));
        near(row.inputForceN,f1);
        near(row.smallAreaCm2,a1*1e4);
        near(row.largeAreaCm2,a2*1e4);
        near(row.pressureKPa,p/1000);
        near(row.outputForceN,p*a2);
        near(row.ratio,a2/a1);
        assert.equal(row.inputStrokeMm,mm);
        near(row.outputStrokeMm,a1*mm/a2);
        const x1=mm/1000,x2=row.outputStrokeMm/1000;
        near(a1*x1,a2*x2,a2*5e-7+1e-15);
        near(f1*x1,row.outputForceN*x2,(p*a2)*5e-7+.0005*x2+1e-12);
        cases++;
      }
    }
  }
}

// All v100 assembly orders and stored readings are accepted without altering
// snapshots. A disconnected setup is resumed at the last safe step.
for(let mask=0;mask<32;mask++){
  const legacy=previous.initial();
  ['input','output','gauge','filled','open'].forEach((key,i)=>legacy[key]=Boolean(mask&(1<<i)));
  for(const stroke of [0,1,90])for(const force of [0,400])for(const sampled of [false,true]){
    const raw={...legacy,stroke,force,sampled};
    assert.equal(practice.validate(raw),previous.validate(raw));
    if(!previous.validate(raw))continue;
    const copy=structuredClone(raw);
    let s=normalize(Object.freeze(raw));
    assert.ok(practice.validate(s));
    assert.deepEqual(practice.measure(raw),previous.measure(raw));
    assert.deepEqual(raw,copy);
    if(s.stroke)s=move(raw,0);
    for(const key of actions)if(nextStep(s)===key)s=change(s,key);
    assert.equal(nextStep(s),null);
    assert.ok(practice.canRecord(change(move(set(s,'force',400),60),'read')));
  }
}
const legacy={...previous.initial(),input:true,output:true,filled:true,gauge:true,open:true,stroke:45,sampled:true};
const session=createPracticeSession(practice),run=session.runs[0];
run.state=second;
run.notes.prediction='Khi tăng tiết diện, lực nâng tăng.';
const restore=()=>parsePracticeSession(serializePracticeSession(session),practice);
for(const state of [legacy,{...legacy,force:0},first,second,second]){
  const values=state.v?practice.measure(state):previous.measure(state);
  run.readings.push({state,values,recordedAt:'2026-12-17T00:00:00.000Z'});
}
assert.deepEqual(restore(),session);
assert.equal(exportPracticeCSV(restore(),practice).split('\r\n').length,6);
for(const row of run.readings){
  const original=row.values;
  for(const {key} of practice.columns){
    row.values={...original,[key]:original[key]+.001};
    assert.throws(restore,/Reading/);
  }
  row.values=original;
}
assert.deepEqual(restore(),session);
console.log('PASS hydraulic_press v181:',cases,'SI cases, assembly, return stroke, limits, repeat, v100 snapshots and notebook.');
