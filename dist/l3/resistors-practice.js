import {ohm} from '../physics.js?v=17';

const supplySteps = [3, 6, 9, 12];
const cartridges = [5, 10, 20, 30];
const posts = ['N', 'P', 'R1A', 'R1B', 'R2A', 'R2B'];
const colors = ['#216ac6', '#b43b74', '#097d70', '#a25118', '#7555b6', '#8b5c28'];
const words = {
  series: ['Mắc nối tiếp', 'Series circuit'],
  parallel: ['Mắc song song', 'Parallel circuit'],
  invalid: ['Thao tác không hợp lệ trên bàn lắp mạch.', 'This action is invalid on the wiring bench.'],
  duplicate: ['Hai cọc này đã có dây nối.', 'These posts already have a lead.'],
  live: ['Mở công tắc trước khi đổi dây hoặc linh kiện.', 'Open the switch before changing leads or components.'],
  samePost: ['Chọn một cọc khác cho đầu dây còn lại.', 'Choose a different post for the other end of the lead.'],
  empty: ['Chưa có dây nối.', 'No leads connected.'],
  short: ['Hai cực nguồn đang bị nối tắt. Tháo dây tạo đường nối trực tiếp giữa + và −.', 'The source is shorted. Remove the lead that creates a direct wire path between + and −.'],
  bypass: ['Có điện trở bị nối tắt. Kiểm tra lại hai cọc của từng điện trở.', 'A resistor is bypassed. Check both posts on each resistor.'],
  incomplete: ['Chỉ một điện trở nối được giữa hai cực nguồn. Kiểm tra nhánh còn lại.', 'Only one resistor spans the supply. Check the other branch.'],
  open: ['Mạch còn hở. Kiểm tra đường dây qua cả hai điện trở.', 'The circuit is still open. Check the lead paths through both resistors.'],
  needsSeries: ['Hai điện trở đang mắc song song. Bài này cần mạch nối tiếp.', 'The resistors are wired in parallel. This trial requires a series circuit.'],
  needsParallel: ['Hai điện trở đang mắc nối tiếp. Bài này cần mạch song song.', 'The resistors are wired in series. This trial requires a parallel circuit.'],
  ready: ['Mạch đúng. Đóng công tắc để đọc V và I tại từng điện trở.', 'The wiring matches the task. Close the switch to read V and I at each resistor.'],
  powered: ['Đã cấp nguồn. Đọc hai đồng hồ rồi bấm Ghi số đo.', 'Supply on. Read both meters, then record the reading.'],
};
const postLabels = {
  N: ['Cọc nguồn âm', 'Negative supply post'], P: ['Cọc nguồn dương', 'Positive supply post'],
  R1A: ['Cọc A của R₁', 'R₁ post A'], R1B: ['Cọc B của R₁', 'R₁ post B'],
  R2A: ['Cọc A của R₂', 'R₂ post A'], R2B: ['Cọc B của R₂', 'R₂ post B'],
};
const knobOptions = {supplyV: supplySteps, r1Ohm: cartridges, r2Ohm: cartridges};
const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const validLead = lead => Array.isArray(lead) && lead.length === 2 && Object.hasOwn(lead, 0) && Object.hasOwn(lead, 1) &&
  posts.includes(lead[0]) && posts.includes(lead[1]) && lead[0] < lead[1];
const leadId = lead => lead.join(':');

function initial() {
  return {supplyV: 6, r1Ohm: 10, r2Ohm: 20, closed: false, wires: []};
}

function validSetup(state) {
  return isRecord(state) && Object.keys(state).length === 5 && typeof state.closed === 'boolean' &&
    Object.entries(knobOptions).every(([key, options]) => options.includes(state[key])) &&
    Array.isArray(state.wires) && state.wires.length <= posts.length * (posts.length - 1) / 2 &&
    Array.from(state.wires).every(validLead) && new Set(state.wires.map(leadId)).size === state.wires.length;
}

function topology(wires) {
  // A lead joins two equipotential posts. Each resistor connects two of the resulting nodes.
  const nodeByPost = new Map(posts.map(post => [post, post]));
  for (const [first, second] of wires) {
    const joined = nodeByPost.get(second);
    const keep = nodeByPost.get(first);
    for (const [post, node] of nodeByPost) if (node === joined) nodeByPost.set(post, keep);
  }
  const positive = nodeByPost.get('P');
  const negative = nodeByPost.get('N');
  if (positive === negative) return 'short';
  const resistorNodes = ['R1A', 'R1B', 'R2A', 'R2B'].map(post => nodeByPost.get(post));
  const first = resistorNodes.slice(0, 2);
  const second = resistorNodes.slice(2);
  if (first[0] === first[1] || second[0] === second[1]) return 'bypass';
  const bridgesSupply = ends => ends.includes(positive) && ends.includes(negative);
  const firstBridges = bridgesSupply(first);
  const secondBridges = bridgesSupply(second);
  if (firstBridges && secondBridges) return 'parallel';
  if (firstBridges || secondBridges) return 'incomplete';
  const junction = first.find(node => second.includes(node) && node !== positive && node !== negative);
  if (junction !== undefined && bridgesSupply(resistorNodes.filter(node => node !== junction))) return 'series';
  return 'open';
}

export function inspectResistorWiring(state) {
  return validSetup(state) ? topology(state.wires) : null;
}

function checkWiring(state, mode) {
  const detected = topology(state.wires);
  if (detected === mode) return 'ready';
  if (detected === 'series') return 'needsParallel';
  if (detected === 'parallel') return 'needsSeries';
  return detected;
}

function validState(state, mode) {
  return validSetup(state) && (!state.closed || topology(state.wires) === mode);
}

function measurement(state, mode) {
  if (!validState(state, mode) || !state.closed) return null;
  const {supplyV, r1Ohm, r2Ohm} = state;
  const equivalentOhm = mode === 'series' ? r1Ohm + r2Ohm : 1 / (1 / r1Ohm + 1 / r2Ohm);
  const totalA = ohm(supplyV, equivalentOhm).i;
  const i1A = mode === 'series' ? totalA : ohm(supplyV, r1Ohm).i;
  const i2A = mode === 'series' ? totalA : ohm(supplyV, r2Ohm).i;
  const voltage = value => Number(value.toFixed(2));
  const current = value => Number(value.toFixed(3));
  return {
    supplyV, r1Ohm, r2Ohm,
    v1V: voltage(i1A * r1Ohm), i1A: current(i1A), v2V: voltage(i2A * r2Ohm), i2A: current(i2A),
    totalA: current(totalA), equivalentOhm: Number(equivalentOhm.toFixed(2)),
  };
}

function apply(state, action, mode) {
  if (!validState(state, mode) || !isRecord(action)) return {message: words.invalid};
  if (action.type === 'toggle-switch') {
    if (state.closed) return {state: {...state, closed: false}, message: words.ready};
    const current = checkWiring(state, mode);
    if (current !== 'ready') return {message: words[current]};
    return {state: {...state, closed: true}, message: words.powered};
  }
  if (state.closed) return {message: words.live};
  if (action.type === 'select-component' && typeof action.component === 'string' &&
      Object.hasOwn(knobOptions, action.component) && knobOptions[action.component].includes(action.value)) {
    return {state: {...state, [action.component]: action.value}};
  }
  if (!['connect', 'disconnect'].includes(action.type) || !posts.includes(action.from) || !posts.includes(action.to)) {
    return {message: words.invalid};
  }
  if (action.from === action.to) return {message: words.samePost};
  const lead = [action.from, action.to].sort();
  const key = leadId(lead);
  const alreadyConnected = state.wires.some(wire => leadId(wire) === key);
  if (action.type === 'connect') {
    if (alreadyConnected) return {message: words.duplicate};
    return {state: {...state, wires: [...state.wires, lead]}};
  }
  if (!alreadyConnected) return {message: words.invalid};
  return {state: {...state, wires: state.wires.filter(wire => leadId(wire) !== key)}};
}

function mount(host, {getState, dispatch, t}, mode) {
  const page = host.ownerDocument;
  const view = page.defaultView;
  const controller = new view.AbortController();
  const {signal} = controller;
  const tr = (vi, en) => t([vi, en]);
  const fmt = digits => new Intl.NumberFormat(tr('vi-VN', 'en-US'), {minimumFractionDigits: digits, maximumFractionDigits: digits});
  const voltage = fmt(2);
  const current = fmt(3);
  const postText = post => ({P: '+', N: '−', R1A: 'A', R1B: 'B', R2A: 'A', R2B: 'B'})[post];
  const postButton = post => `<button type="button" class="resistor-post" data-resistor-post="${post}" aria-label="${t(postLabels[post])}" aria-pressed="false"><span aria-hidden="true">${postText(post)}</span></button>`;
  const selector = (component, label, unit) => `<label class="resistor-cartridge">${label}<select data-resistor-selector="${component}">${knobOptions[component].map(value => `<option value="${value}">${value} ${unit}</option>`).join('')}</select></label>`;
  const resistor = (index, sub) => `<section class="resistor-device" aria-label="${tr('Điện trở', 'Resistor')} R${sub}">
    <div class="resistor-name">${tr('Điện trở', 'Resistor')} R${sub}</div>
    ${selector(`r${index}Ohm`, tr('Lõi điện trở', 'Resistance cartridge')+' R'+sub, 'Ω')}
    <div class="resistor-face" data-resistor-face="${index}" aria-hidden="true"><span></span></div>
    <dl class="resistor-meter">
      <div><dt>U${sub}</dt><dd data-resistor-voltage="${index}">—</dd></div>
      <div><dt>I${sub}</dt><dd data-resistor-current="${index}">—</dd></div>
    </dl>
    <div class="resistor-terminals">${postButton(`R${index}A`)}${postButton(`R${index}B`)}</div>
  </section>`;
  host.innerHTML = `<div class="practice-resistors">
    <p class="resistor-instructions">${tr('Kéo dây giữa hai cọc, hoặc chọn lần lượt hai cọc bằng chạm, nhấp hay Enter. Dùng Esc để hủy đầu dây đang chọn.', 'Drag a lead between two posts, or select the posts in order by tapping, clicking, or pressing Enter. Press Esc to cancel the selected end.')}</p>
    <div class="resistor-board" data-resistor-board aria-label="${t(words[mode])}" role="group">
      <section class="resistor-device resistor-supply" aria-label="${tr('Nguồn một chiều', 'DC power supply')}">
        <div class="resistor-name">${tr('Nguồn một chiều', 'DC power supply')}</div>
        ${selector('supplyV', tr('Điện áp nguồn', 'Supply voltage'), 'V')}
        <button type="button" class="resistor-switch" data-resistor-switch aria-pressed="false"></button>
        <div class="resistor-terminals">${postButton('P')}${postButton('N')}</div>
      </section>
      ${resistor(1, '₁')}${resistor(2, '₂')}
      <svg class="resistor-wires" aria-hidden="true" focusable="false"></svg>
    </div>
    <p class="resistor-feedback" data-resistor-feedback role="status"></p>
    <ul class="resistor-wire-list" data-resistor-wire-list aria-label="${tr('Dây đang nối', 'Connected leads')}"></ul>
    <p class="resistor-selection" data-resistor-selection role="status"></p>
  </div>`;

  const find = selector => host.querySelector(selector);
  const board = find('[data-resistor-board]');
  const wiring = find('.resistor-wires');
  const feedback = find('[data-resistor-feedback]');
  const wireList = find('[data-resistor-wire-list]');
  const selection = find('[data-resistor-selection]');
  const power = find('[data-resistor-switch]');
  const postButtons = new Map([...host.querySelectorAll('[data-resistor-post]')].map(button => [button.dataset.resistorPost, button]));
  const selectors = [...host.querySelectorAll('[data-resistor-selector]')];
  const faces = [1, 2].map(index => find(`[data-resistor-face="${index}"]`));
  const meters = [1, 2].map(index => [find(`[data-resistor-voltage="${index}"]`), find(`[data-resistor-current="${index}"]`)]);
  let selected = null;
  let drag = null;
  let lastDragRelease = -Infinity;

  function paintWires(state) {
    const area = board.getBoundingClientRect();
    const left = area.left + board.clientLeft;
    const top = area.top + board.clientTop;
    const point = post => {
      const bounds = postButtons.get(post).getBoundingClientRect();
      return [bounds.left + bounds.width / 2 - left, bounds.top + bounds.height / 2 - top];
    };
    const {clientWidth, clientHeight} = board;
    if (!clientWidth || !clientHeight) return;
    wiring.setAttribute('viewBox', `0 0 ${clientWidth} ${clientHeight}`);
    const pathFor = (origin, end, color, index, preview = false) => {
      const [x1, y1] = origin;
      const [x2, y2] = end;
      const slack = 18 + (index % 5) * 10;
      const path = page.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1} ${y1} C ${x1} ${y1 + slack}, ${x2} ${y2 + slack}, ${x2} ${y2}`);
      path.setAttribute('stroke', color);
      if (preview) path.classList.add('resistor-wire-preview');
      return path;
    };
    const paths = state.wires.map(([from, to], index) => pathFor(point(from), point(to), colors[index % colors.length], index));
    if (drag?.moving) paths.push(pathFor(point(drag.post), [drag.x - left, drag.y - top], '#314c63', paths.length, true));
    wiring.replaceChildren(...paths);
  }

  function select(post) {
    selected = post;
    for (const [key, button] of postButtons) button.setAttribute('aria-pressed', String(key === selected));
    selection.textContent = selected ? `${t(postLabels[selected])} · ${tr('Chọn cọc ở đầu dây còn lại.', 'Choose the post for the other end of the lead.')}` : '';
  }

  function paint(state) {
    const readout = measurement(state, mode);
    const diagnosis = state.closed ? 'powered' : checkWiring(state, mode);
    feedback.textContent = t(words[diagnosis]);
    feedback.dataset.circuitStatus = diagnosis;
    if (state.closed) select(null);
    power.textContent = state.closed ? tr('Mở công tắc', 'Open switch') : tr('Đóng công tắc', 'Close switch');
    power.setAttribute('aria-pressed', String(state.closed));
    for (const button of postButtons.values()) button.disabled = state.closed;
    for (const input of selectors) {
      input.disabled = state.closed;
      input.value = String(state[input.dataset.resistorSelector]);
    }
    for (const [index, [volts, amps]] of meters.entries()) {
      const branch = index + 1;
      faces[index].dataset.ohms = String(state[`r${branch}Ohm`]);
      volts.textContent = readout ? `${voltage.format(readout[`v${branch}V`])} V` : '—';
      amps.textContent = readout ? `${current.format(readout[`i${branch}A`])} A` : '—';
    }
    const originalButton = wireList.contains(page.activeElement) ? page.activeElement : null;
    const previousIndex = originalButton ? [...wireList.querySelectorAll('button')].indexOf(originalButton) : -1;
    wireList.replaceChildren(...state.wires.map((lead, index) => {
      const item = page.createElement('li');
      const button = page.createElement('button');
      const swatch = page.createElement('span');
      swatch.style.backgroundColor = colors[index % colors.length];
      swatch.setAttribute('aria-hidden', 'true');
      button.type = 'button';
      button.dataset.resistorDisconnect = leadId(lead);
      button.disabled = state.closed;
      const connection = lead.map(post => t(postLabels[post])).join(' ↔ ');
      button.setAttribute('aria-label', `${tr('Tháo dây', 'Remove lead')} ${connection}`);
      button.append(swatch, connection, ' ×');
      item.append(button);
      return item;
    }));
    if (!state.wires.length) {
      const item = page.createElement('li');
      item.textContent = t(words.empty);
      wireList.append(item);
    }
    if (previousIndex >= 0 && !state.closed) {
      const buttons = wireList.querySelectorAll('button');
      const next = buttons[Math.min(previousIndex, buttons.length - 1)] || postButtons.get('P');
      next.focus({preventScroll: true});
    }
    paintWires(state);
  }

  function connect(from, to) {
    if (dispatch({type: 'connect', from, to})) select(null);
  }

  host.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    const post = target.dataset.resistorPost;
    const remove = target.dataset.resistorDisconnect;
    if (post) {
      if (event.detail && view.performance.now() - lastDragRelease < 400) return;
      if (!selected) select(post);
      else if (post === selected) select(null);
      else connect(selected, post);
    } else if (remove) {
      const [from, to] = remove.split(':');
      dispatch({type: 'disconnect', from, to});
    } else if (target === power) {
      dispatch({type: 'toggle-switch'});
    }
  }, {signal});
  host.addEventListener('change', event => {
    const {resistorSelector} = event.target.dataset;
    if (resistorSelector && !dispatch({type: 'select-component', component: resistorSelector, value: Number(event.target.value)})) paint(getState());
  }, {signal});
  host.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected) {
      event.preventDefault();
      select(null);
    }
  }, {signal});
  host.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || getState().closed) return;
    const target = event.target.closest('[data-resistor-post]');
    if (!target) return;
    lastDragRelease = -Infinity;
    drag = {button: target, post: target.dataset.resistorPost, id: event.pointerId, startX: event.clientX, startY: event.clientY, moving: false};
    target.setPointerCapture(event.pointerId);
  }, {signal});
  host.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moving && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 7) return;
    drag.moving = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    paintWires(getState());
  }, {signal});

  function release(event, cancelled = false) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    const gesture = drag;
    drag = null;
    if (gesture.button.hasPointerCapture(gesture.id)) gesture.button.releasePointerCapture(gesture.id);
    if (!gesture.moving) return;
    lastDragRelease = view.performance.now();
    if (!cancelled) {
      const target = page.elementFromPoint(event.clientX, event.clientY)?.closest('[data-resistor-post]');
      if (target && board.contains(target) && gesture.post !== target.dataset.resistorPost) {
        connect(gesture.post, target.dataset.resistorPost);
      }
    }
    paintWires(getState());
  }

  host.addEventListener('pointerup', release, {signal});
  host.addEventListener('pointercancel', event => release(event, true), {signal});
  host.addEventListener('lostpointercapture', event => release(event, true), {signal});
  view.addEventListener('blur', () => release(null, true), {signal});
  const observer = new view.ResizeObserver(() => paintWires(getState()));
  observer.observe(board);
  paint(getState());
  return {paint, destroy() { observer.disconnect(); release(null, true); controller.abort(); }};
}

const columns = [
  {key: 'supplyV', label: ['Điện áp nguồn U', 'Supply voltage U'], unit: 'V'},
  {key: 'totalA', label: ['Dòng điện nguồn I', 'Supply current I'], unit: 'A'},
  {key: 'r1Ohm', label: ['Điện trở R₁', 'Resistance R₁'], unit: 'Ω'},
  {key: 'v1V', label: ['Điện áp U₁', 'Voltage U₁'], unit: 'V'},
  {key: 'i1A', label: ['Dòng điện I₁', 'Current I₁'], unit: 'A'},
  {key: 'r2Ohm', label: ['Điện trở R₂', 'Resistance R₂'], unit: 'Ω'},
  {key: 'v2V', label: ['Điện áp U₂', 'Voltage U₂'], unit: 'V'},
  {key: 'i2A', label: ['Dòng điện I₂', 'Current I₂'], unit: 'A'},
  {key: 'equivalentOhm', label: ['Điện trở tương đương', 'Equivalent resistance'], unit: 'Ω'},
];

const tasks = {
  series: ['Lắp một vòng kín có cả hai điện trở. Đóng công tắc và so sánh I₁ với I₂, U₁ + U₂ với điện áp nguồn. Mở công tắc, đổi một lõi điện trở rồi đo lại.', 'Build a closed loop through both resistors. Close the switch and compare I₁ with I₂ and U₁ + U₂ with the supply voltage. Open the switch, change one resistance cartridge, and repeat.'],
  parallel: ['Lắp hai nhánh để mỗi điện trở nối giữa hai cực nguồn. Đóng công tắc rồi so sánh U₁ với U₂ và I₁ + I₂ với dòng điện nguồn. Mở công tắc, đổi một lõi điện trở rồi đo lại.', 'Build two branches, each putting one resistor across the supply. Close the switch, then compare U₁ with U₂ and I₁ + I₂ with the supply current. Open the switch, change one resistance cartridge, and repeat.'],
};

function createPractice(mode) {
  return {
    id: mode,
    name: words[mode],
    prompt: ['Nối dây vào các cọc nguồn và cọc điện trở. Đóng công tắc để đọc hai đồng hồ.', 'Attach leads to the supply and resistor posts. Close the switch to read both meters.'],
    task: tasks[mode],
    limitations: ['Nguồn một chiều, dây nối và đồng hồ được coi là lí tưởng. Đồng hồ đọc độ lớn điện áp đến 0,01 V và dòng điện đến 0,001 A. Điện trở tương đương được tính từ điện áp và dòng điện nguồn.', 'The DC source, leads, and meters are ideal. The meters read voltage magnitude to 0.01 V and current magnitude to 0.001 A. Equivalent resistance is calculated from supply voltage and current.'],
    columns,
    initial,
    validate: state => validState(state, mode),
    measure: state => measurement(state, mode),
    validateReading(state, values) {
      const expected = measurement(state, mode);
      return expected !== null && isRecord(values) && Object.keys(values).length === columns.length &&
        columns.every(({key}) => Object.hasOwn(values, key) && expected[key] === values[key]);
    },
    apply: (state, action) => apply(state, action, mode),
    mount: (host, environment) => mount(host, environment, mode),
  };
}

export const seriesPractice = createPractice('series');
export const parallelPractice = createPractice('parallel');
