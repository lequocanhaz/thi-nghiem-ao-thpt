import assert from 'node:assert/strict';
import {spring_parallelPractice,spring_seriesPractice} from '../dist/l3/paired-springs-practice.js';

let measured=0,blocked=0;
for(const practice of [spring_parallelPractice,spring_seriesPractice]){
  const series=practice===spring_seriesPractice;
  let state=practice.initial();
  function apply(action){
    const result=practice.apply(state,action);
    assert.ok(result.state,JSON.stringify(action));
    state=result.state;
    assert.ok(practice.validate(state));
  }
  const attempt=action=>practice.apply(state,action);
  assert.ok(!attempt({type:'read'}).state);
  for(const part of ['a','b','pair'])apply({type:'fit',part});
  for(const k1 of [10,30,44,75,100]){
    for(const k2 of [10,26,50,80,100]){
      for(const mass of [20,51,100,245,350,500]){
        for(const [key,value] of Object.entries({k1,k2,mass}))apply({type:'set',key,value});
        assert.ok(!attempt({type:'read'}).state);
        apply({type:'zero'});
        apply({type:'load'});
        const force=9.81*mass/100;
        const displacement=series?force/k1+force/k2:force/(k1+k2);
        assert.ok(!attempt({type:'zero'}).state);
        if(displacement>.5){
          assert.ok(!attempt({type:'read'}).state);
          apply({type:'range'});
          blocked++;
        }
        apply({type:'read'});
        const row=practice.measure(state);
        assert.ok(Math.abs(row.loadN-force)<.000051);
        assert.ok(Math.abs(row.extensionM-displacement)<.000501);
        assert.ok(Math.abs(row.effectiveNm-row.loadN/row.extensionM)<.00501);
        assert.ok(practice.validateReading(state,row));
        if(state.long)apply({type:'range'});
        apply({type:'load'});
        measured++;
      }
    }
  }
}
console.log(`PASS paired springs: ${measured} independent static readings and ${blocked} short-range overflows`);
