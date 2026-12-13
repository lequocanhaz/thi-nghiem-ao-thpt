import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const setting=(key,vi,en,unit,min,max,value,divisor=1)=>({...col(key,vi,en,unit),min,max,value,divisor});
const thermal=setting('temperature','Nhiệt độ','Temperature','K',200,800,300);
const molar=setting('molarMass','Khối lượng mol','Molar mass','g/mol',2,40,28);
const rms=col('rms','Tốc độ căn quân phương','RMS speed','m/s');
export const molecularProtocols={
  kinetic:{
    name:['Động năng phân tử','Molecular kinetic energy'],
    parts:['gas','heater','velocity'],
    fields:[{...thermal,key:'temp',min:150,max:900},{...molar,key:'molar'}],
    columns:[col('temp','Nhiệt độ','Temperature','K'),col('energyZJ','Động năng trung bình','Mean kinetic energy','zJ'),rms],
    task:['Nạp mẫu khí vào buồng, gia nhiệt và đợi cân bằng. So động năng trung bình và tốc độ khi đổi nhiệt độ hoặc khối lượng mol.',
      'Load the gas chamber, heat it and wait for equilibrium. Compare mean kinetic energy and speed when temperature or molar mass changes.'],
    limit:['Khí lí tưởng, chỉ xét chuyển động tịnh tiến. 1 zJ bằng 10⁻²¹ J.',
      'Ideal gas and translational motion only. One zJ is 10⁻²¹ J.'],
  },
  maxwell_distribution:{
    name:['Phân bố tốc độ Maxwell–Boltzmann','Maxwell–Boltzmann speed distribution'],
    parts:['gas','heater','spectrum'],
    fields:[thermal,molar,setting('speed','Tốc độ đầu dò','Probe speed','m/s',0,2000,500)],
    columns:[col('speed','Tốc độ khảo sát','Speed','m/s'),col('density','Mật độ xác suất','Probability density','s/m'),
      col('mostProbable','Tốc độ tại đỉnh','Most probable speed','m/s'),rms],
    task:['Sau cân bằng, dời con trỏ trên phổ tốc độ. Tìm vị trí đỉnh rồi so với tốc độ căn quân phương.',
      'After equilibrium, sweep the speed-spectrum cursor. Find the peak and compare it with the RMS speed.'],
    limit:['Mật độ xác suất nhân với độ rộng khoảng mới cho xác suất trong khoảng hẹp. Trục đo từ 0 đến 2.000 m/s.',
      'Density times a narrow bin width approximates the bin probability. The displayed scale extends from 0 to 2,000 m/s.'],
  },
  two_level_boltzmann:{
    name:['Hai mức năng lượng và phân bố Boltzmann','Two-level Boltzmann distribution'],
    parts:['cell','heater','spectrum'],
    fields:[{...thermal,min:10,max:1000},setting('gap','Chênh năng lượng','Energy gap','meV',1,100,30),
      setting('degeneracy','Độ suy biến trên / dưới','Upper-to-lower degeneracy','',1,5,1)],
    columns:[col('temperature','Nhiệt độ','Temperature','K'),col('upper','Tỉ phần mức trên','Upper-level fraction'),
      col('ratio','Tỉ số số hạt','Population ratio'),col('mean','Năng lượng trung bình','Mean energy','meV')],
    task:['Lắp mẫu hai mức và bộ đọc, rồi làm nóng. So tỉ phần mức trên khi đổi ΔE hoặc độ suy biến.',
      'Fit the two-level cell and detector, then heat the sample. Compare the upper-level fraction for different gaps or degeneracies.'],
    limit:['Hai mức độc lập ở cân bằng nhiệt và tuân theo thống kê Boltzmann.',
      'Independent two-level systems in thermal equilibrium obey Boltzmann statistics.'],
  },
  brownian_motion:{
    name:['Chuyển động Brown và độ dời bình phương','Brownian motion and squared displacement'],
    parts:['sample','microscope','tracker'],
    fields:[setting('diffusion','Hệ số khuếch tán','Diffusion coefficient','µm²/s',1,50,10,10),
      setting('seed','Mẫu ngẫu nhiên','Random sample','',1,100,7),
      setting('t','Thời điểm con trỏ','Time cursor','s',0,100,20,10)],
    columns:[col('t','Thời điểm','Time','s'),col('sample','Độ dời bình phương mẫu','Squared displacement','µm²'),
      col('msd','Trung bình quần thể 6Dt','Ensemble mean 6Dt','µm²'),col('x','Độ dời x','x displacement','µm'),
      col('y','Độ dời y','y displacement','µm'),col('z','Độ dời z','z displacement','µm')],
    task:['Đặt lam mẫu và đầu theo dõi, đặt gốc rồi ghi một đường đi. Đổi mẫu ngẫu nhiên, giữ D và t để so với 6Dt.',
      'Fit the slide and tracker, mark the origin, then acquire a path. Reseed at the same D and t and compare with 6Dt.'],
    limit:['Vết nhìn từ trên chỉ chiếu hai chiều; số đo bình phương dùng cả ba tọa độ. 6Dt là trung bình quần thể.',
      'The top view projects onto two dimensions. Squared displacement includes all three coordinates. 6Dt is an ensemble mean.'],
  },
};
export const cellPieces={
  gas:['Ống khí','Gas cartridge'],heater:['Bộ gia nhiệt','Heater'],velocity:['Bộ đo vận tốc','Speed detector'],
  spectrum:['Máy phân tích','Analyzer'],cell:['Mẫu hai mức','Two-level cell'],sample:['Lam mẫu','Sample slide'],
  microscope:['Kính hiển vi','Microscope'],tracker:['Cảm biến theo dõi','Tracking sensor'],
};
const notice={
  fit:['Gắn đủ mẫu và dụng cụ vào vị trí đã đánh dấu.','Fit the specimen and instruments in their marked holders.'],
  focus:['Chỉnh nét và đặt gốc trước khi theo dõi hạt.','Focus the microscope and mark the origin before tracking.'],
  cool:['Dừng lượt trước khi thay mẫu hoặc thiết lập.','Stop the run before changing the specimen or settings.'],
  start:['Khởi động trước khi đọc.','Start the acquisition before reading.'],
  wait:['Đợi lượt đo hoàn thành.','Wait for the acquisition to finish.'],
  ready:['Lượt đo đã xong. Có thể đọc số.','The acquisition is complete. You can take the reading.'],
  read:['Đã lấy mẫu. Ghi kết quả vào sổ tay.','Reading captured. Record it in the notebook.'],
  invalid:['Thiết lập ngoài thang chia.','Setting outside the instrument scale.'],
};
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const round=n=>Number(n.toPrecision(8))||0;

function build(id){
  const def=molecularProtocols[id], brown=id==='brownian_motion', maxwell=id==='maxwell_distribution';
  const columns=[...def.columns,...def.fields.filter(f=>!def.columns.some(c=>c.key===f.key))], metric=def.columns[1];
  const initial=()=>({parts:Object.fromEntries(def.parts.map(k=>[k,false])),focus:false,mode:'idle',sampled:false,
    ...Object.fromEntries(def.fields.map(f=>[f.key,f.value]))});
  function equipment(s){
    if(!def.parts.every(part=>s.parts[part]))return 'fit';
    return brown&&!s.focus?'focus':null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===def.fields.length+4&&plain(s.parts)&&Object.keys(s.parts).length===def.parts.length&&
      def.parts.every(k=>typeof s.parts[k]==='boolean')&&typeof s.focus==='boolean'&&
      (!s.focus||brown&&def.parts.every(part=>s.parts[part]))&&typeof s.sampled==='boolean'&&
      ['idle','running','complete'].includes(s.mode)&&(!s.sampled||s.mode==='complete')&&(s.mode==='idle'||!equipment(s))&&
      def.fields.every(f=>bounded(s[f.key],f.min,f.max));
  }
  function observe(s,overrides={}){
    const conf={...Object.fromEntries(def.fields.map(f=>[f.key,s[f.key]/f.divisor])),...overrides};
    const q=evaluate(id,conf);
    return {...conf,...q,...(id==='kinetic'?{energyZJ:q.energy*1e21}:{})};
  }
  function measure(s){
    if(!validate(s)||!s.sampled)return null;
    const m=observe(s);
    return Object.fromEntries(columns.map(c=>[c.key,round(m[c.key])]));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:notice.invalid};
    const update=(delta,key)=>({state:{...s,sampled:false,...delta},...(key?{message:notice[key]}:{})});
    switch(a.type){
      case 'miss':return {message:notice.fit};
      case 'fit':
        if(def.parts.includes(a.part))return s.mode==='running'?{message:notice.cool}:
          update({parts:{...s.parts,[a.part]:!s.parts[a.part]},mode:'idle',focus:false});
        break;
      case 'focus':
        if(brown){
          if(s.mode==='running')return {message:notice.cool};
          return def.parts.every(k=>s.parts[k])?update({focus:!s.focus,mode:'idle'}):{message:notice.fit};
        }
        break;
      case 'adjust':{
        const f=def.fields.find(f=>f.key===a.key);
        if(f&&bounded(a.value,f.min,f.max)){
          if(s.mode==='running')return {message:notice.cool};
          const cursor=(brown&&f.key==='t')||(maxwell&&f.key==='speed');
          return update({[f.key]:a.value,mode:cursor?s.mode:'idle'});
        }
        break;
      }
      case 'start':
        if(s.mode==='running')return update({mode:'idle'});
        return equipment(s)?{message:notice[equipment(s)]}:update({mode:'running'});
      case 'complete':
        if(s.mode==='running')return update({mode:'complete'},'ready');
        break;
      case 'read':
        if(equipment(s))return {message:notice[equipment(s)]};
        if(s.mode!=='complete')return {message:notice[s.mode==='idle'?'start':'wait']};
        return update({sampled:true},'read');
    }
    return {message:notice.invalid};
  }
  function mount(host,{t,dispatch,getState,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const displayMs=1700;
    let startedAt=0;
    function progress(){
      const s=getState();
      if(s.mode==='complete')return brown?s.t/100:1;
      return s.mode==='running'?Math.min(1,(labTime.performance.now()-startedAt)/displayMs):0;
    }
    const events=new AbortController(),signal=events.signal;
    const actions={focus:['Đặt gốc','Mark origin'],start:brown?['Theo dõi hạt','Track particle']:['Đo cân bằng','Acquire equilibrium'],
      read:['Đọc số','Read']};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    host.innerHTML=`<div class="practice-force-table" data-molecular-cell-stage>
      <svg viewBox="0 0 352 100" role="img" aria-label="${t(def.name)}">
        <rect width="352" height="100" rx="10" fill="#19384f"/>
        <text x="176" y="25" fill="#ecf7ff" text-anchor="middle" font-size="15">${t(def.name)}</text>
        <rect x="100" y="39" width="152" height="48" rx="12" stroke="#6de6d6" fill="#2b5872"/>
        <circle r="5" fill="#ffc573" cx="134" cy="60"/><circle r="6" fill="#ffc573" cx="171" cy="65"/>
        <circle r="4" fill="#ffc573" cx="213" cy="55"/>
      </svg>
      <div class="practice-force-controls" data-molecular-cell-controls>
        ${def.parts.map(k=>`<button type="button" data-molecule-part="${k}">${t(cellPieces[k])}</button>`).join('')}
        ${def.fields.map(f=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input type="number" data-molecule-setting="${f.key}"
          min="${f.min/f.divisor}" max="${f.max/f.divisor}" step="${1/f.divisor}"></label>`).join('')}
        ${Object.entries(actions).filter(([k])=>brown||k!=='focus').map(([k,copy])=>`<button type="button" data-molecule-action="${k}">${t(copy)}</button>`).join('')}
      </div><output data-molecule-output></output></div>`;
    const controls=host.querySelector('[data-molecular-cell-controls]');
    let timer;
    function paint(s){
      for(const b of controls.querySelectorAll('[data-molecule-part]'))b.setAttribute('aria-pressed',String(s.parts[b.dataset.moleculePart]));
      controls.querySelector('[data-molecule-action=start]').setAttribute('aria-pressed',String(s.mode==='running'));
      if(brown)controls.querySelector('[data-molecule-action=focus]').setAttribute('aria-pressed',String(s.focus));
      for(const input of controls.querySelectorAll('[data-molecule-setting]')){
        const f=def.fields.find(f=>f.key===input.dataset.moleculeSetting);
        if(input.ownerDocument.activeElement!==input)input.value=s[f.key]/f.divisor;
      }
      if(s.mode==='running'&&!timer){
        startedAt=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=undefined;dispatch({type:'complete'});},displayMs);
      }else if(s.mode!=='running'&&timer){labTime.clearTimeout(timer);timer=undefined;}
      const row=measure(s);
      host.querySelector('[data-molecule-output]').textContent=row?fmt.format(row[metric.key])+(metric.unit?' '+metric.unit:''):'—';
    }
    controls.addEventListener('click',event=>{
      const b=event.target.closest('button'),part=b?.dataset.moleculePart,action=b?.dataset.moleculeAction;
      if(part)dispatch({type:'fit',part});
      if(action)dispatch({type:action});
    },{signal});
    controls.addEventListener('change',event=>{
      const input=event.target,f=def.fields.find(f=>f.key===input.dataset.moleculeSetting);
      if(f){dispatch({type:'adjust',key:f.key,value:Math.round(input.valueAsNumber*f.divisor)});input.value=getState()[f.key]/f.divisor;}
    },{signal});
    paint(getState());
    return {paint,progress,destroy(){labTime.clearTimeout(timer);events.abort();}};
  }
  return {id,name:def.name,columns,initial,validate,apply,observe,measure,mount,task:def.task,limitations:def.limit,
    prompt:['Lắp mẫu và đầu đo rồi thực hiện một lượt. Chờ thiết bị lấy mẫu, đọc và ghi để so sánh.',
      'Fit the specimen and detector, run an acquisition, then read and record the measurement.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}

export const kineticPractice=build('kinetic');
export const maxwell_distributionPractice=build('maxwell_distribution');
export const two_level_boltzmannPractice=build('two_level_boltzmann');
export const brownian_motionPractice=build('brownian_motion');
