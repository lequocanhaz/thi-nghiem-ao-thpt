import assert from 'node:assert/strict';
import {collision_2dPractice,newton_cradlePractice,moving_wallPractice,collision_springPractice,
  impactStateDuration,impactPose} from '../dist/l3/impact-lab-practice.js';

const near=(actual,expected,tol=5.005e-8)=>assert.ok(Math.abs(actual-expected)<tol,{actual,expected,tol});
const cases=[
  {practice:collision_2dPractice, count:180,
    values:i=>({angle:i%81,speed:(5+i%56)/5,mass:(2+i%49)/10}),
    verify(p,row){
      const phi=p.angle*Math.PI/180;
      const u2=p.speed*p.speed;
      near(row.speed1,Math.sqrt(u2*(1+Math.cos(2*phi))/2));
      near(row.speed2,Math.sqrt(u2*(1-Math.cos(2*phi))/2));
      near(row.v1x+row.v2x,p.speed,1.01e-7);
      near(row.v1y+row.v2y,0);
      near(row.energy,.5*p.mass*u2);
      near(row.v1x*row.v2x+row.v1y*row.v2y,0,3e-6);
      const start=impactPose('collision_2d',p,0),hit=impactPose('collision_2d',p,.48),later=impactPose('collision_2d',p,1);
      assert.equal(start.after,false);
      assert.equal(hit.after,true);
      near(hit.input[0],0);
      near(Math.hypot(hit.target[0]-hit.input[0],hit.target[1]-hit.input[1]),.51);
      near(later.target[0]-hit.target[0],.16*row.v2x,5.01e-7);
      near(later.input[1]-hit.input[1],-.16*row.v1y,5.01e-7);
    }},
  {practice:newton_cradlePractice,count:132,
    values:i=>({input:1+i%3,speed:(2+i%29)/10,ballMass:(2+i%19)/100}),
    verify(p,row){
      const speed=Math.sqrt(2*9.81*row.height);
      assert.equal(row.output,p.input);
      near(row.momentum,p.input*p.ballMass*p.speed);
      near(row.energy,p.input*p.ballMass*p.speed*p.speed/2);
      near(speed,p.speed,4e-6);
      const start=impactPose('newton_cradle',p,0),hit=impactPose('newton_cradle',p,.48),later=impactPose('newton_cradle',p,1);
      assert.equal(start.angles.filter(value=>value<0).length,p.input);
      near(Math.max(...hit.angles.map(Math.abs)),0);
      assert.equal(later.angles.filter(value=>value>0).length,p.input);
      near(.7*(1-Math.cos(later.angles.at(-1))),row.height);
      assert.equal(impactPose('newton_cradle',p,0,false).angles.filter(Boolean).length,0);
    }},
  {practice:moving_wallPractice,count:168,
    values:i=>({wall:(i%61-30)/10,speed:(20+i%41)/5,mass:(2+i%49)/10}),
    verify(p,row){
      const incomingInWallFrame=p.speed-p.wall;
      const measuredOutInWallFrame=row.out-p.wall;
      near(incomingInWallFrame,-measuredOutInWallFrame);
      near(row.impulse/p.mass,row.out-p.speed,1e-6);
      near(row.deltaEnergy,p.wall*row.impulse,3e-7);
      near(row.delay*incomingInWallFrame,.8,8e-7);
      const start=impactPose('moving_wall',p,0),hit=impactPose('moving_wall',p,.48),later=impactPose('moving_wall',p,1);
      assert.ok(start.input<start.target);
      near(hit.target-hit.input,.47);
      assert.ok(later.target>later.input);
      assert.ok(Math.abs(later.input)<3&&Math.abs(later.target)<3);
      assert.equal(Math.sign(later.input-hit.input),Math.sign(row.out));
    }},
  {practice:collision_springPractice,count:192,
    values:i=>({stiffness:10+i%39*5,speed:(2+i%49)/10,mass:(2+i%49)/10,second:(2+(4*i)%49)/10}),
    verify(p,row){
      const total=p.mass+p.second;
      near(row.common,p.mass*p.speed/total);
      near(row.lost,.5*p.mass*p.speed**2-.5*total*(p.mass*p.speed/total)**2);
      near(row.elastic,.5*p.stiffness*row.compression*row.compression,1e-5);
      near(row.elastic+row.lost,.5*p.mass*p.speed*p.speed,1.01e-7);
      near(Math.cos(row.quarter*Math.sqrt(p.stiffness/total)),0,1.2e-6);
      const start=impactPose('collision_spring',p,0),hit=impactPose('collision_spring',p,.48),
        half=impactPose('collision_spring',p,.74),end=impactPose('collision_spring',p,1);
      near(start.compression,0);
      near(hit.compression,0);
      near(half.compression,end.compression/Math.sqrt(2));
      near(end.compression,row.compression);
      near(end.target-end.input,hit.target-hit.input);
    }},
];
function step(practice,state,action){
  const next=practice.apply(state,action).state;
  assert.ok(next,{id:practice.id,action});
  assert.ok(practice.validate(next));
  return next;
}
for(const {practice,count,values,verify} of cases){
  const initial=practice.initial();
  assert.ok(practice.validate(initial));
  assert.equal(practice.apply(initial,{type:'start'}).state,undefined);
  assert.equal(practice.apply(initial,{type:'arm'}).state,undefined);
  assert.equal(practice.apply(initial,{type:'wrong',key:'input'}).state,undefined);
  assert.equal(practice.measure(initial),null);
  assert.equal(practice.validate({...initial,armed:true}),false);
  assert.equal(practice.validate({...initial,phase:'latched'}),false);
  const parts=Object.keys(initial.fitted);
  const fitted=parts.reduce((state,key)=>step(practice,state,{type:'fit',key}),initial);
  for(let i=0;i<count;i++){
    const p=values(i);
    let state=fitted;
    for(const [key,value] of Object.entries(p))state=step(practice,state,{type:'set',key,value});
    assert.equal(practice.apply(state,{type:'start'}).state,undefined);
    assert.equal(practice.measure(state),null);
    state=step(practice,state,{type:'arm'});
    state=step(practice,state,{type:'start'});
    assert.equal(practice.measure(state),null);
    assert.equal(practice.apply(state,{type:'end',frames:impactStateDuration-1}).state,undefined);
    assert.equal(practice.apply(state,{type:'arm'}).state,undefined);
    const first=step(practice,state,{type:'end',frames:impactStateDuration});
    const row=practice.measure(first);
    assert.ok(practice.validateReading(first,row));
    assert.equal(practice.validateReading(first,{...row,[practice.metric]:row[practice.metric]+1}),false);
    assert.equal(practice.validateReading(first,{...row,extra:0}),false);
    verify(p,row);
    const repeat=step(practice,first,{type:'start'});
    assert.deepEqual(practice.measure(step(practice,repeat,{type:'end',frames:impactStateDuration})),row);
    assert.equal(step(practice,first,{type:'set',key:practice.primary,value:p[practice.primary]}).armed,false);
  }
  const primary=practice.fields.find(f=>f.key===practice.primary);
  assert.equal(practice.apply(fitted,{type:'set',key:primary.key,value:primary.max+primary.step}).state,undefined);
  assert.equal(practice.apply(fitted,{type:'set',key:primary.key,value:primary.min+primary.step/2}).state,undefined);
  console.log('PASS',practice.id,count,'independent formula and trajectory cases with setup guards and repeats');
}