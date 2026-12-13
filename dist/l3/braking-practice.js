import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';

const id='braking';
const fields=Object.fromEntries(experiments.find(experiment=>experiment.id===id).params
  .filter(field=>field.key!=='t').map(field=>[field.key,field]));
const spans=[.01,.5,2,25,250,2500,125000];
const tickCount=1000;
export const brakingMark=(tick,span)=>tick*span/tickCount;
export const brakingTick=(metres,span)=>Math.round(metres/span*tickCount);
export const brakingTickCount=tickCount;
const copies={
  invalid:['Thiết lập nằm ngoài giới hạn của đường thử.','The setting is outside the test track limits.'],
  car:['Đặt xe tại vạch bắt đầu trước.','Place the car at the starting mark first.'],
  brake:['Lắp bộ phanh lên xe trước.','Fit the brake to the car first.'],
  detector:['Lắp cổng quang để kích hoạt bộ ghi trên xe.','Fit the photogate to arm the onboard logger.'],
  before:['Xe đã dừng trước cổng. Dời cổng về phía vạch bắt đầu rồi thử lại.','The car stopped before reaching the gate. Move it toward the start and try again.'],
  beyond:['Xe chạm cuối đường thử khi vẫn còn chuyển động. Chọn thang dài hơn hoặc tăng gia tốc hãm.','The car reached the track end while moving. Select a longer track or increase deceleration.'],
  moving:['Đang theo dõi xe từ lúc phanh.','Tracking the car from the instant braking begins.'],
  latched:['Cổng quang đã kích hoạt bộ ghi. Xe dừng và bộ ghi đã chốt số đo.','The photogate armed the logger. The car stopped and the logger latched the readings.'],
  drop:['Đặt dụng cụ vào đúng ngàm trên đường thử.','Drop the equipment on its mount on the test track.'],
  setup:['Lắp xe, bộ phanh và cổng quang. Dự đoán xe sẽ dừng ở đâu trước khi bắt đầu phanh.','Fit the car, brake and photogate. Predict where the car will stop before triggering the brake.']
};
const columns=[
  {key:'speedSquared',label:['Bình phương tốc độ đầu','Initial speed squared'],unit:'m²/s²'},
  {key:'distanceM',label:['Quãng đường dừng','Stopping distance'],unit:'m'},
  {key:'timeS',label:['Thời gian dừng','Stopping time'],unit:'s'},
  {key:'speedMs',label:['Tốc độ đầu','Initial speed'],unit:'m/s'},
  {key:'decelerationMs2',label:['Độ lớn gia tốc hãm','Deceleration magnitude'],unit:'m/s²'},
  {key:'gateM',label:['Vị trí cổng quang','Photogate position'],unit:'m'},
  {key:'gateTimeS',label:['Thời gian tới cổng','Time to the gate'],unit:'s'},
  {key:'runwayM',label:['Chiều dài đường thử','Track length'],unit:'m'}
];
const initial=()=>({cart:false,brake:false,gate:null,span:25,speed:fields.speed.value,deceleration:fields.deceleration.value,phase:'setup'});
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const quantize=(n,digits)=>Number(n.toFixed(digits))||0;
const onGrid=(n,field)=>Number.isFinite(n)&&n>=field.min&&n<=field.max
  &&Math.abs((n-field.min)/field.step-Math.round((n-field.min)/field.step))<1e-8;

export function brakingPlan(s) {
  const params={speed:s.speed,deceleration:s.deceleration};
  const summary=evaluate(id,params);
  // Use the rationalized quadratic root so very short distances retain their precision.
  const arrival=distance=>2*distance/(s.speed+Math.sqrt(Math.max(0,s.speed**2-2*s.deceleration*distance)));
  const gateM=brakingMark(s.gate??0,s.span);
  const tolerance=1e-11*Math.max(1,summary.stopDistance);
  const beyond=summary.stopDistance>s.span+tolerance;
  const missed=s.gate===null||gateM>summary.stopDistance+tolerance;
  const filmTime=beyond?arrival(s.span):summary.stopTime;
  const gateTime=s.gate!==null&&!missed?arrival(gateM):null;
  return {params,summary,gateM,gateTime,filmTime,issue:beyond?'beyond':missed?'before':null};
}
function validate(s) {
  if(!plain(s)||Object.keys(s).length!==7||typeof s.cart!=='boolean'||typeof s.brake!=='boolean'||s.brake&&!s.cart
     ||!spans.includes(s.span)||!Object.entries(fields).every(([key,field])=>onGrid(s[key],field))
     ||s.gate!==null&&(!Number.isInteger(s.gate)||s.gate<1||s.gate>tickCount)
     ||!['setup','running','captured','missed'].includes(s.phase)) return false;
  if(s.phase==='setup') return true;
  if(!s.cart||!s.brake||s.gate===null) return false;
  return s.phase==='running'||(s.phase==='captured')===(brakingPlan(s).issue===null);
}
function apply(s,action) {
  if(!validate(s)||!plain(action)) return {message:copies.invalid};
  const change=patch=>({state:{...s,phase:'setup',...patch}});
  if(s.phase==='running') {
    const plan=brakingPlan(s);
    if(action.type!=='finish'||!Number.isFinite(action.seconds)||action.seconds<plan.filmTime-1e-10
       ||action.seconds>plan.filmTime+.01) return {message:copies.moving};
    return {...change({phase:plan.issue?'missed':'captured'}),message:copies[plan.issue??'latched']};
  }
  switch(action.type) {
    case 'install':
      if(action.part==='cart'&&!s.cart) return change({cart:true});
      if(action.part==='brake'&&!s.brake) return s.cart?change({brake:true}):{message:copies.car};
      if(action.part==='gate'&&s.gate===null) return change({gate:750});
      break;
    case 'setting':
      if(Object.hasOwn(fields,action.key)&&onGrid(action.value,fields[action.key])) return change({[action.key]:action.value});
      break;
    case 'span':
      if(spans.includes(action.value)) return action.value===s.span?{state:s}:change({span:action.value,gate:null});
      break;
    case 'gate':
      if(s.gate===null) return {message:copies.detector};
      if(Number.isInteger(action.tick)&&action.tick>=1&&action.tick<=tickCount) return change({gate:action.tick});
      break;
    case 'missed-drop': return {message:copies.drop};
    case 'start':
      if(!s.cart) return {message:copies.car};
      if(!s.brake) return {message:copies.brake};
      if(s.gate===null) return {message:copies.detector};
      return {...change({phase:'running'}),message:copies.moving};
  }
  return {message:copies.invalid};
}
function measure(s) {
  if(!validate(s)||s.phase!=='captured') return null;
  const plan=brakingPlan(s);
  return {speedSquared:quantize(s.speed**2,4),distanceM:quantize(plan.summary.stopDistance,5),
    timeS:quantize(plan.summary.stopTime,3),speedMs:s.speed,decelerationMs2:s.deceleration,
    gateM:quantize(plan.gateM,5),gateTimeS:quantize(plan.gateTime,3),runwayM:s.span};
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(), events={signal:life.signal};
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:5});
  const format=(value,unit)=>number.format(value)+' '+unit;
  const parts={cart:['Đặt xe vào vạch 0','Place the car at zero'],brake:['Lắp bộ phanh','Fit the brake'],gate:['Gắn cổng quang','Fit the photogate']};
  const tickMarks=Array.from({length:6},(_,i)=>`<path d="M${67+i*66} 144v12"/><text x="${67+i*66}" y="178" data-braking-tick="${i}" text-anchor="middle"/>`).join('');
  host.innerHTML=`<section class="braking-apparatus" aria-label="${t(['Đường thử phanh xe','Braking test track'])}">
    <div class="braking-tools">${Object.entries(parts).map(([name,label])=>`<button type="button" data-braking-install="${name}">${t(label)}</button>`).join('')}</div>
    <div data-braking-stage>
      <svg viewBox="0 0 462 240" aria-hidden="true">
        <rect x="40" y="98" width="385" height="44" rx="5" class="braking-track"/>
        <path d="M66 107h331M397 99v43" class="braking-edges"/>
        <g class="braking-ruler">${tickMarks}</g>
        <g data-braking-cart>
          <path d="M-21 126v-26h10l7-10h24l7 12v24z" class="braking-body"/>
          <circle cx="-11" cy="127" r="8"/><circle cx="17" cy="127" r="8"/>
          <rect x="-19" y="105" width="12" height="8" data-braking-brake/>
        </g>
        <g data-braking-detector><path d="M-12 142V93h24v49"/><path d="M0 96v48" class="braking-beam"/></g>
      </svg>
    </div>
    <div class="braking-controls">
      <label>${t(columns[3].label)}<span><input type="number" data-braking-setting="speed" min="${fields.speed.min}" max="${fields.speed.max}" step="${fields.speed.step}"> m/s</span></label>
      <label>${t(columns[4].label)}<span><input type="number" data-braking-setting="deceleration" min="${fields.deceleration.min}" max="${fields.deceleration.max}" step="${fields.deceleration.step}"> m/s²</span></label>
      <label>${t(columns[7].label)}<select data-braking-span>${spans.map(span=>`<option value="${span}">${format(span,'m')}</option>`).join('')}</select></label>
      <label>${t(columns[5].label)}<span><input type="number" data-braking-position> m</span></label>
    </div>
    <button type="button" class="practice-primary" data-braking-start>${t(['Cho xe phanh','Trigger braking'])}</button>
    <dl class="braking-readouts">
      <div><dt>${t(['Vị trí xe','Car position'])}</dt><dd data-braking-reading="x">—</dd></div>
      <div><dt>${t(['Tốc độ xe','Car speed'])}</dt><dd data-braking-reading="v">—</dd></div>
      <div><dt>${t(['Cổng đã nhận xe','Car detected by gate'])}</dt><dd data-braking-reading="gate">—</dd></div>
    </dl>
    <p role="status" data-braking-status></p>
  </section>`;
  const q=selector=>host.querySelector(selector);
  const car=q('[data-braking-cart]'), brake=q('[data-braking-brake]'), detector=q('[data-braking-detector]');
  const read=key=>q('[data-braking-reading='+key+']');
  const position=q('[data-braking-position]'), span=q('[data-braking-span]');
  const settings=[...host.querySelectorAll('[data-braking-setting]')];
  const ticks=[...host.querySelectorAll('[data-braking-tick]')];
  let frame=0,pose={x:0,v:0,t:0,detected:false};

  function draw(s,plan,time) {
    const sample=evaluate(id,{...plan.params,t:time});
    const x=Math.min(s.span,sample.x);
    pose={x,v:sample.v,t:time,detected:s.phase!=='setup'&&plan.gateTime!==null&&time>=plan.gateTime-1e-10};
    car.style.display=s.cart?'':'none';
    car.setAttribute('transform','translate('+(67+330*x/s.span)+' 0)');
    brake.style.display=s.brake?'':'none';
    detector.style.display=s.gate===null?'none':'';
    detector.setAttribute('transform','translate('+(67+330*(s.gate??0)/tickCount)+' 0)');
    detector.classList.toggle('braking-detected',pose.detected);
    read('x').textContent=s.phase==='setup'?'—':format(x,'m');
    read('v').textContent=s.phase==='setup'?'—':format(sample.v,'m/s');
    read('gate').textContent=s.phase==='setup'?'—':t(pose.detected?['Đã nhận','Detected']:['Chưa nhận','No signal']);
  }
  function animate(s,plan) {
    const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const wallTime=reduced?260:Math.max(630,Math.min(3200,plan.filmTime*700));
    const tick=now=>{
      if(getState().phase!=='running'){frame=0;return;}
      const progress=Math.min(1,Math.max(0,(now-start)/wallTime));
      if(!reduced||progress===1) draw(s,plan,plan.filmTime*progress);
      if(progress<1) frame=labTime.requestAnimationFrame(tick);
      else {frame=0;dispatch({type:'finish',seconds:plan.filmTime});}
    };
    frame=labTime.requestAnimationFrame(tick);
  }
  function paint(s) {
    const busy=s.phase==='running', plan=brakingPlan(s);
    if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
    for(const key of Object.keys(parts)) {
      q('[data-braking-install='+key+']').disabled=busy||(key==='gate'?s.gate!==null:s[key]);
    }
    for(const input of settings) {input.disabled=busy;input.value=s[input.dataset.brakingSetting];}
    const step=s.span/tickCount;
    position.disabled=busy||s.gate===null;
    position.min=position.step=String(step);
    position.max=String(s.span);
    position.value=s.gate===null?'':quantize(plan.gateM,5);
    span.value=s.span;
    span.disabled=q('[data-braking-start]').disabled=busy;
    for(const [i,mark] of ticks.entries()) mark.textContent=format(i*s.span/5,'m');
    q('[data-braking-status]').textContent=t(s.phase==='setup'?copies.setup:busy?copies.moving:copies[plan.issue??'latched']);
    if(busy) {
      if(!frame){draw(s,plan,0);animate(s,plan);}
    } else draw(s,plan,s.phase==='setup'?0:plan.filmTime);
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button'), part=button?.dataset.brakingInstall;
    if(part) dispatch({type:'install',part});
    if(button?.hasAttribute('data-braking-start')) dispatch({type:'start'});
  },events);
  host.addEventListener('change',event=>{
    const input=event.target,key=input.dataset.brakingSetting;
    let action;
    if(input===span) action={type:'span',value:Number(span.value)};
    else if(Number.isFinite(input.valueAsNumber)) {
      if(key) action={type:'setting',key,value:input.valueAsNumber};
      else if(input===position) {
        const current=getState(), tick=brakingTick(input.valueAsNumber,current.span);
        if(Math.abs(brakingMark(tick,current.span)-input.valueAsNumber)<1e-8) action={type:'gate',tick};
      }
    }
    if(!action||!dispatch(action)) paint(getState());
  },events);
  return {paint,pose:()=>pose,destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
}
export const practice={
  id,name:['Phanh xe và quãng đường dừng','Braking and stopping distance'],
  prompt:['Đặt xe vào vạch 0, lắp bộ phanh và đặt cổng quang trên đường thử. Chọn tốc độ lúc bắt đầu phanh rồi kích hoạt bộ phanh.','Place the car at zero, fit its brake and position the photogate on the track. Choose the speed at brake onset, then trigger braking.'],
  task:['Giữ gia tốc hãm, tăng gấp đôi tốc độ đầu và so sánh quãng đường dừng. Lặp lại sau khi dời cổng hoặc đổi chiều dài đường thử.','Keep deceleration fixed, double the initial speed and compare stopping distances. Repeat after repositioning the gate or changing the track length.'],
  limitations:['Gia tốc hãm không đổi từ vạch 0. Cổng kích hoạt bộ ghi trên xe. Quãng đường có độ chia 0,00001 m và thời gian có độ chia 0,001 s. Hình động dùng tỉ lệ đường thử đã chọn.','Deceleration is constant from the zero mark. The gate arms the onboard logger. The logger resolves 0.00001 m and 0.001 s. The animation uses the selected track scale.'],
  columns,initial,validate,apply,measure,
  validateReading(s,values) {
    const expected=measure(s);
    return !!expected&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>expected[key]===values[key]);
  },mount
};
