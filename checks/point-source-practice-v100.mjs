import assert from 'node:assert/strict';
import {inverse_square_lightPractice, intensity_distancePractice} from '../dist/l3/point-source-practice.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

function act(p,s,type,value) {
  const result = p.apply(s,{type,value});
  assert.ok(result.state,result.message?.[1]);
  assert.ok(p.validate(result.state));
  return result.state;
}

function reject(p,s,type,pattern) {
  const result = p.apply(s,{type});
  assert.equal(result.state,undefined);
  assert.match(result.message[1],pattern);
}

let cases = 0;
for (const p of [inverse_square_lightPractice,intensity_distancePractice]) {
  const light = p.id==='inverse_square_light';
  const start = p.initial();
  reject(p,start,'read',/fit/i);
  const fitted = act(p,act(p,start,'source'),'detector');
  reject(p,fitted,'read',/zero/i);
  reject(p,act(p,fitted,'power'),'zero',/switch off/i);
  const zeroed = act(p,fitted,'zero');
  reject(p,zeroed,'read',/switch on/i);
  const on = act(p,zeroed,'power');
  reject(p,on,'read',light ? /normal incidence/ : /acoustic shield/);
  const ready = act(p,on,'receiver');
  assert.equal(p.measure({...on,sampled:true}),null);
  assert.equal(p.measure(ready),null);
  const limits = light ? [100,500,2500] : [80,400,2000];
  for (const [scale,maximum] of limits.entries()) {
    const span = act(p,ready,'scale',scale);
    for (const position of [light?5:2,Math.round(maximum/4),Math.round(maximum/2),maximum]) {
      const placed = act(p,span,'distanceTicks',position);
      const R = position/(light?100:20);
      for (const power of [1,10,100,200,500,1000,5000]) {
        const active = act(p,placed,'outputTicks',power);
        const read = act(p,active,'read');
        const row = p.measure(read);
        assert.ok(p.validateReading(read,row));
        assert.equal(row.distanceM,R);
        if (light) {
          assert.equal(row.luminousCd,power);
          assert.ok(Math.abs(row.illuminanceLx/(power/R**2)-1)<1e-6);
          assert.ok(Math.abs(row.fluxLm/(4*Math.PI*power)-1)<1e-6);
        } else {
          const intensity = power/10000/(4*Math.PI*R**2);
          assert.equal(row.acousticW,power/10000);
          assert.ok(Math.abs(row.intensityMicroWm2/(intensity*1e6)-1)<1e-6);
          assert.ok(Math.abs(row.levelDb-10*Math.log10(intensity/1e-12))<.0001);
        }
        assert.equal(p.measure(act(p,read,'receiver')),null);
        assert.equal(p.measure(act(p,read,'power')),null);
        assert.ok(!p.validateReading(read,{...row,distanceM:R+.01}));
        cases++;
      }
    }
  }
  const session = createPracticeSession(p);
  const run = session.runs[0];
  run.state = act(p,ready,'read');
  const reading = {recordedAt:new Date().toISOString(),state:run.state,values:p.measure(run.state)};
  run.readings.push(reading);
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),p).runs[0].readings,[reading]);
  assert.match(exportPracticeCSV(session,p),light?/illuminanceLx \(lx\)/:/intensityMicroWm2 \(µW\/m²\)/);
}
console.log('PASS point-source rail:',cases,'independent optical and acoustic measurements, wrong setup and archive checks.');
