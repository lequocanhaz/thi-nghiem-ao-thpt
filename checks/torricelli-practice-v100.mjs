import assert from 'node:assert/strict';
import {practice} from '../dist/l3/torricelli-practice.js';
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
rejected(empty,'collect',/Lắp đầu phun/);
rejected(empty,'finish',/không hợp lệ/);
rejected(empty,'position',/Đặt cốc/,{value:14});
let setup = change(empty,'nozzle');
rejected(setup,'valve',/Nạp nước/);
setup = change(setup,'fill');
rejected(setup,'collect',/Mở van/);
setup = change(setup,'valve');
rejected(setup,'collect',/Đặt cốc/);
setup = change(setup,'cup');
rejected(setup,'collect',/Dịch cốc/);
rejected(setup,'position',/không hợp lệ/,{value:56});
rejected(setup,'setting',/không hợp lệ/,{key:'height',value:1});
assert.equal(practice.validate({...empty,open:true}),false);
assert.equal(practice.validate({...setup,sampled:true}),false);

let samples = 0;
const approx = (actual,expected,tolerance) => assert.ok(Math.abs(actual-expected)<=tolerance);
for (const headTicks of [2,20,101,200,327,734,1600,2641,3000]) {
  for (const areaTicks of [1,10,11,50,113,706,1000]) {
    const h = headTicks/200;
    const areaCm2 = areaTicks/100;
    const ballisticTime = Math.sqrt(1/9.81);
    const outVelocity = Math.sqrt(2*9.81*h);
    const ballisticImpact = outVelocity*ballisticTime;
    const catchPosition = Math.round(ballisticImpact*10);
    const configured = setting(setting(setup,'height',headTicks),'area',areaTicks);
    const aim = change(configured,'position',{value:catchPosition});
    const started = change(aim,'collect');
    assert.equal(practice.measure(started),null);
    const complete = change(started,'finish');
    const row = practice.measure(complete);
    assert.equal(row.headM,h);
    assert.equal(row.nozzleAreaCm2,areaCm2);
    approx(row.speedMS,outVelocity,.000050000001);
    const volumeM3 = areaCm2/10000*outVelocity;
    approx(row.flowLS,volumeM3*1000,.000000500001);
    approx(row.collectedMl,volumeM3*1e6,.0005000001);
    approx(row.pressureHeadKPa,h*9.81*1000/1000,.0005000001);
    assert.equal(row.cupPositionM,catchPosition/10);
    assert.ok(practice.validateReading(complete,row));
    assert.equal(practice.validateReading(complete,{...row,cupPositionM:-1}),false);
    assert.equal(practice.measure(change(complete,'valve')),null);
    const missedPosition = catchPosition < 50 ? catchPosition+5 : catchPosition-5;
    const moved = change(started,'position',{value:missedPosition});
    assert.equal(moved.collecting,false);
    rejected(moved,'finish',/không hợp lệ/);
    rejected(moved,'collect',/Dịch cốc/);
    samples++;
  }
}

const caught = change(change(change(setup,'position',{value:14}),'collect'),'finish');
const row = practice.measure(caught);
assert.deepEqual(row,{headM:1,speedMS:4.4294,flowLS:.221472,nozzleAreaCm2:.5,collectedMl:221.472,pressureHeadKPa:9.81,cupPositionM:1.4});
const trial = createPracticeSession(practice);
trial.runs[0].state = caught;
trial.runs[0].readings.push({state:caught,values:row,recordedAt:'2026-12-02T12:00:00.000Z'});
assert.deepEqual(parsePracticeSession(serializePracticeSession(trial),practice),trial);
trial.runs[0].readings[0].values.collectedMl+=1;
assert.throws(() => parsePracticeSession(serializePracticeSession(trial),practice));
console.log('PASS Torricelli:',samples,'independent jet speed, ballistic placement, head, flow and volume samples with measurement gates and persistence');
