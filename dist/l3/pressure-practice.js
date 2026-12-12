import {evaluateDiscovery} from '../discovery-models.js?v=17';

const messages = {
  invalid: ['Thao tác không hợp lệ với bộ đo áp suất.', 'This action is unavailable for the pressure apparatus.'],
  vessel: ['Đặt bể vào giá đỡ.', 'Fit the tank in its holder.'],
  fill: ['Đổ chất lỏng vào bể trước khi đo.', 'Fill the tank before measuring.'],
  probe: ['Gắn đầu dò vào cần đo.', 'Fit the probe to the measuring rail.'],
  zero: ['Đưa đầu dò đến đúng mặt thoáng (0 m) rồi đặt mốc áp suất dư.', 'Bring the probe to the surface (0 m), then zero the gauge pressure.'],
  dry: ['Đầu dò đang ở trên mặt thoáng. Hạ xuống mặt thoáng hoặc trong chất lỏng.', 'The probe is above the surface. Lower it to or below the surface.'],
  read: ['Đọc đồng thời độ sâu, áp suất dư và áp suất tuyệt đối.', 'Read depth, gauge pressure and absolute pressure together.'],
  saved: ['Đã đọc áp kế. Ghi số đo vào sổ tay.', 'Pressure read. Record the reading in the notebook.'],
};
const keys = ['vessel','probe','filled','depthTicks','density','surfaceTenths','tared','sampled'];
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const densityAllowed = density => integer(density,700,1300) && density % 20 === 0;
const rounded = value => Number(value.toFixed(2));

function initial() {
  return {vessel:false,probe:false,filled:false,depthTicks:-10,density:1000,surfaceTenths:1013,tared:false,sampled:false};
}

function setupIssue(state) {
  if (!state.vessel) return 'vessel';
  if (!state.filled) return 'fill';
  if (!state.probe) return 'probe';
  return null;
}

function sampleIssue(state) {
  return setupIssue(state) || (!state.tared ? 'zero' : state.depthTicks < 0 ? 'dry' : null);
}

function validate(state) {
  return plain(state) && Object.keys(state).length === keys.length && keys.every(key => Object.hasOwn(state,key)) &&
    ['vessel','probe','filled','tared','sampled'].every(key => typeof state[key] === 'boolean') &&
    (state.vessel || !state.filled) && (state.probe || state.depthTicks === -10) &&
    integer(state.depthTicks,-10,50) && densityAllowed(state.density) &&
    integer(state.surfaceTenths,800,1200) && (state.surfaceTenths === 1013 || state.surfaceTenths % 10 === 0) &&
    (!state.tared || setupIssue(state) === null) && (!state.sampled || sampleIssue(state) === null);
}

function apply(state, action) {
  const reject = reason => ({message:messages[reason]});
  if (!validate(state) || !plain(action)) return reject('invalid');
  const changed = changes => ({state:{...state,...changes,sampled:false}});
  switch (action.type) {
    case 'vessel':
      return changed({vessel:!state.vessel,filled:false,tared:false});
    case 'probe':
      return changed({probe:!state.probe,depthTicks:-10,tared:false});
    case 'fill':
      if (!state.vessel) return reject('vessel');
      return changed({filled:!state.filled,tared:false});
    case 'depthTicks':
      if (!state.probe) return reject('probe');
      if (!integer(action.value,-10,50)) return reject('invalid');
      return action.value === state.depthTicks ? {state} : changed({depthTicks:action.value});
    case 'density':
      if (!densityAllowed(action.value)) return reject('invalid');
      return action.value === state.density ? {state} : changed({density:action.value,filled:false,tared:false});
    case 'surfaceTenths':
      if (!integer(action.value,800,1200) || (action.value !== 1013 && action.value % 10 !== 0)) return reject('invalid');
      return action.value === state.surfaceTenths ? {state} : changed({surfaceTenths:action.value,tared:false});
    case 'zero': {
      const issue = setupIssue(state);
      if (issue) return reject(issue);
      if (state.depthTicks !== 0) return reject('zero');
      return changed({tared:true});
    }
    case 'read': {
      const issue = sampleIssue(state);
      return issue ? reject(issue) : {state:{...state,sampled:true},message:messages.saved};
    }
    default:
      return reject('invalid');
  }
}

function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const depthM = state.depthTicks / 10;
  const surfaceKPa = state.surfaceTenths / 10;
  const {pressure,gauge} = evaluateDiscovery('pressure',{depth:depthM,density:state.density,surface:surfaceKPa});
  return {depthM,gaugeKPa:rounded(gauge),pressureKPa:rounded(pressure),densityKgM3:state.density,surfaceKPa};
}

const depthPosition = ticks => (ticks + 10) / 60 * 100;
const values = (min,max,step) => Array.from({length:(max-min)/step+1},(_,i) => min + i*step);
const tools = {
  vessel:['Bể chất lỏng','Liquid tank'],probe:['Đầu dò áp suất','Pressure probe'],
  fill:['Rót chất lỏng','Fill the tank'],drain:['Xả bể','Drain the tank'],
  zero:['Đặt mốc áp suất dư','Zero the gauge'],read:['Đọc áp kế','Read manometer']
};

function mount(host,{getState,dispatch,t}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const print = new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:1,maximumFractionDigits:1});
  const button = key => '<button type="button" data-pressure-action="' + key + '">' + t(tools[key]) + '</button>';
  const setting = (key,label,list,scale=1) => '<label>' + t(label) + '<select data-pressure-setting="' + key + '">' +
    list.map(value => '<option value="' + value + '">' + (scale === 1 ? value : print.format(value / scale)) + '</option>').join('') + '</select></label>';
  host.innerHTML = '<div class="pressure-bench"><div class="pressure-tools">' + button('vessel') + button('probe') + button('fill') +
    '</div><div class="pressure-stage" data-pressure-stage><div class="pressure-tank"><div class="pressure-liquid"></div></div>' +
    '<div class="pressure-rail" data-pressure-rail><div class="pressure-ticks" aria-hidden="true">' +
    values(-10,50,10).map(tick => '<span style="top:' + depthPosition(tick) + '%">' +
      (tick < 0 ? '−' : '') + Math.abs(tick / 10) + ' m</span>').join('') +
    '</div><button type="button" data-pressure-probe role="slider" aria-orientation="vertical" aria-valuemin="-1" aria-valuemax="5" aria-label="' +
    t(['Độ sâu đầu dò','Probe depth']) + '"><span aria-hidden="true">↕</span></button></div></div>' +
    '<div class="pressure-tools"><div class="pressure-depth"><button type="button" data-pressure-step="-1">' +
    t(['Nâng đầu dò','Raise probe']) + '</button><output data-pressure-depth></output><button type="button" data-pressure-step="1">' +
    t(['Hạ đầu dò','Lower probe']) + '</button></div></div><div class="pressure-tools">' +
    setting('density',['Khối lượng riêng (kg/m³)','Density (kg/m³)'],values(700,1300,20)) +
    setting('surfaceTenths',['Áp suất mặt thoáng (kPa)','Surface pressure (kPa)'],
      [...values(800,1200,10),1013].sort((a,b) => a-b),10) + '</div><div class="pressure-tools">' +
    button('zero') + button('read') + '</div><p role="status" class="pressure-feedback"></p></div>';
  const find = selector => host.querySelector(selector);
  const stage = find('[data-pressure-stage]');
  const rail = find('[data-pressure-rail]');
  const probe = find('[data-pressure-probe]');
  const keys3D = host.ownerDocument.createElement('div');
  keys3D.className = 'pressure-spatial-keys';
  keys3D.hidden = true;
  stage.after(keys3D);
  function setSpatialMode(enabled) {
    (enabled ? keys3D : rail).append(probe);
    keys3D.hidden = !enabled;
  }
  const depth = find('[data-pressure-depth]');
  const settings = [...host.querySelectorAll('[data-pressure-setting]')];
  const steps = [...host.querySelectorAll('[data-pressure-step]')];
  const feedback = find('.pressure-feedback');
  const fill = find('[data-pressure-action=fill]');
  const mounted = ['vessel','probe'].map(key => [key,find('[data-pressure-action=' + key + ']')]);
  let drag = null;
  function paint() {
    const state = getState();
    const ticks = drag?.ticks ?? state.depthTicks;
    const number = print.format(ticks / 10) + ' m';
    stage.dataset.vessel = String(state.vessel);
    stage.dataset.filled = String(state.filled);
    probe.hidden = !state.probe;
    probe.style.top = depthPosition(ticks) + '%';
    probe.setAttribute('aria-valuenow',String(ticks / 10));
    probe.setAttribute('aria-valuetext',number);
    depth.value = state.probe ? number : '—';
    fill.textContent = t(tools[state.filled ? 'drain' : 'fill']);
    for (const [key,element] of mounted) element.setAttribute('aria-pressed',String(state[key]));
    for (const element of settings) element.value = state[element.dataset.pressureSetting];
    for (const element of steps) {
      element.disabled = !state.probe || (Number(element.dataset.pressureStep) < 0 ? ticks === -10 : ticks === 50);
    }
    const message = state.sampled ? 'saved' : sampleIssue(state) || 'read';
    if (feedback.dataset.condition !== message) {
      feedback.dataset.condition = message;
      feedback.textContent = t(messages[message]);
    }
  }

  function adjust(ticks) {
    if (getState().probe) dispatch({type:'depthTicks',value:Math.min(50,Math.max(-10,ticks))});
  }
  host.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.pressureAction) dispatch({type:button.dataset.pressureAction});
    else if (button.dataset.pressureStep) adjust(getState().depthTicks + Number(button.dataset.pressureStep));
  },options);
  host.addEventListener('change',event => {
    const type = event.target.dataset.pressureSetting;
    if (type) dispatch({type,value:Number(event.target.value)});
  },options);
  probe.addEventListener('keydown',event => {
    const delta = {ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1,PageUp:-10,PageDown:10}[event.key];
    if (!delta && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const ticks = event.key === 'Home' ? -10 : event.key === 'End' ? 50 : getState().depthTicks + delta;
    adjust(ticks);
  },options);
  probe.addEventListener('pointerdown',event => {
    if (keys3D.contains(probe) || drag || event.button !== 0) return;
    event.preventDefault();
    probe.focus({preventScroll:true});
    const box = probe.getBoundingClientRect();
    drag = {id:event.pointerId,offset:event.clientY - box.top - box.height/2};
    probe.setPointerCapture(event.pointerId);
  },options);
  probe.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    const box = rail.getBoundingClientRect();
    drag.ticks = Math.min(50,Math.max(-10,Math.round((event.clientY - drag.offset - box.top) / box.height * 60 - 10)));
    paint();
  },options);
  function end(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const ticks = drag.ticks;
    drag = null;
    if (commit && ticks !== undefined) adjust(ticks);
    paint();
  }
  probe.addEventListener('pointerup',event => end(event,true),options);
  probe.addEventListener('pointercancel',event => end(event,false),options);
  probe.addEventListener('lostpointercapture',event => end(event,false),options);
  paint();
  return {paint,setSpatialMode,destroy:() => abort.abort()};
}

const col = (key,vi,en,unit) => ({key,label:[vi,en],unit});
export const practice = {
  id:'pressure',
  name:['Áp suất theo độ sâu','Pressure with depth'],
  prompt:['Lắp bể và đầu dò. Rót chất lỏng, đặt mốc trên mặt thoáng rồi hạ đầu dò để đo áp suất.',
    'Fit the tank and the probe. Fill the tank, zero the probe at the surface, then lower it to measure pressure.'],
  task:['Đo tại ba độ sâu với cùng chất lỏng. Đổi chất lỏng và lặp lại để so sánh độ dốc của đồ thị áp suất dư theo độ sâu.',
    'Measure at three depths with the same liquid. Change liquid and repeat to compare the slopes of gauge pressure versus depth.'],
  limitations:['Chất lỏng đồng nhất, đứng yên. Độ chia độ sâu 0,1 m và áp kế 0,01 kPa. Mốc áp suất dư đặt tại mặt thoáng.',
    'The liquid is uniform and at rest. Depth resolution is 0.1 m and the manometer resolves 0.01 kPa. Zero gauge pressure at the surface.'],
  columns:[
    col('depthM','Độ sâu','Depth','m'),col('gaugeKPa','Áp suất dư','Gauge pressure','kPa'),
    col('pressureKPa','Áp suất tuyệt đối','Absolute pressure','kPa'),col('densityKgM3','Khối lượng riêng','Density','kg/m³'),
    col('surfaceKPa','Áp suất mặt thoáng','Surface pressure','kPa')
  ],
  initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected !== null && plain(row) && Object.keys(row).length === this.columns.length &&
      this.columns.every(({key}) => Object.hasOwn(row,key) && row[key] === expected[key]);
  }
};
