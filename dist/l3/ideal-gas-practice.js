import {gas} from '../physics.js?v=17';
import {practice as earlierBench} from './gas-practice.js?v=94';

const minM3 = .002;
const maxM3 = .010;
const fullPistonFraction = .86;
const bathTemperatures = [250, 300, 350, 400, 450];
const roomK = 300;
const dosesPerMol = 25;
const maxDoses = 12;
const coolingFactor = Math.exp(-5 / 8);
const stepMs = 225;
const modelKeys = ['volumeM3', 'doses', 'temperatureMK', 'bathK', 'valveOpen', 'sampled'];
const words = {
  invalid: ['Thao tác không hợp lệ trên xi lanh khí.', 'This action is invalid on the gas cylinder.'],
  openValve: ['Mở van nạp để bơm hoặc xả khí.', 'Open the charging valve to pump or bleed gas.'],
  closeValve: ['Khóa van nạp để giữ nguyên lượng khí khi đo.', 'Close the charging valve to hold the amount of gas while measuring.'],
  minGas: ['Đã đến lượng khí tối thiểu của xi lanh.', 'The cylinder is at its minimum gas charge.'],
  maxGas: ['Đã đến lượng khí tối đa của xi lanh.', 'The cylinder is at its maximum gas charge.'],
  settling: ['Khí đang trao đổi nhiệt với bể. Chờ nhiệt độ ổn định.', 'The gas is exchanging heat with the bath. Wait for its temperature to settle.'],
  ready: ['Đã cân bằng nhiệt. Lấy số đo để ghi vào sổ tay.', 'Thermal equilibrium reached. Take a reading for the notebook.'],
  sampled: ['Đã lấy số đo. Ghi vào sổ tay trước khi đổi điều kiện.', 'Reading taken. Record it before changing the setup.'],
};

const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const legacy = state => plain(state) && Object.keys(state).length === 1 && earlierBench.validate(state);
const round = (value, digits) => Number(value.toFixed(digits));
const validVolume = value => Number.isFinite(value) && value >= minM3 && value <= maxM3;
const targetMK = state => state.bathK * 1000;
const equilibrated = state => state.temperatureMK === targetMK(state);

function initial() {
  return {volumeM3: .006, doses: 6, temperatureMK: roomK * 1000, bathK: roomK, valveOpen: false, sampled: false};
}

function validate(state) {
  if (legacy(state)) return true;
  return plain(state) && Object.keys(state).length === modelKeys.length && modelKeys.every(key => Object.hasOwn(state, key)) &&
    validVolume(state.volumeM3) && Number.isInteger(state.doses) && state.doses > 0 && state.doses <= maxDoses &&
    Number.isInteger(state.temperatureMK) && state.temperatureMK >= bathTemperatures[0] * 1000 &&
    state.temperatureMK <= bathTemperatures.at(-1) * 1000 && bathTemperatures.includes(state.bathK) &&
    typeof state.valveOpen === 'boolean' && typeof state.sampled === 'boolean' &&
    (!state.sampled || (!state.valveOpen && equilibrated(state)));
}

function currentSetup(state) {
  // Earlier practice sessions already contain sampled 300 K, 0.24 mol readings.
  return legacy(state) ? {...initial(), ...state, sampled: true} : state;
}

export function evaluateIdealGasPractice(state) {
  if (!validate(state)) return null;
  const {volumeM3, doses, temperatureMK} = currentSetup(state);
  const temperatureK = temperatureMK / 1000;
  const amountMol = doses / dosesPerMol;
  const {p, vrms} = gas(amountMol, temperatureK, volumeM3 * 1000);
  return {volumeM3, temperatureK, amountMol, pressurePa: p * 1000, rmsMps: vrms};
}

function measure(state) {
  if (legacy(state)) return earlierBench.measure(state);
  if (!state?.sampled) return null;
  const observed = evaluateIdealGasPractice(state);
  return observed && {volumeL: round(observed.volumeM3 * 1000, 2), pressureKPa: round(observed.pressurePa / 1000, 1),
    temperatureK: round(observed.temperatureK, 1), amountMol: observed.amountMol};
}

function apply(savedState, action) {
  if (!validate(savedState) || !plain(action)) return {message: words.invalid};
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

function mount(host, {getState, dispatch, t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const view = host.ownerDocument.defaultView;
  const listener = new view.AbortController();
  const {signal} = listener;
  const tr = (vi, en) => t([vi, en]);
  const format = digits => new Intl.NumberFormat(tr('vi-VN', 'en-US'), {minimumFractionDigits: digits, maximumFractionDigits: digits});
  const whole = format(0), tenth = format(1), hundredth = format(2);
  const readout = (key, vi, en, unit) => `<div><dt>${tr(vi, en)}</dt><dd><span data-ideal-read="${key}"></span> <small>${unit}</small></dd></div>`;
  const bathButton = bathK => `<button type="button" data-ideal-bath="${bathK}" aria-pressed="false"><span class="ideal-bath-icon" aria-hidden="true"></span>${bathK} K</button>`;
  host.innerHTML = `<div class="practice-ideal-gas">
    <p id="ideal-piston-instructions" class="ideal-instructions">${tr('Kéo tay pít-tông hoặc dùng phím mũi tên. Chọn bể ổn nhiệt và dùng van cùng bơm để đổi lượng khí.', 'Drag the piston handle or use the arrow keys. Select a temperature bath, and use the valve and pump to change the gas charge.')}</p>
    <div class="ideal-apparatus">
      <dl class="ideal-instruments">
        ${readout('volume', 'Thể tích', 'Volume', 'L')}${readout('pressure', 'Áp suất', 'Pressure', 'kPa')}
        ${readout('temp', 'Nhiệt độ', 'Temperature', 'K')}${readout('amount', 'Lượng khí', 'Amount of gas', 'mol')}
      </dl>
      <div class="ideal-cylinder-tube" data-ideal-tube>
        <canvas width="720" height="150" data-ideal-molecules aria-hidden="true"></canvas>
        <span class="ideal-piston-plate" aria-hidden="true"></span>
        <span class="ideal-piston-rod" aria-hidden="true"></span>
        <button class="ideal-piston-handle" type="button" data-ideal-piston role="slider" aria-orientation="horizontal" aria-describedby="ideal-piston-instructions" aria-label="${tr('Pít-tông xi lanh', 'Cylinder piston')}" aria-valuemin="2" aria-valuemax="10"><span aria-hidden="true"></span></button>
      </div>
      <div class="ideal-bath" data-ideal-jacket><span data-ideal-bath-label></span></div>
      <label class="ideal-spatial-volume" data-ideal-spatial-keys hidden>
        <span>${tr('Điều chỉnh pít-tông (L)', 'Adjust piston (L)')}</span>
        <input type="range" min="2" max="10" step="0.01" data-ideal-spatial-volume>
      </label>
      <p class="ideal-particle-speed">${tr('Tốc độ hiệu dụng của phân tử', 'Molecular root-mean-square speed')} <strong><span data-ideal-rms></span> m/s</strong></p>
    </div>
    <div class="ideal-controls">
      <div class="ideal-baths" role="group" aria-label="${tr('Bể ổn nhiệt', 'Temperature baths')}">${bathTemperatures.map(bathButton).join('')}</div>
      <div class="ideal-pump" role="group" aria-label="${tr('Bộ cấp khí và van', 'Gas pump and valve')}">
        <button type="button" data-ideal-valve><span aria-hidden="true" class="ideal-valve-mark"></span><span data-ideal-valve-label></span></button>
        <button type="button" data-ideal-pump>+ ${tr('Bơm 0,04 mol', 'Pump 0.04 mol')}</button>
        <button type="button" data-ideal-vent>− ${tr('Xả 0,04 mol', 'Bleed 0.04 mol')}</button>
      </div>
      <button type="button" data-ideal-sample class="practice-primary">${tr('Lấy số đo', 'Take a reading')}</button>
    </div>
    <p class="ideal-status" data-ideal-feedback role="status"></p>
  </div>`;

  const find = selector => host.querySelector(selector);
  const tube = find('[data-ideal-tube]');
  const piston = find('[data-ideal-piston]');
  const canvas = find('[data-ideal-molecules]');
  const context = canvas.getContext('2d');
  const status = find('[data-ideal-feedback]');
  const valve = find('[data-ideal-valve]');
  const valveLabel = find('[data-ideal-valve-label]');
  const bathJacket = find('[data-ideal-jacket]');
  const bathLabel = find('[data-ideal-bath-label]');
  const spatialKeys = find('[data-ideal-spatial-keys]');
  const spatialVolume = find('[data-ideal-spatial-volume]');
  const pump = find('[data-ideal-pump]');
  const vent = find('[data-ideal-vent]');
  const sample = find('[data-ideal-sample]');
  const rms = find('[data-ideal-rms]');
  const meters = ['volume', 'pressure', 'temp', 'amount'].map(key => find(`[data-ideal-read="${key}"]`));
  const bathButtons = [...host.querySelectorAll('[data-ideal-bath]')];
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  const points = Array.from({length: maxDoses * 7}, (_, index) => {
    const angle = index * 2.399963;
    return {x: 4 + (index * 43) % 440, y: 4 + (index * 67) % (canvas.height - 8), vx: Math.cos(angle), vy: Math.sin(angle)};
  });
  let timer = 0;
  let frame = 0;
  let lastFrame = 0;
  let visual = {limit: 0, count: 0, speed: 0};
  let drag = null;
  let spatial = false;

  function draw(dt) {
    if (!context) return;
    const {count, limit, speed} = visual;
    const dtSpeed = dt * speed;
    const bottom = canvas.height - 3;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#107a91';
    context.beginPath();
    for (let index = 0; index < count; index++) {
      const point = points[index];
      point.x += point.vx * dtSpeed;
      point.y += point.vy * dtSpeed;
      if (point.x <= 3 || point.x >= limit) {
        point.vx = point.x <= 3 ? Math.abs(point.vx) : -Math.abs(point.vx);
        point.x = Math.min(limit, Math.max(3, point.x));
      }
      if (point.y <= 3 || point.y >= bottom) {
        point.vy = point.y <= 3 ? Math.abs(point.vy) : -Math.abs(point.vy);
        point.y = Math.min(bottom, Math.max(3, point.y));
      }
      context.moveTo(point.x + 2.4, point.y);
      context.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
    }
    context.fill();
  }

  function animate(now) {
    frame = 0;
    draw(lastFrame ? Math.min((now - lastFrame) / 1000, .045) : 0);
    lastFrame = now;
    if (!preference.matches) frame = labTime.requestAnimationFrame(animate);
  }

  function animateForPreference() {
    if (frame) labTime.cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (!spatial && context && !preference.matches) frame = labTime.requestAnimationFrame(animate);
  }

  function show(state, previewM3 = state.volumeM3) {
    const shown = previewM3 === state.volumeM3 ? state : {...state, volumeM3: previewM3, sampled: false};
    const {volumeM3, temperatureK, amountMol, pressurePa, rmsMps} = evaluateIdealGasPractice(shown);
    const volumeL = volumeM3 * 1000;
    const fraction = fullPistonFraction * volumeM3 / maxM3;
    tube.style.setProperty('--ideal-piston-fraction', `${fraction * 100}%`);
    piston.setAttribute('aria-valuenow', String(round(volumeL, 2)));
    piston.setAttribute('aria-valuetext', `${hundredth.format(volumeL)} L`);
    spatialVolume.value = String(round(volumeL, 2));
    spatialVolume.setAttribute('aria-valuetext', `${hundredth.format(volumeL)} L`);
    const readings = [hundredth.format(volumeL), tenth.format(pressurePa / 1000), tenth.format(temperatureK), hundredth.format(amountMol)];
    meters.forEach((meter, index) => meter.textContent = readings[index]);
    rms.textContent = whole.format(rmsMps);
    if (spatial) return;
    const limit = fraction * canvas.width - 4;
    if (limit !== visual.limit) {
      const previousLimit = visual.limit || canvas.width;
      const horizontalScale = (limit - 3) / (previousLimit - 3);
      for (const point of points) point.x = 3 + (point.x - 3) * horizontalScale;
    }
    visual = {limit, count: state.doses * 7, speed: rmsMps * .21};
    canvas.dataset.particleCount = String(visual.count);
    draw(0);
  }

  function schedule(state) {
    if (equilibrated(state)) {
      if (timer) labTime.clearTimeout(timer);
      timer = 0;
      return;
    }
    if (timer) return;
    timer = labTime.setTimeout(() => {
      timer = 0;
      if (!equilibrated(currentSetup(getState()))) dispatch({type: 'thermal-step'});
    }, stepMs);
  }

  function paint(rawState) {
    const state = currentSetup(rawState);
    show(state, drag?.preview);
    const condition = state.sampled ? 'sampled' : state.valveOpen ? 'closeValve' : equilibrated(state) ? 'ready' : 'settling';
    if (status.dataset.idealState !== condition) {
      status.dataset.idealState = condition;
      status.textContent = t(words[condition]);
    }
    valve.dataset.valveOpen = String(state.valveOpen);
    valveLabel.textContent = state.valveOpen ? tr('Khóa van nạp', 'Close charging valve') : tr('Mở van nạp', 'Open charging valve');
    pump.disabled = !state.valveOpen;
    vent.disabled = !state.valveOpen;
    bathJacket.dataset.bathK = String(state.bathK);
    bathLabel.textContent = `${tr('Bể ổn nhiệt', 'Temperature bath')} · ${state.bathK} K`;
    for (const bath of bathButtons) bath.setAttribute('aria-pressed', String(Number(bath.dataset.idealBath) === state.bathK));
    schedule(state);
  }

  const pistonVolume = proposed => Math.min(maxM3, Math.max(minM3, round(proposed * 1000, 2) / 1000));
  const movePiston = proposed => dispatch({type: 'move-piston', volumeM3: pistonVolume(proposed)});

  spatialVolume.addEventListener('input', () => movePiston(spatialVolume.valueAsNumber / 1000), {signal});
  spatialVolume.addEventListener('keydown', event => {
    const step = {ArrowLeft: -.0005, ArrowDown: -.0005, ArrowRight: .0005, ArrowUp: .0005}[event.key];
    if (step === undefined) return;
    event.preventDefault();
    movePiston(getState().volumeM3 + step);
  }, {signal});
  piston.addEventListener('keydown', event => {
    const delta = {ArrowLeft: -.0005, ArrowDown: -.0005, ArrowRight: .0005, ArrowUp: .0005}[event.key];
    if (drag || (delta === undefined && !['Home', 'End'].includes(event.key))) return;
    event.preventDefault();
    if (event.key === 'Home') movePiston(minM3);
    else if (event.key === 'End') movePiston(maxM3);
    else movePiston(getState().volumeM3 + delta);
  }, {signal});
  piston.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    const volumeM3 = getState().volumeM3;
    const scale = tube.clientWidth * fullPistonFraction;
    if (!scale) return;
    drag = {id: event.pointerId, x: event.clientX, volumeM3, scale, preview: volumeM3};
    piston.setPointerCapture(event.pointerId);
  }, {signal});
  piston.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.preview = pistonVolume(drag.volumeM3 + (event.clientX - drag.x) * maxM3 / drag.scale);
    show(currentSetup(getState()), drag.preview);
  }, {signal});

  function finish(event, cancelled = false) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    const old = drag;
    drag = null;
    if (piston.hasPointerCapture(old.id)) piston.releasePointerCapture(old.id);
    if (!cancelled && old.preview !== old.volumeM3) movePiston(old.preview);
    paint(getState());
  }

  piston.addEventListener('pointerup', finish, {signal});
  piston.addEventListener('pointercancel', event => finish(event, true), {signal});
  piston.addEventListener('lostpointercapture', event => finish(event, true), {signal});
  view.addEventListener('blur', () => finish(null, true), {signal});
  valve.addEventListener('click', () => dispatch({type: 'toggle-valve'}), {signal});
  pump.addEventListener('click', () => dispatch({type: 'pump-dose'}), {signal});
  vent.addEventListener('click', () => dispatch({type: 'vent-dose'}), {signal});
  sample.addEventListener('click', () => dispatch({type: 'sample'}), {signal});
  for (const bath of bathButtons) bath.addEventListener('click', () => dispatch({type: 'choose-bath', bathK: Number(bath.dataset.idealBath)}), {signal});
  preference.addEventListener('change', animateForPreference, {signal});
  animateForPreference();
  paint(getState());
  return {paint, setSpatialMode(value) {
    spatial = Boolean(value);
    spatialKeys.hidden = !spatial;
    bathJacket.hidden = spatial;
    animateForPreference();
    paint(getState());
  }, destroy() {
    listener.abort();
    if (drag && piston.hasPointerCapture(drag.id)) piston.releasePointerCapture(drag.id);
    labTime.clearTimeout(timer);
    if (frame) labTime.cancelAnimationFrame(frame);
  }};
}

export const practice = {
  id: 'gas',
  name: ['Khí lí tưởng và chuyển động phân tử', 'Ideal gas and molecular motion'],
  prompt: ['Dùng pít-tông, bể nhiệt và bơm để đổi V, T và n. Theo dõi áp suất và chuyển động phân tử.', 'Use the piston, temperature bath, and pump to change V, T, and n. Track the pressure and molecular motion.'],
  task: ['Giữ nguyên hai trong ba đại lượng V, T và n. Đổi đại lượng còn lại, lấy số đo sau cân bằng, rồi lặp lại với từng đại lượng. Tính pV/(nT), đối chiếu với R và xem tốc độ phân tử đổi ra sao khi đổi T.', 'Hold two of V, T, and n fixed. Change the third, take readings after equilibrium, and repeat for each variable. Compare pV/(nT) with R and observe how molecular speed changes with T.'],
  limitations: ['Khí lí tưởng có khối lượng mol 28 g/mol. Pít-tông dịch chậm để có thể khảo sát gần đẳng nhiệt trong cùng bể. Van nạp nối bơm định lượng và có đường xả riêng. Các chấm minh họa xu hướng chuyển động, số chỉ tốc độ lấy từ √(3RT/M). Độ chia V, p và T lần lượt 0,01 L, 0,1 kPa và 0,1 K.', 'Ideal gas with molar mass 28 g/mol. The piston moves slowly enough to approximate an isothermal change in the same bath. The charging valve connects a dosing pump and a separate bleed line. Dots illustrate molecular motion, and the speed display uses √(3RT/M). Volume, pressure, and temperature resolutions are 0.01 L, 0.1 kPa, and 0.1 K.'],
  columns: earlierBench.columns,
  initial, validate, measure, apply, mount,
  validateReading(state, values) {
    const expected = measure(state);
    return expected !== null && plain(values) && Object.keys(values).length === earlierBench.columns.length &&
      earlierBench.columns.every(({key}) => Object.hasOwn(values, key) && expected[key] === values[key]);
  },
};
