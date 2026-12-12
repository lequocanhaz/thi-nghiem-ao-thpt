import assert from 'node:assert/strict';
import {fieldGeometry,loop_axisPractice,helmholtz_coilsPractice,finite_solenoidPractice,toroidPractice,compass_coilPractice}
  from '../dist/l3/field-geometry-practice.js';

const models=[loop_axisPractice,helmholtz_coilsPractice,finite_solenoidPractice,toroidPractice,compass_coilPractice];
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1e-9,Math.abs(expected)*8e-8),`${actual} ≠ ${expected}`);
const microMu=.4*Math.PI;
const ring=(current,r,z,turns)=>microMu*turns*current/(2*r)*(1+(z/r)**2)**(-1.5);
let count=0;

for(const model of models){
  const def=fieldGeometry[model.id];
  const initial=model.initial();
  assert.equal(model.measure(initial),null);
  assert.equal(model.apply(initial,{type:'power'}).state,undefined);
  assert.equal(model.apply(initial,{type:'miss'}).state,undefined);
  let setup=initial;
  const change=(state,action)=>{
    const next=model.apply(state,action).state;
    assert.ok(next,`${model.id}: ${JSON.stringify(action)}`);
    assert.ok(model.validate(next));
    return next;
  };
  for(const part of def.parts)setup=change(setup,{type:'fit',part,value:true});
  if(!def.probe){
    assert.equal(model.apply(setup,{type:'power'}).state,undefined);
    setup=change(setup,{type:'align'});
  }
  setup=change(setup,{type:'power'});
  assert.equal(model.apply(setup,{type:'fit',part:def.parts[0],value:false}).state,undefined);
  const positions=def.probe?[def.probe[0],def.probe[1],def.probe[2],Math.floor((def.probe[0]+def.probe[1])/2)]:[null];
  if(def.probe){
    assert.equal(model.apply(setup,{type:'read'}).state,undefined);
    setup=change(setup,{type:'place',value:def.probe[2]});
    assert.equal(model.apply(setup,{type:'read'}).state,undefined);
    setup=change(setup,{type:'align'});
  }
  const values=f=>Array.from(new Set([f.min,f.max,f.initial,...[.25,.5,.65,.8].map(p=>Math.round(f.min+p*(f.max-f.min)))]));
  for(const p of positions)for(const first of values(def.fields[0]))for(const second of values(def.fields[1])){
    let state=change(setup,{type:'field',key:def.fields[0].key,value:first});
    state=change(state,{type:'field',key:def.fields[1].key,value:second});
    if(def.probe)state=change(state,{type:'place',value:p});
    assert.equal(model.measure(state),null);
    state=change(state,{type:'read'});
    const reading=model.measure(state);
    assert.ok(model.validateReading(JSON.parse(JSON.stringify(state)),reading));
    const a=first/def.fields[0].scale,b=second/def.fields[1].scale,z=(p??0)/100;
    switch(model.id){
      case 'loop_axis':
        close(reading.field,ring(a,b,z,100));
        close(reading.ratio,reading.field/reading.center);
        break;
      case 'helmholtz_coils':
        close(reading.field,ring(a,b,z-b/2,100)+ring(a,b,z+b/2,100));
        close(reading.center,2*ring(a,b,b/2,100));
        break;
      case 'finite_solenoid': {
        // Numerical integration of individual ring fields, independent of the analytic antiderivative.
        const samples=2400;
        let total=0;
        for(let i=0;i<samples;i++)total+=ring(2,b,z-((i+.5)/samples-.5)*a,300/samples);
        assert.ok(Math.abs(reading.field-total)<=Math.max(1e-6,Math.abs(reading.field)*1.1e-5));
        close(reading.longApprox,microMu*600/a);
        break;
      }
      case 'toroid':
        close(reading.field,z>=.1&&z<=.3?.2*a*b/z:0);
        close(reading.inductance,.2*b*b*.05*Math.log(.3/.1)/1e3);
        break;
      case 'compass_coil':
        close(reading.angle,Math.atan(a*microMu*100/b)*180/Math.PI);
        close(reading.resultant,Math.sqrt((a*microMu*100)**2+b*b));
        break;
    }
    count++;
  }
}
console.log(`PASS v114 magnetic-field geometry: ${count} independent analytic/integration cases and model guards`);
