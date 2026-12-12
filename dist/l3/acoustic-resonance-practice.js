import {evaluate} from '../models.js?v=74';

export const bands=[
  {min:12,max:200}, {min:100,max:800}, {min:500,max:2200}, {min:2000,max:5500},
];
const titles={
  open_pipe:['Cộng hưởng ống sáo hai đầu hở','Resonance in an open pipe'],
  closed_pipe:['Ống khí một đầu kín','Resonance in a pipe closed at one end'],
  helmholtz:['Cộng hưởng Helmholtz của bình có cổ','Helmholtz resonance of a cavity with a neck'],
};
const baseFields={
  length:{label:['Chiều dài cột khí (m)','Air-column length (m)'],min:20,max:300,scale:100,initial:100},
  mode:{label:['Thứ tự mode','Mode number'],min:1,max:6,scale:1,initial:2},
  volume:{label:['Thể tích bình (L)','Cavity volume (L)'],min:2,max:50,scale:10,initial:10},
  radius:{label:['Bán kính cổ (cm)','Neck radius (cm)'],min:5,max:20,scale:10,initial:10},
  neck:{label:['Chiều dài cổ (cm)','Neck length (cm)'],min:10,max:100,scale:10,initial:30},
};
export const copy={
  speaker:['Đặt loa trước lối thoát âm của bộ cộng hưởng.','Mount the speaker by the resonator opening.'],
  tube:['Đặt ống lên các gối đỡ.','Mount the air column in the supports.'],
  neck:['Lắp cổ bình vào gioăng để khe ghép kín.','Fit the neck onto the cavity seal.'],
  microphone:['Gắn đầu dò áp suất vào giá trượt.','Fit the pressure probe to its rail.'],
  bothOpen:['Tháo nắp ra để giữ cả hai đầu ống hở.','Remove the cap so both ends of the pipe are open.'],
  closeLeft:['Lắp nắp vào đầu trái. Giữ đầu có loa bên phải hở.','Cap the left end. Leave the speaker end open.'],
  cavity:['Đưa đầu dò vào cổng lấy áp suất của bình.','Move the probe into the cavity pressure port.'],
  node:['Đầu dò đang gần nút áp suất. Dịch đầu dò dọc ống rồi quét lại.','The probe is near a pressure node. Move it along the pipe and scan again.'],
  band:['Chưa thấy đỉnh cộng hưởng trong dải này. Đổi dải quét.','No peak was found in this sweep band. Select another band.'],
  ready:['Bàn đã sẵn sàng quét dải tần đã chọn.','Ready to scan the selected band.'],
  peak:['Đã tìm được đỉnh cộng hưởng. Ghi số đo rồi thay một điều kiện.','A resonance peak was found. Record it before changing one condition.'],
  invalid:['Giá trị đã chọn vượt thang của dụng cụ.','That value exceeds the instrument range.'],
};
const own=(obj,key)=>Object.hasOwn(obj,key);
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const intRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const round=(value,places)=>Number(value.toFixed(places))||0;
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
export function pressureShape(id,mode,position){
  if(id==='open_pipe')return Math.sin(mode*Math.PI*position);
  if(id==='closed_pipe')return Math.cos((2*mode-1)*Math.PI*position/2);
  return 1;
}
export function buildAcousticPractice(id){
  const bottle=id==='helmholtz', closed=id==='closed_pipe';
  const fields=bottle?{volume:baseFields.volume,radius:baseFields.radius,neck:baseFields.neck}:
    {length:baseFields.length,mode:{...baseFields.mode,max:closed?5:6}};
  const keys=Object.keys(fields);
  const validField=(key,value)=>own(fields,key)&&intRange(value,fields[key].min,fields[key].max);
  const initial=()=>({
    body:false,speaker:false,microphone:false,sampled:false,band:1,pickup:bottle?20:31,
    ...(!bottle?{cap:'off'}:{}),...Object.fromEntries(keys.map(key=>[key,fields[key].initial])),
  });
  const observe=state=>evaluate(id,Object.fromEntries(keys.map(key=>[key,state[key]/fields[key].scale])));
  function issue(state){
    if(!state.body)return bottle?'neck':'tube';
    if(!state.speaker)return 'speaker';
    if(!state.microphone)return 'microphone';
    if(!bottle&&closed&&state.cap!=='left')return 'closeLeft';
    if(!bottle&&!closed&&state.cap!=='off')return 'bothOpen';
    if(bottle?Math.abs(state.pickup-50)>12:Math.abs(pressureShape(id,state.mode,state.pickup/100))<.18)
      return bottle?'cavity':'node';
    const {min,max}=bands[state.band], value=observe(state).frequency;
    return value<min||value>max?'band':null;
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===9&&
      ['body','speaker','microphone','sampled'].every(key=>typeof state[key]==='boolean')&&
      intRange(state.band,0,bands.length-1)&&intRange(state.pickup,0,100)&&
      (bottle||['off','left','right'].includes(state.cap))&&keys.every(key=>validField(key,state[key]))&&
      (!state.sampled||!issue(state));
  }
  function apply(state,action){
    if(!validate(state)||!plain(action))return {message:copy.invalid};
    const update=patch=>({state:{...state,...patch,sampled:false}});
    switch(action.type){
      case 'mount':
        if(['body','speaker','microphone'].includes(action.part))return update({[action.part]:!state[action.part]});
        break;
      case 'field':
        if(validField(action.key,action.value))return update({[action.key]:action.value});
        break;
      case 'cap':
        if(!bottle&&['off','left','right'].includes(action.value))return update({cap:action.value});
        break;
      case 'pickup':
        if(!state.microphone)return {message:copy.microphone};
        if(intRange(action.value,0,100))return update({pickup:action.value});
        break;
      case 'band':
        if(intRange(action.value,0,bands.length-1))return update({band:action.value});
        break;
      case 'scan': {
        const problem=issue(state);
        return problem?{message:copy[problem]}:{state:{...state,sampled:true},message:copy.peak};
      }
    }
    return {message:copy.invalid};
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const data=observe(state), frequencyHz=round(data.frequency,2);
    if(bottle)return {volumeL:data.volume,frequencyHz,radiusCm:data.radius,neckCm:data.neck,
      effectiveCm:round(data.effective,2),areaCm2:round(data.area,3)};
    return {lengthM:data.length,frequencyHz,mode:data.mode,harmonic:closed?data.harmonic:data.mode,
      wavelengthM:round(data.wavelength,4),pickupPercent:state.pickup};
  }
  const columns=bottle?[col('volumeL','Thể tích','Volume','L'),col('frequencyHz','Tần số đỉnh','Peak frequency','Hz'),
    col('radiusCm','Bán kính cổ','Neck radius','cm'),col('neckCm','Chiều dài cổ','Neck length','cm'),
    col('effectiveCm','Chiều dài cổ hiệu dụng','Effective neck length','cm'),col('areaCm2','Tiết diện cổ','Neck area','cm²')]:
    [col('lengthM','Chiều dài cột khí','Air-column length','m'),col('frequencyHz','Tần số đỉnh','Peak frequency','Hz'),
      col('mode','Thứ tự mode','Mode number',''),col('harmonic','Bậc hoạ âm','Harmonic',''),
      col('wavelengthM','Bước sóng','Wavelength','m'),col('pickupPercent','Vị trí đầu dò từ trái','Probe position from left','%')];
  const capNames={off:['Tháo nắp','Cap off'],left:['Nắp đầu trái','Left-end cap'],right:['Nắp đầu phải','Right-end cap']};
  const bodyLabel=bottle?['Lắp cổ bình','Fit the neck']:['Lắp ống','Fit the pipe'];
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),opts={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
    host.innerHTML=`<div class="practice-force-table acoustic-resonance">
      <div data-acoustic-resonance-stage><svg viewBox="0 0 400 208" role="img" aria-label="${t(titles[id])}">
        <rect width="400" height="208" rx="12" fill="#163a52"/>
        <path d="M27 165H372" stroke="#8dbece" stroke-width="7"/>
        ${bottle?'<path data-resonance-body d="M128 80H158V53H187V80H219Q252 90 252 123V155H95V123Q95 90 128 80Z" fill="#3687ab" stroke="#8cd7ec" stroke-width="4"/>' :
        '<rect data-resonance-body x="63" y="80" height="45" rx="5" fill="#286987" stroke="#8cd7ec" stroke-width="4"/>'}
        <path data-resonance-cap stroke="#f1b05d" stroke-width="7"/>
        <path data-resonance-wave stroke="#ffc668" fill="none" stroke-width="3"/>
        <circle data-resonance-probe cy="134" r="9" fill="#b2f6e8" stroke="#0c4a5e" stroke-width="3"/>
      </svg></div>
      <div class="practice-force-controls">
        <button type="button" data-resonance-part="body">${t(bodyLabel)}</button>
        <button type="button" data-resonance-part="speaker">${t(['Gắn loa','Fit speaker'])}</button>
        <button type="button" data-resonance-part="microphone">${t(['Gắn đầu dò','Fit pressure probe'])}</button>
        ${keys.map(key=>{const item=fields[key];return `<label>${t(item.label)} <input type="number" data-resonance-field="${key}"
          min="${item.min/item.scale}" max="${item.max/item.scale}" step="${1/item.scale}"></label>`;}).join('')}
        ${bottle?'':`<label>${t(['Nắp ống','Pipe cap'])}<select data-resonance-cap-choice>${Object.entries(capNames).map(([value,name])=>
          `<option value="${value}">${t(name)}</option>`).join('')}</select></label>`}
        <label>${t(bottle?['Vị trí đầu dò (% ray)','Probe position (% of rail)']:['Vị trí đầu dò từ trái (%)','Probe position from left (%)'])}
          <input type="number" min="0" max="100" step="1" data-resonance-pickup></label>
        <label>${t(['Dải quét (Hz)','Scan band (Hz)'])}<select data-resonance-band>${bands.map(({min,max},i)=>
          `<option value="${i}">${min}–${max}</option>`).join('')}</select></label>
        <button type="button" data-resonance-scan class="practice-primary">${t(['Quét tìm đỉnh','Scan for a peak'])}</button>
      </div><output data-resonance-output role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const fieldInputs=[...host.querySelectorAll('[data-resonance-field]')];
    function paint(state){
      const end=220+(state.length??100)*.36, x=63+(end-63)*state.pickup/100;
      const body=q('[data-resonance-body]');
      body.style.opacity=state.body?'1':'.27';
      if(!bottle)body.setAttribute('width',end-63);
      const probe=q('[data-resonance-probe]');
      probe.setAttribute('cx',bottle?104+state.pickup*1.37:x);
      probe.style.opacity=state.microphone?'1':'.2';
      const capX=state.cap==='left'?64:end;
      q('[data-resonance-cap]').setAttribute('d',!bottle&&state.cap!=='off'?`M${capX} 77v51`:'');
      const row=measure(state);
      q('[data-resonance-wave]').setAttribute('d',!row?'':Array.from({length:41},(_,i)=>{
        const delta=bottle?17*Math.sin(i*Math.PI/13):18*pressureShape(id,state.mode,i/40);
        return `${i?'L':'M'}${63+(end-63)*i/40} ${102-delta}`;
      }).join(''));
      for(const control of host.querySelectorAll('[data-resonance-part]'))
        control.setAttribute('aria-pressed',String(state[control.dataset.resonancePart]));
      for(const input of fieldInputs){
        const key=input.dataset.resonanceField;
        if(input.ownerDocument.activeElement!==input)input.value=state[key]/fields[key].scale;
      }
      if(!bottle)q('[data-resonance-cap-choice]').value=state.cap;
      const pickup=q('[data-resonance-pickup]');
      pickup.value=state.pickup;
      pickup.disabled=!state.microphone;
      q('[data-resonance-band]').value=state.band;
      q('[data-resonance-output]').textContent=row?fmt.format(row.frequencyHz)+' Hz':t(copy[issue(state)??'ready']);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.hasAttribute('data-resonance-scan'))dispatch({type:'scan'});
      else if(b?.dataset.resonancePart)dispatch({type:'mount',part:b.dataset.resonancePart});
    },opts);
    host.addEventListener('change',event=>{
      const e=event.target, key=e.dataset.resonanceField;
      if(key){
        dispatch({type:'field',key,value:Math.round(e.valueAsNumber*fields[key].scale)});
        e.value=getState()[key]/fields[key].scale;
      }else if(e.hasAttribute('data-resonance-pickup')){
        dispatch({type:'pickup',value:e.valueAsNumber});e.value=getState().pickup;
      }else if(e.hasAttribute('data-resonance-band'))dispatch({type:'band',value:Number(e.value)});
      else if(e.hasAttribute('data-resonance-cap-choice'))dispatch({type:'cap',value:e.value});
    },opts);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:titles[id],columns,initial,validate,apply,observe,issue,measure,mount,
    prompt:bottle?['Lắp cổ bình và loa. Dịch đầu dò vào cổng đo rồi quét để tìm tần số cộng hưởng.',
      'Fit the cavity neck and speaker. Move the pressure probe into its port and scan for resonance.']:
      ['Lắp ống, loa và đầu dò. Thiết lập nắp đúng với bài rồi kéo đầu dò dọc ống để tìm đỉnh.',
      'Mount the pipe, speaker, and probe. Set the appropriate end cap, then position the probe and find a peak.'],
    task:bottle?['Giữ kích thước cổ, thay thể tích bình. So sánh tần số đỉnh với nghịch đảo căn bậc hai của thể tích.',
      'Keep the neck dimensions fixed. Vary volume and compare peak frequency against inverse square root of volume.']:
      ['Giữ số mode, đổi chiều dài cột khí rồi so sánh tần số. Thử đưa đầu dò về nút để quan sát khi không có tín hiệu.',
      'Keep the mode fixed. Change the air-column length and compare frequencies. Try a pressure node to see when the signal disappears.'],
    limitations:bottle?['Khoang nhỏ, khí lí tưởng, tốc độ âm 343 m/s. Cổ hiệu dụng L + 1,7r. Đồng hồ quét đọc đến 0,01 Hz.',
      'Small cavity, ideal air at 343 m/s, effective neck length L + 1.7r. The sweep reads to 0.01 Hz.']:
      ['Tốc độ âm 343 m/s. Bỏ qua hiệu chỉnh đầu ống. Cảnh hiển thị vị trí nút và bụng áp suất, đồng hồ đọc đến 0,01 Hz.',
      'Sound speed 343 m/s. Ignore end corrections. The bench shows pressure nodes and antinodes. Frequency resolution 0.01 Hz.'],
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
    }
  };
}

export const open_pipePractice=buildAcousticPractice('open_pipe');
export const closed_pipePractice=buildAcousticPractice('closed_pipe');
export const helmholtzPractice=buildAcousticPractice('helmholtz');
