import assert from 'node:assert/strict';
import {model as lab,parts,hints,labels,read} from '../dist/l3/boyle-model.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(s,type,options={})=>lab.apply(s,{type,...options}).state;
const volume=(s,value,fraction=1)=>act(s,'volume',{value,fraction});
const sealedAt=(s,v)=>act(volume(act(s,'valve'),v),'valve');
const settle=s=>act(s,'settle');
const denied=s=>{
  assert.equal(lab.measure(s),null);
  assert.equal(lab.canRecord(s),false);
  assert.equal(lab.afterRecord(s),s);
};
const initial=lab.initial();
assert.equal(lab.id,'boyle');
assert.equal(lab.sessionKey,'quanh-practice-boyle-lab-v1');
assert.deepEqual(parts,['base','cylinder','piston','gauge','tube','probe','valve']);
assert.deepEqual(lab.columns.map(c=>c.key),
  ['inverseVolume','pressureKPa','volumeMl','product','tempC','referenceMl']);
assert.deepEqual(lab.columns.map(c=>c.unit),['mL⁻¹','kPa','mL','kPa·mL','°C','mL']);
let ready=initial;
for(const [i,key] of parts.entries()){
  assert.equal(ready.step,i);
  assert(lab.validate(ready));
  assert([...labels[key],...hints[key]].every(t=>t.trim()));
  denied(ready);
  for(const wrong of parts.filter(k=>k!==key)){
    const result=lab.apply(ready,{type:'part',key:wrong});
    assert.equal(result.state,undefined);
    assert.deepEqual(result.message,hints[key]);
  }
  if(i<6){
    assert.equal(volume(ready,42),undefined);
    assert.equal(act(ready,'valve'),undefined);
  }else{
    const open=volume(ready,42);
    denied(open);
    assert.equal(read(open).pressure,100);
    assert.equal(lab.measure(act(open,'valve')).referenceMl,42);
    assert.equal(lab.measure(act(open,'part',{key})).referenceMl,42);
  }
  ready=act(ready,'part',{key});
}
assert.equal(lab.validate(ready),true);
assert.equal(act(ready,'part',{key:'valve'}),undefined);
assert.equal(lab.measure(ready).pressureKPa,100);
assert.equal(lab.measure(ready).product,6000);
assert.equal(act(ready,'clear').step,0);
assert.deepEqual(act(sealedAt(ready,33),'reset'),ready);
assert.ok(lab.canRecord(ready));
const recorded=lab.afterRecord(ready);
assert.equal(lab.canRecord(recorded),false);
assert.deepEqual(volume(recorded,60),recorded);
assert.deepEqual(settle(recorded),recorded);
assert.equal(lab.measure(settle(volume(recorded,30))).pressureKPa,200);
const open=act(volume(ready,20),'valve');
assert.equal(open.reference,20);
assert.equal(read(open).temp,27);
assert.equal(read(open).pressure,100);
denied(open);
assert.equal(settle(open),undefined);
const second=act(volume(open,40),'valve');
assert.equal(lab.measure(second).referenceMl,40);
assert.equal(lab.measure(settle(volume(second,20))).pressureKPa,200);
assert.equal(lab.measure(settle(volume(second,20))).product,4000);
for(const bad of [0,19,66,27.1,-Infinity,NaN,'30',null]){
  assert.equal(volume(ready,bad),undefined);
  assert.equal(lab.validate({...ready,volume:bad}),false);
}
for(const bad of [-1,2,null,NaN,'1'])assert.equal(volume(ready,55,bad),undefined);
for(const bad of [
  null,[],{...initial,delta:1},{...initial,volume:50,reference:50},{...initial,sealed:true},
  {...initial,recorded:true},{...ready,step:8},{...ready,reference:66},{...ready,volume:65,delta:1},
  {...ready,volume:20,delta:-1},{...ready,delta:Infinity},{...ready,extra:true},
  {...ready,delta:.07,recorded:true},{...ready,sealed:false,volume:49},{...ready,sealed:1}
]){
  assert.equal(lab.validate(bad),false);
  denied(bad);
}

// Independent equilibrium pressure from an ideal-gas charge in SI units.
// Quantize after calculating pressure. The product is obtained from the
// instrument digits, so its tolerance grows with the current volume.
const R=8.314462618,T=300.15;
let pairs=0,low=Infinity,high=0,maxDeviation=0;
for(let v0=20;v0<=65;v0++){
  const sample=sealedAt(ready,v0);
  const moles=100000*(v0*1e-6)/(R*T);
  for(let v=20;v<=65;v++){
    const transient=volume(sample,v);
    assert(lab.validate(transient));
    const expectedK=T*Math.exp(.12*Math.log(v0/v));
    if(v!==v0)denied(transient);
    for(const fraction of [1,.65,.1,0]){
      const obs=read(transient,fraction);
      const temp=T+(expectedK-T)*fraction;
      const pressure=moles*R*temp/(v*1e-6)/1000;
      assert.ok(Math.abs(obs.pressure-pressure)<=.05000001);
      assert.ok(Math.abs(obs.temp-(temp-273.15))<=.05000001);
      assert.equal(obs.volume,v);
      assert.equal(obs.inverse,1/v);
      assert.ok(obs.pressure>0&&obs.pressure<=400);
      assert.ok(obs.temp>=-50&&obs.temp<=110);
      high=Math.max(high,obs.pressure);
      low=Math.min(low,obs.pressure);
    }
    const equilibrated=settle(transient);
    assert(lab.canRecord(equilibrated));
    const result=lab.measure(equilibrated);
    assert.deepEqual(read(equilibrated),read(transient,0));
    assert.equal(result.pressureKPa,Math.round(1000*v0/v)/10);
    assert.equal(result.referenceMl,v0);
    assert.equal(result.tempC,27);
    assert.equal(result.volumeMl,v);
    assert.equal(result.inverseVolume,1/v);
    assert.equal(result.product,Math.round(result.pressureKPa*v*10)/10);
    assert.ok(Math.abs(result.product-100*v0)<=.05*v+1e-8);
    maxDeviation=Math.max(maxDeviation,Math.abs(result.product-100*v0)/(100*v0));
    const repeat=settle(volume(settle(volume(equilibrated,v===65?20:65)),v));
    assert.deepEqual(lab.measure(repeat),result);
    pairs++;
  }
}
assert.equal(pairs,2116);
const rapid=volume(volume(ready,40),30);
assert.deepEqual(read(rapid),read(volume(ready,30)));
const partial=volume(volume(ready,40),30,.5);
assert.ok(read(partial).pressure<read(rapid).pressure);
assert.ok(read(partial).pressure>read(volume(settle(volume(ready,40)),30)).pressure);
assert.deepEqual(lab.measure(settle(partial)),lab.measure(settle(rapid)));

// Test long sequences of reversals, intermediate relaxation and new samples.
let s=ready;
for(let i=1;i<=5000;i++){
  s=volume(s,20+((i*29)%46),(i%13)/12);
  if(i%67===0)s=act(act(s,'valve'),'valve');
  if(i%17===0)s=settle(s);
  assert(lab.validate(s));
  assert(read(s).pressure<=400);
}

const session=createPracticeSession(lab),run=session.runs[0];
run.notes.prediction='Áp suất tăng khi thể tích giảm.';
for(const v of [60,50,40,30,20,65,30]){
  const state=lab.afterRecord(settle(volume(ready,v)));
  run.readings.push({state,values:lab.measure(state),recordedAt:'2026-12-16T00:00:00.000Z'});
  run.state=state;
}
const serialized=serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(serialized,lab),session);
const csv=exportPracticeCSV(session,lab);
assert.match(csv,/inverseVolume \(mL⁻¹\)/);
assert.match(csv,/"200","30","6000","27","60"/);
assert.equal(csv.split('\r\n').length,8);
for(const mutate of [
  row=>row.values.pressureKPa+=1, row=>row.values.product+=1,
  row=>row.values.referenceMl=40, row=>row.values.tempC=0,
  row=>row.values.inverseVolume=1/20, row=>row.values.extra=0,
  row=>row.state=volume(ready,30), row=>row.state=act(ready,'valve')
]){
  const bad=structuredClone(session);
  mutate(bad.runs[0].readings[0]);
  assert.throws(()=>parsePracticeSession(serializePracticeSession(bad),lab),/Reading/);
}
console.log('PASS v151 Boyle · assembly, open/closed valve, transient and equilibrium, repeated readings, CSV and session validation',
  {pairs,pressureKPa:[low,high],maxProductErrorPercent:Number((maxDeviation*100).toFixed(4))});
