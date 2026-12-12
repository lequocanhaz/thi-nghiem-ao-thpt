import {evaluate} from '../models.js?v=74';
import {slitLightColor} from './slit-optics-practice.js?v=103';

const radians=Math.PI/180;
const apertureDeg=.5;
const keys=['plate','detector','lit','lines','wavelengthNm','order','bearingTenth','read'];
const statusCopy={
  fit:['Lắp bản cách tử và đầu dò lên bàn.','Fit the grating plate and the detector.'],
  dark:['Bật nguồn đơn sắc.','Switch on the monochromatic source.'],
  absent:['Bậc phổ đã chọn không tồn tại với bước sóng và bản cách tử này.','This order is absent for the current wavelength and grating.'],
  miss:['Dịch đầu dò dọc cung chia độ đến khi nhận được cực đại đã chọn.','Move the detector along the scale until it catches the selected order.'],
  aligned:['Đầu dò nhận được cực đại. Đọc vạch chia góc.','The detector has caught the maximum. Read the angle scale.'],
  ready:['Đã đọc góc. Có thể ghi số đo vào sổ tay.','Angle read. Record the measurement in the notebook.'],
  invalid:['Thiết lập nằm ngoài tầm dụng cụ.','This setting is outside the instrument range.']
};
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const initial=()=>({plate:false,detector:false,lit:false,lines:500,wavelengthNm:550,order:1,bearingTenth:400,read:false});

export function diffractionOrder(s,order=s.order) {
  return evaluate('grating',{lines:s.lines,wavelength:s.wavelengthNm,order});
}

export function hasGratingSignal(s) {
  const {angle}=diffractionOrder(s);
  return s.plate&&s.detector&&s.lit&&angle!==null&&Math.abs(angle-s.bearingTenth/10)<=apertureDeg+1e-9;
}

function status(s) {
  if(!s.plate||!s.detector) return statusCopy.fit;
  if(!s.lit) return statusCopy.dark;
  if(diffractionOrder(s).angle===null) return statusCopy.absent;
  if(!hasGratingSignal(s)) return statusCopy.miss;
  return s.read?statusCopy.ready:statusCopy.aligned;
}

function validate(s) {
  return plain(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&
    ['plate','detector','lit','read'].every(key=>typeof s[key]==='boolean')&&integer(s.lines,100,1000)&&s.lines%10===0&&
    integer(s.wavelengthNm,380,750)&&s.wavelengthNm%10===0&&integer(s.order,1,3)&&integer(s.bearingTenth,0,900)&&
    (!s.read||hasGratingSignal(s));
}

function apply(s,action) {
  if(!validate(s)||!plain(action)) return {message:statusCopy.invalid};
  const {type,value}=action;
  const change=(key,next)=>s[key]===next?{state:s}:{state:{...s,[key]:next,read:false}};
  switch(type) {
    case 'plate': return change('plate',!s.plate);
    case 'detector': return change('detector',!s.detector);
    case 'light': return change('lit',!s.lit);
    case 'lines': if(s.plate&&integer(value,100,1000)&&value%10===0) return change(type,value); break;
    case 'wavelengthNm': if(integer(value,380,750)&&value%10===0) return change(type,value); break;
    case 'order': if(s.plate&&integer(value,1,3)) return change(type,value); break;
    case 'bearingTenth': if(s.detector&&integer(value,0,900)) return change(type,value); break;
    case 'read': return hasGratingSignal(s)?{state:{...s,read:true},message:statusCopy.ready}:{message:status(s)};
  }
  return {message:statusCopy.invalid};
}

function measure(s) {
  if(!validate(s)||!s.read) return null;
  const angleDeg=s.bearingTenth/10;
  const {spacing}=diffractionOrder(s);
  const measuredWavelengthNm=Number((spacing*1000*Math.sin(angleDeg*radians)/s.order).toFixed(1));
  return {linesPerMm:s.lines,wavelengthNm:s.wavelengthNm,order:s.order,angleDeg,
    spacingUm:Number(spacing.toFixed(4)),measuredWavelengthNm};
}

const frame={width:640,height:322,x:235,y:160,radius:134};
function point(angle,r=frame.radius) {
  return {x:frame.x+r*Math.cos(angle*radians),y:frame.y-r*Math.sin(angle*radians)};
}

function draw(ctx,s) {
  ctx.fillStyle='#132937';
  ctx.fillRect(0,0,frame.width,frame.height);
  function line(from,to,colour,width=2) {
    ctx.strokeStyle=colour;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(from.x,from.y);
    ctx.lineTo(to.x,to.y);
    ctx.stroke();
  }
  ctx.strokeStyle='#6c9ca3';
  ctx.beginPath();
  ctx.arc(frame.x,frame.y,frame.radius,-Math.PI/2,0);
  ctx.stroke();
  for(let d=0;d<=90;d+=5) {
    const major=d%15===0;
    line(point(d,frame.radius),point(d,frame.radius-(major?9:5)),'#92b8c0');
    if(major) {
      const p=point(d,frame.radius+18);
      ctx.fillStyle='#b6d8df';
      ctx.textAlign='center';
      ctx.font='13px system-ui';
      ctx.fillText(d+'°',p.x,p.y+3);
    }
  }
  ctx.fillStyle='#446c86';
  ctx.fillRect(76,frame.y-16,45,32);
  const origin=point(0,0), color=slitLightColor(s.wavelengthNm);
  if(s.plate) {
    ctx.fillStyle='#a5c8d0';
    ctx.fillRect(frame.x-5,frame.y-39,10,78);
    for(let y=frame.y-36;y<frame.y+37;y+=6) line({x:frame.x-4,y},{x:frame.x+4,y},'#315b71',1);
  }
  if(s.lit) {
    const start={x:121,y:frame.y};
    line(start,s.plate?origin:point(0,frame.radius+32),color,3);
    if(s.plate) {
      ctx.globalAlpha=.55;
      line(origin,point(0,frame.radius+36),color);
      for(let m=1;m<=3;m++) {
        const {angle}=diffractionOrder(s,m);
        if(angle===null) continue;
        ctx.globalAlpha=m===s.order?1:.32;
        line(origin,point(angle,frame.radius+7),color,m===s.order?3:1.5);
        ctx.globalAlpha=.27;
        line(origin,point(-angle,frame.radius+7),color,1.5);
      }
      ctx.globalAlpha=1;
    }
  }
}

function mount(host,{getState,dispatch,t}) {
  const abort=new AbortController(),options={signal:abort.signal};
  const button=(type,label)=>`<button type="button" data-grating-control="${type}">${t(label)}</button>`;
  const input=(key,label,min,max,step)=>`<label>${t(label)} <input type="number" data-grating-setting="${key}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`;
  host.innerHTML=`<div class="grating-bench">
    <div class="grating-controls">${button('plate',['Lắp bản cách tử','Fit grating'])}${button('detector',['Lắp đầu dò','Fit detector'])}${button('light',['Bật nguồn','Switch on'])}</div>
    <div class="grating-stage"><canvas width="${frame.width}" height="${frame.height}" aria-hidden="true"></canvas>
      <button type="button" role="slider" data-grating-receiver aria-label="${t(['Góc đầu dò','Detector angle'])}" aria-valuemin="0" aria-valuemax="90" hidden>⊙</button></div>
    <div class="grating-controls">${input('lines',['Mật độ vạch (vạch/mm)','Line density (lines/mm)'],100,1000,10)}
      ${input('wavelengthNm',['Bước sóng nguồn (nm)','Source wavelength (nm)'],380,750,10)}
      <label>${t(['Bậc phổ dương','Positive diffraction order'])} <select data-grating-setting="order"><option>1</option><option>2</option><option>3</option></select></label>
      ${input('bearingTenth',['Góc đầu dò (°)','Detector angle (°)'],0,90,.1)}</div>
    <div class="grating-controls">${button('read',['Đọc góc','Read angle'])}</div>
    <p role="status" data-grating-feedback></p></div>`;
  const q=selector=>host.querySelector(selector);
  const canvas=q('canvas'),ctx=canvas.getContext('2d');
  const receiver=q('[data-grating-receiver]'), feedback=q('[data-grating-feedback]');
  const controls=[...host.querySelectorAll('[data-grating-control]')];
  const fields=[...host.querySelectorAll('[data-grating-setting]')];
  const label=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  let drag;
  function paint() {
    const s=getState(), shown=drag?.value===undefined?s:{...s,bearingTenth:drag.value,read:false};
    if(ctx) draw(ctx,shown);
    receiver.hidden=!s.detector;
    const bearing=shown.bearingTenth/10;
    const location=point(bearing);
    receiver.style.left=location.x/frame.width*100+'%';
    receiver.style.top=location.y/frame.height*100+'%';
    receiver.setAttribute('aria-valuenow',String(bearing));
    receiver.setAttribute('aria-valuetext',label.format(bearing)+'°');
    receiver.classList.toggle('grating-hit',hasGratingSignal(shown));
    for(const c of controls) {
      const type=c.dataset.gratingControl;
      if(type==='light') c.textContent=t(s.lit?['Tắt nguồn','Switch off']:['Bật nguồn','Switch on']);
      if(type!=='read') c.setAttribute('aria-pressed',String(s[type==='light'?'lit':type]));
    }
    for(const field of fields) {
      const key=field.dataset.gratingSetting;
      field.value=String(key==='bearingTenth'?bearing:shown[key]);
      field.disabled=key==='bearingTenth'?!s.detector:(key==='lines'||key==='order')&&!s.plate;
    }
    const copy=t(status(shown));
    if(feedback.textContent!==copy) feedback.textContent=copy;
  }
  host.addEventListener('click',e=>{
    const type=e.target.closest('[data-grating-control]')?.dataset.gratingControl;
    if(type) dispatch({type});
  },options);
  host.addEventListener('change',e=>{
    const field=e.target, type=field.dataset.gratingSetting;
    if(!type) return;
    const value=Number(field.value)*(type==='bearingTenth'?10:1);
    if(!field.value||!Number.isFinite(value)||!dispatch({type,value:Math.round(value)})) paint();
  },options);
  const move=value=>dispatch({type:'bearingTenth',value:clamp(value,0,900)});
  receiver.addEventListener('keydown',e=>{
    const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[e.key];
    if(!delta&&e.key!=='Home'&&e.key!=='End') return;
    e.preventDefault();
    move(e.key==='Home'?0:e.key==='End'?900:getState().bearingTenth+delta);
  },options);
  receiver.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag) return;
    e.preventDefault();
    receiver.focus({preventScroll:true});
    receiver.setPointerCapture(e.pointerId);
    drag={id:e.pointerId};
  },options);
  receiver.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId) return;
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)*frame.width/box.width-frame.x;
    const y=frame.y-(e.clientY-box.top)*frame.height/box.height;
    drag.value=clamp(Math.round(Math.atan2(y,x)/radians*10),0,900);
    paint();
  },options);
  for(const type of ['pointerup','pointercancel','lostpointercapture']) receiver.addEventListener(type,e=>{
    if(drag?.id!==e.pointerId) return;
    const value=drag.value;
    drag=null;
    if(type==='pointerup'&&value!==undefined) move(value);
    paint();
  },options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
export const practice={
  id:'grating',name:['Cách tử nhiễu xạ','Diffraction grating'],
  prompt:['Lắp bản cách tử và đầu dò, bật nguồn đơn sắc rồi tìm cực đại trên cung đo. Đọc góc và dùng chu kì cách tử để suy ra bước sóng.','Fit the grating and detector, switch on the monochromatic source and find the diffraction maximum on the arc. Read its angle and infer the wavelength from the grating spacing.'],
  task:['Đo cùng một bước sóng qua hai bậc phổ hoặc hai bản cách tử. Tăng mật độ vạch đến khi bậc đã chọn biến mất, sau đó thử ở bậc thấp hơn.','Measure the same wavelength at two orders or on two gratings. Increase the line density until your order vanishes, then try a lower order.'],
  limitations:['Tia tới vuông góc cách tử lí tưởng. Cung đo bậc dương, chia 0,1°. Đầu dò nhận tia trong khoảng lệch 0,5° quanh tâm. Cường độ tia trên hình minh họa chỗ xuất hiện cực đại.','The beam is normal to an ideal grating. The positive-order scale reads to 0.1°, and the detector accepts rays within 0.5° of centre. The drawn rays show the positions of the maxima.'],
  columns:[column('angleDeg','Góc cực đại đo được','Measured maximum angle','°'),column('measuredWavelengthNm','Bước sóng suy ra','Inferred wavelength','nm'),
    column('wavelengthNm','Bước sóng đã đặt','Source wavelength','nm'),column('order','Bậc phổ','Diffraction order'),
    column('linesPerMm','Mật độ vạch','Line density','mm⁻¹'),column('spacingUm','Chu kì cách tử','Grating spacing','µm')],
  initial,validate,apply,measure,mount,validateReading(s,row) {
    const expected=measure(s);
    return Boolean(expected)&&plain(row)&&Object.keys(row).length===this.columns.length&&
      this.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
  }
};
