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

function validate(state) {
  if (!plain(state)) return false;
  if (!Object.hasOwn(state, 'medium')) return legacy.validate(state);
  const {medium, red, black, ...settings} = state;
  return validMedium(medium) && typeof red === 'boolean' && typeof black === 'boolean' &&
    (!state.running || (red && black)) && legacy.validate(settings);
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
  const result = legacy.apply(settings, action);
  if (result.state && medium !== undefined) Object.assign(result.state, {medium, red, black});
  if (!result.state && medium === 'spring' && (action.type === 'power' || action.type === 'read')) {
    if (state.driver && !state.part) return {message:['Gắn lò xo vào kẹp.', 'Clamp the spring.']};
    if (state.driver && state.part && !state.probe) return {message:['Đặt đầu dò lên lò xo.', 'Place the probe on the spring.']};
  }
  return result;
}

// Material coordinate s is a fraction of the rest length from the upper end.
// Positive displacement is leftward for the string, downward for the spring.
// The probe reads amplitude, never the absolute value of an instantaneous sample.
export function standingSample(state, seconds = 0) {
  const {mode, medium} = state;
  const speed = medium === undefined ? oldSpeed : media[medium];
  const length = state.length / 100;
  const wavelength = 2 * length / mode;
  const frequency = speed / wavelength;
  const peak = 1.2; // cm
  const fraction = state.probeX / 1000;
  const position = length * fraction;
  const cos = Math.cos(2 * Math.PI * frequency * seconds);
  const profile = s => {
    const halfWaves = mode * s;
    return Number.isInteger(halfWaves) ? 0 : peak * Math.sin(Math.PI * halfWaves);
  };
  const amplitude = Math.abs(profile(fraction));
  return {frequency, wavelength, length, mode, position, amplitude,
    nodes:mode + 1, antinodes:mode, speed, peak, cos, u:s => profile(s) * cos};
}

function measure(state) {
  if (!validate(state) || !state.read) return null;
  if (!Object.hasOwn(state, 'medium')) return {...legacy.measure(state), speed:oldSpeed};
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
  prompt:['Chọn dây hoặc lò xo. Nối hai cọc đỏ với nhau và hai cọc đen với nhau. Bật bộ rung, kéo đầu dò rồi đọc biên độ để ghi số đo.',
    'Choose the string or spring. Connect red to red and black to black. Start the vibrator, drag the probe and read the amplitude before recording.'],
  task:['Nối máy phát với bộ rung. Đo biên độ tại một nút và một bụng. Đổi bậc dao động rồi so sánh khoảng cách giữa hai nút liên tiếp với nửa bước sóng.',
    'Connect the generator to the vibrator. Measure amplitude at a node and an antinode. Change the harmonic and compare the spacing of adjacent nodes with half the wavelength.'],
  limitations:['Hai đầu là nút. Mô hình cộng hưởng lí tưởng bỏ qua hao phí. Tốc độ truyền sóng trên dây là 50 m/s, trên lò xo là 6 m/s. Lượt cũ giữ tốc độ 1,2 m/s. Biên độ tại bụng là 1,2 cm. Đầu dò đo biên độ tại vị trí cân bằng đã chọn.',
    'Both ends are nodes. The ideal resonant model neglects losses. Wave speeds are 50 m/s on the string and 6 m/s on the spring. Earlier runs keep 1.2 m/s. Antinode amplitude is 1.2 cm. The probe measures amplitude at the selected equilibrium position.'],
  columns, initial:() => prepared('string'), validate, apply, measure, validateReading,
  upgradeSession:upgradeStandingSession
};
