const volumesMl = [50, 100, 150, 175];
const coolPresets = [10, 15, 20, 25];
const warmPresets = [40, 50, 60, 70, 80];
const capacityMl = 400;
const vesselDepthMm = 160;
const vesselAreaMlMm = capacityMl / vesselDepthMm;
const probeMaxMm = 152;
const timeStepS = 10;
const timeMaxS = 600;
const equilibriumToleranceC = .2;

const labels = {
  cool: ['Cốc nước mát', 'Cool water'],
  warm: ['Cốc nước ấm', 'Warm water'],
  pourCool: ['Rót cốc mát', 'Pour cool water'],
  pourWarm: ['Rót cốc ấm', 'Pour warm water'],
  poured: ['Đã rót', 'Poured'],
  volume: ['Thể tích', 'Volume'],
  temperature: ['Nhiệt độ ban đầu', 'Starting temperature'],
  thermometer: ['Nhiệt kế', 'Thermometer'],
  probe: ['Đầu dò nhiệt độ', 'Temperature probe'],
  elapsed: ['Thời gian từ khi trộn', 'Time since mixing'],
  wait: ['Chờ 10 s', 'Wait 10 s'],
  stir: ['Khuấy 10 s', 'Stir 10 s'],
  addWater: ['Rót cả hai phần nước vào bình cách nhiệt.', 'Pour both water portions into the insulated cup.'],
  dryProbe: ['Hạ đầu dò chìm dưới mặt nước.', 'Lower the probe below the water surface.'],
  mixing: ['Nhiệt độ chưa đều. Đo hai vị trí đầu dò rồi khuấy hoặc chờ để cân bằng nhiệt.', 'The temperature is uneven. Sample two probe positions and then stir or wait for thermal equilibrium.'],
  ready: ['Nước đã cân bằng nhiệt. Ghi số đo, rồi dùng lượt mới để đổi tỉ lệ trộn.', 'The water has reached thermal equilibrium. Record the reading and start a new trial to change the mixture.'],
  drag: ['Kéo đầu dò lên xuống hoặc dùng phím mũi tên khi chọn đầu dò.', 'Drag the probe up or down, or focus it and use the arrow keys.'],
  wrongDrop: ['Đưa cốc lên miệng bình cách nhiệt để rót.', 'Move the cup to the opening of the insulated vessel to pour.'],
  invalid: ['Thao tác chưa phù hợp với lượt trộn đang làm.', 'That action is unavailable in the current mixture.']
};

const isDepth = value => Number.isInteger(value) && value >= 0 && value <= probeMaxMm;
const isTime = value => Number.isInteger(value) && value >= 0 && value <= timeMaxS && value % timeStepS === 0;
const validSources = Object.freeze({
  coolMl: volumesMl, warmMl: volumesMl, coolC: coolPresets, warmC: warmPresets
});
const pouredBySource = Object.freeze({cool: 'coolPoured', warm: 'warmPoured'});
const roundTemperature = value => Math.round(value * 10) / 10;

export function validateCalorimetry(state) {
  if (!state || typeof state !== 'object' || Object.keys(state).length !== 9 ||
      !Object.entries(validSources).every(([key, choices]) => choices.includes(state[key])) ||
      typeof state.coolPoured !== 'boolean' || typeof state.warmPoured !== 'boolean' ||
      !isDepth(state.depthMm) || !isTime(state.waitS) || !isTime(state.stirS)) return false;
  return state.coolPoured && state.warmPoured ? state.waitS + state.stirS <= timeMaxS : state.waitS + state.stirS === 0;
}

export function applyCalorimetry(state, action) {
  if (!validateCalorimetry(state)) return {message: labels.invalid};
  switch (action?.type) {
    case 'configure-source': {
      const {field, value} = action;
      if (typeof field === 'string' && Object.hasOwn(validSources, field) && validSources[field].includes(value) &&
          !state[field.slice(0, 4) + 'Poured']) {
        return {state: {...state, [field]: value}};
      }
      break;
    }
    case 'pour':
      if (typeof action.source === 'string' && Object.hasOwn(pouredBySource, action.source)) {
        const field = pouredBySource[action.source];
        if (!state[field]) return {state: {...state, [field]: true}};
      }
      break;
    case 'move-probe':
      if (isDepth(action.depthMm)) return {state: {...state, depthMm: action.depthMm}};
      break;
    case 'wrong-drop':
      return {message:labels.wrongDrop};
    case 'wait':
    case 'stir':
      if (state.coolPoured && state.warmPoured && state.waitS + state.stirS < timeMaxS) {
        const timeField = action.type === 'wait' ? 'waitS' : 'stirS';
        return {state: {...state, [timeField]: state[timeField] + timeStepS}};
      }
  }
  return {message: labels.invalid};
}

export function calorimetryProfile(state) {
  if (!validateCalorimetry(state)) return null;
  const coolMl = state.coolPoured ? state.coolMl : 0;
  const warmMl = state.warmPoured ? state.warmMl : 0;
  const volumeMl = coolMl + warmMl;
  const surfaceMm = vesselDepthMm - volumeMl / vesselAreaMlMm;
  const boundaryMm = vesselDepthMm - coolMl / vesselAreaMlMm;
  const immersed = state.depthMm > surfaceMm;
  const elapsedS = state.waitS + state.stirS;
  if (!volumeMl) {
    return {coolMl, warmMl, surfaceMm, boundaryMm, elapsedS, equilibriumC: null, coolC: null, warmC: null,
      differenceC: null, probeC: null};
  }
  const equilibriumC = (coolMl * state.coolC + warmMl * state.warmC) / volumeMl;
  // Heat exchanged between the parcels is conserved. Stirring increases
  // the effective exchange rate while preserving the same final temperature.
  const differenceC = coolMl && warmMl ? (state.warmC - state.coolC) * Math.exp(-.045 * state.waitS - .22 * state.stirS) : 0;
  const coolC = coolMl ? equilibriumC - warmMl * differenceC / volumeMl : null;
  const warmC = warmMl ? equilibriumC + coolMl * differenceC / volumeMl : null;
  const probeC = immersed ? (state.depthMm > boundaryMm ? coolC : warmC) : null;
  return {coolMl, warmMl, surfaceMm, boundaryMm, elapsedS, equilibriumC, coolC, warmC, differenceC, probeC};
}

export function measureCalorimetry(state) {
  const profile = calorimetryProfile(state);
  if (!profile || !state.coolPoured || !state.warmPoured || profile.probeC === null ||
      profile.differenceC > equilibriumToleranceC) return null;
  return {
    predictedC: roundTemperature(profile.equilibriumC),
    observedC: roundTemperature(profile.probeC),
    coolMl: state.coolMl,
    warmMl: state.warmMl,
    coolC: state.coolC,
    warmC: state.warmC,
    elapsedS: profile.elapsedS
  };
}

function mount(host, {getState, dispatch, t}) {
  const controller = new host.ownerDocument.defaultView.AbortController();
  const options = {signal: controller.signal};
  const button = (action, label) => '<button type="button" data-calorimetry-action="' + action + '">' + t(label) + '</button>';
  const sourceSelect = (field, label, unit) =>
    '<label><span>' + t(label) + '</span><select data-calorimetry-input="' + field + '">' +
    validSources[field].map(value => '<option value="' + value + '">' + value + ' ' + unit + '</option>').join('') + '</select></label>';
  const sourceControls = (source, label) =>
    '<fieldset class="calorimetry-source" data-source="' + source + '"><legend>' + t(label) + '</legend>' +
    sourceSelect(source + 'Ml', labels.volume, 'mL') + sourceSelect(source + 'C', labels.temperature, '°C') + '</fieldset>';
  const pour = (source, label) => '<button type="button" class="calorimetry-pour" data-calorimetry-action="pour" data-source="' +
    source + '"><i class="calorimetry-source-cup" aria-hidden="true"></i><span>' + t(label) + '</span></button>';
  host.innerHTML = [
    '<div class="calorimetry-sources">',
    sourceControls('cool', labels.cool), sourceControls('warm', labels.warm),
    '</div><div class="calorimetry-stage">',
    '<div class="calorimetry-vessel" aria-hidden="true"><div class="calorimetry-layer-cool"></div><div class="calorimetry-layer-warm"></div></div>',
    pour('cool', labels.pourCool), pour('warm', labels.pourWarm),
    '<div class="calorimetry-instrument"><span>' + t(labels.thermometer) +
      '</span><output data-calorimetry-temperature aria-label="' + t(labels.thermometer) + '" aria-live="off">—</output></div>',
    '<div role="slider" class="calorimetry-probe" data-calorimetry-probe aria-orientation="vertical" aria-label="' +
      t(labels.probe) + '" aria-valuemin="0" aria-valuemax="' + probeMaxMm + '" aria-valuenow="0" tabindex="0"><span aria-hidden="true">↕</span></div>',
    '</div><div class="calorimetry-mixing" role="group" aria-label="' + t(labels.elapsed) + '">',
    button('wait', labels.wait), button('stir', labels.stir),
    '<output aria-label="' + t(labels.elapsed) + '" data-calorimetry-elapsed></output>',
    '</div><p class="calorimetry-hint">' + t(labels.drag) + '</p>',
    '<p class="calorimetry-status" data-calorimetry-status role="status"></p>'
  ].join('');
  const find = selector => host.querySelector(selector);
  const stage = find('.calorimetry-stage');
  const probe = find('[data-calorimetry-probe]');
  const gauge = find('[data-calorimetry-temperature]');
  const elapsed = find('[data-calorimetry-elapsed]');
  const status = find('[data-calorimetry-status]');
  const formatter = new Intl.NumberFormat(t(['vi-VN', 'en-US']), {minimumFractionDigits: 1, maximumFractionDigits: 1});
  let drag = null;

  function paintApparatus(state, profile) {
    stage.style.setProperty('--calorimetry-cool', 100 * profile.coolMl / capacityMl + '%');
    stage.style.setProperty('--calorimetry-warm', 100 * profile.warmMl / capacityMl + '%');
    stage.style.setProperty('--calorimetry-difference', Math.min(1, (profile.differenceC ?? 0) / 20));
    stage.dataset.probeInWater = String(profile.probeC !== null);
    stage.style.setProperty('--calorimetry-tip', 24 + state.depthMm * .41875 + '%');
    gauge.textContent = profile.probeC === null ? '—' : formatter.format(roundTemperature(profile.probeC)) + ' °C';
    probe.setAttribute('aria-valuenow', state.depthMm);
    probe.setAttribute('aria-valuetext', state.depthMm + ' mm');
  }

  function paint(state) {
    const profile = calorimetryProfile(state);
    paintApparatus(state, profile);
    for (const select of host.querySelectorAll('[data-calorimetry-input]')) {
      const key = select.dataset.calorimetryInput;
      select.value = state[key];
      select.disabled = state[key.slice(0, 4) + 'Poured'];
    }
    for (const button of host.querySelectorAll('[data-calorimetry-action=pour]')) {
      const source = button.dataset.source;
      const poured = state[pouredBySource[source]];
      button.disabled = poured;
      button.querySelector('span').textContent = t(poured ? labels.poured : source === 'cool' ? labels.pourCool : labels.pourWarm);
      button.style.setProperty('--calorimetry-cup-fill', poured ? '0%' : (state[source + 'Ml'] / 2.5) + '%');
    }
    const both = state.coolPoured && state.warmPoured;
    const canMix = both && profile.elapsedS < timeMaxS;
    find('[data-calorimetry-action=wait]').disabled = !canMix;
    find('[data-calorimetry-action=stir]').disabled = !canMix;
    elapsed.textContent = t(labels.elapsed) + ' · ' + profile.elapsedS + ' s';
    const message = t(!both ? labels.addWater : profile.probeC === null ? labels.dryProbe :
      profile.differenceC > equilibriumToleranceC ? labels.mixing : labels.ready);
    if (status.textContent !== message) status.textContent = message;
  }

  host.addEventListener('change', event => {
    const field = event.target.dataset.calorimetryInput;
    if (field) dispatch({type: 'configure-source', field, value: Number(event.target.value)});
  }, options);
  host.addEventListener('click', event => {
    const target = event.target.closest('[data-calorimetry-action]');
    if (!target) return;
    const type = target.dataset.calorimetryAction;
    if (type === 'pour') dispatch({type, source: target.dataset.source});
    else dispatch({type});
  }, options);

  const clamp = value => Math.max(0, Math.min(probeMaxMm, value));
  probe.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !stage.contains(probe)) return;
    drag = {id: event.pointerId, y: event.clientY, depth: getState().depthMm, rate: stage.getBoundingClientRect().height * .0041875};
    probe.setPointerCapture(event.pointerId);
  }, options);
  probe.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id || drag.rate <= 0) return;
    drag.preview = clamp(Math.round(drag.depth + (event.clientY - drag.y) / drag.rate));
    const preview = {...getState(), depthMm: drag.preview};
    paintApparatus(preview, calorimetryProfile(preview));
  }, options);
  function finishDrag(event, cancelled) {
    if (event.pointerId !== drag?.id) return;
    const depthMm = drag.preview;
    drag = null;
    if (!cancelled && depthMm !== undefined && depthMm !== getState().depthMm) dispatch({type: 'move-probe', depthMm});
    paint(getState());
  }
  probe.addEventListener('pointerup', event => finishDrag(event, false), options);
  probe.addEventListener('pointercancel', event => finishDrag(event, true), options);
  probe.addEventListener('lostpointercapture', event => finishDrag(event, true), options);
  probe.addEventListener('keydown', event => {
    const {depthMm} = getState();
    const step = event.shiftKey ? 10 : 5;
    const keys = {ArrowUp: depthMm - step, ArrowDown: depthMm + step, Home: 0, End: probeMaxMm};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = clamp(keys[event.key]);
    if (depthMm !== next) dispatch({type: 'move-probe', depthMm: next});
  }, options);
  paint(getState());
  return {paint, destroy: () => controller.abort()};
}

export const practice = {
  id: 'calorimetry',
  name: ['Cân bằng nhiệt khi trộn hai phần nước', 'Thermal equilibrium when mixing two portions of water'],
  prompt: ['Chọn thể tích và nhiệt độ cho từng cốc. Rót cả hai vào bình cách nhiệt, đặt đầu dò vào nước và theo dõi nhiệt độ khi khuấy hoặc để yên.', 'Choose a volume and temperature for each source. Pour both into the insulated cup, immerse the probe and observe the water while stirring or waiting.'],
  task: ['Dự đoán nhiệt độ cân bằng từ lượng nước và nhiệt độ ban đầu. Đọc đầu dò ở hai độ sâu trước khi cân bằng. Đo lại sau khi khuấy hoặc chờ, rồi mở lượt mới để đổi tỉ lệ hai cốc.', 'Predict the equilibrium temperature from the amounts of water and their starting temperatures. Read the probe at two depths before equilibrium. Measure again after stirring or waiting and start another trial to change the ratio.'],
  limitations: ['Nước có cùng khối lượng riêng và nhiệt dung riêng. Coi bình cách nhiệt lí tưởng và bỏ qua nhiệt dung bình. Hai lớp là mô hình đơn giản của sự trao đổi nhiệt. Có thể ghi khi hai lớp chênh không quá 0,2 °C. Nhiệt kế hiển thị tới 0,1 °C.', 'The water has the same density and specific heat in both portions. The cup is ideally insulated and its heat capacity is neglected. The two layers approximate heat exchange. Readings can be recorded once the layers differ by at most 0.2 °C. The thermometer displays to 0.1 °C.'],
  columns: [
    {key: 'predictedC', label: ['Nhiệt độ cân bằng tính được', 'Calculated equilibrium temperature'], unit: '°C'},
    {key: 'observedC', label: ['Số chỉ nhiệt kế', 'Thermometer reading'], unit: '°C'},
    {key: 'coolMl', label: ['Thể tích nước mát', 'Cool water volume'], unit: 'mL'},
    {key: 'warmMl', label: ['Thể tích nước ấm', 'Warm water volume'], unit: 'mL'},
    {key: 'coolC', label: ['Nhiệt độ nước mát', 'Cool water temperature'], unit: '°C'},
    {key: 'warmC', label: ['Nhiệt độ nước ấm', 'Warm water temperature'], unit: '°C'},
    {key: 'elapsedS', label: ['Thời gian trộn', 'Mixing time'], unit: 's'}
  ],
  initial: () => ({coolMl: 100, warmMl: 100, coolC: 20, warmC: 60,
    coolPoured: false, warmPoured: false, depthMm: 0, waitS: 0, stirS: 0}),
  validate: validateCalorimetry,
  apply: applyCalorimetry,
  measure: measureCalorimetry,
  validateReading(state, values) {
    const expected = this.measure(state);
    return expected !== null && this.columns.every(({key}) => values[key] === expected[key]);
  },
  mount
};
