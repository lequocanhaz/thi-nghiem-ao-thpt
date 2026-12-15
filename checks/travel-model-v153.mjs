import assert from 'node:assert/strict';
import {model as lab,parts,labels,hints,initial,speed,times,displacement} from '../dist/l3/travel-model.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(s,type,value)=>lab.apply(s,{type,value}).state;
const take=s=>act(act(s,'start'),'finish');
const close=(actual,expected,tolerance=1e-11)=>assert(Math.abs(actual-expected)<tolerance,actual+' ≠ '+expected);
const blocked=s=>{
  assert.equal(lab.measure(s),null);
  assert(!lab.canRecord(s));
  assert.equal(lab.afterRecord(s),s);
};

assert.equal(lab.id,'wave');
assert.equal(lab.sessionKey,'quanh-practice-travel-v1');
assert.deepEqual(parts,['rail','driver','absorber','medium','cable','a','b']);
assert.deepEqual(lab.columns.map(c=>c.key),['distanceM','travelTimeS','speedMPerS','periodS','wavelengthM','frequencyHz','amplitudeMm','longitudinal']);
assert.deepEqual(lab.columns.map(c=>c.unit),['m','s','m/s','s','m','Hz','mm','']);
assert.deepEqual(lab.initial(),initial());
let ready=initial();
for(const [step,key] of parts.entries()){
  assert.equal(ready.step,step);
  assert(lab.validate(ready));
  blocked(ready);
  assert([...labels[key],...hints[key]].every(t=>t.trim()));
  for(const wrong of parts.filter(v=>v!==key)){
    assert.deepEqual(lab.apply(ready,{type:'part',key:wrong}),{message:hints[key]});
  }
  for(const type of ['start','stop','finish','a','setting'])assert.equal(act(ready,type,20),undefined);
  assert.deepEqual(act(ready,'mode','spring'),{...ready,mode:'spring'});
  assert.deepEqual(act(ready,'reset'),ready);
  assert.deepEqual(act(ready,'clear'),initial());
  ready=lab.apply(ready,{type:'part',key}).state;
}
assert.equal(ready.phase,'ready');
assert.equal(ready.step,7);
assert.equal(act(ready,'finish'),undefined);
assert.equal(lab.apply(ready,{type:'part',key:'b'}).state,undefined);
const running=act(ready,'start');
assert.equal(running.phase,'running');
blocked(ready);
blocked(running);
for(const [key,value] of Object.entries({mode:'spring',frequency:3.1,setting:0,a:10,b:290,amplitude:5,start:undefined})){
  assert.equal(act(running,key,value),undefined);
}
assert.deepEqual(lab.restoreState(running),ready);
assert.deepEqual(act(running,'stop'),ready);
assert.equal(act(act(running,'stop'),'finish'),undefined);
const captured=take(ready), recorded=lab.afterRecord(captured);
assert(lab.canRecord(captured));
assert(!lab.canRecord(recorded));
assert.equal(lab.afterRecord(recorded),recorded);
assert.equal(act(recorded,'a',50),recorded);
assert.deepEqual(take(recorded),captured);
assert.deepEqual(act(recorded,'clear'),initial());
assert.deepEqual(act(recorded,'reset'),ready);
const spring=act(recorded,'mode','spring');
assert.deepEqual(spring,{...ready,mode:'spring'});
assert.deepEqual(act(take(spring),'reset'),spring);
blocked(spring);
const row=lab.measure(captured);
assert.deepEqual(row,{distanceM:1.5,travelTimeS:.75,speedMPerS:2,periodS:.5,wavelengthM:1,frequencyHz:2,amplitudeMm:20,longitudinal:0});
assert.deepEqual(lab.measure(take(spring)),{...row,longitudinal:1});
// Half-unit ties must round upwards, including after subtraction of two
// timestamps and when multiplying a measured period by a non-integral speed.
assert.equal(lab.measure(take(act(ready,'frequency',3.2))).periodS,.313);
const tie=act(act(act(spring,'setting',1),'frequency',1.5),'b',71);
assert.equal(lab.measure(take(tie)).wavelengthM,1.001);

const bounds={a:[9,181,10.1],b:[69,291,289.9],frequency:[1.4,4.1,1.55],amplitude:[4,26,5.5],setting:[-1,3,.5],mode:['wire','Spring',0]};
for(const [type,bad] of Object.entries(bounds)){
  for(const value of [...bad,null,[],Infinity,NaN,'20']){
    assert.equal(act(recorded,type,value),undefined);
    assert(!lab.validate({...recorded,[type]:value}));
  }
}
for(const bad of [[],null,{...ready,extra:0},{...ready,step:8},{...ready,step:6},
  {...ready,phase:'setup'},{...ready,recorded:true},{...running,recorded:true},
  {...captured,phase:'wrong'},{...captured,recorded:1},{...initial(),setting:0}]){
  assert(!lab.validate(bad));
  assert.equal(act(bad,'start'),undefined);
  blocked(bad);
}

// Independent timing oracle in tenths of Hz and cm. Check every frequency,
// medium, setting and possible probe separation, varying absolute positions.
let cases=0, maxV=0, maxLambda=0;
for(const mode of ['string','spring'])for(const [setting,v] of [1,1.5,2].entries()){
  for(let tenths=15;tenths<=40;tenths++){
    const frequency=tenths/10,T=10/tenths,lambda=v*T;
    const s=act(act(act(ready,'mode',mode),'setting',setting),'frequency',frequency);
    close(speed(s),v);
    for(let d=20;d<=280;d++){
      const a=d%2?290-d:10,b=a+d;
      const trial=take(act(act(act(s,'b',290),'a',a),'b',b));
      const {firstA,firstB,secondB,end}=times(trial);
      close(firstA,a/(100*v)+T/4);
      close(firstB-firstA,d/(100*v));
      close(secondB-firstB,T);
      assert(end>secondB && end>3/v);
      const r=lab.measure(trial);
      const dtMs=Math.round(10*d/v), periodMs=Math.round(10000/tenths);
      assert.equal(r.frequencyHz,frequency);
      assert.equal(r.distanceM,d/100);
      assert.equal(r.travelTimeS,dtMs/1000);
      assert.equal(r.periodS,periodMs/1000);
      const observed=10*d/dtMs;
      close(r.speedMPerS,observed,.0005000001);
      close(r.wavelengthM,observed*periodMs/1000,.0005000001);
      maxV=Math.max(maxV,Math.abs(r.speedMPerS/v-1));
      maxLambda=Math.max(maxLambda,Math.abs(r.wavelengthM/lambda-1));
      cases++;
    }
    for(let amp=5;amp<=25;amp++){
      const trial=take(act(s,'amplitude',amp)),A=amp/1000;
      const {firstA,firstB,secondB,end}=times(trial);
      const u=(x,t)=>displacement(trial,x,t);
      assert.equal(lab.measure(trial).amplitudeMm,amp);
      close(u(.5,.49/v),0);
      close(u(.5,firstA),A);
      close(u(2,firstB),A);
      close(u(2,secondB),A);
      close(u(2,firstB+T/2),-A);
      close(u(.5,firstA+T/4),0);
      // One period spatially and one period temporally. In longitudinal mode
      // compare spacings of actual spring elements around compressed centres.
      const x=3-lambda/4;
      for(const at of [x-lambda,x]){
        if(mode==='string'){
          close(u(at,end),A);
          close(u(at-lambda/2,end),-A);
        }else{
          close(u(at,end),0);
          const gap=y=>.002+u(y+.001,end)-u(y-.001,end);
          assert(gap(at)>0 && gap(at)<.002 && gap(at-lambda/2)>.002);
          assert(2*Math.PI*A/lambda<1);
        }
      }
    }
  }
}
assert.equal(cases,40716);
assert(maxV<.003 && maxLambda<.006);

const session=createPracticeSession(lab),run=session.runs[0];
run.state=recorded;
run.notes.prediction='Khoảng cách tăng thì độ trễ tăng.';
for(const sample of [recorded,lab.afterRecord(take(spring))]){
  const values=lab.measure(sample);
  assert(lab.validateReading(sample,values));
  assert(!lab.validateReading(ready,values));
  assert(!lab.validateReading(sample,{...values,extra:0}));
  run.readings.push({state:sample,values,recordedAt:'2026-01-01T00:00:00.000Z'});
}
const restored=parsePracticeSession(serializePracticeSession(session),lab);
assert.deepEqual(restored,session);
const csv=exportPracticeCSV(restored,lab).split('\r\n');
assert(csv[1].endsWith('"50","200","0.16",""'));
assert(csv[2].endsWith('"50","200","","'+4/75+'"'));
for(const {key} of lab.columns){
  const tampered=structuredClone(session);
  tampered.runs[0].readings[0].values[key]+=.001;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(tampered),lab),/Reading/);
}
console.log('PASS v153 mechanical waves',cases,'timing cases, 3276 amplitude profiles. Max relative error from instrument rounding',
  'v '+(100*maxV).toFixed(3)+'%, λ '+(100*maxLambda).toFixed(3)+'%.');
