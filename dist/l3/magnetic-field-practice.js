const vacuumPermeability = 4e-7 * Math.PI;
const currentSettings = [0, 1, 2, 3, 4, 5];
const windings = [300, 500, 700];
const windingLengthM = 0.5;
const posts = ['A', 'B'];
const leads = ['positive', 'negative'];
const orientations = [0, 90, 180];
const positions = {
  wire: {min: 0, max: 20, start: 8, diagram: [130, 430]},
  coil: {min: -30, max: 30, start: 0, diagram: [42, 438]}
};
const coordinates = {
  positive: [16, 30], negative: [16, 74], A: [84, 30], B: [84, 74]
};
const words = {
  invalid: ['Kiểm tra lại thao tác trên bàn đo từ trường.', 'Check your operation on the magnetic-field bench.'],
  live: ['Mở công tắc trước khi thay dây nối hoặc ống dây.', 'Open the switch before changing a lead or the solenoid.'],
  open: ['Mạch hở. Nối hai dây nguồn tới hai cọc A và B.', 'Open circuit. Connect the two supply leads to posts A and B.'],
  short: ['Nối tắt nguồn. Chuyển một dây sang cọc còn lại.', 'Supply shorted. Move one lead to the other post.'],
  switchOpen: ['Đóng công tắc trước khi đọc đầu dò.', 'Close the switch before reading the probe.'],
  nearWire: ['Đầu dò quá gần dây. Dịch ra ít nhất 2 cm.', 'The probe is too close to the wire. Move it to at least 2 cm.'],
  outsideCoil: ['Đưa đầu dò vào vùng giữa ống dây, từ −12 cm đến +12 cm.', 'Move the probe to the middle of the coil, from −12 cm to +12 cm.'],
  ready: ['Đầu dò đã có số chỉ. Ghi số đo vào sổ tay.', 'The probe has a reading. Record it in the notebook.'],
  powered: ['Đã cấp dòng điện. Đặt đầu dò rồi bấm Đọc đầu dò.', 'Current is on. Position the probe, then select Read probe.'],
  wired: ['Dây đã nối. Đóng công tắc để cấp dòng điện.', 'Leads are connected. Close the switch to supply current.'],
  wire: ['Dây thẳng nhìn từ trên xuống', 'Straight wire viewed from above'],
  coil: ['Mặt cắt dọc của ống dây', 'Longitudinal view of the solenoid'],
  probe: ['Vị trí đầu dò Hall', 'Hall probe position'],
  current: ['Dòng điện có dấu I', 'Signed current I'],
  reading: ['Số chỉ đầu dò B', 'Probe reading B'],
  orientation: ['Hướng cảm biến', 'Sensor direction'],
  turns: ['Số vòng dây', 'Number of turns'],
  radius: ['Khoảng cách tới dây', 'Distance from wire'],
  axisPosition: ['Vị trí dọc trục', 'Position along axis']
};

const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const probeInRange = (state, mode) => mode === 'wire' ? state.positionCm >= 2 : Math.abs(state.positionCm) <= 12;

function initial(mode) {
  return {positive: null, negative: null, closed: false, currentA: 2,
    positionCm: positions[mode].start, orientation: 0, turns: mode === 'coil' ? 500 : null, read: false};
}

function circuit(state) {
  if (state.positive === null || state.negative === null) return 'open';
  return state.positive === state.negative ? 'short' : 'wired';
}

function valid(state, mode) {
  const {min, max} = positions[mode];
  return isRecord(state) && Object.keys(state).length === 8 && leads.every(lead => state[lead] === null || posts.includes(state[lead])) &&
    typeof state.closed === 'boolean' && (!state.closed || circuit(state) === 'wired') &&
    currentSettings.includes(state.currentA) && Number.isInteger(state.positionCm) && state.positionCm >= min && state.positionCm <= max &&
    orientations.includes(state.orientation) && (mode === 'coil' ? windings.includes(state.turns) : state.turns === null) &&
    typeof state.read === 'boolean' && (!state.read || state.closed && probeInRange(state, mode));
}

function measurement(state, mode) {
  if (!valid(state, mode) || !state.read) return null;
  const {positionCm, orientation, turns} = state;
  const positionM = positionCm / 100;
  const currentA = (state.positive === 'A' ? state.currentA : -state.currentA) || 0;
  const fieldT = mode === 'wire'
    ? vacuumPermeability * currentA / (2 * Math.PI * positionM)
    : vacuumPermeability * turns * currentA / windingLengthM;
  // A Hall probe reads the component along its marked sensitivity axis.
  const projection = orientation === 90 ? 0 : orientation === 180 ? -1 : 1;
  const componentT = fieldT * projection;
  const fieldMicroT = Math.sign(componentT) * Math.round(Math.abs(componentT) * 1e7) / 10 || 0;
  return mode === 'wire' ? {positionM, fieldMicroT, currentA, orientation} : {currentA, fieldMicroT, turns, positionM, orientation};
}

function apply(state, action, mode) {
  if (!valid(state, mode) || !isRecord(action)) return {message: words.invalid};
  const change = (key, value) => ({state: state[key] === value ? state : {...state, [key]: value, read: false}});
  const {type} = action;
  switch (type) {
    case 'connect-lead':
      if (!leads.includes(action.lead) || !posts.includes(action.post)) return {message: words.invalid};
      return state.closed ? {message: words.live} : change(action.lead, action.post);
    case 'disconnect-lead':
      if (!leads.includes(action.lead)) return {message: words.invalid};
      return state.closed ? {message: words.live} : change(action.lead, null);
    case 'toggle-current': {
      if (state.closed) return {...change('closed', false), message: words.wired};
      const status = circuit(state);
      return status === 'wired' ? {...change('closed', true), message: words.powered} : {message: words[status]};
    }
    case 'select-current':
      return currentSettings.includes(action.value) ? change('currentA', action.value) : {message: words.invalid};
    case 'select-winding':
      if (mode !== 'coil' || !windings.includes(action.value)) return {message: words.invalid};
      return state.closed ? {message: words.live} : change('turns', action.value);
    case 'turn-probe':
      return orientations.includes(action.value) ? change('orientation', action.value) : {message: words.invalid};
    case 'move-probe': {
      const {min, max} = positions[mode];
      return Number.isInteger(action.value) && action.value >= min && action.value <= max
        ? change('positionCm', action.value) : {message: words.invalid};
    }
    case 'read-probe':
      if (!state.closed) return {message: words.switchOpen};
      if (!probeInRange(state, mode)) return {message: words[mode === 'wire' ? 'nearWire' : 'outsideCoil']};
      return {state: {...state, read: true}, message: words.ready};
    default:
      return {message: words.invalid};
  }
}

function axisDiagram(mode) {
  if (mode === 'wire') return `
    <g class="magnetic-field-lines"><circle cx="130" cy="110" r="45"/><circle cx="130" cy="110" r="75"/><circle cx="130" cy="110" r="105"/></g>
    <circle class="magnetic-wire-body" cx="130" cy="110" r="15"/><text class="magnetic-current-marker" data-magnetic-current-marker x="130" y="110">•</text>
    <path class="magnetic-direction" data-magnetic-direction d="M205 140v-58m-8 11 8-11 8 11" hidden/>
    <path class="magnetic-scale-mark" d="M130 126v10m75-10v10m75-10v10m75-10v10m75-10v10"/>
    <g class="magnetic-scale-label"><text x="130" y="153">0</text><text x="205" y="153">5</text><text x="280" y="153">10</text><text x="355" y="153">15</text><text x="430" y="153">20 cm</text></g>`;
  const turns = Array.from({length: 13}, (_, index) => `<ellipse cx="${84 + index * 26}" cy="110" rx="11" ry="41"/>`);
  return `
    <rect class="magnetic-coil-core" x="75" y="72" width="330" height="76" rx="6"/>
    <g class="magnetic-coil-turns">${turns.join('')}</g>
    <rect class="magnetic-coil-window" x="160.8" y="92" width="158.4" height="36" rx="8"/>
    <path class="magnetic-direction" data-magnetic-direction d="M216 61h52m-8-8 8 8-8 8" hidden/>
    <path class="magnetic-scale-mark" d="M42 151v10m99-10v10m99-10v10m99-10v10m99-10v10"/>
    <g class="magnetic-scale-label"><text x="42" y="178">−30</text><text x="141" y="178">−15</text><text x="240" y="178">0</text><text x="339" y="178">15</text><text x="438" y="178">30 cm</text></g>`;
}

function mount(host, {getState, dispatch, t}, mode) {
  const page = host.ownerDocument;
  const view = page.defaultView;
  const controller = new view.AbortController();
  const {signal} = controller;
  const tr = (vi, en) => t([vi, en]);
  const orientationLabels = mode === 'wire'
    ? [tr('Tiếp tuyến ↑', 'Tangential ↑'), tr('Hướng bán kính →', 'Radial →'), tr('Tiếp tuyến ↓', 'Tangential ↓')]
    : [tr('Dọc trục →', 'Along axis →'), tr('Vuông góc ↑', 'Across axis ↑'), tr('Dọc trục ←', 'Along axis ←')];
  const probeText = t(words.probe);
  const {min, max, diagram: [left, right]} = positions[mode];
  const options = (values, suffix) => values.map(value => `<option value="${value}">${value}${suffix}</option>`).join('');
  const sockets = posts.map(post => `<button type="button" class="magnetic-socket" data-magnetic-terminal="${post}" aria-label="${tr('Cọc', 'Post')} ${post}">${post}</button>`).join('');
  host.innerHTML = `<div class="practice-magnetic">
    <div data-magnetic-board class="magnetic-board" data-magnetic-mode="${mode}">
      <svg viewBox="0 0 480 220" aria-hidden="true" focusable="false">${axisDiagram(mode)}</svg>
      <div class="magnetic-probe-rail" data-magnetic-rail style="--magnetic-start:${left / 4.8}%;--magnetic-width:${(right - left) / 4.8}%">
        <button type="button" class="magnetic-probe" data-magnetic-probe role="slider" aria-orientation="horizontal" aria-label="${probeText}" aria-valuemin="${min}" aria-valuemax="${max}"><span aria-hidden="true"></span></button>
      </div>
    </div>
    <div class="magnetic-probe-controls">
      <p>${t(words[mode])} <output data-magnetic-position></output></p>
      <label>${t(words.orientation)}<select data-magnetic-orientation>${orientations.map((degrees, index) => `<option value="${degrees}">${orientationLabels[index]}</option>`).join('')}</select></label>
    </div>
    <div class="magnetic-rack-labels"><strong>${tr('Nguồn dòng điện', 'Current supply')}</strong><strong>${tr('Cọc A và B', 'Posts A and B')}</strong></div>
    <div class="magnetic-rack" data-magnetic-rack role="group" aria-label="${tr('Dây nguồn và cọc nối', 'Supply leads and posts')}">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path data-magnetic-wire="positive"/><path data-magnetic-wire="negative"/><path class="magnetic-wire-preview" data-magnetic-wire-preview hidden/></svg>
      <button type="button" class="magnetic-socket" data-magnetic-lead="positive" aria-label="${tr('Dây nguồn dương', 'Positive supply lead')}" aria-pressed="false">+</button>
      <button type="button" class="magnetic-socket" data-magnetic-lead="negative" aria-label="${tr('Dây nguồn âm', 'Negative supply lead')}" aria-pressed="false">−</button>
      ${sockets}
    </div>
    <p class="magnetic-instructions">${tr('Kéo dây vào cọc, hoặc chọn dây rồi chọn cọc. Kéo đầu dò dọc thước hoặc dùng phím mũi tên.', 'Drag a lead to a post, or select a lead and then select a post. Slide the probe along the ruler or use the arrow keys.')}</p>
    <div class="magnetic-actions">
      <button type="button" data-magnetic-remove hidden>${tr('Tháo dây đã chọn', 'Disconnect selected lead')}</button>
      <label>${tr('Mức dòng điện', 'Current setting')}<select data-magnetic-current>${options(currentSettings, ' A')}</select></label>
      ${mode === 'coil' ? `<label>${t(words.turns)}<select data-magnetic-turns>${options(windings, '')}</select></label>` : ''}
      <button type="button" data-magnetic-power aria-pressed="false"></button>
      <button type="button" class="practice-primary" data-magnetic-read>${tr('Đọc đầu dò', 'Read probe')}</button>
    </div>
    <p class="magnetic-status" data-magnetic-status role="status"></p>
  </div>`;

  const find = selector => host.querySelector(selector);
  const board = find('[data-magnetic-board]');
  const rail = find('[data-magnetic-rail]');
  const probe = find('[data-magnetic-probe]');
  const positionOutput = find('[data-magnetic-position]');
  const direction = find('[data-magnetic-direction]');
  const currentMarker = find('[data-magnetic-current-marker]');
  const power = find('[data-magnetic-power]');
  const wiring = find('[data-magnetic-rack]');
  const remove = find('[data-magnetic-remove]');
  const preview = find('[data-magnetic-wire-preview]');
  const status = find('[data-magnetic-status]');
  const orientation = find('[data-magnetic-orientation]');
  const current = find('[data-magnetic-current]');
  const turns = find('[data-magnetic-turns]');
  const leadButtons = Object.fromEntries(leads.map(lead => [lead, find(`[data-magnetic-lead="${lead}"]`)]));
  const wires = Object.fromEntries(leads.map(lead => [lead, find(`[data-magnetic-wire="${lead}"]`)]));
  let selected = null;
  let drag = null;
  let ignoredClick = false;
  let clickReset;

  function paintProbe(value) {
    probe.style.left = (value - min) / (max - min) * 100 + '%';
    probe.setAttribute('aria-valuenow', String(value));
    probe.setAttribute('aria-valuetext', value + ' cm');
    positionOutput.textContent = value + ' cm';
  }

  function routePath([x, y], [endX, endY]) {
    return `M${x} ${y} C${x + 22} ${y} ${endX - 22} ${endY} ${endX} ${endY}`;
  }

  function paint(state) {
    const energized = state.closed && state.currentA > 0;
    board.dataset.energized = String(energized);
    paintProbe(drag?.kind === 'probe' ? drag.value : state.positionCm);
    probe.dataset.axis = orientationLabels[orientations.indexOf(state.orientation)].slice(-1);
    probe.firstElementChild.textContent = probe.dataset.axis;
    if (currentMarker) currentMarker.textContent = energized ? (state.positive === 'A' ? '•' : '×') : '–';
    direction.toggleAttribute('hidden', !energized);
    direction.setAttribute('transform', state.positive === 'A' ? '' : mode === 'wire'
      ? 'rotate(180 205 111)' : 'rotate(180 242 61)');
    orientation.value = String(state.orientation);
    current.value = String(state.currentA);
    if (turns) {
      turns.value = String(state.turns);
      turns.disabled = state.closed;
    }
    for (const lead of leads) {
      const post = state[lead];
      leadButtons[lead].setAttribute('aria-pressed', String(selected === lead));
      wires[lead].setAttribute('d', post ? routePath(coordinates[lead], coordinates[post]) : '');
    }
    remove.hidden = !selected || state[selected] === null || state.closed;
    power.setAttribute('aria-pressed', String(state.closed));
    power.textContent = state.closed ? tr('Mở công tắc', 'Open switch') : tr('Đóng công tắc', 'Close switch');
    const next = t(words[state.read ? 'ready' : state.closed ? 'powered' : circuit(state)]);
    if (status.textContent !== next) status.textContent = next;
  }

  function changeSelection(next) {
    selected = next;
    paint(getState());
  }

  function connect(lead, post) {
    if (dispatch({type: 'connect-lead', lead, post})) changeSelection(null);
  }

  function positionAt(event) {
    const box = rail.getBoundingClientRect();
    if (!box.width) return getState().positionCm;
    return Math.max(min, Math.min(max, Math.round(min + (event.clientX - box.left) / box.width * (max - min))));
  }

  function start(event) {
    if (drag || event.button !== 0 || event.isPrimary === false) return;
    const button = event.target.closest('[data-magnetic-lead],[data-magnetic-probe]');
    if (!button) return;
    const {magneticLead: lead} = button.dataset;
    drag = {kind: lead ? 'lead' : 'probe', button, lead, id: event.pointerId,
      x: event.clientX, y: event.clientY, moved: false, value: getState().positionCm};
    button.setPointerCapture?.(event.pointerId);
  }

  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    drag.moved ||= Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= 5;
    if (!drag.moved) return;
    if (drag.kind === 'probe') {
      drag.value = positionAt(event);
      paintProbe(drag.value);
      return;
    }
    const box = wiring.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const point = [(event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100];
    preview.removeAttribute('hidden');
    preview.setAttribute('d', routePath(coordinates[drag.lead], point));
  }

  function finish(event, cancel = false) {
    if (!drag || event && event.pointerId !== drag.id) return;
    const {button, id, kind, lead, moved} = drag;
    drag = null;
    if (button.hasPointerCapture?.(id)) button.releasePointerCapture(id);
    preview.setAttribute('hidden', '');
    if (moved) {
      ignoredClick = true;
      view.clearTimeout(clickReset);
      clickReset = view.setTimeout(() => { ignoredClick = false; }, 0);
      if (!cancel && kind === 'probe') dispatch({type: 'move-probe', value: positionAt(event)});
      if (!cancel && kind === 'lead') {
        const post = page.elementFromPoint(event.clientX, event.clientY)?.closest('[data-magnetic-terminal]');
        if (post && wiring.contains(post)) connect(lead, post.dataset.magneticTerminal);
      }
    }
    paint(getState());
  }

  const probeKeys = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5};
  host.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (drag || selected)) {
      event.preventDefault();
      finish(null, true);
      changeSelection(null);
    }
    if (event.target !== probe || !['Home', 'End', ...Object.keys(probeKeys)].includes(event.key)) return;
    event.preventDefault();
    const value = event.key === 'Home' ? min : event.key === 'End' ? max : getState().positionCm + probeKeys[event.key];
    dispatch({type: 'move-probe', value: Math.max(min, Math.min(max, value))});
  }, {signal});
  host.addEventListener('click', event => {
    if (ignoredClick) return;
    const lead = event.target.closest('[data-magnetic-lead]')?.dataset.magneticLead;
    const post = event.target.closest('[data-magnetic-terminal]')?.dataset.magneticTerminal;
    if (lead) changeSelection(lead === selected ? null : lead);
    else if (post && selected) connect(selected, post);
    else if (event.target === remove && selected) {
      if (dispatch({type: 'disconnect-lead', lead: selected})) {
        leadButtons[selected].focus({preventScroll: true});
        changeSelection(null);
      }
    } else if (event.target === power) dispatch({type: 'toggle-current'});
    else if (event.target.closest('[data-magnetic-read]')) dispatch({type: 'read-probe'});
  }, {signal});
  host.addEventListener('change', event => {
    const type = event.target === orientation ? 'turn-probe' : event.target === current ? 'select-current'
      : event.target === turns ? 'select-winding' : null;
    if (type && !dispatch({type, value: Number(event.target.value)})) paint(getState());
  }, {signal});
  host.addEventListener('pointerdown', start, {signal});
  host.addEventListener('pointermove', move, {signal});
  host.addEventListener('pointerup', finish, {signal});
  host.addEventListener('pointercancel', event => finish(event, true), {signal});
  host.addEventListener('lostpointercapture', event => finish(event, true), {signal});
  view.addEventListener('blur', () => finish(null, true), {signal});
  paint(getState());
  return {paint, destroy() {
    finish(null, true);
    view.clearTimeout(clickReset);
    controller.abort();
  }};
}

const column = (key, label, unit) => ({key, label, unit});
const currentColumn = column('currentA', words.current, 'A');
const fieldColumn = column('fieldMicroT', words.reading, 'µT');
const orientationColumn = column('orientation', words.orientation, '°');

function practice(mode, presentation) {
  return {
    ...presentation,
    initial: () => initial(mode),
    validate: state => valid(state, mode),
    measure: state => measurement(state, mode),
    validateReading(state, row) {
      const value = measurement(state, mode);
      return value !== null && isRecord(row) && Object.keys(row).length === presentation.columns.length
        && presentation.columns.every(({key}) => Object.hasOwn(row, key) && row[key] === value[key]);
    },
    apply: (state, action) => apply(state, action, mode),
    mount: (host, environment) => mount(host, environment, mode)
  };
}

export const wire_fieldPractice = practice('wire', {
  id: 'wire_field',
  name: ['Từ trường quanh dây thẳng dài', 'Magnetic field around a long straight wire'],
  prompt: ['Nối nguồn với dây thẳng, đóng công tắc rồi di chuyển đầu dò Hall qua các vạch khoảng cách.', 'Wire up the straight conductor, close the switch, and slide the Hall probe through the distance marks.'],
  task: ['Giữ dòng điện không đổi. Đo ở 4 cm, 8 cm và 16 cm rồi so sánh tích |B|r. Mở công tắc, đổi hai đầu nối để đảo dòng điện rồi so sánh dấu B. Thử quay đầu dò theo hướng bán kính.', 'Keep the current fixed. Measure at 4 cm, 8 cm, and 16 cm and compare |B|r. Open the switch, exchange the leads to reverse the current, and compare the sign of B. Try turning the probe to face radially.'],
  limitations: ['Xấp xỉ dây thẳng dài, bỏ qua dây cấp và nền từ của Trái Đất. Chiều dương của dòng điện hướng ra khỏi mặt hình. Đầu dò đo thành phần dọc trục cảm biến đến 0,1 µT. Cữ đặt đầu dò chia 1 cm và cách dây ít nhất 2 cm.', 'Long straight wire approximation. Supply leads and Earth’s background field are ignored. Positive current points out of the diagram. The probe measures the component along its sensor axis to 0.1 µT. Its rail is marked every 1 cm and the minimum measurement distance is 2 cm.'],
  columns: [column('positionM', words.radius, 'm'), fieldColumn, currentColumn, orientationColumn]
});

export const solenoidPractice = practice('coil', {
  id: 'solenoid',
  name: ['Từ trường trong ống dây', 'Magnetic field inside a solenoid'],
  prompt: ['Chọn ống dây, nối nguồn và đưa đầu dò Hall vào vùng giữa ống để khảo sát cảm ứng từ.', 'Select a winding, connect the supply, and move the Hall probe to the middle of the solenoid to measure the field.'],
  task: ['Giữ số vòng dây rồi đo B với vài mức dòng điện. So sánh B tại hai vị trí trong vùng giữa. Mở công tắc, đổi ống dây và lặp lại ở cùng dòng điện. Thử đảo dây nguồn hoặc xoay đầu dò vuông góc.', 'Keep the winding fixed and measure B at several currents. Compare B at two positions in the middle. Open the switch, change the winding, and repeat at the same current. Try reversing the leads or turning the probe across the axis.'],
  limitations: ['Ống dây dài lõi không khí, chiều dài 0,50 m. Mô hình trường đều dùng trong vùng giữa từ −12 cm đến +12 cm. Khi nối dương vào A, từ trường hướng sang phải. Đầu dò đo thành phần dọc trục cảm biến đến 0,1 µT.', 'Long air-core solenoid, 0.50 m in length. The uniform-field model is used in the middle band from −12 cm to +12 cm. Connecting the positive lead to A produces a rightward field. The probe reads the component along its sensor axis to 0.1 µT.'],
  columns: [currentColumn, fieldColumn, column('turns', words.turns, '1'), column('positionM', words.axisPosition, 'm'), orientationColumn]
});
