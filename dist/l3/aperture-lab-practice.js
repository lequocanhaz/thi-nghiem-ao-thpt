import {evaluate} from '../models.js?v=74';

const words=(vi,en)=>[vi,en];
const field=(vi,en,min,max,initial,scale=1)=>({label:words(vi,en),min,max,initial,scale});
const col=(key,vi,en,unit='')=>({key,label:words(vi,en),unit});
const round=(n,digits=7)=>Number(n.toFixed(digits))||0;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const rad=Math.PI/180;
const wavelength=field('Bước sóng (nm)','Wavelength (nm)',380,750,550);
export const apertureLabs={
  finite_double_slit:{
    name:words('Hai khe hữu hạn và đường bao nhiễu xạ','Finite double slit and diffraction envelope'),
    optic:words('Bản hai khe','Double-slit plate'),
    fields:{
      position:field('Vị trí đầu dò (mm)','Detector position (mm)',-600,600,100,100),
      width:field('Bề rộng mỗi khe (mm)','Slit width (mm)',20,150,50,1000),
      separation:field('Khoảng cách hai khe (mm)','Slit spacing (mm)',200,1000,500,1000),
    },
    columns:[col('positionMM','Vị trí đầu dò','Detector position','mm'),col('intensity','Cường độ chuẩn hóa','Normalized intensity'),
      col('envelope','Đường bao','Envelope'),col('order','Tọa độ bậc vân','Fringe order coordinate'),
      col('widthMM','Bề rộng mỗi khe','Slit width','mm'),col('separationMM','Khoảng cách hai khe','Slit spacing','mm')],
    prompt:words('Lắp bản khe và đầu dò, căn trục rồi kéo đầu dò ngang màn để tìm vân.','Fit the slit plate and detector, align the rail, and scan across the screen.'),
    task:words('Đo tại tâm và tại một vân nằm xa tâm. Đổi bề rộng khe rồi đọc lại tại cùng vị trí.','Read at the center and another fringe. Change slit width and repeat at the same position.'),
    limitations:words('Ánh sáng 550 nm, màn cách 1 m, hai khe giống nhau. Bỏ độ rộng phổ và kích thước nguồn.','550 nm light, a screen 1 m away, and identical slits. Spectral width and source size are neglected.'),
  },
  resolving_power:{
    name:words('Giới hạn phân giải của khẩu độ tròn','Circular-aperture resolution'),
    optic:words('Bản khẩu độ tròn','Circular aperture'),
    fields:{
      spacing:field('Góc tách hai nguồn (µrad)','Source separation (µrad)',0,1500,50),
      diameter:field('Đường kính khẩu (mm)','Aperture diameter (mm)',1,100,20),
      wavelength,
    },
    columns:[col('diameterMM','Đường kính khẩu','Aperture diameter','mm'),col('thresholdURad','Ngưỡng Rayleigh','Rayleigh limit','µrad'),
      col('spacingURad','Góc đã đặt','Actual separation','µrad'),col('resolved','Phân giải được','Resolved'),
      col('wavelengthNM','Bước sóng','Wavelength','nm'),col('arcseconds','Ngưỡng theo giây cung','Limit in arcseconds','arcsec'),
      col('distanceMM','Khoảng tách ở 1 km','Separation at 1 km','mm')],
    prompt:words('Gắn bản khẩu tròn, bật cặp nguồn rồi kéo núm đổi góc tách. Quan sát ảnh và đọc phép thử Rayleigh.','Mount the circular stop, switch on the source pair, and drag the angular separation. Read the Rayleigh test.'),
    task:words('Tìm góc tách nhỏ nhất cho hai nguồn phân giải được. Giữ bước sóng rồi đổi đường kính khẩu.','Find the smallest resolved separation. Keep wavelength fixed and repeat with a different aperture.'),
    limitations:words('Khẩu tròn chiếu đều, ánh sáng đơn sắc. Hai nguồn độc lập. Phán định theo 1,22λ/D; hình vẽ minh họa hai ảnh nhiễu xạ.','Uniform circular aperture, monochromatic light, independent sources. Resolution uses 1.22λ/D; the image illustrates diffraction spots.'),
  },
  fiber_acceptance:{
    name:words('Khẩu độ số của sợi quang','Numerical aperture of an optical fiber'),
    optic:words('Sợi quang lõi–vỏ','Core and cladding fiber'),
    fields:{
      incidence:field('Góc tới ngoài sợi (°)','External incidence (°)',0,890,250,10),
      core:field('Chiết suất lõi','Core index',1450,1600,1500,1000),
      cladding:field('Chiết suất vỏ','Cladding index',1300,1440,1400,1000),
    },
    columns:[col('incidenceDeg','Góc tới ngoài sợi','External incidence','°'),col('coupled','Tia được dẫn','Guided ray'),
      col('acceptanceDeg','Góc nhận giới hạn','Acceptance limit','°'),col('aperture','Khẩu độ số','Numerical aperture'),
      col('criticalDeg','Góc giới hạn lõi–vỏ','Critical core–cladding angle','°'),
      col('internalDeg','Góc tia trong lõi với trục','Internal angle to the axis','°'),col('core','Chiết suất lõi','Core index'),
      col('cladding','Chiết suất vỏ','Cladding index')],
    prompt:words('Lắp sợi quang, căn đầu tia vào tâm rồi thay góc tới ngoài sợi để xem tia đến đầu thu hay thoát ra vỏ.','Fit the fiber, center the beam on the entrance, then vary the external incidence to test if the ray reaches the receiver.'),
    task:words('Ghi một lượt có dẫn và một lượt thất thoát. Đổi chiết suất vỏ rồi tìm lại góc nhận.','Record one guided trial and one leaking trial. Change cladding index and find the acceptance limit again.'),
    limitations:words('Sợi bậc chiết suất, tia kinh tuyến, môi trường ngoài là không khí. Tia sát ngưỡng được tính là trường hợp giới hạn dẫn.','Step-index fiber, meridional rays, with air outside. The exact acceptance angle is treated as the guidance threshold.'),
  },
};
const parts={source:words('Nguồn sáng','Light source'),detector:words('Đầu dò','Detector')};
const flags=['source','optic','detector','aligned','lit','read'];
const messages={
  source:words('Lắp nguồn sáng trước.','Fit the light source.'),
  optic:words('Lắp quang cụ vào giá.','Fit the optical element.'),
  detector:words('Gắn đầu dò trước khi đọc.','Fit the detector before reading.'),
  aligned:words('Căn tâm quang cụ và trục của đầu dò.','Center the optic and detector along the axis.'),
  lit:words('Bật nguồn sáng rồi thử lại.','Switch on the source and try again.'),
  ready:words('Thiết lập xong. Đọc đầu dò để lấy số.','The setup is ready. Read the detector to capture the result.'),
  captured:words('Đã đọc đầu dò. Có thể ghi số.','Detector read. You can record the result.'),
  invalid:words('Thiết lập ngoài thang dụng cụ.','The setting is outside the instrument range.'),
};
function rayInput(id,s){
  return Object.fromEntries(Object.entries(apertureLabs[id].fields).map(([key,f])=>[key,s[key]/f.scale]));
}

export function apertureObservation(id,s){
  const p=rayInput(id,s);
  const d=evaluate(id,p);
  if(id==='finite_double_slit')return {positionMM:p.position,intensity:round(d.intensity),envelope:round(d.envelope),
    order:round(d.order),widthMM:p.width,separationMM:p.separation};
  if(id==='resolving_power')return {
    diameterMM:p.diameter,thresholdURad:round(d.angle),spacingURad:p.spacing,resolved:Number(p.spacing+1e-10>=d.angle),
    wavelengthNM:p.wavelength,arcseconds:round(d.arcseconds),distanceMM:round(d.separation),
  };
  const sinIncidence=Math.sin(p.incidence*rad);
  return {incidenceDeg:p.incidence,coupled:Number(sinIncidence<=d.aperture+1e-12),
    acceptanceDeg:round(d.angle),aperture:round(d.aperture),criticalDeg:round(d.critical),
    internalDeg:round(Math.asin(sinIncidence/p.core)/rad),core:p.core,cladding:p.cladding};
}

function airy(z){
  const radius=Math.abs(z);
  if(radius>=40){
    // First asymptotic correction to J₁ keeps far Airy tails below the central peaks.
    const phase=radius-3*Math.PI/4;
    const bessel=Math.sqrt(2/(Math.PI*radius))*(Math.cos(phase)-3*Math.sin(phase)/(8*radius));
    return (2*bessel/radius)**2;
  }
  // Integrate the circular pupil by mirrored strips near the central spot.
  const slices=36;
  let weighted=0,total=0;
  for(let i=0;i<slices;i++){
    const u=(i+.5)/slices,weight=Math.sqrt(1-u*u);
    weighted+=weight*Math.cos(z*u);
    total+=weight;
  }
  return (weighted/total)**2;
}

export function drawAperture(id,s,ctx,width,height){
  const w=width,h=height;
  ctx.fillStyle='#102c41';ctx.fillRect(0,0,w,h);
  if(!s.lit||!s.optic||!s.detector||!s.aligned)return;
  const p=apertureObservation(id,s);
  ctx.strokeStyle='#557d8b';ctx.lineWidth=Math.max(1,w/500);
  ctx.beginPath();ctx.moveTo(w*.07,h*.84);ctx.lineTo(w*.94,h*.84);ctx.stroke();
  if(id==='finite_double_slit'){
    const settings=rayInput(id,s);
    const samples=Array.from({length:301},(_,i)=>evaluate(id,{...settings,position:(i/150-1)*6}));
    for(const [key,color] of [['envelope','#ffcf7b'],['intensity','#8dfbe1']]){
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,w/260);
      for(let i=0;i<samples.length;i++){
        const x=w*(.07+.87*i/300),y=h*(.84-.71*samples[i][key]);
        if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      ctx.stroke();
    }
    const px=w*(.07+.87*(s.position+600)/1200);
    ctx.strokeStyle='#fff0c4';ctx.lineWidth=Math.max(2,w/200);
    ctx.beginPath();ctx.moveTo(px,h*.14);ctx.lineTo(px,h*.84);ctx.stroke();
  }else if(id==='resolving_power'){
    const offset=p.spacingURad/p.thresholdURad/2,spread=Math.max(2.7,offset+1.48);
    const locations=Array.from({length:231},(_,i)=>(i/115-1)*spread);
    for(const center of [-offset,offset]){
      for(let step=-25;step<=25;step++){
        const location=center+step*.05;
        if(Math.abs(location)<spread)locations.push(location);
      }
    }
    locations.sort((a,b)=>a-b);
    ctx.beginPath();ctx.strokeStyle='#90f0df';ctx.lineWidth=Math.max(2,w/255);
    for(let i=0;i<locations.length;i++){
      const value=locations[i];
      const sum=airy(3.8317*(value-offset))+airy(3.8317*(value+offset));
      const x=w*(.07+.87*(value+spread)/(2*spread)),y=h*(.84-.34*sum);
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.stroke();
    ctx.strokeStyle='#ffd07c';ctx.lineWidth=Math.max(1,w/390);
    for(const location of [-offset,offset]){
      const x=w*(.07+.87*(location+spread)/(2*spread));
      ctx.beginPath();ctx.moveTo(x,h*.64);ctx.lineTo(x,h*.85);ctx.stroke();
    }
  }else{
    ctx.fillStyle='#2f718a';ctx.fillRect(w*.21,h*.36,w*.68,h*.29);
    ctx.fillStyle='#81c7cf';ctx.fillRect(w*.21,h*.41,w*.68,h*.19);
    const rise=Math.tan(p.internalDeg*rad), core=w*.21,cross=h*.094,mid=h*.505;
    const graphScale=w/h;
    ctx.strokeStyle=p.coupled?'#fbd383':'#faaa96';ctx.lineWidth=Math.max(2,w/170);
    ctx.beginPath();ctx.moveTo(w*.04,mid+h*.16*Math.sin(p.incidenceDeg*rad));ctx.lineTo(core,mid);
    let previous=0;
    for(let i=1;i<=120;i++){
      const dx=i/120*w*.68,travel=dx*rise/graphScale;
      if(!p.coupled&&travel>cross){
        ctx.lineTo(core+previous,mid-cross);
        ctx.lineTo(Math.min(w*.96,core+previous+w*.13),h*.16);
        break;
      }
      const folded=((travel+cross)%(4*cross)+4*cross)%(4*cross);
      const departure=folded<=2*cross?folded-cross:3*cross-folded;
      ctx.lineTo(core+dx,mid-departure);
      previous=dx;
    }
    ctx.stroke();
  }
}

export function buildAperturePractice(id){
  const def=apertureLabs[id],fields=Object.entries(def.fields),keys=['source','optic','detector'];
  const labels={...parts,optic:def.optic};
  const initial=()=>({...Object.fromEntries(flags.map(k=>[k,false])),...Object.fromEntries(fields.map(([key,f])=>[key,f.initial]))});
  const blocker=s=>keys.find(k=>!s[k])??(!s.aligned?'aligned':!s.lit?'lit':null);
  const inside=(n,f)=>Number.isInteger(n)&&n>=f.min&&n<=f.max;
  function validate(s){
    return plain(s)&&Object.keys(s).length===flags.length+fields.length&&
      flags.every(key=>typeof s[key]==='boolean')&&fields.every(([key,f])=>inside(s[key],f))&&
      (!s.lit||s.source)&&(!s.aligned||keys.every(key=>s[key]))&&(!s.read||!blocker(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:messages.invalid};
    const changed=value=>({state:{...s,...value,read:false}});
    switch(a.type){
      case 'fit':
        if(keys.includes(a.part))return changed({[a.part]:!s[a.part],aligned:false,...(a.part==='source'?{lit:false}:{})});
        break;
      case 'align': {
        const missing=keys.find(key=>!s[key]);
        return missing?{message:messages[missing]}:changed({aligned:!s.aligned});
      }
      case 'power':return s.source?changed({lit:!s.lit}):{message:messages.source};
      case 'setting':
        if(Object.hasOwn(def.fields,a.key)&&inside(a.value,def.fields[a.key]))return changed({[a.key]:a.value});
        break;
      case 'read': {
        const missing=blocker(s);
        return missing?{message:messages[missing]}:{state:{...s,read:true},message:messages.captured};
      }
    }
    return {message:messages.invalid};
  }
  const measure=s=>validate(s)&&s.read?apertureObservation(id,s):null;
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),opts={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="aperture-lab">
      <div class="aperture-lab-stage"><canvas width="560" height="250" role="img" aria-label="${t(def.name)}"></canvas></div>
      <div class="aperture-lab-row">
        ${Object.entries(labels).map(([key,label])=>`<button type="button" data-aperture-fit="${key}">${t(label)}</button>`).join('')}
        <button type="button" data-aperture-action="align">${t(words('Căn trục','Align'))}</button>
        <button type="button" data-aperture-action="power">${t(words('Bật nguồn','Power'))}</button>
        <button type="button" class="practice-primary" data-aperture-action="read">${t(words('Đọc đầu dò','Read detector'))}</button>
      </div>
      <div class="aperture-lab-fields">
        ${fields.map(([key,f])=>`<label>${t(f.label)}<input type="number" data-aperture-setting="${key}" min="${f.min/f.scale}"
          max="${f.max/f.scale}" step="${1/f.scale}"></label>`).join('')}
      </div><output data-aperture-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector),canvas=q('canvas'),ctx=canvas.getContext('2d');
    const numeric=[...host.querySelectorAll('[data-aperture-setting]')];
    let previous='';
    function paint(s){
      for(const button of host.querySelectorAll('[data-aperture-fit]'))button.setAttribute('aria-pressed',String(s[button.dataset.apertureFit]));
      q('[data-aperture-action=align]').setAttribute('aria-pressed',String(s.aligned));
      q('[data-aperture-action=power]').setAttribute('aria-pressed',String(s.lit));
      for(const element of numeric){
        const key=element.dataset.apertureSetting;
        if(element.ownerDocument.activeElement!==element)element.value=s[key]/def.fields[key].scale;
      }
      const row=measure(s),out=def.columns[1];
      q('[data-aperture-status]').textContent=row?t(out.label)+' · '+fmt.format(row[out.key])+(out.unit?' '+out.unit:''):
        t(messages[blocker(s)??'ready']);
      const signature=JSON.stringify(s);
      if(signature!==previous){previous=signature;drawAperture(id,s,ctx,canvas.width,canvas.height);}
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.apertureFit)dispatch({type:'fit',part:button.dataset.apertureFit});
      if(button?.dataset.apertureAction)dispatch({type:button.dataset.apertureAction});
    },opts);
    host.addEventListener('change',event=>{
      const node=event.target,key=node.dataset.apertureSetting;
      if(!key)return;
      const scale=def.fields[key].scale;
      dispatch({type:'setting',key,value:Math.round(node.valueAsNumber*scale)});
      node.value=getState()[key]/scale;
    },opts);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limitations,columns:def.columns,
    initial,validate,apply,measure,mount,
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const finite_double_slitPractice=buildAperturePractice('finite_double_slit');
export const resolving_powerPractice=buildAperturePractice('resolving_power');
export const fiber_acceptancePractice=buildAperturePractice('fiber_acceptance');
