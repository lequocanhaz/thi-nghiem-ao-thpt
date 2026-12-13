import {evaluate} from '../models.js?v=74';

const layout=(vi,en,min,max,initial,scale)=>({label:[vi,en],min,max,initial,scale});
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const round=(n,places)=>Number(n.toFixed(places))||0;
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const phases=['ready','running','arrived','read'];
export const acousticFlightLayouts={
  sound_tdoa:{
    title:['Định vị âm bằng chênh lệch thời gian tới','Sound arrival-time difference'],
    fields:{
      x:layout('Hoành độ nguồn (m)','Source horizontal position (m)',-30,30,10,10),
      y:layout('Khoảng cách trước hai micrô (m)','Source depth from microphone line (m)',5,40,20,10),
      baseline:layout('Khoảng cách hai micrô (m)','Microphone separation (m)',5,40,20,10),
    },
    parts:{source:['Loa phát xung','Pulse speaker'],first:['Đầu thu trái','Left microphone'],second:['Đầu thu phải','Right microphone']},
    columns:[col('sourceXM','Hoành độ nguồn','Source position X','m'),col('delayMS','Thời gian trái trừ phải','Left minus right arrival','ms'),
      col('sourceYM','Khoảng cách trước dãy micrô','Source depth','m'),col('baselineM','Khoảng cách hai micrô','Microphone separation','m'),
      col('leftMS','Thời gian đến trái','Arrival time at left','ms'),col('rightMS','Thời gian đến phải','Arrival time at right','ms')],
    task:['Đặt nguồn lệch sang hai phía cùng một khoảng. So sánh độ lớn và dấu của chênh thời gian tới.',
      'Place the source the same distance to each side. Compare the magnitude and sign of the arrival-time difference.'],
    row:d=>({sourceXM:d.x,sourceYM:d.y,baselineM:d.baseline,delayMS:round(d.delay,5),
      leftMS:round(d.leftDistance/343*1000,5),rightMS:round(d.rightDistance/343*1000,5)}),
  },
  room_reverberation:{
    title:['Thời gian vang và hấp thụ âm','Reverberation and sound absorption'],
    fields:{
      absorption:layout('Hệ số hấp thụ','Mean absorption coefficient',5,80,20,100),
      volume:layout('Thể tích buồng (m³)','Room volume (m³)',20,300,100,1),
      surface:layout('Diện tích bề mặt (m²)','Total surface area (m²)',50,300,150,1),
    },
    parts:{source:['Loa phát xung','Pulse speaker'],first:['Micrô đo mức âm','Sound-level microphone'],second:['Tấm hấp thụ','Absorber lining']},
    columns:[col('absorption','Hệ số hấp thụ','Absorption coefficient',''),col('reverbS','Thời gian vang T60','Reverberation time T60','s'),
      col('volumeM3','Thể tích buồng','Room volume','m³'),col('surfaceM2','Diện tích bề mặt','Surface area','m²'),
      col('equivalentM2','Diện tích hấp thụ tương đương','Equivalent absorption area','m²'),col('decayDBS','Mức giảm mỗi giây','Decay rate','dB/s')],
    task:['Giữ thể tích và diện tích. Tăng hệ số hấp thụ và so sánh thời gian giảm 60 dB.',
      'Keep volume and surface area fixed. Increase absorption and compare the times to decay by 60 dB.'],
    row:d=>({absorption:d.absorption,volumeM3:d.volume,surfaceM2:d.surface,reverbS:round(d.reverb,5),
      equivalentM2:round(d.equivalent,3),decayDBS:round(d.decay,5)}),
  },
};
const common={
  source:['Gắn loa phát xung trước.','Fit the pulse speaker first.'],
  zero:['Đặt mốc bộ đo trước khi phát xung.','Zero the measurement before sending a pulse.'],
  waiting:['Phát một xung để lấy lượt đo.','Send a pulse for this trial.'],
  running:['Đang thu tín hiệu. Chờ máy đo hoàn tất.','Capturing the signal. Wait for the instrument.'],
  arrived:['Máy đã thu xong. Đọc kết quả.','The capture is complete. Read the instrument.'],
  saved:['Đã đọc kết quả. Có thể ghi số.','Result read. Record the reading.'],
  invalid:['Thiết lập ngoài thang của bàn.','This value is outside the bench range.'],
};
export function buildAcousticFlight(id){
  const room=id==='room_reverberation',def=acousticFlightLayouts[id];
  const numbers=Object.keys(def.fields), parts=Object.keys(def.parts);
  const notice={...common,
    first:room?['Gắn micrô trong buồng.','Fit the microphone in the room.']:['Gắn đầu thu trái lên ray.','Fit the left microphone to the rail.'],
    second:room?['Gắn lớp vật liệu hấp thụ.','Fit the absorber lining.']:['Gắn đầu thu phải lên ray.','Fit the right microphone to the rail.'],
  };
  const initial=()=>({phase:'ready',zero:false,...Object.fromEntries(parts.map(key=>[key,false])),
    ...Object.fromEntries(numbers.map(key=>[key,def.fields[key].initial]))});
  const validField=(key,n)=>Object.hasOwn(def.fields,key)&&integer(n,def.fields[key].min,def.fields[key].max);
  const observe=s=>evaluate(id,Object.fromEntries(numbers.map(key=>[key,s[key]/def.fields[key].scale])));
  const missingPart=s=>parts.find(key=>!s[key]);
  const block=s=>missingPart(s)??(!s.zero?'zero':null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===numbers.length+parts.length+2&&parts.every(key=>typeof s[key]==='boolean')&&
      typeof s.zero==='boolean'&&numbers.every(key=>validField(key,s[key]))&&phases.includes(s.phase)&&
      (!s.zero||!missingPart(s))&&(s.phase==='ready'||!block(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:notice.invalid};
    if(s.phase==='running')return a.type==='arrive'?{state:{...s,phase:'arrived'},message:notice.arrived}:{message:notice.running};
    const update=patch=>({state:{...s,...patch,phase:'ready'}});
    switch(a.type){
      case 'fit':
        if(parts.includes(a.part))return update({[a.part]:!s[a.part],zero:false});
        break;
      case 'field':
        if(validField(a.key,a.value))return update({[a.key]:a.value});
        break;
      case 'source-position':
        if(!room&&validField('x',a.x)&&validField('y',a.y))return update({x:a.x,y:a.y});
        break;
      case 'zero':{
        const part=missingPart(s);
        return part?{message:notice[part]}:update({zero:true});
      }
      case 'pulse':{
        const problem=block(s);
        return problem?{message:notice[problem]}:{state:{...s,phase:'running'},message:notice.running};
      }
      case 'read':{
        const problem=block(s);
        if(problem)return {message:notice[problem]};
        return s.phase==='ready'?{message:notice.waiting}:{state:{...s,phase:'read'},message:notice.saved};
      }
    }
    return {message:notice.invalid};
  }
  function measure(s){return validate(s)&&s.phase==='read'?def.row(observe(s)):null;}
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const page=host.ownerDocument.defaultView;
    const abort=new page.AbortController(),opts={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="practice-force-table">
      <div data-acoustic-flight-stage><svg viewBox="0 0 400 203" role="img" aria-label="${t(def.title)}">
        <rect width="400" height="203" rx="12" fill="#21485d"/>
        <rect x="64" y="21" width="270" height="153" rx="7" fill="none" stroke="#7297a9" stroke-width="4"/>
        <path data-flight-trails fill="none" stroke="#99f0e1" stroke-width="2"/>
        <circle data-flight-source r="10" fill="#ffc15e"/>
        <circle data-flight-first r="8" fill="#74d7ec"/>
        <circle data-flight-second r="8" fill="#75c4ed"/>
      </svg></div>
      <div class="practice-force-controls">
        ${parts.map(part=>`<button type="button" data-flight-part="${part}">${t(def.parts[part])}</button>`).join('')}
        ${numbers.map(key=>{const f=def.fields[key];return `<label>${t(f.label)} <input type="number" data-flight-field="${key}"
          min="${f.min/f.scale}" max="${f.max/f.scale}" step="${1/f.scale}"></label>`;}).join('')}
        <button type="button" data-flight-action="zero">${t(['Đặt mốc','Zero instrument'])}</button>
        <button type="button" data-flight-action="pulse">${t(['Phát xung','Send pulse'])}</button>
        <button type="button" class="practice-primary" data-flight-action="read">${t(['Đọc kết quả','Read result'])}</button>
      </div><output data-flight-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const inputs=[...host.querySelectorAll('[data-flight-field]')];
    let start=0,timer=null;
    const progress=()=>timer===null?(getState().phase==='ready'?0:1):Math.min(1,(labTime.performance.now()-start)/1080);
    function paint(s){
      const running=s.phase==='running';
      if(running&&timer===null){
        start=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=null;dispatch({type:'arrive'});},1080);
      }else if(!running&&timer!==null){labTime.clearTimeout(timer);timer=null;}
      const source=room?[143,77]:[200+s.x*2.6,142-s.y*2.6];
      const first=room?[249,130]:[200-s.baseline*2.7,142], second=room?[254,39]:[200+s.baseline*2.7,142];
      for(const [name,position] of Object.entries({source,first,second})){
        const point=q('[data-flight-'+name+']');
        point.setAttribute('cx',position[0]);point.setAttribute('cy',position[1]);point.style.opacity=s[name]?'1':'.21';
      }
      q('[data-flight-trails]').setAttribute('d',s.phase==='ready'?'':room?
        'M68 47H330M68 69H330M68 90H330M68 112H330M68 133H330':
        `M${source[0]} ${source[1]}L${first[0]} ${first[1]}M${source[0]} ${source[1]}L${second[0]} ${second[1]}`);
      for(const element of host.querySelectorAll('[data-flight-part],[data-flight-action]')){
        if(element.dataset.flightPart)element.setAttribute('aria-pressed',String(s[element.dataset.flightPart]));
        element.disabled=running;
      }
      for(const element of inputs){
        const key=element.dataset.flightField;
        element.disabled=running;
        if(element.ownerDocument.activeElement!==element)element.value=s[key]/def.fields[key].scale;
      }
      const row=measure(s), result=def.columns[1];
      q('[data-flight-status]').textContent=row?fmt.format(row[result.key])+' '+result.unit:
        t(notice[running?'running':s.phase==='arrived'?'arrived':block(s)??'waiting']);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.flightPart)dispatch({type:'fit',part:b.dataset.flightPart});
      if(b?.dataset.flightAction)dispatch({type:b.dataset.flightAction});
    },opts);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.flightField;
      if(!key)return;
      const {scale}=def.fields[key];
      dispatch({type:'field',key,value:Math.round(field.valueAsNumber*scale)});
      field.value=getState()[key]/scale;
    },opts);
    paint(getState());
    return {paint,progress,destroy(){abort.abort();if(timer!==null)labTime.clearTimeout(timer);}};
  }
  return {id,name:def.title,columns:def.columns,task:def.task,initial,observe,validate,apply,measure,mount,
    prompt:room?['Đặt loa và micrô trong buồng. Lắp vật liệu, phát một xung rồi đo thời gian để mức âm giảm 60 dB.',
      'Fit the speaker and microphone in the room. Install the absorber, send a pulse, and measure the time to decay by 60 dB.']:
      ['Đặt hai đầu thu trên một đường thẳng rồi kéo nguồn đến vị trí muốn khảo sát. Đặt mốc, phát xung và so sánh hai thời điểm.',
      'Set the microphones on one line and move the source into position. Zero, send a pulse, and compare both arrivals.'],
    limitations:room?['Trường âm khuếch tán, dùng xấp xỉ Sabine. Thể tích và diện tích mô hình thiết lập độc lập; hình vẽ theo tỉ lệ minh họa.',
      'Diffuse sound field with the Sabine approximation. Volume and surface area are model settings; the geometry is schematic.']:
      ['Không khí đồng nhất, tốc độ âm 343 m/s, bỏ phản xạ. Một độ chênh thời gian có thể tương ứng nhiều vị trí nguồn.',
      'Uniform air and sound speed of 343 m/s, neglecting reflections. Several source positions can share one time difference.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const sound_tdoaPractice=buildAcousticFlight('sound_tdoa');
export const room_reverberationPractice=buildAcousticFlight('room_reverberation');
