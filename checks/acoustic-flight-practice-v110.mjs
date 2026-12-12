import assert from 'node:assert/strict';
import {sound_tdoaPractice,room_reverberationPractice} from '../dist/l3/acoustic-flight-practice.js';

const near=(a,b,d=.00000501)=>assert.ok(Math.abs(a-b)<=d,[a,b,d]);
let cases=0;
for(const p of [sound_tdoaPractice,room_reverberationPractice]){
  let s=p.initial();
  function apply(action){
    const next=p.apply(s,action);
    assert.ok(next.state,JSON.stringify(action));
    s=next.state;
    assert.ok(p.validate(s));
  }
  const field=(key,value)=>apply({type:'field',key,value});
  for(const part of ['source','first','second']){
    assert.equal(p.apply(s,{type:'pulse'}).state,undefined);
    apply({type:'fit',part});
  }
  assert.equal(p.apply(s,{type:'pulse'}).state,undefined);
  apply({type:'zero'});
  function sample(){
    assert.equal(p.measure(s),null);
    apply({type:'pulse'});
    assert.equal(p.apply(s,{type:'read'}).state,undefined);
    apply({type:'arrive'});
    apply({type:'read'});
    const row=p.measure(s);
    assert.ok(p.validateReading(s,row));
    cases++;
    return row;
  }
  if(p===sound_tdoaPractice){
    for(const spacing of [5,11,20,30,40]){
      for(const depth of [5,20,27,40]){
        for(const horizontal of [-30,-20,-1,0,1,20,30]){
          apply({type:'source-position',x:horizontal,y:depth});
          field('baseline',spacing);
          const row=sample(), x=horizontal/10, y=depth/10, b=spacing/20;
          const tLeft=Math.sqrt((x+b)**2+y*y)/.343,tRight=Math.sqrt((x-b)**2+y*y)/.343;
          near(row.leftMS,tLeft);near(row.rightMS,tRight);near(row.delayMS,tLeft-tRight);
        }
      }
    }
  }else{
    for(const area of [50,68,100,150,264,300]){
      for(const volume of [20,53,100,180,300]){
        for(const alpha of [5,20,40,80]){
          field('surface',area);field('volume',volume);field('absorption',alpha);
          const row=sample();
          const decay=60*(alpha/100)*area/(.161*volume);
          near(row.decayDBS,decay);near(row.reverbS,60/decay);
        }
      }
    }
  }
}
console.log(`PASS acoustic flight: ${cases} independent arrival and decay measurements, zero gate, reload-compatible states`);
