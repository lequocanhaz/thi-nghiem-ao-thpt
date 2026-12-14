import assert from 'node:assert/strict';
import {oscillatorFrame, radianLabel, seekSeconds} from '../dist/l3/oscillation-phase.js';

const tau = 2 * Math.PI;
const close = (actual, expected) => assert.ok(
  Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`
);
let samples = 0;

for (const massKg of [.1, .5, 1.5]) for (const stiffnessNPerM of [5, 10, 40]) {
  for (const heldM of [-.1, -.037, -.001, 0, .001, .08, .1]) {
    const state = Object.freeze({massKg, stiffnessNPerM, heldM});
    const period = tau * Math.sqrt(massKg / stiffnessNPerM);
    const amplitude = Math.abs(heldM) * 100;
    const omega = tau / period;
    const launch = heldM < 0 ? .75 : .25;
    const initial = oscillatorFrame(state, 0);
    close(initial.pos, heldM * 100);
    close(initial.p, heldM ? launch : 0);
    close(initial.v, 0);
    close(initial.K, 0);
    close(initial.T, period);
    close(initial.A, amplitude);
    close(initial.E, .5 * stiffnessNPerM * heldM ** 2 * 1000);
    for (const p of [-2.25, -.5, 0, 1/24, 1/6, .25, .37, .5, .625, .75, .999, 1, 1.25, 3.75]) {
      const timeS = seekSeconds(state, p);
      assert.ok(timeS >= 0 && timeS < period);
      const frame = oscillatorFrame(state, timeS);
      const angle = tau * p;
      if (amplitude) close(frame.p, p - Math.floor(p));
      close(frame.pos, amplitude * Math.sin(angle));
      close(frame.v, amplitude * omega * Math.sin(angle + Math.PI / 2));
      close(frame.a, amplitude * omega ** 2 * Math.sin(angle + Math.PI));
      close(frame.a, -frame.pos * stiffnessNPerM / massKg);
      close(frame.E, frame.K + .5 * stiffnessNPerM * (frame.pos / 100) ** 2 * 1000);
      close(frame.E, initial.E);
      ++samples;
    }
    // The longest stopwatch run spans hundreds of turns on the stiffest spring.
    const end = oscillatorFrame(state, 120);
    close(end.pos, heldM * 100 * Math.cos(120 * omega));
    close(end.pos, end.A * Math.sin(tau * end.p));
  }
}

for (let i = 0; i <= 24; i++) {
  const label = radianLabel(i / 24);
  if (i === 0) assert.equal(label, '0');
  else {
    const [,n,d] = /^(\d*)π(?:\/(\d+))?$/.exec(label);
    close(Number(n || 1) / Number(d || 1), i / 12);
  }
  assert.equal(radianLabel(i / 24, true), label);
}
assert.equal(radianLabel(.25), 'π/2');
assert.equal(radianLabel(.75), '3π/2');
assert.equal(radianLabel(1), '2π');
assert.equal(radianLabel(1.25), 'π/2');
assert.equal(radianLabel(-.25), '3π/2');
assert.equal(radianLabel(.1), '0,628');
assert.equal(radianLabel(.1, true), '0.628');
console.log(`oscillation phase: ${samples} seeks, SI to cm/mJ, energy, 25 radian stops and VI/EN labels`);
