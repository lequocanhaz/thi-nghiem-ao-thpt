import assert from 'node:assert/strict';
import {buildSignalPractice,signalLayouts} from '../dist/l3/signal-bench-practice.js';

const near=(a,b,delta)=>assert.ok(Math.abs(a-b)<=delta,[a,b,delta]);
let checked=0;
for(const [id,layout] of Object.entries(signalLayouts)){
  const p=buildSignalPractice(id);
  let s=p.initial();
  function apply(action){
    const next=p.apply(s,action);
    assert.ok(next.state,JSON.stringify(action));
    s=next.state;
    assert.ok(p.validate(s));
  }
  assert.equal(p.apply(s,{type:'power'}).state,undefined);
  assert.equal(p.apply(s,{type:'zero'}).state,undefined);
  apply({type:'fit',part:'a'});
  if(id==='beat')apply({type:'fit',part:'b'});
  apply({type:'fit',part:'scope'});
  assert.equal(p.apply(s,{type:'read'}).state,undefined);
  apply({type:'zero'});
  apply({type:'power'});
  assert.equal(p.apply(s,{type:'zero'}).state,undefined);
  assert.equal(p.apply(s,{type:'fit',part:'scope'}).state,undefined);
  if(id==='harmonic_timbre'){
    apply({type:'read'});
    const row=p.measure(s);
    assert.equal(row.second,0);assert.equal(row.third,0);
    near(row.rms,Math.SQRT1_2,.00000051);
    apply({type:'power'});
    apply({type:'fit',part:'b'});
    apply({type:'power'});
  }
  for(let index=0;index<64;index++){
    const values={};
    for(const [step,[key,field]] of Object.entries(layout.params).entries()){
      const fraction=((index*(step+7)+19*step)%64)/63;
      const value=Math.round(field.min+(field.max-field.min)*fraction);
      values[key]=value/field.scale;
      apply({type:'field',key,value});
    }
    assert.equal(p.measure(s),null);
    apply({type:'read'});
    const row=p.measure(s);
    assert.ok(p.validateReading(s,row));
    assert.ok(!p.validateReading(s,{...row,[layout.columns[0].key]:-1}));
    if(id==='sound'){
      near(row.cycleMS,1000/values.f,.0000051);
      near(row.wavelengthM,343/values.f,.0000051);
      assert.equal(row.pressurePa,values.a);
    }else if(id==='beat'){
      near(row.rightHz-row.leftHz,values.difference,1e-10);
      near(row.cycleS,1/values.difference,.000051);
    }else{
      // Integrate over one cycle of the three harmonics as an independent RMS oracle.
      let energy=0;
      for(let j=0;j<48;j++){
        const phase=2*Math.PI*j/48;
        const y=Math.sin(phase)+values.second*Math.sin(2*phase)+values.third*Math.sin(3*phase);
        energy+=y*y/48;
      }
      near(row.rms,Math.sqrt(energy),.00000051);
      assert.equal(row.fundamentalHz,220);
    }
    checked++;
  }
}
console.log(`PASS signal benches: ${checked} independent readings, separate source gates, zeroing and archives`);
