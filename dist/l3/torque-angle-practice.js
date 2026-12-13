import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {workshop} from './electrical-instruments-three.js?v=122';

const id='torque_angle';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const settings={
  distance:{label:['Điểm đặt lực (m)','Distance from pivot (m)'],min:20,max:300,scale:100,increment:1},
  angle:{label:['Góc giữa dây và thanh (°)','Angle from the lever (°)'],min:0,max:90,scale:1,increment:1},
  force:{label:['Số chỉ lực kế (N)','Spring gauge tension (N)'],min:0,max:60,scale:2,increment:1},
};
const copy={
  arm:['Lắp thanh vào trục quay.','Fit the lever to the pivot.'],
  tether:['Móc dây lực kế vào vòng trên thanh.','Connect the spring gauge to the ring on the lever.'],
  meter:['Gắn đầu đo mômen vào trục quay.','Fit the torque sensor to the pivot.'],
  ready:['Có thể đọc mômen giữ thanh.','The holding torque is ready to read.'],
  measured:['Đã đọc mômen. Ghi kết quả rồi đổi góc dây.','Torque captured. Record it before changing the cord angle.'],
  invalid:['Thiết lập nằm ngoài thang đo.','The setting is outside the instrument range.'],
};
const partLabels={
  arm:['Thanh đòn','Lever'],tether:['Lực kế','Spring gauge'],meter:['Đầu đo mômen','Torque sensor'],
};
const initial=()=>({arm:false,tether:false,meter:false,distance:100,angle:30,force:20,sampled:false});
const parts=Object.keys(partLabels);
const keys=Object.keys(settings);
const blocked=state=>parts.find(key=>!state[key]);
const isRecord=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const valid=(key,value)=>Object.hasOwn(settings,key)&&Number.isInteger(value)&&
  value>=settings[key].min&&value<=settings[key].max;
function validate(state){
  return isRecord(state)&&Object.keys(state).length===7&&parts.every(key=>typeof state[key]==='boolean')&&
    keys.every(key=>valid(key,state[key]))&&typeof state.sampled==='boolean'&&(!state.sampled||!blocked(state));
}
function apply(state,action){
  if(!validate(state)||!isRecord(action))return {message:copy.invalid};
  const update=patch=>({state:{...state,...patch,sampled:false}});
  switch(action.type){
    case 'part':
      if(parts.includes(action.part))return update({[action.part]:!state[action.part]});
      break;
    case 'set':
      if(valid(action.key,action.value))return update({[action.key]:action.value});
      break;
    case 'slide':
      if(!state.arm)return {message:copy.arm};
      if(valid('distance',action.value))return update({distance:action.value});
      break;
    case 'pull':
      if(!state.arm||!state.tether)return {message:copy[blocked(state)]};
      if(valid('angle',action.angle)&&valid('force',action.force))return update({angle:action.angle,force:action.force});
      break;
    case 'read': {
      const problem=blocked(state);
      return problem?{message:copy[problem]}:{state:{...state,sampled:true},message:copy.measured};
    }
  }
  return {message:copy.invalid};
}
function measure(state){
  if(!validate(state)||!state.sampled)return null;
  const data=evaluateAtlas(id,{angle:state.angle,length:state.distance/100,force:state.force/2});
  const round=value=>Number(value.toFixed(3));
  return {angle:data.angle,lengthM:data.length,forceN:data.force,armM:round(data.arm),
    perpendicularN:round(data.perpendicular),torqueNm:round(data.torque)};
}

function mount(host,{getState,dispatch,t}){
  const abort=new AbortController(),opts={signal:abort.signal};
  const locale=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  host.innerHTML=`<div class="practice-force-table">
    <div data-torque-stage><svg viewBox="0 0 400 216" role="img" aria-label="${t(['Thanh có mốc chỉ điểm đặt lực','Lever with marked force application'])}">
      <rect fill="#1b4256" width="400" height="216" rx="12"/>
      <path d="M49 144H335" stroke="#b7d8e8" stroke-dasharray="3 5"/>
      <rect data-torque-bar x="48" y="138" width="278" height="12" rx="4" fill="#63badf"/>
      <circle cx="51" cy="144" r="19" fill="#244e62" stroke="#d8e7f4" stroke-width="3"/>
      <circle data-torque-ring cy="144" r="7" fill="#e9f5ff" stroke="#153e54" stroke-width="3"/>
      <path data-torque-cord stroke="#ffc16e" stroke-width="5" stroke-linecap="round"/>
    </svg></div>
    <div class="practice-force-controls">
      ${parts.map(part=>`<button type="button" data-torque-part="${part}" aria-pressed="false">${t(partLabels[part])}</button>`).join('')}
      ${keys.map(key=>{const {label,min,max,scale,increment}=settings[key];return `<label>${t(label)}
        <input type="number" min="${min/scale}" max="${max/scale}" step="${increment/scale}" data-torque-setting="${key}"></label>`;}).join('')}
      <button type="button" data-torque-read class="practice-primary">${t(['Đọc mômen','Read torque'])}</button>
    </div><output data-torque-output role="status"></output>
  </div>`;
  const get=selector=>host.querySelector(selector);
  const buttons=[...host.querySelectorAll('[data-torque-part]')];
  const inputs=[...host.querySelectorAll('[data-torque-setting]')];
  function paint(state){
    for(const button of buttons)button.setAttribute('aria-pressed',String(state[button.dataset.torquePart]));
    for(const field of inputs){
      const key=field.dataset.torqueSetting;
      if(field.ownerDocument.activeElement!==field)field.value=state[key]/settings[key].scale;
    }
    const x=49+state.distance*.86,a=state.angle*Math.PI/180,span=36+state.force*.58;
    get('[data-torque-bar]').style.opacity=state.arm?'1':'.22';
    get('[data-torque-ring]').setAttribute('cx',x);
    get('[data-torque-ring]').style.opacity=state.arm?'1':'.22';
    get('[data-torque-cord]').setAttribute('d',state.arm&&state.tether?`M${x} 144l${span*Math.cos(a)} ${-span*Math.sin(a)}`:'');
    const row=measure(state),problem=blocked(state);
    get('[data-torque-output]').textContent=row?
      `${locale.format(row.torqueNm)} N·m · ${locale.format(row.armM)} m · ${locale.format(row.perpendicularN)} N`:
      t(problem?copy[problem]:copy.ready);
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button?.hasAttribute('data-torque-read'))dispatch({type:'read'});
    else if(button?.dataset.torquePart)dispatch({type:'part',part:button.dataset.torquePart});
  },opts);
  host.addEventListener('change',event=>{
    const field=event.target,key=field.dataset.torqueSetting;
    if(!key)return;
    const {scale}=settings[key];
    dispatch({type:'set',key,value:field.valueAsNumber*scale});
    field.value=getState()[key]/scale;
  },opts);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns=[col('angle','Góc dây','Pull direction','°'),col('torqueNm','Mômen','Torque','N·m'),
  col('lengthM','Điểm đặt lực','Distance from pivot','m'),col('forceN','Lực kéo','Tension','N'),
  col('armM','Cánh tay đòn','Moment arm','m'),col('perpendicularN','Lực vuông góc','Perpendicular force','N')];
export const practice={id,name:['Mômen lực theo góc đặt lực','Torque at different force angles'],
  prompt:['Lắp thanh và đầu đo. Trượt vòng trên thanh rồi kéo lực kế để đổi góc của dây.',
    'Fit the lever and sensor. Slide the ring along the lever, then pull the spring gauge to change the cord direction.'],
  task:['Giữ lực và điểm đặt. So sánh mômen khi dây song song với thanh, ở giữa và khi dây vuông góc.',
    'Keep the tension and application point fixed. Compare torque with the cord parallel to the lever, at an intermediate angle, and at right angles.'],
  limitations:['Đầu đo giữ thanh đứng yên và đổi dấu phản lực để hiển thị mômen của lực kéo. Bỏ qua ma sát và trọng lượng của thanh. Độ chia 0,001 N·m.',
    'The sensor holds the lever static and reports minus the support moment, giving the applied torque. Ignore friction and the lever weight. Resolution is 0.001 N·m.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,values){
    const row=measure(state);
    return Boolean(row&&isRecord(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>row[key]===values[key]));
  },
};

export function mountTorqueAngle3D(api){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,label}=workshop(api);
  const locale=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const pivot=-2.75,height=.54,depth=.36,span=4.31,scale=span/300;
  rack();
  cylinder(group,paints.silver,.32,.35,pivot,.32,depth);
  cylinder(group,paints.ink,.15,.18,pivot,.49,depth);
  const arm=groupAt(pivot+span/2,.4,depth);
  box(arm,paints.blue,[span+.34,.17,.32],0,0,0);
  for(let mark=0;mark<=300;mark+=10){
    const x=mark*scale-span/2;
    box(arm,paints.shell,[.02,.015,mark%50===0?.24:.13],x,.091,-.027);
    if(mark%100===0)label(arm,x,.100,.3,.35,.18)(String(mark/100)+' m');
  }
  register(arm,{id:'torque-arm',up:()=>dispatch({type:'part',part:'arm'})});
  const probe=groupAt(-3.0,.38,-1.61);
  box(probe,paints.ink,[.9,.34,.94],0,0,0);
  cylinder(probe,paints.teal,.315,.18,0,.22,0);
  register(probe,{id:'torque-sensor',up:()=>dispatch({type:'part',part:'meter'})});
  tag?.(probe,()=>t(partLabels.meter),{priority:1});
  const collar=groupAt(0,height,depth);
  box(collar,paints.orange,[.33,.20,.44],0,-.04,0);
  const eye=place(new THREE.TorusGeometry(.12,.026,8,24),paints.silver,collar,0,.14,0);
  eye.rotation.x=-Math.PI/2;
  const gauge=groupAt(0,height,0);
  box(gauge,paints.ink,[.79,.28,.48],0,0,0);
  box(gauge,paints.orange,[.72,.21,.39],0,.12,0);
  label(gauge,0,.239,0,.68,.32,{ink:'#1a3b53'})('N');
  const cord=cylinder(group,paints.copper,.027,1,0,height,0);
  const dial=meter('torque-read',2.97,1.66,['Mômen','Torque'],()=>dispatch({type:'read'}));
  const plane=new THREE.Plane(vector(0,1,0),-height);
  const lowerReach=.59,upperReach=1.87;
  const originDistance=point=>clamp(Math.round((point.x-pivot)/scale),20,300);
  const roundDeg=180/Math.PI;
  let preview=null;
  function readPoint(point){
    const x=Math.max(0,point.x-collar.position.x), z=Math.max(0,depth-point.z);
    return {type:'pull',angle:Math.round(Math.atan2(z,x)*roundDeg),
      force:clamp(Math.round((Math.hypot(x,z)-lowerReach)/(upperReach-lowerReach)*60),0,60)};
  }
  function endPreview(){preview=null;paint(getState());}
  register(collar,{id:'torque-ring',plane,
    move(point){preview={distance:originDistance(point)};paint(getState());},
    cancel:endPreview,up(point,{moved}){if(moved)dispatch({type:'slide',value:originDistance(point)});endPreview();},
  });
  register(gauge,{id:'torque-gauge',plane,
    move(point){if(getState().tether&&getState().arm){preview=readPoint(point);paint(getState());}},
    cancel:endPreview,up(point,{moved}){
      if(getState().tether&&moved)dispatch(readPoint(point));
      else if(!moved||!getState().tether)dispatch({type:'part',part:'tether'});
      endPreview();
    },
  });
  tag?.(collar,()=>getState().arm?t(['Vòng trượt','Ring'])+' · '+locale.format((preview?.distance??getState().distance)/100)+' m':'',{priority:2});
  tag?.(gauge,()=>t(partLabels.tether)+' · '+locale.format((preview?.force??getState().force)/2)+' N',{priority:2});
  function paint(state){
    arm.position.z=state.arm?depth:1.39;
    probe.position.set(state.meter?pivot:-3.0,.38,state.meter?depth:-1.61);
    collar.visible=Boolean(state.arm);
    collar.position.x=pivot+(preview?.distance??state.distance)*scale;
    cord.visible=Boolean(state.arm&&state.tether);
    if(cord.visible){
      const angle=(preview?.angle??state.angle)/roundDeg;
      const reach=lowerReach+(upperReach-lowerReach)*(preview?.force??state.force)/60;
      gauge.position.set(collar.position.x+Math.cos(angle)*reach,height,depth-Math.sin(angle)*reach);
      gauge.rotation.y=angle;
      const start=collar.position.clone().add(vector(0,.11,0)),direction=gauge.position.clone().sub(start);
      cord.position.copy(start).addScaledVector(direction,.5);
      cord.quaternion.setFromUnitVectors(vector(0,1,0),direction.clone().normalize());
      cord.scale.y=direction.length();
    }else{
      gauge.position.set(2.84,height,-1.55);
      gauge.rotation.y=0;
    }
    const observed=measure(state);
    dial(observed?locale.format(observed.torqueNm)+' N·m':'— N·m');
  }
  return {paint,view:{position:[1.8,7.3,9.4],target:[0,.38,0]}};
}
