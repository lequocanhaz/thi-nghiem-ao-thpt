import assert from 'node:assert/strict';
import {bands,buildAcousticPractice,pressureShape} from '../dist/l3/acoustic-resonance-practice.js';

let cases=0;
for(const id of ['open_pipe','closed_pipe','helmholtz']){
  const closed=id==='closed_pipe',bottle=id==='helmholtz', rig=buildAcousticPractice(id);
  let state=rig.initial();
  function apply(action){
    const transition=rig.apply(state,action);
    assert.ok(transition.state,JSON.stringify(action));
    state=transition.state;
    assert.ok(rig.validate(state),JSON.stringify(state));
  }
  const field=(key,value)=>apply({type:'field',key,value});
  const scan=()=>rig.apply(state,{type:'scan'});
  for(const part of ['body','speaker','microphone']){
    assert.equal(scan().state,undefined);
    apply({type:'mount',part});
  }
  if(!bottle){
    apply({type:'cap',value:'right'});
    assert.equal(scan().state,undefined);
    apply({type:'cap',value:closed?'left':'off'});
  }
  apply({type:'pickup',value:bottle?0:100});
  assert.equal(scan().state,undefined);
  const sample=frequency=>{
    const range=bands.findIndex(({min,max})=>min<=frequency&&max>=frequency);
    assert.ok(range>=0,frequency);
    apply({type:'band',value:range});
    apply({type:'scan'});
    const row=rig.measure(state);
    assert.ok(rig.validateReading(state,row));
    assert.ok(!rig.validateReading(state,{...row,frequencyHz:row.frequencyHz+.5}));
    assert.ok(Math.abs(row.frequencyHz-frequency)<=.0050001,[row,frequency]);
    cases++;
    return row;
  };
  if(bottle){
    apply({type:'pickup',value:50});
    for(const volume of [2,4,10,20,30,42,50]){
      for(const radius of [5,8,10,15,20]){
        for(const neck of [10,20,30,55,80,100]){
          field('volume',volume);
          field('radius',radius);
          field('neck',neck);
          const radiusM=radius*.001, lengthM=neck*.001+1.7*radiusM;
          const frequency=343*Math.sqrt(Math.PI*radiusM**2/(volume*.0001*lengthM))/(2*Math.PI);
          const row=sample(frequency);
          assert.ok(Math.abs(row.effectiveCm-lengthM*100)<=.0050001);
        }
      }
    }
  }else{
    for(const length of [20,25,35,50,80,100,150,240,300]){
      for(let mode=1;mode<=(closed?5:6);mode++){
        field('length',length);
        field('mode',mode);
        const pickup=closed?0:Math.round(50/mode);
        apply({type:'pickup',value:pickup});
        const harmonic=closed?2*mode-1:mode;
        const wavelength=(closed?4:2)*length/(100*harmonic);
        const row=sample(343/wavelength);
        assert.ok(Math.abs(row.wavelengthM-wavelength)<=.00005001);
        assert.equal(row.harmonic,harmonic);
        assert.ok(Math.abs(pressureShape(id,mode,1))<1e-14);
        if(!closed)assert.equal(pressureShape(id,mode,0),0);
      }
    }
  }
  apply({type:'band',value:state.band===3?0:3});
  assert.equal(scan().state,undefined);
}
console.log(`PASS acoustic resonance: ${cases} independent peaks, end conditions, probe nodes, scan ranges and archives`);
