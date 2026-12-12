import assert from 'node:assert/strict';
import {brewsterPractice as bench,fresnelRay} from '../dist/l3/brewster-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const d = Math.PI/180;
const close = (actual,expected,tolerance=1e-10) => assert.ok(Math.abs(actual-expected)<=tolerance,actual+' vs '+expected);
const act = (s,type,value) => {
  const result=bench.apply(s,{type,value});
  assert.ok(result.state,JSON.stringify({s,type,value,result}));
  assert.ok(bench.validate(result.state));
  return result.state;
};
const reject = (s,type,value) => assert.equal(bench.apply(s,{type,value}).state,undefined);
let setup=bench.initial();
reject(setup,'zero');
assert.equal(bench.measure(setup),null);
for (const part of ['laser','meter','media']) setup=act(setup,part);
setup=act(setup,'filter','p');
setup=act(setup,'power');
reject(setup,'zero');
reject(setup,'read');
setup=act(setup,'power');
setup=act(setup,'zero');
reject(setup,'read');
setup=act(setup,'power');
assert.ok(!bench.validate({...setup,unknown:true}));

function oracle(i,n1,n2) {
  const a=i*d;
  if (n1*Math.sin(a)>=n2) return null;
  const b=Math.asin(n1*Math.sin(a)/n2);
  if (i===0) {
    const limit=((n1-n2)/(n1+n2))**2;
    return {b:0,p:limit,s:limit};
  }
  return {b,p:(Math.tan(a-b)/Math.tan(a+b))**2,s:(Math.sin(a-b)/Math.sin(a+b))**2};
}
let compared=0, measured=0, unsupported=0;
for (const n1 of [100,108,120,134,144,150]) {
  for (const n2 of [100,106,120,134,150,180,200]) {
    const fixtures=[0,5,150,300,450,700,800,Math.round(Math.atan(n2/n1)/d*10)];
    for (const tenth of fixtures) {
      const i=tenth/10;
      const expected=oracle(i,n1/100,n2/100);
      const observed=fresnelRay(i,n1/100,n2/100);
      let current=act(act(act(setup,'n1Hundredths',n1),'n2Hundredths',n2),'source10',tenth);
      current=act(current,'meter10',tenth);
      compared++;
      if (!expected || n1===n2) {
        reject(current,'read');
        assert.equal(bench.measure({...current,read:true}),null);
        if (!expected) {
          assert.deepEqual(observed,{transmissionDeg:null,p:1,s:1});
        } else {
          close(observed.p,0);
          close(observed.s,0);
        }
        unsupported++;
        continue;
      }
      close(observed.transmissionDeg,expected.b/d);
      close(observed.p,expected.p);
      close(observed.s,expected.s);
      const wrong=act(current,'meter10',tenth>796?tenth-3:tenth+3);
      reject(wrong,'read');
      for (const mode of ['p','s']) {
        if (current.filter!==mode) current=act(current,'filter',mode);
        current=act(current,'read');
        const row=bench.measure(current);
        close(row.reflectedPercent,expected[mode]*100,.00050001);
        close(row.refractedDeg,expected.b/d,.00500001);
        close(row.sumDeg,i+expected.b/d,.00500001);
        assert.equal(row.pPolarized,Number(mode==='p'));
        assert.ok(bench.validateReading(current,row));
        assert.ok(!bench.validateReading(current,{...row,reflectedPercent:row.reflectedPercent+1}));
        measured++;
      }
    }
  }
}
const atMinimum=act(act(act(setup,'source10',563),'meter10',563),'read');
const minimum=bench.measure(atMinimum);
assert.equal(minimum.reflectedPercent,0);
assert.equal(minimum.sumDeg,89.99);
const switched=act(atMinimum,'filter','s');
assert.equal(bench.measure(switched),null);
const sReading=act(switched,'read');
assert.ok(bench.measure(sReading).reflectedPercent>14);
const notebook=createPracticeSession(bench);
notebook.runs[0].state=sReading;
notebook.runs[0].readings.push({state:atMinimum,values:minimum,recordedAt:'2026-12-02T00:00:00.000Z'});
const json=serializePracticeSession(notebook);
assert.deepEqual(parsePracticeSession(json,bench),notebook);
assert.match(exportPracticeCSV(notebook,bench),/reflectedPercent \(%\)/);
console.log('PASS Brewster optics: '+compared+' independent Fresnel cases, '+measured+' valid polarized readings and '+unsupported+' equal-index or total-reflection guards.');
