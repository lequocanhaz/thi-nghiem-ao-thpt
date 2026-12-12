import assert from 'node:assert/strict';
import {buildAperturePractice,apertureLabs} from '../dist/l3/aperture-lab-practice.js';

const close=(a,b,error=5.01e-8)=>assert.ok(Math.abs(a-b)<=error,[a,b,error]);
const rad=Math.PI/180;
const sinc=x=>x===0?1:Math.sin(x)/x;
let cases=0;
for(const id of Object.keys(apertureLabs)){
  const practice=buildAperturePractice(id);
  let s=practice.initial();
  function send(action){
    const result=practice.apply(s,action);
    assert.ok(result.state,[id,action]);
    s=result.state;
    assert.ok(practice.validate(s));
  }
  const deny=type=>assert.equal(practice.apply(s,{type}).state,undefined);
  const set=(key,value)=>send({type:'setting',key,value});
  deny('power');
  deny('read');
  for(const part of ['source','optic','detector'])send({type:'fit',part});
  send({type:'power'});
  deny('read');
  send({type:'align'});
  for(let i=0;i<125;i++){
    const fields=Object.entries(apertureLabs[id].fields);
    for(const [fn,[key,f]] of fields.entries()){
      const f0=((i*(fn+3)+fn*17)%125)/124;
      set(key,Math.round(f.min+f0*(f.max-f.min)));
    }
    assert.equal(practice.measure(s),null);
    send({type:'read'});
    const row=practice.measure(s);
    assert.ok(practice.validateReading(s,row));
    if(id==='finite_double_slit'){
      const sine=Math.sin(Math.atan(row.positionMM/1000));
      const phase=(lengthMM)=>2*Math.PI*(lengthMM/1000)/(.55e-6)*sine;
      const ring=sinc(phase(row.widthMM)/2)**2;
      close(row.envelope,ring);
      close(row.intensity,ring*(1+Math.cos(phase(row.separationMM)))/2);
    }else if(id==='resolving_power'){
      const angle=1.22*(row.wavelengthNM*1e-9)/(row.diameterMM*.001);
      close(row.thresholdURad,angle*1e6);
      close(row.arcseconds,angle*1e6*.206265);
      assert.equal(row.resolved,Number(row.spacingURad>=angle*1e6-1e-10));
    }else{
      const i=row.incidenceDeg*rad;
      const critical=Math.atan2(row.cladding,Math.sqrt((row.core-row.cladding)*(row.core+row.cladding)));
      const inner=Math.asin(Math.sin(i)/row.core);
      close(row.criticalDeg,critical/rad);
      close(row.internalDeg,inner/rad);
      const accepted=Math.cos(inner)>=row.cladding/row.core-1e-10;
      assert.equal(row.coupled,Number(accepted));
    }
    cases++;
  }
  send({type:'fit',part:'optic'});
  deny('read');
  assert.equal(practice.measure(s),null);
}
console.log(`PASS aperture lab: ${cases} independently checked diffraction, Rayleigh and guidance configurations, guards, and readings.`);
