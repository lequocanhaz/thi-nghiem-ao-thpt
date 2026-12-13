import {evaluate} from '../models.js?v=74';
import {workshop} from './electrical-instruments-three.js?v=123';

const sides=['left','right'];
const names={left:['Trái','Left'],right:['Phải','Right']};
const copy={
  invalid:['Thiết lập nằm ngoài miền đo.','The setting is outside the instrument range.'],
  loads:['Móc đủ hai quả cân vào hai đầu dây.','Hook both masses to the rope.'],
  balanced:['Hai vật cân bằng. Cổng quang không nhận lượt đi qua.','The masses balance. Neither will pass through the light gate.'],
  side:['Đưa cổng quang sang phía quả cân sẽ đi xuống.','Move the light gate to the side that will descend.'],
  zero:['Đặt lại mốc cho cổng quang sau khi di chuyển.','Zero the light gate after moving it.'],
  running:['Đang đo thời gian từ lúc thả đến khi vật cắt tia.','Timing the fall from release to the light gate.'],
  ready:['Cổng quang đã bắt được vật. Ghi số đo và chuẩn bị lượt khác.','The gate detected the mass. Record the readings and set up another trial.'],
  locked:['Chờ vật đến cổng quang trước khi thay thiết lập.','Wait for the mass to reach the gate before changing the setup.']
};
const validRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const round=(value,places=4)=>Number(value.toFixed(places))||0;
const isRecord=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;

const initial=()=>({left:false,right:false,m1:100,m2:150,gate:'left',distance:40,zero:false,phase:'idle'});
function issue(s){
  if(!s.left||!s.right)return 'loads';
  if(s.m1===s.m2)return 'balanced';
  if(s.gate!==(s.m2>s.m1?'right':'left'))return 'side';
  return s.zero?null:'zero';
}
function validate(s){
  return isRecord(s)&&Object.keys(s).length===8&&['left','right','zero'].every(key=>typeof s[key]==='boolean')&&
    sides.includes(s.gate)&&validRange(s.m1,2,1500)&&validRange(s.m2,2,1500)&&validRange(s.distance,10,90)&&
    ['idle','running','hit'].includes(s.phase)&&(s.phase==='idle'||!issue(s));
}
function observe(s){
  const distanceM=s.distance/100;
  const {acc,tension}=evaluate('atwood',{m1:s.m1/100,m2:s.m2/100});
  return {distanceM,acc,tension,timeS: Math.sqrt(2*distanceM/Math.abs(acc))};
}
function apply(s,action){
  if(!validate(s)||!isRecord(action))return {message:copy.invalid};
  const change=update=>({state:{...s,...update,phase:'idle'}});
  if(s.phase==='running'){
    return action.type==='hit'&&Number.isFinite(action.seconds)&&action.seconds>=observe(s).timeS
      ? {state:{...s,phase:'hit'},message:copy.ready}:{message:copy.locked};
  }
  switch(action.type){
    case 'fit':
      if(sides.includes(action.side))return change({[action.side]:!s[action.side]});
      break;
    case 'mass':
      if(['m1','m2'].includes(action.key)&&validRange(action.value,2,1500))return change({[action.key]:action.value});
      break;
    case 'gate':
      if(sides.includes(action.side)&&validRange(action.distance,10,90)){
        if(s.gate===action.side&&s.distance===action.distance)return {state:s};
        return change({gate:action.side,distance:action.distance,zero:false});
      }
      break;
    case 'zero':return change({zero:true});
    case 'reset':return change({});
    case 'release':{
      const blocked=issue(s);
      return blocked?{message:copy[blocked]}:{state:{...s,phase:'running'},message:copy.running};
    }
  }
  return {message:copy.invalid};
}
function measure(s){
  if(!validate(s)||s.phase!=='hit')return null;
  const {distanceM,acc,tension,timeS}=observe(s);
  return {leftKg:s.m1/100,rightKg:s.m2/100,distanceM,timeS:round(timeS),acceleration:round(acc),tensionN:round(tension)};
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
  const window=host.ownerDocument.defaultView;
  const cleanup=new window.AbortController();
  const options={signal:cleanup.signal};
  const tr=(vi,en)=>t([vi,en]);
  const format=new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumFractionDigits:4});
  host.innerHTML=`<div class="practice-rigging">
    <div data-atwood-figure>
      <svg viewBox="0 0 400 200" role="img" aria-label="${tr('Ròng rọc, hai quả cân và cổng quang','Pulley, two masses and light gate')}">
        <rect width="400" height="200" rx="12" fill="#e8f1f4"/>
        <rect x="90" y="184" width="220" height="10" rx="3" fill="#3e6172"/>
        <path d="M112 182V39H288V182M160 110V55a40 40 0 0 1 80 0v55" fill="none" stroke="#3e6172" stroke-width="4"/>
        <circle cx="200" cy="56" r="36" fill="#afc6ce" stroke="#223e53" stroke-width="3"/>
        <circle cx="200" cy="56" r="7" fill="#223e53"/>
        <rect data-atwood-svg="left" x="146" y="106" width="28" height="26" rx="4" fill="#26a99e"/>
        <rect data-atwood-svg="right" x="226" y="106" width="28" height="26" rx="4" fill="#d98332"/>
        <rect data-atwood-svg="gate" y="142" width="44" height="7" rx="3" fill="#3164aa"/>
      </svg>
    </div>
    <div class="practice-instrument-controls">
      <button type="button" data-atwood-fit="left" aria-pressed="false">${tr('Móc quả trái','Hook left mass')}</button>
      <button type="button" data-atwood-fit="right" aria-pressed="false">${tr('Móc quả phải','Hook right mass')}</button>
      <label>m₁ (kg) <input type="number" min=".02" max="15" step=".01" data-atwood-mass="m1"></label>
      <label>m₂ (kg) <input type="number" min=".02" max="15" step=".01" data-atwood-mass="m2"></label>
      <label>${tr('Phía cổng quang','Gate side')} <select data-atwood-side><option value="left">${t(names.left)}</option><option value="right">${t(names.right)}</option></select></label>
      <label>${tr('Quãng đường cổng quang (cm)','Light-gate distance (cm)')} <input type="number" min="10" max="90" step="1" data-atwood-distance></label>
      <button type="button" data-atwood-action="zero">${tr('Đặt mốc 0','Zero the gate')}</button>
      <button type="button" class="practice-primary" data-atwood-action="release">${tr('Thả vật','Release masses')}</button>
    </div>
    <output data-atwood-status role="status"></output>
  </div>`;
  const find=selector=>host.querySelector(selector);
  const setting=[...host.querySelectorAll('input,select')], buttons=[...host.querySelectorAll('button')];
  let began=null,timer=null,spatial=false,displayMilliseconds=0;
  function seconds(){
    const state=getState();
    if(state.phase==='hit')return observe(state).timeS;
    return began===null?0:observe(state).timeS*Math.min(1,(labTime.performance.now()-began)/displayMilliseconds);
  }
  function paint(s){
    const running=s.phase==='running';
    if(running&&began===null){
      began=labTime.performance.now();
      const plan=observe(s);
      displayMilliseconds=Math.min(6500,Math.max(450,Math.ceil(plan.timeS*1100)));
      timer=labTime.setTimeout(()=>dispatch({type:'hit',seconds:plan.timeS}),displayMilliseconds);
    }else if(!running&&began!==null){labTime.clearTimeout(timer);began=null;}
    for(const control of [...setting,...buttons])control.disabled=running;
    for(const button of buttons)if(button.dataset.atwoodFit)button.setAttribute('aria-pressed',String(s[button.dataset.atwoodFit]));
    find('[data-atwood-mass=m1]').value=s.m1/100;
    find('[data-atwood-mass=m2]').value=s.m2/100;
    find('[data-atwood-side]').value=s.gate;
    find('[data-atwood-distance]').value=s.distance;
    const reading=measure(s);
    find('[data-atwood-status]').textContent=reading?format.format(reading.timeS)+' s · '+format.format(reading.acceleration)+' m/s²':
      t(copy[running?'running':issue(s)]??['Có thể thả vật.','Ready to release.']);
    if(!spatial){
      const displacement=reading?Math.sign(reading.acceleration)*reading.distanceM*53:0;
      for(const [index,side] of sides.entries()){
        const weight=find('[data-atwood-svg='+side+']');
        weight.style.opacity=s[side]?'1':'.27';
        weight.setAttribute('y',String(106+displacement*(index?1:-1)));
      }
      const gate=find('[data-atwood-svg=gate]');
      gate.setAttribute('x',String(s.gate==='left'?138:218));
      gate.setAttribute('y',String(119+s.distance*.53));
    }
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button?.dataset.atwoodFit)dispatch({type:'fit',side:button.dataset.atwoodFit});
    if(button?.dataset.atwoodAction)dispatch({type:button.dataset.atwoodAction});
  },options);
  host.addEventListener('change',event=>{
    const node=event.target,s=getState();
    const key=node.dataset.atwoodMass;
    if(key)dispatch({type:'mass',key,value:Math.round(node.valueAsNumber*100)});
    else if(node.hasAttribute('data-atwood-side'))dispatch({type:'gate',side:node.value,distance:s.distance});
    else if(node.hasAttribute('data-atwood-distance'))dispatch({type:'gate',side:s.gate,distance:node.valueAsNumber});
    paint(getState());
  },options);
  paint(getState());
  return {paint,seconds,setSpatialMode(value){spatial=value;paint(getState());},destroy(){labTime.clearTimeout(timer);cleanup.abort();}};
}

const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns=[col('leftKg','Khối lượng trái','Left mass','kg'),col('rightKg','Khối lượng phải','Right mass','kg'),
  col('distanceM','Quãng đường tới cổng','Gate distance','m'),col('timeS','Thời gian tới cổng','Time to gate','s'),
  col('acceleration','Gia tốc có dấu','Signed acceleration','m/s²'),col('tensionN','Lực căng dây','Rope tension','N')];

export const practice={id:'atwood',name:['Máy Atwood','Atwood’s machine'],
  prompt:['Móc hai quả cân, đặt cổng quang về phía vật đi xuống rồi thả.','Hook both masses, place the light gate on the descending side, and release.'],
  task:['Đổi thứ tự hai khối lượng rồi so dấu của gia tốc và độ lớn lực căng.','Swap the two masses and compare the acceleration sign and tension.'],
  limitations:['Dây và ròng rọc lí tưởng. Gia tốc dương khi vật bên phải đi xuống. Cổng quang lấy mốc ở vị trí thả.','Ideal rope and pulley. Acceleration is positive when the right mass descends. The gate is zeroed at release.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(s,row){const expected=measure(s);return Boolean(expected&&isRecord(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));}
};

export function mountAtwood3D(api){
  const {getState,dispatch,apparatus,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,switchBlock}=workshop(api);
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const axleY=3.76,loadY=2.20,travel=2.00,z=-.38,xs={left:-.83,right:.83};
  rack();
  for(const x of [-2.69,2.69]){
    box(group,paints.frame,[.24,3.98,.29],x,2.18,z);
    box(group,paints.silver,[.43,.15,.55],x,.26,z);
  }
  box(group,paints.frame,[5.59,.24,.44],0,4.28,z);
  const pulley=groupAt(0,axleY,z);
  cylinder(pulley,paints.ink,.80,.27,0,0,0).rotation.x=Math.PI/2;
  place(new THREE.TorusGeometry(.80,.066,10,64),paints.silver,pulley,0,0,.134);
  for(let i=0;i<6;i++){
    const theta=i*Math.PI/3;
    const spoke=box(pulley,paints.silver,[.62,.088,.10],Math.cos(theta)*.43,Math.sin(theta)*.43,.157);
    spoke.rotation.z=theta;
  }
  const top=Array.from({length:38},(_,i)=>{const angle=i*Math.PI/37;return vector(.83*Math.cos(angle),axleY+.83*Math.sin(angle),z);});
  place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top),40,.036,8,false),paints.copper,group,0,0,0);
  const weights=sides.map((side,index)=>{
    const holder=groupAt(xs[side],loadY,z);
    place(new THREE.TorusGeometry(.12,.036,8,22),paints.silver,holder,0,.32,0);
    register(holder,{id:'atwood-hook-'+side,up:()=>{if(!getState()[side])dispatch({type:'fit',side});}});
    const part=groupAt(index?2.15:-2.15,.40,1.3);
    const finish=index?paints.orange:paints.teal;
    box(part,paints.ink,[.79,.16,.69],0,-.20,0);
    box(part,finish,[.68,.42,.57],0,.04,0);
    place(new THREE.TorusGeometry(.117,.029,8,22),paints.silver,part,0,.32,0);
    tag?.(part,()=>`m${index?'₂':'₁'} · ${format.format(getState()[index?'m2':'m1']/100)} kg`,{priority:1});
    let held=false;
    register(part,{id:'atwood-mass-'+side,plane:new THREE.Plane(vector(0,0,1),-z),
      move(point){if(getState().phase!=='running'){held=true;part.position.copy(point);}},
      cancel(){held=false;paint(getState());},
      up(_point,{moved,targetId}){held=false;if(!moved||targetId==='atwood-hook-'+side)dispatch({type:'fit',side});paint(getState());}
    });
    const rope=cylinder(group,paints.copper,.036,1,xs[side],0,z);
    return (state,height)=>{
      holder.position.y=height;
      if(!held)part.position.set(state[side]?xs[side]:index?2.15:-2.15,state[side]?height:.40,state[side]?z:1.3);
      const stretch=axleY-height-.34;
      rope.position.y=axleY-stretch/2;rope.scale.y=stretch;
    };
  });
  const gate=groupAt(.82,1.43,.74);
  box(gate,paints.blue,[1.11,.22,.31],0,.31,0);
  for(const x of [-.54,.54])box(gate,paints.ink,[.16,.71,.31],x,0,0);
  box(gate,paints.teal,[1.02,.033,.046],0,0,0);
  const guide=new THREE.Plane(vector(0,0,1),-.74);
  let preview=null;
  const at=point=>({side:point.x<0?'left':'right',distance:Math.min(90,Math.max(10,Math.round((loadY-point.y)*100/travel)))});
  tag?.(gate,()=>t(['Cổng quang','Light gate'])+' · '+(preview?.distance??getState().distance)+' cm',{priority:2});
  register(gate,{id:'atwood-gate',plane:guide,
    move(point){if(getState().phase!=='running'){preview=at(point);paint(getState());}},
    cancel(){preview=null;paint(getState());},
    up(point,{moved}){preview=null;if(moved)dispatch({type:'gate',...at(point)});else dispatch({type:'zero'});paint(getState());}
  });
  const indicator=meter('atwood-timer',3.06,-.82,['Đồng hồ','Gate timer'],()=>dispatch({type:'zero'}));
  switchBlock('atwood-release',-.01,1.77,[['Thả vật','Release']],()=>dispatch({type:'release'}),paints.teal);
  function paint(s){
    const seconds=apparatus.seconds();
    const offset=seconds ? .5*observe(s).acc*seconds**2*travel : 0;
    for(const [index,update] of weights.entries())update(s,loadY+(index?-offset:offset));
    pulley.rotation.z=-offset/.83;
    const target=preview??{side:s.gate,distance:s.distance};
    gate.position.set(xs[target.side],loadY-target.distance*travel/100,.74);
    const reading=measure(s);
    indicator(reading?format.format(reading.timeS)+' s':s.zero?'0 s':'— s');
  }
  return {paint,frame(){const state=getState();if(state.phase!=='running')return false;paint(state);return true;},
    view:{position:[2.75,5.20,10.8],target:[0,2.02,0]}};
}
