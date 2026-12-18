import {experiments} from '../experiments.js?v=59';

const experiment = experiments.find(({id}) => id === 'torricelli');
const gravity = 9.81;
const cupLimit = 55;
const sampleSeconds = 1;
const halfCupWidthM = .2;
const nozzleHeightM = .5;
const scaleByKey = {height:200,area:100};
const parameters = Object.fromEntries(experiment.params.map(p => {
  const scale = scaleByKey[p.key];
  return [p.key,{...p,scale,min:p.min*scale,max:p.max*scale,step:p.step*scale,value:p.value*scale}];
}));
const captions = {
  nozzle:['Lắp đầu phun','Fit the nozzle'],
  fill:['Nạp nước vào bình','Fill the reservoir'],
  drain:['Xả bình','Drain the reservoir'],
  open:['Mở van','Open the valve'],
  close:['Đóng van','Close the valve'],
  cup:['Đặt cốc lên ray','Place the cup on the rail'],
  collect:['Hứng nước trong 1 s','Collect water for 1 s']
};
const messages = {
  invalid:['Thao tác không hợp lệ với bình phun.','This action is unavailable for the jet apparatus.'],
  nozzle:['Lắp đầu phun trước.','Fit the nozzle first.'],
  fill:['Nạp nước để tạo cột áp.','Fill the reservoir to establish a water head.'],
  valve:['Mở van để tạo tia nước.','Open the valve to start the jet.'],
  cup:['Đặt cốc đo lên ray.','Place the measuring cup on the rail.'],
  missed:['Dịch cốc đến nơi tia đi qua miệng cốc.','Move the cup to where the jet crosses its opening.'],
  rail:['Đặt cốc lên ray có vạch chia để chỉnh vị trí hứng.','Place the cup on the graduated rail to adjust its position.'],
  ready:['Tia đã nằm trong miệng cốc. Bắt đầu hứng.','The stream crosses the cup opening. Begin collecting.'],
  flowing:['Đang hứng nước…','Collecting water…'],
  complete:['Đã hứng đủ 1 s. Ghi số đo vào sổ tay.','The 1 s collection is complete. Record the readings.']
};
const flags = ['nozzle','filled','open','cup','collecting','sampled'];
const keys = [...flags,'height','area','position'];
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const round = (value,digits) => Number(value.toFixed(digits));
const validPosition = value => Number.isInteger(value) && value >= 0 && value <= cupLimit;
const speed = state => Math.sqrt(2*gravity*state.height/parameters.height.scale);
const reach = state => speed(state)*Math.sqrt(2*nozzleHeightM/gravity);
const valveReady = state => state.nozzle && state.filled && state.open;

export function observeTorricelli(state) {
  const headM=state.height/parameters.height.scale;
  const nozzleAreaCm2=state.area/parameters.area.scale;
  const speedMS=speed(state);
  return {headM,nozzleAreaCm2,speedMS,reachM:reach(state),flowLS:nozzleAreaCm2/10*speedMS,
    active:valveReady(state),halfCupWidthM,cupMaxM:cupLimit/10};
}

function initial() {
  return {nozzle:false,filled:false,open:false,cup:false,collecting:false,sampled:false,
    height:parameters.height.value,area:parameters.area.value,position:40};
}

function gate(state) {
  if (!state.nozzle) return 'nozzle';
  if (!state.filled) return 'fill';
  if (!state.open) return 'valve';
  if (!state.cup) return 'cup';
  if (Math.abs(state.position/10-reach(state)) > halfCupWidthM) return 'missed';
  return null;
}

function validParameter(key,value) {
  if (!Object.hasOwn(parameters,key)) return false;
  const {min,max,step} = parameters[key];
  return Number.isInteger(value) && value >= min && value <= max && (value-min)%step === 0;
}

function validate(state) {
  return plain(state) && Object.keys(state).length === keys.length && keys.every(key => Object.hasOwn(state,key)) &&
    flags.every(key => typeof state[key] === 'boolean') && (!state.open || (state.nozzle && state.filled)) &&
    validPosition(state.position) && validParameter('height',state.height) && validParameter('area',state.area) &&
    !(state.collecting && state.sampled) && (!(state.collecting || state.sampled) || gate(state) === null);
}

function apply(state,action) {
  const reject = key => ({message:messages[key]});
  if (!validate(state) || !plain(action)) return reject('invalid');
  const change = patch => ({state:{...state,...patch,collecting:false,sampled:false}});
  switch (action.type) {
    case 'nozzle':
      return change({nozzle:!state.nozzle,open:false});
    case 'fill':
      return change({filled:!state.filled,open:false});
    case 'valve':
      if (!state.nozzle) return reject('nozzle');
      if (!state.filled) return reject('fill');
      return change({open:!state.open});
    case 'cup':
      return change({cup:!state.cup});
    case 'position':
      if (!state.cup) return reject('cup');
      if (!validPosition(action.value)) return reject('invalid');
      return state.position === action.value ? {state} : change({position:action.value});
    case 'setting':
      if (!validParameter(action.key,action.value)) return reject('invalid');
      return state[action.key] === action.value ? {state} : change({[action.key]:action.value});
    case 'collect': {
      const reason = gate(state);
      if (reason) return reject(reason);
      return state.collecting ? {state} : {state:{...state,collecting:true,sampled:false},message:messages.flowing};
    }
    case 'finish':
      return state.collecting ? {state:{...state,collecting:false,sampled:true},message:messages.complete} : reject('invalid');
    case 'wrong-drop':
      return reject('rail');
    default:
      return reject('invalid');
  }
}

function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const {headM,nozzleAreaCm2,speedMS,flowLS}=observeTorricelli(state);
  return {headM,speedMS:round(speedMS,4),flowLS:round(flowLS,6),nozzleAreaCm2,
    collectedMl:round(flowLS*sampleSeconds*1000,3),pressureHeadKPa:round(gravity*headM,3),cupPositionM:state.position/10};
}

const viewWidth = 540;
const startX = 116;
const travelX = 400;
const nozzleY = 120;
const platformY = 203;
const getX = distanceM => startX + distanceM/(cupLimit/10)*travelX;

function draw(canvas,state,position) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Keep a logical 540×245 drawing surface while rendering a sharper backing
  // store on high-density and 4K displays. The CSS size remains responsive.
  const dpr = canvas.__jetDpr || 1;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle = '#233e53';
  ctx.fillRect(24,30,74,146);
  if (state.filled) {
    const waterY = nozzleY-state.height/parameters.height.max*80;
    ctx.fillStyle = '#209fae';
    ctx.fillRect(26,waterY,70,174-waterY);
    ctx.strokeStyle = '#9be0eb';
    ctx.beginPath();
    ctx.moveTo(26,waterY);
    ctx.lineTo(96,waterY);
    ctx.stroke();
  }
  ctx.strokeStyle = '#9ab3c5';
  ctx.lineWidth = 2;
  ctx.strokeRect(24,30,74,146);
  if (state.nozzle) {
    ctx.fillStyle = '#d6b66f';
    ctx.fillRect(97,nozzleY-5,19,10);
  }
  ctx.strokeStyle = '#8fb1c6';
  ctx.beginPath();
  ctx.moveTo(startX,platformY+25);
  ctx.lineTo(viewWidth-12,platformY+25);
  ctx.stroke();

  if (valveReady(state)) {
    const impact = reach(state);
    ctx.beginPath();
    for (let step=0;step<=32;step++) {
      const fraction = step/32;
      const x = getX(impact*fraction);
      const y = nozzleY+(platformY-nozzleY)*fraction*fraction;
      if (step === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.strokeStyle = '#7ce2f1';
    ctx.lineWidth = 2+Math.sqrt(state.area/parameters.area.max)*5;
    ctx.stroke();
  }
  if (state.cup) {
    const centre = getX(position/10);
    const halfWidth = getX(halfCupWidthM)-startX;
    ctx.fillStyle = '#82ccdc';
    if (state.sampled || state.collecting) ctx.fillRect(centre-halfWidth,platformY+9,halfWidth*2,11);
    ctx.strokeStyle = '#cbe0ef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centre-halfWidth,platformY);
    ctx.lineTo(centre-halfWidth,platformY+20);
    ctx.lineTo(centre+halfWidth,platformY+20);
    ctx.lineTo(centre+halfWidth,platformY);
    ctx.stroke();
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const button = (type,label=type) => '<button type="button" data-jet-action="' + type + '">' + t(captions[label]) + '</button>';
  const parameter = (key,copy) => {
    const {min,max,step,unit,scale} = parameters[key];
    return '<label>' + t(copy) + ' (' + unit + ')<input type="number" inputmode="decimal" data-jet-setting="' + key + '" min="' +
      min/scale + '" max="' + max/scale + '" step="' + step/scale + '"></label>';
  };
  host.innerHTML = '<div class="jet-bench"><div class="jet-tools">' + button('nozzle') + button('fill') + button('valve','open') + button('cup') +
    '</div><div class="jet-stage" data-jet-stage><canvas width="540" height="245" aria-hidden="true"></canvas>' +
    '<button type="button" data-jet-handle role="slider" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="5.5" aria-label="' +
    t(['Vị trí cốc hứng','Measuring cup position']) + '"><span aria-hidden="true">↔</span></button></div>' +
    '<p class="jet-position">' + t(['Cốc cách đầu phun','Cup distance from nozzle']) + ' <output data-jet-distance>—</output></p>' +
    '<div class="jet-tools">' + button('collect') + '</div><div class="jet-settings">' +
    parameter('height',['Cột nước trên lỗ','Water head above nozzle']) +
    parameter('area',['Tiết diện lỗ','Nozzle area']) + '</div><p class="jet-feedback" role="status"></p><p class="sr-only" data-jet-description></p></div>';
  const find = selector => host.querySelector(selector);
  const canvas = find('canvas');
  const handle = find('[data-jet-handle]');
  const shell = find('[data-jet-stage]');
  const distance = find('[data-jet-distance]');
  const feedback = find('.jet-feedback');
  const description = find('[data-jet-description]');
  const fillButton = find('[data-jet-action=fill]');
  const valveButton = find('[data-jet-action=valve]');
  const tools = ['nozzle','cup'].map(key => [key,find('[data-jet-action='+key+']')]);
  const settings = [...host.querySelectorAll('[data-jet-setting]')];
  let drag = null;
  let timer = null;
  let frame = 0;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(3,Math.max(1,labTime.devicePixelRatio || globalThis.devicePixelRatio || 1));
    const cssWidth = rect.width || viewWidth;
    const scale = dpr * cssWidth / viewWidth;
    const width = Math.max(1,Math.round(cssWidth * dpr));
    const height = Math.max(1,Math.round(cssWidth * 245 / viewWidth * dpr));
    if (canvas.width !== width || canvas.height !== height || canvas.__jetDpr !== scale) {
      canvas.width = width;
      canvas.height = height;
      canvas.__jetDpr = scale;
      paint();
    }
  }

  function paint() {
    const state = getState();
    const position = drag?.value ?? state.position;
    draw(canvas,state,position);
    handle.hidden = !state.cup;
    handle.style.left = getX(position/10)/viewWidth*100+'%';
    handle.setAttribute('aria-valuenow',String(position/10));
    handle.setAttribute('aria-valuetext',format.format(position/10)+' m');
    distance.value = state.cup ? format.format(position/10)+' m' : '—';
    fillButton.textContent = t(captions[state.filled ? 'drain' : 'fill']);
    valveButton.textContent = t(captions[state.open ? 'close' : 'open']);
    valveButton.setAttribute('aria-pressed',String(state.open));
    for (const [key,element] of tools) element.setAttribute('aria-pressed',String(state[key]));
    for (const input of settings) {
      const key = input.dataset.jetSetting;
      input.value = state[key]/parameters[key].scale;
    }
    const reason = state.sampled ? 'complete' : state.collecting ? 'flowing' : gate(state) || 'ready';
    if (feedback.dataset.condition !== reason) {
      feedback.dataset.condition = reason;
      feedback.textContent = t(messages[reason]);
    }
    const observed = observeTorricelli(state);
    description.textContent = t([
      `Mô hình 3D gồm bình chứa, đầu phun, van, ray chia mét và cốc hứng. Cột nước ${format.format(observed.headM)} m, vận tốc tia ${format.format(observed.speedMS)} m/s, tầm bay ${format.format(observed.reachM)} m. ${state.cup ? `Cốc ở ${format.format(state.position/10)} m.` : 'Cốc chưa đặt lên ray.'}`,
      `The 3D apparatus has a reservoir, nozzle, valve, graduated rail and measuring cup. Water head ${format.format(observed.headM)} m, jet speed ${format.format(observed.speedMS)} m/s, range ${format.format(observed.reachM)} m. ${state.cup ? `Cup at ${format.format(state.position/10)} m.` : 'The cup is not on the rail.'}`
    ]);
    if (state.collecting && timer === null) {
      timer = labTime.setTimeout(() => {
        timer = null;
        dispatch({type:'finish'});
      },sampleSeconds*1000);
    } else if (!state.collecting && timer !== null) {
      labTime.clearTimeout(timer);
      timer = null;
    }
  }

  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (frame) return;
    frame = labTime.requestAnimationFrame ? labTime.requestAnimationFrame(() => { frame = 0; resizeCanvas(); }) : 0;
  }) : null;
  observer?.observe(shell);

  function adjust(value) {
    dispatch({type:'position',value:Math.min(cupLimit,Math.max(0,value))});
  }
  host.addEventListener('click',event => {
    const type = event.target.closest('[data-jet-action]')?.dataset.jetAction;
    if (type) dispatch({type});
  },options);
  host.addEventListener('change',event => {
    const {jetSetting:key} = event.target.dataset;
    if (!Object.hasOwn(parameters,key)) return;
    const input = event.target.value.trim();
    const scaled = Number(input)*parameters[key].scale;
    const value = Math.round(scaled);
    if (!input || !Number.isFinite(scaled) || Math.abs(scaled-value)>1e-7 ||
        !dispatch({type:'setting',key,value})) paint();
  },options);
  handle.addEventListener('keydown',event => {
    const step = {ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-5,PageUp:5}[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    adjust(event.key === 'Home' ? 0 : event.key === 'End' ? cupLimit : getState().position+step);
  },options);
  handle.addEventListener('pointerdown',event => {
    if (drag || event.button !== 0 || !shell.contains(handle)) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    const width = shell.getBoundingClientRect().width;
    drag = {id:event.pointerId,start:event.clientX,position:getState().position,pixelsPerTick:width*travelX/viewWidth/cupLimit};
    handle.setPointerCapture(event.pointerId);
  },options);
  handle.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    drag.value = Math.min(cupLimit,Math.max(0,Math.round(drag.position+(event.clientX-drag.start)/drag.pixelsPerTick)));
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
  resizeCanvas();
  return {paint,destroy() { abort.abort(); observer?.disconnect(); if (frame && labTime.cancelAnimationFrame) labTime.cancelAnimationFrame(frame); labTime.clearTimeout(timer); }};
}

const column = (key,vi,en,unit) => ({key,label:[vi,en],unit});
const columns = [
  column('headM','Cột nước','Water head','m'),column('speedMS','Vận tốc tia','Jet speed','m/s'),
  column('flowLS','Lưu lượng','Flow rate','L/s'),column('nozzleAreaCm2','Tiết diện lỗ','Nozzle area','cm²'),
  column('collectedMl','Thể tích hứng trong 1 s','Volume collected in 1 s','mL'),
  column('pressureHeadKPa','Cột áp tương đương','Equivalent pressure head','kPa'),
  column('cupPositionM','Vị trí cốc','Cup position','m')
];
export const practice = {
  id:'torricelli',
  name:['Tia nước từ lỗ nhỏ','Water flowing from a small opening'],
  prompt:['Lắp đầu phun và cốc, nạp nước và mở van. Dịch cốc trên ray để hứng được tia nước, rồi đo trong 1 giây.',
    'Fit the nozzle and cup, fill the tank and open the valve. Slide the cup onto the jet and collect for one second.'],
  task:['Giữ cột nước, đổi đầu phun và so sánh lưu lượng với vận tốc. Sau đó giữ đầu phun và đổi cột nước. Dịch cốc để hứng lại sau mỗi lần chỉnh.',
    'Keep the head fixed, change nozzle area and compare flow and speed. Then keep the nozzle and vary the head. Realign the cup after each change.'],
  limitations:['Bình rộng giữ mực nước không đổi. Bỏ qua độ nhớt và cản không khí. Miệng cốc ở thấp hơn lỗ 0,5 m và rộng 0,4 m. Vận tốc được làm tròn đến 0,0001 m/s.',
    'The wide tank holds a constant water level. Viscosity and air drag are neglected. The 0.4 m cup opening is 0.5 m below the nozzle. Speed is rounded to 0.0001 m/s.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected !== null && plain(row) && Object.keys(row).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(row,key) && row[key] === expected[key]);
  }
};
