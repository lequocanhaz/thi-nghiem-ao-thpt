import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';
import {G} from '../physics.js?v=17';

const id='elevator';
const fields=Object.fromEntries(experiments.find(experiment=>experiment.id===id).params.map(field=>[field.key,field]));
const cruiseSpeed=1.2;
export const elevatorWindow=.25;
const initialVelocity={rest:0,up:cruiseSpeed,down:-cruiseSpeed};
const choices={rest:['Đứng yên','At rest'],up:['Đi lên','Moving up'],down:['Đi xuống','Moving down']};
const keyCopies={
  invalid:['Giá trị nằm ngoài giới hạn của bộ đo.','This value is outside the instrument range.'],
  load:['Đặt tải lên cân trước khi chạy.','Place the mass on the scale before starting.'],
  open:['Mở cửa trước khi đưa tải vào hoặc lấy ra.','Open the door before loading or unloading the mass.'],
  door:['Đóng cửa buồng trước khi chạy.','Close the cabin door before starting.'],
  power:['Bật bộ điều khiển trước khi chạy.','Turn on the controller before starting.'],
  dock:['Đưa buồng về vị trí nạp tải trước.','Return the cabin to the loading level first.'],
  run:['Cân đang lấy mẫu trong đoạn gia tốc không đổi.','The scale is sampling the constant-acceleration interval.'],
  capture:['Đã chốt số chỉ cân trong đoạn gia tốc.','The scale latched a reading in the acceleration interval.'],
  weightless:['Cân chỉ 0 N khi buồng và tải cùng rơi tự do.','The scale reads 0 N when both the cabin and the mass are in free fall.'],
  tray:['Đưa tải lên mặt cân hoặc trả tải về khay.','Place the mass on the scale or return it to its tray.'],
  unload:['Lấy tải khỏi cân trước khi đổi khối lượng.','Remove the mass from the scale before changing its mass.'],
  setup:['Mở cửa, đặt tải lên cân rồi đóng cửa. Bật bộ điều khiển để bắt đầu.','Open the door, place a mass on the scale, then close the door. Power on the controller to start.']
};
const columns=[
  {key:'accelerationMs2',label:['Gia tốc theo chiều lên','Acceleration, upward positive'],unit:'m/s²'},
  {key:'normalN',label:['Số chỉ cân N','Scale reading N'],unit:'N'},
  {key:'weightN',label:['Trọng lực mg','Weight mg'],unit:'N'},
  {key:'differenceN',label:['Hiệu N − mg','Difference N − mg'],unit:'N'},
  {key:'massKg',label:['Khối lượng tải','Load mass'],unit:'kg'},
  {key:'entryVelocityMs',label:['Vận tốc đầu theo chiều lên','Initial velocity, upward positive'],unit:'m/s'},
  {key:'sampleVelocityMs',label:['Vận tốc lúc ghi theo chiều lên','Sample velocity, upward positive'],unit:'m/s'},
  {key:'sampleTimeS',label:['Thời gian lấy mẫu','Sample time'],unit:'s'}
];
const initial=()=>({mass:fields.mass.value,acc:fields.acc.value,entry:'rest',loaded:false,open:false,armed:false,phase:'setup'});
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const quantize=(value,digits)=>Number(value.toFixed(digits))||0;
const onGrid=(number,field)=>Number.isFinite(number)&&number>=field.min&&number<=field.max
  &&Math.abs((number-field.min)/field.step-Math.round((number-field.min)/field.step))<1e-8;
const isReady=s=>s.loaded&&!s.open&&s.armed;

export function elevatorObservation(s,elapsed=0) {
  const t=Math.max(0,Math.min(elapsed,elevatorWindow));
  const v0=initialVelocity[s.entry], v=v0+s.acc*t;
  return {...evaluate(id,{mass:s.mass,acc:s.acc}),t,v0,v,dy:v0*t+.5*s.acc*t*t};
}
function validate(state) {
  return plain(state)&&Object.keys(state).length===7&&onGrid(state.mass,fields.mass)&&onGrid(state.acc,fields.acc)
    &&Object.hasOwn(initialVelocity,state.entry)&&['loaded','open','armed'].every(key=>typeof state[key]==='boolean')
    &&['setup','moving','latched'].includes(state.phase)&&(state.phase==='setup'||isReady(state));
}
function apply(state,action) {
  if(!validate(state)||!plain(action)) return {message:keyCopies.invalid};
  const change=patch=>({state:{...state,phase:'setup',...patch}});
  if(state.phase==='moving') {
    if(action.type!=='finish'||!Number.isFinite(action.seconds)||action.seconds<elevatorWindow||action.seconds>elevatorWindow+.01) {
      return {message:keyCopies.run};
    }
    const message=state.acc===-G?keyCopies.weightless:keyCopies.capture;
    return {...change({phase:'latched'}),message};
  }
  if(state.phase==='latched') return action.type==='dock'?change({}):{message:keyCopies.dock};
  switch(action.type) {
    case 'door': return change({open:!state.open});
    case 'power': return change({armed:!state.armed});
    case 'dock': return change({});
    case 'load':
      if(!state.open) return {message:keyCopies.open};
      if(!state.loaded) return change({loaded:true});
      break;
    case 'unload':
      if(!state.open) return {message:keyCopies.open};
      if(state.loaded) return change({loaded:false});
      break;
    case 'setting':{
      const {key,value}=action;
      if(!Object.hasOwn(fields,key)||!onGrid(value,fields[key])) break;
      if(key==='mass'&&state.loaded) return {message:keyCopies.unload};
      return change({[key]:value});
    }
    case 'entry':
      if(Object.hasOwn(initialVelocity,action.value)) return change({entry:action.value});
      break;
    case 'missed-drop': return {message:keyCopies.tray};
    case 'start':
      if(!state.loaded) return {message:keyCopies.load};
      if(state.open) return {message:keyCopies.door};
      if(!state.armed) return {message:keyCopies.power};
      return {...change({phase:'moving'}),message:keyCopies.run};
  }
  return {message:keyCopies.invalid};
}
function measure(state) {
  if(!validate(state)||state.phase!=='latched') return null;
  const figure=elevatorObservation(state,elevatorWindow);
  return {accelerationMs2:state.acc,normalN:quantize(figure.normal,2),weightN:quantize(figure.weight,2),
    differenceN:quantize(figure.normal-figure.weight,2),massKg:state.mass,entryVelocityMs:figure.v0,
    sampleVelocityMs:quantize(figure.v,3),sampleTimeS:figure.t};
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(), options={signal:life.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const format=(value,unit)=>fmt.format(value)+' '+unit;
  host.innerHTML=`<section class="elevator-apparatus" aria-label="${t(['Buồng thang và cân','Elevator cabin and scale'])}">
    <div data-elevator-stage>
      <svg viewBox="0 0 420 398" aria-hidden="true">
        <rect x="92" y="22" width="238" height="354" rx="10" class="elevator-shaft"/>
        <path d="M104 140h215M104 286h215M121 24v353M301 24v353" class="elevator-guides"/>
        <g data-elevator-cabin>
          <rect x="135" y="182" width="151" height="148" rx="5" class="elevator-cabinet"/>
          <rect x="187" y="303" width="49" height="9" rx="3" class="elevator-scale"/>
          <rect x="196" y="276" width="31" height="27" rx="5" data-elevator-load-picture/>
          <rect y="191" width="66" height="128" rx="4" data-elevator-door-picture="left"/>
          <rect y="191" width="66" height="128" rx="4" data-elevator-door-picture="right"/>
          <path data-elevator-normal-arrow d="M241 279v-27m0 0 6 9m-6-9-6 9"/>
        </g>
        <circle cx="345" cy="298" r="12" data-elevator-diode/>
      </svg>
    </div>
    <div class="elevator-controls">
      <label>${t(columns[4].label)}<span><input type="number" data-elevator-setting="mass" min="${fields.mass.min}" max="${fields.mass.max}" step="${fields.mass.step}"> kg</span></label>
      <label>${t(columns[0].label)}<span><input type="number" data-elevator-setting="acc" min="${fields.acc.min}" max="${fields.acc.max}" step="${fields.acc.step}"> m/s²</span></label>
      <label>${t(['Chuyển động lúc đầu','Initial motion'])}<select data-elevator-entry>
        ${Object.entries(choices).map(([key,label])=>`<option value="${key}">${t(label)} (${format(initialVelocity[key],'m/s')})</option>`).join('')}
      </select></label>
    </div>
    <div class="elevator-actions">
      <button type="button" data-elevator-action="door"></button>
      <button type="button" data-elevator-action="load"></button>
      <button type="button" data-elevator-action="power"></button>
      <button type="button" data-elevator-action="freefall">${t(['Đặt a = −g','Set a = −g'])}</button>
      <button type="button" class="practice-primary" data-elevator-action="start">${t(['Chạy buồng thang','Run the cabin'])}</button>
      <button type="button" data-elevator-action="dock">${t(['Về tầng nạp tải','Return to loading level'])}</button>
    </div>
    <dl class="elevator-readouts">
      <div><dt>${t(columns[1].label)}</dt><dd data-elevator-readout="normal">—</dd></div>
      <div><dt>${t(columns[2].label)}</dt><dd data-elevator-readout="weight">—</dd></div>
      <div><dt>${t(columns[7].label)}</dt><dd data-elevator-readout="time">—</dd></div>
    </dl>
    <p role="status" data-elevator-status></p>
  </section>`;
  const q=selector=>host.querySelector(selector);
  const action=id=>q('[data-elevator-action='+id+']');
  const field=id=>q('[data-elevator-setting='+id+']');
  const read=id=>q('[data-elevator-readout='+id+']');
  const cabin=q('[data-elevator-cabin]'), weight=q('[data-elevator-load-picture]');
  const doorPictures=[q('[data-elevator-door-picture=left]'),q('[data-elevator-door-picture=right]')];
  const entry=q('[data-elevator-entry]'), status=q('[data-elevator-status]');
  let pose=elevatorObservation(getState()), frame=0;

  function draw(s,time) {
    pose=elevatorObservation(s,time);
    cabin.setAttribute('transform','translate(0 '+(-56*pose.dy)+')');
    weight.style.display=s.loaded?'':'none';
    doorPictures.forEach((picture,i)=>picture.setAttribute('x',s.open?[111,244][i]:[144,210][i]));
    q('[data-elevator-normal-arrow]').style.display=s.loaded&&(s.phase==='setup'||pose.normal>0)?'':'none';
    q('[data-elevator-diode]').classList.toggle('elevator-powered',s.armed);
    const shown=s.loaded?(s.phase==='setup'?pose.weight:pose.normal):null;
    read('normal').textContent=shown===null?'—':format(quantize(shown,2),'N');
    read('weight').textContent=s.loaded?format(quantize(pose.weight,2),'N'):'—';
    read('time').textContent=s.phase==='setup'?'—':format(pose.t,'s');
  }

  function animate(s) {
    const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const animationMs=reduced?260:1350;
    const tick=now=>{
      if(getState().phase!=='moving'){frame=0;return;}
      const progress=Math.min(1,Math.max(0,(now-start)/animationMs));
      if(!reduced||progress===1) draw(s,elevatorWindow*progress);
      if(progress<1) frame=labTime.requestAnimationFrame(tick);
      else {frame=0;dispatch({type:'finish',seconds:elevatorWindow});}
    };
    frame=labTime.requestAnimationFrame(tick);
  }
  function paint(s) {
    const parked=s.phase==='setup';
    if(s.phase!=='moving'&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
    for(const key of ['mass','acc']) field(key).value=s[key];
    field('mass').disabled=!parked||s.loaded;
    field('acc').disabled=entry.disabled=!parked;
    entry.value=s.entry;
    for(const name of ['door','load','power','freefall','start']) action(name).disabled=!parked;
    action('dock').disabled=s.phase!=='latched';
    action('door').textContent=t(s.open?['Đóng cửa','Close door']:['Mở cửa','Open door']);
    action('load').textContent=t(s.loaded?['Lấy tải khỏi cân','Remove load']:['Đặt tải lên cân','Place load on scale']);
    action('power').textContent=t(s.armed?['Tắt bộ điều khiển','Power off controller']:['Bật bộ điều khiển','Power on controller']);
    action('power').setAttribute('aria-pressed',String(s.armed));
    status.textContent=t(s.phase==='moving'?keyCopies.run:s.phase==='latched'
      ?s.acc===-G?keyCopies.weightless:keyCopies.capture:keyCopies.setup);
    if(s.phase==='moving') {
      if(!frame){draw(s,0);animate(s);}
    } else draw(s,parked?0:elevatorWindow);
  }
  host.addEventListener('click',event=>{
    const type=event.target.closest('[data-elevator-action]')?.dataset.elevatorAction;
    if(!type) return;
    if(type==='freefall') dispatch({type:'setting',key:'acc',value:-G});
    else dispatch({type:type==='load'&&getState().loaded?'unload':type});
  },options);
  host.addEventListener('change',event=>{
    const input=event.target,key=input.dataset.elevatorSetting;
    let action;
    if(input===entry) action={type:'entry',value:entry.value};
    else if(key&&Number.isFinite(input.valueAsNumber)) action={type:'setting',key,value:input.valueAsNumber};
    if(!action||!dispatch(action)) paint(getState());
  },options);
  return {paint,pose:()=>pose,destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
}
export const practice={
  id,name:['Cân trong thang máy','Apparent weight in an elevator'],
  prompt:['Mở cửa và đặt tải lên cân. Đóng cửa, chọn gia tốc rồi bật bộ điều khiển để chạy buồng thang.','Open the door and place a mass on the scale. Close the door, set the acceleration and power on the controller to run the cabin.'],
  task:['Giữ nguyên tải, đo khi gia tốc âm, bằng 0, dương và bằng −g. Thử cùng một gia tốc với hai vận tốc đầu trái dấu, rồi kiểm tra N − mg = ma.','Keep the load fixed and measure with negative, zero, positive and −g acceleration. Compare the same acceleration with opposite initial velocities, then test N − mg = ma.'],
  limitations:['Mô hình lấy mẫu sau 0,250 s gia tốc không đổi. Số chỉ cân có độ chia 0,01 N. Thời gian hình động được giãn ra để quan sát buồng thang.','The model samples after 0.250 s of constant acceleration. The scale resolves 0.01 N. The animation is slowed to make the cabin motion visible.'],
  columns,initial,validate,apply,measure,
  validateReading(s,values) {
    const expected=measure(s);
    return !!expected&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>expected[key]===values[key]);
  },
  mount
};
