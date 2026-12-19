import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {G} from '../physics.js?v=17';

const id='vertical_circle';
export const spans=[.15,.5,1.5,5,15];
export const ranges=[2,20,200,2000,20000,200000,3000000];
const bounds={mass:[2,2500],radius:[3,1500],speed:[0,3000]};
const units={mass:100,radius:100,speed:50};
const parts=['cord','load','probe'];
const initial=()=>({cord:false,load:false,probe:false,zero:false,mass:100,radius:100,speed:250,span:1.5,range:1,phase:'setup'});
const plain=value=>Boolean(value)&&Object.getPrototypeOf(value)===Object.prototype;
const within=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const round=(value,places)=>Number(value.toFixed(places))||0;
const resolution=range=>ranges[range]/20000;
const conditions={
  '-1':['Dây chùng','Slack cord'],0:['Ngưỡng vừa căng','Taut threshold'],1:['Dây căng','Taut cord'],
};
const copy={
  invalid:['Thiết lập nằm ngoài giới hạn của bàn thử.','The setting is outside the apparatus limits.'],
  cord:['Móc dây vào trục trước.','Fit the cord to the axle first.'],
  load:['Gắn quả nặng vào móc ở đỉnh.','Hook the mass into the release at the top.'],
  probe:['Gắn cảm biến lực căng tại trục.','Fit the tension sensor at the axle.'],
  zero:['Chỉnh điểm không cho cảm biến trước khi thả.','Zero the force sensor before releasing the mass.'],
  span:['Chọn thang bán kính lớn hơn hoặc thu dây trước.','Choose a wider radius scale or shorten the cord first.'],
  range:['Cảm biến quá tải. Chọn thang lực cao hơn rồi thả lại.','The sensor is overloaded. Select a higher force range and release again.'],
  busy:['Cảm biến đang chốt số đọc ở đỉnh.','The sensor is latching the reading at the top.'],
  drop:['Đưa dụng cụ về đúng ngàm.','Move the part to its matching holder.'],
  ready:['Đã chốt lực căng ở đỉnh. Ghi số rồi đổi tốc độ.','Top tension latched. Record it, then change the release speed.'],
  setup:['Bàn đã sẵn sàng. Nhả vật để đo lực ở đỉnh.','The bench is ready. Release the mass to measure tension at the top.'],
  slack:['Dây chùng ngay sau khi nhả. Cảm biến ở đỉnh đọc 0 N.','The cord goes slack at release. The sensor at the top reads 0 N.'],
  threshold:['Vật vừa đạt ngưỡng đi theo cung tròn. Lực căng tại đỉnh bằng 0 N.','The mass is just at the circular-path threshold. The tension at the top is 0 N.'],
  belowDivision:['Có lực căng dương nhỏ hơn độ chia của thang. Chọn thang thấp hơn để thấy rõ hơn.','Positive tension is below the display resolution. A lower range can resolve a smaller reading.'],
};

export function verticalSetup(state){
  const {mass,radius,speed}=Object.fromEntries(Object.entries(units).map(([key,unit])=>[key,state[key]/unit]));
  // The integer grid gives the exact sign of v²−gr where r and v are decimal inputs.
  const mode=Math.sign(4*state.speed**2-981*state.radius);
  const model=evaluateAtlas(id,{mass,radius,speed});
  return {mass,radius,speed,mode,minimum:model.minimum,tension:mode>0?model.tension:0};
}
export function verticalPose(state,progress){
  const {radius,speed,mode}=verticalSetup(state);
  if(mode>=0){
    const angle=.92*progress;
    return {x:radius*Math.sin(angle),y:radius*Math.cos(angle),slack:0};
  }
  // Stop before the ballistic path can use up the available cord again.
  const flight=Math.min(.65*Math.sqrt(radius/G),1.5*Math.sqrt(Math.max(0,G*radius-speed**2))/G)*progress;
  const x=speed*flight,y=radius-G*flight**2/2;
  return {x,y,slack:Math.max(0,radius-Math.hypot(x,y))};
}
function issue(state){
  if(!state.cord)return 'cord';
  if(!state.load)return 'load';
  if(!state.probe)return 'probe';
  if(!state.zero)return 'zero';
  return verticalSetup(state).tension>ranges[state.range]?'range':null;
}
function validate(state){
  return plain(state)&&Object.keys(state).length===10&&['cord','load','probe','zero'].every(key=>typeof state[key]==='boolean')&&
    (!state.load||state.cord)&&(!state.zero||state.probe)&&spans.includes(state.span)&&state.radius<=state.span*100&&
    Object.entries(bounds).every(([key,bound])=>within(state[key],...bound))&&within(state.range,0,ranges.length-1)&&
    ['setup','running','latched'].includes(state.phase)&&(state.phase==='setup'||!issue(state));
}
function completion(state){
  const {mode,tension}=verticalSetup(state);
  if(mode<0)return copy.slack;
  if(mode===0)return copy.threshold;
  return tension<resolution(state.range)?copy.belowDivision:copy.ready;
}
const filmProgress=1;
function apply(state,action){
  if(!validate(state)||!plain(action))return {message:copy.invalid};
  const change=patch=>({state:{...state,phase:'setup',...patch}});
  if(state.phase==='running'){
    if(action.type!=='finish'||action.progress!==filmProgress)return {message:copy.busy};
    return {...change({phase:'latched'}),message:completion(state)};
  }
  switch(action.type){
    case 'install':
      if(parts.includes(action.part)&&!state[action.part]){
        if(action.part==='load'&&!state.cord)return {message:copy.cord};
        return change({[action.part]:true});
      }
      break;
    case 'drop': return {message:copy.drop};
    case 'zero': return state.probe?change({zero:true}):{message:copy.probe};
    case 'setting':
      if(Object.hasOwn(bounds,action.key)&&within(action.value,...bounds[action.key])){
        if(action.key==='radius'&&action.value>state.span*100)return {message:copy.span};
        return change({[action.key]:action.value});
      }
      break;
    case 'span':
      if(spans.includes(action.value))return state.radius<=action.value*100?change({span:action.value}):{message:copy.span};
      break;
    case 'range':
      if(within(action.value,0,ranges.length-1))return change({range:action.value});
      break;
    case 'start': {
      const problem=issue(state);
      return problem?{message:copy[problem]}:{...change({phase:'running'}),message:copy.busy};
    }
  }
  return {message:copy.invalid};
}
function measure(state){
  if(!validate(state)||state.phase!=='latched')return null;
  const {radius,mass,speed,mode,minimum,tension}=verticalSetup(state);
  const divisionN=resolution(state.range);
  return {radialDemand:round(speed**2/radius,5),tensionN:round(Math.round(tension/divisionN)*divisionN,4),
    radiusM:radius,speedMs:speed,massKg:mass,minimumMs:round(minimum,5),cordMode:mode,divisionN};
}
const columns=[
  {key:'radialDemand',label:['Gia tốc cần để đi theo cung','Required radial acceleration'],unit:'m/s²'},
  {key:'tensionN',label:['Lực căng ở đỉnh','Top tension'],unit:'N'},
  {key:'radiusM',label:['Bán kính vòng','Loop radius'],unit:'m'},
  {key:'speedMs',label:['Tốc độ tại đỉnh','Top speed'],unit:'m/s'},
  {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
  {key:'minimumMs',label:['Tốc độ ngưỡng','Threshold speed'],unit:'m/s'},
  {key:'cordMode',label:['Dây (−1 chùng, 0 ngưỡng, 1 căng)','Cord (−1 slack, 0 threshold, 1 taut)'],unit:'1'},
  {key:'divisionN',label:['Độ chia cảm biến','Sensor division'],unit:'N'},
];
const names={
  cord:['Móc dây','Fit cord'],load:['Gắn quả nặng','Attach mass'],probe:['Gắn cảm biến','Fit tension sensor'],
  zero:['Chỉnh điểm không','Zero sensor'],start:['Nhả vật ở đỉnh','Release at the top'],
};
function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
  const view=host.ownerDocument.defaultView, life=new view.AbortController(),opts={signal:life.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:5});
  const show=(n,suffix)=>fmt.format(n)+' '+suffix;
  const settings={mass:columns[4],radius:columns[2],speed:columns[3]};
  host.innerHTML=`<section class="vertical-circle-apparatus" aria-label="${t(['Bàn thử dây ở đỉnh vòng','Vertical-loop cord apparatus'])}">
    <div data-vertical-circle-stage>
      <svg viewBox="0 0 420 320" aria-hidden="true">
        <rect width="420" height="320" rx="12" fill="#e4eef0"/>
        <path d="M88 277h245M132 275V161h49" fill="none" stroke="#36566a" stroke-width="8"/>
        <circle cx="181" cy="161" fill="#254b60" r="11"/>
        <circle cx="181" cy="161" data-vc-orbit fill="none" stroke="#6d9aa6" stroke-width="2" stroke-dasharray="4 5"/>
        <path data-vc-cord fill="none" stroke="#a0543a" stroke-width="4"/>
        <circle data-vc-ball r="13" fill="#ca8e39" stroke="#774921" stroke-width="2"/>
        <rect x="304" y="82" width="63" height="36" rx="5" fill="#2b4e60"/>
        <text data-vc-gauge x="335" y="105" fill="#defdf3" font-family="system-ui" font-size="11" text-anchor="middle"/>
      </svg>
    </div>
    <div data-lab-settings><div data-lab-guide role="status"><b>Lắp bàn đo</b><span>Móc dây, gắn quả nặng, cảm biến rồi chỉnh điểm không.</span></div>
    <div class="vertical-circle-buttons">
      ${Object.entries(names).map(([key,name])=>`<button type="button" data-vc-action="${key}"${key==='start'?' class="practice-primary"':''}>${t(name)}</button>`).join('')}
    </div>
    <div class="vertical-circle-fields">${Object.entries(settings).map(([key,column])=>`<label>${t(column.label)}<span>
      <input type="number" min="${bounds[key][0]/units[key]}" max="${bounds[key][1]/units[key]}" step="${1/units[key]}" data-vc-setting="${key}"> ${column.unit}</span></label>`).join('')}
      <label>${t(['Thang bán kính','Radius scale'])}<select data-vc-span>${spans.map(span=>`<option value="${span}">${show(span,'m')}</option>`).join('')}</select></label>
      <label>${t(['Thang lực','Force range'])}<select data-vc-range>${ranges.map((range,index)=>`<option value="${index}">${show(range,'N')}</option>`).join('')}</select></label>
    </div>
    <dl class="vertical-circle-fields vertical-circle-readouts">
      <div><dt>${t(columns[1].label)}</dt><dd data-vc-tension>—</dd></div>
      <div><dt>${t(columns[5].label)}</dt><dd data-vc-minimum>—</dd></div>
      <div><dt>${t(['Trạng thái dây','Cord state'])}</dt><dd data-vc-condition>—</dd></div>
    </dl><p role="status" data-vc-status></p></div>
  </section>`;
  const q=selector=>host.querySelector(selector), runner=q('[data-vc-cord]'), ball=q('[data-vc-ball]');
  const orbit=q('[data-vc-orbit]'), span=q('[data-vc-span]'), range=q('[data-vc-range]');
  const controls=[...host.querySelectorAll('[data-vc-action]')], fields=[...host.querySelectorAll('[data-vc-setting]')];
  let progress=0,frame=0;
  function draw(state){
    const pose=verticalPose(state,progress);
    const scale=101/state.span,x=181+pose.x*scale,y=161-pose.y*scale;
    ball.setAttribute('cx',x);
    ball.setAttribute('cy',y);
    ball.style.display=state.load?'':'none';
    runner.setAttribute('d',state.cord?`M181 161Q${(181+x)/2+Math.sqrt(pose.slack)*27} ${(161+y)/2} ${x} ${y}`:'');
    orbit.setAttribute('r',round(state.radius/100*scale,2));
  }
  function animate(){
    const start=labTime.performance.now(), reduced=view.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const wall=reduced?250:1250;
    const tick=now=>{
      if(getState().phase!=='running'){frame=0;return;}
      const elapsed=Math.min(1,Math.max(0,(now-start)/wall));
      progress=reduced&&elapsed<1?0:elapsed;
      draw(getState());
      if(elapsed<1)frame=labTime.requestAnimationFrame(tick);
      else{frame=0;dispatch({type:'finish',progress:filmProgress});}
    };
    frame=labTime.requestAnimationFrame(tick);
  }
  function paint(state){
    const busy=state.phase==='running', reading=measure(state);
    if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
    for(const button of controls){
      const key=button.dataset.vcAction;
      button.disabled=busy||(parts.includes(key)&&state[key]);
    }
    for(const field of fields){
      const key=field.dataset.vcSetting;
      field.disabled=busy;
      field.value=state[key]/units[key];
    }
    span.disabled=range.disabled=busy;
    span.value=state.span;
    range.value=state.range;
    const tension=reading?show(reading.tensionN,'N'):'—';
    q('[data-vc-gauge]').textContent=tension;
    q('[data-vc-tension]').textContent=tension;
    q('[data-vc-minimum]').textContent=reading?show(reading.minimumMs,'m/s'):'—';
    q('[data-vc-condition]').textContent=reading?t(conditions[reading.cordMode]):'—';
    q('[data-vc-status]').textContent=busy?t(copy.busy):reading?t(completion(state)):t(copy[issue(state)??'setup']);
    if(!busy){progress=state.phase==='latched'?1:0;draw(state);}
    else if(!frame){progress=0;draw(state);animate();}
  }
  host.addEventListener('click',event=>{
    const key=event.target.closest('button')?.dataset.vcAction;
    if(key)dispatch(parts.includes(key)?{type:'install',part:key}:{type:key});
  },opts);
  host.addEventListener('change',event=>{
    const node=event.target,key=node.dataset.vcSetting,value=node.valueAsNumber;
    if(node===span)dispatch({type:'span',value:Number(span.value)});
    else if(node===range)dispatch({type:'range',value:Number(range.value)});
    else if(key){
      const ticks=value*units[key], nearest=Math.round(ticks);
      dispatch({type:'setting',key,value:Math.abs(ticks-nearest)<1e-8?nearest:ticks});
    }
    paint(getState());
  },opts);
  paint(getState());
  return {paint,progress:()=>progress,pose:()=>verticalPose(getState(),progress),destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
}

export const practice={id,sessionTools:true,name:['Vật ở đỉnh vòng tròn thẳng đứng','Mass at the top of a vertical loop'],
  prompt:['Móc dây và quả nặng, lắp cảm biến lực rồi chỉnh điểm không. Đổi bán kính hoặc tốc độ, nhả vật và đọc lực căng ở đỉnh.',
    'Fit the cord, mass and tension sensor. Zero the sensor, vary the radius or speed, then release and measure the top tension.'],
  task:['Giữ khối lượng và bán kính. So sánh số đọc khi tốc độ nhỏ hơn, bằng và lớn hơn ngưỡng căn bậc hai của gr.',
    'Keep the mass and radius fixed, then compare readings below, at and above the square-root-of-gr threshold.'],
  limitations:['Dây nhẹ, không giãn. Bàn chốt lực ở đúng thời điểm nhả. Cung được phát chậm để quan sát. Khi dây chùng, hình chỉ cho đoạn đầu của quỹ đạo ném ngang.',
    'The cord is massless and inextensible. The sensor records at release. The arc is slowed for visibility. In slack mode, the bench shows only the initial projectile path.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,values){
    const row=measure(state);
    return Boolean(row&&plain(values)&&Object.keys(values).length===columns.length&&columns.every(({key})=>row[key]===values[key]));
  },
};
