import assert from 'node:assert/strict';
import {practice} from '../dist/l3/pressure-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(state,type,value) {
  const result = practice.apply(state,{type,value});
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
}

function rejection(state,type,text) {
  const result = practice.apply(state,{type});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],text);
}

const start = practice.initial();
assert.ok(practice.validate(start));
rejection(start,'fill',/tank/);
rejection(start,'read',/tank/);
const tank = act(start,'vessel');
rejection(tank,'read',/Fill/);
const full = act(tank,'fill');
rejection(full,'read',/probe/);
let state = act(full,'probe');
rejection(state,'zero',/surface/);
state = act(state,'depthTicks',0);
rejection(state,'read',/zero/);
state = act(state,'zero');
const dry = act(state,'depthTicks',-1);
rejection(dry,'read',/above/);
assert.equal(practice.measure({...dry,sampled:true}),null);
assert.equal(practice.measure(act(state,'surfaceTenths',800)),null);
assert.equal(act(state,'density',700).filled,false);
assert.equal(act(state,'probe').depthTicks,-10);

const base = state;
let readings = 0;
for (let density=700; density<=1300; density+=20) {
  for (const surfaceTenths of [800,1013,1080,1200]) {
    state = act(act(base,'density',density),'surfaceTenths',surfaceTenths);
    if (!state.filled) state = act(state,'fill');
    state = act(state,'zero');
    for (let tick=0; tick<=50; tick++) {
      const depthM = tick/10;
      const gauge = density*9.81*depthM/1000;
      const pressure = surfaceTenths/10+gauge;
      const moved = act(state,'depthTicks',tick);
      assert.equal(practice.measure(moved),null);
      const read = act(moved,'read');
      const row = practice.measure(read);
      assert.ok(practice.validateReading(read,row));
      assert.ok(!practice.validateReading(read,{...row,gaugeKPa:row.gaugeKPa+.01}));
      assert.equal(row.depthM,depthM);
      assert.equal(row.densityKgM3,density);
      assert.equal(row.surfaceKPa,surfaceTenths/10);
      assert.ok(Math.abs(row.gaugeKPa-gauge)<.00501);
      assert.ok(Math.abs(row.pressureKPa-pressure)<.00501);
      readings++;
    }
  }
}

const session = createPracticeSession(practice);
const run = session.runs[0];
run.state = act(act(base,'depthTicks',20),'read');
run.readings.push({recordedAt:new Date().toISOString(),values:practice.measure(run.state),state:run.state});
const restored = parsePracticeSession(serializePracticeSession(session),practice);
assert.deepEqual(restored.runs[0].readings,run.readings);
assert.match(exportPracticeCSV(restored,practice),/gaugeKPa \(kPa\)/);
console.log('PASS pressure with depth:', readings, 'independent hydrostatic readings, readiness gates and stored data');
