import {gas} from '../physics.js?v=17';

const fixedVolumeM3 = 0.004;
const m3PerLitre = 0.001;
const ambientK = 293;
const chargeAtAmbientMol = 0.1;
const bathsK = [278, 293, 313, 333, 353];
const relaxationPerStep = Math.exp(-5 / 8);
const stepMs = 225;
const instruments = ['thermometer', 'pressureGauge'];
const words = {
  thermometer: ['Nhiệt kế', 'Thermometer'], pressureGauge: ['Áp kế tuyệt đối', 'Absolute pressure gauge'],
  invalid: ['Thao tác không hợp lệ trên bàn đẳng tích.', 'This action is invalid on the constant-volume bench.'],
  wrongDrop: ['Đặt cảm biến vào cổng tương ứng hoặc đưa bể vào dưới buồng khí.', 'Place the sensor in its matching port or the bath beneath the chamber.'],
  closeFirst: ['Khóa van nạp trước khi kiểm tra độ kín.', 'Close the charging valve before checking the seal.'],
  checkFirst: ['Kiểm tra độ kín sau khi khóa van.', 'Check the seal after closing the valve.'],
  sealed: ['Đã kiểm tra độ kín. Giữ van khóa qua các lần đổi bể.', 'Seal verified. Keep the valve closed while changing baths.'],
  open: ['Van đang mở. Khóa van để giữ lượng khí cố định.', 'The valve is open. Close it to trap a fixed amount of gas.'],
  attach: ['Lắp cả nhiệt kế và áp kế để đọc hai giá trị cùng lúc.', 'Mount both the thermometer and pressure gauge to take the paired reading.'],
  noBath: ['Đưa buồng vào một bể ổn nhiệt trước khi lấy mẫu.', 'Put the chamber in a temperature bath before sampling.'],
  exchange: ['Khí đang trao đổi nhiệt với môi trường. Chờ nhiệt độ ổn định.', 'The gas is exchanging heat with its surroundings. Wait for its temperature to settle.'],
  equilibrated: ['Đã cân bằng nhiệt. Lấy số đo T và p cùng lúc.', 'Thermal equilibrium reached. Sample T and p together.'],
  sampled: ['Đã lấy mẫu. Ghi số đo vào sổ tay rồi đổi bể.', 'Sample taken. Record it in the notebook, then change baths.'],
};

const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const validTemp = temperatureMK => Number.isInteger(temperatureMK) && temperatureMK >= bathsK[0] * 1000 &&
  temperatureMK <= bathsK.at(-1) * 1000;
const targetMK = state => (state.bathK ?? ambientK) * 1000;
const exchanging = state => state.temperatureMK !== targetMK(state);

function initial() {
  return {thermometer: false, pressureGauge: false, bathK: null, temperatureMK: ambientK * 1000, sealMK: null, verified: false, sampled: false};
}

function blockingCondition(state) {
  if (state.sealMK === null) return 'open';
  if (!state.verified) return 'checkFirst';
  if (!state.thermometer || !state.pressureGauge) return 'attach';
  if (state.bathK === null) return 'noBath';
  if (exchanging(state)) return 'exchange';
  return null;
}

function validate(state) {
  return isRecord(state) && Object.keys(state).length === 7 &&
    instruments.every(key => typeof state[key] === 'boolean') &&
    (state.bathK === null || bathsK.includes(state.bathK)) && validTemp(state.temperatureMK) &&
    (state.sealMK === null || validTemp(state.sealMK)) && typeof state.verified === 'boolean' &&
    (!state.verified || state.sealMK !== null) && typeof state.sampled === 'boolean' &&
    (!state.sampled || blockingCondition(state) === null);
}

export function evaluateIsochoricPractice(state) {
  if (!validate(state)) return null;
  const temperatureK = state.temperatureMK / 1000;
  // The open valve connects to a constant-pressure charge manifold. The closing temperature fixes n.
  const chargeTemperatureK = (state.sealMK ?? state.temperatureMK) / 1000;
  const amountMol = chargeAtAmbientMol * ambientK / chargeTemperatureK;
  const {p: pressureKPa} = gas(amountMol, temperatureK, fixedVolumeM3 / m3PerLitre);
  return {temperatureK, pressurePa: pressureKPa * 1000, volumeM3: fixedVolumeM3, amountMol, expansionWorkJ: 0};
}

const round = (value, digits) => Number(value.toFixed(digits));

function measure(state) {
  const observed = state?.sampled ? evaluateIsochoricPractice(state) : null;
  if (!observed) return null;
  const temperatureK = round(observed.temperatureK, 1);
  const pressureKPa = round(observed.pressurePa / 1000, 1);
  return {
    temperatureK, pressureKPa, ratioKPaPerK: round(pressureKPa / temperatureK, 5),
    volumeL: round(observed.volumeM3 / m3PerLitre, 2), amountMol: round(observed.amountMol, 4),
    expansionWorkJ: observed.expansionWorkJ,
  };
}

function apply(state, action) {
  if (!validate(state) || !isRecord(action)) return {message: words.invalid};
  switch (action.type) {
    case 'toggle-instrument': {
      if (!instruments.includes(action.instrument)) return {message: words.invalid};
      const instrument = action.instrument;
      return {state: {...state, [instrument]: !state[instrument], sampled: false}};
    }
    case 'insert-bath': {
      if (!bathsK.includes(action.bathK)) return {message: words.invalid};
      return {state: state.bathK === action.bathK ? state : {...state, bathK: action.bathK, sampled: false}};
    }
    case 'remove-bath':
      return {state: state.bathK === null ? state : {...state, bathK: null, sampled: false}};
    case 'toggle-valve': {
      const closed = state.sealMK !== null;
      return {state: {...state, sealMK: closed ? null : state.temperatureMK, verified: false, sampled: false}, message: closed ? words.open : words.checkFirst};
    }
    case 'verify-seal':
      return state.sealMK === null ? {message: words.closeFirst} : {state: {...state, verified: true}, message: words.sealed};
    case 'thermal-step': {
      if (!exchanging(state)) return {message: words.invalid};
      const goal = targetMK(state);
      const remaining = Math.round((state.temperatureMK - goal) * relaxationPerStep);
      const temperatureMK = goal + (Math.abs(remaining) <= 50 ? 0 : remaining);
      return {state: {...state, temperatureMK}};
    }
    case 'sample': {
      const blocked = blockingCondition(state);
      return blocked ? {message: words[blocked]} : {state: {...state, sampled: true}, message: words.sampled};
    }
    case 'wrong-drop':
      return {message:words.wrongDrop};
    default: return {message: words.invalid};
  }
}

function mount(host, {getState, dispatch, t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const page = host.ownerDocument;
  const view = page.defaultView;
  const controller = new view.AbortController();
  const {signal} = controller;
  const tr = (vi, en) => t([vi, en]);
  const formatter = new Intl.NumberFormat(tr('vi-VN', 'en-US'), {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const temperature = key => `${key} K`;
  const installLabel = instrument => `${tr('Lắp', 'Mount')} ${t(words[instrument]).toLocaleLowerCase()}`;
  const socket = (instrument, unit) => `<button type="button" class="iso-socket" data-iso-socket="${instrument}">
    <span>${t(words[instrument])}</span><strong data-iso-display="${instrument}">—</strong><small>${unit}</small>
  </button>`;
  const trayInstrument = instrument => `<button type="button" data-iso-instrument="${instrument}" data-mounted="false"><span aria-hidden="true" class="iso-tool-mark"></span><span data-iso-tray-label>${installLabel(instrument)}</span></button>`;
  const bath = bathK => `<button type="button" class="iso-reservoir" data-iso-reservoir="${bathK}" aria-pressed="false" aria-label="${tr(`Đặt buồng vào bể ${temperature(bathK)}`, `Put the chamber in the ${temperature(bathK)} bath`)}"><span class="iso-container-icon" aria-hidden="true"></span>${temperature(bathK)}</button>`;
  host.innerHTML = `<div class="practice-isochoric">
    <p class="iso-instruction">${tr('Chạm, nhấp hoặc dùng Enter để lắp cảm biến và chọn bể. Có thể kéo cảm biến vào đúng cổng hoặc kéo bể đến giá buồng khí.', 'Tap, click, or press Enter to mount sensors and select a bath. You can also drag a sensor to its port or drag a bath to the chamber cradle.')}</p>
    <div class="iso-station" role="group" aria-label="${tr('Buồng khí đẳng tích', 'Constant-volume gas chamber')}">
      <div class="iso-sensors">${socket('thermometer', 'K')}${socket('pressureGauge', 'kPa')}</div>
      <div class="iso-stems" aria-hidden="true"><span data-iso-stem="thermometer"></span><span data-iso-stem="pressureGauge"></span></div>
      <div class="iso-stage" data-iso-bath-drop>
        <div class="iso-chamber">
          <div class="iso-chamber-label"><span>${tr('Buồng khí cứng', 'Rigid gas chamber')}</span><strong>${tr('4,00 L', '4.00 L')}</strong></div>
          <button type="button" class="iso-valve" data-iso-valve><span class="iso-valve-handle" aria-hidden="true"></span><span data-iso-valve-label></span></button>
          <span class="iso-charge-line" aria-hidden="true"></span>
        </div>
        <div class="iso-collar" aria-hidden="true"></div>
        <div class="iso-bath" data-iso-active-bath><span data-iso-bath-label></span></div>
      </div>
    </div>
    <div class="iso-tray">
      <div class="iso-tray-instruments" role="group" aria-label="${tr('Cảm biến rời', 'Detachable sensors')}">${instruments.map(trayInstrument).join('')}</div>
      <div class="iso-tray-baths" role="group" aria-label="${tr('Bể ổn nhiệt', 'Temperature baths')}">${bathsK.map(bath).join('')}</div>
    </div>
    <div class="iso-controls">
      <button type="button" data-iso-remove-bath>${tr('Nhấc buồng ra khỏi bể', 'Lift chamber out of bath')}</button>
      <button type="button" data-iso-verify>${tr('Kiểm tra độ kín', 'Check the seal')}</button>
      <button type="button" class="practice-primary" data-iso-sample>${tr('Lấy số đo T và p', 'Sample T and p')}</button>
    </div>
    <p class="iso-status" data-iso-feedback role="status"></p>
    <div class="iso-ghost" data-iso-ghost aria-hidden="true" hidden></div>
  </div>`;

  const find = selector => host.querySelector(selector);
  const chamberDrop = find('[data-iso-bath-drop]');
  const valve = find('[data-iso-valve]');
  const valveLabel = find('[data-iso-valve-label]');
  const well = find('[data-iso-active-bath]');
  const wellLabel = find('[data-iso-bath-label]');
  const removeBath = find('[data-iso-remove-bath]');
  const verify = find('[data-iso-verify]');
  const sample = find('[data-iso-sample]');
  const feedback = find('[data-iso-feedback]');
  const ghost = find('[data-iso-ghost]');
  const reservoirs = [...host.querySelectorAll('[data-iso-reservoir]')];
  const tools = instruments.map(instrument => ({instrument, socket: find(`[data-iso-socket="${instrument}"]`),
    stem: find(`[data-iso-stem="${instrument}"]`), tray: find(`[data-iso-instrument="${instrument}"]`),
    display: find(`[data-iso-display="${instrument}"]`)}));
  let timer = 0;
  let drag = null;
  let suppressedPointerClick = null;

  function schedule(state) {
    if (!exchanging(state)) {
      if (timer) labTime.clearTimeout(timer);
      timer = 0;
      return;
    }
    if (timer) return;
    timer = labTime.setTimeout(() => {
      timer = 0;
      if (exchanging(getState())) dispatch({type: 'thermal-step'});
    }, stepMs);
  }

  function paint(state) {
    const observation = evaluateIsochoricPractice(state);
    const closed = state.sealMK !== null;
    const status = state.sampled ? 'sampled' : blockingCondition(state) ?? 'equilibrated';
    if (feedback.dataset.isoState !== status) {
      feedback.dataset.isoState = status;
      feedback.textContent = t(words[status]);
    }
    valve.dataset.closed = String(closed);
    valveLabel.textContent = closed ? tr('Mở van nạp', 'Open charging valve') : tr('Khóa van nạp', 'Close charging valve');
    well.dataset.bathK = state.bathK === null ? '' : String(state.bathK);
    well.dataset.exchanging = String(exchanging(state));
    wellLabel.textContent = state.bathK === null ? tr('Giá đỡ khô', 'Dry cradle') : temperature(state.bathK);
    removeBath.disabled = state.bathK === null;
    verify.dataset.verified = String(state.verified);
    for (const reservoir of reservoirs) reservoir.setAttribute('aria-pressed', String(Number(reservoir.dataset.isoReservoir) === state.bathK));
    for (const {instrument, socket, stem, tray, display} of tools) {
      const mounted = state[instrument];
      const label = mounted ? `${tr('Tháo', 'Remove')} ${t(words[instrument]).toLocaleLowerCase()}` : installLabel(instrument);
      socket.dataset.mounted = String(mounted);
      stem.dataset.mounted = String(mounted);
      socket.setAttribute('aria-label', label);
      tray.dataset.mounted = String(mounted);
      tray.querySelector('[data-iso-tray-label]').textContent = label;
      const measured = instrument === 'thermometer' ? observation.temperatureK : observation.pressurePa / 1000;
      display.textContent = mounted ? formatter.format(measured) : '—';
      socket.setAttribute('aria-description', mounted ? `${display.textContent} ${instrument === 'thermometer' ? 'K' : 'kPa'}` : tr('Chưa lắp', 'Not mounted'));
    }
    schedule(state);
  }

  function actFrom(button) {
    const {isoInstrument, isoSocket, isoReservoir} = button.dataset;
    if (isoInstrument || isoSocket) return dispatch({type: 'toggle-instrument', instrument: isoInstrument || isoSocket});
    if (isoReservoir) return dispatch({type: 'insert-bath', bathK: Number(isoReservoir)});
    return false;
  }

  host.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || (suppressedPointerClick === button && event.detail)) return;
    if (button === valve) dispatch({type: 'toggle-valve'});
    else if (button === verify) dispatch({type: 'verify-seal'});
    else if (button === sample) dispatch({type: 'sample'});
    else if (button === removeBath) dispatch({type: 'remove-bath'});
    else actFrom(button);
  }, {signal});
  host.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-iso-instrument], [data-iso-reservoir]');
    if (!button || drag || event.button !== 0) return;
    suppressedPointerClick = null;
    drag = {button, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    button.setPointerCapture(event.pointerId);
  }, {signal});
  host.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      const {isoInstrument, isoReservoir} = drag.button.dataset;
      ghost.textContent = isoInstrument ? t(words[isoInstrument]) : temperature(isoReservoir);
      ghost.hidden = false;
    }
    ghost.style.left = `${event.clientX + 12}px`;
    ghost.style.top = `${event.clientY + 12}px`;
  }, {signal});

  function endDrag(event, cancelled = false) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const gesture = drag;
    drag = null;
    if (gesture.button.hasPointerCapture(gesture.id)) gesture.button.releasePointerCapture(gesture.id);
    if (!gesture.moved) return;
    ghost.hidden = true;
    suppressedPointerClick = gesture.button;
    if (cancelled) return;
    const drop = page.elementFromPoint(event.clientX, event.clientY);
    if (!drop || !host.contains(drop)) return;
    const {isoInstrument, isoReservoir} = gesture.button.dataset;
    const socket = drop.closest('[data-iso-socket]');
    if (isoInstrument && socket?.dataset.isoSocket === isoInstrument && !getState()[isoInstrument]) actFrom(gesture.button);
    if (isoReservoir && chamberDrop.contains(drop)) actFrom(gesture.button);
  }

  host.addEventListener('pointerup', endDrag, {signal});
  host.addEventListener('pointercancel', event => endDrag(event, true), {signal});
  host.addEventListener('lostpointercapture', event => endDrag(event, true), {signal});
  view.addEventListener('blur', () => endDrag(null, true), {signal});
  paint(getState());
  return {paint, destroy() { labTime.clearTimeout(timer); endDrag(null, true); controller.abort(); }};
}

const columns = [
  {key: 'temperatureK', label: ['Nhiệt độ tuyệt đối T', 'Absolute temperature T'], unit: 'K'},
  {key: 'pressureKPa', label: ['Áp suất tuyệt đối p', 'Absolute pressure p'], unit: 'kPa'},
  {key: 'ratioKPaPerK', label: ['Tỉ số p/T', 'Ratio p/T'], unit: 'kPa/K'},
  {key: 'volumeL', label: ['Thể tích V', 'Volume V'], unit: 'L'},
  {key: 'amountMol', label: ['Lượng khí n', 'Amount of gas n'], unit: 'mol'},
  {key: 'expansionWorkJ', label: ['Công giãn nở', 'Expansion work'], unit: 'J'},
];

export const practice = {
  id: 'isochoric',
  name: ['Đo áp suất của khí trong buồng đẳng tích', 'Measure gas pressure at constant volume'],
  prompt: ['Lắp hai cảm biến, khóa van và kiểm tra độ kín. Đổi bể nhiệt để đo áp suất theo nhiệt độ tuyệt đối.', 'Mount both sensors, close the valve, and verify the seal. Change baths to measure pressure against absolute temperature.'],
  task: ['Giữ van khóa và dùng cả năm bể ổn nhiệt. Lấy mẫu T và p ở mỗi bể sau khi cân bằng nhiệt. Vẽ p theo T, so sánh p/T và giải thích vì sao công giãn nở bằng 0.', 'Keep the valve closed and use all five baths. Sample T and p at each bath after thermal equilibrium. Plot p against T, compare p/T, and explain why expansion work is zero.'],
  limitations: ['Mô hình khí lí tưởng, buồng cứng 4,00 L. Van mở nối bộ nạp đẳng áp, van khóa giữ nguyên lượng khí. Thời gian trao đổi nhiệt được tăng tốc. Nhiệt kế có độ chia 0,1 K và áp kế có độ chia 0,1 kPa. Tỉ số p/T được tính từ hai số đã đọc.', 'Ideal gas in a rigid 4.00 L vessel. The open valve links a constant-pressure gas manifold, and closing the valve traps the gas. Thermal relaxation is accelerated. Temperature resolution is 0.1 K and pressure resolution is 0.1 kPa. The p/T ratio uses the two displayed readings.'],
  columns, initial, validate, measure, apply, mount,
  validateReading(state, reading) {
    const expected = measure(state);
    return expected !== null && isRecord(reading) && Object.keys(reading).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(reading, key) && expected[key] === reading[key]);
  },
};
