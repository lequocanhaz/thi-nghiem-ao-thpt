import assert from 'node:assert/strict';
import {large_pendulumPractice,physical_pendulumPractice,torsion_pendulumPractice,
  pendulumBenchPose} from '../dist/l3/pendulum-bench-practice.js';

const close=(actual,expected,tol=5.02e-9)=>assert.ok(Math.abs(actual-expected)<tol,{actual,expected,tol});
const degrees=Math.PI/180;
const g=9.81;
function agm(a,b){
  for(let i=0;i<10;i++){
    [a,b]=[(a+b)/2,Math.sqrt(a*b)];
  }
  return a;
}
const cases=[
  {practice:large_pendulumPractice,count:144,
    values:i=>({amplitude:5+(i%24)*5,length:(4+i%57)/20}),
    verify(p,row){
      const approximation=2*Math.PI*Math.sqrt(p.length/g);
      const exact=approximation/agm(1,Math.cos(p.amplitude*degrees/2));
      close(row.smallPeriod,approximation);
      close(row.period,exact);
      close(row.deviation,100*(exact/approximation-1));
      const release=pendulumBenchPose('large_pendulum',p,0);
      const midway=pendulumBenchPose('large_pendulum',p,.2);
      const opposite=pendulumBenchPose('large_pendulum',p,.4);
      const full=pendulumBenchPose('large_pendulum',p,.8);
      close(release.angle,p.amplitude*degrees);
      close(midway.angle,0,1e-4);
      close(opposite.angle,-release.angle,1e-4);
      close(full.angle,release.angle,1e-4);
    }},
  {practice:physical_pendulumPractice,count:156,
    values:i=>({pivot:(5+i%56)/100,length:(4+(7*i)%57)/20}),
    verify(p,row){
      const radius=p.length/Math.sqrt(12);
      const inertia=radius*radius+p.pivot*p.pivot;
      const omega=Math.sqrt(g*p.pivot/inertia);
      close(row.period,2*Math.PI/omega);
      close(row.frequency,omega/(2*Math.PI));
      close(row.specificInertia,inertia);
      close(row.equivalent,inertia/p.pivot);
      close(pendulumBenchPose('physical_pendulum',p,0,false).angle,0);
      const quarter=pendulumBenchPose('physical_pendulum',p,.2);
      const half=pendulumBenchPose('physical_pendulum',p,.4);
      close(quarter.angle,0);
      close(half.angle,-8*degrees);
    }},
  {practice:torsion_pendulumPractice,count:152,
    values:i=>({torsion:(1+i%50)/50,inertia:(1+(7*i)%20)/100}),
    verify(p,row){
      const maxMoment=p.torsion*.3;
      const peakEnergy=.3*maxMoment/2;
      const frequency=Math.sqrt(maxMoment/(p.inertia*.3))/(2*Math.PI);
      close(row.period,1/frequency);
      close(row.torque,maxMoment);
      close(row.energy,peakEnergy);
      close(pendulumBenchPose('torsion_pendulum',p,0,false).angle,0);
      close(pendulumBenchPose('torsion_pendulum',p,0).angle,.3);
      close(pendulumBenchPose('torsion_pendulum',p,.4).angle,-.3);
    }},
];
function step(practice,state,action){
  const next=practice.apply(state,action).state;
  assert.ok(next,{id:practice.id,action});
  assert.ok(practice.validate(next));
  return next;
}
for(const {practice,count,values,verify} of cases){
  const ready=practice.initial();
  assert.ok(practice.validate(ready));
  assert.equal(practice.validate({...ready,armed:true}),false);
  assert.equal(practice.validate({...ready,phase:'latched'}),false);
  assert.equal(practice.apply(ready,{type:'start'}).state,undefined);
  assert.equal(practice.apply(ready,{type:'arm'}).state,undefined);
  assert.equal(practice.apply(ready,{type:'wrong',key:'body'}).state,undefined);
  const fitted=Object.keys(ready.fitted).reduce((s,key)=>step(practice,s,{type:'fit',key}),ready);
  assert.equal(practice.apply(fitted,{type:'start'}).state,undefined);
  const variations=[Object.fromEntries(practice.fields.map(field=>[field.key,field.min])),
    Object.fromEntries(practice.fields.map(field=>[field.key,field.max])),
    ...Array.from({length:count},(_,i)=>values(i))];
  for(const p of variations){
    let setup=fitted;
    for(const [key,value] of Object.entries(p))setup=step(practice,setup,{type:'set',key,value});
    assert.equal(practice.measure(setup),null);
    const armed=step(practice,setup,{type:'arm'});
    const swinging=step(practice,armed,{type:'start'});
    assert.equal(practice.measure(swinging),null);
    assert.equal(practice.apply(swinging,{type:'finish',crossings:1}).state,undefined);
    assert.equal(practice.apply(swinging,{type:'set',key:practice.primary,value:p[practice.primary]}).state,undefined);
    assert.equal(pendulumBenchPose(practice.id,p,.19).gates,0);
    assert.equal(pendulumBenchPose(practice.id,p,.21).gates,1);
    assert.equal(pendulumBenchPose(practice.id,p,.99).gates,1);
    assert.equal(pendulumBenchPose(practice.id,p,1).gates,2);
    const latched=step(practice,swinging,{type:'finish',crossings:2});
    const row=practice.measure(latched);
    assert.ok(practice.validateReading(latched,row));
    assert.equal(practice.validateReading(latched,{...row,period:row.period+1}),false);
    close(row.second-row.first,row.period,1.501e-8);
    verify(p,row);
    const repeat=step(practice,latched,{type:'start'});
    assert.deepEqual(practice.measure(step(practice,repeat,{type:'finish',crossings:2})),row);
    assert.equal(step(practice,latched,{type:'set',key:practice.primary,value:p[practice.primary]}).armed,false);
  }
  for(const f of practice.fields){
    assert.equal(practice.apply(fitted,{type:'set',key:f.key,value:f.min-f.step}).state,undefined);
    assert.equal(practice.apply(fitted,{type:'set',key:f.key,value:f.min+f.step/2}).state,undefined);
  }
  console.log('PASS',practice.id,variations.length,'independent period and motion cases, limits and repeat');
}