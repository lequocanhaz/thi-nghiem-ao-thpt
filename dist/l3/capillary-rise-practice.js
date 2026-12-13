import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {experiments} from '../experiments.js?v=59';

const id = 'capillary_rise';
const settlementMs = 850;
const rangeSteps = [1,4,17];
const maximumTicks = 50;
const zeroLimit = 10;
const initialZero = 8;
const scales = {radius:100,angle:1,tension:5000};
const controls = {
  fit:['Lắp ống mao quản','Fit the capillary tube'],
  remove:['Tháo ống','Remove the tube'],
  fill:['Rót chất lỏng','Pour the liquid'],
  drain:['Xả bình','Drain reservoir'],
  dip:['Nhúng đầu ống','Dip the tube'],
  withdraw:['Nhấc ống','Lift the tube'],
  ruler:['Lắp thước đứng','Fit the vertical ruler'],
  detach:['Tháo thước','Remove the ruler'],
  read:['Đọc mặt khum','Read the meniscus'],
  radius:['Bán kính trong','Inner radius'],
  angle:['Góc tiếp xúc của thành ống','Tube contact angle'],
  tension:['Sức căng bề mặt','Surface tension'],
  range:['Tầm thước','Scale range'],
  zero:['Vạch 0 của thước','Ruler zero'],
  cursor:['Con trỏ ngắm mặt khum','Meniscus sighting cursor']
};
const words = {
  invalid:['Thao tác chưa phù hợp với bàn đo.','This operation is unavailable at the bench.'],
  fit:['Lắp ống mao quản vào giá.','Fit a capillary tube to the stand.'],
  fill:['Rót chất lỏng vào bình trước khi nhúng.','Fill the reservoir before dipping the tube.'],
  dip:['Nhúng đầu ống xuống dưới mặt thoáng.','Dip the tube tip below the free surface.'],
  withdraw:['Nhấc ống lên trước khi đổi ống, vật liệu hoặc chất lỏng.','Lift the tube before changing the tube, material or liquid.'],
  wait:['Chờ mặt khum dừng ở vị trí cân bằng.','Wait for the meniscus to reach equilibrium.'],
  ruler:['Lắp thước đứng để đọc vị trí mặt khum.','Fit the vertical ruler before reading the meniscus.'],
  range:['Mặt khum nằm ngoài tầm thước. Chọn tầm lớn hơn.','The meniscus is outside the scale. Choose a larger range.'],
  zero:['Đưa vạch 0 ngang mặt thoáng bên ngoài ống.','Align the ruler zero with the reservoir surface.'],
  cursor:['Dịch con trỏ đến giữa mặt khum trong ống.','Move the cursor to the center of the meniscus in the tube.'],
  ready:['Con trỏ và vạch 0 đã đúng vị trí. Đọc mặt khum.','The cursor and zero are aligned. Read the meniscus.'],
  sampled:['Có thể ghi độ dâng hoặc độ hạ có dấu vào sổ tay.','The signed rise or depression is ready to record.']
};
const parameters = Object.fromEntries(experiments.find(experiment=>experiment.id === id).params.map(definition=>{
  const scale = scales[definition.key];
  const ticks = value => Math.round(value*scale);
  return [definition.key,{scale,min:ticks(definition.min),max:ticks(definition.max),value:ticks(definition.value),
    step:ticks(definition.step),unit:definition.unit}];
}));
const flags = ['tube','filled','ruler','sampled'];
const keys = [...flags,...Object.keys(parameters),'phase','range','zero','cursor'];
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const integerIn = (value,min,max) => Number.isInteger(value) && value>=min && value<=max;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const round = (value,digits) => Number(value.toFixed(digits)) || 0;
const stepMm = state => rangeSteps[state.range];

function initial() {
  return {tube:false,filled:false,ruler:false,sampled:false,phase:'dry',range:0,zero:initialZero,cursor:0,
    ...Object.fromEntries(Object.entries(parameters).map(([key,spec])=>[key,spec.value]))};
}
function validSetting(key,value) {
  if (!Object.hasOwn(parameters,key)) return false;
  const {min,max,step} = parameters[key];
  return integerIn(value,min,max) && (value-min)%step === 0;
}
function model(state) {
  return evaluateAtlas(id,{radius:state.radius/scales.radius,angle:state.angle,tension:state.tension/scales.tension});
}
export function capillaryRiseGeometry(state) {
  const result = model(state);
  return {heightTicks:result.height/stepMm(state),cosine:result.cosine,stepMm:stepMm(state),
    zeroLimit,maximumTicks};
}
function wetIssue(state) {
  if (!state.tube) return 'fit';
  if (!state.filled) return 'fill';
  return null;
}
function measureIssue(state) {
  const issue = wetIssue(state);
  if (issue) return issue;
  if (state.phase === 'dry') return 'dip';
  if (state.phase === 'settling') return 'wait';
  if (!state.ruler) return 'ruler';
  const expectedTicks = model(state).height/stepMm(state);
  if (Math.abs(expectedTicks)>maximumTicks) return 'range';
  if (state.zero !== 0) return 'zero';
  return Math.abs(state.cursor-expectedTicks)>.6 ? 'cursor' : null;
}
function validate(state) {
  return plain(state) && Object.keys(state).length===keys.length && keys.every(key=>Object.hasOwn(state,key)) &&
    flags.every(key=>typeof state[key]==='boolean') && ['dry','settling','settled'].includes(state.phase) &&
    integerIn(state.range,0,rangeSteps.length-1) && integerIn(state.zero,-zeroLimit,zeroLimit) &&
    integerIn(state.cursor,-maximumTicks,maximumTicks) &&
    Object.keys(parameters).every(key=>validSetting(key,state[key])) &&
    (state.phase==='dry' || wetIssue(state)===null) && (!state.sampled || measureIssue(state)===null);
}
function apply(state,action) {
  const fail = reason => ({message:words[reason]});
  if (!validate(state) || !plain(action)) return fail('invalid');
  const change = patch => ({state:{...state,...patch,sampled:false}});
  switch (action.type) {
    case 'fit':
      return change({tube:!state.tube,phase:'dry'});
    case 'fill':
      if (state.phase!=='dry') return fail('withdraw');
      return change({filled:!state.filled});
    case 'dip': {
      if (state.phase!=='dry') return change({phase:'dry'});
      const issue = wetIssue(state);
      return issue ? fail(issue) : change({phase:'settling'});
    }
    case 'settle':
      return state.phase==='settling' ? change({phase:'settled'}) : fail('invalid');
    case 'ruler':
      return change({ruler:!state.ruler,zero:initialZero,cursor:0});
    case 'range':
      if (!integerIn(action.value,0,rangeSteps.length-1)) return fail('invalid');
      return action.value===state.range ? {state} : change({range:action.value,zero:initialZero,cursor:0});
    case 'setting':
      if (!validSetting(action.key,action.value)) return fail('invalid');
      if (state[action.key]===action.value) return {state};
      if (state.phase!=='dry') return fail('withdraw');
      return change({[action.key]:action.value,...(action.key==='tension' ? {filled:false} : {})});
    case 'zero':
    case 'cursor': {
      if (!state.ruler) return fail('ruler');
      const limit = action.type==='zero' ? zeroLimit : maximumTicks;
      if (!integerIn(action.value,-limit,limit)) return fail('invalid');
      return action.value===state[action.type] ? {state} : change({[action.type]:action.value});
    }
    case 'read': {
      const issue = measureIssue(state);
      return issue ? fail(issue) : {state:{...state,sampled:true},message:words.sampled};
    }
    default:
      return fail('invalid');
  }
}
function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const result = model(state);
  return {radiusMm:result.radius,measuredHeightMm:(state.cursor-state.zero)*stepMm(state),
    predictedHeightMm:round(result.height,5),contactAngleDeg:result.angle,tensionNM:result.tension,
    scaleDivisionMm:stepMm(state),laplacePa:round(result.pressure,5)};
}

const stageWidth = 610;
const stageHeight = 300;
const percentPerTick = .75;
const yFor = ticks => stageHeight*(.5-ticks*percentPerTick/100);
function line(ctx,x1,y1,x2,y2,color,thickness=2) {
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}
function draw(ctx,state,zero,cursor) {
  ctx.clearRect(0,0,stageWidth,stageHeight);
  const surface = yFor(0);
  if (state.filled) {
    ctx.fillStyle = '#237789';
    ctx.fillRect(36,surface,520,123);
    ctx.setLineDash([8,6]);
    line(ctx,32,surface,557,surface,'#a6e3ef');
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.moveTo(36,119);
  ctx.lineTo(36,272);
  ctx.lineTo(557,272);
  ctx.lineTo(557,119);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#9cbdcf';
  ctx.stroke();
  if (state.tube) {
    const x = 209;
    const half = 9+state.radius/13;
    const inserted = state.phase!=='dry';
    const top = inserted ? 17 : 9;
    const bottom = inserted ? 270 : 132;
    const result = model(state);
    if (inserted) {
      const rise = state.phase==='settled' ? result.height/stepMm(state) : result.height/stepMm(state)*.35;
      const y = clamp(yFor(rise),top+5,bottom-6);
      const bend = result.cosine*4;
      ctx.beginPath();
      ctx.moveTo(x-half,y-bend);
      ctx.quadraticCurveTo(x,y+bend,x+half,y-bend);
      ctx.lineTo(x+half,bottom);
      ctx.lineTo(x-half,bottom);
      ctx.closePath();
      ctx.fillStyle = '#71d4df';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x-half,y-bend);
      ctx.quadraticCurveTo(x,y+bend,x+half,y-bend);
      ctx.strokeStyle = '#deffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    for (const edge of [x-half-1,x+half+1]) line(ctx,edge,top,edge,bottom,'#d6eefc',4);
  }
  if (state.ruler) {
    const rulerX = 347;
    line(ctx,rulerX,yFor(55),rulerX,yFor(-55),'#c3d9e9',2);
    for (let graduation=-50;graduation<=50;graduation+=5) {
      const y = yFor(graduation+zero);
      if (y<9 || y>291) continue;
      line(ctx,rulerX,y,rulerX+(graduation%10 === 0 ? 20 : 9),y,graduation===0 ? '#ffdc99' : '#c3d9e9');
    }
    line(ctx,264,yFor(zero),399,yFor(zero),'#ffdc99',2);
    ctx.setLineDash([5,5]);
    line(ctx,122,yFor(cursor),526,yFor(cursor),'#f7f1ba',2);
    ctx.setLineDash([]);
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const abort = new AbortController();
  const listeners = {signal:abort.signal};
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const b = key=>'<button data-rise-action="'+key+'" type="button">'+t(controls[key])+'</button>';
  const input = (key,{min,max,step,unit,scale})=>'<label>'+t(controls[key])+' ('+unit+
    ')<input type="number" inputmode="decimal" data-rise-setting="'+key+'" min="'+min/scale+'" max="'+max/scale+
    '" step="'+step/scale+'"></label>';
  const handle = (key,label)=>'<button type="button" role="slider" aria-orientation="vertical" aria-label="'+t(controls[key])+
    '" data-rise-handle="'+key+'">'+label+'</button>';
  host.innerHTML = '<div class="rise-bench"><div class="rise-controls">'+['fit','fill','dip','ruler'].map(b).join('')+'</div>'+
    '<div class="rise-stage" data-rise-stage><canvas width="610" height="300" aria-hidden="true"></canvas>'+
    handle('zero','0')+handle('cursor','↕')+'</div><div class="rise-spatial-keys" hidden></div><p class="rise-help">'+
    t(['Đặt vạch 0 ngang mặt thoáng. Kéo con trỏ tới giữa mặt khum hoặc chỉnh bằng phím mũi tên.',
      'Align zero with the free surface. Drag the cursor to the center of the meniscus or move it with the arrow keys.'])+
    '</p><div class="rise-controls"><label>'+t(controls.range)+'<select data-rise-range>'+
    rangeSteps.map((step,index)=>'<option value="'+index+'">±'+step*maximumTicks+' mm</option>').join('')+'</select></label>'+
    '<output data-rise-value aria-label="'+t(controls.cursor)+'">—</output>'+b('read')+'</div>'+
    '<div class="rise-settings">'+Object.entries(parameters).map(([key,spec])=>input(key,spec)).join('')+
    '</div><p data-rise-status role="status"></p></div>';
  const query = selector=>host.querySelector(selector);
  const stage = query('[data-rise-stage]');
  const spatialKeys = query('.rise-spatial-keys');
  const guidance = query('.rise-help');
  const diagramGuidance = guidance.textContent;
  const spatialGuidance = t(['Nhấn nắp chai để rót nước. Nhấn các vòng vàng trên ống và thước để lắp. Nhấn ống lần nữa để nhúng, rồi chỉnh vạch 0 và con trỏ.',
    'Press the bottle cap to pour. Press the gold grips to fit the tube and ruler. Press the tube again to dip it, then adjust the zero and cursor.']);
  const ctx = query('canvas').getContext('2d');
  const handles = [...host.querySelectorAll('[data-rise-handle]')];
  const inputs = [...host.querySelectorAll('[data-rise-setting]')];
  const range = query('[data-rise-range]');
  const feedback = query('[data-rise-status]');
  const value = query('[data-rise-value]');
  const buttonFor = key=>query('[data-rise-action='+key+']');
  let drag = null;
  let timer = null;
  let spatial = false;
  const limitFor = key=>key==='zero' ? zeroLimit : maximumTicks;
  function setSpatialMode(enabled) {
    if (enabled === spatial) return;
    spatial = enabled;
    drag = null;
    (enabled ? spatialKeys : stage).append(...handles);
    spatialKeys.hidden = !enabled;
    guidance.textContent = enabled ? spatialGuidance : diagramGuidance;
    paint();
  }
  function paint() {
    const state = getState();
    const step = stepMm(state);
    const zero = drag?.key==='zero' ? drag.value : state.zero;
    const cursor = drag?.key==='cursor' ? drag.value : state.cursor;
    if (ctx && !spatial) draw(ctx,state,zero,cursor);
    for (const handle of handles) {
      const key = handle.dataset.riseHandle;
      const position = key==='zero' ? zero : cursor;
      handle.hidden = !state.ruler;
      handle.style.top = (50-position*percentPerTick)+'%';
      handle.setAttribute('aria-valuemin',String(-limitFor(key)*step));
      handle.setAttribute('aria-valuemax',String(limitFor(key)*step));
      handle.setAttribute('aria-valuenow',String(position*step));
      handle.setAttribute('aria-valuetext',format.format(position*step)+' mm');
    }
    for (const [key,condition,on] of [['fit',state.tube,'remove'],['fill',state.filled,'drain'],
      ['dip',state.phase!=='dry','withdraw'],['ruler',state.ruler,'detach']]) {
      const button = buttonFor(key);
      button.setAttribute('aria-pressed',String(condition));
      button.textContent = t(controls[condition ? on : key]);
    }
    value.textContent = state.ruler ? format.format((cursor-zero)*step)+' mm' : '—';
    range.value = state.range;
    for (const field of inputs) {
      const key = field.dataset.riseSetting;
      field.value = state[key]/parameters[key].scale;
    }
    const issue = state.sampled ? 'sampled' : measureIssue(state) || 'ready';
    if (feedback.dataset.condition!==issue) {
      feedback.dataset.condition = issue;
      feedback.textContent = t(words[issue]);
    }
    if (state.phase==='settling' && timer===null) {
      timer = labTime.setTimeout(()=>{
        timer = null;
        dispatch({type:'settle'});
      },settlementMs);
    } else if (state.phase!=='settling' && timer!==null) {
      labTime.clearTimeout(timer);
      timer = null;
    }
  }
  host.addEventListener('click',event=>{
    const type = event.target.closest('[data-rise-action]')?.dataset.riseAction;
    if (type) dispatch({type});
  },listeners);
  host.addEventListener('change',event=>{
    if (event.target===range) {
      dispatch({type:'range',value:Number(range.value)});
      return;
    }
    const field = event.target;
    const key = field.dataset.riseSetting;
    if (!Object.hasOwn(parameters,key)) return;
    const parsed = Number(field.value)*parameters[key].scale;
    const value = Math.round(parsed);
    if (field.value.trim()==='' || !Number.isFinite(parsed) || Math.abs(parsed-value)>1e-7 ||
        !dispatch({type:'setting',key,value})) paint();
  },listeners);
  function finish(event,commit) {
    if (event.pointerId!==drag?.id) return;
    const {key,value} = drag;
    drag = null;
    if (commit) dispatch({type:key,value});
    paint();
  }
  for (const handle of handles) {
    const key = handle.dataset.riseHandle;
    const limit = limitFor(key);
    handle.addEventListener('pointerdown',event=>{
      if (spatial || drag || event.button!==0) return;
      const start = getState()[key];
      const pixelsPerTick = stage.getBoundingClientRect().height*percentPerTick/100;
      drag = {id:event.pointerId,key,start,value:start,pointerY:event.clientY,pixelsPerTick};
      handle.setPointerCapture(event.pointerId);
    },listeners);
    handle.addEventListener('pointermove',event=>{
      if (event.pointerId!==drag?.id) return;
      drag.value = clamp(Math.round(drag.start+(drag.pointerY-event.clientY)/drag.pixelsPerTick),-limit,limit);
      paint();
    },listeners);
    handle.addEventListener('pointerup',event=>finish(event,true),listeners);
    handle.addEventListener('pointercancel',event=>finish(event,false),listeners);
    handle.addEventListener('lostpointercapture',event=>finish(event,false),listeners);
    handle.addEventListener('keydown',event=>{
      const step = {ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-5,PageUp:5}[event.key];
      if (!step && event.key!=='Home' && event.key!=='End') return;
      event.preventDefault();
      const value = event.key==='Home' ? -limit : event.key==='End' ? limit : getState()[key]+step;
      dispatch({type:key,value:clamp(value,-limit,limit)});
    },listeners);
  }
  paint();
  return {paint,setSpatialMode,destroy(){abort.abort();labTime.clearTimeout(timer);}};
}

const col = (key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns = [
  col('radiusMm','Bán kính trong','Inner radius','mm'),
  col('measuredHeightMm','Độ dâng đo được có dấu','Measured signed rise','mm'),
  col('predictedHeightMm','Độ dâng dự đoán','Predicted rise','mm'),
  col('contactAngleDeg','Góc tiếp xúc','Contact angle','°'),
  col('tensionNM','Sức căng bề mặt','Surface tension','N/m'),
  col('scaleDivisionMm','Độ chia thước','Scale division','mm'),
  col('laplacePa','Chênh áp Laplace có dấu','Signed Laplace pressure difference','Pa')
];
export const practice = {
  id,name:['Dâng mao dẫn và góc tiếp xúc','Capillary rise and contact angle'],
  prompt:['Lắp và nhúng ống vào bình chất lỏng, đợi mặt khum cân bằng. Đặt vạch 0 ngang mặt thoáng rồi dịch con trỏ tới giữa mặt khum.',
    'Fit and dip a tube into the liquid, then wait for equilibrium. Set zero at the free surface and move the cursor to the center of the meniscus.'],
  task:['So sánh chiều cao với hai bán kính. Giữ bán kính và đổi góc tiếp xúc qua 90° để kiểm tra khi nào độ dâng đổi dấu.',
    'Compare two tube radii. Hold the radius fixed and vary the contact angle through 90° to see when the rise changes sign.'],
  limitations:['Ống tròn và chất lỏng đồng nhất 1.000 kg/m³. Mô hình dùng cân bằng tĩnh, bỏ qua khối lượng mặt khum. Hình vẽ không theo tỉ lệ. Vị trí đọc phải khớp mặt khum trong 0,6 độ chia.',
    'A round tube and a uniform liquid of density 1,000 kg/m³. The static model neglects meniscus mass. The diagram is not to scale. The cursor must match the meniscus within 0.6 divisions.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected!==null && plain(row) && Object.keys(row).length===columns.length &&
      columns.every(({key})=>Object.hasOwn(row,key) && row[key]===expected[key]);
  }
};
