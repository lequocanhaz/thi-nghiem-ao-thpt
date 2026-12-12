import assert from 'node:assert/strict';
import {banked_turnPractice,gyroscopePractice,orbitPose,rotating_planetPractice} from '../dist/l3/orbit-mechanics-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const near=(actual,expected,tolerance=5.1e-9+Math.abs(expected)*1e-12)=>
  assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} vs ${expected}`);
const gravity=9.81;
const earthRadius=6.371e6;

function exercise(practice,cases,oracle){
  function act(s,type,details={}){
    const response=practice.apply(s,{type,...details});
    assert.ok(response.state,JSON.stringify({id:practice.id,type,details,s}));
    assert.ok(practice.validate(response.state));
    return response.state;
  }
  function blocked(s,type,details={}){
    assert.equal(practice.apply(s,{type,...details}).state,undefined);
    assert.equal(practice.measure(s),null);
  }
  let baseline=practice.initial(),sample;
  const parts=Object.keys(baseline.fitted);
  blocked(baseline,'fit',{key:parts[1]});
  blocked(baseline,'start');blocked(baseline,'zero');
  for(const key of parts)baseline=act(baseline,'fit',{key});
  blocked(baseline,'start');
  baseline=act(baseline,'zero');
  const bound=practice.fields[0];
  blocked(baseline,'set',{key:bound.key,value:bound.max+bound.step});
  let valid=0,invalid=0;
  for(const params of cases){
    let s=baseline;
    for(const [key,value] of Object.entries(params))s=act(s,'set',{key,value});
    const reference=oracle(params);
    if(reference.blocked){
      blocked(s,'start');
      assert.ok(!practice.validate({...s,phase:'running'}));
      invalid++;
      continue;
    }
    s=act(s,'start');
    assert.equal(s.phase,'running');
    blocked(s,'finish',{seconds:reference.time*.51});blocked(s,'zero');
    for(const progress of [0,.29,.64,1])reference.pose(orbitPose(practice.id,params,progress),progress);
    s=act(s,'finish',{seconds:reference.time});
    if(reference.slip){
      assert.equal(s.phase,'slipped');
      assert.equal(practice.measure(s),null);
      assert.ok(!practice.validate({...s,phase:'latched'}));
      invalid++;
      continue;
    }
    valid++;
    const row=practice.measure(s);
    assert.equal(s.phase,'latched');
    assert.ok(practice.validateReading(s,row));
    assert.ok(!practice.validateReading(s,{...row,injected:1}));
    for(const [key,value] of Object.entries(reference.values))near(row[key],value);
    const rerun=act(act(s,'start'),'finish',{seconds:reference.time});
    assert.deepEqual(practice.measure(rerun),row);
    sample={state:s,values:row,recordedAt:'2026-12-05T00:00:00.000Z'};
  }
  assert.ok(sample);
  const session=createPracticeSession(practice);
  session.runs[0].readings.push(sample);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  console.log(`PASS ${practice.id}: ${valid} independent measurements and ${invalid} rejected configurations`);
}

const gyros=[];
for(const radius of [.05,.09,.15,.23,.30])for(const arm of [.02,.05,.08,.12,.15])
  for(const omega of [10,40,80,125,200])gyros.push({radius,arm,omega});
exercise(gyroscopePractice,gyros,({radius,arm,omega})=>{
  const momentOfInertia=.5*radius**2,torque=gravity*arm;
  const precession=torque/(momentOfInertia*omega),ratio=precession/omega,time=2*Math.PI/precession;
  return {blocked:ratio>.1,time,values:{radius,arm,omega,precession,ratio,gyroPeriod:time},
    pose(pose,f){near(pose.yaw,2*Math.PI*f);near(pose.spin,time*f*omega);}};
});

const planet=[];
for(const latitude of [0,8,20,38,50,72,90])for(const period of [4,6,9,15,24,36,48])planet.push({latitude,period});
exercise(rotating_planetPractice,planet,({latitude,period})=>{
  const time=period*3600,latitudeRad=latitude*Math.PI/180;
  const gravitation=6.67430e-11*5.972e24/earthRadius**2;
  const linearSpeed=2*Math.PI*earthRadius*Math.cos(latitudeRad)/time;
  const centrifugal=linearSpeed**2/earthRadius;
  return {time,values:{latitude,period,gravity:gravitation,centrifugal,effective:gravitation-centrifugal,scaleForce:gravitation-centrifugal},
    pose(pose,f){near(pose.yaw,2*Math.PI*f);}};
});

const curves=[];
for(const radius of [5,12,30,62,100])for(const angle of [0,5,28,50,70]){
  const exact=Math.sqrt(radius*gravity*Math.tan(angle*Math.PI/180));
  for(const factor of [.6,1,1.4])curves.push({radius,angle,trial:Number((exact*factor).toFixed(3))});
}
curves.push({radius:5,angle:0,trial:120});
exercise(banked_turnPractice,curves,({radius,angle,trial})=>{
  const theta=angle*Math.PI/180;
  const speed=Math.sqrt(radius*gravity*Math.sin(theta)/Math.cos(theta)),radial=trial**2/radius;
  const latAccel=radial*Math.cos(theta)-gravity*Math.sin(theta),normal=Math.cos(theta)+radial*Math.sin(theta)/gravity;
  const slip=Math.abs(latAccel)>.015;
  return {time:trial?radius*Math.PI/(trial*2):1,slip,values:{radius,angle,trial,speed,radial,latAccel,normal},
    pose(pose,f){near(pose.yaw,trial?Math.PI*f/2:0);near(pose.slip,slip?Math.sign(latAccel)*f*f:0);}};
});
