import {evaluateDiscovery} from '../discovery-models.js?v=17';
import {gas} from '../physics.js?v=17';

const roomK = 300;
const atmosphereKPa = 80;
const pistonAreaM2 = .01;
const loadIncrementN = 50;
const maxLoad = 24;
const relaxation = Math.exp(-.65);
const stepMs = 160;
const tankLimitL = 20;
const allowedTemp = value => Number.isInteger(value) && value >= 200 && value <= 600 && value % 10 === 0;
const allowedCharge = value => Number.isInteger(value) && value >= 5 && value <= 30;
const allowedLoad = value => Number.isInteger(value) && value >= 0 && value <= maxLoad;
const allowedGasTemp = value => Number.isInteger(value) && value >= 200000 && value <= 600000;
const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const target = state => (state.jacketK ?? roomK) * 1000;
const thermalChange = state => state.temperatureMK !== target(state);
const quantize = (number, digits) => Number(number.toFixed(digits)) || 0;

const copy = {
  invalid: ['Thao tác chưa phù hợp với thiết lập của bàn đo.', 'This action does not fit the current setup.'],
  fitPiston: ['Lắp pít-tông vào xi lanh.', 'Fit the piston in the cylinder.'],
  charge: ['Chọn lượng khí và nạp vào xi lanh.', 'Select a gas charge and fill the cylinder.'],
  thermostat: ['Đặt nhiệt độ áo điều nhiệt rồi cho áo tiếp xúc xi lanh.', 'Set the jacket temperature and put the jacket in contact with the cylinder.'],
  locked: ['Pít-tông đang bị khóa. Mở chốt để nó dịch chuyển và giữ áp suất không đổi.', 'The piston is locked. Release it so it can move and maintain constant pressure.'],
  thermometer: ['Lắp nhiệt kế để đọc nhiệt độ khí.', 'Fit the thermometer to read the gas temperature.'],
  settling: ['Khí chưa cân bằng nhiệt với áo điều nhiệt. Chờ số chỉ ổn định.', 'The gas has not reached thermal equilibrium with the jacket. Wait for the reading to settle.'],
  ready: ['Đã cân bằng nhiệt. Đọc nhiệt kế và vạch chia trên xi lanh.', 'Thermal equilibrium reached. Read the thermometer and cylinder scale.'],
  sampled: ['Đã đọc T và V. Ghi số đo vào sổ tay.', 'T and V have been read. Record the reading in the notebook.'],
  wrongDrop: ['Đặt quả tải vào đúng đĩa trên pít-tông.', 'Put the load on the piston tray.'],
  wrongPlacement: ['Đưa pít-tông vào xi lanh, nhiệt kế vào cổng đo hoặc quả tải vào đĩa tải.', 'Place the piston in the cylinder, the thermometer in its port, or the weight on the load tray.'],
  limit: ['Tải đã đến giới hạn hoặc không đủ để bớt.', 'The tray is at its load limit or has insufficient load to remove.'],
};

function initial() {
  return {piston:false, thermometer:false, charge:null, load:0, latch:null, jacketK:null, temperatureMK:roomK*1000, sampled:false};
}

function blockingCondition(state) {
  if (!state.piston) return 'fitPiston';
  if (state.charge === null) return 'charge';
  if (!state.thermometer) return 'thermometer';
  if (state.latch) return 'locked';
  if (state.jacketK === null) return 'thermostat';
  if (thermalChange(state)) return 'settling';
  return null;
}

function validate(state) {
  if (!isRecord(state) || Object.keys(state).length !== 8) return false;
  if (typeof state.piston !== 'boolean' || typeof state.thermometer !== 'boolean' || typeof state.sampled !== 'boolean') return false;
  if (state.charge !== null && (!state.piston || !allowedCharge(state.charge))) return false;
  if (!allowedGasTemp(state.temperatureMK) || !allowedLoad(state.load) || (!state.piston && state.load !== 0)) return false;
  if (state.jacketK !== null && (!allowedTemp(state.jacketK) || state.charge === null)) return false;
  if (state.charge === null && state.temperatureMK !== roomK*1000) return false;
  const latch = state.latch;
  return (latch === null || (state.charge !== null && isRecord(latch) && Object.keys(latch).length === 2 &&
    allowedGasTemp(latch.temperatureMK) && allowedLoad(latch.load))) && (!state.sampled || blockingCondition(state) === null);
}

const pressureForLoad = load => atmosphereKPa + load * loadIncrementN / pistonAreaM2 / 1000;

export function evaluateIsobaricPractice(state) {
  if (!validate(state) || !state.piston || state.charge === null) return null;
  const amountMol = state.charge / 100;
  const temperatureK = state.temperatureMK / 1000;
  const heldPressureKPa = pressureForLoad(state.load);
  const physical = evaluateDiscovery('isobaric', {temp:temperatureK, pressure:heldPressureKPa, n:amountMol});
  const latch = state.latch;
  const volumeL = latch ? evaluateDiscovery('isobaric', {
    temp:latch.temperatureMK / 1000, pressure:pressureForLoad(latch.load), n:amountMol,
  }).volume : physical.volume;
  const pressureKPa = latch ? gas(amountMol, temperatureK, volumeL).p : heldPressureKPa;
  return {temperatureK, volumeL, pressureKPa, amountMol, loadN:state.load*loadIncrementN, expansionWorkJ:latch ? null : physical.work};
}

function apply(state, action) {
  const reject = key => ({message:copy[key]});
  if (!validate(state) || !isRecord(action)) return reject('invalid');
  const update = patch => ({state:{...state,...patch,sampled:false}});
  switch (action.type) {
    case 'piston':
      return state.piston
        ? update({piston:false,charge:null,load:0,latch:null,jacketK:null,temperatureMK:roomK*1000})
        : update({piston:true});
    case 'thermometer':
      return update({thermometer:!state.thermometer});
    case 'charge':
      if (!state.piston) return reject('fitPiston');
      if (!allowedCharge(action.charge)) return reject('invalid');
      if (state.latch) return reject('locked');
      return update({charge:action.charge,jacketK:null,temperatureMK:roomK*1000});
    case 'load': {
      if (!state.piston) return reject('fitPiston');
      if (![1,2,4,-1,-2,-4].includes(action.step)) return reject('invalid');
      const load = state.load + action.step;
      return allowedLoad(load) ? update({load}) : reject('limit');
    }
    case 'latch':
      if (!state.piston) return reject('fitPiston');
      if (state.charge === null) return reject('charge');
      return update({latch:state.latch ? null : {temperatureMK:state.temperatureMK,load:state.load}});
    case 'jacket':
      if (state.charge === null) return reject(state.piston ? 'charge' : 'fitPiston');
      if (!allowedTemp(action.temperature)) return reject('invalid');
      return action.temperature === state.jacketK ? {state} : update({jacketK:action.temperature});
    case 'disconnect':
      return state.jacketK === null ? {state} : update({jacketK:null});
    case 'advance': {
      if (!thermalChange(state)) return reject('invalid');
      const goal = target(state);
      const delta = Math.round((state.temperatureMK-goal)*relaxation);
      return update({temperatureMK:goal + (Math.abs(delta) <= 50 ? 0 : delta)});
    }
    case 'sample': {
      const current = blockingCondition(state);
      return current ? reject(current) : {state:{...state,sampled:true},message:copy.sampled};
    }
    case 'wrong-drop':
      return reject('wrongPlacement');
    default:
      return reject('invalid');
  }
}

function measure(state) {
  if (!state?.sampled) return null;
  const reading = evaluateIsobaricPractice(state);
  if (!reading) return null;
  const {temperatureK,volumeL,pressureKPa,amountMol,loadN,expansionWorkJ} = reading;
  const volume = quantize(volumeL,2);
  return {temperatureK,volumeL:volume,pressureKPa,ratioLPerK:quantize(volume/temperatureK,6),
    expansionWorkJ:quantize(expansionWorkJ,2),amountMol,loadN};
}

const column = (key, vi, en, unit) => ({key,label:[vi,en],unit});
const columns = [
  column('temperatureK','Nhiệt độ tuyệt đối T','Absolute temperature T','K'),
  column('volumeL','Thể tích V','Volume V','L'),
  column('pressureKPa','Áp suất p','Pressure p','kPa'),
  column('ratioLPerK','Tỉ số V/T','Ratio V/T','L/K'),
  column('expansionWorkJ','Công so với 300 K','Work from 300 K','J'),
  column('amountMol','Lượng khí n','Amount of gas n','mol'),
  column('loadN','Tải trên pít-tông','Piston load','N'),
];

function mount(host, {getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const {ownerDocument:doc} = host;
  const view = doc.defaultView;
  const controller = new view.AbortController();
  const options = {signal:controller.signal};
  const fmt = digits => new Intl.NumberFormat(t(['vi-VN','en-US']), {minimumFractionDigits:digits,maximumFractionDigits:digits});
  const one = fmt(1), two = fmt(2);
  const action = (name,label) => '<button type="button" data-isobaric-action="'+name+'">'+t(label)+'</button>';
  const choice = (count, first, step, format) => Array.from({length:count},(_,i) => {
    const value = first+i*step;
    return '<option value="'+value+'">'+format(value)+'</option>';
  }).join('');
  const scale = [20,15,10,5,0].map(value => '<span>'+value+'</span>').join('');
  const loadButtons = [1,2,4].map(weight => '<button type="button" class="isobaric-weight" data-isobaric-weight="'+weight+'">'+(weight*loadIncrementN)+' N</button>').join('');
  host.innerHTML = '<div class="isobaric-bench">'+
    '<div class="isobaric-panel">'+
      '<dl class="isobaric-instruments">'+
        '<div><dt>'+t(['Nhiệt kế','Thermometer'])+'</dt><dd><span data-isobaric-display="temperature">—</span> K</dd></div>'+
        '<div><dt>'+t(['Thể tích trên thước','Volume on scale'])+'</dt><dd><span data-isobaric-display="volume">—</span> L</dd></div>'+
        '<div><dt>'+t(['Áp suất khí','Gas pressure'])+'</dt><dd><span data-isobaric-display="pressure">—</span> kPa</dd></div>'+
      '</dl>'+
      '<div class="isobaric-machine">'+
        '<div class="isobaric-cross-section" aria-hidden="true"><div class="isobaric-tube">'+
        '<div class="isobaric-cloud"></div><div class="isobaric-plate"></div></div>'+
        '<div class="isobaric-ruler"><b>L</b>'+scale+'</div><div class="isobaric-floor"></div></div>'+
        '<button type="button" class="isobaric-tray" data-isobaric-drop aria-label="'+t(['Đĩa tải, bấm để đặt tải đã chọn','Load tray, press to add the selected load'])+'">'+
          '<span>'+t(['Đĩa tải','Load tray'])+'</span><strong data-isobaric-load></strong>'+
        '</button>'+
      '</div>'+
      '<div class="isobaric-jacket" data-isobaric-jacket></div>'+
    '</div>'+
    '<div class="isobaric-tools">'+
      '<div class="isobaric-row">'+action('piston',['Lắp pít-tông','Fit piston'])+
        action('thermometer',['Lắp nhiệt kế','Fit thermometer'])+action('latch',['Khóa chốt','Lock piston'])+'</div>'+
      '<div class="isobaric-row"><label>'+t(['Lượng khí (mol)','Gas charge (mol)'])+'<select data-isobaric-charge>'+
        choice(26,5,1,value=>two.format(value/100))+'</select></label>'+action('charge',['Nạp khí','Charge cylinder'])+'</div>'+
      '<div class="isobaric-row"><span>'+t(['Quả tải','Weights'])+'</span>'+loadButtons+action('remove',['Bớt tải','Remove weight'])+'</div>'+
      '<div class="isobaric-row"><label>'+t(['Nhiệt độ áo điều nhiệt (K)','Jacket temperature (K)'])+'<select data-isobaric-setpoint>'+
        choice(41,200,10,String)+'</select></label>'+action('jacket',['Áp áo điều nhiệt','Attach jacket'])+
        action('disconnect',['Tháo áo','Remove jacket'])+'</div>'+
      '<div class="isobaric-row">'+action('sample',['Đọc T và V','Read T and V'])+'</div>'+
    '</div><p class="isobaric-feedback" role="status"></p>'+
    '<div class="isobaric-drag-label" aria-hidden="true" hidden></div></div>';

  const find = selector => host.querySelector(selector);
  const panel = find('.isobaric-panel');
  const tray = find('[data-isobaric-drop]');
  const load = find('[data-isobaric-load]');
  const jacket = find('[data-isobaric-jacket]');
  const feedback = find('.isobaric-feedback');
  const dragLabel = find('.isobaric-drag-label');
  const charge = find('[data-isobaric-charge]');
  const setpoint = find('[data-isobaric-setpoint]');
  const displayed = new Map(['temperature','volume','pressure'].map(key => [key,find('[data-isobaric-display="'+key+'"]')]));
  const buttons = new Map(Array.from(host.querySelectorAll('[data-isobaric-action]'),button => [button.dataset.isobaricAction,button]));
  const weightButtons = [...host.querySelectorAll('[data-isobaric-weight]')];

  charge.value = String(getState().charge ?? 10);
  setpoint.value = String(getState().jacketK ?? 300);
  let timer = 0;
  let selectedWeight = 1;
  let drag = null;
  let suppressClick = null;

  function showStatus(key) {
    if (feedback.dataset.isobaricState === key) return;
    feedback.dataset.isobaricState = key;
    feedback.textContent = t(copy[key]);
  }

  function paint(state) {
    const observation = evaluateIsobaricPractice(state);
    const height = ((observation?.volumeL ?? 0)/tankLimitL)*100;
    panel.style.setProperty('--isobaric-volume',height+'%');
    panel.dataset.piston = String(state.piston);
    panel.dataset.charged = String(observation !== null);
    panel.dataset.latch = String(state.latch !== null);
    panel.dataset.heating = state.jacketK === null ? 'dry'
      : state.temperatureMK < target(state) ? 'heating'
      : state.temperatureMK > target(state) ? 'cooling' : 'stable';
    load.textContent = (state.load*loadIncrementN)+' N';
    jacket.textContent = state.jacketK === null ? t(['Áo điều nhiệt rời','Thermal jacket detached'])
      : t(['Áo điều nhiệt','Thermal jacket'])+' · '+state.jacketK+' K';
    displayed.get('volume').textContent = observation ? two.format(observation.volumeL) : '—';
    displayed.get('temperature').textContent = observation && state.thermometer ? one.format(observation.temperatureK) : '—';
    displayed.get('pressure').textContent = observation ? one.format(observation.pressureKPa) : '—';
    buttons.get('piston').textContent = state.piston ? t(['Tháo pít-tông','Remove piston']) : t(['Lắp pít-tông','Fit piston']);
    buttons.get('thermometer').textContent = state.thermometer ? t(['Tháo nhiệt kế','Remove thermometer']) : t(['Lắp nhiệt kế','Fit thermometer']);
    buttons.get('latch').textContent = state.latch ? t(['Mở chốt','Release piston']) : t(['Khóa chốt','Lock piston']);
    buttons.get('piston').setAttribute('aria-pressed',String(state.piston));
    buttons.get('thermometer').setAttribute('aria-pressed',String(state.thermometer));
    buttons.get('latch').setAttribute('aria-pressed',String(state.latch !== null));
    for (const button of weightButtons) button.setAttribute('aria-pressed',String(Number(button.dataset.isobaricWeight) === selectedWeight));
    showStatus(state.sampled ? 'sampled' : blockingCondition(state) ?? 'ready');
    if (!thermalChange(state)) {
      if (timer) labTime.clearTimeout(timer);
      timer = 0;
      return;
    }
    if (timer) return;
    timer = labTime.setTimeout(() => {
      timer = 0;
      if (thermalChange(getState())) dispatch({type:'advance'});
    }, stepMs);
  }

  function selectWeight(button) {
    selectedWeight = Number(button.dataset.isobaricWeight);
    paint(getState());
  }

  host.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button === suppressClick && event.detail !== 0) {
      suppressClick = null;
      return;
    }
    const type = button.dataset.isobaricAction;
    if (button === tray) dispatch({type:'load',step:selectedWeight});
    else if (type === 'remove') dispatch({type:'load',step:-selectedWeight});
    else if (type === 'charge') dispatch({type,charge:Number(charge.value)});
    else if (type === 'jacket') dispatch({type,temperature:Number(setpoint.value)});
    else if (type) dispatch({type});
    else if (button.dataset.isobaricWeight) selectWeight(button);
  },options);

  host.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-isobaric-weight]');
    if (!button || drag || event.button !== 0) return;
    suppressClick = null;
    drag = {button,pointerId:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    button.setPointerCapture(event.pointerId);
  },options);

  host.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return;
    drag.moved = true;
    dragLabel.hidden = false;
    dragLabel.textContent = drag.button.textContent;
    dragLabel.style.left = event.clientX+12+'px';
    dragLabel.style.top = event.clientY+12+'px';
  },options);

  function finishDrag(event, cancelled = false) {
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    const current = drag;
    drag = null;
    if (current.button.hasPointerCapture(current.pointerId)) current.button.releasePointerCapture(current.pointerId);
    if (!current.moved) return;
    dragLabel.hidden = true;
    suppressClick = current.button;
    if (cancelled) return;
    const hit = doc.elementFromPoint(event.clientX,event.clientY);
    if (!tray.contains(hit)) {
      showStatus('wrongDrop');
      return;
    }
    selectWeight(current.button);
    dispatch({type:'load',step:selectedWeight});
  }

  host.addEventListener('pointerup',finishDrag,options);
  host.addEventListener('pointercancel',event => finishDrag(event,true),options);
  host.addEventListener('lostpointercapture',event => finishDrag(event,true),options);
  view.addEventListener('blur',() => finishDrag(null,true),options);
  paint(getState());
  return {paint,
    getCharge:()=>Number(charge.value),
    getSetpoint:()=>Number(setpoint.value),
    getWeight:()=>selectedWeight,
    destroy() { labTime.clearTimeout(timer); finishDrag(null,true); controller.abort(); }};
}

export const practice = {
  id:'isobaric',
  name:['Quá trình đẳng áp','Constant-pressure process'],
  prompt:['Lắp pít-tông và nhiệt kế, nạp khí, đặt tải rồi thay nhiệt độ áo điều nhiệt. Chờ hệ cân bằng để đọc nhiệt độ và thể tích.',
    'Fit the piston and thermometer, charge the cylinder, add a load, then change the thermal jacket setting. Let the system settle before reading temperature and volume.'],
  task:['Giữ nguyên tải và lượng khí. Đo T và V ở ít nhất năm nhiệt độ rồi vẽ V theo T. Đổi tải, đo lại và so sánh độ dốc.',
    'Keep the load and gas charge fixed. Read T and V at five or more temperatures and plot V against T. Then change the load and compare the slopes.'],
  limitations:['Khí lí tưởng, pít-tông không ma sát, tiết diện 0,010 m², khí quyển 80 kPa. Pít-tông tự do đạt cân bằng cơ học tức thời. Nhiệt kế chia 0,1 K, thước thể tích đọc đến 0,01 L. Công tính từ trạng thái 300 K ở cùng tải, thời gian trao đổi nhiệt được tăng tốc.',
    'Ideal gas with a frictionless 0.010 m² piston and 80 kPa atmosphere. The free piston reaches mechanical equilibrium instantly. Thermometer resolution is 0.1 K and the cylinder scale reads to 0.01 L. Work uses the 300 K state at the same load. Thermal relaxation is accelerated.'],
  columns, initial, validate, apply, measure, mount,
  validateReading(state,values) {
    const expected = measure(state);
    return expected !== null && isRecord(values) && Object.keys(values).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(values,key) && values[key] === expected[key]);
  },
};
