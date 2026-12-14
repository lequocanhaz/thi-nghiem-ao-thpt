import {ohm} from '../physics.js';

export const circuitTerminals = {
  sourceP: {x: 50, y: 26, mark: '+', name: ['Nguồn +', 'Source +']},
  sourceN: {x: 50, y: 40, mark: '−', name: ['Nguồn −', 'Source −']},
  ammeterP: {x: 83.3, y: 26, mark: '+', name: ['Ampe kế +', 'Ammeter +']},
  ammeterN: {x: 83.3, y: 40, mark: '−', name: ['Ampe kế −', 'Ammeter −']},
  resistorP: {x: 50, y: 76, mark: '1', name: ['Bảng điện · cọc 1', 'Board · terminal 1']},
  resistorN: {x: 50, y: 90, mark: '2', name: ['Bảng điện · cọc 2', 'Board · terminal 2']},
  voltmeterP: {x: 16.7, y: 26, mark: '+', name: ['Vôn kế +', 'Voltmeter +']},
  voltmeterN: {x: 16.7, y: 40, mark: '−', name: ['Vôn kế −', 'Voltmeter −']}
};

export const circuitLeads = {
  source: {anchor: 'sourceP', color: '#d42631', label: ['Nguồn +', 'Source +']},
  ammeter: {anchor: 'ammeterN', color: '#d42631', label: ['Ampe kế −', 'Ammeter −']},
  return: {anchor: 'resistorN', color: '#202333', label: ['Bảng điện · cọc 2', 'Board · terminal 2']},
  voltageP: {anchor: 'voltmeterP', color: '#d42631', label: ['Vôn kế +', 'Voltmeter +']},
  voltageN: {anchor: 'voltmeterN', color: '#202333', label: ['Vôn kế −', 'Voltmeter −']}
};

const messages = {
  open: ['Hai công tắc đang mở. Đóng K1 hoặc K2 sau khi nối dây.', 'Both switches are open. Close K1 or K2 after wiring the circuit.'],
  overload: ['Vượt thang đo của ampe kế. Giảm điện áp, tăng điện trở hoặc chọn thang đo lớn hơn trước khi đo lại.', 'Ammeter over range. Reduce the voltage, increase resistance or choose a higher range before measuring again.'],
  short: ['Ngắn mạch. Hai cực nguồn nối qua dây hoặc ampe kế mà không qua điện trở. Giữ cả K1 và K2 ở trạng thái mở khi sửa dây.', 'Short circuit. The source terminals are joined through leads or the ammeter without the resistor. Keep K1 and K2 open while correcting the wiring.'],
  loop: ['Chưa có vòng kín qua điện trở. Kiểm tra đường nối từ cực dương về cực âm của nguồn.', 'The resistor circuit is open. Check the path from the positive to the negative source terminal.'],
  series: ['Dòng điện đang đi vòng qua ampe kế. Nối ampe kế nối tiếp với điện trở.', 'The current bypasses the ammeter. Connect it in series with the resistor.'],
  parallel: ['Nối hai đầu vôn kế song song với hai đầu điện trở để đo hiệu điện thế.', 'Connect the voltmeter across the two ends of the resistor.'],
  polarity: ['Đồng hồ đang mắc ngược cực. Hãy đổi đầu nối để ghi số đo theo chiều dương.', 'A meter polarity is reversed. Swap its connections to record positive readings.'],
  ready: ['Mạch đã kín và hai đồng hồ đã mắc đúng. Đọc số chỉ rồi ghi một lần đo.', 'The circuit is closed and both meters are wired correctly. Read the displays and record a measurement.'],
  socket: ['Chọn một cọc khác đầu cố định của dây.', 'Choose a terminal different from the fixed end of the lead.'],
  invalid: ['Kiểm tra đầu dây hoặc giá trị cài đặt.', 'Check the lead or the setting.'],
  choose: ['Chọn một đầu dây rồi chọn cọc bên dưới, hoặc kéo đầu dây đến cọc trên bàn.', 'Select a lead and choose a terminal below, or drag the lead to a terminal on the bench.'],
  powered: ['Hãy mở cả K1 và K2 trước khi tháo hoặc nối dây.', 'Open both K1 and K2 before adding or removing a lead.']
};

const has = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
const terminalIds = Object.keys(circuitTerminals);
const leadIds = Object.keys(circuitLeads);
const exampleWiring = {
  source:'ammeterP', ammeter:'resistorP', return:'sourceN',
  voltageP:'resistorP', voltageN:'resistorN'
};

function initial() {
  return {supplyV: 6, resistance: 10, closed: false, k1:false, k2:false, rangeA:'auto',
    connections: Object.fromEntries(leadIds.map(id => [id, null]))};
}

// Pre-v122 sessions use a single switch and adjustable load. That circuit
// is exactly K2 alone, with state.resistance shared equally by R3 and R4.
export function circuitLoad(state) {
  const k1 = state.k1 ?? false, k2 = state.k2 ?? state.closed;
  const r1 = 10, r2 = 10, r3 = state.resistance / 2, r4 = state.resistance / 2;
  const parallel = r1*r2/(r1+r2), series = r3+r4;
  const resistance = k1 && k2 ? parallel*series/(parallel+series) : k1 ? parallel : k2 ? series : Infinity;
  const rangeA = state.rangeA === 3 || state.rangeA === 6 ? state.rangeA : state.supplyV > 3*resistance ? 6 : 3;
  return {k1,k2,r1,r2,r3,r4,resistance,rangeA};
}

function validate(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)
      || !Number.isFinite(state.supplyV) || state.supplyV < 0 || state.supplyV > 12
      || !Number.isInteger(state.resistance) || state.resistance < 2 || state.resistance > 30
      || typeof state.closed !== 'boolean' || !state.connections || Array.isArray(state.connections)
      || Object.keys(state.connections).length !== leadIds.length) return false;
  if (('k1' in state || 'k2' in state) && (typeof state.k1 !== 'boolean' ||
      typeof state.k2 !== 'boolean' || state.closed !== (state.k1 || state.k2))) return false;
  if ('rangeA' in state && !['auto',3,6].includes(state.rangeA)) return false;
  return leadIds.every(id => Object.hasOwn(state.connections, id)
    && (state.connections[id] === null
      || has(circuitTerminals, state.connections[id]) && state.connections[id] !== circuitLeads[id].anchor));
}

function apply(state, action) {
  if (!validate(state) || !action || typeof action !== 'object') return {message: messages.invalid};
  switch (action.type) {
    case 'connect':
      if (!has(circuitLeads, action.lead) || !has(circuitTerminals, action.terminal)) return {message: messages.invalid};
      if (state.closed) return {message: messages.powered};
      if (action.terminal === circuitLeads[action.lead].anchor) return {message: messages.socket};
      return {state: {...state, connections: {...state.connections, [action.lead]: action.terminal}}};
    case 'disconnect':
      if (!has(circuitLeads, action.lead)) return {message: messages.invalid};
      if (state.closed) return {message: messages.powered};
      return {state: {...state, connections: {...state.connections, [action.lead]: null}}};
    case 'switch': {
      const key = action.key === undefined ? 'k2' : action.key;
      if (key !== 'k1' && key !== 'k2') return {message: messages.invalid};
      const {k1,k2} = circuitLoad(state);
      const branches = {k1,k2, [key]:key === 'k1' ? !k1 : !k2};
      return {state: {...state, ...branches, closed: branches.k1 || branches.k2}};
    }
    case 'set': {
      if (!['supplyV', 'resistance', 'rangeA'].includes(action.key)) return {message: messages.invalid};
      const next = {...state, [action.key]: action.value};
      return validate(next) ? {state: next} : {message: messages.invalid};
    }
    default:
      return {message: messages.invalid};
  }
}

// Wire-connected terminals share a potential. The ideal ammeter is conductive,
// while the voltmeter has infinite input resistance.
function nodeMap(state) {
  const nodes = Object.fromEntries(terminalIds.map(id => [id, id]));
  const join = (from, to) => {
    const original = nodes[to];
    for (const id of terminalIds) {
      if (nodes[id] === original) nodes[id] = nodes[from];
    }
  };
  for (const lead of leadIds) {
    const to = state.connections[lead];
    if (to !== null) join(circuitLeads[lead].anchor, to);
  }
  const leadsOnly = {...nodes};
  join('ammeterP', 'ammeterN');
  return {leadsOnly, nodes};
}

function acrossSource(nodes, from, to) {
  return nodes[from] === nodes.sourceP && nodes[to] === nodes.sourceN
    || nodes[to] === nodes.sourceP && nodes[from] === nodes.sourceN;
}

function meterValue(value, resolution) {
  return Math.round(value * resolution) / resolution;
}

export function observeCircuit(state) {
  if (!validate(state)) return {status: 'invalid'};
  const {nodes, leadsOnly} = nodeMap(state);
  if (nodes.sourceP === nodes.sourceN) return {status: 'short'};
  // The voltage probe is ideal. Connecting or disconnecting it cannot change
  // the load current, and an over-range ammeter does not erase its reading.
  const acrossRails = acrossSource(nodes, 'voltmeterP', 'voltmeterN');
  const positiveVoltmeter = nodes.voltmeterP === nodes.sourceP;
  const voltage = acrossRails ? meterValue((positiveVoltmeter ? 1 : -1)*state.supplyV, 100)
    : nodes.voltmeterP === nodes.voltmeterN ? 0 : undefined;
  if (!state.closed) return {status:'open', current:0, voltage};
  if (!acrossSource(nodes, 'resistorP', 'resistorN')) return {status:'loop', current:0, voltage};
  if (acrossSource(leadsOnly, 'resistorP', 'resistorN')) return {status:'series', voltage};

  const positiveAmmeter = leadsOnly.ammeterP === leadsOnly.sourceP
    || ['resistorP', 'resistorN'].some(id => nodes[id] === nodes.sourceN && leadsOnly[id] === leadsOnly.ammeterP);
  const {resistance, rangeA} = circuitLoad(state);
  const {i} = ohm(state.supplyV, resistance);
  if (i > rangeA + 1e-12) return {status:'overload', rangeA, voltage};
  const current = meterValue((positiveAmmeter ? 1 : -1) * i, 1000);
  if (!acrossRails) return {status:'parallel', current, voltage};
  return {
    status: positiveAmmeter && positiveVoltmeter ? 'ready' : 'polarity',
    voltage, current
  };
}

function measure(state) {
  const observation = observeCircuit(state);
  return observation.status === 'ready'
    ? {voltage: observation.voltage, current: observation.current, resistance: circuitLoad(state).resistance}
    : null;
}

// UI history stores only reversible actions. Replaying them through the runner
// preserves the live wiring lock, event log, session persistence and readings.
function difference(from, to) {
  for (const lead of leadIds) {
    const terminal = to.connections[lead];
    if (from.connections[lead] !== terminal) return terminal
      ? {type:'connect', lead, terminal} : {type:'disconnect', lead};
  }
  const before = circuitLoad(from), after = circuitLoad(to);
  for (const key of ['k1','k2']) if (before[key] !== after[key]) return {type:'switch', key};
  for (const key of ['supplyV','resistance','rangeA']) {
    const value = to[key] ?? 'auto';
    if ((from[key] ?? 'auto') !== value) return {type:'set', key, value};
  }
  return null;
}

const devices = [
  {id: 'source', label: ['Nguồn DC', 'DC supply'], mark: 'U', unit: 'V'},
  {id: 'ammeter', label: ['Ampe kế', 'Ammeter'], mark: 'A', unit: 'A'},
  {id: 'resistor', label: ['Điện trở', 'Resistor'], mark: 'R', unit: 'Ω'},
  {id: 'voltmeter', label: ['Vôn kế', 'Voltmeter'], mark: 'V', unit: 'V'}
];

function mount(host, {getState, dispatch, t}) {
  const selectionListeners = new Set();
  const undo = [], redo = [];
  let last = getState(), replaying = false;
  let guidance = 'guided';
  let cue = null, refreshCue = null, dockMark = null;
  let selected = null;
  let gesture = null;
  const number = (value, digits) => Number.isFinite(value)
    ? new Intl.NumberFormat(t(['vi-VN', 'en-US']), {minimumFractionDigits: digits === 3 ? 3 : 0, maximumFractionDigits: digits}).format(value)
    : '—';
  const selectedLabel = lead => circuitLeads[lead].label;
  host.innerHTML = `<div class="practice-ohm">
    <div class="ohm-circuit-status">
      <div class="ohm-guide" role="status" aria-atomic="true">
        <div class="ohm-progress" data-ohm-guide>
          <strong data-ohm-step></strong>
          <div class="ohm-progress-track" aria-hidden="true"><i></i></div>
          <span data-ohm-count></span>
        </div>
        <div class="ohm-directions">
          <strong data-ohm-route></strong>
          <span data-ohm-instruction></span>
        </div>
      </div>
      <button type="button" data-ohm-assemble
        title="${t(['Nối 5 dây mẫu, giữ K1 và K2 mở', 'Connect the five example leads with both switches open'])}">
        ${t(['Lắp mẫu','Quick setup'])}
      </button>
    </div>
    <div class="ohm-bench" role="group" aria-label="${t(['Bàn lắp mạch điện', 'Circuit assembly bench'])}">
      <canvas class="ohm-connections" aria-hidden="true"></canvas>
      ${devices.map(device => `<div class="ohm-instrument ohm-instrument-${device.id}">
        <strong><span aria-hidden="true">${device.mark}</span> ${t(device.label)}</strong>
        <output data-ohm-display="${device.id}">— ${device.unit}</output>
      </div>`).join('')}
      ${terminalIds.map(id => {
        const terminal = circuitTerminals[id];
        return `<button type="button" class="ohm-socket" data-ohm-terminal="${id}" aria-label="${t(terminal.name)}"
          title="${t(terminal.name)}" style="--socket-x:${terminal.x}%;--socket-y:${terminal.y}%"><span>${terminal.mark}</span></button>`;
      }).join('')}
    </div>
    <div class="ohm-settings">
      <div class="ohm-assistance">
        <label><span>${t(['Hỗ trợ', 'Help'])}</span>
          <select data-ohm-guidance>
            <option value="guided">${t(['Có hướng dẫn', 'Guided'])}</option>
            <option value="independent">${t(['Tự thực hành', 'Independent'])}</option>
            <option value="challenge">${t(['Thử thách', 'Challenge'])}</option>
          </select>
        </label>
        <button type="button" data-ohm-undo aria-keyshortcuts="Control+z" title="${t(['Hoàn tác', 'Undo'])} (Ctrl+Z)">↶ ${t(['Hoàn tác', 'Undo'])}</button>
        <button type="button" data-ohm-redo aria-keyshortcuts="Control+y" title="${t(['Làm lại', 'Redo'])} (Ctrl+Y)">↷ ${t(['Làm lại', 'Redo'])}</button>
      </div>
      <div class="ohm-supply-controls">
        <label>${t(['Điện áp nguồn (V)', 'Supply voltage (V)'])}<input data-ohm-setting="supplyV" type="number" min="0" max="12" step="any" inputmode="decimal"></label>
        <label>R3 + R4 (Ω)<input data-ohm-setting="resistance" type="number" min="2" max="30" step="1" inputmode="numeric"></label>
        <label>${t(['Thang ampe kế', 'Ammeter range'])}
          <select data-ohm-range>
            <option value="auto">${t(['Tự động', 'Auto'])}</option>
            <option value="3">3 A</option><option value="6">6 A</option>
          </select>
        </label>
      </div>
    </div>
    <div class="ohm-branches">
      <button type="button" data-ohm-k1></button>
      <button type="button" data-ohm-switch></button>
    </div>
    <p class="ohm-scale"></p>
    <fieldset class="ohm-leads">
      <legend>${t(['Chọn dây bằng phím hoặc chuột', 'Select a lead by keyboard or mouse'])}</legend>
      <div class="ohm-lead-list">
        ${leadIds.map(id => `<button type="button" data-ohm-lead="${id}" style="--lead-color:${circuitLeads[id].color}" aria-pressed="false">
          <i aria-hidden="true"></i>${t(selectedLabel(id))}
        </button>`).join('')}
      </div>
      <p class="ohm-lead-status" aria-live="polite"></p>
      <div class="ohm-terminal-picker">
        <label>${t(['Cọc cần nối', 'Destination terminal'])}
          <select data-ohm-target disabled>
            <option value="">${t(['Chọn cọc', 'Choose a terminal'])}</option>
            ${terminalIds.map(id => `<option value="${id}">${t(circuitTerminals[id].name)}</option>`).join('')}
          </select>
        </label>
        <button type="button" data-ohm-connect disabled>${t(['Nối dây', 'Connect lead'])}</button>
      </div>
      <button type="button" data-ohm-disconnect hidden>${t(['Tháo đầu dây đã chọn', 'Disconnect selected lead'])}</button>
    </fieldset>
  </div>`;

  const root = host.firstElementChild;
  const bench = root.querySelector('.ohm-bench');
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  const leadPrompt = root.querySelector('.ohm-lead-status');
  const leads = root.querySelector('.ohm-leads');
  const picker = root.querySelector('.ohm-terminal-picker');
  const targetChoice = root.querySelector('[data-ohm-target]');
  const connectLead = root.querySelector('[data-ohm-connect]');
  const disconnect = root.querySelector('[data-ohm-disconnect]');
  const power = root.querySelector('[data-ohm-switch]');
  const branch1 = root.querySelector('[data-ohm-k1]');
  const range = root.querySelector('[data-ohm-range]');
  const scaleLabel = root.querySelector('.ohm-scale');
  const undoButton = root.querySelector('[data-ohm-undo]');
  const redoButton = root.querySelector('[data-ohm-redo]');
  const guidanceChoice = root.querySelector('[data-ohm-guidance]');
  const circuitStatus = root.querySelector('.ohm-circuit-status');
  const progress = root.querySelector('[data-ohm-guide]');
  const stepLabel = root.querySelector('[data-ohm-step]');
  const bar = root.querySelector('.ohm-progress-track i');
  const leadCount = root.querySelector('[data-ohm-count]');
  const route = root.querySelector('[data-ohm-route]');
  const instruction = root.querySelector('[data-ohm-instruction]');
  const assemble = root.querySelector('[data-ohm-assemble]');
  const leadButtons = new Map(leadIds.map(id => [id, root.querySelector(`[data-ohm-lead="${id}"]`)]));
  const sockets = new Map(terminalIds.map(id => [id, root.querySelector(`[data-ohm-terminal="${id}"]`)]));
  const targetOptions = [...targetChoice.querySelectorAll('option[value]:not([value=""])')];
  const display = new Map(devices.map(({id, unit}) => [id, {node: root.querySelector(`[data-ohm-display="${id}"]`), unit}]));
  const settings = [...root.querySelectorAll('[data-ohm-setting]')];
  let suppressClick = false;
  let hovered = null;

  function nearSocket(event) {
    const bounds = bench.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
    let nearest = null, best = event.pointerType === 'touch' ? 30 : 24;
    for (const [id, button] of sockets) {
      const port = circuitTerminals[id];
      const distance = Math.hypot(x-bounds.width*port.x/100, y-bounds.height*port.y/100);
      if (distance < best) {
        nearest = button;
        best = distance;
      }
    }
    return nearest;
  }

  function hover(socket) {
    if (socket === hovered) return;
    hovered?.removeAttribute('data-ohm-near');
    hovered = socket;
    hovered?.setAttribute('data-ohm-near', '');
  }

  function drawLeads(state) {
    if (!context) return;
    const rect = bench.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * scale), height = Math.round(rect.height * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);
    const point = id => ({x: circuitTerminals[id].x / 100 * rect.width, y: circuitTerminals[id].y / 100 * rect.height});
    const line = (lead, endX, endY, preview = false) => {
      const {x, y} = point(circuitLeads[lead].anchor);
      const jog = Math.max(15, Math.min(50, Math.abs(endX - x) / 3));
      const direction = endX >= x ? 1 : -1;
      // Vertically aligned device sockets still get a visible outward bend.
      const offset = Math.abs(endX - x) < 8 ? 24 : 0;
      context.beginPath();
      context.moveTo(x, y);
      context.bezierCurveTo(x + direction * jog, y + offset, endX - direction * jog + offset, endY, endX, endY);
      context.lineCap = 'round';
      context.setLineDash(preview ? [6, 4] : []);
      context.strokeStyle = '#f1eff0';
      context.lineWidth = lead === selected ? 7 : 5;
      context.stroke();
      context.strokeStyle = circuitLeads[lead].color;
      context.lineWidth = lead === selected ? 4 : 2.5;
      context.stroke();
    };
    for (const lead of leadIds) {
      const to = state.connections[lead];
      if (!to || gesture?.dragged && gesture.lead === lead) continue;
      const end = point(to);
      line(lead, end.x, end.y);
    }
    if (gesture?.dragged) line(gesture.lead, gesture.x - rect.left, gesture.y - rect.top, true);
  }

  function paintSelection(state) {
    for (const [id, button] of leadButtons) {
      button.setAttribute('aria-pressed', String(id === selected));
      const to = state.connections[id];
      const label = t(selectedLabel(id));
      button.toggleAttribute('data-ohm-connected', Boolean(to));
      button.setAttribute('aria-label', to
        ? label + t([' đang nối đến ', ' connected to ']) + t(circuitTerminals[to].name)
        : label + t([' chưa nối', ' disconnected']));
    }
    for (const [id, button] of sockets) {
      button.toggleAttribute('data-ohm-available', selected !== null && !state.closed && circuitLeads[selected].anchor !== id);
      button.toggleAttribute('data-ohm-connected', leadIds.some(lead => state.connections[lead] === id));
    }
    const anchor = selected && circuitLeads[selected].anchor;
    for (const option of targetOptions) option.disabled = option.value === anchor;
    if (!selected || targetChoice.value === anchor) targetChoice.value = '';
    targetChoice.disabled = !selected || state.closed;
    connectLead.disabled = targetChoice.disabled || !targetChoice.value;
    const to = selected && state.connections[selected];
    const text = selected
      ? (t(selectedLabel(selected)) + ' · ' + (to ? t(circuitTerminals[to].name) : t(['chưa nối', 'disconnected'])))
      : t(messages.choose);
    if (leadPrompt.textContent !== text) leadPrompt.textContent = text;
    leads.hidden = state.closed;
    leadPrompt.hidden = !selected;
    picker.hidden = !selected;
    disconnect.hidden = !to;
    disconnect.disabled = state.closed;
    drawLeads(state);
    guide(state);
  }

  function guide(state) {
    const {status} = observeCircuit(state);
    const danger = ['short','overload'].includes(status);
    circuitStatus.dataset.level = danger ? 'danger' : status;
    let text = t(messages[status]), next = null;
    const free = leadIds.filter(id => !state.connections[id]);
    const connected = leadIds.length-free.length;
    const count = connected+'/'+leadIds.length;
    const guided = guidance==='guided';
    const total = leadIds.length+2;
    let step = Math.min(connected+1,leadIds.length);
    let title = t(['Kiểm tra mạch','Check the circuit']);
    let wire = null;
    const closed = circuitLoad(state);
    if (state.closed) {
      if (!['ready','overload'].includes(status) || selected) {
        const key = closed.k2 ? 'K2' : 'K1';
        if (guidance === 'guided') next = closed.k2 ? 'switch' : 'switch-k1';
        const reason = status === 'short' ? t(['Ngắn mạch.', 'Short circuit.']) :
          selected ? '' : text;
        text = (reason+' '+t(['Mở ', 'Open '])+key+t([' để sửa dây.', ' to rewire.'])).trim();
      } else if (status==='ready') {
        step = total;
        title = t(['Đọc U và I rồi ghi số đo','Read U and I, then record']);
        if(guided) text = t(['Giữ nguyên điện trở và thay đổi điện áp để đo tiếp.', 'Keep resistance fixed and vary the voltage for another reading.']);
      } else {
        step = total-1;
        title = t(['Kiểm tra thang ampe kế', 'Check the ammeter range']);
      }
      if (status==='ready' && guidance==='challenge') {
        text += ' '+t(['So sánh với dự đoán của em.', 'Compare with your prediction.']);
      }
    } else if (guidance === 'guided') {
      // Only compare an assembled circuit with the suggested layout after
      // checking its topology. Equivalently wired circuits remain valid.
      const topology = free.length ? status : observeCircuit({...state,k1:false,k2:true,closed:true}).status;
      const needsRepair = ['short','loop','parallel','series','polarity'].includes(topology);
      const repair = leadIds.find(id=>state.connections[id] && state.connections[id]!==exampleWiring[id]);
      const lead = selected ?? (needsRepair ? repair : free[0]);
      if (lead) {
        const destination = exampleWiring[lead];
        const probe = lead === 'voltageP' || lead === 'voltageN';
        const port = probe ? destination.replace('resistor','sense') : destination;
        const start = t(selectedLabel(lead));
        const end = t(circuitTerminals[destination].name);
        next = selected ? 'socket:'+port : 'lead:'+lead;
        wire=lead;
        title=start+' → '+end;
        text = selected
          ? t(['Chọn cọc đích có viền vàng.', 'Choose the highlighted terminal.'])
          : dockMark
            ? t(['Chọn đầu dây ', 'Select lead '])+dockMark(lead)+t([' trong vòng vàng.', ' in the gold ring.'])
            : t(['Chọn dây có viền vàng bên dưới.', 'Select the highlighted lead below.']);
        if (topology==='short') text = t(['Ngắn mạch. ', 'Short circuit. '])+text;
        else if(needsRepair) text = t(['Kiểm tra dây. ', 'Check wiring. '])+text;
      } else {
        next = 'switch';
        step = total-1;
        title = t(['Đóng công tắc K2', 'Close switch K2']);
        text = t(['Giữ K1 mở để đo nhánh nối tiếp R3 và R4.', 'Leave K1 open to measure R3 and R4 in series.']);
      }
    } else if (status==='open') {
      text = guidance==='challenge'
        ? t(['Đo khi chỉ đóng K2. Dự đoán dòng điện khi đóng thêm K1.', 'Measure with K2 alone. Predict the current with K1 also closed.'])
        : count+' · '+t(['Chọn đầu dây rồi bấm cọc, hoặc kéo dây đến cọc.', 'Select a lead, then a terminal, or drag between them.']);
    }
    // Keep the actual number of connected leads separate from the current
    // task. Five plugged leads can still require a repair before closing K2.
    progress.hidden = route.hidden = !guided;
    assemble.hidden = !guided || state.closed || connected!==0;
    circuitStatus.toggleAttribute('data-guided',guided);
    const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
    setText(stepLabel,guided?t(['Bước ','Step '])+step+'/'+total:'');
    setText(leadCount,guided?count+t([' dây',' leads']):'');
    bar.style.width=(100*step/total)+'%';
    setText(route,guided?title:'');
    route.toggleAttribute('data-wire',!!wire);
    if(wire)route.style.setProperty('--lead-color',circuitLeads[wire].color);
    setText(instruction,text);
    for(const [id,button] of leadButtons)button.toggleAttribute('data-ohm-next',next==='lead:'+id);
    for(const [id,button] of sockets) {
      const port = next?.replace('socket:sense','socket:resistor');
      button.toggleAttribute('data-ohm-next',port==='socket:'+id);
    }
    power.toggleAttribute('data-ohm-next',next==='switch');
    branch1.toggleAttribute('data-ohm-next',next==='switch-k1');
    if(next!==cue){cue=next;refreshCue?.();}
  }

  // Project the cue after camera and wire changes. It never catches a pointer
  // or alters the hit geometry, and it goes away in free and challenge modes.
  function mountCue(project,requestRender,mark) {
    const canvas=host.querySelector('[data-practice-canvas]');
    const stage=canvas?.closest('.practice-three-stage');
    if (!stage || !project) return null;
    const ring=host.ownerDocument.createElement('span');
    ring.className='ohm-next-ring';
    ring.hidden=true;
    ring.setAttribute('aria-hidden','true');
    stage.append(ring);
    stage.before(circuitStatus);
    refreshCue=requestRender;
    dockMark=mark;
    guide(getState());
    return {
      update() {
        const point=cue && project(cue);
        ring.hidden=!point;
        if(!point){
          circuitStatus.removeAttribute('data-ohm-offscreen');
          return;
        }
        const bounds=canvas.getBoundingClientRect();
        const x=point.x-bounds.left, y=point.y-bounds.top;
        if(x<0||x>bounds.width||y<0||y>bounds.height){
          ring.hidden=true;
          const reminder=t(['Bấm “Vừa bàn” để thấy vị trí.', 'Use “Frame bench” to find it.']);
          if(circuitStatus.dataset.ohmOffscreen!==reminder)circuitStatus.dataset.ohmOffscreen=reminder;
          return;
        }
        circuitStatus.removeAttribute('data-ohm-offscreen');
        ring.style.transform='translate3d('+Math.round(x+canvas.offsetLeft)+'px,'+Math.round(y+canvas.offsetTop)+'px,0)';
      },
      destroy() {
        refreshCue=null;
        ring.remove();
        dockMark=null;
        circuitStatus.removeAttribute('data-ohm-offscreen');
        bench.before(circuitStatus);
        guide(getState());
      }
    };
  }

  function updateHistory() {
    undoButton.disabled = undo.length === 0;
    redoButton.disabled = redo.length === 0;
  }

  function replay(back) {
    const source = back ? undo : redo;
    if (!source.length || gesture) return;
    chooseLead(null);
    const pair = source.at(-1);
    replaying = true;
    try {
      if (dispatch(back ? pair.previous : pair.next)) {
        source.pop();
        (back ? redo : undo).push(pair);
      }
    } finally {
      replaying = false;
      updateHistory();
    }
  }

  function paint(state) {
    if (last !== state) {
      const next = difference(last, state);
      if (next && !replaying) {
        undo.push({previous:difference(state, last), next});
        redo.length = 0;
      }
      last = state;
      if (next && ['connect','disconnect','switch'].includes(next.type)) chooseLead(null);
    }
    updateHistory();
    paintSelection(state);
    const observation = observeCircuit(state);
    const load = circuitLoad(state);
    const values = {source: state.supplyV, resistor: load.resistance, ammeter: observation.current, voltmeter: observation.voltage};
    for (const [id, {node, unit}] of display) {
      const value = values[id] === Infinity ? '∞' : number(values[id], id === 'ammeter' ? 3 : 2);
      node.textContent = value + ' ' + unit;
    }
    for (const field of settings) {
      if (field !== host.ownerDocument.activeElement) field.value = String(state[field.dataset.ohmSetting]);
    }
    range.value = String(state.rangeA ?? 'auto');
    for (const [button, key, label] of [
      [branch1, 'k1', 'K1 · R1 ∥ R2'],
      [power, 'k2', 'K2 · R3 + R4']
    ]) {
      button.textContent = label + ' · ' + (load[key] ? t(['Đóng', 'Closed']) : t(['Mở', 'Open']));
      button.setAttribute('aria-pressed', String(load[key]));
      button.dataset.closed = String(load[key]);
    }
    const amps = number(load.rangeA / 30, 1);
    scaleLabel.textContent = 'R1 = R2 = 10 Ω · R3 = R4 = ' + number(load.r3, 1) + ' Ω · ' +
      t(['Mỗi vạch', 'One division']) + ' ' + number(.2, 1) + ' V / ' + amps + ' A (' + load.rangeA + ' A)';
  }

  function chooseLead(lead) {
    if (lead !== null && !has(circuitLeads, lead)) return;
    if (lead === selected) return;
    targetChoice.value = '';
    selected = lead;
    paintSelection(getState());
    for (const listener of selectionListeners) listener(lead);
  }

  function connect(lead, terminal) {
    if (dispatch({type:'connect', lead, terminal})) {
      chooseLead(null);
      return true;
    }
    return false;
  }

  function click(event) {
    if (event.target.closest('[data-ohm-assemble]')) {
      const state = getState();
      if (guidance!=='guided' || state.closed || gesture || leadIds.some(id=>state.connections[id])) return;
      // Use the ordinary action path, one undoable connection at a time.
      // Never close a switch or replace a connection made by the learner.
      for (const id of leadIds) {
        if (getState().connections[id] || !connect(id,exampleWiring[id])) break;
      }
      if(event.detail===0)(root.querySelector('[data-practice-canvas]')||power).focus({preventScroll:true});
      return;
    }
    const lead = event.target.closest('[data-ohm-lead]');
    if (lead) {
      if (event.detail && suppressClick) {
        suppressClick = false;
        return;
      }
      chooseLead(lead.dataset.ohmLead);
      if (event.detail === 0 && !targetChoice.disabled) targetChoice.focus();
      return;
    }
    const terminal = event.target.closest('[data-ohm-terminal]');
    if (terminal) {
      if (selected) connect(selected, terminal.dataset.ohmTerminal);
      return;
    }
    if (event.target.closest('[data-ohm-connect]') && !connectLead.disabled) {
      const id = selected;
      const fromKeyboard = event.detail === 0;
      if (connect(id, targetChoice.value) && fromKeyboard) leadButtons.get(id).focus();
      return;
    }
    if (event.target.closest('[data-ohm-switch]')) dispatch({type:'switch'});
    if (event.target.closest('[data-ohm-k1]')) dispatch({type:'switch', key:'k1'});
    if (event.target.closest('[data-ohm-undo]')) replay(true);
    if (event.target.closest('[data-ohm-redo]')) replay(false);
    if (event.target.closest('[data-ohm-disconnect]') && selected) dispatch({type:'disconnect', lead:selected});
  }

  function change(event) {
    if (event.target === guidanceChoice) {
      guidance = guidanceChoice.value;
      guide(getState());
      return;
    }
    if (event.target === range) {
      const value = range.value === 'auto' ? 'auto' : Number(range.value);
      if (!dispatch({type:'set', key:'rangeA', value})) range.value = String(getState().rangeA ?? 'auto');
      return;
    }
    if (event.target === targetChoice) {
      connectLead.disabled = targetChoice.disabled || !targetChoice.value;
      return;
    }
    const input = event.target.closest('[data-ohm-setting]');
    if (!input) return;
    const key = input.dataset.ohmSetting;
    if (!dispatch({type:'set', key, value:input.valueAsNumber})) input.value = String(getState()[key]);
  }

  function capture(event) {
    const button = event.target.closest('[data-ohm-lead]');
    if (!button || bench.hidden || event.button !== 0 || !event.isPrimary || gesture || getState().closed) return;
    suppressClick = false;
    const {clientX, clientY, pointerId} = event;
    gesture = {pointerId, button, lead:button.dataset.ohmLead, startX:clientX, startY:clientY, x:clientX, y:clientY, dragged:false};
    button.setPointerCapture(pointerId);
  }

  function move(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    if (!gesture.dragged && Math.hypot(gesture.x - gesture.startX, gesture.y - gesture.startY) >= 7) {
      gesture.dragged = true;
      chooseLead(gesture.lead);
    }
    if (gesture.dragged) {
      hover(nearSocket(event));
      drawLeads(getState());
    }
  }

  function release(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const {button, pointerId, lead, dragged} = gesture;
    gesture = null;
    hover(null);
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    if (dragged) {
      suppressClick = true;
      if (event.type === 'pointerup') {
        const socket = nearSocket(event);
        if (socket && bench.contains(socket)) connect(lead, socket.dataset.ohmTerminal);
      }
      drawLeads(getState());
    }
  }

  function keyboard(event) {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && (gesture || selected)) {
      if (gesture) release({pointerId:gesture.pointerId, type:'pointercancel'});
      chooseLead(null);
      event.preventDefault();
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.target.closest('input,select,textarea,[contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (key === 'z' || key === 'y') {
      event.preventDefault();
      replay(key === 'z' && !event.shiftKey);
    }
  }

  const listeners = [
    ['click', click], ['change', change], ['keydown', keyboard], ['pointerdown', capture], ['pointermove', move],
    ['pointerup', release], ['pointercancel', release], ['lostpointercapture', release]
  ];
  for (const [type, listener] of listeners) root.addEventListener(type, listener);
  const observer = new ResizeObserver(() => drawLeads(getState()));
  observer.observe(bench);
  paint(getState());
  return {
    paint,
    paintReplay(state) {
      const previous = replaying;
      replaying = true;
      try { paint(state); }
      finally { replaying = previous; }
    },
    selectLead:chooseLead,
    mountCue,
    selectedLead:() => selected,
    onSelection(listener) { selectionListeners.add(listener); return () => selectionListeners.delete(listener); },
    destroy() {
      selectionListeners.clear();
      if (gesture?.button.hasPointerCapture(gesture.pointerId)) gesture.button.releasePointerCapture(gesture.pointerId);
      gesture = null;
      observer.disconnect();
      for (const [type, listener] of listeners) root.removeEventListener(type, listener);
    }
  };
}

export const practice = {
  id:'ohm',
  name:['Lắp mạch định luật Ohm', 'Build an Ohm’s law circuit'],
  prompt:['Bấm đầu dây rồi bấm cọc hoặc kéo dây tới cọc. Nối đủ 5 dây rồi đóng K2.', 'Select a lead, then a terminal, or drag the lead to it. Connect all five leads and close K2.'],
  task:['Mắc ampe kế nối tiếp và vôn kế song song với bảng điện trở. Giữ R cố định, thay đổi điện áp nguồn, ghi ít nhất 5 cặp U–I và giải thích độ dốc. Thử đóng thêm K1 và so sánh.', 'Connect the ammeter in series and the voltmeter across the resistor board. Hold R fixed, vary the voltage, record at least five U–I pairs and explain the slope. Close K1 as well and compare.'],
  limitations:['Nguồn, dây và đồng hồ lí tưởng. K1 nối hai điện trở 10 Ω song song. K2 nối hai điện trở bằng nhau nối tiếp. Đóng cả hai tạo hai nhánh song song. Mỗi vạch ứng với 0,2 V và 0,1 A (thang 3 A) hoặc 0,2 A (thang 6 A). Sổ tay lưu giá trị mô hình làm tròn đến 0,01 V và 0,001 A. Khi cả hai nhánh mở, vôn kế mắc đúng vẫn chỉ điện áp nguồn.', 'Ideal source, leads and meters. K1 connects two parallel 10 Ω resistors. K2 connects two equal resistors in series. Closing both places the branches in parallel. One division is 0.2 V and either 0.1 A (3 A range) or 0.2 A (6 A range). The notebook rounds model values to 0.01 V and 0.001 A. A correctly connected voltmeter reads supply voltage even with both branches open.'],
  columns:[
    {key:'voltage',label:['Hiệu điện thế đo', 'Measured voltage'],unit:'V'},
    {key:'current',label:['Dòng điện đo','Measured current'],unit:'A'},
    {key:'resistance',label:['Điện trở','Resistance'],unit:'Ω'}
  ],
  initial,
  validate,
  measure,
  apply,
  mount
};
