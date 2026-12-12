import {evaluate} from '../models.js?v=74';

const label=(vi,en)=>[vi,en];
const col=(key,vi,en,unit='')=>({key,label:label(vi,en),unit});
const numeric=(key,copy,min,max,initial,scale=1,step=1,requires='first')=>
  ({key,copy,min,max,initial,scale,step,requires});
const sourceNames={
  separated_lenses:label('Vật sáng','Illuminated target'),magnifier:label('Thước sáng','Illuminated scale'),
  telescope:label('Nguồn xa','Distant source'),microscope:label('Tiêu bản','Specimen'),
  pinhole:label('Vật sáng','Illuminated target'),
};
const detectorNames={
  separated_lenses:label('Đầu dò ảnh','Image detector'),magnifier:label('Ống ngắm','Collimation scope'),
  telescope:label('Ống đo góc','Angular scope'),microscope:label('Ống ngắm','Collimation scope'),
  pinhole:label('Màn và kim','Screen and pointer'),
};
const close=(x,y,tolerance)=>Math.abs(x-y)<=tolerance;
const fixed=(v,n=3)=>Number(v.toFixed(n))||0;
const note={
  invalid:label('Thiết lập nằm ngoài tầm dụng cụ.','This setting is outside the instrument range.'),
  source:label('Lắp nguồn hoặc vật sáng vào ray.','Fit the source or illuminated object to the rail.'),
  lens:label('Gắn quang cụ thứ nhất vào giá.','Fit the first optical component to the holder.'),
  second:label('Gắn kính thứ hai vào ray.','Fit the second lens to the rail.'),
  detector:label('Lắp dụng cụ ở đầu thu.','Fit the detector to the rail.'),
  lamp:label('Bật đèn chiếu sáng.','Switch on the illumination.'),
  screen:label('Ảnh thật cần màn ở sau kính thứ hai.','A real image needs a screen after the second lens.'),
  virtual:label('Ảnh ảo cần kim dò thị sai thay màn.','A virtual image needs a parallax pointer instead of a screen.'),
  infinite:label('Chùm ló song song. Đổi sang ống đo song song để xác nhận.','The emerging rays are parallel. Fit the collimation scope to confirm.'),
  range:label('Ảnh nằm ngoài hành trình đo của ray. Đổi khoảng cách vật hoặc hai kính.','The image lies outside the rail range. Move the object or the lenses.'),
  focus:label('Dịch đầu dò đến vị trí hai tia cùng hội tụ hoặc cùng kéo dài về.','Move the detector to the point where the rays meet or their extensions intersect.'),
  loupe:label('Dịch thước tới tiêu diện để chùm ló song song.','Move the scale to the focal plane so the emerging rays are parallel.'),
  telescope:label('Trượt thị kính đến khi chùm ló từ nguồn xa song song trở lại.','Slide the eyepiece until light from the distant source emerges parallel again.'),
  microInterval:label('Điều chỉnh khoảng cách hai kính để độ dài quang học trong 10–20 cm.','Adjust the lens spacing so the optical interval is within 10–20 cm.'),
  microPosition:label('Chỉnh tiêu bản đến khi ảnh qua vật kính nằm tại tiêu diện trước thị kính.','Focus the specimen until its objective image lies in the front focal plane of the eyepiece.'),
  pinClipped:label('Ảnh đảo vượt khỏi thang màn. Chọn màn rộng hơn hoặc dời dụng cụ.','The inverted image exceeds the screen scale. Select a wider scale or move the apparatus.'),
  pinMark:label('Kéo kim đến đầu mũi tên lộn ngược trên màn.','Move the pointer to the tip of the inverted arrow on the screen.'),
  ready:label('Có thể ghi số đo.','The reading can be recorded.'),
};
const singleFocal=numeric('focal',label('Tiêu cự kính (cm)','Lens focal length (cm)'),20,150,50,10,5);
const telescopeObjective=numeric('objective',label('Tiêu cự vật kính (cm)','Objective focal length (cm)'),20,100,60,1,5);
const telescopeEyepiece=numeric('eyepiece',label('Tiêu cự thị kính (cm)','Eyepiece focal length (cm)'),20,100,50,10,5,'second');
const microscopeObjective=numeric('objective',label('Tiêu cự vật kính (cm)','Objective focal length (cm)'),5,20,10,10,1);
const microscopeEyepiece=numeric('eyepiece',label('Tiêu cự thị kính (cm)','Eyepiece focal length (cm)'),20,80,50,10,5,'second');

export const imagingRail={
  separated_lenses:{
    name:label('Hai thấu kính cách nhau và ảnh trung gian','Separated lenses and intermediate image'),
    first:label('Vật kính 10 cm','First lens 10 cm'),second:label('Kính 2 15 cm','Second lens 15 cm'),
    fields:[
      numeric('object',label('Vật cách kính 1 (cm)','Object to lens 1 (cm)'),150,800,300,10,1,'source'),
      numeric('gap',label('Hai kính cách nhau (cm)','Lens separation (cm)'),50,600,250,10,1,'second'),
      numeric('screen',label('Đầu dò cách kính 2 (cm)','Detector from lens 2 (cm)'),-1200,2000,200,10,1,'detector'),
    ],
    task:label('Đổi vị trí kính 2 để khảo sát ảnh thật, ảnh ảo và trường hợp vô cực. So sánh với ảnh trung gian của kính 1.',
      'Move lens 2 to investigate real, virtual and infinite images. Compare the outcome with the intermediate image from lens 1.'),
    limit:label('Kính mỏng hội tụ có tiêu cự 10 cm và 15 cm. Ảnh thật mang dấu dương, ảnh ảo mang dấu âm. Nghịch đảo khoảng ảnh bằng 0 khi ảnh ở vô cực.',
      'Thin converging lenses of focal lengths 10 cm and 15 cm. Positive and negative distances identify real and virtual images. The reciprocal image distance is zero at infinity.'),
    columns:[col('objectCm','Khoảng vật','Object distance','cm'),col('gapCm','Khoảng hai kính','Lens separation','cm'),
      col('intermediateCm','Ảnh trung gian','Intermediate image','cm'),col('imageVergenceD','Nghịch đảo khoảng ảnh','Reciprocal image distance','m⁻¹'),
      col('imageSide','Ảnh thật +1, ảo −1, vô cực 0','Real +1, virtual −1, infinity 0')],
  },
  magnifier:{
    name:label('Kính lúp khi ngắm chừng ở vô cực','Magnifier focused at infinity'),
    first:label('Kính lúp','Magnifier'),
    fields:[singleFocal,numeric('object',label('Thước cách kính (cm)','Scale to lens (cm)'),10,200,80,10,1,'source')],
    task:label('Dịch vật đến tiêu diện. So bội giác khi thay kính tiêu cự khác; quan sát góc ló qua ống ngắm.',
      'Move the scale to the focal plane. Compare angular magnification for two lenses while observing the emerging angle through the scope.'),
    limit:label('Đo góc nhỏ, mắt gần kính, cực cận 25 cm. Tia ló song song khi vật ở tiêu diện; ống ngắm đo góc, không tạo ảnh trên màn.',
      'Small angles, eye close to the lens, near point 25 cm. At the focal plane the beam is collimated; the scope measures angle rather than projecting an image.'),
    columns:[col('focalCm','Tiêu cự','Focal length','cm'),col('objectCm','Khoảng vật','Object distance','cm'),
      col('angular','Bội giác','Angular magnification'),col('powerD','Độ tụ','Power','D')],
  },
  telescope:{
    name:label('Kính thiên văn khúc xạ','Refracting telescope'),
    first:label('Vật kính','Objective'),second:label('Thị kính','Eyepiece'),
    fields:[telescopeObjective,telescopeEyepiece,numeric('gap',label('Chiều dài ống (cm)','Tube length (cm)'),180,1150,550,10,1,'second')],
    task:label('Ngắm vật xa, chỉnh chiều dài ống rồi so độ lớn và chiều ảnh khi thay thị kính.',
      'Aim at a distant target, adjust the tube length and compare magnification and image orientation with a different eyepiece.'),
    limit:label('Hai kính hội tụ đồng trục, nguồn xa ở góc nhỏ. Bội giác góc âm biểu thị ảnh đảo. Ống ngắm chuẩn đặt sát thị kính.',
      'Two coaxial converging lenses and a distant source at a small angle. Negative angular magnification denotes inversion. The calibrated scope is close to the eyepiece.'),
    columns:[col('objectiveCm','Tiêu cự vật kính','Objective focal length','cm'),col('eyepieceCm','Tiêu cự thị kính','Eyepiece focal length','cm'),
      col('lengthCm','Chiều dài ống đo','Measured tube length','cm'),col('angular','Bội giác có dấu','Signed angular magnification')],
  },
  microscope:{
    name:label('Kính hiển vi quang học','Compound microscope'),
    first:label('Vật kính','Objective'),second:label('Thị kính','Eyepiece'),
    fields:[microscopeObjective,microscopeEyepiece,
      numeric('gap',label('Hai kính cách nhau (cm)','Lens separation (cm)'),125,300,220,10,1,'second'),
      numeric('object',label('Tiêu bản cách vật kính (cm)','Specimen to objective (cm)'),4500,34000,11000,10000,1,'source')],
    task:label('Chỉnh tiêu bản và ống ngắm để nhìn ảnh rõ ở vô cực. Đo độ phóng đại vật kính và bội giác toàn hệ rồi thay thị kính.',
      'Adjust the specimen and focusing tube for a collimated image. Measure objective magnification and total angular gain, then change the eyepiece.'),
    limit:label('Tiêu bản đặt sát ngoài tiêu diện vật kính, ảnh trung gian ở tiêu diện thị kính. Khoảng cực cận 25 cm; độ lớn bội giác theo quang hình cận trục.',
      'The specimen lies just outside the objective focal plane and the intermediate image lies in the eyepiece focal plane. Near point is 25 cm; paraxial magnifications are reported as magnitudes.'),
    columns:[col('objectiveCm','Tiêu cự vật kính','Objective focal length','cm'),col('eyepieceCm','Tiêu cự thị kính','Eyepiece focal length','cm'),
      col('objectCm','Khoảng tiêu bản','Specimen distance','cm'),col('intervalCm','Độ dài quang học','Optical interval','cm'),
      col('linear','Độ phóng đại vật kính','Objective magnification'),col('angular','Bội giác toàn hệ','Total angular magnification')],
  },
  pinhole:{
    name:label('Ảnh qua lỗ nhỏ','Pinhole imaging'),
    first:label('Vách lỗ nhỏ','Pinhole plate'),
    fields:[
      numeric('object',label('Vật cách lỗ (m)','Object to pinhole (m)'),50,500,200,100,10,'source'),
      numeric('screen',label('Màn cách lỗ (m)','Screen to pinhole (m)'),10,100,30,100,5,'detector'),
      numeric('height',label('Chiều cao vật (m)','Object height (m)'),10,200,100,100,10,'source'),
      numeric('marker',label('Kim dưới trục (cm)','Pointer below axis (cm)'),0,4000,80,10,1,'detector'),
    ],
    task:label('Lắp vách lỗ nhỏ, đưa màn tới hai vị trí rồi kéo kim tới đầu ảnh. So chiều cao ảnh với tỉ số khoảng cách.',
      'Fit the pinhole plate, move the screen to two positions and set the pointer to the image tip. Compare image height with the distance ratio.'),
    limit:label('Tia truyền thẳng, bỏ qua kích thước lỗ và nhiễu xạ. Dấu âm biểu thị ảnh ngược; vạch màn cho biết độ lớn chiều cao.',
      'Straight-line rays; aperture size and diffraction are omitted. The negative sign denotes an inverted image; the ruler reports the magnitude of its height.'),
    columns:[col('objectM','Khoảng vật','Object distance','m'),col('screenM','Khoảng màn','Screen distance','m'),col('heightM','Chiều cao vật','Object height','m'),
      col('imageCm','Chiều cao ảnh có dấu','Signed image height','cm'),col('magnification','Độ phóng đại','Magnification')],
  },
};

export function railOptics(id,s){
  switch(id){
    case 'separated_lenses':{
      const object=s.object/10,distance=s.gap/10;
      const model=evaluate(id,{object,separation:distance});
      return {object,gap:distance,f1:10,f2:15,intermediate:model.intermediate,image:model.image,magnification:model.magnification};
    }
    case 'magnifier':{
      const f1=s.focal/10,object=s.object/10;
      const model=evaluate(id,{focal:f1});
      return {f1,object,angular:model.magnification,power:model.power};
    }
    case 'telescope':{
      const f1=s.objective,f2=s.eyepiece/10,gap=s.gap/10;
      const model=evaluate(id,{objective:f1,eyepiece:f2});
      return {f1,f2,gap,focusedGap:model.lengthNow,angular:model.magnification};
    }
    case 'microscope':{
      const f1=s.objective/10,f2=s.eyepiece/10,gap=s.gap/10,object=s.object/10000;
      const interval=gap-f1-f2;
      const model=evaluate(id,{objective:f1,eyepiece:f2,interval});
      return {f1,f2,gap,object,intermediate:object>f1?f1*object/(object-f1):null,interval,
        linear:model.linear,angular:model.magnification};
    }
    case 'pinhole':{
      const object=s.object/100,screen=s.screen/100,height=s.height/100;
      const model=evaluate(id,{distance:object,screen,height});
      return {object,screen,height,image:model.image,magnification:model.magnification};
    }
  }
  return null;
}
function needed(id,s){
  const spec=imagingRail[id];
  if(!s.source)return note.source;
  if(!s.first)return note.lens;
  if(spec.second&&!s.second)return note.second;
  if(!s.detector)return note.detector;
  if(!s.lit)return note.lamp;
  const m=railOptics(id,s);
  switch(id){
    case 'separated_lenses':
      if(m.image===null)return s.probe===2&&s.screen>=100&&s.screen<=850?null:note.infinite;
      if(m.image< -120||m.image>200||Math.abs(m.image)<1)return note.range;
      if(m.image<0&&s.probe!==1)return note.virtual;
      if(m.image>0&&s.probe!==0)return note.screen;
      return close(m.image,s.screen/10,.26)?null:note.focus;
    case 'magnifier':return close(m.object,m.f1,.15)?null:note.loupe;
    case 'telescope':return close(m.gap,m.focusedGap,.25)?null:note.telescope;
    case 'microscope':
      if(m.interval<10-1e-9||m.interval>20+1e-9)return note.microInterval;
      return m.intermediate!==null&&close(m.intermediate,m.gap-m.f2,.38)?null:note.microPosition;
    case 'pinhole':
      if(Math.abs(m.image)>s.ruler)return note.pinClipped;
      return s.marker<=s.ruler*10&&close(-m.image,s.marker/10,.6)?null:note.pinMark;
  }
  return note.invalid;
}
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const ranged=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const probeLabels=[label('Màn hứng','Projection screen'),label('Kim thị sai','Parallax pointer'),label('Ống đo song song','Collimation scope')];
const rulers=[40,100,400];

function createPractice(id){
  const spec=imagingRail[id],contact=Boolean(spec.second);
  const controls={source:sourceNames[id],first:spec.first,...(contact?{second:spec.second}:{}),detector:detectorNames[id]};
  const slots=['source','first',...(contact?['second']:[]),'detector'];
  const checkExtra=id==='separated_lenses'?(s=>ranged(s.probe,0,2)):id==='pinhole'?(s=>rulers.includes(s.ruler)):(()=>true);
  function initial(){
    return {...Object.fromEntries(slots.map(key=>[key,false])),lit:false,read:false,
      ...Object.fromEntries(spec.fields.map(field=>[field.key,field.initial])),
      ...(id==='separated_lenses'?{probe:0}:id==='pinhole'?{ruler:40}:{})};
  }
  const keys=Object.keys(initial());
  function validate(s){
    return plain(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&
      [...slots,'lit','read'].every(key=>typeof s[key]==='boolean')&&(!s.lit||s.source)&&
      spec.fields.every(({key,min,max})=>ranged(s[key],min,max))&&checkExtra(s)&&(!s.read||!needed(id,s));
  }
  function apply(s,op){
    if(!validate(s)||!plain(op))return {message:note.invalid};
    const {type,value}=op;
    const change=patch=>({state:{...s,...patch,read:false}});
    if(slots.includes(type)){
      return change(type==='source'?{source:!s.source,lit:false}:{[type]:!s[type]});
    }
    if(type==='power')return s.source?change({lit:!s.lit}):{message:note.source};
    if(type==='read'){
      const reason=needed(id,s);
      return reason?{message:reason}:{state:{...s,read:true},message:note.ready};
    }
    if(type==='probe'&&id==='separated_lenses'&&s.detector&&ranged(value,0,2))return change({probe:value});
    if(type==='ruler'&&id==='pinhole'&&s.detector&&rulers.includes(value))return change({ruler:value,marker:Math.min(s.marker,value*10)});
    const field=spec.fields.find(item=>item.key===type);
    if(field&&s[field.requires]&&ranged(value,field.min,field.max)){
      return value===s[type]?{state:s}:change({[type]:value});
    }
    return {message:note.invalid};
  }
  function measure(s){
    if(!validate(s)||!s.read)return null;
    const m=railOptics(id,s);
    switch(id){
      case 'separated_lenses':return {objectCm:m.object,gapCm:m.gap,intermediateCm:fixed(m.intermediate),
        imageVergenceD:m.image===null?0:fixed(1000/s.screen),imageSide:m.image===null?0:Math.sign(m.image)};
      case 'magnifier':return {focalCm:m.f1,objectCm:m.object,angular:fixed(m.angular),powerD:fixed(m.power)};
      case 'telescope':return {objectiveCm:m.f1,eyepieceCm:m.f2,lengthCm:m.gap,angular:fixed(m.angular)};
      case 'microscope':return {objectiveCm:m.f1,eyepieceCm:m.f2,objectCm:m.object,intervalCm:fixed(m.interval),linear:fixed(m.linear),angular:fixed(m.angular)};
      case 'pinhole':return {objectM:m.object,screenM:m.screen,heightM:m.height,imageCm:-s.marker/10||0,magnification:fixed(-s.marker/(1000*m.height),4)};
    }
    return null;
  }
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),options={signal:abort.signal};
    const format=new Intl.NumberFormat(t(label('vi-VN','en-US')),{maximumFractionDigits:3});
    const button=(key,copy)=>`<button type="button" data-imaging-action="${key}">${t(copy)}</button>`;
    const fields=spec.fields.map(({key,copy,min,max,scale,step})=>
      `<label>${t(copy)} <input type="number" data-imaging-setting="${key}" min="${min/scale}" max="${max/scale}" step="${step/scale}" inputmode="decimal"></label>`);
    const selector=id==='separated_lenses'?`<label>${t(label('Dụng cụ đo','Detector type'))}<select data-imaging-setting="probe">${probeLabels.map((copy,i)=>`<option value="${i}">${t(copy)}</option>`).join('')}</select></label>`:
      id==='pinhole'?`<label>${t(label('Tầm đo màn (cm)','Screen range (cm)'))}<select data-imaging-setting="ruler">${rulers.map(n=>`<option>${n}</option>`).join('')}</select></label>`:'';
    host.innerHTML=`<div class="imaging-rail-bench">
      <div class="imaging-rail-controls">${Object.entries(controls).map(([key,copy])=>button(key,copy)).join('')}</div>
      <div class="imaging-rail-stage"><canvas width="640" height="248" aria-hidden="true"></canvas></div>
      <div class="imaging-rail-controls">${fields.join('')}${selector}</div>
      <div class="imaging-rail-controls">${button('power',label('Bật đèn','Light on'))}${button('read',label('Đọc số','Read'))}</div>
      <p role="status" data-imaging-guidance></p><output data-imaging-result></output>
    </div>`;
    const inputs=[...host.querySelectorAll('[data-imaging-setting]')];
    const buttons=[...host.querySelectorAll('[data-imaging-action]')];
    const guidance=host.querySelector('[data-imaging-guidance]'),result=host.querySelector('[data-imaging-result]');
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
    function paint(){
      const s=getState(),m=railOptics(id,s),reason=needed(id,s);
      for(const input of inputs){
        const field=spec.fields.find(item=>item.key===input.dataset.imagingSetting);
        input.disabled=!s[field?.requires??'detector'];
        if(input.ownerDocument.activeElement!==input)input.value=String(s[input.dataset.imagingSetting]/(field?.scale??1));
      }
      for(const button of buttons){
        const key=button.dataset.imagingAction;
        if(key!=='read')button.setAttribute('aria-pressed',String(Boolean(s[key==='power'?'lit':key])));
        if(key==='power')button.textContent=t(s.lit?label('Tắt đèn','Light off'):label('Bật đèn','Light on'));
      }
      guidance.textContent=t(reason??note.ready);
      if(!s.read)result.value='';
      else if(id==='separated_lenses')result.value=m.image===null?t(label('Ảnh ở vô cực','Image at infinity')):
        t(label('Khoảng ảnh','Image distance'))+' '+format.format(s.screen/10)+' cm · × '+format.format(fixed(m.magnification));
      else if(id==='pinhole')result.value=format.format(-s.marker/10)+' cm';
      else result.value=t(label('Bội giác','Angular magnification'))+' × '+format.format(fixed(m.angular));
      if(ctx) drawImagingSchematic(ctx,id,s,m);
    }
    host.addEventListener('click',event=>{
      const type=event.target.closest('[data-imaging-action]')?.dataset.imagingAction;
      if(type)dispatch({type});
    },options);
    host.addEventListener('change',event=>{
      const input=event.target,type=input.dataset.imagingSetting;
      if(!type)return;
      const scale=spec.fields.find(field=>field.key===type)?.scale??1;
      dispatch({type,value:Math.round(Number(input.value)*scale)});
      input.value=String(getState()[type]/scale);
    },options);
    paint();
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:spec.name,columns:spec.columns,
    prompt:label('Lắp nguồn, quang cụ và đầu dò ngay trên ray. Bật sáng rồi di chuyển dụng cụ để lấy số đo.',
      'Fit the source, optics and detector on the rail. Switch on the illumination and move an instrument to take a reading.'),
    task:spec.task,limitations:spec.limit,initial,apply,validate,measure,mount,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected)&&plain(row)&&Object.keys(row).length===spec.columns.length&&
        spec.columns.every(({key})=>row[key]===expected[key]);
    }
  };
}

// Position is calibrated independently on each side of the first element so
// a microscope specimen remains operable alongside a full-size assembly.
export function imagingCoordinates(id,s,m=railOptics(id,s)){
  switch(id){
    case 'separated_lenses':return {start:-m.object*.028,first:0,second:m.gap*.055,end:m.gap*.055+(s.screen<0?s.screen*.0018:s.screen*.00105)};
    case 'magnifier':return {start:-m.object*.245,first:0,second:null,end:2.82};
    case 'telescope':return {start:-2.85,first:0,second:m.gap*.040,end:m.gap*.040+.58};
    case 'microscope':return {start:-m.object*.94,first:0,second:m.gap*.148,end:m.gap*.148+.58};
    case 'pinhole':return {start:-m.object*.68,first:0,second:null,end:m.screen*3.28};
  }
  return null;
}

export function imagingRays(id,s,m=railOptics(id,s),x=imagingCoordinates(id,s,m)){
  if(!s.source||!s.lit)return [];
  if(id==='pinhole'){
    if(!s.first)return [];
    const tip=.21+.48*m.height/2;
    return [{incident:[[x.start,tip],[x.first,0]],out:[[x.first,0],[x.end,m.image/s.ruler*.56]]},
      {incident:[[x.start,0],[x.first,0]],out:[[x.first,0],[x.end,0]]}];
  }
  const optical=id==='telescope'
    ?{tip:0,startDistance:30,heights:[-.23,.23],unit:1.45,startSlope:.003,exit:8}
    :id==='microscope'
      ?{tip:.006,startDistance:m.object,heights:[-.014,.014],unit:1.5,exit:2.2}
      :id==='magnifier'
        ?{tip:.14,startDistance:m.object,heights:[-.14,.14],unit:1.15,exit:13}
        :{tip:.26,startDistance:m.object,heights:[-.21,.21],unit:1.4,exit:s.screen>0?s.screen/10:35};
  return optical.heights.map(y=>{
    let slope=optical.startSlope??(y-optical.tip)/optical.startDistance;
    const tip=id==='telescope'?y-slope*optical.startDistance:optical.tip;
    const yAt=h=>h*optical.unit;
    const incident=[[x.start,yAt(tip)],[x.first,yAt(y)]];
    if(!s.first)return {incident,out:[]};
    slope-=y/m.f1;
    let previousX=x.first,previousY=y;
    const out=[[previousX,yAt(previousY)]];
    if(s.second){
      previousX=x.second;
      previousY=y+slope*m.gap;
      out.push([previousX,yAt(previousY)]);
      slope-=previousY/m.f2;
    }
    if(id==='separated_lenses'&&s.screen<0&&s.second){
      out.push([Math.min(5.37,previousX+.67),yAt(previousY+slope*35)]);
      return {incident,out,extension:[[previousX,yAt(previousY)],[x.end,yAt(previousY+slope*s.screen/10)]]};
    }
    // The unmounted second slot still marks the free-propagation distance.
    const exit=optical.exit+(!s.second&&m.gap?m.gap:0);
    out.push([x.end,yAt(previousY+slope*exit)]);
    return {incident,out};
  });
}

function drawImagingSchematic(ctx,id,s,m) {
  const {start,first,second,end}=imagingCoordinates(id,s,m);
  const px=x=>281+x*60;
  const axis=111;
  ctx.fillStyle='#183747';ctx.fillRect(0,0,640,248);
  ctx.fillStyle='#7694a0';ctx.fillRect(24,209,592,7);
  const parts=[[s.source,start,'#f5b95f'],[s.first,first,'#72dbde'],[s.second,second,'#bba7ec'],[s.detector,end,'#b8d8df']];
  for(const [fitted,x,color] of parts){
    if(!fitted)continue;
    ctx.fillStyle=color;
    ctx.fillRect(px(x)-4,69,8,104);
  }
  for(const {incident,out,extension} of imagingRays(id,s,m))for(const [points,color,dashed] of
    [[incident,'#f8c576',false],[out,'#77e3ec',false],[extension,'#bedfdc',true]]){
    if(!points?.length)continue;
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dashed?[3,3]:[]);
    ctx.beginPath();
    for(const [i,[x,y]] of points.entries())ctx[i===0?'moveTo':'lineTo'](px(x),axis-y*74);
    ctx.stroke();
  }
}

export const separated_lensesPractice=createPractice('separated_lenses');
export const magnifierPractice=createPractice('magnifier');
export const telescopePractice=createPractice('telescope');
export const microscopePractice=createPractice('microscope');
export const pinholePractice=createPractice('pinhole');
