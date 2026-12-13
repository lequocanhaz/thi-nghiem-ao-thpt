const fixtures=['evaporator','condenser'];
const ports=['cold','hot'];
const phases=['idle','running','finished','sampled'];
const fields={
  coldK:{min:250,max:290,step:2,label:['Nhiệt độ ngăn lạnh (K)','Cold compartment temperature (K)']},
  hotK:{min:300,max:330,step:2,label:['Nhiệt độ môi trường (K)','Warm-side temperature (K)']},
  performance:{min:20,max:100,step:5,label:['COP / COP Carnot (%)','COP / Carnot COP (%)']},
  targetJ:{min:100,max:1000,step:50,label:['Nhiệt cần lấy khỏi ngăn lạnh (J)','Target heat removal (J)']}
};
const copy={
  mount:['Lắp bộ đo năng lượng vào máy nén.','Mount the energy meter on the compressor.'],
  connect:['Nối cả dàn bay hơi và dàn ngưng tụ.','Connect both the evaporator and condenser.'],
  cross:['Nối dàn bay hơi vào ngăn lạnh và dàn ngưng tụ vào phía nóng.','Connect the evaporator to the cold compartment and the condenser to the warm side.'],
  occupied:['Cổng này đã có một dây. Tháo dây trước khi đổi cổng.','This port is occupied. Disconnect its hose before swapping ports.'],
  misplaced:['Đưa đầu dây vào một trong hai cổng của bể.','Move the hose end onto one of the reservoir ports.'],
  start:['Có thể chạy máy nén để lấy nhiệt khỏi ngăn lạnh.','Start the compressor to withdraw heat from the cold compartment.'],
  running:['Máy nén đang chạy. Chờ đến khi lấy đủ nhiệt đã đặt.','The compressor is running. Wait for the target amount of heat to be removed.'],
  read:['Đã lấy đủ nhiệt. Đọc các bộ đo trước khi ghi sổ.','The target heat has been removed. Read the instruments before recording.'],
  ready:['Đã chốt số đo. Có thể ghi vào sổ tay.','The readings are held. Record them in the notebook.'],
  reset:['Đặt lại lượt làm lạnh trước khi đổi nối dây hoặc thông số.','Reset the cooling trial before changing a connection or setting.'],
  invalid:['Thao tác hoặc giá trị ngoài thang dụng cụ.','The action or value is outside the instrument range.']
};
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const round=(value,digits)=>Number(value.toFixed(digits));
const initial=()=>({
  evaporator:null,condenser:null,meter:false,coldK:270,hotK:310,performance:50,targetJ:500,phase:'idle'
});
function validSetting(key,value){
  if(!Object.hasOwn(fields,key)||!Number.isInteger(value))return false;
  const {min,max,step}=fields[key];
  return value>=min&&value<=max&&(value-min)%step===0;
}
function gate(state){
  if(!state.meter)return 'mount';
  if(!state.evaporator||!state.condenser)return 'connect';
  if(state.evaporator!=='cold'||state.condenser!=='hot')return 'cross';
  return null;
}
function validate(state){
  return plain(state)&&Object.keys(state).length===8
    && Object.keys(fields).every(key=>validSetting(key,state[key]))
    && fixtures.every(part=>state[part]===null||ports.includes(state[part]))
    && (state.evaporator===null||state.evaporator!==state.condenser)
    && typeof state.meter==='boolean'&&phases.includes(state.phase)
    && (state.phase==='idle'||gate(state)===null);
}

export function observeRefrigerator(state){
  const carnot=state.coldK/(state.hotK-state.coldK);
  const cop=carnot*state.performance/100;
  const workJ=state.targetJ/cop;
  return {carnot,cop,workJ,rejectedJ:state.targetJ+workJ,timeS:state.targetJ/100};
}

function apply(state,action){
  const reject=key=>({message:copy[key]});
  if(!validate(state)||!plain(action))return reject('invalid');
  const set=(patch,key)=>({state:{...state,...patch},...(key?{message:copy[key]}:{})});
  const locked=state.phase!=='idle';
  switch(action.type){
    case 'fit':
      return locked?reject('reset'):set({meter:!state.meter});
    case 'connect': {
      if(locked)return reject('reset');
      const {part,port}=action;
      if(!fixtures.includes(part)||port!==null&&!ports.includes(port))return reject('invalid');
      const other=part==='evaporator'?'condenser':'evaporator';
      if(port!==null&&state[other]===port)return reject('occupied');
      return set({[part]:port});
    }
    case 'setting':
      if(locked)return reject('reset');
      if(!validSetting(action.key,action.value))return reject('invalid');
      return set({[action.key]:action.value});
    case 'placement':
      return locked?reject('reset'):reject('misplaced');
    case 'start': {
      if(locked)return reject('reset');
      const blocked=gate(state);
      return blocked?reject(blocked):set({phase:'running'},'running');
    }
    case 'finish':
      return state.phase==='running'?set({phase:'finished'},'read'):reject('start');
    case 'sample': {
      const blocked=gate(state);
      if(blocked)return reject(blocked);
      if(state.phase==='idle')return reject('start');
      if(state.phase==='running')return reject('running');
      return set({phase:'sampled'},'ready');
    }
    case 'reset':
      return set({phase:'idle'});
    default:
      return reject('invalid');
  }
}

const column=(key,label,unit='')=>({key,label,unit});
const columns=[
  column('performance',['COP / COP Carnot','COP / Carnot COP'],'%'),
  column('cop',['Hệ số làm lạnh','Cooling COP']),
  column('coldK',['Nhiệt độ ngăn lạnh','Cold compartment temperature'],'K'),
  column('hotK',['Nhiệt độ phía nóng','Warm-side temperature'],'K'),
  column('coldHeatJ',['Nhiệt lấy khỏi ngăn lạnh','Cooling heat'],'J'),
  column('workJ',['Công máy nén','Compressor work'],'J'),
  column('rejectedJ',['Nhiệt thải phía nóng','Warm-side rejected heat'],'J'),
  column('carnotCOP',['COP giới hạn Carnot','Carnot COP']),
  column('timeS',['Thời gian làm lạnh','Cooling interval'],'s')
];
function measure(state){
  if(!validate(state)||state.phase!=='sampled')return null;
  const {cop,carnot,workJ,rejectedJ,timeS}=observeRefrigerator(state);
  return {performance:state.performance,cop:round(cop,3),coldK:state.coldK,hotK:state.hotK,
    coldHeatJ:state.targetJ,workJ:round(workJ,2),rejectedJ:round(rejectedJ,2),carnotCOP:round(carnot,3),timeS};
}

const visualMsPerSimulatedSecond=250;
function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
  const controller=new AbortController(),listener={signal:controller.signal};
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const partLabels={
    evaporator:['Dây dàn bay hơi','Evaporator hose'],condenser:['Dây dàn ngưng tụ','Condenser hose']
  };
  const actions={
    fit:['Lắp hoặc tháo bộ đo','Fit or remove energy meter'],
    start:['Chạy máy nén','Run compressor'],
    sample:['Đọc bộ đo','Read instruments'],
    reset:['Đặt lại lượt','Reset trial']
  };
  host.innerHTML=`<div class="refrigerator-bench">
    <div data-refrigerator-stage class="refrigerator-schematic" aria-hidden="true">
      <div class="refrigerator-cold">${t(['Ngăn lạnh','Cold compartment'])}</div>
      <div class="refrigerator-pump">${t(['Máy nén','Compressor'])}</div>
      <div class="refrigerator-hot">${t(['Phía nóng','Warm side'])}</div>
    </div>
    <div class="refrigerator-controls">
      ${fixtures.map(part=>`<label>${t(partLabels[part])}<select data-refrigerator-hose="${part}">
        <option value="">${t(['Chưa nối','Disconnected'])}</option>
        <option value="cold">${t(['Cổng ngăn lạnh','Cold compartment port'])}</option>
        <option value="hot">${t(['Cổng phía nóng','Warm-side port'])}</option>
      </select></label>`).join('')}
    </div>
    <div class="refrigerator-controls">
      ${Object.entries(fields).map(([key,{min,max,step,label}])=>`<label>${t(label)}
      <input type="number" min="${min}" max="${max}" step="${step}" data-refrigerator-setting="${key}"></label>`).join('')}
    </div>
    <div class="refrigerator-actions">
      ${Object.entries(actions).map(([type,label])=>`<button type="button" data-refrigerator-action="${type}">${t(label)}</button>`).join('')}
    </div>
    <dl class="refrigerator-meters">
      <div><dt>Q<sub>l</sub></dt><dd data-refrigerator-display="cold">—</dd></div>
      <div><dt>W</dt><dd data-refrigerator-display="work">—</dd></div>
      <div><dt>Q<sub>h</sub></dt><dd data-refrigerator-display="hot">—</dd></div>
    </dl>
    <p data-refrigerator-guide role="status"></p>
  </div>`;
  const stage=host.querySelector('[data-refrigerator-stage]');
  const status=host.querySelector('[data-refrigerator-guide]');
  const meter=host.querySelector('[data-refrigerator-action=fit]');
  const settings=[...host.querySelectorAll('[data-refrigerator-setting]')];
  const hoses=[...host.querySelectorAll('[data-refrigerator-hose]')];
  const displays=[...host.querySelectorAll('[data-refrigerator-display]')];
  let timer;
  function paint(state){
    const {phase}=state;
    if(phase==='running'){
      timer??=labTime.setTimeout(()=>{
        timer=undefined;
        if(getState().phase==='running')dispatch({type:'finish'});
      },observeRefrigerator(state).timeS*visualMsPerSimulatedSecond);
    }else{
      labTime.clearTimeout(timer);
      timer=undefined;
    }
    for(const input of settings){
      input.value=state[input.dataset.refrigeratorSetting];
      input.disabled=phase!=='idle';
    }
    for(const select of hoses){
      select.value=state[select.dataset.refrigeratorHose]??'';
      select.disabled=phase!=='idle';
    }
    stage.dataset.evaporator=state.evaporator??'';
    stage.dataset.condenser=state.condenser??'';
    stage.dataset.phase=phase;
    meter.setAttribute('aria-pressed',String(state.meter));
    const values=observeRefrigerator(state);
    const canRead=phase==='finished'||phase==='sampled';
    displays.forEach((element,index)=>{
      const value=[state.targetJ,values.workJ,values.rejectedJ][index];
      element.textContent=canRead?number.format(round(value,2))+' J':'—';
    });
    const hint=phase==='idle'?(gate(state)??'start'):{running:'running',finished:'read',sampled:'ready'}[phase];
    status.textContent=t(copy[hint]);
  }
  host.addEventListener('click',event=>{
    const action=event.target.closest('[data-refrigerator-action]')?.dataset.refrigeratorAction;
    if(action)dispatch({type:action});
  },listener);
  host.addEventListener('change',event=>{
    const {refrigeratorSetting,refrigeratorHose}=event.target.dataset;
    if(refrigeratorSetting&&!dispatch({type:'setting',key:refrigeratorSetting,value:Number(event.target.value)}))paint(getState());
    if(refrigeratorHose&&!dispatch({type:'connect',part:refrigeratorHose,port:event.target.value||null}))paint(getState());
  },listener);
  paint(getState());
  return {paint,destroy(){labTime.clearTimeout(timer);controller.abort();}};
}

export const practice={
  id:'refrigerator',name:['Tủ lạnh: hệ số COP và công tiêu thụ','Refrigerator: cooling COP and energy use'],
  prompt:['Nối dàn bay hơi vào ngăn lạnh, dàn ngưng tụ vào phía nóng. Lắp bộ đo rồi chạy máy nén.',
    'Connect the evaporator to the cold compartment and the condenser to the warm side. Fit the energy meter and run the compressor.'],
  task:['Giữ nhiệt độ và nhiệt cần lấy cố định. Đo với hai mức COP/COP Carnot, tính Qₗ/W và kiểm tra Qₕ = Qₗ + W.',
    'Keep both temperatures and the target heat fixed. Compare two fractions of Carnot COP, calculate Qc/W and check Qh = Qc + W.'],
  limitations:['Hai nguồn giữ nhiệt độ cố định. Mô hình lấy nhiệt với tốc độ 100 J/s và dùng COP thực bằng tỉ phần COP Carnot. Công và nhiệt hiển thị đến 0,01 J. Thời gian chạy trên hình được rút ngắn.',
    'Both reservoirs have fixed temperatures. The model withdraws heat at 100 J/s and sets actual COP as a fraction of Carnot COP. Work and heat are displayed to 0.01 J. The visual run is time-compressed.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,reading){
    const expected=measure(state);
    return !!expected&&plain(reading)&&Object.keys(reading).length===columns.length&&columns.every(({key})=>reading[key]===expected[key]);
  }
};
