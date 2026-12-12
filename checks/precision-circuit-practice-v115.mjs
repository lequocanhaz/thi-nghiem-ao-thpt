import assert from 'node:assert/strict';
import {circuits,emf_compensationPractice as emf,kelvin_four_wirePractice as kelvin,
  star_deltaPractice as star} from '../dist/l3/precision-circuit-practice.js';

const close=(observed,expected)=>assert.ok(Math.abs(observed-expected)<1e-6,`${observed} vs ${expected}`);
function testBench(lab){
  let state=lab.initial();
  function transition(type, key, value, message){
    const result=lab.apply(state,{type,key,value});
    if(message){
      assert.ok(!result.state);
      assert.match(result.message?.[1]??'',message);
      return null;
    }
    assert.ok(result.state&&lab.validate(result.state),JSON.stringify(result));
    state=result.state;
    return result;
  }
  return {
    act:transition, empty:(type,key,value)=>transition(type,key,value,/required components/),
    parts(){for(const key of Object.keys(circuits[lab.id].parts))transition('part',key);},
    row(){
      transition('read');
      const row=lab.measure(state);
      assert.ok(lab.validateReading(state,row));
      assert.ok(!lab.validateReading(state,{...row,fake:0}));
      return row;
    },
    cleared(){assert.equal(lab.measure(state),null);},
  };
}
let trials=0;
for(const rail of [1,2,3]){
  for(const cartridge of [1,2,3]){
    const bench=testBench(emf),reference=[20,40,70][rail-1],ratio=[.4,1.2,1.4][cartridge-1];
    bench.empty('power');
    bench.parts();
    bench.act('field','railSetting',rail);
    bench.act('field','sampleSetting',cartridge);
    bench.act('lead','red','X');
    bench.act('lead','blue','COM');
    bench.act('power',null,null,/Reconnect/);
    bench.act('lead','red','G');
    bench.act('power');
    bench.act('contact',null,reference-2);
    bench.act('read',null,null,/zero/);
    bench.act('contact',null,reference);
    bench.act('read');
    bench.cleared();
    bench.act('power');
    bench.act('model');
    bench.act('power');
    bench.act('contact',null,Math.round(reference*ratio));
    const row=bench.row();
    close(row.emf,ratio*1.018);
    close(row.gradient,1018/reference);
    close(row.ratio,ratio);
    bench.act('contact',null,100);
    bench.cleared();
    trials++;
  }
}

for(let i=0;i<60;i++){
  const bench=testBench(kelvin),rx=1+(i*221)%500,lead=1+(i*59)%200,current=1+(i*7)%20;
  bench.parts();
  bench.act('field','sample',rx);
  bench.act('field','lead',lead);
  bench.act('field','current',current);
  bench.act('lead','forceRed','FP');
  bench.act('lead','forceBlue','FN');
  bench.act('lead','senseRed','FP');
  bench.act('lead','senseBlue','SN');
  bench.act('power',null,null,/both sense/);
  bench.act('lead','senseBlue','FN');
  bench.act('power');
  const two=bench.row();
  assert.equal(two.method,2);
  close(two.resistance,(rx+2*lead)/100);
  close(two.voltage,(rx+2*lead)*current);
  bench.act('lead','senseRed','SP',/Switch power off/);
  bench.act('power');
  bench.act('lead','senseRed','SP');
  bench.act('lead','senseBlue','SN');
  bench.act('power');
  bench.cleared();
  const four=bench.row();
  assert.equal(four.method,4);
  close(four.resistance,rx/100);
  close(four.voltage,rx*current);
  trials+=2;
}

for(let i=0;i<60;i++){
  const bench=testBench(star),values=[10+i%19*5,10+i*13%19*5,10+i*17%19*5];
  const pairs=['AB','BC','CA'];
  const products=values[0]*values[1]+values[1]*values[2]+values[2]*values[0];
  values.forEach((value,index)=>bench.act('field','r'+(index+1),value));
  for(const network of [1,2]){
    bench.parts();
    for(const [index,pair] of pairs.entries()){
      bench.act('lead','red',pair[0]);
      bench.act('lead','blue',pair[0]);
      bench.act('power',null,null,/same terminal/);
      bench.act('lead','blue',pair[1]);
      bench.act('power');
      const row=bench.row();
      assert.equal(row.model,network);
      assert.equal(row.pair,index+1);
      close(row.resistance,values[index]+values[(index+1)%3]);
      if(network===2)close(row['part'+(index+1)],products/values[(index+2)%3]);
      bench.act('power');
      trials++;
    }
    bench.act('model');
    if(network===1)bench.empty('power');
  }
}
console.log(`PASS precision circuits: ${trials} independent null calibration, Kelvin, and star–delta trials, plus invalid states`);
