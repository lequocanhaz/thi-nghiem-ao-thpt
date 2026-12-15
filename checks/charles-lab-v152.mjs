import assert from 'node:assert/strict';
import {model as lab,parts,labels,hints,read,idealTicks,minTicks,maxTicks} from '../dist/l3/charles-model.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(s,type,options)=>lab.apply(s,{type,...options}).state;
const heat=(s,value,fraction)=>act(s,'bath',{value,fraction});
const turn=(s,value,fraction)=>act(s,'ticks',{value,fraction});
const settle=s=>act(s,'settle');
const sealed=(s,t)=>settle(heat(s,t));
const atTarget=(s,t)=>turn(sealed(s,t),idealTicks({bath:t}));
const blocked=s=>{
  assert.equal(lab.measure(s),null);
  assert.equal(lab.canRecord(s),false);
  assert.equal(lab.afterRecord(s),s);
};

assert.equal(lab.id,'isobaric');
assert.equal(lab.sessionKey,'quanh-practice-charles-lab-v1');
assert.deepEqual(parts,['base','bath','cylinder','piston','meter','hose','probe','water','valve']);
assert.deepEqual([minTicks,maxTicks],[-96,224]);
assert.deepEqual(lab.columns.map(c=>c.key),
  ['kelvin','volumeMl','pressureKPa','tempC','ratio','cylinderMl','ticks']);
assert.deepEqual(lab.columns.map(c=>c.unit),['K','mL','kPa','°C','mL/K','mL','1/16 rev']);
const initial=lab.initial();
let ready=initial;
for(const [step,key] of parts.entries()){
  assert.deepEqual(ready,{step,bath:27,ticks:0,delta:0,recorded:false});
  assert(lab.validate(ready));
  assert([...labels[key],...hints[key]].every(t=>t.trim()));
  blocked(ready);
  for(const wrong of parts.filter(k=>k!==key)){
    const result=lab.apply(ready,{type:'part',key:wrong});
    assert.equal(result.state,undefined);
    assert.deepEqual(result.message,hints[key]);
  }
  assert.equal(heat(ready,60),undefined);
  assert.equal(turn(ready,1),undefined);
  assert.equal(settle(ready),undefined);
  assert.deepEqual(act(ready,'reset'),ready);
  assert.deepEqual(act(ready,'clear'),initial);
  ready=act(ready,'part',{key});
}
assert.equal(ready.step,9);
assert.equal(act(ready,'part',{key:'valve'}),undefined);
assert.deepEqual(lab.measure(ready),
  {kelvin:300.15,volumeMl:43,pressureKPa:100,tempC:27,ratio:43/300.15,cylinderMl:40,ticks:0});
assert.equal(read(turn(ready,16)).cylinder,40.825);
assert.equal(read(turn(ready,-16)).cylinder,39.175);
assert(lab.canRecord(ready));
const recorded=lab.afterRecord(ready);
assert(!lab.canRecord(recorded));
assert.equal(heat(recorded,27),recorded);
assert.equal(turn(recorded,0),recorded);
assert.equal(settle(recorded),recorded);
assert.deepEqual(act(heat(recorded,90),'reset'),ready);
assert.deepEqual(act(turn(recorded,224),'clear'),initial);

for(const v of [0.5,'27',-1,96,Infinity,null,NaN]){
  assert.equal(heat(ready,v),undefined);
  assert(!lab.validate({...ready,bath:v}));
}
for(const v of [-97,225,1.5,'12',-Infinity,NaN,null]){
  assert.equal(turn(ready,v),undefined);
  assert(!lab.validate({...ready,ticks:v}));
}
for(const f of [NaN,null,'1',-1,1.01,Infinity]){
  assert.equal(heat(ready,41,f),undefined);
  assert.equal(turn(ready,16,f),undefined);
}
for(const bad of [
  null,[],{...ready,extra:0},{...ready,ticks:undefined},{...ready,bath:null},
  {...initial,ticks:1},{...initial,bath:25},{...initial,delta:.5},{...initial,recorded:true},
  {...ready,step:-1},{...ready,step:10},{...ready,step:2.5},{...ready,delta:NaN},
  {...ready,delta:68.01},{...ready,delta:-27.01},{...ready,recorded:1},
  {...recorded,ticks:10},{...recorded,delta:1e-7}
]){
  assert(!lab.validate(bad));
  blocked(bad);
  assert.equal(act(bad,'ticks',{value:0}),undefined);
}

// Independent ideal-gas oracle in SI units. Check all 96 bath settings
// against the full spindle travel, including states that would pass a
// tolerance check performed incorrectly on the rounded gauge pressure.
const R=8.314462618, n=1e5*(40e-6+3e-6)/(R*300.15);
let count=0,admitted=0,borderline=0,maxError=0,minP=Infinity,maxP=0;
for(let bath=0;bath<=95;bath++){
  const targetK=bath+273.15;
  const exactTarget=n*R*targetK/1e5;
  const ticks=idealTicks({bath});
  assert.equal(ticks,Math.round((exactTarget-43e-6)/.825e-6*16)||0);
  const bathState=sealed(ready,bath);
  const balanced=turn(bathState,ticks);
  assert(lab.canRecord(balanced));
  const reading=lab.measure(balanced);
  assert(Math.abs(reading.volumeMl-exactTarget*1e6)<=.825/32+.000501);
  assert.equal(reading.tempC,bath);
  assert.equal(reading.kelvin,targetK);
  assert.equal(reading.ticks,ticks);
  assert.equal(reading.ratio,reading.volumeMl/reading.kelvin);
  assert.deepEqual(lab.measure(atTarget(atTarget(lab.afterRecord(balanced),bath===95?0:95),bath)),reading);
  const transient=turn(heat(ready,bath),ticks);
  if(bath!==27)blocked(transient);
  assert.deepEqual(read(transient,0),read(balanced));
  for(let pos=-96;pos<=224;pos++){
    const s=turn(bathState,pos);
    assert(lab.validate(s));
    const V=(40000+pos*825/16+3000)*1e-9;
    const expected=n*R*targetK/V/1000;
    const result=read(s);
    const allowed=Math.abs(expected-100)<=.1;
    assert.equal(result.balanced,allowed);
    assert.equal(lab.canRecord(s),allowed);
    assert.equal(result.pressure,Math.round(expected*100)/100);
    assert(Math.abs(result.cylinder+3-result.volume)<1e-12);
    assert(Math.abs(result.volume-V*1e6)<=.00050001);
    assert(result.pressure>0&&result.pressure<=250);
    minP=Math.min(minP,result.pressure);
    maxP=Math.max(maxP,result.pressure);
    if(allowed){
      const r=lab.measure(s);
      assert.equal(result.volume,r.volumeMl);
      assert.equal(result.pressure,r.pressureKPa);
      maxError=Math.max(maxError,Math.abs(r.ratio/(43/300.15)-1));
      admitted++;
    }else{
      blocked(s);
      if(Math.abs(result.pressure-100)<=.1)borderline++;
    }
    count++;
  }
}
assert.equal(count,30816);
assert(borderline>0);
assert(maxError<=.00102);

// An instantaneous pressure match during heat exchange cannot be recorded.
const heating=heat(ready,95);
assert(read(heating).balanced);
blocked(heating);
for(const f of [1,.75,.5,.25,0]){
  const obs=read(heating,f);
  const gasK=300.15+68*(1-f);
  assert(Math.abs(obs.kelvin-gasK)<1e-9);
  assert(Math.abs(obs.pressure-n*R*gasK/43e-6/1000)<.005001);
  assert.deepEqual(read(heat(heating,0,f)),obs);
  assert.deepEqual(read(turn(heating,80,f)),read(turn(heating,80),f));
}
const cold=heat(settle(heating),0);
assert.equal(read(cold).temp,95);
assert.equal(read(cold,.5).temp,47.5);
assert.equal(read(cold,0).temp,0);
assert(read(settle(cold)).pressure<100);
blocked(settle(cold));
assert(lab.canRecord(turn(settle(cold),-75)));
let changing=ready;
for(let j=1;j<=1000;j++){
  changing=heat(changing,(j*13)%96,(j%17)/16);
  changing=turn(changing,(j*23)%321-96,(j%11)/10);
  assert(lab.validate(changing));
  if(j%23===0)changing=settle(changing);
}

const session=createPracticeSession(lab),run=session.runs[0];
run.notes.prediction='Khí nở khi nhiệt độ tăng ở cùng áp suất.';
run.notes.conclusion='Thể tích tỉ lệ thuận với nhiệt độ tuyệt đối.';
for(const target of [27,0,40,60,95,27]){
  const recorded=lab.afterRecord(atTarget(run.state.step?run.state:ready,target));
  run.readings.push({state:recorded,values:lab.measure(recorded),recordedAt:'2026-12-16T00:00:00.000Z'});
  run.state=recorded;
}
const saved=serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(saved,lab),session);
const csv=exportPracticeCSV(session,lab);
assert.match(csv,/kelvin \(K\).*volumeMl \(mL\).*pressureKPa \(kPa\)/);
assert.match(csv,/"300.15","43","100","27"/);
assert.equal(csv.split('\r\n').length,7);
for(const mutate of [
  ...lab.columns.map(({key})=>row=>row.values[key]+=1),
  row=>row.values.extra=0,row=>row.state=turn(ready,1),row=>row.state=heating,
  row=>row.state=initial,row=>row.state={...recorded,delta:1}
]){
  const bad=structuredClone(session);
  mutate(bad.runs[0].readings[0]);
  assert.throws(()=>parsePracticeSession(serializePracticeSession(bad),lab),/Reading/);
}
console.log('PASS v152 Charles · assembly, pressure tolerance, thermal transients, repeats, CSV and sessions',
  {count,admitted,borderline,pressureKPa:[minP,maxP],maxRatioErrorPercent:Number((100*maxError).toFixed(4))});
