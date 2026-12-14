import assert from 'node:assert/strict';
import {skateAt, skateTime, skateFields} from '../dist/l3/energy-sample.js';

const g = 9.81;
const regular = Object.freeze({massKg: 40, releaseM: 5});
const defaults = Object.fromEntries(Object.entries(skateFields).map(([k, field]) => [k, field.initial]));
assert.deepEqual(defaults, regular);

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' differs from ' + expected);
}

// Independent time integral. Let the fraction of vertical drop be sin²(phi).
// This parametrization removes the endpoint singularity without using the
// production angle substitution, lookup table, Simpson rule or inverse solver.
function descentTime(height, progress) {
  const end = Math.asin(Math.sqrt(Math.sin(Math.PI * progress)));
  const n = 32768, step = end / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const drop = Math.sin((i + .5) * step) ** 2;
    sum += Math.sqrt((1 + 3 * drop ** 2) / (1 + drop));
  }
  return Math.sqrt(2 * height / g) * step * sum;
}

for (const settings of [regular, {massKg: .01, releaseM: .1}, {massKg: 100, releaseM: 20},
  {massKg: 37.65, releaseM: 9.95}]) {
  const {releaseM: H, massKg: m} = settings;
  const start = skateAt(settings, 0), bottom = skateAt(settings, .5), end = skateAt(settings, 1);
  assert.equal(start.speedMs, 0);
  assert.equal(start.timeS, 0);
  assert.equal(end.speedMs, 0);
  assert.equal(end.heightM, H);
  assert.equal(bottom.heightM, 0);
  assert.equal(bottom.potentialJ, 0);
  near(skateTime(settings, 1e-7).speedMs / 1e-7, g);
  near(bottom.speedMs, Math.sqrt(2 * g * H));
  near(bottom.kineticJ, m * g * H);
  assert.deepEqual(skateTime(settings, -1), start);
  const home = skateAt(settings, 0, 1);
  assert.equal(home.leg, 2);
  assert.equal(end.leg, 1);
  assert.equal(home.timeS, 2 * end.timeS);
  assert.deepEqual(skateTime(settings, Number.MAX_VALUE), home);
  assert.deepEqual(skateTime(settings, home.timeS), home);
  for (const leg of [1, 2, 3, 4, 17, 28]) {
    const turn = leg * end.timeS;
    const crest = skateTime(settings, turn, Infinity);
    assert.equal(crest.leg, leg);
    assert.equal(crest.progress, leg % 2);
    assert.equal(crest.speedMs, 0);
    assert.equal(crest.timeS, turn);
    const offset = end.timeS / 100;
    const before = skateTime(settings, turn - offset, Infinity);
    const after = skateTime(settings, turn + offset, Infinity);
    near(after.progress, before.progress);
    near(after.speedMs, before.speedMs);
    near(after.timeS - before.timeS, 2 * offset);
    assert.ok(after.heightM < crest.heightM);
    assert.equal(after.leg, leg);
    assert.equal(before.leg, leg - 1);
  }
  for (const p of [0, .25, .5, .75, 1]) {
    const atMark = skateAt(settings, p);
    assert.deepEqual(skateTime(settings, atMark.timeS), atMark);
  }
  const half = descentTime(H, .5);
  for (const p of [.001, .125, .25, .37, .5, .75, .92, 1]) {
    const t = p <= .5 ? descentTime(H, p) : 2 * half - descentTime(H, 1 - p);
    near(skateAt(settings, p).timeS, t, 1e-9);
    near(skateTime(settings, t).progress, p, 1e-9);
  }

  let previous = -1;
  for (let i = 0; i <= 256; i++) {
    const p = i / 256;
    const sample = skateAt(settings, p), mirror = skateAt(settings, 1 - p);
    assert.ok(sample.timeS > previous);
    previous = sample.timeS;
    near(sample.heightM, H * (1 - Math.sin(Math.PI * p)));
    near(sample.potentialJ, m * g * sample.heightM);
    near(sample.kineticJ, .5 * m * sample.speedMs ** 2);
    near(sample.totalJ, m * g * H);
    near(sample.kineticJ + sample.potentialJ, sample.totalJ);
    near(sample.timeS + mirror.timeS, end.timeS);
    near(sample.heightM, mirror.heightM);
    near(sample.speedMs, mirror.speedMs);
    near(skateTime(settings, sample.timeS).progress, p);
    for (const leg of [1, 2, 3]) {
      const visit = skateAt(settings, p, leg);
      const time = leg * end.timeS + (leg % 2 ? end.timeS - sample.timeS : sample.timeS);
      near(visit.timeS, time);
      const frame = skateTime(settings, time, Infinity);
      assert.equal(frame.leg, visit.leg);
      near(frame.progress, p);
      near(frame.speedMs, sample.speedMs);
      near(frame.kineticJ + frame.potentialJ, sample.totalJ);
    }

    // Compare the velocity of the animated position against the displayed speed.
    if (p > 0 && p < 1) {
      const dt = end.timeS * 1e-6;
      const left = skateTime(settings, sample.timeS - dt);
      const right = skateTime(settings, sample.timeS + dt);
      const x = frame => -2 * H * Math.cos(Math.PI * frame.progress);
      const dx = x(right) - x(left), dy = right.heightM - left.heightM;
      near(Math.hypot(dx, dy) / (2 * dt), sample.speedMs, 1e-7);
      const reverseAt = 2 * end.timeS - sample.timeS;
      const returning = skateTime(settings, reverseAt + dt);
      const prior = skateTime(settings, reverseAt - dt);
      near((x(returning) - x(prior)) / (2 * dt), -dx / (2 * dt), 1e-7);
      near((returning.heightM - prior.heightM) / (2 * dt), -dy / (2 * dt), 1e-7);
      const acceleration = (right.speedMs - left.speedMs) / (2 * dt);
      near(acceleration, -g * dy / (2 * dt * sample.speedMs), 1e-7);
    }
  }
}

// The mass changes energies only. A fourfold height doubles speeds and times.
const small = skateAt(regular, .25);
const heavy = skateAt({...regular, massKg: 80}, .25);
const tall = skateAt({...regular, releaseM: 20}, .25);
near(heavy.timeS, small.timeS);
near(heavy.speedMs, small.speedMs);
near(heavy.kineticJ, 2 * small.kineticJ);
near(tall.timeS, 2 * small.timeS);
near(tall.speedMs, 2 * small.speedMs);
assert.deepEqual(skateAt(regular, .25), small);

for (const value of [undefined, null, '0', NaN, -Infinity, Infinity]) {
  assert.equal(skateTime(regular, value), null);
  assert.equal(skateAt(regular, value), null);
}
for (const p of [-.01, 1.01]) assert.equal(skateAt(regular, p), null);
for (const settings of [null, {}, {...regular, massKg: 0}, {...regular, massKg: 100.01},
  {...regular, massKg: 1.015}, {...regular, massKg: '1'}, {...regular, releaseM: .05},
  {...regular, releaseM: 20.05}, {...regular, releaseM: .11}, {...regular, releaseM: NaN}]) {
  assert.equal(skateAt(settings, .5), null);
  assert.equal(skateTime(settings, 0), null);
}
assert.equal(skateTime(regular, Number.MAX_VALUE, Infinity), null);
assert.equal(skateAt(regular, 0, Number.MAX_SAFE_INTEGER), null);
for (const leg of [null, -1, .5, '1', NaN, Infinity]) {
  assert.equal(skateAt(regular, .5, leg), null);
}
for (const stop of [null, -1, 0, .5, '1', NaN]) {
  assert.equal(skateTime(regular, 0, stop), null);
}
console.log('PASS skater: 4112 visits, both directions, seamless crests, timing, velocity, acceleration and energy.');
