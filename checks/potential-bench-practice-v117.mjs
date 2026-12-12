import assert from 'node:assert/strict';
import {potentialBenches,potential_pointPractice,potential_pairPractice,equipotential_mapPractice,three_charge_energyPractice,
  electric_work_pathsPractice} from '../dist/l3/potential-bench-practice.js';

const models=[potential_pointPractice,potential_pairPractice,equipotential_mapPractice,three_charge_energyPractice,electric_work_pathsPractice];
const k=8.9875517923;
const close=(a,b,tol=8e-8)=>assert.ok(Math.abs(a-b)<=Math.max(2e-8,Math.abs(b)*tol),`${a} ≠ ${b}`);
const potential=(q,r)=>k*q/r;
let count=0,refused=0;
function work(a,b,y){
  const path=[[a,0],[(a+b)/2,y],[b,0]];
  let total=0;
  const samples=2400;
  for(const [i,[x1,y1]] of path.slice(0,2).entries()){
    const [x2,y2]=path[i+1], dx=(x2-x1)/samples,dy=(y2-y1)/samples;
    for(let n=0;n<samples;n++){
      const x=x1+(n+.5)*dx,y=y1+(n+.5)*dy;
      total+=k*(x*dx+y*dy)/(x*x+y*y)**1.5;
    }
  }
  return total;
}
for(const model of models){
  const def=potentialBenches[model.id];
  const apply=(s,action)=>{
    const next=model.apply(s,action).state;
    assert.ok(model.validate(next),JSON.stringify(action));
    return next;
  };
  let installed=model.initial();
  assert.equal(model.apply(installed,{type:'read'}).state,undefined);
  if(model.id==='three_charge_energy')assert.equal(model.apply(installed,{type:'fit',part:'third',value:true}).state,undefined);
  for(const part of def.parts)installed=apply(installed,{type:'fit',part,value:true});
  for(let n=0;n<=120;n++){
    let s=installed;
    const config={};
    for(const [index,f] of def.fields.entries()){
      const x=Math.round(f.min+(f.max-f.min)*(n*(index+1)*17%121)/120);
      s=apply(s,{type:'adjust',key:f.key,value:x});
      config[f.key]=x/f.divisor;
    }
    assert.equal(model.measure(s),null);
    if(def.path){
      s=apply(s,{type:'path',route:'straight'});
      assert.equal(model.apply(s,{type:'read'}).state,undefined);
      s=apply(s,{type:'path',route:'detourDone'});
    }
    if(def.probe){
      assert.equal(model.apply(s,{type:'read'}).state,undefined);
      const [min,max]=def.probe;
      const x=model.id==='potential_pair'&&n%30===0?s.half:Math.round(min+(max-min)*(n*13%121)/120);
      const y=def.map?10+Math.round(190*(n*23%121)/120):null;
      s=apply(s,{type:'probe',x,y});
      if(model.id==='potential_pair'&&Math.abs(x)===s.half){
        assert.equal(model.apply(s,{type:'read'}).state,undefined);
        refused++;
        continue;
      }
    }
    s=apply(s,{type:'read'});
    const row=model.measure(s);
    assert.ok(model.validateReading(JSON.parse(JSON.stringify(s)),row));
    const {charge}=config,x=s.x/100,y=s.y/100;
    if(model.id==='potential_point'){
      close(row.potential,potential(charge,x));
      close(row.field,potential(charge,x*x));
      close(row.work,row.potential);
    }else if(model.id==='potential_pair'){
      const sum=potential(charge,Math.abs(x-config.half))+potential(-charge,Math.abs(x+config.half));
      close(row.potential,sum);
      assert.ok(Math.abs(row.potential-row.near-row.far)<=Math.max(5e-7,Math.abs(row.near)*1e-7,Math.abs(row.far)*1e-7));
    }else if(def.map){
      const p=(x,y)=>potential(charge,Math.hypot(x+.6,y))-potential(charge,Math.hypot(x-.6,y));
      const h=1e-5;
      close(row.potential,p(x,y));
      close(row.ex,-(p(x+h,y)-p(x-h,y))/(2*h),2e-6);
      close(row.ey,-(p(x,y+h)-p(x,y-h))/(2*h),2e-6);
    }else if(def.path){
      close(row.straightWork,work(config.start,config.end,0),6e-6);
      close(row.detourWork,work(config.start,config.end,config.detour),1.5e-5);
    }else{
      const pair=charge*potential(charge,config.side);
      const insert=config.third*(potential(charge,config.side)+potential(charge,config.side));
      close(row.energy,pair+insert);
      close(row.workThird,insert);
      close(row.pairEnergy,pair);
    }
    count++;
  }
}
console.log(`PASS potential apparatus: ${count} independent numeric cases, ${refused} source singularities rejected, and state round trips`);
