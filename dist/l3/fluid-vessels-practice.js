import {expansionExperiments} from '../expansion-catalog.js?v=54';

const label=(vi,en)=>[vi,en];
const field=(vi,en,unit,min,max,initial,scale=1,step=1)=>({name:label(vi,en),unit,min,max,initial,scale,step});
const col=(key,vi,en,unit='')=>({key,label:label(vi,en),unit});
const round=(value,digits)=>Number(value.toFixed(digits))||0;
const tools={
  siphon:{base:label('Bể cấp','Header tank'),device:label('Ống chữ U','Siphon tube'),meter:label('Áp kế đỉnh ống','Crest gauge')},
  stokes_settling:{base:label('Bình chất lỏng','Liquid column'),device:label('Bi và chốt thả','Bead and release'),meter:label('Cặp cổng quang','Optical gates')},
  metacentric:{base:label('Bể thử','Test tank'),device:label('Khối nổi có đối trọng','Ballasted float'),meter:label('Cảm biến mômen','Torque sensor')},
};

const definitions={
  siphon:{
    name:label('Xi-phông và áp suất tại đỉnh','Siphon and crest pressure'),
    fields:{
      top:field('Độ cao đỉnh ống','Crest height','m',1,50,10,10),
      drop:field('Độ chênh đầu ra','Outlet drop','m',1,30,10,10)
    },
    activate:label('Mở van xả','Open outlet valve'),
    prompt:label('Lắp bể, ống và áp kế. Mồi đầy nước, chỉnh đỉnh và đầu ra rồi mở van.',
      'Fit the tank, tube and gauge. Prime the tube, set the crest and outlet, then open the valve.'),
    task:label('Giữ độ chênh đầu ra. Nâng đỉnh ống và so sánh áp suất đo với tốc độ dòng.',
      'Keep the outlet drop fixed. Raise the crest and compare the measured pressure and flow speed.'),
    limits:label('Ống đều và đã mồi đầy. Bỏ tổn hao; áp suất khí quyển 101,325 kPa, áp suất hơi 2,34 kPa ở 20 °C.',
      'A uniform, water-filled tube. Losses are ignored; atmospheric pressure is 101.325 kPa and vapor pressure is 2.34 kPa at 20 °C.'),
    duration:1100,
    columns:[col('topM','Độ cao đỉnh ống','Crest height','m'),col('pressureKPa','Áp suất đỉnh ống','Crest pressure','kPa'),
      col('dropM','Độ chênh đầu ra','Outlet drop','m'),col('velocity','Tốc độ dòng','Flow speed','m/s'),
      col('marginKPa','Chênh áp suất so với áp suất hơi','Pressure above vapor pressure','kPa')],
    row:d=>({topM:d.top,pressureKPa:round(d.pressure,4),dropM:d.drop,velocity:round(d.speed,4),marginKPa:round(d.margin,4)}),
  },
  stokes_settling:{
    name:label('Bi nhỏ lắng trong chất lỏng nhớt','Small bead settling in a viscous liquid'),
    fields:{
      radius:field('Bán kính bi','Bead radius','mm',2,15,5,100),
      viscosity:field('Độ nhớt động lực','Dynamic viscosity','mPa·s',10,100,50,1,2),
      density:field('Khối lượng riêng bi','Bead density','kg/m³',1500,8000,2500,1,100),
      spacing:field('Khoảng cách cổng quang','Optical gate separation','mm',20,60,40,1,5),
    },
    activate:label('Nhả bi','Release bead'),
    prompt:label('Lắp bình nhớt, chốt giữ bi và hai cổng quang. Thả bi rồi đọc đồng hồ khi bi qua cả hai cổng.',
      'Fit the viscous-liquid column, bead latch and two optical gates. Release the bead and read the timer after it passes both gates.'),
    task:label('Giữ chất lỏng và vật liệu bi. Đổi bán kính rồi so sánh tốc độ lắng.',
      'Keep the fluid and bead material fixed. Change bead radius and compare settling speeds.'),
    limits:label('Bi cô lập, chất lỏng 1000 kg/m³. Cả hai cổng đặt trong đoạn đã đạt tốc độ giới hạn. Chỉ dùng công thức Stokes khi Reynolds thử không vượt 0,1. Hình ảnh lắng được tua nhanh.',
      'An isolated bead in a 1000 kg/m³ fluid. Both gates are in the terminal-speed region. The Stokes law is used only when the trial Reynolds number does not exceed 0.1. The descent animation is accelerated.'),
    duration:1700,
    columns:[col('radiusMM','Bán kính bi','Bead radius','mm'),col('speed','Tốc độ lắng','Settling speed','mm/s'),
      col('timeS','Thời gian giữa hai cổng','Time between gates','s'),col('spacingMM','Khoảng cách cổng','Gate distance','mm'),
      col('viscosity','Độ nhớt','Viscosity','mPa·s'),col('density','Khối lượng riêng bi','Bead density','kg/m³'),
      col('reynolds','Số Reynolds','Reynolds number'),col('buoyancy','Lực đẩy','Buoyant force','µN')],
    row:d=>({radiusMM:d.radius,speed:round(d.terminal,5),timeS:round(d.spacing/d.terminal,4),spacingMM:d.spacing,
      viscosity:d.viscosity,density:d.density,reynolds:round(d.reynolds,7),buoyancy:round(d.buoyancy,7)}),
  },
  metacentric:{
    name:label('Ổn định nghiêng của khối nổi','Stability of a floating body'),
    fields:{
      width:field('Bề rộng thân nổi','Float beam','m',10,100,50,100),
      draft:field('Độ chìm','Draft','m',10,80,30,100),
      bg:field('Trọng tâm G cao hơn B','Center of gravity above B','m',0,30,5,100),
      angle:field('Góc nghiêng nhỏ','Heel angle','°',-12,12,6)
    },
    activate:label('Thử nghiêng','Test the heel'),
    prompt:label('Lắp bể, thân nổi và cảm biến. Đặt độ cao đối trọng và góc nghiêng rồi đo mômen ở góc đã đặt.',
      'Fit the tank, float and sensor. Set the ballast height and heel angle, then measure the torque at that angle.'),
    task:label('Giữ góc nghiêng và nâng đối trọng. Tìm lúc mômen đổi chiều và so sánh với dấu của GM.',
      'Keep the heel angle fixed and raise the ballast. Find the torque reversal and compare it with the sign of GM.'),
    limits:label('Khối hộp dài 1 m trong nước 1000 kg/m³. Xấp xỉ góc nhỏ và thành thẳng. Chuyển động hiển thị xu hướng ban đầu, giới hạn ở ±12°.',
      'A one-metre box in 1000 kg/m³ water. Small-angle, vertical-wall approximation. The animation depicts the initial direction only, within ±12°.'),
    duration:1050,
    columns:[col('bgM','G cao hơn B','G above B','m'),col('torqueNM','Mômen ban đầu','Initial torque','N·m'),
      col('gmM','Chiều cao tâm nghiêng','Metacentric height','m'),col('angleDeg','Góc nghiêng','Heel angle','°'),
      col('widthM','Bề rộng','Float beam','m'),col('draftM','Độ chìm','Draft','m'),col('stable','Dấu ổn định','Stability sign')],
    row:d=>({bgM:d.bg,torqueNM:round(d.torque,5),gmM:round(d.gm,6),angleDeg:d.angle,
      widthM:d.width,draftM:d.draft,stable:d.stable}),
  }
};

const notices={
  base:label('Đặt bể hoặc bình lên bàn trước.','Fit the vessel to the bench first.'),
  equipment:label('Lắp đủ dụng cụ trước khi chạy.','Fit all instruments before running.'),
  tube:label('Lắp ống vào bể trước khi mồi nước.','Fit the tube to the header tank before priming.'),
  prime:label('Mồi đầy nước trong ống trước khi mở van.','Fill the tube with water before opening the valve.'),
  domain:label('Số Reynolds thử vượt 0,1. Chọn bi nhỏ hơn hoặc tăng độ nhớt.','Trial Reynolds number exceeds 0.1. Select a smaller bead or a higher viscosity.'),
  running:label('Đang chạy lượt đo. Chờ dụng cụ ổn định.','Trial in progress. Wait for the instrument.'),
  activate:label('Chạy một lượt trước khi đọc số.','Run a trial before taking a reading.'),
  complete:label('Đã có kết quả. Đọc bộ đo.','Result ready. Read the instrument.'),
  saved:label('Đã đọc kết quả. Ghi vào sổ tay.','Result read. Record it in the notebook.'),
  invalid:label('Thao tác hoặc giá trị ngoài thang đo.','That action or value is outside the instrument range.'),
  ready:label('Có thể chạy lượt đo.','Ready to run a trial.')
};

const modelSource=Object.fromEntries(expansionExperiments.filter(item=>Object.hasOwn(definitions,item.id)).map(item=>[item.id,item.compute]));
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const phaseNames=['ready','running','complete','sampled'];
export function fluidVesselConfig(id){return {...definitions[id],tools:tools[id]};}
export function observeFluidVessel(id,state){
  const values=Object.fromEntries(Object.entries(definitions[id].fields).map(([key,entry])=>[key,state[key]/entry.scale]));
  return {...values,...modelSource[id](values)};
}
export const fluidVesselReading=(id,observation)=>definitions[id].row(observation);

function makePractice(id){
  const def=definitions[id],equipment=Object.keys(tools[id]),fields=Object.entries(def.fields), siphon=id==='siphon';
  const initial=()=>({phase:'ready',fitted:Object.fromEntries(equipment.map(key=>[key,false])),
    ...Object.fromEntries(fields.map(([key,entry])=>[key,entry.initial])),...(siphon?{primed:false}:{})});
  const validNumber=(entry,value)=>entry&&Number.isInteger(value)&&value>=entry.min&&value<=entry.max&&(value-entry.min)%entry.step===0;
  function blocker(s){
    if(equipment.some(key=>!s.fitted[key]))return 'equipment';
    if(siphon&&!s.primed)return 'prime';
    if(id==='stokes_settling'&&observeFluidVessel(id,s).terminal===null)return 'domain';
    return null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===fields.length+2+Number(siphon)&&phaseNames.includes(s.phase)&&
      plain(s.fitted)&&Object.keys(s.fitted).length===equipment.length&&equipment.every(key=>typeof s.fitted[key]==='boolean')&&
      (s.fitted.base||equipment.every(key=>!s.fitted[key]))&&fields.every(([key,entry])=>validNumber(entry,s[key]))&&
      (!siphon||typeof s.primed==='boolean'&&(!s.primed||s.fitted.device))&&(s.phase==='ready'||!blocker(s));
  }
  function apply(s,action){
    const refuse=key=>({message:notices[key]});
    if(!validate(s)||!plain(action))return refuse('invalid');
    if(s.phase==='running'&&action.type!=='finish'&&action.type!=='reset')return refuse('running');
    const ready=change=>({state:{...s,...change,phase:'ready'}});
    switch(action.type){
      case 'fit':{
        const {tool}=action;
        if(!equipment.includes(tool))return refuse('invalid');
        if(tool!=='base'&&!s.fitted.base)return refuse('base');
        if(tool==='base'&&s.fitted.base)return ready({fitted:initial().fitted,...(siphon?{primed:false}:{})});
        return ready({fitted:{...s.fitted,[tool]:!s.fitted[tool]},...(siphon&&tool==='device'?{primed:false}:{})});
      }
      case 'field':
        return Object.hasOwn(def.fields,action.key)&&validNumber(def.fields[action.key],action.value)?
          ready({[action.key]:action.value}):refuse('invalid');
      case 'prime':
        if(!siphon)return refuse('invalid');
        return s.fitted.device?ready({primed:true}):refuse('tube');
      case 'start':{
        const reason=blocker(s);
        return reason?refuse(reason):{state:{...s,phase:'running'},message:notices.running};
      }
      case 'finish':
        return s.phase==='running'?{state:{...s,phase:'complete'},message:notices.complete}:refuse('activate');
      case 'read':{
        const reason=blocker(s);
        return reason?refuse(reason):s.phase==='ready'?refuse('activate'):{state:{...s,phase:'sampled'},message:notices.saved};
      }
      case 'reset': return ready({});
      default: return refuse('invalid');
    }
  }
  function measure(s){
    if(!validate(s)||s.phase!=='sampled')return null;
    const observed=observeFluidVessel(id,s);
    return fluidVesselReading(id,observed);
  }
  const figure=id==='siphon'?
    '<path data-vessel-device d="M83 121V61Q83 41 102 41H230Q249 41 249 61V148" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M42 105v54h108v-54m46 24v30h90v-30" fill="none" stroke="#89cce0" stroke-width="6"/>' :
    id==='stokes_settling'?
      '<rect x="127" y="33" width="100" height="130" rx="12" fill="#4f889e" stroke="#b7e8f0" stroke-width="4"/><circle data-vessel-device cx="177" cy="57" r="8"/><path data-vessel-gates d="M113 75h127m-127 61h127" stroke="#abf5df" stroke-width="4"/>' :
      '<path d="M45 96v54h260V96" fill="#4f889e" stroke="#b7e8f0" stroke-width="4"/><g data-vessel-float><rect data-vessel-device x="118" y="97" width="114" height="31" rx="5"/><path d="M175 98V73" stroke="#e4f0f4" stroke-width="5"/><circle cx="175" cy="70" r="8" fill="#f6d48f"/></g>';
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const page=host.ownerDocument.defaultView, controller=new page.AbortController(), opts={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(label('vi-VN','en-US')),{maximumSignificantDigits:7});
    const actions={...(siphon?{prime:label('Mồi nước','Prime tube')}:{}),start:def.activate,
      read:label('Đọc bộ đo','Read instrument'),reset:label('Đặt lại lượt','Reset trial')};
    host.innerHTML=`<div class="fluid-vessels-bench">
      <div data-fluid-vessels-stage><svg viewBox="0 0 350 185" role="img" aria-label="${t(def.name)}"><rect width="350" height="185" rx="12" fill="#244b60"/>${figure}</svg></div>
      <div class="fluid-vessels-inputs">${equipment.map(key=>`<button type="button" data-vessel-tool="${key}">${t(tools[id][key])}</button>`).join('')}</div>
      <div class="fluid-vessels-inputs">${fields.map(([key,f])=>`<label>${t(f.name)} (${f.unit})
        <input type="number" inputmode="decimal" data-vessel-field="${key}" min="${f.min/f.scale}" max="${f.max/f.scale}" step="${f.step/f.scale}"></label>`).join('')}</div>
      <div class="fluid-vessels-inputs">${Object.entries(actions).map(([key,text])=>`<button type="button" data-vessel-action="${key}">${t(text)}</button>`).join('')}</div>
      <output data-vessel-status role="status"></output>
    </div>`;
    const locate=selector=>host.querySelector(selector);
    const control=[...host.querySelectorAll('[data-vessel-action],[data-vessel-tool]')];
    const input=[...host.querySelectorAll('[data-vessel-field]')];
    let timer=null, started=0;
    const progress=()=>Math.max(0,Math.min(1,(labTime.performance.now()-started)/def.duration));
    function paint(s){
      const running=s.phase==='running';
      if(running&&timer===null){
        started=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=null;dispatch({type:'finish'});},def.duration);
      }else if(!running&&timer!==null){labTime.clearTimeout(timer);timer=null;}
      const stage=locate('[data-fluid-vessels-stage]');
      stage.dataset.fitted=String(s.fitted.device);
      if(id==='stokes_settling')locate('[data-vessel-device]').setAttribute('cy',s.phase==='complete'||s.phase==='sampled'?144:57);
      if(id==='metacentric')locate('[data-vessel-float]').setAttribute('transform',`rotate(${s.angle} 175 110)`);
      for(const button of control){
        if(button.dataset.vesselTool)button.setAttribute('aria-pressed',String(s.fitted[button.dataset.vesselTool]));
        if(button.dataset.vesselAction==='prime')button.setAttribute('aria-pressed',String(s.primed));
        button.disabled=running&&button.dataset.vesselAction!=='reset';
      }
      for(const f of input){
        const key=f.dataset.vesselField;
        f.value=s[key]/def.fields[key].scale;
        f.disabled=running;
      }
      const row=measure(s), main=def.columns[1];
      const key=blocker(s)??(running?'running':s.phase==='complete'?'complete':'ready');
      locate('[data-vessel-status]').textContent=row?fmt.format(row[main.key])+' '+main.unit:t(notices[key]);
    }
    host.addEventListener('click',event=>{
      const control=event.target.closest('button');
      if(control?.dataset.vesselTool)dispatch({type:'fit',tool:control.dataset.vesselTool});
      if(control?.dataset.vesselAction)dispatch({type:control.dataset.vesselAction});
    },opts);
    host.addEventListener('change',event=>{
      const f=event.target,key=f.dataset.vesselField;
      if(!key)return;
      const scale=def.fields[key].scale;
      const value=f.valueAsNumber*scale;
      dispatch({type:'field',key,value:Math.abs(value-Math.round(value))<1e-8?Math.round(value):NaN});
      f.value=getState()[key]/scale;
    },opts);
    paint(getState());
    return {paint,progress,destroy(){controller.abort();if(timer!==null)labTime.clearTimeout(timer);}};
  }
  return {id,name:def.name,columns:def.columns,prompt:def.prompt,task:def.task,limitations:def.limits,initial,validate,apply,measure,mount,
    validateReading(s,row){
      const result=measure(s);
      return Boolean(result&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===result[key]));
    }
  };
}

export const siphonPractice=makePractice('siphon');
export const stokes_settlingPractice=makePractice('stokes_settling');
export const metacentricPractice=makePractice('metacentric');
