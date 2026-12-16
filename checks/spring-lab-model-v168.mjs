import assert from 'node:assert/strict';
import {springModel as lab,plan,current} from '../dist/l3/spring-lab-model.js';
import {spring_periodPractice as legacy} from '../dist/l3/oscillator-station-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const near=(a,b,eps=1e-10)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
const change=(s,mode)=>act(s,'mode',{mode});
const set=(s,key,value)=>act(s,'set',{key,value});
const run=s=>act(act(s,'start'),'finish',{elapsedS:plan(s).duration});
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
function assemble(empty){
  let s=empty;
  for(let i=0;i<6;i++){
    reject(s,'start');
    reject(s,'fit',{index:(i+1)%6});
    reject(s,'set',{key:'pull',value:5});
    assert.equal(lab.measure(s),null);
    s=act(s,'fit',{index:i});
  }
  return s;
}
const rail=assemble(lab.initial()),rack=assemble(change(rail,'vertical'));
assert.equal(rack.step,6);
assert.equal(rail.mode,'horizontal');
assert.equal(rack.mode,'vertical');
reject(rail,'mode',{mode:'other'});
const released=set(rail,'pull',-8);
const modified=set(set(set(released,'k',48),'cycles',2),'massG',320);
const swapped=change(modified,'vertical');
assert.deepEqual(swapped,{...rack,step:0,k:48,cycles:2,massG:320});
assert.deepEqual(act(modified,'defaults'),rail);
assert.deepEqual(act(rack,'clear'),{...rack,step:0});
for(const empty of [rail,rack]){
  reject(empty,'start');
  assert.equal(plan(empty).valid,false);
  for(const [key,value] of [['step',1],['__proto__',2],['k',14],['k',61],['k',25.5],['massG',501],['massG',99],
    ['pull',-13],['pull',13],['gate',-11],['gate',11],['cycles',6],['cycles',0]])
    reject(empty,'set',{key,value});
  for(const sign of [1,-1])for(const gate of [8,9,-8,-9]){
    const bad=set(set(empty,'pull',8*sign),'gate',gate);
    reject(bad,'start');
    const p=plan(bad);
    assert.ok(!p.valid&&p.reason&&p.reasonEn);
    assert.deepEqual(p.passes,[]);
    near(p.at(0).x,sign*.08);
    assert.equal(p.measuredPeriod,null);
    assert.ok(!lab.validate({...bad,phase:'done'}));
  }
}
const noTension=set(set(rack,'massG',101),'pull',-4);
assert.equal(plan(noTension).valid,false);
near(plan(noTension).at(0).x,-.04);
near(plan(noTension).at(0).force,.101*9.81);
reject(noTension,'start');
reject(set(noTension,'pull',4),'start');
assert.equal(plan(set(noTension,'massG',102)).valid,true);

const active=act(released,'start');
assert.equal(lab.measure(active),null);
reject(active,'set',{key:'k',value:50});
reject(active,'finish');
reject(active,'finish',{elapsedS:plan(active).passes[2]});
assert.deepEqual(act(active,'reset'),released);
const first=run(released),saved=lab.afterRecord(first),repeat=run(act(saved,'reset'));
assert.ok(lab.canRecord(first)&&!lab.canRecord(saved)&&lab.canRecord(repeat));
assert.deepEqual(lab.measure(first),lab.measure(repeat));
const row=lab.measure(first);
near(row.elapsed,1.885);
near(row.period,1.885/3);
near(row.frequency,3/1.885);
near(plan(rack).extension,.0981);

// Independent reference from F = ma, the energy at release and bisection
// of the first half orbit. No use of the model's acos crossing formula.
let valid=0,slack=0,events=0;
for(const base of [rail,rack])for(const massG of [100,151,250,375,500])
for(const k of [15,23,25,48,60])for(const cycles of [1,2,3,4,5])
for(const pull of [-12,-9,-4,-1,1,4,9,12])for(const gate of [-10,-3,0,3,10]){
  if(Math.abs(gate)>=Math.abs(pull))continue;
  const s={...base,massG,k,cycles,pull,gate},p=plan(s);
  const vertical=s.mode==='vertical',m=massG/1000,A=pull/100;
  const xeq=vertical?m*9.81/k:0;
  near(p.extension,xeq);
  near(p.at(0).x,A);
  if(vertical&&xeq<Math.abs(A)){
    assert.equal(p.valid,false);
    reject(s,'start');
    slack++;
    continue;
  }
  assert.ok(p.valid);
  const period=2*Math.PI*Math.sqrt(m/k);
  near(p.period,period);
  near(p.omega,2*Math.PI/period);
  let lo=0,hi=period/2;
  for(let i=0;i<52;i++){
    const t=(lo+hi)/2;
    if((A*Math.cos(2*Math.PI*t/period)-gate/100)*A>0)lo=t;
    else hi=t;
  }
  assert.equal(p.passes.length,cycles+1);
  for(const [i,t] of p.passes.entries()){
    const hit=p.at(t);
    near(t,lo+i*period);
    near(hit.x,gate/100);
    assert.ok(hit.v*A<0);
    near(hit.v**2,k/m*(A*A-(gate/100)**2));
    events++;
  }
  for(let i=0;i<=16;i++){
    const t=period*i/16,{x,v,a,force,kinetic,potential}=p.at(t);
    const expected=vertical?m*9.81-k*(xeq+x):k/2*(.15-x)-k/2*(.15+x);
    near(force,expected);
    near(a,expected/m);
    near(kinetic,.5*m*v*v);
    near(potential,.5*k*x*x);
    near(kinetic+potential,.5*k*A*A);
    near((p.at(t+1e-6).x-p.at(t-1e-6).x)/2e-6,v,1e-8);
  }
  const elapsed=(Math.round((lo+period*cycles)*1000)-Math.round(lo*1000))/1000;
  near(p.duration,lo+period*cycles);
  near(p.elapsed,elapsed);
  near(p.measuredPeriod,elapsed/cycles);
  near(p.frequency,cycles/elapsed);
  const values=lab.measure(run(s));
  near(values.periodSquared,(elapsed/cycles)**2);
  near(values.amplitude,Math.abs(A));
  assert.equal(values.mode,vertical?2:1);
  valid++;
}

const original=legacy.initial();
original.fitted={spring:true,mass:true,gate:true};
Object.assign(original,{pull:80,cursor:100,mode:'complete',sampled:true});
const session=createPracticeSession(legacy),trial=session.runs[0];
const reading=state=>({recordedAt:'2026-12-17T00:00:00.000Z',state,values:(state===original?legacy:lab).measure(state)});
trial.state=original;
trial.notes.prediction='Chu kì tăng khi tăng khối lượng.';
trial.readings.push(reading(original));
const restore=()=>parsePracticeSession(serializePracticeSession(session),lab);
assert.deepEqual(restore(),session);
assert.deepEqual(current(original),lab.initial());
trial.state=saved;
trial.readings.push(reading(saved),reading(run(set(rack,'pull',6))));
assert.deepEqual(restore(),session);
const csv=exportPracticeCSV(session,lab).split('\r\n');
assert.equal(csv.length,4);
assert.ok(!/null|undefined|NaN/.test(csv.join('')));
for(const [i,key] of ['period','elapsed','extension'].entries()){
  const values=trial.readings[i].values,old=values[key];
  values[key]=old+.01;
  assert.throws(restore,/Reading/);
  values[key]=old;
}
console.log('PASS spring_period v168 ·',valid,'valid trials,',events,'gate crossings,',slack,'slack cases, repeat, legacy and mixed notebook');
