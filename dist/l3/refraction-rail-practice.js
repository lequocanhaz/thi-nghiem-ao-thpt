import {evaluate} from '../models.js?v=74';

const own = Object.hasOwn;
const record = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const keys = (value, example) => record(value) && Object.keys(value).length === Object.keys(example).length &&
  Object.keys(example).every(key => own(value,key));
const bools = (value, names) => names.every(name => typeof value[name] === 'boolean');
const rounded = (value, digits) => Number(value.toFixed(digits)) || 0;
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const RAD = Math.PI/180;

const words = {
  invalid:['Thao tác nằm ngoài giới hạn dụng cụ.','This action is outside the instrument range.'],
  laser:['Lắp đèn tia vào giá trước khi bật.','Mount the ray box before switching it on.'],
  detector:['Lắp đầu dò vào thước ngang.','Mount the detector on its transverse scale.'],
  dark:['Bật đèn để đầu dò nhận tia.','Switch on the ray box so the detector can see the beam.'],
  empty:['Rút bản ra để dò tia chuẩn trong không khí.','Remove the slab to find the reference ray in air.'],
  zeroSlab:['Khi chưa có bản, dịch đầu dò tới tia chuẩn rồi đặt mốc.','With the slab removed, slide the detector onto the reference ray and zero the scale.'],
  zeroBlocked:['Đầu dò chưa nhận tia chuẩn. Dịch về vạch 0.','The detector has missed the reference ray. Move it to the zero mark.'],
  insert:['Đã có mốc. Đưa bản vào đường tia.','Reference set. Insert the slab into the beam.'],
  left:['Đầu dò lệch trái tia. Dịch đầu dò sang phải.','The detector is left of the ray. Slide it to the right.'],
  right:['Đầu dò lệch phải tia. Dịch đầu dò sang trái.','The detector is right of the ray. Slide it to the left.'],
  onBeam:['Đầu dò nhận được tia ló. Đọc số đo rồi ghi vào sổ.','The detector sees the emergent beam. Read it, then record it in the notebook.'],
  microscope:['Lắp kính hiển vi dịch chuyển trước.','Mount the travelling microscope first.'],
  target:['Đặt vật có dấu chữ thập vào bể.','Place the crosshair object in the tank.'],
  depthZero:['Khi bể rỗng, chỉnh về vạch mặt thoáng rồi đặt mốc.','With the tank empty, focus on the surface mark and zero the scale.'],
  depthZeroBad:['Chỉnh tiêu điểm về vạch 0 ở mặt thoáng.','Bring the focus to the zero mark at the surface.'],
  drain:['Xả bể để đọc độ sâu thật trước.','Drain the tank to measure the real depth first.'],
  above:['Tiêu điểm còn nông. Hạ xuống để dấu chữ thập rõ hơn.','The focus is too shallow. Lower it to sharpen the crosshair.'],
  below:['Tiêu điểm còn sâu. Nâng lên để dấu chữ thập rõ hơn.','The focus is too deep. Raise it to sharpen the crosshair.'],
  dryFocus:['Vật đã rõ. Đọc độ sâu thật khi bể rỗng.','The object is in focus. Read its real depth with the tank empty.'],
  fill:['Đã đọc độ sâu thật. Rót nước để tìm ảnh biểu kiến.','Real depth read. Fill the tank to locate the apparent image.'],
  wetFocus:['Ảnh đã rõ. Đọc độ sâu biểu kiến rồi ghi vào sổ.','The image is in focus. Read the apparent depth, then record it.'],
  saved:['Số đo đã sẵn sàng để ghi vào sổ.','The reading is ready to record in the notebook.']
};

const slabInitial = () => ({
  laser:false, detector:false, lit:false, inserted:false, zeroed:false, read:false,
  angleDeg:30, indexHundredths:150, thicknessTicks:100, trackTicks:68
});
const maxSlabTrack = state => Math.min(1570,Math.max(120,state.thicknessTicks+70));
const minSlabTrack = -45;
const slabExpected = state => evaluate('ray_slab',{
  angle:state.angleDeg,index:state.indexHundredths/100,thickness:state.thicknessTicks/100
});
const shiftTarget = state => Math.round(slabExpected(state).shift*100);

function slabStatus(state) {
  if (!state.laser) return 'laser';
  if (!state.detector) return 'detector';
  if (!state.lit) return 'dark';
  if (!state.zeroed) return state.inserted ? 'empty' : 'zeroSlab';
  if (!state.inserted) return 'insert';
  const target = shiftTarget(state);
  if (state.trackTicks < target) return 'left';
  if (state.trackTicks > target) return 'right';
  return state.read ? 'saved' : 'onBeam';
}

function validateSlab(state) {
  return keys(state,slabInitial()) && bools(state,['laser','detector','lit','inserted','zeroed','read']) &&
    (!state.lit || state.laser) && (!state.zeroed || (state.laser && state.detector)) &&
    isInt(state.angleDeg,0,65) && isInt(state.indexHundredths,100,180) && state.indexHundredths%2===0 &&
    isInt(state.thicknessTicks,2,1500) && isInt(state.trackTicks,minSlabTrack,maxSlabTrack(state)) &&
    (!state.read || slabStatus(state)==='saved');
}

function applySlab(state,action) {
  const reject = key => ({message:words[key]});
  if (!validateSlab(state) || !record(action)) return reject('invalid');
  const change = patch => ({state:{...state,...patch,read:false}});
  switch (action.type) {
    case 'laser': return change({laser:!state.laser,lit:false,zeroed:false});
    case 'detector': return change({detector:!state.detector,zeroed:false});
    case 'power': return state.laser ? change({lit:!state.lit}) : reject('laser');
    case 'insert': return change({inserted:!state.inserted});
    case 'angleDeg':
      if (isInt(action.value,0,65)) return action.value===state.angleDeg ? {state} : change({angleDeg:action.value,zeroed:false});
      break;
    case 'indexHundredths':
      if (isInt(action.value,100,180) && action.value%2===0) return change({indexHundredths:action.value});
      break;
    case 'thicknessTicks':
      if (isInt(action.value,2,1500)) return change({thicknessTicks:action.value,
        trackTicks:Math.min(maxSlabTrack({thicknessTicks:action.value}),state.trackTicks)});
      break;
    case 'trackTicks':
      if (!state.detector) return reject('detector');
      if (isInt(action.value,minSlabTrack,maxSlabTrack(state))) return change({trackTicks:action.value});
      break;
    case 'zero':
      if (!state.laser || !state.detector || !state.lit) return reject(slabStatus(state));
      if (state.inserted) return reject('empty');
      return state.trackTicks===0 ? change({zeroed:true}) : reject('zeroBlocked');
    case 'read': {
      const status = slabStatus(state);
      if (status==='onBeam' || status==='saved') return {state:{...state,read:true},message:words.saved};
      return reject(status);
    }
  }
  return reject('invalid');
}

function measureSlab(state) {
  if (!validateSlab(state) || !state.read) return null;
  const beam = slabExpected(state);
  return {incidenceDeg:state.angleDeg,shiftCm:state.trackTicks/100,bentDeg:rounded(beam.refracted,2),
    emergentDeg:rounded(beam.emergent,2),thicknessCm:state.thicknessTicks/100,index:state.indexHundredths/100};
}

const depthInitial = () => ({
  microscope:false, target:false, wet:false, zeroed:false, read:false, dryTicks:null,
  depthTicks:100, indexHundredths:133, trackTicks:42
});
const minDepthTrack = 0;
const maxDepthTrack = state => Math.min(1500,Math.max(140,state.depthTicks+45));
const depthExpected = state => state.wet ? evaluate('apparent_depth',{
  depth:state.depthTicks/100,index:state.indexHundredths/100
}).apparent : state.depthTicks/100;
const depthFocus = state => Math.round(depthExpected(state)*100);

function depthStatus(state) {
  if (!state.microscope) return 'microscope';
  if (!state.target) return 'target';
  if (!state.zeroed) return state.wet ? 'drain' : 'depthZero';
  if (state.wet && state.dryTicks===null) return 'drain';
  if (!state.wet && state.dryTicks!==null) return 'fill';
  const target = depthFocus(state);
  if (state.trackTicks < target) return 'above';
  if (state.trackTicks > target) return 'below';
  return state.wet ? (state.read ? 'saved' : 'wetFocus') : 'dryFocus';
}

function validateDepth(state) {
  return keys(state,depthInitial()) && bools(state,['microscope','target','wet','zeroed','read']) &&
    (!state.zeroed || state.microscope) &&
    isInt(state.depthTicks,2,1500) && isInt(state.indexHundredths,100,180) &&
    isInt(state.trackTicks,minDepthTrack,maxDepthTrack(state)) &&
    (state.dryTicks===null || (state.target && state.zeroed && state.dryTicks===state.depthTicks)) &&
    (!state.read || depthStatus(state)==='saved');
}

function applyDepth(state,action) {
  const reject = key => ({message:words[key]});
  if (!validateDepth(state) || !record(action)) return reject('invalid');
  const change = patch => ({state:{...state,...patch,read:false}});
  switch (action.type) {
    case 'microscope': return change({microscope:!state.microscope,zeroed:false,dryTicks:null});
    case 'target': return change({target:!state.target,dryTicks:null});
    case 'water': return change({wet:!state.wet});
    case 'depthTicks':
      if (!state.target) return reject('target');
      if (isInt(action.value,2,1500)) return change({depthTicks:action.value,
        trackTicks:Math.min(maxDepthTrack({depthTicks:action.value}),state.trackTicks),dryTicks:null});
      break;
    case 'indexHundredths':
      if (isInt(action.value,100,180)) return change({indexHundredths:action.value});
      break;
    case 'trackTicks':
      if (!state.microscope) return reject('microscope');
      if (isInt(action.value,minDepthTrack,maxDepthTrack(state))) return change({trackTicks:action.value});
      break;
    case 'zero':
      if (!state.microscope) return reject('microscope');
      if (state.wet) return reject('drain');
      return state.trackTicks===0 ? change({zeroed:true,dryTicks:null}) : reject('depthZeroBad');
    case 'read': {
      const status = depthStatus(state);
      if (status==='dryFocus') return {...change({dryTicks:state.trackTicks}),message:words.fill};
      if (status==='wetFocus' || status==='saved') return {state:{...state,read:true},message:words.saved};
      return reject(status);
    }
  }
  return reject('invalid');
}

function measureDepth(state) {
  if (!validateDepth(state) || !state.read) return null;
  return {depthM:state.dryTicks/100,apparentM:state.trackTicks/100,
    riseM:(state.dryTicks-state.trackTicks)/100,ratio:rounded(state.dryTicks/state.trackTicks,4),
    index:state.indexHundredths/100};
}
const size = {width:560,height:350};
const entry = {x:224,y:101};
const slabY = 282;
const surfaceY = 100;
const depthRailX = 492;

function line(ctx, start, end, color, width=2, dash=[]) {
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.moveTo(start.x,start.y);
  ctx.lineTo(end.x,end.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function cross(ctx,x,y,r,color) {
  line(ctx,{x:x-r,y},{x:x+r,y},color,2.7);
  line(ctx,{x,y:y-r},{x,y:y+r},color,2.7);
}

function label(ctx,text,x,y) {
  ctx.fillStyle='#d8edf2';
  ctx.textAlign='center';
  ctx.font='600 18px system-ui, sans-serif';
  ctx.fillText(text,x,y);
}

const slabScale = state => Math.min(72,127/(state.thicknessTicks/100+.75),
  (slabY-entry.y-28)*Math.cos(state.angleDeg*RAD)/(state.thicknessTicks/100));
const depthScale = state => 202/maxDepthTrack(state);
const slabRail = (state,ticks) => ({x:entry.x+slabScale(state)*ticks/100,y:slabY+17});
const depthRail = (state,ticks) => ({x:depthRailX,y:surfaceY+depthScale(state)*ticks});

function slabDiagram(ctx,state,t) {
  const scale = slabScale(state);
  const i = state.angleDeg*RAD;
  const from = slabRail(state,minSlabTrack);
  const to = slabRail(state,maxSlabTrack(state));
  const beam = slabExpected(state);
  const h = scale*state.thicknessTicks/100;
  const back = {x:entry.x+h*Math.sin(i),y:entry.y+h*Math.cos(i)};
  const frontTangent = {x:66*Math.cos(i),y:-66*Math.sin(i)};
  const longSide = Math.max(79,h*Math.tan(beam.refracted*RAD)+12);
  const backTangent = {x:longSide*Math.cos(i),y:-longSide*Math.sin(i)};
  if (state.inserted) {
    ctx.beginPath();
    ctx.moveTo(entry.x-backTangent.x,entry.y-backTangent.y);
    ctx.lineTo(entry.x+frontTangent.x,entry.y+frontTangent.y);
    ctx.lineTo(back.x+frontTangent.x,back.y+frontTangent.y);
    ctx.lineTo(back.x-backTangent.x,back.y-backTangent.y);
    ctx.closePath();
    ctx.fillStyle='#365463';
    ctx.fill();
    ctx.strokeStyle='#7cbfcf';
    ctx.lineWidth=2;
    ctx.stroke();
    const normal = {x:74*Math.sin(i),y:74*Math.cos(i)};
    line(ctx,{x:entry.x-normal.x,y:entry.y-normal.y},{x:entry.x+normal.x,y:entry.y+normal.y},'#7892a0',1.5,[6,6]);
  }
  if (state.laser) {
    ctx.fillStyle=state.lit ? '#a44d3e' : '#536572';
    ctx.fillRect(entry.x-19,21,38,35);
    ctx.fillStyle='#e0ecf3';
    ctx.fillRect(entry.x-8,53,16,8);
  }
  if (state.lit) {
    line(ctx,{x:entry.x,y:60},entry,'#ffce6b',3);
    if (!state.inserted) {
      line(ctx,entry,{x:entry.x,y:slabY},'#ffce6b',3);
    } else {
      const bend = (state.angleDeg-beam.refracted)*RAD;
      const path = h/Math.cos(beam.refracted*RAD);
      const exit = {x:entry.x+path*Math.sin(bend),y:entry.y+path*Math.cos(bend)};
      line(ctx,entry,{x:entry.x,y:slabY},'#c5aa7a',1.5,[6,6]);
      line(ctx,entry,exit,'#ffce6b',3);
      line(ctx,exit,{x:exit.x,y:slabY},'#ffce6b',3);
    }
  }
  line(ctx,{x:from.x,y:slabY},{x:to.x,y:slabY},'#8ab3c3',3);
  line(ctx,{x:entry.x,y:slabY-6},{x:entry.x,y:slabY+11},'#cce4e7',2);
  if (state.detector) {
    const detector = slabRail(state,state.trackTicks);
    const hit = state.lit && state.trackTicks===(state.inserted?shiftTarget(state):0);
    ctx.fillStyle=hit?'#65deab':'#adc6cc';
    ctx.fillRect(detector.x-5,slabY-5,10,13);
  }
  label(ctx,t(['Vạch chuẩn','Reference']),entry.x-85,slabY+52);
  label(ctx,'0',entry.x,slabY+52);
}

function depthDiagram(ctx,state,t) {
  const scale = depthScale(state);
  const tank = {left:80,right:332,bottom:302};
  if (state.wet) {
    ctx.fillStyle='#244c66';
    ctx.fillRect(tank.left,surfaceY,tank.right-tank.left,tank.bottom-surfaceY);
  }
  line(ctx,{x:tank.left,y:surfaceY},{x:tank.left,y:tank.bottom},'#84bad0',2);
  line(ctx,{x:tank.right,y:surfaceY},{x:tank.right,y:tank.bottom},'#84bad0',2);
  line(ctx,{x:tank.left,y:tank.bottom},{x:tank.right,y:tank.bottom},'#84bad0',2);
  line(ctx,{x:76,y:surfaceY},{x:510,y:surfaceY},state.wet?'#89d4e6':'#708f9a',2,state.wet?[]:[6,6]);
  label(ctx,t(['Mặt thoáng','Surface mark']),144,82);
  const end = depthRail(state,maxDepthTrack(state));
  line(ctx,{x:depthRailX,y:surfaceY},{x:depthRailX,y:end.y},'#89aabd',3);
  for (let mark=0;mark<=4;mark++) {
    const y=surfaceY+202*mark/4;
    line(ctx,{x:depthRailX-7,y},{x:depthRailX+7,y},'#adccd2',2);
  }
  label(ctx,'0',depthRailX,83);
  const targetX=208;
  const realY=surfaceY+scale*state.depthTicks;
  if (state.target) cross(ctx,targetX,realY,9,'#ffd486');
  if (!state.microscope) return;
  ctx.fillStyle='#8daab4';
  ctx.fillRect(targetX-20,36,40,25);
  ctx.fillStyle='#dceff0';
  ctx.fillRect(targetX-12,58,24,10);
  const focus = depthRail(state,state.trackTicks);
  line(ctx,{x:targetX,y:focus.y},{x:depthRailX-17,y:focus.y},'#9bd7b6',2,[7,7]);
  const atSurface = !state.zeroed && !state.wet;
  const targetTicks = atSurface ? 0 : depthFocus(state);
  const error = Math.abs(state.trackTicks-targetTicks);
  const eyepiece = {x:385,y:52};
  ctx.save();
  ctx.beginPath();
  ctx.arc(eyepiece.x,eyepiece.y,25,0,Math.PI*2);
  ctx.fillStyle='#091a23';
  ctx.fill();
  ctx.strokeStyle='#90afbd';
  ctx.lineWidth=2;
  ctx.stroke();
  if (state.target || atSurface) {
    if (error) ctx.filter='blur('+Math.min(7,1+error*.2)+'px)';
    cross(ctx,eyepiece.x,eyepiece.y,13,'#f7df9d');
  }
  ctx.restore();
}

const viEn = (vi,en) => [vi,en];
const slabLabels = {
  name:viEn('Tia sáng qua bản mặt song song','A light ray through a parallel-sided slab'),
  prompt:viEn('Lắp đèn và đầu dò, tìm tia chuẩn khi chưa có bản rồi đo lại sau khi đưa bản vào.','Mount the ray box and detector, find the reference ray in air, then measure again with the slab inserted.'),
  task:viEn('Giữ nguyên góc tới, đổi bề dày bản và so sánh độ lệch. Ghi góc tới và góc ló để kiểm tra chúng có bằng nhau hay không.','Hold the incidence angle, change the thickness, and compare displacements. Record the incidence and emergence angles to check whether they are equal.'),
  limitations:viEn('Hai mặt bản phẳng song song đặt trong không khí (n = 1). Đầu dò có độ chia 0,01 cm và nhận tia ở vạch gần tâm tia nhất.','The slab has plane parallel faces and is surrounded by air (n = 1). The detector resolves 0.01 cm and responds at the mark closest to the beam center.'),
  instrument:viEn('Vị trí đầu dò trên thước ngang','Detector position on the transverse scale'),
  zero:viEn('Đặt mốc tia chuẩn','Zero on the reference ray')
};
const depthLabels = {
  name:viEn('Độ sâu biểu kiến của vật dưới nước','The apparent depth of an underwater object'),
  prompt:viEn('Đặt mốc mặt thoáng khi bể rỗng, tìm tiêu điểm của vật thật rồi rót chất lỏng để tìm tiêu điểm của ảnh.','Zero the scale at the surface mark with the tank empty, focus on the real object, then fill the tank and focus on the image.'),
  task:viEn('Đọc độ sâu thật và độ sâu biểu kiến cho ít nhất hai chiết suất. Dùng cặp số đo để ước lượng chiết suất.','Read the real and apparent depths for at least two liquid indices. Use each pair to estimate the refractive index.'),
  limitations:viEn('Quan sát gần phương vuông góc qua mặt chất lỏng phẳng. Mỗi vạch thước tương ứng 0,01 m. Ảnh ảo hiện rõ ở vạch gần tiêu điểm nhất.','The microscope looks nearly normal to a plane liquid surface. Each scale division represents 0.01 m. The virtual image is sharpest at the nearest scale mark.'),
  instrument:viEn('Vị trí tiêu điểm kính hiển vi','Microscope focus position'),
  zero:viEn('Đặt mốc mặt thoáng','Zero at the surface mark')
};
const col = (key,vi,en,unit) => ({key,label:viEn(vi,en),unit});
const slabColumns = [
  col('incidenceDeg','Góc tới','Incidence','°'),col('shiftCm','Độ lệch ngang','Lateral displacement','cm'),
  col('bentDeg','Góc trong bản','Angle in the slab','°'),col('emergentDeg','Góc ló','Emergence','°'),
  col('thicknessCm','Bề dày bản','Slab thickness','cm'),col('index','Chiết suất bản','Slab index','')
];
const depthColumns = [
  col('depthM','Độ sâu thật','Real depth','m'),col('apparentM','Độ sâu biểu kiến','Apparent depth','m'),
  col('riseM','Ảnh nâng lên','Image rise','m'),col('ratio','Tỉ số độ sâu','Depth ratio',''),
  col('index','Chiết suất chất lỏng','Liquid index','')
];

function makeBench(mode, host, {getState,dispatch,t}) {
  const isSlab = mode==='slab';
  const controlled = isSlab?'detector':'microscope';
  const labels = isSlab?slabLabels:depthLabels;
  const unit = isSlab?'cm':'m';
  const min = isSlab?minSlabTrack:minDepthTrack;
  const max = isSlab?maxSlabTrack:maxDepthTrack;
  const position = isSlab?slabRail:depthRail;
  const situate = (state,x,y) => isSlab ? (x-entry.x)/slabScale(state)*100 : (y-surfaceY)/depthScale(state);
  const status = isSlab?slabStatus:depthStatus;
  const fields = isSlab ? [
    ['angleDeg',viEn('Góc tới (°)','Incidence angle (°)'),0,65,1,1],
    ['thicknessTicks',viEn('Bề dày bản (cm)','Slab thickness (cm)'),2,1500,1,100],
    ['indexHundredths',viEn('Chiết suất bản','Slab index'),100,180,2,100]
  ] : [
    ['depthTicks',viEn('Độ sâu đặt vật (m)','Object depth (m)'),2,1500,1,100],
    ['indexHundredths',viEn('Chiết suất chất lỏng','Liquid index'),100,180,1,100]
  ];
  const mountActions = isSlab ?
    [['laser',viEn('Lắp đèn tia','Mount ray box')],['detector',viEn('Lắp đầu dò','Mount detector')]] :
    [['microscope',viEn('Lắp kính hiển vi','Mount microscope')],['target',viEn('Đặt vật vào bể','Place object in tank')]];
  const removable = isSlab ? [
    ['power','lit',viEn('Bật đèn','Switch on'),viEn('Tắt đèn','Switch off')],
    ['insert','inserted',viEn('Đưa bản vào','Insert slab'),viEn('Rút bản ra','Remove slab')]
  ] : [['water','wet',viEn('Rót chất lỏng','Fill tank'),viEn('Xả bể','Drain tank')]];
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:2,maximumFractionDigits:2});
  const button = (key,label) => '<button type="button" data-rail-action="'+key+'">'+t(label)+'</button>';
  const field = ([key,caption,from,to,step,scale]) => '<label><span>'+t(caption)+'</span><input type="number" data-rail-field="'+key+
    '" min="'+from/scale+'" max="'+to/scale+'" step="'+step/scale+'" inputmode="decimal"></label>';
  const arrow = (value,label,signature) => '<button type="button" data-rail-step="'+value+'" aria-label="'+t(label)+'">'+signature+'</button>';
  host.innerHTML='<section class="refraction-rail-bench"><div class="refraction-rail-tools">'+mountActions.map(([key,name])=>button(key,name)).join('')+
    removable.map(([key,,name])=>button(key,name)).join('')+'</div><div class="refraction-rail-stage"><canvas width="'+size.width+
    '" height="'+size.height+'" aria-hidden="true"></canvas><button type="button" class="refraction-rail-handle" data-rail-handle role="slider" aria-label="'+
    t(labels.instrument)+'" aria-orientation="'+(isSlab?'horizontal':'vertical')+'" hidden><span aria-hidden="true">'+(isSlab?'↔':'↕')+
    '</span></button></div><div class="refraction-rail-position"><div class="refraction-rail-fine">'+
    arrow(-1,isSlab?viEn('Dịch trái','Slide left'):viEn('Nâng kính','Raise the microscope'),'−')+
    '<label><span>'+t(labels.instrument)+' ('+unit+')</span><input type="number" data-rail-field="trackTicks" step="0.01" inputmode="decimal"></label>'+
    arrow(1,isSlab?viEn('Dịch phải','Slide right'):viEn('Hạ kính','Lower the microscope'),'+')+'</div>'+
    (!isSlab?'<output class="refraction-rail-dry" data-rail-dry hidden></output>':'')+
    '</div><div class="refraction-rail-fields">'+fields.map(field).join('')+'</div><div class="refraction-rail-tools">'+
    button('zero',labels.zero)+button('read',viEn('Đọc số đo','Take reading'))+'</div><p class="refraction-rail-feedback" data-rail-status role="status"></p></section>';
  const local = key => host.querySelector(key);
  const canvas = local('canvas');
  const ctx = canvas.getContext('2d');
  const slider = local('[data-rail-handle]');
  const statusElement = local('[data-rail-status]');
  const dryDisplay = local('[data-rail-dry]');
  const allFields = Object.fromEntries([...host.querySelectorAll('[data-rail-field]')].map(input=>[input.dataset.railField,input]));
  const controls = Object.fromEntries([...host.querySelectorAll('[data-rail-action]')].map(input=>[input.dataset.railAction,input]));
  const steps = [...host.querySelectorAll('[data-rail-step]')];
  const abort = new AbortController();
  const options = {signal:abort.signal};
  let drag = null;
  let spatial = false;

  function draw(state) {
    const view = drag ? {...state,trackTicks:drag.ticks} : state;
    const where = position(state,view.trackTicks);
    slider.style.left=100*where.x/size.width+'%';
    slider.style.top=100*where.y/size.height+'%';
    slider.setAttribute('aria-valuenow',String(view.trackTicks/100));
    slider.setAttribute('aria-valuetext',format.format(view.trackTicks/100)+' '+unit);
    if (!ctx || spatial) return;
    ctx.fillStyle='#122832';
    ctx.fillRect(0,0,size.width,size.height);
    if (isSlab) slabDiagram(ctx,view,t); else depthDiagram(ctx,view,t);
  }

  function paint() {
    const state = getState();
    slider.hidden=!state[controlled];
    slider.setAttribute('aria-valuemin',String(min/100));
    slider.setAttribute('aria-valuemax',String(max(state)/100));
    allFields.trackTicks.min=min/100;
    allFields.trackTicks.max=max(state)/100;
    allFields.trackTicks.value=state.trackTicks/100;
    allFields.trackTicks.disabled=!state[controlled];
    for (const step of steps) step.disabled=!state[controlled] || state.trackTicks===(Number(step.dataset.railStep)<0?min:max(state));
    for (const [key,,,,,scale] of fields) allFields[key].value=state[key]/scale;
    if (!isSlab) allFields.depthTicks.disabled=!state.target;
    for (const [key] of mountActions) controls[key].setAttribute('aria-pressed',String(state[key]));
    for (const [key,property,off,on] of removable) {
      controls[key].setAttribute('aria-pressed',String(state[property]));
      controls[key].textContent=t(state[property]?on:off);
    }
    if (dryDisplay) {
      dryDisplay.hidden=state.dryTicks===null;
      dryDisplay.value=state.dryTicks===null?'':t(viEn('Độ sâu thật đã đọc','Real depth read'))+' · '+format.format(state.dryTicks/100)+' m';
    }
    const message = status(state);
    if (statusElement.dataset.railStatus!==message) {
      statusElement.dataset.railStatus=message;
      statusElement.textContent=t(words[message]);
    }
    draw(state);
  }

  function move(ticks) {
    const state = getState();
    const next = clamp(Math.round(ticks),min,max(state));
    if (next===state.trackTicks) return;
    dispatch({type:'trackTicks',value:next});
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.railAction) dispatch({type:button.dataset.railAction});
    if (button.dataset.railStep) move(getState().trackTicks+Number(button.dataset.railStep));
  },options);
  host.addEventListener('change',event=>{
    const target=event.target;
    const key=target.dataset.railField;
    if (!key) return;
    const scale=key==='trackTicks'?100:fields.find(field=>field[0]===key)[5];
    if (target.value==='' || !target.validity.valid ||
        !dispatch({type:key,value:Math.round(target.valueAsNumber*scale)})) paint();
  },options);
  slider.addEventListener('keydown',event=>{
    const steps={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,PageUp:-10,PageDown:10};
    if (!own(steps,event.key) && event.key!=='Home' && event.key!=='End') return;
    event.preventDefault();
    const state=getState();
    move(event.key==='Home'?min:event.key==='End'?max(state):state.trackTicks+steps[event.key]*(event.shiftKey?10:1));
  },options);
  slider.addEventListener('pointerdown',event=>{
    if (event.button!==0 || drag) return;
    event.preventDefault();
    const box=slider.getBoundingClientRect();
    drag={id:event.pointerId,ticks:getState().trackTicks,dx:event.clientX-box.left-box.width/2,dy:event.clientY-box.top-box.height/2};
    slider.focus({preventScroll:true});
    slider.setPointerCapture(event.pointerId);
  },options);
  slider.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    const box=canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x=(event.clientX-drag.dx-box.left)*size.width/box.width;
    const y=(event.clientY-drag.dy-box.top)*size.height/box.height;
    const state=getState();
    drag.ticks=clamp(Math.round(situate(state,x,y)),min,max(state));
    draw(state);
  },options);
  function finish(event,commit) {
    if (event.pointerId!==drag?.id) return;
    const ticks=drag.ticks;
    drag=null;
    if (commit) move(ticks);
    paint();
  }
  slider.addEventListener('pointerup',event=>finish(event,true),options);
  slider.addEventListener('pointercancel',event=>finish(event,false),options);
  slider.addEventListener('lostpointercapture',event=>finish(event,false),options);
  paint();
  return {paint,setSpatialMode(value) { spatial=Boolean(value); paint(); },destroy:()=>abort.abort()};
}

function practice(id,mode,labels,columns,initial,validate,apply,measure) {
  return {id,...labels,columns,initial,validate,apply,measure,mount:(host,api)=>makeBench(mode,host,api),
    validateReading(state,value) {
      const expected=measure(state);
      return expected!==null && keys(value,expected) && columns.every(({key})=>value[key]===expected[key]);
    }};
}

export const ray_slabPractice = practice('ray_slab','slab',slabLabels,slabColumns,slabInitial,validateSlab,applySlab,measureSlab);
export const apparent_depthPractice = practice('apparent_depth','depth',depthLabels,depthColumns,depthInitial,validateDepth,applyDepth,measureDepth);
export {minSlabTrack,maxSlabTrack,slabExpected,shiftTarget,minDepthTrack,maxDepthTrack,depthFocus};
