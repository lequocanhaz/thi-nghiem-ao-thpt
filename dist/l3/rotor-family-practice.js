import {experiments} from '../experiments.js?v=59';
import {evaluateAtlas} from '../atlas-catalog.js?v=54';

const parts=['wheel','drive','receiver'];
export const impulseTime=.25, impulseTorque=.4, gateSpacing=1.2;
const titles={
  rotational_inertia:['Mômen quán tính của đĩa','Moment of inertia of a disk'],
  angular_accel:['Gia tốc góc dưới mômen không đổi','Angular acceleration under constant torque'],
  rolling:['Lăn không trượt','Rolling without slipping'],
};
const column=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const mass=column('mass','Khối lượng','Mass','kg');
const radius=column('radius','Bán kính','Radius','m');
const omega=column('omega','Tốc độ góc','Angular speed','rad/s');
const inertia=column('inertia','Mômen quán tính','Moment of inertia','kg·m²');
const energy=column('energy','Động năng quay','Rotational energy','J');
const time=column('timeS','Khoảng đo','Sample interval','s');
const torque=column('torque','Mômen lực động cơ','Applied torque','N·m');
const speed=column('speed','Tốc độ tâm','Center speed','m/s');
const dl={
  rotational_inertia:{
    parts:{
      wheel:['Lắp đĩa lên trục','Fit disk to axle'],drive:['Lắp bộ tạo xung mômen','Fit torque-pulse motor'],
      receiver:['Đặt cổng quang đọc vạch','Fit optical encoder'],
    },
    settings:{radius,mass,omega},columns:[column('radiusSquared','Bình phương bán kính','Radius squared','m²'),inertia,radius,mass,
      column('pulseOmega','Tốc độ góc sau xung','Angular speed after pulse','rad/s'),torque,time,
      omega,energy,column('momentum','Mômen động lượng','Angular momentum','kg·m²/s')],
    readout:inertia,measure:['Đẩy xung mômen','Apply torque pulse'],
    task:['Giữ khối lượng, đo I ở hai bán kính. Sau đó giữ đĩa và đổi tốc độ góc dùng để đối chiếu động năng.',
      'Keep the mass fixed and measure I at two radii. Then retain the disk and vary the comparison speed used to calculate kinetic energy.'],
    limits:['Đĩa đặc đồng chất, trục bỏ qua ma sát. Encoder đo tốc độ góc tăng thêm sau xung mômen 0,4 N·m kéo dài 0,25 s. Động năng và mômen động lượng dùng tốc độ đối chiếu do học sinh đặt.',
      'A homogeneous disk spins about a frictionless axle. The encoder reads the speed change after a 0.4 N·m torque pulse lasting 0.25 s. Energy and angular momentum use the separately selected comparison speed.'],
  },
  angular_accel:{
    parts:{
      wheel:['Lắp bánh đà','Fit independent flywheel'],drive:['Gài bộ kéo mômen','Fit constant-torque drive'],
      receiver:['Gắn encoder ở vành','Fit rim encoder'],
    },
    settings:{torque,inertia,t:time},
    columns:[time,omega,column('alpha','Gia tốc góc','Angular acceleration','rad/s²'),torque,inertia,
      column('angle','Góc quay','Angular displacement','rad'),energy],
    readout:omega,measure:['Chạy mômen đều','Apply constant torque'],
    task:['Giữ mômen và bánh đà, ghi tốc độ ở hai thời điểm. Giữ thời gian rồi tăng gấp đôi mômen quán tính để so sánh gia tốc góc.',
      'Keep torque and flywheel fixed and read speed at two times. At a fixed interval, double the flywheel inertia and compare angular accelerations.'],
    limits:['Bánh đà bắt đầu đứng yên. Bỏ qua ma sát, mômen lực duy trì không đổi. Bộ đo chốt thời gian, góc quay và tốc độ góc cuối khoảng đo.',
      'The flywheel begins at rest under constant torque, with friction neglected. The encoder latches elapsed time, angular displacement and final angular speed.'],
  },
  rolling:{
    parts:{
      wheel:['Đặt trụ đặc vào ray','Place solid cylinder on track'],drive:['Lắp ray bám chống trượt','Fit the no-slip guide'],
      receiver:['Lắp cụm hai cổng quang','Fit the two photogates'],
    },
    settings:{radius,speed,mass},
    columns:[speed,omega,radius,mass,column('gateSpacing','Khoảng cách hai cổng','Gate separation','m'),time,
      column('angle','Góc quay giữa hai cổng','Rotation between the gates','rad'),
      column('translation','Động năng tịnh tiến','Translational energy','J'),
      column('rotation','Động năng quay','Rotational energy','J')],
    readout:omega,measure:['Cho trụ lăn','Release cylinder'],
    task:['Giữ tốc độ tâm rồi thay bán kính. Dùng hai cổng quang và vạch trên trụ để kiểm tra tốc độ góc. So sánh hai phần động năng ở mỗi lượt.',
      'Keep the center speed fixed and change the radius. Compare angular speeds from the two gates and the marked cylinder. Compare both parts of kinetic energy.'],
    limits:['Trụ đặc đồng chất lăn không trượt trên ray ngang. Cổng quang cách nhau 1,2 m. Hai cổng và vạch quay đồng bộ cùng một đồng hồ.',
      'A homogeneous solid cylinder rolls without slipping along a horizontal guide. Two gates spaced 1.2 m apart share a clock with the rotation marks.'],
  },
};
const messages={
  invalid:['Giá trị nằm ngoài giới hạn của dụng cụ.','The setting is outside the instrument domain.'],
  wheel:['Đặt bộ phận quay vào ngàm trước.','Fit the rotating body to its holder first.'],
  drive:['Lắp bộ truyền tác dụng lên vật quay.','Fit the drive to the rotating body.'],
  guide:['Lắp ray bám để trụ lăn không trượt.','Fit the no-slip guide before running the cylinder.'],
  receiver:['Gắn đầu đọc quang trước khi chạy.','Attach the optical pickup before running.'],
  zero:['Chỉnh mốc quang và thời gian trước khi chạy.','Zero the optical pickup and clock before running.'],
  time:['Đặt khoảng đo lớn hơn 0 s để tính gia tốc góc.','Choose a positive interval to measure angular acceleration.'],
  speed:['Tăng tốc độ tâm để trụ đi qua được hai cổng.','Set a positive center speed so both gates can detect the cylinder.'],
  busy:['Dụng cụ đang chạy và thu mẫu.','The apparatus is running and collecting samples.'],
  ready:['Có thể bắt đầu lượt đo.','The apparatus is ready.'],
  captured:['Dụng cụ đã chốt số đọc. Ghi kết quả rồi đổi một đại lượng.','Readings latched. Record them before changing one setting.'],
  drop:['Đặt bộ phận vào đúng ngàm.','Place the instrument on its matching mount.'],
};
const plain=value=>Boolean(value)&&Object.getPrototypeOf(value)===Object.prototype;
const onGrid=(value,{min,max,step})=>Number.isFinite(value)&&value>=min&&value<=max&&
  Math.abs((value-min)/step-Math.round((value-min)/step))<1e-8;
const round=(value,places=6)=>Number(value.toFixed(places))||0;

export function rotorPlan(id,state){
  if(id==='rotational_inertia'){
    const model=evaluateAtlas(id,state);
    const acceleration=impulseTorque/model.inertia;
    return {duration:impulseTime,omega:acceleration*impulseTime,angle:.5*acceleration*impulseTime**2};
  }
  if(id==='angular_accel'){
    const law=evaluateAtlas(id,state);
    return {duration:state.t,omega:law.omega,angle:.5*law.alpha*state.t**2};
  }
  const law=evaluateAtlas(id,state),duration=state.speed?gateSpacing/state.speed:0;
  return {duration,omega:law.omega,angle:law.omega*duration};
}
export function rotorPose(id,state,progress){
  const plan=rotorPlan(id,state);
  const rolling=id==='rolling';
  return {angle:plan.angle*(rolling?progress:progress**2),distance:rolling?gateSpacing*progress:0};
}
function makePractice(id){
  const config=dl[id],fields=experiments.find(experiment=>experiment.id===id).params;
  const params=Object.fromEntries(fields.map(field=>[field.key,field]));
  const initial=()=>({
    ...Object.fromEntries(fields.map(field=>[field.key,field.key==='t'?1:field.value])),
    wheel:false,drive:false,receiver:false,zero:false,phase:'setup'
  });
  function issue(state){
    if(!state.wheel)return 'wheel';
    if(!state.drive)return id==='rolling'?'guide':'drive';
    if(!state.receiver)return 'receiver';
    if(!state.zero)return 'zero';
    if(id==='angular_accel'&&!state.t)return 'time';
    return id==='rolling'&&!state.speed?'speed':null;
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===fields.length+5&&fields.every(field=>onGrid(state[field.key],field))&&
      [...parts,'zero'].every(key=>typeof state[key]==='boolean')&&(!state.drive||state.wheel)&&(!state.zero||state.receiver)&&
      ['setup','running','captured'].includes(state.phase)&&(state.phase==='setup'||!issue(state));
  }
  function apply(state,action){
    if(!validate(state)||!plain(action))return {message:messages.invalid};
    const change=patch=>({state:{...state,phase:'setup',...patch}});
    if(state.phase==='running'){
      const {duration}=rotorPlan(id,state);
      if(action.type!=='finish'||!Number.isFinite(action.seconds)||Math.abs(action.seconds-duration)>1e-10)
        return {message:messages.busy};
      return {...change({phase:'captured'}),message:messages.captured};
    }
    switch(action.type){
      case 'install':
        if(parts.includes(action.part)&&!state[action.part]){
          if(action.part==='drive'&&!state.wheel)return {message:messages.wheel};
          return change({[action.part]:true});
        }
        break;
      case 'drop': return {message:messages.drop};
      case 'zero': return state.receiver?change({zero:true}):{message:messages.receiver};
      case 'setting':
        if(Object.hasOwn(params,action.key)&&onGrid(action.value,params[action.key]))
          return change({[action.key]:action.value});
        break;
      case 'start':{
        const problem=issue(state);
        return problem?{message:messages[problem]}:{...change({phase:'running'}),message:messages.busy};
      }
    }
    return {message:messages.invalid};
  }
  function measure(state){
    if(!validate(state)||state.phase!=='captured')return null;
    const {omega,angle,duration}=rotorPlan(id,state),law=evaluateAtlas(id,state);
    if(id==='rotational_inertia'){
      return {radiusSquared:round(state.radius**2,9),inertia:round(impulseTorque*impulseTime/omega,9),radius:state.radius,
        mass:state.mass,pulseOmega:round(omega,9),torque:impulseTorque,timeS:impulseTime,omega:state.omega,
        energy:round(law.energy,9),momentum:round(law.momentum,9)};
    }
    if(id==='angular_accel')return {timeS:duration,omega:round(omega),alpha:round(omega/duration),torque:state.torque,
      inertia:state.inertia,angle:round(angle),energy:round(law.energy)};
    return {speed:round(gateSpacing/duration,9),omega:round(angle/duration,9),radius:state.radius,mass:state.mass,
      gateSpacing,timeS:round(duration,9),angle:round(angle,9),translation:round(law.translation,9),rotation:round(law.rotation,9)};
  }

  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView, life=new win.AbortController(),opts={signal:life.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const show=(n,unit)=>fmt.format(n)+' '+unit;
    host.innerHTML=`<section class="rotor-family" aria-label="${t(titles[id])}">
      <div data-rotor-stage><svg viewBox="0 0 460 270" aria-hidden="true">
        <rect width="460" height="270" rx="12" fill="#e2edf0"/>
        <path d="M66 203h319" stroke="#456474" stroke-width="9"/>
        <g data-rotor-wheel><circle r="54" fill="#3b8398" stroke="#203e56" stroke-width="8"/>
          <path d="M0 0v-49" stroke="#ffd25a" stroke-width="6"/><circle r="9" fill="#f49a4f"/></g>
        <rect data-rotor-drive x="89" y="187" width="37" height="30" rx="4" fill="#b86340"/>
        <path data-rotor-receiver d="M339 197V116h25" fill="none" stroke="#21666d" stroke-width="10"/>
      </svg></div>
      <div class="rotor-family-buttons">
        ${parts.map(part=>`<button type="button" data-rotor-action="${part}">${t(config.parts[part])}</button>`).join('')}
        <button type="button" data-rotor-action="zero">${t(['Chỉnh mốc','Zero pickup'])}</button>
        <button type="button" data-rotor-action="start" class="practice-primary">${t(config.measure)}</button>
      </div>
      <div class="rotor-family-fields">${fields.map(field=>{
        const def=config.settings[field.key];
        return `<label>${t(def.label)}<span><input type="number" data-rotor-setting="${field.key}" min="${field.min}"
          max="${field.max}" step="${field.step}"> ${def.unit}</span></label>`;
      }).join('')}</div>
      <dl class="rotor-family-readouts">
        <div><dt>${t(config.readout.label)}</dt><dd data-rotor-readout="primary">—</dd></div>
        <div><dt>${t(id==='rotational_inertia'?['Tốc độ sau xung','Speed after pulse']:time.label)}</dt><dd data-rotor-readout="secondary">—</dd></div>
      </dl><p data-rotor-status role="status"></p>
    </section>`;
    const q=selector=>host.querySelector(selector), wheel=q('[data-rotor-wheel]');
    const drive=q('[data-rotor-drive]'), receiver=q('[data-rotor-receiver]');
    const controls=[...host.querySelectorAll('[data-rotor-action]')], inputs=[...host.querySelectorAll('[data-rotor-setting]')];
    let frame=0, progress=0;
    function draw(state){
      const {angle,distance}=rotorPose(id,state,progress);
      const x=id==='rolling'?136+distance*158:231;
      wheel.style.display=state.wheel?'':'none';
      wheel.setAttribute('transform',`translate(${x} 146) rotate(${angle*180/Math.PI})`);
      drive.style.display=state.drive?'':'none';
      receiver.style.display=state.receiver?'':'none';
    }
    function animate(state){
      const start=labTime.performance.now(), reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const {duration}=rotorPlan(id,state), wall=reduced?240:Math.max(615,Math.min(2700,duration*690));
      const update=now=>{
        if(getState().phase!=='running'){frame=0;return;}
        const elapsed=Math.min(1,Math.max(0,(now-start)/wall));
        progress=reduced&&elapsed<1?0:elapsed;
        draw(state);
        if(elapsed<1)frame=labTime.requestAnimationFrame(update);
        else{frame=0;dispatch({type:'finish',seconds:duration});}
      };
      frame=labTime.requestAnimationFrame(update);
    }
    function paint(state){
      const busy=state.phase==='running', value=measure(state);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const button of controls){
        const key=button.dataset.rotorAction;
        button.disabled=busy||(parts.includes(key)&&state[key]);
      }
      for(const input of inputs){
        input.disabled=busy;
        input.value=state[input.dataset.rotorSetting];
      }
      q('[data-rotor-readout=primary]').textContent=value?show(value[config.readout.key],config.readout.unit):'—';
      q('[data-rotor-readout=secondary]').textContent=value?(id==='rotational_inertia'?show(value.pulseOmega,'rad/s'):show(value.timeS,'s')):'—';
      q('[data-rotor-status]').textContent=t(busy?messages.busy:value?messages.captured:messages[issue(state)??'ready']);
      if(!busy){progress=state.phase==='captured'?1:0;draw(state);}
      else if(!frame){progress=0;draw(state);animate(state);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.rotorAction;
      if(key)dispatch(parts.includes(key)?{type:'install',part:key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.rotorSetting;
      if(key){
        dispatch({type:'setting',key,value:input.valueAsNumber});
        input.value=getState()[key];
      }
    },opts);
    paint(getState());
    return {paint,progress:()=>progress,pose:()=>rotorPose(id,getState(),progress),destroy(){life.abort();labTime.cancelAnimationFrame(frame);}};
  }
  return {id,name:titles[id],prompt:[config.parts.wheel[0]+'. '+config.parts.drive[0]+'. '+config.parts.receiver[0]+'.',
    config.parts.wheel[1]+'. '+config.parts.drive[1]+'. '+config.parts.receiver[1]+'.'],
    task:config.task,limitations:config.limits,columns:config.columns,initial,validate,apply,measure,mount,
    validateReading(state,values){
      const row=measure(state);
      return Boolean(row&&plain(values)&&Object.keys(row).length===Object.keys(values).length&&
        config.columns.every(({key})=>row[key]===values[key]));
    }};
}

export const rotational_inertiaPractice=makePractice('rotational_inertia');
export const angular_accelPractice=makePractice('angular_accel');
export const rollingPractice=makePractice('rolling');
