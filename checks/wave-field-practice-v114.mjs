import assert from 'node:assert/strict';
import {interferencePractice,standingPractice,water_refractionPractice,waveFieldLabs,waveFieldProfile} from '../dist/l3/wave-field-practice.js';

const pairs=[water_refractionPractice,interferencePractice,standingPractice];
const close=(actual,expected,tolerance=5.05e-8)=>assert.ok(Math.abs(actual-expected)<=tolerance,[actual,expected]);
const rad=Math.PI/180;
let accepted=0,rejected=0;
for(const model of pairs){
  let state=model.initial();
  function send(action){
    const result=model.apply(state,action);
    assert.ok(result.state,[model.id,action,result]);
    state=result.state;
    assert.ok(model.validate(state));
  }
  const blocked=type=>assert.equal(model.apply(state,{type}).state,undefined);
  blocked('power');
  blocked('read');
  for(const part of ['driver','part','probe'])send({type:'fit',part});
  blocked('read');
  send({type:'power'});
  for(let i=0;i<125;i++){
    const fields=Object.entries(waveFieldLabs[model.id].fields);
    for(const [index,[key,f]] of fields.entries()){
      const fraction=((i*(3+index)+17*index)%125)/124;
      send({type:'setting',key,value:Math.round(f.min+(f.max-f.min)*fraction)});
    }
    assert.equal(model.measure(state),null);
    if(model.id==='water_refraction'){
      const depthRatio=state.depth2/state.depth1;
      const incident=state.angle*rad/10;
      const transmitted=Math.sin(incident)*Math.sqrt(depthRatio);
      if(transmitted>1){
        blocked('read');
        const wave=waveFieldProfile(model.id,state,0);
        close(wave(-1e-12,.12),wave(1e-12,.12),1e-10);
        assert.ok(Math.abs(wave(2,.12))<=Math.abs(wave(.5,.12)));
        rejected++;
        continue;
      }
      send({type:'read'});
      const row=model.measure(state);
      close(row.angle2,Math.asin(transmitted)/rad);
      close(row.speed1,Math.sqrt(.00981*state.depth1));
      close(row.speed2,Math.sqrt(.00981*state.depth2));
      close(row.lambda2,Math.sqrt(.00981*state.depth2)/.35);
    }else{
      send({type:'read'});
      const row=model.measure(state);
      if(model.id==='interference'){
        const distA=Math.sqrt((row.x+.60)**2+row.z**2);
        const distB=Math.sqrt((row.x-.60)**2+row.z**2);
        const phaseA=-2*Math.PI*distA/.6,phaseB=row.phase*rad-2*Math.PI*distB/.6;
        const inPhase=(Math.cos(phaseA)+Math.cos(phaseB))/2;
        const inQuadrature=(Math.sin(phaseA)+Math.sin(phaseB))/2;
        close(row.amplitude,Math.hypot(inPhase,inQuadrature));
        close(row.delta,distB-distA);
      }else{
        const fraction=state.probeX/1000,mode=state.mode;
        close(row.amplitude,1.2*Math.abs(Math.sin(Math.PI*mode*fraction)));
        close(row.frequency,.6*mode/row.length);
        close(row.wavelength,2*row.length/mode);
        assert.equal(row.nodes,mode+1);
        const profile=waveFieldProfile(model.id,state,.17);
        for(let node=0;node<=mode;node++)close(profile(node/mode),0);
      }
    }
    assert.ok(model.validateReading(state,model.measure(state)));
    accepted++;
  }
  send({type:'fit',part:'probe'});
  blocked('read');
  assert.equal(model.measure(state),null);
}
assert.equal(accepted+rejected,375);
assert.ok(rejected>10);
console.log(`PASS wave fields: ${accepted} independent measurements and ${rejected} refraction guard cases across three main benches.`);
