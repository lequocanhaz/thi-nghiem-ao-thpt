import assert from 'node:assert/strict';
import {practice} from '../dist/l3/communicating-vessels-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function change(state,type,detail={}) {
  const next = practice.apply(state,{type,...detail}).state;
  assert.ok(next,type);
  assert.ok(practice.validate(next),type);
  return next;
}
function rejected(state,type,copy,detail={}) {
  const result = practice.apply(state,{type,...detail});
  assert.equal(result.state,undefined);
  assert.match(result.message[0],copy);
}
const setting = (state,key,value) => change(state,'setting',{key,value});

const empty = practice.initial();
rejected(empty,'left',/Đặt bình/);
rejected(empty,'read',/Đặt bình/);
rejected(empty,'ruler',/Đặt bình/);
let setup = change(empty,'fit');
rejected(setup,'valve',/cả hai/);
setup = change(change(setup,'left'),'right');
rejected(setup,'read',/Mở van/);
let open = change(setup,'valve');
rejected(open,'read',/Đang cân bằng/);
rejected(open,'setting',/Đặt lại/,{key:'density1',value:1000});
open = change(open,'settle');
rejected(open,'read',/Lắp thước/);
open = change(open,'ruler');
rejected(open,'read',/vạch 0/);
rejected(open,'zero',/không hợp lệ/,{value:-11});
assert.equal(practice.validate({...empty,settled:true}),false);
assert.equal(practice.validate({...open,sampled:true}),false);
assert.equal(practice.validate({...setup,sampled:true}),false);
assert.equal(practice.validate({...empty,leftFilled:true}),false);
assert.equal(setting(setup,'density1',900).leftFilled,false);
assert.equal(setting(setup,'density1',900).rightFilled,true);

let samples = 0;
const approx = (actual,expected,tolerance) => assert.ok(Math.abs(actual-expected)<=tolerance);
const densities = [70,311,800,1000,1300,5270,6500];
for (const density1 of densities) {
  for (const density2 of densities) {
    for (const [amount1,amount2] of [[5,5],[5,150],[150,300],[300,150],[1327,350],[2500,2500]]) {
      let prepared = change(empty,'fit');
      for (const [key,value] of Object.entries({density1,density2,leftHeight:amount1,rightHeight:amount2})) {
        prepared = setting(prepared,key,value);
      }
      for (const action of ['left','right','valve','settle','ruler']) prepared = change(prepared,action);
      prepared = change(prepared,'zero',{value:0});
      assert.equal(practice.measure(prepared),null);
      const read = change(prepared,'read');
      const row = practice.measure(read);
      const totalHeight = amount1/500 + amount2/500;
      const pressurePa = totalHeight * 9.81 / (1/density1 + 1/density2);
      approx(row.gaugeLeftKPa,pressurePa/1000,.00005000001);
      assert.equal(row.gaugeLeftKPa,row.gaugeRightKPa);
      approx(row.leftHeightM,pressurePa/(density1*9.81),.00005000001);
      approx(row.rightHeightM,pressurePa/(density2*9.81),.00005000001);
      approx(row.leftHeightM+row.rightHeightM,totalHeight,.00010000001);
      approx(row.ratio,density1/density2,.00000500001);
      assert.ok(practice.validateReading(read,row));
      assert.equal(practice.validateReading(read,{...row,gaugeRightKPa:-1}),false);
      assert.equal(practice.measure(change(read,'zero',{value:1})),null);
      assert.equal(practice.measure(change(read,'reset')),null);
      samples++;
    }
  }
}

const read = change(change(open,'zero',{value:0}),'read');
const row = practice.measure(read);
assert.deepEqual(row,{densityLeftKgM3:800,densityRightKgM3:1000,leftHeightM:.5,rightHeightM:.4,
  gaugeLeftKPa:3.924,gaugeRightKPa:3.924,ratio:.8});
const session = createPracticeSession(practice);
session.runs[0].state = read;
session.runs[0].readings.push({state:read,values:row,recordedAt:'2026-12-02T12:00:00.000Z'});
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
session.runs[0].readings[0].values.leftHeightM+=1;
assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice));
console.log('PASS communicating vessels:', samples,'independent pressure, height, volume balance, gates and session samples');
