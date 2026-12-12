import {evaluate} from '../models.js?v=74';

const words=(vi,en)=>[vi,en];
const column=(key,vi,en,unit='')=>({key,label:words(vi,en),unit});
const number=(key,vi,en,min,max,start,scale=1,step=1,requires='optic')=>
  ({key,label:words(vi,en),min,max,start,scale,step,requires});
const messages={
  source:words('Lắp nguồn hoặc vật sáng.','Fit the light source or target.'),
  optic:words('Lắp cụm quang học.','Fit the optical assembly.'),
  position:words('Lắp màn đo hoặc cảm biến vào giá.','Fit the screen or sensor in its carrier.'),
  dark:words('Bật nguồn sáng để đo.','Turn on the light source before measuring.'),
  iris:words('Gắn vòng khẩu độ trước khi đọc vệt nhòe.','Fit the aperture plate before reading the blur.'),
  liquid:words('Nạp môi trường khúc xạ vào khoang sau mặt cầu.','Fill the chamber behind the spherical interface.'),
  filter:words('Lắp bộ lọc để đặt một bước sóng xác định.','Fit the filter to select a single wavelength.'),
  eyeBefore:words('Tia hội tụ trước võng mạc. Giảm điều tiết hoặc thử kính độ tụ âm hơn.','The rays converge in front of the retina. Reduce accommodation or try a more negative trial lens.'),
  eyeAfter:words('Tia hội tụ sau võng mạc. Tăng điều tiết hoặc dùng kính độ tụ ít âm hơn.','The rays converge behind the retina. Increase accommodation or use a less negative trial lens.'),
  near:words('Dịch màn ra xa quang cụ đến chỗ hai tia gặp nhau.','Move the screen farther from the optic until the rays meet.'),
  far:words('Dịch màn về phía quang cụ đến chỗ hai tia gặp nhau.','Move the screen towards the optic until the rays meet.'),
  ok:words('Có thể đọc số trên đầu đo.','The instrument is ready to read.'),
  captured:words('Có thể ghi số đo vào sổ tay.','The reading can be recorded in the notebook.'),
  invalid:words('Thiết lập nằm ngoài thang của dụng cụ.','The setting is outside the instrument range.'),
};
const fixed=(n,dp=4)=>Number(n.toFixed(dp))||0;
const isRecord=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const allowed=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const common=['source','optic','detector','extra','lit','read'];

export const focusOptics={
  camera_defocus:{
    name:words('Máy ảnh: khẩu độ và vòng nhòe','Camera aperture and defocus'),
    parts:{source:words('Vật sáng','Illuminated target'),optic:words('Ống kính','Camera lens'),
      detector:words('Cảm biến','Image sensor'),extra:words('Vòng khẩu','Aperture ring')},
    fields:[
      number('object','Khoảng vật (m)','Object distance (m)',50,500,300,100,10,'source'),
      number('focus','Khoảng lấy nét (m)','Focus setting (m)',50,500,200,100,1,'detector'),
      number('fNumber','Số khẩu độ','f-number',14,160,40,10,2,'extra'),
    ],
    task:words('Giữ vật cố định, đọc đường kính vòng nhòe ở hai khẩu độ rồi dịch cảm biến đến khi vệt nhỏ nhất.',
      'Keep the object fixed and read the blur diameter at two apertures, then move the sensor until the spot is smallest.'),
    limit:words('Ống kính mỏng 50 mm. Cảm biến dịch theo núm lấy nét. Vòng nhòe là đường kính hình học, chưa tính nhiễu xạ và quang sai.',
      'A 50 mm thin lens. The focusing control moves the sensor. The blur circle is geometric and excludes diffraction and aberrations.'),
    columns:[
      column('objectM','Khoảng vật','Object distance','m'),column('focusM','Khoảng đặt nét','Focus setting','m'),
      column('fNumber','Số khẩu độ','f-number'),column('apertureMm','Đường kính khẩu','Aperture diameter','mm'),
      column('sensorMm','Khoảng cảm biến','Sensor distance','mm'),column('blurMm','Đường kính vòng nhòe','Blur circle diameter','mm'),
    ],
  },
  eye_correction:{
    name:words('Mắt mô hình và kính sửa cận thị','Model eye and myopia correction'),
    parts:{source:words('Bảng thị lực','Visual target'),optic:words('Mắt mô hình','Model eye'),
      detector:words('Võng mạc','Retina screen'),extra:words('Kính thử','Trial lens')},
    fields:[
      number('farPoint','Khoảng cực viễn (m)','Far point (m)',20,500,100,100,10),
      number('object','Khoảng vật (m)','Target distance (m)',20,500,50,100,10,'source'),
      number('glasses','Độ tụ kính thử (D)','Trial lens power (D)',-1500,0,-100,100,1,'extra'),
      number('accommodation','Điều tiết bổ sung (D)','Additional accommodation (D)',0,800,0,100,1),
    ],
    task:words('Đo ảnh nét ở vật gần bằng điều tiết. Chuyển sang vật xa vô cực rồi thử kính phân kì để ảnh trở lại võng mạc.',
      'Focus a nearby target using accommodation. Then select a target at infinity and use a diverging lens to bring the image back onto the retina.'),
    limit:words('Võng mạc cách mắt 17 mm, đồng tử 3 mm, kính thử sát mắt. Cực viễn là thuộc tính của mắt mô hình, không phải chỉ số kê kính.',
      'The retina is 17 mm behind the eye, the pupil is 3 mm and trial lenses sit close to the eye. The far point is a model setting, not a prescription.'),
    columns:[
      column('farPointM','Khoảng cực viễn','Far point','m'),column('objectInverseM','Nghịch đảo khoảng vật (0 = vô cực)','Reciprocal target distance (0 = infinity)','m⁻¹'),
      column('glassesD','Độ tụ kính thử','Trial lens power','D'),column('accommodationD','Điều tiết','Accommodation','D'),
      column('eyeD','Độ tụ mắt','Eye power','D'),column('blurMm','Đường kính vệt trên võng mạc','Retinal spot diameter','mm'),
    ],
  },
  spherical_aberration:{
    name:words('Cầu sai qua một mặt khúc xạ cầu','Spherical aberration at a refracting surface'),
    parts:{source:words('Nguồn tia song song','Parallel-beam source'),optic:words('Mặt cầu','Spherical interface'),
      detector:words('Màn đo giao trục','Axis-crossing screen'),extra:words('Khoang chất lỏng','Refractive chamber')},
    fields:[
      number('heightRatio','Độ cao tia / bán kính','Ray height / radius',5,80,40,100,5,'source'),
      number('radius','Bán kính cong (cm)','Curvature radius (cm)',10,100,50,10,5),
      number('index','Chiết suất sau mặt cầu','Refractive index behind surface',120,200,150,100,5,'extra'),
      number('screen','Màn cách đỉnh mặt cầu (cm)','Screen beyond surface vertex (cm)',50,6500,1700,100,1,'detector'),
    ],
    task:words('Kéo nguồn tia từ gần trục ra rìa, rồi dịch màn đến điểm giao trục của từng thiết lập. So với tiêu điểm cận trục.',
      'Slide the source from near the axis towards the rim, then move the screen to each axis crossing. Compare with the paraxial focus.'),
    limit:words('Mặt cầu lồi tiếp giáp không khí và môi trường sau. Tia đi qua vị trí thật trên mặt rồi khúc xạ theo định luật Snell.',
      'A convex interface between air and the second medium. Rays meet the actual curved surface and refract according to Snell’s law.'),
    columns:[
      column('heightRatio','Độ cao / bán kính','Height / radius'),column('radiusCm','Bán kính','Radius','cm'),
      column('index','Chiết suất','Index'),column('focusCm','Giao trục đo được','Measured axis crossing','cm'),
      column('paraxialCm','Tiêu điểm cận trục','Paraxial focus','cm'),column('shiftCm','Sai lệch giao trục','Longitudinal error','cm'),
    ],
  },
  chromatic_lens:{
    name:words('Sắc sai: tiêu cự phụ thuộc bước sóng','Chromatic lens aberration'),
    parts:{source:words('Nguồn phổ','Spectrum source'),optic:words('Thấu kính lồi','Convex lens'),
      detector:words('Màn quang kế','Photometer screen'),extra:words('Bộ chọn bước sóng','Wavelength selector')},
    fields:[
      number('wavelength','Bước sóng (nm)','Wavelength (nm)',400,700,550,1,10,'extra'),
      number('curvature','Bán kính cong (cm)','Curvature radius (cm)',10,40,20,1,1),
      number('screen','Màn cách thấu kính (cm)','Screen beyond lens (cm)',500,4200,2200,100,1,'detector'),
    ],
    task:words('Chọn tia tím và đỏ, tìm tiêu điểm ở mỗi bước sóng rồi đối chiếu với mốc 550 nm. Giữ cùng bán kính cong.',
      'Select violet and red light, find each focus and compare it with the 550 nm reference. Keep the radius of curvature fixed.'),
    limit:words('Kính mỏng lồi hai mặt có cùng bán kính. Mô hình Cauchy minh họa, tia gần trục; độ dịch đo đến 0,1 mm theo bước màn.',
      'A thin convex lens with two equal curvature radii and a paraxial Cauchy model. The screen step corresponds to 0.1 mm of focus shift.'),
    columns:[
      column('wavelengthNm','Bước sóng','Wavelength','nm'),column('curvatureCm','Bán kính cong','Radius','cm'),
      column('index','Chiết suất','Index'),column('focusCm','Tiêu cự đo','Measured focal length','cm'),
      column('shiftMm','Dời tiêu điểm so với 550 nm','Focus shift relative to 550 nm','mm'),
    ],
  },
};

export function focusObservation(id,s){
  switch(id){
    case 'camera_defocus':{
      const input={object:s.object/100,focus:s.focus/100,fNumber:s.fNumber/10};
      return {...input,...evaluate(id,input),image:50*input.object*1000/(input.object*1000-50)};
    }
    case 'eye_correction':{
      const farPoint=s.farPoint/100,object=s.infinity?Infinity:s.object/100;
      const m=evaluate(id,{farPoint,object});
      const correction=s.extra?s.glasses/100:0,accommodation=s.accommodation/100;
      const eye=m.eyePower+accommodation;
      const vergence=eye+correction-1/object;
      const imageMm=1000/vergence;
      return {farPoint,object,inverse:1/object,eye,correction,accommodation,vergence,
        awayFromRetinaD:vergence-1/.017,imageMm,blur:3*Math.abs(1-17/imageMm)};
    }
    case 'spherical_aberration':{
      const settings={heightRatio:s.heightRatio/100,radius:s.radius/10,index:s.index/100};
      return {...settings,...evaluate(id,settings),screen:s.screen/100};
    }
    case 'chromatic_lens':{
      const settings={wavelength:s.wavelength,curvature:s.curvature};
      const ref=evaluate(id,{...settings,wavelength:550}).focal;
      return {...settings,...evaluate(id,settings),reference:ref,screen:s.screen/100};
    }
  }
  return null;
}
function check(id,s){
  if(!s.source)return messages.source;
  if(!s.optic)return messages.optic;
  if(!s.detector)return messages.position;
  if(!s.lit)return messages.dark;
  if(!s.extra&&id!=='eye_correction'){
    return id==='camera_defocus'?messages.iris:id==='spherical_aberration'?messages.liquid:messages.filter;
  }
  const m=focusObservation(id,s);
  if(id==='camera_defocus')return null;
  if(id==='eye_correction'){
    if(Math.abs(m.awayFromRetinaD)<=.055)return null;
    return m.awayFromRetinaD>0?messages.eyeBefore:messages.eyeAfter;
  }
  const focus=id==='spherical_aberration'?m.focus:m.focal;
  if(Math.abs(focus-m.screen)<=(id==='spherical_aberration'?.045:.025))return null;
  return m.screen<focus?messages.near:messages.far;
}

function create(id){
  const spec=focusOptics[id],eye=id==='eye_correction';
  const initial=()=>({...Object.fromEntries(common.map(key=>[key,false])),
    ...Object.fromEntries(spec.fields.map(({key,start})=>[key,start])),...(eye?{infinity:false}:{})});
  const keys=Object.keys(initial()),slots=['source','optic','detector','extra'];
  function valid(s){
    return isRecord(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&
      common.every(key=>typeof s[key]==='boolean')&&(!eye||typeof s.infinity==='boolean')&&
      (!s.lit||s.source)&&spec.fields.every(({key,min,max})=>allowed(s[key],min,max))&&(!s.read||!check(id,s));
  }
  function apply(s,action){
    if(!valid(s)||!isRecord(action))return {message:messages.invalid};
    const {type,value}=action;
    const patch=state=>({state:{...s,...state,read:false}});
    if(slots.includes(type))return patch(type==='source'?{source:!s.source,lit:false}:{[type]:!s[type]});
    if(type==='power')return s.source?patch({lit:!s.lit}):{message:messages.source};
    if(type==='infinity'&&eye&&s.source)return patch({infinity:!s.infinity});
    if(type==='read'){
      const error=check(id,s);
      return error?{message:error}:{state:{...s,read:true},message:messages.captured};
    }
    const field=spec.fields.find(row=>row.key===type);
    if(field&&s[field.requires]&&allowed(value,field.min,field.max)){
      return value===s[type]?{state:s}:patch({[type]:value});
    }
    return {message:messages.invalid};
  }
  function measure(s){
    if(!valid(s)||!s.read)return null;
    const m=focusObservation(id,s);
    switch(id){
      case 'camera_defocus':return {objectM:m.object,focusM:m.focus,fNumber:m.fNumber,apertureMm:fixed(m.aperture),
        sensorMm:fixed(m.sensor),blurMm:fixed(m.blur)};
      case 'eye_correction':return {farPointM:m.farPoint,objectInverseM:fixed(m.inverse),glassesD:m.correction,
        accommodationD:m.accommodation,eyeD:fixed(m.eye),blurMm:fixed(m.blur)};
      case 'spherical_aberration':return {heightRatio:m.heightRatio,radiusCm:m.radius,index:m.index,focusCm:m.screen,
        paraxialCm:fixed(m.paraxial),shiftCm:fixed(m.screen-m.paraxial)};
      case 'chromatic_lens':return {wavelengthNm:m.wavelength,curvatureCm:m.curvature,index:fixed(m.index,5),
        focusCm:m.screen,shiftMm:fixed((m.screen-m.reference)*10,1)};
    }
    return null;
  }
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),events={signal:abort.signal};
    const format=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumFractionDigits:4});
    const button=(key,label)=>`<button type="button" data-focus-action="${key}">${t(label)}</button>`;
    host.innerHTML=`<div class="focus-optics-bench">
      <div class="focus-optics-controls">${Object.entries(spec.parts).map(([key,label])=>button(key,label)).join('')}</div>
      <div class="focus-optics-stage"><canvas width="640" height="254" aria-hidden="true"></canvas></div>
      <div class="focus-optics-controls">${spec.fields.map(field=>`<label>${t(field.label)}
        <input type="number" data-focus-setting="${field.key}" min="${field.min/field.scale}" max="${field.max/field.scale}" step="${field.step/field.scale}" inputmode="decimal"></label>`).join('')}</div>
      <div class="focus-optics-controls">${button('power',words('Bật đèn','Switch on'))}
        ${eye?button('infinity',words('Vật ở vô cực','Target at infinity')):''}${button('read',words('Đọc số','Read'))}</div>
      <p data-focus-guidance role="status"></p><output data-focus-result></output></div>`;
    const inputs=[...host.querySelectorAll('[data-focus-setting]')],buttons=[...host.querySelectorAll('[data-focus-action]')];
    const status=host.querySelector('[data-focus-guidance]'),result=host.querySelector('[data-focus-result]');
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
    function paint(){
      const s=getState(),m=focusObservation(id,s),problem=check(id,s);
      for(const input of inputs){
        const field=spec.fields.find(item=>item.key===input.dataset.focusSetting);
        if(input.ownerDocument.activeElement!==input)input.value=String(s[field.key]/field.scale);
        input.disabled=!s[field.requires]||(eye&&field.key==='object'&&s.infinity);
      }
      for(const key of buttons){
        const type=key.dataset.focusAction;
        if(type!=='read')key.setAttribute('aria-pressed',String(Boolean(s[type==='power'?'lit':type])));
        if(type==='power')key.textContent=t(s.lit?words('Tắt đèn','Switch off'):words('Bật đèn','Switch on'));
      }
      status.textContent=t(problem??(s.read?messages.captured:messages.ok));
      if(!s.read)result.value='';
      else if(id==='camera_defocus'||eye)result.value=t(words('Vệt','Spot'))+' Ø '+format.format(fixed(m.blur))+' mm';
      else result.value=t(words('Giao trục','Axis crossing'))+' '+format.format(m.screen)+' cm';
      if(ctx)drawFocus(ctx,id,s,m);
    }
    host.addEventListener('change',event=>{
      const input=event.target,field=spec.fields.find(item=>item.key===input.dataset.focusSetting);
      if(!field)return;
      dispatch({type:field.key,value:Math.round(input.valueAsNumber*field.scale)});
      input.value=String(getState()[field.key]/field.scale);
    },events);
    host.addEventListener('click',event=>{
      const type=event.target.closest('[data-focus-action]')?.dataset.focusAction;
      if(type)dispatch({type});
    },events);
    paint();
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:spec.name,columns:spec.columns,initial,apply,validate:valid,measure,mount,
    prompt:words('Lắp dụng cụ trên ray, bật sáng và chỉnh quang cụ đến khi có số đọc.',
      'Assemble the instruments on the rail, switch on the light and adjust the optics for a reading.'),
    task:spec.task,limitations:spec.limit,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected)&&isRecord(row)&&Object.keys(row).length===spec.columns.length&&spec.columns.every(({key})=>row[key]===expected[key]);
    },
  };
}

// Visual x coordinates are shown schematically with the screen scale enlarged.
export const focusLensX=-1.36;
export function focusLayout(id,m){
  if(id==='camera_defocus')return {source:-3-m.object*.19,detector:focusLensX+(m.sensor-49)*.53};
  if(id==='eye_correction')return {source:Number.isFinite(m.object)?-3.08-m.object*.19:-4.0,detector:.93};
  if(id==='spherical_aberration')return {source:-3.57,detector:focusLensX+m.screen*.084};
  return {source:-3.57,detector:focusLensX+m.screen*.128};
}
export function focusRays(id,s,m=focusObservation(id,s),layout=focusLayout(id,m)){
  if(!s.source||!s.lit)return [];
  const x=focusLensX;
  const radius=id==='camera_defocus'?(s.extra?m.aperture/36:.54):
    id==='spherical_aberration'?m.heightRatio*.76:id==='eye_correction'?.24:.34;
  const hasRefraction=s.optic&&(id!=='spherical_aberration'||s.extra);
  return [-1,1].map(sign=>{
    const y=sign*radius;
    const start=id==='camera_defocus'||id==='eye_correction'&&Number.isFinite(m.object)?0:y;
    const interfaceX=id==='spherical_aberration'?x+m.surfaceX*.084:x;
    let last=y;
    if(hasRefraction)switch(id){
      case 'camera_defocus':last=y*(1-m.sensor/m.image);break;
      case 'eye_correction':last=y*(1-17/m.imageMm);break;
      case 'spherical_aberration':last=y*(1-(m.screen-m.surfaceX)/(m.focus-m.surfaceX));break;
      case 'chromatic_lens':last=y*(1-m.screen/m.focal);break;
    }
    const physicalEnd=Math.max(interfaceX+.11,layout.detector);
    return {incident:[[layout.source,start],[interfaceX,y]],out:[[interfaceX,y],[physicalEnd,last]]};
  });
}

function drawFocus(ctx,id,s,m){
  const map=focusLayout(id,m),screen=x=>320+x*64;
  ctx.fillStyle='#183748';ctx.fillRect(0,0,640,254);
  ctx.fillStyle='#678994';ctx.fillRect(22,203,592,6);
  for(const [visible,x,color] of [[s.source,map.source,'#e5ad5d'],[s.optic,focusLensX,'#7be2df'],[s.detector,map.detector,'#d1e9df']]){
    if(!visible)continue;
    ctx.fillStyle=color;ctx.fillRect(screen(x)-4,64,8,104);
  }
  for(const ray of focusRays(id,s,m,map))for(const [points,color] of [[ray.incident,'#ffc676'],[ray.out,'#a2eefd']]){
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
    points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](screen(x),116-y*72));
    ctx.stroke();
  }
}

export const camera_defocusPractice=create('camera_defocus');
export const eye_correctionPractice=create('eye_correction');
export const spherical_aberrationPractice=create('spherical_aberration');
export const chromatic_lensPractice=create('chromatic_lens');
