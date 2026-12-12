import assert from 'node:assert/strict';
import * as rigs from '../dist/l3/mechanics-rig-practice.js';
import {rigLayout} from '../dist/l3/mechanics-rig-layout.js';

const close=(actual,expected,tol=5e-7)=>assert.ok(Math.abs(actual-expected)<tol,JSON.stringify({actual,expected,tol}));
const g=9.81,rad=n=>n*Math.PI/180;
const {sin,cos}=Math;
const physical={
  double_incline(r){
    close(r.tension-r.mass*g*sin(rad(r.left)),r.mass*r.acc);
    close(r.second*g*sin(rad(r.right))-r.tension,r.second*r.acc);
    close(r.drive,(r.mass+r.second)*r.acc);
    close(r.travel,r.acc*.28**2/2);
  },
  free_wedge(r){
    // Horizontal momentum balance and Newton's second law on each body.
    close((r.mass+r.wedge)*r.wedgeAcc,r.mass*r.relativeAcc*cos(rad(r.angle)));
    close(r.wedge*r.wedgeAcc,r.normal*sin(rad(r.angle)));
    close(r.mass*g-r.normal*cos(rad(r.angle)),r.mass*r.relativeAcc*sin(rad(r.angle)));
    close(r.recoil,r.wedgeAcc*.28**2/2);
    close(r.along,r.relativeAcc*.28**2/2);
  },
  ladder_balance(r){
    close(r.floor,g*(r.person+r.mass));
    close(r.wall*sin(rad(r.angle)),g*(r.mass*.5+r.person*r.position)*cos(rad(r.angle)));
    close(r.minimumMu,r.wall/r.floor);
    assert.ok(r.minimumMu<=r.grip+1e-8);
  },
  beam_supports(r){
    close(r.leftReaction+r.rightReaction,r.beamWeight+r.load);
    close(r.sum,r.leftReaction+r.rightReaction);
    close(r.rightReaction,r.load*r.position+r.beamWeight*.5);
    assert.ok(r.rightReaction>=0&&r.leftReaction>=0);
  },
  three_strings(r){
    close(r.tension1*cos(rad(r.left)),r.tension2*cos(rad(r.right)));
    close(r.tension1*sin(rad(r.left))+r.tension2*sin(rad(r.right)),g*r.mass);
    close(r.load,g*r.mass);
    assert.ok(Math.max(r.tension1,r.tension2)<=r.capacity+1e-8);
  },
  slide_tip(r){
    close(r.tipForce*r.height,g*r.mass*r.width*.5);
    close(r.slideForce,g*r.mass*r.friction);
    close(r.shift*r.mass*g,r.threshold*r.height);
    assert.equal(r.mode,Math.abs(r.width-2*r.height*r.friction)<1e-9?2:r.width<2*r.height*r.friction?1:0);
    close(r.threshold,r.mode===0?r.slideForce:r.tipForce);
  },
  accelerating_pendulum(r){
    close(r.tension*sin(rad(r.tilt)),r.mass*r.acc);
    close(r.tension*cos(rad(r.tilt)),r.mass*g);
    close(r.tension,r.mass*r.effective);
  },
  atwood_inertia(r){
    close(r.tension1-r.m1*g,r.m1*r.acc);
    close(r.m2*g-r.tension2,r.m2*r.acc);
    close(r.tension2-r.tension1,r.acc*r.pulleyMass/2);
    close(r.travel,r.acc*.28**2/2);
  },
};
let total=0,guards=0;
for(const idKey of Object.keys(physical)){
  const rig=rigs[idKey+'Practice'];
  const {id,fields,initial,validate,apply,measure,validateReading}=rig;
  const next=(s,type,extra={})=>{
    const result=apply(s,{type,...extra});
    assert.ok(validate(result.state),JSON.stringify({id,type,extra,result}));
    return result.state;
  };
  function reject(s,type,extra={}){
    const result=apply(s,{type,...extra});
    assert.ok(!result.state&&result.message.every(msg=>typeof msg==='string'&&msg.length>0));
    guards++;
  }
  let installed=initial();
  assert.ok(validate(installed));
  assert.ok(!validate({...installed,phase:'latched'}));
  assert.ok(!validate({...installed,armed:true}));
  reject(installed,'start');
  reject(installed,'arm');
  reject(installed,'wrong',{key:'first'});
  for(const key of ['first','second','probe'])installed=next(installed,'fit',{key});
  for(const f of fields){
    for(const value of [f.max+f.step,f.min-f.step,f.min+f.step*.5,NaN,null])reject(installed,'set',{key:f.key,value});
  }
  let count=0,invalid=0;
  for(let i=0;i<205;i++){
    let s=installed;
    fields.forEach((f,j)=>{
      const span=Math.round((f.max-f.min)/f.step);
      let value=[f.value,f.min,f.max][i]??Number((f.min+((i*([7,11,13,17,19][j])+j*9)%(span+1))*f.step).toFixed(6));
      if(i===3&&id==='slide_tip')value=({height:.1,width:.1,friction:.5,mass:1})[f.key];
      if(i===3&&id==='ladder_balance'&&f.key==='grip')value=0;
      if(i===3&&id==='three_strings')value=({left:10,right:10,mass:5,capacity:10})[f.key];
      s=next(s,'set',{key:f.key,value});
    });
    reject(s,'start');
    assert.equal(measure(s),null);
    s=next(s,'arm');
    const p=s.params;
    const lowFriction=id==='ladder_balance'&&p.grip*(p.mass+p.person)*sin(rad(p.angle))+1e-9<(p.mass*.5+p.person*p.position)*cos(rad(p.angle));
    const overRange=id==='three_strings'&&p.capacity*sin(rad(p.left+p.right))+1e-9<p.mass*g*Math.max(cos(rad(p.left)),cos(rad(p.right)));
    if(lowFriction||overRange){
      reject(s,'start');
      assert.ok(!validate({...s,phase:'latched'}));
      invalid++;
      continue;
    }
    s=next(s,'start');
    reject(s,'latch',{id:'other'});
    reject(s,'set',{key:fields[0].key,value:fields[0].value});
    assert.equal(measure(s),null);
    s=next(s,'latch',{id});
    const row=measure(s);
    assert.ok(validateReading(s,row));
    const key=rig.columns[1].key;
    assert.ok(!validateReading(s,{...row,[key]:row[key]+.01}));
    physical[id](row);
    const repeat=next(next(s,'start'),'latch',{id});
    assert.deepEqual(measure(repeat),row);
    for(const n of [0,.5,1]){
      const layout=rigLayout(rig,s,n);
      for(const shape of [...layout.items,...Object.values(layout.parts)]){
        const {x,y,w,h,d,a}=shape;
        assert.ok([x,y,w,h,d,a].every(Number.isFinite)&&w>=0&&h>=0&&d>0&&x>=-4.12&&x<=4.12&&y>=0&&y<=3.97,
          JSON.stringify({id,p,n,shape}));
      }
    }
    count++;
  }
  if(id==='ladder_balance'||id==='three_strings')assert.ok(invalid>0);
  total+=count;
  console.log('PASS',id,count,'independent balance, extremes, repeats and geometry;',invalid,'out of range.');
}
console.log('PASS mechanics',total,'trials and',guards,'rejected actions');
