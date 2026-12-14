import {standingPractice as legacy, waveFieldLabs} from './wave-field-practice.js?v=123';

const plain = value => value !== null && typeof value === 'object' &&
  Object.getPrototypeOf(value) === Object.prototype;
const media = {string: 50, spring: 6};
const oldSpeed = 1.2;
const validMedium = value => value === 'string' || value === 'spring';
const invalid = ['Kiểm tra lại dụng cụ và thang đo.', 'Check the equipment and its range.'];
const columns = [
  ...legacy.columns.map(c => {
    const label = {length:['Chiều dài','Length'], frequency:['Tần số','Frequency'],
      nodes:['Số nút','Nodes'],mode:['Số nửa bước sóng 2L/λ','Half-wavelengths 2L/λ']}[c.key];
    return label ? {...c,label} : c;
  }),
  {key: 'speed', label: ['Tốc độ truyền sóng', 'Wave speed'], unit: 'm/s'}
];

function prepared(medium) {
  return {driver:true, part:true, probe:true, running:false, read:false, medium, red:false, black:false,
    length:100, mode:medium === 'string' ? 2 : 4, probeX:medium === 'string' ? 250 : 125};
}

export const maxFrequency = 1000;
const inBand = f => Number.isInteger(f) && f >= 1 && f <= maxFrequency;
function countHalfWaves(s) {
  return s.frequency === undefined ? s.mode : s.length * s.frequency / (50 * media[s.medium]);
}

// Ordinary positions are integer thousandths. A snapped node or antinode may
// need an exact third or sixth. Never reinterpret a saved 333 as 1000/3.
function snapFraction(mode, probeX) {
  if (!Number.isFinite(mode) || mode <= 0 ||
      !Number.isFinite(probeX) || probeX < 0 || probeX > 1000) return null;
  const stops = 2 * mode;
  const fraction = Math.round(probeX / 1000 * stops) / stops;
  return 1000 * fraction === probeX ? fraction : null;
}

// Snap within the ruler, using a smaller window when nodes are close.
export function probeValue(state, fraction) {
  const f=Math.min(1,Math.max(0,fraction)), q=countHalfWaves(state);
  const closest=Math.round(2*q*f)/(2*q);
  return closest<=1 && Math.abs(f-closest)<Math.min(.013,.13/q)
    ? 1000*closest : Math.round(1000*f);
}

// The v114 switch and installation rules operate on a whole-number slider.
function sliderSettings(settings, q=settings.mode) {
  if (Number.isInteger(settings.probeX) || snapFraction(q, settings.probeX) === null) return settings;
  return {...settings, probeX:Math.round(settings.probeX)};
}

function validate(state) {
  if (!plain(state)) return false;
  if (!Object.hasOwn(state, 'medium')) return legacy.validate(sliderSettings(state));
  const {medium, red, black, frequency, ...settings} = state;
  return validMedium(medium) && (!Object.hasOwn(state,'frequency') || inBand(frequency)) &&
    typeof red === 'boolean' && typeof black === 'boolean' &&
    (!state.running || (red && black)) && legacy.validate(sliderSettings(settings,countHalfWaves(state)));
}

const sockets = new Set(['source-red', 'source-black', 'driver-red', 'driver-black']);
function wire(state, {from, to}) {
  if (!Object.hasOwn(state, 'medium')) {
    return {message:['Lượt cũ đã nối sẵn. Chọn Dây để tự nối mạch mới.',
      'This older trial is prewired. Choose String to wire a new circuit.']};
  }
  if (!sockets.has(from) || !sockets.has(to)) {
    return {message:['Chọn một cọc trên máy phát và một cọc trên bộ rung.',
      'Select a terminal on the generator and one on the vibrator.']};
  }
  const [start, colour] = from.split('-');
  const [end, target] = to.split('-');
  if (start === end) {
    return {message:['Hai đầu dây phải nối hai thiết bị khác nhau.',
      'Connect the two ends of the lead to different devices.']};
  }
  if (colour !== target) {
    return {message:['Nối cọc đỏ với đỏ và cọc đen với đen.',
      'Match red to red and black to black.']};
  }
  return {state:{...state, [colour]:!state[colour], running:false, read:false}};
}

function apply(state, action) {
  if (!validate(state) || !plain(action)) return {message:invalid};
  if (action.type === 'medium') {
    return validMedium(action.value) ? {state:prepared(action.value)} : {message:invalid};
  }
  if (action.type === 'wire') return wire(state, action);
  if (action.type === 'setting' && action.key === 'frequency') {
    if (!state.medium || !inBand(action.value)) return {message:invalid};
    const next = {...state, frequency:action.value, read:false};
    if (snapFraction(countHalfWaves(next),next.probeX) === null) next.probeX = Math.round(next.probeX);
    return {state:next};
  }
  if (action.type === 'setting' &&
      (typeof action.key !== 'string' || !Object.hasOwn(waveFieldLabs.standing.fields, action.key))) {
    return {message:invalid};
  }
  // v114 sessions have neither a medium nor lead flags. They were prewired.
  const {medium, red, black, frequency, ...settings} = state;
  if (medium !== undefined && (action.type === 'power' || action.type === 'read')) {
    if (!red && !black) return {message:['Nối hai cặp cọc cùng màu từ máy phát đến bộ rung.',
      'Connect both leads from the generator to the vibrator.']};
    if (!red) return {message:['Nối hai cọc đỏ để khép mạch.', 'Connect the two red terminals to close the circuit.']};
    if (!black) return {message:['Nối hai cọc đen để khép mạch.', 'Connect the two black terminals to close the circuit.']};
  }
  const moveProbe = action.type === 'setting' && action.key === 'probeX';
  if (moveProbe && snapFraction(countHalfWaves(state), action.value) !== null) {
    return {state:{...state, probeX:action.value, read:false}};
  }
  const result = legacy.apply(sliderSettings(settings,countHalfWaves(state)), action);
  if (result.state && medium !== undefined) {
    Object.assign(result.state, {medium, red, black});
    // Direct tuning holds Hz fixed on length edits. A preset instead holds n fixed.
    if (frequency !== undefined && !(action.type === 'setting' && action.key === 'mode'))
      result.state.frequency=frequency;
  }
  if (result.state && !moveProbe && snapFraction(countHalfWaves(result.state), state.probeX) !== null) {
    // Keep the exact position across edits unless the new mode has no stop there.
    result.state.probeX = state.probeX;
  }
  if (!result.state && medium === 'spring' && (action.type === 'power' || action.type === 'read')) {
    if (state.driver && !state.part) return {message:['Gắn lò xo vào kẹp.', 'Clamp the spring.']};
    if (state.driver && state.part && !state.probe) return {message:['Đặt đầu dò lên lò xo.', 'Place the probe on the spring.']};
  }
  return result;
}

// Keep the original clocks for presets. Bound direct tuning to 0.5–2 visible cycles/s at 1×.
export function slowFactor(state) {
  const base=state.medium === 'spring' ? 12 : state.medium === 'string' ? 100 : 3;
  return 1/(state.frequency===undefined ? base :
    Math.max(state.frequency/2,Math.min(base,2*state.frequency)));
}

// Material coordinate s is a fraction of the rest length from the upper end.
// Positive displacement is leftward for the string, downward for the spring.
// The probe reads amplitude, never the absolute value of an instantaneous sample.
const zero = () => 0;
function wave(state, time, live) {
  const {medium} = state, mode=countHalfWaves(state);
  const speed = medium === undefined ? oldSpeed : media[medium];
  const length = state.length / 100;
  const wavelength = state.frequency === undefined ? 2*length/mode : speed/state.frequency;
  const frequency = state.frequency ?? speed/wavelength;
  // Limit peak strain kA so neighbouring spring elements stay ordered.
  const peak = Math.min(1.2, .48*100*wavelength/(2*Math.PI)); // cm
  const fraction = snapFraction(mode, state.probeX) ?? state.probeX / 1000;
  const position = length * fraction;
  const active = !live || state.running;
  const phase = 2 * Math.PI * (live ? time : frequency * time);
  const cos = active ? Math.cos(phase) : 0;
  const profile = s => {
    const halfWaves = mode * s;
    return Math.abs(halfWaves-Math.round(halfWaves))<1e-12 ? 0 : peak * Math.sin(Math.PI * halfWaves);
  };
  const amplitude = active ? Math.abs(profile(fraction)) : 0;
  // x increases downwards. The incident wave travels upwards to x = 0,
  // where the reflected wave has equal and opposite displacement.
  const kL = Math.PI * mode;
  // At high density, show four wavelengths at a time, with overlap at each pan.
  const plotSpan=mode>10 ? 8/mode : 1;
  const plotStart=mode>10 ? Math.max(0, Math.min(1-plotSpan,
    (4*Math.round(fraction*mode/4)-4)/mode)) : 0;
  return {frequency, wavelength, length, mode, halfWaves:mode, plotSpan, plotStart,
    fraction, position, amplitude, nodes:Math.floor(mode)+1,
    antinodes:Math.floor(mode+.5), speed, peak, cos,
    u:active ? s => profile(s) * cos : zero,
    incident:active ? s => .5 * peak * Math.sin(kL * s + phase) : zero,
    reflected:active ? s => .5 * peak * Math.sin(kL * s - phase) : zero};
}

// The analytical solution uses physical seconds, even in an unpowered setup.
export function standingSample(state, seconds = 0) {
  return wave(state, seconds, false);
}

// The animation integrates cycles rather than resetting phase on a frequency edit.
export function standingFrame(state, cycles = 0) {
  return wave(state, cycles, true);
}

function measure(state) {
  if (!validate(state) || !state.read) return null;
  if (!Object.hasOwn(state, 'medium') && Number.isInteger(state.probeX)) {
    return {...legacy.measure(state), speed:oldSpeed};
  }
  const sample = standingSample(state);
  return Object.fromEntries(columns.map(({key}) => [key, Number(sample[key].toFixed(7))]));
}

function validateReading(state, values) {
  const expected = measure(state);
  return Boolean(expected && plain(values) && Object.keys(values).length === columns.length &&
    columns.every(({key}) => Object.hasOwn(values, key) && values[key] === expected[key]));
}

// Called on the freshly decoded document, before the regular session validator.
// Only append to authentic eight-column rows. Any malformed row still fails import.
export function upgradeStandingSession(session) {
  if (!plain(session) || session.labId !== 'standing' || !Array.isArray(session.runs)) return session;
  for (const run of session.runs) {
    if (!Array.isArray(run?.readings)) continue;
    for (const row of run.readings) {
      if (plain(row) && plain(row.values) && !Object.hasOwn(row.values, 'speed') &&
          legacy.validate(row.state) && legacy.validateReading(row.state, row.values)) {
        row.values.speed = oldSpeed;
      }
    }
  }
  return session;
}

export const standingModel = {
  id:'standing',
  name:['Sóng dừng', 'Standing waves'],
  prompt:['Chọn dây hoặc lò xo. Nối đỏ với đỏ, đen với đen rồi bật máy phát. Đặt tần số từ 1 đến 1.000 Hz hoặc chọn bậc cộng hưởng n. Kéo đầu dò để đo biên độ.',
    'Choose the string or spring. Connect red to red and black to black, then switch on the generator. Set 1–1,000 Hz or select a resonant harmonic n. Drag the probe to measure amplitude.'],
  task:['Giữ chiều dài L cố định. Đo tại một nút và một bụng, rồi đổi bậc n. So sánh khoảng cách giữa hai nút liền nhau với λ/2 và số chỉ máy phát với tần số riêng fₙ = nv/(2L). Vì sao tại nút, hai sóng luôn triệt tiêu nhau?',
    'Keep the length L fixed. Measure at a node and an antinode, then change harmonic n. Compare adjacent node spacing with λ/2 and the generator reading with the natural frequency fₙ = nv/(2L). Why do the two waves always cancel at a node?'],
  limitations:['Sóng tới từ bộ rung phản xạ ngược pha ở đầu trên cố định. Mô hình bỏ qua hao phí và cộng hai sóng cùng biên độ. Khi 2Lf/v là số nguyên, đầu dưới là nút và hệ cộng hưởng. Ở tần số khác, đầu dưới dao động. Biên độ bụng tối đa 1,2 cm, giảm khi bước sóng ngắn để độ biến dạng không quá 48%. Đồ thị tự phóng vùng đầu dò khi có trên 10 nửa bước sóng. Phát chậm chỉ ảnh hưởng hình ảnh.',
    'The incident wave reflects with a phase reversal at the fixed top. Two waves of equal amplitude are added without damping. For integer 2Lf/v the lower end is a node at resonance. Otherwise the driven end moves. The antinode amplitude is capped at 1.2 cm and decreases at short wavelengths to limit strain to 48%. Beyond ten half-wavelengths the plot magnifies the probe region. Slow motion affects playback only.'],
  columns, initial:() => prepared('string'), validate, apply, measure, validateReading,
  upgradeSession:upgradeStandingSession
};
