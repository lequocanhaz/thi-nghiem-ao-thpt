import {evaluate} from '../models.js?v=74';

const entry=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const field=(vi,en,min,max,initial,step,scale,unit)=>({label:[vi,en],min,max,initial,step,scale,unit});
const current=entry('current','Cường độ dòng','Current','A');
const resistance=entry('resistance','Điện trở','Resistance','Ω');
const voltage=entry('voltage','Điện áp nguồn có dấu','Signed supply voltage','V');
export const partsNames={
  source:['Nguồn mô phỏng','Simulated supply'],diode:['Diode','Diode'],coil:['Cuộn cảm','Inductor'],
  scope:['Máy hiện sóng','Oscilloscope'],resistor:['Điện trở','Resistor'],
  up:['Diode nhánh dương','Positive clamp diode'],down:['Diode nhánh âm','Negative clamp diode'],
  load:['Tải cảm','Inductive load'],capacitor:['Tụ bù','Compensation capacitor'],
  clamp:['Kẹp dòng','Current clamp'],meter:['Bộ đo','Meter'],
};
export const circuitMeters={
  flyback_diode:['Dòng I','Current I'],diode_model:['Dòng I','Current I'],
  diode_clipper:['U ra','Output V'],power_factor:['Hệ số cos φ','Power factor'],
};
export const specs={
  flyback_diode:{
    title:['Ngắt cuộn cảm qua diode hồi tiếp','Inductor turn-off with a flyback diode'],
    parts:['source','coil','diode','scope'],polar:['diode'],dial:'cursor',sense:['Đầu dòng','Current sense'],
    fields:{inductance:field('Độ tự cảm','Inductance',1,10,5,1,10,'H'),
      initial:field('Dòng trước khi ngắt','Pre-switch current',1,20,10,1,10,'A'),
      resistance:field('Điện trở cuộn dây','Winding resistance',1,20,5,1,1,'Ω')},
    columns:[entry('time','Thời điểm sau khi ngắt','Time since switch-off','s'),current,
      entry('diodeEnergy','Năng lượng trên diode','Diode energy','mJ'),entry('copperHeat','Nhiệt trên cuộn dây','Winding heat','mJ'),
      entry('end','Thời điểm dòng về 0','Time to zero current','s'),entry('initial','Dòng trước khi ngắt','Pre-switch current','A'),
      entry('inductance','Độ tự cảm','Inductance','H'),resistance],
    prompt:['Gắn diode song song ngược với nguồn cấp cuộn dây. Kẹp đầu đo dòng và COM. Đóng nguồn để tích năng lượng, rồi gạt khóa ngắt.',
      'Fit the flyback diode across the coil with reverse bias relative to the supply. Connect Current sense and COM, energize the coil, then switch off the supply.'],
    task:['Đọc dòng lúc vừa ngắt và lúc về 0. Cộng nhiệt trên dây và năng lượng trên diode để so sánh với năng lượng ban đầu.',
      'Read current at switch-off and at zero current. Add winding heat and diode energy and compare with the initial magnetic energy.'],
    limits:['Diode sụt áp cố định 0,7 V. Sau khi ngắt, nguồn mô phỏng không còn tham gia vào vòng dòng cuộn dây.',
      'The diode has a fixed 0.7 V drop. After switch-off, the simulated supply is outside the inductor current loop.'],
  },
  diode_model:{
    title:['Diode theo mô hình ngưỡng','Diode threshold model'],
    parts:['source','resistor','diode','meter'],polar:['diode'],dial:'voltage',sense:['Đầu R','Resistor sense'],
    fields:{voltage:field('Điện áp nguồn có dấu','Signed supply voltage',-50,50,20,1,10,'V'),
      resistance:field('Điện trở','Resistance',2,100,20,1,1,'Ω'),
      threshold:field('Ngưỡng dẫn','Conduction threshold',4,20,14,1,20,'V')},
    columns:[voltage,entry('current','Dòng thuận','Forward current','mA'),entry('diode','Điện áp diode','Diode voltage','V'),
      entry('power','Công suất trên điện trở','Resistor power','mW'),resistance,entry('threshold','Ngưỡng dẫn','Conduction threshold','V')],
    prompt:['Lắp điện trở và diode theo vạch cathode. Kẹp vào Đầu R và COM để suy ra dòng từ điện áp trên điện trở.',
      'Fit the resistor and diode with its cathode stripe aligned. Clip to Resistor sense and COM to infer current from the resistor voltage.'],
    task:['Quét nguồn từ điện áp âm qua ngưỡng thuận. Ghi điểm dưới ngưỡng, đúng ngưỡng và cao hơn ngưỡng.',
      'Sweep the supply from negative voltage through the forward threshold. Record below, at, and above the threshold.'],
    limits:['Diode từng đoạn, không có dòng rò hay đánh thủng ngược. Giá trị ngưỡng do người học chọn.',
      'The piecewise model omits leakage and reverse breakdown. The learner selects the threshold voltage.'],
  },
  diode_clipper:{
    title:['Xén tín hiệu bằng hai diode đối song','Antiparallel diode clipping'],
    parts:['source','resistor','up','down','scope'],polar:['up','down'],optional:['up','down'],dial:'cursor',sense:['Đầu ra','Output sense'],
    fields:{peak:field('Biên độ nguồn AC','AC source amplitude',1,50,20,1,10,'V'),
      resistance:field('Điện trở hạn dòng','Series resistance',10,200,50,5,1,'Ω')},
    columns:[entry('phase','Pha con trỏ','Cursor phase','°'),entry('output','Điện áp ra','Output voltage','V'),
      entry('input','Điện áp nguồn','Source voltage','V'),entry('current','Dòng có dấu qua điện trở','Signed resistor current','mA'),
      entry('branches','Nhánh (0 rời · 1 dương · 2 âm · 3 cả hai)','Branches (0 neither · 1 positive · 2 negative · 3 both)',''),
      entry('peak','Biên độ nguồn','Source amplitude','V'),resistance],
    prompt:['Lắp điện trở, gắn từng diode theo hai chiều ngược nhau. Nối đầu đỏ vào Đầu ra, đầu xanh vào COM để xem phần bị xén.',
      'Fit the resistor, then seat the two diodes in opposite orientations. Clip to Output sense and COM to view clipping.'],
    task:['So sánh khi tháo một nhánh và khi lắp cả hai. Đọc dạng sóng ở đỉnh dương và âm.',
      'Compare one branch with both installed. Read the waveforms at the positive and negative peaks.'],
    limits:['Hai diode có ngưỡng 0,7 V. Mỗi nhánh chỉ giới hạn một dấu. Máy hiện sóng có trở kháng vào lý tưởng.',
      'Both diodes have a 0.7 V threshold. Each branch clamps one polarity. The scope input impedance is ideal.'],
  },
  power_factor:{
    title:['Bù hệ số công suất cho tải cảm','Power-factor correction for an inductive load'],
    parts:['source','load','capacitor','clamp','meter'],polar:[],optional:['capacitor'],dial:'capacity',sense:['Đầu áp','Voltage sense'],
    fields:{capacity:field('Điện dung tụ bù','Compensation capacitance',0,150,50,5,1,'µF'),
      reactiveLoad:field('Phản kháng tải cảm','Inductive reactive power',100,2000,1000,50,1,'var'),
      active:field('Công suất tác dụng','Active power',100,2000,800,50,1,'W')},
    columns:[entry('capacity','Điện dung đã nối','Connected capacitance','µF'),entry('factor','Hệ số công suất','Power factor',''),
      entry('lineCurrent','Dòng nguồn hiệu dụng','RMS line current','A'),entry('reactive','Phản kháng tổng','Net reactive power','var'),
      entry('angle','Góc trễ dòng (âm khi vượt trước)','Current lag angle (negative when leading)','°'),
      entry('idealCapacity','Điện dung bù đúng','Exact correction capacitance','µF'),
      entry('active','Công suất tác dụng','Active power','W'),entry('reactiveLoad','Phản kháng tải','Load reactive power','var')],
    prompt:['Lắp tải cảm và áp kẹp dòng vào dây nguồn. Nối đầu đo điện áp và COM. Gắn tụ vào nhánh bù song song để so sánh.',
      'Fit the inductive load and place the current clamp around the supply conductor. Clip to Voltage sense and COM. Fit capacitance on the parallel branch to compare correction.'],
    task:['Giữ tải rồi đo khi tháo tụ, bù gần đúng và bù quá. Quan sát pha dòng, hệ số công suất và dòng hiệu dụng.',
      'Keep the load fixed and measure with no capacitor, near correction, and overcorrection. Observe phase, power factor, and RMS current.'],
    limits:['Nguồn AC mô phỏng 230 V RMS, 50 Hz. P và Q của tải giữ cố định trong lượt khảo sát. Tụ lí tưởng.',
      'The simulated AC supply is 230 V RMS at 50 Hz. The load P and Q remain fixed during each trial. The capacitor is ideal.'],
  },
};
const copies={
  parts:['Lắp đủ dụng cụ trước khi bật nguồn.','Fit all required equipment before energizing.'],
  flipped:['Xoay linh kiện để khớp vạch cathode trên đế.','Turn the reversed component to match the cathode stripe.'],
  open:['Còn đầu dò chưa nối.','A measurement clip is unplugged.'],
  short:['Hai đầu dò đang nằm trên cùng cổng.','Both clips are on the same terminal.'],
  wrong:['Đặt que đỏ vào đầu đo và que xanh vào COM.','Connect red to the sense terminal and blue to COM.'],
  off:['Ngắt nguồn trước khi thay dây hoặc linh kiện.','Turn off the supply before moving wires or components.'],
  powered:['Bật nguồn trước khi đọc.','Turn on the supply before measuring.'],
  charge:['Đóng nguồn để có dòng trong cuộn dây trước.','Energize the coil before opening the switch.'],
  interrupt:['Gạt khóa ngắt cuộn cảm để thu dạng sóng.','Open the coil switch to capture the waveform.'],
  reset:['Đặt lại phép đo rồi thay thiết lập.','Reset the capture before changing the setup.'],
  ready:['Chạm bộ đo để lấy số.','Tap the meter to capture a reading.'],
  recorded:['Đã đọc bộ đo. Có thể ghi số.','Reading captured. Record the trial.'],
  invalid:['Thiết lập ngoài thang đo.','The setting is outside the instrument range.'],
};
export const terminals={out:['Rời cổng','Unplugged'],COM:['COM','COM'],power:['Nguồn','Supply']};
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const round=n=>Number(n.toFixed(7))||0;
const allowedPorts=['out','sense','COM','power'];

function instrument(id){
  const def=specs[id],flyback=id==='flyback_diode',clipper=id==='diode_clipper',dc=id==='diode_model',pf=id==='power_factor';
  const fields=Object.keys(def.fields),bit=key=>1<<def.parts.indexOf(key);
  const combine=keys=>keys.reduce((mask,key)=>mask|bit(key),0);
  const all=combine(def.parts),required=all^combine(def.optional??[]),polarity=combine(def.polar);
  const max=clipper?360:100;
  const initial=()=>({...Object.fromEntries(fields.map(key=>[key,def.fields[key].initial])),
    mounted:0,reversed:0,phase:'setup',red:'out',blue:'out',sampled:false,...(def.dial==='cursor'?{cursor:clipper?60:0}:{})});
  const fitted=(s,key)=>Boolean(s.mounted&bit(key));
  const reversed=(s,key)=>Boolean(s.reversed&bit(key));
  const params=s=>Object.fromEntries(fields.map(key=>[key,s[key]/def.fields[key].scale]));
  const active=s=>s.phase==='active';
  function fault(s){
    if((s.mounted&required)!==required)return 'parts';
    if(s.mounted&s.reversed)return 'flipped';
    if(s.red==='out'||s.blue==='out')return 'open';
    if(s.red===s.blue)return 'short';
    return s.red==='sense'&&s.blue==='COM'?null:'wrong';
  }
  function allows(key,n){
    if(!Object.hasOwn(def.fields,key))return false;
    const f=def.fields[key];
    return int(n,f.min,f.max)&&(n-f.min)%f.step===0;
  }
  const cursorIsValid=v=>int(v,0,max)&&(!clipper||v%5===0);
  function validate(s){
    return plain(s)&&Object.keys(s).length===fields.length+(def.dial==='cursor'?7:6)&&
      fields.every(key=>allows(key,s[key]))&&int(s.mounted,0,all)&&int(s.reversed,0,polarity)&&(s.reversed&~polarity)===0&&
      (['setup','active'].includes(s.phase)||flyback&&s.phase==='charged')&&
      allowedPorts.includes(s.red)&&allowedPorts.includes(s.blue)&&
      (s.phase==='setup'||!fault(s))&&typeof s.sampled==='boolean'&&(!s.sampled||active(s))&&
      (def.dial!=='cursor'||cursorIsValid(s.cursor));
  }
  const fail=key=>({message:copies[key]});
  function apply(s,a){
    if(!validate(s)||!plain(a))return fail('invalid');
    const {type,key,value}=a;
    const update=change=>({state:{...s,...change,sampled:false}});
    if(type==='power'){
      if(active(s))return update({phase:'setup',...(flyback?{cursor:0}:{})});
      if(s.phase==='charged')return update({phase:'setup',cursor:0});
      const problem=fault(s);
      return problem?fail(problem):update({phase:flyback?'charged':'active'});
    }
    if(type==='interrupt'&&flyback){
      if(s.phase==='charged')return update({phase:'active',cursor:0});
      return fail(active(s)?'reset':'charge');
    }
    if(type==='read'){
      const problem=fault(s);
      if(problem)return fail(problem);
      return active(s)?{state:{...s,sampled:true},message:copies.recorded}:fail(s.phase==='charged'?'interrupt':'powered');
    }
    if(type==='cursor'&&def.dial==='cursor'&&cursorIsValid(value))return update({cursor:value});
    if(type==='field'&&allows(key,value)){
      if(s.phase!=='setup'&&!(dc&&key==='voltage'))return fail(flyback?'reset':'off');
      return update({[key]:value});
    }
    if(s.phase!=='setup')return fail(flyback?'reset':'off');
    if(type==='part'&&def.parts.includes(key))return update({mounted:s.mounted^bit(key)});
    if(type==='flip'&&def.polar.includes(key))return update({reversed:s.reversed^bit(key)});
    if(type==='lead'&&['red','blue'].includes(key)&&allowedPorts.includes(value))return update({[key]:value});
    return fail('invalid');
  }
  function observe(s,u=s.cursor/max){
    const p=params(s);
    if(flyback){
      const end=evaluate(id,{...p,t:0}).end;
      const time=end*u;
      return {...evaluate(id,{...p,t:time}),time};
    }
    if(dc)return evaluate(id,p);
    if(clipper){
      const result=evaluate(id,{...p,phase:u*360});
      const lo=fitted(s,'down'),hi=fitted(s,'up'),branches=Number(hi)+2*Number(lo);
      if(lo&&hi)return {...result,branches};
      const output=hi?Math.min(.7,result.input):lo?Math.max(-.7,result.input):result.input;
      return {...result,output,current:1000*(result.input-output)/p.resistance,branches};
    }
    const q=evaluate(id,{...p,capacity:fitted(s,'capacitor')?p.capacity:0});
    return {...q,angle:Math.atan2(q.reactive,q.active)*180/Math.PI};
  }
  function traces(s,u){
    const p=params(s);
    if(dc){
      const q=evaluate(id,{...p,voltage:10*u-5});
      return [q.diode/5,q.current/(5000/p.resistance)];
    }
    const q=observe(s,u);
    if(flyback){
      return [q.current/p.initial,(q.diodeEnergy+q.copperHeat)/(500*p.inductance*p.initial**2)];
    }
    if(clipper)return [q.input/p.peak,q.output/p.peak];
    const angle=2*Math.PI*u;
    return [Math.sin(angle),Math.sin(angle-q.angle*Math.PI/180)];
  }
  function measure(s){
    if(!validate(s)||!s.sampled)return null;
    const observed=observe(s);
    return Object.fromEntries(def.columns.map(({key})=>[key,round(observed[key])]));
  }
  function message(s){
    return copies[fault(s)??(s.sampled?'recorded':active(s)?'ready':s.phase==='charged'?'interrupt':'powered')];
  }
  return {id,name:def.title,prompt:def.prompt,task:def.task,limitations:def.limits,columns:def.columns,dc,flyback,clipper,pf,max,
    initial,validate,apply,measure,observe,traces,params,fitted,reversed,active,message,
    mount:(host,controls)=>attachInstrument(host,controls,id),
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&
        def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const flyback_diodePractice=instrument('flyback_diode');
export const diode_modelPractice=instrument('diode_model');
export const diode_clipperPractice=instrument('diode_clipper');
export const power_factorPractice=instrument('power_factor');
export const instruments={flyback_diode:flyback_diodePractice,diode_model:diode_modelPractice,
  diode_clipper:diode_clipperPractice,power_factor:power_factorPractice};

function attachInstrument(host,{getState,dispatch,t},id){
  const def=specs[id],lab=instruments[id];
  const abort=new AbortController(),opts={signal:abort.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const button=(action,caption,attrs='')=>`<button type="button" data-em-action="${action}" ${attrs}>${t(caption)}</button>`;
  const leadNames={red:['Đầu đỏ','Red clip'],blue:['Đầu xanh','Blue clip']};
  const descriptions=lab.flyback?[['Dòng I','Current I'],['Năng lượng tỏa','Dissipated energy']]:
    lab.dc?[['Áp diode','Diode voltage'],['Dòng I','Current I']]:lab.pf?[['Điện áp','Voltage'],['Dòng nguồn','Line current']]:
    [['Nguồn','Input'],['Đầu ra','Output']];
  host.innerHTML=`<div class="practice-electric-measurement">
    <div data-electric-measurement-stage>
      <svg viewBox="0 0 450 156" role="img" aria-label="${t(def.title)}">
        <rect width="450" height="156" rx="10" fill="#183b4f"/>
        <path d="M28 81H425M28 24V135" stroke="#6e9bac" fill="none"/>
        <path data-em-channel="0" stroke="#ffcd83" stroke-width="2.5" fill="none"/>
        <path data-em-channel="1" stroke="#8efde3" stroke-width="2.8" fill="none"/>
        <path data-em-cursor-line stroke="#e2f7f9" stroke-width="1.4" fill="none"/>
        ${descriptions.map((name,i)=>`<text x="${38+123*i}" y="20" fill="${i?'#8efde3':'#ffcd83'}">${t(name)}</text>`).join('')}
      </svg>
    </div>
    <div class="practice-em-controls">
      ${def.parts.map(key=>button('part',partsNames[key],`data-em-part="${key}"`)).join('')}
    </div>
    <div class="practice-em-controls">
      ${def.polar.map(key=>button('flip',[`Đảo cực ${partsNames[key][0]}`,`Reverse ${partsNames[key][1]}`],`data-em-flip="${key}"`)).join('')}
      ${button('power',['Bật nguồn','Power on'])}
      ${lab.flyback?button('interrupt',['Ngắt cuộn dây','Open coil switch']):''}
      ${button('read',['Đọc bộ đo','Read meter'],'class="practice-primary"')}
    </div>
    <div class="practice-em-controls">
      ${Object.entries(def.fields).map(([key,{min,max,step,scale,label,unit}])=>
        `<label>${t(label)} (${unit})<input type="number" min="${min/scale}" max="${max/scale}" step="${step/scale}" data-em-setting="${key}"></label>`).join('')}
      ${Object.entries(leadNames).map(([key,caption])=>`<label>${t(caption)}<select data-em-lead="${key}">${allowedPorts
        .map(port=>`<option value="${port}">${t(port==='sense'?def.sense:terminals[port])}</option>`).join('')}</select></label>`).join('')}
      ${def.dial==='cursor'?`<label>${t(lab.clipper?['Pha con trỏ (°)','Cursor phase (°)']:['Vị trí con trỏ (%)','Cursor position (%)'])}
        <input type="range" min="0" max="${lab.max}" step="${lab.clipper?5:1}" data-em-cursor></label>`:''}
    </div>
    <output data-em-status role="status"></output>
    <small>${t(['Độ chia','Control increments'])} · ${Object.values(def.fields).map(({step,scale,label,unit})=>
      t(label)+' '+fmt.format(step/scale)+' '+unit).join(' · ')}${lab.flyback?' · 1%':lab.clipper?' · 5°':''}</small>
  </div>`;
  const q=selector=>host.querySelector(selector),cursor=q('[data-em-cursor]'),status=q('[data-em-status]');
  const fit=[...host.querySelectorAll('[data-em-part]')],flips=[...host.querySelectorAll('[data-em-flip]')];
  const fields=[...host.querySelectorAll('[data-em-setting]')],leads=[...host.querySelectorAll('[data-em-lead]')];
  const traces=[q('[data-em-channel="0"]'),q('[data-em-channel="1"]')],line=q('[data-em-cursor-line]');
  const power=q('[data-em-action=power]');
  function paint(state){
    const setup=state.phase==='setup';
    for(const btn of fit){
      btn.setAttribute('aria-pressed',String(lab.fitted(state,btn.dataset.emPart)));btn.disabled=!setup;
    }
    for(const btn of flips){
      btn.setAttribute('aria-pressed',String(lab.reversed(state,btn.dataset.emFlip)));btn.disabled=!setup;
    }
    for(const ctrl of fields){
      const key=ctrl.dataset.emSetting;
      if(ctrl.ownerDocument.activeElement!==ctrl)ctrl.value=state[key]/def.fields[key].scale;
      ctrl.disabled=!setup&&key!=='voltage';
    }
    for(const ctrl of leads){ctrl.value=state[ctrl.dataset.emLead];ctrl.disabled=!setup;}
    power.textContent=t(setup?['Bật nguồn','Power on']:lab.flyback?['Đặt lại','Reset']:['Ngắt nguồn','Power off']);
    power.setAttribute('aria-pressed',String(!setup));
    if(cursor)cursor.value=state.cursor;
    const paths=['',''];
    if(lab.active(state)){
      for(let i=0;i<=128;i++){
        const u=i/128;
        lab.traces(state,u).forEach((value,channel)=>{paths[channel]+=`${i?'L':'M'}${28+397*u} ${81-45*value}`;});
      }
    }
    traces.forEach((trace,i)=>trace.setAttribute('d',paths[i]));
    const u=cursor?state.cursor/lab.max:lab.dc?(state.voltage+50)/100:null;
    line.setAttribute('d',u!==null&&lab.active(state)?`M${28+397*u} 25V135`:'');
    const observed=lab.measure(state),column=def.columns[1];
    status.value=observed?`${t(column.label)} ${fmt.format(observed[column.key])} ${column.unit}`:t(lab.message(state));
  }
  host.addEventListener('click',event=>{
    const btn=event.target.closest('[data-em-action]');
    if(btn){
      const key=btn.dataset.emPart??btn.dataset.emFlip;
      dispatch(key?{type:btn.dataset.emAction,key}:{type:btn.dataset.emAction});
    }
  },opts);
  host.addEventListener('change',event=>{
    const control=event.target,key=control.dataset.emSetting,wire=control.dataset.emLead;
    if(key){
      const {scale}=def.fields[key];
      dispatch({type:'field',key,value:control.validity.valid&&control.value!==''?Math.round(control.valueAsNumber*scale):null});
      control.value=getState()[key]/scale;
    }else if(wire){
      dispatch({type:'lead',key:wire,value:control.value});
      control.value=getState()[wire];
    }
  },opts);
  cursor?.addEventListener('input',()=>dispatch({type:'cursor',value:cursor.valueAsNumber}),opts);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
