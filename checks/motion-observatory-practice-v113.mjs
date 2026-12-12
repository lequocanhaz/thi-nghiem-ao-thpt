import assert from 'node:assert/strict';
import {average_speedPractice,drag_fallPractice,observatoryPose,observatorySample,relative_motionPractice}
  from '../dist/l3/motion-observatory-practice.js';

const close=(a,b,tolerance=5.01e-8)=>assert.ok(Math.abs(a-b)<tolerance,[a,b,tolerance]);
const tick=(state,practice,action)=>{
  const result=practice.apply(state,action);
  assert.ok(result.state,[practice.id,action,result]);
  assert.equal(practice.validate(result.state),true);
  return result.state;
};
function deny(s,p,action){assert.equal(p.apply(s,action).state,undefined,[p.id,action]);}
function prepare(practice){
  let s=practice.initial();
  assert.equal(practice.measure(s),null);
  deny(s,practice,{type:'start'});
  for(const key of Object.keys(practice.parts))s=tick(s,practice,{type:'fit',key});
  deny(s,practice,{type:'start'});
  return tick(s,practice,{type:'zero'});
}
function measure(practice,start,params){
  let s=start;
  for(const [key,value] of Object.entries(params))s=tick(s,practice,{type:'set',key,value});
  s=tick(s,practice,{type:'start'});
  deny(s,practice,{type:'set',key:practice.primary,value:params[practice.primary]});
  deny(s,practice,{type:'finish',elapsed:0});
  const sample=observatorySample(practice.id,s.params);
  assert.equal(practice.measure(s),null);
  s=tick(s,practice,{type:'finish',elapsed:sample.seconds});
  const row=practice.measure(s);
  assert.ok(practice.validateReading(s,row));
  assert.ok(!practice.validateReading(s,{...row,[practice.metric]:12345}));
  return row;
}

{
  const lab=relative_motionPractice,s=prepare(lab);
  let total=0;
  for(const speed of [-8,-4,-.2,0,1,4,8])for(const frame of [-5,-1,0,2,5])for(const t of [.1,2,4.6,10]){
    const row=measure(lab,s,{speed,frame,t});
    close(row.relative,speed-frame);
    close(row.x,speed*t);close(row.frameX,frame*t);
    close(row.offset,(speed-frame)*t);
    const halfway=observatoryPose(lab.id,{speed,frame,t},.5);
    close(halfway.position-halfway.reference,row.offset/2);
    total++;
  }
  console.log(`PASS ${lab.id} ${total} independent signed velocities, apparent rest and coordinates`);
}
{
  const lab=average_speedPractice,s=prepare(lab);
  let total=0;
  for(const v1 of [1,3.5,5,12,20])for(const v2 of [1,4,10,16,20])for(const distance of [5,30,55,100]){
    const row=measure(lab,s,{v1,v2,distance});
    const arrivalB=distance/v1,arrivalC=arrivalB+distance/v2;
    close(row.t1,arrivalB);close(row.t2,distance/v2);
    close(row.seconds,arrivalC);close(row.total,2*distance);
    close(row.average,2*distance/arrivalC);
    const params={v1,v2,distance};
    const before=observatoryPose(lab.id,params,(arrivalB-.001)/arrivalC);
    const after=observatoryPose(lab.id,params,(arrivalB+.001)/arrivalC);
    assert.equal(before.passedB,false);assert.equal(after.passedB,true);
    close(before.position,distance-v1*.001);close(after.position,distance+v2*.001);
    assert.equal(observatoryPose(lab.id,params,1).passedC,true);
    total++;
  }
  console.log(`PASS ${lab.id} ${total} independent photogate times, piecewise trajectory and averaged speed`);
}
{
  const lab=drag_fallPractice,s=prepare(lab);
  let total=0;
  for(const mass of [.2,.6,1,2,5])for(const drag of [.1,.6,1.15,2.15,3])for(const time of [.1,1,2,5.9,10]){
    const row=measure(lab,s,{mass,drag,t:time});
    const limit=9.81*mass/drag;
    const v=t=>-limit*Math.expm1(-drag*t/mass);
    let distance=0;
    const step=time/1000;
    for(let n=0;n<1000;n++)distance+=step*(v(n*step)+4*v((n+.5)*step)+v((n+1)*step))/6;
    close(row.terminal,limit);close(row.v,v(time));close(row.x,distance);
    close(row.net,9.81*mass-drag*v(time));
    assert.ok(row.v<=row.terminal&&row.net>=0);
    const partway=observatoryPose(lab.id,{mass,drag,t:time},.35);
    close(partway.velocity,v(.35*time));
    assert.ok(partway.position<row.x);
    total++;
  }
  console.log(`PASS ${lab.id} ${total} independent terminal speed, instantaneous force and integrated distance cases`);
}
