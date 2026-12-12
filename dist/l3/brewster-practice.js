const rad = Math.PI/180;
const size = {w:560,h:340};
const pivot = {x:280,y:170};
const radius = 125;
const laserRadius = 123;
const same = (value,min,max) => Number.isInteger(value) && value>=min && value<=max;
const plain = value => value !== null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const round = (value,places) => Number(value.toFixed(places)) || 0;

const messages = {
  invalid:['Thao tác không hợp lệ với bàn quang học.','This action is unavailable on the optical bench.'],
  laser:['Gắn đèn tia trước.','Mount the ray box first.'],
  meter:['Gắn quang kế vào ray cung tròn.','Mount the detector on the circular rail.'],
  media:['Đặt mặt phân cách vào tâm bàn.','Fit the interface at the center of the bench.'],
  polarizer:['Chọn bản phân cực p hoặc s.','Select a p or s polarizer.'],
  dark:['Tắt đèn để đặt mốc tín hiệu nền.','Switch off the light to zero the detector background.'],
  zero:['Đặt mốc quang kế khi đèn tắt.','Zero the detector with the ray box switched off.'],
  power:['Bật đèn để chiếu tia vào mặt phân cách.','Switch on the ray box to illuminate the interface.'],
  equal:['Hai chiết suất bằng nhau, mặt phân cách không phản xạ. Đổi một môi trường.','Equal indices give no reflected beam. Change one medium.'],
  total:['Phản xạ toàn phần. Hạ góc tới để xuất hiện tia khúc xạ.','Total internal reflection. Lower the incidence to restore the refracted ray.'],
  toward:['Dịch quang kế xa pháp tuyến để đón tia phản xạ.','Move the detector farther from the normal toward the reflected path.'],
  inward:['Dịch quang kế về phía pháp tuyến để đón tia phản xạ.','Move the detector toward the normal to meet the reflected path.'],
  ready:['Quang kế đã đúng hướng. Đọc tỉ lệ phản xạ.','The detector is on the reflected path. Read the reflectance.'],
  read:['Số đo sẵn sàng để ghi vào sổ.','The observation is ready to record.']
};

const initial = () => ({
  laser:false,meter:false,media:false,lit:false,zeroed:false,read:false,filter:null,
  source10:450,meter10:300,n1Hundredths:100,n2Hundredths:150
});

export function fresnelRay(incidentDeg,n1,n2) {
  const incidence=incidentDeg*rad;
  const sinTransmitted=n1/n2*Math.sin(incidence);
  if (sinTransmitted>=1) return {transmissionDeg:null,p:1,s:1};
  const cosine=Math.cos(incidence);
  const transmitted=Math.asin(sinTransmitted);
  const cosineTransmitted=Math.cos(transmitted);
  const sameS=n1*cosine;
  const acrossS=n2*cosineTransmitted;
  const sameP=n2*cosine;
  const acrossP=n1*cosineTransmitted;
  return {transmissionDeg:transmitted/rad,p:((sameP-acrossP)/(sameP+acrossP))**2,
    s:((sameS-acrossS)/(sameS+acrossS))**2};
}

const beam = state => fresnelRay(state.source10/10,state.n1Hundredths/100,state.n2Hundredths/100);

function status(state) {
  if (!state.laser) return 'laser';
  if (!state.meter) return 'meter';
  if (!state.media) return 'media';
  if (!state.filter) return 'polarizer';
  if (!state.zeroed) return 'zero';
  if (!state.lit) return 'power';
  if (state.n1Hundredths===state.n2Hundredths) return 'equal';
  if (beam(state).transmissionDeg===null) return 'total';
  if (state.meter10<state.source10-2) return 'toward';
  if (state.meter10>state.source10+2) return 'inward';
  return state.read?'read':'ready';
}

function validate(state) {
  const base=initial();
  return plain(state) && Object.keys(base).length===Object.keys(state).length && Object.keys(base).every(key=>Object.hasOwn(state,key)) &&
    ['laser','meter','media','lit','zeroed','read'].every(key=>typeof state[key]==='boolean') &&
    (!state.lit || state.laser) && (!state.zeroed || (state.laser && state.meter)) && [null,'p','s'].includes(state.filter) &&
    same(state.source10,0,800) && same(state.meter10,0,800) &&
    same(state.n1Hundredths,100,150) && state.n1Hundredths%2===0 &&
    same(state.n2Hundredths,100,200) && state.n2Hundredths%2===0 &&
    (!state.read || status(state)==='read');
}

function apply(state,action) {
  const reject=reason=>({message:messages[reason]});
  if (!validate(state) || !plain(action)) return reject('invalid');
  const set=delta=>({state:{...state,...delta,read:false}});
  switch (action.type) {
    case 'laser': return set({laser:!state.laser,lit:false,zeroed:false});
    case 'meter': return set({meter:!state.meter,zeroed:false});
    case 'media': return set({media:!state.media});
    case 'filter':
      if (['p','s'].includes(action.value)) return set({filter:state.filter===action.value?null:action.value});
      break;
    case 'power': return state.laser?set({lit:!state.lit}):reject('laser');
    case 'zero':
      if (!state.laser || !state.meter) return reject(!state.laser?'laser':'meter');
      return state.lit?reject('dark'):set({zeroed:true});
    case 'source10':
      if (!state.laser) return reject('laser');
      if (same(action.value,0,800)) return set({source10:action.value});
      break;
    case 'meter10':
      if (!state.meter) return reject('meter');
      if (same(action.value,0,800)) return set({meter10:action.value});
      break;
    case 'n1Hundredths':
    case 'n2Hundredths':
      if (same(action.value,100,action.type==='n1Hundredths'?150:200) && action.value%2===0) return set({[action.type]:action.value});
      break;
    case 'read': {
      const condition=status(state);
      return ['ready','read'].includes(condition)?{state:{...state,read:true},message:messages.read}:reject(condition);
    }
  }
  return reject('invalid');
}

function measure(state) {
  if (!validate(state) || !state.read) return null;
  const ray=beam(state);
  const i=state.source10/10;
  return {incidentDeg:i,reflectedPercent:round(ray[state.filter]*100,3),
    refractedDeg:round(ray.transmissionDeg,2),sumDeg:round(i+ray.transmissionDeg,2),
    detectorDeg:state.meter10/10,pPolarized:Number(state.filter==='p'),
    n1:state.n1Hundredths/100,n2:state.n2Hundredths/100};
}

function edge(degrees,length,side=1,upper=true) {
  const angle=degrees*rad;
  return {x:pivot.x+side*length*Math.sin(angle),y:pivot.y+(upper?-1:1)*length*Math.cos(angle)};
}

function line(ctx,from,to,color,width=2,dash=[]) {
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.moveTo(from.x,from.y);
  ctx.lineTo(to.x,to.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function draw(ctx,state,t) {
  ctx.fillStyle='#122832';
  ctx.fillRect(0,0,size.w,size.h);
  ctx.fillStyle=state.media?'#294f65':'#182e3a';
  ctx.fillRect(0,pivot.y,size.w,size.h-pivot.y);
  if (state.media) line(ctx,{x:14,y:pivot.y},{x:546,y:pivot.y},'#79c1ce',2);
  line(ctx,{x:pivot.x,y:24},{x:pivot.x,y:312},'#8eafb7',1.5,[6,6]);
  ctx.fillStyle='#cce7ed';
  ctx.font='650 19px system-ui, sans-serif';
  ctx.fillText(t(['Pháp tuyến','Normal']),pivot.x+12,23);
  if(state.media) {
    ctx.fillText('n₁ = '+(state.n1Hundredths/100).toFixed(2),20,pivot.y-16);
    ctx.fillText('n₂ = '+(state.n2Hundredths/100).toFixed(2),20,pivot.y+30);
  }
  ctx.beginPath();
  ctx.strokeStyle='#80aab8';
  ctx.lineWidth=2;
  ctx.arc(pivot.x,pivot.y,radius,-Math.PI/2,-Math.PI/18);
  ctx.stroke();
  for(const angle of [0,20,40,60,80]) {
    const from=edge(angle,radius-4);
    line(ctx,from,edge(angle,radius+7),'#a4cbd5',2);
  }
  const incident=state.source10/10;
  const source=edge(incident,laserRadius,-1);
  if (state.laser) {
    ctx.fillStyle=state.lit?'#b05d43':'#536b75';
    ctx.fillRect(source.x-15,source.y-9,30,18);
  }
  if (!state.lit) return;
  line(ctx,source,pivot,'#ffce71',3);
  if (!state.media) {
    line(ctx,pivot,edge(incident,150,1,false),'#ffce71',3);
    return;
  }
  const ray=beam(state);
  let reflected=0;
  if (state.filter) reflected=ray[state.filter];
  else reflected=(ray.p+ray.s)/2;
  line(ctx,pivot,edge(incident,radius),'#b89972',1.5,[5,5]);
  if (reflected>=.000005)
    line(ctx,pivot,edge(incident,radius),'rgba(255,197,124,'+Math.min(1,2.2*Math.sqrt(reflected))+')',3);
  if (ray.transmissionDeg!==null)
    line(ctx,pivot,edge(ray.transmissionDeg,148,1,false),'#98e4e2',3);
}

const fields = [
  ['source10',['Góc tới (°)','Incidence (°)'],0,800,1,10],
  ['meter10',['Hướng quang kế (°)','Detector angle (°)'],0,800,1,10],
  ['n1Hundredths',['Chiết suất n₁','Refractive index n₁'],100,150,2,100],
  ['n2Hundredths',['Chiết suất n₂','Refractive index n₂'],100,200,2,100]
];

function mount(host,{getState,dispatch,t}) {
  const tools=[
    ['laser',['Gắn đèn tia','Mount ray box']],['media',['Đặt mặt phân cách','Fit interface']],
    ['meter',['Gắn quang kế','Mount detector']]
  ];
  const ab=new AbortController();
  const options={signal:ab.signal};
  const tool=(name,label)=>'<button type="button" data-brewster-tool="'+name+'">'+t(label)+'</button>';
  const entry=([key,label,min,max,step,scale])=>'<label><span>'+t(label)+'</span><input data-brewster-field="'+key+
    '" type="number" min="'+min/scale+'" max="'+max/scale+'" step="'+step/scale+'" inputmode="decimal"></label>';
  host.innerHTML='<section class="brewster-bench"><div class="brewster-toolbar">'+tools.map(([id,label])=>tool(id,label)).join('')+
    '</div><div class="brewster-figure"><canvas aria-hidden="true" width="'+size.w+'" height="'+size.h+'"></canvas>'+
    '<button type="button" class="brewster-meter" role="slider" data-brewster-meter aria-label="'+t(['Hướng quang kế','Detector angle'])+
    '" aria-valuemin="0" aria-valuemax="80" hidden><span aria-hidden="true">◉</span></button></div><div class="brewster-fields">'+
    fields.map(entry).join('')+'</div><div class="brewster-toolbar">'+tool('p',['Phân cực p','Polarizer p'])+
    tool('s',['Phân cực s','Polarizer s'])+tool('zero',['Đặt mốc nền','Zero background'])+tool('power',['Bật đèn','Switch on'])+
    tool('read',['Đọc số đo','Take reading'])+'</div><p data-brewster-status role="status"></p></section>';
  const canvas=host.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const slider=host.querySelector('[data-brewster-meter]');
  const feedback=host.querySelector('[data-brewster-status]');
  const input=Object.fromEntries([...host.querySelectorAll('[data-brewster-field]')].map(input=>[input.dataset.brewsterField,input]));
  const action=Object.fromEntries([...host.querySelectorAll('[data-brewster-tool]')].map(button=>[button.dataset.brewsterTool,button]));
  let drag=null;
  let spatial=false;
  function place(ticks) {
    const point=edge(ticks/10,radius);
    slider.style.left=100*point.x/size.w+'%';
    slider.style.top=100*point.y/size.h+'%';
    slider.setAttribute('aria-valuenow',String(ticks/10));
    slider.setAttribute('aria-valuetext',ticks/10+'°');
  }
  function paint() {
    const state=getState();
    for(const [key,,,,,scale] of fields)input[key].value=state[key]/scale;
    for(const [key] of tools) action[key].setAttribute('aria-pressed',String(state[key]));
    action.p.setAttribute('aria-pressed',String(state.filter==='p'));
    action.s.setAttribute('aria-pressed',String(state.filter==='s'));
    action.power.textContent=t(state.lit?['Tắt đèn','Switch off']:['Bật đèn','Switch on']);
    action.power.setAttribute('aria-pressed',String(state.lit));
    input.source10.disabled=!state.laser;
    input.meter10.disabled=!state.meter;
    slider.hidden=!state.meter;
    place(drag?.ticks??state.meter10);
    if (ctx && !spatial) draw(ctx,state,t);
    const code=status(state);
    feedback.dataset.brewsterStatus=code;
    feedback.textContent=t(messages[code]);
  }
  function slide(ticks) {
    const value=Math.max(0,Math.min(800,Math.round(ticks)));
    if (value!==getState().meter10) dispatch({type:'meter10',value});
  }
  host.addEventListener('click',event=>{
    const key=event.target.closest('button')?.dataset.brewsterTool;
    if (!key) return;
    if (['p','s'].includes(key)) dispatch({type:'filter',value:key});
    else dispatch({type:key});
  },options);
  host.addEventListener('change',event=>{
    const field=fields.find(([key])=>key===event.target.dataset.brewsterField);
    if (!field) return;
    if (!event.target.value || !event.target.validity.valid ||
        !dispatch({type:field[0],value:Math.round(event.target.valueAsNumber*field[5])})) paint();
  },options);
  slider.addEventListener('keydown',event=>{
    const delta={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1,PageDown:10,PageUp:-10};
    if (!Object.hasOwn(delta,event.key) && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    const current=getState().meter10;
    slide(event.key==='Home'?0:event.key==='End'?800:current+delta[event.key]*(event.shiftKey?10:1));
  },options);
  slider.addEventListener('pointerdown',event=>{
    if (event.button!==0 || drag) return;
    const b=slider.getBoundingClientRect();
    drag={id:event.pointerId,ticks:getState().meter10,dx:event.clientX-b.left-b.width/2,dy:event.clientY-b.top-b.height/2};
    slider.focus({preventScroll:true});
    slider.setPointerCapture(event.pointerId);
    event.preventDefault();
  },options);
  slider.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    const b=canvas.getBoundingClientRect();
    const x=(event.clientX-drag.dx-b.left)*size.w/b.width-pivot.x;
    const y=pivot.y-(event.clientY-drag.dy-b.top)*size.h/b.height;
    drag.ticks=Math.max(0,Math.min(800,Math.round(Math.atan2(x,y)/rad*10)));
    place(drag.ticks);
  },options);
  function release(event,commit) {
    if (event.pointerId!==drag?.id) return;
    const ticks=drag.ticks;
    drag=null;
    if (commit) slide(ticks);
    paint();
  }
  slider.addEventListener('pointerup',event=>release(event,true),options);
  slider.addEventListener('pointercancel',event=>release(event,false),options);
  slider.addEventListener('lostpointercapture',event=>release(event,false),options);
  paint();
  return {paint,setSpatialMode(value) { spatial=Boolean(value); paint(); },destroy:()=>ab.abort()};
}

const col = (key,vi,en,unit) => ({key,label:[vi,en],unit});
const columns=[
  col('incidentDeg','Góc tới','Incidence','°'),col('reflectedPercent','Ánh sáng phản xạ','Reflectance','%'),
  col('refractedDeg','Góc khúc xạ','Refraction','°'),col('sumDeg','Tổng góc tới và góc khúc xạ','Incidence + refraction','°'),
  col('detectorDeg','Hướng quang kế','Detector angle','°'),col('pPolarized','Phân cực p (1) hoặc s (0)','Polarizer p (1) or s (0)',''),
  col('n1','Chiết suất n₁','Refractive index n₁',''),col('n2','Chiết suất n₂','Refractive index n₂','')
];

export const brewsterPractice={
  id:'brewster',name:['Góc Brewster','Brewster’s angle'],
  prompt:['Đặt mốc quang kế khi đèn tắt. Chọn phân cực, chiếu đèn và kéo quang kế theo tia phản xạ.','Zero the detector in the dark. Set the polarizer, switch on the beam, and move the detector onto the reflected path.'],
  task:['Đo phân cực p ở các góc lân cận để tìm mức phản xạ thấp nhất. Đổi sang s ở cùng góc để so sánh.','Scan nearby angles with p polarization to find minimum reflectance. Switch to s at the same angle and compare.'],
  limitations:['Mặt phẳng phân cách hai điện môi trong suốt và không hấp thụ. Quang kế đọc ở hướng cách tia không quá 0,2°. Nét đứt chỉ hướng tia, kể cả khi tín hiệu phản xạ bằng 0.','A plane interface separates two transparent, nonabsorbing dielectrics. The detector reads within 0.2° of the reflected path. The dashed line marks its direction even at zero reflected signal.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,value) {
    const expect=measure(state);
    return expect!==null && plain(value) && Object.keys(value).length===columns.length &&
      columns.every(({key})=>Object.hasOwn(value,key) && value[key]===expect[key]);
  }
};
