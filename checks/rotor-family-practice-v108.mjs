import assert from 'node:assert/strict';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
import {angular_accelPractice,rollingPractice,rotational_inertiaPractice,rotorPose} from '../dist/l3/rotor-family-practice.js';

function exercise(practice,cases,oracle,blockedSetting){
  function act(s,type,data={}){
    const result=practice.apply(s,{type,...data});
    assert.ok(result.state,JSON.stringify({type,...data}));
    assert.ok(practice.validate(result.state));
    return result.state;
  }
  function blocked(s,type,data={}){
    assert.equal(practice.apply(s,{type,...data}).state,undefined);
    assert.equal(practice.measure(s),null);
  }
  let base=practice.initial(), sample;
  blocked(base,'start');
  blocked(base,'zero');
  blocked(base,'install',{part:'drive'});
  for(const part of ['wheel','drive','receiver'])base=act(base,'install',{part});
  blocked(base,'start');
  base=act(base,'zero');
  if(blockedSetting)blocked(act(base,'setting',blockedSetting),'start');
  for(const settings of cases){
    let s=base;
    for(const [key,value] of Object.entries(settings))s=act(s,'setting',{key,value});
    const {time,angle,values}=oracle(settings);
    s=act(s,'start');
    blocked(s,'finish',{seconds:time/2});
    blocked(s,'drop');
    for(const progress of [.27,.51,.84,1]){
      const pose=rotorPose(practice.id,s,progress),roll=practice.id==='rolling';
      assert.ok(Math.abs(pose.angle-angle*(roll?progress:progress**2))<1e-8);
      assert.ok(Math.abs(pose.distance-(roll?1.2*progress:0))<1e-12);
    }
    s=act(s,'finish',{seconds:time});
    const row=practice.measure(s);
    assert.ok(practice.validateReading(s,row));
    for(const [column,value] of Object.entries(values)){
      const tolerance=Math.max(Math.abs(value)*1e-13,practice.id==='angular_accel'?5.1e-7:5.1e-10);
      assert.ok(Math.abs(row[column]-value)<=tolerance,`${practice.id} ${column}: ${row[column]} vs ${value}`);
    }
    assert.ok(!practice.validateReading(s,{...row,extra:1}));
    assert.deepEqual(practice.measure(act(act(s,'start'),'finish',{seconds:time})),row);
    sample={state:s,values:row,recordedAt:'2026-12-04T00:00:00.000Z'};
  }
  const session=createPracticeSession(practice);
  session.runs[0].readings.push(sample);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  console.log('PASS',practice.id,cases.length,'independent observations with setup, trajectory, repeat and notebook');
}
const disk=[];
for(const mass of [.02,.34,1,8,25])for(const radius of [.01,.082,.5,2.6,5])for(const omega of [0,.02,4,18,50])
  disk.push({mass,radius,omega});
exercise(rotational_inertiaPractice,disk,({mass,radius,omega})=>{
  const inertia=mass*radius*radius/2, final=.10/inertia;
  return {time:.25,angle:.125*final,values:{radiusSquared:radius**2,inertia,mass,radius,omega,pulseOmega:final,
    energy:inertia*omega*omega/2,momentum:inertia*omega}};
});
const flywheels=[];
for(const torque of [0,.05,2,11.7,50])for(const inertia of [.01,.1,1,3,15])for(const t of [.01,.36,1,2,10])
  flywheels.push({torque,inertia,t});
exercise(angular_accelPractice,flywheels,({torque,inertia,t})=>{
  const alpha=torque/inertia,omega=alpha*t,angle=omega*t/2;
  return {time:t,angle,values:{timeS:t,omega,alpha,torque,inertia,angle,energy:inertia*omega**2/2}};
},{key:'t',value:0});
const cylinders=[];
for(const mass of [.02,.27,1,8,25])for(const speed of [.02,.64,3,11,50])for(const radius of [.01,.1,.3,1.54,5])
  cylinders.push({mass,speed,radius});
exercise(rollingPractice,cylinders,({mass,speed,radius})=>{
  const time=1.2/speed, angle=1.2/radius;
  return {time,angle,values:{speed,angle,mass,radius,omega:speed/radius,timeS:time,gateSpacing:1.2,
    translation:mass*speed*speed/2,rotation:mass*speed*speed/4}};
},{key:'speed',value:0});
