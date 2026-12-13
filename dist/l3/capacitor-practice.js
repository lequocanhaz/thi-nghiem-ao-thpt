import {capacitor} from '../physics.js?v=17';

const maxQuarters = 40;
const terminals = {
  common: ['Cọc chung công tắc', 'Switch common'],
  input: ['Đầu vào điện trở', 'Resistor input'],
  output: ['Đầu ra điện trở', 'Resistor output'],
  positive: ['Cực dương của tụ', 'Capacitor positive'],
  ground: ['Cọc về chung', 'Common return'],
};
const leads = {
  orange: {anchor:'input', tone:'#ca622b', label:['Dây cam từ đầu vào điện trở', 'Orange lead from resistor input']},
  blue: {anchor:'output', tone:'#236caa', label:['Dây xanh từ đầu ra điện trở', 'Blue lead from resistor output']},
  probe: {anchor:'meter', tone:'#874eb1', label:['Que đo vôn kế', 'Voltmeter probe']},
};
const modes = {
  charge: ['Nạp', 'Charge'],
  off: ['Mở', 'Open'],
  discharge: ['Phóng', 'Discharge'],
};
const settings = {
  supplyV: {min:1,max:12,step:.5,label:['Nguồn','Supply'],unit:'V'},
  resistanceOhm: {min:1000,max:10000,step:500,label:['Điện trở','Resistance'],unit:'Ω'},
  capacitanceUf: {min:100,max:2000,step:100,label:['Điện dung','Capacitance'],unit:'µF'},
};
const message = {
  invalid:['Thao tác này nằm ngoài miền của dụng cụ.', 'This action is outside the instrument range.'],
  open:['Mạch đang hở. Nối công tắc và tụ qua điện trở rồi gạt sang Nạp hoặc Phóng.', 'The circuit is open. Wire the switch and capacitor through the resistor, then select Charge or Discharge.'],
  short:['Đoản mạch hoặc nối tắt điện trở. Giữ công tắc ở Mở và sửa dây nối.', 'A short or a bypass of the resistor is present. Keep the switch open and correct the wiring.'],
  protected:['Chuyển công tắc về Mở trước khi thay dây hoặc đổi dụng cụ.', 'Open the switch before rewiring or changing equipment.'],
  bypass:['Dùng vị trí Phóng để xả tụ qua điện trở. Bàn chặn kết nối đi vòng qua công tắc.', 'Use Discharge to empty the capacitor through the resistor. The bench blocks connections that bypass the switch.'],
  charged:['Xả tụ qua điện trở đến khi điện áp dưới 0,001 V rồi mới thay tụ.', 'Discharge the capacitor through the resistor below 0.001 V before replacing it.'],
  probe:['Đặt que đo vào nút cực dương của tụ để đo điện áp trên tụ.', 'Place the voltmeter probe on the capacitor’s positive node to measure across it.'],
  ready:['Đồng hồ chạy theo từng bước ¼τ. Lấy mẫu ở thời điểm cần khảo sát rồi ghi số đo.', 'The clock moves in quarter-τ steps. Sample at the desired time, then record the reading.'],
  sampled:['Đã giữ số đọc. Có thể ghi vào sổ tay.', 'Sample held. You can record it in the notebook.'],
  limit:['Đồng hồ đã tới 10τ. Lấy mẫu hoặc gạt công tắc để khảo sát pha tiếp theo.', 'The clock reached 10τ. Take a sample or throw the switch to start the next phase.'],
};
const isObject = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const has = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
const validValue = (value, {min,max,step}) => Number.isFinite(value) && value >= min && value <= max && Number.isInteger((value - min) / step);
const voltage = value => Number.isFinite(value) && value >= 0 && value <= settings.supplyV.max;
const round = (value, digits) => Number(value.toFixed(digits));
const reject = copy => ({message:copy});

function initial() {
  return {
    switchMode:'off', quarters:0, startV:0, sampled:false,
    supplyV:6, resistanceOhm:2000, capacitanceUf:1000,
    links:{orange:null, blue:null, probe:null}
  };
}

function circuit(links) {
  const nodes = Object.fromEntries(Object.keys(terminals).map(id => [id,id]));
  for (const id of ['orange','blue']) {
    const target = links[id];
    if (!target) continue;
    const sourceNode = nodes[leads[id].anchor], targetNode = nodes[target];
    for (const item of Object.keys(nodes)) if (nodes[item] === targetNode) nodes[item] = sourceNode;
  }
  const {common, input, output, positive, ground} = nodes;
  const short = input === output || common === ground || positive === ground || common === positive;
  const forward = input === common && output === positive;
  const reverse = output === common && input === positive;
  const bypassSwitch = input === ground && output === positive || output === ground && input === positive;
  return {
    status:short ? 'short' : forward || reverse ? 'ready' : 'open',
    probeValid:links.probe !== null && nodes[links.probe] === positive,
    bypassSwitch
  };
}

function validate(state) {
  if (!isObject(state) || !has(modes,state.switchMode) || !voltage(state.startV) ||
      !Number.isInteger(state.quarters) || state.quarters < 0 || state.quarters > maxQuarters ||
      typeof state.sampled !== 'boolean' || !Object.entries(settings).every(([key,range]) => validValue(state[key],range)) ||
      !isObject(state.links) || Object.keys(state.links).length !== Object.keys(leads).length ||
      !Object.entries(leads).every(([id,lead]) => Object.hasOwn(state.links,id) &&
        (state.links[id] === null || has(terminals,state.links[id]) && state.links[id] !== lead.anchor))) return false;
  const wiring = circuit(state.links);
  if (wiring.bypassSwitch) return false;
  if (state.switchMode === 'off') return state.quarters === 0 && !state.sampled;
  return wiring.status === 'ready' && (!state.sampled || wiring.probeValid);
}

function model(state) {
  const resistance = state.resistanceOhm, capacitance = state.capacitanceUf * 1e-6;
  const tau = resistance * capacitance;
  const time = state.quarters * tau / 4;
  if (state.switchMode === 'off') return {tau,time,uc:state.startV,current:0};
  const target = state.switchMode === 'charge' ? state.supplyV : 0;
  const {uc:decay} = capacitor(1,resistance,capacitance,time,'discharge');
  const uc = state.quarters === 0 ? state.startV : target + (state.startV - target) * decay;
  return {tau,time,uc,current:(target - uc) / resistance};
}

function apply(state, action) {
  if (!validate(state) || !isObject(action)) return reject(message.invalid);
  switch (action.type) {
    case 'connect': {
      const {lead,terminal} = action;
      if (state.switchMode !== 'off') return reject(message.protected);
      if (!has(leads,lead) || terminal !== null && (!has(terminals,terminal) || leads[lead].anchor === terminal)) return reject(message.invalid);
      const links = {...state.links,[lead]:terminal};
      if (circuit(links).bypassSwitch) return reject(message.bypass);
      return {state:{...state,links}};
    }
    case 'switch': {
      if (!has(modes,action.mode)) return reject(message.invalid);
      if (action.mode === state.switchMode) return {state};
      if (action.mode !== 'off') {
        const {status} = circuit(state.links);
        if (status !== 'ready') return reject(message[status]);
      }
      return {state:{...state,startV:model(state).uc,quarters:0,switchMode:action.mode,sampled:false}};
    }
    case 'setting': {
      const {key,value} = action;
      if (state.switchMode !== 'off') return reject(message.protected);
      if (!has(settings,key) || !validValue(value,settings[key])) return reject(message.invalid);
      if (key === 'capacitanceUf' && value !== state.capacitanceUf) {
        if (state.startV > .001) return reject(message.charged);
        return {state:{...state,capacitanceUf:value,startV:0}};
      }
      return {state:{...state,[key]:value}};
    }
    case 'step': {
      if (state.switchMode === 'off') return reject(message.open);
      if (state.quarters === maxQuarters) return reject(message.limit);
      if (![1,4].includes(action.quarters)) return reject(message.invalid);
      return {state:{...state,quarters:Math.min(maxQuarters,state.quarters + action.quarters),sampled:false}};
    }
    case 'sample':
      if (state.switchMode === 'off') return reject(message.open);
      if (!circuit(state.links).probeValid) return reject(message.probe);
      return {state:{...state,sampled:true},message:message.sampled};
    default:
      return reject(message.invalid);
  }
}

function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const {time,uc,current} = model(state);
  return {
    timeS:round(time,5), voltageV:round(uc,3), currentMa:round(current * 1000,3),
    energyMj:round(.5 * state.capacitanceUf * 1e-3 * uc ** 2,3),
    supplyV:state.supplyV, resistanceOhm:state.resistanceOhm, capacitanceUf:state.capacitanceUf,
    mode:state.switchMode === 'charge' ? 1 : -1
  };
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const page = host.ownerDocument, view = page.defaultView;
  const abort = new AbortController(), eventOptions = {signal:abort.signal};
  const number = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const jack = (id,mark) => `<button type="button" class="rc-jack" data-rc-terminal="${id}" aria-label="${t(terminals[id])}">${mark}</button>`;
  const switches = Object.entries(modes).map(([id,label]) =>
    `<button type="button" data-rc-switch="${id}" aria-pressed="false">${t(label)}</button>`).join('');
  const settingInputs = Object.entries(settings).map(([key,range]) =>
    `<label>${t(range.label)} <input type="number" data-rc-setting="${key}" min="${range.min}" max="${range.max}" step="${range.step}"><span>${range.unit}</span></label>`).join('');
  const wireHandles = Object.entries(leads).map(([id,lead]) =>
    `<button type="button" data-rc-lead="${id}" aria-pressed="false" style="--rc-wire:${lead.tone}">${t(lead.label)}</button>`).join('');
  host.innerHTML = `<div class="rc-bench">
    <div class="rc-board">
      <canvas class="rc-wire-layer" aria-hidden="true"></canvas>
      <div class="rc-devices">
        <section><h3>${t(['Công tắc hai ngả','Changeover switch'])}</h3><div class="rc-switch">${switches}</div>${jack('common','S')}</section>
        <section><h3>${t(['Điện trở R','Resistor R'])}</h3><div class="rc-resistor" aria-hidden="true"></div>
          <div class="rc-ports">${jack('input','R₁')}${jack('output','R₂')}</div></section>
        <section><h3>${t(['Tụ điện C','Capacitor C'])}</h3><div class="rc-plates" aria-hidden="true"><i></i><i></i></div>
          <div class="rc-ports">${jack('positive','C⁺')}${jack('ground','⏚')}</div></section>
        <section><h3>${t(['Vôn kế Uc','Voltmeter Uc'])}</h3><output class="rc-voltmeter" data-rc-voltage>— V</output>
          <span class="rc-meter-port" data-rc-anchor="meter" aria-hidden="true">V⁺</span></section>
      </div>
      <div class="rc-leads" aria-label="${t(['Dây nối và đầu dò','Leads and probe'])}">
        ${wireHandles}
        <button type="button" data-rc-unplug disabled>${t(['Tháo dây đã chọn','Unplug selected lead'])}</button>
      </div>
    </div>
    <p class="rc-help">${t(['Chọn hoặc kéo một đầu dây tới cọc. Cực âm nguồn, cực âm tụ và que âm của vôn kế đã nối về chung.', 'Select a lead and a terminal, or drag a lead to the terminal. The source, capacitor and voltmeter negatives share the common return.'])}</p>
    <p class="rc-status" data-rc-status role="status"></p>
    <div class="rc-settings">${settingInputs}</div>
    <div class="rc-timing">
      <output data-rc-clock aria-label="${t(['Thời gian mô phỏng','Simulation time'])}"></output>
      <button type="button" data-rc-play aria-pressed="false">${t(['Chạy đồng hồ','Run clock'])}</button>
      <button type="button" data-rc-step="1">+¼τ</button>
      <button type="button" data-rc-step="4">+τ</button>
      <button type="button" class="practice-primary" data-rc-sample>${t(['Lấy mẫu','Take sample'])}</button>
    </div></div>`;

  const bench = host.querySelector('.rc-bench');
  const board = bench.querySelector('.rc-board');
  const canvas = board.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const clock = bench.querySelector('[data-rc-clock]');
  const clockControl = bench.querySelector('[data-rc-play]');
  const unplug = bench.querySelector('[data-rc-unplug]');
  const status = bench.querySelector('[data-rc-status]');
  const display = bench.querySelector('[data-rc-voltage]');
  const settingFields = [...bench.querySelectorAll('[data-rc-setting]')];
  const leadControls = [...bench.querySelectorAll('[data-rc-lead]')];
  const switchControls = [...bench.querySelectorAll('[data-rc-switch]')];
  const stepControls = [...bench.querySelectorAll('[data-rc-step]')];
  let selected = null, drag = null, ignoreClickBefore = 0, clockTimer = null;

  function point(element, box) {
    const rect = element.getBoundingClientRect();
    return [rect.left + rect.width/2 - box.left, rect.top + rect.height/2 - box.top];
  }

  function drawWires(state) {
    if (!ctx) return;
    const box = board.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(view.devicePixelRatio || 1, 2);
    const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,box.width,box.height);
    for (const [id, lead] of Object.entries(leads)) {
      const from = point(board.querySelector(`[data-rc-terminal="${lead.anchor}"], [data-rc-anchor="${lead.anchor}"]`),box);
      const aim = drag?.lead === id && drag.moved;
      const target = state.links[id] && board.querySelector(`[data-rc-terminal="${state.links[id]}"]`);
      if (!aim && !target) continue;
      const to = aim ? [drag.x-box.left,drag.y-box.top] : point(target,box);
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo((from[0]+to[0])/2,Math.max(from[1],to[1])+20,...to);
      ctx.strokeStyle = lead.tone;
      ctx.lineWidth = selected === id ? 5 : 3.5;
      ctx.setLineDash(aim ? [6,4] : []);
      ctx.stroke();
    }
  }

  function stopClock() {
    if (clockTimer === null) return;
    labTime.clearInterval(clockTimer);
    clockTimer = null;
    clockControl.setAttribute('aria-pressed','false');
    clockControl.textContent = t(['Chạy đồng hồ','Run clock']);
  }

  function paint(state) {
    const metrics = model(state), wiring = circuit(state.links);
    const off = state.switchMode === 'off', limit = state.quarters === maxQuarters;
    if (off || limit) stopClock();
    const copy = off ? message[wiring.status === 'ready' ? 'open' : wiring.status] :
      !wiring.probeValid ? message.probe : state.sampled ? message.sampled : limit ? message.limit : message.ready;
    if (status.textContent !== t(copy)) status.textContent = t(copy);
    for (const control of switchControls) control.setAttribute('aria-pressed',String(control.dataset.rcSwitch === state.switchMode));
    for (const control of leadControls) {
      control.setAttribute('aria-pressed',String(control.dataset.rcLead === selected));
      control.disabled = !off;
    }
    for (const field of settingFields) {
      field.value = state[field.dataset.rcSetting];
      field.disabled = !off;
    }
    for (const control of [clockControl,...stepControls]) control.disabled = off || limit;
    unplug.disabled = !off || !selected || state.links[selected] === null;
    display.textContent = (wiring.probeValid ? number.format(metrics.uc) : '—') + ' V';
    clock.textContent = `${t(['Đồng hồ','Clock'])} ${number.format(metrics.time)} s · τ = ${number.format(metrics.tau)} s`;
    bench.style.setProperty('--rc-charge',String(metrics.uc / 12));
    drawWires(state);
  }

  function connect(terminal) {
    if (!selected) return;
    if (dispatch({type:'connect',lead:selected,terminal})) selected = null;
    paint(getState());
  }

  bench.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (has(leads,button.dataset.rcLead)) {
      if (event.detail && view.performance.now() < ignoreClickBefore) return;
      selected = selected === button.dataset.rcLead ? null : button.dataset.rcLead;
      paint(getState());
    } else if (has(terminals,button.dataset.rcTerminal)) connect(button.dataset.rcTerminal);
    else if (button === unplug) connect(null);
    else if (has(modes,button.dataset.rcSwitch)) {
      stopClock();
      dispatch({type:'switch',mode:button.dataset.rcSwitch});
    } else if (button.dataset.rcStep) {
      stopClock();
      dispatch({type:'step',quarters:Number(button.dataset.rcStep)});
    } else if (button === clockControl) {
      if (clockTimer !== null) stopClock();
      else {
        clockControl.setAttribute('aria-pressed','true');
        clockControl.textContent = t(['Dừng đồng hồ','Pause clock']);
        clockTimer = labTime.setInterval(() => {
          if (!dispatch({type:'step',quarters:1})) stopClock();
        },450);
      }
    } else if (button.hasAttribute('data-rc-sample')) {
      stopClock();
      dispatch({type:'sample'});
    }
  },eventOptions);
  bench.addEventListener('change',event => {
    const key = event.target.dataset.rcSetting;
    if (!has(settings,key)) return;
    if (!dispatch({type:'setting',key,value:event.target.valueAsNumber})) paint(getState());
  },eventOptions);
  board.addEventListener('pointerdown',event => {
    const control = event.target.closest('[data-rc-lead]');
    if (!control || control.disabled || event.button !== 0 || drag) return;
    drag = {lead:control.dataset.rcLead,control,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    control.setPointerCapture(event.pointerId);
  },eventOptions);
  board.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    if (!drag.moved && Math.hypot(event.clientX-drag.x,event.clientY-drag.y) < 5) return;
    drag.moved = true;
    drag.x = event.clientX; drag.y = event.clientY;
    drawWires(getState());
  },eventOptions);
  function endDrag(event, cancelled) {
    if (event.pointerId !== drag?.id) return;
    const {lead,moved} = drag;
    drag = null;
    if (!cancelled && moved) {
      ignoreClickBefore = view.performance.now() + 300;
      const terminal = page.elementFromPoint(event.clientX,event.clientY)?.closest('[data-rc-terminal]');
      if (terminal && board.contains(terminal)) {
        selected = lead;
        connect(terminal.dataset.rcTerminal);
      }
    }
    drawWires(getState());
  }
  board.addEventListener('pointerup',event => endDrag(event,false),eventOptions);
  for (const eventName of ['pointercancel','lostpointercapture']) board.addEventListener(eventName,event => endDrag(event,true),eventOptions);
  const resize = new view.ResizeObserver(() => drawWires(getState()));
  resize.observe(board);
  return {paint,destroy(){stopClock();abort.abort();resize.disconnect();}};
}

const columns = [
  {key:'timeS',label:['Thời gian từ lúc gạt','Time since switching'],unit:'s'},
  {key:'voltageV',label:['Điện áp tụ Uc','Capacitor voltage Uc'],unit:'V'},
  {key:'currentMa',label:['Dòng điện I','Current I'],unit:'mA'},
  {key:'energyMj',label:['Năng lượng tụ','Stored energy'],unit:'mJ'},
  {key:'supplyV',label:['Điện áp nguồn','Supply voltage'],unit:'V'},
  {key:'resistanceOhm',label:['Điện trở R','Resistance R'],unit:'Ω'},
  {key:'capacitanceUf',label:['Điện dung C','Capacitance C'],unit:'µF'},
  {key:'mode',label:['Pha (+1 nạp, −1 phóng)','Phase (+1 charge, −1 discharge)'],unit:''},
];

export const practice = {
  id:'capacitor',
  name:['Nạp và phóng tụ điện','Capacitor charging and discharging'],
  prompt:['Nối công tắc với tụ qua điện trở, cắm que đo và theo dõi điện áp khi gạt công tắc.',
    'Wire the switch to the capacitor through the resistor, connect the probe, and watch the voltage after throwing the switch.'],
  task:['Ghi Uc tại 0, τ, 2τ và 3τ khi nạp. Gạt sang Phóng, so sánh số đọc ngay lúc gạt với số đo trước đó, rồi lặp lại khi đổi R hoặc C.',
    'Record Uc at 0, τ, 2τ and 3τ while charging. Switch to Discharge, compare the immediate reading with the previous value, then repeat with a different R or C.'],
  limitations:['Mạch RC lí tưởng, vôn kế có trở kháng vô hạn, nguồn và công tắc lí tưởng. Vôn kế đọc đến 0,001 V. Dòng điện dương theo chiều nạp vào cực dương tụ.',
    'Ideal RC circuit with an infinite-impedance voltmeter and ideal source and switch. Voltage resolution is 0.001 V. Positive current means current entering the capacitor’s positive terminal.'],
  columns,initial,validate,apply,measure,preview:state=>({...model(state),probeValid:circuit(state.links).probeValid}),mount,
  validateReading(state,values) {
    const actual = measure(state);
    return Boolean(actual && isObject(values) && Object.keys(values).length === columns.length &&
      columns.every(({key}) => actual[key] === values[key]));
  },
};
