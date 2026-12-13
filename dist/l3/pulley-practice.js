import {evaluate} from '../models.js?v=74';
import {workshop} from './electrical-instruments-three.js?v=123';

const copy={
  invalid:['Thiết lập nằm ngoài miền của dụng cụ.','The setting is outside the instrument range.'],
  load:['Móc tải vào móc ròng rọc động.','Hang the load from the moving block.'],
  branches:['Lắp bộ dây có số nhánh đỡ muốn khảo sát.','Fit the rope set for the number of supporting branches.'],
  lower:['Hạ tải hết hành trình trước khi đổi số nhánh hoặc khối lượng.','Lower the load completely before changing the rope or the mass.'],
  pull:['Kéo dây để nâng tải trước khi đọc lực kế.','Pull the free end to lift the load before reading the force gauge.'],
  ready:['Đã đọc lực kế. Có thể ghi số đo.','The force gauge has been read. You can record the reading.']
};
const initial=()=>({load:false,branches:0,massTicks:100,ropeCm:0,sampled:false});
const isRecord=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const round=n=>Number(n.toFixed(4));
const issue=s=>!s.load?'load':s.branches===0?'branches':s.ropeCm<s.branches?'pull':null;

function validate(s){
  return isRecord(s)&&Object.keys(s).length===5&&typeof s.load==='boolean'&&inRange(s.branches,0,4)&&
    inRange(s.massTicks,2,2500)&&inRange(s.ropeCm,0,s.branches*1000)&&typeof s.sampled==='boolean'&&
    (!s.ropeCm||s.load)&&(!s.sampled||!issue(s));
}
function measurement(s){
  const mass=s.massTicks/100, lift=s.branches?s.ropeCm/(100*s.branches):0;
  return {mass, lift,...(s.branches?evaluate('pulley',{mass,branches:s.branches,lift}):{})};
}
function apply(s,a){
  if(!validate(s)||!isRecord(a))return {message:copy.invalid};
  const update=fields=>({state:{...s,...fields,sampled:false}});
  switch(a.type){
    case 'hook':return s.ropeCm?{message:copy.lower}:update({load:!s.load});
    case 'branches':
      if(inRange(a.value,0,4))return s.ropeCm?{message:copy.lower}:update({branches:a.value});
      break;
    case 'mass':
      if(inRange(a.value,2,2500))return s.ropeCm?{message:copy.lower}:update({massTicks:a.value});
      break;
    case 'rope':
      if(!s.load)return {message:copy.load};
      if(!s.branches)return {message:copy.branches};
      if(inRange(a.value,0,1000*s.branches))return update({ropeCm:a.value});
      break;
    case 'read':{
      const problem=issue(s);
      return problem?{message:copy[problem]}:{state:{...s,sampled:true},message:copy.ready};
    }
  }
  return {message:copy.invalid};
}
function measure(s){
  if(!validate(s)||!s.sampled)return null;
  const {mass,lift,pull,rope,work}=measurement(s);
  return {massKg:mass,branches:s.branches,liftM:round(lift),ropeM:round(rope),forceN:round(pull),workJ:round(work)};
}

function mount(host,{getState,dispatch,t}){
  const controller=new AbortController();
  const opts={signal:controller.signal};
  const tr=(vi,en)=>t([vi,en]);
  const fmt=new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumFractionDigits:4});
  host.innerHTML=`<div class="practice-rigging">
    <div data-pulley-figure><svg viewBox="0 0 400 200" role="img" aria-label="${tr('Bộ ròng rọc và tải','Pulley tackle and load')}">
      <rect width="400" height="200" rx="12" fill="#e8f1f4"/>
      <path d="M91 187V26h222v161" fill="none" stroke="#3e6172" stroke-width="7"/>
      <g data-pulley-ropes stroke="#a65935" stroke-width="3"><path/><path/><path/><path/></g>
      <rect data-pulley-carriage x="142" width="107" height="12" rx="4" fill="#316c86"/>
      <rect data-pulley-load x="178" width="37" height="32" rx="5" fill="#ea9950"/>
    </svg></div>
    <div class="practice-instrument-controls">
      <button type="button" data-pulley-action="hook" aria-pressed="false">${tr('Móc tải','Hook the load')}</button>
      <label>${tr('Số nhánh đỡ','Supporting branches')} <select data-pulley-branches>
        <option value="0">${tr('Chưa lắp dây','Rope not fitted')}</option><option>1</option><option>2</option><option>3</option><option>4</option>
      </select></label>
      <label>${tr('Khối lượng (kg)','Mass (kg)')} <input type="number" min=".02" max="25" step=".01" data-pulley-mass></label>
      <label>${tr('Dây đã kéo (cm)','Rope pulled (cm)')} <input type="number" min="0" step="1" data-pulley-length></label>
      <button type="button" data-pulley-action="read" class="practice-primary">${tr('Đọc lực kế','Read force gauge')}</button>
      <button type="button" data-pulley-action="lower">${tr('Hạ tải','Lower the load')}</button>
    </div><output data-pulley-feedback role="status"></output>
  </div>`;
  const q=selector=>host.querySelector(selector);
  const fork=q('[data-pulley-branches]'), mass=q('[data-pulley-mass]'), tail=q('[data-pulley-length]');
  const ropes=[...host.querySelectorAll('[data-pulley-ropes] path')];
  function paint(s){
    fork.value=s.branches; mass.value=s.massTicks/100; tail.value=s.ropeCm;tail.max=s.branches*1000;
    tail.disabled=!s.load||!s.branches;
    q('[data-pulley-action=hook]').setAttribute('aria-pressed',String(s.load));
    q('[data-pulley-action=hook]').textContent=s.load?tr('Tháo tải','Unhook load'):tr('Móc tải','Hook the load');
    const y=125-measurement(s).lift*7.4;
    q('[data-pulley-carriage]').setAttribute('y',String(y));
    const load=q('[data-pulley-load]');
    load.setAttribute('y',String(y+19));load.style.opacity=s.load?'1':'.22';
    ropes.forEach((path,index)=>path.setAttribute('d',index<s.branches?`M${155+index*27} 31V${y}`:''));
    const reading=measure(s), problem=issue(s);
    q('[data-pulley-feedback]').textContent=reading?fmt.format(reading.forceN)+' N · '+fmt.format(reading.liftM)+' m':
      t(problem?copy[problem]:['Có thể đọc lực kế.','Ready to read the force gauge.']);
  }
  host.addEventListener('click',event=>{
    const key=event.target.closest('button')?.dataset.pulleyAction;
    if(key)dispatch(key==='lower'?{type:'rope',value:0}:{type:key});
  },opts);
  host.addEventListener('change',event=>{
    const node=event.target;
    if(node===fork)dispatch({type:'branches',value:Number(node.value)});
    if(node===mass)dispatch({type:'mass',value:Math.round(node.valueAsNumber*100)});
    if(node===tail)dispatch({type:'rope',value:node.valueAsNumber});
    paint(getState());
  },opts);
  paint(getState());
  return {paint,destroy:()=>controller.abort()};
}

const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns=[col('massKg','Khối lượng','Mass','kg'),col('branches','Số nhánh','Branches','1'),col('liftM','Độ nâng','Lift','m'),
  col('ropeM','Dây đã kéo','Rope pulled','m'),col('forceN','Lực kéo','Pulling force','N'),col('workJ','Công kéo','Work','J')];
export const practice={id:'pulley',name:['Ròng rọc động và lợi về lực','Mechanical advantage of pulleys'],
  prompt:['Móc tải, lắp số nhánh đỡ rồi kéo đầu dây qua lực kế.','Hang the load, fit the supporting ropes, and pull the free end through the force gauge.'],
  task:['Nâng cùng tải đến cùng độ cao với hai bộ dây. So sánh lực kéo, quãng đường kéo và công.','Lift the same load to the same height with two rope sets. Compare the force, rope travel and work.'],
  limitations:['Dây và ròng rọc lí tưởng. Kéo đều, lực kế có độ chia 0,0001 N. Hành trình dây và tải dùng tỉ lệ minh họa riêng trên bàn.','Ideal rope and pulleys. Pull at constant speed. The gauge resolves to 0.0001 N. Rope and load travel are shown at separate visual scales.'],
  columns,initial,apply,validate,measure,mount,
  validateReading(s,row){const expected=measure(s);return Boolean(expected&&isRecord(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));}
};

export function mountPulley3D(api){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,switchBlock}=workshop(api);
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const upper=3.82,base=.79,z=-.50,liftScale=.285,ropeScale=.057;
  rack();
  for(const x of [-3.31,3.31])box(group,paints.frame,[.29,3.89,.30],x,2.14,z);
  box(group,paints.frame,[6.94,.21,.54],0,4.19,z);
  const moving=groupAt(-.54,base,z);
  box(moving,paints.ink,[2.55,.24,.52],0,.02,0);
  const tracks=[];
  for(const x of [-1.48,-.88,-.28,.32]){
    place(new THREE.TorusGeometry(.22,.04,8,26),paints.silver,group,x,upper,z+.08);
    const roller=place(new THREE.TorusGeometry(.20,.04,8,26),paints.blue,moving,x+.54,0,.12);
    const rope=cylinder(group,paints.copper,.037,1,x,0,z+.18);
    tracks.push({roller,rope});
  }
  const load=groupAt(-.56,.51,1.39);
  box(load,paints.orange,[.83,.57,.68],0,0,0);
  place(new THREE.TorusGeometry(.139,.036,8,28),paints.silver,load,0,.405,0);
  register(load,{id:'pulley-load',up:()=>dispatch({type:'hook'})});
  tag?.(load,()=>number.format(getState().massTicks/100)+' kg',{priority:1});
  const selectors=[-3.22,-1.48,.26,2].map((x,i)=>switchBlock('pulley-branches-'+(i+1),x,1.95,
    [[String(i+1),String(i+1)]],()=>dispatch({type:'branches',value:i+1}),paints.shell));
  const free=groupAt(2.02,3.05,.43);
  const drawnEnd=cylinder(group,paints.copper,.036,1,2.02,0,.43);
  box(free,paints.blue,[.53,.35,.43],0,0,0);
  cylinder(free,paints.ink,.07,.34,0,-.17,0);
  let preview=null;
  const payout=point=>Math.max(0,Math.min(getState().branches*1000,Math.round((3.05-point.y)/ropeScale*100)));
  const pullPlane=new THREE.Plane(vector(0,0,1),-.43);
  register(free,{id:'pulley-pull',plane:pullPlane,
    move(point){if(getState().branches&&getState().load){preview=payout(point);paint(getState());}},
    cancel(){preview=null;paint(getState());},
    up(point,{moved}){preview=null;if(moved)dispatch({type:'rope',value:payout(point)});paint(getState());}
  });
  tag?.(free,()=>t(['Dây kéo','Free rope'])+' · '+number.format((preview??getState().ropeCm)/100)+' m',{priority:2});
  const dial=meter('pulley-read',2.89,-1.73,['Lực kế','Force gauge'],()=>dispatch({type:'read'}));
  function paint(s){
    const amount=preview??s.ropeCm;
    const lift=s.branches?amount/(100*s.branches):0;
    moving.position.y=base+lift*liftScale;
    load.position.set(-.56,s.load?moving.position.y-.42:.51,s.load?z:1.39);
    free.position.y=3.05-amount/100*ropeScale;
    const extension=upper-free.position.y;
    drawnEnd.position.y=upper-extension/2;drawnEnd.scale.y=extension;drawnEnd.visible=Boolean(s.branches);
    for(const [index,{roller,rope}] of tracks.entries()){
      roller.visible=rope.visible=index<s.branches;
      const height=upper-moving.position.y;
      rope.position.y=upper-height/2;rope.scale.y=height;
    }
    selectors.forEach((select,index)=>select(index+1===s.branches));
    const reading=measure(s);
    dial(reading?number.format(reading.forceN)+' N':'— N');
  }
  return {paint,view:{position:[2.4,5.6,10],target:[0,2.05,0]}};
}
