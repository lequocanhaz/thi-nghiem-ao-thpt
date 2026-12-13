import {evaluate} from '../models.js?v=74';

const round=(v,digits)=>Number(v.toFixed(digits))||0;
const own=(object,key)=>Object.hasOwn(object,key);
const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const field=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const force=(max=100,initial=25)=>field('Lực căng dây (N)','String tension (N)',1,max,initial);
const density=(name,text,initial,max=20)=>field(name,text,2,max*2,initial*2,2);
const phase=['ready','running','arrived','sampled'];
const copper=['Nối dây vào bộ rung','Connect the string to the vibrator'];
const clamp=['Khóa kẹp cố định','Close the fixed-end clamp'];
const absorb=['Gắn đầu hấp thụ','Fit the absorbing end'];
export const parts=['driver','strand','terminal','detector'];
const speed=col('speedMS','Tốc độ sóng','Wave speed','m/s');
const wavelength=col('wavelengthM','Bước sóng','Wavelength','m');
const tension=col('tensionN','Lực căng dây','Tension','N');
const reflection=col('reflectedPercent','Phần công suất phản xạ','Reflected power','%');
const transmission=col('transmittedPercent','Phần công suất truyền','Transmitted power','%');
const descriptions={
  string_speed:{
    name:['Tốc độ sóng trên dây căng','Wave speed on a taut string'],
    fields:{tension:force(),linear:density('Mật độ dài (g/m)','Linear density (g/m)',5)},
    terminal:absorb,kind:'travel',
    task:['Giữ nguyên dây. Tăng lực căng và so sánh thời gian xung đi đến đầu dò.','Keep the string fixed. Increase tension and compare pulse travel times to the detector.'],
    columns:[tension,speed,col('linearGM','Mật độ dài','Linear density','g/m'),col('distanceM','Quãng xung đi','Pulse travel','m'),
      col('timeMS','Thời gian truyền','Travel time','ms'),wavelength],
    reading:(data,state)=>{
      const distanceM=.04*state.probe;
      return {tensionN:data.tension,speedMS:round(data.speed,3),linearGM:data.linear,distanceM:round(distanceM,2),
        timeMS:round(1000*distanceM/data.speed,3),wavelengthM:round(data.wavelength,4)};
    },
  },
  string_resonance:{
    name:['Các họa âm của dây đàn','Harmonics of a fixed string'],
    fields:{length:field('Chiều dài dây (m)','String length (m)',20,300,100,100),tension:force(),
      mode:field('Bậc họa âm','Harmonic number',1,6,2),drive:field('Tần số bộ rung (Hz)','Driver frequency (Hz)',5,22000,707,10)},
    terminal:clamp,kind:'standing',
    task:['Giữ chiều dài và lực căng. Tìm hai tần số cho họa âm kế tiếp và đo bước sóng trên dây.','Keep length and tension fixed. Find two adjacent resonant frequencies and measure the wavelength.'],
    columns:[col('harmonic','Bậc họa âm','Harmonic'),col('frequencyHz','Tần số cộng hưởng','Resonant frequency','Hz'),
      col('driveHz','Tần số kích','Driving frequency','Hz'),col('lengthM','Chiều dài dây','String length','m'),tension,wavelength,
      col('probePercent','Vị trí đầu dò','Detector position','%')],
    reading:(data,state)=>({harmonic:data.mode,frequencyHz:round(data.frequency,3),driveHz:state.drive/10,lengthM:data.length,
      tensionN:data.tension,wavelengthM:round(data.wavelength,4),probePercent:state.probe}),
  },
  string_boundary:{
    name:['Phản xạ và truyền sóng qua mối nối dây','Reflection and transmission at a string junction'],
    fields:{density1:density('Mật độ dây trái (g/m)','Left string density (g/m)',2),
      density2:density('Mật độ dây phải (g/m)','Right string density (g/m)',8),tension:force(30,10)},
    terminal:['Ghép dây phải vào mối nối','Couple the right string to the junction'],kind:'junction',
    task:['Đổi mật độ dây phải. Quan sát chiều xung phản xạ và xem tổng phần công suất hai nhánh có bằng 100% không.','Change the right string density. Observe the reflected pulse direction and check whether the power fractions add to 100%.'],
    columns:[col('rightGM','Mật độ dây phải','Right string density','g/m'),reflection,transmission,
      col('leftGM','Mật độ dây trái','Left string density','g/m'),tension,col('reflectionAmplitude','Hệ số li độ phản xạ','Displacement reflection coefficient')],
    reading:data=>({rightGM:data.density2,reflectedPercent:round(100*data.reflectedPower,4),
      transmittedPercent:round(100*data.transmittedPower,4),leftGM:data.density1,tensionN:data.tension,
      reflectionAmplitude:round(data.reflection,5)}),
  },
  bead_scattering:{
    name:['Sóng tán xạ tại hạt nặng trên dây','Scattering by a bead on a string'],
    fields:{mass:field('Khối lượng hạt (kg)','Bead mass (kg)',1,20,5,100),frequency:field('Tần số (Hz)','Frequency (Hz)',2,40,10,2),
      impedance:field('Trở kháng mỗi dây (kg/s)','Impedance of either string (kg/s)',1,30,10,10)},
    terminal:['Kẹp hạt vào nút giữa dây','Clamp the bead to the middle of the string'],kind:'bead',
    task:['Giữ khối lượng hạt. Đổi tần số để khảo sát năng lượng phản xạ và độ lệch pha.','Keep bead mass fixed. Change frequency and investigate reflected power and phase.'],
    columns:[col('frequencyHz','Tần số','Frequency','Hz'),reflection,transmission,col('phaseDegrees','Pha phản xạ','Reflected phase','°'),
      col('massKg','Khối lượng hạt','Bead mass','kg'),col('impedanceKGS','Trở kháng','Impedance','kg/s')],
    reading:data=>({frequencyHz:data.frequency,reflectedPercent:round(100*data.reflectedPower,4),
      transmittedPercent:round(100*data.transmittedPower,4),phaseDegrees:round(data.phase,3),
      massKg:data.mass,impedanceKGS:data.impedance}),
  },
  string_power:{
    name:['Công suất sóng trên dây theo biên độ','Power carried by a wave on a string'],
    fields:{amplitude:field('Biên độ (mm)','Amplitude (mm)',2,20,8,2),frequency:field('Tần số (Hz)','Frequency (Hz)',5,50,20),
      density:density('Mật độ dài (g/m)','Linear density (g/m)',2,10),tension:force(30,10)},
    terminal:absorb,kind:'power',
    task:['Giữ lực căng, mật độ và tần số. Đo công suất ở hai biên độ có tỉ số 2 rồi so sánh công suất.','Keep tension, density, and frequency fixed. Double amplitude and compare the measured power.'],
    columns:[col('amplitudeMM','Biên độ','Amplitude','mm'),col('powerMW','Công suất trung bình','Mean power','mW'),
      col('frequencyHz','Tần số','Frequency','Hz'),tension,col('densityGM','Mật độ dài','Linear density','g/m'),speed,wavelength],
    reading:data=>({amplitudeMM:data.amplitude,powerMW:round(data.power,5),frequencyHz:data.frequency,tensionN:data.tension,
      densityGM:data.density,speedMS:round(data.speed,3),wavelengthM:round(data.wavelength,4)}),
  },
};
export const stringFamilies=descriptions;
const notices={
  driver:['Gắn bộ rung vào giá bên trái.','Mount the vibrator on the left support.'],
  strand:['Móc dây trước khi phát sóng.','Attach the string before sending a wave.'],
  detector:['Đặt đầu dò lên ray để đọc số.','Fit the detector to the rail before reading.'],
  position:['Dời đầu dò vào giữa hai mốc đo.','Move the detector between the two timing marks.'],
  incident:['Đặt đầu dò phía trước mối nối để tách xung tới và xung phản xạ.','Place the detector before the junction to distinguish incident and reflected waves.'],
  node:['Đầu dò đang ở nút. Dịch về bụng sóng rồi thử lại.','The detector is at a node. Move toward an antinode and try again.'],
  tune:['Tần số bộ rung chưa đúng với họa âm đã chọn. Chỉnh tần số rồi phát lại.','The drive is off the selected harmonic. Retune the vibrator and try again.'],
  await:['Phát một lượt trước khi đọc.','Send a new wave before taking a reading.'],
  running:['Đang truyền sóng. Đợi đầu dò nhận xong.','The wave is travelling. Wait for the detector.'],
  read:['Đầu dò đã nhận tín hiệu. Đọc bộ đo.','The detector received the signal. Read the display.'],
  ready:['Đã đọc số. Có thể ghi lượt này.','Reading captured. Record this trial.'],
  bad:['Giá trị hoặc lệnh nằm ngoài thang bộ đo.','The value or action is outside the instrument range.'],
};
function validReading(columns,expected,row){
  return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
}

export function buildStringPractice(id){
  const def=descriptions[id],keys=Object.keys(def.fields),kind=def.kind;
  const valid=(key,value)=>own(def.fields,key)&&integer(value,def.fields[key].min,def.fields[key].max);
  const initial=()=>({driver:false,strand:false,terminal:false,detector:false,probe:33,phase:'ready',
    ...Object.fromEntries(keys.map(key=>[key,def.fields[key].initial]))});
  const observe=s=>evaluate(id,Object.fromEntries(keys.filter(key=>key!=='drive').map(key=>[key,s[key]/def.fields[key].scale])));
  const check=s=>{
    if(!s.driver)return notices.driver;
    if(!s.strand)return notices.strand;
    if(!s.terminal)return def.terminal;
    if(!s.detector)return notices.detector;
    if(s.probe<10||s.probe>90)return notices.position;
    if((kind==='junction'||kind==='bead')&&s.probe>=46)return notices.incident;
    if(kind==='standing'){
      if(Math.abs(Math.sin(s.mode*Math.PI*s.probe/100))<.15)return notices.node;
      const expected=observe(s).frequency;
      if(Math.abs(s.drive/10-expected)>Math.max(.2,.004*expected))return notices.tune;
    }
    return null;
  };
  function validate(s){
    return plain(s)&&Object.keys(s).length===6+keys.length&&parts.every(key=>typeof s[key]==='boolean')&&
      integer(s.probe,0,100)&&phase.includes(s.phase)&&keys.every(key=>valid(key,s[key]))&&
      (s.phase==='ready'||!check(s));
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:notices.bad};
    if(s.phase==='running')return action.type==='arrive'?{state:{...s,phase:'arrived'},message:notices.read}:{message:notices.running};
    const change=patch=>({state:{...s,...patch,phase:'ready'}});
    switch(action.type){
      case 'fit':
        if(parts.includes(action.part))return change({[action.part]:!s[action.part]});
        break;
      case 'field':
        if(valid(action.key,action.value))return change({[action.key]:action.value});
        break;
      case 'probe':
        if(!s.detector)return {message:notices.detector};
        if(integer(action.value,0,100))return change({probe:action.value});
        break;
      case 'launch':{
        const problem=check(s);
        return problem?{message:problem}:{state:{...s,phase:'running'},message:notices.running};
      }
      case 'read':{
        const problem=check(s);
        if(problem)return {message:problem};
        if(s.phase==='ready')return {message:notices.await};
        return {state:{...s,phase:'sampled'},message:notices.ready};
      }
    }
    return {message:notices.bad};
  }
  function measure(s){return validate(s)&&s.phase==='sampled'?def.reading(observe(s),s):null;}
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const page=host.ownerDocument.defaultView;
    const abort=new page.AbortController(), opts={signal:abort.signal};
    const partLabels={driver:['Bộ rung','Vibrator'],strand:copper,terminal:def.terminal,detector:['Gắn đầu dò','Fit the detector']};
    const first=def.columns[1], fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="practice-force-table">
      <div data-string-stage><svg viewBox="0 0 400 185" role="img" aria-label="${t(def.name)}">
        <rect width="400" height="185" rx="12" fill="#1b4359"/>
        <path d="M30 146H370" stroke="#a3c4d5" stroke-width="7"/>
        <rect data-wave-driver x="27" y="71" width="26" height="43" rx="4" fill="#eca556"/>
        <path data-wave-string stroke="#95e5f1" stroke-width="3" fill="none"/>
        <circle data-wave-terminal cx="${kind==='junction'||kind==='bead'?200:348}" cy="84" r="9" fill="#f4bc62"/>
        <path data-wave-probe stroke="#edf6f7" stroke-width="5"/>
      </svg></div>
      <div class="practice-force-controls">
        ${parts.map(part=>`<button type="button" data-string-part="${part}">${t(partLabels[part])}</button>`).join('')}
        ${keys.map(key=>{const f=def.fields[key];return `<label>${t(f.label)} <input type="number" data-string-field="${key}"
          min="${f.min/f.scale}" max="${f.max/f.scale}" step="${1/f.scale}"></label>`;}).join('')}
        <label>${t(['Vị trí đầu dò (%)','Detector position (%)'])}<input type="number" min="0" max="100" step="1" data-string-position></label>
        <button type="button" data-string-action="launch">${t(['Phát sóng','Send a wave'])}</button>
        <button type="button" data-string-action="read" class="practice-primary">${t(['Đọc bộ đo','Read the display'])}</button>
      </div><output data-string-output role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const numeric=[...host.querySelectorAll('[data-string-field]')];
    let timer=null,startedAt=0,lastPaint=null;
    function elapsed(){return timer===null?(getState().phase==='ready'?0:1):Math.min(1,(labTime.performance.now()-startedAt)/930);}
    function draw(s,progress){
      q('[data-wave-driver]').style.opacity=s.driver?'1':'.22';
      q('[data-wave-terminal]').style.opacity=s.terminal?'1':'.22';
      const x=52+296*s.probe/100;
      q('[data-wave-probe]').setAttribute('d',s.detector?`M${x} 133v-39`:'');
      const wave=s.phase!=='ready';
      q('[data-wave-string]').setAttribute('d',!s.strand?'':Array.from({length:49},(_,i)=>{
        const at=i/48;
        const delta=wave&&kind==='standing'?16*Math.sin(s.mode*Math.PI*at)*Math.cos(12*progress):
          wave?14*Math.exp(-(((at-progress)*14)**2))*Math.cos(21*(at-progress)):0;
        return `${i?'L':'M'}${52+296*at} ${84-delta}`;
      }).join(''));
    }
    function tick(){
      if(getState().phase!=='running')return;
      draw(getState(),elapsed());
      lastPaint=labTime.requestAnimationFrame(tick);
    }
    function paint(state){
      const running=state.phase==='running';
      if(running&&timer===null){
        startedAt=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=null;dispatch({type:'arrive'});},930);
        lastPaint=labTime.requestAnimationFrame(tick);
      }else if(!running&&timer!==null){labTime.clearTimeout(timer);timer=null;}
      if(!running&&lastPaint!==null){labTime.cancelAnimationFrame(lastPaint);lastPaint=null;}
      for(const button of host.querySelectorAll('[data-string-part]')){
        button.disabled=running;
        button.setAttribute('aria-pressed',String(state[button.dataset.stringPart]));
      }
      for(const input of numeric){
        const key=input.dataset.stringField;
        input.disabled=running;
        if(input.ownerDocument.activeElement!==input)input.value=state[key]/def.fields[key].scale;
      }
      const probe=q('[data-string-position]');
      probe.disabled=running||!state.detector;
      probe.value=state.probe;
      q('[data-string-action=launch]').disabled=running;
      q('[data-string-action=read]').disabled=running;
      draw(state,running?elapsed():state.phase==='ready'?0:1);
      const row=measure(state);
      q('[data-string-output]').textContent=row?t(first.label)+' '+fmt.format(row[first.key])+' '+first.unit:
        t(running?notices.running:state.phase==='arrived'?notices.read:check(state)||notices.await);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.stringPart)dispatch({type:'fit',part:b.dataset.stringPart});
      if(b?.dataset.stringAction)dispatch({type:b.dataset.stringAction});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.stringField;
      if(key){
        dispatch({type:'field',key,value:Math.round(input.valueAsNumber*def.fields[key].scale)});
        input.value=getState()[key]/def.fields[key].scale;
      }else if(input.hasAttribute('data-string-position')){
        dispatch({type:'probe',value:input.valueAsNumber});input.value=getState().probe;
      }
    },opts);
    paint(getState());
    return {paint,progress:elapsed,destroy(){
      abort.abort();
      if(timer!==null)labTime.clearTimeout(timer);
      if(lastPaint!==null)labTime.cancelAnimationFrame(lastPaint);
    }};
  }
  return {id,name:def.name,columns:def.columns,initial,observe,validate,apply,measure,mount,task:def.task,
    prompt:['Lắp bộ rung, dây, đầu cuối và đầu dò. Chọn vị trí đầu dò, phát sóng rồi đọc số.',
      'Mount the vibrator, string, termination and detector. Position the detector, send a wave, and read the display.'],
    limitations:['Dây lí tưởng, biên độ nhỏ. Cảnh hiển thị dao động phóng đại và làm chậm; đọc đại lượng và đơn vị từ bộ đo.',
      'Ideal strings at small amplitude. Motion is enlarged and slowed; read physical values and their units on the instrument.'],
    validateReading:(s,row)=>validReading(def.columns,measure(s),row),
  };
}

export const string_speedPractice=buildStringPractice('string_speed');
export const string_resonancePractice=buildStringPractice('string_resonance');
export const string_boundaryPractice=buildStringPractice('string_boundary');
export const bead_scatteringPractice=buildStringPractice('bead_scattering');
export const string_powerPractice=buildStringPractice('string_power');
