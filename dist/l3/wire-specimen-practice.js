import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const setting=(key,vi,en,unit,min,max,value,divisor=1)=>({...col(key,vi,en,unit),min,max,value,divisor});
export const wireProtocols={
  elastic_modulus:{
    name:['Kéo dãn một sợi dây','Extension of a wire'],
    tools:['source','sensor'],keys:['wire','frame'],mode:'load',
    fields:[setting('force','Lực kéo','Tension','N',0,30,0),setting('length','Chiều dài đầu','Initial length','m',20,200,100,100),
      setting('area','Tiết diện','Cross section','mm²',10,200,50,100),setting('young','Môđun Young','Young modulus','GPa',10,200,100)],
    columns:[col('force','Lực kéo','Tension','N'),col('extension','Độ dãn','Extension','mm'),
      col('stress','Ứng suất','Stress','MPa'),col('strain','Biến dạng tương đối','Strain','µε')],
    task:['Kẹp dây, gắn đầu đo và đặt mốc khi chưa treo tải. Đo độ dãn ở hai lực, sau đó thử dây dày hơn.',
      'Clamp the wire, fit and zero the extensometer under zero load. Measure extension at two loads and repeat with a thicker wire.'],
    limit:['Dây đồng nhất, tiết diện đều, làm việc trong miền đàn hồi tuyến tính.',
      'Uniform cross section and linear elastic response.'],
  },
  resistivity:{
    name:['Điện trở của dây dẫn','Resistance of a conducting wire'],
    tools:['source','sensor'],keys:['wire','frame'],mode:'powered',
    fields:[setting('length','Chiều dài dây','Wire length','m',5,200,50,10),
      setting('area','Tiết diện','Cross section','mm²',5,100,20,100),
      setting('rho','Điện trở suất','Resistivity','µΩ·m',10,1200,17,1000),
      setting('u','Nguồn điện','Supply voltage','V',0,90,10,10)],
    columns:[col('length','Chiều dài dây','Wire length','m'),col('resistance','Điện trở','Resistance','Ω'),
      col('i','Dòng qua dây','Wire current','A'),col('power','Công suất trên dây','Wire power','W')],
    task:['Kẹp mẫu dây và đặt hai que đo qua đoạn mẫu. Bật nguồn để đo U và I, rồi đổi chiều dài hoặc tiết diện.',
      'Clamp the wire and place both leads across the specimen. Turn on the source, read U and I, then vary length or cross section.'],
    limit:['Mẫu tuân theo định luật Ohm. Bỏ điện trở tiếp xúc và thay đổi nhiệt độ của dây.',
      'Ohmic sample. Contact resistance and heating are neglected.'],
  },
  wire_stretch:{
    name:['Kéo dây dẫn khi thể tích không đổi','Drawing a wire at constant volume'],
    tools:['source','sensor'],keys:['wire','die'],mode:'stretch',
    fields:[setting('factor','Tỉ số chiều dài','Length ratio','',10,40,10,10),
      setting('base','Điện trở ban đầu','Initial resistance','Ω',1,40,10,2)],
    columns:[col('factor','Tỉ số chiều dài','Length ratio'),col('resistance','Điện trở sau kéo','Resistance after drawing','Ω'),
      col('area','Tỉ số tiết diện','Area ratio'),col('ratio','Tỉ số điện trở','Resistance ratio')],
    task:['Lắp khuôn kéo, đo mẫu chưa kéo rồi chỉnh chiều dài bằng tay cầm. Chờ khóa kẹp và so tỉ số điện trở.',
      'Fit the drawing die and measure the undrawn sample. Draw the wire with its handle, lock it, and compare resistance ratios.'],
    limit:['Vật liệu giữ nguyên điện trở suất và thể tích. Mẫu dài lên bao nhiêu thì tiết diện giảm theo tỉ lệ nghịch.',
      'Material resistivity and volume stay constant. Cross section is inversely proportional to length.'],
  },
};
export const toolNames={
  wire:['Mẫu dây','Wire specimen'],frame:['Giá giữ','Fixture'],die:['Khuôn kéo','Drawing die'],
  source:['Nguồn / tải','Source / load'],sensor:['Bộ đo','Meter'],
};
const messages={
  fit:['Gắn đủ mẫu dây, giá và dụng cụ.','Fit the wire, fixture and instruments.'],
  drop:['Đưa dụng cụ vào vị trí được đánh dấu trên giá.','Place the part in its marked holder.'],
  zero:['Đặt mốc ở lực kéo 0 N.','Zero the extensometer with no applied force.'],
  unload:['Hạ tải xuống 0 N trước khi tháo dây hoặc đặt mốc.','Remove the load before removing the specimen or zeroing.'],
  off:['Tắt nguồn trước khi đổi que hoặc mẫu dây.','Turn off the source before changing leads or the specimen.'],
  leads:['Đặt hai que vào hai đầu khác nhau của đoạn dây.','Connect the two leads to opposite ends of the specimen.'],
  power:['Bật nguồn rồi đọc U và I.','Turn on the source before reading U and I.'],
  tension:['Giữ kẹp dây ở vị trí mới trước khi đọc.','Lock the specimen at its new length before reading.'],
  zeroV:['Cần hiệu điện thế khác 0 để xác định điện trở bằng U/I.','Use a nonzero voltage to determine resistance from U/I.'],
  read:['Đã lấy mẫu. Ghi số đo để so sánh các lượt.','Reading captured. Record it to compare trials.'],
  range:['Thiết lập ngoài thang của dụng cụ.','Setting outside the instrument range.'],
};
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const range=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const positions=['off','A','B'];
const rounded=n=>Number(n.toPrecision(8))||0;

function build(id){
  const def=wireProtocols[id], load=def.mode==='load', power=def.mode==='powered', stretch=def.mode==='stretch';
  const parts=[...def.keys,...def.tools], columns=[...def.columns,...def.fields.filter(f=>!def.columns.some(c=>c.key===f.key))];
  const initial=()=>({parts:Object.fromEntries(parts.map(k=>[k,false])),lead1:'off',lead2:'off',live:false,zero:false,
    locked:false,sampled:false,...Object.fromEntries(def.fields.map(f=>[f.key,f.value]))});
  const mounted=s=>parts.every(p=>s.parts[p]);
  const wired=s=>s.lead1!=='off'&&s.lead2!=='off'&&s.lead1!==s.lead2;
  function fault(s){
    if(!mounted(s))return 'fit';
    if(load)return s.zero?null:'zero';
    if(!wired(s))return 'leads';
    if(stretch)return s.locked?null:'tension';
    return !s.live?'power':s.u===0?'zeroV':null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===def.fields.length+7&&plain(s.parts)&&Object.keys(s.parts).length===parts.length&&
      parts.every(p=>typeof s.parts[p]==='boolean')&&positions.includes(s.lead1)&&positions.includes(s.lead2)&&
      ['live','zero','locked','sampled'].every(p=>typeof s[p]==='boolean')&&
      def.fields.every(f=>range(s[f.key],f.min,f.max))&&(!s.live||power&&mounted(s)&&wired(s))&&
      (!s.zero||load&&mounted(s))&&(!s.locked||stretch&&mounted(s))&&(!s.sampled||!fault(s));
  }
  function observe(s){
    const config=Object.fromEntries(def.fields.map(f=>[f.key,s[f.key]/f.divisor])),raw=evaluate(id,config);
    return Object.fromEntries(columns.map(c=>[c.key,rounded(raw[c.key]??config[c.key])]));
  }
  const measure=s=>validate(s)&&s.sampled?observe(s):null;
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:messages.range};
    const update=(delta,msg)=>({state:{...s,sampled:false,...delta},...(msg?{message:messages[msg]}:{})});
    switch(a.type){
      case 'miss':
        return {message:messages.drop};
      case 'mount':
        if(parts.includes(a.part)){
          if(s.live)return {message:messages.off};
          if(load&&s.force)return {message:messages.unload};
          return update({parts:{...s.parts,[a.part]:!s.parts[a.part]},zero:false,locked:false});
        }
        break;
      case 'lead':
        if(!load&&['lead1','lead2'].includes(a.key)&&positions.includes(a.port)){
          if(s.live)return {message:messages.off};
          return update({[a.key]:a.port});
        }
        break;
      case 'adjust':{
        const f=def.fields.find(f=>f.key===a.key);
        if(f&&range(a.value,f.min,f.max)){
          if(load&&f.key==='force'&&(!mounted(s)||!s.zero))return {message:messages[mounted(s)?'zero':'fit']};
          if(load&&f.key!=='force'&&s.force)return {message:messages.unload};
          if(power&&f.key!=='u'&&s.live)return {message:messages.off};
          return update({[f.key]:a.value,...(stretch?{locked:false}:{}),...(load&&f.key!=='force'?{zero:false}:{})});
        }
        break;
      }
      case 'zero':
        if(load)return !mounted(s)?{message:messages.fit}:s.force?{message:messages.unload}:update({zero:true});
        break;
      case 'power':
        if(power)return s.live?update({live:false}):!mounted(s)?{message:messages.fit}:
          !wired(s)?{message:messages.leads}:update({live:true});
        break;
      case 'lock':
        if(stretch)return !mounted(s)?{message:messages.fit}:update({locked:!s.locked});
        break;
      case 'read':{
        const problem=fault(s);
        return problem?{message:messages[problem]}:update({sampled:true},'read');
      }
    }
    return {message:messages.range};
  }
  function mount(host,{getState,dispatch,t}){
    const events=new AbortController(),signal=events.signal;
    const tool=load?'zero':power?'power':'lock';
    const actions={zero:['Đặt mốc','Zero'],power:['Nguồn','Power'],lock:['Khóa kẹp','Lock clamp'],read:['Đọc số','Read']};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6}), metric=def.columns[1];
    host.innerHTML=`<div class="practice-force-table" data-wire-specimen-stage>
      <svg viewBox="0 0 350 102" role="img" aria-label="${t(def.name)}">
        <rect width="350" height="102" rx="12" fill="#1d3e55"/>
        <rect x="48" y="55" width="17" height="29" fill="#accbd4"/><rect x="285" y="55" width="17" height="29" fill="#accbd4"/>
        <path d="M66 69H283" stroke="#ffa74e" stroke-width="4"/>
        <text x="175" y="31" text-anchor="middle" fill="#f8faff" font-size="15">${t(def.name)}</text>
      </svg>
      <div class="practice-force-controls" data-wire-specimen-controls>
        ${parts.map(k=>`<button type="button" data-wire-specimen-mount="${k}">${t(toolNames[k])}</button>`).join('')}
        ${def.fields.map(f=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input type="number" min="${f.min/f.divisor}"
          max="${f.max/f.divisor}" step="${1/f.divisor}" data-wire-specimen-setting="${f.key}"></label>`).join('')}
        ${load?'':['lead1','lead2'].map((k,i)=>`<label>${t(['Que đo','Lead'])} ${i+1}<select data-wire-specimen-lead="${k}">
          ${positions.map(p=>`<option value="${p}">${p==='off'?t(['Rời','Off']):p}</option>`).join('')}</select></label>`).join('')}
        ${[tool,'read'].map(k=>`<button type="button" data-wire-specimen-action="${k}">${t(actions[k])}</button>`).join('')}
      </div><output data-wire-specimen-value></output></div>`;
    const controls=host.querySelector('[data-wire-specimen-controls]');
    function paint(s){
      for(const b of controls.querySelectorAll('[data-wire-specimen-mount]'))b.setAttribute('aria-pressed',String(s.parts[b.dataset.wireSpecimenMount]));
      controls.querySelector(`[data-wire-specimen-action=${tool}]`).setAttribute('aria-pressed',String(s[load?'zero':power?'live':'locked']));
      for(const input of controls.querySelectorAll('[data-wire-specimen-setting]')){
        const f=def.fields.find(f=>f.key===input.dataset.wireSpecimenSetting);
        if(input.ownerDocument.activeElement!==input)input.value=s[f.key]/f.divisor;
      }
      for(const select of controls.querySelectorAll('[data-wire-specimen-lead]')){
        select.value=s[select.dataset.wireSpecimenLead];
        select.disabled=s.live;
      }
      const row=measure(s);
      host.querySelector('[data-wire-specimen-value]').textContent=row?fmt.format(row[metric.key])+' '+metric.unit:'—';
    }
    controls.addEventListener('click',event=>{
      const button=event.target.closest('button'), part=button?.dataset.wireSpecimenMount, action=button?.dataset.wireSpecimenAction;
      if(part)dispatch({type:'mount',part});
      if(action)dispatch({type:action});
    },{signal});
    controls.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.wireSpecimenSetting,lead=input.dataset.wireSpecimenLead;
      const f=def.fields.find(f=>f.key===key);
      if(f){dispatch({type:'adjust',key,value:Math.round(input.valueAsNumber*f.divisor)});input.value=getState()[key]/f.divisor;}
      if(lead){dispatch({type:'lead',key:lead,port:input.value});input.value=getState()[lead];}
    },{signal});
    paint(getState());
    return {paint,destroy(){events.abort();}};
  }
  return {id,name:def.name,columns,initial,validate,apply,observe,measure,mount,task:def.task,limitations:def.limit,
    prompt:['Lắp mẫu dây vào giá. Điều chỉnh tải hoặc chiều dài và đọc đồng hồ trên bàn.',
      'Fit the wire specimen. Adjust its load or length and read the bench meter.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}

export const elastic_modulusPractice=build('elastic_modulus');
export const resistivityPractice=build('resistivity');
export const wire_stretchPractice=build('wire_stretch');
