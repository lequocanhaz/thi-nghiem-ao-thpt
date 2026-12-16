import assert from 'node:assert/strict';
import {plan,current,pendulumModel as lab} from '../dist/l3/pendulum-lab-model.js';
import {practice as old} from '../dist/l3/pendulum-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const g=9.81,rad=Math.PI/180;
const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<tol,`${x} vs ${y}`);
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
const set=(s,key,value)=>act(s,'set',{key,value});
const pose=(s,a1,a2=0)=>act(s,'pose',{a1,a2});
const run=s=>act(act(s,'start'),'finish',{elapsedS:plan(s).duration});
const change=(s,mode)=>act(s,'mode',{mode});
function assemble(s){
  for(let i=s.step;i<5;i++){
    reject(s,'start');
    reject(s,'fit',{index:(i+1)%5});
    reject(s,'pose',{a1:40,a2:0});
    assert.equal(lab.measure(s),null);
    s=act(s,'fit',{index:i});
  }
  return s;
}

const one=assemble(lab.initial()),partial=change(one,'double'),two=assemble(partial);
assert.equal(change(lab.initial(),'double').step,0);
assert.equal(change(act(lab.initial(),'fit',{index:0}),'double').step,1);
assert.equal(partial.step,2);
assert.equal(two.L1,45);
assert.equal(two.L2,40);
assert.equal(change(two,'single').step,2);
assert.equal(change(two,'single').L1,80);
for(const setup of [one,two]){
  assert.equal(plan(setup).valid,false);
  assert.equal(lab.measure(setup),null);
  reject(setup,'start');
  reject(setup,'fit',{index:5});
  reject(setup,'set',{key:'m1',value:49});
  reject(setup,'set',{key:'step',value:3});
  reject(setup,'set',{key:'__proto__',value:3});
  reject(setup,'pose',{a1:2.1,a2:0});
  const released=pose(setup,50);
  const active=act(released,'start');
  assert.equal(lab.measure(active),null);
  reject(active,'finish');
  reject(active,'finish',{elapsedS:plan(active).duration-.01});
  reject(active,'set',{key:'L1',value:40});
  assert.deepEqual(act(active,'reset'),released);
  assert.deepEqual(act(released,'defaults'),setup);
  assert.deepEqual(act(active,'clear'),change(lab.initial(),setup.mode));
  const trial=run(released),recorded=lab.afterRecord(trial);
  assert.ok(lab.canRecord(trial)&&!lab.canRecord(recorded));
  assert.ok(lab.validateReading(recorded,lab.measure(trial)));
  const next=run(act(recorded,'reset'));
  assert.ok(lab.canRecord(next));
  assert.deepEqual(lab.measure(next),lab.measure(trial));
}
for(const [key,value] of [['gate',26],['a1',-81],['L1',29],['L2',45],['a2',15]])
  reject(one,'set',{key,value});
for(const [key,value] of [['gate',10],['L1',51],['L2',19],['m2',301],['a1',180],['a2',-180]])
  reject(two,'set',{key,value});

for(const angle of [-20,20])for(const gate of [-25,-20,20,25]){
  const miss=set(pose(one,angle),'gate',gate);
  const model=plan(miss);
  assert.ok(!model.valid&&model.reason&&model.reasonEn);
  assert.equal(model.passes.length,0);
  near(model.at(0).a1,angle*rad);
  reject(miss,'start');
  assert.ok(!lab.validate({...miss,phase:'done'}));
}

// Reference period by independent quadrature of the energy integral.
function exactPeriod(l,angle){
  const k=Math.sin(angle/2),dx=Math.PI/256;
  let sum=0;
  for(let i=0;i<128;i++)sum+=dx/Math.sqrt(1-(k*Math.sin((i+.5)*dx))**2);
  return 4*Math.sqrt(l/g)*sum;
}
let trials=0;
for(const L1 of [30,56,80,100])for(const m1 of [50,300])
for(const a1 of [-80,-26,-17,-1,1,17,26,80])for(const gate of [-25,-15,0,15,25]){
  if(Math.abs(gate)>=Math.abs(a1))continue;
  const s={...one,L1,m1,a1,gate},p=plan(s);
  assert.ok(p.valid);
  const l=L1/100;
  near(p.period,exactPeriod(l,a1*rad));
  assert.ok(p.period>2*Math.PI*Math.sqrt(l/g));
  assert.equal(p.passes.length,3);
  assert.equal(p.duration,p.passes[2]);
  const initial=plan(s,true).at(0),energy=m1/1000*g*l*(1-Math.cos(a1*rad));
  near(initial.a1,p.at(0).a1);
  near(initial.v1,0);
  near(initial.potential,energy);
  for(const [i,t] of p.passes.entries()){
    const point=p.at(t);
    near(point.a1,gate*rad);
    near(point.kinetic+point.potential,energy);
    near(point.v1,Math.sqrt(2*g*l*(Math.cos(gate*rad)-Math.cos(a1*rad))));
    assert.ok((p.at(t+1e-6).a1-p.at(t-1e-6).a1)*a1<0);
    near(t-p.passes[0],i*p.period);
  }
  const row=lab.measure(run(s));
  near(row.periodS,p.measuredPeriod);
  near(row.periodS,p.period,.000501);
  near(row.periodSquaredS2,row.periodS**2);
  near(row.durationS,2*row.periodS);
  assert.equal(row.speed2Max,null);
  assert.equal(row.energyDrift,null);
  trials++;
}

// Check both angular accelerations against the explicitly eliminated
// double-pendulum equations, independent of the simulation matrix solve.
function acceleration(s,b){
  const l=s.L1/100,h=s.L2/100,m=s.m1/1000,n=s.m2/1000;
  const a=s.a1*rad,d=s.a2*rad;
  const denom=2*m+n-n*Math.cos(2*a-2*d);
  if(b===1)return -g*((2*m+n)*Math.sin(a)+n*Math.sin(a-2*d))/(l*denom);
  return 2*Math.sin(a-d)*g*(m+n)*Math.cos(a)/(h*denom);
}

let drift=0,doubles=0;
for(const patch of [
  {a1:20,a2:0},{a1:0,a2:-30},{a1:10,a2:10},{a1:135,a2:60},
  {L1:20,L2:20,m1:50,m2:300,a1:-155,a2:155},
  {L1:50,L2:50,m1:50,m2:300,a1:179,a2:-179},
  {L1:50,L2:20,m1:300,m2:50,a1:155,a2:155},
  {L1:20,L2:50,m1:50,m2:300,a1:130,a2:-130}
]){
  const s={...two,...patch};
  const first=plan(s,true).at(0),p=plan(s);
  assert.ok(p.valid);
  assert.equal(p.duration,10);
  assert.equal(p.period,null);
  assert.deepEqual(p.passes,[]);
  assert.deepEqual(first,p.at(0));
  near(first.a1,s.a1*rad);
  near(first.a2,s.a2*rad);
  const delta=.00001;
  for(const b of [1,2]){
    const k='a'+b;
    near(2*(p.at(delta)[k]-first[k])/(delta*delta),acceleration(s,b),.00002);
  }
  let peak=0,sampledDrift=0;
  for(let j=0;j<=10000;j++){
    const t=j/1000,f=p.at(t);
    peak=Math.max(peak,f.v2);
    near(Math.hypot(f.x1,f.y1),s.L1/100);
    near(Math.hypot(f.x2-f.x1,f.y2-f.y1),s.L2/100);
    near(f.kinetic,(s.m1*f.v1**2+s.m2*f.v2**2)/2000);
    const U=g*(s.m1*(s.L1/100+f.y1)+s.m2*((s.L1+s.L2)/100+f.y2))/1000;
    near(f.potential,U);
    sampledDrift=Math.max(sampledDrift,Math.abs(f.kinetic+U-first.potential));
    near(f.kinetic+f.potential,first.potential,5e-5);
    if(j>0&&j<10000&&j%233===0){
      const h=1e-7,lo=p.at(t-h),hi=p.at(t+h);
      near(f.v2,Math.hypot(hi.x2-lo.x2,hi.y2-lo.y2)/(2*h),2e-6);
    }
  }
  drift=Math.max(drift,p.energyDrift);
  assert.ok(sampledDrift<=p.energyDrift+1e-12);
  assert.ok(p.energyDrift<5e-5);
  assert.ok(p.speed2Max>=peak-1e-8&&p.speed2Max-peak<.005);
  const row=lab.measure(run(s));
  assert.equal(row.durationS,10);
  assert.equal(row.periodS,null);
  assert.equal(row.periodSquaredS2,null);
  assert.equal(row.gateDeg,null);
  near(row.speed2Max,p.speed2Max,.000051);
  doubles++;
}

const original={lengthCm:150,massG:750,angleDeg:-12,gateDeg:5,phase:'measured'};
const session=createPracticeSession(old),trial=session.runs[0];
const reading=(state,values)=>({recordedAt:'2026-12-17T00:00:00.000Z',state,values});
trial.state=original;
trial.notes.conclusion='Đo hai chu kì.';
trial.readings.push(reading(original,old.measure(original)));
const restore=s=>parsePracticeSession(serializePracticeSession(s),lab);
assert.deepEqual(restore(session),session);
assert.deepEqual(current(original),lab.initial());
for(const s of [pose(one,-35),pose(two,-45,70)]){
  trial.state=lab.afterRecord(run(s));
  trial.readings.push(reading(trial.state,lab.measure(trial.state)));
}
assert.deepEqual(restore(session),session);
const csv=exportPracticeCSV(session,lab).split('\r\n');
assert.equal(csv.length,4);
assert.ok(!/null|undefined|NaN/.test(csv.join('')));
for(const [i,k] of ['periodS','durationS','speed2Max'].entries()){
  const altered=structuredClone(session);
  altered.runs[0].readings[i].values[k]+=.01;
  assert.throws(()=>restore(altered),/Reading/);
}
console.log('PASS pendulum v167 ·',trials,'gate trials,',doubles,'double pendulums, max drift',drift,'J, boundaries, repeat, legacy notebook');
