import {evaluate} from '../models.js?v=74';

const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const instrument=(key,vi,en,unit,min,max,value,divisor=100)=>({...column(key,vi,en,unit),min,max,value,divisor});
const charge=instrument('charge','Điện tích','Charge','nC',-50,50,20,10);
const field=column('field','Điện trường','Electric field','N/C');
const voltage=column('potential','Điện thế','Potential','V');
const radius=(min,max,initial)=>instrument('radius','Bán kính','Radius','m',min,max,initial);
const distance=(min,max,initial,key='distance')=>instrument(key,'Tọa độ đầu dò','Probe coordinate','m',min,max,initial);

export const fieldSources={
  charged_ring:{
    name:['Vòng tích điện','Charged ring'],shape:'ring',scan:distance(-80,80,20),
    controls:[charge,radius(10,50,20)],results:[field,voltage,column('maximumAt','Vị trí cực đại','Peak coordinate','m')],
    task:['Đo E và V ở tâm, rồi ở hai tọa độ đối xứng. Tìm vị trí E lớn nhất ở phía dương.',
      'Measure E and V at the center and symmetric coordinates. Find the peak on the positive side.'],
    limit:['Vòng mảnh tích điện đều; đầu dò trên trục, E là thành phần có dấu và gốc V ở vô cực.',
      'Thin uniformly charged ring. The probe reads the signed axial component and potential relative to infinity.'],
  },
  charged_rod:{
    name:['Thanh tích điện','Charged rod'],shape:'rod',scan:distance(5,100,30),
    controls:[charge,instrument('length','Chiều dài','Length','m',20,300,100)],
    results:[field,voltage,column('pointApprox','Mô hình điện tích điểm','Point-charge estimate','N/C')],
    task:['Đo trên đường trung trực ở hai khoảng cách. So với số đọc nếu toàn bộ điện tích nằm tại một điểm.',
      'Probe the perpendicular bisector at two distances. Compare with the point-charge approximation.'],
    limit:['Thanh mảnh, điện tích phân bố đều, khảo sát trên đường trung trực.',
      'Thin uniformly charged rod; measurement along the perpendicular bisector.'],
  },
  charged_disk:{
    name:['Đĩa tích điện','Charged disk'],shape:'disk',scan:distance(1,100,20),
    controls:[instrument('density','Mật độ điện mặt','Surface charge density','µC/m²',1,20,5),radius(10,100,40)],
    results:[field,voltage,column('planeApprox','Mặt phẳng vô hạn','Infinite-plane estimate','N/C')],
    task:['Thử tại 0,01 m và ở xa đĩa. Tăng bán kính và đối chiếu với trường của mặt phẳng.',
      'Measure at 0.01 m and farther away. Increase the radius and compare with the infinite plane.'],
    limit:['Đĩa cách điện mỏng với điện mặt đều. Quét phía dương của trục đĩa.',
      'Thin insulating disk with uniform surface charge. Scan the positive axis.'],
  },
  charged_solid_sphere:{
    name:['Cầu cách điện tích điện','Charged insulating sphere'],shape:'sphere',scan:distance(0,150,20),
    controls:[charge,radius(20,80,50)],results:[field,voltage,column('enclosed','Điện tích bao trong','Enclosed charge','nC')],
    task:['Dời đầu dò từ tâm qua mặt cầu. So sánh E và phần điện tích nằm trong mặt Gauss.',
      'Move the probe from the center through the sphere surface. Compare E and the enclosed charge.'],
    limit:['Cầu cách điện có điện tích thể tích đều. Đầu dò ảo có thể đi vào trong mà không làm nhiễu trường.',
      'Insulating sphere with uniform volume charge. A virtual probe can sample the interior without disturbing it.'],
  },
  charged_plane:{
    name:['Mặt phẳng tích điện','Charged plane'],shape:'plane',scan:distance(-100,100,30,'position'),
    controls:[instrument('density','Mật độ điện mặt','Surface charge density','µC/m²',-10,10,3)],
    results:[field,column('jump','Bước nhảy phải trừ trái','Right-minus-left jump','N/C'),
      column('magnitude','Độ lớn mỗi phía','Magnitude on either side','N/C')],
    task:['Đo hai phía của tấm và so sánh. Đưa đầu dò vào mặt tấm để nhận biết nơi trường không có giá trị duy nhất.',
      'Sample both sides and compare. Place the probe on the plane to find where the field has no unique value.'],
    limit:['Tấm biểu diễn mặt phẳng vô hạn. Mô hình không gán trường tại chính lớp điện lí tưởng.',
      'The plate represents an infinite plane. The model assigns no field at the ideal charge sheet itself.'],
  },
};

const words={
  source:['Đặt vật tích điện vào giá màu xanh.','Mount the charged specimen in the blue holder.'],
  rail:['Đặt đầu dò lên đúng thanh quét.','Place the probe on the measuring rail.'],
  zero:['Đặt mốc máy đo khi nút nạp đang tắt.','Zero the meter with Charge off.'],
  charge:['Bật nạp điện rồi đọc số đo.','Energize the specimen before taking a reading.'],
  off:['Tắt nạp điện trước khi tháo vật hoặc đặt mốc.','Turn Charge off before removing the specimen or zeroing.'],
  sheet:['Ngay tại mặt tích điện, E không có giá trị duy nhất. Đưa đầu dò sang một phía.','At the charged sheet, E has no unique value. Move the probe to either side.'],
  read:['Đã đọc E. Ghi kết quả vào sổ tay.','Field sampled. Record the reading in the notebook.'],
  ready:['Sẵn sàng đọc điện trường.','Ready to read the electric field.'],
  invalid:['Thiết lập nằm ngoài thang chia.','Setting outside the marked scale.'],
};
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const allowed=(value,spec)=>Number.isInteger(value)&&value>=spec.min&&value<=spec.max;
const precision=value=>Number(value.toPrecision(8))||0;

function build(id){
  const def=fieldSources[id], columns=[def.scan,...def.results,...def.controls];
  const initial=()=>({mounted:false,zeroed:false,energized:false,sampled:false,position:null,
    ...Object.fromEntries(def.controls.map(c=>[c.key,c.value]))});
  function fault(s){
    if(!s.mounted)return 'source';
    if(!s.zeroed)return 'zero';
    if(!s.energized)return 'charge';
    if(s.position===null)return 'rail';
    return id==='charged_plane'&&s.position===0?'sheet':null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===5+def.controls.length&&
      ['mounted','zeroed','energized','sampled'].every(k=>typeof s[k]==='boolean')&&
      def.controls.every(c=>allowed(s[c.key],c))&&(s.position===null||allowed(s.position,def.scan))&&
      (!s.energized||s.mounted&&s.zeroed)&&(!s.zeroed||s.mounted)&&(!s.sampled||!fault(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:words.invalid};
    const update=(delta,message)=>({state:{...s,sampled:false,...delta},...(message?{message:words[message]}:{})});
    switch(a.type){
      case 'mount':
        if(typeof a.value==='boolean')return s.energized?{message:words.off}:update({mounted:a.value,zeroed:false});
        break;
      case 'misplace':
        return {message:words.source};
      case 'place':
        if(a.value===null||allowed(a.value,def.scan))return update({position:a.value},a.value===null?'rail':undefined);
        break;
      case 'zero':
        return s.energized?{message:words.off}:!s.mounted?{message:words.source}:update({zeroed:true});
      case 'charge':
        return s.energized?update({energized:false}):!s.mounted?{message:words.source}:!s.zeroed?{message:words.zero}:update({energized:true});
      case 'adjust':{
        const spec=def.controls.find(c=>c.key===a.key);
        if(spec&&allowed(a.value,spec))return update({[a.key]:a.value});
        break;
      }
      case 'read':{
        const problem=fault(s);
        return problem?{message:words[problem]}:update({sampled:true},'read');
      }
    }
    return {message:words.invalid};
  }
  function observe(s){
    if(s.position===null)return null;
    const settings={[def.scan.key]:s.position/100,...Object.fromEntries(def.controls.map(c=>[c.key,s[c.key]/c.divisor]))};
    const raw=evaluate(id,settings);
    if(raw.field===null)return null;
    return Object.fromEntries(columns.map(c=>[c.key,precision(raw[c.key]??settings[c.key])]));
  }
  const measure=s=>validate(s)&&s.sampled?observe(s):null;
  function mount(host,{getState,dispatch,t}){
    const events=new AbortController(),signal=events.signal;
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    const actions={zero:['Đặt mốc','Zero meter'],charge:['Nạp điện','Charge'],read:['Đọc E','Read E']};
    host.innerHTML=`<div class="practice-force-table" data-field-scan-stage>
      <svg viewBox="0 0 360 105" role="img" aria-label="${t(def.name)}">
        <rect width="360" height="105" rx="11" fill="#20394d"/>
        <text x="180" y="31" text-anchor="middle" font-size="17" fill="#ebf8ff">${t(def.name)}</text>
        <path d="M25 67H335" stroke="#acd8e7" stroke-width="4"/>
        <circle cx="25" cy="67" r="7" fill="#ffc379" data-field-scan-dot/>
      </svg>
      <div class="practice-force-controls" data-field-scan-controls>
        <button type="button" data-field-scan-action="mount">${t(['Gắn mẫu tích điện','Mount charged specimen'])}</button>
        ${[def.scan,...def.controls].map(c=>`<label>${t(c.label)} (${c.unit})<input type="number"
          min="${c.min/c.divisor}" max="${c.max/c.divisor}" step="${1/c.divisor}" data-field-scan-input="${c.key}"></label>`).join('')}
        ${Object.entries(actions).map(([key,name])=>`<button type="button" data-field-scan-action="${key}">${t(name)}</button>`).join('')}
      </div>
      <output data-field-scan-value></output></div>`;
    const controls=host.querySelector('[data-field-scan-controls]');
    const inputs=[...controls.querySelectorAll('[data-field-scan-input]')];
    const specFor=key=>[def.scan,...def.controls].find(c=>c.key===key);
    function setControl(input,s){
      const spec=specFor(input.dataset.fieldScanInput);
      const n=spec===def.scan?s.position:s[spec.key];
      input.value=n===null?'':n/spec.divisor;
    }
    function paint(s){
      for(const input of inputs)if(input!==input.ownerDocument.activeElement)setControl(input,s);
      for(const [action,on] of [['mount',s.mounted],['zero',s.zeroed],['charge',s.energized]]){
        controls.querySelector(`[data-field-scan-action="${action}"]`).setAttribute('aria-pressed',String(on));
      }
      const dot=host.querySelector('[data-field-scan-dot]');
      dot.style.visibility=s.position===null?'hidden':'visible';
      if(s.position!==null)dot.setAttribute('cx',25+310*(s.position-def.scan.min)/(def.scan.max-def.scan.min));
      const row=measure(s);
      host.querySelector('[data-field-scan-value]').textContent=row?fmt.format(row.field)+' N/C':t(words[fault(s)??'ready']);
    }
    controls.addEventListener('click',event=>{
      const action=event.target.closest('button')?.dataset.fieldScanAction;
      if(action)dispatch({type:action,value:!getState().mounted});
    },{signal});
    controls.addEventListener('change',event=>{
      const input=event.target, spec=specFor(input.dataset.fieldScanInput);
      if(!spec)return;
      const value=Math.round(input.valueAsNumber*spec.divisor);
      dispatch(spec===def.scan?{type:'place',value:input.value===''?null:value}:{type:'adjust',key:spec.key,value});
      setControl(input,getState());
    },{signal});
    paint(getState());
    return {paint,destroy(){events.abort();}};
  }
  return {id,name:def.name,columns,initial,validate,apply,observe,measure,mount,task:def.task,limitations:def.limit,
    prompt:['Gắn mẫu, đặt mốc khi chưa nạp điện, rồi kéo đầu dò dọc thanh quét. Đọc E và ghi số ở từng vị trí.',
      'Mount the specimen, zero with Charge off, then slide the probe along the rail. Read E and record each position.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}

export const charged_ringPractice=build('charged_ring');
export const charged_rodPractice=build('charged_rod');
export const charged_diskPractice=build('charged_disk');
export const charged_solid_spherePractice=build('charged_solid_sphere');
export const charged_planePractice=build('charged_plane');
