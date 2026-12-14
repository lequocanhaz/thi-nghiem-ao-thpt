import {G} from '../physics.js?v=17';

export const skateFields = {
  massKg: {min: .01, max: 100, step: .01, initial: 40, label: ['Khối lượng', 'Mass'], unit: 'kg'},
  releaseM: {min: .1, max: 20, step: .05, initial: 5, label: ['Độ cao thả', 'Release height'], unit: 'm'}
};

function onScale(value, {min, max, step}) {
  if (!Number.isFinite(value) || value < min || value > max) return false;
  const tick = (value - min) / step;
  return Math.abs(tick - Math.round(tick)) < 1e-7;
}

function valid(s) {
  return s && onScale(s.massKg, skateFields.massKg) && onScale(s.releaseM, skateFields.releaseM);
}

// x = -2H cos(theta), h = H(1 - sin(theta)). With no drag,
// ds/dtheta = H sqrt(1 + 3 sin²(theta)) and v² = 2gH sin(theta).
// Integrate dt = ds/v on the left half, in units of sqrt(H/g).
// theta = pi u²/2 removes the singularity at rest. Mirror for the right side.
function rate(u) {
  if (u < 1e-8) return Math.sqrt(Math.PI); // Limit at rest, with O(u⁴) correction.
  const s = Math.sin(Math.PI * u * u / 2);
  return Math.PI * u * Math.sqrt((1 + 3 * s * s) / (2 * s));
}

function integral(a, b) {
  return (b - a) * (rate(a) + 4 * rate((a + b) / 2) + rate(b)) / 6;
}

const panels = 512;
const clock = new Float64Array(panels + 1);
for (let i = 0; i < panels; i++) {
  clock[i + 1] = clock[i] + integral(i / panels, (i + 1) / panels);
}
const half = clock[panels];

function timeAt(progress) {
  const u = Math.sqrt(2 * Math.min(progress, 1 - progress));
  const i = Math.floor(u * panels);
  const t = clock[i] + integral(i / panels, u);
  return progress <= .5 ? t : 2 * half - t;
}

function progressAt(time) {
  const t = Math.min(time, 2 * half - time);
  let lo = 0, hi = panels;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (clock[mid] <= t) lo = mid;
    else hi = mid;
  }
  // Interpolate within the panel, then refine using dt/du.
  const a = lo / panels;
  let u = (lo + (t - clock[lo]) / (clock[hi] - clock[lo])) / panels;
  for (let i = 0; i < 2; i++) u += (t - clock[lo] - integral(a, u)) / rate(u);
  const p = time <= half ? u * u / 2 : 1 - u * u / 2;
  const mark = Math.round(4 * p) / 4;
  return mark > 0 && mark < 1 && Math.abs(p - mark) < 1e-14 ? mark : p;
}

function sample({massKg, releaseM}, progress, timeS, leg) {
  // Keep every sampled time representable by the practice notebook.
  if (!validLeg(leg) || timeS > 1e15) return null;
  const drop = Math.sin(Math.PI * Math.min(progress, 1 - progress));
  const heightM = releaseM * (1 - drop);
  const totalJ = massKg * G * releaseM;
  return {
    progress, timeS, leg, heightM, speedMs: Math.sqrt(2 * G * releaseM * drop),
    potentialJ: massKg * G * heightM, kineticJ: totalJ * drop, totalJ
  };
}

// A leg is one crossing. The leg number is the number of completed
// crossings, so the two visits to one mark have distinct times. At a
// turning point the next leg starts immediately, with zero speed.
const validLeg = leg => Number.isSafeInteger(leg) && leg >= 0;

export function skateAt(settings, progress, leg = 0) {
  if (!valid(settings) || !Number.isFinite(progress) || progress < 0 || progress > 1 || !validLeg(leg)) return null;
  if (progress === 1 - leg % 2) leg++;
  const scale = Math.sqrt(settings.releaseM / G);
  const duration = 2 * half * scale;
  const outbound = timeAt(progress) * scale;
  const elapsedS = leg * duration + (leg % 2 ? duration - outbound : outbound);
  return sample(settings, progress, elapsedS, leg);
}

// One ride is a round trip. For a continuous run use endLeg = Infinity.
// Fold the absolute lab time at the crests instead of restarting a clock
// there; a frame crossing either crest retains all its excess time.
export function skateTime(settings, elapsedS, endLeg = 2) {
  if (!valid(settings) || !Number.isFinite(elapsedS) ||
      !(endLeg === Infinity || validLeg(endLeg) && endLeg > 0)) return null;
  const scale = Math.sqrt(settings.releaseM / G);
  const duration = 2 * half * scale;
  if (elapsedS <= 0) return sample(settings, 0, 0, 0);
  if (elapsedS >= endLeg * duration) return sample(settings, endLeg % 2, endLeg * duration, endLeg);
  const crossings = elapsedS / duration;
  const nearest = Math.round(crossings);
  if (!validLeg(nearest)) return null;
  if (elapsedS === nearest * duration) return sample(settings, nearest % 2, elapsedS, nearest);
  const leg = Math.floor(crossings);
  const t = Math.max(0, Math.min(duration, elapsedS - leg * duration));
  const progress = progressAt((leg % 2 ? duration - t : t) / scale);
  return sample(settings, progress, elapsedS, leg);
}

// Geometry in display units. The view scales with release height in metres.
export function landing(p) {
  const a=Math.PI*p;
  return [-10*Math.cos(a),5*(1-Math.sin(a)),Math.atan2(-Math.cos(a),2*Math.sin(a))];
}

export function locate(point){
  // Project onto the nearest point of the ellipse in world coordinates.
  // Search a short, bounded arc so even a loose drag above the deck works.
  function cost(p){
    const [x,y]=landing(p);
    return (x-point.x)**2+(y-point.y)**2;
  }
  let k=0;
  for(let i=1;i<=40;i++)if(cost(i/40)<cost(k/40))k=i;
  let lo=Math.max(0,(k-1)/40),hi=Math.min(1,(k+1)/40);
  for(let i=0;i<16;i++){
    const d=(hi-lo)/3;
    if(cost(lo+d)<cost(hi-d))hi-=d;else lo+=d;
  }
  const p=(lo+hi)/2, mark=Math.round(p*4)/4;
  return Math.abs(mark-p)<.024?mark:p;
}
