import {evaluate} from '../models.js?v=74';

const input=(vi,en,min,max,initial,step,scale,unit)=>({label:[vi,en],min,max,initial,step,scale,unit});
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const frequency=(min)=>input('Tần số nguồn','Supply frequency',min,60,50,2,1,'Hz');
const loadResistance=input('Điện trở tải','Load resistance',10,200,50,5,1,'Ω');
const ac=(min)=>input('Biên độ nguồn AC','AC source amplitude',min*2,40,24,1,2,'V');
const peak=col('peak','Biên độ nguồn','Source amplitude','V');
const frequencyCol=col('frequency','Tần số nguồn','Supply frequency','Hz');
const time=col('time','Thời điểm con trỏ','Cursor time','s');
const loadR=col('resistance','Điện trở tải','Load resistance','Ω');
const outV=col('output','Điện áp tải','Load voltage','V');
const outputInputs=[col('input','Điện áp vào tức thời','Instantaneous input','V'),peak,frequencyCol,loadR];
const scope=['Máy hiện sóng','Oscilloscope'];
const bridgeDiodes=['D1','D2','D3','D4'];
const names={
  source:['Nguồn','Supply'],load:['Tải','Load'],scope,bridge:['Cầu diode','Diode bridge'],
  capacitor:['Tụ lọc','Filter capacitor'],series:['Điện trở hạn dòng','Series resistor'],
  zener:['Diode Zener','Zener diode'],D1:['Diode 1','Diode 1'],D2:['Diode 2','Diode 2'],
  D3:['Diode 3','Diode 3'],D4:['Diode 4','Diode 4'],meter:['Vôn kế DC','DC voltmeter'],
};
export {names};
export const diodeBenches={
  half_rectifier:{
    name:['Chỉnh lưu nửa chu kì','Half-wave rectification'],parts:['source','D1','load','scope'],polar:['D1'],
    fields:{peak:ac(1),frequency:frequency(10),resistance:loadResistance},
    columns:[time,outV,col('current','Dòng qua tải','Load current','mA'),...outputInputs],
    prompt:['Lắp nguồn xoay chiều, một diode và tải. Canh vạch cathode với đế, rồi cắm đầu dò vào Tải + và COM.',
      'Fit the AC supply, one diode, and the load. Match the cathode stripe to the socket, then clip to Load + and COM.'],
    task:['Đọc tải ở đỉnh dương và đỉnh âm của nguồn. So sánh độ lớn và dấu hai lần.',
      'Read the load at the positive and negative input peaks. Compare magnitude and sign.'],
    limits:['Nguồn mô phỏng điện áp thấp. Diode có ngưỡng 0,7 V. Tải thuần trở.',
      'The simulated supply is low-voltage. The diode threshold is 0.7 V and the load is resistive.'],
  },
  bridge_rectifier:{
    name:['Cầu chỉnh lưu toàn chu kì','Full-wave bridge rectification'],parts:['source',...bridgeDiodes,'load','scope'],
    polar:bridgeDiodes,fields:{peak:ac(2),frequency:frequency(10),resistance:loadResistance},
    columns:[time,outV,col('current','Dòng qua tải','Load current','mA'),...outputInputs,
      col('path','Cặp dẫn (0 tắt · 1 D₁/D₃ · 2 D₂/D₄)','Conducting pair (0 off · 1 D₁/D₃ · 2 D₂/D₄)','')],
    prompt:['Lắp từng diode D₁–D₄ theo vạch trên đế cầu. Nối đầu dò giữa Tải + và COM rồi bật nguồn.',
      'Fit diodes D₁–D₄ one by one, aligning each stripe with its bridge socket. Clip to Load + and COM before applying power.'],
    task:['Di chuyển con trỏ qua hai đỉnh nguồn. Quan sát hai cặp diode thay nhau dẫn dòng qua tải.',
      'Move the cursor across both input peaks. Observe the two diode pairs alternately carrying current through the load.'],
    limits:['Mỗi nửa chu kì có hai diode nối tiếp cùng dẫn. Mỗi diode sụt 0,7 V. Tải thuần trở.',
      'Two series diodes conduct in each half cycle, dropping 0.7 V each. The load is resistive.'],
  },
  rectifier_filter:{
    name:['Tụ lọc và độ gợn sau chỉnh lưu','Rectifier smoothing and ripple'],parts:['source','bridge','load','capacitor','scope'],
    polar:['capacitor'],optional:'capacitor',
    fields:{capacity:input('Điện dung lọc','Filter capacitance',100,2000,500,50,1,'µF'),
      resistance:input('Điện trở tải','Load resistance',500,5000,1000,100,1,'Ω'),frequency:frequency(40)},
    columns:[col('capacity','Điện dung đã gắn (0 khi tháo)','Fitted capacitance (0 when removed)','µF'),
      col('ripple','Gợn đỉnh–đỉnh','Peak-to-peak ripple','V'),col('mean','Giá trị trung bình','Average output','V'),
      time,outV,col('percent','Gợn trên giá trị trung bình','Ripple relative to average','%'),loadR,frequencyCol],
    prompt:['Lắp cầu diode và tải, đo trước khi gắn tụ. Sau đó ngắt nguồn, cắm tụ đúng cực và đo lại độ gợn.',
      'Fit the bridge and load. Measure with the capacitor removed, then switch off, fit it with the correct polarity, and measure ripple again.'],
    task:['So sánh đầu ra khi tháo tụ, gắn tụ và tăng điện dung. Giữ tải và tần số để đối chiếu.',
      'Compare the output with the capacitor removed, fitted, and increased. Hold load and frequency fixed.'],
    limits:['Nguồn đỉnh 12 V mô phỏng. Dạng sóng có tụ dùng gần đúng phóng tuyến tính giữa hai đỉnh. Tải thuần trở.',
      'The simulated supply peaks at 12 V. With a capacitor, the waveform approximates linear discharge between peaks. The load is resistive.'],
  },
  zener_regulator:{
    name:['Ổn áp Zener và giới hạn dòng','Zener regulation and current limiting'],
    parts:['source','series','zener','load','meter'],polar:['zener'],
    fields:{input:input('Điện áp vào','Input voltage',10,40,24,1,2,'V'),
      series:input('Điện trở hạn dòng','Series resistance',100,1000,330,10,1,'Ω'),
      load:input('Điện trở tải','Load resistance',500,10000,2000,100,1,'Ω')},
    columns:[col('input','Điện áp vào','Input voltage','V'),outV,col('zenerCurrent','Dòng qua Zener','Zener current','mA'),
      col('power','Công suất Zener','Zener power','mW'),col('regulated','Ổn áp (0 chưa · 1 có)','Regulating (0 no · 1 yes)',''),
      col('series','Điện trở hạn dòng','Series resistance','Ω'),col('load','Điện trở tải','Load resistance','Ω')],
    prompt:['Lắp điện trở hạn dòng, diode Zener và tải. Đặt vạch cathode của Zener ở phía dương. Kẹp vôn kế qua tải.',
      'Fit the series resistor, Zener diode, and load. Place the Zener cathode on the positive side. Clip the voltmeter across the load.'],
    task:['Tăng điện áp vào để tìm vùng giữ 5,1 V. Khảo sát điện trở hạn dòng và giới hạn 0,5 W.',
      'Increase input voltage to find the 5.1 V regulation region. Investigate the series resistor and the 0.5 W limit.'],
    limits:['Zener lý tưởng ngưỡng 5,1 V. Mô hình chặn phép đo khi công suất vượt 0,5 W. Nguồn mô phỏng.',
      'The idealized Zener threshold is 5.1 V. The model blocks measurements above 0.5 W. The supply is simulated.'],
  },
};
const copies={
  mounted:['Lắp đủ linh kiện trên bàn.','Fit all required components on the bench.'],
  flipped:['Kiểm tra vạch cathode hoặc dấu cực của linh kiện đang lắp ngược.','Check the cathode stripe or polarity mark on the reversed component.'],
  open:['Còn đầu dò chưa cắm.','A scope or meter clip is unplugged.'],
  short:['Hai đầu dò đang ở cùng một cổng.','Both clips are on the same terminal.'],
  probe:['Nối đầu đỏ vào Tải + và đầu xanh vào COM.','Connect red to Load + and blue to COM.'],
  off:['Ngắt nguồn trước khi thay linh kiện hoặc nối lại đầu dò.','Switch off before changing parts or reconnecting probes.'],
  ready:['Bật nguồn trước khi lấy số.','Apply power before capturing a reading.'],
  readyRead:['Đưa con trỏ đến điểm cần đọc rồi chạm bộ đo.','Move the cursor to the desired point and tap the meter.'],
  flash:['Đã đọc bộ đo, có thể ghi số.','Reading captured. Record the trial.'],
  overload:['Zener vượt 0,5 W. Hạ áp vào hoặc tăng điện trở hạn dòng trước khi đọc.','Zener power exceeds 0.5 W. Lower the input or increase series resistance before measuring.'],
  invalid:['Thiết lập ngoài thang đo của bàn.','The setting is outside the bench range.'],
};
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const validCursor=v=>int(v,0,360)&&v%5===0;
const round=v=>Number(v.toFixed(7))||0;
const ports={out:['Chưa cắm','Unplugged'],output:['Tải +','Load +'],COM:['COM','COM'],input:['Nguồn','Input']};
export {ports};
const barePeak=10.6;
const cutoff=Math.asin(1.4/12);
const bareMean=(24*Math.cos(cutoff)-1.4*(Math.PI-2*cutoff))/Math.PI;
const format=(t,value)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6}).format(value);
const fraction=cursor=>cursor/360;

function makeDiodePractice(id){
  const config=diodeBenches[id],dc=id==='zener_regulator',filter=id==='rectifier_filter',bridge=id==='bridge_rectifier';
  const keys=Object.keys(config.fields);
  const bit=part=>1<<config.parts.indexOf(part);
  const all=(1<<config.parts.length)-1, required=config.optional?all^bit(config.optional):all;
  const polarMask=config.polar.reduce((mask,part)=>mask|bit(part),0);
  const initial=()=>({...Object.fromEntries(keys.map(key=>[key,config.fields[key].initial])),
    fitted:0,reversed:0,red:'out',blue:'out',powered:false,sampled:false,...(dc?{}:{cursor:90})});
  const fitted=(state,part)=>Boolean(state.fitted&bit(part));
  const reversed=(state,part)=>Boolean(state.reversed&bit(part));
  const values=state=>Object.fromEntries(keys.map(key=>[key,state[key]/config.fields[key].scale]));
  function fault(state){
    if((state.fitted&required)!==required)return 'mounted';
    if(state.reversed&state.fitted)return 'flipped';
    if(state.red==='out'||state.blue==='out')return 'open';
    if(state.red===state.blue)return 'short';
    return state.red==='output'&&state.blue==='COM'?null:'probe';
  }
  function allowed(key,value){
    if(!Object.hasOwn(config.fields,key))return false;
    const {min,max,step}=config.fields[key];
    return int(value,min,max)&&(value-min)%step===0;
  }
  function observe(state,u=fraction(state.cursor)){
    const v=values(state);
    if(dc)return evaluate(id,v);
    const time=u/v.frequency;
    if(!filter){
      const q=evaluate(id,{...v,t:time});
      return {...q,time,...(bridge?{path:q.output===0?0:q.input>0?1:2}:{})};
    }
    const input=12*Math.sin(2*Math.PI*u);
    if(!fitted(state,'capacitor')){
      return {...v,time,input,capacity:0,output:Math.max(0,Math.abs(input)-1.4),
        mean:bareMean,ripple:barePeak,percent:100*barePeak/bareMean};
    }
    const q=evaluate(id,v),phase=(2*u+.5)%1;
    return {...q,time,input,output:barePeak-q.ripple*phase};
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===keys.length+(dc?6:7)&&keys.every(key=>allowed(key,state[key]))&&
      int(state.fitted,0,all)&&int(state.reversed,0,polarMask)&&(state.reversed&~polarMask)===0&&
      Object.hasOwn(ports,state.red)&&Object.hasOwn(ports,state.blue)&&
      typeof state.powered==='boolean'&&typeof state.sampled==='boolean'&&
      (dc||validCursor(state.cursor))&&(!state.powered||!fault(state))&&
      (!state.sampled||state.powered&&(!dc||observe(state).output!==null));
  }
  const fail=key=>({message:copies[key]});
  function apply(state,action){
    if(!validate(state)||!plain(action))return fail('invalid');
    const {type,key,value}=action;
    const update=changes=>({state:{...state,...changes,sampled:false}});
    if(type==='power'){
      if(state.powered)return update({powered:false});
      const problem=fault(state);
      return problem?fail(problem):update({powered:true});
    }
    if(type==='read'){
      const problem=fault(state);
      if(problem)return fail(problem);
      if(!state.powered)return fail('ready');
      if(dc&&observe(state).output===null)return fail('overload');
      return {state:{...state,sampled:true},message:copies.flash};
    }
    if(type==='cursor'&&!dc&&validCursor(value))return update({cursor:value});
    if(type==='field'&&allowed(key,value)){
      if(state.powered&&!(dc&&key==='input'))return fail('off');
      return update({[key]:value});
    }
    if(state.powered)return fail('off');
    if(type==='part'&&config.parts.includes(key))return update({fitted:state.fitted^bit(key)});
    if(type==='flip'&&config.polar.includes(key))return update({reversed:state.reversed^bit(key)});
    if(type==='lead'&&['red','blue'].includes(key)&&Object.hasOwn(ports,value))return update({[key]:value});
    return fail('invalid');
  }
  function message(state){
    const problem=fault(state);
    if(problem)return copies[problem];
    if(!state.powered)return copies.ready;
    if(dc&&observe(state).output===null)return copies.overload;
    if(state.sampled)return copies.flash;
    return dc?['Chạm vôn kế để đọc số.','Tap the voltmeter to capture a reading.']:copies.readyRead;
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const q=observe(state);
    return Object.fromEntries(config.columns.map(({key})=>[key,round(q[key])]));
  }
  function traces(state,u){
    const q=observe(state,u),scale=filter?12:q.peak;
    return [q.input/scale,q.output/scale];
  }
  return {id,name:config.name,prompt:config.prompt,task:config.task,limitations:config.limits,columns:config.columns,
    dc,filter,bridge,initial,validate,apply,measure,observe,traces,message,values,fitted,reversed,
    mount:(host,controls)=>attachDiode(host,controls,id),
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===config.columns.length&&
        config.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const half_rectifierPractice=makeDiodePractice('half_rectifier');
export const bridge_rectifierPractice=makeDiodePractice('bridge_rectifier');
export const rectifier_filterPractice=makeDiodePractice('rectifier_filter');
export const zener_regulatorPractice=makeDiodePractice('zener_regulator');
export const diodePractices={half_rectifier:half_rectifierPractice,bridge_rectifier:bridge_rectifierPractice,
  rectifier_filter:rectifier_filterPractice,zener_regulator:zener_regulatorPractice};

function attachDiode(host,{getState,dispatch,t},id){
  const config=diodeBenches[id],practice=diodePractices[id],abort=new AbortController(),listener={signal:abort.signal};
  const button=(action,caption,extra='')=>`<button type="button" data-diode-action="${action}" ${extra}>${caption}</button>`;
  const leadLabels={red:['Đầu đỏ','Red clip'],blue:['Đầu xanh','Blue clip']};
  host.innerHTML=`<div class="practice-diode-bench">
    <div data-diode-bench-stage>
      <div class="practice-diode-flat">
        <svg viewBox="0 0 450 147" role="img" aria-label="${t(config.name)}">
          <rect width="450" height="147" rx="10" fill="#173c4e"/>
          <path d="M28 76H423 M28 26V133" stroke="#7399a7" fill="none"/>
          <path data-diode-wave="0" stroke="#ffc778" stroke-width="2.1" fill="none"/>
          <path data-diode-wave="1" stroke="#8dffed" stroke-width="2.8" fill="none"/>
          <path data-diode-cursor-line stroke="#f0ffff" stroke-width="1.5" fill="none"/>
          <text x="35" y="20" fill="#ffc778">${t(['Nguồn','Input'])}</text>
          <text x="115" y="20" fill="#8dffed">${t(['Tải','Load'])}</text>
        </svg>
      </div>
    </div>
    <div class="practice-diode-controls">
      ${config.parts.map(key=>button('part',t(names[key]),`data-diode-part="${key}"`)).join('')}
    </div>
    <div class="practice-diode-controls">
      ${config.polar.map(key=>button('flip',t(['Đảo cực','Reverse'])+' '+t(names[key]),`data-diode-flip="${key}"`)).join('')}
      ${button('power',t(['Bật nguồn','Apply power']))}
      ${button('read',t(['Đọc bộ đo','Read meter']),'class="practice-primary"')}
    </div>
    <div class="practice-diode-controls">
      ${Object.entries(config.fields).map(([key,{min,max,step,scale,label,unit}])=>
        `<label>${t(label)} (${unit})<input type="number" min="${min/scale}" max="${max/scale}" step="${step/scale}" data-diode-field="${key}"></label>`).join('')}
      ${Object.entries(leadLabels).map(([key,label])=>`<label>${t(label)}<select data-diode-lead="${key}">${Object.entries(ports)
        .map(([value,option])=>`<option value="${value}">${t(option)}</option>`).join('')}</select></label>`).join('')}
      ${practice.dc?'':`<label>${t(['Pha nguồn (°)','Input phase (°)'])}<input type="range" min="0" max="360" step="5" data-diode-cursor></label>`}
    </div>
    <output data-diode-status role="status"></output>
  </div>`;
  const one=selector=>host.querySelector(selector);
  const cursor=one('[data-diode-cursor]'),cursorLine=one('[data-diode-cursor-line]'),status=one('[data-diode-status]');
  const power=one('[data-diode-action=power]'),plots=[one('[data-diode-wave="0"]'),one('[data-diode-wave="1"]')];
  const inputs=[...host.querySelectorAll('[data-diode-field]')],leads=[...host.querySelectorAll('[data-diode-lead]')];
  const seat=[...host.querySelectorAll('[data-diode-part]')],flips=[...host.querySelectorAll('[data-diode-flip]')];
  function paint(state){
    for(const b of seat){
      b.setAttribute('aria-pressed',String(practice.fitted(state,b.dataset.diodePart)));
      b.disabled=state.powered;
    }
    for(const b of flips){
      b.setAttribute('aria-pressed',String(practice.reversed(state,b.dataset.diodeFlip)));
      b.disabled=state.powered;
    }
    for(const control of inputs){
      const key=control.dataset.diodeField;
      if(control.ownerDocument.activeElement!==control)control.value=state[key]/config.fields[key].scale;
      control.disabled=state.powered&&key!=='input';
    }
    for(const control of leads){
      control.value=state[control.dataset.diodeLead];
      control.disabled=state.powered;
    }
    power.setAttribute('aria-pressed',String(state.powered));
    power.textContent=t(state.powered?['Ngắt nguồn','Switch off']:['Bật nguồn','Apply power']);
    if(cursor)cursor.value=state.cursor;
    const lines=['',''];
    if(state.powered){
      if(practice.dc){
        const q=practice.observe(state);
        lines[0]=`M28 ${76-2.4*q.input}H423`;
        if(q.output!==null)lines[1]=`M28 ${76-2.4*q.output}H423`;
      }else{
        for(let i=0;i<=144;i++){
          const u=i/144;
          practice.traces(state,u).forEach((v,j)=>{lines[j]+=`${i?'L':'M'}${28+395*u} ${76-47*v}`;});
        }
      }
    }
    plots.forEach((line,i)=>line.setAttribute('d',lines[i]));
    cursorLine.setAttribute('d',cursor&&state.powered?`M${28+395*fraction(state.cursor)} 27V132`:'');
    const row=practice.measure(state),result=config.columns[1];
    status.value=row?`${t(result.label)} ${format(t,row[result.key])} V`:t(practice.message(state));
  }
  host.addEventListener('click',event=>{
    const target=event.target.closest('[data-diode-action]');
    if(target)dispatch({type:target.dataset.diodeAction,key:target.dataset.diodePart??target.dataset.diodeFlip});
  },listener);
  host.addEventListener('change',event=>{
    const target=event.target,key=target.dataset.diodeField,lead=target.dataset.diodeLead;
    if(key){
      const {scale}=config.fields[key];
      dispatch({type:'field',key,value:Math.round(target.valueAsNumber*scale)});
      target.value=getState()[key]/scale;
    }else if(lead){
      dispatch({type:'lead',key:lead,value:target.value});
      target.value=getState()[lead];
    }
  },listener);
  cursor?.addEventListener('input',()=>dispatch({type:'cursor',value:cursor.valueAsNumber}),listener);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}
