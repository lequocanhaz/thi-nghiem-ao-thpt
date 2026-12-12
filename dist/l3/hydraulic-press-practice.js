import {experiments} from '../experiments.js?v=59';

const experiment = experiments.find(({id}) => id === 'hydraulic_press');
const limitMm = 90;
const settings = {
  small: {scale:20, label:['Tiết diện pít-tông vào','Input piston area']},
  large: {scale:10, label:['Tiết diện pít-tông ra','Output piston area']},
  force: {scale:20, label:['Lực đặt của tay ép','Press handle force']}
};
for (const definition of experiment.params) {
  const setting = settings[definition.key];
  const {scale} = setting;
  Object.assign(setting, {unit:definition.unit,min:definition.min*scale,max:definition.max*scale,
    step:definition.step*scale,initial:definition.value*scale});
}

const messages = {
  invalid:['Thao tác không hợp lệ với bộ thủy lực.','This action is unavailable for the hydraulic apparatus.'],
  pistons:['Lắp cả hai pít-tông trước.','Fit both pistons first.'],
  fill:['Nạp dầu và xả khí khỏi mạch.','Fill the circuit with oil and bleed the air.'],
  valve:['Mở van thông giữa hai xi lanh.','Open the valve between the cylinders.'],
  gauge:['Lắp cảm biến lực và áp kế.','Fit the force sensor and pressure gauge.'],
  release:['Kéo tay ép về vạch 0 trước khi thay thiết lập.','Return the press handle to zero before changing the setup.'],
  move:['Ấn tay ép xuống, sau đó đọc đồng hồ.','Press the handle down, then read the instruments.'],
  read:['Có thể đọc lực và áp suất tại vị trí đang giữ.','Read force and pressure with the handle held here.'],
  logged:['Đã chốt số đo. Ghi số vào sổ tay.','Reading captured. Record it in the notebook.']
};
const flags = ['input','output','gauge','filled','open','sampled'];
const keys = [...flags,'small','large','force','stroke'];
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const round = (number, digits=3) => Number(number.toFixed(digits));
const validStroke = value => Number.isInteger(value) && value >= 0 && value <= limitMm;

function initial() {
  return {input:false,output:false,gauge:false,filled:false,open:false,sampled:false,
    small:settings.small.initial,large:settings.large.initial,force:settings.force.initial,stroke:0};
}

function gate(state) {
  if (!state.input || !state.output) return 'pistons';
  if (!state.filled) return 'fill';
  if (!state.open) return 'valve';
  return null;
}

function readGate(state) {
  return gate(state) || (!state.gauge ? 'gauge' : state.stroke === 0 ? 'move' : null);
}

function validSetting(key,value) {
  if (!Object.hasOwn(settings,key)) return false;
  const {min,max,step} = settings[key];
  return Number.isInteger(value) && value >= min && value <= max && (value - min) % step === 0;
}

function validate(state) {
  return plain(state) && Object.keys(state).length === keys.length && keys.every(key => Object.hasOwn(state,key)) &&
    flags.every(key => typeof state[key] === 'boolean') && Object.keys(settings).every(key => validSetting(key,state[key])) &&
    validStroke(state.stroke) && (!state.filled || (state.input && state.output)) &&
    (!state.stroke || gate(state) === null) && (!state.sampled || readGate(state) === null);
}

function apply(state,action) {
  const reject = key => ({message:messages[key]});
  if (!validate(state) || !plain(action)) return reject('invalid');
  const update = patch => ({state:{...state,...patch,sampled:false}});
  switch (action.type) {
    case 'input':
    case 'output':
    case 'valve':
    case 'fill':
    case 'setting':
      if (state.stroke) return reject('release');
      if (action.type === 'input' || action.type === 'output') {
        return update({[action.type]:!state[action.type],filled:false});
      }
      if (action.type === 'valve') return update({open:!state.open});
      if (action.type === 'fill') {
        return state.input && state.output ? update({filled:!state.filled}) : reject('pistons');
      }
      if (!validSetting(action.key,action.value)) return reject('invalid');
      return state[action.key] === action.value ? {state} : update({[action.key]:action.value});
    case 'gauge':
      return update({gauge:!state.gauge});
    case 'stroke': {
      const failure = gate(state);
      if (failure) return reject(failure);
      if (!validStroke(action.value)) return reject('invalid');
      return action.value === state.stroke ? {state} : update({stroke:action.value});
    }
    case 'read': {
      const failure = readGate(state);
      return failure ? reject(failure) : {state:{...state,sampled:true},message:messages.logged};
    }
    default:
      return reject('invalid');
  }
}

export function observeHydraulicPress(state) {
  const inputForceN = state.force/settings.force.scale;
  const smallAreaCm2 = state.small/settings.small.scale;
  const largeAreaCm2 = state.large/settings.large.scale;
  const ratio = largeAreaCm2/smallAreaCm2;
  return {
    inputForceN,outputForceN:round(inputForceN*ratio),pressureKPa:round(inputForceN/smallAreaCm2*10),
    smallAreaCm2,largeAreaCm2,ratio:round(ratio),inputStrokeMm:state.stroke,outputStrokeMm:round(state.stroke/ratio)
  };
}

function measure(state) {
  return validate(state) && state.sampled ? observeHydraulicPress(state) : null;
}

const tools = {
  input:['Pít-tông vào','Input piston'],output:['Pít-tông ra','Output piston'],
  fill:['Nạp dầu và xả khí','Fill and bleed'],drain:['Xả dầu','Drain oil'],
  valve:['Mở van','Open valve'],close:['Đóng van','Close valve'],gauge:['Cảm biến và áp kế','Sensor and gauge'],
  read:['Đọc đồng hồ','Read instruments'],release:['Đưa tay ép về 0','Return handle to zero']
};

function mount(host,{getState,dispatch,t}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const display = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const button = key => '<button type="button" data-press-action="' + key + '">' + t(tools[key]) + '</button>';
  const labels = Object.entries(settings).map(([key,{label,min,max,step,scale,unit}]) =>
    '<label>' + t(label) + ' (' + unit + ')<input data-press-setting="' + key + '" type="number" inputmode="decimal" min="' +
    min/scale + '" max="' + max/scale + '" step="' + step/scale + '"></label>').join('');
  const output = (key,label,unit) => '<div><dt>' + t(label) + '</dt><dd><output data-press-display="' + key + '">—</output> ' + unit + '</dd></div>';
  host.innerHTML = '<div class="press-bench">' +
    '<div class="press-tools">' + ['input','output','fill','valve','gauge'].map(button).join('') + '</div>' +
    '<div class="press-stage" data-press-stage>' +
      '<div class="press-cylinder press-input"><span class="press-bore"><span class="press-oil"></span></span>' +
        '<button class="press-handle" data-press-stroke type="button" role="slider" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="' +
        limitMm + '" aria-label="' + t(['Hành trình tay ép','Press handle travel']) + '"><span aria-hidden="true">↓</span></button>' +
        '<span class="press-name">' + t(tools.input) + '</span></div>' +
      '<div class="press-pipe" aria-hidden="true"><span></span></div>' +
      '<div class="press-cylinder press-output"><span class="press-bore"><span class="press-oil"></span></span>' +
        '<span class="press-load"></span><span class="press-name">' + t(tools.output) + '</span></div>' +
    '</div>' +
    '<div class="press-tools">' + button('release') + button('read') + '</div>' +
    '<dl class="press-instruments">' + output('inputStrokeMm',['Tay ép đi xuống','Input displacement'],'mm') +
      output('outputStrokeMm',['Pít-tông ra đi lên','Output displacement'],'mm') +
      output('pressureKPa',['Áp suất dư','Gauge pressure'],'kPa') +
      output('outputForceN',['Lực nâng','Lifting force'],'N') + '</dl>' +
    '<div class="press-settings">' + labels + '</div>' +
    '<p class="press-feedback" role="status"></p></div>';

  const find = selector => host.querySelector(selector);
  const stage = find('[data-press-stage]');
  const handle = find('[data-press-stroke]');
  const handleHome = handle.parentNode;
  const keys3D = host.ownerDocument.createElement('div');
  keys3D.className = 'press-spatial-keys';
  keys3D.hidden = true;
  stage.after(keys3D);
  function setSpatialMode(enabled) {
    (enabled ? keys3D : handleHome).append(handle);
    keys3D.hidden = !enabled;
  }
  const feedback = find('.press-feedback');
  const fill = find('[data-press-action=fill]');
  const valve = find('[data-press-action=valve]');
  const release = find('[data-press-action=release]');
  const fitted = ['input','output','gauge'].map(key => [key,find('[data-press-action='+key+']')]);
  const settingInputs = [...host.querySelectorAll('[data-press-setting]')];
  const readouts = [...host.querySelectorAll('[data-press-display]')];
  let drag = null;

  function paint() {
    const state = getState();
    const shown = drag?.value ?? state.stroke;
    const live = observeHydraulicPress({...state,stroke:shown});
    for (const key of ['input','output','filled','open','gauge']) stage.dataset[key] = String(state[key]);
    stage.style.setProperty('--press-small-width',(18+60*Math.sqrt(live.smallAreaCm2/live.largeAreaCm2))+'px');
    stage.style.setProperty('--press-input-travel',shown+'px');
    stage.style.setProperty('--press-output-travel',(shown*live.smallAreaCm2/live.largeAreaCm2)+'px');
    handle.hidden = !state.input;
    handle.setAttribute('aria-valuenow',String(shown));
    handle.setAttribute('aria-valuetext',display.format(shown)+' mm');
    fill.textContent = t(tools[state.filled ? 'drain' : 'fill']);
    valve.textContent = t(tools[state.open ? 'close' : 'valve']);
    valve.setAttribute('aria-pressed',String(state.open));
    release.disabled = state.stroke === 0;
    for (const [key,element] of fitted) element.setAttribute('aria-pressed',String(state[key]));
    for (const element of settingInputs) {
      const key = element.dataset.pressSetting;
      element.value = state[key]/settings[key].scale;
      element.disabled = state.stroke !== 0;
    }
    for (const element of readouts) {
      const key = element.dataset.pressDisplay;
      let available = state.input;
      if (key === 'outputStrokeMm') available = state.output;
      if (key === 'pressureKPa' || key === 'outputForceN') available = state.gauge && !gate(state);
      const value = shown === 0 && (key === 'pressureKPa' || key === 'outputForceN') ? 0 : live[key];
      element.value = available ? display.format(value) : '—';
    }
    const reason = state.sampled ? 'logged' : readGate(state) || 'read';
    if (feedback.dataset.condition !== reason) {
      feedback.dataset.condition = reason;
      feedback.textContent = t(messages[reason]);
    }
  }

  function adjust(value) {
    dispatch({type:'stroke',value:Math.min(limitMm,Math.max(0,value))});
  }
  host.addEventListener('click',event => {
    const key = event.target.closest('[data-press-action]')?.dataset.pressAction;
    if (key === 'release') adjust(0);
    else if (key) dispatch({type:key});
  },options);
  host.addEventListener('change',event => {
    const {pressSetting:key} = event.target.dataset;
    if (!Object.hasOwn(settings,key)) return;
    const text = event.target.value.trim();
    const scaled = Number(text)*settings[key].scale;
    const value = Math.round(scaled);
    if (!text || !Number.isFinite(scaled) || Math.abs(scaled-value)>1e-7 ||
        !dispatch({type:'setting',key,value})) paint();
  },options);
  handle.addEventListener('keydown',event => {
    const strokes = {ArrowDown:1, ArrowUp:-1, ArrowRight:1, ArrowLeft:-1, PageDown:10, PageUp:-10};
    if (!Object.hasOwn(strokes,event.key) && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    adjust(event.key === 'Home' ? 0 : event.key === 'End' ? limitMm : getState().stroke + strokes[event.key]);
  },options);
  handle.addEventListener('pointerdown',event => {
    if (keys3D.contains(handle) || drag || event.button !== 0) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    if (gate(getState())) {
      adjust(getState().stroke);
      return;
    }
    drag = {id:event.pointerId,y:event.clientY,stroke:getState().stroke};
    handle.setPointerCapture(event.pointerId);
  },options);
  handle.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    drag.value = Math.min(limitMm,Math.max(0,Math.round(drag.stroke+event.clientY-drag.y)));
    paint();
  },options);
  function end(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const value = drag.value;
    drag = null;
    if (commit && value !== undefined) adjust(value);
    paint();
  }
  handle.addEventListener('pointerup',event => end(event,true),options);
  handle.addEventListener('pointercancel',event => end(event,false),options);
  handle.addEventListener('lostpointercapture',event => end(event,false),options);
  paint();
  return {paint,setSpatialMode,destroy:() => abort.abort()};
}

const column = (key,vi,en,unit='') => ({key,label:[vi,en],unit});
const columns = [
  column('inputForceN','Lực tay ép','Input force','N'), column('outputForceN','Lực nâng','Output force','N'),
  column('pressureKPa','Áp suất dư','Gauge pressure','kPa'), column('smallAreaCm2','Tiết diện pít-tông vào','Input piston area','cm²'),
  column('largeAreaCm2','Tiết diện pít-tông ra','Output piston area','cm²'), column('ratio','Tỉ số lực','Force ratio'),
  column('inputStrokeMm','Hành trình vào','Input travel','mm'), column('outputStrokeMm','Hành trình ra','Output travel','mm')
];
export const practice = {
  id:'hydraulic_press',
  name:['Máy ép thủy lực','The hydraulic press'],
  prompt:['Lắp hai pít-tông, nạp dầu, mở van và gắn đồng hồ. Kéo tay ép xuống hoặc dùng phím mũi tên để nâng pít-tông bên kia.',
    'Fit both pistons, fill with oil, open the valve and attach the instruments. Drag the press handle down or use the arrow keys to raise the other piston.'],
  task:['Giữ lực tay ép và hành trình vào. Đổi tiết diện pít-tông ra để so sánh lực nâng và độ dịch chuyển. Kiểm tra thể tích dịch chuyển của hai pít-tông.',
    'Keep the input force and input travel fixed. Change the output piston area to compare lifting force and travel. Check the displaced volume on both pistons.'],
  limitations:['Dầu không nén được. Bỏ qua chênh cao, ma sát và quán tính. Tay ép giữ lực đặt tại mỗi vị trí. Hành trình vào chia 1 mm; số đọc lực, áp suất và hành trình ra làm tròn đến 0,001 đơn vị.',
    'The oil is incompressible. Height differences, friction and inertia are neglected. The press holds the set force at each position. Input travel has 1 mm divisions. Force, pressure and output travel are rounded to 0.001 unit.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected !== null && plain(row) && Object.keys(row).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(row,key) && row[key] === expected[key]);
  }
};
