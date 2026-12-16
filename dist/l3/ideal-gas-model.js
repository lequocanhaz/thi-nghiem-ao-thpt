import {gas, RGAS as R} from '../physics.js?v=17';
import {practice as earlierBench} from './gas-practice.js?v=94';

const minM3 = .002;
const maxM3 = .010;
const bathTemperatures = [250, 300, 350, 400, 450];
const roomK = 300;
const dosesPerMol = 25;
const maxDoses = 12;
const coolingFactor = Math.exp(-5 / 8);
const legacyKeys = ['volumeM3', 'doses', 'temperatureMK', 'bathK', 'valveOpen', 'sampled'];
const words = {
  invalid: ['Thao tác không hợp lệ trên xi lanh khí.', 'This action is invalid on the gas cylinder.'],
  openValve: ['Mở van nạp để bơm hoặc xả khí.', 'Open the charging valve to pump or bleed gas.'],
  closeValve: ['Khóa van nạp để giữ nguyên lượng khí khi đo.', 'Close the charging valve to hold the amount of gas while measuring.'],
  minGas: ['Đã đến lượng khí tối thiểu của xi lanh.', 'The cylinder is at its minimum gas charge.'],
  maxGas: ['Đã đến lượng khí tối đa của xi lanh.', 'The cylinder is at its maximum gas charge.'],
  settling: ['Khí đang trao đổi nhiệt với bể. Chờ nhiệt độ ổn định.', 'The gas is exchanging heat with the bath. Wait for its temperature to settle.'],
  locked: ['Đại lượng này đang được giữ cố định. Hãy chọn một đại lượng khác để khóa.', 'This quantity is fixed. Select a different quantity to hold constant.'],
  limit: ['Đã đến giới hạn của xi lanh hoặc bộ điều nhiệt.', 'The piston or thermostat has reached its limit.'],
  sampled: ['Đã lấy số đo. Ghi vào sổ tay trước khi đổi điều kiện.', 'Reading taken. Record it before changing the setup.'],
};

const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const legacy = state => plain(state) && Object.keys(state).length === 1 && earlierBench.validate(state);
const round = (value, digits) => Number(value.toFixed(digits));
const validVolume = value => Number.isFinite(value) && value >= minM3 && value <= maxM3;
const targetMK = state => state.bathK * 1000;
const equilibrated = state => state.temperatureMK === targetMK(state);

function initial97() {
  return {volumeM3: .006, doses: 6, temperatureMK: roomK * 1000, bathK: roomK, valveOpen: false, sampled: false};
}

function validateOld(state) {
  if (legacy(state)) return true;
  return plain(state) && Object.keys(state).length === legacyKeys.length && legacyKeys.every(key => Object.hasOwn(state, key)) &&
    validVolume(state.volumeM3) && Number.isInteger(state.doses) && state.doses > 0 && state.doses <= maxDoses &&
    Number.isInteger(state.temperatureMK) && state.temperatureMK >= bathTemperatures[0] * 1000 &&
    state.temperatureMK <= bathTemperatures.at(-1) * 1000 && bathTemperatures.includes(state.bathK) &&
    typeof state.valveOpen === 'boolean' && typeof state.sampled === 'boolean' &&
    (!state.sampled || (!state.valveOpen && equilibrated(state)));
}

function currentSetup(state) {
  // Earlier practice sessions already contain sampled 300 K, 0.24 mol readings.
  return legacy(state) ? {...initial97(), ...state, sampled: true} : state;
}

function applyOld(savedState, action) {
  const state = currentSetup(savedState);
  switch (action.type) {
    case 'move-piston':
      if (!validVolume(action.volumeM3)) return {message: words.invalid};
      return {state: state.volumeM3 === action.volumeM3 ? savedState : {...state, volumeM3: action.volumeM3, sampled: false}};
    case 'choose-bath':
      if (!bathTemperatures.includes(action.bathK)) return {message: words.invalid};
      return {state: state.bathK === action.bathK ? savedState : {...state, bathK: action.bathK, sampled: false}};
    case 'toggle-valve':
      return {state: {...state, valveOpen: !state.valveOpen, sampled: false}};
    case 'pump-dose':
    case 'vent-dose': {
      if (!state.valveOpen) return {message: words.openValve};
      const doses = state.doses + (action.type === 'pump-dose' ? 1 : -1);
      if (doses < 1 || doses > maxDoses) return {message: doses < 1 ? words.minGas : words.maxGas};
      return {state: {...state, doses, sampled: false}};
    }
    case 'thermal-step': {
      if (equilibrated(state)) return {message: words.invalid};
      const target = targetMK(state);
      const remaining = Math.round((state.temperatureMK - target) * coolingFactor);
      const temperatureMK = target + (Math.abs(remaining) <= 50 ? 0 : remaining);
      return {state: {...state, temperatureMK}};
    }
    case 'sample':
      if (state.valveOpen) return {message: words.closeValve};
      if (!equilibrated(state)) return {message: words.settling};
      return {state: {...state, sampled: true}, message: words.sampled};
    default:
      return {message: words.invalid};
  }
}

export const parts = ['cylinder', 'piston', 'gauge', 'heater', 'hose'];
export const labels = [
  ['Xi lanh', 'Cylinder'], ['Pít-tông', 'Piston'], ['Áp kế', 'Pressure gauge'],
  ['Bộ điều nhiệt', 'Thermostat'], ['Ống dẫn khí', 'Gas hose']
];

const argon = .039948;
const oldMolar = .028;
const variables = ['P', 'V', 'T'];
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const pressure = (n, T, V) => n * R * T / V; // kPa · L = J
const amounts = Array.from({length: maxDoses}, (_, i) => (i + 1) / dosesPerMol);

function initial() {
  return {kit: 0, lock: 'T', V: 6, T: 300, P: pressure(.24, 300, 6), n: .24, molar: argon, open: false, saved: false};
}

const keys = Object.keys(initial());
function validate(s) {
  if (!plain(s)) return false;
  if (!Object.hasOwn(s, 'kit')) return validateOld(s);
  if (Object.keys(s).length !== keys.length || !keys.every(key => Object.hasOwn(s, key)) ||
      !Number.isInteger(s.kit) || s.kit < 0 || s.kit > parts.length ||
      !variables.includes(s.lock) || !amounts.includes(s.n) || ![argon, oldMolar].includes(s.molar) ||
      typeof s.open !== 'boolean' || typeof s.saved !== 'boolean' ||
      !Number.isFinite(s.V) || s.V < 2 || s.V > 10 || !Number.isFinite(s.T) || s.T < 200 || s.T > 500 ||
      !Number.isFinite(s.P) || Math.abs(s.P - pressure(s.n, s.T, s.V)) > 1e-10) return false;
  return s.kit === parts.length || (!s.open && !s.saved && s.lock === 'T' && s.V === 6 && s.T === 300 && s.n === .24);
}

// Keep the original SI snapshots and rounding conventions for v94 and v97.
// A new control converts the active state only, keeping its original gas.
function setup(s) {
  if (s.kit !== undefined) return s;
  const {volumeM3, doses, temperatureMK, valveOpen} = currentSetup(s);
  const V = legacy(s) ? volumeM3 / .001 : volumeM3 * 1000;
  const T = temperatureMK / 1000, n = doses / dosesPerMol;
  const pressurePa = gas(n, T, V).p * 1000;
  const P = pressurePa / 1000;
  return {kit: parts.length, lock: 'T', V, T, P, n, molar: oldMolar, open: valveOpen, saved: false};
}

export function read(s) {
  const state = setup(s);
  return {...state, rms: Math.sqrt(3 * R * state.T / state.molar)};
}

export function evaluateIdealGasPractice(s) {
  if (!validate(s)) return null;
  const {V, T, n, P, rms} = read(s);
  return {volumeM3: s.volumeM3 ?? V / 1000, temperatureK: T, amountMol: n, pressurePa: P * 1000, rmsMps: rms};
}

export function range(s, id) {
  const {lock, V, T, P, n} = setup(s);
  const nR = n * R;
  if (id === 'P') {
    if (lock === 'T') return [nR * T / 10, nR * T / 2];
    if (lock === 'V') return [nR * 200 / V, nR * 500 / V];
    return [nR * 200 / 10, nR * 500 / 2];
  }
  if (id === 'V') return lock === 'P'
    ? [clamp(nR * 200 / P, 2, 10), clamp(nR * 500 / P, 2, 10)] : [2, 10];
  if (id === 'T') return lock === 'P'
    ? [clamp(P * 2 / nR, 200, 500), clamp(P * 10 / nR, 200, 500)] : [200, 500];
  return null;
}

function reading({V, T, P, n}) {
  return {volumeL: round(V, 2), pressureKPa: round(P, 1), temperatureK: round(T, 1), amountMol: n};
}

function measure(s) {
  if (!validate(s)) return null;
  if (legacy(s)) return earlierBench.measure(s);
  const state = setup(s);
  if (s.sampled === false || state.kit < parts.length || state.open) return null;
  return reading(state);
}

function canRecord(s) {
  return measure(s) !== null && !s.saved;
}

function afterRecord(s) {
  return canRecord(s) ? {...setup(s), saved: true} : s;
}

function setVariable(state, id, value) {
  if (id === state.lock) return {message: words.locked};
  const target = clamp(value, ...range(state, id));
  const message = target === value ? undefined : words.limit;
  if (target === state[id]) return {state, message};
  // Solve for just the free quantity. In particular, never recompute a
  // locked pressure from values rounded to the screen's resolution.
  const next = {...state, [id]: target};
  const {P, V, T, n, lock} = next;
  if (lock !== 'P' && id !== 'P') next.P = pressure(n, T, V);
  else if (lock !== 'V' && id !== 'V') next.V = clamp(n * R * T / P, 2, 10);
  else next.T = clamp(P * V / (n * R), 200, 500);
  if (state.saved) {
    const before = reading(state), after = reading(next);
    next.saved = earlierBench.columns.every(({key}) => before[key] === after[key]);
  }
  return {state: next, message};
}

function apply(raw, action) {
  if (!validate(raw) || !plain(action)) return {message: words.invalid};
  if (raw.kit === undefined && !['set', 'lock', 'reset', 'clear'].includes(action.type)) return applyOld(raw, action);
  const state = setup(raw);
  const {kit, open, molar} = state;
  if (action.type === 'clear') return {state: {...initial(), molar}};
  if (action.type === 'reset') return {state: {...initial(), kit, molar}};
  if (kit < parts.length) {
    if (action.type === 'fit' && action.part === parts[kit]) return {state: {...state, kit: kit + 1}};
    const [vi, en] = labels[kit];
    return {message: ['Hãy lắp ' + vi.toLowerCase() + ' vào vị trí đánh dấu.', 'Fit the ' + en.toLowerCase() + ' in the marked position.']};
  }
  switch (action.type) {
    case 'toggle-valve':
      return {state: {...state, open: !open}};
    case 'pump-dose':
    case 'vent-dose': {
      if (!open) return {message: words.openValve};
      const step = action.type === 'pump-dose' ? 1 : -1;
      const n = amounts[amounts.indexOf(state.n) + step];
      if (!n) return {message: step > 0 ? words.maxGas : words.minGas};
      // The valve suspends the experiment. The piston and thermostat
      // stay fixed until the user closes the valve at the new pressure.
      return {state: {...state, n, P: pressure(n, state.T, state.V), saved: false}};
    }
    case 'lock':
    case 'set':
      if (open) return {message: words.closeValve};
      if (!variables.includes(action.id)) return {message: words.invalid};
      if (action.type === 'lock') return {state: {...state, lock: action.id}};
      if (!Number.isFinite(action.value)) return {message: words.invalid};
      return setVariable(state, action.id, action.value);
    default:
      return {message: words.invalid};
  }
}

export const rc = {
  id: 'gas',
  name: ['Khí lí tưởng và chuyển động phân tử', 'Ideal gas and molecular motion'],
  prompt: ['Lắp bộ dụng cụ, khóa một đại lượng rồi kéo pít-tông hoặc thanh trượt. Quan sát chuyển động của các hạt và ghi số đo.',
    'Assemble the apparatus, hold one variable constant and drag the piston or a slider. Watch the particles and record readings.'],
  task: ['Giữ T ở 300 K, giảm V từ 6 L xuống 3 L. Giữ V ở 3 L và tăng T lên 350 K. Giữ p vừa đo và tăng T lên 450 K. Ghi số đo ở từng mốc, tính pV/(nT) rồi so sánh với R.',
    'Hold T at 300 K and reduce V from 6 L to 3 L. Hold V at 3 L and raise T to 350 K. Keep the resulting pressure constant and raise T to 450 K. Record each reading and compare pV/(nT) with R.'],
  limitations: ['Mỗi số đo ứng với một trạng thái cân bằng của khí lí tưởng. Khí Ar có M = 39,948 g/mol. Các phiên cũ giữ M = 28 g/mol. Khi van mở, mỗi lần bơm hoặc xả làm n tăng hoặc giảm 0,04 mol ở V và T cố định. Các hạt minh họa chuyển động nhiệt. Tốc độ căn quân phương tính theo √(3RT/M), với M tính bằng kg/mol. Độ chia của V, p và T lần lượt là 0,01 L, 0,1 kPa và 0,1 K.',
    'Each reading represents an ideal gas in equilibrium. Argon has M = 39.948 g/mol. Earlier sessions retain M = 28 g/mol. With the valve open, each pump or bleed step changes n by 0.04 mol at fixed V and T. Particles illustrate thermal motion. The root-mean-square speed is √(3RT/M), with M in kg/mol. V, p and T resolve 0.01 L, 0.1 kPa and 0.1 K respectively.'],
  columns: earlierBench.columns,
  initial, validate, measure, apply, canRecord, afterRecord,
  validateReading(state, values) {
    const expected = measure(state);
    return expected !== null && plain(values) && Object.keys(values).length === earlierBench.columns.length &&
      earlierBench.columns.every(({key}) => Object.hasOwn(values, key) && expected[key] === values[key]);
  }
};
