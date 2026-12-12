import assert from 'node:assert/strict';
import {doppler_sourcePractice, doppler_observerPractice, pulseFlight} from '../dist/l3/doppler-practice.js';
import {evaluate} from '../dist/models.js';
import {createPracticeSession, exportPracticeCSV, parsePracticeSession, serializePracticeSession} from '../dist/l3/practice-session.js';

const speedOfSound = 343;
const rejected = (practice,state,action) => assert.ok(!practice.apply(state,action).state,JSON.stringify(action));
function after(practice,state,action) {
  const next = practice.apply(state,action).state;
  assert.ok(practice.validate(next),JSON.stringify(action));
  return next;
}
const install = part => ({type:'install',part});
const set = (type,value) => ({type,value});
let cases = 0;
for (const [practice,sourceMoves] of [[doppler_sourcePractice,true],[doppler_observerPractice,false]]) {
  const init = practice.initial();
  assert.equal(practice.measure(init),null);
  rejected(practice,init,{type:'start'});
  rejected(practice,init,set('gap',15));
  const one = after(practice,init,install('speaker'));
  rejected(practice,one,{type:'start'});
  const setup = after(practice,one,install('receiver'));
  rejected(practice,setup,install('receiver'));
  rejected(practice,setup,set('gap',11));
  rejected(practice,setup,set('gap',49));
  rejected(practice,setup,set('frequency',101));
  rejected(practice,setup,set('speed',101));
  if (sourceMoves) rejected(practice,setup,set('speed',-1));

  let persisted;
  const speeds = sourceMoves ? [0,2,30,100] : [-100,-30,0,30,100];
  for (const speed of speeds) for (const hz of [100,120,440,990,1000]) for (const gap of [12,30,48]) {
    let state = after(practice,setup,set('speed',speed));
    state = after(practice,state,set('gap',gap));
    state = after(practice,state,set('frequency',hz));
    const physics = evaluate(practice.id,{frequency:hz,[sourceMoves?'source':'observer']:speed});
    const {pulses} = pulseFlight(state,sourceMoves);
    const end = pulses.at(-1).arrives;
    const expectedHz = sourceMoves ? hz / (1 - speed / speedOfSound) : hz * (1 + speed / speedOfSound);
    assert.ok(Math.abs(physics.received - expectedHz) < 1e-10);
    for (let index = 0; index < pulses.length; index++) {
      const pulse = pulses[index];
      const emitterX = sourceMoves ? speed * pulse.emitted : 0;
      const detectorX = gap - (sourceMoves ? 0 : speed) * pulse.arrives;
      assert.ok(Math.abs(detectorX - emitterX - speedOfSound*(pulse.arrives - pulse.emitted)) < 1e-10);
      assert.ok(pulse.arrives > pulse.emitted);
      assert.ok(detectorX > emitterX);
      if (index) {
        assert.ok(Math.abs(pulse.emitted-pulses[index-1].emitted-1/hz)<1e-10);
        assert.ok(Math.abs(pulse.arrives-pulses[index-1].arrives-1/expectedHz)<1e-10);
      }
    }
    const running = after(practice,state,{type:'start'});
    rejected(practice,running,set('gap',12));
    rejected(practice,running,set('speed',0));
    rejected(practice,running,{type:'complete',seconds:end - 1e-6});
    assert.equal(practice.measure(running),null);
    persisted = after(practice,running,{type:'complete',seconds:end});
    const row = practice.measure(persisted);
    assert.equal(row.gapM,gap);
    assert.ok(Math.abs(row.receivedHz-expectedHz)<=.05000001);
    assert.ok(Math.abs(row.spanMs - 5000 / expectedHz)<=.00050001);
    if (sourceMoves) {
      assert.ok(Math.abs(row.frontM - physics.front)<=.00050001);
      assert.ok(Math.abs(row.rearM - physics.behind)<=.00050001);
    } else assert.ok(Math.abs(row.wavelengthM - physics.wavelength)<=.00050001);
    assert.equal(practice.measure(after(practice,persisted,{type:'reset'})),null);
    cases++;
  }
  const session = createPracticeSession(practice);
  session.runs[0].state = persisted;
  session.runs[0].readings = [{recordedAt:'2026-12-02T10:00:00.000Z',state:persisted,values:practice.measure(persisted)}];
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  assert.match(exportPracticeCSV(session,practice),/"receivedHz \(Hz\)"/);
  session.runs[0].readings[0].values.receivedHz += 1;
  assert.throws(() => parsePracticeSession(serializePracticeSession(session),practice),/Reading/);
}
console.log('PASS ' + cases + ' Doppler acquisitions: pulse event timing, both catalogue models, edge cases and notebook record validation.');
