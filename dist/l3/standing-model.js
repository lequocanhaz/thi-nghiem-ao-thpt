import {standingPractice as legacy, waveFieldLabs} from './wave-field-practice.js?v=123';

const plain = value => value !== null && typeof value === 'object' &&
  Object.getPrototypeOf(value) === Object.prototype;
const media = {string: 50, spring: 6};
const oldSpeed = 1.2;
const validMedium = value => value === 'string' || value === 'spring';
const invalid = ['Kiểm tra lại dụng cụ và thang đo.', 'Check the equipment and its range.'];
const columns = [
  ...legacy.columns.map(c => c.key === 'length' ? {...c, label: ['Chiều dài', 'Length']} : c),
  {key: 'speed', label: ['Tốc độ truyền sóng', 'Wave speed'], unit: 'm/s'}
];

function prepared(medium) {
  return {driver:true, part:true, probe:true, running:false, read:false, medium, red:false, black:false,
    length:100, mode:medium === 'string' ? 2 : 4, probeX:medium === 'string' ? 250 : 125};
}

// Ordinary positions are integer thousandths. A snapped node or antinode may
// need an exact third or sixth. Never reinterpret a saved 333 as 1000/3.
function snapFraction(mode, probeX) {
  if (!Number.isInteger(mode) || mode < 1 || mode > 6 ||
      !Number.isFinite(probeX) || probeX < 0 || probeX > 1000) return null;
  const stops = 2 * mode;
  const fraction = Math.round(probeX / 1000 * stops) / stops;
  return 1000 * fraction === probeX ? fraction : null;
}

// The v114 switch and installation rules operate on a whole-number slider.
function sliderSettings(settings) {
  if (Number.isInteger(settings.probeX) || snapFraction(settings.mode, settings.probeX) === null) return settings;
  return {...settings, probeX:Math.round(settings.probeX)};
}

function validate(state) {
  if (!plain(state)) return false;
  if (!Object.hasOwn(state, 'medium')) return legacy.validate(sliderSettings(state));
  const {medium, red, black, ...settings} = state;
  return validMedium(medium) && typeof red === 'boolean' && typeof black === 'boolean' &&
    (!state.running || (red && black)) && legacy.validate(sliderSettings(settings));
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
  if (action.type === 'setting' &&
      (typeof action.key !== 'string' || !Object.hasOwn(waveFieldLabs.standing.fields, action.key))) {
    return {message:invalid};
  }
  // v114 sessions have neither a medium nor lead flags. They were prewired.
  const {medium, red, black, ...settings} = state;
  if (medium !== undefined && (action.type === 'power' || action.type === 'read')) {
    if (!red && !black) return {message:['Nối hai cặp cọc cùng màu từ máy phát đến bộ rung.',
      'Connect both leads from the generator to the vibrator.']};
    if (!red) return {message:['Nối hai cọc đỏ để khép mạch.', 'Connect the two red terminals to close the circuit.']};
    if (!black) return {message:['Nối hai cọc đen để khép mạch.', 'Connect the two black terminals to close the circuit.']};
  }
  const moveProbe = action.type === 'setting' && action.key === 'probeX';
  if (moveProbe && snapFraction(state.mode, action.value) !== null) {
    return {state:{...state, probeX:action.value, read:false}};
  }
  const result = legacy.apply(sliderSettings(settings), action);
  if (result.state && !moveProbe && snapFraction(result.state.mode, state.probeX) !== null) {
    // Keep the exact position across edits unless the new mode has no stop there.
    result.state.probeX = state.probeX;
  }
  if (result.state && medium !== undefined) Object.assign(result.state, {medium, red, black});
  if (!result.state && medium === 'spring' && (action.type === 'power' || action.type === 'read')) {
    if (state.driver && !state.part) return {message:['Gắn lò xo vào kẹp.', 'Clamp the spring.']};
    if (state.driver && state.part && !state.probe) return {message:['Đặt đầu dò lên lò xo.', 'Place the probe on the spring.']};
  }
  return result;
}

// Fixed slow motion per medium keeps the frequency ratios within each setup.
export function slowFactor(state) {
  return state.medium === 'spring' ? 1/12 : state.medium === 'string' ? 1/100 : 1/3;
}

// Material coordinate s is a fraction of the rest length from the upper end.
// Positive displacement is leftward for the string, downward for the spring.
// The probe reads amplitude, never the absolute value of an instantaneous sample.
const zero = () => 0;
function wave(state, time, live) {
  const {mode, medium} = state;
  const speed = medium === undefined ? oldSpeed : media[medium];
  const length = state.length / 100;
  const wavelength = 2 * length / mode;
  const frequency = speed / wavelength;
  const peak = 1.2; // cm
  const fraction = snapFraction(mode, state.probeX) ?? state.probeX / 1000;
  const position = length * fraction;
  const active = !live || state.running;
  const phase = 2 * Math.PI * (live ? time : frequency * time);
  const cos = active ? Math.cos(phase) : 0;
  const profile = s => {
    const halfWaves = mode * s;
    return Number.isInteger(halfWaves) ? 0 : peak * Math.sin(Math.PI * halfWaves);
  };
  const amplitude = active ? Math.abs(profile(fraction)) : 0;
  // x increases downwards. The incident wave travels upwards to x = 0,
  // where the reflected wave has equal and opposite displacement.
  const kL = Math.PI * mode;
  return {frequency, wavelength, length, mode, fraction, position, amplitude,
    nodes:mode + 1, antinodes:mode, speed, peak, cos,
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
  prompt:['Chọn dây hoặc lò xo. Nối đỏ với đỏ, đen với đen rồi bật máy phát. Chọn bậc n, đọc tần số riêng trên máy và kéo đầu dò để đo biên độ.',
    'Choose the string or spring. Connect red to red and black to black, then switch on the generator. Select harmonic n, read its natural frequency and drag the probe to measure amplitude.'],
  task:['Giữ chiều dài L cố định. Đo tại một nút và một bụng, rồi đổi bậc n. So sánh khoảng cách giữa hai nút liền nhau với λ/2 và số chỉ máy phát với tần số riêng fₙ = nv/(2L). Vì sao tại nút, hai sóng luôn triệt tiêu nhau?',
    'Keep the length L fixed. Measure at a node and an antinode, then change harmonic n. Compare adjacent node spacing with λ/2 and the generator reading with the natural frequency fₙ = nv/(2L). Why do the two waves always cancel at a node?'],
  limitations:['Máy phát tự chọn tần số cộng hưởng của bậc n. Bỏ qua hao phí và coi đầu rung có biên độ rất nhỏ là một nút. Sóng tới truyền từ dưới lên, phản xạ ngược pha ở đầu cố định phía trên. Mỗi sóng có biên độ 0,6 cm, tại bụng tổng hợp là 1,2 cm. Vị trí x đo từ đầu trên xuống theo chiều dài khi cân bằng. Li độ dương hướng trái trên dây và hướng xuống trên lò xo. Hình phóng đại li độ và phát chậm. Ở mức 1×, dây chạy chậm 100 lần (v = 50 m/s), lò xo 12 lần (v = 6 m/s), lượt cũ 3 lần (v = 1,2 m/s). Số chỉ tần số vẫn tính theo thời gian vật lí.',
    'The generator tunes to harmonic n. Losses are neglected and the small motion of the driven end is approximated by a node. The incident wave travels upward and reflects with a phase reversal at the fixed upper end. Each wave has amplitude 0.6 cm, giving 1.2 cm at an antinode. Measure x downwards from the top along the equilibrium length. Positive displacement is leftwards on the string and downwards on the spring. Motion is magnified. At 1×, playback is slowed by a factor of 100 for the string (v = 50 m/s), 12 for the spring (v = 6 m/s) and 3 for earlier runs (v = 1.2 m/s). The frequency reading uses physical time.'],
  columns, initial:() => prepared('string'), validate, apply, measure, validateReading,
  upgradeSession:upgradeStandingSession
};
