import {evaluate} from '../models.js?v=74';

const trackEndM = 5;
const gateTicks = Array.from({length:19}, (_, i) => i - 9).filter(Boolean);
// Short captures resolve fast passes before the bumper. Newton and incline
// use the common 10 s stationary clock limit in models.js.
const seconds = [.05,.1,.2,.25,.5,.75,1,1.25,1.5,2,3,4,5,6,8,10,15,20,25,30];
const setupKeys = ['cart','launcher','drive','surface'];
const columns = {
  timeS:{key:'timeS',label:['Thời gian từ lúc thả','Time since release'],unit:'s'},
  positionM:{key:'positionM',label:['Vị trí xe','Cart position'],unit:'m'},
  velocityMs:{key:'velocityMs',label:['Vận tốc','Velocity'],unit:'m/s'},
  accelerationMs2:{key:'accelerationMs2',label:['Gia tốc','Acceleration'],unit:'m/s²'},
  launchSpeedMs:{key:'launchSpeedMs',label:['Vận tốc đầu','Initial velocity'],unit:'m/s'},
  forceN:{key:'forceN',label:['Lực dọc ray','Force along rail'],unit:'N'},
  massKg:{key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
  angleDeg:{key:'angleDeg',label:['Góc nghiêng','Incline angle'],unit:'°'},
  frictionMu:{key:'frictionMu',label:['Hệ số ma sát','Friction coefficient'],unit:''},
  frictionN:{key:'frictionN',label:['Lực ma sát','Friction force'],unit:'N'},
  normalN:{key:'normalN',label:['Phản lực','Normal force'],unit:'N'},
};
const messages = {
  invalid:['Thao tác này nằm ngoài giới hạn của bàn đo.','That action is outside the bench limits.'],
  missingCart:['Đặt vật ở vạch 0 trước khi thả.','Place the object at the 0 mark before releasing it.'],
  missingEquipment:['Gắn bộ phận cần thiết trước khi thả.','Install the required equipment before releasing the object.'],
  missingGates:['Lắp hai cổng quang tại hai vị trí khác nhau.','Install both photogates at different positions.'],
  overlap:['Hai cổng cần ở hai vạch khác nhau.','The two gates must be on different marks.'],
  running:['Đang thu mẫu. Chờ thiết bị chốt số đọc.','Sampling in progress. Wait for the instruments to latch the reading.'],
  stop:['Vật đã đến chốt. Vận tốc được đo ngay trước va chạm.','The object reached the bumper. Velocity was sampled just before contact.'],
  missed:['Vật chưa đi qua A rồi B trong lượt đo. Đặt lại cổng hoặc lấy mẫu theo thời gian.','The object did not reach A then B during the run. Reposition the gates or sample by time.'],
  sampled:['Thiết bị đã chốt số đọc.','The instruments have latched the reading.'],
  drop:['Thả bộ phận tại vạch 0 trên ray.','Drop the equipment at the 0 mark on the track.'],
  gateDrop:['Đưa cổng quang đến một vạch trên ray.','Move the photogate to a mark on the track.'],
  setup:['Lắp dụng cụ rồi bắt đầu một lượt đo.','Assemble the equipment, then begin a measurement.'],
};
const partNames = {
  cart:['Đặt xe lên ray','Place cart on rail'],
  launcher:['Gắn bộ thả xe','Fit launcher'],
  drive:['Gắn bộ kéo','Fit drive'],
  surface:['Lắp mặt nghiêng','Fit ramp surface'],
};
const setting = (min,max,step,initial,label,unit) => ({min,max,step,initial,label,unit});
const launchSpeed = initial => setting(-25,25,.01,initial,columns.launchSpeedMs.label,'m/s');
const mass = (max,initial) => setting(.05,max,.01,initial,columns.massKg.label,'kg');
const commonLimits = [
  'Ray có chốt tại ±5 m. Chiều dương hướng sang phải. Mỗi cổng chỉ chốt lần đầu vật đến. Máy ghi có độ chia 0,001 s, 0,01 m, 0,01 m/s và 0,01 m/s². Hình động có thể chạy nhanh hoặc chậm so với đồng hồ đo.',
  'The rail has stops at ±5 m. Rightward motion is positive. Each gate latches the first arrival. The logger resolves 0.001 s, 0.01 m, 0.01 m/s and 0.01 m/s². Animation speed can differ from the measurement clock.'
];
const definitions = {
  uniform:{
    name:['Chuyển động thẳng đều','Uniform linear motion'],
    prompt:['Đặt xe và gắn bộ thả trên ray, rồi đặt hai cổng quang. Thả xe để ghi vị trí ở các thời điểm khác nhau.',
      'Place the cart and launcher on the track, then position the two photogates. Release the cart and record its position at different times.'],
    task:['Giữ vận tốc đầu, lặp lại ở các mốc thời gian hoặc dời cổng B. So sánh độ dốc của đồ thị vị trí theo thời gian khi đổi vận tốc.',
      'Keep launch speed fixed and repeat at different times or move gate B. Compare slopes of position against time after changing the speed.'],
    assumption:['Ray ngang lí tưởng giữ vận tốc không đổi sau khi thả.','The ideal horizontal rail preserves velocity after release.'],
    required:['cart','launcher'],settings:{launchSpeedMs:launchSpeed(2)},limitS:30,
    columns:['timeS','positionM','velocityMs','launchSpeedMs'],
    input:s=>({v:s.launchSpeedMs}),
  },
  acceleration:{
    name:['Chuyển động biến đổi đều','Uniformly accelerated motion'],
    prompt:['Đặt xe, gắn bộ thả và bộ kéo. Chỉnh gia tốc dương hoặc âm rồi theo dõi xe từ hai cổng quang hoặc đồng hồ.',
      'Place the cart, attach the launcher and drive, and set a positive or negative acceleration. Observe the cart using the gates or clock.'],
    task:['Giữ vận tốc đầu rồi lấy ít nhất năm mẫu tại các thời điểm khác nhau. Dùng độ dốc đồ thị vận tốc để xác định gia tốc. Thử ca xe đổi chiều trước chốt.',
      'Keep launch speed fixed and take at least five samples at different times. Use the velocity graph slope to determine acceleration. Try a case in which the cart reverses before a stop.'],
    assumption:['Bộ kéo duy trì gia tốc có dấu không đổi, kể cả sau khi xe đổi chiều.','The drive maintains a constant signed acceleration through a reversal.'],
    required:['cart','launcher','drive'],settings:{
      launchSpeedMs:launchSpeed(2),
      accelerationMs2:setting(-10,25,.01,1,columns.accelerationMs2.label,'m/s²'),
    },limitS:30,
    columns:['timeS','velocityMs','positionM','accelerationMs2','launchSpeedMs'],
    input:s=>({v0:s.launchSpeedMs,acc:s.accelerationMs2}),
  },
  newton:{
    name:['Định luật II Newton','Newton’s second law'],
    prompt:['Đặt xe lên ray, gắn bộ kéo và đặt cổng đo. Thay lực hoặc khối lượng rồi thả xe từ nghỉ.',
      'Place the cart on the track, attach the drive and position the gates. Change force or mass, then release the cart from rest.'],
    task:['Giữ khối lượng và đổi lực, gồm ít nhất một lực âm và một lượt 0 N. Sau đó giữ lực, thêm tải lên xe rồi đo lại để kiểm tra F = ma.',
      'Keep mass fixed and vary force, including a negative force and a 0 N run. Then hold the force constant, add ballast and test F = ma again.'],
    assumption:['Bộ kéo tạo hợp lực dọc ray không đổi trên ray ngang lí tưởng.','The drive applies a constant net force along the ideal horizontal rail.'],
    required:['cart','drive'],settings:{forceN:setting(-75,75,.05,4,columns.forceN.label,'N'),massKg:mass(50,2)},limitS:10,
    columns:['forceN','accelerationMs2','massKg','timeS','positionM','velocityMs'],
    input:s=>({force:s.forceN,m:s.massKg}),
  },
  incline:{
    name:['Mặt phẳng nghiêng','Inclined plane'],
    prompt:['Lắp mặt nghiêng, đặt vật ở vạch 0 và đặt hai cổng quang. Thay góc hoặc ma sát rồi thả vật từ nghỉ.',
      'Fit the inclined surface, place the object at the 0 mark and place the photogates. Change the angle or friction and release from rest.'],
    task:['Tăng hệ số ma sát đến khi vật nằm yên. Dùng đồng hồ để ghi trạng thái này, rồi hạ ma sát và so sánh gia tốc ở các góc nghiêng khác nhau.',
      'Increase the friction coefficient until the object stays at rest. Use timed sampling to record that state, then reduce friction and compare accelerations at different angles.'],
    assumption:['Mô hình dùng cùng hệ số ma sát cho ngưỡng bắt đầu trượt và ma sát trượt.','The model uses the same coefficient for the onset of sliding and sliding friction.'],
    required:['surface','cart'],settings:{
      angleDeg:setting(5,40,1,25,columns.angleDeg.label,'°'),
      frictionMu:setting(0,.7,.01,.15,columns.frictionMu.label,''),
      massKg:mass(30,1),
    },limitS:10,
    columns:['angleDeg','accelerationMs2','frictionMu','massKg','timeS','positionM','velocityMs','frictionN','normalN'],
    input:s=>({angle:s.angleDeg,mu:s.frictionMu,m:s.massKg}),
  },
};

const plain = s => s !== null && typeof s === 'object' && Object.getPrototypeOf(s) === Object.prototype;
const isGate = n => n === null || gateTicks.includes(n);
const setupGood = (def,s) => def.required.every(key=>s[key]) && s.first !== null && s.second !== null && s.first !== s.second;
const quantize = (value,digits) => Number(value.toFixed(digits)) || 0;
function validNumber(value,field) {
  return Number.isFinite(value) && value >= field.min && value <= field.max
    && Math.abs((value-field.min)/field.step - Math.round((value-field.min)/field.step)) <= 1e-7;
}
function initial(def) {
  return {cart:false,launcher:false,drive:false,surface:false,first:null,second:null,trigger:'clock',limitS:1,phase:'setup',
    ...Object.fromEntries(Object.entries(def.settings).map(([key,field])=>[key,field.initial]))};
}

// Earliest positive-time arrival, including a mark encountered after reversal.
export function firstCartArrival(v0,a,x) {
  // Mirror leftward launches so the stable quadratic root still uses
  // the sum of magnitudes. The other root covers arrivals after reversal.
  if (v0<0) return firstCartArrival(-v0,-a,-x);
  if (Math.abs(a)<1e-12) return v0>0&&x>0?x/v0:Infinity;
  const discriminant=v0*v0+2*a*x;
  if (discriminant<0) return Infinity;
  const root=Math.sqrt(discriminant);
  const forward=2*x/(v0+root), reflected=(-v0-root)/a;
  return Math.min(forward>0?forward:Infinity,reflected>0?reflected:Infinity);
}

function runPlan(id,def,state) {
  const input=def.input(state), start=evaluate(id,input);
  const arrive=x=>firstCartArrival(start.v,start.acc??0,x);
  const bumper=Math.min(arrive(-trackEndM),arrive(trackEndM));
  const limit=Math.min(state.limitS,bumper);
  const first=state.first===null?Infinity:arrive(state.first/2);
  const second=state.second===null?Infinity:arrive(state.second/2);
  const captured=state.trigger==='clock'||(second<=limit+1e-9 && first<second);
  const duration=captured && state.trigger==='gate'?second:limit;
  return {input,duration,first,second,captured,bumper:bumper<=duration+1e-9};
}

function validate(id,def,state) {
  if (!plain(state) || Object.keys(state).length!==9+Object.keys(def.settings).length
      || !setupKeys.every(key=>typeof state[key]==='boolean' && (def.required.includes(key)||state[key]===false))
      || !isGate(state.first) || !isGate(state.second) || state.first!==null && state.first===state.second
      || !['clock','gate'].includes(state.trigger) || !seconds.includes(state.limitS) || state.limitS>def.limitS
      || !['setup','running','sampled','missed'].includes(state.phase)
      || !Object.entries(def.settings).every(([key,field])=>validNumber(state[key],field))) return false;
  if ((state.launcher||state.drive)&&!state.cart || id==='incline'&&state.cart&&!state.surface) return false;
  if (state.phase==='setup') return true;
  if (!setupGood(def,state)) return false;
  return state.phase==='running'||runPlan(id,def,state).captured===(state.phase==='sampled');
}

function measure(id,def,state) {
  if (!validate(id,def,state)||state.phase!=='sampled') return null;
  const plan=runPlan(id,def,state);
  const result=evaluate(id,{...plan.input,t:plan.duration});
  const readings={...state,timeS:quantize(result.t,3),positionM:quantize(result.x,2),velocityMs:quantize(result.v,2),
    accelerationMs2:quantize(result.acc??0,2),frictionN:quantize(result.friction??0,3),normalN:quantize(result.normal??0,3)};
  return Object.fromEntries(def.columns.map(key=>[key,readings[key]]));
}

function apply(id,def,state,action) {
  if (!validate(id,def,state)||!plain(action)) return {message:messages.invalid};
  const change=fields=>({state:{...state,phase:'setup',...fields}});
  if (state.phase==='running') {
    if (action.type!=='finish') return {message:messages.running};
    const plan=runPlan(id,def,state);
    if (!Number.isFinite(action.elapsedS)||action.elapsedS<plan.duration-1e-9||action.elapsedS>plan.duration+.01) {
      return {message:messages.running};
    }
    return {state:{...state,phase:plan.captured?'sampled':'missed'},
      message:!plan.captured?messages.missed:plan.bumper?messages.stop:messages.sampled};
  }
  switch (action.type) {
    case 'install':
      if (!def.required.includes(action.part)||state[action.part]) break;
      if (id==='incline'&&!state.surface&&action.part==='cart') return {message:messages.missingEquipment};
      if (['launcher','drive'].includes(action.part)&&!state.cart) return {message:messages.missingCart};
      return change({[action.part]:true});
    case 'setting':
      if (Object.hasOwn(def.settings,action.key)&&validNumber(action.value,def.settings[action.key])) {
        return change({[action.key]:action.value});
      }
      break;
    case 'gate':
      if (['first','second'].includes(action.gate)&&isGate(action.tick)) {
        const other=action.gate==='first'?'second':'first';
        if (action.tick!==null&&action.tick===state[other]) return {message:messages.overlap};
        return change({[action.gate]:action.tick});
      }
      break;
    case 'limit':
      if (seconds.includes(action.value)&&action.value<=def.limitS) return change({limitS:action.value});
      break;
    case 'trigger':
      if (['clock','gate'].includes(action.value)) return change({trigger:action.value});
      break;
    case 'missed-drop':
      return {message:messages.drop};
    case 'missed-gate':
      return {message:messages.gateDrop};
    case 'release':
      if (!state.cart) return {message:messages.missingCart};
      if (!def.required.every(key=>state[key])) return {message:messages.missingEquipment};
      if (!setupGood(def,state)) return {message:messages.missingGates};
      return change({phase:'running'});
  }
  return {message:messages.invalid};
}

const boardWidth=560, boardHeight=345, originX=280, originY=156, pxPerM=42;
const rotation=state=>(state.angleDeg??0)*Math.PI/180;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const gateName={first:['Cổng A','Gate A'],second:['Cổng B','Gate B']};

function renderBench(id,def,t,format) {
  const caption=part=>t(part==='cart'&&id==='incline'?['Đặt vật lên ray','Place block on rail']:partNames[part]);
  const gateOptions=`<option value="">${t(['Chưa lắp','Detached'])}</option>`+
    gateTicks.map(tick=>`<option value="${tick}">${format.format(tick/2)} m</option>`).join('');
  const ticks=Array.from({length:11},(_,i)=>i-5).map(mark=>
    `<path d="M${mark*pxPerM} 10v8"/><text x="${mark*pxPerM}" y="34">${mark}</text>`).join('');
  return `<section class="cart-track-apparatus" aria-label="${t(['Ray thí nghiệm có cổng quang','Experiment track with photogates'])}">
    <div class="cart-track-parts">${def.required.map(part=>
      `<button type="button" data-cart-install="${part}">${caption(part)}</button>`).join('')}</div>
    <div class="cart-track-board" data-cart-board>
      <svg viewBox="0 0 ${boardWidth} ${boardHeight}" preserveAspectRatio="none" aria-hidden="true">
        <path class="cart-ground" d="M48 306h464M112 306l-21 16m65-16-21 16m65-16-21 16m65-16-21 16m65-16-21 16m65-16-21 16m65-16-21 16m65-16-21 16m65-16-21 16"/>
        <path class="cart-base" d="M263 306l17-153 17 153z"/>
        <g data-cart-rail>
          <rect class="cart-rail" x="-210" y="-2" width="420" height="12" rx="3"/>
          <path class="cart-bumpers" d="M-210 -15v20m420-20v20"/>
          <g class="cart-ticks" text-anchor="middle">${ticks}<text x="229" y="34">m</text></g>
          <rect class="cart-origin" x="-13" y="-15" width="26" height="31" rx="3"/>
          <g class="cart-launcher" data-cart-drawing="launcher"><path d="M-40 -7v-29h18v29m-9-17h19"/></g>
          <g class="cart-drive" data-cart-drawing="drive"><rect x="12" y="-31" width="31" height="25" rx="3"/><path data-cart-drive-arrow/></g>
          <path class="cart-gate-line" data-cart-gate-line="first" d="M0 -24v32"/>
          <path class="cart-gate-line" data-cart-gate-line="second" d="M0 -24v32"/>
          <g data-cart-vehicle>
            ${id==='incline'
              ? '<rect class="cart-chassis" x="-20" y="-23" width="40" height="21" rx="3"/><rect class="cart-metal" x="-14" y="-17" width="10" height="9" rx="1"/>'
              : '<rect class="cart-chassis" x="-22" y="-23" width="44" height="15" rx="4"/><rect class="cart-metal" x="-14" y="-33" width="28" height="11" rx="3"/><circle class="cart-wheel" cx="-14" cy="-6" r="5"/><circle class="cart-wheel" cx="14" cy="-6" r="5"/>'}
          </g>
        </g>
      </svg>
      ${Object.keys(gateName).map(gate=>`<button type="button" data-cart-marker="${gate}" role="slider" hidden aria-label="${t(gateName[gate])}" aria-valuemin="-4.5" aria-valuemax="4.5">${gate==='first'?'A':'B'}</button>`).join('')}
    </div>
    <p class="cart-track-spatial-help" data-cart-spatial-help hidden>${t(['Kéo dụng cụ từ khay lên đế lắp. Kéo cổng A và B dọc ray và nhấn nút thả trên bàn. Các nút lắp và ô chọn vị trí cũng dùng được bằng bàn phím.','Drag the equipment from the tray to its mount. Slide gates A and B along the rail and press the release switch on the bench. The fit buttons and position menus also support the keyboard.'])}</p>
    <div class="cart-track-controls">
      ${Object.entries(gateName).map(([gate,label])=>`<label>${t(label)}<select data-cart-gate="${gate}">${gateOptions}</select></label>`).join('')}
      ${Object.entries(def.settings).map(([key,field])=>`<label>${t(field.label)} <small>${field.unit}</small><input type="number" data-cart-setting="${key}" min="${field.min}" max="${field.max}" step="${field.step}"></label>`).join('')}
      <label>${t(['Cách lấy mẫu','Sample trigger'])}<select data-cart-trigger>
        <option value="clock">${t(['Theo thời gian','By time'])}</option>
        <option value="gate">${t(['Qua A rồi B','Past A then B'])}</option>
      </select></label>
      <label>${t(['Thời gian đo tối đa','Maximum acquisition time'])}<select data-cart-limit>
        ${seconds.filter(value=>value<=def.limitS).map(value=>`<option value="${value}">${format.format(value)} s</option>`).join('')}
      </select></label>
    </div>
    <div class="cart-track-actions"><button type="button" class="practice-primary" data-cart-release>${t(['Thả và đo','Release and measure'])}</button></div>
    <dl class="cart-track-displays">
      <div><dt>${t(['Đồng hồ','Clock'])}</dt><dd data-cart-readout="clock">—</dd></div>
      <div><dt>${t(gateName.first)}</dt><dd data-cart-readout="first">—</dd></div>
      <div><dt>${t(gateName.second)}</dt><dd data-cart-readout="second">—</dd></div>
    </dl>
    <p class="cart-track-help" data-cart-message role="status"></p>
  </section>`;
}

function mount(id,def,host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(), eventOptions={signal:life.signal};
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  host.innerHTML=renderBench(id,def,t,format);
  const q=query=>host.querySelector(query);
  const board=q('[data-cart-board]'), rail=q('[data-cart-rail]'), vehicle=q('[data-cart-vehicle]');
  const direction=q('[data-cart-drive-arrow]');
  const firstReadout=q('[data-cart-readout=first]'), secondReadout=q('[data-cart-readout=second]');
  const clock=q('[data-cart-readout=clock]'), message=q('[data-cart-message]');
  const release=q('[data-cart-release]'), limit=q('[data-cart-limit]'), trigger=q('[data-cart-trigger]');
  const fields=[...host.querySelectorAll('[data-cart-setting], [data-cart-gate], [data-cart-install]')];
  const markers=[...host.querySelectorAll('[data-cart-marker]')];
  const gateLines=Object.fromEntries(Object.keys(gateName).map(gate=>[gate,q('[data-cart-gate-line='+gate+']')]));
  let moving=false, animation=0, drag=null, suppressedPart=null, suppressClickUntil=0;
  let spatial=false, pose={x:0,time:0,first:false,second:false};
  const spatialHelp=q('[data-cart-spatial-help]');
  const write=(element,text)=>{ if(element.textContent!==text) element.textContent=text; };
  const showTime=value=>format.format(quantize(value,3))+' s';

  function renderRig(state,x) {
    const angle=rotation(state);
    rail.setAttribute('transform','translate('+originX+' '+originY+') rotate('+angle*180/Math.PI+')');
    vehicle.style.display=state.cart?'':'none';
    vehicle.setAttribute('transform','translate('+clamp(x,-trackEndM,trackEndM)*pxPerM+' 0)');
    for(const marker of markers) {
      const gate=marker.dataset.cartMarker;
      const tick=drag?.gate===gate?drag.tick:state[gate];
      marker.hidden=tick===null;
      const line=gateLines[gate];
      line.style.display=tick===null?'none':'';
      if(tick===null) continue;
      const offset=tick/2*pxPerM;
      const vertical=(originY+offset*Math.sin(angle))/boardHeight*100;
      line.setAttribute('transform','translate('+offset+' 0)');
      marker.style.left=(originX+offset*Math.cos(angle))/boardWidth*100+'%';
      const side=gate==='first'?' - 25px':' + 25px';
      marker.style.top='clamp(23px, calc('+vertical+'%'+side+'), calc(100% - 23px))';
      marker.setAttribute('aria-valuenow',String(tick/2));
      marker.setAttribute('aria-valuetext',format.format(tick/2)+' m');
    }
  }

  function drawAt(state,plan,time) {
    pose={x:evaluate(id,{...plan.input,t:time}).x,time,first:plan.first<=time+1e-9,second:plan.second<=time+1e-9};
    renderRig(state,pose.x);
    write(clock,showTime(time));
    write(firstReadout,plan.first<=time+1e-9?showTime(plan.first):'—');
    write(secondReadout,plan.second<=time+1e-9?showTime(plan.second):'—');
  }

  function startAnimation(state,plan) {
    moving=true;
    const startTime=labTime.performance.now();
    const reduce=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const milliseconds=reduce?180:Math.min(2600,Math.max(1000,plan.duration*850));
    const tick=now=>{
      if(!moving) return;
      const ratio=Math.min(1,Math.max(0,(now-startTime)/milliseconds));
      if(!reduce||ratio===1) drawAt(state,plan,plan.duration*ratio);
      if(ratio<1) animation=labTime.requestAnimationFrame(tick);
      else {
        moving=false;
        dispatch({type:'finish',elapsedS:plan.duration});
      }
    };
    animation=labTime.requestAnimationFrame(tick);
  }

  function paint(state) {
    const busy=state.phase==='running';
    if(!busy&&moving){labTime.cancelAnimationFrame(animation);moving=false;}
    for(const field of fields) {
      const {cartSetting,cartGate,cartInstall}=field.dataset;
      field.disabled=busy||Boolean(cartInstall&&state[cartInstall]);
      if(cartSetting) field.value=state[cartSetting];
      if(cartGate) field.value=state[cartGate]??'';
    }
    for(const control of [release,trigger,limit,...markers]) control.disabled=busy;
    trigger.value=state.trigger;
    limit.value=state.limitS;
    for(const part of ['drive','launcher']) q('[data-cart-drawing='+part+']').style.display=state[part]?'':'none';
    const forceSign=Math.sign(state.forceN??state.accelerationMs2??0);
    direction.setAttribute('d',forceSign<0?'M34 -18H21m4-4-4 4 4 4':forceSign>0?'M21 -18h13m-4-4 4 4-4 4':'M22 -18h11');
    board.classList.toggle('cart-surface-loaded',state.surface);
    if(state.phase==='setup') {
      pose={x:0,time:0,first:false,second:false};
      renderRig(state,0);
      for(const display of [clock,firstReadout,secondReadout]) write(display,'—');
      write(message,t(messages.setup));
      return;
    }
    const plan=runPlan(id,def,state);
    if(busy) {
      if(!moving) {
        drawAt(state,plan,0);
        startAnimation(state,plan);
      }
      write(message,t(messages.running));
      return;
    }
    drawAt(state,plan,plan.duration);
    write(message,t(state.phase==='missed'?messages.missed:plan.bumper?messages.stop:messages.sampled));
  }

  function hitTick(event) {
    const box=board.getBoundingClientRect(), angle=rotation(getState());
    const position=((event.clientX-box.left)/box.width*boardWidth-originX)*2/(pxPerM*Math.cos(angle));
    return gateTicks.reduce((best,tick)=>Math.abs(tick-position)<Math.abs(best-position)?tick:best,gateTicks[0]);
  }
  host.addEventListener('pointerdown',event=>{
    if(spatial||drag||event.button!==0) return;
    const control=event.target.closest('[data-cart-install], [data-cart-marker]');
    if(!control||control.disabled) return;
    const gate=control.dataset.cartMarker;
    drag={pointer:event.pointerId,part:control.dataset.cartInstall,gate,tick:gate?getState()[gate]:null,x:event.clientX,y:event.clientY,moved:false};
    control.setPointerCapture(event.pointerId);
  },eventOptions);
  host.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.pointer) return;
    if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5) return;
    drag.moved=true;
    if(drag.gate) drag.tick=hitTick(event);
    board.classList.toggle('cart-drop-active',Boolean(drag.part));
    renderRig(getState(),0);
  },eventOptions);
  function endPointer(event,commit) {
    if(event.pointerId!==drag?.pointer) return;
    const previous=drag;
    drag=null;
    board.classList.remove('cart-drop-active');
    if(commit&&previous.moved) {
      suppressedPart=previous.part;
      suppressClickUntil=win.performance.now()+250;
      if(previous.gate) dispatch({type:'gate',gate:previous.gate,tick:previous.tick});
      else {
        const bounds=board.getBoundingClientRect();
        const x=(event.clientX-bounds.left)/bounds.width*boardWidth, y=(event.clientY-bounds.top)/bounds.height*boardHeight;
        const hitsOrigin=Math.abs(x-originX)<90 && Math.abs(y-originY)<75;
        dispatch(hitsOrigin?{type:'install',part:previous.part}:{type:'missed-drop'});
      }
    }
    paint(getState());
  }
  host.addEventListener('pointerup',event=>endPointer(event,true),eventOptions);
  for(const type of ['pointercancel','lostpointercapture']) {
    host.addEventListener(type,event=>endPointer(event,false),eventOptions);
  }
  host.addEventListener('keydown',event=>{
    const gate=event.target.dataset?.cartMarker;
    if(!gate||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const current=gateTicks.indexOf(getState()[gate]), offset=event.key==='ArrowRight'||event.key==='ArrowUp'?1:-1;
    const index=event.key==='Home'?0:event.key==='End'?gateTicks.length-1:clamp(current+offset,0,gateTicks.length-1);
    dispatch({type:'gate',gate,tick:gateTicks[index]});
  },eventOptions);
  host.addEventListener('click',event=>{
    const part=event.target.closest('[data-cart-install]')?.dataset.cartInstall;
    if(part&&(!event.detail||part!==suppressedPart||win.performance.now()>=suppressClickUntil)) dispatch({type:'install',part});
    if(event.target.closest('[data-cart-release]')) dispatch({type:'release'});
  },eventOptions);
  host.addEventListener('change',event=>{
    const field=event.target, {cartGate,cartSetting}=field.dataset;
    let action;
    if(cartGate) action={type:'gate',gate:cartGate,tick:field.value===''?null:Number(field.value)};
    if(cartSetting&&Number.isFinite(field.valueAsNumber)) action={type:'setting',key:cartSetting,value:field.valueAsNumber};
    if(field===trigger) action={type:'trigger',value:field.value};
    if(field===limit) action={type:'limit',value:Number(field.value)};
    if(!action||!dispatch(action)) paint(getState());
  },eventOptions);
  return {
    paint,
    pose:()=>pose,
    setSpatialMode(enabled){spatial=enabled;spatialHelp.hidden=!enabled;},
    destroy(){moving=false;labTime.cancelAnimationFrame(animation);life.abort();}
  };
}

function buildPractice(id) {
  const def=definitions[id];
  return {
    id,name:def.name,prompt:def.prompt,task:def.task,
    limitations:commonLimits.map((copy,index)=>def.assumption[index]+' '+copy),
    columns:def.columns.map(key=>columns[key]),
    initial:()=>initial(def),
    validate:s=>validate(id,def,s),
    apply:(s,action)=>apply(id,def,s,action),
    measure:s=>measure(id,def,s),
    validateReading(s,values) {
      const expected=measure(id,def,s);
      return Boolean(expected&&plain(values)&&Object.keys(values).length===def.columns.length
        &&def.columns.every(key=>values[key]===expected[key]));
    },
    mount:(host,environment)=>mount(id,def,host,environment),
  };
}

export const uniformPractice=buildPractice('uniform');
export const accelerationPractice=buildPractice('acceleration');
export const newtonPractice=buildPractice('newton');
export const inclinePractice=buildPractice('incline');
