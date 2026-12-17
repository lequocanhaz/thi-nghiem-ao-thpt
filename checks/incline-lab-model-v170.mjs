import assert from 'node:assert/strict';
import {inclineModel as lab,current,plan} from '../dist/l3/incline-lab-model.js';
import {inclinePractice as legacy} from '../dist/l3/cart-track-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

function near(actual,expected,epsilon=1e-9){
  assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=epsilon,actual+' vs '+expected);
}
function apply(s,type,options={}){
  const r=lab.apply(s,{type,...options});
  assert.ok(lab.validate(r.state),JSON.stringify(r));
  return r.state;
}
function reject(s,type,options={}){
  const r=lab.apply(s,{type,...options});
  assert.equal(r.state,undefined);
  assert.ok(r.message[0]&&r.message[1]);
}
const set=(s,key,value)=>apply(s,'set',{key,value});
const run=s=>apply(apply(s,'start'),'finish',{elapsedS:plan(s).duration});
let rack=lab.initial();
assert.equal(lab.id,'incline');
assert.equal(lab.validate(null),false);
assert.equal(lab.validate({...rack,step:7}),false);
assert.equal(lab.validate({...rack,phase:'running'}),false);
assert.equal(lab.validate({...rack,recorded:true}),false);
for(let index=0;index<6;index++){
  reject(rack,'fit',{index:index+1});
  reject(rack,'start');
  reject(rack,'set',{key:'angle',value:30});
  assert.equal(lab.measure(rack),null);
  assert.equal(lab.canRecord(rack),false);
  rack=apply(rack,'fit',{index});
}
const ready={...lab.initial(),step:6};
assert.deepEqual(rack,ready);
for(const [key,value] of [['angle',46],['muS',-1],['muK',81],['massG',501],['massG',99],
  ['gateA',19],['gateB',96],['angle',2.5],['angle','30'],['massG',NaN],['step',0],['__proto__',0]]){
  reject(rack,'set',{key,value});
}
const running=apply(rack,'start');
reject(running,'finish',{elapsedS:plan(rack).passes[1]});
reject(running,'finish',{elapsedS:NaN});
reject(running,'set',{key:'massG',value:315});
assert.equal(lab.canRecord(running),false);
assert.deepEqual(apply(running,'reset'),ready);
const done=run(rack);
assert.ok(lab.canRecord(done));
const saved=lab.afterRecord(done);
assert.ok(lab.validate(saved));
assert.equal(lab.canRecord(saved),false);
assert.deepEqual(apply(saved,'clear'),lab.initial());
assert.deepEqual(apply(saved,'defaults'),rack);
assert.deepEqual(apply(saved,'reset'),rack);
assert.deepEqual(lab.measure(run(apply(saved,'reset'))),lab.measure(saved));
assert.equal(lab.measure(set(saved,'angle',40)),null);
assert.equal(lab.validate({...saved,phase:'running'}),false);
const first=lab.measure(done);
near(first.timeAS,.433);
near(first.timeBS,.841);
near(first.elapsedS,.408);
near(first.accelerationMs2,1/(.841**2-.433**2));
near(first.theoryMs2,1.9231652999688778);

for(const bad of [{muK:36},{gateA:71},{gateA:80},{gateA:95,gateB:20},{angle:0},{angle:19}]){
  const s={...rack,...bad},p=plan(s);
  assert.ok(lab.validate(s));
  assert.ok(!p.valid&&p.reason&&p.reasonEn);
  assert.deepEqual(p.passes,[]);
  for(const x of [p.elapsed,p.timeA,p.timeB,p.measuredAcceleration])assert.equal(x,null);
  assert.equal(p.duration,0);
  near(p.at(999).x,.12);
  near(p.at(999).v,0);
  assert.equal(lab.validate({...s,phase:'done'}),false);
  assert.equal(lab.measure(s),null);
  reject(s,'start');
}
assert.ok(plan(set(rack,'angle',20)).valid);
assert.ok(plan(set(rack,'gateA',70)).valid);
assert.ok(plan(set(rack,'muK',35)).valid);

// Check every selectable static threshold. Resolve weight geometrically and
// derive speeds from work rather than using the production kinematic solver.
let moving=0,staticCases=0,events=0;
for(let angle=0;angle<=45;angle++)for(let muS=0;muS<=80;muS++){
  for(const muK of new Set([0,Math.floor(muS/2),muS])){
    const index=angle+muS+muK;
    const massG=[100,250,500][index%3];
    const [gateA,gateB]=[[20,30],[30,80],[85,95]][(angle+2*muS)%3];
    const state={...rack,angle,massG,muS,muK,gateA,gateB};
    const p=plan(state),m=massG/1000,W=m*9.81;
    const slope=Math.tan(angle*Math.PI/180);
    const R=W/Math.hypot(1,slope),P=slope*R;
    near(p.normal,R);near(p.parallel,P);near(p.weight,W);
    near(Math.tan(p.critical*Math.PI/180),muS/100);
    if(slope<=muS/100){
      staticCases++;
      assert.ok(p.stuck&&!p.valid);
      near(p.friction,P);
      assert.ok(p.friction<=R*muS/100+1e-12);
      near(p.acceleration,0);
      near(p.at(1).kinetic,0);
      near(p.at(1).potential,P*.93);
      continue;
    }
    moving++;
    assert.ok(!p.stuck&&p.valid);
    const friction=R*muK/100;
    near(p.friction,friction);
    near(p.acceleration,(P-friction)/m);
    const timestamps=[];
    for(const [i,cm] of [gateA,gateB,105].entries()){
      const d=(cm-12)/100;
      const speed=Math.sqrt(2*(P-friction)*d/m);
      const predictedTime=2*d/speed;
      const t=i<2?p.passes[i]:p.duration,f=p.at(t);
      near(t,predictedTime,1e-7);
      near(f.x,cm/100);
      near(f.distance,d);
      near(f.v,speed);
      near(f.kinetic,.5*m*speed**2);
      near(f.potential,P*(.93-d));
      near(f.heat,friction*d);
      near(f.kinetic+f.potential+f.heat,P*.93);
      if(i<2){
        events++;
        timestamps.push(Math.round(predictedTime*1000)/1000);
        near((p.at(t+1e-6).x-p.at(t-1e-6).x)/2e-6,f.v,1e-8);
      }
    }
    const [tA,tB]=timestamps;
    near(p.timeA,tA);near(p.timeB,tB);near(p.elapsed,tB-tA);
    // Independent gate estimate: interval average speed divided by midpoint time.
    const averageSpeed=(gateB-gateA)/100/(tB-tA);
    near(p.measuredAcceleration,averageSpeed/((tB+tA)/2));
    near(p.at(-1).x,.12);near(p.at(2*p.duration).x,1.05);
    const other=plan({...state,massG:173});
    near(other.duration,p.duration);
    near(other.friction,p.friction*173/massG);
  }
}
const old={...legacy.initial(),cart:true,surface:true,first:1,second:2,phase:'sampled'};
assert.ok(legacy.validate(old));
const session=createPracticeSession(legacy),trial=session.runs[0];
const reading=(state,model=lab)=>({state,recordedAt:'2026-12-17T00:00:00.000Z',values:model.measure(state)});
trial.state=old;
trial.notes.prediction='Tăng góc làm vật bắt đầu trượt.';
trial.readings.push(reading(old,legacy));
const read=()=>parsePracticeSession(serializePracticeSession(session),lab);
assert.deepEqual(read(),session);
assert.deepEqual(current(old),lab.initial());
assert.deepEqual(apply(old,'fit',{index:0}),{...lab.initial(),step:1});
trial.state=saved;
trial.readings.push(reading(saved),reading(run(set(rack,'angle',45))));
assert.deepEqual(read(),session);
const csv=exportPracticeCSV(session,lab);
assert.equal(csv.split('\r\n').length,4);
assert.ok(!/undefined|null|NaN/.test(csv));
for(const [index,key] of ['massKg','accelerationMs2','timeAS'].entries()){
  const row=trial.readings[index].values,value=row[key];
  row[key]=value+.01;
  assert.throws(read,/Reading/);
  row[key]=value;
}
console.log('PASS incline v170 ·',moving,'sliding cases,',staticCases,'stuck cases,',events,
  'gate passages, force, work, timing, invalid settings, repeat and legacy notebook');
