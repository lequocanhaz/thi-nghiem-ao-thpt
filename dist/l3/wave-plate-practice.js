import {evaluate} from '../models.js?v=74';

const radians=Math.PI/180;
const precision=10000;
export const channels=['H','V','+45','−45','R','L'];
const allSamples=(1<<channels.length)-1;
const stateKeys=['plate','meter','quarter','lit','zero','angleDeg','phaseDeg','channel','samples'];
const words={
  fit:['Lắp bản trễ và bộ phân tích.','Fit the retarder and analyser.'],
  quarter:['Lắp bản chuẩn λ/4 để phân tích hai thành phần tròn R và L.','Fit the calibrated quarter-wave insert to analyse the circular components R and L.'],
  dark:['Tắt nguồn trước khi đặt mốc tối.','Switch off the source before zeroing the dark reading.'],
  zero:['Đặt mốc tối cho quang kế.','Zero the polarimeter in the dark.'],
  power:['Bật nguồn phân cực thẳng.','Switch on the linearly polarized source.'],
  sample:['Đọc lần lượt H, V, +45°, −45°, R và L.','Read H, V, +45°, −45°, R and L in turn.'],
  one:['Đã đọc kênh hiện tại. Chọn kênh tiếp theo.','Channel read. Choose the next channel.'],
  ready:['Đủ sáu kênh. Có thể ghi kết quả.','All six channels are measured. Record the result.'],
  invalid:['Thiết lập nằm ngoài tầm dụng cụ.','This setting is outside the instrument range.']
};
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const snap=x=>Number(x.toFixed(4))||0;
const initial=()=>({plate:false,meter:false,quarter:false,lit:false,zero:false,angleDeg:0,phaseDeg:90,channel:0,samples:0});

/** The analyser reference axes are parallel and perpendicular to the retarder fast axis. */
export function polarizationChannels(s) {
  const {circular}=evaluate('wave_plate',{angle:s.angleDeg,retardance:s.phaseDeg});
  const a=2*s.angleDeg*radians, d=s.phaseDeg*radians;
  const stokes=[Math.cos(a),Math.sin(a)*Math.cos(d),circular];
  return stokes.flatMap(component=>{
    const first=Math.round(clampFraction((1+component)/2)*precision);
    return [first/precision,(precision-first)/precision];
  });
}

const clampFraction=n=>Math.min(1,Math.max(0,n));
const hasSample=(s,index)=>(s.samples&(1<<index))!==0;
function issue(s) {
  return !s.plate||!s.meter?words.fit:!s.zero?words.zero:!s.lit?words.power:s.channel>=4&&!s.quarter?words.quarter:null;
}

function validate(s) {
  return plain(s)&&Object.keys(s).length===stateKeys.length&&stateKeys.every(key=>Object.hasOwn(s,key))&&
    ['plate','meter','quarter','lit','zero'].every(key=>typeof s[key]==='boolean')&&integer(s.angleDeg,0,90)&&
    integer(s.phaseDeg,0,360)&&s.phaseDeg%5===0&&integer(s.channel,0,channels.length-1)&&integer(s.samples,0,allSamples)&&
    (!s.quarter||s.meter)&&(!s.zero||s.meter)&&(!s.samples||s.plate&&s.meter&&s.zero)&&
    (!(s.samples&0b110000)||s.quarter);
}

function apply(s,action) {
  if(!validate(s)||!plain(action)) return {message:words.invalid};
  const {type,value}=action;
  const change=(key,next,reset=false)=>s[key]===next?{state:s}:{state:{...s,[key]:next,samples:reset?0:s.samples}};
  switch(type) {
    case 'plate': return change('plate',!s.plate,true);
    case 'meter': return {state:{...s,meter:!s.meter,quarter:false,zero:false,samples:0}};
    case 'quarter':
      if(s.meter) return {state:{...s,quarter:!s.quarter,samples:s.samples&0b001111}};
      break;
    case 'power': return change('lit',!s.lit);
    case 'zero':
      if(!s.meter) return {message:words.fit};
      if(s.lit) return {message:words.dark};
      return {state:{...s,zero:true,samples:0}};
    case 'angleDeg': if(s.plate&&integer(value,0,90)) return change(type,value,true); break;
    case 'phaseDeg': if(s.plate&&integer(value,0,360)&&value%5===0) return change(type,value,true); break;
    case 'channel': if(s.meter&&integer(value,0,channels.length-1)) return change(type,value); break;
    case 'sample': {
      const error=issue(s);
      if(error) return {message:error};
      const samples=s.samples|(1<<s.channel);
      return {state:{...s,samples},message:samples===allSamples?words.ready:words.one};
    }
  }
  return {message:words.invalid};
}

export function measuredPolarization(s) {
  if(!validate(s)||!s.lit||s.samples!==allSamples) return null;
  const [horizontal,vertical,plus45,minus45,right,left]=polarizationChannels(s);
  const stokes1=snap(horizontal-vertical), stokes2=snap(plus45-minus45), stokes3=snap(right-left);
  const ellipticityDeg=Number((Math.asin(stokes3)/radians/2).toFixed(2))||0;
  const majorAxisDeg=stokes1===0&&stokes2===0?null:Number((Math.atan2(stokes2,stokes1)/radians/2).toFixed(2))||0;
  return {stokes1,stokes2,stokes3,ellipticityDeg,majorAxisDeg,horizontal,vertical,plus45,minus45,right,left};
}

function measure(s) {
  const output=measuredPolarization(s);
  if(!output) return null;
  return {angleDeg:s.angleDeg,phaseDeg:s.phaseDeg,stokes3:output.stokes3,ellipticityDeg:output.ellipticityDeg,
    horizontal:output.horizontal,vertical:output.vertical,plus45:output.plus45,minus45:output.minus45,right:output.right,left:output.left};
}

/** Draw the electric-field locus in the orthogonal fast/slow reference frame. */
export function drawPolarizationLocus(ctx,width,height,s) {
  ctx.fillStyle='#142d3b';
  ctx.fillRect(0,0,width,height);
  const centerX=width/2,centerY=height/2,scale=Math.min(width,height)*.35;
  ctx.strokeStyle='#4b7180';
  ctx.lineWidth=Math.max(1,width/300);
  ctx.beginPath();
  ctx.moveTo(centerX-scale*1.22,centerY);
  ctx.lineTo(centerX+scale*1.22,centerY);
  ctx.moveTo(centerX,centerY-scale*1.22);
  ctx.lineTo(centerX,centerY+scale*1.22);
  ctx.stroke();
  if(!s.lit||!s.plate) return;
  const a=s.angleDeg*radians,d=s.phaseDeg*radians;
  ctx.beginPath();
  for(let i=0;i<=100;i++) {
    const phase=2*Math.PI*i/100;
    const x=centerX+scale*Math.cos(a)*Math.cos(phase);
    const y=centerY-scale*Math.sin(a)*Math.cos(phase-d);
    if(i===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  ctx.strokeStyle='#85f1cb';
  ctx.lineWidth=Math.max(2,width/115);
  ctx.stroke();
}

function mount(host,{getState,dispatch,t}) {
  const abort=new AbortController(),options={signal:abort.signal};
  const name={H:t(['Song song trục nhanh','Parallel to fast axis']),V:t(['Vuông góc trục nhanh','Perpendicular to fast axis'])};
  const button=(type,label)=>`<button type="button" data-wave-plate-action="${type}">${t(label)}</button>`;
  const number=(key,label,max,step)=>`<label>${t(label)} <input type="number" data-wave-plate-field="${key}" min="0" max="${max}" step="${step}" inputmode="numeric"></label>`;
  host.innerHTML=`<div class="wave-plate-bench">
    <div class="wave-plate-controls">${button('plate',['Lắp bản trễ','Fit retarder'])}${button('meter',['Lắp bộ phân tích','Fit analyser'])}${button('quarter',['Lắp bản chuẩn λ/4','Fit λ/4 insert'])}</div>
    <div class="wave-plate-stage"><canvas class="wave-plate-diagram" width="640" height="320" aria-hidden="true"></canvas></div>
    <div class="wave-plate-controls">${number('angleDeg',['Góc tới với trục nhanh (°)','Input to fast-axis angle (°)'],90,1)}
      ${number('phaseDeg',['Độ trễ pha (°)','Retardance (°)'],360,5)}
      <label>${t(['Kênh phân tích','Analyser channel'])} <select data-wave-plate-field="channel">${channels.map((channel,i)=>`<option value="${i}">${channel}${name[channel]?' · '+name[channel]:i===2||i===3?'°':''}</option>`).join('')}</select></label></div>
    <div class="wave-plate-controls">${button('power',['Bật nguồn','Switch on'])}${button('zero',['Đặt mốc tối','Zero dark signal'])}${button('sample',['Đọc kênh','Read channel'])}</div>
    <div class="wave-plate-observations" aria-label="${t(['Cường độ đã đo theo kênh','Measured intensity by channel'])}">${channels.map((channel,i)=>`<span>${channel} <output data-wave-plate-sample="${i}">—</output></span>`).join('')}</div>
    <output data-wave-plate-axis></output><p role="status" data-wave-plate-status></p></div>`;
  const controls=[...host.querySelectorAll('[data-wave-plate-action]')];
  const fields=[...host.querySelectorAll('[data-wave-plate-field]')];
  const readings=[...host.querySelectorAll('[data-wave-plate-sample]')];
  const status=host.querySelector('[data-wave-plate-status]'), axis=host.querySelector('[data-wave-plate-axis]');
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  function paint() {
    const s=getState(), observations=polarizationChannels(s), output=measuredPolarization(s);
    for(const c of controls) {
      const type=c.dataset.wavePlateAction;
      if(type==='power') c.textContent=t(s.lit?['Tắt nguồn','Switch off']:['Bật nguồn','Switch on']);
      if(['plate','meter','quarter','power'].includes(type)) c.setAttribute('aria-pressed',String(s[type==='power'?'lit':type]));
    }
    for(const field of fields) {
      const key=field.dataset.wavePlateField;
      field.value=String(s[key]);
      field.disabled=key==='channel'?!s.meter:!s.plate;
    }
    for(const [index,value] of readings.entries()) value.value=hasSample(s,index)?format.format(observations[index]):'—';
    axis.hidden=!output;
    if(output) axis.value=output.majorAxisDeg===null
      ?t(['Phân cực tròn. Không có trục lớn duy nhất.','Circular polarization. The major axis is undefined.'])
      :t(['Hướng trục lớn tính từ trục nhanh','Major-axis direction from the fast axis'])+' '+format.format(output.majorAxisDeg)+'°';
    const text=t(issue(s)||(output?words.ready:words.sample));
    if(status.textContent!==text) status.textContent=text;
    if(ctx) drawPolarizationLocus(ctx,canvas.width,canvas.height,s);
  }
  host.addEventListener('click',e=>{
    const type=e.target.closest('[data-wave-plate-action]')?.dataset.wavePlateAction;
    if(type) dispatch({type});
  },options);
  host.addEventListener('change',e=>{
    const field=e.target,type=field.dataset.wavePlateField;
    if(type&&(!field.value||!dispatch({type,value:Number(field.value)}))) paint();
  },options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
export const practice={
  id:'wave_plate',name:['Bản trễ pha và phân cực elip','Wave plate and elliptical polarization'],
  prompt:['Lắp bản trễ, bộ phân tích và bản chuẩn λ/4, đặt mốc tối rồi bật nguồn. Xoay bản trễ và đọc sáu kênh để nhận biết dạng phân cực.','Fit the retarder, analyser and calibrated quarter-wave insert. Zero the dark reading and switch on the source. Rotate the plate and read six channels to determine the polarization.'],
  task:['So sánh phân cực khi trục nhanh tạo góc 0° và 45° với phân cực tới. Giữ 45° rồi lần lượt đặt độ trễ 90°, 180° và 270° để so sánh S₃.','Compare input angles of 0° and 45° to the fast axis. At 45°, compare S₃ for retardances of 90°, 180° and 270°.'],
  limitations:['Ánh sáng tới phân cực thẳng, tới vuông góc bản không hấp thụ. H/V và ±45° lấy mốc từ trục nhanh. Quy ước S₃=Iᴿ−Iᴸ khi I₀=1. Quang kế đọc tới 0,0001 I₀. Hướng trục lớn hiện khi xác định được.','Linearly polarized light is normally incident on a lossless plate. H/V and ±45° are relative to the fast axis. S₃=Iᴿ−Iᴸ for I₀=1. The meter resolves 0.0001 I₀. The major-axis direction appears when defined.'],
  columns:[column('angleDeg','Góc tới với trục nhanh','Input to fast-axis angle','°'),column('phaseDeg','Độ trễ pha','Retardance','°'),
    column('stokes3','Tham số Stokes S₃','Stokes parameter S₃'),column('ellipticityDeg','Góc elip','Ellipticity angle','°'),
    column('horizontal','Cường độ H','H intensity','I₀'),column('vertical','Cường độ V','V intensity','I₀'),
    column('plus45','Cường độ +45°','+45° intensity','I₀'),column('minus45','Cường độ −45°','−45° intensity','I₀'),
    column('right','Cường độ R','R intensity','I₀'),column('left','Cường độ L','L intensity','I₀')],
  initial,apply,validate,measure,mount,validateReading(s,row) {
    const expected=measure(s);
    return Boolean(expected)&&plain(row)&&Object.keys(row).length===this.columns.length&&
      this.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
  }
};
