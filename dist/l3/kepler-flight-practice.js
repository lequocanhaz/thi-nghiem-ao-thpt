import {evaluate} from '../models.js?v=74';

const TAU=2*Math.PI;
const round=(number,digits=8)=>Number(number.toFixed(digits))||0;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const read=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,step,value)=>({...read(key,vi,en,unit),min,max,step,value});
const mass=field('planet','Khối lượng hành tinh','Planet mass','10²⁴ kg',1,10,.001,5.972);
const layouts={
  orbit:{
    title:['Vệ tinh trên quỹ đạo tròn','Satellite on a circular orbit'],
    prompt:['Lắp hành tinh, bệ phóng tiếp tuyến và cổng quang. Đo khoảng thời gian giữa hai lần qua cổng.',
      'Fit the planet, tangential launcher, and light gate. Measure the time between two passes of the gate.'],
    parts:['host','launcher','gate'],
    fields:[field('radius','Bán kính quỹ đạo','Orbital radius','km',6500,30000,100,7000),mass,
      field('velocity','Tốc độ phóng','Launch speed','km/s',0,20,.001,7.546)],
    control:'radius',
    columns:[read('radius','Bán kính quỹ đạo','Orbital radius','km'),read('period','Chu kì qua cổng','Gate period','min'),
      read('speed','Tốc độ tròn','Circular speed','km/s'),read('trial','Tốc độ phóng','Launch speed','km/s'),
      read('acc','Gia tốc hướng tâm','Centripetal acceleration','m/s²'),read('planet','Khối lượng hành tinh','Planet mass','10²⁴ kg')],
    limits:['Hành tinh cầu, bỏ qua lực cản. Cổng chỉ chốt chu kì tròn khi tốc độ phóng lệch không quá 0,01 km/s so với tốc độ tròn.',
      'Spherical planet with no drag. The gate records an ideal circular period when launch speed is within 0.01 km/s of circular speed.'],
    metric:'period',
  },
  kepler:{
    title:['Quy luật Kepler III','Kepler’s third law'],
    prompt:['Lắp sao, vật quay và cổng chuẩn. Đổi bán trục lớn hoặc độ lệch tâm rồi đo thời gian về cùng cổng.',
      'Fit the star, orbiter, and reference gate. Vary the semimajor axis or eccentricity and time each return.'],
    parts:['host','orbiter','gate'],
    fields:[field('axis','Bán trục lớn','Semimajor axis','AU',.3,5,.1,1),
      field('eccentricity','Độ lệch tâm','Eccentricity','',0,.75,.01,.25)],
    control:'axis',
    columns:[read('cube','Lập phương bán trục lớn','Semimajor axis cubed','AU³'),read('square','Bình phương chu kì','Period squared','yr²'),
      read('axis','Bán trục lớn','Semimajor axis','AU'),read('period','Chu kì qua cổng','Gate period','yr'),
      read('eccentricity','Độ lệch tâm','Eccentricity'),read('ratio','T²/a³','T²/a³','yr²/AU³')],
    limits:['Sao có khối lượng Mặt Trời. Vật quay nhẹ, đi trên elip với sao ở một tiêu điểm; thời gian trên hình được nén.',
      'The orbiter is light and moves on an ellipse with a solar-mass star at one focus. Time is compressed on screen.'],
    metric:'period',
  },
  escape_speed:{
    title:['Tốc độ thoát khỏi hành tinh','Escape speed from a planet'],
    prompt:['Lắp hành tinh, ống phóng xuyên tâm và máy đo năng lượng. Phóng thử ở hai phía của ngưỡng thoát.',
      'Fit the planet, radial launcher, and energy monitor. Launch on both sides of the escape threshold.'],
    parts:['host','launcher','energy'],
    fields:[field('radius','Bán kính hành tinh','Planet radius','km',2000,10000,1,6371),mass,
      field('velocity','Tốc độ phóng','Launch speed','km/s',0,40,.001,12)],
    control:'velocity',
    columns:[read('trial','Tốc độ phóng','Launch speed','km/s'),read('energy','Cơ năng riêng','Specific energy','km²/s²'),
      read('escape','Tốc độ thoát','Escape speed','km/s'),read('circular','Tốc độ tròn tại mặt cầu','Surface circular speed','km/s'),
      read('ratio','Tỉ số tốc độ thoát và tốc độ tròn','Escape-to-circular speed ratio'),
      read('regime','Loại quỹ đạo (−1 liên kết, 0 ngưỡng, 1 thoát)','Trajectory (−1 bound, 0 threshold, 1 escape)'),
      read('excess','Tốc độ ở vô cực nếu thoát','Excess speed for escape','km/s'),read('radius','Bán kính hành tinh','Planet radius','km'),
      read('planet','Khối lượng hành tinh','Planet mass','10²⁴ kg')],
    limits:['Phóng xuyên tâm, bỏ qua khí quyển và chuyển động quay. Màn 3D dừng ở tối đa bốn bán kính. Dấu của cơ năng riêng quyết định vật có thoát.',
      'Radial launch with no atmosphere or rotation. The 3D view stops at four radii. The sign of specific energy decides escape.'],
    metric:'energy',
  },
};
export const flightParts={
  host:['Gắn thiên thể','Fit central body'],launcher:['Lắp bệ phóng','Fit launcher'],orbiter:['Đặt vật quay','Stage orbiter'],
  gate:['Gắn cổng đo','Fit timing gate'],energy:['Gắn đầu đo năng lượng','Fit energy monitor'],
};
const copy={
  zero:['Đặt mốc bộ đo trước khi chạy.','Zero the instrument before the trial.'],
  tuned:['Đã khớp tốc độ chuẩn.','The reference speed is set.'],
  offOrbit:['Tốc độ phóng lệch khỏi quỹ đạo tròn. Chỉnh tốc độ rồi thử lại.','The launch speed misses circular orbit. Retune and try again.'],
  ready:['Có thể chạy lượt đo.','Ready to start a trial.'],
  busy:['Đang chạy và lấy mẫu.','Flying and collecting measurements.'],
  done:['Đã chốt số đọc. Có thể ghi lượt này.','The reading is latched. Record the trial.'],
  drop:['Đưa dụng cụ vào đúng ngàm.','Place the instrument in its matching mount.'],
  invalid:['Thiết lập ngoài thang của bàn.','The setting is outside the bench range.'],
};
const targetSpeed=(id,p)=>{
  const model=evaluate(id,p);
  return id==='orbit'?model.speed:model.escape;
};
const actualSpeed=(id,s)=>s.tuned?targetSpeed(id,s.params):s.params.velocity;

function solve(lo,hi,target,fn){
  for(let turn=0;turn<48;turn++){
    const mid=(lo+hi)/2;
    if(fn(mid)>target)hi=mid;else lo=mid;
  }
  return (lo+hi)/2;
}
function escapeFlight(s){
  const {params:p}=s,{circular,escape,ratio}=evaluate('escape_speed',p);
  const trial=actualSpeed('escape_speed',s);
  const energy=s.tuned?0:trial**2/2-circular**2;
  const regime=Math.sign(energy);
  const e=energy/circular**2;
  if(Math.abs(e)<1e-7){
    const time=(4**1.5-1)*2/(3*Math.SQRT2);
    return {circular,escape,ratio,trial,energy,regime,seconds:time*p.radius/circular,
      radiusAt:phase=>(1+phase*(4**1.5-1))**(2/3)};
  }
  const a=1/(2*Math.abs(e));
  const cosine=regime<0;
  const angle=r=>cosine?Math.acos(Math.max(-1,Math.min(1,1-r/a))):Math.acosh(1+r/a);
  const equivalentTime=cosine?u=>u-Math.sin(u):u=>Math.sinh(u)-u;
  const first=angle(1);
  const end=cosine&&2*a<=4?TAU-first:angle(4);
  const delta=equivalentTime(end)-equivalentTime(first);
  const radiusAt=phase=>{
    const u=solve(first,end,equivalentTime(first)+phase*delta,equivalentTime);
    return a*(cosine?1-Math.cos(u):Math.cosh(u)-1);
  };
  return {circular,escape,ratio,trial,energy,regime,seconds:delta*a**1.5*p.radius/circular,radiusAt};
}

export function flightSample(id,s){
  const p=s.params;
  const data=evaluate(id,p);
  if(id==='orbit')return {...p,...data,trial:actualSpeed(id,s),duration:data.period};
  if(id==='kepler')return {...p,...data,ratio:data.square/data.cube,duration:data.period};
  const flight=escapeFlight(s);
  return {...p,...flight,excess:Math.sqrt(2*Math.max(0,flight.energy)),duration:flight.seconds};
}
export function flightPose(id,s,progress,sample=flightSample(id,s)){
  if(id==='escape_speed')return {distance:sample.radiusAt(progress)};
  const {eccentricity=0}=s.params, mean=progress*TAU+(id==='kepler'?Math.PI:0);
  let anomaly=mean;
  for(let step=0;step<9;step++)anomaly-=(anomaly-eccentricity*Math.sin(anomaly)-mean)/(1-eccentricity*Math.cos(anomaly));
  return {x:Math.cos(anomaly)-eccentricity,z:-Math.sqrt(1-eccentricity**2)*Math.sin(anomaly)};
}
function fits(value,{min,max,step}){
  return Number.isFinite(value)&&value>=min&&value<=max&&Math.abs((value-min)/step-Math.round((value-min)/step))<1e-7;
}

function makePractice(id){
  const def=layouts[id], permitsTune=id!=='kepler';
  const initial=()=>({params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(def.parts.map(part=>[part,false])),zero:false,tuned:false,phase:'setup'});
  const missing=s=>def.parts.find(part=>!s.fitted[part]);
  function problem(s){
    return flightParts[missing(s)]??(!s.zero?copy.zero:id==='orbit'&&
      Math.abs(actualSpeed(id,s)-targetSpeed(id,s.params))>.01?copy.offOrbit:null);
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===5&&plain(s.params)&&plain(s.fitted)&&
      Object.keys(s.params).length===def.fields.length&&def.fields.every(f=>fits(s.params[f.key],f))&&
      Object.keys(s.fitted).length===def.parts.length&&def.parts.every(part=>typeof s.fitted[part]==='boolean')&&
      typeof s.zero==='boolean'&&(!s.zero||!missing(s))&&typeof s.tuned==='boolean'&&(!s.tuned||
      permitsTune&&s.zero&&s.params.velocity===round(targetSpeed(id,s.params),3))&&
      ['setup','running','latched'].includes(s.phase)&&(s.phase==='setup'||!problem(s));
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:copy.invalid};
    const update=patch=>({state:{...s,phase:'setup',...patch}});
    if(s.phase==='running'){
      if(action.type==='finish'&&action.duration===flightSample(id,s).duration)
        return {...update({phase:'latched'}),message:copy.done};
      return {message:copy.busy};
    }
    switch(action.type){
      case 'fit':
        if(def.parts.includes(action.key)&&!s.fitted[action.key]){
          if(action.key!=='host'&&!s.fitted.host)return {message:flightParts.host};
          return update({fitted:{...s.fitted,[action.key]:true}});
        }
        break;
      case 'drop':return {message:copy.drop};
      case 'zero': {
        const part=missing(s);
        return part?{message:flightParts[part]}:update({zero:true});
      }
      case 'set':{
        const control=def.fields.find(f=>f.key===action.key);
        if(control&&fits(action.value,control))return update({params:{...s.params,[action.key]:action.value},tuned:false});
        break;
      }
      case 'tune':{
        const warning=flightParts[missing(s)]??(!s.zero?copy.zero:null);
        if(!permitsTune)break;
        if(warning)return {message:warning};
        const velocity=round(targetSpeed(id,s.params),3);
        return {...update({params:{...s.params,velocity},tuned:true}),message:copy.tuned};
      }
      case 'start':{
        const warning=problem(s);
        return warning?{message:warning}:{...update({phase:'running'}),message:copy.busy};
      }
    }
    return {message:copy.invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const model=flightSample(id,s);
    return Object.fromEntries(def.columns.map(({key})=>[key,round(model[key])]));
  }
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,controller=new win.AbortController(),opts={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const actions={zero:['Đặt mốc','Zero'],tune:id==='orbit'?['Khớp tốc độ tròn','Set circular speed']:['Đặt đúng ngưỡng thoát','Set exact escape speed'],
      start:['Chạy lượt đo','Run trial']};
    host.innerHTML=`<section class="kepler-flight" aria-label="${t(def.title)}">
      <div data-kepler-flight-stage><svg viewBox="0 0 400 225" aria-hidden="true">
        <rect width="400" height="225" rx="12" fill="#dcecf1"/>
        <ellipse data-flight-ellipse cx="175" cy="115" rx="110" ry="62" fill="none" stroke="#378e9b" stroke-width="3"/>
        <path data-flight-radius d="M80 114H369" stroke="#378e9b" stroke-dasharray="6 5" fill="none"/>
        <circle data-flight-host cx="175" cy="115" r="30" fill="#5c90b6"/>
        <circle data-flight-probe r="9" fill="#f4aa50" stroke="#793c26" stroke-width="3"/>
      </svg></div>
      ${id==='orbit'?`<div data-lab-settings><div data-lab-guide role="status"><b>${t(['Khảo sát bàn quỹ đạo','Orbit bench study'])}</b><span>${t(['Lắp đĩa air-track, bộ phóng tiếp tuyến và cổng quang. Đặt mốc trước khi chạy, sau đó đo thời gian vật quay về cổng.','Fit the air-table disk, tangent launcher and optical gate. Zero before running, then measure the return time.'])}</span></div></div>`:''}
      <div class="kepler-flight-buttons">
      ${def.parts.map(key=>`<button type="button" data-kepler-action="${key}">${t(flightParts[key])}</button>`).join('')}
      ${Object.entries(actions).filter(([key])=>permitsTune||key!=='tune').map(([key,label])=>
        `<button type="button" data-kepler-action="${key}"${key==='start'?' class="practice-primary"':''}>${t(label)}</button>`).join('')}
      </div>
      <div class="kepler-flight-fields">${def.fields.map(f=>`<label>${t(f.label)}<span><input type="number" data-kepler-field="${f.key}"
        min="${f.min}" max="${f.max}" step="${f.step}">${f.unit}</span></label>`).join('')}</div>
      <p data-kepler-value></p><p role="status" data-kepler-status></p>
    </section>`;
    const q=selector=>host.querySelector(selector);
    const buttons=[...host.querySelectorAll('[data-kepler-action]')],fields=[...host.querySelectorAll('[data-kepler-field]')];
    const unit=def.columns.find(col=>col.key===def.metric).unit;
    let raf=0,progress=0,activeState=null,sample=null;
    function draw(s){
      const p=s.params,e=p.eccentricity??0;
      const pose=flightPose(id,s,progress,sample);
      const radial=id==='escape_speed';
      const scale=radial?55+14*(p.radius-2000)/8000:id==='kepler'?(66+65*(p.axis/5)**.46)/(1+e):
        70+54*Math.sqrt((p.radius-6500)/23500);
      q('[data-flight-ellipse]').style.display=radial?'none':'';
      q('[data-flight-radius]').style.display=radial?'':'none';
      q('[data-flight-host]').setAttribute('cx',radial?80:175);
      q('[data-flight-host]').setAttribute('r',radial?scale:Math.min(30,.47*scale*(1-e)));
      q('[data-flight-host]').style.opacity=s.fitted.host?'1':'.23';
      q('[data-flight-ellipse]').setAttribute('cx',175-scale*e);
      q('[data-flight-ellipse]').setAttribute('rx',scale);
      q('[data-flight-ellipse]').setAttribute('ry',scale*.58*Math.sqrt(1-e*e));
      const point=q('[data-flight-probe]');
      point.style.visibility=s.fitted[id==='kepler'?'orbiter':'launcher']?'visible':'hidden';
      point.setAttribute('cx',radial?80+scale*pose.distance:175+scale*pose.x);
      point.setAttribute('cy',radial?114:115-scale*.58*pose.z);
    }
    function animate(s){
      activeState=s;
      const time=labTime.performance.now(), reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const wall=reduced?300:1460;
      const step=at=>{
        if(getState().phase!=='running'){raf=0;return;}
        const position=Math.min(1,(at-time)/wall);
        progress=reduced&&position<1?0:position;
        draw(s);
        if(position<1)raf=labTime.requestAnimationFrame(step);
        else{raf=0;dispatch({type:'finish',duration:sample.duration});}
      };
      raf=labTime.requestAnimationFrame(step);
    }
    function paint(s){
      if(s!==activeState){activeState=s;sample=flightSample(id,s);}
      const busy=s.phase==='running',reading=measure(s);
      if(!busy&&raf){labTime.cancelAnimationFrame(raf);raf=0;}
      for(const button of buttons)button.disabled=busy||Boolean(s.fitted[button.dataset.keplerAction]);
      for(const field of fields){
        field.disabled=busy;
        if(field.ownerDocument.activeElement!==field)field.value=s.params[field.dataset.keplerField];
      }
      q('[data-kepler-value]').textContent=reading?fmt.format(reading[def.metric])+' '+unit:'— '+unit;
      q('[data-kepler-status]').textContent=t(busy?copy.busy:reading?copy.done:problem(s)??copy.ready);
      if(!busy){
        progress=s.phase==='setup'?0:1;
        draw(s);
      }else if(!raf){
        progress=0;
        draw(s);
        animate(s);
      }
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.keplerAction;
      if(key)dispatch(def.parts.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.keplerField;
      if(key){dispatch({type:'set',key,value:field.valueAsNumber});field.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,progress:()=>progress,pose:()=>flightPose(id,getState(),progress,sample),destroy(){controller.abort();labTime.cancelAnimationFrame(raf);}};
  }
  return {id,sessionTools:true,name:def.title,prompt:def.prompt,task:def.prompt,limitations:def.limits,columns:def.columns,
    control:def.control,metric:def.metric,fields:def.fields,initial,validate,apply,measure,mount,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&
        def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const orbitPractice=makePractice('orbit');
export const keplerPractice=makePractice('kepler');
export const escape_speedPractice=makePractice('escape_speed');
