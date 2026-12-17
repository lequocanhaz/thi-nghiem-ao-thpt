import assert from 'node:assert/strict';
import {pulleyModel as lab,current,plan} from '../dist/l3/pulley-lab-model.js';
import {practice as legacy} from '../dist/l3/pulley-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,
  exportPracticeCSV,validValues} from '../dist/l3/practice-session.js';

function near(actual,expected){
  assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<1e-10,actual+' vs '+expected);
}
function apply(s,type,options={}){
  const result=lab.apply(s,{type,...options});
  assert.ok(lab.validate(result.state),JSON.stringify(result));
  return result.state;
}
function reject(s,type,options={}){
  const result=lab.apply(s,{type,...options});
  assert.equal(result.state,undefined);
  assert.ok(result.message[0]&&result.message[1]);
}
const set=(s,key,value)=>apply(s,'set',{key,value});
const pull=(s,value)=>set(s,'ropeCm',value);
const changeMode=(s,mode)=>apply(s,'mode',{mode});
const assemble=start=>{
  let s=start;
  for(let index=0;index<6;index++){
    assert.equal(s.step,index);
    assert.equal(lab.measure(s),null);
    assert.ok(!lab.canRecord(s));
    reject(s,'fit',{index:index+1});
    reject(s,'set',{key:'ropeCm',value:1});
    reject(s,'set',{key:'massG',value:300});
    s=apply(s,'fit',{index});
  }
  assert.equal(s.step,6);
  assert.equal(lab.measure(s),null);
  assert.ok(!lab.canRecord(s));
  reject(s,'fit',{index:6});
  return s;
};

const start=lab.initial();
assert.equal(lab.id,'pulley');
assert.deepEqual(lab.columns.slice(0,2).map(c=>c.key),['massKg','forceN']);
assert.equal(lab.validate(null),false);
assert.equal(lab.validate([]),false);
for(const bad of [{mode:'other'},{recorded:true},{step:7},{step:-1},{step:5,ropeCm:1},
  {step:6,mode:'fixed',ropeCm:31},{massG:111},{wheelG:35},{extra:1},{load:true}]){
  assert.equal(lab.validate({...start,...bad}),false);
}
reject(start,'mode',{mode:'tackle'});
const fixed=assemble(start),movable=assemble(changeMode(start,'movable'));
assert.equal(fixed.mode,'fixed');
assert.equal(movable.mode,'movable');
assert.equal(plan(fixed).maxCm,30);
assert.equal(plan(movable).maxCm,60);
for(const [key,value] of [['mode','fixed'],['step',0],['recorded',true],['__proto__',1],
  ['wheelG',110],['wheelG',-10],['wheelG',15],['massG',0],['massG',90],['massG',1010],
  ['massG',501],['massG','300'],['massG',NaN],['ropeCm',61],['ropeCm',-1],['ropeCm',1.1]]){
  reject(movable,'set',{key,value});
}
reject(fixed,'set',{key:'ropeCm',value:31});
reject(fixed,'set',{key:'wheelG',value:50});
const fixedLift=pull(fixed,20),movingLift=pull(movable,40);
const withWheel=pull(set(movable,'wheelG',100),40);
for(const [s,force,work] of [[fixedLift,4.905,.981],[movingLift,2.4525,.981],[withWheel,2.943,1.1772]]){
  const row=lab.measure(s);
  assert.ok(lab.canRecord(s)&&validValues(lab,row));
  near(row.liftM,.2);near(row.forceN,force);near(row.workJ,work);near(row.usefulJ,.981);
  near(row.efficiencyPct,100*.981/work);
  assert.ok(lab.validateReading(s,row));
  const saved=lab.afterRecord(s);
  assert.ok(lab.validate(saved));
  assert.ok(!lab.canRecord(saved));
  assert.ok(!lab.canRecord(pull(saved,s.ropeCm)));
  assert.ok(lab.canRecord(pull(saved,s.ropeCm-1)));
  const back=apply(saved,'reset');
  assert.equal(back.step,6);
  assert.equal(back.ropeCm,0);
  assert.equal(lab.measure(back),null);
  assert.deepEqual(lab.measure(pull(back,s.ropeCm)),row);
  assert.deepEqual(apply(saved,'defaults'),s.mode==='fixed'?fixed:movable);
  assert.deepEqual(apply(saved,'clear'),{...back,step:0});
  reject(saved,'set',{key:'massG',value:400});
  reject(saved,'set',{key:'wheelG',value:40});
}
const restart=changeMode(pull(set(set(movable,'massG',660),'wheelG',90),60),'fixed');
assert.equal(restart.step,0);
assert.equal(restart.massG,660);
assert.equal(restart.ropeCm,0);
assert.equal(restart.wheelG,90);
const backOnStand=lab.measure(pull(assemble(restart),1));
assert.equal(backOnStand.wheelKg,0);
near(backOnStand.forceN,.66*9.81);
near(backOnStand.efficiencyPct,100);

// Check every discrete mass, moving-wheel mass and nonzero pull length.
// The independent force estimate comes from potential energy divided by
// hand travel. A fixed axle stays at constant height even if the wheel is heavy.
let cases=0;
for(const rig of [fixed,movable]){
  const moving=rig===movable;
  const n=moving?2:1;
  for(let massG=100;massG<=1000;massG+=10){
    for(let wheelG=0;wheelG<=100;wheelG+=10){
      for(let ropeCm=1;ropeCm<=30*n;ropeCm++){
        const s={...rig,massG,wheelG,ropeCm};
        const p=plan(s),row=lab.measure(s);
        assert.ok(lab.canRecord(s));
        assert.ok(lab.validateReading(s,row));
        assert.equal(p.n,n);
        assert.equal(row.branches,n);
        const travel=ropeCm*.01;
        const height=moving?travel/2:travel;
        const loadEnergy=massG*.001*9.81*height;
        const pulleyEnergy=moving?wheelG*.001*9.81*height:0;
        const total=loadEnergy+pulleyEnergy;
        near(row.massKg,massG*.001);
        near(row.wheelKg,moving?wheelG*.001:0);
        near(row.ropeM,travel);
        near(row.liftM,height);
        near(row.forceN,total/travel);
        near(row.workJ,total);
        near(row.usefulJ,loadEnergy);
        near(p.weight,loadEnergy/height);
        near(p.totalWeight,total/height);
        near(p.force*n,p.totalWeight);
        near(p.efficiency,loadEnergy/total);
        near(row.efficiencyPct,p.efficiency*100);
        cases++;
      }
    }
  }
}

// Old measurements, including 3- and 4-strand trials, remain verifiable
// without trusting the values in the user's saved JSON.
const session=createPracticeSession(legacy),trial=session.runs[0];
const reading=(state,model=lab)=>({state,recordedAt:'2026-12-17T00:00:00.000Z',values:model.measure(state)});
const parse=()=>parsePracticeSession(serializePracticeSession(session),lab);
trial.notes.prediction='Cần kéo dây gấp đôi khi dùng ròng rọc động.';
for(let branches=1;branches<=4;branches++){
  const old={load:true,branches,massTicks:75,ropeCm:20*branches,sampled:true};
  assert.ok(legacy.validate(old));
  trial.state=old;
  trial.readings.push(reading(old,legacy));
  assert.deepEqual(parse(),session);
  assert.deepEqual(current(old),start);
  assert.deepEqual(apply(old,'fit',{index:0}),{...start,step:1});
  assert.equal(lab.canRecord(old),false);
}
trial.state=lab.afterRecord(withWheel);
trial.readings.push(reading(lab.afterRecord(fixedLift)),reading(trial.state));
assert.deepEqual(parse(),session);
const csv=exportPracticeCSV(session,lab);
assert.equal(csv.split('\r\n').length,7);
assert.ok(!/undefined|null|NaN/.test(csv));
for(const row of trial.readings){
  for(const [key,value] of Object.entries(row.values)){
    row.values[key]=value+.001;
    assert.throws(parse,/Reading/);
    row.values[key]=value;
  }
}
console.log('PASS pulley v171 ·',cases,'lifts, assembly, ideal and massive moving pulley, work, invalid settings, repeat and legacy notebook');
