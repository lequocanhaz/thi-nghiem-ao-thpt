import {evaluateAtlas} from '../atlas-catalog.js?v=54';

const id='gravitational_force';
const tungstenDensity=19300;
const armM=.2, stiffness=.0001;
const sampleTimeS=2;
export const forceRanges=[.00002,.002,.2,2,20,200];
export const forceResolution=range=>forceRanges[range]/20000;
export const sphereRadius=mass=>Math.cbrt(3*mass/(4*Math.PI*tungstenDensity));
export const distanceFraction=distance=>Math.log(distance/.02)/Math.log(750);
export const fractionDistance=fraction=>.02*750**Math.min(1,Math.max(0,fraction));
const units={m1:10,m2:10,distance:200};
const limits={m1:[1,5000],m2:[1,5000],distance:[4,3000]};
const parts=['test','source'];
const plain=value=>Boolean(value)&&Object.getPrototypeOf(value)===Object.prototype;
const inRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const quantize=(value,digits)=>Number(value.toFixed(digits))||0;
const initial=()=>({test:false,source:false,engaged:false,disturbance:false,zero:false,
  m1:200,m2:300,distance:200,range:2,phase:'setup'});

export const copy={
  invalid:['Thiết lập nằm ngoài thang của cân xoắn.','The setup is outside the balance limits.'],
  test:['Treo cầu thử lên tay cân.','Hang the test sphere on the balance arm.'],
  source:['Đặt cầu nguồn lên xe trượt.','Fit the source sphere to the carriage.'],
  zero:['Đẩy xe nguồn ra ngoài ray đo rồi chỉnh điểm không.','Park the source away from the measuring rail, then zero the balance.'],
  park:['Đẩy xe nguồn ra khỏi ray trước khi chỉnh điểm không.','Park the source outside the measuring rail before zeroing.'],
  disturbance:['Gạt khối lượng ngoài phép đo ra xa tay cân rồi chỉnh lại điểm không.','Move the stray mass away from the balance, then zero it again.'],
  engage:['Đưa xe nguồn vào ray đo.','Move the source carriage onto the measuring rail.'],
  overlap:['Hai quả cầu chạm nhau. Tăng khoảng cách giữa hai tâm.','The spheres touch. Increase the center-to-center distance.'],
  strong:['Cân vượt giới hạn. Chọn thang lực lớn hơn.','The balance is overloaded. Select a larger force range.'],
  weak:['Lực nhỏ hơn một độ chia. Chọn thang lực nhỏ hơn.','The force is below one division. Select a smaller force range.'],
  settling:['Cân đang ổn định. Chờ quang kế chốt số đọc.','The balance is settling. Wait for the optical readout to latch.'],
  ready:['Đã chốt số đo. Ghi kết quả rồi đổi khoảng cách.','Reading latched. Record it before changing the separation.'],
  setup:['Đặt hai quả cầu, chỉnh điểm không khi xe nguồn ở ngoài ray rồi đưa xe vào vị trí đo.','Fit both spheres, zero with the carriage parked, and move the source onto the measuring rail.'],
  drop:['Đưa quả cầu đến đúng ngàm trên bàn cân.','Place the sphere on its matching holder.'],
};
export const geometry=state=>{
  const m1=state.m1/units.m1,m2=state.m2/units.m2,distance=state.distance/units.distance;
  return {m1,m2,distance,clearance:distance-sphereRadius(m1)-sphereRadius(m2)};
};
function observation(state){
  const {m1,m2,distance}=geometry(state);
  const {force}=evaluateAtlas(id,{m1,m2,distance});
  return {force,theta:force*1e-6*armM/stiffness};
}
function issue(state){
  if(!state.test)return 'test';
  if(state.disturbance)return 'disturbance';
  if(!state.source)return 'source';
  if(!state.zero)return 'zero';
  if(!state.engaged)return 'engage';
  if(geometry(state).clearance<=1e-12)return 'overlap';
  const {force}=observation(state);
  if(force>forceRanges[state.range])return 'strong';
  if(force<forceResolution(state.range))return 'weak';
  return null;
}
function validate(state){
  return plain(state)&&Object.keys(state).length===10&&
    ['test','source','engaged','disturbance','zero'].every(key=>typeof state[key]==='boolean')&&
    (!state.engaged||state.source)&&(!state.zero||state.test&&!state.disturbance)&&
    Object.entries(limits).every(([key,limit])=>inRange(state[key],...limit))&&
    inRange(state.range,0,forceRanges.length-1)&&['setup','settling','latched'].includes(state.phase)&&
    (state.phase==='setup'||!issue(state));
}
function apply(state,action){
  if(!validate(state)||!plain(action))return {message:copy.invalid};
  const change=patch=>({state:{...state,phase:'setup',...patch}});
  if(state.phase==='settling'){
    if(action.type!=='finish'||!Number.isFinite(action.seconds)||action.seconds<sampleTimeS||action.seconds>sampleTimeS+.01)
      return {message:copy.settling};
    return {...change({phase:'latched'}),message:copy.ready};
  }
  switch(action.type){
    case 'install':
      if(parts.includes(action.part)&&!state[action.part])return change({[action.part]:true});
      break;
    case 'drop': return {message:copy.drop};
    case 'move':
      return state.source?change({engaged:!state.engaged}):{message:copy.source};
    case 'disturbance':
      return change({disturbance:!state.disturbance,zero:false});
    case 'zero':
      if(!state.test)return {message:copy.test};
      if(state.disturbance)return {message:copy.disturbance};
      return state.engaged?{message:copy.park}:change({zero:true});
    case 'setting':
      if(Object.hasOwn(limits,action.key)&&inRange(action.value,...limits[action.key]))
        return change({[action.key]:action.value,...(action.key==='m2'?{zero:false}:{})});
      break;
    case 'range':
      if(inRange(action.value,0,forceRanges.length-1))return change({range:action.value});
      break;
    case 'sample':{
      const problem=issue(state);
      return problem?{message:copy[problem]}:{...change({phase:'settling'}),message:copy.settling};
    }
  }
  return {message:copy.invalid};
}
function measure(state){
  if(!validate(state)||state.phase!=='latched')return null;
  const {m1,m2,distance}=geometry(state),{force}=observation(state);
  const resolution=forceResolution(state.range);
  const forceUN=quantize(Math.round(force/resolution)*resolution,9);
  const inverseSquare=Number((distance**-2).toPrecision(10));
  return {inverseSquare,forceUN,distance,m1,m2,rangeUN:forceRanges[state.range],resolutionUN:resolution,
    ratio:quantize(forceUN*distance**2,9),accNMS2:quantize(forceUN*1000/m2,9)};
}

const columns=[
  {key:'inverseSquare',label:['Nghịch đảo bình phương khoảng cách','Inverse squared separation'],unit:'m⁻²'},
  {key:'forceUN',label:['Lực hấp dẫn','Gravitational force'],unit:'µN'},
  {key:'distance',label:['Khoảng cách tâm','Center separation'],unit:'m'},
  {key:'m1',label:['Cầu nguồn','Source mass'],unit:'kg'},
  {key:'m2',label:['Cầu thử','Test mass'],unit:'kg'},
  {key:'rangeUN',label:['Thang lực','Force range'],unit:'µN'},
  {key:'resolutionUN',label:['Độ chia','Resolution'],unit:'µN'},
  {key:'ratio',label:['F·r²','F·r²'],unit:'µN·m²'},
  {key:'accNMS2',label:['Gia tốc cầu thử','Test-mass acceleration'],unit:'nm/s²'},
];
const controls={
  test:['Treo cầu thử','Hang test sphere'],source:['Đặt cầu nguồn','Fit source sphere'],
  move:['Đưa xe vào ray','Move onto rail'],disturbance:['Đưa vật lạ đến gần','Move stray mass closer'],
  zero:['Chỉnh điểm không','Zero the balance'],sample:['Đo lực','Measure force']
};

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(),opts={signal:life.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:9});
  const show=(value,unit)=>fmt.format(value)+' '+unit;
  host.innerHTML=`<section class="gravity-balance" aria-label="${t(['Cân xoắn đo lực hấp dẫn','Gravitational torsion balance'])}">
    <div data-gravity-stage><svg viewBox="0 0 480 245" aria-hidden="true">
      <rect width="480" height="245" rx="12" fill="#e6eff1"/>
      <path d="M92 188h345M112 53v135M112 53h113" fill="none" stroke="#405d6a" stroke-width="7"/>
      <path d="M186 53v61" fill="none" stroke="#80603e" stroke-width="2"/>
      <path data-gravity-arm d="M151 114h73" fill="none" stroke="#405d6a" stroke-width="5"/>
      <circle cx="151" cy="114" r="11" fill="#50616d"/>
      <circle data-gravity-sphere="test" cx="224" cy="114" r="17" fill="#bc7c31"/>
      <circle data-gravity-sphere="source" cy="114" r="21" fill="#238c91"/>
      <path data-gravity-gap d="M225 146h88" fill="none" stroke="#5c7884" stroke-dasharray="4 4"/>
      <rect data-gravity-stray x="75" y="153" width="33" height="24" rx="3" fill="#ac4e52"/>
    </svg></div>
    <div data-lab-settings><div data-lab-guide role="status"><b>Lắp cân xoắn</b><span>Treo cầu thử, đặt cầu nguồn, chỉnh không rồi đưa xe vào ray.</span></div>
    <div class="gravity-balance-controls">${Object.entries(controls).map(([name,label])=>
      `<button type="button" data-gravity-action="${name}"${name==='sample'?' class="practice-primary"':''}>${t(label)}</button>`).join('')}</div>
    <div class="gravity-balance-settings">${['m1','m2','distance'].map(key=>{
      const column=columns.find(item=>item.key===key),[min,max]=limits[key];
      return `<label>${t(column.label)}<span><input type="number" min="${min/units[key]}" max="${max/units[key]}"
        step="${1/units[key]}" data-gravity-setting="${key}">${column.unit}</span></label>`;
    }).join('')}
      <label>${t(columns[5].label)}<select data-gravity-range>${forceRanges.map((span,index)=>
        `<option value="${index}">${show(span,'µN')}</option>`).join('')}</select></label>
    </div>
    <dl class="gravity-balance-settings gravity-balance-readouts">
      <div><dt>${t(['Quang kế','Optical readout'])}</dt><dd data-gravity-readout="force">—</dd></div>
      <div><dt>${t(columns[6].label)}</dt><dd data-gravity-readout="resolution"></dd></div>
      <div><dt>${t(['Điểm không','Zero status'])}</dt><dd data-gravity-readout="zero">—</dd></div>
    </dl><p role="status" data-gravity-status></p></div>
  </section>`;
  const q=selector=>host.querySelector(selector), inputRange=q('[data-gravity-range]');
  const controlsByKey=Object.fromEntries(Object.keys(controls).map(key=>[key,q(`[data-gravity-action=${key}]`)]));
  const source=q('[data-gravity-sphere=source]'), test=q('[data-gravity-sphere=test]');
  const stray=q('[data-gravity-stray]'), gap=q('[data-gravity-gap]'), arm=q('[data-gravity-arm]');
  const fields=[...host.querySelectorAll('[data-gravity-setting]')];
  const status=q('[data-gravity-status]'), readout=q('[data-gravity-readout=force]');
  let frame=0, fraction=0;
  function animate(){
    const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const wallTime=reduced?240:1320;
    const draw=now=>{
      if(getState().phase!=='settling'){frame=0;return;}
      const elapsed=Math.min(1,Math.max(0,(now-start)/wallTime));
      fraction=reduced&&elapsed<1?0:1-Math.exp(-6*elapsed)*Math.cos(9*elapsed);
      arm.setAttribute('transform',`rotate(${1.6*fraction} 186 114)`);
      if(elapsed<1)frame=labTime.requestAnimationFrame(draw);
      else {frame=0;dispatch({type:'finish',seconds:sampleTimeS});}
    };
    frame=labTime.requestAnimationFrame(draw);
  }
  function paint(state){
    const busy=state.phase==='settling', row=measure(state);
    if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
    for(const [key,button] of Object.entries(controlsByKey))button.disabled=busy||(parts.includes(key)&&state[key]);
    controlsByKey.move.textContent=t(state.engaged?['Đưa xe ra khỏi ray','Park source off rail']:controls.move);
    controlsByKey.disturbance.textContent=t(state.disturbance?['Đưa vật lạ ra xa','Remove stray mass']:controls.disturbance);
    for(const field of fields){
      const key=field.dataset.gravitySetting;
      field.disabled=busy;
      field.value=state[key]/units[key];
    }
    inputRange.disabled=busy;
    inputRange.value=state.range;
    test.style.display=state.test?'':'none';
    source.style.display=state.source?'':'none';
    const cx=state.engaged?265+157*distanceFraction(geometry(state).distance):407;
    source.setAttribute('cx',cx);
    source.setAttribute('cy',state.engaged?114:175);
    gap.setAttribute('d',state.engaged?`M225 146H${cx}`:'');
    stray.style.display=state.disturbance?'':'none';
    if(!busy){
      fraction=state.phase==='latched'?1:0;
      arm.setAttribute('transform',`rotate(${1.6*fraction} 186 114)`);
    }else if(!frame){fraction=0;animate();}
    readout.textContent=row?show(row.forceUN,'µN'):'—';
    q('[data-gravity-readout=resolution]').textContent=show(forceResolution(state.range),'µN');
    q('[data-gravity-readout=zero]').textContent=t(state.zero?['Đã chỉnh','Calibrated']:['Chưa chỉnh','Uncalibrated']);
    status.textContent=t(busy?copy.settling:row?copy.ready:copy[issue(state)??'setup']);
  }
  host.addEventListener('click',event=>{
    const key=event.target.closest('button')?.dataset.gravityAction;
    if(key)dispatch(parts.includes(key)?{type:'install',part:key}:{type:key});
  },opts);
  host.addEventListener('change',event=>{
    const field=event.target,key=field.dataset.gravitySetting;
    if(field===inputRange)dispatch({type:'range',value:Number(field.value)});
    else if(key){
      const ticks=field.valueAsNumber*units[key], nearest=Math.round(ticks);
      dispatch({type:'setting',key,value:Math.abs(ticks-nearest)<1e-8?nearest:ticks});
      field.value=getState()[key]/units[key];
    }
  },opts);
  paint(getState());
  function pose(){
    const state=getState(),visible=state.test&&state.engaged&&state.zero&&!state.disturbance&&geometry(state).clearance>0;
    const {force,theta}=visible?observation(state):{force:0,theta:0};
    return {theta:fraction*theta,normalized:fraction*Math.min(1,force/forceRanges[state.range])};
  }
  return {paint,pose,destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
}

export const practice={id,sessionTools:true,name:['Hấp dẫn giữa hai quả cầu','Gravitational force between two spheres'],
  prompt:['Đặt cầu thử lên cân xoắn và cầu nguồn lên xe trượt. Chỉnh điểm không, đưa xe vào ray rồi đo lực ở các khoảng cách tâm khác nhau.',
    'Fit the test sphere to the torsion balance and the source sphere to the carriage. Zero the balance, engage the carriage and compare different center separations.'],
  task:['Giữ nguyên hai khối lượng. Đo ở hai khoảng cách gấp đôi nhau. Vẽ F theo 1/r² và so sánh F·r².',
    'Keep both masses fixed. Double the separation between two measurements. Plot F against 1/r² and compare F·r².'],
  limitations:['Hai quả cầu vonfram đồng chất và không chạm nhau. Cân bù trọng lực nền, đo độ xoắn ở nhánh 0,20 m. Tay cân và vạch logarit trên hình phóng đại để quan sát. Lực được làm tròn theo độ chia thang đang chọn.',
    'The two homogeneous tungsten spheres must not touch. The balance tares the background field and reads the torsion of a 0.20 m arm. The display and logarithmic ruler are scaled for visibility. Force is rounded to the selected division.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,values){
    const reading=measure(state);
    return Boolean(reading&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>reading[key]===values[key]));
  }
};
