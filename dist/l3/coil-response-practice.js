import {evaluate} from '../models.js?v=74';

const input=(vi,en,min,max,initial,step,scale,unit)=>({label:[vi,en],min,max,initial,step,scale,unit});
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const inductance=input('Độ tự cảm','Inductance',1,20,10,1,10,'H');
const voltage=input('Điện áp nguồn','Source voltage',0,48,24,1,2,'V');
const L=col('inductance','Độ tự cảm','Inductance','H');
const R=col('resistance','Điện trở','Resistance','Ω');
const C=col('capacity','Điện dung','Capacitance','µF');
const V=col('voltage','Điện áp nguồn','Source voltage','V');
const time=col('time','Thời điểm con trỏ','Cursor time','s');
const energy=col('energy','Năng lượng từ trường','Magnetic energy','mJ');
const current=col('current','Dòng qua cuộn cảm','Inductor current','A');
const capV=col('capV','Điện áp tụ','Capacitor voltage','V');
const scopeTitle=['Máy hiện sóng','Oscilloscope'];
const partsText={
  source:['Nguồn','Supply'],coil:['Cuộn cảm','Inductor'],resistor:['Điện trở','Resistor'],
  capacitor:['Tụ điện','Capacitor'],scope:scopeTitle,flux:['Bộ đo từ thông','Flux meter'],
};
export {partsText};
export const coilResponses={
  rl_response:{
    name:['Đóng mạch RL','RL step response'],parts:['source','resistor','coil','scope'],sense:['Đầu R','R sense'],
    fields:{inductance,resistance:input('Điện trở','Resistance',2,100,20,1,1,'Ω'),voltage},
    columns:[time,current,col('timeConstant','Hằng số thời gian','Time constant','s'),energy,L,R,V],
    channels:['I / I∞','Uₗ / U'],
    prompt:['Lắp nguồn, R, L và máy hiện sóng. Kẹp dây đỏ vào Đầu R để lấy dòng qua điện trở, dây xanh vào COM.',
      'Fit the supply, R, L and oscilloscope. Clip red to R sense to infer current from the resistor voltage, and blue to COM.'],
    task:['Đóng mạch rồi đo dòng tại t = 0 và t = L/R. Kiểm tra dòng đã đạt khoảng 63,2% giá trị cuối ở t = L/R hay chưa.',
      'Close the circuit and read current at t = 0 and t = L/R. Check whether it reaches about 63.2% of the final value at t = L/R.'],
    limits:['Nguồn một chiều lý tưởng. Dòng ban đầu bằng 0. Dạng sóng hiển thị từ 0 đến 5L/R.',
      'The DC supply is ideal. Initial current is zero. The waveform spans 0 to 5L/R.'],
  },
  lc_oscillator:{
    name:['Dao động điện từ LC','LC oscillation'],parts:['source','capacitor','coil','scope'],sense:['Đầu tụ','Capacitor sense'],
    fields:{inductance,capacity:input('Điện dung','Capacitance',10,1000,100,10,1,'µF'),voltage},
    columns:[time,col('electric','Năng lượng điện trường','Electric energy','mJ'),col('magnetic','Năng lượng từ trường','Magnetic energy','mJ'),
      col('frequency','Tần số riêng','Natural frequency','Hz'),capV,current,L,C,V],
    channels:['U꜀ / U₀','I / Iₘ'],
    prompt:['Lắp tụ và cuộn cảm. Kẹp dây đo qua tụ. Nạp tụ rồi gạt khóa sang phóng để ngắt nguồn nạp.',
      'Fit the capacitor and coil. Connect the probes across the capacitor. Charge it, then release the circuit to disconnect the charger.'],
    task:['So sánh năng lượng điện trường và từ trường ở đầu chu kỳ và sau một phần tư chu kỳ.',
      'Compare electric and magnetic energy at the beginning and at a quarter period.'],
    limits:['Bỏ qua tổn hao. Tụ ban đầu có điện áp đặt và dòng bằng 0. Nguồn nạp được cách ly khi phóng.',
      'Losses are omitted. The capacitor starts at the set voltage with zero current. The charger is isolated during release.'],
  },
  rlc_free:{
    name:['RLC tự do: ba chế độ tắt dần','Free RLC: three damping regimes'],
    parts:['source','capacitor','coil','resistor','scope'],sense:['Đầu tụ','Capacitor sense'],
    fields:{resistance:input('Điện trở','Resistance',1,400,40,1,2,'Ω'),inductance:{...inductance,initial:5},
      capacity:input('Điện dung','Capacitance',100,1000,500,50,1,'µF')},
    columns:[time,capV,col('current','Dòng theo chiều nạp tụ','Current in charging direction','mA'),
      col('energy','Năng lượng còn lại','Remaining energy','µJ'),
      col('regime','Chế độ (0 dao động · 1 tới hạn · 2 quá tắt)','Regime (0 under · 1 critical · 2 over)',''),
      col('critical','Điện trở tới hạn','Critical resistance','Ω'),L,R,C],
    channels:['U꜀ / 6 V','I / Iₘ'],
    prompt:['Lắp R, L, C và máy hiện sóng. Kẹp vào Đầu tụ và COM. Nạp tụ 6 V rồi chọn phóng tự do.',
      'Fit R, L, C and the oscilloscope. Clip to Capacitor sense and COM. Charge to 6 V, then release the circuit.'],
    task:['Đổi R qua hai phía của R tới hạn. Thử L = 0,2 H, C = 500 µF và R = 40 Ω để đo trường hợp tới hạn.',
      'Change R across the critical resistance. Try L = 0.2 H, C = 500 µF and R = 40 Ω to measure critical damping.'],
    limits:['Tụ ban đầu 6 V. Dòng bằng 0 tại thời điểm phóng. Điện trở tiêu tán năng lượng và nguồn nạp đã cách ly.',
      'The capacitor begins at 6 V. Current is zero at release. The resistor dissipates energy and the charger is isolated.'],
  },
  inductor_energy:{
    name:['Năng lượng của cuộn cảm','Energy stored in an inductor'],parts:['source','coil','flux'],sense:['Đầu từ thông','Flux sense'],
    fields:{inductance:input('Độ tự cảm','Inductance',10,500,100,10,1,'mH'),
      current:input('Dòng cấp','Supply current',0,50,20,1,10,'A')},
    columns:[current,energy,col('fluxLink','Từ thông móc vòng','Flux linkage','mWb'),
      col('inductance','Độ tự cảm','Inductance','mH'),col('ratio','Hệ số L/2','Coefficient L/2','mJ/A²')],
    prompt:['Lắp cuộn và nguồn dòng, gắn bộ đo từ thông vào đế đo. Kẹp hai dây vào Đầu từ thông và COM rồi cấp dòng.',
      'Fit the inductor and current source, seat the flux meter, and connect its clips to Flux sense and COM before applying current.'],
    task:['Giữ L, tăng dòng từ 1 A lên 2 A rồi so sánh từ thông và năng lượng từ trường.',
      'Keep L fixed, increase current from 1 A to 2 A, and compare flux linkage and magnetic energy.'],
    limits:['Cuộn cảm tuyến tính; bộ đo dùng liên kết từ thông đã hiệu chuẩn. Điện trở dây và bão hòa lõi được bỏ qua.',
      'The inductor is linear and the meter uses calibrated flux linkage. Winding resistance and core saturation are omitted.'],
  },
};
const labelText={
  open:['Còn đầu kẹp chưa nối.','A clip is unplugged.'],
  short:['Hai đầu kẹp đang vào cùng cổng.','Both clips are on the same terminal.'],
  wrong:['Nối que đỏ vào đúng cổng đo và que xanh vào COM.','Connect red to the sense terminal and blue to COM.'],
  part:['Lắp đủ linh kiện trước khi thử mạch.','Fit all components before testing the circuit.'],
  stop:['Đặt lại mạch trước khi thay linh kiện hoặc tháo dây.','Reset the circuit before changing components or leads.'],
  charge:['Nạp tụ trước khi phóng mạch.','Charge the capacitor before releasing the circuit.'],
  charged:['Tụ đã nạp. Gạt khóa phóng để cách ly nguồn.','The capacitor is charged. Use Release to isolate the supply.'],
  capturing:['Kích mạch trước khi đọc số.','Trigger the circuit before capturing a reading.'],
  ready:['Chọn con trỏ rồi đọc bộ đo.','Position the cursor and capture a reading.'],
  energy:['Đọc bộ đo từ thông và năng lượng.','Capture flux linkage and energy.'],
  recorded:['Đã lấy mẫu. Có thể ghi số đo.','Sample captured. You can record it.'],
  invalid:['Thiết lập ngoài thang của bàn.','The setting is outside the valid range.'],
};
export const modes={
  charge:['Nạp tụ','Charge capacitor'],release:['Phóng tự do','Release'],
  close:['Đóng mạch','Close circuit'],supply:['Cấp dòng','Apply current'],reset:['Đặt lại mạch','Reset circuit'],
};
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const isInteger=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const rounded=v=>Number(v.toFixed(7))||0;
const ports=['out','sense','COM','X'];

function makeCoilPractice(id){
  const config=coilResponses[id],rl=id==='rl_response',lc=id==='lc_oscillator',steady=id==='inductor_energy',charger=!rl&&!steady;
  const keys=Object.keys(config.fields),maxMask=(1<<config.parts.length)-1;
  const initial=()=>({...Object.fromEntries(keys.map(key=>[key,config.fields[key].initial])),
    parts:0,red:'out',blue:'out',phase:'setup',sampled:false,...(steady?{}:{cursor:0})});
  const fitted=(state,part)=>Boolean(state.parts&(1<<config.parts.indexOf(part)));
  const fields=state=>Object.fromEntries(keys.map(key=>[key,state[key]/config.fields[key].scale]));
  function fault(state){
    if(state.parts!==maxMask)return 'part';
    if(state.red==='out'||state.blue==='out')return 'open';
    if(state.red===state.blue)return 'short';
    return state.red!=='sense'||state.blue!=='COM'?'wrong':null;
  }
  function fieldAllowed(key,value){
    if(!Object.hasOwn(config.fields,key))return false;
    const {min,max,step}=config.fields[key];
    return isInteger(value,min,max)&&(value-min)%step===0;
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===keys.length+(steady?5:6)&&
      keys.every(key=>fieldAllowed(key,state[key]))&&isInteger(state.parts,0,maxMask)&&
      ports.includes(state.red)&&ports.includes(state.blue)&&
      (['setup','active'].includes(state.phase)||charger&&state.phase==='charged')&&
      (state.phase==='setup'||!fault(state))&&typeof state.sampled==='boolean'&&(!state.sampled||state.phase==='active')&&
      (steady||isInteger(state.cursor,0,100));
  }
  const fail=key=>({message:labelText[key]});
  function apply(state,action){
    if(!validate(state)||!plain(action))return fail('invalid');
    const {type,key,value}=action;
    const update=changes=>({state:{...state,...changes,sampled:false}});
    if(type==='read'){
      if(fault(state))return fail(fault(state));
      if(state.phase!=='active')return fail(state.phase==='charged'?'charged':'capturing');
      return {state:{...state,sampled:true},message:labelText.recorded};
    }
    if(type==='reset')return update({phase:'setup',...(steady?{}:{cursor:0})});
    if(type==='cursor'&&!steady&&isInteger(value,0,100))return update({cursor:value});
    if(type==='trigger'&&state.phase!=='active'){
      if(fault(state))return fail(fault(state));
      if(charger&&state.phase!=='charged')return fail('charge');
      return update({phase:'active'});
    }
    if(type==='charge'&&charger&&state.phase==='setup'){
      if(fault(state))return fail(fault(state));
      return {state:{...state,phase:'charged'},message:labelText.charged};
    }
    if(type==='field'&&fieldAllowed(key,value)){
      if(state.phase!=='setup'&&!(steady&&key==='current'))return fail('stop');
      return update({[key]:value});
    }
    if(state.phase!=='setup')return fail('stop');
    if(type==='part'&&config.parts.includes(key))return update({parts:state.parts^(1<<config.parts.indexOf(key))});
    if(type==='lead'&&['red','blue'].includes(key)&&ports.includes(value))return update({[key]:value});
    return fail('invalid');
  }
  function windowTime(values){
    if(rl)return 5*values.inductance/values.resistance;
    const omega=1/Math.sqrt(values.inductance*values.capacity*1e-6);
    if(lc)return 2*Math.PI/omega;
    const a=values.resistance/(2*values.inductance);
    return a<omega?Math.min(5/a,8*Math.PI/Math.sqrt(omega*omega-a*a)):
      5*(a+Math.sqrt(Math.max(0,a*a-omega*omega)))/(omega*omega);
  }
  function observed(state,fraction=state.cursor/100){
    const values=fields(state),time=steady?0:windowTime(values)*fraction;
    const data=evaluate(id,{...values,t:time});
    if(steady||rl)return {...values,...data,time};
    if(!lc)return {...values,...data,time,capV:data.voltage,critical:2*Math.sqrt(values.inductance/(values.capacity*1e-6))};
    const angle=2*Math.PI*fraction;
    const scale=values.voltage*Math.sqrt(values.capacity*1e-6/values.inductance);
    return {...values,...data,time,capV:values.voltage*Math.cos(angle),current:-scale*Math.sin(angle)};
  }
  function normalized(state,fraction,values=fields(state)){
    const q=observed(state,fraction);
    if(rl)return [values.voltage?q.current*values.resistance/values.voltage:0,
      values.voltage?1-q.current*values.resistance/values.voltage:0];
    if(lc)return [values.voltage?q.capV/values.voltage:0,
      values.voltage?q.current/(values.voltage*Math.sqrt(values.capacity*1e-6/values.inductance)):0];
    return [q.capV/6,q.current/(6000*Math.sqrt(values.capacity*1e-6/values.inductance))];
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const data=observed(state);
    return Object.fromEntries(config.columns.map(({key})=>[key,rounded(data[key])]));
  }
  function message(state){
    const problem=fault(state);
    if(problem)return labelText[problem];
    if(state.sampled)return labelText.recorded;
    if(state.phase==='active')return labelText[steady?'energy':'ready'];
    if(state.phase==='charged')return labelText.charged;
    return labelText[charger?'charge':'capturing'];
  }
  const triggerLabel=modes[charger?'release':steady?'supply':'close'];
  return {id,name:config.name,prompt:config.prompt,task:config.task,limitations:config.limits,columns:config.columns,steady,charger,triggerLabel,
    initial,validate,apply,measure,observed,normalized,windowTime,fitted,fields,message,
    mount:(host,api)=>attachCoil(host,api,id),
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===config.columns.length&&
        config.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const rl_responsePractice=makeCoilPractice('rl_response');
export const lc_oscillatorPractice=makeCoilPractice('lc_oscillator');
export const rlc_freePractice=makeCoilPractice('rlc_free');
export const inductor_energyPractice=makeCoilPractice('inductor_energy');
export const coilPractices={rl_response:rl_responsePractice,lc_oscillator:lc_oscillatorPractice,
  rlc_free:rlc_freePractice,inductor_energy:inductor_energyPractice};

function attachCoil(host,{getState,dispatch,t},id){
  const config=coilResponses[id],practice=coilPractices[id];
  const abort=new AbortController(),listen={signal:abort.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const button=(type,label,extra='')=>`<button type="button" data-coil-action="${type}" ${extra}>${t(label)}</button>`;
  const portLabels={out:['Chưa nối','Unplugged'],sense:config.sense,COM:['COM','COM'],X:['Nguồn','Supply']};
  const labelEntries=[['red',['Que đỏ','Red clip']],['blue',['Que xanh','Blue clip']]];
  host.innerHTML=`<div class="practice-coil-response">
    <div data-coil-response-stage>
      <svg viewBox="0 0 460 156" role="img" aria-label="${t(config.name)}">
        <rect width="460" height="156" rx="9" fill="#143749"/>
        <path stroke="#7393a1" fill="none" d="M26 81H436 M26 24V137"/>
        <path data-coil-trace="0" stroke="#ffd091" stroke-width="2.8" fill="none"/>
        <path data-coil-trace="1" stroke="#78eddb" stroke-width="2.8" fill="none"/>
        <path data-coil-cursor-line stroke="#eaf8fd" stroke-width="1.5" fill="none"/>
        ${config.channels?.map((name,i)=>`<text x="${35+98*i}" y="22" fill="${i?'#78eddb':'#ffd091'}">${name}</text>`).join('')??''}
      </svg>
    </div>
    <div class="practice-coil-controls">
      ${config.parts.map(part=>button('part',partsText[part],`data-coil-part="${part}"`)).join('')}
      ${practice.charger?button('charge',modes.charge):''}
      ${button('trigger',practice.triggerLabel)}
      ${button('reset',modes.reset)}
      ${button('read',['Đọc bộ đo','Read meter'],'class="practice-primary"')}
    </div>
    <div class="practice-coil-controls">
      ${Object.entries(config.fields).map(([key,{min,max,step,scale,label,unit}])=>
        `<label>${t(label)} (${unit})<input type="number" min="${min/scale}" max="${max/scale}" step="${step/scale}" data-coil-field="${key}"></label>`).join('')}
      ${labelEntries.map(([key,label])=>`<label>${t(label)}<select data-coil-lead="${key}">${ports.map(port=>
        `<option value="${port}">${t(portLabels[port])}</option>`).join('')}</select></label>`).join('')}
      ${practice.steady?'':`<label>${t(['Con trỏ thời gian (%)','Time cursor (%)'])}<input type="range" min="0" max="100" step="1" data-coil-cursor></label>`}
    </div>
    <output data-coil-status role="status"></output>
  </div>`;
  const q=selector=>host.querySelector(selector);
  const parts=[...host.querySelectorAll('[data-coil-part]')],settings=[...host.querySelectorAll('[data-coil-field]')];
  const leads=[...host.querySelectorAll('[data-coil-lead]')],cursor=q('[data-coil-cursor]');
  const status=q('[data-coil-status]'),cursorLine=q('[data-coil-cursor-line]');
  const plots=[q('[data-coil-trace="0"]'),q('[data-coil-trace="1"]')];
  const trigger=q('[data-coil-action=trigger]'),charge=q('[data-coil-action=charge]');
  function paint(state){
    for(const control of parts){
      control.setAttribute('aria-pressed',String(practice.fitted(state,control.dataset.coilPart)));
      control.disabled=state.phase!=='setup';
    }
    for(const control of settings){
      const key=control.dataset.coilField;
      if(control.ownerDocument.activeElement!==control)control.value=state[key]/config.fields[key].scale;
      control.disabled=state.phase!=='setup'&&key!=='current';
    }
    for(const control of leads){
      control.value=state[control.dataset.coilLead];
      control.disabled=state.phase!=='setup';
    }
    trigger.setAttribute('aria-pressed',String(state.phase==='active'));
    charge?.setAttribute('aria-pressed',String(state.phase==='charged'));
    if(cursor)cursor.value=state.cursor;
    const active=state.phase==='active';
    if(active&&practice.steady){
      const row=practice.observed(state),x=26+Math.min(408,row.current*81.6);
      plots[0].setAttribute('d',`M26 107H${x}`);
      plots[1].setAttribute('d',`M26 81H${26+Math.min(408,row.energy/6250*408)}`);
    }else{
      const paths=['',''];
      if(active){
        const values=practice.fields(state);
        for(let i=0;i<=128;i++){
          const u=i/128;
          practice.normalized(state,u,values).forEach((value,channel)=>{paths[channel]+=`${i?'L':'M'}${26+u*410} ${81-51*value}`;});
        }
      }
      paths.forEach((path,index)=>plots[index].setAttribute('d',path));
    }
    cursorLine.setAttribute('d',active&&cursor?`M${26+4.1*state.cursor} 27V137`:'');
    const row=practice.measure(state);
    const result=config.columns[1];
    status.value=row?`${t(result.label)} ${fmt.format(row[result.key])} ${result.unit}`:
      active&&cursor?`${t(practice.message(state))} ${fmt.format(practice.observed(state).time)} s`:t(practice.message(state));
  }
  host.addEventListener('click',event=>{
    const item=event.target.closest('[data-coil-action]');
    if(item)dispatch({type:item.dataset.coilAction,key:item.dataset.coilPart});
  },listen);
  host.addEventListener('change',event=>{
    const item=event.target,key=item.dataset.coilField,lead=item.dataset.coilLead;
    if(key){
      const {scale}=config.fields[key];
      dispatch({type:'field',key,value:Math.round(item.valueAsNumber*scale)});
      item.value=getState()[key]/scale;
    }else if(lead){
      dispatch({type:'lead',key:lead,value:item.value});
      item.value=getState()[lead];
    }
  },listen);
  cursor?.addEventListener('input',()=>dispatch({type:'cursor',value:cursor.valueAsNumber}),listen);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
