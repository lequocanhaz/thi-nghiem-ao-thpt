import assert from 'node:assert/strict';
import {vapor_pressurePractice,van_der_waalsPractice,observePressureCell}
  from '../dist/l3/pressure-cell-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession}
  from '../dist/l3/practice-session.js';

const R=8.314462618;
const near=(actual,expected,tolerance)=>assert.ok(Math.abs(actual-expected)<=tolerance,{actual,expected,tolerance});
let measurements=0, unstable=0;

function prepare(practice,settings){
  let state=practice.initial();
  const apply=action=>{
    const result=practice.apply(state,action);
    assert.ok(practice.validate(result.state),{action,result});
    state=result.state;
  };
  const refuse=action=>{
    const result=practice.apply(state,action);
    assert.equal(result.state,undefined,action);
    assert.ok(result.message?.length===2,action);
  };
  const vapor=practice===vapor_pressurePractice;
  const sampleTool=vapor?'liquid':'piston';
  refuse({type:'fit',tool:sampleTool});
  refuse({type:'start'});
  for(const [key,value] of Object.entries(settings))apply({type:'setting',key,value});
  for(const tool of ['cell',sampleTool,'bath','probe'])apply({type:'fit',tool});
  refuse({type:'placement'});
  if(vapor){
    refuse({type:'start'});
    apply({type:'valve'});
    refuse({type:'purge'});
    apply({type:'valve'});
    apply({type:'purge'});
    refuse({type:'start'});
    apply({type:'valve'});
  }
  refuse({type:'sample'});
  apply({type:'start'});
  refuse({type:'fit',tool:'probe'});
  for(let minute=0;minute<3;minute++){
    refuse({type:'sample'});
    apply({type:'wait'});
  }
  assert.equal(practice.measure(state),null);
  return {apply,refuse,state:()=>state};
}

function record(practice,rig){
  rig.apply({type:'sample'});
  const state=rig.state(), row=practice.measure(state);
  assert.ok(practice.validateReading(state,row));
  assert.equal(practice.validateReading(state,{...row,pressure:row.pressure+.01}),false);
  const session=createPracticeSession(practice);
  session.runs[0].state=state;
  const restored=parsePracticeSession(serializePracticeSession(session),practice);
  assert.deepEqual(restored.runs[0].state,state);
  assert.deepEqual(practice.measure(restored.runs[0].state),row);
  measurements++;
  return row;
}

const vaporSlope=(latent)=>-latent*1000/R;
for(const latent of [20,26.9,35,40.7,51.5,60]){
  for(let temperature=280;temperature<=400;temperature+=5){
    const rig=prepare(vapor_pressurePractice,{temperature,latent});
    const row=record(vapor_pressurePractice,rig);
    const ln=vaporSlope(latent)*(1/temperature-1/373.15);
    near(row.logRatio,ln,.00000501);
    near(row.ratio,Math.exp(ln),.00000501);
    near(row.pressure,101.325*Math.exp(ln),.000501);
    near(row.inverseT,1/temperature,.00000000501);
    assert.ok(Math.sign(row.logRatio)===Math.sign(temperature-373.15));
    rig.refuse({type:'setting',key:'latent',value:20});
    rig.apply({type:'valve'});
    assert.equal(rig.state().purged,false);
    assert.equal(rig.state().running,false);
    assert.equal(vapor_pressurePractice.measure(rig.state()),null);
  }
}
near(observePressureCell('vapor_pressure',{latent:40.7,temperature:373.15}).pressure,101.325,1e-10);

function pressurePa(absoluteTemperature,molarVolume){
  return absoluteTemperature*R/(molarVolume-42.67e-6)-.364/molarVolume**2;
}
for(let temperature=250;temperature<=500;temperature+=10){
  for(const volume of [.15,.17,.2,.23,.28,.33,.47,.83,1.2,2]){
    const rig=prepare(van_der_waalsPractice,{temperature,volume});
    const v=volume/1000, dv=1e-9;
    const derivative=(pressurePa(temperature,v+dv)-pressurePa(temperature,v-dv))/(2*dv);
    if(derivative>=0){
      rig.refuse({type:'sample'});
      assert.equal(van_der_waalsPractice.validate({...rig.state(),sampled:true}),false);
      unstable++;
      continue;
    }
    const row=record(van_der_waalsPractice,rig);
    const p=pressurePa(temperature,v)/1e5, ideal=temperature*R/v/1e5;
    near(row.pressure,p,.000501);
    near(row.ideal,ideal,.000501);
    near(row.deviation,p-ideal,.000501);
    near(row.compressibility,p/ideal,.00000501);
    rig.apply({type:'setting',key:'temperature',value:500});
    assert.equal(rig.state().settled,0);
    assert.equal(van_der_waalsPractice.measure(rig.state()),null);
  }
}
assert.ok(unstable>0);
console.log(`PASS pressure cell: ${measurements} independent measured configurations, ${unstable} unstable points refused, interpolation guards and saved states.`);
