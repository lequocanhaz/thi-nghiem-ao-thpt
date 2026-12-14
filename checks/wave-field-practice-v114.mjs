import assert from 'node:assert/strict';
import {interferencePractice,standingPractice,water_refractionPractice,waveFieldLabs,waveFieldProfile,sourcePair} from '../dist/l3/wave-field-practice.js';

import {parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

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
// Regression for the two physical layouts. The independent reference sums
// the two signed displacements directly, sampling a quarter period apart.
const ripple=interferencePractice;
let state=ripple.initial();
const send=action=>{
  state=ripple.apply(state,action).state;
  assert.ok(ripple.validate(state));
  if(action.type!=='read')assert.equal(ripple.measure(state),null);
};
assert.equal(state.layout,0);
for(const part of ['driver','part','probe'])send({type:'fit',part});
send({type:'power'});
for(const [layout,half,height] of [[0,.60,0],[1,2.65,1.60]]){
  send({type:'layout',value:layout});
  assert.deepEqual(sourcePair(state),{ax:-half,az:height,bx:half,bz:height});
  for(const [phase,centre] of [[0,1],[90,Math.SQRT1_2],[180,0]]){
    send({type:'setting',key:'phase',value:phase});
    const displacement=(distance,offset,t)=>.5*Math.cos(2*Math.PI*(1.25*t-distance/.6)+offset);
    for(const [x,z] of [[0,160],[-250,35],[250,285],[66,95],[-66,95],[27,-28],[0,0]]){
      const dA=Math.sqrt((x/100+half)**2+(z/100-height)**2);
      const dB=Math.sqrt((x/100-half)**2+(z/100-height)**2);
      const sum=t=>displacement(dA,0,t)+displacement(dB,phase*rad,t);
      for(const t of [0,.13,.2,.61])close(waveFieldProfile('interference',state,t)(x/100,z/100),sum(t));
      if(z<35)continue; // The surface extends beyond the probe's travel.
      send({type:'probe',x,z});
      assert.equal(state.running,true);
      send({type:'read'});
      const row=ripple.measure(state);
      assert.deepEqual([row.x,row.z,row.layout,row.separation,row.phase,row.wavelength],
        [x/100,z/100,layout,2*half,phase,.6]);
      close(row.phaseRad,phase*rad);
      close(row.delta,dB-dA);
      close(row.amplitude,Math.hypot(sum(0),sum(.2)));
      if(x===0)close(row.amplitude,centre);
      assert.ok(ripple.validateReading(state,row));
    }
  }
}
for(const value of [-1,2,.5,'1',null])assert.equal(ripple.apply(state,{type:'layout',value}).state,undefined);
for(const [x,z] of [[-251,35],[0,286],[0,34],[0,.5],[1.25,160],['0',120]])
  assert.equal(ripple.apply(state,{type:'probe',x,z}).state,undefined);
for(const model of [standingPractice,water_refractionPractice]){
  for(const action of [{type:'layout',value:1},{type:'probe',x:0,z:120}])
    assert.equal(model.apply(model.initial(),action).state,undefined);
}

// Fixed six-column v136 sample, not synthesized by the new measurement code.
const old={driver:true,part:true,probe:true,running:true,read:true,x:40,z:120,phase:90};
const values={x:.4,amplitude:.8539981,z:1.2,delta:-.3454974,phase:90,wavelength:.6};
const recordedAt='2026-12-12T07:28:53.000Z';
const legacy={schema:'quanh.practice.v1',labId:'interference',runs:[{
  state:{...old,read:false,x:0},notes:{prediction:'Biên độ',analysis:'',conclusion:''},events:[],
  readings:[{state:old,values,recordedAt}]
}]};
const parse=doc=>parsePracticeSession(JSON.stringify(doc),ripple);
const upgraded=parse(legacy),run=upgraded.runs[0];
assert.deepEqual(run.state,{...legacy.runs[0].state,layout:0});
assert.deepEqual(run.readings,[{recordedAt,state:{...old,layout:0},
  values:{...values,layout:0,separation:1.2,phaseRad:1.5707963}}]);
assert.deepEqual(run.notes,legacy.runs[0].notes);
run.readings.push({recordedAt,state,values:ripple.measure(state)});
assert.deepEqual(parse(upgraded),upgraded);
assert.match(exportPracticeCSV(upgraded,ripple),/"layout \(\)","separation \(m\)","phaseRad \(rad\)"/);
for(const [doc,changes] of [[legacy,{amplitude:0}],[legacy,{layout:0}],[legacy,{phase:'90'}],
  [upgraded,{separation:5.3}],[upgraded,{layout:1}],[upgraded,{phaseRad:0}]]){
  const copy=structuredClone(doc);
  Object.assign(copy.runs[0].readings[0].values,changes);
  assert.throws(()=>parse(copy),TypeError);
}
console.log('PASS interference: six phase/layout cases, off-axis probes, rear rim, validated v136 import and CSV.');
console.log(`PASS wave fields: ${accepted} independent measurements and ${rejected} refraction guard cases across three main benches.`);
