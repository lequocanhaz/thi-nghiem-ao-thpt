import assert from 'node:assert/strict';
import * as benches from '../dist/l3/vibration-bench-practice.js';
import {rigLayout} from '../dist/l3/mechanics-rig-layout.js';

const {sin,cos,hypot,sqrt,PI}=Math;
function close(actual,expected,tolerance=1e-7){
  assert.ok(Math.abs(actual-expected)<tolerance,JSON.stringify({actual,expected,tolerance}));
}
// Independent midpoint integration with 20 or more substeps per production
// RK4 step. The tolerance accounts for accumulated phase error at later times.
function reference(time,acceleration,initial=.05){
  const steps=Math.max(1,Math.ceil(time*5000)),h=time/steps;
  let x=initial,v=0;
  for(let j=0;j<steps;j++){
    const k=x+.5*h*v,r=v+.5*h*acceleration(j*h,x,v);
    x+=h*r;
    v+=h*acceleration((j+.5)*h,k,r);
  }
  return {x,v};
}
const check={
  coupled_pendulums(r){
    const common=sqrt(r.stiffness/r.mass),difference=sqrt((r.stiffness+2*r.coupling)/r.mass);
    close(r.x1+r.x2,.1*cos(r.t*common));
    close(r.x1-r.x2,.1*cos(r.t*difference));
    close(r.energy,.005*(r.stiffness+r.coupling));
  },
  u_tube_oscillation(r){
    close(r.displacement,r.amplitude*cos(r.t*sqrt(19.62/r.liquidLength)));
    close(r.difference,r.displacement*2);
    close((r.period/(2*PI))**2*19.62,r.liquidLength);
    assert.ok(Math.abs(r.difference)<r.liquidLength-.12);
  },
  vibration_absorber(r){
    // Eliminate X₂ from the force balance. The mechanical impedance added to
    // the primary mass is -m₂ω² times X₂/X₁.
    const w=2*PI*r.frequency,u=r.absorberMass*w*w,k=r.coupling,c=.1*w;
    const denom=(k-u)**2+c*c;
    const re=(k*(k-u)+c*c)/denom,im=-c*u/denom;
    const main=1/hypot(40-w*w-u*re,.5*w-u*im);
    close(r.amplitude1,main);
    close(r.amplitude2,main*hypot(re,im));
    close(r.ratio,main*hypot(40-w*w,.5*w));
  },
  base_isolation(r){
    const phase=r.phase*PI/180,a=r.transmissibility*cos(phase),b=-r.transmissibility*sin(phase);
    const offset=1-r.ratio**2,drag=2*r.damping*r.ratio;
    close(a*offset-b*drag,1);
    close(b*offset+a*drag,drag);
    close(r.relative,hypot(a-1,b));
  },
  parametric_oscillation(r){
    const k=t=>4*PI**2*(1+r.modulation*cos(2*PI*r.ratio*t));
    const {x,v}=reference(r.t,(t,x,v)=>-.12*PI*v-k(t)*x);
    close(r.stiffness,k(r.t));
    close(r.x,x,2e-5);
    close(r.v,v,1.2e-4);
    close(r.energy,.5*(v*v+k(r.t)*x*x),6e-4);
  },
  duffing(r){
    const {x,v}=reference(r.t,(t,x,v)=>r.force*cos(2*PI*r.frequency*t)-.4*v-16*x-r.cubic*x**3);
    close(r.x,x,2e-5);
    close(r.v,v,1.2e-4);
    close(r.elastic,-x*(16+r.cubic*x*x),.001);
  },
  van_der_pol(r){
    const {x,v}=reference(r.t,(_t,x,v)=>r.gain*(1-x*x)*v-4*x,r.initial);
    close(r.x,x,2e-5);
    close(r.v,v,1.2e-4);
    close(r.power,r.gain*(1-x*x)*v*v,.001);
  },
};
let total=0,guards=0;
for(const bench of Object.values(benches)){
  const {id,fields,initial,apply,measure,validate,validateReading}=bench;
  const advance=(s,type,data={})=>{
    const result=apply(s,{type,...data});
    assert.ok(validate(result.state),JSON.stringify({id,type,data,result}));
    return result.state;
  };
  function reject(s,type,data={}){
    const result=apply(s,{type,...data});
    assert.ok(!result.state&&result.message.length===2);
    guards++;
  }
  let ready=initial();
  assert.ok(validate(ready));
  reject(ready,'arm');
  reject(ready,'wrong',{key:'second'});
  for(const key of ['first','second','probe']){
    reject(ready,'start');
    ready=advance(ready,'fit',{key});
  }
  for(const f of fields){
    reject(ready,'set',{key:f.key,value:f.min+f.step*.5});
    reject(ready,'set',{key:f.key,value:f.max+f.step});
  }
  let count=0,dry=0;
  for(let i=0;i<97;i++){
    let s=ready;
    fields.forEach((f,j)=>{
      const step=(i*[7,3,17,59][j]+5*j)%(1+Math.round((f.max-f.min)/f.step));
      let value=[f.value,f.min,f.max][i]??Number((f.min+step*f.step).toFixed(6));
      if(i===3&&id==='u_tube_oscillation')value=({liquidLength:.2,amplitude:.05,t:1})[f.key];
      s=advance(s,'set',{key:f.key,value});
    });
    reject(s,'start');
    assert.equal(measure(s),null);
    s=advance(s,'arm');
    if(id==='u_tube_oscillation'&&s.params.liquidLength-2*s.params.amplitude<=.120000001){
      reject(s,'start');
      assert.equal(measure(s),null);
      dry++;
      continue;
    }
    s=advance(s,'start');
    reject(s,'latch',{id:'other'});
    reject(s,'set',{key:'t',value:0});
    assert.equal(measure(s),null);
    s=advance(s,'latch',{id});
    const row=measure(s);
    assert.ok(validateReading(s,row));
    assert.ok(!validateReading(s,{...row,[bench.columns[1].key]:-9876}));
    check[id](id==='parametric_oscillation'?{...row,v:bench.values(s.params).v}:row);
    const repeat=advance(advance(s,'start'),'latch',{id});
    assert.deepEqual(measure(repeat),row);
    for(const n of [0,.25,.5,1]){
      const {items,parts}=rigLayout(bench,s,n);
      for(const obj of items.concat(Object.values(parts))){
        const {x,y,w,h,a,d}=obj;
        assert.ok([x,y,w,h,a,d].every(Number.isFinite)&&w>=0&&h>=0&&d>0&&x>=-4.1&&x<=4.1&&y>=0&&y<=3.9,
          JSON.stringify({id,obj,n,row}));
      }
    }
    count++;
  }
  total+=count;
  console.log('PASS',id,count,'independent response, extreme and repeat cases,',dry,'blocked levels');
}
console.log('PASS vibration benches',total,'trials and',guards,'rejected actions');
