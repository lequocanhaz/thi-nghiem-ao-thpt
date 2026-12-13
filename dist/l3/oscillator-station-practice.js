import {evaluate} from '../models.js?v=74';

const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const control=(key,vi,en,unit,min,max,value,divisor=1)=>({...column(key,vi,en,unit),min,max,value,divisor});
const mass=control('mass','Khối lượng','Mass','kg',2,50,10,10);
const stiffness=control('stiffness','Độ cứng lò xo','Spring stiffness','N/m',10,100,40);
const time=column('time','Thời điểm','Time','s');
const point=column('displacement','Li độ','Displacement','cm');
const springWords={
  spring:['Lò xo','Spring'],mass:['Xe gắn quả cân','Mass cart'],damper:['Bộ cản','Damper'],driver:['Bộ kích','Driver'],
  sensor:['Cảm biến','Sensor'],gate:['Cổng quang','Timing gate'],second:['Xe dao động thứ hai','Second oscillator'],
  power:['Cảm biến lực và vận tốc','Force and velocity sensors'],
};
export const oscillatorProtocols={
  damped:{
    name:['Dao động tắt dần','Damped spring oscillation'],
    parts:['spring','mass','damper','sensor'],mode:'release',range:[5,150,50,10],duration:6,
    controls:[control('period','Chu kì riêng','Natural period','s',5,40,20,10),
      control('beta','Hệ số tắt dần','Damping rate','s⁻¹',0,150,25,100)],
    columns:[time,point,column('envelope','Bao biên độ','Displacement envelope','cm'),column('energy','Cơ năng','Mechanical energy','J')],
    task:['Lắp bộ cản rồi kéo và thả xe. Dời con trỏ theo thời gian và so bao biên độ khi đổi hệ số cản.',
      'Fit the damper, then pull and release the cart. Move the time cursor and compare envelopes as damping changes.'],
    limits:['Khối lượng mô hình 1 kg; tắt dần dưới tới hạn, xe được thả từ trạng thái đứng yên.',
      'Unit mass and underdamped motion. The cart starts from rest.'],
    state:(s,t)=>evaluate('damped',{...s,t}),
    display:(s,t,q)=>({time:t,displacement:q.x,envelope:q.envelope,energy:q.energy}),
  },
  resonance:{
    name:['Cộng hưởng của xe lò xo','Resonance of a spring cart'],parts:['spring','mass','damper','driver','sensor'],mode:'drive',
    controls:[control('f','Tần số kích','Drive frequency','Hz',20,300,80,100),
      control('f0','Tần số riêng','Natural frequency','Hz',50,200,100,100),
      control('beta','Hệ số tắt dần','Damping rate','s⁻¹',10,100,40,100),
      control('force','Lực kích','Drive force','N',20,200,100,100)],
    columns:[column('f','Tần số kích','Drive frequency','Hz'),column('amplitude','Biên độ cưỡng bức','Forced amplitude','m'),
      column('phase','Pha trễ','Phase lag','°')],
    task:['Gắn bộ kích và cảm biến. Quét tần số qua đỉnh biên độ, ghi cả độ trễ pha.',
      'Fit the driver and sensor. Sweep frequency through the amplitude peak and record the phase lag.'],
    limits:['Khối lượng mô hình 1 kg; số đo lấy từ nghiệm cưỡng bức sau giai đoạn quá độ.',
      'Unit mass. Readings use the settled driven response.'],
    state:(s,t)=>evaluate('resonance',{...s,t}),
    display:(s,t,q)=>({f:s.f,amplitude:q.amplitude,phase:q.phase*180/Math.PI}),
  },
  spring_period:{
    name:['Chu kì con lắc theo khối lượng','Spring–mass period and mass'],
    parts:['spring','mass','gate'],mode:'release',range:[10,150,80,1000],duration:0,
    controls:[mass,stiffness,control('cycles','Số vòng đo','Timed cycles','',1,5,3)],
    columns:[column('mass','Khối lượng','Mass','kg'),column('period','Chu kì','Period','s'),
      column('elapsed','Tổng thời gian','Elapsed time','s'),column('frequency','Tần số','Frequency','Hz')],
    task:['Đặt cổng quang ở vị trí cân bằng. Thả xe và đếm các lượt qua cổng cùng chiều trước khi đọc chu kì.',
      'Mount the gate at equilibrium. Release the cart and count same-direction crossings before taking the period.'],
    limits:['Lò xo lí tưởng, mặt ray không ma sát. Đồng hồ lấy chênh lệch thời gian giữa các lần qua cổng cùng chiều.',
      'Ideal spring and frictionless track. The timer uses time differences between same-direction gate crossings.'],
    state:(s,t)=>evaluate('spring_period',s),
    display:(s,t,q)=>({mass:s.mass,period:q.period,elapsed:s.cycles*q.period,frequency:q.frequency}),
  },
  oscillator_energy:{
    name:['Năng lượng theo pha dao động','Energy and oscillation phase'],
    parts:['spring','mass','sensor'],mode:'release',range:[10,200,100,1000],duration:0,
    controls:[stiffness,mass],columns:[time,column('kinetic','Động năng','Kinetic energy','J'),
      column('potential','Thế năng','Potential energy','J'),column('total','Cơ năng','Mechanical energy','J')],
    task:['Thả xe từ biên. Dùng con trỏ tìm vị trí cân bằng và so động năng, thế năng, cơ năng ở hai thời điểm.',
      'Release the cart from the turning point. Locate equilibrium with the cursor and compare the three energies.'],
    limits:['Không có ma sát hay lực cản, gốc thế năng đặt tại vị trí cân bằng của lò xo.',
      'No friction or damping. Elastic potential is zero at equilibrium.'],
    state:(s,t)=>evaluate('oscillator_energy',{...s,amplitude:s.pull,t}),
    display:(s,t,q)=>({time:t,kinetic:q.kinetic,potential:q.potential,total:q.total}),
  },
  phase_difference:{
    name:['Hai dao động lệch pha','Two oscillations with a phase difference'],
    parts:['mass','second','driver','sensor'],mode:'drive',duration:0,
    controls:[control('phase','Độ lệch pha','Phase offset','°',0,360,90),
      control('amplitude','Biên độ mỗi xe','Amplitude per cart','cm',5,100,50,100),
      control('frequency','Tần số','Frequency','Hz',20,200,100,100)],
    columns:[time,column('sum','Li độ tổng','Sum of displacements','cm'),
      column('x1','Li độ xe 1','Cart 1 displacement','cm'),column('x2','Li độ xe 2','Cart 2 displacement','cm')],
    task:['Gắn hai xe vào hai đường ray. Chỉnh đĩa pha và quan sát li độ tổng tại 0°, 90° và 180°.',
      'Fit both carts in their tracks. Change the phase dial and compare the sum at 0°, 90° and 180°.'],
    limits:['Hai dao động được đồng bộ tần số, cùng biên độ và chỉ cộng li độ.',
      'The two oscillations share frequency and amplitude. The summed quantity is displacement.'],
    state:(s,t)=>evaluate('phase_difference',{...s,t}),
    display:(s,t,q)=>({time:t,sum:q.sum,x1:q.x1,x2:q.x2}),
  },
  resonance_power:{
    name:['Công suất hấp thụ gần cộng hưởng','Power absorption near resonance'],
    parts:['spring','mass','damper','driver','power'],mode:'drive',
    controls:[control('frequency','Tần số cưỡng bức','Drive frequency','Hz',20,300,100,100),
      control('damping','Hệ số cản','Viscous damping','kg/s',2,50,10,10)],
    columns:[column('frequency','Tần số kích','Drive frequency','Hz'),column('power','Công suất trung bình','Average power','W'),
      column('amplitude','Biên độ ổn định','Steady amplitude','m'),column('natural','Tần số riêng','Natural frequency','Hz')],
    task:['Nối đồng thời hai cảm biến. Đo chu kì ổn định rồi đổi tần số và hệ số cản để khảo sát đỉnh công suất.',
      'Fit both sensing channels. Sample a settled cycle, then change frequency and damping to map the power peak.'],
    limits:['Khối lượng 1 kg, lò xo 40 N/m, lực kích 1 N. Đồng hồ hiển thị công suất trung bình ở trạng thái xác lập.',
      'Mass 1 kg, spring 40 N/m, drive 1 N. The meter shows cycle-averaged steady power.'],
    state:(s,t)=>evaluate('resonance_power',s),
    display:(s,t,q)=>({frequency:s.frequency,power:q.power,amplitude:q.amplitude,natural:q.natural}),
  },
};

const messages={
  fit:['Gắn đủ dụng cụ vào các vị trí được đánh dấu.','Fit all the required instruments in their marked mounts.'],
  stop:['Dừng lượt chạy trước khi tháo dụng cụ hoặc đổi thiết lập.','Stop the trial before removing instruments or changing a setting.'],
  gate:['Đưa cổng quang vào mốc cân bằng.','Place the optical gate at equilibrium.'],
  pull:['Kéo xe khỏi vị trí cân bằng trước khi thả.','Pull the cart away from equilibrium before release.'],
  start:['Khởi động lượt đo trước.','Start the trial first.'],
  wait:['Đợi tín hiệu hoàn thành rồi đọc.','Wait for the run to complete before reading.'],
  complete:['Lượt đo đã xong. Chọn Đọc số.','Trial complete. Select Read.'],
  read:['Đã lấy mẫu. Ghi kết quả vào sổ tay.','Reading captured. Record it in the notebook.'],
  range:['Thiết lập nằm ngoài thang đo.','Setting outside the instrument range.'],
};
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const bounded=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const round=v=>Math.abs(v)<1e-12?0:Number(v.toPrecision(8));

function build(id){
  const definition=oscillatorProtocols[id], release=definition.mode==='release', timing=id==='spring_period';
  const scrub=Object.hasOwn(definition,'duration')&&!timing, settings=definition.controls;
  const columns=[...definition.columns,...settings.filter(f=>!definition.columns.some(c=>c.key===f.key))];
  const first=definition.columns[1];
  const initial=()=>({fitted:Object.fromEntries(definition.parts.map(part=>[part,false])),gate:true,pull:0,cursor:0,
    mode:'idle',sampled:false,...Object.fromEntries(settings.map(spec=>[spec.key,spec.value]))});
  function ready(s){
    if(!definition.parts.every(part=>s.fitted[part]))return 'fit';
    if(timing&&!s.gate)return 'gate';
    if(release&&!s.pull)return 'pull';
    return null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===settings.length+6&&plain(s.fitted)&&
      Object.keys(s.fitted).length===definition.parts.length&&definition.parts.every(p=>typeof s.fitted[p]==='boolean')&&
      typeof s.gate==='boolean'&&typeof s.sampled==='boolean'&&['idle','running','complete'].includes(s.mode)&&
      settings.every(f=>bounded(s[f.key],f.min,f.max))&&bounded(s.cursor,0,100)&&
      (s.pull===0||release&&bounded(s.pull,...definition.range))&&
      (s.mode==='idle'||!ready(s))&&(!s.sampled||s.mode==='complete');
  }
  function physical(s){
    return {...Object.fromEntries(settings.map(f=>[f.key,s[f.key]/f.divisor])),
      ...(release?{pull:s.pull/definition.range[3],a:s.pull/definition.range[3]}:{})};
  }
  function span(s){
    const q=physical(s);
    if(definition.duration)return definition.duration;
    if(timing)return (q.cycles+.25)*2*Math.PI*Math.sqrt(q.mass/q.stiffness);
    if(id==='oscillator_energy')return 2*Math.PI*Math.sqrt(q.mass/q.stiffness);
    return 1/(q.frequency??q.f);
  }
  function observe(s,progress=s.cursor/100){
    const q=physical(s),t=span(s)*progress;
    return {...definition.state(q,t),t};
  }
  function output(s){
    const q=physical(s),t=span(s)*s.cursor/100;
    const result=definition.display(q,t,definition.state(q,t));
    return Object.fromEntries(columns.map(c=>[c.key,round(result[c.key]??q[c.key])]));
  }
  function measure(s){return validate(s)&&s.sampled?output(s):null;}
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:messages.range};
    const update=(values,message)=>({state:{...s,sampled:false,...values},...(message?{message:messages[message]}:{})});
    const adjust=delta=>s.mode==='running'?{message:messages.stop}:update({mode:'idle',cursor:0,...delta});
    switch(a.type){
      case 'fit':
        if(definition.parts.includes(a.part)&&typeof a.value==='boolean')return adjust({fitted:{...s.fitted,[a.part]:a.value}});
        break;
      case 'miss':
        return {message:messages.fit};
      case 'gate':
        if(timing)return adjust({gate:!s.gate});
        break;
      case 'pull':
        if(release&&bounded(a.value,definition.range[0],definition.range[1])){
          return s.fitted.mass?adjust({pull:a.value}):{message:messages.fit};
        }
        break;
      case 'setting':{
        const f=settings.find(f=>f.key===a.key);
        if(f&&bounded(a.value,f.min,f.max))return adjust({[f.key]:a.value});
        break;
      }
      case 'start':
        if(s.mode==='running')return update({mode:'idle',cursor:0});
        if(ready(s))return {message:messages[ready(s)]};
        return update({mode:'running',cursor:0});
      case 'complete':
        if(s.mode==='running')return update({mode:'complete',cursor:timing?100:0},'complete');
        break;
      case 'cursor':
        if(scrub&&s.mode==='complete'&&bounded(a.value,0,100))return update({cursor:a.value});
        break;
      case 'read':
        if(ready(s))return {message:messages[ready(s)]};
        if(s.mode!=='complete')return {message:messages[s.mode==='idle'?'start':'wait']};
        return update({sampled:true},'read');
    }
    return {message:messages.range};
  }
  function mounts(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const displayMs=1800;
    let startedAt=0;
    function progress(){
      const s=getState();
      if(s.mode==='complete')return scrub?s.cursor/100:1;
      return s.mode==='running'?Math.min(1,(labTime.performance.now()-startedAt)/displayMs):0;
    }
    const events=new AbortController(),signal=events.signal;
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:5});
    const inputs=[...settings,...(release?[control('pull','Dời xe','Cart pull',id==='damped'?'cm':'m',...definition.range)]:[]),
      ...(scrub?[control('cursor','Con trỏ thời gian','Time cursor','%',0,100,0)]:[])];
    host.innerHTML=`<div data-oscillator-station-stage class="practice-force-table">
      <svg viewBox="0 0 350 105" role="img" aria-label="${t(definition.name)}">
        <rect width="350" height="105" rx="10" fill="#284c60"/>
        <path d="M28 67H325" stroke="#a8cedb" stroke-width="4"/>
        <path d="M48 53H94L101 39 111 65 121 39 131 65 141 53H175" stroke="#ffd097" stroke-width="3" fill="none"/>
        <rect x="176" y="53" width="50" height="24" rx="4" fill="#63d9c4"/>
      </svg>
      <div class="practice-force-controls" data-oscillator-station-controls>
        ${definition.parts.map(k=>`<button data-oscillator-fit="${k}" type="button">${t(springWords[k])}</button>`).join('')}
        ${inputs.map(f=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input
          type="number" data-oscillator-setting="${f.key}" min="${f.min/f.divisor}" max="${f.max/f.divisor}" step="${1/f.divisor}">
        </label>`).join('')}
        ${timing?`<button type="button" data-oscillator-action="gate">${t(['Vị trí cổng quang','Gate position'])}</button>`:''}
        <button type="button" data-oscillator-action="start">${t(release?['Thả xe','Release cart']:['Chạy bộ kích','Start driver'])}</button>
        <button type="button" data-oscillator-action="read">${t(['Đọc số','Read'])}</button>
      </div><output data-oscillator-reading></output></div>`;
    const controls=host.querySelector('[data-oscillator-station-controls]');
    let timer;
    function paint(s){
      for(const button of controls.querySelectorAll('[data-oscillator-fit]'))button.setAttribute('aria-pressed',String(s.fitted[button.dataset.oscillatorFit]));
      if(timing)controls.querySelector('[data-oscillator-action=gate]').setAttribute('aria-pressed',String(s.gate));
      controls.querySelector('[data-oscillator-action=start]').setAttribute('aria-pressed',String(s.mode==='running'));
      for(const input of controls.querySelectorAll('input')){
        const spec=inputs.find(f=>f.key===input.dataset.oscillatorSetting);
        if(input.ownerDocument.activeElement!==input)input.value=s[spec.key]/spec.divisor;
      }
      const result=measure(s);
      host.querySelector('[data-oscillator-reading]').textContent=result?fmt.format(result[first.key])+' '+first.unit:'—';
      if(s.mode==='running'&&!timer){
        startedAt=labTime.performance.now();
        timer=labTime.setTimeout(()=>{timer=undefined;dispatch({type:'complete'});},displayMs);
      }else if(s.mode!=='running'&&timer){labTime.clearTimeout(timer);timer=undefined;}
    }
    controls.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.oscillatorFit){
        const part=button.dataset.oscillatorFit;
        dispatch({type:'fit',part,value:!getState().fitted[part]});
      }
      if(button?.dataset.oscillatorAction)dispatch({type:button.dataset.oscillatorAction});
    },{signal});
    controls.addEventListener('change',event=>{
      const input=event.target, key=input.dataset.oscillatorSetting, f=inputs.find(spec=>key===spec.key);
      if(!f)return;
      const value=Math.round(input.valueAsNumber*f.divisor);
      dispatch({type:settings.includes(f)?'setting':key,key,value});
      input.value=getState()[key]/f.divisor;
    },{signal});
    paint(getState());
    return {paint,progress,destroy(){labTime.clearTimeout(timer);events.abort();}};
  }
  return {id,name:definition.name,columns,initial,validate,apply,observe,measure,mount:mounts,span,task:definition.task,
    limitations:definition.limits,prompt:['Lắp xe và dụng cụ đo, chạy một lượt rồi đọc kết quả. Đổi thiết lập và lặp lại.',
      'Fit the cart and instruments, run a trial and read the result. Adjust the settings and repeat.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}

export const dampedPractice=build('damped');
export const resonancePractice=build('resonance');
export const spring_periodPractice=build('spring_period');
export const oscillator_energyPractice=build('oscillator_energy');
export const phase_differencePractice=build('phase_difference');
export const resonance_powerPractice=build('resonance_power');
