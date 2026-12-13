import {evaluate} from '../models.js?v=74';

const rad=Math.PI/180;
const phases=['setup','running','ready'];
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const within=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const rounded=(v,digits=7)=>Math.abs(v)<1e-10?0:Number(v.toPrecision(digits));
const fieldsMatch=(s,keys,flags)=>plain(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&flags.every(key=>typeof s[key]==='boolean');
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const num=(key,vi,en,min,max,step=1,scale=1)=>({key,label:[vi,en],min,max,step,scale});
const words={
  initial:['Lắp dụng cụ và phát tín hiệu để bắt đầu.','Fit the equipment and launch the signal.'],
  invalid:['Thiết lập vượt tầm dụng cụ hoặc chưa lắp thiết bị.','That setting is out of range or the instrument is absent.'],
  scan:['Đang thu tín hiệu. Chờ kết quả hoặc dừng lượt đo.','Acquisition is running. Wait for the result or stop the run.'],
  standing:['Lắp hai nguồn và đầu dò trên dây.','Fit both drivers and the string probe.'],
  packet:['Lắp hai bộ phát và đầu dò đường bao.','Fit both generators and the envelope detector.'],
  mach:['Lắp nguồn chạy và đầu dò góc.','Fit the moving source and the angular receiver.'],
  align:['Dịch đầu dò góc đến mép nón Mach.','Move the receiver to the Mach cone edge.'],
  ready:['Đã có tín hiệu. Hãy đọc dụng cụ.','Signal is available. Take a reading.'],
  measured:['Có thể ghi số đo vào sổ tay.','Reading available. Record it in the notebook.']
};
export const acquisitionSeconds=1.55;

function restore(s,key,value,relaunch) {
  return {state:s[key]===value?s:{...s,[key]:value,read:false,phase:relaunch?'setup':s.phase}};
}

function stageAction(s,a,issue,readIssue=null) {
  if(s.phase==='running') {
    if(a.type==='stop')return {state:{...s,phase:'setup',read:false}};
    if(a.type==='complete'&&Number.isFinite(a.value)&&a.value>=acquisitionSeconds&&a.value<=acquisitionSeconds+1) {
      return {state:{...s,phase:'ready'}};
    }
    return {message:words.scan};
  }
  if(a.type==='launch')return issue?{message:issue}:{state:{...s,phase:'running',read:false},message:words.scan};
  if(a.type==='read') {
    const error=issue||(s.phase!=='ready'?words.initial:readIssue);
    return error?{message:error}:{state:{...s,read:true},message:words.measured};
  }
  return null;
}

const standingKeys=['left','right','probe','position50','sourcePhase','strobePhase','phase','read'];
const initialStanding=()=>({left:false,right:false,probe:false,position50:25,sourcePhase:0,strobePhase:0,phase:'setup',read:false});
const standingIssue=s=>s.left&&s.right&&s.probe?null:words.standing;

export function standingAt(s,x=s.position50/50,phase=s.strobePhase) {
  return evaluate('standing_phase',{probe:x,phase:s.sourcePhase,t:phase/360});
}

export function standingMotion(s,x,fraction) {
  if(s.phase==='setup') return 0;
  if(s.phase==='ready') return standingAt(s,x).signal;
  const elapsed=2*fraction, phase=2*Math.PI*elapsed, k=Math.PI*x;
  const left=elapsed>=x/2?Math.cos(phase-k):0;
  const right=elapsed>=(2-x)/2?Math.cos(phase+k+s.sourcePhase*rad):0;
  return left+right;
}

function validStanding(s) {
  return fieldsMatch(s,standingKeys,['left','right','probe','read'])&&within(s.position50,0,100)&&within(s.sourcePhase,0,360)&&s.sourcePhase%5===0&&
    within(s.strobePhase,0,360)&&s.strobePhase%5===0&&phases.includes(s.phase)&&
    (s.phase==='setup'||!standingIssue(s))&&(!s.read||s.phase==='ready');
}

function applyStanding(s,a) {
  if(!validStanding(s)||!plain(a))return {message:words.invalid};
  const runtime=stageAction(s,a,standingIssue(s));
  if(runtime)return runtime;
  const {type,value}=a;
  switch(type){
    case 'left':case 'right':case 'probe':return restore(s,type,!s[type],true);
    case 'position50':if(s.probe&&within(value,0,100))return restore(s,type,value,false);break;
    case 'sourcePhase':if(s.right&&within(value,0,360)&&value%5===0)return restore(s,type,value,true);break;
    case 'strobePhase':if(within(value,0,360)&&value%5===0)return restore(s,type,value,false);break;
  }
  return {message:words.invalid};
}

function measureStanding(s) {
  if(!validStanding(s)||!s.read)return null;
  const x=s.position50/50;
  const inPhase=standingAt(s,x,0).signal, quadrature=standingAt(s,x,90).signal;
  return {positionM:x,amplitudeCm:rounded(Math.hypot(inPhase,quadrature)),instantCm:rounded(standingAt(s).signal),
    oppositeSourceDeg:s.sourcePhase,strobeDeg:s.strobePhase,quadrature0Cm:rounded(inPhase),quadrature90Cm:rounded(quadrature)};
}

const packetKeys=['first','second','probe','position10','separation10','strobe10','phase','read'];
const initialPacket=()=>({first:false,second:false,probe:false,position10:0,separation10:5,strobe10:34,phase:'setup',read:false});
const packetIssue=s=>s.first&&s.second&&s.probe?null:words.packet;
export const referenceM=-3.4;

export function packetSignal(s,x=s.position10/10,elapsed=s.strobe10/10) {
  return evaluate('wave_packet',{probe:x,difference:s.separation10/10,t:elapsed+referenceM});
}

function validPacket(s) {
  return fieldsMatch(s,packetKeys,['first','second','probe','read'])&&within(s.position10,-30,30)&&within(s.separation10,2,20)&&
    within(s.strobe10,0,68)&&phases.includes(s.phase)&&(s.phase==='setup'||!packetIssue(s))&&(!s.read||s.phase==='ready');
}

function applyPacket(s,a) {
  if(!validPacket(s)||!plain(a))return {message:words.invalid};
  const runtime=stageAction(s,a,packetIssue(s));
  if(runtime)return runtime;
  const {type,value}=a;
  switch(type){
    case 'first':case 'second':case 'probe':return restore(s,type,!s[type],true);
    case 'position10':if(s.probe&&within(value,-30,30))return restore(s,type,value,true);break;
    case 'separation10':if(s.second&&within(value,2,20))return restore(s,type,value,true);break;
    case 'strobe10':if(within(value,0,68))return restore(s,type,value,false);break;
  }
  return {message:words.invalid};
}

function measurePacket(s) {
  if(!validPacket(s)||!s.read)return null;
  const x=s.position10/10;
  const sample=packetSignal(s);
  const distance=x-referenceM;
  const arrival=Math.round(distance/sample.group*1000)/1000;
  return {positionM:x,envelope:rounded(sample.envelope),instant:rounded(sample.signal),timeS:s.strobe10/10,
    groupMps:rounded(distance/arrival),arrivalS:arrival,deltaKRadm:s.separation10/10};
}

const machKeys=['source','receiver','mach10','soundMps','bearing10','phase','read'];
const initialMach=()=>({source:false,receiver:false,mach10:15,soundMps:343,bearing10:650,phase:'setup',read:false});
const machIssue=s=>s.source&&s.receiver?null:words.mach;

export function machValues(s) {
  return evaluate('mach_cone',{mach:s.mach10/10,soundSpeed:s.soundMps});
}

export function edgeReached(s) {
  return Math.abs(s.bearing10/10-machValues(s).angle)<=.55+1e-9;
}

function validMach(s) {
  return fieldsMatch(s,machKeys,['source','receiver','read'])&&within(s.mach10,11,30)&&within(s.soundMps,300,360)&&
    within(s.bearing10,0,900)&&phases.includes(s.phase)&&(s.phase==='setup'||!machIssue(s))&&
    (!s.read||s.phase==='ready'&&edgeReached(s));
}

function applyMach(s,a) {
  if(!validMach(s)||!plain(a))return {message:words.invalid};
  const runtime=stageAction(s,a,machIssue(s),a.type==='read'&&!edgeReached(s)?words.align:null);
  if(runtime)return runtime;
  const {type,value}=a;
  switch(type){
    case 'source':case 'receiver':return restore(s,type,!s[type],true);
    case 'mach10':if(s.source&&within(value,11,30))return restore(s,type,value,true);break;
    case 'soundMps':if(within(value,300,360))return restore(s,type,value,true);break;
    case 'bearing10':if(s.receiver&&within(value,0,900))return restore(s,type,value,false);break;
  }
  return {message:words.invalid};
}

function measureMach(s) {
  if(!validMach(s)||!s.read)return null;
  const bearing=s.bearing10/10;
  const sine=Math.sin(bearing*rad);
  return {mach:s.mach10/10,halfAngleDeg:bearing,soundMps:s.soundMps,sourceMps:rounded(machValues(s).speed),
    inferredMps:rounded(s.soundMps/sine),sinAngle:rounded(sine)};
}

const definitions={
  standing:{
    id:'standing_phase',name:['Tổng hai sóng ngược chiều','Superposition of counter-propagating waves'],
    prompt:['Lắp hai nguồn ở hai đầu dây và đầu dò. Đặt độ lệch pha, phát hai sóng rồi dịch đầu dò để tìm nút và bụng.','Fit both end drivers and the probe. Set the relative phase, launch both waves, and move the probe to find nodes and antinodes.'],
    task:['Đo tại cùng một vị trí trước và sau khi đổi lệch pha từ 0° sang 180°. Tìm các nút mới rồi đổi pha ảnh chụp để so sánh li độ.','Measure at the same position before and after shifting the source phase from 0° to 180°. Find the new nodes, then vary snapshot phase to compare displacement.'],
    limits:['Mỗi nguồn phát sóng 1 Hz với bước sóng 2 m và biên độ 1 cm. Biên độ được lấy từ hai li độ cách pha 90°. Ray chia 2 cm.','Each source produces a 1 Hz wave of wavelength 2 m and amplitude 1 cm. Amplitude is calculated from two displacements a quarter-cycle apart. The rail reads to 2 cm.'],
    actions:[['left','Lắp nguồn trái','Fit left driver','left'],['right','Lắp nguồn phải','Fit right driver','right'],['probe','Lắp đầu dò','Fit probe','probe'],
      ['launch','Phát hai sóng','Launch both'],['read','Đọc phép đo','Read probe'],['stop','Dừng','Stop']],
    fields:[num('position50','Vị trí đầu dò (m)','Probe position (m)',0,2,.02,50),num('sourcePhase','Lệch pha hai nguồn (°)','Relative source phase (°)',0,360,5),
      num('strobePhase','Pha ảnh chụp (°)','Snapshot phase (°)',0,360,5)],
    disabled:(s,k)=>k==='position50'&&!s.probe||k==='sourcePhase'&&!s.right,
    columns:[col('positionM','Vị trí đầu dò','Probe position','m'),col('amplitudeCm','Biên độ đo được','Measured amplitude','cm'),col('instantCm','Li độ ảnh chụp','Snapshot displacement','cm'),
      col('oppositeSourceDeg','Lệch pha hai nguồn','Relative source phase','°'),col('strobeDeg','Pha ảnh chụp','Snapshot phase','°'),
      col('quadrature0Cm','Li độ ở pha 0°','Displacement at 0°','cm'),col('quadrature90Cm','Li độ ở pha 90°','Displacement at 90°','cm')],
    issue:standingIssue,initial:initialStanding,validate:validStanding,apply:applyStanding,measure:measureStanding
  },
  packet:{
    id:'wave_packet',name:['Chồng chất và bó sóng','Wave superposition and packets'],
    prompt:['Lắp hai bộ phát và đầu dò, chỉnh độ chênh số sóng rồi phát bó sóng. Dịch đầu dò và đọc thời gian tâm bao đi qua cũng như biên độ tại pha chụp.','Fit both generators and the detector, set the wave-number difference, and launch the packet. Move the detector to time the envelope centre and read the amplitude at a chosen snapshot.'],
    task:['So sánh độ rộng của đường bao khi đổi độ chênh số sóng. Dời đầu dò, phát lại và đối chiếu tốc độ từ thời gian truyền.','Compare envelope widths for different wave-number differences. Move the detector, relaunch, and compare speeds inferred from travel time.'],
    limits:['Hai thành phần truyền với cùng tốc độ 1 m/s. Mốc bấm giờ ở −3,4 m. Đầu dò ghi lần tâm bao chính đi qua và có thể chụp ở thời điểm riêng.','Both components travel at 1 m/s. The trigger reference is at −3.4 m. The probe times the central envelope maximum and can capture a separately selected instant.'],
    actions:[['first','Lắp bộ phát A','Fit generator A','first'],['second','Lắp bộ phát B','Fit generator B','second'],['probe','Gắn đầu dò bao','Fit envelope probe','probe'],
      ['launch','Phát bó sóng','Launch packet'],['read','Đọc đầu dò','Read probe'],['stop','Dừng','Stop']],
    fields:[num('position10','Vị trí đầu dò (m)','Detector position (m)',-3,3,.1,10),num('separation10','Chênh số sóng (rad/m)','Wave-number difference (rad/m)',.2,2,.1,10),
      num('strobe10','Thời điểm chụp (s)','Snapshot time (s)',0,6.8,.1,10)],
    disabled:(s,k)=>k==='position10'&&!s.probe||k==='separation10'&&!s.second,
    columns:[col('positionM','Vị trí đầu dò','Detector position','m'),col('envelope','Biên độ bao tại ảnh chụp','Envelope at snapshot'),col('instant','Li độ tức thời','Instantaneous displacement'),
      col('timeS','Thời điểm chụp','Snapshot time','s'),col('groupMps','Vận tốc nhóm từ đồng hồ','Timed group speed','m/s'),
      col('arrivalS','Tâm bao đến đầu dò','Envelope arrival','s'),col('deltaKRadm','Chênh số sóng','Wave-number difference','rad/m')],
    issue:packetIssue,initial:initialPacket,validate:validPacket,apply:applyPacket,measure:measurePacket
  },
  mach:{
    id:'mach_cone',name:['Nón Mach của nguồn siêu thanh','Mach cone of a supersonic source'],
    prompt:['Lắp nguồn chuyển động và đầu dò góc, rồi cho nguồn chạy. Xoay cần dò ở phía sau nguồn đến mép nón và đọc nửa góc mở.','Fit the moving source and angular receiver, and run the source. Sweep the arm behind the source until it meets the cone edge and read its half-angle.'],
    task:['Tìm nửa góc nón ở ba tốc độ. Giữ số Mach rồi đổi tốc độ âm để so sánh góc và vận tốc nguồn suy ra.','Measure the cone half-angle at three speeds. Keep the Mach number fixed while changing sound speed and compare the angle and inferred source speed.'],
    limits:['Nguồn điểm chạy đều trong môi trường đồng nhất. Đầu dò chia 0,1° và bắt mép nón trong sai lệch 0,55°. Hình thể hiện mặt sóng và hình học.','A point source travels at constant speed in a uniform medium. The cursor reads to 0.1° and detects the edge within 0.55°. The view represents wavefront geometry.'],
    actions:[['source','Lắp nguồn chạy','Fit moving source','source'],['receiver','Lắp cần dò','Fit receiver','receiver'],['launch','Chạy nguồn','Run source'],
      ['read','Đọc góc','Read angle'],['stop','Dừng','Stop']],
    fields:[num('mach10','Số Mach','Mach number',1.1,3,.1,10),num('soundMps','Tốc độ âm (m/s)','Sound speed (m/s)',300,360),
      num('bearing10','Góc cần dò (°)','Receiver angle (°)',0,90,.1,10)],
    disabled:(s,k)=>k==='mach10'&&!s.source||k==='bearing10'&&!s.receiver,
    columns:[col('mach','Số Mach đặt','Set Mach number'),col('halfAngleDeg','Nửa góc nón đo được','Measured cone half-angle','°'),col('soundMps','Tốc độ âm','Sound speed','m/s'),
      col('sourceMps','Tốc độ nguồn đặt','Set source speed','m/s'),col('inferredMps','Tốc độ suy từ góc','Speed inferred from angle','m/s'),col('sinAngle','Sin của góc đo','Sine of measured angle')],
    issue:machIssue,readIssue:s=>edgeReached(s)?null:words.align,initial:initialMach,validate:validMach,apply:applyMach,measure:measureMach
  }
};

function diagram(ctx,w,h,kind,s,fraction) {
  ctx.fillStyle='#162b3a';ctx.fillRect(0,0,w,h);
  const y=h*.54,x=p=>42+(w-84)*p;
  function stroke(color,points){
    ctx.beginPath();
    points.forEach(([xx,yy],i)=>i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy));
    ctx.strokeStyle=color;ctx.lineWidth=2.4;ctx.stroke();
  }
  const points=Array.from({length:181},(_,i)=>i/180);
  stroke('#537482',[[x(0),y],[x(1),y]]);
  if(kind==='standing') {
    for(const [on,p] of [[s.left,0],[s.right,1]]) {
      if(on){ctx.fillStyle='#e8a45b';ctx.fillRect(x(p)-12,y-18,24,36);}
    }
    stroke('#f5c275',points.map(p=>[x(p),y-35*standingMotion(s,p*2,fraction)]));
    if(s.probe)stroke('#74d7c7',[[x(s.position50/100),y-80],[x(s.position50/100),y+58]]);
  } else if(kind==='packet') {
    const elapsed=s.phase==='running'?6.8*fraction:s.strobe10/10;
    if(s.phase!=='setup') {
      const samples=points.map(p=>[x(p),packetSignal(s,p*6-3,elapsed)]);
      stroke('#f3c678',samples.map(([xx,v])=>[xx,y-30*v.signal]));
      stroke('#8de8cf',samples.map(([xx,v])=>[xx,y-32*v.envelope]));
      stroke('#8de8cf',samples.map(([xx,v])=>[xx,y+32*v.envelope]));
    }
    if(s.probe)stroke('#74d7c7',[[x((s.position10/10+3)/6),y-81],[x((s.position10/10+3)/6),y+71]]);
  } else {
    const tip=x(s.phase==='running'?.15+.65*fraction:.80);
    const angle=machValues(s).angle*rad,bearing=s.bearing10/10*rad;
    if(s.phase!=='setup') {
      const r=164;
      for(const sign of [-1,1])stroke('#72d8e5',[[tip,y],[tip-r*Math.cos(angle),y+sign*r*Math.sin(angle)]]);
      for(let i=1;i<=7;i++) {
        const travelled=22*i*(s.phase==='running'?fraction:1);
        ctx.beginPath();ctx.arc(tip-travelled,y,travelled*10/s.mach10,0,Math.PI*2);ctx.strokeStyle='#466c83';ctx.stroke();
      }
    }
    if(s.source){ctx.fillStyle='#e8a45b';ctx.fillRect(tip-9,y-6,18,12);}
    if(s.receiver)stroke(edgeReached(s)?'#9ee9c5':'#e7be77',[[tip,y],[tip-112*Math.cos(bearing),y-112*Math.sin(bearing)]]);
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)},kind) {
  const def=definitions[kind], win=host.ownerDocument.defaultView;
  const abort=new AbortController(),options={signal:abort.signal};
  const controls=def.actions.map(([key,vi,en])=>`<button type="button" data-wave-phenomenon-action="${key}">${t([vi,en])}</button>`).join('');
  const fields=def.fields.map(({key,label,min,max,step})=>`<label>${t(label)} <input type="number" data-wave-phenomenon-field="${key}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`).join('');
  host.innerHTML=`<div class="wave-phenomena-bench"><div class="wave-phenomena-stage"><canvas width="690" height="290" aria-hidden="true"></canvas></div>
    <div class="wave-phenomena-tools">${controls}</div><div class="wave-phenomena-tools">${fields}</div>
    <label>${t(['Tiến độ thu tín hiệu','Acquisition progress'])} <progress max="1" value="0" data-wave-phenomenon-progress></progress></label>
    <p role="status" data-wave-phenomenon-status></p></div>`;
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=host.querySelector('[data-wave-phenomenon-status]'),progress=host.querySelector('[data-wave-phenomenon-progress]');
  const buttons=[...host.querySelectorAll('[data-wave-phenomenon-action]')],inputs=[...host.querySelectorAll('[data-wave-phenomenon-field]')];
  const flags=Object.fromEntries(def.actions.map(([key,,,flag])=>[key,flag]));
  const scales=Object.fromEntries(def.fields.map(({key,scale})=>[key,scale]));
  let frame=0,elapsed=0,last,active=false;
  const fraction=()=>Math.min(1,elapsed/acquisitionSeconds);
  function draw() {
    if(ctx)diagram(ctx,canvas.width,canvas.height,kind,getState(),fraction());
    progress.value=fraction();
  }
  function tick(time) {
    frame=0;
    if(getState().phase!=='running')return;
    if(last!==undefined&&!host.ownerDocument.hidden)elapsed=Math.min(acquisitionSeconds,elapsed+Math.max(0,time-last)/1000);
    last=time;
    draw();
    if(elapsed===acquisitionSeconds)dispatch({type:'complete',value:acquisitionSeconds});
    else frame=labTime.requestAnimationFrame(tick);
  }
  function paint() {
    const s=getState(),running=s.phase==='running';
    if(running!==active) {
      active=running;labTime.cancelAnimationFrame(frame);last=undefined;
      if(active){elapsed=0;frame=labTime.requestAnimationFrame(tick);}
    }
    if(!running)elapsed=s.phase==='ready'?acquisitionSeconds:0;
    const copy=t(running?words.scan:def.issue(s)||(s.phase==='setup'?words.initial:def.readIssue?.(s)||(s.read?words.measured:words.ready)));
    if(status.textContent!==copy)status.textContent=copy;
    for(const control of buttons) {
      const k=control.dataset.wavePhenomenonAction;
      control.disabled=k==='stop'?!running:running;
      if(flags[k])control.setAttribute('aria-pressed',String(s[flags[k]]));
    }
    for(const input of inputs) {
      const key=input.dataset.wavePhenomenonField;
      input.value=String(s[key]/scales[key]);
      input.disabled=running||def.disabled(s,key);
    }
    draw();
  }
  host.addEventListener('click',event=>{
    const type=event.target.closest('[data-wave-phenomenon-action]')?.dataset.wavePhenomenonAction;
    if(type)dispatch({type});
  },options);
  host.addEventListener('change',event=>{
    const key=event.target.dataset.wavePhenomenonField;
    if(key&&(!Number.isFinite(event.target.valueAsNumber)||!dispatch({type:key,value:Math.round(event.target.valueAsNumber*scales[key])})))paint();
  },options);
  host.ownerDocument.addEventListener('visibilitychange',()=>{last=undefined;},options);
  paint();
  return {paint,fraction,destroy(){abort.abort();labTime.cancelAnimationFrame(frame);}};
}

function practice(kind) {
  const d=definitions[kind];
  return {id:d.id,name:d.name,prompt:d.prompt,task:d.task,limitations:d.limits,columns:d.columns,
    initial:d.initial,validate:d.validate,apply:d.apply,measure:d.measure,mount:(host,api)=>mount(host,api,kind),
    validateReading(s,row){
      const expected=d.measure(s);
      return !!expected&&plain(row)&&Object.keys(row).length===d.columns.length&&d.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
    }};
}

export const standing_phasePractice=practice('standing');
export const wave_packetPractice=practice('packet');
export const mach_conePractice=practice('mach');
