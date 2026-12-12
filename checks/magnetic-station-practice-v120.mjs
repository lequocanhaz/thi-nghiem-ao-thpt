import {verifyStations} from './station-assertions-v120.mjs';
import * as models from '../dist/l3/magnetic-station-practice.js';
const tau=2*Math.PI;
verifyStations(models,{
  magnetic:({b,i,length:l,angle:a})=>{
    const fy=b*i*l*Math.cos((90-a)*Math.PI/180);
    return {fy,force:Math.abs(fy)};
  },
  induction:({turns:n,b,area:a,f,r,t})=>{
    const emax=tau*f*n*b*a,phase=tau*f*t;
    const emf=emax*Math.sin(phase);
    return {emax,emf,flux:a*b*Math.cos(phase),i:emf/r};
  },
  wire_pair:({current1:i,current2:j,distance:d})=>{
    const B=4e-7*Math.PI*i/(tau*d);
    return {force:B*j*1000,field:B*1e6,direction:Math.sign(i*j)};
  },
  ampere_loop:({radius:r,current:i})=>{
    const circumference=tau*r,field=2e-7*i/r*1e6;
    return {circumference,field,circulation:field*circumference};
  },
  hall_voltage:({type,magnetic:b,current:i,density:n})=>{
    const chargeSign=2*type-1;
    const coefficient=1e6*chargeSign/(n*1.602176634e3);
    return {chargeSign,coefficient,voltage:coefficient*i*b*1e3};
  },
  sliding_rod:({speed:v,magnetic:b,length:l,resistance:r})=>{
    const emf=l*b*v;
    return {emf,current:emf/r,force:-((l*b)**2)*v/r};
  },
  magnetic_braking:({mass:m,magnetic:b,resistance:r,t})=>{
    const rate=(b*.5)**2/(m*r);
    return {speed:3*Math.exp(-rate*t),heat:4.5*m*(-Math.expm1(-2*rate*t)),distance:-3*Math.expm1(-rate*t)/rate};
  },
  coil_entering_field:({turns:n,magnetic:b,resistance:r,t})=>{
    if([.2,1,2.2,3].includes(t))return null;
    const w=t<.2||t>3?0:t<1?t-.2:t<2.2?.8:3-t;
    const emf=n*b*(t>.2&&t<1?-1:t>2.2&&t<3?1:0);
    return {emf,flux:w*n*b,current:emf/r};
  },
  mutual_induction:({coupling:k,frequency:f,inductance:l,t})=>{
    const mutual=Math.sqrt(l*l)*k*1000;
    return {emf:-mutual*.001*tau*f*Math.cos(tau*f*t),current:Math.sin(tau*f*t),mutual};
  },
  faraday_disk:({radius:r,omega:w,magnetic:b})=>{
    const emf=b*(w*r/2)*r;
    return {emf,current:100*emf,torque:100*emf**2/w};
  },
});
