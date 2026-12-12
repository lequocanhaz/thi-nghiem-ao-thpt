import assert from 'node:assert/strict';
import {fabry_perotPractice,fringe_visibilityPractice,interferometerLabs,interferometerObservation,
  interferometerSignal,michelsonPractice} from '../dist/l3/interferometer-lab-practice.js';

const near=(actual,expected,limit=5.1e-9)=>assert.ok(Math.abs(actual-expected)<=limit,[actual,expected,limit]);
let count=0;
for(const p of [michelsonPractice,fabry_perotPractice,fringe_visibilityPractice]){
  const spec=interferometerLabs[p.id];
  let state=p.initial();
  function apply(action){
    const output=p.apply(state,action);
    assert.ok(output.state,JSON.stringify(action));
    state=output.state;
    assert.ok(p.validate(state));
  }
  for(const part of spec.parts){
    assert.equal(p.apply(state,{type:'read'}).state,undefined);
    apply({type:'fit',part});
  }
  apply({type:'power'});
  assert.equal(p.apply(state,{type:'read'}).state,undefined);
  apply({type:'align'});
  if(p===michelsonPractice){
    assert.equal(p.apply(state,{type:'zero'}).state,undefined);
    apply({type:'setting',key:'mirror',value:0});
    apply({type:'zero'});
  }
  const inputs=Object.entries(spec.fields);
  for(let i=0;i<125;i++){
    const use=[i%5,Math.floor(i/5)%5,Math.floor(i/25)%5],values={};
    for(const [position,[key,f]] of inputs.entries()){
      const value=Math.round(f.min+(f.max-f.min)*use[position]/4);
      apply({type:'setting',key,value});
      values[key]=value/f.scale;
    }
    assert.equal(p.measure(state),null);
    if(p===fringe_visibilityPractice){
      assert.equal(p.apply(state,{type:'read'}).state,undefined);
      apply({type:'scan'});
      assert.equal(p.apply(state,{type:'fit',part:'armA'}).state,undefined);
      assert.equal(p.apply(state,{type:'read'}).state,undefined);
      apply({type:'finish'});
    }
    apply({type:'read'});
    const row=p.measure(state);
    assert.ok(p.validateReading(state,row));
    assert.ok(!p.validateReading(state,{...row,[p.columns[1].key]:-2}));
    const signal=interferometerSignal(p.id,state,0);
    if(p===michelsonPractice){
      const path=2*values.mirror,lambda=values.wavelength*.001;
      const fringes=path/lambda,fieldSum=1+Math.cos(2*Math.PI*fringes);
      near(row.pathUm,path);near(row.fringes,fringes,5.1e-8);
      near(row.intensity,fieldSum/2);near(row.intensity,signal);
    }else if(p===fabry_perotPractice){
      const r=values.reflectivity,phase=4*Math.PI*values.gap/(values.wavelength*.001);
      // Sum the series of complex fields from 182 passes as an independent Airy oracle.
      let re=0,im=0,scale=1-r;
      for(let k=0;k<182;k++){
        re+=scale*Math.cos(phase*k);im+=scale*Math.sin(phase*k);scale*=r;
      }
      near(row.transmission,re*re+im*im);near(row.transmission,signal);
      near(row.freeRangeTHz,299792458/(2*values.gap*1e6),5.1e-7);
      const finesse=interferometerObservation(p.id,state).finesse;
      if(r<3-2*Math.sqrt(2))assert.equal(finesse,null);
      else assert.ok(finesse>1);
    }else{
      const coherence=Math.exp(-.5*(values.path/values.coherence)**2);
      const target=2*Math.sqrt(values.ratio)/(1+values.ratio)*coherence;
      near(row.visibility,target);
      near(row.maximum,signal);
      near(row.minimum,interferometerSignal(p.id,state,.5));
      near(row.visibility,(row.maximum-row.minimum)/(row.maximum+row.minimum),1.6e-8);
    }
    count++;
  }
  apply({type:'fit',part:'armA'});
  assert.equal(state.aligned,false);
  assert.equal(state.zero,false);
  assert.equal(p.measure(state),null);
}
console.log(`PASS v112 interferometer laboratory: ${count} analytic and field-sum checks, alignment, zero or sweep gates, and saved readings`);
