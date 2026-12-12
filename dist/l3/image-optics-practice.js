import {evaluateDiscovery} from '../discovery-models.js?v=17';

const rad = Math.PI / 180;
const size = {width:560,height:362};
const parts = ['source','optic','detector'];
const mirrorFocals = [10,15,20,25,30,-10,-15,-20,-25,-30];
const prismEntry = {x:203,y:241};
const mirrorVertex = {x:300,y:111};
const toleranceCm = .25;
const angleAperture = .35;
const isRecord = x => x !== null && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const integer = (x,min,max) => Number.isInteger(x) && x>=min && x<=max;
const round = (x,dp=1) => Number(x.toFixed(dp)) || 0;
const mounted = s => parts.every(key=>s[key]) && s.lit;
const messages = {
  invalid:['Thao tác không phù hợp với dụng cụ.','This action is unavailable for the apparatus.'],
  source:['Đặt nguồn sáng vào giá.','Place the light source in its holder.'],
  optic:['Lắp bộ phận quang học vào giá.','Fit the optical element in its holder.'],
  detector:['Gắn dụng cụ đo vào ray.','Fit the measuring instrument on the scale.'],
  dark:['Bật nguồn sáng trước khi đọc.','Switch on the light before reading.'],
  hitted:['Dụng cụ đã đúng vị trí. Hãy đọc số đo.','The instrument is in place. Take a reading.'],
  ready:['Có thể ghi kết quả vào sổ tay.','The result can now be recorded.'],
  focus:['Vật nằm tại tiêu điểm. Tia phản xạ song song, ảnh ở vô cực.','The object is at the focus. Reflected rays are parallel and the image is at infinity.'],
  behind:['Ảnh ảo. Chuyển sang kim dò thị sai ở sau gương.','Virtual image. Switch to the parallax pin behind the mirror.'],
  front:['Ảnh thật. Chuyển sang màn ở phía trước gương.','Real image. Switch to the screen in front of the mirror.'],
  beyond:['Ảnh nằm ngoài tầm đo của ray. Hãy dời vật hoặc đổi gương.','The image is out of range. Move the object or change the mirror.'],
  moveNear:['Dịch dụng cụ gần gương hơn.','Move the instrument closer to the mirror.'],
  moveFar:['Dịch dụng cụ xa gương hơn.','Move the instrument farther from the mirror.'],
  internal:['Có phản xạ toàn phần ở mặt ra. Xoay lăng kính đến khi thấy tia ló.','Total internal reflection at the exit face. Rotate the prism until the ray emerges.'],
  missed:['Xoay đầu dò theo tia ló để bắt được tín hiệu.','Rotate the detector along the outgoing ray to catch its signal.'],
  asymmetric:['Xoay lăng kính đến khi hai góc trong kính bằng nhau.','Rotate the prism until its two internal angles match.'],
  red:['Đã đọc tia đỏ. Chuyển sang tia tím và chỉnh lại dụng cụ.','Red measured. Select violet and align the optics again.'],
  violet:['Đã đọc tia tím. Chuyển sang tia đỏ và chỉnh lại dụng cụ.','Violet measured. Select red and align the optics again.']
};
const colors = {
  red:{label:['Tia đỏ','Red ray'],hex:'#ff7272',sign:-1},
  violet:{label:['Tia tím','Violet ray'],hex:'#e4a2ff',sign:1}
};
const partStatus = s => !s.source ? messages.source : !s.optic ? messages.optic : !s.detector ? messages.detector : !s.lit ? messages.dark : null;
const ownsColor = color => typeof color === 'string' && Object.hasOwn(colors,color);

function mirrorInitial() {
  return {source:false,optic:false,detector:false,lit:false,focalCm:20,objectTenth:400,heightHalf:10,positionTenth:240,read:false};
}

function physicalBase(s,keys) {
  return isRecord(s) && Object.keys(s).length === keys.length &&
    keys.every(key=>Object.hasOwn(s,key)) &&
    [...parts,'lit'].every(key=>typeof s[key] === 'boolean') && (!s.lit || s.source);
}

export function mirrorGeometry(s) {
  const distance = s.objectTenth/10, height = s.heightHalf/2;
  const result = evaluateDiscovery('mirror',{distance,focal:s.focalCm,height});
  return {...result,distance,height};
}

function mirrorStatus(s) {
  const status = partStatus(s);
  if (status) return status;
  const {image} = mirrorGeometry(s);
  if (image === null) return messages.focus;
  const position = s.positionTenth/10;
  if (image < 0 && position>0) return messages.behind;
  if (image > 0 && position<0) return messages.front;
  if (image > 120+toleranceCm || image < -100-toleranceCm) return messages.beyond;
  const error = Math.abs(position) - Math.abs(image);
  if (error > toleranceCm) return messages.moveNear;
  if (error < -toleranceCm) return messages.moveFar;
  return s.read ? messages.ready : messages.hitted;
}

function mirrorValid(s) {
  return physicalBase(s,['source','optic','detector','lit','focalCm','objectTenth','heightHalf','positionTenth','read']) &&
    mirrorFocals.includes(s.focalCm) && integer(s.objectTenth,80,800) && integer(s.heightHalf,4,20) &&
    integer(s.positionTenth,-1000,1200) && Math.abs(s.positionTenth)>=10 &&
    typeof s.read === 'boolean' && (!s.read || mirrorStatus(s) === messages.ready);
}

function mirrorApply(s,a) {
  if (!mirrorValid(s) || !isRecord(a)) return {message:messages.invalid};
  const change = patch => ({state:{...s,...patch,read:false}});
  switch (a.type) {
    case 'fit':
      if (parts.includes(a.part)) return change({[a.part]:!s[a.part],lit:s.lit&&a.part!=='source'});
      break;
    case 'power':
      return s.source ? change({lit:!s.lit}) : {message:messages.source};
    case 'focalCm':
      if (s.optic && mirrorFocals.includes(a.value)) return change({focalCm:a.value});
      break;
    case 'heightHalf':
      if (s.source && integer(a.value,4,20)) return change({heightHalf:a.value});
      break;
    case 'objectTenth':
      if (s.source && integer(a.value,80,800)) return a.value===s.objectTenth ? {state:s} : change({objectTenth:a.value});
      break;
    case 'positionTenth':
      if (s.detector && integer(a.value,-1000,1200) && Math.abs(a.value)>=10 &&
          Math.sign(a.value)===Math.sign(s.positionTenth)) {
        return a.value===s.positionTenth ? {state:s} : change({positionTenth:a.value});
      }
      break;
    case 'instrument':
      if (s.detector && [1,-1].includes(a.value)) return change({positionTenth:a.value===1 ?
        Math.abs(s.positionTenth) : -Math.min(1000,Math.abs(s.positionTenth))});
      break;
    case 'read': {
      const status = mirrorStatus(s);
      return status===messages.hitted || status===messages.ready
        ? {state:{...s,read:true},message:messages.ready} : {message:status};
    }
  }
  return {message:messages.invalid};
}

function mirrorMeasure(s) {
  if (!mirrorValid(s) || !s.read) return null;
  const {distance,height} = mirrorGeometry(s);
  const imageCm = s.positionTenth/10;
  const magnification = -imageCm/distance;
  return {objectCm:distance,imageCm,focalCm:s.focalCm,objectHeightCm:height,
    magnification:round(magnification,3),imageHeightCm:round(height*magnification,2)};
}

function prismInitial() {
  return {source:false,optic:false,detector:false,lit:false,apexDeg:50,indexPct:150,dispersionMils:40,
    incidenceTenth:350,detectorTenth:250,color:'red',red:null,violet:null};
}

/** Snell geometry at both air/glass interfaces. The two inward refraction angles sum to A. */
export function prismTrace(s,color=s.color,incidenceTenth=s.incidenceTenth) {
  const n = s.indexPct/100 + colors[color].sign*s.dispersionMils/2000;
  const incidence = incidenceTenth/10;
  const first = Math.asin(Math.sin(incidence*rad)/n)/rad;
  const second = s.apexDeg - first;
  const exitSine = n*Math.sin(second*rad);
  if (exitSine > 1 + 1e-12) return {incidence,first,second,delta:null};
  const emerge = Math.asin(Math.min(1,exitSine))/rad;
  return {incidence,first,second,delta:incidence + emerge - s.apexDeg};
}

function prismReadStatus(s,sample,color=s.color) {
  const trace = prismTrace(s,color,sample.incidenceTenth);
  if (trace.delta===null) return messages.internal;
  if (Math.abs(trace.delta-sample.detectorTenth/10)>angleAperture+1e-10) return messages.missed;
  if (Math.abs(trace.first-trace.second)>.18+1e-10) return messages.asymmetric;
  return null;
}

function validObservation(s,sample,color) {
  return sample===null || (isRecord(sample) && Object.keys(sample).length===2 &&
    integer(sample.incidenceTenth,0,895) && integer(sample.detectorTenth,0,1100) &&
    !prismReadStatus(s,sample,color));
}

function prismValid(s) {
  return physicalBase(s,['source','optic','detector','lit','apexDeg','indexPct','dispersionMils','incidenceTenth','detectorTenth','color','red','violet']) &&
    integer(s.apexDeg,20,70) && integer(s.indexPct,130,170) && integer(s.dispersionMils,0,80) && s.dispersionMils%5===0 &&
    integer(s.incidenceTenth,0,895) && integer(s.detectorTenth,0,1100) && ownsColor(s.color) &&
    (s.red===null && s.violet===null || parts.every(key=>s[key])) &&
    validObservation(s,s.red,'red') && validObservation(s,s.violet,'violet');
}

function currentPrismObservation(s) {
  const sample = s[s.color];
  return sample && sample.incidenceTenth === s.incidenceTenth && sample.detectorTenth === s.detectorTenth;
}

function prismStatus(s) {
  return partStatus(s) || prismReadStatus(s,s) ||
    (s.red && s.violet && currentPrismObservation(s) ? messages.ready : messages.hitted);
}

function prismApply(s,a) {
  if (!prismValid(s) || !isRecord(a)) return {message:messages.invalid};
  const set = patch => ({state:{...s,...patch}});
  const renew = patch => set({...patch,red:null,violet:null});
  switch (a.type) {
    case 'fit':
      if (parts.includes(a.part)) return renew({[a.part]:!s[a.part],lit:s.lit&&a.part!=='source'});
      break;
    case 'power':
      return s.source ? set({lit:!s.lit}) : {message:messages.source};
    case 'color':
      if (ownsColor(a.value)) return set({color:a.value});
      break;
    case 'apexDeg':
      if (s.optic && integer(a.value,20,70)) return a.value===s.apexDeg ? {state:s} : renew({apexDeg:a.value});
      break;
    case 'indexPct':
      if (s.optic && integer(a.value,130,170)) return a.value===s.indexPct ? {state:s} : renew({indexPct:a.value});
      break;
    case 'dispersionMils':
      if (s.optic && integer(a.value,0,80) && a.value%5===0) return a.value===s.dispersionMils ? {state:s} : renew({dispersionMils:a.value});
      break;
    case 'incidenceTenth':
      if (s.optic && integer(a.value,0,895)) return set({incidenceTenth:a.value});
      break;
    case 'detectorTenth':
      if (s.detector && integer(a.value,0,1100)) return set({detectorTenth:a.value});
      break;
    case 'read': {
      const stop = partStatus(s) || prismReadStatus(s,s);
      if (stop) return {message:stop};
      const state = {...s,[s.color]:{incidenceTenth:s.incidenceTenth,detectorTenth:s.detectorTenth}};
      return {state,message:state.red && state.violet ? messages.ready : messages[s.color]};
    }
  }
  return {message:messages.invalid};
}

function prismMeasure(s) {
  if (!prismValid(s) || !mounted(s) || !s.red || !s.violet || !currentPrismObservation(s)) return null;
  const redDeg = round(prismTrace(s,'red',s.red.incidenceTenth).delta);
  const violetDeg = round(prismTrace(s,'violet',s.violet.incidenceTenth).delta);
  return {dispersion:s.dispersionMils/1000,spreadDeg:round(violetDeg-redDeg),apexDeg:s.apexDeg,
    averageIndex:s.indexPct/100,redDeg,violetDeg,redIncidenceDeg:s.red.incidenceTenth/10,violetIncidenceDeg:s.violet.incidenceTenth/10};
}

function pointAt(p,r,angle) {
  return {x:p.x+r*Math.cos(angle*rad),y:p.y-r*Math.sin(angle*rad)};
}

function line(ctx,a,b,color,width=1,dash=[]) {
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
  ctx.setLineDash([]);
}

function traceArc(ctx,pivot,radius,min,max) {
  ctx.beginPath();
  ctx.arc(pivot.x,pivot.y,radius,-max*rad,-min*rad);
  ctx.strokeStyle='#698499';
  ctx.lineWidth=2;
  ctx.stroke();
  for (let a=min;a<=max;a+=10) {
    line(ctx,pointAt(pivot,radius-2,a),pointAt(pivot,radius+4,a),'#a4bdce');
    if (a%20===0) {
      const mark = pointAt(pivot,radius+17,a);
      ctx.fillStyle='#c9e5f2';
      ctx.font='600 14px system-ui';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText(a+'°',mark.x,mark.y);
    }
  }
}

function positionX(cm) {
  return mirrorVertex.x-2.05*cm;
}

function drawMirror(ctx,s) {
  const y = mirrorVertex.y, x = mirrorVertex.x;
  line(ctx,{x:28,y},{x:530,y},'#496b85',1,[6,5]);
  for (const axis of [228,329]) {
    line(ctx,{x:39,y:axis},{x:517,y:axis},'#3e5f71',3);
    for (let cm=-100;cm<=120;cm+=20) {
      const pos=positionX(cm);
      line(ctx,{x:pos,y:axis-5},{x:pos,y:axis+5},'#9cb4c0');
      ctx.fillStyle='#cfdfed';
      ctx.font='14px system-ui';
      ctx.textAlign='center';
      ctx.fillText(String(cm),pos,axis+22);
    }
  }
  for (const axis of [228,329]) {
    ctx.fillStyle='#9ec3d4';
    ctx.textAlign='end';
    ctx.fillText('cm',538,axis+20);
  }
  if (s.optic) {
    const curve = Math.sign(s.focalCm)*24;
    ctx.beginPath();
    ctx.moveTo(x-curve*.6,y-46);
    ctx.quadraticCurveTo(x+curve,y,x-curve*.6,y+46);
    ctx.strokeStyle='#b9dded';
    ctx.lineWidth=5;
    ctx.stroke();
    ctx.fillStyle='#9ec3d4';
    ctx.textAlign='center';
    ctx.fillText('F',positionX(s.focalCm),y+18);
  }
  if (!s.source) return;
  const {distance,height,image,imageHeight} = mirrorGeometry(s);
  const object = {x:positionX(distance),y:y-height*4};
  line(ctx,{x:object.x,y},object,s.lit?'#ffdb88':'#a2b4c4',4);
  line(ctx,{x:object.x-5,y:object.y+6},object,'#ffdb88',2);
  line(ctx,{x:object.x+5,y:object.y+6},object,'#ffdb88',2);
  if (s.detector) {
    const pos = positionX(s.positionTenth/10);
    if (s.positionTenth>0) line(ctx,{x:pos,y:y-52},{x:pos,y:y+69},'#87d3ca',5);
    else line(ctx,{x:pos,y:y-12},{x:pos,y:y+40},'#87d3ca',3,[5,3]);
  }
  if (!s.lit || !s.optic) return;
  const stop = s.detector && s.positionTenth>0 ? s.positionTenth/10 : 120;
  for (const offset of [-28,0,27]) {
    const bounce = {x,y:y+offset};
    line(ctx,object,bounce,'#f0cf81',1.8);
    const slope = image===null ? 4*height/distance : (y-imageHeight*4-bounce.y)/image;
    line(ctx,bounce,{x:positionX(stop),y:bounce.y+slope*stop},'#f0cf81',1.8);
    if (image!==null && image<0) {
      const visible = Math.max(-110,image);
      line(ctx,bounce,{x:positionX(visible),y:bounce.y+slope*visible},'#9eaec2',1,[5,6]);
    }
  }
  if (s.detector && (mirrorStatus(s)===messages.ready || mirrorStatus(s)===messages.hitted)) {
    line(ctx,{x:positionX(s.positionTenth/10),y},{x:positionX(s.positionTenth/10),y:y-imageHeight*4},'#b3ffed',4);
  }
}

function prismExit(s,trace) {
  const apex = pointAt(prismEntry,-32,trace.incidence+90);
  const normal = trace.incidence-s.apexDeg;
  const relative = (apex.x-prismEntry.x)*Math.cos(normal*rad)-(apex.y-prismEntry.y)*Math.sin(normal*rad);
  return pointAt(prismEntry,relative/Math.cos(trace.second*rad),trace.incidence-trace.first);
}

function drawPrism(ctx,s) {
  const trace = prismTrace(s);
  const exit = prismExit(s,trace);
  const apex = pointAt(prismEntry,-32,trace.incidence+90);
  const color = colors[s.color].hex;
  if (s.detector) traceArc(ctx,exit,124,0,110);
  if (s.source) {
    ctx.fillStyle=s.lit?'#c4dee4':'#668895';
    ctx.fillRect(66,prismEntry.y-9,35,18);
  }
  if (s.optic) {
    const base1 = pointAt(prismEntry,32,trace.incidence+90);
    const base2 = pointAt(apex,100,trace.incidence-s.apexDeg+90);
    ctx.beginPath();
    ctx.moveTo(apex.x,apex.y);
    ctx.lineTo(base1.x,base1.y);
    ctx.lineTo(base2.x,base2.y);
    ctx.closePath();
    ctx.fillStyle='#2f5e7990';
    ctx.fill();
    ctx.strokeStyle='#a3e0f1';
    ctx.lineWidth=2;
    ctx.stroke();
  }
  if (!s.lit) return;
  if (!s.optic) {
    line(ctx,{x:100,y:prismEntry.y},{x:502,y:prismEntry.y},color,3);
    return;
  }
  line(ctx,{x:100,y:prismEntry.y},prismEntry,color,3);
  line(ctx,prismEntry,exit,color,3);
  if (trace.delta!==null) line(ctx,exit,pointAt(exit,124,trace.delta),color,3);
}

const dialLabels = {
  objectTenth:['Vị trí vật d','Object distance d'],
  positionTenth:['Vị trí dụng cụ đo d′','Instrument distance d′'],
  incidenceTenth:['Góc xoay lăng kính (góc tới)','Prism rotation (incidence)'],
  detectorTenth:['Hướng đầu dò','Detector heading']
};

function dialPosition(key,s) {
  if (key==='objectTenth') return {x:positionX(s.objectTenth/10),y:221};
  if (key==='positionTenth') return {x:positionX(s.positionTenth/10),y:319};
  const trace=prismTrace(s);
  if (key==='incidenceTenth') return pointAt(prismEntry,52,s.incidenceTenth/10);
  return pointAt(prismExit(s,trace),124,s.detectorTenth/10);
}

function dialLimits(key,s) {
  if (key==='objectTenth') return [80,800];
  if (key==='positionTenth') return s.positionTenth>0 ? [10,1200] : [-1000,-10];
  return key==='incidenceTenth' ? [0,895] : [0,1100];
}

const range = (min,max,step=1) => Array.from({length:Math.floor((max-min)/step)+1},(_,i)=>min+i*step);
const clamp = (x,min,max) => Math.min(max,Math.max(min,x));

function mount(isMirror,host,{getState,dispatch,t}) {
  const abort=new AbortController();
  const options={signal:abort.signal};
  const keys=isMirror ? ['objectTenth','positionTenth'] : ['incidenceTenth','detectorTenth'];
  const unit=isMirror?' cm':'°';
  const setup=isMirror ? [['Vật sáng','Illuminated object'],['Gương cầu','Spherical mirror'],['Màn hoặc kim thị sai','Screen or parallax pin']]
    : [['Nguồn sáng','Light source'],['Lăng kính','Prism'],['Đầu dò trên cung','Detector on the arc']];
  const setting=(key,label,values,scale=1)=>'<label>'+t(label)+' <select data-image-setting="'+key+'">'+values.map(v=>
    '<option value="'+v+'">'+String(v/scale)+'</option>').join('')+'</select></label>';
  const button=(type,value,copy)=>'<button type="button" data-image-action="'+type+'" data-value="'+value+'">'+t(copy)+'</button>';
  const stepButton=(key,value,copy,symbol)=>'<button type="button" data-image-action="'+key+'" data-value="'+value+
    '" aria-label="'+t(copy)+'">'+symbol+'</button>';
  const dial=key=>'<div class="image-dial"><span>'+t(dialLabels[key])+'</span><div>'+
    stepButton(key,-1,['Giảm','Decrease'],'−')+'<input type="number" step="0.1" data-image-readout="'+key+'" aria-label="'+
      t(dialLabels[key])+unit+'" inputmode="decimal"><span aria-hidden="true">'+unit+'</span>'+
    stepButton(key,1,['Tăng','Increase'],'+')+'</div></div>';
  host.innerHTML='<div class="image-bench"><div class="image-tools">'+parts.map((key,i)=>button('fit',key,setup[i])).join('')+
    '</div><div class="image-stage"><canvas width="'+size.width+'" height="'+size.height+'" aria-hidden="true"></canvas>'+
    keys.map(key=>'<button type="button" role="slider" data-image-handle="'+key+'" aria-label="'+t(dialLabels[key])+'">'+
      (key==='positionTenth'||key==='detectorTenth'?'⊙':'↔')+'</button>').join('')+'</div>'+
    '<div class="image-readouts">'+keys.map(dial).join('')+'</div><div class="image-tools">'+
    (isMirror ? setting('focalCm',['Tiêu cự gương (cm)','Mirror focal length (cm)'],mirrorFocals)+
      setting('heightHalf',['Chiều cao vật (cm)','Object height (cm)'],range(4,20),2)+
      button('instrument',1,['Màn hứng ảnh','Image screen'])+button('instrument',-1,['Kim thị sai','Parallax pin'])
      : setting('apexDeg',['Góc chiết quang (°)','Apex angle (°)'],range(20,70))+
      setting('indexPct',['Chiết suất trung tâm','Mean index'],range(130,170),100)+
      setting('dispersionMils',['Độ chênh chiết suất','Index difference'],range(0,80,5),1000)+
      Object.entries(colors).map(([key,c])=>button('color',key,c.label)).join(''))+
    '</div>'+(!isMirror?'<p class="image-angles" data-image-angles></p>':'')+
    '<div class="image-tools">'+button('power','x',['Bật nguồn','Switch on'])+
    button('read','x',['Đọc số đo','Take a reading'])+'</div><p class="image-feedback" role="status"></p></div>';
  const q=sel=>host.querySelector(sel);
  const canvas=q('canvas'), ctx=canvas.getContext('2d');
  const controls=Array.from(host.querySelectorAll('[data-image-action]'));
  const handles=Array.from(host.querySelectorAll('[data-image-handle]'));
  const locale=t(['vi-VN','en-US']);
  const print=new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1});
  const settings=Array.from(host.querySelectorAll('[data-image-setting]'));
  const fitted=(key,s)=>key==='objectTenth'?s.source:key==='incidenceTenth'?s.optic:s.detector;
  let drag=null;

  const feedback=q('.image-feedback');
  function paint() {
    const state=getState();
    const gfx=drag?.value!==undefined ? {...state,[drag.key]:drag.value} : state;
    if (ctx) {
      ctx.fillStyle='#172b3d';
      ctx.fillRect(0,0,size.width,size.height);
      (isMirror?drawMirror:drawPrism)(ctx,gfx);
    }
    for (const handle of handles) {
      const key=handle.dataset.imageHandle;
      const {x,y}=dialPosition(key,gfx);
      const [min,max]=dialLimits(key,gfx);
      const val=gfx[key]/10;
      handle.hidden=!fitted(key,state);
      handle.style.left=(x/size.width*100)+'%';
      handle.style.top=(y/size.height*100)+'%';
      handle.setAttribute('aria-valuemin',String(min/10));
      handle.setAttribute('aria-valuemax',String(max/10));
      handle.setAttribute('aria-valuenow',String(val));
      handle.setAttribute('aria-valuetext',print.format(val)+unit);
      const input=q('[data-image-readout='+key+']');
      input.disabled=handle.hidden;
      input.min=String(min/10);
      input.max=String(max/10);
      input.value=handle.hidden?'':String(val);
    }
    for (const select of settings) {
      const key=select.dataset.imageSetting;
      select.value=state[key];
      select.disabled=key==='heightHalf'?!state.source:!state.optic;
    }
    for (const c of controls) {
      const kind=c.dataset.imageAction, v=c.dataset.value;
      if (kind==='fit') c.setAttribute('aria-pressed',String(state[v]));
      if (kind==='instrument') {
        c.disabled=!state.detector;
        c.setAttribute('aria-pressed',String(Math.sign(state.positionTenth)===Number(v)));
      }
      if (kind==='color') c.setAttribute('aria-pressed',String(state.color===v));
      if (kind==='power') {
        c.textContent=t(state.lit?['Tắt nguồn','Switch off']:['Bật nguồn','Switch on']);
        c.setAttribute('aria-pressed',String(state.lit));
      }
      if (keys.includes(kind)) {
        const [min,max]=dialLimits(kind,state);
        c.disabled=!fitted(kind,state)||(Number(v)<0?state[kind]===min:state[kind]===max);
      }
    }
    if (!isMirror) {
      const trace=prismTrace(gfx);
      const node=q('[data-image-angles]');
      node.hidden=!(state.source&&state.optic&&state.lit);
      if (!node.hidden) node.textContent='r₁ '+print.format(trace.first)+'° · r₂ '+print.format(trace.second)+'°';
    }
    feedback.textContent=t((isMirror?mirrorStatus:prismStatus)(state));
  }

  const adjust=(key,value)=>{
    const state=getState();
    const [min,max]=dialLimits(key,state);
    dispatch({type:key,value:clamp(value,min,max)});
  };
  host.addEventListener('click',e=>{
    const c=e.target.closest('[data-image-action]');
    if (!c || !host.contains(c)) return;
    const type=c.dataset.imageAction,value=c.dataset.value;
    if (keys.includes(type)) adjust(type,getState()[type]+Number(value));
    else dispatch({type,part:value,value:type==='instrument'?Number(value):value});
  },options);
  host.addEventListener('change',e=>{
    const key=e.target.dataset.imageSetting;
    if (key && !dispatch({type:key,value:Number(e.target.value)})) paint();
    const dial=e.target.dataset.imageReadout;
    if (dial && (!Number.isFinite(e.target.valueAsNumber) || !dispatch({type:dial,value:Math.round(e.target.valueAsNumber*10)}))) paint();
  },options);

  for (const handle of handles) {
    const key=handle.dataset.imageHandle;
    handle.addEventListener('keydown',e=>{
      const multiplier={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[e.key];
      if (!multiplier && !['Home','End'].includes(e.key)) return;
      e.preventDefault();
      const state=getState(), [min,max]=dialLimits(key,state);
      adjust(key,e.key==='Home'?min:e.key==='End'?max:state[key]+multiplier*(e.shiftKey?10:1));
    },options);
    handle.addEventListener('pointerdown',e=>{
      if (drag || e.button!==0) return;
      e.preventDefault();
      handle.focus({preventScroll:true});
      drag={key,id:e.pointerId,x:e.clientX,y:e.clientY};
      handle.setPointerCapture(e.pointerId);
    },options);
    handle.addEventListener('pointermove',e=>{
      if (e.pointerId!==drag?.id || drag.value===undefined && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3) return;
      const rect=canvas.getBoundingClientRect();
      const x=(e.clientX-rect.left)*size.width/rect.width;
      const y=(e.clientY-rect.top)*size.height/rect.height;
      const state=getState(), [min,max]=dialLimits(key,state);
      const pivot=key==='detectorTenth'?prismExit(state,prismTrace(state)):prismEntry;
      const chosen=isMirror?(mirrorVertex.x-x)*10/2.05:Math.atan2(pivot.y-y,x-pivot.x)/rad*10;
      drag.value=clamp(Math.round(chosen),min,max);
      paint();
    },options);
    function end(e,commit) {
      if (e.pointerId!==drag?.id) return;
      const value=drag.value;
      drag=null;
      if (commit && value!==undefined) adjust(key,value);
      paint();
    }
    handle.addEventListener('pointerup',e=>end(e,true),options);
    handle.addEventListener('pointercancel',e=>end(e,false),options);
    handle.addEventListener('lostpointercapture',e=>end(e,false),options);
  }
  paint();
  return {paint,destroy:()=>abort.abort()};
}

function practice(id,meta,columns,core,isMirror) {
  return {id,...meta,columns,...core,mount:(host,api)=>mount(isMirror,host,api),validateReading(s,row) {
    const expected=core.measure(s);
    return !!expected && isRecord(row) && Object.keys(row).length===columns.length &&
      columns.every(({key})=>Object.hasOwn(row,key) && row[key]===expected[key]);
  }};
}
const column=(key,label,unit='')=>({key,label,unit});
export const mirrorPractice=practice('mirror',{
  name:['Gương cầu','Spherical mirrors'],
  prompt:['Đặt vật sáng, gương và dụng cụ đo. Dịch vật, đưa màn đến ảnh thật hoặc dùng kim thị sai để tìm vị trí ảnh ảo.',
    'Fit the bright object, mirror and measuring tool. Move the object, focus a real image on the screen or locate a virtual image with the parallax pin.'],
  task:['Đo với vật ngoài và trong tiêu cự gương lõm rồi lặp lại với gương lồi. So sánh dấu khoảng cách ảnh và chiều ảnh.',
    'Compare object placements outside and inside the concave mirror focal length, then repeat with a convex mirror. Compare image signs and orientation.'],
  limitations:['Xấp xỉ gần trục. Sơ đồ chiếu các dụng cụ lên cùng mặt phẳng. Khoảng cách ảnh dương ở trước gương, âm ở sau gương. Ray chia 0,1 cm, dung sai hội tụ 0,25 cm.',
    'Paraxial approximation. The diagram projects the instruments onto one plane. Image distance is positive in front of the mirror and negative behind it. Scale marks are 0.1 cm, with 0.25 cm alignment tolerance.']
},[
  column('objectCm',['Khoảng cách vật','Object distance'],'cm'),column('imageCm',['Khoảng cách ảnh có dấu','Signed image distance'],'cm'),
  column('focalCm',['Tiêu cự gương','Focal length'],'cm'),column('objectHeightCm',['Chiều cao vật','Object height'],'cm'),
  column('magnification',['Độ phóng đại có dấu','Signed magnification']),column('imageHeightCm',['Chiều cao ảnh có dấu','Signed image height'],'cm')
],{initial:mirrorInitial,apply:mirrorApply,validate:mirrorValid,measure:mirrorMeasure},true);

export const prismPractice=practice('prism',{
  name:['Tán sắc qua lăng kính','Dispersion through a prism'],
  prompt:['Lắp nguồn, lăng kính và đầu dò. Xoay lăng kính cho hai góc trong kính bằng nhau, đưa đầu dò trúng tia ló rồi đọc từng màu.',
    'Fit the light source, prism and detector. Rotate the prism to match the internal angles, then aim the detector at the outgoing ray for each colour.'],
  task:['Đo lần lượt tia đỏ và tím tại lệch cực tiểu. Đổi độ chênh chiết suất rồi lặp lại để xem độ tách màu thay đổi thế nào.',
    'Measure red and violet separately at minimum deviation. Change the index difference and repeat to compare their angular separation.'],
  limitations:['Mỗi màu đo ở điều kiện lệch cực tiểu riêng. Góc chia 0,1°. Đầu dò cần cách tia ló không quá 0,35° và hai góc trong kính lệch nhau tối đa 0,18°.',
    'Each colour is measured at its own minimum-deviation setting. Angles read to 0.1°. The detector must be within 0.35° of the outgoing ray and the internal angles within 0.18° of each other.']
},[
  column('dispersion',['Độ chênh chiết suất','Index difference']),column('spreadDeg',['Độ tách màu','Angular separation'],'°'),
  column('apexDeg',['Góc chiết quang','Apex angle'],'°'),column('averageIndex',['Chiết suất trung tâm','Mean index']),
  column('redDeg',['Độ lệch tia đỏ','Red deviation'],'°'),column('violetDeg',['Độ lệch tia tím','Violet deviation'],'°'),
  column('redIncidenceDeg',['Góc tới của tia đỏ','Red incidence'],'°'),column('violetIncidenceDeg',['Góc tới của tia tím','Violet incidence'],'°')
],{initial:prismInitial,apply:prismApply,validate:prismValid,measure:prismMeasure},false);
