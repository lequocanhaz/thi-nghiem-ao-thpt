import {evaluate} from '../models.js?v=74';

const words=(vi,en)=>[vi,en];
const column=(key,vi,en,unit='')=>({key,label:words(vi,en),unit});
const field=(vi,en,min,max,initial,scale=1)=>({label:words(vi,en),min,max,initial,scale});
const wavelength=field('Bước sóng (nm)','Wavelength (nm)',400,700,550);
const mountPoints={
  source:words('Nguồn sáng','Light source'),
  splitter:words('Gương chia chùm','Beam splitter'),
  armA:words('Gương chuẩn','Reference mirror'),
  armB:words('Gương di động','Moving mirror'),
  detector:words('Đầu dò quang','Photodetector'),
};
const commonParts=['source','splitter','armA','armB','detector'];
const phaseStates=['ready','scanning','scanned','sampled'];
export const interferometerLabs={
  michelson:{
    name:words('Giao thoa kế Michelson','Michelson interferometer'),
    fields:{mirror:field('Độ dịch gương (µm)','Mirror displacement (µm)',0,300,100,100),wavelength},
    parts:commonParts,kind:'michelson',
    task:words('Đặt mốc khi hai nhánh bằng nhau. Dịch gương nửa bước sóng và đếm số chu kì đi qua đầu dò.',
      'Set the reference with equal arms. Move the mirror by half a wavelength and count how many fringe cycles cross the detector.'),
    limit:words('Nguồn đơn sắc kết hợp. Bỏ rung và suy hao. Phần lẻ của số chu kì thể hiện pha tại đầu dò.',
      'Coherent monochromatic source with no vibration or losses. Fractional cycles represent phase at the detector.'),
    columns:[column('mirrorUm','Độ dịch gương','Mirror displacement','µm'),column('fringes','Số chu kì vân','Fringe cycles'),
      column('wavelengthNm','Bước sóng','Wavelength','nm'),column('pathUm','Chênh quang lộ','Optical path difference','µm'),
      column('intensity','Cường độ chuẩn hóa','Normalized intensity')],
  },
  fabry_perot:{
    name:words('Khoang Fabry–Pérot và nhiều chùm truyền','Fabry–Pérot cavity and multiple beams'),
    fields:{gap:field('Khe gương (µm)','Mirror spacing (µm)',10,300,100,100),
      reflectivity:field('Hệ số phản xạ từng gương','Reflectivity of each mirror',10,80,60,100),wavelength},
    parts:['source','armA','armB','detector'],kind:'cavity',
    task:words('Căn hai gương song song. Tìm đỉnh truyền khi thay khe. Đổi hệ số phản xạ rồi so cực tiểu và khoảng phổ tự do.',
      'Align the mirrors in parallel. Find transmission peaks while changing spacing. Change reflectivity and compare the minimum and free spectral range.'),
    limit:words('Hai gương giống nhau không hấp thụ, giữa gương là không khí và ánh sáng tới vuông góc.',
      'Identical lossless mirrors separated by air, at normal incidence.'),
    columns:[column('gapUm','Khe gương','Mirror spacing','µm'),column('transmission','Hệ số truyền','Transmission'),
      column('reflectivity','Hệ số phản xạ','Mirror reflectivity'),column('wavelengthNm','Bước sóng','Wavelength','nm'),
      column('minimumTransmission','Cực tiểu truyền','Minimum transmission'),column('freeRangeTHz','Khoảng phổ tự do','Free spectral range','THz')],
  },
  fringe_visibility:{
    name:words('Độ tương phản vân và độ kết hợp','Fringe visibility and coherence'),
    fields:{path:field('Chênh quang lộ (mm)','Optical path difference (mm)',0,100,30,10),
      coherence:field('Chiều dài kết hợp (mm)','Coherence length (mm)',10,50,20,10),
      ratio:field('Tỉ số cường độ chùm 2/1','Arm 2-to-1 intensity ratio',1,40,10,10)},
    parts:commonParts,kind:'visibility',
    task:words('Quét một chu kì ở hai chênh quang lộ. Đọc cực đại, cực tiểu và so độ tương phản; sau đó thử giảm cường độ một nhánh.',
      'Scan one cycle at two path differences. Use the maximum and minimum to compare visibility, then attenuate one arm.'),
    limit:words('Bậc kết hợp Gaussian, hai chùm cùng phân cực. Cường độ được chuẩn hóa theo tổng cường độ riêng.',
      'Gaussian coherence, with the same polarization in both arms. Intensity is normalized to the sum of the individual beams.'),
    columns:[column('pathMM','Chênh quang lộ','Optical path difference','mm'),column('visibility','Độ tương phản','Visibility'),
      column('coherenceMM','Chiều dài kết hợp','Coherence length','mm'),column('ratio','Tỉ số cường độ','Intensity ratio'),
      column('maximum','Cực đại chuẩn hóa','Normalized maximum'),column('minimum','Cực tiểu chuẩn hóa','Normalized minimum')],
  },
};
const notices={
  source:words('Đặt nguồn sáng lên ray trước.','Fit the light source on the rail first.'),
  splitter:words('Lắp gương chia chùm vào giao điểm hai nhánh.','Fit the beam splitter at the junction between the two arms.'),
  armA:words('Lắp gương thứ nhất.','Fit the first mirror.'),
  armB:words('Lắp gương thứ hai.','Fit the second mirror.'),
  detector:words('Đặt đầu dò vào giá nhận tín hiệu.','Fit the detector to its receiver mount.'),
  align:words('Căn quang cụ để tia tới đầu dò.','Align the optics so the beams reach the detector.'),
  cavity:words('Căn hai mặt gương song song và vuông với trục tia.','Align both mirrors parallel to each other and perpendicular to the beam axis.'),
  power:words('Bật nguồn trước khi đo.','Switch on the source before measuring.'),
  zero:words('Đưa gương về vạch 0 rồi đặt mốc hai nhánh.','Move the mirror to the zero mark and reference the two arms.'),
  scan:words('Quét ít nhất một chu kì để tìm cực đại và cực tiểu.','Scan at least one cycle to find the maximum and minimum.'),
  scanning:words('Đang quét một chu kì. Đợi máy đo hoàn tất.','Scanning one cycle. Wait for the instrument.'),
  scanned:words('Đã xác định cực đại và cực tiểu. Đọc bộ đo.','Maximum and minimum identified. Read the instrument.'),
  ready:words('Có thể đọc đầu dò.','The detector is ready to read.'),
  result:words('Đã đọc. Có thể ghi số vào sổ.','Reading captured. It can be recorded in the notebook.'),
  invalid:words('Thiết lập ngoài thang của dụng cụ.','This setting is outside the instrument range.'),
  broad:words('Cực tiểu trên nửa cực đại, nên không xác định độ tinh tế theo độ rộng nửa cực đại.',
    'The minimum exceeds half of the maximum, so half-maximum finesse is undefined.'),
};
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const inside=(v,f)=>Number.isInteger(v)&&v>=f.min&&v<=f.max;
const round=(v,places)=>Number(v.toFixed(places))||0;

export function interferometerObservation(id,s){
  const fields=Object.entries(interferometerLabs[id].fields);
  return evaluate(id,Object.fromEntries(fields.map(([key,f])=>[key,s[key]/f.scale])));
}

export function interferometerSignal(id,s,phase,result=interferometerObservation(id,s)){
  if(id==='fringe_visibility')return 1+result.visibility*Math.cos(phase*2*Math.PI);
  if(id==='michelson')return (1+Math.cos(2*Math.PI*(result.fringes+phase)))/2;
  const coefficient=4*result.reflectivity/(1-result.reflectivity)**2;
  return 1/(1+coefficient*Math.sin(Math.PI*(2000*result.gap/result.wavelength+phase))**2);
}

export function buildInterferometer(id){
  const spec=interferometerLabs[id], isMichelson=spec.kind==='michelson', cavity=spec.kind==='cavity', visibility=spec.kind==='visibility';
  const fields=Object.entries(spec.fields);
  const labels=Object.fromEntries(spec.parts.map(key=>[key,cavity&&key==='armA'?words('Gương vào','Input mirror'):
    cavity&&key==='armB'?words('Gương ra','Output mirror'):mountPoints[key]]));
  const initial=()=>({aligned:false,lit:false,zero:false,phase:'ready',
    ...Object.fromEntries(spec.parts.map(key=>[key,false])),
    ...Object.fromEntries(fields.map(([key,f])=>[key,f.initial]))});
  function missing(s){return spec.parts.find(key=>!s[key]);}
  function beforeMeasure(s){
    return missing(s)??(!s.aligned?cavity?'cavity':'align':!s.lit?'power':isMichelson&&!s.zero?'zero':null);
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===4+spec.parts.length+fields.length&&
      [...spec.parts,'aligned','lit','zero'].every(key=>typeof s[key]==='boolean')&&fields.every(([key,f])=>inside(s[key],f))&&
      phaseStates.includes(s.phase)&&(visibility||s.phase==='ready'||s.phase==='sampled')&&
      (!s.aligned||!missing(s))&&(!s.lit||s.source)&&(!s.zero||isMichelson&&s.aligned&&s.lit)&&
      (s.phase==='ready'||!beforeMeasure(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:notices.invalid};
    if(s.phase==='scanning')return a.type==='finish'?{state:{...s,phase:'scanned'},message:notices.scanned}:{message:notices.scanning};
    const update=patch=>({state:{...s,...patch,phase:'ready'}});
    switch(a.type){
      case 'fit':
        if(!spec.parts.includes(a.part))break;
        return update({[a.part]:!s[a.part],aligned:false,zero:false,...(a.part==='source'?{lit:false}:{})});
      case 'setting':
        if(Object.hasOwn(spec.fields,a.key)&&inside(a.value,spec.fields[a.key]))return update({[a.key]:a.value});
        break;
      case 'align': {
        const part=missing(s);
        return part?{message:notices[part]}:update({aligned:!s.aligned,zero:false});
      }
      case 'power':return s.source?update({lit:!s.lit,zero:false}):{message:notices.source};
      case 'zero':
        if(!isMichelson)break;
        if(!s.aligned||!s.lit)return {message:notices[beforeMeasure(s)??'align']};
        return s.mirror===0?update({zero:true}):{message:notices.zero};
      case 'scan':{
        if(!visibility)break;
        const reason=beforeMeasure(s);
        return reason?{message:notices[reason]}:{state:{...s,phase:'scanning'},message:notices.scanning};
      }
      case 'read':{
        const reason=beforeMeasure(s);
        if(reason)return {message:notices[reason]};
        if(visibility&&s.phase==='ready')return {message:notices.scan};
        return {state:{...s,phase:'sampled'},message:notices.result};
      }
    }
    return {message:notices.invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='sampled')return null;
    const r=interferometerObservation(id,s);
    if(isMichelson)return {mirrorUm:r.mirror,fringes:round(r.fringes,7),wavelengthNm:r.wavelength,pathUm:round(r.path,4),intensity:round(r.intensity,8)};
    if(cavity)return {gapUm:r.gap,transmission:round(r.transmission,8),reflectivity:r.reflectivity,wavelengthNm:r.wavelength,
      minimumTransmission:round(((1-r.reflectivity)/(1+r.reflectivity))**2,8),freeRangeTHz:round(r.freeRange,6)};
    const min=r.minimum,max=r.maximum;
    return {pathMM:r.path,visibility:round((max-min)/(max+min),8),coherenceMM:r.coherence,ratio:r.ratio,
      maximum:round(max,8),minimum:round(min,8)};
  }
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const page=host.ownerDocument.defaultView,abort=new page.AbortController(),opts={signal:abort.signal};
    const number=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:7});
    const button=(type,copy)=>`<button type="button" data-ilo-action="${type}">${t(copy)}</button>`;
    host.innerHTML=`<div class="interferometer-lab-controls">
      <div class="interferometer-lab-stage"><svg viewBox="0 0 400 180" role="img" aria-label="${t(spec.name)}">
        <rect width="400" height="180" rx="12" fill="#183e53"/><path d="M30 133H370" stroke="#82a6b7" stroke-width="7"/>
        <rect data-ilo-source x="39" y="68" width="47" height="40" rx="7" fill="#e0a54c"/>
        ${cavity?'':'<path data-ilo-splitter d="M179 91l32-32" stroke="#7be2da" stroke-width="5"/>'}
        <path data-ilo-arm-a stroke="#a7d0e2" stroke-width="8"/><path data-ilo-arm-b stroke="#dcf3f8" stroke-width="8"/>
        <circle data-ilo-detector cx="349" cy="76" r="13" fill="#79c4da"/>
        <path data-ilo-rays stroke="#ffc65d" fill="none" stroke-width="3"/>
      </svg></div>
      <div class="interferometer-lab-row">
        ${Object.entries(labels).map(([key,copy])=>`<button type="button" data-ilo-fit="${key}">${t(copy)}</button>`).join('')}
        ${button('align',cavity?words('Căn hai gương','Align both mirrors'):words('Căn hai nhánh','Align both arms'))}
        ${button('power',words('Nguồn','Power'))}
        ${isMichelson?button('zero',words('Đặt mốc','Set reference')):''}
        ${visibility?button('scan',words('Quét một chu kì','Scan one cycle')):''}
        ${button('read',words('Đọc đầu dò','Read detector'))}
      </div>
      <div class="interferometer-lab-row interferometer-lab-fields">
        ${fields.map(([key,f])=>`<label>${t(f.label)} <input type="number" min="${f.min/f.scale}" max="${f.max/f.scale}"
          step="${1/f.scale}" data-ilo-setting="${key}"></label>`).join('')}
      </div><output data-ilo-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const controls=[...host.querySelectorAll('[data-ilo-setting]')];
    let timer=null,start=0;
    const progress=()=>timer===null?(getState().phase==='ready'?0:1):Math.min(1,(labTime.performance.now()-start)/1050);
    function paint(s){
      const scanning=s.phase==='scanning';
      if(scanning&&timer===null){
        start=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=null;dispatch({type:'finish'});},1050);
      }else if(!scanning&&timer!==null){labTime.clearTimeout(timer);timer=null;}
      for(const b of host.querySelectorAll('[data-ilo-fit],[data-ilo-action]')){
        b.disabled=scanning;
        const toggles={align:'aligned',power:'lit',zero:'zero'};
        const part=b.dataset.iloFit??toggles[b.dataset.iloAction];
        if(part)b.setAttribute('aria-pressed',String(s[part]));
      }
      for(const input of controls){
        input.disabled=scanning;
        const key=input.dataset.iloSetting;
        if(input!==page.document.activeElement)input.value=s[key]/spec.fields[key].scale;
      }
      for(const part of spec.parts){
        const node=q('[data-ilo-'+part.replace(/[A-B]/g,char=>'-'+char.toLowerCase())+']');
        node.style.opacity=s[part]?'1':'.18';
      }
      q('[data-ilo-arm-a]').setAttribute('d',cavity?'M150 50V100':'M165 29H224');
      const pos=cavity?180+s.gap*.38:255+(isMichelson?s.mirror*.20:s.path*.58);
      q('[data-ilo-arm-b]').setAttribute('d','M'+pos+' 48V105');
      q('[data-ilo-rays]').setAttribute('d',s.lit&&s.aligned?cavity?'M85 76H349':
        'M85 76H'+pos+'M195 29V124':'');
      const row=measure(s), result=spec.columns[1], report=beforeMeasure(s), obs=cavity?interferometerObservation(id,s):null;
      q('[data-ilo-status]').textContent=row? t(result.label)+' '+number.format(row[result.key])+(result.unit?' '+result.unit:'')+
          (cavity?(obs.finesse===null?' · '+t(notices.broad):' · '+t(words('Độ tinh tế','Finesse'))+' '+number.format(obs.finesse)):''):
        t(notices[report??(scanning?'scanning':s.phase==='scanned'?'scanned':visibility?'scan':'ready')]);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.iloFit)dispatch({type:'fit',part:b.dataset.iloFit});
      else if(b?.dataset.iloAction)dispatch({type:b.dataset.iloAction});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.iloSetting;
      if(!Object.hasOwn(spec.fields,key))return;
      const {scale}=spec.fields[key];
      dispatch({type:'setting',key,value:Math.round(input.valueAsNumber*scale)});
      input.value=getState()[key]/scale;
    },opts);
    paint(getState());
    return {paint,progress,destroy(){abort.abort();if(timer!==null)labTime.clearTimeout(timer);}};
  }
  return {id,name:spec.name,columns:spec.columns,initial,validate,apply,measure,mount,task:spec.task,
    prompt:words('Lắp nguồn, gương và đầu dò, căn chỉnh rồi đọc tín hiệu. Chỉnh các phần quang học ngay trên bàn.',
      'Fit the source, mirrors and detector, align them, and measure the signal. Adjust the optics directly on the bench.'),
    limitations:spec.limit,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===spec.columns.length&&spec.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const michelsonPractice=buildInterferometer('michelson');
export const fabry_perotPractice=buildInterferometer('fabry_perot');
export const fringe_visibilityPractice=buildInterferometer('fringe_visibility');
