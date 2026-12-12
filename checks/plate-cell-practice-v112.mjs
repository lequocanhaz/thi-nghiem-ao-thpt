import assert from 'node:assert/strict';
import {buildPlateCell,plateCells} from '../dist/l3/plate-cell-practice.js';

const epsilon=8.8541878128e-12;
const near=(a,b,d=.00000051)=>assert.ok(Math.abs(a-b)<=d,[a,b,d]);
let measured=0;
for(const [id,def] of Object.entries(plateCells)){
  const p=buildPlateCell(id), isolated=def.kind==='isolated', force=def.kind==='force',layer=def.kind==='layers';
  let s=p.initial();
  function apply(action){
    const answer=p.apply(s,action);
    assert.ok(answer.state,JSON.stringify(action));
    s=answer.state;
    assert.ok(p.validate(s));
  }
  const part=key=>apply({type:'part',key});
  const bad=a=>assert.equal(p.apply(s,a).state,undefined);
  bad({type:isolated?'charge':'power'});
  for(const key of ['first','second','sensor'])part(key);
  if(layer){
    bad({type:'power'});part('sheet');part('extra');
  }
  if(force){
    bad({type:'power'});apply({type:'zero'});
  }
  for(let i=0;i<64;i++){
    const values={};
    for(const [j,[key,field]] of Object.entries(def.fields).entries()){
      const v=Math.round(field.min+(field.max-field.min)*((i*(j+5)+13*j)%64)/63);
      apply({type:'field',key,value:v});
      values[key]=v/field.scale;
    }
    if(isolated){
      bad({type:'part',key:'sheet'});apply({type:'charge'});
      bad({type:'part',key:'sheet'});apply({type:'isolate'});part('sheet');
    }else{
      if(force)apply({type:'zero'});
      apply({type:'power'});
      if(def.kind==='insert')part('sheet');
    }
    assert.equal(p.measure(s),null);
    apply({type:'read'});
    const row=p.measure(s);
    if(id==='capacitor_plate'){
      const C=epsilon*(values.area/1e4)/(values.gap/1e3)*1e12;
      near(row.capacityPF,C);near(row.chargeNC,C*values.voltage/1000);
    }else if(force){
      const E=values.voltage/(values.gap*.001);
      near(row.forceUN,epsilon*E*E*values.area*50);
    }else if(layer){
      const d=values.gap*.001, a=values.fraction*d;
      const b=d-a,k=values.dielectric, displacement=epsilon*values.voltage/(a/2+b/k);
      near(row.field1,displacement/(2*epsilon)/1000);near(row.field2,displacement/(k*epsilon)/1000);
      near(row.capacityPF,displacement*.01*1e12/values.voltage);
    }else if(isolated){
      const q=values.charge,C=values.capacity*values.dielectric;
      near(row.voltageV,1000*q/C);
      near(row.releasedNJ,.5*q*(1000*q/values.capacity-row.voltageV),.000002);
    }else{
      const C=values.base*values.dielectric;
      near(row.capacityPF,C);near(row.chargeNC,C*values.voltage/1000);
    }
    assert.ok(p.validateReading(s,row));
    if(isolated)apply({type:'reset'});
    else{
      if(def.kind==='insert')part('sheet');
      apply({type:'power'});
    }
    measured++;
  }
}
console.log(`PASS plate cells: ${measured} independent setups, field and force laws, charging isolation and archive validity`);
