import assert from 'node:assert/strict';
import {oscillatorProtocols,dampedPractice,resonancePractice,spring_periodPractice,oscillator_energyPractice,
  phase_differencePractice,resonance_powerPractice} from '../dist/l3/oscillator-station-practice.js';

const models=[dampedPractice,resonancePractice,spring_periodPractice,oscillator_energyPractice,phase_differencePractice,resonance_powerPractice];
const close=(value,expected)=>assert.ok(Math.abs(value-expected)<Math.max(1e-9,Math.abs(expected)*7e-8),`${value} vs ${expected}`);
const tau=2*Math.PI;
let count=0;
for(const model of models){
  const def=oscillatorProtocols[model.id], release=def.mode==='release', timer=model.id==='spring_period';
  function change(s,action){
    const next=model.apply(s,action).state;
    assert.ok(model.validate(next),JSON.stringify(action));
    return next;
  }
  let base=model.initial();
  assert.equal(model.apply(base,{type:'start'}).state,undefined);
  for(const part of def.parts)base=change(base,{type:'fit',part,value:true});
  if(timer){
    base=change(base,{type:'gate'});
    assert.equal(model.apply(base,{type:'start'}).state,undefined);
    base=change(base,{type:'gate'});
  }
  if(release){
    assert.equal(model.apply(base,{type:'start'}).state,undefined);
    base=change(base,{type:'pull',value:def.range[2]});
  }
  for(let n=0;n<=120;n++){
    let s=base;
    const chosen=Object.fromEntries(def.controls.map((f,index)=>{
      const p=(n*(index+1)*17%121)/120;
      return [f.key,Math.round(f.min+(f.max-f.min)*p)];
    }));
    for(const [key,value] of Object.entries(chosen))s=change(s,{type:'setting',key,value});
    const parameters=Object.fromEntries(def.controls.map(f=>[f.key,chosen[f.key]/f.divisor]));
    s=change(s,{type:'start'});
    assert.equal(model.apply(s,{type:'read'}).state,undefined);
    assert.equal(model.apply(s,{type:'fit',part:def.parts[0],value:false}).state,undefined);
    assert.ok(model.observe(s,1).t>model.observe(s,0).t);
    s=change(s,{type:'complete'});
    if(Object.hasOwn(def,'duration')&&!timer)s=change(s,{type:'cursor',value:n%101});
    s=change(s,{type:'read'});
    const row=model.measure(s), A=release?s.pull/def.range[3]:0;
    assert.ok(model.validateReading(JSON.parse(JSON.stringify(s)),row));
    if(model.id==='damped'){
      const t=6*s.cursor/100,w0=tau/parameters.period,b=parameters.beta,w=Math.sqrt(w0*w0-b*b),co=Math.cos(w*t),si=Math.sin(w*t);
      close(row.time,t);
      const x=A*Math.exp(-b*t)*(w*co+b*si)/w;
      const v=-A*Math.exp(-b*t)*w0*w0*si/w;
      close(row.displacement,x);
      close(row.energy,(v*v+w0*w0*x*x)/20000);
      assert.ok(Math.abs(row.displacement)<=row.envelope+1e-9);
    }else if(model.id==='resonance'){
      const w=tau*parameters.f,w0=tau*parameters.f0, a=w0*w0-w*w,b=2*parameters.beta*w;
      close(row.amplitude,parameters.force/Math.sqrt(a*a+b*b));
      close(row.phase,180/Math.PI*Math.acos(a/Math.hypot(a,b)));
    }else if(timer){
      const w=Math.sqrt(parameters.stiffness/parameters.mass);
      const firstCrossing=Math.PI/2/w,lastCrossing=(Math.PI/2+tau*parameters.cycles)/w;
      close(row.elapsed,lastCrossing-firstCrossing);
      close(row.period,row.elapsed/parameters.cycles);
    }else if(model.id==='oscillator_energy'){
      const w=Math.sqrt(parameters.stiffness/parameters.mass),angle=tau*s.cursor/100,x=A*Math.cos(angle);
      close(row.time,angle/w);
      close(row.potential,.5*parameters.stiffness*x*x);
      close(row.kinetic,.5*parameters.mass*(w*A*Math.sin(angle))**2);
      close(row.total,row.potential+row.kinetic);
    }else if(model.id==='phase_difference'){
      const offset=parameters.phase*Math.PI/180;
      const midpoint=tau*s.cursor/100+offset/2;
      close(row.sum,2*parameters.amplitude*Math.cos(offset/2)*Math.cos(midpoint));
      assert.ok(Math.abs(row.sum-row.x1-row.x2)<8e-8);
    }else{
      const w=tau*parameters.frequency,b=parameters.damping;
      const amplitude=1/Math.sqrt((40-w*w)**2+(b*w)**2);
      const sum=Array.from({length:240},(_,i)=>b*(amplitude*w*Math.sin(i*tau/240))**2).reduce((a,c)=>a+c,0);
      close(row.power,sum/240);
    }
    count++;
  }
}
console.log(`PASS oscillator stations: ${count} independent formula, timing, state and measurement cases`);
