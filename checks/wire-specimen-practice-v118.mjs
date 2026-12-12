import assert from 'node:assert/strict';
import {wireProtocols,elastic_modulusPractice,resistivityPractice,wire_stretchPractice} from '../dist/l3/wire-specimen-practice.js';

const models=[elastic_modulusPractice,resistivityPractice,wire_stretchPractice];
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-10,Math.abs(b)*8e-8),`${a} ≠ ${b}`);
let measurements=0,blocked=0;
for(const model of models){
  const def=wireProtocols[model.id];
  const apply=(state,action)=>{
    const s=model.apply(state,action).state;
    assert.ok(model.validate(s),JSON.stringify(action));
    return s;
  };
  const refuse=(s,a)=>{assert.equal(model.apply(s,a).state,undefined);blocked++;};
  let installed=model.initial();
  refuse(installed,{type:'read'});
  for(const part of [...def.keys,...def.tools])installed=apply(installed,{type:'mount',part});
  if(def.mode!=='load'){
    installed=apply(installed,{type:'lead',key:'lead1',port:'A'});
    installed=apply(installed,{type:'lead',key:'lead2',port:'A'});
    refuse(installed,{type:'read'});
    installed=apply(installed,{type:'lead',key:'lead2',port:'B'});
  }
  for(let i=0;i<121;i++){
    let s=installed;
    const setup={};
    const set=(spec,j)=>{
      const value=Math.round(spec.min+(spec.max-spec.min)*(i*(17+29*j)%121)/120);
      s=apply(s,{type:'adjust',key:spec.key,value});
      setup[spec.key]=value/spec.divisor;
    };
    const specs=def.fields.filter(spec=>spec.key!=='force');
    specs.forEach(set);
    if(def.mode==='load'){
      refuse(s,{type:'read'});
      s=apply(s,{type:'zero'});
      set(def.fields[0],3);
      if(s.force)refuse(s,{type:'zero'});
    }else if(def.mode==='powered'){
      s=apply(s,{type:'power'});
      refuse(s,{type:'lead',key:'lead1',port:'off'});
      if(s.u===0){
        refuse(s,{type:'read'});
        continue;
      }
    }else{
      refuse(s,{type:'read'});
      s=apply(s,{type:'lock'});
    }
    s=apply(s,{type:'read'});
    const row=model.measure(s);
    assert.ok(model.validateReading(JSON.parse(JSON.stringify(s)),row));
    if(def.mode==='load'){
      const area=setup.area*1e-6,stress=setup.force/area,strain=stress/(setup.young*1e9);
      close(row.extension,strain*setup.length*1000);
      close(row.stress,stress/1e6);
      close(row.strain,strain*1e6);
    }else if(def.mode==='powered'){
      const R=setup.rho*1e-6*setup.length/(setup.area*1e-6), I=setup.u/R;
      close(row.resistance,setup.u/I);
      close(row.i,I);
      close(row.power,I*I*R);
    }else{
      const area=1/setup.factor;
      close(row.area,area);
      close(row.resistance,setup.base*setup.factor/area);
      close(row.ratio,row.resistance/setup.base);
    }
    measurements++;
  }
}
console.log(`PASS wire specimen: ${measurements} independent measurements and ${blocked} invalid attempts`);
