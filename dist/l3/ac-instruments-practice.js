import {evaluate} from '../models.js?v=74';

const field=(vi,en,unit,min,max,value,step=1,scale=1)=>({label:[vi,en],unit,min,max,value,step,scale});
const output=(vi,en,unit='')=>({label:[vi,en],unit});
const R=field('Điện trở','Resistance','Ω',2,100,20);
const frequency=field('Tần số','Frequency','Hz',10,200,50,2);
const load=field('Điện trở tải','Load resistance','Ω',5,100,20,5);
const voltage=output('Điện áp tức thời','Instantaneous voltage','V');
const resonance=output('Tần số cộng hưởng','Resonant frequency','Hz');
const trigger=['Chụp sóng','Trigger'],sweep=['Quét dải','Sweep'];
const names={
  source:['Nguồn','Supply'],scope:['Máy hiện sóng','Oscilloscope'],resistance:['Điện trở','Resistor'],
  load:['Tải','Load'],sense:['Đầu dò dòng','Current sensor'],inductance:['Cuộn dây','Inductor'],
  capacity:['Tụ điện','Capacitor'],reference:['Tụ chuẩn','Reference capacitor'],sample:['Tụ mẫu','Test capacitor'],
  r1:['Điện trở R₁','Resistor R₁'],r2:['Điện trở R₂','Resistor R₂'],null:['Chỉ thị 0','Null detector'],
  n1:['Cuộn sơ cấp','Primary winding'],n2:['Cuộn thứ cấp','Secondary winding'],core:['Gông từ','Core yoke'],
  meter:['Vôn kế','Voltmeter'],analyzer:['Máy phân tích','Analyzer'],
};
const definitions={
  ac:{
    name:['Dòng điện xoay chiều','Alternating current'],
    parts:['source','resistance','sense','scope'],dial:'t',sense:['Đầu R','Across R'],action:trigger,
    label:['u(t)','u(t)'],
    fields:{t:field('Con trỏ thời gian','Time cursor','s',0,600,0,1,100),u0:field('Biên độ điện áp','Voltage amplitude','V',2,24,12),
      f:field('Tần số','Frequency','Hz',5,50,10,1,10),resistance:field('Điện trở','Resistance','Ω',5,50,20),
      phase:field('Pha ban đầu','Initial phase','°',0,180,0,15)},
    results:{voltage,i:output('Dòng tức thời','Instantaneous current','A'),rms:output('Áp hiệu dụng','RMS voltage','V'),
      power:output('Công suất trung bình','Mean power','W'),period:output('Chu kì','Period','s')},
    prompt:['Lắp nguồn, điện trở, đầu dò dòng và máy hiện sóng. Nối que đỏ vào Đầu R, que xanh vào COM. Bật nguồn, chụp sóng rồi kéo con trỏ.',
      'Install the source, resistor, current sensor and scope. Connect Across R and COM. Power on, trigger the scope and move the cursor.'],
    task:['Đo hai đỉnh dương liên tiếp để tìm chu kì. So sánh điện áp đỉnh và hiệu dụng khi thay đổi pha.',
      'Measure the interval between positive peaks. Compare peak and RMS voltage when changing the phase.'],
    limitations:['Nguồn cosin tần số thấp. Điện trở thuần, dòng cùng pha với áp. Bản ghi dài 6 s, con trỏ chia 0,01 s.',
      'Low-frequency cosine source and pure resistance. Voltage and current are in phase. The 6 s recording has 0.01 s cursor steps.'],
  },
  rlc_resonance:{
    name:['Cộng hưởng mạch RLC nối tiếp','Series RLC resonance'],
    parts:['source','inductance','capacity','resistance','sense','analyzer'],dial:'frequency',sense:['Đầu dòng','I probe'],
    label:['Dòng RMS','RMS I'],
    fields:{frequency,inductance:field('Độ tự cảm','Inductance','H',5,100,20,5,100),
      capacity:field('Điện dung','Capacitance','µF',10,200,50,10),resistance:R},
    results:{current:output('Dòng hiệu dụng','RMS current','A'),impedance:output('Tổng trở','Impedance','Ω'),
      phase:output('Pha áp trừ pha dòng','Voltage minus current phase','°'),resonance},
    prompt:['Gắn L, C và R nối tiếp, lắp đầu dò dòng vào nhánh và máy phân tích. Kẹp Đầu dòng và COM. Bật nguồn rồi chỉnh tần số.',
      'Install L, C and R in series, the current sensor and the analyzer. Clip to I probe and COM. Power on and tune the frequency.'],
    task:['Tìm dòng lớn nhất và xác định hai tần số kề nhau mà góc lệch pha đổi dấu.',
      'Find maximum current and the adjacent frequencies where the phase changes sign.'],
    limitations:['Nguồn hình sin 12 V hiệu dụng. Mạch lí tưởng ở trạng thái xác lập, bước tần số 2 Hz có thể bỏ qua đỉnh chính xác.',
      'Ideal steady-state circuit with a 12 V RMS sine source. A 2 Hz step may miss the exact peak.'],
  },
  rlc_bandwidth:{
    name:['Bộ lọc RLC thông dải và băng thông','RLC band-pass filter and bandwidth'],
    parts:['source','inductance','capacity','resistance','analyzer'],dial:'frequency',sense:['Áp trên R','R output'],action:sweep,
    label:['Độ lợi','Gain'],
    fields:{frequency:field('Tần số','Frequency','Hz',10,500,100,5),resistance:field('Điện trở','Resistance','Ω',5,100,20),
      inductance:field('Độ tự cảm','Inductance','H',5,50,10,1,100),capacity:field('Điện dung','Capacitance','µF',10,200,50,5)},
    results:{gain:output('Tỉ số biên độ','Amplitude ratio'),bandwidth:output('Băng thông','Bandwidth','Hz'),
      quality:output('Hệ số phẩm chất','Quality factor'),lower:output('Tần số cắt dưới','Lower cutoff','Hz'),
      upper:output('Tần số cắt trên','Upper cutoff','Hz'),resonance},
    prompt:['Lắp mạch nối tiếp và máy phân tích. Đặt đầu đỏ ở Áp trên R, đầu xanh ở COM. Bật nguồn, quét dải rồi kéo con trỏ tần số.',
      'Fit the series circuit and analyzer. Probe R output and COM. Power on, sweep and move the frequency cursor.'],
    task:['So sánh độ lợi với vạch nửa công suất 1/√2. Thay R để kiểm tra sự thay đổi của băng thông và Q.',
      'Compare gain with the half-power marker 1/√2. Change R and compare bandwidth and Q.'],
    limitations:['Đầu ra lấy trên điện trở thuần. Máy quét lí tưởng tính hai tần số cắt liên tục, kể cả ngoài khoảng con trỏ.',
      'Output is measured across R. The ideal analyzer calculates continuous cutoff frequencies including those outside the cursor span.'],
  },
  ac_capacitance_bridge:{
    name:['Cầu xoay chiều đo điện dung','AC capacitance bridge'],
    parts:['source','r1','r2','reference','sample','null'],dial:'r1',sense:['Nút A','Node A'],negative:['Nút B','Node B'],
    label:['Cₓ','Cₓ'],
    fields:{r1:field('Điện trở R₁','Resistance R₁','Ω',100,2000,500,100),r2:field('Điện trở R₂','Resistance R₂','Ω',100,2000,1000,100),
      reference:field('Điện dung chuẩn','Reference capacitance','µF',1,100,10,1,100),frequency:field('Tần số','Frequency','Hz',10,1000,100,10),
      sample:field('Số hiệu tụ mẫu','Specimen number','',1,3,2)},
    results:{unknown:output('Điện dung mẫu','Unknown capacitance','µF'),reactance:output('Dung kháng','Reactance','Ω'),
      ratio:output('Tỉ số Cₓ/C₀','Ratio Cₓ/C₀'),imbalance:output('Điện áp lệch','Detector voltage','mV')},
    prompt:['Lắp hai nhánh R₁–C₀ và R₂–Cₓ cùng chỉ thị 0. Kẹp que đỏ vào A, xanh vào B. Bật nguồn rồi chỉnh R₁ đến khi kim về 0.',
      'Fit R₁–C₀ and R₂–Cₓ arms with the null detector. Clip red to A and blue to B. Power on and tune R₁ for zero deflection.'],
    task:['Suy ra Cₓ ở điểm cân bằng. Thử tần số khác rồi thay tụ mẫu. Nếu không đạt 0, đổi tụ chuẩn hoặc R₂.',
      'Determine Cₓ at balance. Vary the frequency and exchange the sample. If zero is unreachable, change the standard or R₂.'],
    limitations:['Cầu De Sauty dùng nguồn 12 V hiệu dụng, tụ không tổn hao. Máy chỉ cho ghi ở điểm không với R₁C₀ = R₂Cₓ.',
      'De Sauty bridge with a 12 V RMS supply and lossless capacitors. Record only at an exact null with R₁C₀ = R₂Cₓ.'],
  },
  transformer:{
    name:['Máy biến áp lí tưởng','Ideal transformer'],
    parts:['source','n1','n2','core','load','meter'],dial:'n2',sense:['Thứ cấp','Secondary'],
    label:['U₂ RMS','U₂ RMS'],
    fields:{n1:field('Số vòng sơ cấp','Primary turns','',50,500,200,10),n2:field('Số vòng thứ cấp','Secondary turns','',50,500,100,10),
      u1:field('Áp sơ cấp RMS','Primary RMS voltage','V',2,24,12),load},
    results:{u2:output('Áp thứ cấp RMS','Secondary RMS voltage','V'),i1:output('Dòng sơ cấp RMS','Primary RMS current','A'),
      i2:output('Dòng thứ cấp RMS','Secondary RMS current','A'),power:output('Công suất tải','Load power','W')},
    prompt:['Lắp hai cuộn rồi đóng gông từ. Gắn tải và vôn kế ở thứ cấp. Đặt que vào Thứ cấp và COM. Chọn số vòng trước khi bật nguồn.',
      'Fit both windings, close the yoke and fit the secondary load and meter. Clip to Secondary and COM. Select turns before powering on.'],
    task:['Thay số vòng thứ cấp, đo tỉ số điện áp và kiểm tra tích điện áp với dòng ở mỗi phía.',
      'Vary the secondary turns. Compare voltage ratios and the voltage-current product on both sides.'],
    limitations:['Máy lí tưởng không tổn hao, tải thuần trở. Số vòng trên hình chỉ minh họa. Số đo là giá trị hiệu dụng.',
      'Lossless ideal transformer and a purely resistive load. Coil turns are schematic. Readings are RMS values.'],
  },
  meter_loading:{
    name:['Vôn kế làm thay đổi mạch đo','Voltmeter loading'],
    parts:['source','r1','r2','meter'],dial:'meter',sense:['Đầu R₂','R₂ tap'],action:['Mắc vôn kế','Load meter'],
    label:['Áp đo','Reading'],
    fields:{meter:field('Điện trở vôn kế','Meter resistance','Ω',100,10000,1000,100),
      r1:field('Điện trở nguồn','Source resistance','Ω',10,1000,100,10),r2:field('Điện trở tải','Load resistance','Ω',10,1000,200,10),
      voltage:field('Điện áp nguồn','Supply voltage','V',0,48,24,1,2)},
    results:{measured:output('Áp khi mắc vôn kế','Loaded voltage','V'),trueValue:output('Áp trước khi mắc','Unloaded voltage','V'),
      error:output('Độ giảm tương đối','Relative reduction','%')},
    prompt:['Gắn nguồn, R₁, R₂ và vôn kế. Kẹp que vào Đầu R₂ và COM. Bật nguồn để xem giá trị chuẩn qua bộ đệm, rồi mắc vôn kế vào mạch.',
      'Install the source, R₁, R₂ and meter. Clip to R₂ tap and COM. Power on to see the buffered reference and then load the circuit with the meter.'],
    task:['Đổi điện trở trong của vôn kế. Khi nào số đo lệch ít hơn 1% so với điện áp chuẩn?',
      'Change meter resistance. When is the reading within 1% of the buffered reference?'],
    limitations:['Bộ đệm chuẩn có điện trở vào vô hạn. Vôn kế thật được mô hình bằng Rₘ song song R₂. Khi nguồn bằng 0, độ giảm quy ước bằng 0.',
      'The reference buffer draws no current. The meter places Rₘ across R₂. Relative reduction is defined as zero at zero supply voltage.'],
  }
};

const guards={
  fit:['Lắp đủ dụng cụ vào đế.','Fit all required components to their sockets.'],
  coil:['Lắp cả hai cuộn trước khi đóng gông từ.','Fit both windings before closing the yoke.'],
  core:['Mở gông từ để thay cuộn.','Open the yoke before changing the windings.'],
  open:['Còn que đo chưa nối.','One or both clips are unplugged.'],
  same:['Hai que đang nằm cùng cổng.','Both clips are on the same terminal.'],
  wrong:['Que đo sai vị trí. Đặt vào hai điểm đo được chỉ dẫn.','Wrong probe position. Use the indicated pair of test points.'],
  on:['Bật nguồn để đo.','Turn the supply on before measuring.'],
  off:['Ngắt nguồn trước khi thay thiết lập.','Switch off before changing this setting.'],
  ac:['Chụp sóng trước khi đọc.','Trigger the scope before reading.'],
  rlc_bandwidth:['Quét dải để lấy đường đáp ứng.','Sweep the response before reading.'],
  meter_loading:['Đang đo qua bộ đệm. Mắc vôn kế để so sánh.','The buffer is active. Load the circuit with the meter.'],
  balance:['Cầu chưa cân bằng. Chỉnh R₁ đến khi chỉ thị bằng 0.','Bridge unbalanced. Adjust R₁ until the detector reads zero.'],
  ready:['Chạm đồng hồ để đọc số.','Tap the meter to read.'],
  ok:['Đã đọc số. Ghi vào bảng để so sánh.','Reading captured. Add it to the table to compare.'],
  invalid:['Giá trị ngoài thang hoặc không đúng độ chia.','Setting out of range or between divisions.'],
};
const sockets=['out','sense','COM','power'];
const object=x=>!!x&&Object.getPrototypeOf(x)===Object.prototype;
const specimens=[5,10,20],round=n=>Number(n.toFixed(8))||0;

function assemble(id){
  const spec=definitions[id],keys=Object.keys(spec.fields);
  const {parts,fields,results,dial}=spec;
  const columns=[dial,...Object.keys(results),...keys.filter(k=>k!==dial)].map(key=>{
    const {label,unit}=results[key]??fields[key];
    return {key,label,unit};
  });
  const initial=()=>({...Object.fromEntries(keys.map(k=>[k,fields[k].value])),
    mounted:0,red:'out',blue:'out',powered:false,acquired:false,sampled:false});
  const all=(1<<parts.length)-1,bit=k=>1<<parts.indexOf(k);
  const installed=(s,k)=>parts.includes(k)&&!!(s.mounted&bit(k));
  const params=s=>Object.fromEntries(keys.map(k=>[k,s[k]/fields[k].scale]));
  const latched=s=>installed(s,'core');
  const wound=s=>installed(s,'n1')&&installed(s,'n2');
  const balanced=s=>id!=='ac_capacitance_bridge'||s.r1*s.reference===s.r2*specimens[s.sample-1];
  const canAdjust=(s,key)=>!s.powered||key===dial&&id!=='transformer';
  const inRange=(key,n)=>{
    if(!Object.hasOwn(fields,key))return false;
    const {min,max,step}=fields[key];
    return Number.isInteger(n)&&n>=min&&n<=max&&(n-min)%step===0;
  };
  function wiring(s){
    if(s.mounted!==all)return 'fit';
    if(s.red==='out'||s.blue==='out')return 'open';
    if(s.red===s.blue)return 'same';
    return s.red==='sense'&&s.blue==='COM'?null:'wrong';
  }
  const problem=s=>wiring(s)??(!s.powered?'on':!s.acquired?id:!balanced(s)?'balance':null);
  function validate(s){
    return object(s)&&Object.keys(s).length===keys.length+6&&keys.every(k=>inRange(k,s[k]))&&
      Number.isInteger(s.mounted)&&s.mounted>=0&&s.mounted<=all&&sockets.includes(s.red)&&sockets.includes(s.blue)&&
      ['powered','acquired','sampled'].every(k=>typeof s[k]==='boolean')&&
      (!latched(s)||wound(s))&&(!s.powered||!wiring(s))&&(!s.acquired||s.powered)&&
      (Boolean(spec.action)||s.powered===s.acquired)&&(!s.sampled||!problem(s));
  }
  function apply(s,a){
    const fail=k=>({message:guards[k]});
    if(!validate(s)||!object(a))return fail('invalid');
    const {type,key,value}=a;
    const update=change=>({state:{...s,sampled:false,...change}});
    if(type==='power'){
      const issue=wiring(s);
      return issue?fail(issue):update({powered:!s.powered,acquired:!s.powered&&!spec.action});
    }
    if(type==='acquire'&&spec.action)return s.powered?update({acquired:true}):fail('on');
    if(type==='read')return problem(s)?fail(problem(s)):{...update({sampled:true}),message:guards.ok};
    if(type==='field'&&inRange(key,value))return canAdjust(s,key)?update({[key]:value}):fail('off');
    if(s.powered)return fail('off');
    if(type==='lead'&&['red','blue'].includes(key)&&sockets.includes(value))return update({[key]:value});
    if(type==='part'&&parts.includes(key)){
      if(key==='core'&&!wound(s))return fail('coil');
      if(['n1','n2'].includes(key)&&latched(s))return fail('core');
      return update({mounted:s.mounted^bit(key)});
    }
    return fail('invalid');
  }
  function observe(s){
    const p=params(s),q=evaluate(id,p);
    if(id==='ac')q.period=1/p.f;
    if(id==='rlc_resonance')q.resonance=1/(2*Math.PI*Math.sqrt(p.inductance*p.capacity*1e-6));
    if(id==='rlc_bandwidth'){
      const midpoint=Math.hypot(q.resonance,q.bandwidth/2);
      q.lower=midpoint-q.bandwidth/2;q.upper=midpoint+q.bandwidth/2;
    }
    if(id==='ac_capacitance_bridge'){
      // Two capacitor voltage dividers in parallel. Measure the phasor difference at the midpoints.
      const omega=2*Math.PI*p.frequency,ref=omega*p.r1*p.reference*1e-6;
      const test=omega*p.r2*specimens[s.sample-1]*1e-8;
      q.imbalance=balanced(s)?0:12000*Math.abs(ref-test)/(Math.hypot(1,ref)*Math.hypot(1,test));
      q.direction=Math.sign(ref-test);
    }
    return {...p,...q};
  }
  function measure(s){
    if(!validate(s)||!s.sampled)return null;
    const q=observe(s);
    return Object.fromEntries(columns.map(({key})=>[key,round(q[key])]));
  }
  const position=s=>(s[dial]-fields[dial].min)/(fields[dial].max-fields[dial].min);
  function tick(u){
    const {min,max,step}=fields[dial];
    return min+Math.round((max-min)*Math.min(1,Math.max(0,u))/step)*step;
  }
  function trace(s,u){
    const p=params(s);
    if(id==='ac')return [Math.cos(12*Math.PI*p.f*u+p.phase*Math.PI/180),Math.SQRT1_2];
    if(id==='rlc_bandwidth'||id==='rlc_resonance'){
      const frequency=fields.frequency.min+u*(fields.frequency.max-fields.frequency.min);
      const {gain}=evaluate('rlc_bandwidth',{...p,frequency});
      return [gain,id==='rlc_bandwidth'?Math.SQRT1_2:1];
    }
    if(id==='ac_capacitance_bridge'){
      const {imbalance,direction}=observe(s);
      return [direction*Math.tanh(imbalance/50),0];
    }
    if(id==='transformer')return [p.n2/500*Math.cos(2*Math.PI*u),p.n1/500*Math.cos(2*Math.PI*u)];
    const row=observe(s);
    return [s.acquired?row.measured/24:row.trueValue/24,row.trueValue/24];
  }
  const display=(s,t,fmt)=>{
    if(!s.powered)return '—';
    if(id==='meter_loading'&&!s.acquired)return 'U₀ '+fmt.format(observe(s).trueValue)+' V';
    if(!balanced(s))return fmt.format(observe(s).imbalance)+' mV';
    const row=measure(s);
    if(!row)return id==='ac_capacitance_bridge'?'0 mV':'—';
    const {key,unit}=columns[1];
    return fmt.format(row[key])+(unit?' '+unit:'');
  };
  return {...spec,id,columns,initial,apply,validate,measure,observe,installed,position,tick,trace,display,params,canAdjust,
    message:s=>guards[problem(s)??(s.sampled?'ok':'ready')],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&object(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
    },
    mount:(host,api)=>attach(host,api,instruments[id]),
  };
}

export const acPractice=assemble('ac');
export const rlc_resonancePractice=assemble('rlc_resonance');
export const rlc_bandwidthPractice=assemble('rlc_bandwidth');
export const ac_capacitance_bridgePractice=assemble('ac_capacitance_bridge');
export const transformerPractice=assemble('transformer');
export const meter_loadingPractice=assemble('meter_loading');
export const instruments={ac:acPractice,rlc_resonance:rlc_resonancePractice,rlc_bandwidth:rlc_bandwidthPractice,
  ac_capacitance_bridge:ac_capacitance_bridgePractice,transformer:transformerPractice,meter_loading:meter_loadingPractice};
export const partNames=names;
export const terminals={out:['Rời cổng','Unplugged'],COM:['COM','COM'],power:['Nguồn','Supply']};

export const legends={
  ac:['u/U₀ · Ueff/U₀','u/U₀ · Urms/U₀'],
  rlc_resonance:['I/Imax · 1','I/Imax · 1'],
  rlc_bandwidth:['Độ lợi · 1/√2','Gain · 1/√2'],
  ac_capacitance_bridge:['Lệch · Cân bằng','Deflection · Null'],
  transformer:['u₂ · u₁','u₂ · u₁'],
  meter_loading:['U đo · U chuẩn','Measured · Buffered'],
};
export function scopeData(lab,s){
  if(!s.powered||(!s.acquired&&lab.id!=='meter_loading'))return [];
  const samples=lab.id==='ac'?Math.max(240,Math.ceil(lab.params(s).f*120)):240;
  return Array.from({length:samples+1},(_,i)=>lab.trace(s,i/samples));
}

function attach(host,{getState,dispatch,t},lab){
  const abort=new AbortController(),opts={signal:abort.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const {parts,fields,dial}=lab;
  const terminal=port=>port==='sense'?lab.sense:port==='COM'&&lab.negative?lab.negative:terminals[port];
  const label=f=>t(f.label)+(f.unit?' ('+f.unit+')':'');
  const button=(action,text,attr='')=>`<button type="button" data-ai-action="${action}" ${attr}>${t(text)}</button>`;
  const control=(name,type='number')=>{
    const {min,max,step,scale}=fields[name];
    return `<input type="${type}" min="${min/scale}" max="${max/scale}" step="${step/scale}" data-ai-${type==='number'?'setting':'dial'}="${name}">`;
  };
  host.innerHTML=`<div class="ac-instruments">
    <div data-ac-instruments-stage>
      <svg role="img" viewBox="0 0 440 172" aria-label="${t(lab.name)}">
        <rect width="440" height="172" rx="11" fill="#102f48"/>
        <path d="M15 94H425M15 32V151" stroke="#7094a3"/>
        <path data-ai-signal stroke="#ffd481" stroke-width="2.7" fill="none"/>
        <path data-ai-reference stroke="#72ffdc" stroke-width="2.1" fill="none"/>
        <path data-ai-position stroke="#fff"/>
        <text x="18" y="22" fill="#e8faff">${t(legends[lab.id])}</text>
      </svg>
    </div>
    <div class="ai-row">
      ${parts.map(key=>button('part',names[key],`data-ai-part="${key}"`)).join('')}
    </div>
    <div class="ai-row">
      ${[['red',['Que đỏ','Red clip']],['blue',['Que xanh','Blue clip']]].map(([key,text])=>
        `<label>${t(text)}<select data-ai-lead="${key}">${sockets.map(port=>`<option value="${port}">${t(terminal(port))}</option>`).join('')}</select></label>`).join('')}
      ${button('power',['Bật nguồn','Power on'])}
      ${lab.action?button('acquire',lab.action):''}
      ${button('read',['Đọc số','Read meter'],'class="practice-primary"')}
    </div>
    <output role="status" data-ai-status></output>
    <label>${label(fields[dial])} ${control(dial,'range')}</label>
    <div class="ai-row">
      ${Object.keys(fields).map(key=>`<label>${label(fields[key])}${control(key)}
        <small>${t(['Bước','Step'])} ${fmt.format(fields[key].step/fields[key].scale)} ${fields[key].unit}</small></label>`).join('')}
    </div>
  </div>`;
  const q=s=>host.querySelector(s);
  const controls=[...host.querySelectorAll('[data-ai-setting],[data-ai-dial]')];
  const leads=[...host.querySelectorAll('[data-ai-lead]')],buttons=[...host.querySelectorAll('[data-ai-part]')];
  const signal=q('[data-ai-signal]'),ref=q('[data-ai-reference]'),position=q('[data-ai-position]');
  const power=q('[data-ai-action=power]'),readout=q('[data-ai-status]');
  function paint(s){
    for(const el of controls){
      const key=el.dataset.aiSetting??el.dataset.aiDial;
      if(host.ownerDocument.activeElement!==el||el.type==='range')el.value=s[key]/fields[key].scale;
      el.disabled=!lab.canAdjust(s,key);
    }
    for(const el of buttons){
      el.setAttribute('aria-pressed',String(lab.installed(s,el.dataset.aiPart)));
      el.disabled=s.powered;
    }
    for(const el of leads){el.value=s[el.dataset.aiLead];el.disabled=s.powered;}
    power.textContent=t(s.powered?['Ngắt nguồn','Power off']:['Bật nguồn','Power on']);
    power.setAttribute('aria-pressed',String(s.powered));
    const points=scopeData(lab,s);
    for(const [i,trace] of [signal,ref].entries())trace.setAttribute('d',points.map((pair,j)=>
      `${j?'L':'M'}${15+410*j/(points.length-1)} ${94-58*pair[i]}`).join(''));
    position.setAttribute('d',points.length&&['ac','rlc_bandwidth','rlc_resonance'].includes(lab.id)?`M${15+410*lab.position(s)} 31V155`:'');
    const value=lab.display(s,t,fmt);
    readout.value=t(lab.message(s))+(value==='—'?'':' · '+value);
  }
  host.addEventListener('click',e=>{
    const btn=e.target.closest('[data-ai-action]');
    if(btn)dispatch({type:btn.dataset.aiAction,key:btn.dataset.aiPart??null});
  },opts);
  host.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.aiSetting,wire=el.dataset.aiLead;
    if(key){
      const {scale}=fields[key];
      dispatch({type:'field',key,value:el.validity.valid&&el.value!==''?Math.round(el.valueAsNumber*scale):null});
      el.value=getState()[key]/scale;
    }else if(wire){
      dispatch({type:'lead',key:wire,value:el.value});
      el.value=getState()[wire];
    }
  },opts);
  q('[data-ai-dial]').addEventListener('input',e=>{
    dispatch({type:'field',key:dial,value:Math.round(e.target.valueAsNumber*fields[dial].scale)});
  },opts);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
