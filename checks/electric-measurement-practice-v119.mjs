import assert from 'node:assert/strict';
import {instruments,specs} from '../dist/l3/electric-measurement-practice.js';

const counts={};
const near=(a,b)=>assert.ok(Math.abs(a-b)<2e-6*Math.max(1,Math.abs(b)),a+' ≠ '+b);

function board(id,settings,skip=[]){
  const b=instruments[id],spec=specs[id];
  let s=b.initial();
  const perform=(type,key,value,pattern)=>{
    const {state,message}=b.apply(s,{type,key,value});
    if(pattern){
      assert.equal(state,undefined);
      assert.match(message[1],pattern);
    }else{
      assert.ok(b.validate(state));
      s=state;
    }
  };
  assert.equal(b.measure(s),null);
  perform('read',null,null,/Fit all/);
  for(const key of spec.parts)if(!skip.includes(key))perform('part',key);
  for(const [key,value] of Object.entries(settings))perform('field',key,value);
  for(const key of spec.polar.filter(key=>!skip.includes(key))){
    perform('flip',key);
    perform('power',null,null,/cathode/);
    perform('flip',key);
  }
  perform('power',null,null,/unplugged/);
  perform('lead','red','power');
  perform('lead','blue','power');
  perform('power',null,null,/same terminal/);
  perform('lead','blue','COM');
  perform('power',null,null,/sense terminal/);
  perform('lead','red','sense');
  if(b.flyback)perform('interrupt',null,null,/Energize/);
  perform('power');
  if(b.flyback){
    perform('read',null,null,/Open the coil/);
    perform('interrupt');
  }
  perform('part','source',null,/Turn off|Reset/);
  return function sample(cursor){
    if(cursor!==undefined)perform('cursor',null,cursor);
    assert.equal(b.measure(s),null);
    perform('read');
    const row=b.measure(s);
    assert.ok(b.validateReading(s,row));
    assert.ok(!b.validateReading(s,{...row,extra:0}));
    assert.ok(!b.validateReading(s,{...row,[spec.columns[1].key]:-12345}));
    assert.equal(b.measure({...s,red:s.blue}),null);
    assert.equal(b.measure({...s,mounted:0}),null);
    assert.ok(!b.validate({...s,extra:1}));
    const repeat=b.apply(s,{type:'read'}).state;
    assert.deepEqual(row,b.measure(repeat));
    assert.ok(b.traces(s,.5).every(Number.isFinite));
    counts[id]=(counts[id]??0)+1;
    return row;
  };
}

for(let n=0;n<40;n++){
  const R=1+n%20,L=(1+n%10)/10,I0=(1+n*7%20)/10;
  const sample=board('flyback_diode',{resistance:R,inductance:L*10,initial:Math.round(I0*10)});
  const end=Math.log1p(I0*R/.7)*L/R;
  for(const cursor of [0,1,23,50,99,100]){
    const row=sample(cursor),t=end*cursor/100;
    near(row.end,end);near(row.time,t);
    // Integrate the loop ODE and both dissipated powers independently using RK4.
    let current=I0,diode=0,copper=0;
    const dt=t/256,slope=i=>-(R*i+.7)/L;
    for(let k=0;k<256;k++){
      const a=current,b=a+dt*slope(a)/2,c=a+dt*slope(b)/2,d=a+dt*slope(c);
      diode+=dt*.7*(a+2*b+2*c+d)/6;
      copper+=dt*R*(a*a+2*b*b+2*c*c+d*d)/6;
      current+=dt*(slope(a)+2*slope(b)+2*slope(c)+slope(d))/6;
    }
    near(row.current,current);
    near(row.diodeEnergy,1000*diode);
    near(row.copperHeat,1000*copper);
    near(row.diodeEnergy+row.copperHeat+500*L*row.current**2,500*L*I0**2);
  }
}

for(const threshold of [4,10,14,17,20]){
  for(const resistance of [2,20,100]){
    for(let voltage=-50;voltage<=50;voltage++){
      const q=board('diode_model',{threshold,resistance,voltage})();
      const drop=Math.min(voltage/10,threshold/20),v=voltage/10-drop;
      near(q.diode,drop);near(q.current,1000*v/resistance);near(q.power,1000*v*v/resistance);
    }
  }
}

for(const branches of [0,1,2,3]){
  const skip=['up','down'].filter((_,i)=>!(branches&(1<<i)));
  for(const peak of [1,7,20,50]){
    const sample=board('diode_clipper',{peak,resistance:100},skip);
    for(let phase=0;phase<=360;phase+=5){
      const q=sample(phase);
      const source=peak/10*Math.sin(phase*Math.PI/180);
      const clamp=source>0?(branches&1):(branches&2);
      const expected=clamp&&Math.abs(source)>.7?Math.sign(source)*.7:source;
      near(q.input,source);near(q.output,expected);near(q.current,10*(source-expected));
      assert.equal(q.branches,branches);
    }
  }
}
for(const active of [100,800,2000]){
  for(const reactiveLoad of [100,1000,2000]){
    for(let capacity=-5;capacity<=150;capacity+=5){
      const absent=capacity<0,c=absent?0:capacity;
      const q=board('power_factor',{active,reactiveLoad,capacity:absent?150:c},absent?['capacitor']:[])();
      const real=active/230,imag=reactiveLoad/230-230*100*Math.PI*c/1e6;
      const current=Math.sqrt(real**2+imag**2);
      near(q.lineCurrent,current);near(q.factor,real/current);near(q.angle,Math.atan(imag/real)*180/Math.PI);
      near(q.reactive,imag*230);near(q.idealCapacity,reactiveLoad*1e6/(230**2*100*Math.PI));
      assert.equal(q.capacity,c);
    }
  }
}
console.log('PASS',counts,Object.values(counts).reduce((a,b)=>a+b),'independent numbers, guard/edge, repeat and row validation');
