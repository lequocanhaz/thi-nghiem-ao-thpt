import assert from 'node:assert/strict';
import {practice} from '../dist/l3/hydraulic-press-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

function change(state,type,detail={}) {
  const next = practice.apply(state,{type,...detail}).state;
  assert.ok(next, type);
  assert.ok(practice.validate(next), type);
  return next;
}
function rejected(state,type,copy,detail={}) {
  const result = practice.apply(state,{type,...detail});
  assert.equal(result.state,undefined);
  assert.match(result.message[0],copy);
}
function configure(state,key,value) {
  return change(state,'setting',{key,value});
}

const empty = practice.initial();
rejected(empty,'fill',/Lắp cả hai/);
rejected(empty,'stroke',/Lắp cả hai/,{value:20});
let setup = change(change(empty,'input'),'output');
rejected(setup,'read',/Nạp dầu/);
setup = change(setup,'fill');
rejected(setup,'stroke',/Mở van/,{value:20});
setup = change(setup,'valve');
rejected(setup,'read',/Lắp cảm biến/);
setup = change(setup,'gauge');
rejected(setup,'read',/Ấn tay ép/);
rejected(setup,'setting',/không hợp lệ/,{key:'small',value:0});
rejected(setup,'setting',/không hợp lệ/,{key:'large',value:99});
rejected(setup,'setting',/không hợp lệ/,{key:'force',value:Infinity});

const pressed = change(setup,'stroke',{value:45});
assert.equal(practice.measure(pressed),null);
for (const type of ['setting','fill','valve','input','output']) rejected(pressed,type,/vạch 0/);
const released = change(pressed,'stroke',{value:0});
assert.equal(practice.measure(released),null);
assert.equal(practice.validate({...empty,filled:true}),false);
assert.equal(practice.validate({...empty,sampled:true}),false);
assert.equal(practice.validate({...setup,stroke:110}),false);
assert.equal(practice.validate({...pressed,filled:false}),false);
assert.equal(practice.validate({...pressed,extra:0}),false);
assert.equal(practice.measure(change(change(pressed,'read'),'gauge')),null);

let samples = 0;
const approx = (actual,expected,tolerance=.0005000001) => assert.ok(Math.abs(actual-expected)<=tolerance);
for (const small of [2,20,41,144,200]) {
  for (const large of [100,300,646,1000,5000]) {
    for (const force of [0,1,50,200,3000]) {
      const configured = configure(configure(configure(setup,'small',small),'large',large),'force',force);
      for (const travel of [1,13,45,90]) {
        const held = change(configured,'stroke',{value:travel});
        const observed = change(held,'read');
        const row = practice.measure(observed);
        const areaInM2 = small/20/10000;
        const areaOutM2 = large/10/10000;
        const newtons = force/20;
        const pascals = newtons/areaInM2;
        const volumeMovedM3 = areaInM2*travel/1000;
        approx(row.outputForceN,pascals*areaOutM2);
        approx(row.pressureKPa,pascals/1000);
        approx(row.ratio,areaOutM2/areaInM2);
        approx(row.outputStrokeMm,volumeMovedM3/areaOutM2*1000);
        assert.equal(row.inputForceN,newtons);
        assert.equal(row.smallAreaCm2,small/20);
        assert.equal(row.largeAreaCm2,large/10);
        assert.equal(row.inputStrokeMm,travel);
        assert.ok(practice.validateReading(observed,row));
        assert.equal(practice.validateReading(observed,{...row,outputForceN:-1}),false);
        assert.equal(practice.measure(change(observed,'stroke',{value:0})),null);
        samples++;
      }
    }
  }
}

const observed = change(pressed,'read');
const row = practice.measure(observed);
assert.deepEqual(row,{inputForceN:10,outputForceN:150,pressureKPa:50,smallAreaCm2:2,largeAreaCm2:30,
  ratio:15,inputStrokeMm:45,outputStrokeMm:3});
const trial = createPracticeSession(practice);
trial.runs[0].state = observed;
trial.runs[0].readings.push({state:observed,values:row,recordedAt:'2026-12-02T12:00:00.000Z'});
const saved = serializePracticeSession(trial);
assert.deepEqual(parsePracticeSession(saved,practice),trial);
trial.runs[0].readings[0].values.outputStrokeMm = 4;
assert.throws(() => parsePracticeSession(serializePracticeSession(trial),practice));

console.log('PASS hydraulic press:', samples, 'independent Pascal pressure/force and volume readings plus setup and persistence');
