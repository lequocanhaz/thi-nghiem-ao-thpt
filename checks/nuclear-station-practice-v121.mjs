import assert from 'node:assert/strict';
import * as nuclear from '../dist/l3/nuclear-station-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const amuEnergy=931.494102;
const close=(a,b)=>assert(Math.abs(a-b)<Math.max(1e-10,Math.abs(b)*1e-8),a+' != '+b);
let total=0,guards=0;
const seq=(n,min,step)=>Array.from({length:n},(_,i)=>Number((min+i*step).toFixed(5)));
function pulseCount(seed,rate,interval){
  let state=BigInt(seed)*2654435761n%4294967296n;
  let elapsed=0,count=0;
  while(elapsed<interval){
    state=(state*1664525n+1013904223n)%4294967296n;
    elapsed+=-Math.log((Number(state)+.5)/4294967296)/rate;
    if(elapsed<interval)count++;
  }
  return count;
}
for(const lab of Object.values(nuclear)){
  let state=lab.initial(),count=0;
  const doIt=(type,args={})=>{
    const result=lab.apply(state,{type,...args});
    assert(result.state,lab.id+' '+type+' '+result.message);
    state=result.state;
    assert(lab.validate(state));
  };
  const deny=(type,args={})=>{
    const result=lab.apply(state,{type,...args});
    assert(!result.state&&result.message.length===2);
    guards++;
  };
  const set=values=>{
    for(const [key,value] of Object.entries(values))doIt('adjust',{key,value});
    assert(!lab.measure(state));
  };
  function read(values,expected){
    set(values);
    doIt('start');deny('read');deny('adjust',{key:lab.rail.key,value:lab.rail.value});
    assert(!lab.measure(state));
    doIt('finish');assert(!lab.measure(state));doIt('read');
    const row=lab.measure(state);
    for(const [k,v] of Object.entries(expected))close(row[k],v);
    assert(lab.validateReading(state,row));
    assert(!lab.validateReading(state,{...row,[lab.metric.key]:-100}));
    doIt('start');doIt('finish');doIt('read');
    assert.deepEqual(lab.measure(state),row);
    const session=createPracticeSession(lab);
    session.runs[0].state=state;
    session.runs[0].readings.push({state,values:row,recordedAt:'2026-12-13T00:00:00.000Z'});
    assert.deepEqual(parsePracticeSession(serializePracticeSession(session),lab),session);
    assert(exportPracticeCSV(session,lab).includes(lab.metric.key+' ('));
    count++;
    return row;
  }
  deny('miss');deny('start');deny('read');
  doIt('fit',{part:'left'});deny('start');doIt('fit',{part:'right'});
  for(const {key,min,max,step} of lab.fields){
    deny('adjust',{key,value:max+step});deny('adjust',{key,value:min-step});deny('adjust',{key,value:min+.35*step});
  }
  switch(lab.id){
    case 'decay':
      for(const n0 of [100,500,2000])for(const half of [1,2.5,4,10])for(const t of seq(26,0,2)){
        const n=n0/2**(t/half);
        read({n0,half,t},{N:n,decayed:n0-n,remaining:n/n0,activity:Math.log(2)*n/half});
      }
      break;
    case 'binding_energy':
      for(const defect of [.001,.002,.05,.08,.5,1])for(const nucleons of seq(100,2,2)){
        const energy=defect*amuEnergy;
        read({defect,nucleons},{energy,perNucleon:energy/nucleons,joule:energy*1.602176634e-13/1e-12});
      }
      break;
    case 'decay_chain':
      for(const parentHalf of [.2,1,2,5])for(const daughterHalf of [.2,1,2,5])for(const t of seq(21,0,.5)){
        const parent=1000*2**(-t/parentHalf);
        // Evaluate the daughter integral by composite Simpson quadrature,
        // including equal decay constants without a separate limit formula.
        const n=4096,h=t/n;
        let integral=0;
        for(let i=0;i<=n;i++){
          const u=i*h;
          integral+=(i===0||i===n?1:i%2?4:2)*2**(-u/parentHalf-(t-u)/daughterHalf);
        }
        const daughter=1000*Math.LN2/parentHalf*h/3*integral;
        read({parentHalf,daughterHalf,t},{parent,daughter,stable:1000-parent-daughter});
      }
      break;
    case 'alpha_recoil':
      for(const massNumber of seq(71,100,2))for(const energy of [1,2.2,5,10]){
        const momentum=Math.sqrt(2*amuEnergy*energy/(1/4+1/(massNumber-4)));
        read({massNumber,energy},{momentum,alpha:momentum**2/(8*amuEnergy),daughter:momentum**2/(2*(massNumber-4)*amuEnergy)});
      }
      break;
    case 'reaction_threshold':
      for(const defect of seq(11,-.01,.002))for(const target of [1,2,12,40])for(const incident of [0,1,2,4,8,16,20]){
        const qValue=amuEnergy*defect,threshold=Math.max(0,-qValue*(target+1)/target);
        if(incident*target/(target+1)<-qValue){
          set({defect,target,incident});deny('start');continue;
        }
        read({defect,target,incident},{qValue,threshold,available:qValue+incident});
      }
      break;
    case 'gamma_attenuation':
      for(const attenuation of [.01,.1,.2,.75,2])for(const thickness of seq(41,0,.5))for(const initial of [100,1000,10000]){
        const halfLayer=Math.LN2/attenuation,ratio=2**(-thickness/halfLayer);
        read({attenuation,thickness,initial},{halfLayer,fraction:100*ratio,transmitted:initial*ratio});
      }
      break;
    case 'poisson_counting':
      for(const [rate,interval] of [[.1,.1],[5,1],[15.7,1.7],[20,2]]){
        let sum=0;
        for(const seed of seq(100,1,1)){
          const count=pulseCount(seed,rate,interval),expected=rate*interval;
          sum+=read({seed,interval,rate},{count,expected,sigma:Math.sqrt(expected)}).count;
        }
        assert(Math.abs(sum/100-rate*interval)<4*Math.sqrt(rate*interval/100));
      }
      break;
  }
  doIt('fit',{part:'right'});deny('read');assert(!lab.measure(state));
  assert(!lab.validate({...state,sampled:true}));
  console.log('PASS',lab.id,count,'independent observations including edge and repeated acquisitions');
  total+=count;
}
console.log('PASS',total,'reference observations and',guards,'guard cases');
