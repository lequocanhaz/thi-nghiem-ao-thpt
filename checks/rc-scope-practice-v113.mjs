import assert from 'node:assert/strict';
import {buildRcScope,rcScopes} from '../dist/l3/rc-scope-practice.js';

const near=(a,b,d=.00000051)=>assert.ok(Math.abs(a-b)<=d,[a,b,d]);
let total=0;
for(const [id,def] of Object.entries(rcScopes)){
  const rig=buildRcScope(id),sine=def.kind==='sine',step=def.kind==='step';
  let s=rig.initial();
  const action=a=>{
    const out=rig.apply(s,a);
    assert.ok(out.state,JSON.stringify(a));
    s=out.state;
    assert.ok(rig.validate(s));
  };
  const deny=a=>assert.equal(rig.apply(s,a).state,undefined);
  for(const part of ['source','filter','scope',...(step?['buffer']:[])]){
    deny({type:'power'});action({type:'fit',part});
  }
  deny({type:'power'});
  action({type:'wire',lead:'return',port:'gnd'});
  action({type:'wire',lead:'sense',port:'in'});
  deny({type:'power'});
  action({type:'wire',lead:'sense',port:def.tap});
  deny({type:'power'});
  action({type:'zero'});
  action({type:'power'});
  deny({type:'wire',lead:'return',port:'in'});
  for(let trial=0;trial<64;trial++){
    const values={};
    for(const [index,[key,field]] of Object.entries(def.fields).entries()){
      const value=Math.round(field.min+(field.max-field.min)*((trial*(index+13)+index*21)%64)/63);
      action({type:'field',key,value});
      values[key]=value/field.scale;
    }
    if(step&&trial%8===0){
      const n=rig.observe(s).tau1;
      action({type:'field',key:'tau2',value:Math.round(100*n)});
      values.tau2=n;
    }
    const fraction=((trial*13)%101)/100;
    if(!sine)action({type:'cursor',value:Math.round(100*fraction)});
    assert.equal(rig.measure(s),null);
    action({type:'read'});
    const row=rig.measure(s);
    if(sine){
      const x=2*Math.PI*values.frequency*values.resistance*values.capacity*1e-6;
      const y=(id==='rc_lowpass'?1:x)/(1+x*x)**.5;
      const phase=(id==='rc_lowpass'?0:90)-180*Math.atan(x)/Math.PI;
      near(row.gain,y);near(row.phaseDegrees,phase,.0000501);
      near(row.cutoffHz,values.frequency/x,.0000501);
    }else if(def.kind==='square'){
      const a=Math.exp(-1/(2*values.frequency*values.tau)),period=1/values.frequency;
      near(row.rippleV,12*(1-a)/(1+a));
      near(row.timeS,3*period*fraction);
      assert.ok(row.inputV===0||row.inputV===12);
    }else if(step){
      const t=6*Math.max(values.tau1,values.tau2)*fraction;
      let integral=0;
      for(let k=0;k<20000;k++){
        const dt=t/20000, u=(k+.5)*dt;
        integral+=(12*(1-Math.exp(-u/values.tau1)))*Math.exp((u-t)/values.tau2)*dt/values.tau2;
      }
      near(row.outputV,integral,.000041);
      near(row.firstV,12*(1-Math.exp(-t/values.tau1)));
    }else{
      const R=values.resistance,M=values.meter;
      const volts=12/(1+R/M),tau=values.capacity*1e-6/(1/R+1/M);
      near(row.finalV,volts);near(row.tau,tau);
      near(row.outputV,volts*(1-Math.exp(-5*fraction)));
    }
    assert.ok(rig.validateReading(s,row));
    total++;
  }
}
console.log(`PASS RC oscilloscope: ${total} independent measurements, clipped leads, wrong outputs and archives`);
