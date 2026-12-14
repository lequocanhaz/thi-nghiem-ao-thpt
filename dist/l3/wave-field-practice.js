import {mountRipple} from './ripple-controls.js?v=137';
import {evaluate,interferenceAt} from '../models.js?v=74';

const words=(vi,en)=>[vi,en];
const field=(vi,en,unit,min,max,initial,scale=1)=>({label:words(vi,en),unit,min,max,initial,scale});
const column=(key,vi,en,unit='')=>({key,label:words(vi,en),unit});
const installed=['driver','part','probe'];
const flags=[...installed,'running','read'];
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const round=value=>Number(value.toFixed(7))||0;
const invalid=words('Điều chỉnh lại trong thang đo của dụng cụ.','Set the value within the range of the instrument.');
const radians=Math.PI/180;
const driveFrequency=.35;
// Coordinates on the water surface, in metres. Both layouts are symmetric
// about x=0. Moving a source changes propagation distance, never its phase.
const sameSide=Object.freeze({ax:-.60,az:0,bx:.60,bz:0});
const opposite=Object.freeze({ax:-2.65,az:1.60,bx:2.65,bz:1.60});
export function sourcePair(s){
  return s.layout===1?opposite:sameSide;
}
function waveSources(s){
  const {ax,bx,az}=sourcePair(s);
  return {speed:.75,f:1.25,separation:bx-ax,a:.5,phase:s.phase,originZ:az};
}
const standingAmplitude=.6,standingSpeed=1.2;

export const waveFieldLabs={
  water_refraction:{
    name:words('Khúc xạ sóng nước nông','Refraction of shallow-water waves'),
    parts:{driver:words('Bản tạo sóng','Wave paddle'),part:words('Đáy bậc','Step insert'),probe:words('Thước đo góc','Angle gauge')},
    fields:{
      angle:field('Góc tới','Incident angle','°',0,700,300,10),
      depth1:field('Độ sâu vùng tới','Incident depth','cm',10,100,40,10),
      depth2:field('Độ sâu vùng truyền','Transmitted depth','cm',10,100,20,10),
    },
    primary:'angle',
    columns:[column('incidenceDeg','Góc tới','Incident angle','°'),column('angle2','Góc truyền','Transmitted angle','°'),
      column('depth1','Độ sâu vùng tới','Incident depth','cm'),column('depth2','Độ sâu vùng truyền','Transmitted depth','cm'),
      column('speed1','Tốc độ vùng tới','Incident speed','m/s'),column('speed2','Tốc độ vùng truyền','Transmitted speed','m/s'),
      column('lambda1','Bước sóng vùng tới','Incident wavelength','m'),column('lambda2','Bước sóng vùng truyền','Transmitted wavelength','m'),
      column('frequency','Tần số bản tạo sóng','Paddle frequency','Hz')],
    prompt:words('Lắp bản tạo sóng, đáy bậc và thước góc rồi xoay góc tới để theo dõi hướng vân sóng.','Fit the paddle, stepped bed and angle gauge, then rotate the incoming wave and follow the crests.'),
    task:words('Giữ góc tới, đổi độ sâu vùng truyền. Tìm lúc vân qua biên và lúc không còn vân truyền.','Hold the incident angle and change the transmitted depth. Find when crests cross the boundary and when they no longer do.'),
    limits:words('Sóng tuyến tính nước nông, Tần số bản tạo sóng 0,35 Hz. Mô hình hướng truyền bỏ qua tổn hao và chỉ vẽ tia phản xạ khi không còn góc truyền thực.','Linear shallow-water waves at 0.35 Hz. The direction model neglects losses and displays reflection when no real transmitted angle exists.'),
  },
  interference:{
    name:words('Giao thoa hai nguồn sóng nước','Interference of two ripple sources'),
    parts:{driver:words('Nguồn A','Source A'),part:words('Nguồn B','Source B'),probe:words('Đầu dò mặt nước','Surface probe')},
    fields:{
      x:field('Tọa độ ngang đầu dò','Probe x','m',-250,250,0,100),
      z:field('Khoảng cách dọc đầu dò','Probe z','m',35,285,120,100),
      phase:field('Độ lệch pha nguồn B','Phase of source B','°',0,360,0),
    },
    primary:'x',
    columns:[column('x','Tọa độ đầu dò x','Probe x','m'),column('amplitude','Biên độ tổng','Resulting amplitude','cm'),
      column('z','Tọa độ đầu dò z','Probe z','m'),column('delta','Hiệu đường đi B − A','Path difference B − A','m'),
      column('phase','Độ lệch pha nguồn B','Phase of source B','°'),column('wavelength','Bước sóng','Wavelength','m'),
      column('layout','Bố trí 0 cùng chiều · 1 đối diện','Layout 0 same side · 1 opposite'),column('separation','Khoảng cách AB','Source separation','m'),
      column('phaseRad','Độ lệch pha nguồn B','Phase of source B','rad')],
    prompt:words('Lắp hai nguồn và đầu dò. Đặt hai nguồn cùng phía hoặc đối diện nhau, bật máy rồi kéo đầu dò để tìm cực đại và cực tiểu.',
      'Fit both sources and the probe. Put the sources on the same side or opposite sides, start the generator and move the probe to find maxima and minima.'),
    task:words('Giữ đầu dò trên đường trung trực (x = 0). Với mỗi cách đặt nguồn, đo biên độ khi B sớm pha hơn A lần lượt 0, π/2 và π rad. So sánh sáu kết quả rồi dịch đầu dò sang bên. Hiệu đường đi thay đổi thế nào?',
      'Keep the probe on the perpendicular bisector (x = 0). In each layout, measure the amplitude with B leading A by 0, π/2 and π rad. Compare all six readings, then move the probe sideways. How does the path difference change?'),
    limits:words('Hai nguồn điểm kết hợp có biên độ 0,5 cm, tần số 1,25 Hz và bước sóng 0,60 m. Đặt đối diện không làm đảo pha. Xét sóng ổn định, bỏ qua suy giảm và phản xạ từ thành bể. Li độ được phóng đại 6 lần trong bể 3D. Trong sổ, 0 là cùng phía, 1 là đối diện.',
      'Both coherent point sources have amplitude 0.5 cm, frequency 1.25 Hz and wavelength 0.60 m. Facing each other does not reverse their phase. Steady waves without attenuation or wall reflections. The 3D tank magnifies vertical displacement by 6. In the notebook, 0 means the same side and 1 means opposite sides.'),
  },
  standing:{
    name:words('Sóng dừng trên dây hai đầu cố định','Standing waves on a fixed-end string'),
    parts:{driver:words('Bộ rung','Vibrator'),part:words('Kẹp đầu dây','End clamp'),probe:words('Đầu dò dây','String probe')},
    fields:{
      probeX:field('Vị trí đầu dò theo % chiều dài','Probe position','%',0,1000,250,10),
      length:field('Chiều dài dây','String length','m',50,200,120,100),
      mode:field('Bậc dao động','Harmonic number','',1,6,1),
    },
    primary:'probeX',
    columns:[column('position','Vị trí đầu dò','Probe position','m'),column('amplitude','Biên độ tại đầu dò','Probe amplitude','cm'),
      column('frequency','Tần số cộng hưởng','Resonant frequency','Hz'),column('wavelength','Bước sóng','Wavelength','m'),
      column('nodes','Số nút kể cả hai đầu','Nodes including endpoints'),column('antinodes','Số bụng','Antinodes'),
      column('length','Chiều dài dây','String length','m'),column('mode','Bậc dao động','Harmonic number')],
    prompt:words('Kẹp dây, đặt đầu dò và chọn bậc. Bật bộ rung rồi trượt đầu dò dọc dây để tìm nút và bụng.','Clamp the string, fit the probe and choose a harmonic. Start the vibrator and scan along the string for nodes and antinodes.'),
    task:words('Tìm một nút và một bụng cùng bậc. Đổi bậc rồi đối chiếu khoảng cách giữa hai nút với nửa bước sóng.','Find a node and an antinode in one harmonic. Change harmonic and compare adjacent-node spacing with half the wavelength.'),
    limits:words('Dây lý tưởng hai đầu là nút, vận tốc truyền 1,20 m/s. Bộ rung chọn đúng tần số cộng hưởng của bậc đã đặt.','Ideal fixed-end string with a 1.20 m/s wave speed. The vibrator selects the resonant frequency of each chosen harmonic.'),
  },
};

function physicalSettings(id,s){
  return Object.fromEntries(Object.entries(waveFieldLabs[id].fields).map(([key,f])=>[key,s[key]/f.scale]));
}

export function waveFieldObservation(id,s){
  const p=physicalSettings(id,s);
  if(id==='water_refraction'){
    const result=evaluate(id,{angle:p.angle,depth1:p.depth1*.01,depth2:p.depth2*.01});
    return {incidenceDeg:p.angle,angle2:result.angle2===null?null:round(result.angle2),depth1:p.depth1,depth2:p.depth2,
      speed1:round(result.speed1),speed2:round(result.speed2),lambda1:round(result.speed1/driveFrequency),
      lambda2:round(result.speed2/driveFrequency),frequency:driveFrequency};
  }
  if(id==='interference'){
    const source=waveSources(s);
    const result=interferenceAt(source,p.x,p.z-source.originZ,0);
    return {x:p.x,amplitude:round(result.amplitude),z:p.z,delta:round(result.delta),phase:p.phase,wavelength:result.lambda,
      layout:s.layout,separation:source.separation,phaseRad:round(p.phase*radians)};
  }
  const probeX=p.probeX*p.length*.01;
  const result=evaluate(id,{speed:standingSpeed,mode:p.mode,length:p.length,probeX,a:standingAmplitude,t:0});
  return {position:round(probeX),amplitude:round(Math.abs(result.u)),frequency:round(result.frequency),wavelength:round(result.lambda),
    nodes:result.nodes,antinodes:result.antinodes,length:p.length,mode:p.mode};
}

export function waveFieldProfile(id,s,seconds){
  if(id==='interference'){
    const source=waveSources(s);
    return (x,z)=>interferenceAt(source,x,z-source.originZ,seconds).u;
  }
  if(id==='standing'){
    const length=s.length/100;
    const amplitude=2*standingAmplitude*Math.cos(Math.PI*standingSpeed*s.mode/length*seconds);
    return position=>amplitude*Math.sin(s.mode*Math.PI*position);
  }
  const from=Math.sqrt(9.81*s.depth1*.001),to=Math.sqrt(9.81*s.depth2*.001);
  const incoming=s.angle/10*radians,parallel=Math.sin(incoming)*driveFrequency/from;
  const axis=driveFrequency/from*Math.cos(incoming);
  const target=(driveFrequency/to)**2-parallel*parallel;
  const phase=z=>2*Math.PI*(parallel*z-driveFrequency*seconds);
  if(target<0){
    const decay=Math.sqrt(-target),shift=-2*Math.atan2(s.depth2*decay,s.depth1*axis);
    return (x,z)=>x<=0?Math.cos(phase(z)+2*Math.PI*axis*x)+Math.cos(phase(z)-2*Math.PI*axis*x+shift):
      2*Math.cos(shift/2)*Math.cos(phase(z)+shift/2)*Math.exp(-2*Math.PI*decay*x);
  }
  const transmitted=Math.sqrt(target);
  return (x,z)=>Math.cos(phase(z)+2*Math.PI*(x<=0?axis:transmitted)*x);
}

export function drawWaveField(id,s,ctx,width,height,seconds=0){
  ctx.fillStyle='#19394d';
  ctx.fillRect(0,0,width,height);
  const profile=s.running?waveFieldProfile(id,s,seconds):()=>0;
  if(id==='standing'){
    const baseline=height*.56,edge=width*.08;
    ctx.strokeStyle='#55788d';ctx.beginPath();ctx.moveTo(edge,baseline);ctx.lineTo(width-edge,baseline);ctx.stroke();
    if(!s.part)return;
    ctx.strokeStyle='#ffd680';ctx.lineWidth=3;ctx.beginPath();
    for(let i=0;i<=170;i++){
      const x=edge+(width-2*edge)*i/170;
      const y=baseline-profile(i/170)*height*.24;
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.stroke();
    const x=edge+(width-2*edge)*s.probeX/1000;
    if(s.probe){ctx.strokeStyle='#aff7e4';ctx.beginPath();ctx.moveTo(x,height*.23);ctx.lineTo(x,height*.8);ctx.stroke();}
    return;
  }
  const sx=width/92,sy=height/58;
  for(let row=0;row<58;row++){
    for(let col=0;col<92;col++){
      const x=(col/91-.5)*(id==='interference'?6:8);
      const z=id==='interference'?row/57*3.25:(row/57-.5)*4.7;
      const value=profile(x,z);
      const light=Math.max(21,Math.min(79,43+value*17));
      ctx.fillStyle='hsl(190 56% '+light+'%)';ctx.fillRect(col*sx,row*sy,sx,sy);
    }
  }
  ctx.fillStyle='#f8e1a0';
  if(id==='water_refraction'&&s.part)ctx.fillRect(width/2-1,0,2,height);
  if(id==='interference'&&s.probe){
    ctx.beginPath();ctx.arc(width*(.5+s.x/600),height*s.z/325,6,0,2*Math.PI);ctx.fill();
  }
}

function makePractice(id){
  const def=waveFieldLabs[id],fields=Object.entries(def.fields);
  const missing=s=>installed.find(key=>!s[key]);
  const absent=key=>words('Lắp '+def.parts[key][0].toLowerCase()+'.','Fit the '+def.parts[key][1].toLowerCase()+'.');
  const propagate=s=>id!=='water_refraction'||waveFieldObservation(id,s).angle2!==null;
  const power=words('Bật bộ tạo sóng trước khi đọc.','Start the wave generator before reading.');
  const reflected=words('Không có góc truyền thực. Giảm góc tới hoặc giảm độ sâu vùng truyền.','No real transmitted angle. Reduce the angle or the transmitted depth.');
  const ripple=id==='interference';
  const initial=()=>({...Object.fromEntries(flags.map(key=>[key,false])),
    ...Object.fromEntries(fields.map(([key,f])=>[key,f.initial])),...(ripple?{layout:0}:{})});
  const inRange=(value,f)=>Number.isInteger(value)&&f.min<=value&&value<=f.max;
  const validLayout=value=>value===0||value===1;
  const validate=s=>plain(s)&&Object.keys(s).length===flags.length+fields.length+(ripple?1:0)&&
    (!ripple||validLayout(s.layout))&&flags.every(key=>typeof s[key]==='boolean')&&
    fields.every(([key,f])=>inRange(s[key],f))&&(!s.running||!missing(s))&&(!s.read||(s.running&&propagate(s)));
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:invalid};
    const changed=updates=>({state:{...s,...updates,read:false}});
    const part=missing(s);
    switch(a.type){
      case 'fit':
        if(installed.includes(a.part))return changed({[a.part]:!s[a.part],running:false});
        break;
      case 'setting':
        if(Object.hasOwn(def.fields,a.key)&&inRange(a.value,def.fields[a.key]))return changed({[a.key]:a.value});
        break;
      case 'layout':
        if(ripple&&validLayout(a.value))return changed({layout:a.value});
        break;
      case 'probe':
        if(ripple&&inRange(a.x,def.fields.x)&&inRange(a.z,def.fields.z))return changed({x:a.x,z:a.z});
        break;
      case 'power':return part?{message:absent(part)}:changed({running:!s.running});
      case 'read':
        if(part)return {message:absent(part)};
        if(!s.running)return {message:power};
        if(!propagate(s))return {message:reflected};
        return {state:{...s,read:true},message:words('Đã đọc. Có thể ghi số vào sổ.','Reading captured. You can record it.')};
    }
    return {message:invalid};
  }
  const measure=s=>validate(s)&&s.read?waveFieldObservation(id,s):null;
  // v136 had only the same-side geometry. Verify the original six values
  // against each recorded state before adding the new layout and units.
  function upgradeSession(session){
    if(session?.labId!==id||!Array.isArray(session.runs))return;
    const oldKeys=['x','amplitude','z','delta','phase','wavelength'];
    const original=s=>plain(s)&&!Object.hasOwn(s,'layout');
    for(const run of session.runs){
      if(!original(run?.state)||!Array.isArray(run.readings))continue;
      run.state.layout=0;
      if(!validate(run.state))throw new TypeError('Legacy wave setup');
      for(const row of run.readings){
        if(!original(row?.state)||!plain(row.values)||Object.keys(row.values).length!==oldKeys.length)
          throw new TypeError('Legacy wave reading');
        row.state.layout=0;
        const expected=measure(row.state);
        if(!expected||!oldKeys.every(key=>row.values[key]===expected[key]))throw new TypeError('Legacy wave values');
        row.values=expected;
      }
    }
  }
  function mount(host,{dispatch,t,getState,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    if(ripple)return mountRipple(host,{dispatch,t,getState,labTime,def,observe:s=>waveFieldObservation(id,s)});
    const abort=new AbortController(),options={signal:abort.signal};
    const format=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumFractionDigits:5});
    host.innerHTML=`<div class="wave-field">
      <div class="wave-field-stage"><canvas width="552" height="232" role="img" aria-label="${t(def.name)}"></canvas></div>
      <div class="wave-field-actions">
        ${installed.map(key=>`<button type="button" data-wave-field-part="${key}">${t(def.parts[key])}</button>`).join('')}
        <button type="button" data-wave-field-action="power">${t(words('Bộ tạo sóng','Wave generator'))}</button>
        <button type="button" class="practice-primary" data-wave-field-action="read">${t(words('Đọc số','Read'))}</button>
      </div>
      <div class="wave-field-settings">
        ${fields.map(([key,f])=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input type="number" data-wave-field-setting="${key}"
          min="${f.min/f.scale}" max="${f.max/f.scale}" step="${1/f.scale}"></label>`).join('')}
      </div><output data-wave-field-status role="status"></output></div>`;
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
    const settings=host.querySelectorAll('[data-wave-field-setting]');
    const powerKey=host.querySelector('[data-wave-field-action=power]');
    const status=host.querySelector('[data-wave-field-status]');
    let visible=true,last='',timer=null;
    function refresh(){
      timer=null;
      const s=getState();
      if(!visible||!s.running)return;
      drawWaveField(id,s,ctx,canvas.width,canvas.height,labTime.performance.now()/1000);
      timer=labTime.setTimeout(refresh,90);
    }
    function paint(s){
      for(const element of host.querySelectorAll('[data-wave-field-part]'))element.setAttribute('aria-pressed',String(s[element.dataset.waveFieldPart]));
      powerKey.setAttribute('aria-pressed',String(s.running));
      for(const element of settings){
        const key=element.dataset.waveFieldSetting;
        if(element.ownerDocument.activeElement!==element)element.value=s[key]/def.fields[key].scale;
      }
      const row=measure(s),col=def.columns[1],part=missing(s);
      status.textContent=row?t(col.label)+' · '+format.format(row[col.key])+' '+col.unit:
        t(part?absent(part):!s.running?power:!propagate(s)?reflected:words('Có tín hiệu. Đọc đầu dò.','Signal present. Read the probe.'));
      const signature=JSON.stringify(s);
      if(visible&&last!==signature){
        last=signature;
        drawWaveField(id,s,ctx,canvas.width,canvas.height);
      }
      if(visible&&s.running&&timer===null)timer=labTime.setTimeout(refresh,90);
      if(!s.running){labTime.clearTimeout(timer);timer=null;}
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.waveFieldPart)dispatch({type:'fit',part:button.dataset.waveFieldPart});
      if(button?.dataset.waveFieldAction)dispatch({type:button.dataset.waveFieldAction});
    },options);
    host.addEventListener('change',event=>{
      const node=event.target,key=node.dataset.waveFieldSetting;
      if(!key)return;
      const scale=def.fields[key].scale;
      dispatch({type:'setting',key,value:Math.round(node.valueAsNumber*scale)});
      node.value=getState()[key]/scale;
    },options);
    paint(getState());
    return {paint,setSpatialMode(spatial){
      visible=!spatial;
      if(spatial){labTime.clearTimeout(timer);timer=null;}else{last='';paint(getState());}
    },destroy(){labTime.clearTimeout(timer);abort.abort();}};
  }
  return {id,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limits,columns:def.columns,initial,validate,apply,measure,mount,
    ...(ripple?{upgradeSession}:{}),
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const water_refractionPractice=makePractice('water_refraction');
export const interferencePractice=makePractice('interference');
export const standingPractice=makePractice('standing');
