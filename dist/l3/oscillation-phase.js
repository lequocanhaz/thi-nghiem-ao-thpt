// Dynamics stay in SI units. A pull starts at rest, at either extreme.
const tau = 2 * Math.PI;
const rate = ({stiffnessNPerM, massKg}) => Math.sqrt(stiffnessNPerM / massKg);

export function sampleOscillator(state, timeS) {
  const omega = rate(state);
  const timeAngle = omega * timeS;
  const angleRad = timeAngle + (state.heldM < 0 ? Math.PI : 0);
  const amplitudeM = Math.abs(state.heldM);
  const positionM = state.heldM * Math.cos(timeAngle);
  return {positionM, velocityMPerS:-state.heldM * omega * Math.sin(timeAngle),
          accelerationMPerS2:-omega * omega * positionM, angleRad, amplitudeM};
}

function turn(p) {
  const fraction = p - Math.floor(p);
  // A full turn can land a few ulps below an integer after a phase seek.
  return fraction < 1e-12 || fraction > 1 - 1e-12 ? 0 : fraction;
}

// The dial projects the rotating point vertically, so x = A sin(2πp).
// A cosine launch at the positive extreme is at p=1/4, a negative one at 3/4.
export function oscillatorFrame(state, timeS) {
  const {angleRad, amplitudeM, positionM, velocityMPerS, accelerationMPerS2} =
    sampleOscillator(state, timeS);
  return {
    p: amplitudeM ? turn(angleRad / tau + .25) : 0,
    A: amplitudeM * 100,
    T: tau / rate(state),
    pos: positionM * 100,
    v: velocityMPerS * 100,
    a: accelerationMPerS2 * 100,
    E: 500 * state.stiffnessNPerM * amplitudeM ** 2,
    K: 500 * state.massKg * velocityMPerS ** 2
  };
}

export function seekSeconds(state, p) {
  const launch = state.heldM < 0 ? .75 : .25;
  return turn(p - launch) * (tau / rate(state));
}

// The 24 engraved stops are π/12 apart. Keep 2π at the slider's right edge.
const stops = [
  '0', 'π/12', 'π/6', 'π/4', 'π/3', '5π/12',
  'π/2', '7π/12', '2π/3', '3π/4', '5π/6', '11π/12',
  'π', '13π/12', '7π/6', '5π/4', '4π/3', '17π/12',
  '3π/2', '19π/12', '5π/3', '7π/4', '11π/6', '23π/12', '2π'
];

export function radianLabel(p, english = false) {
  const fraction = p === 1 ? 1 : turn(p);
  const index = Math.round(fraction * 24);
  if (Math.abs(fraction - index / 24) < 1e-10) return stops[index];
  const radians = (fraction * tau).toFixed(3);
  return english ? radians : radians.replace('.', ',');
}
