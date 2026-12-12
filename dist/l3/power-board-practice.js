import {evaluate} from '../models.js?v=74';

const column=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const spec=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const current=column('current','Dòng qua tải','Load current','A');
const power=column('power','Công suất tải','Load power','W');
const resistance=column('resistance','Điện trở tải','Load resistance','Ω');
const packColumns=[
  column('cells','Số pin đã lắp','Fitted cells',''),current,
  column('emfTotal','Suất điện động bộ pin','Pack EMF','V'),
  column('internalTotal','Điện trở trong bộ pin','Pack internal resistance','Ω'),
  column('terminalVoltage','Điện áp hai đầu tải','Load voltage','V'),
  resistance,power,
  column('emf','Suất điện động mỗi pin','Cell EMF','V'),
  column('internal','Điện trở trong mỗi pin','Cell internal resistance','Ω'),
];
const packFields={
  emf:spec('Suất điện động mỗi pin (V)','Cell EMF (V)',10,30,15,10),
  internal:spec('Điện trở trong mỗi pin (Ω)','Cell internal resistance (Ω)',1,20,5,10),
  resistance:spec('Điện trở tải (Ω)','Load resistance (Ω)',2,100,20),
};
export const powerBoards={
  battery_series:{
    name:['Bộ pin ghép nối tiếp','Cells in series'],
    fields:packFields,columns:packColumns,
    task:['Giữ cùng tải. Lắp thêm pin rồi so sánh dòng, suất điện động và điện trở trong của bộ.',
      'Keep the load fixed. Add cells and compare current, total EMF, and pack internal resistance.'],
  },
  battery_parallel:{
    name:['Bộ pin giống nhau ghép song song','Identical cells in parallel'],
    fields:packFields,columns:packColumns,
    task:['Giữ cùng tải. Thay số nhánh và tìm xem đại lượng nào của nguồn giữ nguyên.',
      'Keep the same load. Change the number of branches and find which property of the source stays the same.'],
  },
  max_power:{
    name:['Công suất tải và điện trở trong','Load power and internal resistance'],
    fields:{
      load:spec('Điện trở tải (Ω)','Load resistance (Ω)',1,40,10,2),
      internal:spec('Điện trở trong (Ω)','Internal resistance (Ω)',1,20,6,2),
      voltage:spec('Suất điện động nguồn (V)','Supply EMF (V)',0,48,24,2),
    },
    columns:[{...resistance,key:'load'},power,column('efficiency','Hiệu suất điện','Efficiency','%'),current,
      column('terminalVoltage','Điện áp hai đầu tải','Load voltage','V'),
      column('internal','Điện trở trong','Internal resistance','Ω'),column('voltage','Suất điện động','Supply EMF','V')],
    task:['Quét biến trở qua các giá trị ở hai phía của điện trở trong. Ghi công suất và hiệu suất.',
      'Sweep the rheostat across values below and above the internal resistance. Record power and efficiency.'],
  },
};
const copy={
  empty:['Lắp ít nhất một pin lên giá.','Install at least one cell in the rack.'],
  source:['Lắp nguồn có điện trở trong.','Install the source with its internal resistance.'],
  harness:['Chọn một tấm ghép cho giá pin.','Fit a link plate to the battery rack.'],
  series:['Mạch này cần tấm nối tiếp.','This experiment requires the series link plate.'],
  parallel:['Mạch này cần tấm song song.','This experiment requires the parallel link plate.'],
  missing:['Gắn biến trở tải vào mạch.','Install the load rheostat.'],
  open:['Còn dây tải chưa cắm.','A load lead is unplugged.'],
  short:['Hai dây tải đang trên cùng một cực.','Both load leads are on the same terminal.'],
  polarity:['Đổi lại cực cho hai dây tải.','Reconnect the two load leads with the correct polarity.'],
  live:['Mở công tắc trước khi thay linh kiện hoặc nối lại dây.','Open the switch before replacing a component or moving a lead.'],
  ordered:['Lắp lần lượt từ trái sang phải, tháo pin ngoài cùng trước.','Fit cells from left to right and remove the rightmost first.'],
  ready:['Đóng công tắc rồi đọc bộ đo.','Close the switch before reading the meters.'],
  captured:['Đã đọc bộ đo, có thể ghi số.','Reading captured. Record the trial.'],
  invalid:['Thiết lập nằm ngoài thang đo.','This setting is outside the instrument range.'],
};
export const harnessLabels={
  series:['Tấm nối tiếp','Series plate'],parallel:['Tấm song song','Parallel plate'],
};
const fieldsOf=Object.hasOwn;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const bounded=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const ports=['out','P','N'];
const rounded=value=>Number(value.toFixed(7))||0;

export function buildPowerBoard(id){
  const definition=powerBoards[id],pack=id!=='max_power';
  const needed=id==='battery_series'?'series':'parallel';
  const keys=Object.keys(definition.fields),loadKey=pack?'resistance':'load';
  const initial=()=>({
    ...(pack?{cells:0,harness:'none'}:{source:false}),
    loadMounted:false,powered:false,sampled:false,red:'out',black:'out',
    ...Object.fromEntries(keys.map(key=>[key,definition.fields[key].initial])),
  });
  function problem(state){
    if(pack?!state.cells:!state.source)return pack?'empty':'source';
    if(pack&&state.harness!==needed)return state.harness==='none'?'harness':needed;
    if(!state.loadMounted)return 'missing';
    if(state.red==='out'||state.black==='out')return 'open';
    if(state.red===state.black)return 'short';
    if(state.red!=='P'||state.black!=='N')return 'polarity';
    return null;
  }
  function fieldAllowed(key,value){
    if(!fieldsOf(definition.fields,key))return false;
    const field=definition.fields[key];
    return bounded(value,field.min,field.max);
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===keys.length+(pack?7:6)&&
      keys.every(key=>fieldAllowed(key,state[key]))&&
      (pack?bounded(state.cells,0,8)&&['none','series','parallel'].includes(state.harness):typeof state.source==='boolean')&&
      ['loadMounted','powered','sampled'].every(key=>typeof state[key]==='boolean')&&
      ports.includes(state.red)&&ports.includes(state.black)&&
      (!state.powered||!problem(state))&&(!state.sampled||state.powered);
  }
  function apply(state,action){
    if(!validate(state)||!plain(action))return {message:copy.invalid};
    if(action.type==='field'&&fieldAllowed(action.key,action.value)){
      if(state.powered&&action.key!==loadKey&&action.key!=='voltage')return {message:copy.live};
      return {state:{...state,[action.key]:action.value,sampled:false}};
    }
    if(action.type==='read'){
      if(!state.powered)return {message:copy[problem(state)??'ready']};
      return {state:{...state,sampled:true},message:copy.captured};
    }
    if(action.type==='switch'){
      const failure=problem(state);
      if(failure)return {message:copy[failure]};
      return {state:{...state,powered:!state.powered,sampled:false}};
    }
    if(state.powered)return {message:copy.live};
    if(action.type==='load')return {state:{...state,loadMounted:!state.loadMounted}};
    if(!pack&&action.type==='source')return {state:{...state,source:!state.source}};
    if(pack&&action.type==='harness'&&fieldsOf(harnessLabels,action.value)){
      return {state:{...state,harness:state.harness===action.value?'none':action.value}};
    }
    if(pack&&action.type==='cell'&&bounded(action.index,0,7)){
      const count=state.cells;
      if(action.index===count)return {state:{...state,cells:count+1}};
      if(action.index===count-1)return {state:{...state,cells:count-1}};
      return {message:copy.ordered};
    }
    if(action.type==='wire'&&['red','black'].includes(action.lead)&&ports.includes(action.port)){
      return {state:{...state,[action.lead]:action.port}};
    }
    if(action.type==='reset')return {state:{...state,red:'out',black:'out'}};
    return {message:copy.invalid};
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const input=Object.fromEntries(keys.map(key=>[key,state[key]/definition.fields[key].scale]));
    if(pack)input.cells=state.cells;
    const calculated=evaluate(id,input);
    const terminalVoltage=calculated.current*input[loadKey];
    const outputs=pack?{...input,...calculated,terminalVoltage,power:calculated.current*terminalVoltage}:
      {...input,...calculated,terminalVoltage};
    return Object.fromEntries(definition.columns.map(({key})=>[key,rounded(outputs[key])]));
  }
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),list={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    const button=(action,label,extra='')=>`<button type="button" data-power-action="${action}" ${extra}>${t(label)}</button>`;
    host.innerHTML=`<div class="practice-power-board">
      <div data-power-board-stage><svg viewBox="0 0 420 218" role="img" aria-label="${t(definition.name)}">
        <rect width="420" height="218" rx="12" fill="#153648"/>
        ${pack?Array.from({length:8},(_,index)=>`<g data-power-cell-art="${index}"><rect x="${50+index*43}" y="38" width="29" height="55" rx="5" fill="#f6bd76"/>
          <path d="M${61+index*43} 39v-5h7v5" stroke="#f1f8ee" fill="none" stroke-width="3"/>
          <text x="${64+index*43}" y="76" fill="#183142" text-anchor="middle">${index+1}</text></g>`).join(''):
          '<g data-power-source-art><rect x="154" y="30" width="112" height="63" rx="7" fill="#f3bd78"/><path d="M168 59h21m-10-10v20m53-10h20" stroke="#284653" stroke-width="4"/></g>'}
        <path data-power-harness-art fill="none" stroke="#a3e6e2" stroke-width="3"/>
        <circle cx="93" cy="132" r="9" fill="#f6bd76"/><circle cx="327" cy="132" r="9" fill="#9dd5ff"/>
        <text x="93" y="116" fill="#fff" text-anchor="middle">+</text><text x="327" y="116" fill="#fff" text-anchor="middle">−</text>
        <rect data-power-load-art x="170" y="169" width="80" height="28" rx="6" fill="#a6e0d4"/>
        <path data-power-wire-art="red" fill="none" stroke="#fa837d" stroke-width="4"/>
        <path data-power-wire-art="black" fill="none" stroke="#80c0ee" stroke-width="4"/>
      </svg></div>
      ${pack?`<div class="practice-power-cells" aria-label="${t(['Giá lắp pin','Cell rack'])}">${Array.from({length:8},(_,index)=>
        `<button type="button" data-power-cell="${index}" aria-label="${t(['Pin','Cell'])} ${index+1}">${index+1}</button>`).join('')}</div>`:''}
      <div class="practice-power-controls">
        ${pack?Object.entries(harnessLabels).map(([key,label])=>button('harness',label,`data-power-harness="${key}"`)).join(''):
          button('source',['Lắp nguồn','Fit source'])}
        ${button('load',['Gắn tải','Fit load'])}
        ${keys.map(key=>{const field=definition.fields[key];return `<label>${t(field.label)}<input type="number" min="${field.min/field.scale}"
          max="${field.max/field.scale}" step="${1/field.scale}" data-power-field="${key}"></label>`;}).join('')}
        ${[['red',['Dây đỏ','Red lead']],['black',['Dây xanh','Blue lead']]].map(([name,label])=>
          `<label>${t(label)}<select data-power-wire="${name}"><option value="out">${t(['Chưa cắm','Unplugged'])}</option>
          <option value="P">+</option><option value="N">−</option></select></label>`).join('')}
        ${button('switch',['Đóng công tắc','Close switch'])}
        ${button('read',['Đọc bộ đo','Read meters'],'class="practice-primary"')}
        ${button('reset',['Rút cả hai dây','Unplug both leads'])}
      </div>
      <output data-power-board-status role="status"></output>
    </div>`;
    const one=selector=>host.querySelector(selector);
    const numeric=[...host.querySelectorAll('[data-power-field]')];
    const cells=[...host.querySelectorAll('[data-power-cell]')];
    const wires=[...host.querySelectorAll('[data-power-wire]')];
    const load=one('[data-power-action=load]'),switchButton=one('[data-power-action=switch]'),status=one('[data-power-board-status]');
    function paint(state){
      if(pack){
        cells.forEach((control,index)=>{
          control.setAttribute('aria-pressed',String(index<state.cells));
          control.disabled=state.powered;
          one(`[data-power-cell-art="${index}"]`).style.opacity=index<state.cells?'1':'.22';
        });
        for(const name of Object.keys(harnessLabels)){
          const control=one(`[data-power-harness=${name}]`);
          control.setAttribute('aria-pressed',String(state.harness===name));
          control.disabled=state.powered;
        }
        const last=64+Math.max(0,state.cells-1)*43;
        const line=state.harness==='none'||!state.cells?'':state.harness==='parallel'?
          `M50 24 H${last+13} M50 100 H${last+13} M93 132 L50 24 M327 132 L${last+13} 100 `+
          Array.from({length:state.cells},(_,i)=>{
            const position=64+i*43;
            return `M${position} 24 V34 M${position} 93 V100`;
          }).join(' '):
          Array.from({length:Math.max(0,state.cells-1)},(_,i)=>`M${64+i*43} 34 L${107+i*43} 93`).join(' ')+
          ` M64 93 L327 132 M${last} 34 L93 132`;
        one('[data-power-harness-art]').setAttribute('d',line);
      }else{
        const source=one('[data-power-action=source]');
        source.setAttribute('aria-pressed',String(state.source));
        source.disabled=state.powered;
        one('[data-power-source-art]').style.opacity=state.source?'1':'.22';
      }
      load.setAttribute('aria-pressed',String(state.loadMounted));
      load.disabled=state.powered;
      one('[data-power-load-art]').style.opacity=state.loadMounted?'1':'.22';
      for(const input of numeric){
        const key=input.dataset.powerField;
        input.disabled=state.powered&&key!==loadKey&&key!=='voltage';
        if(input.ownerDocument.activeElement!==input)input.value=state[key]/definition.fields[key].scale;
      }
      for(const lead of wires){
        const key=lead.dataset.powerWire, destination=state[key];
        lead.value=destination;
        lead.disabled=state.powered;
        const x=key==='red'?177:244, end=destination==='P'?93:327;
        one(`[data-power-wire-art=${key}]`).setAttribute('d',destination==='out'?'':`M${x} 176 Q${x} 144 ${end} 132`);
      }
      switchButton.textContent=t(state.powered?['Mở công tắc','Open switch']:['Đóng công tắc','Close switch']);
      switchButton.setAttribute('aria-pressed',String(state.powered));
      one('[data-power-action=reset]').disabled=state.powered;
      const row=measure(state);
      status.textContent=row?`${fmt.format(row.current)} A · ${fmt.format(row.terminalVoltage)} V · ${fmt.format(row.power)} W`:
        t(state.powered?['Mạch đã kín. Đọc bộ đo.','The circuit is closed. Read the meters.']:copy[problem(state)??'ready']);
    }
    host.addEventListener('click',event=>{
      const control=event.target.closest('button');if(!control)return;
      if(control.hasAttribute('data-power-cell'))dispatch({type:'cell',index:Number(control.dataset.powerCell)});
      else if(control.dataset.powerAction)dispatch({type:control.dataset.powerAction,value:control.dataset.powerHarness});
    },list);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.powerField,lead=input.dataset.powerWire;
      if(key){
        const {scale}=definition.fields[key];
        dispatch({type:'field',key,value:Math.round(input.valueAsNumber*scale)});
        input.value=getState()[key]/scale;
      }else if(lead){
        dispatch({type:'wire',lead,port:input.value});
        input.value=getState()[lead];
      }
    },list);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:definition.name,task:definition.task,columns:definition.columns,
    prompt:pack?['Lắp pin lên giá, gắn tấm ghép rồi nối hai dây của tải. Đóng công tắc và đọc bộ đo.',
      'Install cells, select a link plate, then connect the two load leads. Close the switch and read the meters.']:
      ['Lắp nguồn và biến trở. Nối tải đúng cực rồi thử các vị trí của con trượt.',
        'Install the source and rheostat. Connect the load with correct polarity and try different slider positions.'],
    limitations:pack?['Mọi pin giống nhau và giữ E, r cố định trong một lượt đo. Mô hình không xét nung nóng hay sự cạn pin.',
      'All cells are identical and keep the same EMF and internal resistance within a trial. Heating and discharge over time are omitted.']:
      ['Nguồn một chiều có E và r không đổi trong một lượt đo. Dây nối và công tắc lý tưởng.',
        'The DC source maintains constant EMF and internal resistance in each trial. Leads and the switch are ideal.'],
    initial,validate,apply,measure,mount,
    validateReading(state,row){
      const reading=measure(state);
      return Boolean(reading&&plain(row)&&Object.keys(row).length===definition.columns.length&&
        definition.columns.every(({key})=>row[key]===reading[key]));
    }};
}

export const battery_seriesPractice=buildPowerBoard('battery_series');
export const battery_parallelPractice=buildPowerBoard('battery_parallel');
export const max_powerPractice=buildPowerBoard('max_power');
