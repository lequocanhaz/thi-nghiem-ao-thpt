import assert from 'node:assert/strict';
import {plan,current,cradleModel as lab,cradleSpec} from '../dist/l3/cradle-model.js';
import {newton_cradlePractice as old} from '../dist/l3/impact-lab-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const {length:L,diameter:D,mass:m,gravity:g}=cradleSpec;
assert.deepEqual(cradleSpec,{length:.18,diameter:.0223,mass:.0456,gravity:9.81});
function act(s,type,fields={}){
  const result=lab.apply(s,{type,...fields});
  assert.ok(lab.validate(result.state),JSON.stringify(result));
  return result.state;
}
function reject(s,type,fields={}){
  const result=lab.apply(s,{type,...fields});
  assert.equal(result.state,undefined);
  assert.ok(result.message[0]&&result.message[1]);
}
const raise=(s,side,count,angle)=>act(s,'raise',{side,count,angle});
const run=s=>act(act(s,'start'),'finish',{elapsedS:plan(s).duration});

let ready=lab.initial();
for(let i=0;i<8;i++){
  assert.equal(lab.measure(ready),null);
  reject(ready,'start');
  reject(ready,'fit',{index:(i+1)%8});
  reject(ready,'raise',{side:1,count:1,angle:30});
  ready=act(ready,'fit',{index:i});
}
assert.equal(ready.step,8);
reject(ready,'fit',{index:8});
reject(ready,'start');
const rest=plan(ready);
assert.ok(!rest.valid&&!rest.recordable&&rest.reason&&rest.reasonEn);
assert.deepEqual(rest.at(8),{angles:[0,0,0,0,0],velocities:[0,0,0,0,0],kinetic:0,potential:0,hits:0});
for(const patch of [{side:0},{side:-2},{count:0},{count:2.2},{count:6},{angle:60.1},{angle:-1},{angle:1.5},{angle:NaN}]){
  const input={side:1,count:1,angle:45,...patch};
  reject(ready,'raise',input);
  assert.ok(!lab.validate({...ready,...input}));
}

const two=raise(ready,-1,2,60),active=act(two,'start');
reject(active,'finish');
reject(active,'finish',{elapsedS:plan(active).tHit});
reject(active,'raise',{side:1,count:1,angle:30});
assert.deepEqual(act(active,'reset'),two);
assert.deepEqual(act(active,'clear'),lab.initial());
assert.equal(lab.measure(active),null);
const done=run(two),row=lab.measure(done);
assert.deepEqual(row,{input:2,output:2,speed:1.3288341,ballMass:.0456,momentum:.1211897,energy:.0805205,height:.09});
assert.ok(lab.canRecord(done));
const saved=lab.afterRecord(done);
assert.ok(lab.validate(saved)&&!lab.canRecord(saved));
const repeat=run(act(saved,'reset'));
assert.deepEqual(lab.measure(repeat),row);
assert.ok(lab.canRecord(repeat));
assert.deepEqual(act(saved,'defaults'),ready);
assert.equal(lab.measure(run(raise(saved,1,2,60))).momentum,-row.momentum);

// Independent time reference by midpoint quadrature of the pendulum's
// energy integral. Test the nonlinear differential equation between impacts.
function quarter(angle){
  const k=Math.sin(angle/2);
  let sum=0;
  const h=Math.PI/(2*128);
  for(let i=0;i<128;i++)sum+=h/Math.sqrt(1-(k*Math.sin((i+.5)*h))**2);
  return Math.sqrt(L/g)*sum;
}
let last=0,trials=0,poses=0;
for(let angle=1;angle<=60;angle++){
  const amplitude=angle*Math.PI/180,quarterTime=quarter(amplitude);
  assert.ok(quarterTime>last);
  last=quarterTime;
  for(const side of [-1,1])for(let count=1;count<=5;count++){
    const s=raise(ready,side,count,angle),p=plan(s);
    assert.ok(p.valid);
    assert.equal(p.recordable,count<5);
    near(p.tHit,quarterTime);
    near(p.duration,12*quarterTime);
    near(p.height,L*(1-Math.cos(amplitude)));
    near(p.speed,Math.sqrt(2*g*L*(1-Math.cos(amplitude))));
    near(p.momentum,-side*count*m*p.speed);
    near(p.energy,count*m*g*p.height);
    const end=run(s);
    assert.equal(lab.canRecord(end),count<5);
    if(count===5){
      assert.ok(p.reason&&p.reasonEn);
      assert.equal(lab.measure(end),null);
      assert.deepEqual(lab.afterRecord(end),end);
      assert.ok(!lab.validate({...end,recorded:true}));
    }else{
      const reading=lab.measure(end);
      assert.equal(reading.input,count);
      assert.equal(reading.output,count);
      near(reading.momentum,p.momentum,5.1e-8);
    }
    for(let j=0;j<=144;j++){
      const t=p.tHit*j/12,frame=p.at(t);
      assert.equal(frame.hits,Math.floor((j+12)/24));
      const {angles,velocities,kinetic,potential}=frame;
      assert.equal(angles.length,5);
      assert.equal(velocities.length,5);
      let measuredK=0,measuredU=0;
      for(let i=0;i<5;i++){
        const a=angles[i],v=velocities[i];
        measuredK+=.5*m*v*v;
        measuredU+=m*g*L*(1-Math.cos(a));
        if(i){
          const b=angles[i-1];
          const dx=D+L*(Math.sin(a)-Math.sin(b));
          const dy=L*(Math.cos(a)-Math.cos(b));
          assert.ok(dx>0&&Math.hypot(dx,dy)>=D-1e-12,'intersecting balls');
        }
        if(j%12===6){
          const h=1e-6,lo=p.at(t-h),hi=p.at(t+h);
          near(L*(hi.angles[i]-lo.angles[i])/(2*h),v,1e-7);
          near((hi.velocities[i]-lo.velocities[i])/(2*h),-g*Math.sin(a),1e-7);
        }
      }
      near(kinetic,measuredK);
      near(potential,measuredU);
      near(kinetic+potential,p.energy);
      poses++;
    }
    for(let n=1;n<=6;n++){
      const t=(2*n-1)*p.tHit,out=p.at(t),incoming=p.at(t-1e-7);
      assert.equal(incoming.hits,n-1);
      assert.equal(out.hits,n);
      near(out.potential,0);
      const sign=n%2?-side:side;
      for(let i=0;i<5;i++){
        const moving=sign>0?i>=5-count:i<count;
        near(out.velocities[i],moving?sign*p.speed:0);
        near(incoming.velocities[4-i],out.velocities[i]);
      }
      near(m*out.velocities.reduce((sum,v)=>sum+v,0),sign*count*m*p.speed);
    }
    const start=p.at(-1),finish=p.at(p.duration+1);
    assert.equal(start.hits,0);
    assert.equal(finish.hits,6);
    for(let i=0;i<5;i++){
      const raised=side<0?i<count:i>=5-count;
      near(start.angles[i],raised?side*amplitude:0);
      near(finish.angles[i],start.angles[i]);
      near(finish.velocities[i],0);
    }
    trials++;
  }
}

const original=old.initial();
for(const k of Object.keys(original.fitted))original.fitted[k]=true;
original.armed=true;
original.phase='latched';
const session=createPracticeSession(old),trial=session.runs[0];
const reading=(state,values)=>({recordedAt:'2026-12-17T00:00:00.000Z',state,values});
trial.state=original;
trial.notes.prediction='Hai bi bật lên.';
trial.readings.push(reading(original,old.measure(original)));
const restore=s=>parsePracticeSession(serializePracticeSession(s),lab);
assert.deepEqual(restore(session),session);
assert.deepEqual(current(original),lab.initial());
assert.deepEqual(act(original,'fit',{index:0}),{...lab.initial(),step:1});
trial.state=saved;
trial.readings.push(reading(saved,row));
assert.deepEqual(restore(session),session);
const csv=exportPracticeCSV(session,lab).split('\r\n');
assert.equal(csv.length,3);
assert.ok(csv[1].endsWith('"","",""')&&csv[2].endsWith('"60","-1","0.2283468"'));
for(const i of [0,1]){
  const altered=structuredClone(session);
  altered.runs[0].readings[i].values.output++;
  assert.throws(()=>restore(altered),/Reading/);
}
console.log('PASS newton_cradle v166 ·',trials,'trials,',poses,'poses, finite-angle timing, energy, impulse transfer, contacts, setup and legacy notebook');
