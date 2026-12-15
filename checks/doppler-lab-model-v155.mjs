import assert from 'node:assert/strict';
import {makeModel,parts,motion} from '../dist/l3/doppler-lab-model.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const requested=process.argv.slice(2);
const targets=['doppler_source','doppler_observer'].filter(id=>!requested.length||requested.includes(id));
assert.ok(targets.length);
for(const id of targets){
  const m=makeModel(id),movingSpeaker=id==='doppler_source';
  function act(s,type,data={}){
    const before=structuredClone(s);
    const {state,message}=m.apply(s,{type,...data});
    assert.deepEqual(s,before);
    assert.ok(m.validate(state),message?.[1]||type);
    return state;
  }
  let s=m.initial();
  for(const [i,key] of parts.entries()){
    assert.equal(s.step,i);
    assert.ok(!m.canRecord(s)&&!m.measure(s));
    assert.ok(!m.apply(s,{type:'start'}).state);
    assert.ok(!m.apply(s,{type:'part',key:parts[(i+1)%parts.length]}).state);
    s=act(s,'part',{key});
  }
  assert.deepEqual(act(s,'clear'),m.initial());
  for(const [type,value] of [['speed',5],['speed',61],['frequency',10001],['frequency',505],['frequency',400],
      ['speed',6.2],['speed',NaN],['approach',1],['step',8],['finish',0]])
    assert.ok(!m.apply(s,{type,value}).state);
  const flight=act(s,'start');
  assert.ok(!m.measure(flight)&&!m.canRecord(flight));
  assert.ok(!m.apply(flight,{type:'frequency',value:5600}).state);
  assert.deepEqual(act(flight,'stop'),s);
  assert.deepEqual(m.restoreState(flight),s);
  const done=act(flight,'finish');
  assert.ok(m.canRecord(done));
  const expected={speedMps:.3,shiftHz:5.25,frequencyHz:6000,receivedHz:6005.25,gateMs:166.67,approach:1};
  assert.deepEqual(m.measure(done),expected);
  const recorded=m.afterRecord(done);
  assert.ok(!m.canRecord(recorded));
  assert.deepEqual(m.measure(act(act(recorded,'start'),'finish')),expected);
  assert.equal(m.measure(act(recorded,'approach',{value:false})),null);
  const book=createPracticeSession(m);
  const run=book.runs[0];
  run.notes.prediction='Δf > 0';
  run.state=recorded;
  run.readings.push({state:recorded,values:expected,recordedAt:new Date(0).toISOString()});
  const parse=()=>parsePracticeSession(serializePracticeSession(book),m);
  assert.deepEqual(parse(),book);
  run.readings[0].values.receivedHz+=.01;
  assert.throws(parse);
  let count=0;
  for(const approach of [true,false])for(let speed=6;speed<=60;speed++)for(let frequency=500;frequency<=10000;frequency+=100){
    const trial={...done,approach,speed,frequency};
    const reading=m.measure(trial),u=(approach?1:-1)*speed/100;
    const a=motion(trial),b=motion(trial,a.end);
    // Independent co-linear Doppler formula, rather than crest spacing.
    const theory=movingSpeaker?frequency*343/(343-u):frequency*(343+u)/343;
    assert.ok(Math.abs(reading.receivedHz-theory)<=.005000001);
    assert.ok(Math.abs(reading.shiftHz-(theory-frequency))<=.005000001);
    assert.equal(reading.approach,Number(approach));
    assert.ok(Math.abs(reading.gateMs-5000/speed)<=.005000001);
    assert.ok(Math.abs(reading.speedMps-Math.round(50/reading.gateMs*1e4)/1e4)<1e-9);
    assert.ok(Math.abs(a.end-120/speed)<1e-9);
    assert.ok(Math.abs(Math.abs(b.x-a.x)-1.2)<1e-9);
    assert.ok(Math.abs((a.micX-a.speakerX)-(b.micX-b.speakerX)-u*a.end)<1e-9);
    assert.ok(Math.abs(motion(trial,a.enter).x+motion(trial,a.exit).x)<1e-10);
    assert.ok(motion(trial,a.end/2).blocked&&!a.blocked&&!b.blocked);
    assert.ok(Math.abs((movingSpeaker?a.micX:a.speakerX)-(movingSpeaker?b.micX:b.speakerX))<1e-10);
    count++;
  }
  console.log('PASS',id,count,'Doppler measurements, bidirectional motion, gate, setup errors, repeats and notebook');
}
