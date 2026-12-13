import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';

const names={
  rolling_race:['Đĩa, vành và cầu lăn trên dốc','Rolling race on an incline'],
  yoyo_drop:['Yo-yo tháo dây khi rơi','Descending yo-yo'],
  angular_momentum:['Thu tay trên đĩa quay','Angular momentum on a turntable'],
};
export const labels={
  sphere:['Cầu đặc','Solid sphere'],disk:['Đĩa đặc','Solid disk'],ring:['Vành mỏng','Thin ring'],
  grip:['Lắp dải bám','Fit grip strips'],gate:['Lắp cổng đo','Fit gate'],hanger:['Móc đầu dây','Hook the string'],
  spool:['Gài yo-yo vào dây','Thread the yo-yo'],sensor:['Gắn lực kế trên móc','Fit tension sensor'],
  left:['Gài vật trái','Fit left mass'],right:['Gài vật phải','Fit right mass'],
  encoder:['Lắp đầu đọc quang','Fit optical encoder'],
  tare:['Chỉnh mốc','Zero instruments'],start:['Bắt đầu đo','Start measurement'],
};
const c=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const cols={
  angle:c('angle','Góc dốc','Ramp angle','°'),distance:c('distance','Quãng đường trên dốc','Ramp distance','m'),
  sphereTime:c('sphereTime','Thời gian cầu đặc','Solid sphere time','s'),
  diskTime:c('diskTime','Thời gian đĩa đặc','Solid disk time','s'),
  ringTime:c('ringTime','Thời gian vành mỏng','Thin ring time','s'),
  ratio:c('ratio','Bán kính trục / thân','Axle-to-body radius','1'),
  mass:c('mass','Khối lượng yo-yo','Yo-yo mass','kg'),height:c('height','Quãng rơi','Drop distance','m'),
  dropTime:c('dropTime','Thời gian tới cổng','Drop time','s'),
  acc:c('acc','Gia tốc rơi','Downward acceleration','m/s²'),tension:c('tension','Lực căng dây','Tension','N'),
  speed:c('speed','Tốc độ ở cổng','Speed at the gate','m/s'),
  radius:c('radius','Bán kính cuối','Final radius','m'),handMass:c('handMass','Khối lượng mỗi vật','Mass per weight','kg'),
  omega0:c('omega0','Tốc độ góc ban đầu','Initial angular speed','rad/s'),
  omega:c('omega','Tốc độ góc cuối','Final angular speed','rad/s'),
  inertia:c('inertia','Mômen quán tính nền','Base moment of inertia','kg·m²'),
  momentum:c('momentum','Mômen động lượng ban đầu','Initial angular momentum','kg·m²/s'),
  endMomentum:c('endMomentum','Mômen động lượng cuối','Final angular momentum','kg·m²/s'),
  work:c('work','Công dịch chuyển hai vật','Work moving the weights','J'),
};
const configs={
  rolling_race:{
    parts:['sphere','disk','ring','grip','gate'],columns:['angle','sphereTime','diskTime','ringTime','distance'],
    readings:['sphereTime','diskTime','ringTime'],
    task:['Thả ba vật từ cùng vạch. So sánh thứ tự về đích khi đổi góc dốc rồi giữ góc và đổi quãng đường.',
      'Release all three objects together. Compare the arrival order when changing incline angle and then track distance.'],
    limits:['Các vật đối xứng, bắt đầu từ nghỉ. Dải bám tạo điều kiện lăn không trượt. Bỏ qua cản lăn và biến dạng.',
      'Symmetric bodies start at rest. Grip strips support rolling without slipping. Rolling resistance and deformation are neglected.'],
  },
  yoyo_drop:{
    parts:['hanger','spool','sensor','gate'],columns:['ratio','acc','tension','dropTime','height','speed','mass'],
    readings:['tension','acc','dropTime'],
    task:['Giữ quãng rơi và khối lượng. Đổi trục quấn dây để xem thời gian rơi, gia tốc và lực căng đổi ra sao.',
      'Keep drop distance and mass fixed. Change the axle diameter and compare drop time, acceleration and string tension.'],
    limits:['Thân trụ đặc đồng chất, dây nhẹ không trượt trên trục. Mô hình không tính đoạn bật lên khi hết dây.',
      'The body is a solid homogeneous cylinder with a massless, no-slip string. Rebound after the string runs out is excluded.'],
  },
  angular_momentum:{
    parts:['left','right','encoder'],columns:['radius','omega','omega0','momentum','endMomentum','work','handMass','inertia'],
    readings:['omega','momentum','work'],
    task:['Giữ tốc độ lúc hai vật ở 1 m. Kéo hai vật vào gần tâm rồi ra xa. So sánh tốc độ, mômen động lượng và dấu của công.',
      'Keep the initial speed at the 1 m position. Bring both weights inward and move them outward. Compare speed, angular momentum and the sign of the work.'],
    limits:['Hai vật cầm tay coi là chất điểm. Trục đứng không chịu mômen ngoại lực. Hai tay dịch chuyển đối xứng trong 1 s.',
      'The two weights are point masses. There is no external torque about the vertical axle. They move symmetrically over one second.'],
  },
};
const failures={
  sphere:['Đặt cầu đặc vào làn thứ nhất.','Stage the solid sphere in the first lane.'],
  disk:['Đặt đĩa đặc vào làn giữa.','Stage the solid disk in the middle lane.'],
  ring:['Đặt vành vào làn thứ ba.','Stage the ring in the third lane.'],
  grip:['Gài dải bám vào cả ba làn để lăn không trượt.','Install grip strips on all three tracks for rolling without slipping.'],
  gate:['Đặt cổng quang vào cuối hành trình đo.','Fit the optical gate at the end of the measurement path.'],
  hanger:['Móc đầu dây lên giá rồi mới gài yo-yo.','Hook the string to the stand before threading the yo-yo.'],
  spool:['Gài yo-yo vào đầu dây và đưa về điểm thả.','Thread the yo-yo and return it to the release point.'],
  sensor:['Gắn lực kế tại điểm treo dây.','Fit the tension sensor to the string mount.'],
  left:['Gài quả cân bên trái.','Fit the left weight.'],
  right:['Gài quả cân bên phải.','Fit the right weight.'],
  encoder:['Lắp đầu đọc quang cho đĩa quay.','Fit the optical encoder to the turntable.'],
  tare:['Chỉnh mốc cho dụng cụ trước khi đo.','Zero the instruments before sampling.'],
  invalid:['Giá trị nằm ngoài miền đo.','The setting is outside the instrument domain.'],
  drop:['Đặt bộ phận vào đúng ngàm.','Put the part in its matching mount.'],
  busy:['Đang chạy và lấy số đo.','The apparatus is moving and sampling.'],
  ready:['Có thể bắt đầu lượt đo.','Ready to start the measurement.'],
  latched:['Dụng cụ đã chốt kết quả. Ghi số rồi đổi một đại lượng.','The readings have latched. Record them, then vary one setting.'],
};
const plain=value=>Boolean(value)&&Object.getPrototypeOf(value)===Object.prototype;
const grid=(n,{min,max,step})=>Number.isFinite(n)&&n>=min&&n<=max&&
  Math.abs((n-min)/step-Math.round((n-min)/step))<1e-8;
const r=(n,digits=8)=>Number(n.toFixed(digits))||0;
const validReading=(row,values,columns)=>Boolean(row&&plain(values)&&Object.keys(values).length===columns.length&&
  columns.every(({key})=>row[key]===values[key]));

export function demoPlan(id,state){
  const p=state.params,data=evaluate(id,p);
  if(id==='rolling_race')return {...data,duration:data.ringTime};
  if(id==='yoyo_drop')return {...data,duration:Math.sqrt(2*p.height/data.acc)};
  return {...data,duration:1};
}
export function demoPose(id,state,progress){
  const p=state.params,plan=demoPlan(id,state),time=plan.duration*progress;
  if(id==='rolling_race'){
    return ['sphereTime','diskTime','ringTime'].map(key=>Math.min(1,time/plan[key])**2);
  }
  if(id==='yoyo_drop')return {fraction:progress**2,angle:plan.acc*time**2/(2*.15*p.ratio)};
  const radius=1+(p.radius-1)*progress, factor=Math.sqrt(2*p.handMass/p.inertia), change=p.radius-1;
  const angle=change===0?p.omega0*time:
    plan.momentum*(Math.atan(radius*factor)-Math.atan(factor))/(change*factor*p.inertia);
  return {radius,angle};
}

function makePractice(id){
  const config=configs[id], fields=experiments.find(e=>e.id===id).params, keys=fields.map(field=>field.key);
  const columns=config.columns.map(key=>cols[key]);
  const initial=()=>({params:Object.fromEntries(fields.map(field=>[field.key,field.value])),
    fitted:Object.fromEntries(config.parts.map(key=>[key,false])),zero:false,phase:'setup'});
  const problem=s=>config.parts.find(key=>!s.fitted[key])||(!s.zero?'tare':null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===keys.length&&
      fields.every(field=>grid(s.params[field.key],field))&&plain(s.fitted)&&Object.keys(s.fitted).length===config.parts.length&&
      config.parts.every(key=>typeof s.fitted[key]==='boolean')&&(!s.fitted.spool||s.fitted.hanger)&&
      typeof s.zero==='boolean'&&(!s.zero||config.parts.every(key=>s.fitted[key]))&&
      ['setup','running','latched'].includes(s.phase)&&(s.phase==='setup'||!problem(s));
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:failures.invalid};
    const change=patch=>({state:{...s,phase:'setup',...patch}});
    if(s.phase==='running'){
      if(action.type!=='finish'||!Number.isFinite(action.seconds)||Math.abs(action.seconds-demoPlan(id,s).duration)>1e-10)
        return {message:failures.busy};
      return {...change({phase:'latched'}),message:failures.latched};
    }
    switch(action.type){
      case 'fit':
        if(config.parts.includes(action.key)&&!s.fitted[action.key]){
          if(action.key==='spool'&&!s.fitted.hanger)return {message:failures.hanger};
          return change({fitted:{...s.fitted,[action.key]:true}});
        }
        break;
      case 'drop': return {message:failures.drop};
      case 'tare': {
        const part=config.parts.find(key=>!s.fitted[key]);
        return part?{message:failures[part]}:change({zero:true});
      }
      case 'set': {
        const field=fields.find(item=>item.key===action.key);
        if(field&&grid(action.value,field))return change({params:{...s.params,[action.key]:action.value}});
        break;
      }
      case 'start': {
        const issue=problem(s);
        return issue?{message:failures[issue]}:{...change({phase:'running'}),message:failures.busy};
      }
    }
    return {message:failures.invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const p=s.params,data=demoPlan(id,s);
    const values={...p,...data};
    if(id==='yoyo_drop'){
      values.dropTime=data.duration;
      values.acc=2*p.height/data.duration**2;
    }
    if(id==='angular_momentum')values.endMomentum=(p.inertia+2*p.handMass*p.radius**2)*data.omega;
    return Object.fromEntries(columns.map(({key})=>[key,r(values[key])]));
  }

  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView, life=new win.AbortController(), opts={signal:life.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const show=(n,unit)=>fmt.format(n)+' '+unit;
    const racing=id==='rolling_race',yoyo=id==='yoyo_drop';
    const marks=racing?['sphere','disk','ring']:yoyo?['spool']:['left','right'];
    host.innerHTML=`<section class="rotation-demos" aria-label="${t(names[id])}">
      <div data-rotation-demo-stage><svg viewBox="0 0 460 275" aria-hidden="true">
        <rect width="460" height="275" rx="13" fill="#e3eef0"/>
        ${racing?`<path data-demo-guide fill="none" stroke="#3a6577" stroke-width="6"/>`:
          yoyo?`<path d="M80 238h92m-55 0V37h110" fill="none" stroke="#3a6577" stroke-width="7"/>
            <path data-demo-guide fill="none" stroke="#9d663a" stroke-width="3"/>`:
            `<circle cx="230" cy="142" r="89" fill="#38647e"/><path data-demo-guide stroke="#dceaf1" stroke-width="8"/>`}
        ${marks.map((key,i)=>`<circle data-demo-mark="${key}" r="12" fill="${['#e69445','#45a2b2','#b178c2'][i]}"/>`).join('')}
      </svg></div>
      <div class="rotation-demo-buttons">
        ${[...config.parts,'tare','start'].map(key=>`<button type="button" data-demo-action="${key}"${key==='start'?' class="practice-primary"':''}>${t(labels[key])}</button>`).join('')}
      </div>
      <div class="rotation-demo-fields">${fields.map(field=>{
        const def=cols[field.key];
        return `<label>${t(def.label)}<span><input type="number" data-demo-setting="${field.key}" min="${field.min}"
          max="${field.max}" step="${field.step}"> ${def.unit}</span></label>`;
      }).join('')}</div>
      <dl class="rotation-demo-fields rotation-demo-readouts">${config.readings.map(key=>
        `<div><dt>${t(cols[key].label)}</dt><dd data-demo-reading="${key}">—</dd></div>`).join('')}</dl>
      <p data-demo-status role="status"></p>
    </section>`;
    const q=selector=>host.querySelector(selector), guide=q('[data-demo-guide]');
    const dots=marks.map(key=>q(`[data-demo-mark=${key}]`));
    const buttons=[...host.querySelectorAll('[data-demo-action]')], inputs=[...host.querySelectorAll('[data-demo-setting]')];
    let frame=0, progress=0;
    function draw(s){
      const pose=demoPose(id,s,progress), p=s.params;
      if(racing){
        const dx=260,dy=97*Math.sin(p.angle*Math.PI/180)/Math.sin(55*Math.PI/180);
        guide.setAttribute('d',marks.map((_key,i)=>`M90 ${103+i*43}l${dx} ${dy}`).join(''));
        for(const [i,dot] of dots.entries()){
          dot.setAttribute('cx',90+dx*pose[i]);dot.setAttribute('cy',91+i*43+dy*pose[i]);
        }
      }else if(yoyo){
        const y=63+(36+122*p.height/10)*pose.fraction;
        guide.setAttribute('d',s.fitted.hanger?`M225 37V${y}`:'');
        dots[0].setAttribute('cx',225);dots[0].setAttribute('cy',y);
      }else{
        const radius=23+62*pose.radius/6,x=Math.cos(pose.angle)*radius,y=Math.sin(pose.angle)*radius;
        guide.setAttribute('d',`M${230-x} ${142-y}L${230+x} ${142+y}`);
        for(const [i,dot] of dots.entries()){
          dot.setAttribute('cx',230+(i?x:-x));dot.setAttribute('cy',142+(i?y:-y));
        }
      }
      dots.forEach((dot,i)=>{dot.style.display=s.fitted[marks[i]]?'':'none';});
    }
    function animate(s){
      const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const {duration}=demoPlan(id,s), wall=reduced?240:Math.min(2700,Math.max(760,duration*760));
      const tick=now=>{
        if(getState().phase!=='running'){frame=0;return;}
        const elapsed=Math.min(1,Math.max(0,(now-start)/wall));
        progress=reduced&&elapsed<1?0:elapsed;
        draw(s);
        if(elapsed<1)frame=labTime.requestAnimationFrame(tick);
        else{frame=0;dispatch({type:'finish',seconds:duration});}
      };
      frame=labTime.requestAnimationFrame(tick);
    }
    function paint(s){
      const busy=s.phase==='running',row=measure(s);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const button of buttons)button.disabled=busy||Boolean(s.fitted[button.dataset.demoAction]);
      for(const input of inputs){input.disabled=busy;input.value=s.params[input.dataset.demoSetting];}
      for(const key of config.readings)q(`[data-demo-reading=${key}]`).textContent=row?show(row[key],cols[key].unit):'—';
      q('[data-demo-status]').textContent=t(busy?failures.busy:row?failures.latched:failures[problem(s)??'ready']);
      if(!busy){progress=s.phase==='latched'?1:0;draw(s);}
      else if(!frame){progress=0;draw(s);animate(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.demoAction;
      if(key)dispatch(config.parts.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const node=event.target,key=node.dataset.demoSetting;
      if(key){dispatch({type:'set',key,value:node.valueAsNumber});node.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,progress:()=>progress,pose:()=>demoPose(id,getState(),progress),destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
  }
  return {id,name:names[id],prompt:config.task,task:config.task,limitations:config.limits,columns,initial,validate,apply,measure,mount,
    validateReading:(s,values)=>validReading(measure(s),values,columns)};
}
export const rolling_racePractice=makePractice('rolling_race');
export const yoyo_dropPractice=makePractice('yoyo_drop');
export const angular_momentumPractice=makePractice('angular_momentum');
