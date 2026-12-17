import assert from 'node:assert/strict';
import {practice,normalize,observe} from '../dist/l3/balance-beam-practice.js';
import {practice as old} from '../dist/l3/lever-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' ≠ '+b);
const act=(s,a)=>{
  const copy=structuredClone(s);
  const result=practice.apply(s,a);
  assert.deepEqual(s,copy);
  assert(practice.validate(result.state),JSON.stringify(a));
  return result.state;
};
const reject=(s,a)=>{
  const result=practice.apply(s,a);
  assert.equal(result.state,undefined);
  assert(result.message?.length===2&&result.message.every(Boolean));
};
const add=(s,hook,massKg)=>act(s,{type:'add',hook,massKg});
const move=(s,load,hook)=>act(s,{type:'move',load,hook});
const remove=(s,load)=>act(s,{type:'remove',load});
assert.equal(practice.id,'lever');
assert.deepEqual(practice.columns,old.columns);
const empty=practice.initial();
assert.deepEqual(empty,{v:180,loads:[]});
assert.equal(practice.measure(empty),null);
assert(!practice.canRecord(empty));
assert(!observe(empty).loaded);
assert(observe(empty).balanced);
assert.equal(observe(empty).angleRad,0);
for(const hook of [0,-5,5,.5,NaN,'1',undefined,null]){
  reject(empty,{type:'add',massKg:.5,hook});
  assert(!practice.validate({v:180,loads:[{hook,massKg:.5}]}));
}
for(const massKg of [.1,3.1,.23,-1,'1',null,NaN,Infinity]){
  reject(empty,{type:'add',massKg,hook:-1});
  assert(!practice.validate({v:180,loads:[{hook:-1,massKg}]}));
}
for(const s of [null,{},[],{v:94,loads:[]},{v:180,loads:{}},{v:180,loads:[null]},
    {v:180,loads:[{hook:1,massKg:.2,value:0}]},{loads:[{hook:0,massKg:.5}]}]){
  assert(!practice.validate(s));
  assert(!practice.canRecord(s));
  assert.equal(practice.measure(s),null);
}

const single=add(empty,-4,.5),pair=add(single,2,1);
assert.deepEqual(observe(pair).armsM,[1.2,.6]);
assert.equal(practice.measure(pair).netNm,0);
near(practice.measure(pair).leftNm,5.886);
near(practice.measure(pair).rightNm,-5.886);
assert.equal(practice.measure(pair).armCM,0);
assert.equal(practice.measure(single).armBM,0);
assert.deepEqual(remove(remove(pair,0),0),empty);
assert.deepEqual(move(pair,0,3).loads,[{hook:3,massKg:.5},{hook:2,massKg:1}]);
assert.deepEqual(act(pair,{type:'clear'}),empty);
reject(pair,{type:'attach',load:1,hook:3});
reject(single,{type:'move',load:0,hook:-4});
reject(single,{type:'move',load:0,hook:0});
for(const load of [-1,.2,1,NaN,'0',null]){
  reject(single,{type:'move',load,hook:1});
  reject(single,{type:'remove',load});
}

// Independent gravity moment: the force is vertical. Use the angle
// between the arm and vertical to get its perpendicular projection.
let cases=0;
function verify(s,liveAngle){
  assert(practice.validate(s)&&practice.canRecord(s));
  const o=observe(s,liveAngle);
  const tendency=s.loads.reduce((n,w)=>n-w.hook*w.massKg,0);
  const balanced=Math.abs(tendency)<1e-9;
  const stop=balanced?0:Math.sign(tendency)*12*Math.PI/180;
  const angle=liveAngle??stop;
  near(o.angleRad,angle);
  assert.equal(o.balanced,balanced);
  assert(o.loaded);
  let left=0,right=0,ml=0,mr=0;
  const arms=[];
  for(const {hook,massKg} of s.loads){
    const distance=Math.abs(hook)*.30;
    const arm=distance*Math.sin(Math.PI/2-angle);
    const moment=massKg*9.81*arm;
    arms.push(arm);
    if(hook<0){left+=moment;ml+=massKg}
    else{right-=moment;mr+=massKg}
  }
  near(o.leftNm,left);
  near(o.rightNm,right);
  near(o.netNm,left+right);
  near(o.leftKg,ml);
  near(o.rightKg,mr);
  if(balanced)assert.equal(o.netNm,0);
  assert.equal(o.armsM.length,arms.length);
  arms.forEach((a,i)=>near(o.armsM[i],a));
  if(liveAngle===undefined){
    const row=practice.measure(s);
    for(const [i,key] of ['armAM','armBM','armCM'].entries())near(row[key],arms[i]??0);
    near(row.leftNm,left);
    near(row.rightNm,right);
    near(row.netNm,left+right);
    assert(practice.validateReading(s,row));
    cases++;
  }
}
for(let i=1;i<=4;i++)for(let m=2;m<=30;m++){
  verify(add(empty,i,m/10));
  const first=add(empty,-i,m/10);
  verify(first);
  for(let j=1;j<=4;j++)for(let n=2;n<=30;n++){
    verify({v:180,loads:[...first.loads,{hook:j,massKg:n/10}]});
  }
}
for(const angle of [-.19,-.05,0,.1,.18])verify(single,angle);
const triple=add(add(single,-4,.2),-4,.3);
const four=add(triple,4,1);
verify(four);
assert.equal(observe(four).netNm,0);
reject(triple,{type:'add',hook:-4,massKg:.5});
reject(four,{type:'move',load:3,hook:-4});
assert(!practice.validate({...triple,loads:[...triple.loads,triple.loads[0]]}));
let full=empty;
for(let h=-4;h<0;h++)for(let j=0;j<3;j++)full=add(full,h,3);
verify(full);
assert.equal(observe(full).leftKg,36);
reject(full,{type:'add',hook:1,massKg:.2});
assert(!practice.validate({...full,loads:[...full.loads,{hook:4,massKg:1}]}));
verify(move(full,11,4));
verify(add(remove(full,11),1,.2));

// Retain legacy slots on saved rows, even when A was in the tray.
const session=createPracticeSession(old),run=session.runs[0];
const restore=()=>parsePracticeSession(serializePracticeSession(session),practice);
run.notes.prediction='Cánh tay phải bằng nửa cánh tay trái.';
const recordedAt='2026-12-17T00:00:00.000Z';
const legacy=old.apply(old.apply(old.initial(),{type:'attach',load:1,hook:1}).state,{type:'attach',load:2,hook:3}).state;
const values=old.measure(legacy);
assert.equal(values.armAM,0);
assert.equal(values.armBM,.6);
assert.equal(values.armCM,.3);
assert.deepEqual(practice.measure(legacy),values);
run.state=legacy;
run.readings.push({recordedAt,state:legacy,values});
assert.deepEqual(restore(),session);
assert.deepEqual(normalize(legacy),{v:180,loads:[{hook:-2,massKg:1},{hook:1,massKg:2}]});
assert.deepEqual(move(legacy,1,3),add(add(empty,-2,1),3,2));
assert.deepEqual(normalize(old.initial()),empty);
assert(!practice.canRecord(old.initial()));
for(const [hook,target] of [-4,-2,-1,1,2,4].entries()){
  const s=old.apply(old.initial(),{type:'attach',load:2,hook}).state;
  assert.deepEqual(normalize(s),add(empty,target,2));
  assert.deepEqual(practice.measure(s),old.measure(s));
  assert(practice.validateReading(s,old.measure(s)));
}
run.state=four;
for(let i=0;i<2;i++)run.readings.push({recordedAt,state:four,values:practice.measure(four)});
assert.deepEqual(restore(),session);
assert.equal(exportPracticeCSV(restore(),practice).split('\r\n').length,4);
for(const {key} of practice.columns){
  run.readings[2].values={...practice.measure(four),[key]:practice.measure(four)[key]+.1};
  assert.throws(restore,/Reading/);
}
console.log('PASS lever v180:',cases,'static configurations, live projection, stacking, limits, repeat, v94 notebook and tampering.');
