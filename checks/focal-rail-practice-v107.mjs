import assert from 'node:assert/strict';
import {lens_powerPractice as lens,lenses_contactPractice as pair,spotGapMm} from '../dist/l3/focal-rail-practice.js';

const round=(n,d)=>Number(n.toFixed(d))||0;
function run(practice,contact){
  let s=practice.initial();
  const act=(type,value)=>{
    const change=practice.apply(s,{type,value});
    assert.ok(change.state,JSON.stringify({type,value,message:change.message}));
    s=change.state;
    assert.ok(practice.validate(s));
  };
  const blocked=()=>assert.equal(practice.apply(s,{type:'read'}).state,undefined);
  blocked();
  for(const type of ['source','first','screen','power'])act(type);
  if(contact){
    blocked();
    act('second');
    blocked();
    act('clamped');
  }
  function reading(power){
    const distance=power>0?Math.round(1000/power):null;
    if(distance===null){
      act('screenTenth',170);
      blocked();
      act('screenTenth',100);act('read');
      assert.equal(practice.measure(s),null);
      act('screenTenth',300);act('read');
      assert.equal(s.near.gap,round(40*(1-power*.10),1));
      assert.equal(s.far.gap,round(40*(1-power*.30),1));
    }else{
      act('screenTenth',Math.min(2000,distance+25)===distance?distance-25:Math.min(2000,distance+25));
      blocked();
      act('screenTenth',distance);
      act('read');
    }
    const row=practice.measure(s);
    assert.ok(practice.validateReading(s,row));
    assert.ok(!practice.validateReading(s,{...row,powerD:row.powerD+1}));
    const exact=distance===null?(round(40*(1-power*.10),1)-round(40*(1-power*.30),1))/8:1000/distance;
    if(distance===null)assert.ok(Math.abs(exact-power)<=.0125001);
    assert.equal(row.powerD,round(exact,3));
    if(contact)assert.equal(row.focusSide,Math.sign(power));
    else assert.equal(row.focusCm,round(100/exact,2));
  }
  let count=0;
  if(contact){
    for(let p1=-20;p1<=20;p1++){
      for(let p2=-20;p2<=20;p2++){
        act('powerFirst',p1);act('powerSecond',p2);
        // Returning to the same cartridge pair may retain old measurements.
        act('power');act('power');
        reading((p1+p2)/2);
        count++;
      }
    }
    act('clamped');
    blocked();
  }else{
    for(let f=-100;f<=100;f++){
      if(Math.abs(f)<5)continue;
      act('focalCm',f);
      reading(100/f);
      count++;
    }
    assert.equal(practice.apply(s,{type:'focalCm',value:0}).state,undefined);
  }
  return count;
}

assert.equal(spotGapMm(4,25),0);
assert.equal(spotGapMm(4,100),120); // Crossed rays separate again past the focus.
assert.equal(spotGapMm(-4,30),88);
console.log(`PASS focal rail: ${run(lens,false)} single-lens and ${run(pair,true)} contact-pair readings, wrong positions, endpoints and archives`);
