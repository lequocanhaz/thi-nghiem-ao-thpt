import {evaluate} from '../models.js?v=74';

const wavelengthNm=550;
const periodNm=2000;
const radialSpan=65;
const benchAngleTolerance=.45;
const keys=['plate','detector','lit','slits','order','differenceTicks','angleTenth','read'];
const say={
  fit:['Lắp cách tử và đầu thu phổ.','Fit the grating and the spectrum receiver.'],
  light:['Bật nguồn hai vạch để quan sát.','Switch on the two-line source.'],
  miss:['Dịch đầu thu đến cực đại của bậc phổ đang chọn.','Move the receiver to the selected diffraction order.'],
  ready:['Đầu thu đã vào đúng bậc phổ. Hãy đọc phổ.','The receiver is at the selected order. Read the spectrum.'],
  read:['Đã đọc phổ. Có thể ghi số đo.','Spectrum observed. The reading can be recorded.'],
  invalid:['Điều chỉnh vượt quá tầm dụng cụ.','That adjustment is outside the instrument range.']
};
const own=value=>value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const initial=()=>({plate:false,detector:false,lit:false,slits:500,order:1,differenceTicks:100,angleTenth:0,read:false});
export function gratingOrderAngle(order) {
  return Math.asin(order*wavelengthNm/periodNm)*180/Math.PI;
}

export function gratingSignal(s) {
  return s.plate&&s.detector&&s.lit&&Math.abs(s.angleTenth/10-gratingOrderAngle(s.order))<=benchAngleTolerance+1e-8;
}

export function gratingResult(s) {
  return evaluate('grating_resolution',{slits:s.slits,order:s.order,difference:s.differenceTicks/100});
}

/** Relative intensity in the zoomed central lobe of a single order. */
export function gratingProfile(s,wavelengthOffsetNm,minimum=gratingResult(s).minimum) {
  const sinc2=distance=>{
    const phase=Math.PI*distance/minimum;
    return Math.abs(phase)<1e-8?1:(Math.sin(phase)/phase)**2;
  };
  const halfSeparation=s.differenceTicks/200;
  return (sinc2(wavelengthOffsetNm-halfSeparation)+sinc2(wavelengthOffsetNm+halfSeparation))/2;
}

function status(s) {
  return !s.plate||!s.detector?say.fit:!s.lit?say.light:!gratingSignal(s)?say.miss:s.read?say.read:say.ready;
}

function validate(s) {
  return own(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&
    ['plate','detector','lit','read'].every(key=>typeof s[key]==='boolean')&&integer(s.slits,100,2000)&&s.slits%100===0&&
    integer(s.order,1,3)&&integer(s.differenceTicks,1,500)&&integer(s.angleTenth,0,radialSpan*10)&&(!s.read||gratingSignal(s));
}

function apply(s,action) {
  if(!validate(s)||!own(action)) return {message:say.invalid};
  const {type,value}=action;
  const change=(key,next)=>s[key]===next?{state:s}:{state:{...s,[key]:next,read:false}};
  switch(type) {
    case 'plate': return change('plate',!s.plate);
    case 'detector': return change('detector',!s.detector);
    case 'light': return change('lit',!s.lit);
    case 'slits': if(s.plate&&integer(value,100,2000)&&value%100===0) return change(type,value); break;
    case 'order': if(s.detector&&integer(value,1,3)) return change(type,value); break;
    case 'differenceTicks': if(integer(value,1,500)) return change(type,value); break;
    case 'angleTenth': if(s.detector&&integer(value,0,radialSpan*10)) return change(type,value); break;
    case 'read': return gratingSignal(s)?{state:{...s,read:true},message:say.read}:{message:status(s)};
  }
  return {message:say.invalid};
}

function measure(s) {
  if(!validate(s)||!s.read) return null;
  const {resolution,minimum,resolved}=gratingResult(s);
  return {slits:s.slits,order:s.order,differenceNm:s.differenceTicks/100,angleDeg:s.angleTenth/10,
    minimumNm:Number(minimum.toFixed(4)),resolution,resolved};
}

export function drawGratingSpectrum(ctx,w,h,s) {
  ctx.fillStyle='#142836';
  ctx.fillRect(0,0,w,h);
  if(!gratingSignal(s)) return;
  const {minimum}=gratingResult(s);
  const span=Math.max(s.differenceTicks/100,minimum)*1.5;
  ctx.beginPath();
  for(let x=0;x<=w;x++) {
    const position=(x/w*2-1)*span;
    const val=gratingProfile(s,position,minimum);
    const y=h*(.90-.81*val);
    if(x===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  ctx.strokeStyle='#a5fca4';
  ctx.lineWidth=Math.max(2,w*.006);
  ctx.stroke();
  ctx.strokeStyle='#557984';
  ctx.beginPath();
  ctx.moveTo(0,h*.9);
  ctx.lineTo(w,h*.9);
  ctx.stroke();
}

function mount(host,{getState,dispatch,t}) {
  const abort=new AbortController();
  const options={signal:abort.signal};
  const button=(key,label)=>`<button type="button" data-grating-action="${key}">${t(label)}</button>`;
  const input=(key,label,min,max,step)=>`<label>${t(label)} <input type="number" data-grating-field="${key}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`;
  host.innerHTML=`<div class="grating-resolution-bench">
    <div class="grating-resolution-controls">${button('plate',['Lắp cách tử','Fit grating'])}${button('detector',['Lắp đầu thu','Fit receiver'])}${button('light',['Bật nguồn','Switch on'])}</div>
    <div class="grating-resolution-stage"><canvas width="720" height="236" aria-hidden="true"></canvas></div>
    <div class="grating-resolution-controls">${input('slits',['Số khe được chiếu','Illuminated lines'],100,2000,100)}
      <label>${t(['Bậc phổ','Diffraction order'])} <select data-grating-field="order"><option>1</option><option>2</option><option>3</option></select></label>
      ${input('differenceTicks',['Chênh bước sóng (nm)','Wavelength separation (nm)'],.01,5,.01)}
      ${input('angleTenth',['Góc đầu thu (°)','Receiver angle (°)'],0,65,.1)}</div>
    <div class="grating-resolution-controls">${button('read',['Đọc phổ','Read spectrum'])}<output data-grating-line-status></output></div>
    <p role="status" data-grating-status></p>
  </div>`;
  const stage=host.querySelector('.grating-resolution-stage');
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
  const controls=[...host.querySelectorAll('[data-grating-action]')];
  const fields=[...host.querySelectorAll('[data-grating-field]')];
  const scale={slits:1,order:1,differenceTicks:100,angleTenth:10};
  function paint(s=getState()) {
    for(const field of fields) {
      const key=field.dataset.gratingField;
      field.value=String(s[key]/scale[key]);
      field.disabled=key==='slits'?!s.plate:['order','angleTenth'].includes(key)&&!s.detector;
    }
    for(const control of controls) {
      const key=control.dataset.gratingAction;
      if(key!=='read') control.setAttribute('aria-pressed',String(s[key==='light'?'lit':key]));
    }
    host.querySelector('[data-grating-action=light]').textContent=t(s.lit?['Tắt nguồn','Switch off']:['Bật nguồn','Switch on']);
    host.querySelector('[data-grating-status]').textContent=t(status(s));
    host.querySelector('[data-grating-line-status]').textContent=gratingSignal(s)
      ?t(gratingResult(s).resolved?['Đạt tiêu chí Rayleigh','Meets Rayleigh criterion']:['Dưới ngưỡng Rayleigh','Below Rayleigh criterion']):'—';
    if(ctx) drawGratingSpectrum(ctx,canvas.width,canvas.height,s);
  }
  host.addEventListener('click',event=>{
    const type=event.target.closest('[data-grating-action]')?.dataset.gratingAction;
    if(type) dispatch({type});
  },options);
  host.addEventListener('change',event=>{
    const field=event.target;
    const type=field.dataset.gratingField;
    const value=Number(field.value)*scale[type];
    if(type&&(!field.value||!Number.isFinite(value)||!dispatch({type,value:Math.round(value)}))) paint();
  },options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
export const practice={
  id:'grating_resolution',name:['Phân giải hai vạch quang phổ bằng cách tử','Resolving two spectral lines with a diffraction grating'],
  prompt:['Lắp cách tử và đầu thu. Bật nguồn hai vạch, đặt bậc phổ, rồi kéo đầu thu đến cực đại trên cung đo.','Fit the grating and receiver. Switch on the two-line source, choose an order, and move the receiver to its maximum on the arc.'],
  task:['Giữ hai bước sóng gần nhau. Mở rộng cửa chặn để thêm khe được chiếu và đo lại. Thử cùng hai vạch ở một bậc phổ khác.','Keep the two wavelengths close together. Open the mask to illuminate more lines and measure again. Compare the same pair in another order.'],
  limitations:['Bước sóng trung tâm 550 nm, chu kì cách tử 2 µm. Phổ được phóng đại quanh bậc đang đo, dùng hai vạch có cường độ bằng nhau. Đầu thu chia 0,1° và đọc trong sai lệch 0,45°.','Reference wavelength 550 nm, grating period 2 µm. The selected order is magnified and both lines have equal intensity. The receiver resolves 0.1° and accepts alignment within 0.45°.'],
  columns:[column('slits','Số khe được chiếu','Illuminated lines'),column('order','Bậc phổ','Diffraction order'),
    column('differenceNm','Chênh bước sóng','Wavelength separation','nm'),column('angleDeg','Góc đầu thu','Receiver angle','°'),
    column('minimumNm','Ngưỡng Rayleigh','Rayleigh threshold','nm'),column('resolution','Năng suất phân giải','Resolving power'),
    column('resolved','Đạt tiêu chí Rayleigh (0 hoặc 1)','Meets Rayleigh criterion (0 or 1)')],
  initial,apply,validate,measure,mount,validateReading(s,row) {
    const expected=measure(s);
    return !!expected&&own(row)&&Object.keys(row).length===this.columns.length&&
      this.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
  }
};
