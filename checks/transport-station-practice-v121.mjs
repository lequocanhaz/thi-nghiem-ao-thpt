import {verifyStations} from './station-assertions-v120.mjs';
import * as models from '../dist/l3/transport-station-practice.js';

verifyStations(models,{
  skin_depth({frequency,radius,permeability}){
    const mu=4e-7*Math.PI*permeability;
    const attenuation=Math.sqrt(Math.PI*frequency*mu*58e6);
    return {depth:1e6/attenuation,thin:Number(radius*attenuation>3000),geometry:radius*attenuation/2000};
  },
  seebeck({difference,coefficient,resistance}){
    const volts=(300+difference/2-(300-difference/2))*coefficient*1e-6;
    const amps=volts/resistance;
    return {emf:volts*1e3,current:amps*1e3,power:amps**2*resistance*1e6};
  },
  brayton_cycle({pressureRatio,hot}){
    const cp=.35*8.314462618;
    const t2=300*Math.exp(2*Math.log(pressureRatio)/7),t4=hot*300/t2;
    const heatIn=cp*(hot-t2),heatOut=cp*(t4-300);
    return {t2,t4,efficiency:100*(heatIn-heatOut)/heatIn,work:heatIn-heatOut,
      compressor:cp*(t2-300),turbine:cp*(hot-t4)};
  },
});
