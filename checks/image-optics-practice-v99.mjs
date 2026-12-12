import assert from 'node:assert/strict';
import {mirrorGeometry, mirrorPractice, prismPractice, prismTrace} from '../dist/l3/image-optics-practice.js';

const rad = Math.PI / 180;
const degrees = radians => radians / rad;
const change = (practice, state, type, data = {}) => {
  const result = practice.apply(state, {type, ...data});
  assert.ok(result.state, result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
};
const setup = practice => {
  let state = practice.initial();
  assert.equal(practice.measure(state), null);
  assert.match(practice.apply(state, {type:'read'}).message[1], /source|object/i);
  for (const part of ['source', 'optic', 'detector']) {
    state = change(practice, state, 'fit', {part});
  }
  assert.match(practice.apply(state, {type:'read'}).message[1], /light/);
  return change(practice, state, 'power');
};
const close = (actual, expected, error = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= error, actual + ' differs from ' + expected);
const setMirror = (state, type, value) => change(mirrorPractice, state, type, {value});
const concave = setup(mirrorPractice);
assert.equal(mirrorPractice.apply(concave, {type:'read'}).state, undefined);
assert.match(mirrorPractice.apply(concave, {type:'read'}).message[1], /farther/);
assert.equal(mirrorPractice.measure({...concave, read:true}), null);

let mirrorCases = 0, mirrorReadings = 0;
for (const focal of [-30,-25,-20,-15,-10,10,15,20,25,30]) {
  for (const distance of [8,10,15,18,19.9,20,25,30,35,40,60,80]) {
    const state = setMirror(setMirror(concave,'focalCm',focal),'objectTenth',distance*10);
    const geometry = mirrorGeometry(state);
    const image = distance === focal ? null : 1 / (1 / focal - 1 / distance);
    mirrorCases++;
    if (image === null) {
      assert.equal(geometry.image, null);
      assert.match(mirrorPractice.apply(state, {type:'read'}).message[1], /infinity/);
      continue;
    }
    close(geometry.image, image);
    close(geometry.magnification, -image/distance);
    const aligned = setMirror(state,'instrument',Math.sign(image));
    if (image > 120.25 || image < -100.25) {
      assert.match(mirrorPractice.apply(aligned, {type:'read'}).message[1], /out of range/);
      continue;
    }
    const tick = Math.min(1200, Math.max(-1000, Math.round(image*10)));
    const aimed = setMirror(aligned,'positionTenth',tick);
    assert.equal(mirrorPractice.measure(aimed),null);
    const read = change(mirrorPractice, aimed, 'read');
    const row = mirrorPractice.measure(read);
    assert.ok(mirrorPractice.validateReading(read,row));
    assert.equal(row.objectCm, distance);
    assert.equal(row.focalCm, focal);
    assert.equal(row.imageCm, tick/10);
    close(row.magnification, -image/distance, 0.009);
    close(row.imageHeightCm, -row.objectHeightCm*row.imageCm/distance, 0.0051);
    assert.ok(!mirrorPractice.validateReading(read,{...row,imageCm:row.imageCm+.1}));
    const shifted = setMirror(read,'positionTenth',tick + (tick >= 1197 ? -3 : 3));
    assert.equal(mirrorPractice.measure(shifted),null);
    assert.equal(mirrorPractice.measure(change(mirrorPractice, read, 'power')),null);
    mirrorReadings++;
  }
}

const litPrism = setup(prismPractice);
const setPrism = (state,type,value) => change(prismPractice,state,type,{value});
const aim = (state, color, index) => {
  const incidence = degrees(Math.asin(index*Math.sin(state.apexDeg/2*rad)));
  const deviation = 2*incidence-state.apexDeg;
  state = setPrism(state,'color',color);
  state = setPrism(state,'incidenceTenth',Math.round(incidence*10));
  const ray = prismTrace(state);
  close(ray.first,state.apexDeg/2,0.09);
  close(ray.delta,deviation,0.08);
  assert.equal(prismPractice.apply(setPrism(state,'detectorTenth',0), {type:'read'}).state,undefined);
  state = setPrism(state,'detectorTenth',Math.round(deviation*10));
  return [change(prismPractice,state,'read'),deviation];
};
const internal = setPrism(setPrism(litPrism,'apexDeg',70),'incidenceTenth',0);
assert.match(prismPractice.apply(internal,{type:'read'}).message[1], /Total internal reflection/);
const asymmetric = setPrism(litPrism,'detectorTenth',Math.round(prismTrace(litPrism).delta*10));
assert.match(prismPractice.apply(asymmetric,{type:'read'}).message[1], /internal angles/);
let prismCases = 0;
for (const apex of [20,35,50,60,70]) {
  for (const n of [130,150,170]) {
    for (const dispersion of [0,5,40,80]) {
      let state = setPrism(setPrism(setPrism(litPrism,'apexDeg',apex),'indexPct',n),'dispersionMils',dispersion);
      const [redOnly, red] = aim(state,'red',n/100-dispersion/2000);
      assert.equal(prismPractice.measure(redOnly),null);
      const [both, violet] = aim(redOnly,'violet',n/100+dispersion/2000);
      const row = prismPractice.measure(both);
      assert.ok(prismPractice.validateReading(both,row));
      close(row.redDeg,red,0.09);
      close(row.violetDeg,violet,0.09);
      close(row.spreadDeg,violet-red,0.1);
      assert.equal(row.averageIndex,n/100);
      assert.equal(row.dispersion,dispersion/1000);
      assert.equal(row.apexDeg,apex);
      assert.equal(prismPractice.measure(setPrism(both,'detectorTenth',0)),null);
      assert.equal(prismPractice.measure(setPrism(both,'apexDeg',apex===70?69:apex+1)),null);
      assert.equal(prismPractice.measure({...both,red:{...both.red,detectorTenth:0}}),null);
      assert.ok(!prismPractice.validateReading(both,{...row,spreadDeg:row.spreadDeg+.1}));
      assert.deepEqual(prismPractice.measure(JSON.parse(JSON.stringify(both))),row);
      prismCases++;
    }
  }
}
console.log('Image optics v99 checks passed', {mirrorCases,mirrorReadings,prismCases});
