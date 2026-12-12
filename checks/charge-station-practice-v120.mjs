import {verifyStations} from './station-assertions-v120.mjs';
import * as models from '../dist/l3/charge-station-practice.js';
const epsilon=8.8541878128e-12,k=1/(4*Math.PI*epsilon),e=1.602176634e-19;
verifyStations(models,{
  connected_spheres:({radius1:a,radius2:b,charge:Q})=>{
    const potential=Q*1e-9/(4*Math.PI*epsilon*(a+b)*.01);
    return {potential,charge1:potential*a*1e7/k,charge2:Q-potential*a*1e7/k};
  },
  conducting_shell:({distance:r,central:c,shell:w})=>{
    const potential=k*1e-9*(c/r-c/Math.max(.25,r)+(w+c)/Math.max(.5,r));
    const enclosed=r<.25?c:r>.5?w+c:0;
    return {potential,field:enclosed*1e-9/(4*Math.PI*r*r*epsilon),innerCharge:-c};
  },
  coaxial_capacitor:({outer:b,length:l,voltage:u})=>{
    if(b<=1)return null;
    const charge=u*l/(2*k*Math.log(b));
    return {capacity:1e12*charge/u,field:2*k*charge/l/(.005*(1+b)),energy:.5*u*charge*1e9};
  },
  spherical_capacitor:({inner:a,outer:b,voltage:u})=>{
    if(b<=a)return null;
    const charge=u/k/(1/a-1/b);
    return {capacity:charge/u*1e12,charge:charge*1e9,field:k*charge/(a*a)};
  },
  uniform_field:({charge:q,field:E,mass:m})=>{
    const F=q*1e-6*E;
    return {force:1e3*F,acc:F/(m*1e-6),work:F*.1*1e6};
  },
  dipole_torque:({moment:p,angle:a,field:E})=>{
    const beta=Math.PI*(90-a)/180;
    return {torque:p*E*Math.cos(beta)/1000,energy:-p*E*Math.sin(beta)/1000,net:0};
  },
  electric_turning:({speed:v,initial:r,charge:q})=>({
    turning:1/(1/r+v*v*5e11/(k*q)),kinetic:v*v/2,energy:v*v/2+k*q*1e-12/r}),
  charge_quantization:({electrons:n})=>({charge:-e*1e15*n,count:n,unit:e*1e15}),
  drift:({current:I,area:A})=>({density:I/A,charge:I,drift:I/A/8.5e19/e}),
});
