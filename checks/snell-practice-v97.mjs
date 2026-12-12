import assert from 'node:assert/strict';
import {interfaceRays, refractionPractice, tirPractice} from '../dist/l3/snell-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const rad = Math.PI / 180;
const indices = {air:1, water:1.33, glass:1.5};
const aim = (tool, angle) => ({type:'aim',tool,angle});
const medium = (side,material) => ({type:'medium',side,material});
function apply(practice,state,...actions) {
  for (const action of actions) {
    const result = practice.apply(state,action);
    assert.ok(result.state, JSON.stringify(action));
    state = result.state;
  }
  return state;
}

for (const practice of [refractionPractice,tirPractice]) {
  const fresh = practice.initial();
  const detector = practice.id === 'tir' ? 'reflectedDeg' : 'transmittedDeg';
  assert.equal(practice.measure(fresh),null);
  assert.ok(!practice.apply(fresh,{type:'light'}).state);
  assert.ok(!practice.apply(fresh,aim('sourceDeg', 25)).state);
  assert.ok(!practice.apply(fresh,medium('from','toString')).state);
  assert.ok(!practice.validate({...fresh,light:true}));
  const state = apply(practice,fresh,{type:'mount-source'},{type:'mount-detector'},{type:'light'});
  assert.ok(!practice.apply(state,aim(detector,-1)).state);
  assert.ok(!practice.apply(state,aim(detector,91)).state);
  assert.ok(!practice.apply(state,aim(detector,1.2)).state);
  assert.ok(!practice.apply(state,{type:'mount-detector'}).state);
  assert.equal(practice.measure(state),null);
}

const transparent = apply(refractionPractice,refractionPractice.initial(),
  {type:'mount-source'}, {type:'mount-detector'}, {type:'light'});
const reflecting = apply(tirPractice,tirPractice.initial(),
  {type:'mount-source'}, {type:'mount-detector'}, {type:'light'});
assert.equal(tirPractice.measure(apply(tirPractice,reflecting,aim('reflectedDeg',35))),null,'Both receivers must be attached');
const collected = apply(tirPractice,reflecting,{type:'mount-collector'});
let checked = 0;
for (const [from,n1] of Object.entries(indices)) for (const [to,n2] of Object.entries(indices)) {
  const refraction = apply(refractionPractice,transparent,medium('from',from),medium('to',to));
  const tir = apply(tirPractice,collected,medium('from',from),medium('to',to));
  for (let angle = 0; angle <= 85; angle++) {
    const result = interfaceRays(n1,n2,angle);
    const critical = n1 > n2 ? Math.asin(n2/n1) / rad : Infinity;
    const snell = angle <= critical;
    assert.equal(result.exitDeg !== null,snell);
    assert.ok(Math.abs(result.reflection + result.transmission - 1) < 1e-12);
    assert.ok(result.reflection >= 0 && result.reflection <= 1);
    if (!angle) assert.ok(Math.abs(result.reflection - ((n2 - n1)/(n2 + n1)) ** 2) < 1e-12);
    if (snell) {
      assert.ok(Math.abs(n1 * Math.sin(angle * rad) - n2 * Math.sin(result.exitDeg * rad)) < 1e-12);
      if (angle && n1 < n2) assert.ok(result.exitDeg < angle);
      if (angle && n1 > n2) assert.ok(result.exitDeg > angle);
      const closest = Math.round(result.exitDeg);
      const aimed = apply(refractionPractice,refraction,aim('sourceDeg',angle),aim('transmittedDeg',closest));
      assert.deepEqual(refractionPractice.measure(aimed),{incidenceDeg:angle,refractionDeg:closest,fromIndex:n1,toIndex:n2});
      const misses = closest > 5 ? closest - 3 : closest + 3;
      assert.equal(refractionPractice.measure(apply(refractionPractice,aimed,aim('transmittedDeg',misses))),null);
    } else {
      assert.equal(result.transmission,0);
      assert.equal(refractionPractice.measure(apply(refractionPractice,refraction,aim('sourceDeg',angle),aim('transmittedDeg',90))),null);
    }
    const aimed = apply(tirPractice,tir,aim('sourceDeg',angle),aim('reflectedDeg',angle));
    const powers = tirPractice.measure(aimed);
    if (n1 === n2) assert.equal(powers,null,'No reflection enters the angular detector across identical media');
    else {
      assert.ok(Math.abs(powers.transmittedPct + powers.reflectedPct - 100) < 1e-12);
      assert.equal(powers.transmittedPct === 0,!snell);
    }
    checked++;
  }
}

const critical = Math.asin(2 / 3) / rad;
assert.deepEqual(interfaceRays(1.5,1,critical),{exitDeg:90,reflection:1,transmission:0});
assert.ok(interfaceRays(1.5,1,critical - .0001).transmission > 0);
assert.equal(interfaceRays(1.5,1,critical + .0001).exitDeg,null);

for (const [practice,state] of [
  [refractionPractice,apply(refractionPractice,transparent,aim('transmittedDeg',22))],
  [tirPractice,apply(tirPractice,collected,aim('sourceDeg',42),aim('reflectedDeg',42))]
]) {
  const session = createPracticeSession(practice), values = practice.measure(state);
  session.runs[0].state = state;
  session.runs[0].readings = [{recordedAt:'2026-12-01T10:00:00.000Z',values,state}];
  const text = serializePracticeSession(session);
  assert.deepEqual(parsePracticeSession(text,practice),session);
  assert.match(exportPracticeCSV(session,practice),new RegExp('"' + practice.id + '"'));
  assert.throws(() => parsePracticeSession(text,practice === tirPractice ? refractionPractice : tirPractice));
  values.incidenceDeg++;
  assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
console.log(`PASS v97 refraction and total internal reflection: ${checked} material/angle cases, conservation of power, critical boundary, setup, rejection and notebook round trip.`);
