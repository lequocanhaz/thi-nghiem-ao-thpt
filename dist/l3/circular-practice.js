import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';

const id='circular';
const fields=Object.fromEntries(experiments.find(experiment=>experiment.id===id).params
  .filter(({key})=>key!=='t').map(field=>[field.key,field]));
const spans=[.5,3,15];
const columns=[
  {key:'speedSquared',label:['Bình phương tốc độ','Speed squared'],unit:'m²/s²'},
  {key:'forceN',label:['Lực hướng tâm','Centripetal force'],unit:'N'},
  {key:'radiusM',label:['Bán kính','Radius'],unit:'m'},
  {key:'speedMs',label:['Tốc độ tiếp tuyến','Tangential speed'],unit:'m/s'},
  {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
  {key:'accelerationMs2',label:['Gia tốc hướng tâm','Centripetal acceleration'],unit:'m/s²'},
  {key:'periodS',label:['Chu kì từ hai xung','Period from two pulses'],unit:'s'},
  {key:'sampleTimeS',label:['Thời điểm xung thứ hai','Second pulse time'],unit:'s'}
];
const copy={
  invalid:['Thông số nằm ngoài giới hạn của bàn quay.','The setting is outside the turntable limits.'],
  arm:['Gắn tay quay vào trục trước.','Fit the arm to the axle first.'],
  object:['Khóa quả nặng vào con trượt trước khi chạy.','Lock the mass on its carriage before starting.'],
  gate:['Gắn cổng quang trên thanh cố định trước khi chạy.','Fit the photogate to the stationary guide before starting.'],
  align:['Cổng quang nằm lệch quỹ đạo. Dời cổng về đúng bán kính rồi chạy lại.','The beam missed the orbit. Align the gate radius and try again.'],
  busy:['Bàn đang quay. Chờ lấy đủ hai xung.','The turntable is running. Wait for two pulses.'],
  done:['Cổng quang đã chốt hai xung liên tiếp.','The photogate has latched two successive pulses.'],
  span:['Chọn thang lớn hơn hoặc thu bán kính và cổng quang lại trước.','Choose a wider span, or move the mass and gate inward first.'],
  drop:['Đưa dụng cụ đến đúng ngàm lắp trên bàn quay.','Drop the instrument on its mount on the turntable.'],
  setup:['Lắp tay quay, khóa quả nặng rồi chỉnh bán kính cổng quang.','Fit the arm, lock on the mass, then set the photogate radius.']
};
const initial=()=>({arm:false,locked:false,gate:null,span:3,radius:fields.radius.value,v:fields.v.value,m:fields.m.value,phase:'setup'});
const round=(n,digits=3)=>Number(n.toFixed(digits))||0;
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const onGrid=(n,{min,max,step})=>Number.isFinite(n)&&n>=min&&n<=max
  &&Math.abs((n-min)/step-Math.round((n-min)/step))<1e-8;
export const circularAperture=span=>Math.max(.015,span/100);
export const circularAligned=state=>state.gate!==null&&Math.abs(state.gate-state.radius)<=circularAperture(state.span)+1e-12;
export const circularSample=(state,t=0)=>evaluate(id,{radius:state.radius,v:state.v,m:state.m,t});

function validate(s) {
  if(!plain(s)||Object.keys(s).length!==8||typeof s.arm!=='boolean'||typeof s.locked!=='boolean'||s.locked&&!s.arm
      ||!spans.includes(s.span)||!['setup','running','missed','captured'].includes(s.phase)
      ||!Object.entries(fields).every(([key,field])=>onGrid(s[key],field))
      ||s.radius>s.span||s.gate!==null&&(!onGrid(s.gate,fields.radius)||s.gate>s.span)) return false;
  if(s.phase==='setup') return true;
  if(!s.locked||s.gate===null) return false;
  return s.phase==='running'||(s.phase==='captured')===circularAligned(s);
}

function apply(s,action) {
  if(!validate(s)||!plain(action)) return {message:copy.invalid};
  const change=patch=>({state:{...s,phase:'setup',...patch}});
  if(s.phase==='running') {
    const arrival=2*circularSample(s).period;
    if(action.type!=='finish'||!Number.isFinite(action.elapsedS)||action.elapsedS<arrival-1e-10||action.elapsedS>arrival+.01) {
      return {message:copy.busy};
    }
    const aligned=circularAligned(s);
    return {...change({phase:aligned?'captured':'missed'}),message:aligned?copy.done:copy.align};
  }
  switch(action.type) {
    case 'fit':
      if(action.part==='arm'&&!s.arm) return change({arm:true});
      if(action.part==='mass'&&!s.locked) return s.arm?change({locked:true}):{message:copy.arm};
      if(action.part==='gate'&&s.gate===null) return change({gate:round(s.span*.3,2)});
      break;
    case 'setting':
      if(Object.hasOwn(fields,action.key)&&onGrid(action.value,fields[action.key])) {
        if(action.key==='radius'&&action.value>s.span) return {message:copy.span};
        return change({[action.key]:action.value});
      }
      break;
    case 'gate':
      if(s.gate===null) return {message:copy.gate};
      if(onGrid(action.radius,fields.radius)&&action.radius<=s.span) return change({gate:action.radius});
      break;
    case 'span':
      if(spans.includes(action.value)) return s.radius<=action.value&&(s.gate??0)<=action.value?change({span:action.value}):{message:copy.span};
      break;
    case 'missed-drop':
      return {message:copy.drop};
    case 'start':
      if(!s.arm) return {message:copy.arm};
      if(!s.locked) return {message:copy.object};
      if(s.gate===null) return {message:copy.gate};
      return change({phase:'running'});
  }
  return {message:copy.invalid};
}
function measure(s) {
  if(!validate(s)||s.phase!=='captured') return null;
  const reading=circularSample(s);
  return {
    speedSquared:round(s.v**2,4),forceN:round(reading.force,4),radiusM:s.radius,speedMs:s.v,massKg:s.m,
    accelerationMs2:round(reading.acc,4),periodS:round(reading.period),sampleTimeS:round(reading.period*2)
  };
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(), options={signal:life.signal};
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const format=(n,unit)=>number.format(n)+' '+unit;
  const labels={radius:columns[2].label,v:columns[3].label,m:columns[4].label,
    arm:['Gắn tay quay','Fit the arm'],mass:['Khóa quả nặng','Lock the mass'],gate:['Gắn cổng quang','Mount the gate']};
  host.innerHTML=`<section class="circular-apparatus" aria-label="${t(['Bàn quay và cổng quang','Turntable and photogate'])}">
    <div class="circular-tools">${['arm','mass','gate'].map(part=>`<button type="button" data-circular-fit="${part}">${t(labels[part])}</button>`).join('')}</div>
    <div data-circular-stage>
      <svg viewBox="0 0 480 340" aria-hidden="true">
        <circle cx="220" cy="166" r="133" class="circular-disc"/>
        <circle cx="220" cy="166" r="83" class="circular-mark"/>
        <circle cx="220" cy="166" r="42" class="circular-mark"/>
        <circle cx="220" cy="166" r="9" class="circular-pivot"/>
        <circle cx="220" cy="166" data-circular-orbit class="circular-orbit"/>
        <g transform="translate(220 166)"><g data-circular-rotor>
          <path data-circular-arm/>
          <g data-circular-object>
            <circle r="10"/>
            <path class="circular-inward" d="M0 0h-30m0 0 7-6m-7 6 7 6"/>
            <path class="circular-tangent" d="M0 0v38m0 0 6-7m-6 7-6-7"/>
          </g>
        </g></g>
        <path d="M220 134h133" class="circular-guide"/>
        <g data-circular-gate><rect x="-8" y="124" width="16" height="21" rx="3"/><path d="M0 145v40"/></g>
      </svg>
    </div>
    <div class="circular-controls">
      <label>${t(['Giới hạn thang','Scale limit'])}<select data-circular-span>${spans.map(span=>`<option value="${span}">${format(span,'m')}</option>`).join('')}</select></label>
      ${Object.entries(fields).map(([key,field])=>`<label>${t(labels[key])} <span><input type="number" data-circular-setting="${key}" min="${field.min}" max="${field.max}" step="${field.step}"> ${field.unit}</span></label>`).join('')}
      <label>${t(['Bán kính cổng quang','Photogate radius'])}<span><input type="number" data-circular-gate-field min=".05" step=".01"> m</span></label>
    </div>
    <button type="button" class="practice-primary" data-circular-start>${t(['Cho bàn quay','Start rotation'])}</button>
    <dl class="circular-readouts">
      <div><dt>${t(['Giới hạn lệch của tia','Gate tolerance'])}</dt><dd data-circular-readout="tolerance">—</dd></div>
      <div><dt>${t(['Xung cổng quang','Gate pulses'])}</dt><dd data-circular-readout="pulse">0 / 2</dd></div>
      <div><dt>${t(['Đồng hồ lấy mẫu','Acquisition clock'])}</dt><dd data-circular-readout="time">—</dd></div>
    </dl>
    <p role="status" data-circular-status></p>
  </section>`;
  const q=selector=>host.querySelector(selector);
  const physical=q('[data-circular-rotor]'), arm=q('[data-circular-arm]'), object=q('[data-circular-object]');
  const gate=q('[data-circular-gate]'), orbit=q('[data-circular-orbit]');
  const controls=[...host.querySelectorAll('[data-circular-setting]')];
  const gateField=q('[data-circular-gate-field]'), span=q('[data-circular-span]');
  const read=key=>q('[data-circular-readout='+key+']');
  const status=q('[data-circular-status]');
  let raf=0, pose={theta:0,t:0,pulses:0};

  function draw(s,tS) {
    const model=circularSample(s,tS), radius=133*s.radius/s.span;
    pose={...model,pulses:circularAligned(s)?Math.min(2,Math.floor(tS/model.period+1e-10)):0};
    orbit.setAttribute('r',String(radius));
    physical.setAttribute('transform','rotate('+model.theta*180/Math.PI+')');
    arm.setAttribute('d',s.arm?'M0 0h'+radius:'');
    object.style.display=s.locked?'':'none';
    object.setAttribute('transform','translate('+radius+' 0)');
    gate.style.display=s.gate===null?'none':'';
    gate.setAttribute('transform','translate('+(220+133*s.gate/s.span)+' 0)');
    read('pulse').textContent=pose.pulses+' / 2';
    read('time').textContent=s.phase==='setup'?'—':format(model.t,'s');
  }
  function animate(s) {
    const duration=2*circularSample(s).period,start=labTime.performance.now();
    const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const sampleMs=reduced?260:Math.min(3200,Math.max(670,duration*670));
    const tick=now=>{
      if(getState().phase!=='running'){raf=0;return;}
      const progress=Math.min(1,Math.max(0,(now-start)/sampleMs));
      if(!reduced||progress===1) draw(s,duration*progress);
      if(progress<1) raf=labTime.requestAnimationFrame(tick);
      else {raf=0;dispatch({type:'finish',elapsedS:duration});}
    };
    raf=labTime.requestAnimationFrame(tick);
  }

  function paint(s) {
    const busy=s.phase==='running';
    if(!busy&&raf){labTime.cancelAnimationFrame(raf);raf=0;}
    for(const button of host.querySelectorAll('[data-circular-fit]')) {
      const part=button.dataset.circularFit;
      button.disabled=busy||(part==='arm'?s.arm:part==='mass'?s.locked:s.gate!==null);
    }
    for(const field of controls) {field.value=s[field.dataset.circularSetting];field.disabled=busy;}
    span.value=s.span;
    span.disabled=q('[data-circular-start]').disabled=busy;
    gateField.disabled=busy||s.gate===null;
    gateField.value=s.gate??'';
    gateField.max=s.span;
    read('tolerance').textContent='±'+format(circularAperture(s.span),'m');
    status.textContent=t(s.phase==='missed'?copy.align:s.phase==='captured'?copy.done:busy?copy.busy:copy.setup);
    if(busy) {
      if(!raf) {draw(s,0);animate(s);}
    } else draw(s,s.phase==='setup'?0:2*circularSample(s).period);
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button?.dataset.circularFit) dispatch({type:'fit',part:button.dataset.circularFit});
    if(button?.hasAttribute('data-circular-start')) dispatch({type:'start'});
  },options);
  host.addEventListener('change',event=>{
    const field=event.target,key=field.dataset.circularSetting;
    let action;
    if(field===span) action={type:'span',value:Number(span.value)};
    else if(Number.isFinite(field.valueAsNumber)) {
      if(field===gateField) action={type:'gate',radius:field.valueAsNumber};
      if(key) action={type:'setting',key,value:field.valueAsNumber};
    }
    if(!action||!dispatch(action)) paint(getState());
  },options);
  return {paint,pose:()=>pose,destroy(){life.abort();labTime.cancelAnimationFrame(raf);}};
}

export const practice={
  id,name:['Chuyển động tròn đều','Uniform circular motion'],
  prompt:['Lắp tay quay vào trục, khóa quả nặng trên tay quay và đưa cổng quang đến quỹ đạo. Cho bàn quay để thu hai xung.','Fit the arm to the axle, lock on the mass and move the photogate into the orbit. Start turning to capture two pulses.'],
  task:['Giữ bán kính và khối lượng. Đo ở hai tốc độ có tỉ số 2:1 rồi so lực hướng tâm. Đổi bán kính, lặp lại và quan sát hướng của lực và vận tốc.','Keep the radius and mass fixed. Measure with a 2:1 speed ratio and compare centripetal force. Change radius, repeat and observe the force and velocity directions.'],
  limitations:['Mô hình chuyển động tròn đều trong mặt phẳng ngang. Các mũi tên chỉ hướng. Đồng hồ có độ chia 0,001 s. Hình động có thể nhanh hoặc chậm hơn thời gian đo.','The model describes uniform circular motion in a horizontal plane. Arrows show direction. Timer resolution is 0.001 s. Animation speed can differ from the measurement clock.'],
  columns,initial,validate,apply,measure,
  validateReading(s,values) {
    const expected=measure(s);
    return !!expected&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>values[key]===expected[key]);
  },
  mount
};
