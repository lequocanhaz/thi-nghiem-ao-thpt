import assert from 'node:assert/strict';
import {standing_phasePractice as standing,wave_packetPractice as packet,mach_conePractice as mach,
  standingMotion,referenceM,edgeReached,acquisitionSeconds} from '../dist/l3/wave-phenomena-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const waveNumber=Math.PI;
const act=(p,s,type,value)=>{
  const result=p.apply(s,{type,value});
  assert.equal(p.validate(result.state),true,JSON.stringify({type,value,result}));
  return result.state;
};
const denied=(p,s,type,value,word)=>{
  const response=p.apply(s,{type,value});
  assert.equal(response.state,undefined);
  if(word)assert.match(response.message[1],word);
};
const fit=(p,parts)=>parts.reduce((s,type)=>act(p,s,type),p.initial());
const acquire=(p,s)=>act(p,act(p,s,'launch'),'complete',acquisitionSeconds);
const near=(a,b,epsilon=5e-7)=>assert.ok(Math.abs(a-b)<=Math.max(epsilon,Math.abs(b)*6e-7),`${a} != ${b}`);

denied(standing,standing.initial(),'launch',null,/both/i);
const baseA=fit(standing,['left','right','probe']);
const activeA=act(standing,baseA,'launch');
denied(standing,activeA,'sourcePhase',90,/running/i);
denied(standing,activeA,'complete',acquisitionSeconds-.02,/running/i);
assert.equal(standingMotion(activeA,.5,0),0);
assert.equal(standing.measure(act(standing,activeA,'stop')),null);
let countA=0,rowA;
for(let sourcePhase=0;sourcePhase<=360;sourcePhase+=15){
  const armed=acquire(standing,act(standing,baseA,'sourcePhase',sourcePhase));
  for(const x of [0,.24,.50,.98,1.4,1.50,2])for(const phase of [0,45,90,180,270,360]){
    rowA=act(standing,act(standing,act(standing,armed,'position50',Math.round(x*50)),'strobePhase',phase),'read');
    const result=standing.measure(rowA);
    const A=2*Math.cos(waveNumber*x+sourcePhase*Math.PI/360);
    near(result.amplitudeCm,Math.abs(A));
    near(result.instantCm,A*Math.cos((phase+sourcePhase/2)*Math.PI/180));
    countA++;
  }
}
assert.equal(standing.measure(act(standing,rowA,'sourcePhase',180)),null);

const baseB=fit(packet,['first','second','probe']);
denied(packet,act(packet,baseB,'first'),'launch',null,/both/i);
denied(packet,baseB,'separation10',1);
let countB=0,rowB;
for(let k=2;k<=20;k++)for(const x of [-3,-2.4,-.4,0,1.2,2.7,3]){
  let s=act(packet,act(packet,baseB,'separation10',k),'position10',Math.round(x*10));
  s=acquire(packet,s);
  for(const clock of [0,1.6,3.4,5,6.8]){
    rowB=act(packet,act(packet,s,'strobe10',Math.round(clock*10)),'read');
    const result=packet.measure(rowB),z=x-clock-referenceM;
    const u=Math.cos((4+k/20)*z)+Math.cos((4-k/20)*z);
    near(result.instant,u);near(result.envelope,2*Math.abs(Math.cos(k*z/20)));
    near(result.arrivalS,x-referenceM);near(result.groupMps,1);
    countB++;
  }
}
assert.equal(packet.measure(act(packet,rowB,'position10',-30)),null);

const baseC=fit(mach,['source','receiver']);
denied(mach,act(mach,baseC,'receiver'),'launch',null,/fit/i);
denied(mach,baseC,'mach10',10);
let countC=0,rowC;
for(let mach10=11;mach10<=30;mach10++)for(const soundMps of [300,343,360]){
  const s=acquire(mach,act(mach,act(mach,baseC,'mach10',mach10),'soundMps',soundMps));
  denied(mach,act(mach,s,'bearing10',0),'read',null,/edge/i);
  const centre=Math.asin(10/mach10)*180/Math.PI;
  const bearing=Math.round(centre*10);
  for(const offset of [-5,0,5]){
    const aligned=act(mach,s,'bearing10',bearing+offset);
    if(Math.abs(aligned.bearing10/10-centre)>.55+1e-9){assert.equal(edgeReached(aligned),false);continue;}
    rowC=act(mach,aligned,'read');
    const row=mach.measure(rowC);
    near(row.sinAngle,Math.sin(row.halfAngleDeg*Math.PI/180));
    near(row.sourceMps,soundMps*mach10/10);
    near(row.inferredMps,soundMps/Math.sin(row.halfAngleDeg*Math.PI/180));
    countC++;
  }
}

for(const [p,s,key] of [[standing,rowA,'amplitudeCm'],[packet,rowB,'arrivalS'],[mach,rowC,'halfAngleDeg']]){
  const values=p.measure(s);
  assert.deepEqual(p.measure(act(p,s,'read')),values);
  const session=createPracticeSession(p);
  const run=session.runs[0];run.state=s;
  run.readings.push({state:s,values,recordedAt:'2026-12-07T12:00:00.000Z'});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),p),session);
  assert.ok(exportPracticeCSV(session,p).includes('"'+key));
  run.readings[0].values={...values,[key]:values[key]+1};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),p),/Reading/);
}

console.log(`PASS ${countA} quadrature standing-wave observations, ${countB} envelope/transit observations, ${countC} angular cone settings with independent references`);
