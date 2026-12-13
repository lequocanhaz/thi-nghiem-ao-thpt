import {evaluate} from '../models.js?v=74';

const rad=Math.PI/180;
const stages=['setup','running','ready'];
const round=(n,digits=7)=>Math.abs(n)<1e-10?0:Number(n.toPrecision(digits));
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const inKeys=(s,keys,flags)=>plain(s)&&Object.keys(s).length===keys.length&&keys.every(k=>Object.hasOwn(s,k))&&flags.every(k=>typeof s[k]==='boolean');
const same=(s,patch)=>Object.keys(patch).every(key=>s[key]===patch[key]);
const set=(s,patch)=>({state:same(s,patch)?s:{...s,...patch}});
const field=(k,vi,en,min,max,step=1,scale=1)=>[k,[vi,en],min,max,step,scale];
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const copy={
  invalid:['Điều chỉnh vượt tầm hoặc chưa lắp dụng cụ.','That setting is out of range or the tool has not been mounted.'],
  moving:['Đang thu tín hiệu. Đợi đầu dò chốt hoặc dừng lượt đo.','Acquisition is running. Wait for the instruments or stop the run.'],
  launch:['Phát xung và chờ tín hiệu đến đầu dò.','Launch the wave and wait for the instruments.'],
  ready:['Đã nhận tín hiệu. Hãy đọc số chỉ trước khi ghi.','Signal received. Read the instruments before recording.'],
  read:['Đã đọc số chỉ. Có thể ghi vào sổ tay.','Readings available. Record them in the notebook.'],
  fixed:['Khóa ngàm đầu dây trước khi phát sóng.','Lock the end clamp before launching.'],
  sensor:['Gắn đầu dò lên ray.','Fit the probe on the rail.'],
  water:['Đổ nước vào máng và gắn hai đầu dò.','Fill the flume and fit both gates.'],
  gap:['Đặt B sau A ít nhất 0,4 m theo chiều sóng truyền.','Place B at least 0.4 m downstream from A.'],
  cable:['Cắm tải và gắn hai kênh đo điện áp.','Plug in the load and fit both voltage channels.']
};

export const launchSeconds=1.50;
function playback(s,action,issue) {
  if(s.stage==='running') {
    if(action.type==='stop') return set(s,{stage:'setup',read:false});
    if(action.type==='arrive'&&typeof action.value==='number'&&action.value>=launchSeconds&&action.value<=launchSeconds+1) return set(s,{stage:'ready'});
    return {message:copy.moving};
  }
  if(action.type==='launch') return issue?{message:issue}:{state:{...s,stage:'running',read:false},message:copy.moving};
  if(action.type==='read') return issue?{message:issue}:s.stage!=='ready'?{message:copy.launch}:{state:{...s,read:true},message:copy.read};
  return null;
}

const fixedKeys=['fixed','probe','clamp20','distance20','frequency10','phaseDeg','stage','read'];
const initialFixed=()=>({fixed:false,probe:false,clamp20:80,distance20:20,frequency10:10,phaseDeg:45,stage:'setup',read:false});
const fixedIssue=s=>!s.fixed?copy.fixed:!s.probe?copy.sensor:null;

export function fixedSignal(s,distanceM=s.distance20/20,phaseDeg=s.phaseDeg) {
  const f=s.frequency10/10;
  // The rail measures upstream from the fixed end. Positive clock phase moves the incident wave toward the clamp.
  return evaluate('reflection_wave',{probe:distanceM,frequency:f,t:-phaseDeg/(360*f)});
}

export function fixedTiming(s) {
  const lengthM=s.clamp20/20, speed=2*s.frequency10/10;
  return {lengthM,speed,roundTripS:(lengthM+3)/speed,atClampS:lengthM/speed};
}

function validFixed(s) {
  return inKeys(s,fixedKeys,['fixed','probe','read'])&&integer(s.clamp20,70,90)&&integer(s.distance20,0,60)&&
    integer(s.frequency10,5,20)&&integer(s.phaseDeg,0,360)&&s.phaseDeg%5===0&&stages.includes(s.stage)&&
    (s.stage==='setup'||!fixedIssue(s))&&(!s.read||s.stage==='ready');
}

function applyFixed(s,a) {
  if(!validFixed(s)||!plain(a)) return {message:copy.invalid};
  const runtime=playback(s,a,fixedIssue(s));
  if(runtime) return runtime;
  const {type,value}=a;
  const tune=(key,next,restart)=>s[key]===next?{state:s}:set(s,{[key]:next,read:false,stage:restart?'setup':s.stage});
  switch(type) {
    case 'fixed': return tune('fixed',!s.fixed,true);
    case 'probe': return tune('probe',!s.probe,true);
    case 'clamp20': if(s.fixed&&integer(value,70,90)) return tune(type,value,true); break;
    case 'distance20': if(s.probe&&integer(value,0,60)) return tune(type,value,false); break;
    case 'frequency10': if(integer(value,5,20)) return tune(type,value,true); break;
    case 'phaseDeg': if(integer(value,0,360)&&value%5===0) return tune(type,value,false); break;
  }
  return {message:copy.invalid};
}

function measureFixed(s) {
  if(!validFixed(s)||!s.read) return null;
  const {incident,reflected,signal}=fixedSignal(s);
  return {distanceM:s.distance20/20,totalCm:round(signal),incidentCm:round(incident),reflectedCm:round(reflected),
    phaseDeg:s.phaseDeg,frequencyHz:s.frequency10/10,clampDistanceM:s.clamp20/20};
}

const waterKeys=['water','gateA','gateB','gateA20','gateB20','depth50','wavelength10','stage','read'];
const initialWater=()=>({water:false,gateA:false,gateB:false,gateA20:12,gateB20:48,depth50:10,wavelength10:10,stage:'setup',read:false});
const waterIssue=s=>!s.water||!s.gateA||!s.gateB?copy.water:s.gateB20-s.gateA20<8?copy.gap:null;

export function dispersion(s) {
  return evaluate('dispersive_packet',{depth:s.depth50/50,wavelength:s.wavelength10/10});
}

export function waterTimes(s) {
  const {phase,group}=dispersion(s);
  return {phase,group,firstS:s.gateA20/(20*group),secondS:s.gateB20/(20*group),periodS:s.wavelength10/(10*phase)};
}

function validWater(s) {
  return inKeys(s,waterKeys,['water','gateA','gateB','read'])&&integer(s.gateA20,4,56)&&integer(s.gateB20,4,56)&&
    integer(s.depth50,1,100)&&integer(s.wavelength10,1,50)&&stages.includes(s.stage)&&
    (s.stage==='setup'||!waterIssue(s))&&(!s.read||s.stage==='ready');
}

function applyWater(s,a) {
  if(!validWater(s)||!plain(a)) return {message:copy.invalid};
  const runtime=playback(s,a,waterIssue(s));
  if(runtime) return runtime;
  const {type,value}=a;
  const tune=(key,next)=>s[key]===next?{state:s}:set(s,{[key]:next,stage:'setup',read:false});
  switch(type) {
    case 'water':case 'gateA':case 'gateB':return tune(type,!s[type]);
    case 'gateA20':case 'gateB20':if(s[type.slice(0,-2)]&&integer(value,4,56)) return tune(type,value);break;
    case 'depth50':if(s.water&&integer(value,1,100)) return tune(type,value);break;
    case 'wavelength10':if(integer(value,1,50)) return tune(type,value);break;
  }
  return {message:copy.invalid};
}

function measureWater(s) {
  if(!validWater(s)||!s.read) return null;
  const {firstS,secondS,periodS}=waterTimes(s);
  const time=(v)=>Math.round(v*1e4)/1e4;
  const arrivalA=time(firstS),arrivalB=time(secondS),period=time(periodS);
  const gateGapM=(s.gateB20-s.gateA20)/20;
  const groupMps=gateGapM/(arrivalB-arrivalA),phaseMps=(s.wavelength10/10)/period;
  return {depthM:s.depth50/50,groupMps:round(groupMps),phaseMps:round(phaseMps),speedRatio:round(groupMps/phaseMps),
    wavelengthM:s.wavelength10/10,gateGapM,arrivalAS:arrivalA,arrivalBS:arrivalB,carrierPeriodS:period};
}

const lineKeys=['load','probe','loadProbe','loadOhm','impedanceOhm','amplitudeHalf','coupler10','stage','read'];
const initialLine=()=>({load:false,probe:false,loadProbe:false,loadOhm:100,impedanceOhm:50,amplitudeHalf:10,coupler10:20,stage:'setup',read:false});
const lineIssue=s=>!s.load||!s.probe||!s.loadProbe?copy.cable:null;

export function lineSignal(s) {
  return evaluate('transmission_reflection',{load:s.loadOhm,impedance:s.impedanceOhm,incident:s.amplitudeHalf/2});
}

export function lineTimes(s) {
  const lengthM=4, metresPerNs=.20, probeM=s.coupler10/10;
  return {lengthM,metresPerNs,forwardNs:probeM/metresPerNs,returnNs:(2*lengthM-probeM)/metresPerNs,loadNs:lengthM/metresPerNs};
}

function validLine(s) {
  return inKeys(s,lineKeys,['load','probe','loadProbe','read'])&&integer(s.loadOhm,10,200)&&s.loadOhm%5===0&&
    integer(s.impedanceOhm,25,100)&&s.impedanceOhm%5===0&&integer(s.amplitudeHalf,2,20)&&integer(s.coupler10,0,40)&&
    stages.includes(s.stage)&&(s.stage==='setup'||!lineIssue(s))&&(!s.read||s.stage==='ready');
}

function applyLine(s,a) {
  if(!validLine(s)||!plain(a)) return {message:copy.invalid};
  const runtime=playback(s,a,lineIssue(s));
  if(runtime) return runtime;
  const {type,value}=a;
  const tune=(key,next)=>s[key]===next?{state:s}:set(s,{[key]:next,stage:'setup',read:false});
  switch(type) {
    case 'load':case 'probe':case 'loadProbe':return tune(type,!s[type]);
    case 'loadOhm':if(s.load&&integer(value,10,200)&&value%5===0) return tune(type,value);break;
    case 'impedanceOhm':if(integer(value,25,100)&&value%5===0) return tune(type,value);break;
    case 'amplitudeHalf':if(integer(value,2,20)) return tune(type,value);break;
    case 'coupler10':if(s.probe&&integer(value,0,40)) return tune(type,value);break;
  }
  return {message:copy.invalid};
}

function measureLine(s) {
  if(!validLine(s)||!s.read) return null;
  const {reflection,loadVoltage,powerFraction}=lineSignal(s);
  const {forwardNs,returnNs}=lineTimes(s);
  return {loadOhm:s.loadOhm,reflection:round(reflection),impedanceOhm:s.impedanceOhm,incidentV:s.amplitudeHalf/2,
    reflectedV:round(reflection*s.amplitudeHalf/2),loadV:round(loadVoltage),powerFraction:round(powerFraction),
    couplerM:s.coupler10/10,returnDelayNs:round(returnNs-forwardNs)};
}

export function fixedWaveAt(s,distanceM,fraction,timing=fixedTiming(s)) {
  if(s.stage==='setup') return 0;
  if(s.stage==='ready') return fixedSignal(s,distanceM).signal;
  const {lengthM,speed,roundTripS,atClampS}=timing;
  const time=fraction*roundTripS, phase=2*Math.PI*s.frequency10/10*(time-atClampS);
  const forward=time*speed>=lengthM-distanceM?Math.cos(phase+Math.PI*distanceM):0;
  const back=time*speed>=lengthM+distanceM?-Math.cos(phase-Math.PI*distanceM):0;
  return forward+back;
}

export function packetAt(s,x,fraction,timing=waterTimes(s)) {
  if(s.stage==='setup'||!s.water) return {wave:0,envelope:0};
  const {phase,group,secondS,periodS}=timing;
  const time=s.stage==='ready'?secondS:fraction*(secondS+.18*periodS);
  const lambda=s.wavelength10/10;
  const offset=(x-group*time)/Math.max(.14,lambda*1.15);
  const envelope=Math.exp(-.5*offset*offset);
  return {wave:envelope*Math.cos(2*Math.PI*(x-phase*time)/lambda),envelope};
}

export function pulseAt(s,x,fraction,timing=lineTimes(s),signal=lineSignal(s)) {
  if(s.stage!=='running') return 0;
  const {lengthM,metresPerNs}=timing;
  const time=fraction*(2*lengthM/metresPerNs+3.5);
  const pulse=offset=>offset>0&&offset<3?Math.sin(Math.PI*offset/3)**2:0;
  const input=pulse(time-x/metresPerNs);
  const returning=pulse(time-(2*lengthM-x)/metresPerNs)*signal.reflection;
  return s.amplitudeHalf/2*(input+returning);
}

const groups={
  fixed:{
    id:'reflection_wave',name:['Phản xạ tại đầu dây cố định','Reflection at a fixed string end'],
    prompt:['Lắp đầu dò, khóa ngàm rồi phát sóng. Sau khi có sóng phản xạ, kéo đầu dò từ đầu cố định ra xa và chụp tín hiệu theo từng pha.','Fit the probe, lock the end clamp, and launch the wave. When the reflected wave arrives, slide the probe away from the clamp and capture different phases.'],
    task:['Đo tại ngàm ở nhiều pha rồi so sánh với các vị trí cách ngàm 0,5 m và 1 m. Dịch ngàm, phát lại và lặp phép đo.','Measure at the clamp at different phases and compare with readings 0.5 m and 1 m away. Move the clamp, relaunch, and repeat.'],
    limitations:['Dây lí tưởng có bước sóng 2 m, biên độ mỗi sóng 1 cm. Pha lấy mốc tại ngàm và ảnh chụp cho sóng ổn định. Hình phóng đại li độ.','The ideal string has wavelength 2 m and 1 cm amplitude per component. Phase refers to the clamp and snapshots represent the established wave. The view magnifies displacement.'],
    columns:[col('distanceM','Khoảng cách tới ngàm','Distance to clamp','m'),col('totalCm','Tổng li độ','Total displacement','cm'),
      col('incidentCm','Li độ sóng tới','Incident displacement','cm'),col('reflectedCm','Li độ sóng phản xạ','Reflected displacement','cm'),
      col('phaseDeg','Pha tại ngàm','Phase at clamp','°'),col('frequencyHz','Tần số','Frequency','Hz'),col('clampDistanceM','Vị trí ngàm','Clamp position','m')],
    controls:[['fixed','Khóa ngàm','Lock clamp','fixed'],['probe','Gắn đầu dò','Fit probe','probe'],['launch','Phát sóng','Launch'],['read','Đọc li độ','Read displacement'],['stop','Dừng','Stop']],
    fields:[field('distance20','Cách ngàm (m)','Distance to clamp (m)',0,3,.05,20),field('clamp20','Vị trí ngàm (m)','Clamp position (m)',3.5,4.5,.05,20),
      field('frequency10','Tần số (Hz)','Frequency (Hz)',.5,2,.1,10),field('phaseDeg','Pha ảnh chụp (°)','Snapshot phase (°)',0,360,5)],
    disabled:(s,k)=>k==='distance20'&&!s.probe||k==='clamp20'&&!s.fixed,
    issue:fixedIssue,validate:validFixed,apply:applyFixed,measure:measureFixed,initial:initialFixed
  },
  water:{
    id:'dispersive_packet',name:['Vận tốc nhóm của sóng nước','Group velocity of water waves'],
    prompt:['Đổ nước vào máng, đặt hai đầu dò và phát bó sóng. Hai đầu dò chốt thời điểm tâm bao đi qua; bộ đếm đo chu kì của sóng mang.','Fill the flume, place the two gates, and launch a packet. The gates time the envelope centre and the counter measures the carrier period.'],
    task:['Giữ bước sóng trung tâm, đo ở nước nông và nước sâu rồi so sánh vận tốc nhóm với vận tốc pha. Dời đầu dò và lặp phép đo.','Keep the centre wavelength fixed and compare group and phase speeds in shallow and deep water. Reposition the gates and repeat.'],
    limitations:['Sóng trọng lực tuyến tính, bó hẹp phổ, bỏ qua sức căng bề mặt. Đồng hồ chia 0,0001 s. Hình đổi thang thời gian và biên độ để dễ quan sát.','Linear gravity waves, a narrow-band packet, and negligible surface tension. Timing resolves 0.0001 s. Time and amplitude are scaled for visibility.'],
    columns:[col('depthM','Độ sâu nước','Water depth','m'),col('groupMps','Vận tốc nhóm','Group velocity','m/s'),col('phaseMps','Vận tốc pha','Phase velocity','m/s'),
      col('speedRatio','Vận tốc nhóm / pha','Group / phase speed'),col('wavelengthM','Bước sóng trung tâm','Centre wavelength','m'),
      col('gateGapM','Khoảng cách hai đầu dò','Gate separation','m'),col('arrivalAS','Tâm bao qua A','Envelope at A','s'),
      col('arrivalBS','Tâm bao qua B','Envelope at B','s'),col('carrierPeriodS','Chu kì sóng mang','Carrier period','s')],
    controls:[['water','Đổ nước','Fill flume','water'],['gateA','Gắn A','Fit A','gateA'],['gateB','Gắn B','Fit B','gateB'],
      ['launch','Phát bó sóng','Launch packet'],['read','Đọc đồng hồ','Read timers'],['stop','Dừng','Stop']],
    fields:[field('gateA20','Vị trí A (m)','Gate A position (m)',.2,2.8,.05,20),field('gateB20','Vị trí B (m)','Gate B position (m)',.2,2.8,.05,20),
      field('depth50','Độ sâu (m)','Water depth (m)',.02,2,.02,50),field('wavelength10','Bước sóng (m)','Wavelength (m)',.1,5,.1,10)],
    disabled:(s,k)=>k==='depth50'&&!s.water||k==='gateA20'&&!s.gateA||k==='gateB20'&&!s.gateB,
    issue:waterIssue,validate:validWater,apply:applyWater,measure:measureWater,initial:initialWater
  },
  line:{
    id:'transmission_reflection',name:['Phản xạ điện áp trên đường truyền có tải','Voltage reflection on a loaded transmission line'],
    prompt:['Cắm điện trở tải, gắn bộ ghép định hướng và đầu dò tải. Phát xung rồi đọc riêng điện áp tới, phản xạ và điện áp tại tải.','Plug in the resistor, fit the directional coupler and load probe, then launch a pulse. Read the incident, reflected and load voltages separately.'],
    task:['So sánh tải nhỏ hơn, bằng và lớn hơn trở kháng đặc trưng. Dời bộ ghép và quan sát độ trễ đổi, trong khi hệ số phản xạ giữ nguyên.','Compare loads below, equal to and above the characteristic impedance. Move the coupler and see the delay change while the reflection coefficient stays the same.'],
    limitations:['Cáp 4 m không hao phí, tốc độ truyền 2×10⁸ m/s, tải thuần trở và nguồn phối hợp. Hình làm chậm xung.','A lossless 4 m line with speed 2×10⁸ m/s, a resistive load and a matched source. The view slows down the pulse.'],
    columns:[col('loadOhm','Điện trở tải','Load resistance','Ω'),col('reflection','Hệ số phản xạ','Reflection coefficient'),col('impedanceOhm','Trở kháng cáp','Line impedance','Ω'),
      col('incidentV','Điện áp tới','Incident voltage','V'),col('reflectedV','Điện áp phản xạ','Reflected voltage','V'),col('loadV','Điện áp tại tải','Load voltage','V'),
      col('powerFraction','Tỉ phần công suất nhận','Power fraction delivered'),col('couplerM','Vị trí bộ ghép','Coupler position','m'),col('returnDelayNs','Độ trễ xung phản xạ','Reflected pulse delay','ns')],
    controls:[['load','Cắm tải','Plug load','load'],['probe','Gắn bộ ghép','Fit coupler','probe'],['loadProbe','Gắn đầu dò tải','Fit load probe','loadProbe'],
      ['launch','Phát xung','Launch pulse'],['read','Đọc điện áp','Read voltages'],['stop','Dừng','Stop']],
    fields:[field('loadOhm','Điện trở tải (Ω)','Load resistance (Ω)',10,200,5),field('impedanceOhm','Trở kháng cáp (Ω)','Line impedance (Ω)',25,100,5),
      field('amplitudeHalf','Biên độ tới (V)','Incident amplitude (V)',1,10,.5,2),field('coupler10','Vị trí bộ ghép (m)','Coupler position (m)',0,4,.1,10)],
    disabled:(s,k)=>k==='loadOhm'&&!s.load||k==='coupler10'&&!s.probe,
    issue:lineIssue,validate:validLine,apply:applyLine,measure:measureLine,initial:initialLine
  }
};

function diagram(ctx,w,h,kind,s,fraction) {
  ctx.fillStyle='#172d3c';ctx.fillRect(0,0,w,h);
  const axis=h*.52,xAt=(position,range)=>40+position/range*(w-80);
  function stroke(color,getPoint){
    ctx.beginPath();
    for(let i=0;i<=160;i++) {
      const [x,y]=getPoint(i/160);
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
  }
  function marker(position,range,color) {
    ctx.fillStyle=color;ctx.fillRect(xAt(position,range)-3,axis-46,6,92);
  }
  if(kind==='fixed') {
    const geometry=fixedTiming(s);
    stroke('#eab764',p=>[xAt(geometry.lengthM*p,4.5),axis-27*fixedWaveAt(s,geometry.lengthM*(1-p),fraction,geometry)]);
    if(s.fixed) marker(geometry.lengthM,4.5,'#a1cdd4');
    if(s.probe) marker(geometry.lengthM-s.distance20/20,4.5,'#74dfbe');
  } else if(kind==='water') {
    const times=waterTimes(s);
    stroke('#7bcfff',p=>[xAt(3*p,3),axis-44*packetAt(s,3*p,fraction,times).wave]);
    if(s.gateA) marker(s.gateA20/20,3,'#e9ab68');
    if(s.gateB) marker(s.gateB20/20,3,'#a3eed8');
  } else {
    const timing=lineTimes(s), signal=lineSignal(s), voltage=s.amplitudeHalf/2;
    if(s.stage==='ready') {
      const shape=(t,centre)=>Math.exp(-.5*((t-centre)/1.45)**2);
      stroke('#f8ad69',p=>[xAt(p,1),axis-40*shape(p*43,timing.forwardNs)]);
      stroke('#95d5ff',p=>[xAt(p,1),axis-40*signal.reflection*shape(p*43,timing.returnNs)]);
    } else stroke('#f8ad69',p=>[xAt(p,1),axis-58*pulseAt(s,4*p,fraction,timing,signal)/voltage]);
    if(s.stage!=='ready'&&s.probe) marker(s.coupler10/10,4,'#8ad8d3');
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)},kind) {
  const def=groups[kind], loop=host.ownerDocument.defaultView;
  const abort=new AbortController(),options={signal:abort.signal};
  const buttons=def.controls.map(([key,vi,en])=>`<button type="button" data-prop-action="${key}">${t([vi,en])}</button>`).join('');
  const fields=def.fields.map(([key,label,min,max,step])=>`<label>${t(label)} <input type="number" data-prop-setting="${key}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`).join('');
  host.innerHTML=`<div class="propagation-bench"><div class="propagation-stage"><canvas width="690" height="275" aria-hidden="true"></canvas></div>
    <div class="propagation-controls">${buttons}</div><div class="propagation-controls">${fields}</div>
    <label>${t(['Tiến độ thu tín hiệu','Acquisition progress'])} <progress max="1" value="0" data-prop-progress></progress></label>
    <p role="status" data-prop-status></p></div>`;
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=host.querySelector('[data-prop-status]'),progress=host.querySelector('[data-prop-progress]');
  const controls=[...host.querySelectorAll('[data-prop-action]')], inputs=[...host.querySelectorAll('[data-prop-setting]')];
  const scales=Object.fromEntries(def.fields.map(([k,,,,,scale])=>[k,scale]));
  const flags=Object.fromEntries(def.controls.map(([k,,,flag])=>[k,flag]));
  let frame=0,elapsed=0,last,running=false;
  const fraction=()=>Math.min(1,elapsed/launchSeconds);
  function render() {
    if(ctx) diagram(ctx,canvas.width,canvas.height,kind,getState(),fraction());
    progress.value=fraction();
  }
  function tick(time){
    frame=0;
    if(getState().stage!=='running')return;
    if(last!==undefined&&!host.ownerDocument.hidden) elapsed=Math.min(launchSeconds,elapsed+Math.max(0,time-last)/1000);
    last=time;render();
    if(elapsed>=launchSeconds)dispatch({type:'arrive',value:launchSeconds});
    else frame=labTime.requestAnimationFrame(tick);
  }
  function paint(){
    const s=getState(),active=s.stage==='running';
    if(active!==running){
      labTime.cancelAnimationFrame(frame);last=undefined;running=active;
      if(active){elapsed=0;frame=labTime.requestAnimationFrame(tick);}
    }
    if(!active)elapsed=s.stage==='ready'?launchSeconds:0;
    const copyText=t(active?copy.moving:def.issue(s)||(s.stage==='setup'?copy.launch:s.read?copy.read:copy.ready));
    if(status.textContent!==copyText)status.textContent=copyText;
    for(const button of controls){
      const action=button.dataset.propAction;
      button.disabled=action==='stop'?!active:active;
      if(flags[action])button.setAttribute('aria-pressed',String(s[flags[action]]));
    }
    for(const input of inputs){
      const key=input.dataset.propSetting;
      input.value=String(s[key]/scales[key]);
      input.disabled=active||def.disabled(s,key);
    }
    render();
  }
  host.addEventListener('click',e=>{
    const type=e.target.closest('[data-prop-action]')?.dataset.propAction;
    if(type)dispatch({type});
  },options);
  host.addEventListener('change',e=>{
    const type=e.target.dataset.propSetting;
    if(type&&(!Number.isFinite(e.target.valueAsNumber)||!dispatch({type,value:Math.round(e.target.valueAsNumber*scales[type])})))paint();
  },options);
  host.ownerDocument.addEventListener('visibilitychange',()=>{last=undefined;},options);
  paint();
  return {paint,launchFraction:fraction,destroy(){abort.abort();labTime.cancelAnimationFrame(frame);}};
}

function practice(kind) {
  const def=groups[kind];
  return {id:def.id,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limitations,columns:def.columns,
    initial:def.initial,validate:def.validate,apply:def.apply,measure:def.measure,mount:(host,api)=>mount(host,api,kind),
    validateReading(s,row){
      const expected=def.measure(s);
      return !!expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
    }};
}

export const reflection_wavePractice=practice('fixed');
export const dispersive_packetPractice=practice('water');
export const transmission_reflectionPractice=practice('line');
