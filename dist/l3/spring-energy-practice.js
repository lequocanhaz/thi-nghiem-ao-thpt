import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {workshop} from './electrical-instruments-three.js?v=123';

const id='spring_energy';
const copy={
  spring:['Móc lò xo giữa chốt và xe kéo.','Hook the spring between the anchor and the carriage.'],
  sensor:['Gắn lực kế trên xe liên kết với lò xo.','Fit the load cell to the carriage attached to the spring.'],
  zero:['Đưa xe về mốc thư giãn rồi bấm đặt mốc.','Return the carriage to the relaxed end and zero the gauges.'],
  restore:['Đưa xe về mốc thư giãn trước khi đổi lò xo.','Return the carriage to the relaxed end before changing the spring.'],
  ready:['Có thể đọc lực kéo và công tích lũy.','The tension and accumulated work are ready to read.'],
  read:['Đã đọc lực và công. Ghi số đo rồi thử vị trí khác.','Tension and work captured. Record the reading before moving to another position.'],
  invalid:['Vị trí hoặc lò xo vượt ngoài thang đo.','The carriage or spring setting exceeds the calibrated range.'],
};
const initial=()=>({spring:false,sensor:false,zero:false,sampled:false,stiffness:50,extensionCm:0});
const issue=state=>!state.spring?'spring':!state.sensor?'sensor':!state.zero?'zero':null;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const range=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const round=value=>Number(value.toFixed(4));
function validate(state){
  return plain(state)&&Object.keys(state).length===6&&['spring','sensor','zero','sampled'].every(key=>typeof state[key]==='boolean')&&
    range(state.stiffness,10,200)&&range(state.extensionCm,0,50)&&(!state.zero||state.spring&&state.sensor)&&
    (!state.extensionCm||state.spring)&&(!state.sampled||!issue(state));
}
function apply(state,action){
  if(!validate(state)||!plain(action))return {message:copy.invalid};
  const update=fields=>({state:{...state,...fields,sampled:false}});
  switch(action.type){
    case 'spring':
    case 'sensor':
      return state.extensionCm?{message:copy.restore}:update({[action.type]:!state[action.type],zero:false});
    case 'stiffness':
      if(state.extensionCm)return {message:copy.restore};
      if(range(action.value,10,200))return update({stiffness:action.value,zero:false});
      break;
    case 'pull':
      if(!state.spring)return {message:copy.spring};
      if(range(action.value,0,50))return update({extensionCm:action.value});
      break;
    case 'zero':
      if(!state.spring||!state.sensor)return {message:copy[issue(state)]};
      if(state.extensionCm)return {message:copy.zero};
      return update({zero:true});
    case 'read':{
      const problem=issue(state);
      return problem?{message:copy[problem]}:{state:{...state,sampled:true},message:copy.read};
    }
  }
  return {message:copy.invalid};
}
function measure(state){
  if(!validate(state)||!state.sampled)return null;
  const extensionM=state.extensionCm/100;
  const {force,energy,average}=evaluateAtlas(id,{stiffness:state.stiffness,extension:extensionM});
  return {extensionM,workJ:round(energy),forceN:round(force),meanForceN:round(average),stiffness:state.stiffness};
}
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns=[col('extensionM','Độ biến dạng','Extension','m'),col('workJ','Công đã thực hiện','Work done','J'),
  col('forceN','Lực kéo tại điểm đo','Tension at the reading','N'),col('meanForceN','Lực kéo trung bình','Mean tension','N'),
  col('stiffness','Độ cứng lò xo','Spring stiffness','N/m')];
function mount(host,{getState,dispatch,t}){
  const abort=new AbortController(),options={signal:abort.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const tr=(vi,en)=>t([vi,en]);
  host.innerHTML=`<div class="practice-force-table">
    <div data-spring-energy-stage><svg viewBox="0 0 400 178" role="img" aria-label="${tr('Lò xo trên bàn kéo','Spring on a horizontal test rig')}">
      <rect fill="#193f56" width="400" height="178" rx="12"/>
      <path stroke="#84bad3" stroke-width="10" d="M41 119H367"/>
      <path stroke="#e3f3fa" stroke-width="6" d="M41 66V120"/>
      <path data-spring-energy-coil stroke="#ffc667" fill="none" stroke-width="4"/>
      <rect data-spring-energy-cart y="79" width="41" height="36" rx="4" fill="#66b9f5"/>
    </svg></div>
    <div class="practice-force-controls">
      <button type="button" data-spring-energy-action="spring" aria-pressed="false">${tr('Móc lò xo','Attach spring')}</button>
      <button type="button" data-spring-energy-action="sensor" aria-pressed="false">${tr('Gắn lực kế','Fit load cell')}</button>
      <button type="button" data-spring-energy-action="zero">${tr('Đặt mốc','Zero the gauges')}</button>
      <label>${tr('Độ cứng (N/m)','Stiffness (N/m)')} <input type="number" min="10" max="200" step="1" data-spring-energy-setting="stiffness"></label>
      <label>${tr('Độ biến dạng (cm)','Extension (cm)')} <input type="number" min="0" max="50" step="1" data-spring-energy-setting="pull"></label>
      <button type="button" class="practice-primary" data-spring-energy-action="read">${tr('Đọc lực và công','Read force and work')}</button>
    </div><output data-spring-energy-output role="status"></output>
  </div>`;
  const q=selector=>host.querySelector(selector);
  const num=[...host.querySelectorAll('[data-spring-energy-setting]')];
  function paint(state){
    for(const part of ['spring','sensor'])q(`[data-spring-energy-action=${part}]`).setAttribute('aria-pressed',String(state[part]));
    for(const field of num){
      if(field.ownerDocument.activeElement!==field)field.value=String(field.dataset.springEnergySetting==='pull'?state.extensionCm:state.stiffness);
    }
    const length=75+state.extensionCm*4.1;
    const points=Array.from({length:20},(_,i)=>`L${41+length*(i+1)/20} ${i===19?97:i%2?106:89}`).join('');
    q('[data-spring-energy-coil]').setAttribute('d',state.spring?'M41 97'+points:'');
    q('[data-spring-energy-cart]').setAttribute('x',41+length);
    const row=measure(state), problem=issue(state);
    q('[data-spring-energy-output]').textContent=row?fmt.format(row.forceN)+' N · '+fmt.format(row.workJ)+' J':t(problem?copy[problem]:copy.ready);
  }
  host.addEventListener('click',event=>{
    const type=event.target.closest('button')?.dataset.springEnergyAction;
    if(type)dispatch({type});
  },options);
  host.addEventListener('change',event=>{
    const field=event.target, type=field.dataset.springEnergySetting;
    if(!type)return;
    dispatch({type,value:field.valueAsNumber});
    field.value=getState()[type==='pull'?'extensionCm':type];
  },options);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
export const practice={id,name:['Công biến dạng lò xo','Work done stretching a spring'],
  prompt:['Móc lò xo lên xe, gắn lực kế và đặt mốc ở vị trí thư giãn. Kéo xe dọc ray rồi đọc lực và công.',
    'Fit the spring and load cell, then zero at the relaxed position. Pull the carriage along the rail before reading the tension and work.'],
  task:['Giữ cùng lò xo. Đo lực và công ở hai vị trí có độ biến dạng gấp đôi nhau. So sánh tỉ số.',
    'Keep the same spring. Measure tension and work at two positions whose extensions differ by a factor of two. Compare the ratios.'],
  limitations:['Bỏ qua ma sát và quán tính của xe. Tải thay đổi chậm trong giới hạn Hooke. Thước có độ chia 1 cm, đồng hồ ghi công đến 0,0001 J.',
    'Ignore carriage friction and inertia. The load changes slowly within the Hooke-law range. The ruler reads to 1 cm and work is recorded to 0.0001 J.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row){
    const expected=measure(state);
    return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
  },
};

export function mountSpringEnergy3D(api){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,switchBlock}=workshop(api);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const anchor=-3.19,returnX=-1.28,depth=-.47,y=.67,scale=.079;
  rack();
  for(const z of [depth-.30,depth+.30])box(group,paints.silver,[7.25,.11,.12],.06,.23,z);
  box(group,paints.frame,[.45,.76,.76],anchor,.48,depth);
  for(let mark=0;mark<=50;mark+=5){
    box(group,paints.silver,[.023,.033,mark%10===0?.23:.14],returnX+mark*scale,.17,depth+.57);
  }
  const spring=groupAt(anchor,y,depth);
  const points=Array.from({length:129},(_,i)=>{
    const fraction=i/128,angle=fraction*Math.PI*18;
    return vector(fraction,.224*Math.sin(angle),.224*Math.cos(angle));
  });
  const coil=place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),128,.042,6,false),paints.orange,spring,0,0,0);
  register(spring,{id:'spring-energy-spring',up:()=>dispatch({type:'spring'})});
  const gauge=groupAt(-3.1,.44,1.12);
  box(gauge,paints.ink,[.98,.28,.46],0,0,0);
  box(gauge,paints.teal,[.9,.26,.40],0,.15,0);
  register(gauge,{id:'spring-energy-gauge',up:()=>dispatch({type:'sensor'})});
  const cart=groupAt(returnX,.38,depth);
  box(cart,paints.blue,[.77,.32,.87],0,0,0);
  const handle=groupAt(returnX,.66,depth);
  box(handle,paints.ink,[.48,.49,.74],0,0,0);
  box(handle,paints.orange,[.44,.23,.67],0,.24,0);
  const read=meter('spring-energy-read',2.89,1.69,['Công kéo','Work'],()=>dispatch({type:'read'}));
  const zero=switchBlock('spring-energy-zero',-.83,1.83,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],()=>dispatch({type:'zero'}),paints.shell);
  const plane=new THREE.Plane(vector(0,1,0),-.88);
  let preview=null,adjustment=0;
  const position=value=>returnX+value*scale;
  const fromPoint=point=>Math.round(Math.max(0,Math.min(50,(point.x-adjustment-returnX)/scale)));
  register(handle,{id:'spring-energy-pull',plane,down(point){adjustment=point.x-handle.position.x;},
    move(point){if(getState().spring){preview=fromPoint(point);paint(getState());}},cancel:reset,
    up(point,{moved}){if(moved)dispatch({type:'pull',value:fromPoint(point)});reset();},
  });
  function reset(){preview=null;paint(getState());}
  tag?.(handle,()=>t(['Độ dãn','Extension'])+' · '+fmt.format(preview??getState().extensionCm)+' cm',{priority:2});
  tag?.(gauge,()=>{
    const reading=measure(getState());
    return t(['Lực kế','Load cell'])+' · '+(reading?fmt.format(reading.forceN)+' N':'— N');
  },{priority:2});
  function paint(state){
    const x=position(preview??state.extensionCm);
    cart.position.x=handle.position.x=x;
    spring.position.set(state.spring?anchor:-2.74,state.spring?y:.51,state.spring?depth:-1.6);
    coil.scale.x=state.spring?x-anchor-.18:1.75;
    gauge.position.set(state.sensor?x-.6:-3.1,state.sensor?.78:.44,state.sensor?depth:1.12);
    zero(state.zero);
    const row=measure(state);
    read(row?fmt.format(row.workJ)+' J':'— J');
  }
  return {paint,view:{position:[1.6,6.4,9.5],target:[0,.47,0]}};
}
