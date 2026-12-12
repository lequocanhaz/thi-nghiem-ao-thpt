import assert from 'node:assert/strict';
import {workPractice,impulsePractice,table_hangingPractice,contact_cartsPractice,
  forceRailPose,forceRailValues} from '../dist/l3/force-rail-practice.js';

const close=(actual,expected,tol=5.04e-9)=>assert.ok(Math.abs(actual-expected)<tol,JSON.stringify({actual,expected,tol}));
const examples=[
  {practice:workPractice,count:180,
    values:i=>({angle:(i*7)%121,force:(2+(i*19)%2999)/20,distance:(2+(i*73)%2499)/100,seconds:(1+(i*107)%1000)/20}),
    check(p,row){
      const theta=p.angle*Math.PI/180;
      const dot=Math.cos(theta)*p.force*p.distance;
      close(row.work,dot);
      close(row.fx,dot/p.distance);
      close(row.power,dot/p.seconds);
      const middle=forceRailPose('work',p,.4);
      close(middle.x,p.distance*.4);
      close(middle.t,p.seconds*.4);
      assert.ok(Math.sign(row.work)===Math.sign(p.angle===90?0:Math.cos(theta)));
    }},
  {practice:impulsePractice,count:192,
    values:i=>({force:((i*79)%4001-2000)/20,contact:(1+(i*19)%1000)/100,m:(5+(i*61)%1496)/100,v0:((i*57)%2001-1000)/100}),
    check(p,row){
      const expected=p.force*p.contact;
      close(row.impulse,expected);
      close(row.before,p.m*p.v0);
      close(row.change,expected);
      close(row.momentum,p.m*p.v0+expected);
      close(row.v,p.v0+expected/p.m);
      close(row.x,(p.v0+(p.v0+expected/p.m))*p.contact/2);
      const middle=forceRailPose('impulse',p,.5),end=forceRailPose('impulse',p,1);
      close(middle.force,p.force);
      close(end.force,0);
      close(end.x,row.x);
      close(end.v,row.v);
    }},
  {practice:table_hangingPractice,count:214,
    values:i=>({hanging:(1+(i*7)%1500)/100,mass:(2+(i*53)%2499)/100,friction:(i%51)/100}),
    check(p,row){
      const g=9.81;
      const force=p.hanging*g,frictionLimit=p.friction*p.mass*g;
      assert.ok(row.acc>=0&&row.frictionForce<=frictionLimit+5.1e-9);
      close(row.frictionForce,Math.min(force,frictionLimit));
      close(row.tension-row.frictionForce,p.mass*row.acc,(p.mass+2.02)*5.04e-9);
      close(force-row.tension,p.hanging*row.acc,(p.hanging+1.02)*5.04e-9);
      close(row.elapsed,.55);
      close(row.x,row.v*row.elapsed/2,1.01e-8);
      const mid=forceRailPose('table_hanging',p,.5);
      close(mid.x,row.x/4);
      if(force<=frictionLimit)assert.equal(row.acc,0);
    }},
  {practice:contact_cartsPractice,count:197,
    values:i=>({force:(i*91)%3001/20,mass:(2+(i*97)%2499)/100,second:(2+(i*73)%2499)/100}),
    check(p,row){
      const a=p.force/(p.mass+p.second);
      close(row.acc,a);
      close(row.contact,p.second*a);
      close(row.net,p.force-row.contact,1.01e-8);
      close(row.x,.5*a*.45**2);
      close(row.v,a*.45);
      const quarter=forceRailPose('contact_carts',p,.25);
      close(quarter.x,row.x/16);
      close(quarter.force,row.contact);
    }},
];

function advance(practice,state,action){
  const response=practice.apply(state,action);
  assert.ok(response.state,JSON.stringify({id:practice.id,action,response}));
  assert.ok(practice.validate(response.state));
  return response.state;
}
for(const {practice,count,values,check} of examples){
  const initial=practice.initial();
  assert.ok(practice.validate(initial));
  for(const type of ['start','arm'])assert.equal(practice.apply(initial,{type}).state,undefined);
  assert.equal(practice.apply(initial,{type:'wrong',key:'cart'}).state,undefined);
  assert.equal(practice.validate({...initial,armed:true}),false);
  const installed=Object.keys(initial.fitted).reduce((s,key)=>advance(practice,s,{type:'fit',key}),initial);
  const params=[...Array.from({length:count},(_,i)=>values(i)),
    Object.fromEntries(practice.fields.map(f=>[f.key,f.min])),Object.fromEntries(practice.fields.map(f=>[f.key,f.max]))];
  for(const p of params){
    let setup=installed;
    for(const [key,value] of Object.entries(p))setup=advance(practice,setup,{type:'set',key,value});
    assert.equal(practice.apply(setup,{type:'start'}).state,undefined);
    assert.equal(practice.measure(setup),null);
    let state=advance(practice,setup,{type:'arm'});
    state=advance(practice,state,{type:'start'});
    const elapsed=forceRailValues(practice.id,p).elapsed;
    assert.equal(practice.measure(state),null);
    assert.equal(practice.apply(state,{type:'finish',elapsed:elapsed*.99}).state,undefined);
    state=advance(practice,state,{type:'finish',elapsed});
    const row=practice.measure(state);
    assert.ok(practice.validateReading(state,row));
    assert.equal(practice.validateReading(state,{...row,[practice.metric]:row[practice.metric]+1}),false);
    check(p,row);
    const run=advance(practice,state,{type:'start'});
    assert.deepEqual(practice.measure(advance(practice,run,{type:'finish',elapsed})),row);
  }
  for(const field of practice.fields){
    assert.equal(practice.apply(installed,{type:'set',key:field.key,value:field.max+field.step}).state,undefined);
    assert.equal(practice.apply(installed,{type:'set',key:field.key,value:field.min+field.step/2}).state,undefined);
  }
  console.log('PASS',practice.id,params.length,'independent force, motion, conditions and repeat cases');
}