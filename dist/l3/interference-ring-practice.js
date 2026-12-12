import {evaluate} from '../models.js?v=74';

const words=(vi,en)=>[vi,en];
const column=(key,vi,en,unit='')=>({key,label:words(vi,en),unit});
const setting=(vi,en,min,max,initial,scale=1)=>({label:words(vi,en),min,max,initial,scale});
const wavelength=setting('Bước sóng (nm)','Wavelength (nm)',400,700,550);
const columnI=column('intensity','Cường độ chuẩn hóa','Normalized intensity');
const columnW=column('wavelengthNm','Bước sóng','Wavelength','nm');
const baseParts={
  source:words('Nguồn đơn sắc','Monochromatic source'),
  receiver:words('Đầu dò quang','Light detector'),
};
export const ringExperiments={
  thin_film:{
    name:words('Màng mỏng và đảo pha phản xạ','Thin-film reflection and phase reversal'),
    sample:words('Màng mỏng','Thin film'),
    align:words('Chỉnh tới vuông góc','Align at normal incidence'),
    unaligned:words('Chỉnh màng tới vuông góc để hai chùm phản xạ cùng đến đầu dò.','Set the film to normal incidence so both reflected beams reach the detector.'),
    fields:{thickness:setting('Bề dày màng (nm)','Film thickness (nm)',0,1000,200),index:setting('Chiết suất màng','Film index',120,180,140,100),wavelength},
    columns:[column('thicknessNm','Bề dày màng','Film thickness','nm'),columnI,column('index','Chiết suất','Refractive index'),columnW,
      column('opticalPathNm','Chênh quang lộ','Optical path difference','nm'),column('phaseRad','Lệch pha gồm đảo pha','Phase including reversal','rad')],
    task:words('Giữ bước sóng và chiết suất. Giảm bề dày về 0, rồi tăng đến gần một phần tư bước sóng trong màng và so sánh số đo.',
      'Hold wavelength and index fixed. Reduce film thickness to zero, then increase it to a quarter of the in-film wavelength and compare readings.'),
    limits:words('Tới vuông góc. Màng giữa không khí, hai thành phần phản xạ có biên độ xấp xỉ bằng nhau. Chỉ một thành phần đảo pha π.',
      'Normal incidence. Film between air layers, with two approximately equal reflected components. Only one reverses phase by π.'),
  },
  newton_rings:{
    name:words('Vân Newton trong phản xạ','Newton’s rings in reflection'),
    sample:words('Kính cầu và bản phẳng','Plano-convex lens and glass plate'),
    align:words('Hạ kính chạm tâm','Bring the lens into central contact'),
    unaligned:words('Hạ mặt cầu để chạm bản phẳng ở tâm. Khe hở tâm làm lệch bậc vân.','Bring the spherical face into contact at the center. A central gap shifts the ring orders.'),
    fields:{radius:setting('Bán kính đầu dò (mm)','Detector radius (mm)',0,200,100,100),curvature:setting('Bán kính cong (m)','Radius of curvature (m)',2,20,10,10),wavelength},
    columns:[column('radiusSquaredMm2','Bình phương bán kính','Radius squared','mm²'),column('order','Bậc vân tối liên tục','Continuous dark-ring order'),
      column('radiusMm','Bán kính đầu dò','Detector radius','mm'),columnI,column('curvatureM','Bán kính cong','Radius of curvature','m'),columnW,
      column('firstDarkMm','Bán kính tối bậc 1','First dark-ring radius','mm')],
    task:words('Kéo đầu dò ra ngoài để tìm các vân tối. So sánh khoảng cách theo bình phương bán kính và thử một bước sóng khác.',
      'Move the detector outward to locate dark rings. Compare the spacing in radius squared and repeat at a different wavelength.'),
    limits:words('Vân phản xạ, lớp không khí mỏng giữa mặt cầu và bản phẳng. Bỏ biến dạng và nhiều lần phản xạ.',
      'Reflected fringes from a thin air film between a spherical face and a flat plate. Deformation and multiple reflections are neglected.'),
  },
  airy_pattern:{
    name:words('Toàn bộ vân Airy qua khẩu độ tròn','Airy diffraction through a circular aperture'),
    sample:words('Bản khẩu độ tròn','Circular aperture plate'),
    align:words('Căn tâm khẩu và màn','Center the aperture and screen'),
    unaligned:words('Căn tâm màn với trục chùm để đọc bán kính từ đúng tâm ảnh.','Center the screen on the beam axis to measure radius from the pattern center.'),
    fields:{radial:setting('Bán kính đầu dò (mm)','Detector radius (mm)',0,300,50,100),diameter:setting('Đường kính khẩu (mm)','Aperture diameter (mm)',5,30,10,10),wavelength},
    columns:[column('radiusMm','Bán kính đầu dò','Detector radius','mm'),columnI,column('diameterMm','Đường kính khẩu','Aperture diameter','mm'),
      columnW,column('firstDarkMm','Bán kính tối đầu','First dark-ring radius','mm'),column('argument','Tọa độ chuẩn hóa','Normalized coordinate')],
    task:words('Đọc tại tâm và gần vòng tối đầu. Tăng đường kính khẩu rồi tìm lại vòng tối để so sánh bán kính.',
      'Read at the center and near the first dark ring. Increase aperture diameter and locate the first dark ring again.'),
    limits:words('Khẩu tròn chiếu đều, màn cách 1 m. Dùng tích phân số cho hàm Bessel J₁ và xấp xỉ 1,22λ/D cho vòng tối đầu.',
      'Uniformly illuminated circular aperture, screen at 1 m. The profile uses numerical Bessel J₁ and the 1.22λ/D estimate for the first dark ring.'),
  },
};
const common=['source','sample','receiver','aligned','lit','read'];
const hints={
  source:words('Lắp nguồn đơn sắc trước.','Fit the monochromatic source first.'),
  sample:words('Lắp mẫu quang học vào giá.','Fit the optical sample in its mount.'),
  receiver:words('Gắn đầu dò trên bàn đo.','Fit the detector to its stage.'),
  lit:words('Bật nguồn sáng để thấy tín hiệu.','Switch on the source to see the signal.'),
  ready:words('Đã nhận tín hiệu. Đọc đầu dò trước khi ghi số.','Signal received. Read the detector before recording.'),
  read:words('Đã đọc đầu dò. Có thể ghi số.','Detector read. You can record the measurement.'),
  invalid:words('Thao tác ngoài thang của thiết bị.','That action is outside the instrument range.'),
};
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const inside=(v,f)=>Number.isInteger(v)&&v>=f.min&&v<=f.max;
const n=(v,d)=>Number(v.toFixed(d))||0;

export function ringObservation(id,state){
  const fields=ringExperiments[id].fields;
  return evaluate(id,Object.fromEntries(Object.entries(fields).map(([key,{scale}])=>[key,state[key]/scale])));
}

export function ringSample(id,state,percent){
  if(id==='thin_film')return ringObservation(id,state).intensity;
  const field=id==='newton_rings'?'radius':'radial';
  return ringObservation(id,{...state,[field]:percent*ringExperiments[id].fields[field].max}).intensity;
}

export function buildRingPractice(id){
  const def=ringExperiments[id],fields=Object.entries(def.fields);
  const partLabels={source:baseParts.source,sample:def.sample,receiver:baseParts.receiver};
  const initial=()=>({...Object.fromEntries(common.map(key=>[key,false])),...Object.fromEntries(fields.map(([key,f])=>[key,f.initial]))});
  const blocker=s=>!s.source?hints.source:!s.sample?hints.sample:!s.receiver?hints.receiver:
    !s.aligned?def.unaligned:!s.lit?hints.lit:null;
  function validate(s){
    return plain(s)&&Object.keys(s).length===common.length+fields.length&&
      common.every(key=>typeof s[key]==='boolean')&&fields.every(([key,f])=>inside(s[key],f))&&
      (!s.aligned||s.sample)&&(!s.lit||s.source)&&(!s.read||!blocker(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:hints.invalid};
    const update=value=>({state:{...s,...value,read:false}});
    switch(a.type){
      case 'fit':
        if(!Object.hasOwn(partLabels,a.part))break;
        return update({[a.part]:!s[a.part],...(a.part==='sample'?{aligned:false}:{}),...(a.part==='source'?{lit:false}:{})});
      case 'align':return s.sample?update({aligned:!s.aligned}):{message:hints.sample};
      case 'power':return s.source?update({lit:!s.lit}):{message:hints.source};
      case 'setting':
        if(Object.hasOwn(def.fields,a.key)&&inside(a.value,def.fields[a.key]))return update({[a.key]:a.value});
        break;
      case 'read':{
        const problem=blocker(s);
        return problem?{message:problem}:{state:{...s,read:true},message:hints.read};
      }
    }
    return {message:hints.invalid};
  }
  function measure(s){
    if(!validate(s)||!s.read)return null;
    const p=ringObservation(id,s);
    const base={wavelengthNm:s.wavelength,intensity:n(p.intensity,8)};
    if(id==='thin_film')return {...base,thicknessNm:s.thickness,index:s.index/100,opticalPathNm:n(p.opticalPath,4),phaseRad:n(p.phase,7)};
    if(id==='newton_rings')return {...base,radiusMm:s.radius/100,radiusSquaredMm2:n((s.radius/100)**2,5),order:n(p.order,7),
      curvatureM:s.curvature/10,firstDarkMm:n(p.firstDark,6)};
    return {...base,radiusMm:s.radial/100,diameterMm:s.diameter/10,firstDarkMm:n(p.firstDark,6),argument:n(p.argument,7)};
  }
  function mount(host,{getState,dispatch,t}){
    const page=host.ownerDocument.defaultView, abort=new page.AbortController();
    const f=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="interference-ring-controls">
      <div class="interference-ring-stage">
        <canvas class="interference-ring-picture" width="280" height="168" role="img" aria-label="${t(def.name)}"></canvas>
      </div>
      <div class="interference-ring-row">
        ${Object.entries(partLabels).map(([key,label])=>`<button type="button" data-ring-fit="${key}">${t(label)}</button>`).join('')}
        <button type="button" data-ring-action="align">${t(def.align)}</button>
        <button type="button" data-ring-action="power">${t(words('Bật nguồn','Power'))}</button>
        <button type="button" data-ring-action="read" class="practice-primary">${t(words('Đọc đầu dò','Read detector'))}</button>
      </div>
      <div class="interference-ring-fields">
        ${fields.map(([key,field])=>`<label>${t(field.label)}<input type="number" min="${field.min/field.scale}"
          max="${field.max/field.scale}" step="${1/field.scale}" data-ring-setting="${key}"></label>`).join('')}
      </div>
      <output class="interference-ring-status" data-ring-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector), picture=q('.interference-ring-picture');
    const graph=picture.getContext('2d'), controls=[...host.querySelectorAll('[data-ring-setting]')];
    let last='';
    function pictureOf(s){
      const view=JSON.stringify(s);
      if(view===last)return;
      last=view;
      const {width:w,height:h}=picture;
      graph.fillStyle='#102c3e';graph.fillRect(0,0,w,h);
      if(!s.lit||!s.sample||!s.aligned)return;
      if(id==='thin_film'){
        const light=ringObservation(id,s).intensity;
        graph.fillStyle=`rgba(164,250,209,${light})`;
        graph.beginPath();graph.ellipse(w/2,h/2,46,27,0,0,2*Math.PI);graph.fill();
      }else{
        for(let i=64;i>0;i--){
          const amplitude=ringSample(id,s,i/64),tone=Math.round(235*amplitude);
          graph.fillStyle=`rgb(${tone},${tone},${Math.round(.85*tone)})`;
          graph.beginPath();graph.arc(w/2,h/2,i/64*68,0,2*Math.PI);graph.fill();
        }
        const key=id==='newton_rings'?'radius':'radial';
        const position=w/2+s[key]/def.fields[key].max*68;
        graph.strokeStyle='#ffbc6a';graph.lineWidth=2;
        graph.beginPath();graph.moveTo(position-6,h/2);graph.lineTo(position+6,h/2);
        graph.moveTo(position,h/2-6);graph.lineTo(position,h/2+6);graph.stroke();
      }
    }
    function paint(s){
      for(const button of host.querySelectorAll('[data-ring-fit]'))button.setAttribute('aria-pressed',String(s[button.dataset.ringFit]));
      q('[data-ring-action=align]').setAttribute('aria-pressed',String(s.aligned));
      q('[data-ring-action=power]').setAttribute('aria-pressed',String(s.lit));
      for(const control of controls){
        const key=control.dataset.ringSetting;
        if(control!==page.document.activeElement)control.value=s[key]/def.fields[key].scale;
      }
      const data=measure(s);
      q('[data-ring-status]').textContent=data?t(words('I chuẩn hóa','Normalized I'))+' '+f.format(data.intensity):t(blocker(s)??hints.ready);
      pictureOf(s);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.ringFit)dispatch({type:'fit',part:b.dataset.ringFit});
      if(b?.dataset.ringAction)dispatch({type:b.dataset.ringAction});
    },{signal:abort.signal});
    host.addEventListener('change',event=>{
      const node=event.target,key=node.dataset.ringSetting;
      if(!Object.hasOwn(def.fields,key))return;
      const scale=def.fields[key].scale;
      dispatch({type:'setting',key,value:Math.round(node.valueAsNumber*scale)});
      node.value=getState()[key]/scale;
    },{signal:abort.signal});
    paint(getState());
    return {paint,destroy(){abort.abort();}};
  }
  return {id,name:def.name,columns:def.columns,task:def.task,initial,validate,apply,measure,mount,
    prompt:words('Lắp nguồn, mẫu và đầu dò. Căn quang cụ và bật nguồn, sau đó trực tiếp điều chỉnh dụng cụ để đo.',
      'Fit the source, sample, and detector. Align the optics, switch on the light, and adjust the apparatus to measure.'),
    limitations:def.limits,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const thin_filmPractice=buildRingPractice('thin_film');
export const newton_ringsPractice=buildRingPractice('newton_rings');
export const airy_patternPractice=buildRingPractice('airy_pattern');
