import {evaluate} from '../models.js?v=74';

const column=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const field=(label,min,max,value,step=1)=>({label,min,max,value,step});
const source2=field(['Nguồn E₂','Source E₂'],0,12,6,.5);
const resistor=(key,vi,en,value)=>[key,field([vi,en],10,100,value,5)];
const wire=['out','COM'];
const terminalModes={load:['Có tải','Loaded'],open:['Hở ngõ ra','Open output'],short:['Đo dòng ngắn mạch','Short-current test']};
const sourceModes={original:['Mạch gốc','Original'],thevenin:['Thévenin','Thévenin'],norton:['Norton','Norton']};
export {terminalModes,sourceModes};
const com=['COM','COM'];
const current=column('reading','Dòng có dấu','Signed current','A');
const volts=column('voltage','Điện áp','Voltage','V');
const r1=column('r1','Điện trở R₁','Resistance R₁','Ω');
const r2=column('r2','Điện trở R₂','Resistance R₂','Ω');
const emf2=column('source2','Suất điện động E₂','EMF E₂','V');
const commonId='resistor_ladder',equivalentId='thevenin_norton';
const stages=['Tầng','Stage'];
const range=[0,1,2,3,4,5];
export const inlineNetworks={
  kirchhoff_loop:{
    name:['Hai nguồn ngược chiều trong một vòng','Two opposing sources in a single loop'],
    parts:['E1','E2','R'],poles:{A:['R+','R+'],X:['E₁+','E₁+'],COM:com},valid:['A'],
    fields:{source1:field(['Nguồn E₁','Source E₁'],0,12,9,.5),source2:{...source2,value:3},
      resistance:field(['Điện trở R','Resistance R'],2,100,20)},
    columns:[emf2,current,volts,column('power','Công suất tỏa nhiệt','Heating power','W'),
      column('source1','Suất điện động E₁','EMF E₁','V'),column('resistance','Điện trở R','Resistance R','Ω')],
    prompt:['Lắp hai nguồn và điện trở. Kẹp dây đỏ vào R+, dây xanh vào COM rồi đóng công tắc.',
      'Fit both sources and the resistor. Clip red to R+ and blue to COM, then close the switch.'],
    task:['Giữ E₁ và R, tăng E₂ qua E₁. Ghi khi dòng thuận, bằng không và dòng đảo chiều.',
      'Keep E₁ and R fixed. Increase E₂ past E₁ and record positive, zero, and reversed current.'],
  },
  two_meshes:{
    name:['Hai vòng mạch có nhánh chung','Two meshes with a shared branch'],
    parts:['E1','E2','R1','RC','R2'],poles:{A:['I₁','I₁'],B:['I₁−I₂','I₁−I₂'],C:['I₂','I₂'],COM:com},
    valid:['A','B','C'],fields:{source2,...Object.fromEntries([
      resistor('r1','Điện trở R₁','Resistance R₁',30),resistor('r2','Điện trở R₂','Resistance R₂',40),
      resistor('shared','Điện trở nhánh chung Rc','Shared resistance Rc',20)
    ])},columns:[emf2,current,column('branch','Cổng đo (1 trái · 2 chung · 3 phải)','Sense port (1 left · 2 shared · 3 right)',''),
      r1,r2,column('shared','Điện trở nhánh chung','Shared resistance','Ω')],
    prompt:['Lắp đủ hai nguồn và ba điện trở. Dùng COM và lần lượt chuyển đầu đỏ qua ba cổng đo dòng.',
      'Fit both supplies and three resistors. Use COM and move the red clip among the three current-sense ports.'],
    task:['Ghi dòng ở từng nhánh rồi kiểm tra dòng nhánh chung có bằng I₁ − I₂ hay không.',
      'Record each branch current and check whether the shared current equals I₁ − I₂.'],
  },
  thevenin_norton:{
    name:['Nguồn tương đương Thévenin–Norton','Thévenin and Norton equivalent sources'],
    parts:['E1','E2','R1','R2'],poles:{A:['Ra +','Out +'],X:['E₁+','E₁+'],COM:com},valid:['A'],
    fields:{load:field(['Điện trở tải','Load resistance'],10,500,100,10),
      source2:{...source2,min:-6,max:6,value:3},r1:field(['Điện trở R₁','Resistance R₁'],20,200,50,10),
      r2:field(['Điện trở R₂','Resistance R₂'],20,200,100,10)},
    columns:[column('load','Thiết lập tải','Load setting','Ω'),volts,
      column('milliamps','Dòng ngõ ra','Output current','mA'),column('model','Mạch (1 gốc · 2 Thévenin · 3 Norton)','Circuit (1 original · 2 Thévenin · 3 Norton)',''),
      column('mode','Phép đo (1 tải · 2 hở · 3 ngắn)','Measurement (1 loaded · 2 open · 3 short)',''),
      emf2,r1,r2],
    prompt:['Lắp hai nhánh nguồn, nối ngõ ra và COM. Chuyển giữa mạch gốc, Thévenin và Norton khi đã ngắt nguồn.',
      'Fit both source branches and clip to the output and COM. Switch among the original, Thévenin, and Norton circuits while power is off.'],
    task:['So sánh điện áp có tải của ba mạch. Đo điện áp hở và dùng vị trí ngắn mạch có ampe kế để đo dòng.',
      'Compare loaded voltages from the three circuits. Measure open-circuit voltage and use the dedicated ammeter position for short-circuit current.'],
  },
  resistor_ladder:{
    name:['Mạng thang điện trở hữu hạn','A finite resistor ladder'],
    parts:['E1',...range.map(index=>'S'+(index+1))],poles:{A:['Nút cuối','Last node'],X:['Đầu vào','Input'],COM:com},valid:['A'],
    fields:{series:field(['Điện trở dọc Rs','Series resistance Rs'],10,100,30,5),
      shunt:field(['Điện trở ngang Rp','Shunt resistance Rp'],10,100,50,5)},
    columns:[column('stages','Số tầng đã lắp','Fitted stages',''),volts,column('equivalent','Điện trở đầu vào','Input resistance','Ω'),
      column('inputCurrent','Dòng đầu vào','Input current','mA'),column('series','Điện trở dọc','Series resistance','Ω'),
      column('shunt','Điện trở ngang','Shunt resistance','Ω')],
    prompt:['Lắp nguồn 12 V và các tầng từ trái sang phải. Dùng cổng Nút cuối và COM để đo.',
      'Fit the 12 V source and assemble stages from left to right. Measure at Last node and COM.'],
    task:['Lặp phép đo khi tăng từ một lên sáu tầng. So sánh điện áp nút cuối và điện trở đầu vào.',
      'Repeat the measurement from one to six stages. Compare last-node voltage and input resistance.'],
  },
};

const messages={
  parts:['Lắp đủ linh kiện vào đế trước khi đóng công tắc.','Seat the required components before closing the switch.'],
  stage:['Lắp ít nhất một tầng theo thứ tự từ trái sang phải.','Fit at least one stage, starting at the left.'],
  order:['Lắp tầng kế tiếp từ trái sang phải hoặc tháo tầng cuối cùng.','Fit the next stage from the left or remove the last fitted stage.'],
  open:['Còn đầu kẹp chưa nối.','A meter clip is unplugged.'],
  short:['Hai đầu kẹp đang ở cùng một cổng đo.','Both clips are on the same sense port.'],
  reference:['Dây xanh phải vào cổng COM.','Connect the blue clip to COM.'],
  port:['Chuyển dây đỏ sang đúng cổng đo theo hướng dẫn.','Move the red clip to the specified sense port.'],
  live:['Ngắt nguồn trước khi đổi linh kiện, cấu hình hoặc dây đo.','Switch the power off before changing components, configuration, or clips.'],
  ready:['Đóng công tắc trước khi đọc bộ đo.','Close the switch before reading the meter.'],
  power:['Mạch đã đóng. Chạm bộ đo để lấy số.','The circuit is powered. Tap the meter to capture a reading.'],
  captured:['Đã đọc bộ đo. Có thể ghi lượt đo vào sổ tay.','Meter captured. You can record the trial in the notebook.'],
  invalid:['Thiết lập không hợp lệ hoặc nằm ngoài thang đo.','The setting is invalid or outside the instrument range.'],
};

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const owns=Object.hasOwn;
const rounded=value=>Number(value.toFixed(7))||0;
const ordinal=(options,key)=>Object.keys(options).indexOf(key)+1;
const cycle=(options,key)=>Object.keys(options)[ordinal(options,key)%Object.keys(options).length];

export function networkPartText(key,t){
  return key[0]==='S'?`${t(stages)} ${key.slice(1)}`:
    ({E1:'E₁',E2:'E₂',R:'R',R1:'R₁',R2:'R₂',RC:'Rc'})[key];
}

function equivalentReading(state){
  const conductance=1/state.r1+1/state.r2;
  const injection=12/state.r1+state.source2/state.r2;
  const active=state.mode==='load';
  const loadConductance=active?1/state.load:0;
  // KCL for the original network, the series source, and the current-source model.
  const equivalentResistance=1/conductance, equivalentVoltage=injection*equivalentResistance;
  const blocked=state.mode==='short';
  const voltage=blocked?0:
    state.model==='thevenin'?equivalentVoltage/(1+equivalentResistance*loadConductance):
    state.model==='norton'?injection/(1/equivalentResistance+loadConductance):
    injection/(conductance+loadConductance);
  const shortCurrent=state.model==='thevenin'?equivalentVoltage/equivalentResistance:injection;
  return {voltage,milliamps:1000*(blocked?shortCurrent:voltage*loadConductance),
    model:ordinal(sourceModes,state.model),mode:ordinal(terminalModes,state.mode)};
}

function networkPractice(id){
  const demo=inlineNetworks[id],ladder=id===commonId,equivalent=id===equivalentId;
  const keys=Object.keys(demo.fields);
  const bits=ladder?127:(1<<demo.parts.length)-1;
  const initial=()=>({...Object.fromEntries(keys.map(key=>[key,demo.fields[key].value])),
    components:0,red:'out',black:'out',power:false,sampled:false,...(equivalent?{mode:'load',model:'original'}:{})});
  const fitted=(state,key)=>Boolean((1<<demo.parts.indexOf(key))&state.components);
  function count(state){return ladder?Math.floor(Math.log2((state.components>>1)+1)):0;}
  function issue(state){
    if(ladder?!fitted(state,'E1'):state.components!==bits)return 'parts';
    if(ladder&&!count(state))return 'stage';
    if(state.red==='out'||state.black==='out')return 'open';
    if(state.red===state.black)return 'short';
    if(state.black!=='COM')return 'reference';
    if(!demo.valid.includes(state.red))return 'port';
    return null;
  }
  const validPort=value=>wire.includes(value)||owns(demo.poles,value);
  function validField(key,value){
    if(!owns(demo.fields,key)||!Number.isFinite(value))return false;
    const {min,max,step}=demo.fields[key];
    return value>=min&&value<=max&&Number.isInteger((value-min)/step);
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===keys.length+(equivalent?7:5)&&
      keys.every(key=>validField(key,state[key]))&&Number.isInteger(state.components)&&state.components>=0&&state.components<=bits&&
      (!ladder||(state.components>>1)===(1<<count(state))-1)&&
      validPort(state.red)&&validPort(state.black)&&typeof state.power==='boolean'&&typeof state.sampled==='boolean'&&
      (!equivalent||owns(sourceModes,state.model)&&owns(terminalModes,state.mode))&&
      (!state.power||!issue(state))&&(!state.sampled||state.power);
  }
  function apply(state,action){
    if(!validate(state)||!plain(action))return {message:messages.invalid};
    if(action.type==='switch'){
      if(state.power)return {state:{...state,power:false,sampled:false}};
      const problem=issue(state);
      return problem?{message:messages[problem]}:{state:{...state,power:true}};
    }
    if(action.type==='read'){
      if(!state.power)return {message:messages[issue(state)??'ready']};
      return {state:{...state,sampled:true},message:messages.captured};
    }
    if(action.type==='field'&&validField(action.key,action.value)){
      const adjustable=action.key.startsWith('source')||equivalent&&action.key==='load';
      if(state.power&&!adjustable)return {message:messages.live};
      return {state:{...state,[action.key]:action.value,sampled:false}};
    }
    if(state.power)return {message:messages.live};
    if(action.type==='part'&&demo.parts.includes(action.key)){
      const index=demo.parts.indexOf(action.key);
      if(ladder&&index>0&&![count(state),count(state)+1].includes(index))return {message:messages.order};
      return {state:{...state,components:state.components^(1<<index)}};
    }
    if(action.type==='lead'&&['red','black'].includes(action.key)&&validPort(action.value)){
      return {state:{...state,[action.key]:action.value}};
    }
    if(equivalent&&(action.type==='mode'||action.type==='model')){
      if(action.type==='model'&&state.components!==bits)return {message:messages.parts};
      const options=action.type==='mode'?terminalModes:sourceModes;
      if(action.value===undefined||owns(options,action.value)){
        return {state:{...state,[action.type]:action.value??cycle(options,state[action.type])}};
      }
    }
    return {message:messages.invalid};
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const inputs=Object.fromEntries(keys.map(key=>[key,state[key]]));
    if(ladder)inputs.stages=count(state);
    const p=equivalent?equivalentReading(state):evaluate(id,inputs);
    const output=id==='kirchhoff_loop'?{reading:p.current,voltage:p.drop,power:p.power}:
      id==='two_meshes'?{
        branch:demo.valid.indexOf(state.red)+1,
        reading:p[({A:'current1',B:'sharedCurrent',C:'current2'})[state.red]],
      }:ladder?{...p,voltage:p.lastVoltage}:p;
    return Object.fromEntries(demo.columns.map(({key})=>[key,rounded(output[key]??inputs[key])]));
  }
  function readout(state,t){
    const observed=measure(state);
    if(!observed)return '—';
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    if(equivalent)return `${fmt.format(observed.voltage)} V · ${fmt.format(observed.milliamps)} mA`;
    return observed.reading===undefined?`${fmt.format(observed.voltage)} V`:`${fmt.format(observed.reading)} A`;
  }
  return {id,name:demo.name,prompt:demo.prompt,task:demo.task,columns:demo.columns,initial,validate,apply,measure,count,fitted,readout,
    mount:(host,api)=>attachNetwork(host,api,id,issue),
    limitations:['Nguồn, dây và phép đo lý tưởng. Bộ đo hiển thị tới 6 chữ số có nghĩa. Điện trở không thay đổi theo nhiệt độ.',
      'Sources, leads, and measurements are ideal. The meter displays up to six significant digits. Resistance is independent of temperature.'],
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===demo.columns.length&&
        demo.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const kirchhoff_loopPractice=networkPractice('kirchhoff_loop');
export const two_meshesPractice=networkPractice('two_meshes');
export const thevenin_nortonPractice=networkPractice('thevenin_norton');
export const resistor_ladderPractice=networkPractice('resistor_ladder');
const practices={kirchhoff_loop:kirchhoff_loopPractice,two_meshes:two_meshesPractice,
  thevenin_norton:thevenin_nortonPractice,resistor_ladder:resistor_ladderPractice};

function attachNetwork(host,{getState,dispatch,t},id,issue){
  const demo=inlineNetworks[id],practice=practices[id],equivalent=id===equivalentId;
  const abort=new AbortController(),listener={signal:abort.signal};
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  const button=(type,name,extra='')=>`<button type="button" data-network-command="${type}" ${extra}>${t(name)}</button>`;
  const select=(kind,label,options)=>`<label>${t(label)}<select data-network-select="${kind}">${Object.entries(options)
    .map(([key,name])=>`<option value="${key}">${t(name)}</option>`).join('')}</select></label>`;
  host.innerHTML=`<div class="practice-inline-network">
    <div data-inline-network-stage>
      <div class="practice-inline-network-diagram" aria-label="${t(['Sơ đồ và bộ đo','Circuit and meter'])}">
        <svg viewBox="0 0 460 160" role="img" aria-label="${t(demo.name)}"><g data-network-schematic></g></svg>
        <output data-network-meter aria-live="polite">—</output>
      </div>
    </div>
    <div class="practice-network-controls">
      ${demo.parts.map(key=>button('part',[networkPartText(key,t),networkPartText(key,t)],`data-network-part="${key}"`)).join('')}
    </div>
    <div class="practice-network-controls">
      ${Object.entries(demo.fields).map(([key,{label,min,max,step}])=>
        `<label>${t(label)} (${key.startsWith('source')?'V':'Ω'})<input type="number" min="${min}" max="${max}" step="${step}" data-network-field="${key}"></label>`).join('')}
      ${select('red',['Đầu kẹp đỏ','Red clip'],{out:['Chưa nối','Unplugged'],...demo.poles})}
      ${select('black',['Đầu kẹp xanh','Blue clip'],{out:['Chưa nối','Unplugged'],...demo.poles})}
      ${equivalent?select('model',['Bộ nguồn','Source model'],sourceModes)+select('mode',['Ngõ ra','Output mode'],terminalModes):''}
      ${button('switch',['Đóng công tắc','Close switch'])}
      ${button('read',['Đọc bộ đo','Read meter'],'class="practice-primary"')}
    </div>
    <output data-network-status role="status"></output>
  </div>`;
  const choose=selector=>host.querySelector(selector);
  const parts=[...host.querySelectorAll('[data-network-part]')],fields=[...host.querySelectorAll('[data-network-field]')];
  const selects=[...host.querySelectorAll('[data-network-select]')],mainSwitch=choose('[data-network-command=switch]');
  const output=choose('[data-network-meter]'),diagram=choose('[data-network-schematic]'),status=choose('[data-network-status]');
  function paint(state){
    for(const part of parts){
      part.setAttribute('aria-pressed',String(practice.fitted(state,part.dataset.networkPart)));
      part.disabled=state.power;
    }
    for(const input of fields){
      const key=input.dataset.networkField;
      input.disabled=state.power&&!key.startsWith('source')&&!(equivalent&&key==='load');
      if(input.ownerDocument.activeElement!==input)input.value=state[key];
    }
    for(const control of selects){
      control.value=state[control.dataset.networkSelect];
      control.disabled=state.power;
    }
    mainSwitch.setAttribute('aria-pressed',String(state.power));
    mainSwitch.textContent=t(state.power?['Ngắt nguồn','Switch off']:['Đóng công tắc','Close switch']);
    output.value=practice.readout(state,t);
    status.value=t(state.sampled?messages.captured:state.power?messages.power:messages[issue(state)??'ready']);
    diagram.innerHTML=drawNetwork(id,state,practice,t,fmt);
  }
  host.addEventListener('click',event=>{
    const control=event.target.closest('[data-network-command]');
    if(control)dispatch({type:control.dataset.networkCommand,key:control.dataset.networkPart});
  },listener);
  host.addEventListener('change',event=>{
    const input=event.target,setting=input.dataset.networkField,selectKey=input.dataset.networkSelect;
    if(setting){
      dispatch({type:'field',key:setting,value:input.valueAsNumber});
      input.value=getState()[setting];
    }else if(selectKey){
      dispatch({type:['red','black'].includes(selectKey)?'lead':selectKey,key:selectKey,value:input.value});
      input.value=getState()[selectKey];
    }
  },listener);
  paint(getState());
  return {paint,destroy:()=>abort.abort()};
}

function drawNetwork(id,state,practice,t,fmt){
  const demo=inlineNetworks[id];
  const trace=(path)=>`<path d="${path}" fill="none" stroke="#87e9dc" stroke-width="3" stroke-linejoin="round"/>`;
  const block=(x,y,key,value)=>`<g opacity="${key.startsWith('model')||practice.fitted(state,key)?1:.32}">
    <rect x="${x-26}" y="${y-13}" width="52" height="26" rx="4" fill="#ffe0ac"/>
    <text x="${x}" y="${y+4}" text-anchor="middle" fill="#132b3a">${value}</text></g>`;
  const vf=value=>`${fmt.format(value)} V`,rf=value=>`${fmt.format(value)} Ω`;
  let topology;
  if(id==='kirchhoff_loop'){
    topology=trace('M50 30H404V111H50Z')+block(135,30,'E1',vf(state.source1))+
      block(303,30,'E2',vf(state.source2))+block(230,111,'R',rf(state.resistance))+
      '<text x="177" y="35">+</text><text x="265" y="35">+</text>';
  }else if(id==='two_meshes'){
    topology=trace('M50 30H407V119H50Z M228 30V119')+block(113,30,'E1','12 V')+block(345,30,'E2',vf(state.source2))+
      block(115,119,'R1',rf(state.r1))+block(228,75,'RC',rf(state.shared))+block(341,119,'R2',rf(state.r2));
  }else if(id===equivalentId){
    topology=trace('M70 28H391V119H70Z M228 28V119')+
      (state.model==='original'?block(70,52,'E1','12 V')+block(70,92,'R1',rf(state.r1))+
        block(228,52,'E2',vf(state.source2))+block(228,92,'R2',rf(state.r2)):
        block(70,73,'model1',state.model==='thevenin'?'Eₜₕ · Rₜₕ':'Iₙ ↑')+
        (state.model==='norton'?block(228,73,'model2','Rₜₕ'):'<path d="M228 36V112" stroke="#163749" stroke-width="5"/>'))+
      (state.mode==='load'?block(391,74,'modelLoad',rf(state.load)):state.mode==='short'?
        block(391,74,'modelShort','A'):'<path d="M391 58V88" stroke="#163749" stroke-width="5"/><path d="m391 86 16-25" stroke="#ffe0ac" stroke-width="3"/>');
  }else{
    const n=practice.count(state),end=83+Math.max(1,n)*55;
    topology=trace(`M48 30H${end} M48 113H${end} M48 30V113`)+block(48,72,'E1','12 V')+
      range.map(index=>{
        const x=83+(index+1)*55,key='S'+(index+1);
        return index<n?trace(`M${x} 30V113`)+block(x-26,30,key,'Rs')+block(x,73,key,'Rp'):
          block(x-26,30,key,String(index+1));
      }).join('');
  }
  return `<rect width="460" height="160" rx="12" fill="#163749"/>${topology}
    <text x="230" y="145" text-anchor="middle">${t(demo.poles[state.red]??['−','−'])} / ${t(demo.poles[state.black]??['−','−'])}</text>`;
}
