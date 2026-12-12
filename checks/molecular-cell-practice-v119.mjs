import assert from 'node:assert/strict';
import {molecularProtocols,kineticPractice,maxwell_distributionPractice,two_level_boltzmannPractice,brownian_motionPractice}
  from '../dist/l3/molecular-cell-practice.js';

const models=[kineticPractice,maxwell_distributionPractice,two_level_boltzmannPractice,brownian_motionPractice];
const k=1.380649e-23,R=8.314462618,e=1.602176634e-19;
const close=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(2e-9,Math.abs(b)*1e-7),`${a} ≠ ${b}`);
let cases=0, guards=0;
for(const model of models){
  const def=molecularProtocols[model.id], brown=model.id==='brownian_motion';
  const refuse=(s,a)=>{assert.equal(model.apply(s,a).state,undefined);guards++;};
  const change=(s,a)=>{
    const next=model.apply(s,a).state;
    assert.ok(model.validate(next),JSON.stringify(a));
    return next;
  };
  let setup=model.initial();
  refuse(setup,{type:'start'});
  for(const part of def.parts)setup=change(setup,{type:'fit',part});
  if(brown){
    refuse(setup,{type:'start'});
    setup=change(setup,{type:'focus'});
  }
  for(let n=0;n<=120;n++){
    let s=setup;
    const args={};
    for(const [i,f] of def.fields.entries()){
      const value=Math.round(f.min+(f.max-f.min)*((n*(17+26*i)%121)/120));
      s=change(s,{type:'adjust',key:f.key,value});
      args[f.key]=value/f.divisor;
    }
    s=change(s,{type:'start'});
    refuse(s,{type:'read'});
    refuse(s,{type:'fit',part:def.parts[0]});
    s=change(s,{type:'complete'});
    s=change(s,{type:'read'});
    const row=model.measure(s);
    assert.ok(model.validateReading(JSON.parse(JSON.stringify(s)),row));
    if(model.id==='kinetic'){
      close(row.energyZJ,1.5*k*args.temp*1e21);
      close(row.rms,Math.sqrt(3*R*args.temp/(args.molar*.001)));
    }else if(model.id==='maxwell_distribution'){
      const sigma=Math.sqrt(R*args.temperature/(args.molarMass*.001));
      close(row.density,Math.sqrt(2/Math.PI)*(args.speed/sigma)**2*Math.exp(-.5*(args.speed/sigma)**2)/sigma);
      close(row.rms,sigma*Math.sqrt(3));
      close(row.mostProbable,sigma*Math.sqrt(2));
    }else if(model.id==='two_level_boltzmann'){
      const weight=args.degeneracy/Math.exp(args.gap*.001*e/(k*args.temperature));
      close(row.ratio,weight);
      close(row.upper,weight/(1+weight));
      close(row.mean,row.upper*args.gap);
    }else{
      close(row.sample,row.x**2+row.y**2+row.z**2);
      close(row.msd,6*args.diffusion*args.t);
      assert.deepEqual(model.measure(s),model.measure(JSON.parse(JSON.stringify(s))));
    }
    cases++;
  }
}

const sample=brownian_motionPractice.initial();
const t=4,D=1.2;
let sum=0;
for(let seed=1;seed<=100;seed++){
  const r=brownian_motionPractice.observe(sample,{t,seed,diffusion:D});
  sum+=r.sample;
}
assert.ok(Math.abs(sum/100/(6*D*t)-1)<.18,sum/100);
console.log(`PASS molecular cells: ${cases} independent checks, ${guards} setup/acquisition guards, and a 100-seed Brownian ensemble`);
