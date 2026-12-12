import assert from 'node:assert/strict';
import {ray_slabPractice as slab, apparent_depthPractice as depth} from '../dist/l3/refraction-rail-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const rad = Math.PI/180;
const apply = (practice,s,type,value) => {
  const result = practice.apply(s,{type,value});
  assert.ok(result.state,JSON.stringify({s,type,value,result}));
  assert.ok(practice.validate(result.state));
  return result.state;
};
const rejects = (practice,s,type,value) => {
  const result=practice.apply(s,{type,value});
  assert.equal(result.state,undefined,JSON.stringify({s,type,value,result}));
  assert.ok(result.message[0] && result.message[1]);
};
const along = (actual,expected,tolerance) => assert.ok(Math.abs(actual-expected)<=tolerance,actual+' vs '+expected);

function setSlab(angle,i,thickness) {
  let state=slab.initial();
  assert.equal(slab.measure(state),null);
  assert.equal(slab.validate({...state,extra:true}),false);
  rejects(slab,state,'power');
  rejects(slab,state,'read');
  rejects(slab,state,'trackTicks',0);
  state=apply(slab,state,'laser');
  state=apply(slab,state,'detector');
  state=apply(slab,state,'power');
  state=apply(slab,state,'angleDeg',angle);
  state=apply(slab,state,'indexHundredths',i);
  state=apply(slab,state,'thicknessTicks',thickness);
  rejects(slab,state,'zero');
  state=apply(slab,state,'trackTicks',0);
  state=apply(slab,state,'insert');
  rejects(slab,state,'zero');
  state=apply(slab,state,'insert');
  state=apply(slab,state,'zero');
  return apply(slab,state,'insert');
}

function measureSlab(angle,i,thickness) {
  const refracted=Math.asin(Math.sin(angle*rad)/(i/100));
  const transverse=thickness/100*(Math.sin(angle*rad)-Math.cos(angle*rad)*Math.tan(refracted));
  const location=Math.round(transverse*100);
  let state=setSlab(angle,i,thickness);
  state=apply(slab,state,'trackTicks',location+1);
  rejects(slab,state,'read');
  assert.equal(slab.measure({...state,read:true}),null);
  state=apply(slab,state,'trackTicks',location);
  assert.equal(slab.measure(state),null);
  state=apply(slab,state,'read');
  const values=slab.measure(state);
  along(values.shiftCm,transverse,.0050001);
  along(values.bentDeg,refracted/rad,.0050001);
  assert.equal(values.emergentDeg,angle);
  assert.equal(values.thicknessCm,thickness/100);
  assert.equal(values.index,i/100);
  assert.ok(slab.validateReading(state,values));
  assert.ok(!slab.validateReading(state,{...values,shiftCm:values.shiftCm+.02}));
  const wrong=apply(slab,state,'angleDeg',angle===65?64:65);
  assert.equal(wrong.zeroed,false);
  assert.equal(slab.measure(wrong),null);
  rejects(slab,wrong,'read');
  return {state,values};
}

function measureDepth(index,ticks) {
  const actual=ticks/100;
  const optical=actual*100/index;
  const tick=Math.round(optical*100);
  let state=depth.initial();
  rejects(depth,state,'read');
  rejects(depth,state,'depthTicks',ticks);
  state=apply(depth,state,'microscope');
  state=apply(depth,state,'target');
  state=apply(depth,state,'depthTicks',ticks);
  state=apply(depth,state,'indexHundredths',index);
  rejects(depth,state,'zero');
  state=apply(depth,state,'trackTicks',0);
  state=apply(depth,state,'water');
  rejects(depth,state,'zero');
  state=apply(depth,state,'water');
  state=apply(depth,state,'zero');
  state=apply(depth,state,'water');
  rejects(depth,state,'read');
  state=apply(depth,state,'water');
  state=apply(depth,state,'trackTicks',ticks-1);
  rejects(depth,state,'read');
  state=apply(depth,state,'trackTicks',ticks);
  state=apply(depth,state,'read');
  assert.equal(state.dryTicks,ticks);
  assert.equal(depth.measure(state),null);
  state=apply(depth,state,'water');
  state=apply(depth,state,'trackTicks',tick-1);
  rejects(depth,state,'read');
  assert.equal(depth.measure({...state,read:true}),null);
  state=apply(depth,state,'trackTicks',tick);
  state=apply(depth,state,'read');
  const values=depth.measure(state);
  assert.equal(values.depthM,actual);
  along(values.apparentM,optical,.0050001);
  along(values.riseM,actual-optical,.0050001);
  along(values.ratio,values.depthM/values.apparentM,.000050001);
  assert.ok(depth.validateReading(state,values));
  assert.ok(!depth.validateReading(state,{...values,ratio:0}));
  const changed=apply(depth,state,'depthTicks',ticks===2?3:2);
  assert.equal(changed.dryTicks,null);
  assert.equal(depth.measure(changed),null);
  return {state,values};
}

let slabCases=0,depthCases=0;
for (const angle of [0,1,15,30,45,60,65]) {
  for (const index of [100,102,116,132,150,166,180]) {
    for (const thickness of [2,20,100,300,500,1000,1500]) {
      measureSlab(angle,index,thickness);
      slabCases++;
    }
  }
}
for (const index of [100,103,112,120,133,145,153,170,180]) {
  for (const h of [2,3,20,53,100,233,300,722,1100,1500]) {
    measureDepth(index,h);
    depthCases++;
  }
}
for (const [practice,data,col] of [
  [slab,measureSlab(45,150,200),'shiftCm'],
  [depth,measureDepth(133,100),'apparentM']
]) {
  const session=createPracticeSession(practice);
  const row={...data,recordedAt:'2026-12-02T05:00:00.000Z'};
  session.runs[0].readings.push(row);
  session.runs[0].state=data.state;
  const stored=serializePracticeSession(session);
  assert.deepEqual(parsePracticeSession(stored,practice).runs[0].readings[0],row);
  assert.match(exportPracticeCSV(session,practice),new RegExp(col));
  assert.throws(()=>parsePracticeSession(stored,practice===slab?depth:slab));
}
console.log('PASS Refraction rail: '+slabCases+' independent slab configurations and '+depthCases+
  ' dry/wet depth pairs with blocked placement, cabinet limits and independent notebook export.');
