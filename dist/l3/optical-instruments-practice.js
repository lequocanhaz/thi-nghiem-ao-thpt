import {evaluateDiscovery} from '../discovery-models.js?v=17';

const radians = Math.PI / 180;
const detectorWidthDeg = 1;
const stageSize = {width:540, height:270};
const analyserPivot = {x:270, y:139};
const mirrorPivot = {x:254, y:194};
const baseHeadingDeg = 30;
const optics = {
  polarization: {
    id:'polarization',
    piece:['Bản phân tích','Analyser'],
    receiver:['Quang kế','Light meter'],
    lamp:['Nguồn phân cực thẳng','Linearly polarized source'],
    read:['Đọc quang kế','Read light meter'],
    adjust:['Góc bản phân tích','Analyser angle'],
    missingPiece:['Lắp bản phân tích lên ray.','Fit the analyser on its rail.'],
    mountReceiver:['Gắn quang kế vào cổng cuối ray.','Fit the light meter in the end socket.']
  },
  mirror: {
    id:'mirror_rotation',
    piece:['Gương phẳng','Plane mirror'],
    receiver:['Đầu dò tia phản xạ','Reflected ray detector'],
    lamp:['Đèn chiếu tia hẹp','Ray lamp'],
    read:['Đọc vạch đầu dò','Read detector scale'],
    adjust:['Góc xoay gương','Mirror rotation'],
    missingPiece:['Gắn gương phẳng vào trục quay.','Fit the plane mirror on the pivot.'],
    mountReceiver:['Gắn đầu dò lên cung đo.','Fit the detector on the protractor.']
  }
};
const words = {
  invalid:['Thiết lập hoặc thao tác không hợp lệ.','The setting or action is invalid.'],
  fitSource:['Gắn nguồn sáng vào bàn quang.','Fit the light source on the bench.'],
  off:['Nguồn sáng đang tắt. Bật nguồn để đo.','The source is off. Switch it on to measure.'],
  zero:['Đưa gương và đầu dò về 0°, sau đó đánh dấu mốc tia ban đầu.','Return the mirror and detector to 0°, then set the initial ray reference.'],
  zeroSet:['Đã đánh dấu hướng tia phản xạ ban đầu.','The initial reflected ray heading is now the reference.'],
  detector:['Vị trí đầu dò','Detector position'],
  missed:['Đầu dò lệch khỏi tia. Kéo đầu dò theo cung đo để hứng tia phản xạ.','The ray misses the detector. Move the detector along the arc to catch the reflected ray.'],
  ready:['Dụng cụ đã sẵn sàng. Đọc số chỉ trước khi ghi.','The instruments are ready. Take a reading before recording.'],
  read:['Đã đọc số chỉ. Có thể ghi vào sổ tay.','Reading available. You can record it in the notebook.'],
  controls:['Kéo tay xoay, hoặc dùng phím mũi tên để chỉnh từng độ.','Drag a handle, or use the arrow keys to adjust one degree at a time.']
};
const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const within = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const rounded = (value,digits) => Number(value.toFixed(digits)) || 0;

function initial(kind) {
  const setup = {source:false,piece:false,receiver:false,lit:false,angleDeg:0,read:false};
  return kind === 'polarization'
    ? {...setup,incidentWm2:80}
    : {...setup,detectorDeg:0,zeroed:false};
}

/** The incoming ray has direction −30° from horizontal. Reflect it in the mirror line. */
export function mirrorRayHeading(angleDeg) {
  const incidentX = Math.cos(baseHeadingDeg * radians);
  const incidentY = -Math.sin(baseHeadingDeg * radians);
  const normalX = -Math.sin(angleDeg * radians);
  const normalY = Math.cos(angleDeg * radians);
  const dot = incidentX * normalX + incidentY * normalY;
  return Math.atan2(incidentY - 2 * dot * normalY, incidentX - 2 * dot * normalX) / radians;
}

function baseStatus(kind,state) {
  if (!state.source) return words.fitSource;
  if (!state.piece) return optics[kind].missingPiece;
  if (!state.receiver) return optics[kind].mountReceiver;
  if (!state.lit) return words.off;
  if (kind === 'mirror') {
    if (!state.zeroed) return words.zero;
    const detectorHeading = baseHeadingDeg + state.detectorDeg;
    if (Math.abs(detectorHeading - mirrorRayHeading(state.angleDeg)) > detectorWidthDeg + 1e-8) return words.missed;
  }
  return state.read ? words.read : words.ready;
}

function validate(kind,state) {
  const base = ['source','piece','receiver','lit','angleDeg','read'];
  const fields = kind === 'polarization' ? ['incidentWm2'] : ['detectorDeg','zeroed'];
  const keys = [...base,...fields];
  if (!isRecord(state) || Object.keys(state).length !== keys.length ||
      !keys.every(key => Object.hasOwn(state,key)) ||
      !['source','piece','receiver','lit','read'].every(key => typeof state[key] === 'boolean') ||
      state.lit && !state.source ||
      !within(state.angleDeg,0,kind === 'polarization' ? 180 : 30)) return false;
  if (kind === 'polarization') {
    if (!within(state.incidentWm2,1,100)) return false;
  } else if (!within(state.detectorDeg,0,65) || typeof state.zeroed !== 'boolean' ||
             state.zeroed && !(state.source && state.piece && state.receiver)) return false;
  return !state.read || baseStatus(kind,state) === words.read;
}

function apply(kind,state,action) {
  if (!validate(kind,state) || !isRecord(action)) return {message:words.invalid};
  const change = updates => ({state:{...state,...updates,read:false}});
  switch (action.type) {
    case 'fit': {
      const part = action.part;
      if (!['source','piece','receiver'].includes(part)) break;
      const installed = !state[part];
      return change({
        [part]:installed,
        lit:part === 'source' && !installed ? false : state.lit,
        ...(kind === 'mirror' ? {zeroed:false} : {})
      });
    }
    case 'power':
      return state.source ? change({lit:!state.lit}) : {message:words.fitSource};
    case 'turn':
      if (!state.piece) return {message:optics[kind].missingPiece};
      if (!within(action.value,0,kind === 'polarization' ? 180 : 30)) break;
      return state.angleDeg === action.value ? {state} : change({angleDeg:action.value});
    case 'incident':
      if (kind !== 'polarization' || !within(action.value,1,100)) break;
      if (!state.source) return {message:words.fitSource};
      return state.incidentWm2 === action.value ? {state} : change({incidentWm2:action.value});
    case 'detector':
      if (kind !== 'mirror' || !within(action.value,0,65)) break;
      if (!state.receiver) return {message:optics[kind].mountReceiver};
      return state.detectorDeg === action.value ? {state} : change({detectorDeg:action.value});
    case 'zero': {
      if (kind !== 'mirror') break;
      const status = baseStatus(kind,{...state,zeroed:false,read:false});
      if (status !== words.zero) return {message:status};
      if (state.angleDeg || state.detectorDeg) return {message:words.zero};
      return {state:{...state,zeroed:true,read:false},message:words.zeroSet};
    }
    case 'read': {
      const status = baseStatus(kind,state);
      if (status !== words.ready && status !== words.read) return {message:status};
      return {state:{...state,read:true},message:words.read};
    }
  }
  return {message:words.invalid};
}

export function polarizationSignal(state) {
  return evaluateDiscovery('polarization',{angle:state.angleDeg,intensity0:state.incidentWm2}).intensity;
}

function measure(kind,state) {
  if (!validate(kind,state) || !state.read) return null;
  if (kind === 'mirror') return {mirrorDeg:state.angleDeg, deviationDeg:state.detectorDeg};
  const transmittedWm2 = rounded(polarizationSignal(state),1);
  return {
    angleDeg:state.angleDeg, transmittedWm2, incidentWm2:state.incidentWm2,
    transmittedFraction:rounded(transmittedWm2/state.incidentWm2,4)
  };
}

function atAngle(pivot,radius,angle) {
  return {x:pivot.x + radius*Math.cos(angle*radians), y:pivot.y - radius*Math.sin(angle*radians)};
}

function stroke(ctx,from,to,color,width=1,pattern=[]) {
  ctx.beginPath();
  ctx.setLineDash(pattern);
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.moveTo(from.x,from.y);
  ctx.lineTo(to.x,to.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function disk(ctx,p,radius,fill,border) {
  ctx.beginPath();
  ctx.arc(p.x,p.y,radius,0,2*Math.PI);
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=border;
  ctx.lineWidth=2;
  ctx.stroke();
}

function railArc(ctx,pivot,radius,from,to,step,caption) {
  ctx.beginPath();
  ctx.arc(pivot.x,pivot.y,radius,-to*radians,-from*radians);
  ctx.lineWidth=2;
  ctx.strokeStyle='#526278';
  ctx.stroke();
  for (let angle=from;angle<=to;angle+=step) {
    stroke(ctx,atAngle(pivot,radius-2,angle),atAngle(pivot,radius+5,angle),'#7d90a5');
    const p = atAngle(pivot,radius+17,angle);
    ctx.fillStyle='#d9e7f3';
    ctx.font='600 15px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(caption(angle)+'°',p.x,p.y);
  }
}

function drawPolarization(ctx,state) {
  const lamp = {x:69,y:139}, meter = {x:470,y:139};
  ctx.fillStyle='#293849';
  ctx.fillRect(29,116,481,57);
  stroke(ctx,{x:40,y:145},{x:500,y:145},'#4e6375',2);
  const incoming = state.lit ? '#fff096' : '#a4adc0';
  if (state.lit) {
    stroke(ctx,lamp,analyserPivot,incoming,6);
    const fraction = state.piece ? evaluateDiscovery('polarization',{angle:state.angleDeg,intensity0:state.incidentWm2}).fraction : 1;
    if (fraction > 1e-6) {
      const alpha = Math.min(1,(state.incidentWm2/100)*fraction);
      stroke(ctx,analyserPivot,meter,'rgba(255,234,135,' + (.22+alpha*.73) + ')',1+5*Math.sqrt(alpha));
    }
  }
  disk(ctx,lamp,25,state.source?'#334964':'#283447',state.source?'#9fb8ce':'#556377');
  disk(ctx,lamp,12,state.lit?'#fff096':'#253244',state.source?'#caf2ff':'#556377');
  if (state.source) {
    stroke(ctx,{x:lamp.x-8,y:lamp.y-5},{x:lamp.x+8,y:lamp.y-5},incoming,2);
    stroke(ctx,{x:lamp.x-8,y:lamp.y+5},{x:lamp.x+8,y:lamp.y+5},incoming,2);
  }
  disk(ctx,meter,26,state.receiver?'#27475b':'#283447',state.receiver?'#79dfd4':'#556377');
  if (state.receiver) {
    ctx.fillStyle='#182533';
    ctx.fillRect(meter.x-12,meter.y-11,24,22);
    stroke(ctx,{x:meter.x-7,y:meter.y+5},{x:meter.x+7,y:meter.y-5},'#79dfd4',2);
  }
  disk(ctx,analyserPivot,38,state.piece?'#173d4d':'#283447',state.piece?'#8bdde7':'#556377');
  if (state.piece) {
    railArc(ctx,analyserPivot,61,0,180,45,angle=>angle);
    stroke(ctx,atAngle(analyserPivot,-28,0),atAngle(analyserPivot,28,0),'#90a8b4',2,[4,4]);
    stroke(ctx,atAngle(analyserPivot,-31,state.angleDeg),atAngle(analyserPivot,31,state.angleDeg),'#80edf3',4);
  }
}

function drawMirror(ctx,state) {
  const source = atAngle(mirrorPivot,172,180-baseHeadingDeg);
  const sourceMounted = state.source && state.lit;
  if (state.receiver) {
    railArc(ctx,mirrorPivot,146,baseHeadingDeg,baseHeadingDeg+65,15,angle=>angle-baseHeadingDeg);
  }
  if (state.zeroed) stroke(ctx,mirrorPivot,atAngle(mirrorPivot,146,baseHeadingDeg),'#91b2c7',2,[5,6]);
  if (sourceMounted) {
    stroke(ctx,source,mirrorPivot,'#ffe286',4);
    if (state.piece) stroke(ctx,mirrorPivot,atAngle(mirrorPivot,146,mirrorRayHeading(state.angleDeg)),'#ffe286',4);
  }
  disk(ctx,source,19,state.source?'#34516a':'#283447',state.source?'#91c3de':'#556377');
  disk(ctx,source,8,sourceMounted?'#fff19b':'#293847','#8295aa');
  disk(ctx,mirrorPivot,12,'#273549','#889db3');
  if (state.piece) {
    stroke(ctx,atAngle(mirrorPivot,-54,state.angleDeg),atAngle(mirrorPivot,54,state.angleDeg),'#0d1722',13);
    stroke(ctx,atAngle(mirrorPivot,-54,state.angleDeg),atAngle(mirrorPivot,54,state.angleDeg),'#b9d4e4',6);
    stroke(ctx,mirrorPivot,atAngle(mirrorPivot,40,state.angleDeg+90),'#7dadc6',1,[3,3]);
  }
}

function mount(kind,host,{getState,dispatch,t}) {
  const definition = optics[kind], pol = kind === 'polarization';
  const lifecycle = new AbortController();
  const signal = lifecycle.signal;
  const handleMarkup = (key,label,max) => '<button type="button" role="slider" aria-orientation="horizontal" data-optics-handle="' +
    key+'" aria-label="'+t(label)+'" aria-valuemin="0" aria-valuemax="'+max+'"><span aria-hidden="true">'+(key === 'detector'?'⊙':'↻')+'</span></button>';
  const stepMarkup = (key,label) => {
    const step = (direction,symbol,copy) => '<button type="button" data-optics-step="'+key+'" data-direction="'+direction+
      '" aria-label="'+t(copy)+' '+t(label)+'">'+symbol+'</button>';
    return '<div><span>'+t(label)+'</span><div class="oi-angle-stepper">'+
      step(-1,'−',['Giảm 1°','Decrease by 1°'])+
      '<output data-optics-readout="'+key+'" aria-label="'+t(label)+'">—</output>'+
      step(1,'+',['Tăng 1°','Increase by 1°'])+'</div></div>';
  };
  host.innerHTML =
    '<div class="oi-bench">' +
    '<div class="oi-components" role="group" aria-label="'+t(['Lắp dụng cụ','Fit equipment'])+'">' +
      [['source',definition.lamp],['piece',definition.piece],['receiver',definition.receiver]].map(([part,label])=>
        '<button type="button" data-optics-action="fit" data-part="'+part+'" aria-pressed="false">'+t(label)+'</button>').join('') +
    '</div>' +
    '<div class="oi-stage">' +
      '<canvas width="'+stageSize.width+'" height="'+stageSize.height+'" aria-hidden="true"></canvas>' +
      handleMarkup('turn',definition.adjust,pol ? 180 : 30) +
      (pol ? '' : handleMarkup('detector',words.detector,65)) +
    '</div>' +
    '<div class="oi-readouts">' +
      stepMarkup('turn',definition.adjust) +
      (pol ? '' : stepMarkup('detector',words.detector)) +
    '</div>' +
    '<p class="oi-key-help">'+t(words.controls)+'</p>' +
    '<div class="oi-controls">' +
      '<button type="button" data-optics-action="power" aria-pressed="false">'+t(['Bật nguồn','Switch on'])+'</button>' +
      (pol ? '<label>'+t(['Cường độ tới I₀','Incident intensity I₀'])+' <input type="number" min="1" max="100" step="1" data-optics-intensity> W/m²</label>' :
        '<button type="button" data-optics-action="zero">'+t(['Đặt mốc tia ban đầu','Set initial ray reference'])+'</button>') +
      '<button type="button" data-optics-action="read">'+t(definition.read)+'</button>' +
    '</div>' +
    '<p class="oi-status" data-optics-status role="status"></p></div>';
  const stage = host.querySelector('.oi-stage');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const power = host.querySelector('[data-optics-action=power]');
  const status = host.querySelector('[data-optics-status]');
  const outputAngle = host.querySelector('[data-optics-readout=turn]');
  const outputDetector = host.querySelector('[data-optics-readout=detector]');
  const intensity = host.querySelector('[data-optics-intensity]');
  const handles = Array.from(stage.querySelectorAll('[data-optics-handle]'));
  const steppers = Array.from(host.querySelectorAll('[data-optics-step]'));
  let drag = null;

  function marker(handle,state) {
    const detector = handle.dataset.opticsHandle === 'detector';
    const value = detector ? state.detectorDeg : state.angleDeg;
    const pivot = pol ? analyserPivot : mirrorPivot;
    const radius = pol ? 61 : detector ? 146 : 62;
    const pos = atAngle(pivot,radius,detector ? baseHeadingDeg+value : value);
    handle.hidden = detector ? !state.receiver : !state.piece;
    handle.style.left=(pos.x*100/stageSize.width)+'%';
    handle.style.top=(pos.y*100/stageSize.height)+'%';
    handle.setAttribute('aria-valuenow',String(value));
    handle.setAttribute('aria-valuetext',value+'°');
  }

  function paint() {
    const state = getState();
    const displayed = drag && drag.value !== null
      ? {...state,[drag.action === 'turn'?'angleDeg':'detectorDeg']:drag.value}
      : state;
    ctx.fillStyle='#182436';
    ctx.fillRect(0,0,stageSize.width,stageSize.height);
    const ambient = ctx.createLinearGradient(0,0,0,stageSize.height);
    ambient.addColorStop(0,'#1b283b');
    ambient.addColorStop(1,'#0f1829');
    ctx.fillStyle=ambient;
    ctx.fillRect(0,0,stageSize.width,stageSize.height);
    if (pol) drawPolarization(ctx,displayed);
    else drawMirror(ctx,displayed);
    for (const handle of handles) marker(handle,displayed);
    for (const button of steppers) {
      const detector = button.dataset.opticsStep === 'detector';
      const angle = detector ? state.detectorDeg : state.angleDeg;
      const end = detector ? 65 : pol ? 180 : 30;
      button.disabled = !(detector ? state.receiver : state.piece) || (button.dataset.direction === '1' ? angle === end : angle === 0);
    }
    outputAngle.value = displayed.piece ? displayed.angleDeg+'°' : '—';
    if (outputDetector) outputDetector.value = displayed.receiver ? displayed.detectorDeg+'°' : '—';
    if (intensity) {
      intensity.value = state.incidentWm2;
      intensity.disabled = !state.source;
    }
    power.setAttribute('aria-pressed',String(state.lit));
    power.textContent = t(state.lit ? ['Tắt nguồn','Switch off'] : ['Bật nguồn','Switch on']);
    for (const button of host.querySelectorAll('[data-optics-action=fit]')) button.setAttribute('aria-pressed',String(state[button.dataset.part]));
    const copy = t(baseStatus(kind,state));
    if (status.textContent !== copy) status.textContent = copy;
  }

  function pointerValue(event) {
    const rect = canvas.getBoundingClientRect();
    const pivot = pol ? analyserPivot : mirrorPivot;
    const x = (event.clientX-rect.left)*stageSize.width/rect.width-pivot.x;
    const y = pivot.y-(event.clientY-rect.top)*stageSize.height/rect.height;
    let angle = Math.atan2(y,x)/radians;
    if (pol && angle < -90) angle=180;
    const detector = drag.action === 'detector';
    const max = pol ? 180 : detector ? 65 : 30;
    return Math.max(0,Math.min(max,Math.round(angle-(detector?baseHeadingDeg:0))));
  }

  host.addEventListener('click',event=>{
    const step = event.target.closest('[data-optics-step]');
    if (step && host.contains(step)) {
      const state = getState();
      const type = step.dataset.opticsStep;
      const angle = type === 'turn' ? state.angleDeg : state.detectorDeg;
      dispatch({type,value:angle+Number(step.dataset.direction)});
      return;
    }
    const button = event.target.closest('[data-optics-action]');
    if (button && host.contains(button)) dispatch({type:button.dataset.opticsAction,part:button.dataset.part || null});
  },{signal});
  if (intensity) intensity.addEventListener('change',()=>{
    if (!dispatch({type:'incident',value:intensity.valueAsNumber})) paint();
  },{signal});

  for (const handle of handles) {
    handle.addEventListener('keydown',event=>{
      const key = event.key, max = Number(handle.getAttribute('aria-valuemax'));
      const value = Number(handle.getAttribute('aria-valuenow'));
      const delta = {'ArrowUp':1,'ArrowRight':1,'ArrowDown':-1,'ArrowLeft':-1,'PageUp':10,'PageDown':-10}[key];
      if (!delta && key !== 'Home' && key !== 'End') return;
      event.preventDefault();
      const next = key === 'Home' ? 0 : key === 'End' ? max : Math.max(0,Math.min(max,value+delta));
      dispatch({type:handle.dataset.opticsHandle,value:next});
    },{signal});
    handle.addEventListener('pointerdown',event=>{
      if (event.button !== 0 || drag) return;
      event.preventDefault();
      handle.focus({preventScroll:true});
      drag = {id:event.pointerId,action:handle.dataset.opticsHandle,value:null,x:event.clientX,y:event.clientY};
      handle.setPointerCapture(event.pointerId);
    },{signal});
    handle.addEventListener('pointermove',event=>{
      if (event.pointerId !== drag?.id) return;
      if (drag.value === null && Math.hypot(event.clientX-drag.x,event.clientY-drag.y) < 3) return;
      drag.value=pointerValue(event);
      paint();
    },{signal});
    function finish(event,commit) {
      if (event.pointerId !== drag?.id) return;
      const {action,value}=drag;
      drag=null;
      if (commit && value !== null) dispatch({type:action,value});
      paint();
    }
    handle.addEventListener('pointerup',event=>finish(event,true),{signal});
    handle.addEventListener('pointercancel',event=>finish(event,false),{signal});
    handle.addEventListener('lostpointercapture',event=>finish(event,false),{signal});
  }
  paint();
  return {paint,destroy:()=>lifecycle.abort()};
}

function makePractice(kind, content, columns) {
  return {
    id:optics[kind].id,...content,columns,
    initial:()=>initial(kind),validate:state=>validate(kind,state),
    apply:(state,action)=>apply(kind,state,action),measure:state=>measure(kind,state),
    validateReading(state,values) {
      const expected = measure(kind,state);
      return !!expected && isRecord(values) && Object.keys(values).length === columns.length &&
        columns.every(({key})=>Object.hasOwn(values,key) && values[key] === expected[key]);
    },
    mount:(host,environment)=>mount(kind,host,environment)
  };
}

export const polarizationPractice = makePractice('polarization',{
  name:['Phân cực ánh sáng','Polarization of light'],
  prompt:['Lắp nguồn đã phân cực, bản phân tích và quang kế. Xoay bản phân tích để đo cường độ theo góc.',
    'Fit the polarized source, analyser and light meter. Rotate the analyser to measure intensity at different angles.'],
  task:['Đo ở 0°, 45° và 90° với cùng I₀. Sau đó đổi I₀ và lặp lại để so sánh phần ánh sáng truyền qua.',
    'Measure at 0°, 45° and 90° with the same I₀. Change I₀ and repeat to compare the transmitted fractions.'],
  limitations:['Ánh sáng tới đã phân cực thẳng. Bản phân tích lí tưởng. Góc chia 1° và quang kế chia 0,1 W/m².',
    'The incoming beam is linearly polarized and the analyser is ideal. The angle scale reads to 1° and the meter to 0.1 W/m².']
},[
  {key:'angleDeg',label:['Góc giữa hai trục','Angle between axes'],unit:'°'},
  {key:'transmittedWm2',label:['Cường độ truyền','Transmitted intensity'],unit:'W/m²'},
  {key:'incidentWm2',label:['Cường độ tới','Incident intensity'],unit:'W/m²'},
  {key:'transmittedFraction',label:['Phần truyền qua','Transmitted fraction'],unit:''}
]);

export const mirror_rotationPractice = makePractice('mirror',{
  name:['Xoay gương và độ lệch tia phản xạ','Mirror rotation and ray deflection'],
  prompt:['Lắp đèn, gương và đầu dò. Đặt mốc tia ban đầu rồi xoay gương, kéo đầu dò để hứng tia và đo độ lệch.',
    'Fit the lamp, mirror and detector. Set the original ray reference, rotate the mirror and move the detector to measure deflection.'],
  task:['Giữ nguồn đứng yên. Đo độ lệch tia tại mốc 0° và ít nhất ba góc xoay gương khác nhau, rồi so sánh hai góc.',
    'Keep the source fixed. Measure ray deflection at the 0° reference and at three or more mirror settings, then compare the two angles.'],
  limitations:['Tia tới giữ nguyên và gương phẳng lí tưởng. Cung đo chia 1°. Đầu dò nhận tia trong phạm vi 1° quanh tâm.',
    'The incident ray stays fixed and the plane mirror is ideal. The arc reads to 1° and the detector accepts rays within 1° of its centre.']
},[
  {key:'mirrorDeg',label:['Góc xoay gương','Mirror rotation'],unit:'°'},
  {key:'deviationDeg',label:['Độ lệch tia đo được','Measured ray deflection'],unit:'°'}
]);
