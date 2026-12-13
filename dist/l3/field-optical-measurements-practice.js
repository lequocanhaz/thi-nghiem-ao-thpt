import {evaluate} from '../models.js?v=74';

const radians=Math.PI/180;
const speedOfLight=299792458;
export const scanDurationS=1.25;
const modes=['idle','running','done'];
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const significant=(n,digits=8)=>Math.abs(n)<1e-10?0:Number(n.toPrecision(digits));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const unchanged=(s,patch)=>Object.keys(patch).every(key=>s[key]===patch[key]);
const assign=(s,patch)=>({state:unchanged(s,patch)?s:{...s,...patch}});
const shape=(s,keys,flags)=>plain(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&flags.every(key=>typeof s[key]==='boolean');

const copy={
  invalid:['Thao tác nằm ngoài tầm dụng cụ.','This action is outside the instrument range.'],
  on:['Bật nguồn trước khi đo.','Switch on the source before measuring.'],
  aligned:['Dụng cụ đã sẵn sàng. Hãy đọc số chỉ.','The equipment is ready. Take a reading.'],
  saved:['Đã đọc số chỉ. Có thể ghi vào sổ tay.','Reading available. Record it in the notebook.'],
  fittingFilm:['Lắp kính phân tích và mẫu vào bàn.','Fit the analyser and specimen to the bench.'],
  cross:['Xoay kính phân tích đến dấu chéo 90°.','Rotate the analyser to the crossed reference at 90°.'],
  empty:['Tháo mẫu khỏi đường sáng trước khi đặt mốc tối.','Remove the specimen before setting the dark reference.'],
  zero:['Đặt mốc tối khi hai kính phân cực đã chéo nhau.','Set the dark reference with the polarizers crossed.'],
  zeroSaved:['Đã đặt mốc tối. Lắp mẫu vào ngàm.','The dark reference is set. Install the specimen in the jaws.'],
  clamp:['Đóng ngàm trước khi đặt tải và đọc số.','Close the jaws before applying stress or taking a reading.'],
  release:['Nhả ngàm trước khi tháo hoặc thay mẫu.','Release the jaws before removing or changing the specimen.'],
  fields:['Gắn cả đầu dò điện trường và từ trường.','Fit both the electric and magnetic field probes.'],
  aimFields:['Đặt đầu dò E theo trục y và đầu dò B theo trục z.','Align the E probe along y and the B probe along z.'],
  receiver:['Gắn bộ thu vectơ E và B lên bàn.','Fit the crossed E and B receiver.'],
  aimReceiver:['Xoay bộ thu để kênh E theo y và B theo z.','Rotate the receiver to align E with y and B with z.'],
  gate:['Chốt mẫu tức thời tại pha đã chọn.','Capture the instantaneous sample at the selected phase.'],
  integrate:['Quét đủ một chu kì để đọc giá trị trung bình.','Scan one full cycle to obtain the average.'],
  running:['Đang quét một chu kì. Chờ bộ tích phân chốt số.','Scanning one cycle. Wait for the integrator to finish.'],
  stopped:['Đã dừng chu kì lấy mẫu.','The acquisition cycle stopped.']
};

const filmKeys=['analyser','specimen','clamped','lit','zeroed','analyserDeg','thicknessHalfMm','coefficientFifths','stressMPa','read'];
const initialFilm=()=>({analyser:false,specimen:false,clamped:false,lit:false,zeroed:false,analyserDeg:40,thicknessHalfMm:10,
  coefficientFifths:15,stressMPa:0,read:false});

export function filmValues(s) {
  return evaluate('photoelasticity',{stress:s.stressMPa,thickness:s.thicknessHalfMm/2,coefficient:s.coefficientFifths/5});
}

export function filmTransmission(s) {
  if(!s.lit) return 0;
  if(!s.analyser) return 1;
  const retardance=s.specimen?filmValues(s).phase:0;
  return clamp((1+Math.cos(retardance)*Math.cos(2*s.analyserDeg*radians))/2,0,1);
}

function filmIssue(s) {
  return !s.analyser||!s.specimen?copy.fittingFilm:!s.lit?copy.on:s.analyserDeg!==90?copy.cross:
    !s.zeroed?copy.zero:!s.clamped?copy.clamp:null;
}

function validateFilm(s) {
  return shape(s,filmKeys,['analyser','specimen','clamped','lit','zeroed','read'])&&integer(s.analyserDeg,0,180)&&
    integer(s.thicknessHalfMm,2,20)&&integer(s.coefficientFifths,5,30)&&integer(s.stressMPa,0,30)&&
    (!s.zeroed||s.analyser&&s.analyserDeg===90)&&(!s.clamped||s.specimen)&&(!s.stressMPa||s.clamped)&&(!s.read||!filmIssue(s));
}

function applyFilm(s,action) {
  if(!validateFilm(s)||!plain(action)) return {message:copy.invalid};
  const {type,value}=action;
  const change=(key,next)=>s[key]===next?{state:s}:assign(s,{[key]:next,read:false});
  switch(type) {
    case 'analyser': return assign(s,{analyser:!s.analyser,zeroed:false,read:false});
    case 'specimen': return s.clamped?{message:copy.release}:assign(s,{specimen:!s.specimen,read:false});
    case 'clamp': return s.specimen?assign(s,{clamped:!s.clamped,stressMPa:0,read:false}):{message:copy.fittingFilm};
    case 'power': return change('lit',!s.lit);
    case 'zero':
      if(!s.analyser) return {message:copy.fittingFilm};
      if(!s.lit) return {message:copy.on};
      if(s.analyserDeg!==90) return {message:copy.cross};
      if(s.specimen) return {message:copy.empty};
      return {state:{...s,zeroed:true,read:false},message:copy.zeroSaved};
    case 'analyserDeg':
      if(s.analyser&&integer(value,0,180)) return s.analyserDeg===value?{state:s}:assign(s,{analyserDeg:value,zeroed:false,read:false});
      break;
    case 'thicknessHalfMm':
      if(s.clamped) return {message:copy.release};
      if(integer(value,2,20)) return change(type,value);
      break;
    case 'coefficientFifths':
      if(s.clamped) return {message:copy.release};
      if(integer(value,5,30)) return change(type,value);
      break;
    case 'stressMPa':
      if(!s.clamped) return {message:copy.clamp};
      if(integer(value,0,30)) return change(type,value);
      break;
    case 'read': {
      const failure=filmIssue(s);
      return failure?{message:failure}:{state:{...s,read:true},message:copy.saved};
    }
  }
  return {message:copy.invalid};
}

function measureFilm(s) {
  if(!validateFilm(s)||!s.read) return null;
  const {transmission,phase,birefringence}=filmValues(s);
  return {stressMPa:s.stressMPa,transmission:significant(transmission),phaseRad:significant(phase),deltaMicroN:significant(birefringence),
    thicknessMm:s.thicknessHalfMm/2,coefficient:s.coefficientFifths/5};
}

const fieldKeys=['electric','magnetic','electricOnY','magneticOnZ','lit','position20','frequencyMHz','amplitudeVm','read'];
const initialField=()=>({electric:false,magnetic:false,electricOnY:false,magneticOnZ:false,lit:false,position20:10,
  frequencyMHz:300,amplitudeVm:30,read:false});

export function planeSample(s,positionM=s.position20/20) {
  return evaluate('em_plane_wave',{position:positionM,frequency:s.frequencyMHz,amplitude:s.amplitudeVm});
}

function fieldIssue(s) {
  return !s.electric||!s.magnetic?copy.fields:!s.lit?copy.on:!s.electricOnY||!s.magneticOnZ?copy.aimFields:null;
}

function validateField(s) {
  return shape(s,fieldKeys,['electric','magnetic','electricOnY','magneticOnZ','lit','read'])&&integer(s.position20,0,60)&&
    integer(s.frequencyMHz,100,1000)&&s.frequencyMHz%10===0&&integer(s.amplitudeVm,1,100)&&
    (!s.electricOnY||s.electric)&&(!s.magneticOnZ||s.magnetic)&&(!s.read||!fieldIssue(s));
}

function applyField(s,action) {
  if(!validateField(s)||!plain(action)) return {message:copy.invalid};
  const {type,value}=action;
  const patch=updates=>unchanged(s,updates)?{state:s}:assign(s,{...updates,read:false});
  switch(type) {
    case 'electric': return patch({electric:!s.electric,electricOnY:false});
    case 'magnetic': return patch({magnetic:!s.magnetic,magneticOnZ:false});
    case 'electricOnY': return s.electric?patch({electricOnY:!s.electricOnY}):{message:copy.fields};
    case 'magneticOnZ': return s.magnetic?patch({magneticOnZ:!s.magneticOnZ}):{message:copy.fields};
    case 'power': return patch({lit:!s.lit});
    case 'position20':
      if((s.electric||s.magnetic)&&integer(value,0,60)) return patch({position20:value});
      break;
    case 'frequencyMHz':
      if(integer(value,100,1000)&&value%10===0) return patch({frequencyMHz:value});
      break;
    case 'amplitudeVm':
      if(integer(value,1,100)) return patch({amplitudeVm:value});
      break;
    case 'read': {
      const failure=fieldIssue(s);
      return failure?{message:failure}:{state:{...s,read:true},message:copy.saved};
    }
  }
  return {message:copy.invalid};
}

function measureField(s) {
  if(!validateField(s)||!s.read) return null;
  const {electric,magnetic,wavelength}=planeSample(s);
  return {positionM:s.position20/20,electricVm:significant(electric),magneticNt:significant(magnetic),
    frequencyMHz:s.frequencyMHz,amplitudeVm:s.amplitudeVm,wavelengthM:significant(wavelength)};
}

const energyKeys=['receiver','aligned','lit','phaseDeg','amplitudeVm','captured','scan'];
const initialEnergy=()=>({receiver:false,aligned:false,lit:false,phaseDeg:45,amplitudeVm:100,captured:false,scan:'idle'});

export function energySample(s,phase=s.phaseDeg) {
  return evaluate('poynting_energy',{phase,amplitude:s.amplitudeVm});
}

function energyIssue(s) {
  return !s.receiver?copy.receiver:!s.lit?copy.on:!s.aligned?copy.aimReceiver:null;
}

function validateEnergy(s) {
  return shape(s,energyKeys,['receiver','aligned','lit','captured'])&&integer(s.phaseDeg,0,360)&&s.phaseDeg%5===0&&
    integer(s.amplitudeVm,1,1000)&&modes.includes(s.scan)&&(!s.aligned||s.receiver)&&
    (!(s.captured||s.scan!=='idle')||!energyIssue(s));
}

function applyEnergy(s,action) {
  if(!validateEnergy(s)||!plain(action)) return {message:copy.invalid};
  const {type,value}=action;
  if(s.scan==='running') {
    if(type==='stop') return {state:{...s,scan:'idle'},message:copy.stopped};
    if(type==='complete'&&typeof value==='number'&&value>=scanDurationS&&value<=scanDurationS+1) return assign(s,{scan:'done'});
    return {message:copy.running};
  }
  const reset={captured:false,scan:'idle'};
  switch(type) {
    case 'receiver': return assign(s,{receiver:!s.receiver,aligned:false,...reset});
    case 'align': return s.receiver?assign(s,{aligned:!s.aligned,...reset}):{message:copy.receiver};
    case 'power': return assign(s,{lit:!s.lit,...reset});
    case 'amplitudeVm':
      if(integer(value,1,1000)) return s.amplitudeVm===value?{state:s}:assign(s,{amplitudeVm:value,...reset});
      break;
    case 'phaseDeg':
      if(integer(value,0,360)&&value%5===0) return s.phaseDeg===value?{state:s}:assign(s,{phaseDeg:value,captured:false});
      break;
    case 'read': {
      const failure=energyIssue(s);
      return failure?{message:failure}:assign(s,{captured:true});
    }
    case 'scan': {
      const failure=energyIssue(s);
      return failure?{message:failure}:{state:{...s,scan:'running'},message:copy.running};
    }
  }
  return {message:copy.invalid};
}

function measureEnergy(s) {
  if(!validateEnergy(s)||!s.captured||s.scan!=='done') return null;
  // Sample the waveform at sixteen evenly spaced phases of one complete period.
  let sum=0;
  for(let i=0;i<16;i++) sum+=energySample(s,22.5*i).instant;
  const average=sum/16;
  return {phaseDeg:s.phaseDeg,instantWm2:significant(energySample(s).instant),averageWm2:significant(average),
    amplitudeVm:s.amplitudeVm,densityMicroJm3:significant(average/speedOfLight*1e6)};
}

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,min,max,step=1,scale=1)=>({key,copy:[vi,en],min,max,step,scale});
const panel={
  film:{
    id:'photoelasticity',name:['Quang đàn hồi giữa hai kính phân cực chéo','Photoelasticity between crossed polarizers'],
    prompt:['Lắp kính phân tích, xoay đến 90° và đặt mốc tối khi chưa có mẫu. Sau đó lắp mẫu, đóng ngàm và tăng tải.','Fit the analyser, rotate it to 90°, and set the dark reference with no specimen. Then mount the specimen, close the jaws, and apply stress.'],
    task:['Đo từ 0 đến 30 MPa và tìm hai ứng suất cho cường độ gần nhau. Lặp lại với bề dày khác.','Measure between 0 and 30 MPa and find two stresses that give similar transmission. Repeat with another thickness.'],
    limitations:['Ánh sáng 550 nm, mẫu chịu ứng suất đều, trục chính ở 45°. Cường độ chuẩn hóa theo nguồn đã phân cực. Kính chia 1°, tải chia 1 MPa.','550 nm light, uniform stress, and a principal axis at 45°. Transmission is normalized to the polarized input. The rotation scale reads to 1° and the load to 1 MPa.'],
    columns:[col('stressMPa','Chênh ứng suất chính','Principal stress difference','MPa'),col('transmission','Cường độ truyền chuẩn hóa','Normalized transmission'),
      col('phaseRad','Độ trễ pha','Phase lag','rad'),col('deltaMicroN','Chênh chiết suất','Birefringence','10⁻⁶'),
      col('thicknessMm','Bề dày mẫu','Specimen thickness','mm'),col('coefficient','Hệ số quang đàn hồi','Photoelastic coefficient','10⁻¹² Pa⁻¹')],
    actions:[['analyser','Lắp kính phân tích','Fit analyser','analyser'],['specimen','Lắp mẫu','Fit specimen','specimen'],['clamp','Đóng ngàm','Clamp specimen','clamped'],['power','Nguồn sáng','Light source','lit'],['zero','Đặt mốc tối','Set dark reference','zeroed'],['read','Đọc quang kế','Read photometer']],
    fields:[field('analyserDeg','Góc kính phân tích (°)','Analyser angle (°)',0,180),field('thicknessHalfMm','Bề dày mẫu (mm)','Specimen thickness (mm)',1,10,.5,2),
      field('coefficientFifths','Hệ số quang đàn hồi (10⁻¹² Pa⁻¹)','Photoelastic coefficient (10⁻¹² Pa⁻¹)',1,6,.2,5),field('stressMPa','Ứng suất (MPa)','Stress (MPa)',0,30)],
    disabled:(s,key)=>key==='analyserDeg'?!s.analyser:key==='stressMPa'?!s.clamped:s.clamped,
    status:s=>filmIssue(s)||(s.read?copy.saved:copy.aligned), initial:initialFilm,validate:validateFilm,apply:applyFilm,measure:measureFilm
  },
  fields:{
    id:'em_plane_wave',name:['Điện trường và từ trường trong sóng phẳng','Electric and magnetic fields in a plane wave'],
    prompt:['Gắn hai đầu dò rồi chỉnh cuộn thu E theo y và vòng thu B theo z. Kéo giá đầu dò trên ray và đọc dấu hai trường tại mỗi vị trí.','Fit both probes, align the E pickup with y and B pickup with z, then slide the carriage and read both signed fields at each point.'],
    task:['Đo tại gốc và ở những nơi dấu của hai trường đổi. So sánh E/B và giữ nguyên vị trí khi tăng tần số.','Measure at the origin and at locations where both fields reverse. Compare E/B and then increase frequency while keeping the probe position fixed.'],
    limitations:['Ảnh không gian lúc t=0 trong chân không. Trường dọc y và z dùng thang hình học riêng. Ray chia 0,05 m; trường thể hiện bằng vectơ.','Spatial snapshot at t=0 in vacuum. Field directions use separate graphical scales. The carriage reads to 0.05 m; vectors represent the fields.'],
    columns:[col('positionM','Vị trí dọc hướng truyền','Longitudinal position','m'),col('electricVm','Điện trường theo y','Electric field along y','V/m'),
      col('magneticNt','Từ trường theo z','Magnetic field along z','nT'),col('frequencyMHz','Tần số','Frequency','MHz'),
      col('amplitudeVm','Biên độ điện trường','Electric field amplitude','V/m'),col('wavelengthM','Bước sóng','Wavelength','m')],
    actions:[['electric','Gắn đầu dò E','Fit E probe','electric'],['magnetic','Gắn đầu dò B','Fit B probe','magnetic'],['electricOnY','Đặt E theo y','Align E with y','electricOnY'],['magneticOnZ','Đặt B theo z','Align B with z','magneticOnZ'],['power','Nguồn sóng','Wave source','lit'],['read','Chốt E và B','Capture E and B']],
    fields:[field('position20','Vị trí (m)','Position (m)',0,3,.05,20),field('frequencyMHz','Tần số (MHz)','Frequency (MHz)',100,1000,10),field('amplitudeVm','Biên độ (V/m)','Amplitude (V/m)',1,100)],
    disabled:(s,key)=>key==='position20'&&!s.electric&&!s.magnetic,
    status:s=>fieldIssue(s)||(s.read?copy.saved:copy.aligned),initial:initialField,validate:validateField,apply:applyField,measure:measureField
  },
  energy:{
    id:'poynting_energy',name:['Vectơ Poynting và năng lượng sóng','Poynting vector and wave energy'],
    prompt:['Gắn bộ thu, xoay hai kênh đúng trục, rồi bật nguồn. Chốt số tức thời tại một pha và quét đủ một chu kì để lấy trung bình.','Fit the receiver, align both pickups, and switch on the source. Capture an instantaneous phase and scan one full cycle for the mean.'],
    task:['So sánh các pha 0°, 90° và 180°. Lặp lại với biên độ gấp đôi, dùng số đo trung bình để kiểm tra hệ số tăng.','Compare the results at 0°, 90°, and 180°. Repeat at double the source amplitude and compare the cycle averages.'],
    limitations:['Sóng phẳng chạy theo +x trong chân không. Bộ tích phân lấy 16 mẫu đều theo pha. Hoạt ảnh kéo dài một chu kì để dễ theo dõi.','A plane wave travels along +x in vacuum. The integrator takes 16 evenly spaced phase samples. The animation stretches a single period for observation.'],
    columns:[col('phaseDeg','Pha của mẫu tức thời','Instantaneous sample phase','°'),col('instantWm2','Dòng năng lượng tức thời','Instantaneous energy flux','W/m²'),
      col('averageWm2','Cường độ trung bình chu kì','Mean cycle intensity','W/m²'),col('amplitudeVm','Biên độ điện trường','Electric field amplitude','V/m'),
      col('densityMicroJm3','Mật độ năng lượng trung bình','Mean energy density','µJ/m³')],
    actions:[['receiver','Lắp bộ thu','Fit receiver','receiver'],['align','Căn hai kênh','Align both pickups','aligned'],['power','Nguồn sóng','Wave source','lit'],
      ['read','Chốt tức thời','Capture phase','captured'],['scan','Quét một chu kì','Scan one cycle'],['stop','Dừng quét','Stop scan']],
    fields:[field('phaseDeg','Pha đầu dò (°)','Detector phase (°)',0,360,5),field('amplitudeVm','Biên độ (V/m)','Amplitude (V/m)',1,1000)],
    disabled:s=>s.scan==='running',
    status:s=>energyIssue(s)||(s.scan==='running'?copy.running:!s.captured?copy.gate:s.scan!=='done'?copy.integrate:copy.saved),
    initial:initialEnergy,validate:validateEnergy,apply:applyEnergy,measure:measureEnergy
  }
};

function drawStage(ctx,w,h,kind,s,fraction) {
  ctx.fillStyle='#173142';
  ctx.fillRect(0,0,w,h);
  function stroke(points,color,width=2) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke();
  }
  const start=55,end=w-48,mid=h*.52;
  stroke([[start,mid],[end,mid]],'#7899a9');
  if(kind==='film') {
    if(s.lit) {
      stroke([[start,mid],[w*.65,mid]],'#fbd193',5);
      ctx.globalAlpha=filmTransmission(s);
      stroke([[w*.65,mid],[end,mid]],'#fbd193',5);
      ctx.globalAlpha=1;
    }
    for(const [installed,x,color] of [[s.specimen,w*.40,'#75b4ca'],[s.analyser,w*.65,'#96d2bc']]) {
      if(!installed) continue;
      ctx.fillStyle=color;
      ctx.fillRect(x-13,mid-42,26,84);
    }
    return;
  }
  if(kind==='fields') {
    const xAt=m=>start+m/3*(end-start);
    if(s.lit) {
      const wave=planeSample(s).wavelength;
      const trace=Array.from({length:181},(_,i)=>[xAt(i/60),Math.cos(2*Math.PI*(i/60)/wave)]);
      stroke(trace.map(([x,y])=>[x,mid-y*h*.28*s.amplitudeVm/100]),'#f1af62');
      stroke(trace.map(([x,y])=>[x+y*18,mid+y*h*.13*s.amplitudeVm/100]),'#67d7da');
    }
    if(s.electric||s.magnetic) stroke([[xAt(s.position20/20),30],[xAt(s.position20/20),h-28]],'#f3e29e',3);
    return;
  }
  if(s.lit) {
    const phase=s.scan==='running'?fraction*360:s.phaseDeg, x=start+phase/360*(end-start);
    const signal=Array.from({length:73},(_,i)=>[start+i/72*(end-start),mid+h*.30-h*.50*Math.cos(i*5*radians)**2]);
    stroke(signal,'#78efca',3);
    stroke([[x,mid-h*.28],[x,mid+h*.33]],'#ffcf86',2);
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)},kind) {
  const definition=panel[kind];
  const abort=new AbortController(), options={signal:abort.signal};
  const clock=host.ownerDocument.defaultView;
  const inputs=definition.fields.map(({key,copy,min,max,step})=>`<label>${t(copy)} <input type="number" data-fom-setting="${key}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`).join('');
  const buttons=definition.actions.map(([key,vi,en])=>`<button type="button" data-fom-action="${key}">${t([vi,en])}</button>`).join('');
  host.innerHTML=`<div class="field-optical-bench"><div class="field-optical-stage"><canvas width="680" height="280" aria-hidden="true"></canvas></div>
    <div class="field-optical-controls">${buttons}</div><div class="field-optical-controls">${inputs}</div>
    ${kind==='energy'?`<label>${t(['Tiến độ quét','Scan progress'])} <progress max="1" value="0" data-fom-progress></progress></label>`:''}
    <p role="status" data-fom-status></p></div>`;
  const canvas=host.querySelector('canvas'), ctx=canvas.getContext('2d');
  const status=host.querySelector('[data-fom-status]'), progress=host.querySelector('[data-fom-progress]');
  const controls=[...host.querySelectorAll('[data-fom-action]')];
  const settings=[...host.querySelectorAll('[data-fom-setting]')];
  const scales=Object.fromEntries(definition.fields.map(({key,scale})=>[key,scale]));
  const flags=Object.fromEntries(definition.actions.map(([key,,,flag])=>[key,flag]));
  let frame=0, elapsed=0, last, scanning=false;
  const fraction=()=>clamp(elapsed/scanDurationS,0,1);
  function render() {
    if(ctx) drawStage(ctx,canvas.width,canvas.height,kind,getState(),fraction());
    if(progress) progress.value=fraction();
  }
  function tick(time) {
    frame=0;
    if(getState().scan!=='running') return;
    if(last!==undefined&&!host.ownerDocument.hidden) elapsed=Math.min(scanDurationS,elapsed+(time-last)/1000);
    last=time;
    render();
    if(elapsed>=scanDurationS) dispatch({type:'complete',value:scanDurationS});
    else frame=labTime.requestAnimationFrame(tick);
  }
  function paint() {
    const s=getState();
    const message=t(definition.status(s));
    if(status.textContent!==message) status.textContent=message;
    for(const c of controls) {
      const key=c.dataset.fomAction;
      if(flags[key]) c.setAttribute('aria-pressed',String(s[flags[key]]));
      if(kind==='energy') c.disabled=key==='stop'?s.scan!=='running':s.scan==='running';
    }
    for(const input of settings) {
      const key=input.dataset.fomSetting;
      input.value=String(s[key]/scales[key]);
      input.disabled=definition.disabled(s,key);
    }
    if(kind==='energy') {
      const active=s.scan==='running';
      if(active!==scanning) {
        labTime.cancelAnimationFrame(frame);
        last=undefined;
        scanning=active;
        if(active) {elapsed=0;frame=labTime.requestAnimationFrame(tick);}
      }
      if(s.scan!=='running') elapsed=s.scan==='done'?scanDurationS:0;
    }
    render();
  }
  host.addEventListener('click',event=>{
    const type=event.target.closest('[data-fom-action]')?.dataset.fomAction;
    if(type) dispatch({type});
  },options);
  host.addEventListener('change',event=>{
    const input=event.target, type=input.dataset.fomSetting;
    if(type&&(!Number.isFinite(input.valueAsNumber)||!dispatch({type,value:Math.round(input.valueAsNumber*scales[type])}))) paint();
  },options);
  host.ownerDocument.addEventListener('visibilitychange',()=>{last=undefined;},options);
  paint();
  return {paint,scanFraction:fraction,destroy(){abort.abort();labTime.cancelAnimationFrame(frame);}};
}

function definePractice(kind) {
  const meta=panel[kind];
  return {id:meta.id,name:meta.name,prompt:meta.prompt,task:meta.task,limitations:meta.limitations,columns:meta.columns,
    initial:meta.initial,validate:meta.validate,apply:meta.apply,measure:meta.measure,
    mount:(host,api)=>mount(host,api,kind),validateReading(s,row){
      const expected=meta.measure(s);
      return !!expected&&plain(row)&&Object.keys(row).length===meta.columns.length&&
        meta.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
    }};
}

export const photoelasticityPractice=definePractice('film');
export const em_plane_wavePractice=definePractice('fields');
export const poynting_energyPractice=definePractice('energy');
