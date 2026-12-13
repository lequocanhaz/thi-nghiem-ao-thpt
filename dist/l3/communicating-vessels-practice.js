import {experiments} from '../experiments.js?v=59';

const experiment = experiments.find(({id}) => id === 'communicating');
const definitions = Object.fromEntries(experiment.params.map(def => [def.key,def]));
const heightScale = 500;
const gravity = 9.81;
const levelDelayMs = 800;
const flags = ['fitted','leftFilled','rightFilled','open','settled','ruler','sampled'];
const keys = [...flags,'leftHeight','rightHeight','density1','density2','zeroCm'];
const settings = {
  leftHeight:{definition:definitions.height,scale:heightScale,copy:['Mức rót trái','Left fill height']},
  rightHeight:{definition:definitions.height,scale:heightScale,copy:['Mức rót phải','Right fill height']},
  density1:{definition:definitions.density1,scale:1,copy:['Khối lượng riêng trái','Left density']},
  density2:{definition:definitions.density2,scale:1,copy:['Khối lượng riêng phải','Right density']}
};
const captions = {
  fit:['Đặt bình chữ U','Install U-tube'],
  left:['Rót chất lỏng trái','Pour left liquid'],
  right:['Rót chất lỏng phải','Pour right liquid'],
  valve:['Mở van cân bằng','Open connecting valve'],
  reset:['Đặt lại bình','Reset vessel'],
  ruler:['Lắp thước mốc chung','Fit the common ruler'],
  read:['Đọc hai cột','Read both columns']
};
const messages = {
  invalid:['Thao tác không hợp lệ với bình thông nhau.','This action is unavailable for the communicating vessels.'],
  fit:['Đặt bình chữ U trước.','Install the U-tube first.'],
  fill:['Rót chất lỏng vào cả hai ngăn.','Fill both arms.'],
  valve:['Mở van cân bằng giữa hai ngăn.','Open the connecting valve to equalize pressure.'],
  wait:['Đang cân bằng, chờ hai cột ngừng dịch chuyển.','The columns are moving to equilibrium. Wait for them to settle.'],
  ruler:['Lắp thước mốc chung vào giá.','Fit the common ruler to the stand.'],
  zero:['Đưa vạch 0 của thước về ngang đoạn nối ở đáy.','Bring the ruler zero to the level of the bottom connector.'],
  ready:['Hai cột đã cân bằng. Đọc chiều cao từ vạch 0 chung.','Both columns are balanced. Read their heights from the common zero.'],
  saved:['Đã chốt số đo. Ghi kết quả vào sổ tay.','Reading captured. Record it in the notebook.'],
  reset:['Đặt lại bình trước khi đổi lượng chất lỏng hoặc khối lượng riêng.','Reset the vessel before changing the fill amount or density.']
};
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const round = (value,digits) => Number(value.toFixed(digits));
const validZero = value => Number.isInteger(value) && value >= -10 && value <= 10;

function initial() {
  return {fitted:false,leftFilled:false,rightFilled:false,open:false,settled:false,ruler:false,sampled:false,
    leftHeight:300,rightHeight:150,density1:definitions.density1.value,density2:definitions.density2.value,zeroCm:8};
}

function vesselGate(state) {
  if (!state.fitted) return 'fit';
  if (!state.leftFilled || !state.rightFilled) return 'fill';
  return null;
}

function measureGate(state) {
  return vesselGate(state) || (!state.open ? 'valve' : !state.settled ? 'wait' :
    !state.ruler ? 'ruler' : state.zeroCm !== 0 ? 'zero' : null);
}

function validSetting(key,value) {
  if (!Object.hasOwn(settings,key)) return false;
  const {scale,definition:{min,max,step}} = settings[key];
  return Number.isInteger(value) && value >= min*scale && value <= max*scale && (value-min*scale)%(step*scale) === 0;
}

function validate(state) {
  return plain(state) && Object.keys(state).length === keys.length && keys.every(key => Object.hasOwn(state,key)) &&
    flags.every(key => typeof state[key] === 'boolean') &&
    Object.keys(settings).every(key => validSetting(key,state[key])) && validZero(state.zeroCm) &&
    (!(state.leftFilled || state.rightFilled || state.ruler) || state.fitted) &&
    (!state.open || vesselGate(state) === null) && (!state.settled || state.open) &&
    (!state.sampled || measureGate(state) === null);
}

function apply(state,action) {
  const fail = key => ({message:messages[key]});
  if (!validate(state) || !plain(action)) return fail('invalid');
  const change = patch => ({state:{...state,...patch,sampled:false}});
  switch (action.type) {
    case 'fit':
      return state.fitted ? {state} : change({fitted:true});
    case 'reset':
      return change({leftFilled:false,rightFilled:false,open:false,settled:false,ruler:false,zeroCm:8});
    case 'left':
    case 'right':
      if (state.open) return fail('reset');
      if (!state.fitted) return fail('fit');
      return change({[action.type + 'Filled']:true});
    case 'setting':
      if (state.open) return fail('reset');
      if (!validSetting(action.key,action.value)) return fail('invalid');
      if (state[action.key] === action.value) return {state};
      return change({[action.key]:action.value,
        ...(action.key === 'leftHeight' || action.key === 'density1' ? {leftFilled:false} : {rightFilled:false})});
    case 'valve': {
      const reason = vesselGate(state);
      if (reason) return fail(reason);
      return state.open ? {state} : change({open:true});
    }
    case 'settle':
      return state.open && !state.settled ? change({settled:true}) : fail('invalid');
    case 'ruler':
      return state.fitted ? change({ruler:!state.ruler,zeroCm:8}) : fail('fit');
    case 'zero':
      if (!state.ruler) return fail('ruler');
      if (!validZero(action.value)) return fail('invalid');
      return state.zeroCm === action.value ? {state} : change({zeroCm:action.value});
    case 'read': {
      const reason = measureGate(state);
      return reason ? fail(reason) : {state:{...state,sampled:true},message:messages.saved};
    }
    default:
      return fail('invalid');
  }
}

export function predictedHeights(state) {
  const left = state.leftHeight/heightScale;
  const right = state.rightHeight/heightScale;
  if (!state.open) return [state.leftFilled ? left : 0,state.rightFilled ? right : 0];
  const totalHeight = left+right;
  const sumDensity = state.density1+state.density2;
  return [totalHeight*state.density2/sumDensity,totalHeight*state.density1/sumDensity];
}

function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const [left,right] = predictedHeights(state);
  const pressure = round(state.density1*gravity*left/1000,4);
  return {densityLeftKgM3:state.density1,densityRightKgM3:state.density2,leftHeightM:round(left,4),rightHeightM:round(right,4),
    gaugeLeftKPa:pressure,gaugeRightKPa:pressure,
    ratio:round(right/left,5)};
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const button = key => '<button type="button" data-vessels-action="' + key + '">' + t(captions[key]) + '</button>';
  const textInputs = Object.entries(settings).map(([key,{copy,definition:{min,max,step,unit}}]) =>
    '<label>' + t(copy) + ' (' + unit + ')<input type="number" inputmode="decimal" data-vessels-setting="' + key +
    '" min="' + min + '" max="' + max + '" step="' + step + '"></label>').join('');
  const arm = (key,pair) =>
    '<div class="vessels-arm vessels-' + key + '"><span class="vessels-tube"><span class="vessels-liquid"></span></span>' +
      '<span class="vessels-label">' + t(pair) + '</span></div>';
  host.innerHTML = '<div class="vessels-bench"><div class="vessels-tools">' +
    ['fit','left','right','valve','reset','ruler'].map(button).join('') + '</div>' +
    '<div data-vessels-stage class="vessels-stage">' +
      arm('left',['Cột trái','Left column']) + arm('right',['Cột phải','Right column']) +
      '<span class="vessels-crossbar" aria-hidden="true"><span></span></span>' +
      '<span class="vessels-datum" aria-hidden="true"></span>' +
      '<button class="vessels-ruler" data-vessels-ruler type="button" role="slider" aria-orientation="vertical" aria-valuemin="-10" aria-valuemax="10" aria-label="' +
      t(['Vị trí vạch 0 của thước','Position of the ruler zero']) + '"><span aria-hidden="true">0 ↕</span></button></div>' +
    '<div class="vessels-read"><span>' + t(['Lệch vạch 0','Zero offset']) + ' <output data-vessels-offset>—</output></span>' +
    button('read') + '</div><div class="vessels-settings">' + textInputs + '</div>' +
    '<p class="vessels-feedback" role="status"></p></div>';

  const find = selector => host.querySelector(selector);
  const stage = find('[data-vessels-stage]');
  const ruler = find('[data-vessels-ruler]');
  const keys3D = host.ownerDocument.createElement('div');
  keys3D.className = 'vessels-spatial-keys';
  keys3D.hidden = true;
  stage.after(keys3D);
  function setSpatialMode(enabled) {
    (enabled ? keys3D : stage).append(ruler);
    keys3D.hidden = !enabled;
  }
  const offset = find('[data-vessels-offset]');
  const feedback = find('.vessels-feedback');
  const valve = find('[data-vessels-action=valve]');
  const fit = find('[data-vessels-action=fit]');
  const rulerButton = find('[data-vessels-action=ruler]');
  const left = find('[data-vessels-action=left]');
  const right = find('[data-vessels-action=right]');
  const inputElements = [...host.querySelectorAll('[data-vessels-setting]')];
  let timer = null;
  let drag = null;

  function paint() {
    const state = getState();
    const [leftHeight,rightHeight] = predictedHeights(state);
    const visibleRange = Math.max(.05,(state.leftHeight + state.rightHeight)/heightScale);
    stage.dataset.fitted = String(state.fitted);
    stage.dataset.open = String(state.open);
    stage.style.setProperty('--vessels-left',Math.round(156*leftHeight/visibleRange)+'px');
    stage.style.setProperty('--vessels-right',Math.round(156*rightHeight/visibleRange)+'px');
    const startingLeft = state.leftHeight/heightScale;
    stage.style.setProperty('--vessels-membrane',50+(startingLeft-leftHeight)/visibleRange*40+'%');
    const mark = drag?.value ?? state.zeroCm;
    stage.style.setProperty('--vessels-marker',mark*4+'px');
    const markText = format.format(mark)+' cm';
    offset.value = state.ruler ? markText : '—';
    ruler.hidden = !state.ruler;
    ruler.setAttribute('aria-valuenow',String(mark));
    ruler.setAttribute('aria-valuetext',markText);
    for (const [button,pressed] of [[fit,state.fitted],[valve,state.open],[rulerButton,state.ruler],[left,state.leftFilled],[right,state.rightFilled]]) {
      button.setAttribute('aria-pressed',String(pressed));
    }
    for (const input of inputElements) {
      const key = input.dataset.vesselsSetting;
      input.value = state[key]/settings[key].scale;
      input.disabled = state.open;
    }
    const reason = state.sampled ? 'saved' : measureGate(state) || 'ready';
    if (feedback.dataset.condition !== reason) {
      feedback.dataset.condition = reason;
      feedback.textContent = t(messages[reason]);
    }
    if (state.open && !state.settled && timer === null) {
      timer = labTime.setTimeout(() => {
        timer = null;
        dispatch({type:'settle'});
      },levelDelayMs);
    } else if ((!state.open || state.settled) && timer !== null) {
      labTime.clearTimeout(timer);
      timer = null;
    }
  }

  const setZero = value => dispatch({type:'zero',value:Math.min(10,Math.max(-10,value))});
  host.addEventListener('click',event => {
    const type = event.target.closest('[data-vessels-action]')?.dataset.vesselsAction;
    if (type) dispatch({type});
  },options);
  host.addEventListener('change',event => {
    const key = event.target.dataset.vesselsSetting;
    if (!Object.hasOwn(settings,key)) return;
    const input = event.target.value.trim();
    const scaled = Number(input)*settings[key].scale;
    const value = Math.round(scaled);
    if (!input || !Number.isFinite(scaled) || Math.abs(scaled-value)>1e-7 ||
        !dispatch({type:'setting',key,value})) paint();
  },options);
  ruler.addEventListener('keydown',event => {
    const step = {ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-5,PageUp:5}[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    setZero(event.key === 'Home' ? -10 : event.key === 'End' ? 10 : getState().zeroCm+step);
  },options);
  ruler.addEventListener('pointerdown',event => {
    if (keys3D.contains(ruler) || drag || event.button !== 0) return;
    event.preventDefault();
    ruler.focus({preventScroll:true});
    drag = {id:event.pointerId,start:event.clientY,zero:getState().zeroCm};
    ruler.setPointerCapture(event.pointerId);
  },options);
  ruler.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    drag.value = Math.min(10,Math.max(-10,Math.round(drag.zero-(event.clientY-drag.start)/4)));
    paint();
  },options);
  function end(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const value = drag.value;
    drag = null;
    if (commit && value !== undefined) setZero(value);
    paint();
  }
  ruler.addEventListener('pointerup',event => end(event,true),options);
  ruler.addEventListener('pointercancel',event => end(event,false),options);
  ruler.addEventListener('lostpointercapture',event => end(event,false),options);
  paint();
  return {paint,setSpatialMode,destroy() { abort.abort(); labTime.clearTimeout(timer); }};
}

const column = (key,vi,en,unit='') => ({key,label:[vi,en],unit});
const columns = [
  column('densityRightKgM3','Khối lượng riêng phải','Right density','kg/m³'),
  column('rightHeightM','Chiều cao phải','Right height','m'),
  column('densityLeftKgM3','Khối lượng riêng trái','Left density','kg/m³'),
  column('leftHeightM','Chiều cao trái','Left height','m'),
  column('gaugeLeftKPa','Áp suất dư bên trái','Left gauge pressure','kPa'),
  column('gaugeRightKPa','Áp suất dư bên phải','Right gauge pressure','kPa'),column('ratio','Tỉ số h₂/h₁','Height ratio h₂/h₁')
];
export const practice = {
  id:'communicating',
  name:['Bình thông nhau với hai chất lỏng','Two liquids in communicating vessels'],
  prompt:['Đặt bình chữ U, rót vào hai ngăn, rồi mở van để cân bằng áp suất. Lắp thước và kéo vạch 0 đến ngang ống nối trước khi đọc.',
    'Install the U-tube, fill both arms, and open the valve to balance the pressure. Mount the ruler and align its zero with the bottom connector before reading.'],
  task:['Giữ cùng lượng rót, đổi khối lượng riêng một bên và đo lại. So sánh chiều cao, áp suất tại đáy và tổng chiều cao qua các lượt.',
    'Keep the same fill amounts, change the density on one side and measure again. Compare the heights, bottom pressures and total height across trials.'],
  limitations:['Hai nhánh có tiết diện bằng nhau, hai mặt thoáng cùng chịu áp suất khí quyển. Màng ngăn lí tưởng trượt trong ống ngang, cho truyền áp suất và giữ hai chất lỏng tách nhau. Hình tự đổi tỉ lệ theo tổng lượng rót. Số đọc chiều cao đến 0,0001 m.',
    'Both arms have equal area and both surfaces are open to atmospheric pressure. An ideal horizontal sliding separator transmits pressure and keeps the liquids apart. The drawing scales to the total fill. Heights are read to 0.0001 m.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected !== null && plain(row) && Object.keys(row).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(row,key) && row[key] === expected[key]);
  }
};
