import assert from 'node:assert/strict';
import {diodeBenches,diodePractices} from '../dist/l3/diode-bench-practice.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<Math.max(1,Math.abs(expected))*2e-6,
  `${actual} != ${expected}`);
const {half_rectifier:half,bridge_rectifier:bridge,rectifier_filter:filter,zener_regulator:zener}=diodePractices;
function bench(practice,values){
  const config=diodeBenches[practice.id];
  let state=practice.initial();
  function act(type,key,value,message){
    const result=practice.apply(state,{type,key,value});
    if(message){
      assert.equal(result.state,undefined);
      assert.match(result.message[1],message);
    }else{
      state=result.state;
      assert.ok(state&&practice.validate(state));
    }
  }
  act('power',null,null,/Fit all/);
  for(const key of config.parts.filter(key=>key!==config.optional))act('part',key);
  for(const [key,value] of Object.entries(values))act('field',key,value);
  act('power',null,null,/unplugged/);
  act('lead','red','output');
  act('lead','blue','output');
  act('power',null,null,/same terminal/);
  act('lead','blue','COM');
  if(!config.optional){
    act('flip',config.polar[0]);
    act('power',null,null,/polarity/);
    act('flip',config.polar[0]);
  }
  act('power');
  assert.equal(practice.measure(state),null);
  act('flip',config.polar[0],null,/Switch off/);
  return {act,observe:()=>practice.observe(state),row(cursor){
    if(cursor!==undefined)act('cursor',null,cursor);
    act('read');
    const reading=practice.measure(state);
    assert.ok(practice.validateReading(state,reading));
    assert.ok(!practice.validateReading(state,{...reading,unapproved:0}));
    return reading;
  }};
}

const integrated=Array.from({length:4096},(_,i)=>Math.max(0,12*Math.abs(Math.sin(Math.PI*(i+.5)/4096))-1.4))
  .reduce((sum,value)=>sum+value,0)/4096;
let trials=0;
for(let i=0;i<40;i++){
  for(const practice of [half,bridge]){
    const peak=4+i*11%37,resistance=10+(i*13%39)*5,frequency=10+(i*7%26)*2;
    const b=bench(practice,{peak,resistance,frequency});
    const full=practice===bridge,drop=full?1.4:.7;
    for(const cursor of [0,25,90,215,270,360]){
      const phase=cursor/360,input=peak*.5*Math.sin(2*Math.PI*phase),signedOutput=full?Math.abs(input):input;
      const expected=signedOutput>drop?signedOutput-drop:0;
      const row=b.row(cursor);
      close(row.output,expected);
      close(row.current,1000*expected/resistance);
      close(row.time,phase/frequency);
      if(full)assert.equal(row.path,expected===0?0:input>0?1:2);
      trials++;
    }
  }
  const capacity=100+(i*31%39)*50,resistance=500+(i*7%46)*100,frequency=40+(i*3%11)*2;
  const f=bench(filter,{capacity,resistance,frequency});
  const bare=f.row(90);
  close(bare.mean,integrated);
  close(bare.ripple,10.6);
  assert.equal(bare.capacity,0);
  trials++;
  f.act('power');
  f.act('part','capacitor');
  f.act('flip','capacitor');
  f.act('power',null,null,/polarity/);
  f.act('flip','capacitor');
  f.act('power');
  const cap=f.row(90);
  const RC=resistance*capacity/1e6;
  // Mean = peak minus half the ripple, with ripple from discharge over half a period.
  const average=10.6*(4*frequency*RC)/(4*frequency*RC+1);
  close(cap.mean,average);
  close(cap.ripple,average/(2*frequency*RC));
  close(cap.output,10.6);
  assert.ok(cap.ripple<bare.ripple);
  trials++;
}

for(const [series,load] of [[100,10000],[330,2000],[1000,500],[750,1200],[260,9500]]){
  const b=bench(zener,{series,load,input:10});
  for(let raw=10;raw<=40;raw++){
    const supply=raw*.5;
    b.act('field','input',raw);
    const divider=supply/(1+series/load),voltage=Math.min(divider,5.1);
    const excess=1000*((supply-voltage)/series-voltage/load);
    const expectedPower=5.1*Math.max(0,excess);
    if(expectedPower>500){
      b.act('read',null,null,/exceeds 0.5 W/);
      assert.equal(b.observe().output,null);
    }else{
      const row=b.row();
      close(row.output,voltage);
      close(row.power,expectedPower);
      close(row.zenerCurrent,Math.max(0,excess));
      assert.equal(row.regulated,Number(divider>=5.1));
    }
    trials++;
  }
}
console.log(`PASS diode benches: ${trials} independent half/bridge waveform, ripple and Zener ratings; rejected polarity, clips and overload`);
