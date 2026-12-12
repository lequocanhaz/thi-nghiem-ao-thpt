import assert from 'node:assert/strict';
import {applyReflection, measureReflection, practice, reflectedDirection} from '../dist/l3/reflection-practice.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const initial = practice.initial();
assert.ok(practice.validate(initial));
assert.equal(measureReflection(initial), null);
assert.ok(!applyReflection(initial,{type:'turn-mirror',degrees:15}).state);
assert.ok(!applyReflection(initial,{type:'move-detector',degrees:20}).state);
assert.ok(!applyReflection(initial,{type:'switch-light',on:1}).state);
assert.equal(measureReflection({...initial,lightOn:true}), null);

const mounted = [ {type:'mount-mirror'}, {type:'mount-detector'}, {type:'switch-light',on:true} ]
  .reduce((state, action) => applyReflection(state, action).state, initial);
assert.deepEqual(initial,{mirrorDeg:null,detectorDeg:null,lightOn:false});
assert.ok(!applyReflection(mounted,{type:'mount-mirror'}).state);
assert.ok(!applyReflection(mounted,{type:'turn-mirror',degrees:31}).state);
assert.ok(!applyReflection(mounted,{type:'move-detector',degrees:71}).state);
assert.ok(!practice.validate({...mounted,detectorDeg:NaN}));
assert.equal(measureReflection(mounted),null,'The default detector position misses the real beam');

for(let theta=-30;theta<=30;theta++){
  const rad=theta*Math.PI/180, reflected=reflectedDirection(theta);
  assert.ok(Math.abs(reflected.x+Math.cos(2*rad))<1e-12);
  assert.ok(Math.abs(reflected.y-Math.sin(2*rad))<1e-12);
  assert.ok(Math.abs(Math.hypot(reflected.x,reflected.y)-1)<1e-12);
  const placed=applyReflection(mounted,{type:'turn-mirror',degrees:theta}).state;
  const aligned=applyReflection(placed,{type:'move-detector',degrees:2*theta}).state;
  assert.deepEqual(measureReflection(aligned),{incidenceDeg:Math.abs(theta),reflectionDeg:Math.abs(theta)});
  assert.ok(measureReflection({...aligned,detectorDeg:2*theta+1}),'The aperture includes the one-degree boundary');
  assert.equal(measureReflection({...aligned,detectorDeg:2*theta+2}),null);
  assert.equal(measureReflection({...aligned,lightOn:false}),null);
}

const session=createPracticeSession(practice);
session.runs[0].state={mirrorDeg:-26,detectorDeg:-52,lightOn:true};
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
assert.throws(()=>parsePracticeSession(serializePracticeSession({...session,runs:[{...session.runs[0],state:{...session.runs[0].state,mirrorDeg:-40}}]}),practice));
console.log('PASS v97 reflection: 61 mirror positions, vector oracle, setup and misalignment, instrument aperture and exact session round trip.');
