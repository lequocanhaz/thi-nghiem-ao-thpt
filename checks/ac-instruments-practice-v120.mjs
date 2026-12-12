import assert from 'node:assert/strict';
import {instruments,scopeData} from '../dist/l3/ac-instruments-practice.js';

const {PI:pi}=Math;
const near=(actual,expected)=>assert.ok(Number.isFinite(actual)&&
  Math.abs(actual-expected)<1e-7*Math.max(1,Math.abs(expected)),actual+' ≠ '+expected);
const counts={};
function bench(id,values){
  const m=instruments[id];
  let s=m.initial();
  function act(type,key,value,rejection){
    const result=m.apply(s,{type,key,value});
    if(rejection){
      assert.equal(result.state,undefined);
      assert.match(result.message[1],rejection);
    }else{
      assert.ok(m.validate(result.state),JSON.stringify({id,key,value,result}));
      s=result.state;
    }
  }
  assert.equal(m.measure(s),null);
  act('read',null,null,/Fit/);
  if(id==='transformer')act('part','core',null,/windings/);
  for(const key of m.parts)act('part',key);
  if(id==='transformer')act('part','n1',null,/yoke/);
  act('power',null,null,/unplugged/);
  act('lead','red','power');act('lead','blue','power');
  act('power',null,null,/same terminal/);
  act('lead','blue','COM');
  act('power',null,null,/Wrong probe/);
  act('lead','red','sense');
  for(const [key,raw] of Object.entries(values))act('field',key,raw);
  for(const [key,f] of Object.entries(m.fields)){
    for(const value of [f.min-f.step,f.min+.5,f.max+f.step,NaN]){
      act('field',key,value,/range/);
      assert.ok(!m.validate({...s,[key]:value}));
    }
  }
  act('power');
  act('part','source',null,/Switch off/);
  if(m.action){
    act('read',null,null,/Trigger|Sweep|buffer/);
    assert.equal(m.measure(s),null);
    act('acquire');
  }
  assert.ok(!m.validate({...s,red:'COM'}));
  assert.ok(!m.validate({...s,mounted:0}));
  assert.equal(m.measure(s),null);
  return {act,sample(value){
    if(value!==undefined)act('field',m.dial,value);
    assert.equal(m.measure(s),null);
    act('read');
    const row=m.measure(s);
    assert.ok(m.validateReading(s,row));
    assert.ok(!m.validateReading(s,{...row,[m.columns[1].key]:-99}));
    assert.ok(!m.validateReading(s,{...row,extra:10}));
    act('read');
    assert.deepEqual(m.measure(s),row);
    if(!counts[id])assert.ok(scopeData(m,s).every(pair=>pair.every(Number.isFinite)));
    counts[id]=(counts[id]||0)+1;
    return row;
  }};
}

for(let n=0;n<65;n++){
  const f=5+n*7%46,u0=2+n*11%23,resistance=5+n*13%46,phase=(n%13)*15;
  const device=bench('ac',{f,u0,resistance,phase});
  for(const t of [0,1,25,n*31%601,600]){
    const q=device.sample(t),u=u0*Math.sin(pi/2+2*pi*(f/10)*(t/100)+phase*pi/180);
    near(q.voltage,u);near(q.i,u/resistance);
    near(q.period,10/f);near(q.rms,u0/Math.sqrt(2));near(q.power,u0**2/(2*resistance));
  }
}
for(let n=0;n<80;n++){
  for(const id of ['rlc_resonance','rlc_bandwidth']){
    const filter=id==='rlc_bandwidth',capacity=filter?10+5*(n*5%39):10+10*(n%20);
    const inductance=filter?5+n*7%46:5+5*(n*17%20),resistance=filter?5+n*7%96:2+n*5%99;
    const device=bench(id,{capacity,inductance,resistance});
    const L=inductance/100,C=capacity*1e-6,f0=1/(2*pi*Math.sqrt(L*C));
    for(const frequency of filter?[10,70,100,500]:[10,50,52,200]){
      const q=device.sample(frequency),w=2*pi*frequency;
      const Z=Math.sqrt(resistance**2+((w*w*L*C-1)/(w*C))**2);
      near(q.resonance,f0);
      if(filter){
        near(q.gain,resistance/Z);near(q.quality,2*pi*f0*L/resistance);
        near(q.bandwidth,f0/q.quality);near(q.upper-q.lower,q.bandwidth);
        near(q.upper*q.lower,f0*f0);
        for(const cutoff of [q.lower,q.upper]){
          const a=cutoff*2*pi;
          near(Math.abs(a*L-1/(a*C)),resistance);
        }
      }else{
        near(q.current,12/Z);near(q.impedance,Z);
        near(q.phase,Math.atan((w*w*L*C-1)/(w*C*resistance))*180/pi);
      }
    }
  }
}
for(const [i,C] of [5,10,20].entries()){
  for(const reference of [5,10,20]){
    for(const frequency of [10,20,50,100,1000]){
      const r2=400,r1=r2*C/reference;
      const b=bench('ac_capacitance_bridge',{sample:i+1,r1:r1+100,r2,frequency,reference});
      b.act('read',null,null,/unbalanced/);
      const q=b.sample(r1);
      near(q.unknown,C/100);near(q.imbalance,0);
      near(q.reactance,1e8/(2*pi*frequency*C));near(q.ratio,C/reference);
    }
  }
}
for(let n=0;n<151;n++){
  const n1=50+10*(n*11%46),n2=50+10*(n*17%46),u1=2+n*5%23,load=5+5*(n%20);
  const b=bench('transformer',{n1,n2,u1,load});
  b.act('field','n2',50,/Switch off/);
  const q=b.sample();
  near(q.u2*n1,u1*n2);near(q.i2,q.u2/load);near(q.power,q.u2**2/load);near(q.i1,q.power/q.u1);
  const r1=10+10*(n*11%100),r2=10+10*(n*9%100),voltage=n*7%49;
  const v=bench('meter_loading',{r1,r2,voltage});
  for(const meter of [100,1000,10000]){
    const row=v.sample(meter);
    // Kirchhoff current equation at the junction, independent of the implementation's parallel formula.
    const measured=(voltage/2/r1)/(1/r1+1/r2+1/meter),unloaded=(voltage/2/r1)/(1/r1+1/r2);
    near(row.measured,measured);near(row.trueValue,unloaded);
    near(row.error,voltage===0?0:100*(unloaded-measured)/unloaded);
  }
}
console.log('PASS',counts,Object.values(counts).reduce((a,b)=>a+b),'independent values, mounting, probe, null, boundary and repeat tests');
