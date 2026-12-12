const gravity = 9.81;
const sampleHeightMm = 100;
const sampleVolumeCm3 = 100;
const areaRatio = .2;
const liftedMm = -45;
const loweredMm = 105;
const fullImmersionMm = sampleHeightMm * (1 - areaRatio);
const gaugeOffsetN = .08;
const tensionToleranceN = 1e-10;

const samples = {
  dense: {massKg: .180, label: ['Mẫu 180 g', '180 g sample']},
  light: {massKg: .095, label: ['Mẫu 95 g', '95 g sample']}
};
const liquids = {
  water: {density: 1000, label: ['Nước · 1.000 kg/m³', 'Water · 1,000 kg/m³']},
  brine: {density: 1200, label: ['Nước muối · 1.200 kg/m³', 'Brine · 1,200 kg/m³']}
};
const labels = {
  scale: ['Lực kế', 'Force gauge'],
  mount: ['Lắp lực kế', 'Mount the gauge'],
  zero: ['Chỉnh lực kế về 0', 'Zero the gauge'],
  zeroed: ['Lực kế đã chỉnh 0.', 'The gauge has been zeroed.'],
  unload: ['Tháo mẫu', 'Unhook the sample'],
  hang: ['Treo mẫu', 'Hang the sample'],
  liquid: ['Chất lỏng trong cốc', 'Liquid in the beaker'],
  reference: ['Lấy mốc trong không khí', 'Set the air reference'],
  referenceStored: ['Đã lấy mốc trong không khí.', 'The air reference has been set.'],
  grip: ['Tay hạ móc treo', 'Lowering handle'],
  instructions: ['Kéo tay nắm lên hoặc xuống. Khi tay nắm có tiêu điểm, dùng phím mũi tên để di chuyển.', 'Drag the handle up or down. When the handle has focus, use the arrow keys to move it.'],
  setScale: ['Lắp lực kế vào giá đỡ.', 'Mount the gauge on the stand.'],
  setZero: ['Chỉnh lực kế về 0 khi chưa treo mẫu.', 'Zero the gauge with no sample attached.'],
  setSample: ['Treo một mẫu có thể tích 100 cm³.', 'Hang a 100 cm³ sample.'],
  setLiquid: ['Rót chất lỏng vào cốc để bắt đầu loạt đo.', 'Fill the beaker with a liquid to start the measurements.'],
  setReference: ['Giữ mẫu trong không khí và lấy mốc để so sánh số chỉ lực kế.', 'Keep the sample in the air and set a reference for comparison.'],
  liftToChange: ['Nâng mẫu khỏi mặt thoáng trước khi đổi chất lỏng hoặc tháo mẫu.', 'Lift the sample above the liquid before changing it or unhooking the sample.'],
  slack: ['Dây chùng. Mẫu nổi, lực kế chỉ 0 N. Nâng móc đến khi dây căng để ghi một phép đo.', 'The tether is slack. The sample floats and the gauge reads 0 N. Raise the hook until the tether is taut to record a reading.'],
  dry: ['Mẫu ở trong không khí. Ghi mốc khô rồi hạ mẫu vào chất lỏng.', 'The sample is in air. Record the dry reference, then lower the sample into the liquid.'],
  wet: ['Dây căng. Đọc lực kế và ghi số đo ở độ ngập này.', 'The tether is taut. Read the gauge and record a measurement at this immersion.'],
  invalid: ['Thao tác chưa hợp lệ với bộ dụng cụ đang lắp.', 'This action is invalid with the current setup.']
};

const roundGauge = value => Math.round(value * 100) / 100;
const isPosition = value => Number.isInteger(value) && value >= liftedMm && value <= loweredMm;
const known = (catalog, id) => typeof id === 'string' && Object.hasOwn(catalog, id);

export function validateBuoyancy(state) {
  if (!state || typeof state !== 'object' || Object.keys(state).length !== 6 ||
      typeof state.scaleMounted !== 'boolean' || typeof state.zeroed !== 'boolean' ||
      !isPosition(state.positionMm) || (state.sample !== null && !known(samples, state.sample)) ||
      (state.liquid !== null && !known(liquids, state.liquid))) return false;
  if (!state.scaleMounted && (state.zeroed || state.sample !== null)) return false;
  if (state.sample === null) return state.airN === null && state.positionMm === liftedMm;
  if (state.airN !== null && (!state.zeroed || state.airN !== roundGauge(samples[state.sample].massKg * gravity))) return false;
  return state.positionMm <= 0 || (state.liquid !== null && state.airN !== null);
}

export function applyBuoyancy(state, action) {
  if (!validateBuoyancy(state)) return {message: labels.invalid};
  switch (action?.type) {
    case 'mount-scale':
      if (!state.scaleMounted) return {state: {...state, scaleMounted: true}};
      break;
    case 'zero-scale':
      if (state.scaleMounted && !state.zeroed) {
        if (state.sample !== null) return {message: labels.setZero};
        return {state: {...state, zeroed: true}, message: labels.zeroed};
      }
      break;
    case 'hang-sample':
      if (!state.scaleMounted) return {message: labels.setScale};
      if (state.sample === null && known(samples, action.sample)) {
        return {state: {...state, sample: action.sample}};
      }
      break;
    case 'unhook-sample':
      if (state.sample !== null) {
        if (state.positionMm >= 0) return {message: labels.liftToChange};
        return {state: {...state, sample: null, airN: null, positionMm: liftedMm}};
      }
      break;
    case 'fill-bath':
      if (known(liquids, action.liquid) && action.liquid !== state.liquid) {
        if (state.positionMm >= 0) return {message: labels.liftToChange};
        return {state: {...state, liquid: action.liquid}};
      }
      break;
    case 'air-reference':
      if (state.zeroed && state.sample !== null && state.positionMm < 0) {
        return {state: {...state, airN: roundGauge(samples[state.sample].massKg * gravity)}, message: labels.referenceStored};
      }
      break;
    case 'move-hook':
      if (state.sample !== null && isPosition(action.positionMm)) {
        if (action.positionMm > 0 && state.airN === null) return {message: state.zeroed ? labels.setReference : labels.setZero};
        if (action.positionMm > 0 && state.liquid === null) return {message: labels.setLiquid};
        return {state: {...state, positionMm: action.positionMm}};
      }
  }
  return {message: labels.invalid};
}

export function buoyancyForces(state) {
  if (!validateBuoyancy(state) || state.sample === null) return null;
  const density = liquids[state.liquid]?.density ?? 0;
  const weightN = samples[state.sample].massKg * gravity;
  const maxBuoyantN = density * sampleVolumeCm3 * 1e-6 * gravity;
  // The constant-area bath rises as liquid is displaced. At zero
  // tension the string cannot push the object beneath its floating position.
  const requestedFraction = Math.max(0, Math.min(1, state.positionMm / fullImmersionMm));
  const floatingFraction = maxBuoyantN > 0 ? weightN / maxBuoyantN : Infinity;
  const immersedFraction = Math.min(requestedFraction, floatingFraction);
  const slack = requestedFraction >= floatingFraction;
  const displacedCm3 = immersedFraction * sampleVolumeCm3;
  const buoyantN = density * displacedCm3 * 1e-6 * gravity;
  const tensionN = slack ? 0 : Math.max(0, weightN - buoyantN);
  const samplePositionMm = slack ? floatingFraction * fullImmersionMm : state.positionMm;
  return {displacedCm3, buoyantN, weightN, tensionN, samplePositionMm, slack};
}

export function measureBuoyancy(state) {
  const forces = buoyancyForces(state);
  if (!forces || state.airN === null || state.liquid === null || forces.tensionN <= tensionToleranceN) return null;
  const scaleN = roundGauge(forces.tensionN);
  return {
    displacedCm3: Math.round(forces.displacedCm3 * 100) / 100,
    buoyancyN: roundGauge(state.airN - scaleN),
    airN: state.airN,
    scaleN,
    densityKgM3: liquids[state.liquid].density
  };
}

export function indicatedBuoyancyN(state, forces = buoyancyForces(state)) {
  return roundGauge((forces?.tensionN ?? 0) + (state.zeroed ? 0 : gaugeOffsetN));
}

function mount(host, {getState, dispatch, t}) {
  const controller = new host.ownerDocument.defaultView.AbortController();
  const options = {signal: controller.signal};
  const button = (action, copy, extra = '') =>
    '<button type="button" data-buoyancy-action="' + action + '" ' + extra + '>' + t(copy) + '</button>';
  host.innerHTML = [
    '<div class="buoyancy-setup">',
    '<div class="buoyancy-tools" role="group" aria-label="' + t(labels.scale) + '">',
    button('mount-scale', labels.mount),
    button('zero-scale', labels.zero),
    button('air-reference', labels.reference),
    '</div>',
    '<div class="buoyancy-tools" role="group" aria-label="' + t(labels.hang) + '">',
    ...Object.entries(samples).map(([id, sample]) => button('hang-sample', sample.label, 'data-sample="' + id + '" aria-pressed="false"')),
    button('unhook-sample', labels.unload),
    '</div>',
    '<div class="buoyancy-tools" role="group" aria-label="' + t(labels.liquid) + '">',
    ...Object.entries(liquids).map(([id, liquid]) => button('fill-bath', liquid.label, 'data-liquid="' + id + '" aria-pressed="false"')),
    '</div></div>',
    '<div class="buoyancy-stage">',
    '<div class="buoyancy-stand" aria-hidden="true"></div>',
    '<div class="buoyancy-rail" aria-hidden="true"></div>',
    '<div class="buoyancy-beaker" aria-hidden="true"><div class="buoyancy-liquid"></div></div>',
    '<div class="buoyancy-gauge" hidden><span>' + t(labels.scale) + '</span><output data-buoyancy-gauge aria-live="off" aria-label="' + t(labels.scale) + '">—</output></div>',
    '<div class="buoyancy-tether" aria-hidden="true" hidden></div>',
    '<div class="buoyancy-sample" aria-hidden="true" hidden></div>',
    '<div class="buoyancy-glass" aria-hidden="true"><div class="buoyancy-meniscus"></div></div>',
    '<div data-buoyancy-handle role="slider" aria-orientation="vertical" aria-label="' + t(labels.grip) +
      '" aria-valuemin="' + liftedMm + '" aria-valuemax="' + loweredMm + '" aria-valuenow="' + liftedMm +
      '" tabindex="-1" hidden><span aria-hidden="true">↕</span></div>',
    '</div>',
    '<p class="buoyancy-hint">' + t(labels.instructions) + '</p>',
    '<p class="buoyancy-status" data-buoyancy-status role="status"></p>'
  ].join('');
  const find = selector => host.querySelector(selector);
  const stage = find('.buoyancy-stage');
  const gauge = find('.buoyancy-gauge');
  const gaugeValue = find('[data-buoyancy-gauge]');
  const tether = find('.buoyancy-tether');
  const sample = find('.buoyancy-sample');
  const handle = find('[data-buoyancy-handle]');
  const keys3D = host.ownerDocument.createElement('div');
  keys3D.className = 'buoyancy-spatial-keys';
  keys3D.hidden = true;
  stage.after(keys3D);
  function setSpatialMode(enabled) {
    (enabled ? keys3D : stage).append(handle);
    keys3D.hidden = !enabled;
  }
  const status = find('[data-buoyancy-status]');
  const formatter = new Intl.NumberFormat(t(['vi-VN', 'en-US']), {minimumFractionDigits: 2, maximumFractionDigits: 2});
  let drag = null;

  function renderApparatus(state) {
    const forces = buoyancyForces(state);
    const display = formatter.format(indicatedBuoyancyN(state,forces)) + ' N';
    if (gaugeValue.textContent !== display) gaugeValue.textContent = display;
    gauge.hidden = !state.scaleMounted;
    tether.hidden = sample.hidden = handle.hidden = state.sample === null;
    tether.classList.toggle('is-slack', forces?.slack === true);
    sample.textContent = state.sample === null ? '' : samples[state.sample].massKg * 1000 + ' g';
    sample.classList.toggle('is-light', state.sample === 'light');
    stage.dataset.liquid = state.liquid ?? '';
    stage.style.setProperty('--buoyancy-water', 63.75 - (forces?.displacedCm3 ?? 0) * .042 + '%');
    stage.style.setProperty('--buoyancy-sample-top', 42.75 + (forces?.samplePositionMm ?? liftedMm) * .21 + '%');
    stage.style.setProperty('--buoyancy-grip', 42 + (state.positionMm - liftedMm) * .21 + '%');
    handle.setAttribute('aria-valuenow', state.positionMm);
    handle.setAttribute('aria-valuetext', state.positionMm + ' mm');
  }

  function paint(state) {
    renderApparatus(state);
    find('[data-buoyancy-action=mount-scale]').disabled = state.scaleMounted;
    find('[data-buoyancy-action=zero-scale]').disabled = !state.scaleMounted || state.zeroed;
    find('[data-buoyancy-action=air-reference]').disabled = !state.zeroed || state.sample === null || state.positionMm >= 0 || state.airN !== null;
    find('[data-buoyancy-action=unhook-sample]').disabled = state.sample === null;
    for (const button of host.querySelectorAll('[data-buoyancy-action=hang-sample]')) {
      button.setAttribute('aria-pressed', String(state.sample === button.dataset.sample));
      button.disabled = !state.scaleMounted || state.sample !== null;
    }
    for (const button of host.querySelectorAll('[data-buoyancy-action=fill-bath]')) {
      button.setAttribute('aria-pressed', String(state.liquid === button.dataset.liquid));
    }
    handle.tabIndex = state.sample === null ? -1 : 0;
    const forces = buoyancyForces(state);
    let message;
    if (!state.scaleMounted) message = labels.setScale;
    else if (!state.zeroed) message = labels.setZero;
    else if (state.sample === null) message = labels.setSample;
    else if (state.airN === null) message = labels.setReference;
    else if (state.liquid === null) message = labels.setLiquid;
    else if (forces.slack || forces.tensionN <= tensionToleranceN) message = labels.slack;
    else message = forces.displacedCm3 > 0 ? labels.wet : labels.dry;
    const copy = t(message);
    if (status.textContent !== copy) status.textContent = copy;
  }

  host.addEventListener('click', event => {
    const control = event.target.closest('[data-buoyancy-action]');
    if (!control) return;
    const {buoyancyAction: type, sample, liquid} = control.dataset;
    if (type === 'hang-sample') dispatch({type, sample});
    else if (type === 'fill-bath') dispatch({type, liquid});
    else dispatch({type});
  }, options);

  const clamp = value => Math.max(liftedMm, Math.min(loweredMm, value));
  handle.addEventListener('pointerdown', event => {
    if (keys3D.contains(handle) || drag || event.button !== 0) return;
    drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startPosition: getState().positionMm,
      pixelsPerMm: stage.getBoundingClientRect().height * .0021
    };
    handle.setPointerCapture(event.pointerId);
  }, options);
  handle.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId || drag.pixelsPerMm <= 0) return;
    drag.positionMm = clamp(Math.round(drag.startPosition + (event.clientY - drag.startY) / drag.pixelsPerMm));
    const state = getState();
    if (drag.positionMm <= 0 || state.airN !== null && state.liquid !== null) {
      renderApparatus({...state, positionMm: drag.positionMm});
    }
  }, options);
  function endDrag(event, cancel) {
    if (event.pointerId !== drag?.pointerId) return;
    const {positionMm} = drag;
    drag = null;
    if (!cancel && positionMm !== undefined && positionMm !== getState().positionMm) {
      dispatch({type: 'move-hook', positionMm});
    }
    paint(getState());
  }
  handle.addEventListener('pointerup', event => endDrag(event, false), options);
  handle.addEventListener('pointercancel', event => endDrag(event, true), options);
  handle.addEventListener('lostpointercapture', event => endDrag(event, true), options);
  handle.addEventListener('keydown', event => {
    const state = getState();
    const step = event.shiftKey ? 10 : 5;
    const keyPositions = {
      ArrowUp: state.positionMm - step,
      ArrowDown: state.positionMm + step,
      Home: liftedMm,
      End: loweredMm
    };
    if (!Object.hasOwn(keyPositions, event.key)) return;
    event.preventDefault();
    const positionMm = clamp(keyPositions[event.key]);
    if (positionMm !== state.positionMm) dispatch({type: 'move-hook', positionMm});
  }, options);

  paint(getState());
  return {paint, setSpatialMode, destroy: () => controller.abort()};
}

export const practice = {
  id: 'buoyancy',
  name: ['Đo lực đẩy Archimedes bằng lực kế', 'Measure buoyancy with a force gauge'],
  prompt: ['Lắp và chỉnh lực kế về 0. Treo mẫu, chọn chất lỏng rồi lấy số chỉ lực kế khi mẫu còn trong không khí. Hạ mẫu từng nấc để đo lực đẩy.', 'Mount and zero the force gauge. Hang a sample, choose a liquid and take the gauge reading with the sample still in air. Lower the sample in steps to measure buoyancy.'],
  task: ['Ghi mốc khô và ít nhất ba độ ngập. Vẽ lực đẩy theo thể tích chìm. Đổi nước thành nước muối rồi đo ở một độ ngập đã dùng. Thử mẫu 95 g và giải thích số chỉ khi dây vừa chùng.', 'Record the dry reference and at least three immersion levels. Plot the buoyant force against displaced volume. Replace water with brine and repeat at one of the same levels. Try the 95 g sample and explain the reading as the tether goes slack.'],
  limitations: ['Hai mẫu có thể tích 100 cm³. Lực kế chia 0,01 N và chỉ đo lực kéo. Lực đẩy quan sát là hiệu của hai số chỉ đã làm tròn. Cốc có tiết diện đều, mặt chất lỏng dâng theo thể tích chiếm chỗ. Bỏ qua lực đẩy của không khí, sức căng mặt ngoài và dao động.', 'Both samples have a volume of 100 cm³. The force gauge reads tension in 0.01 N steps. Observed buoyancy is the difference between the rounded readings. The beaker has a uniform cross section and the liquid level rises as it is displaced. Air buoyancy, surface tension and oscillations are neglected.'],
  columns: [
    {key: 'displacedCm3', label: ['Thể tích chìm', 'Displaced volume'], unit: 'cm³'},
    {key: 'buoyancyN', label: ['Lực đẩy đo được', 'Measured buoyant force'], unit: 'N'},
    {key: 'airN', label: ['Số chỉ trong không khí', 'Reading in air'], unit: 'N'},
    {key: 'scaleN', label: ['Số chỉ hiện tại', 'Current reading'], unit: 'N'},
    {key: 'densityKgM3', label: ['Khối lượng riêng chất lỏng', 'Liquid density'], unit: 'kg/m³'}
  ],
  initial: () => ({scaleMounted: false, zeroed: false, sample: null, liquid: null, positionMm: liftedMm, airN: null}),
  validate: validateBuoyancy,
  apply: applyBuoyancy,
  measure: measureBuoyancy,
  validateReading(state, values) {
    const expected = this.measure(state);
    return expected !== null && this.columns.every(({key}) => values[key] === expected[key]);
  },
  mount
};
