import assert from 'node:assert/strict';
import {buildStringPractice,stringFamilies} from '../dist/l3/string-laboratory-practice.js';

const near=(a,b,limit=.00051)=>assert.ok(Math.abs(a-b)<=limit,[a,b,limit]);
let count=0;
for(const [id,def] of Object.entries(stringFamilies)){
  const rig=buildStringPractice(id);
  let s=rig.initial();
  function apply(action){
    const out=rig.apply(s,action);
    assert.ok(out.state,JSON.stringify(action));
    s=out.state;
    assert.ok(rig.validate(s),JSON.stringify(s));
  }
  const field=(key,value)=>apply({type:'field',key,value});
  const blocked=()=>assert.equal(rig.apply(s,{type:'launch'}).state,undefined);
  for(const part of ['driver','strand','terminal','detector']){
    blocked();
    apply({type:'fit',part});
  }
  apply({type:'probe',value:0});
  blocked();
  apply({type:'probe',value:21});
  function sample(){
    assert.equal(rig.measure(s),null);
    apply({type:'launch'});
    assert.equal(rig.apply(s,{type:'probe',value:44}).state,undefined);
    assert.equal(rig.apply(s,{type:'read'}).state,undefined);
    apply({type:'arrive'});
    apply({type:'read'});
    const row=rig.measure(s);
    assert.ok(rig.validateReading(s,row));
    count++;
    return row;
  }
  const values=Object.entries(def.fields).filter(([key])=>key!=='drive');
  for(let row=0;row<64;row++){
    const input={};
    for(const [column,[key,setting]] of values.entries()){
      const fraction=((row*(column+9)+column*17)%64)/63;
      const val=Math.round(setting.min+fraction*(setting.max-setting.min));
      field(key,val);
      input[key]=val/setting.scale;
    }
    if(id==='string_resonance'){
      const f=input.mode*Math.sqrt(input.tension*200)/(2*input.length);
      field('drive',Math.round(f*10));
      const probe=Math.round((input.mode===1?.5:1.5/input.mode)*100);
      apply({type:'probe',value:probe});
      const reading=sample();
      near(reading.frequencyHz,f);
      near(reading.wavelengthM,2*input.length/input.mode,.000051);
    }else if(id==='string_speed'){
      const v=Math.sqrt(input.tension/(input.linear/1000)), reading=sample();
      near(reading.speedMS,v);
      near(reading.timeMS,1000*reading.distanceM/v);
    }else if(id==='string_boundary'){
      const ratio=Math.sqrt(input.density2/input.density1);
      const coefficient=(1-ratio)/(1+ratio),reading=sample();
      near(reading.reflectionAmplitude,coefficient,.0000051);
      near(reading.reflectedPercent,100*coefficient**2,.000051);
      near(reading.reflectedPercent+reading.transmittedPercent,100);
    }else if(id==='bead_scattering'){
      const factor=Math.PI*input.mass*input.frequency/input.impedance;
      const reading=sample();
      near(reading.reflectedPercent,100*factor**2/(1+factor**2),.000051);
      near(reading.phaseDegrees,180-Math.atan(1/factor)*180/Math.PI);
    }else{
      const force=input.tension, massDensity=input.density*.001, velocity=Math.sqrt(force/massDensity);
      const work=input.amplitude**2*4*Math.PI**2*input.frequency**2*massDensity*velocity*.0005;
      const reading=sample();
      near(reading.powerMW,work,.0000051);
    }
  }
}
console.log(`PASS string laboratory: ${count} independent measurements, setup, repeat, locking and record checks`);
