import assert from 'node:assert/strict';
import {reflection_wavePractice as fixed,dispersive_packetPractice as water,transmission_reflectionPractice as line,
  launchSeconds,fixedTiming,fixedWaveAt,dispersion,lineTimes,pulseAt} from '../dist/l3/propagation-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const act=(p,s,type,value)=>{
  const result=p.apply(s,{type,value});
  assert.equal(p.validate(result.state),true,JSON.stringify({type,value,result}));
  return result.state;
};
const stop=(p,s,type,value,pattern)=>{
  const result=p.apply(s,{type,value});
  assert.equal(result.state,undefined);
  if(pattern)assert.match(result.message[1],pattern);
};
const fit=(p,s,parts)=>parts.reduce((state,part)=>act(p,state,part),s);
const acquire=(p,s)=>act(p,act(p,s,'launch'),'arrive',launchSeconds);
const near=(actual,expected,eps=2e-7)=>assert.ok(Math.abs(actual-expected)<=Math.max(eps,Math.abs(expected)*7e-7),`${actual} != ${expected}`);

stop(fixed,fixed.initial(),'launch',null,/lock/i);
const fixedBase=fit(fixed,fixed.initial(),['fixed','probe']);
const moving=act(fixed,fixedBase,'launch');
stop(fixed,moving,'distance20',20,/running/i);
stop(fixed,moving,'arrive',launchSeconds-.01,/running/i);
assert.equal(fixed.measure(act(fixed,moving,'stop')),null);
assert.equal(fixedWaveAt(moving,0,.1),0);
const firstTouch=fixedTiming(moving).atClampS/fixedTiming(moving).roundTripS;
assert.equal(fixedWaveAt(moving,0,Math.min(.98,firstTouch+.01)),0);
let fixedCount=0,aRow;
for(const frequency10 of [5,10,20])for(const clamp20 of [70,80,90]) {
  let s=act(fixed,act(fixed,fixedBase,'frequency10',frequency10),'clamp20',clamp20);
  s=acquire(fixed,s);
  for(const distance20 of [0,1,10,15,20,50,60])for(let phaseDeg=0;phaseDeg<=360;phaseDeg+=15){
    aRow=act(fixed,act(fixed,act(fixed,s,'distance20',distance20),'phaseDeg',phaseDeg),'read');
    const row=fixed.measure(aRow), phi=phaseDeg*Math.PI/180,d=distance20/20;
    const incident=Math.cos(phi+Math.PI*d),reflected=-Math.cos(phi-Math.PI*d);
    near(row.incidentCm,incident);near(row.reflectedCm,reflected);near(row.totalCm,incident+reflected);
    if(distance20===0)assert.equal(row.totalCm,0);
    fixedCount++;
  }
}
assert.equal(fixed.measure(act(fixed,aRow,'clamp20',70)),null);

const waterBase=fit(water,water.initial(),['water','gateA','gateB']);
stop(water,act(water,waterBase,'gateB20',12),'launch',null,/downstream/i);
stop(water,act(water,waterBase,'gateB20',19),'launch',null,/0.4/);
let waterCount=0,bRow;
for(const depth50 of [1,3,10,30,70,100])for(const wavelength10 of [1,2,6,10,30,50]){
  let s=act(water,act(water,waterBase,'depth50',depth50),'wavelength10',wavelength10);
  const h=depth50/50, lambda=wavelength10/10,k=2*Math.PI/lambda;
  const omega=q=>Math.sqrt(9.81*q*Math.tanh(q*h));
  const phase=omega(k)/k, dk=k*1e-4, group=(omega(k+dk)-omega(k-dk))/(2*dk);
  const physical=dispersion(s);
  near(physical.phase,phase);near(physical.group,group);
  for(const [a,b] of [[4,12],[12,48],[4,56]]){
    s=act(water,act(water,s,'gateA20',a),'gateB20',b);
    bRow=act(water,acquire(water,s),'read');
    const row=water.measure(bRow);
    near(row.arrivalAS,a/(20*group),.000051);
    near(row.arrivalBS,b/(20*group),.000051);
    near(row.carrierPeriodS,lambda/phase,.000051);
    near(row.groupMps,row.gateGapM/(row.arrivalBS-row.arrivalAS));
    near(row.phaseMps,lambda/row.carrierPeriodS);
    waterCount++;
  }
}
assert.equal(water.measure(act(water,bRow,'depth50',1)),null);

const lineBase=fit(line,line.initial(),['load','probe','loadProbe']);
stop(line,line.initial(),'launch',null,/plug/i);
stop(line,act(line,lineBase,'load'),'launch',null,/plug/i);
const lineRunning=act(line,lineBase,'launch');
stop(line,lineRunning,'read',null,/running/i);
assert.ok(pulseAt(lineRunning,1,6.5/43.5)>4.9);
let lineCount=0,cRow;
for(const impedanceOhm of [25,50,75,100])for(const loadOhm of [10,25,30,50,75,100,200])for(const coupler10 of [0,20,40]){
  const s=act(line,act(line,act(line,lineBase,'impedanceOhm',impedanceOhm),'loadOhm',loadOhm),'coupler10',coupler10);
  cRow=act(line,acquire(line,s),'read');
  const row=line.measure(cRow),ref=(loadOhm-impedanceOhm)/(loadOhm+impedanceOhm);
  near(row.reflection,ref);near(row.reflectedV,5*ref);near(row.loadV,5+5*ref);near(row.powerFraction,1-ref*ref);
  near(row.returnDelayNs,(8-2*coupler10/10)/.2);
  near(lineTimes(s).loadNs,20);
  if(loadOhm===impedanceOhm)assert.equal(row.reflectedV,0);
  lineCount++;
}

for(const [practice,state,key] of [[fixed,aRow,'totalCm'],[water,bRow,'groupMps'],[line,cRow,'reflection']]) {
  const result=practice.measure(state);
  assert.deepEqual(practice.measure(act(practice,state,'read')),result);
  const session=createPracticeSession(practice);
  const trial=session.runs[0];
  trial.state=state;
  trial.readings.push({state,values:result,recordedAt:'2026-12-07T12:00:00.000Z'});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.ok(exportPracticeCSV(session,practice).includes('"'+key));
  trial.readings[0].values={...result,[key]:result[key]+1};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}

console.log(`PASS ${fixedCount} fixed-end/phase readings, ${waterCount} timed water settings and ${lineCount} signed electrical reflections with independent oracles`);
