import assert from 'node:assert/strict';
import {coilResponses,coilPractices} from '../dist/l3/coil-response-practice.js';

const {rl_response:rl,lc_oscillator:lc,rlc_free:rlc,inductor_energy:energy}=coilPractices;
const close=(got,expected)=>assert.ok(Math.abs(got-expected)<Math.max(1,Math.abs(expected))*2e-6,`${got} != ${expected}`);
function bench(practice,fields){
  let state=practice.initial();
  function use(type,key,value,message){
    const result=practice.apply(state,{type,key,value});
    if(message){
      assert.equal(result.state,undefined);
      assert.match(result.message[1],message);
      return;
    }
    state=result.state;
    assert.ok(state&&practice.validate(state));
  }
  use('trigger',null,null,/Fit all/);
  for(const part of coilResponses[practice.id].parts)use('part',part);
  for(const [key,value] of Object.entries(fields))use('field',key,value);
  use('trigger',null,null,/unplugged/);
  use('lead','red','sense');use('lead','blue','sense');
  use('trigger',null,null,/same terminal/);
  use('lead','blue','COM');
  if(practice.charger){
    use('trigger',null,null,/Charge the capacitor/);
    use('charge');
    use('read',null,null,/charged/);
  }
  use('trigger');
  assert.equal(practice.measure(state),null);
  use('lead','red','X',/Reset/);
  return {use,state:()=>state,row(cursor){
    if(cursor!==undefined)use('cursor',null,cursor);
    use('read');
    const result=practice.measure(state);
    assert.ok(practice.validateReading(state,result));
    assert.ok(!practice.validateReading(state,{...result,outside:0}));
    return result;
  }};
}

function rkVoltage(resistance,inductance,capacity,seconds){
  // Integrate the independent state equations for capacitor voltage and coil current.
  const c=capacity*1e-6,step=seconds/8192;
  let v=6,i=0;
  function derivative(voltage,current){
    return [current/c,(-voltage-resistance*current)/inductance];
  }
  for(let k=0;k<8192;k++){
    const a=derivative(v,i),b=derivative(v+step*a[0]/2,i+step*a[1]/2);
    const m=derivative(v+step*b[0]/2,i+step*b[1]/2),d=derivative(v+step*m[0],i+step*m[1]);
    v+=step*(a[0]+2*b[0]+2*m[0]+d[0])/6;
    i+=step*(a[1]+2*b[1]+2*m[1]+d[1])/6;
  }
  return [v,i];
}

let trials=0;
for(let i=0;i<60;i++){
  const inductance=1+i*7%20,resistance=2+i*13%99,voltage=i*17%49;
  const r=bench(rl,{inductance,resistance,voltage});
  const tau=inductance/(10*resistance);
  for(const fraction of [0,20,100]){
    const row=r.row(fraction),expected=voltage/(2*resistance)*(1-Math.exp(-fraction*.05));
    close(row.time,tau*fraction*.05);
    close(row.current,expected);
    close(row.energy,50*inductance*expected**2);
    close(row.timeConstant,tau);
    trials++;
  }
  r.use('reset');
  assert.equal(rl.measure(r.state()),null);
  const capacity=10+(i*9%100)*10,c=bench(lc,{inductance,capacity,voltage}),base=capacity*voltage**2/8000;
  for(const fraction of [0,25,50,100]){
    const row=c.row(fraction),angle=2*Math.PI*fraction/100;
    close(row.electric+row.magnetic,base);
    close(row.electric,base*Math.cos(angle)**2);
    close(row.capV,voltage*.5*Math.cos(angle));
    close(row.current,-voltage*.5*Math.sqrt(capacity*1e-5/inductance)*Math.sin(angle));
    close(row.frequency,1/(2*Math.PI*Math.sqrt(inductance*capacity*1e-7)));
    trials++;
  }
  const amount=10+10*(i*19%50),e=bench(energy,{inductance:amount,current:0});
  for(const set of [0,10,20,50]){
    e.use('field','current',set);
    const row=e.row(),current=set/10;
    close(row.fluxLink,amount*current);
    close(row.energy,current*row.fluxLink*.5);
    trials++;
  }
}
const regimes=new Set();
for(const [resistance,inductance,capacity] of [[1,20,100],[40,5,500],[80,2,500],[280,2,500],[400,1,1000],
  [200,5,200],[160,10,1000],[100,1,250],[50,13,250],[400,20,1000]]){
  const b=bench(rlc,{resistance,inductance,capacity});
  for(const cursor of [0,7,25,60,100]){
    const row=b.row(cursor),r=resistance/2,L=inductance/10;
    const t=rlc.observed(b.state()).time,[v,i]=rkVoltage(r,L,capacity,t);
    const critical=2*Math.sqrt(L/(capacity*1e-6));
    close(row.capV,v);
    close(row.current,1000*i);
    close(row.energy,.5*(capacity*v*v+L*i*i*1e6));
    close(row.critical,critical);
    assert.equal(row.regime,Math.abs(r-critical)<1e-8?1:r>critical?2:0);
    regimes.add(row.regime);
    trials++;
  }
}
assert.deepEqual([...regimes].sort(),[0,1,2]);
console.log(`PASS coil responses: ${trials} independent RL, LC, RLC, and coil-energy readings; rejected bad wiring and triggering`);
