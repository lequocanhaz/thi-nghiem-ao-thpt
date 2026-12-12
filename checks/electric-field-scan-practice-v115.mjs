import assert from 'node:assert/strict';
import {fieldSources,charged_ringPractice,charged_rodPractice,charged_diskPractice,charged_solid_spherePractice,charged_planePractice}
  from '../dist/l3/electric-field-scan-practice.js';

const models=[charged_ringPractice,charged_rodPractice,charged_diskPractice,charged_solid_spherePractice,charged_planePractice];
const K=8.9875517923;
const EPS=8.8541878128e-12;
const close=(a,b,error=2e-7)=>assert.ok(Math.abs(a-b)<=Math.max(1e-9,Math.abs(b)*error),`${a} vs ${b}`);
const testValues=spec=>Array.from(new Set([spec.min,spec.max,spec.value,
  ...[0,.3,.53,.72,.93].map(r=>Math.round(spec.min+r*(spec.max-spec.min)))]));

function verify(id,row){
  const {radius,charge,distance,density,position,length,field,potential}=row;
  const positiveField=density*1e-6/(2*EPS);
  if(id==='charged_ring'){
    const d=Math.hypot(distance,radius);
    close(field,K*charge/d**2*(distance/d));
    close(potential,K*charge/d);
    close(row.maximumAt,radius/Math.sqrt(2));
  }else if(id==='charged_rod'||id==='charged_disk'){
    let electric=0,pot=0;
    const n=4000;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      const transverse=id==='charged_disk'?radius*u:(u-.5)*length;
      const dq=id==='charged_disk'?density*1e3*Math.PI*2*u*radius**2/n:charge/n;
      const d=Math.hypot(distance,transverse);
      electric+=K*dq/d**2*distance/d;
      pot+=K*dq/d;
    }
    close(field,electric,1e-4);
    close(potential,pot,1e-4);
    if(id==='charged_rod')close(row.pointApprox,K*charge/distance**2);
    else close(row.planeApprox,positiveField);
  }else if(id==='charged_solid_sphere'){
    const active=distance<radius?charge*(distance/radius)**3:charge;
    close(row.enclosed,active);
    close(field,distance===0?0:K*active/distance**2);
    const boundary=K*charge/radius;
    close(potential,distance<radius?boundary+K*charge/(2*radius)*(1-(distance/radius)**2):K*charge/distance);
  }else{
    close(field,Math.sign(position)*positiveField);
    close(row.jump,2*positiveField);
    close(row.magnitude,Math.abs(positiveField));
  }
}

let trials=0,blocked=0;
for(const model of models){
  const def=fieldSources[model.id];
  const change=(s,a)=>{
    const next=model.apply(s,a).state;
    assert.ok(next&&model.validate(next),`${model.id} ${JSON.stringify(a)}`);
    return next;
  };
  const initial=model.initial();
  assert.equal(model.apply(initial,{type:'charge'}).state,undefined);
  assert.equal(model.apply(initial,{type:'zero'}).state,undefined);
  const fitted=change(initial,{type:'mount',value:true});
  assert.equal(model.apply(fitted,{type:'charge'}).state,undefined);
  const live=change(change(fitted,{type:'zero'}),{type:'charge'});
  assert.equal(model.apply(live,{type:'mount',value:false}).state,undefined);
  assert.equal(model.apply(live,{type:'read'}).state,undefined);
  const sweep=(s,index,coords)=>{
    if(index<def.controls.length){
      const spec=def.controls[index];
      for(const value of testValues(spec))sweep(change(s,{type:'adjust',key:spec.key,value}),index+1,coords);
      return;
    }
    for(const value of coords){
      const moved=change(s,{type:'place',value});
      assert.equal(model.measure(moved),null);
      if(model.id==='charged_plane'&&value===0){
        assert.equal(model.apply(moved,{type:'read'}).state,undefined);
        blocked++;
        continue;
      }
      const sampled=change(moved,{type:'read'});
      const row=model.measure(sampled);
      const saved=JSON.parse(JSON.stringify({sampled,row}));
      assert.ok(model.validateReading(saved.sampled,saved.row));
      verify(model.id,row);
      trials++;
    }
  };
  const positions=testValues(def.scan);
  if(def.scan.min<=0)positions.push(0);
  sweep(live,0,new Set(positions));
}
console.log(`PASS electric-field scan: ${trials} independently checked readings, ${blocked} undefined sheet positions, instrument guards and stored rows`);
