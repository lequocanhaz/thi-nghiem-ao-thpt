import assert from 'node:assert/strict';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
import {angular_momentumPractice,demoPose,rolling_racePractice,yoyo_dropPractice} from '../dist/l3/rotation-demos-practice.js';

function exercise(practice,cases,reference){
  function act(state,type,data={}){
    const response=practice.apply(state,{type,...data});
    assert.ok(response.state,JSON.stringify(data));
    assert.ok(practice.validate(response.state));
    return response.state;
  }
  function blocked(state,type,data={}){
    assert.equal(practice.apply(state,{type,...data}).state,undefined);
    assert.equal(practice.measure(state),null);
  }
  let baseline=practice.initial(), sample;
  blocked(baseline,'start');
  blocked(baseline,'tare');
  if(practice.id==='yoyo_drop')blocked(baseline,'fit',{key:'spool'});
  for(const key of Object.keys(baseline.fitted))baseline=act(baseline,'fit',{key});
  blocked(baseline,'start');
  baseline=act(baseline,'tare');
  for(const params of cases){
    let state=baseline;
    for(const [key,value] of Object.entries(params))state=act(state,'set',{key,value});
    const {duration,values,poseCheck}=reference(params);
    state=act(state,'start');
    blocked(state,'finish',{seconds:duration*.5});
    blocked(state,'drop');
    for(const progress of [0,.25,.63,1])poseCheck(demoPose(practice.id,state,progress),progress);
    state=act(state,'finish',{seconds:duration});
    const row=practice.measure(state);
    assert.ok(practice.validateReading(state,row));
    for(const [key,value] of Object.entries(values))near(row[key],value,5.1e-9+Math.abs(value)*1e-12);
    assert.ok(!practice.validateReading(state,{...row,extra:1}));
    const repeat=act(act(state,'start'),'finish',{seconds:duration});
    assert.deepEqual(practice.measure(repeat),row);
    sample={state,values:row,recordedAt:'2026-12-04T00:00:00.000Z'};
  }
  const session=createPracticeSession(practice);
  session.runs[0].readings.push(sample);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  console.log('PASS',practice.id,cases.length,'independent physics cases, arrangement guards, repeat and records');
}
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} vs ${b}`);
const races=[];
for(const angle of [5,8,20,30,42,55])for(const distance of [.02,.17,2,4.8,11,20])races.push({angle,distance});
exercise(rolling_racePractice,races,({angle,distance})=>{
  const gravity=9.81*Math.sin(angle*Math.PI/180);
  const times=[.4,.5,1].map(I=>Math.sqrt(2*distance*(1+I)/gravity));
  const [sphereTime,diskTime,ringTime]=times;
  return {duration:ringTime,values:{angle,distance,sphereTime,diskTime,ringTime},
    poseCheck(pose,fraction){pose.forEach((position,i)=>near(position,Math.min(1,(fraction*ringTime/times[i])**2)));}};
});
const yoyos=[];
for(const ratio of [.15,.2,.35,.5,.8,1])for(const mass of [.02,.37,1,4,25])for(const height of [.01,.095,.8,3.125,10])
  yoyos.push({ratio,mass,height});
exercise(yoyo_dropPractice,yoyos,({ratio,mass,height})=>{
  const acc=9.81*(2*ratio*ratio)/(1+2*ratio*ratio), dropTime=Math.sqrt(2*height/acc);
  return {duration:dropTime,values:{ratio,mass,height,acc,dropTime,speed:acc*dropTime,tension:mass*(9.81-acc)},
    poseCheck(pose,fraction){near(pose.fraction,fraction**2);near(pose.angle,height*fraction**2/(.15*ratio));}};
});
const spins=[];
for(const radius of [.02,.3,.5,1,1.2,6])for(const handMass of [.05,2,25])
  for(const omega0 of [.02,1,25])for(const inertia of [.05,1,20])spins.push({radius,handMass,omega0,inertia});
exercise(angular_momentumPractice,spins,({radius,handMass,omega0,inertia})=>{
  const I0=inertia+2*handMass,I1=inertia+2*handMass*radius**2,momentum=I0*omega0,omega=momentum/I1;
  return {duration:1,values:{radius,handMass,omega0,inertia,momentum,omega,endMomentum:I1*omega,work:(I1*omega**2-I0*omega0**2)/2},
    poseCheck(pose,fraction){
      near(pose.radius,1+(radius-1)*fraction);
      assert.ok(Number.isFinite(pose.angle)&&pose.angle>=0);
      if(radius===1)near(pose.angle,omega0*fraction);
      else if(fraction===.63){
        const p0={params:{radius,handMass,omega0,inertia}};
        const extra=(demoPose('angular_momentum',p0,fraction+1e-6).angle-pose.angle)/1e-6;
        near(extra,momentum/(inertia+2*handMass*pose.radius**2),Math.abs(extra)*1e-4+1e-4);
      }
    }};
});
