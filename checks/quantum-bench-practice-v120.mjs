import assert from 'node:assert/strict';
import * as suite from '../dist/l3/quantum-bench-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const hc=1239.841984332,rest=510998.95;
const fixed=(v,d=1)=>Number(v.toFixed(d));
const close=(a,b)=>assert(Math.abs(a-b)<Math.max(1e-8,Math.abs(b)*1e-7),a+' vs '+b);
let guards=0,total=0;
for(const id in suite.quantumBenches){
  const lab=suite[id+'Practice'];
  let s=lab.initial(),count=0;
  const apply=(type,value)=>{const step=lab.apply(s,{type,value});assert(step.state,id+' '+type+' '+value+' '+step.message);s=step.state;assert(lab.validate(s));};
  const deny=(type,value)=>{const step=lab.apply(s,{type,value});assert(!step.state&&step.message?.length===2,id+' '+type);guards++;};
  const observe=values=>{
    assert(!lab.measure(s));
    apply('read');
    const row=lab.measure(s);assert(row);
    for(const [key,ref] of Object.entries(values))close(row[key],ref);
    assert(lab.validateReading(s,row));
    assert(!lab.validateReading(s,{...row,[lab.columns[1].key]:-9999}));
    apply('read');assert.deepEqual(lab.measure(s),row);
    const data=createPracticeSession(lab);
    data.runs[0].state=s;
    data.runs[0].readings.push({state:s,values:row,recordedAt:'2026-12-13T00:00:00.000Z'});
    assert.deepEqual(parsePracticeSession(serializePracticeSession(data),lab),data);
    assert(exportPracticeCSV(data,lab).includes(lab.columns[1].key+' ('));
    count++;
    apply('power');assert(!lab.measure(s));apply('power');
  };
  deny('power');deny('read');deny('unknown');
  for(const key of ['source','sample','receiver']){deny('read');apply(key);}
  for(const f of suite.quantumBenches[id].fields){deny(f.key,f.min-f.step);deny(f.key,f.max+f.step);deny(f.key,f.min+.25*f.step);}
  apply('power');
  switch(id){
    case 'photoelectric':
      for(const A of [1,2,3.5,5])for(let nm=200;nm<=800;nm+=10){
        apply('workFunction',A);apply('wavelength',nm);
        const energy=hc/nm-A;
        if(energy<0){deny('read');continue;}
        apply('brake',6);deny('read');apply('brake',fixed(energy,2));
        observe({stopping:fixed(energy,2),kinetic:energy,threshold:hc/A,frequency:299792.458/nm});
      }
      break;
    case 'debroglie':
      for(const U of [1,2,8,11,12,21,99,100,101,...Array.from({length:100},(_,i)=>(i+1)*10)]){
        apply('voltage',U);
        const lambda=hc/Math.sqrt(2*rest*U);
        apply('probePm',0);deny('read');apply('probePm',Math.round(lambda*1000));
        observe({periodPm:Math.round(lambda*1000),wavelength:lambda,speed:299.792458*Math.sqrt(2*U/rest)});
      }
      break;
    case 'hydrogen_lines':
      for(let a=2;a<=10;a++)for(let b=1;b<=5;b++){
        apply('initial',a);apply('final',b);
        if(a<=b){deny('read');continue;}
        const energy=13.605693*(a*a-b*b)/((a*b)**2),nm=hc/energy;
        apply('slitNm',90);deny('read');apply('slitNm',fixed(nm));
        observe({energy,wavelength:nm,lineNm:fixed(nm),frequency:299792.458/nm});
      }
      break;
    case 'franck_hertz':
      for(const e of [30,35,49,50,69,80])for(let v=0;v<=300;v+=5){
        apply('excitation',e/10);apply('voltage',v/10);apply('brake',8);deny('read');
        const lost=v-v%e;apply('brake',(v-lost)/10);
        observe({lost:lost/10,remaining:(v-lost)/10,collisions:lost/e});
      }
      break;
    case 'compton_scattering':
      for(const pm of [1,5,8.5,20])for(let angle=0;angle<=180;angle+=3){
        apply('wavelength',pm);apply('angle',angle);
        const photon=hc/pm,energy=photon/(1+2*photon/(rest/1000)*Math.sin(Math.PI*angle/360)**2);
        observe({shift:hc/energy-pm,scattered:energy,recoil:photon-energy});
      }
      break;
    case 'electron_bragg':
      for(const U of [1000,3000,5000,15000,20000])for(let d=2;d<=50;d+=2)for(let n=1;n<=3;n++){
        apply('voltage',U);apply('spacing',d/100);apply('order',n);
        const lambda=hc/Math.sqrt((U+rest)**2-rest**2),ratio=n*lambda/(.02*d);
        if(ratio>1){deny('read');continue;}
        const angle=Math.atan2(ratio,Math.sqrt(1-ratio**2))*180/Math.PI;
        apply('angle',180);deny('read');apply('angle',fixed(2*angle));
        observe({bragg:angle,scattering:fixed(2*angle),wavelength:lambda*1000});
      }
      break;
    case 'quantum_box':
      for(let n=1;n<=5;n++)for(const length of [.5,1,1.7,3])for(let i=0;i<=50;i++){
        const x=i/50;apply('level',n);apply('length',length);apply('position',x);
        const theta=2*n*Math.PI*x;
        observe({density:(1-Math.cos(theta))/length,energy:(n*hc/length)**2/(8*rest),cumulative:x-Math.sin(theta)/(2*n*Math.PI)});
      }
      break;
    case 'radiation_pressure':
      deny('read');deny('tare');apply('tilt',0);deny('read');apply('power');deny('tare');apply('power');
      for(const area of [.01,.1,.6,1])for(const intensity of [10,100,1000,2000])for(let k=0;k<=20;k++){
        const r=k/20;apply('area',area);apply('reflectivity',r);apply('intensity',intensity);
        deny('read');apply('tare');apply('power');
        const absorbed=area*intensity*(1-r),force=(absorbed+2*area*intensity*r)/299.792458;
        observe({force:fixed(force,3),pressure:force/area,absorbed});
      }
      break;
  }
  apply('receiver');deny('read');assert(!lab.measure(s));
  assert(!lab.validate({...s,read:true}));assert(!lab.validate({...s,unexpected:1}));
  total+=count;console.log('PASS',id,count,'independent observations, edge, repeated reading and notebook round-trip');
}
console.log('PASS',total,'observations and',guards,'guard cases');
