import {verifyStations} from './station-assertions-v120.mjs';
import * as models from '../dist/l3/particle-path-practice.js';
const e=1.602176634e-19,proton=1.672621924e-27,u=1.6605390666e-27;
verifyStations(models,{
  lorentz:({charge:q,mass:m,speed:v,b})=>q===0?null:{radius:m*v/(Math.abs(q)*b),force:Math.abs(q)*v*b,speed:v},
  velocity_selector:({speed:v,electric:E,magnetic:B})=>{
    const selected=E/B*.001;
    return {selected,force:e*B*(selected-v*1000)*1e18,balance:Math.abs(selected-v*1000)<1e-10?1:0};
  },
  mass_spectrometer:({massNumber:A,voltage:U,magnetic:B})=>{
    const speed=Math.sqrt(2*e*U/(A*u)),radius=100*A*u*speed/(e*B);
    return {speed:speed*.001,radius,separation:2*radius*(Math.sqrt(1+1/A)-1)};
  },
  cyclotron:({magnetic:B,radius:r,gapVoltage:V})=>{
    const speed=r*B*e/(100*proton),energy=proton*speed*speed/(2*e);
    return speed>.1*299792458?null:{frequency:speed/(2*Math.PI*r*.01)*1e-6,energy:energy/1000,turns:energy/(2*V)};
  },
  magnetic_helix:({speed:v,angle:a,magnetic:B})=>{
    const period=2*Math.PI*proton/(e*B),path=period*v*1e8;
    return {period:period*1e6,radius:path*Math.sin(a*Math.PI/180)/(2*Math.PI),pitch:path*Math.cos(a*Math.PI/180)};
  }
});
