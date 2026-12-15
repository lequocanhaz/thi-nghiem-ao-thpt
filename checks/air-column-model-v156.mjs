import assert from 'node:assert/strict';
import {model,parts,amplitude,atPeak} from '../dist/l3/air-column-model.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

let s=model.initial();
const attempt=(type,value)=>model.apply(s,{type,value,key:value});
function act(type,value){
  const {state,message}=attempt(type,value);
  assert.ok(model.validate(state),type+' '+(message?.[1]||''));
  s=state;
}
function reject(type,value){
  assert.ok(attempt(type,value).message);
}
for(const key of parts){
  reject('power');reject('mark');reject('part','unknown');reject('length',40);
  act('part',key);
}
reject('mark');
assert.equal(amplitude(s),0);
act('power');
for(const [key,lo,hi] of [['frequency',400,1200],['temp',0,40],['length',0,660]]){
  for(const value of [lo-1,hi+1,NaN,'40',null,lo+.5])reject(key,value);
  act(key,lo);act(key,hi);
}
reject('repeat',2);
function mark(length){
  act('length',length);act('mark');
}
// Independently solve the first and third quarter wavelengths in mm,
// including 0.6 times the radius at the open end.
let cases=0;
for(const temp of [0,8,20,32,40]){
  act('temp',temp);
  for(const f of [400,425,500,670,800,939,1100,1200]){
    act('frequency',f);
    const speed=331.5+.607*temp;
    const peaks=[1,3].map(n=>Math.round(1000*n*speed/(4*f)-.6*20));
    for(const peak of peaks){
      assert.ok(atPeak(s,peak));
      assert.ok(amplitude(s,peak)>amplitude(s,peak+1)&&amplitude(s,peak)>amplitude(s,peak-1));
      act('length',peak-4);reject('mark');
      assert.equal(model.canRecord(s),false);
      mark(peak);reject('mark');
    }
    const row=model.measure(s);
    assert.equal(row.wavelengthMm,2*(peaks[1]-peaks[0]));
    assert.ok(Math.abs(row.speedMps-speed)<=.002*f+.005);
    assert.ok(model.validateReading(s,row));
    assert.equal(model.canRecord(model.afterRecord(s)),false);
    assert.equal(model.validate({...s,marks:[0,peaks[1]]}),false);
    cases++;
  }
}
act('temp',20);act('frequency',500);act('reset');reject('mark');
mark(160);mark(503);
const expected={distanceMm:343,speedMps:343,frequencyHz:500,tempC:20,firstMm:160,
  secondMm:503,wavelengthMm:686,count:1,uncertaintyMps:1.34};
assert.deepEqual(model.measure(s),expected);
act('undo');assert.equal(model.measure(s),null);
act('power');reject('mark');act('power');act('mark');
const session=createPracticeSession(model),run=session.runs[0];
s=run.state=model.afterRecord(s);
reject('undo');
run.readings.push({state:s,recordedAt:new Date().toISOString(),values:expected});
const saved=serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(saved,model).runs[0].readings,run.readings);
assert.throws(()=>parsePracticeSession(saved.replace('"speedMps":343','"speedMps":333'),model));

act('frequency',1000);assert.deepEqual(s.marks,[]);
act('length',589);reject('mark');
mark(74);act('length',418);reject('mark');mark(246);
assert.equal(model.measure(s).speedMps,344);
act('frequency',500);act('repeat',3);
mark(159);act('length',160);reject('mark');
act('length',503);reject('mark');
for(const l of [160,161,502,503,504]){
  act('length',l-10);mark(l);
}
assert.deepEqual(model.measure(s),{...expected,count:3,uncertaintyMps:2.68});
act('temp',21);assert.equal(model.measure(s),null);
act('clear');assert.deepEqual(s,model.initial());
console.log('closed_pipe: '+cases+' independent peak pairs, setup, bounds, skips, repeats, uncertainty, notebook OK');
