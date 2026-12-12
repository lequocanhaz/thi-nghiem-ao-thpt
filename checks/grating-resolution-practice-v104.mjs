import assert from 'node:assert/strict';
import {practice,gratingOrderAngle,gratingProfile} from '../dist/l3/grating-resolution-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession,exportPracticeCSV} from '../dist/l3/practice-session.js';

const perform=(state,type,value)=>{
  const result=practice.apply(state,{type,value});
  assert.equal(practice.validate(result.state),true,JSON.stringify(result));
  return result.state;
};
const empty=practice.initial();
assert.equal(practice.measure(empty),null);
assert.equal(practice.apply(empty,{type:'read'}).state,undefined);
assert.equal(practice.apply(empty,{type:'slits',value:500}).state,undefined);
const prepared=['plate','detector','light'].reduce((state,type)=>perform(state,type),empty);
assert.equal(practice.apply(prepared,{type:'read'}).state,undefined);
for(const [type,value] of [['slits',99],['slits',2010],['order',0],['differenceTicks',501],['angleTenth',650.1]]) {
  assert.equal(practice.apply(prepared,{type,value}).state,undefined);
}

let cases=0;
let observed;
for(let slits=100;slits<=2000;slits+=100) {
  for(let order=1;order<=3;order++) {
    assert.ok(Math.abs(2000*Math.sin(gratingOrderAngle(order)*Math.PI/180)-order*550)<1e-9);
    const incidenceTenth=Math.round(gratingOrderAngle(order)*10);
    let state=perform(prepared,'slits',slits);
    state=perform(state,'order',order);
    state=perform(state,'angleTenth',incidenceTenth);
    const minimum=550/(slits*order);
    const boundary=Math.floor(minimum*100+1e-9);
    for(const differenceTicks of [1,Math.min(500,boundary),Math.min(500,boundary+1),500]) {
      const setup=perform(state,'differenceTicks',differenceTicks);
      observed=perform(setup,'read');
      const row=practice.measure(observed);
      assert.equal(row.resolution,order*slits);
      assert.ok(Math.abs(row.minimumNm-minimum)<=.00005+1e-11);
      assert.equal(row.resolved,Number(differenceTicks/100>=minimum));
      assert.equal(practice.validateReading(observed,row),true);
      assert.equal(practice.validateReading(observed,{...row,resolution:row.resolution+1}),false);
      assert.equal(practice.validateReading({...observed,angleTenth:0},row),false);
      assert.ok(Math.abs(gratingProfile(setup,-.20)-gratingProfile(setup,.20))<1e-12);
      assert.equal(practice.measure(perform(observed,'angleTenth',0)),null);
      cases++;
    }
  }
}
const repeat=perform(observed,'read');
assert.deepEqual(practice.measure(repeat),practice.measure(observed));
const session=createPracticeSession(practice);
session.runs[0].state=observed;
session.runs[0].readings.push({state:observed,values:practice.measure(observed),recordedAt:'2026-12-04T12:00:00.000Z'});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.ok(exportPracticeCSV(session,practice).includes('"minimumNm (nm)"'));
console.log(`PASS grating resolution: ${cases} Rayleigh boundary and extreme samples, profile symmetry, physical alignment, repeat and notebook round trip`);
