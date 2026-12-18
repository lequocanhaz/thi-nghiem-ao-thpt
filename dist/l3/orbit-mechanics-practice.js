import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';
import {G} from '../physics.js?v=17';

const guarded=['setup','running','latched','slipped'];
const fitNames={
  disk:['Gắn đĩa quay','Fit rotor disk'],arm:['Gắn tay đòn','Fit lever arm'],encoder:['Lắp đầu đọc góc','Fit angle encoder'],
  globe:['Gắn quả cầu','Fit the globe'],motor:['Lắp bộ quay','Fit drive motor'],scale:['Lắp cân hướng kính','Fit radial scale'],
  track:['Lắp đường vòng','Fit banked track'],car:['Đặt xe vào đường','Stage the car'],probe:['Lắp gia tốc kế','Fit accelerometer'],
  zero:['Chỉnh điểm không','Zero instrument'],start:['Chạy phép đo','Start trial'],
};
export {fitNames};
const c=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const cols={
  omega:c('omega','Tốc độ quay riêng','Spin speed','rad/s'),precession:c('precession','Tốc độ tiến động','Precession speed','rad/s'),
  ratio:c('ratio','Tỉ số tiến động / quay','Precession-to-spin ratio','1'),gyroPeriod:c('gyroPeriod','Chu kì tiến động','Precession period','s'),
  gyroRadius:c('radius','Bán kính đĩa','Disk radius','m'),arm:c('arm','Khoảng cách trọng tâm','Lever to center of mass','m'),
  latitude:c('latitude','Vĩ độ','Latitude','°'),period:c('period','Chu kì hành tinh','Planet rotation period','giờ'),
  effective:c('effective','Trọng trường hướng kính','Radial effective gravity','m/s²'),
  gravity:c('gravity','Hấp dẫn ở mặt cầu','Gravitation at the surface','m/s²'),
  centrifugal:c('centrifugal','Thành phần ly tâm','Radial centrifugal component','m/s²'),
  scaleForce:c('scaleForce','Số chỉ cân với tải 1 kg','Scale reading with 1 kg','N'),
  angle:c('angle','Góc nghiêng mặt đường','Road bank angle','°'),trackRadius:c('radius','Bán kính đường vòng','Curve radius','m'),
  trial:c('trial','Tốc độ thử','Trial speed','m/s'),speed:c('speed','Tốc độ để xe không trượt','No-slip design speed','m/s'),
  latAccel:c('latAccel','Gia tốc dọc mặt đường','Acceleration along the bank','m/s²'),
  radial:c('radial','Gia tốc hướng tâm','Radial acceleration','m/s²'),
  normal:c('normal','Số chỉ N / mg','Measured N / mg','1'),
};
const configs={
  gyroscope:{
    title:['Tiến động chậm của con quay','Slow gyroscope precession'],parts:['arm','disk','encoder'],
    inputs:['omega','gyroRadius','arm'],columns:['omega','precession','gyroPeriod','ratio','gyroRadius','arm'],read:['precession','gyroPeriod','ratio'],
    task:['Giữ bán kính và tay đòn, đổi tốc độ quay riêng. So sánh hai chu kì tiến động trong miền ổn định.',
      'Keep the radius and lever fixed. Change the spin and compare precession periods within the slow regime.'],
    limits:['Đĩa đặc, trục gần ngang. Mô hình chỉ dùng khi Ω/ω ≤ 0,1. Hình quay được đổi thang thời gian để dễ quan sát.',
      'The solid disk is nearly horizontal on its axle. The model requires Ω/ω ≤ 0.1. Rotation is rescaled for viewing.'],
  },
  rotating_planet:{
    title:['Trọng trường trên hành tinh quay','Gravity on a rotating planet'],parts:['globe','motor','scale'],
    inputs:['latitude','period'],columns:['latitude','effective','centrifugal','scaleForce','gravity','period'],read:['effective','scaleForce','centrifugal'],
    task:['Giữ chu kì, đưa cân từ xích đạo lên cực. Đo trọng trường hướng kính và giải thích số chỉ cân.',
      'Keep the period fixed and move the scale from equator to pole. Measure radial effective gravity and explain the scale reading.'],
    limits:['Hành tinh cầu cứng có khối lượng và bán kính Trái Đất. Cân tì theo hướng bán kính. Nếu tải rời mặt cầu, điều kiện đo mất.',
      'A rigid sphere uses Earth mass and radius. The scale seats radially and cannot measure when the test mass lifts off.'],
  },
  banked_turn:{
    title:['Đường vòng nghiêng lí tưởng','Ideal banked turn'],parts:['track','car','probe'],
    inputs:['angle','trackRadius','trial'],columns:['angle','speed','trial','trackRadius','latAccel','radial','normal'],read:['speed','latAccel','normal'],
    task:['Giữ bán kính, đổi góc nghiêng rồi chỉnh tốc độ đến khi gia tốc kế dọc mặt đường gần 0. So sánh với tốc độ thiết kế.',
      'Keep the curve radius fixed. Change the bank and find the speed that makes the lateral accelerometer read near zero.'],
    limits:['Đường bỏ qua ma sát. Bàn cho ghi khi |gia tốc dọc mặt đường| ≤ 0,015 m/s². Khi trượt, hình chỉ cho đoạn đầu.',
      'The road is frictionless. Record only when lateral acceleration is within 0.015 m/s² of zero. Sliding is shown only over the initial segment.'],
  },
};
const messages={
  arm:['Gắn tay đòn lên giá trước.','Fit the lever arm to its frame first.'],
  disk:['Gắn đĩa quay lên đầu tay đòn.','Fit the disk onto the end of the lever.'],
  encoder:['Đặt đầu đọc ở vòng chia góc.','Fit the optical encoder to the angle scale.'],
  globe:['Đặt quả cầu lên trục.','Fit the globe onto the axle.'],
  motor:['Gắn bộ quay vào trục hành tinh.','Attach the drive to the planetary axle.'],
  scale:['Đặt cân hướng kính lên kinh tuyến.','Fit the radial scale onto the meridian.'],
  track:['Đặt tấm đường vòng lên trụ đỡ.','Fit the banked road to its support.'],
  car:['Đưa xe lên vạch bắt đầu.','Stage the car at the start mark.'],
  probe:['Lắp gia tốc kế lên xe.','Attach the accelerometer to the car.'],
  zero:['Chỉnh điểm không cho bộ đo.','Zero the instrument before running.'],
  invalid:['Giá trị nằm ngoài giới hạn của dụng cụ.','The setting is outside the instrument limits.'],
  gyro:['Ngoài miền tiến động chậm. Tăng tốc độ quay hoặc giảm tay đòn để Ω/ω ≤ 0,1.',
    'Outside the slow-precession regime. Increase spin or shorten the lever until Ω/ω ≤ 0.1.'],
  planet:['Tải rời mặt cầu. Tăng chu kì hoặc đưa cân về phía cực.','The mass lifts off. Increase the period or move the scale poleward.'],
  outer:['Xe trượt ra mép cao. Giảm tốc độ thử.','The car slides toward the outer, high edge. Decrease the trial speed.'],
  inner:['Xe trượt xuống mép thấp. Tăng tốc độ thử.','The car slides to the lower, inner edge. Increase the trial speed.'],
  busy:['Đang chạy và lấy mẫu.','Moving and collecting measurements.'],
  latch:['Đã chốt số đọc. Ghi kết quả rồi điều chỉnh cho lượt tiếp theo.','Readings latched. Record them before adjusting the next trial.'],
  ready:['Có thể bắt đầu phép đo.','Ready to start the trial.'],
  drop:['Đặt bộ phận vào đúng ngàm.','Place the part on its matching mount.'],
};
const plain=value=>Boolean(value)&&Object.getPrototypeOf(value)===Object.prototype;
const grid=(n,{min,max,step})=>Number.isFinite(n)&&n>=min&&n<=max&&
 Math.abs((n-min)/step-Math.round((n-min)/step))<1e-8;
const round=value=>Number(value.toFixed(8))||0;
const trialField={key:'trial',min:0,max:120,step:.001,value:13.035};
const laneResolution=.015;
export function orbitSample(id,p){
  const model=evaluate(id,p);
  if(id==='gyroscope')return {...model,gyroPeriod:model.period,duration:model.period??0};
  if(id==='rotating_planet')return {...model,scaleForce:model.effective,duration:p.period*3600};
  const theta=p.angle*Math.PI/180,radial=p.trial**2/p.radius;
  const latAccel=radial*Math.cos(theta)-G*Math.sin(theta);
  return {...model,latAccel,radial,normal:Math.cos(theta)+radial*Math.sin(theta)/G,
    slip:Math.abs(latAccel)>laneResolution,duration:p.trial?Math.PI*p.radius/(2*p.trial):1};
}
export function orbitPose(id,p,progress){
  const sample=orbitSample(id,p);
  if(id==='gyroscope')return {yaw:progress*2*Math.PI,spin:progress*p.omega*sample.duration};
  if(id==='rotating_planet')return {yaw:progress*2*Math.PI};
  const slip=sample.slip?Math.sign(sample.latAccel)*progress**2:0;
  return {yaw:p.trial?progress*Math.PI/2:0,slip};
}
function create(id){
  const config=configs[id],source=experiments.find(e=>e.id===id).params;
  const fields=id==='banked_turn'?[...source,trialField]:source;
  const columns=config.columns.map(key=>cols[key]);
  const initial=()=>({params:Object.fromEntries(fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(config.parts.map(part=>[part,false])),zero:false,phase:'setup'});
  function issue(s){
    const part=config.parts.find(key=>!s.fitted[key]);
    if(part)return part;
    if(!s.zero)return 'zero';
    const data=orbitSample(id,s.params);
    if(id==='gyroscope'&&data.precession===null)return 'gyro';
    return id==='rotating_planet'&&data.effective<=0?'planet':null;
  }
  function validate(s){
    if(!plain(s)||Object.keys(s).length!==4||!plain(s.params)||Object.keys(s.params).length!==fields.length||
       !fields.every(f=>grid(s.params[f.key],f))||!plain(s.fitted)||Object.keys(s.fitted).length!==config.parts.length||
       !config.parts.every(part=>typeof s.fitted[part]==='boolean')||typeof s.zero!=='boolean'||
       (s.zero&&config.parts.some(part=>!s.fitted[part]))||!guarded.includes(s.phase))return false;
    if(s.phase==='setup')return true;
    if(issue(s))return false;
    if(s.phase==='running')return true;
    return (s.phase==='slipped')===Boolean(orbitSample(id,s.params).slip);
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:messages.invalid};
    const update=patch=>({state:{...s,phase:'setup',...patch}});
    if(s.phase==='running'){
      const data=orbitSample(id,s.params);
      if(action.type!=='finish'||!Number.isFinite(action.seconds)||Math.abs(action.seconds-data.duration)>1e-9)return {message:messages.busy};
      return {...update({phase:data.slip?'slipped':'latched'}),
        message:data.slip?messages[data.latAccel>0?'outer':'inner']:messages.latch};
    }
    switch(action.type){
      case 'fit':
        if(config.parts.includes(action.key)&&!s.fitted[action.key]){
          const index=id==='banked_turn'?config.parts.indexOf(action.key):1;
          const previous=config.parts.slice(0,index).find(part=>part!==action.key&&!s.fitted[part]);
          if(previous)return {message:messages[previous]};
          return update({fitted:{...s.fitted,[action.key]:true}});
        }
        break;
      case 'drop':return {message:messages.drop};
      case 'zero':{
        const part=config.parts.find(key=>!s.fitted[key]);
        return part?{message:messages[part]}:update({zero:true});
      }
      case 'set':{
        const field=fields.find(f=>f.key===action.key);
        if(field&&grid(action.value,field))return update({params:{...s.params,[action.key]:action.value}});
        break;
      }
      case 'start':{
        const error=issue(s);
        return error?{message:messages[error]}:{...update({phase:'running'}),message:messages.busy};
      }
    }
    return {message:messages.invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const values={...s.params,...orbitSample(id,s.params)};
    return Object.fromEntries(columns.map(({key})=>[key,round(values[key])]));
  }
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView, controller=new win.AbortController(),opts={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const show=(value,unit)=>fmt.format(value)+' '+(unit==='giờ'?t(['giờ','h']):unit);
    const banking=id==='banked_turn';
    host.innerHTML=`<section class="orbit-mechanics" aria-label="${t(config.title)}">
      <div data-orbit-mechanics-stage><svg viewBox="0 0 420 235" aria-hidden="true">
        <rect width="420" height="235" rx="13" fill="#e4edef"/>
        <path d="M82 208h259" stroke="#3a5367" stroke-width="8"/>
        <circle cx="208" cy="112" r="70" fill="#438695" stroke="#254e65" stroke-width="4"/>
        <path data-orbit-link stroke="#efd17a" stroke-width="7"/>
        <circle data-orbit-dot r="13" fill="#bc612e" stroke="#683c32" stroke-width="3"/>
      </svg></div>
      ${banking?`<div data-lab-settings>
        <div data-lab-guide role="status"><b data-bank-step></b><span data-bank-hint></span></div>`:''}
      <div class="orbit-mechanics-buttons">
        ${[...config.parts,'zero','start'].map(key=>`<button type="button" data-orbit-action="${key}"${key==='start'?' class="practice-primary"':''}>${t(fitNames[key])}</button>`).join('')}
      </div>
      <div class="orbit-mechanics-fields">${fields.map((f,i)=>{
        const col=cols[config.inputs[i]]??Object.values(cols).find(item=>item.key===f.key);
        const exact=id==='gyroscope'?cols[f.key==='radius'?'gyroRadius':f.key]:id==='banked_turn'?cols[f.key==='radius'?'trackRadius':f.key]:col;
        return `<label>${t(exact.label)}<span><input type="number" data-orbit-setting="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}">${exact.unit==='giờ'?t(['giờ','h']):exact.unit}</span></label>`;
      }).join('')}</div>
      ${banking?`<div class="bank-trials">
        <input type="range" min="0" max="120" step=".001" data-bank-speed aria-label="${t(cols.trial.label)}">
        <button type="button" data-bank-factor=".8">${t(['Chậm hơn','Slower'])}</button>
        <button type="button" data-bank-factor="1">${t(['Đúng tốc độ','Design speed'])}</button>
        <button type="button" data-bank-factor="1.2">${t(['Nhanh hơn','Faster'])}</button>
      </div>`:''}
      <dl class="orbit-mechanics-fields orbit-mechanics-readouts">${config.read.map(key=>`<div><dt>${t(cols[key].label)}</dt><dd data-orbit-read="${key}">—</dd></div>`).join('')}</dl>
      <p role="status" data-orbit-status${banking?' hidden':''}></p>
      ${banking?'</div>':''}
    </section>`;
    const q=selector=>host.querySelector(selector),dot=q('[data-orbit-dot]'),link=q('[data-orbit-link]');
    const buttons=[...host.querySelectorAll('[data-orbit-action]')],inputs=[...host.querySelectorAll('[data-orbit-setting]')];
    let frame=0,progress=0;
    function draw(s){
      const pose=orbitPose(id,s.params,progress);
      const latitude=id==='rotating_planet'?s.params.latitude*Math.PI/180:0;
      const radius=70+(pose.slip??0)*16;
      const x=208+radius*Math.cos(pose.yaw)*Math.cos(latitude);
      const y=112+radius*.39*Math.sin(pose.yaw)-Math.sin(latitude)*62;
      dot.style.display=s.fitted[config.parts[0]]?'':'none';
      dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      link.setAttribute('d',id==='gyroscope'?`M208 112L${x} ${y}`:'');
    }
    function animate(s){
      const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const wall=reduced?240:1350, {duration}=orbitSample(id,s.params);
      const step=now=>{
        if(getState().phase!=='running'){frame=0;return;}
        const elapsed=Math.min(1,Math.max(0,(now-start)/wall));
        progress=reduced&&elapsed<1?0:elapsed;
        draw(s);
        if(elapsed<1)frame=labTime.requestAnimationFrame(step);
        else{frame=0;dispatch({type:'finish',seconds:duration});}
      };
      frame=labTime.requestAnimationFrame(step);
    }
    function paint(s){
      const busy=s.phase==='running',row=measure(s),data=orbitSample(id,s.params);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const button of buttons)button.disabled=busy||Boolean(s.fitted[button.dataset.orbitAction]);
      for(const field of inputs){field.disabled=busy;field.value=s.params[field.dataset.orbitSetting];}
      for(const key of config.read){
        const value=row?.[key]??(s.phase==='slipped'&&key==='latAccel'?data.latAccel:undefined);
        q(`[data-orbit-read=${key}]`).textContent=value===undefined?'—':banking?
          show(Number(value.toFixed(key==='latAccel'?5:3)),key==='normal'?'':cols[key].unit):show(value,cols[key].unit);
      }
      q('[data-orbit-status]').textContent=t(busy?messages.busy:row?messages.latch:s.phase==='slipped'?
        messages[data.latAccel>0?'outer':'inner']:messages[issue(s)??'ready']);
      if(banking){
        const next=issue(s)??'start',step=[...config.parts,'zero','start'].indexOf(next)+1;
        q('[data-bank-step]').textContent=t(['Bước ','Step '])+step+'/5';
        q('[data-bank-hint]').textContent=q('[data-orbit-status]').textContent;
        for(const b of buttons){
          const key=b.dataset.orbitAction;
          b.classList.toggle('bank-next',key===next&&!busy);
          b.classList.toggle('bank-fitted',!!s.fitted[key]||(key==='zero'&&s.zero));
        }
        q('[data-bank-speed]').value=s.params.trial;
        q('[data-bank-speed]').disabled=busy;
        for(const button of host.querySelectorAll('[data-bank-factor]')){
          const speed=data.speed*Number(button.dataset.bankFactor);
          button.disabled=busy||speed>trialField.max||(!data.speed&&button.dataset.bankFactor!== '1');
          button.setAttribute('aria-pressed',String(!button.disabled&&s.params.trial===Number(speed.toFixed(3))));
        }
      }
      if(!busy){progress=s.phase==='setup'?0:1;draw(s);}
      else if(!frame){progress=0;draw(s);animate(s);}
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button'),key=button?.dataset.orbitAction;
      if(banking&&button?.dataset.bankFactor){
        const v=orbitSample(id,getState().params).speed*Number(button.dataset.bankFactor);
        dispatch({type:'set',key:'trial',value:Number(v.toFixed(3))});
      }
      if(key)dispatch(config.parts.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.hasAttribute('data-bank-speed')?'trial':input.dataset.orbitSetting;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,progress:()=>progress,pose:()=>orbitPose(id,getState().params,progress),destroy(){controller.abort();labTime.cancelAnimationFrame(frame);}};
  }
  return {id,sessionTools:id==='banked_turn',name:config.title,prompt:config.task,task:config.task,limitations:config.limits,columns,fields,initial,validate,apply,measure,mount,
    validateReading(s,values){
      const row=measure(s);
      return Boolean(row&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>row[key]===values[key]));
    }};
}

export const gyroscopePractice=create('gyroscope');
export const rotating_planetPractice=create('rotating_planet');
export const banked_turnPractice=create('banked_turn');
