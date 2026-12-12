import {evaluate} from '../models.js?v=74';

const field=(key,label,unit,min,max,initial,scale=1)=>({key,label,unit,min,max,initial,scale});
const column=(key,label,unit='')=>({key,label,unit});
const current=field('current',['Dòng điện','Current'],'A',1,50,20,10);
const radius=field('radius',['Bán kính','Radius'],'m',5,40,15,100);
const axial=column('field',['Từ trường','Magnetic field'],'µT');
const center=column('center',['Trường ở tâm','Field at center'],'µT');
const ratio=column('ratio',['Tỉ số','Ratio']);
const probeColumn=column('distance',['Vị trí đầu dò','Probe position'],'m');

export const fieldGeometry={
  loop_axis:{
    name:['Từ trường trên trục vòng dây tròn','Magnetic field on a circular coil axis'],
    parts:['loop'],probe:[-50,50,10],fields:[current,radius],results:[axial,center,ratio],
    task:['Lắp vòng dây rồi dò từ trường ở tâm và hai phía. So sánh các cặp vị trí đối xứng.',
      'Fit the coil, then probe the center and both sides. Compare readings at symmetric positions.'],
    limits:['Vòng dây mỏng 100 vòng trong không khí. Đầu dò chỉ khảo sát thành phần trên trục.',
      'Thin 100-turn air coil. The probe measures the on-axis component.'],
  },
  helmholtz_coils:{
    name:['Cuộn Helmholtz và vùng trường gần đều','Helmholtz coils and the nearly uniform region'],
    parts:['left','right'],probe:[-30,30,5],fields:[current,{...radius,min:10,initial:20}],
    results:[axial,center,column('deviation',['Độ lệch','Deviation'],'%')],
    task:['Lắp hai cuộn cùng chiều ở hai dấu cách nhau một bán kính. Đo quanh trung điểm và gần mỗi cuộn.',
      'Fit the two series-aiding coils one radius apart. Compare the middle and positions near each coil.'],
    limits:['Hai cuộn mỏng, mỗi cuộn 100 vòng, mắc cùng chiều, cách nhau một bán kính.',
      'Two thin 100-turn series-aiding coils, spaced one radius apart.'],
  },
  finite_solenoid:{
    name:['Ống dây hữu hạn và trường ở hai đầu','Magnetic field near the ends of a finite solenoid'],
    parts:['solenoid'],probe:[-80,80,10],
    fields:[field('length',['Chiều dài ống','Solenoid length'],'m',10,100,40,100),{...radius,min:2,max:15,initial:5}],
    results:[axial,column('longApprox',['Ống rất dài','Long-solenoid estimate'],'µT'),ratio],
    task:['Lắp ống dây. Dò từ tâm đến mép ống và ra ngoài. So sánh số đọc với công thức ống dài.',
      'Fit the solenoid. Probe the center, the end and the outside, then compare with the long-solenoid estimate.'],
    limits:['Ống không lõi, 300 vòng, dòng 2 A; đầu dò chỉ khảo sát trên trục.',
      '300-turn air-core solenoid carrying 2 A. Readings are on its axis.'],
  },
  toroid:{
    name:['Từ trường và tự cảm của cuộn xuyến','Field and inductance of a toroid'],
    parts:['toroid'],probe:[5,40,20],
    fields:[current,field('turns',['Số vòng','Turns'],'',100,1000,300)],
    results:[axial,column('inductance',['Độ tự cảm','Inductance'],'mH'),column('inside',['Trong lõi (1 = có)','Inside core (1 = yes)'])],
    task:['Lắp cuộn xuyến. Đặt đầu dò tiếp tuyến và so sánh trong lõi, lỗ giữa và bên ngoài.',
      'Fit the toroid. Orient the probe tangentially and compare the core, hole and outside.'],
    limits:['Xuyến không lõi từ, bán kính trong 0,10 m và ngoài 0,30 m. Bỏ qua trường rò.',
      'Air-core toroid with inner and outer radii of 0.10 m and 0.30 m. Leakage fields are neglected.'],
  },
  compass_coil:{
    name:['La bàn trong trường Trái Đất và cuộn dây','A compass in the fields of Earth and a coil'],
    parts:['compassCoil','compass'],fields:[{...current,min:-20,max:20,initial:4,scale:20},
      field('earth',['Thành phần trường Trái Đất','Earth horizontal field'],'µT',10,60,30)],
    results:[column('angle',['Góc lệch','Deflection'],'°'),column('resultant',['Từ trường tổng hợp','Resultant field'],'µT'),
      column('coilField',['Từ trường cuộn','Coil field'],'µT')],
    task:['Gắn la bàn ở tâm và đặt mốc Bắc khi tắt nguồn. So sánh góc khi đảo chiều dòng.',
      'Mount the compass at the center and align North with the current off. Compare deflections under current reversal.'],
    limits:['Cuộn 20 vòng bán kính 0,10 m. Hai thành phần nằm ngang và vuông góc. Bỏ ma sát kim.',
      '20-turn coil of radius 0.10 m. The two horizontal fields are perpendicular. Needle friction is neglected.'],
  },
};

export const pieceLabels={
  loop:['Vòng dây 100 vòng','100-turn coil'],left:['Cuộn trái','Left coil'],right:['Cuộn phải','Right coil'],
  solenoid:['Ống dây 300 vòng','300-turn solenoid'],toroid:['Cuộn xuyến','Toroid'],
  compassCoil:['Cuộn lệch kim','Deflection coil'],compass:['La bàn','Compass'],
};
const msg={
  missing:['Gắn đủ dụng cụ trước khi bật nguồn.','Mount the required equipment before turning on the supply.'],
  drop:['Đặt dụng cụ vào giá đã đánh dấu.','Place the equipment in its marked mount.'],
  off:['Tắt nguồn trước khi thay cuộn hoặc đặt mốc.','Switch off before changing a coil or zeroing.'],
  power:['Bật nguồn trước khi đọc.','Turn on the supply before taking a reading.'],
  probe:['Đưa đầu dò lên thanh đo có vạch chia.','Place the probe on the marked measuring rail.'],
  axis:['Xoay đầu dò dọc theo trục cuộn dây.','Turn the probe along the coil axis.'],
  tangent:['Xoay đầu dò theo tiếp tuyến của xuyến.','Turn the probe tangentially to the toroid.'],
  zero:['Đặt hướng Bắc của la bàn trước khi bật nguồn.','Align compass North before turning on the supply.'],
  read:['Đã lấy số đo. Có thể ghi vào sổ tay.','Reading captured. You can record it in the notebook.'],
  ready:['Sẵn sàng đọc số đo.','Ready to take a reading.'],
  range:['Giá trị ngoài thang chia dụng cụ.','Setting is outside the instrument scale.'],
};
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const precision=n=>Number(n.toPrecision(8))||0;

function makePractice(id){
  const def=fieldGeometry[id], compass=!def.probe, tangent=id==='toroid';
  const columns=[...(compass?[]:[probeColumn]),...def.results,...def.fields.map(f=>column(f.key,f.label,f.unit))];
  const initial=()=>({fitted:Object.fromEntries(def.parts.map(part=>[part,false])),
    powered:false,sampled:false,aligned:false,distance:null,
    ...Object.fromEntries(def.fields.map(f=>[f.key,f.initial]))});
  const fitted=s=>def.parts.every(key=>s.fitted[key]);
  function validate(s){
    return plain(s)&&Object.keys(s).length===5+def.fields.length&&plain(s.fitted)&&
      Object.keys(s.fitted).length===def.parts.length&&def.parts.every(key=>typeof s.fitted[key]==='boolean')&&
      ['powered','sampled','aligned'].every(key=>typeof s[key]==='boolean')&&
      (s.distance===null||!compass&&within(s.distance,def.probe[0],def.probe[1]))&&
      def.fields.every(f=>within(s[f.key],f.min,f.max))&&(!s.powered||fitted(s)&&(!compass||s.aligned))&&
      (!compass||!s.aligned||fitted(s))&&(!s.sampled||s.powered&&(compass||s.distance!==null&&s.aligned));
  }
  function fault(s){
    if(!fitted(s))return 'missing';
    if(compass&&!s.aligned)return 'zero';
    if(!s.powered)return 'power';
    if(!compass&&s.distance===null)return 'probe';
    if(!compass&&!s.aligned)return tangent?'tangent':'axis';
    return null;
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:msg.range};
    const update=(values,message)=>({state:{...s,sampled:false,...values},...(message?{message:msg[message]}:{})});
    switch(a.type){
      case 'fit':
        if(def.parts.includes(a.part)&&typeof a.value==='boolean'){
          if(s.powered)return {message:msg.off};
          return update({fitted:{...s.fitted,[a.part]:a.value},...(compass?{aligned:false}:{})});
        }
        break;
      case 'miss':
        return {message:msg.drop};
      case 'place':
        if(!compass&&(a.value===null||within(a.value,def.probe[0],def.probe[1])))return update({distance:a.value});
        break;
      case 'align':
        if(!compass)return update({aligned:!s.aligned});
        return s.powered?{message:msg.off}:!fitted(s)?{message:msg.missing}:update({aligned:!s.aligned});
      case 'power':
        if(s.powered)return update({powered:false});
        if(!fitted(s))return {message:msg.missing};
        if(compass&&!s.aligned)return {message:msg.zero};
        return update({powered:true});
      case 'field': {
        const spec=def.fields.find(f=>a.key===f.key);
        if(spec&&within(a.value,spec.min,spec.max))return update({[spec.key]:a.value});
        break;
      }
      case 'read': {
        const bad=fault(s);
        return bad?{message:msg[bad]}:update({sampled:true},'read');
      }
    }
    return {message:msg.range};
  }
  function observe(s){
    const setting=Object.fromEntries(def.fields.map(f=>[f.key,s[f.key]/f.scale]));
    if(!compass)setting.distance=(s.distance??def.probe[2])/100;
    const observed=evaluate(id,setting);
    if(id==='helmholtz_coils'&&s.distance===0)observed.deviation=0;
    return Object.fromEntries(columns.map(c=>[c.key,precision(observed[c.key]??setting[c.key])]));
  }
  function measure(s){return validate(s)&&s.sampled?observe(s):null;}
  function mount(host,{t,getState,dispatch}){
    const stop=new AbortController(),opts={signal:stop.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    const words={align:compass?['Đặt mốc Bắc','Align North']:['Xoay đầu dò','Rotate probe'],
      power:['Nguồn','Power'],read:['Đọc số','Read measurement']};
    host.innerHTML=`<div class="practice-force-table" data-field-geometry-stage>
      <svg viewBox="0 0 350 102" role="img" aria-label="${t(def.name)}">
        <rect width="350" height="102" rx="12" fill="#19394d"/>
        <path d="M30 66H320" stroke="#99c6d9" stroke-width="3"/>
        <text x="175" y="28" fill="#eaf8fb" text-anchor="middle" font-size="13">${t(def.name)}</text>
        <circle cx="30" cy="66" r="7" fill="#9affdf" data-field-dot />
      </svg>
      <div class="practice-force-controls" data-field-geometry-controls>
        ${def.parts.map(part=>`<button type="button" data-field-fit="${part}">${t(pieceLabels[part])}</button>`).join('')}
        ${compass?'':`<label>${t(['Vị trí đầu dò (m)','Probe position (m)'])}<input type="number" min="${def.probe[0]/100}" max="${def.probe[1]/100}" step="0.01" data-field-key="distance"></label>`}
        ${def.fields.map(f=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input type="number"
          min="${f.min/f.scale}" max="${f.max/f.scale}" step="${1/f.scale}" data-field-key="${f.key}"></label>`).join('')}
        ${Object.entries(words).map(([action,word])=>`<button type="button" data-field-action="${action}">${t(word)}</button>`).join('')}
      </div><output data-field-output role="status"></output></div>`;
    const controls=host.querySelector('[data-field-geometry-controls]');
    function paint(s){
      const dot=host.querySelector('[data-field-dot]');
      dot.style.visibility=s.distance===null?'hidden':'visible';
      if(s.distance!==null)dot.setAttribute('cx',30+290*(s.distance-def.probe[0])/(def.probe[1]-def.probe[0]));
      for(const b of controls.querySelectorAll('[data-field-fit]'))b.setAttribute('aria-pressed',String(s.fitted[b.dataset.fieldFit]));
      for(const [action,on] of [['align',s.aligned],['power',s.powered]])controls.querySelector(`[data-field-action="${action}"]`).setAttribute('aria-pressed',String(on));
      for(const input of controls.querySelectorAll('[data-field-key]')){
        const key=input.dataset.fieldKey;
        if(input.ownerDocument.activeElement!==input)input.value=s[key]===null?'':s[key]/(key==='distance'?100:def.fields.find(f=>f.key===key).scale);
      }
      const row=measure(s), primary=def.results[0];
      host.querySelector('[data-field-output]').textContent=row?fmt.format(row[primary.key])+' '+primary.unit:t(msg[fault(s)??'ready']);
    }
    controls.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.fieldFit)dispatch({type:'fit',part:b.dataset.fieldFit,value:!getState().fitted[b.dataset.fieldFit]});
      if(b?.dataset.fieldAction)dispatch({type:b.dataset.fieldAction});
    },opts);
    controls.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.fieldKey;
      if(key==='distance'){
        dispatch({type:'place',value:input.value===''?null:Math.round(input.valueAsNumber*100)});
        input.value=getState().distance===null?'':getState().distance/100;
      }else if(key){
        const spec=def.fields.find(f=>f.key===key);
        dispatch({type:'field',key,value:Math.round(input.valueAsNumber*spec.scale)});
        input.value=getState()[key]/spec.scale;
      }
    },opts);
    paint(getState());
    return {paint,destroy(){stop.abort();}};
  }
  return {id,name:def.name,columns,initial,validate,apply,observe,measure,mount,task:def.task,limitations:def.limits,
    prompt:compass?['Lắp cuộn và la bàn lên giá, đặt mốc Bắc, đổi dòng rồi đọc góc lệch.',
      'Mount the coil and compass, align North, change the current and read the deflection.']:
      ['Gắn cuộn vào giá. Đưa đầu dò lên thanh có vạch, xoay đúng hướng rồi bật nguồn và đọc số.',
        'Mount the coil. Place the probe on the marked rail, orient it, then power on and read.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}

export const loop_axisPractice=makePractice('loop_axis');
export const helmholtz_coilsPractice=makePractice('helmholtz_coils');
export const finite_solenoidPractice=makePractice('finite_solenoid');
export const toroidPractice=makePractice('toroid');
export const compass_coilPractice=makePractice('compass_coil');
