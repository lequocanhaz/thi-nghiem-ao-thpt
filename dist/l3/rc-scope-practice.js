import {evaluate} from '../models.js?v=74';

const input=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const round=(n,digits=6)=>Number(n.toFixed(digits))||0;
const filterFields={
  frequency:input('Tần số nguồn (Hz)','Generator frequency (Hz)',10,10000,1000),
  resistance:input('Điện trở (Ω)','Resistance (Ω)',100,10000,1000),
  capacity:input('Điện dung (µF)','Capacitance (µF)',1,100,10,100),
};
const filterColumns=[
  col('frequencyHz','Tần số','Frequency','Hz'),col('gain','Tỉ số biên độ','Amplitude ratio'),
  col('phaseDegrees','Pha ra trừ pha vào','Output minus input phase','°'),
  col('cutoffHz','Tần số cắt','Cutoff frequency','Hz'),col('resistance','Điện trở','Resistance','Ω'),
  col('capacity','Điện dung','Capacitance','µF'),
];
const filterRow=d=>({frequencyHz:d.frequency,gain:round(d.gain),phaseDegrees:round(d.phase,4),cutoffHz:round(d.cutoff,4),
  resistance:d.resistance,capacity:d.capacity});
const timeColumn=col('timeS','Thời điểm','Time','s');
const tau=(vi,en,value)=>input(vi,en,5,200,value,100);
export const rcScopes={
  rc_lowpass:{name:['Bộ lọc RC thông thấp','RC low-pass filter'],fields:filterFields,columns:filterColumns,kind:'sine',tap:'cap',
    task:['Đặt đầu dò qua tụ. So sánh biên độ và pha ở dưới, gần và trên tần số cắt.',
      'Probe across the capacitor. Compare amplitude and phase below, near, and above cutoff.'],row:filterRow},
  rc_highpass:{name:['Bộ lọc RC thông cao','RC high-pass filter'],fields:filterFields,columns:filterColumns,kind:'sine',tap:'res',
    task:['Đặt đầu dò qua điện trở. Khảo sát khi tăng tần số từ thấp tới cao.',
      'Probe across the resistor. Change from low to high frequency and compare the readings.'],row:filterRow},
  rc_square:{
    name:['Tụ RC nhận chuỗi xung vuông','RC response to a square wave'],kind:'square',tap:'cap',
    fields:{frequency:input('Tần số xung (Hz)','Pulse frequency (Hz)',2,50,10,10),tau:tau('Hằng số thời gian (s)','Time constant (s)',40)},
    columns:[col('frequencyHz','Tần số','Frequency','Hz'),col('rippleV','Gợn đỉnh–đỉnh','Peak-to-peak ripple','V'),timeColumn,
      col('inputV','Điện áp nguồn','Input voltage','V'),col('outputV','Điện áp tụ','Capacitor voltage','V'),col('tau','Hằng số thời gian','Time constant','s')],
    span:d=>3/d.frequency,
    task:['Quan sát nguồn 0–12 V và điện áp tụ sau khi xác lập. Đo gợn khi tăng tần số hoặc làm RC lớn hơn.',
      'Observe the 0–12 V input and periodic capacitor voltage. Measure ripple as frequency or RC increases.'],
    row:d=>({frequencyHz:d.frequency,rippleV:round(d.ripple),timeS:round(d.t),inputV:d.input,outputV:round(d.voltage),tau:d.tau}),
  },
  two_stage_rc:{
    name:['Hai tầng RC có bộ đệm','Two buffered RC stages'],kind:'step',tap:'second',
    fields:{tau1:tau('Hằng số tầng 1 (s)','Stage 1 time constant (s)',30),tau2:tau('Hằng số tầng 2 (s)','Stage 2 time constant (s)',80)},
    columns:[timeColumn,col('outputV','Điện áp ra tầng 2','Stage 2 output','V'),col('firstV','Điện áp ra tầng 1','Stage 1 output','V'),
      col('lagV','Độ chênh hai tầng','Difference between stages','V'),col('tau1','Hằng số tầng 1','Stage 1 time constant','s'),
      col('tau2','Hằng số tầng 2','Stage 2 time constant','s')],
    span:d=>6*Math.max(d.tau1,d.tau2),
    task:['Dùng bộ đệm giữa hai tầng. Dời con trỏ đến các thời điểm sớm rồi so sánh hai điện áp, kể cả khi hai hằng số bằng nhau.',
      'Use the buffer between stages. Move the cursor to early times and compare the two voltages, including equal time constants.'],
    row:d=>({timeS:round(d.t),outputV:round(d.out),firstV:round(d.first),lagV:round(d.lag),tau1:d.tau1,tau2:d.tau2}),
  },
  rc_meter_loading:{
    name:['Vôn kế hữu hạn khi đo tụ đang nạp','Finite-resistance voltmeter during RC charging'],kind:'meter',tap:'cap',
    fields:{meter:input('Điện trở vôn kế (Ω)','Voltmeter resistance (Ω)',1000,100000,10000),
      resistance:input('Điện trở nạp (Ω)','Charging resistance (Ω)',100,2000,1000),
      capacity:input('Điện dung (µF)','Capacitance (µF)',10,1000,200)},
    columns:[col('meter','Điện trở vôn kế','Voltmeter resistance','Ω'),col('finalV','Điện áp ổn định','Final voltage','V'),
      col('tau','Hằng số thời gian','Time constant','s'),timeColumn,col('outputV','Số đọc tại con trỏ','Cursor reading','V'),
      col('resistance','Điện trở nạp','Charging resistance','Ω'),col('capacity','Điện dung','Capacitance','µF')],
    span:d=>5*d.timeConstant,
    task:['Dùng vôn kế có hai giá trị điện trở vào khác nhau. Đối chiếu điện áp cuối và tốc độ nạp.',
      'Use two meter input resistances. Compare the final voltage and charging time.'],
    row:d=>({meter:d.meter,finalV:round(d.final),tau:round(d.timeConstant),timeS:round(d.t),outputV:round(d.voltage),
      resistance:d.resistance,capacity:d.capacity}),
  },
};
export const posts={
  out:['Rời cọc','Disconnected'],in:['Nguồn vào','Input'],gnd:['Mốc 0 V','Ground'],
  cap:['Đầu tụ','Capacitor'],res:['Đầu điện trở','Resistor'],first:['Tầng 1','Stage 1'],second:['Tầng 2','Stage 2'],
};
const copies={
  source:['Lắp nguồn tín hiệu bên trái.','Fit the signal generator on the left.'],
  filter:['Lắp môđun RC vào giữa nguồn và đầu dò.','Fit the RC module between source and probe.'],
  buffer:['Gắn bộ đệm cách li giữa hai tầng.','Fit the buffer between the two stages.'],
  scope:['Lắp máy hiện sóng và dây đo.','Fit the oscilloscope and probes.'],
  ground:['Đưa que mốc về cọc 0 V.','Connect the reference probe to ground.'],
  open:['Đầu dò tín hiệu còn rời.','The signal probe is disconnected.'],
  cap:['Đưa đầu dò tín hiệu tới cọc của tụ.','Connect the signal probe to the capacitor output.'],
  res:['Đưa đầu dò tới cọc điện trở của bộ lọc thông cao.','Connect the probe to the resistor output for the high-pass filter.'],
  second:['Đưa đầu dò tới cọc tầng 2.','Connect the signal probe to the stage 2 output.'],
  zero:['Đặt mốc khi nguồn đang tắt.','Zero with the generator off.'],
  off:['Tắt nguồn trước khi đổi dây hoặc môđun.','Turn off before changing wiring or modules.'],
  power:['Bật nguồn trước khi đọc số.','Switch on the generator before reading.'],
  read:['Đã đọc mẫu. Có thể ghi số đo.','Reading captured. Record the result.'],
  invalid:['Thiết lập ngoài thang của bàn.','Setting outside the range.'],
};
export function buildRcScope(id){
  const def=rcScopes[id], sine=def.kind==='sine', cascade=def.kind==='step';
  const keys=Object.keys(def.fields);
  const parts=['source','filter','scope',...(cascade?['buffer']:[])];
  const allowedPosts=cascade?['out','in','gnd','first','second']:['out','in','gnd','cap','res'];
  const initial=()=>({powered:false,zero:false,sampled:false,cursor:33,sense:'out',return:'out',
    ...Object.fromEntries(parts.map(x=>[x,false])),...Object.fromEntries(keys.map(key=>[key,def.fields[key].initial]))});
  const allowed=(key,n)=>Object.hasOwn(def.fields,key)&&int(n,def.fields[key].min,def.fields[key].max);
  function observe(s, fraction=s.cursor/100){
    const params=Object.fromEntries(keys.map(key=>[key,s[key]/def.fields[key].scale]));
    if(sine)return evaluate(id,params);
    const start=evaluate(id,{...params,t:0}),t=def.span(start)*fraction;
    return evaluate(id,{...params,t});
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===parts.length+keys.length+6&&[...parts,'powered','zero','sampled'].every(key=>typeof s[key]==='boolean')&&
      keys.every(key=>allowed(key,s[key]))&&int(s.cursor,0,100)&&allowedPosts.includes(s.sense)&&allowedPosts.includes(s.return)&&
      (!s.zero||s.scope&&s.return==='gnd')&&(!s.powered||!fault(s))&&(!s.sampled||s.powered);
  }
  function fault(s){
    const missing=parts.find(key=>!s[key]);
    if(missing)return missing;
    if(s.return!=='gnd')return 'ground';
    if(s.sense==='out')return 'open';
    if(s.sense!==def.tap)return def.tap;
    return !s.zero?'zero':null;
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:copies.invalid};
    const update=delta=>({state:{...s,...delta,sampled:false}});
    switch(a.type){
      case 'fit':
        if(parts.includes(a.part))return s.powered?{message:copies.off}:update({[a.part]:!s[a.part],...(a.part==='scope'?{zero:false}:{})});
        break;
      case 'wire':
        if(['sense','return'].includes(a.lead)&&allowedPosts.includes(a.port)){
          if(s.powered)return {message:copies.off};
          return update({[a.lead]:a.port,...(a.lead==='return'&&a.port!==s.return?{zero:false}:{})});
        }
        break;
      case 'field':
        if(allowed(a.key,a.value))return update({[a.key]:a.value});
        break;
      case 'cursor':
        if(!sine&&int(a.value,0,100))return update({cursor:a.value});
        break;
      case 'zero':
        return s.powered?{message:copies.off}:!s.scope?{message:copies.scope}:s.return!=='gnd'?{message:copies.ground}:update({zero:true});
      case 'power':
        if(s.powered)return update({powered:false});
        return fault(s)?{message:copies[fault(s)]}:update({powered:true});
      case 'read':
        if(fault(s))return {message:copies[fault(s)]};
        return s.powered?{state:{...s,sampled:true},message:copies.read}:{message:copies.power};
    }
    return {message:copies.invalid};
  }
  function measure(s){return validate(s)&&s.sampled?def.row(observe(s)):null;}
  function traces(s,u){
    if(sine){
      const q=observe(s), x=u*4*Math.PI;
      return [Math.sin(x),q.gain*Math.sin(x+q.phase*Math.PI/180)];
    }
    const q=observe(s,u);
    return def.kind==='square'?[q.input/12,q.voltage/12]:
      cascade?[q.first/12,q.out/12]:[1,q.voltage/12];
  }
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),opts={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    const partName={source:['Nguồn','Source'],filter:['Môđun RC','RC module'],scope:['Máy hiện sóng','Oscilloscope'],buffer:['Bộ đệm','Buffer']};
    host.innerHTML=`<div class="practice-force-table">
      <div data-rc-scope-stage><svg viewBox="0 0 400 174" role="img" aria-label="${t(def.name)}">
        <rect width="400" height="174" rx="11" fill="#14384e"/>
        <path d="M35 88H365M35 28V145" stroke="#63899e" fill="none"/>
        <path data-rc-trace="0" stroke="#f7ba6d" stroke-width="2" fill="none"/>
        <path data-rc-trace="1" stroke="#85e9d4" stroke-width="2.5" fill="none"/>
        <path data-rc-cursor-line stroke="#e8edff" stroke-width="1.5" fill="none"/>
      </svg></div>
      <div class="practice-force-controls">
        ${parts.map(part=>`<button type="button" data-rc-scope-fit="${part}">${t(partName[part])}</button>`).join('')}
        ${keys.map(key=>{const f=def.fields[key];return `<label>${t(f.label)}<input type="number" min="${f.min/f.scale}"
          max="${f.max/f.scale}" step="${1/f.scale}" data-rc-scope-field="${key}"></label>`;}).join('')}
        ${['sense','return'].map(lead=>`<label>${t(lead==='sense'?['Que tín hiệu','Signal probe']:['Que mốc','Reference probe'])}
          <select data-rc-scope-wire="${lead}">${allowedPosts.map(key=>`<option value="${key}">${t(posts[key])}</option>`).join('')}</select></label>`).join('')}
        ${sine?'':`<label>${t(['Con trỏ thời gian (%)','Time cursor (%)'])}<input type="number" min="0" max="100" step="1" data-rc-scope-cursor></label>`}
        <button type="button" data-rc-scope-action="zero">${t(['Đặt mốc','Zero'])}</button>
        <button type="button" data-rc-scope-action="power">${t(['Nguồn','Power'])}</button>
        <button type="button" class="practice-primary" data-rc-scope-action="read">${t(['Đọc bộ đo','Read measurement'])}</button>
      </div><output data-rc-scope-output role="status"></output></div>`;
    const q=selector=>host.querySelector(selector);
    function paint(s){
      for(const b of host.querySelectorAll('[data-rc-scope-fit]'))b.setAttribute('aria-pressed',String(s[b.dataset.rcScopeFit]));
      q('[data-rc-scope-action=power]').setAttribute('aria-pressed',String(s.powered));
      for(const field of host.querySelectorAll('[data-rc-scope-field]')){
        const key=field.dataset.rcScopeField;
        if(field.ownerDocument.activeElement!==field)field.value=s[key]/def.fields[key].scale;
      }
      for(const select of host.querySelectorAll('[data-rc-scope-wire]')){select.value=s[select.dataset.rcScopeWire];select.disabled=s.powered;}
      if(!sine)q('[data-rc-scope-cursor]').value=s.cursor;
      const lines=['',''];
      if(s.powered){
        for(let i=0;i<=192;i++){
          const fraction=i/192;
          traces(s,fraction).forEach((v,channel)=>{lines[channel]+=`${i?'L':'M'}${35+330*fraction} ${102-v*59}`;});
        }
      }
      lines.forEach((line,i)=>q(`[data-rc-trace="${i}"]`).setAttribute('d',line));
      q('[data-rc-cursor-line]').setAttribute('d',!s.powered||sine?'':`M${35+3.3*s.cursor} 27V147`);
      const row=measure(s), c=def.columns[1];
      q('[data-rc-scope-output]').textContent=row?fmt.format(row[c.key])+(c.unit?' '+c.unit:''):t(copies[fault(s)??'power']);
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(b?.dataset.rcScopeFit)dispatch({type:'fit',part:b.dataset.rcScopeFit});
      if(b?.dataset.rcScopeAction)dispatch({type:b.dataset.rcScopeAction});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.rcScopeField,lead=input.dataset.rcScopeWire;
      if(key){
        const {scale}=def.fields[key];
        dispatch({type:'field',key,value:Math.round(input.valueAsNumber*scale)});
        input.value=getState()[key]/scale;
      }else if(lead){dispatch({type:'wire',lead,port:input.value});input.value=getState()[lead];}
      else if(input.hasAttribute('data-rc-scope-cursor')){dispatch({type:'cursor',value:input.valueAsNumber});input.value=getState().cursor;}
    },opts);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:def.name,columns:def.columns,initial,validate,observe,traces,apply,mount,measure,task:def.task,
    prompt:['Lắp nguồn, mạch RC và bộ đo. Kéo que mốc tới cọc 0 V, đưa que tín hiệu tới đầu ra của bài rồi đặt mốc.',
      'Fit the source, RC circuit and scope. Connect the reference to ground and the signal probe to the required output, then zero.'],
    limitations:def.kind==='square'?['Nguồn 0–12 V, chu kì làm việc 50%. Chỉ quan sát trạng thái tuần hoàn đã xác lập.',
      '0–12 V source with 50% duty cycle. The display shows the periodic steady state.']:
      ['Linh kiện lí tưởng theo sơ đồ. Số đo lấy theo trạng thái hoặc vị trí con trỏ đã chọn.',
      'Ideal components as shown. The measurement corresponds to the selected state or time cursor.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const rc_lowpassPractice=buildRcScope('rc_lowpass');
export const rc_highpassPractice=buildRcScope('rc_highpass');
export const rc_squarePractice=buildRcScope('rc_square');
export const two_stage_rcPractice=buildRcScope('two_stage_rc');
export const rc_meter_loadingPractice=buildRcScope('rc_meter_loading');
