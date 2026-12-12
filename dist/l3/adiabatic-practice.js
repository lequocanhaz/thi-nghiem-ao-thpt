import {RGAS} from '../physics.js?v=17';

const n=.1, gamma=1.4, volume0L=3;
const fixtures=['piston','charged','sealed','jacket','probe','handled','sampled'];
const tempAllowed=value=>Number.isInteger(value)&&value>=200&&value<=600&&value%5===0;
const ratioAllowed=value=>Number.isInteger(value)&&value>=10&&value<=40;
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const round=(value,digits)=>Number(value.toFixed(digits));
const copy={
  invalid:['Thao tác vượt giới hạn dụng cụ.','That action exceeds the instrument range.'],
  piston:['Lắp pít-tông vào xi lanh.','Fit the piston in the cylinder.'],
  charge:['Nạp khí qua van đang mở.','Charge the gas through the open valve.'],
  seal:['Khóa van để giữ lượng khí cố định.','Close the valve to trap the gas.'],
  jacket:['Lắp áo cách nhiệt để nén đoạn nhiệt.','Fit the insulating jacket for adiabatic compression.'],
  probe:['Đặt cảm biến nhiệt độ và áp suất vào cổng đo.','Place the temperature and pressure sensor in its port.'],
  first:['Dịch pít-tông để đặt thể tích cuối.','Move the piston to set the final volume.'],
  reading:['Đọc nhiệt kế và áp kế để chốt số đo.','Read the thermometer and pressure gauge to hold the measurement.'],
  ready:['Đã chốt số đo. So sánh nhiệt độ với công nén ghi trong sổ tay.','The readings are held. Compare the temperature with the compression work in the notebook.'],
  reset:['Đặt lại lượt nén trước khi tháo dụng cụ hoặc thay khí ban đầu.','Reset the trial before removing equipment or changing the initial gas.'],
  placement:['Đưa chi tiết vào đúng giá hoặc cổng trên xi lanh.','Move the part into its mount or port on the cylinder.'],
};

const initial=()=>({
  initialK:300,ratioTenths:10,piston:false,charged:false,sealed:false,jacket:false,probe:false,handled:false,sampled:false
});
function ready(state) {
  if(!state.piston)return 'piston';
  if(!state.charged)return 'charge';
  if(!state.sealed)return 'seal';
  if(!state.jacket)return 'jacket';
  return null;
}
function validate(state) {
  return plain(state)&&Object.keys(state).length===fixtures.length+2
    && tempAllowed(state.initialK)&&ratioAllowed(state.ratioTenths)
    && fixtures.every(key=>Object.hasOwn(state,key)&&typeof state[key]==='boolean')
    && (state.piston||!state.charged&&!state.jacket)
    && (!state.sealed||state.charged)
    && (state.handled?!ready(state):state.ratioTenths===10)
    && (!state.sampled||state.handled&&state.probe);
}

export function observeAdiabatic(state) {
  const ratio=state.ratioTenths/10;
  const finalK=state.initialK*ratio**(gamma-1);
  const pressureRatio=ratio**gamma;
  const initialPressureKPa=n*RGAS*state.initialK/volume0L;
  const workOnJ=n*RGAS/(gamma-1)*(finalK-state.initialK);
  return {ratio,finalK,pressureRatio,initialPressureKPa,pressureKPa:initialPressureKPa*pressureRatio,
    finalVolumeL:volume0L/ratio,workOnJ};
}

function apply(state,action) {
  const reject=key=>({message:copy[key]});
  if(!validate(state)||!plain(action))return reject('invalid');
  const set=patch=>({state:{...state,...patch,sampled:false}});
  switch(action.type) {
    case 'piston':
      if(state.handled)return reject('reset');
      return set(state.piston?{piston:false,charged:false,sealed:false,jacket:false}:{piston:true});
    case 'temperature':
      if(!tempAllowed(action.value))return reject('invalid');
      if(state.charged)return reject('reset');
      return set({initialK:action.value});
    case 'charge':
      if(!state.piston)return reject('piston');
      if(state.handled||state.sealed)return reject('reset');
      return set({charged:true});
    case 'seal':
      if(!state.piston)return reject('piston');
      if(!state.charged)return reject('charge');
      if(state.handled)return reject('reset');
      return set({sealed:!state.sealed});
    case 'jacket':
      if(!state.piston)return reject('piston');
      if(state.handled)return reject('reset');
      return set({jacket:!state.jacket});
    case 'probe':
      return set({probe:!state.probe});
    case 'ratio': {
      if(!ratioAllowed(action.value))return reject('invalid');
      const gate=ready(state);
      if(gate)return reject(gate);
      return set({ratioTenths:action.value,handled:true});
    }
    case 'sample': {
      const gate=ready(state);
      if(gate)return reject(gate);
      if(!state.handled)return reject('first');
      return state.probe?{state:{...state,sampled:true},message:copy.ready}:reject('probe');
    }
    case 'reset':
      return set({charged:false,sealed:false,handled:false,ratioTenths:10});
    case 'placement':
      return reject('placement');
    default:
      return reject('invalid');
  }
}

function measure(state) {
  if(!validate(state)||!state.sampled)return null;
  const raw=observeAdiabatic(state);
  return {ratio:raw.ratio,finalK:round(raw.finalK,1),initialK:state.initialK,
    finalVolumeL:round(raw.finalVolumeL,3),pressureRatio:round(raw.pressureRatio,4),
    pressureKPa:round(raw.pressureKPa,2),workOnJ:round(raw.workOnJ,2),heatJ:0};
}

const column=(key,label,unit='')=>({key,label,unit});
const columns=[
  column('ratio',['Tỉ số V₀/V','Volume ratio V₀/V']),
  column('finalK',['Nhiệt độ sau nén','Final temperature'],'K'),
  column('initialK',['Nhiệt độ ban đầu','Initial temperature'],'K'),
  column('finalVolumeL',['Thể tích cuối','Final volume'],'L'),
  column('pressureRatio',['Tỉ số p/p₀','Pressure ratio p/p₀']),
  column('pressureKPa',['Áp suất tuyệt đối cuối','Final absolute pressure'],'kPa'),
  column('workOnJ',['Công khí nhận','Work on the gas'],'J'),
  column('heatJ',['Nhiệt khí nhận','Heat input'],'J')
];
const actions={
  piston:['Lắp hoặc tháo pít-tông','Fit or remove the piston'],
  charge:['Nạp khí','Charge cylinder'],
  seal:['Khóa hoặc mở van','Close or open valve'],
  jacket:['Gắn hoặc tháo áo cách nhiệt','Fit or remove insulation'],
  probe:['Lắp hoặc tháo cảm biến','Fit or remove sensors'],
  sample:['Đọc số đo','Read instruments'],
  reset:['Đặt lại lượt nén','Reset compression']
};

function mount(host,{getState,dispatch,t}) {
  const controller=new AbortController();
  const listen={signal:controller.signal};
  const button=key=>'<button type="button" data-adiabatic-action="'+key+'">'+t(actions[key])+'</button>';
  host.innerHTML='<div class="adiabatic-bench"><div data-adiabatic-stage class="adiabatic-stage" aria-hidden="true">'+
    '<div class="adiabatic-cylinder"><div class="adiabatic-gas"></div><div class="adiabatic-piston"></div></div><span class="adiabatic-jacket"></span></div>'+
    '<div class="adiabatic-keys">'+Object.keys(actions).map(button).join('')+'</div>'+
    '<div class="adiabatic-inputs"><label>'+t(['Nhiệt độ ban đầu (K)','Starting temperature (K)'])+
    '<input data-adiabatic-temperature type="number" min="200" max="600" step="5" inputmode="numeric"></label>'+
    '<label>'+t(['Tỉ số thể tích V₀/V','Volume ratio V₀/V'])+
    '<input data-adiabatic-ratio type="range" min="10" max="40" step="1"><output data-adiabatic-display="ratio"></output></label></div>'+
    '<dl class="adiabatic-readouts"><div><dt>T</dt><dd data-adiabatic-display="temperature">—</dd></div>'+
    '<div><dt>p</dt><dd data-adiabatic-display="pressure">—</dd></div><div><dt>V</dt><dd data-adiabatic-display="volume">—</dd></div></dl>'+
    '<p data-adiabatic-guide role="status"></p></div>';
  const find=selector=>host.querySelector(selector);
  const stage=find('[data-adiabatic-stage]'),ratio=find('[data-adiabatic-ratio]');
  const temperature=find('[data-adiabatic-temperature]');
  const status=find('[data-adiabatic-guide]');
  const buttons=[...host.querySelectorAll('[data-adiabatic-action]')];
  const fmt=(n,digits)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  }).format(n);
  function paint(state) {
    const value=observeAdiabatic(state);
    ratio.value=state.ratioTenths;
    ratio.setAttribute('aria-valuetext',fmt(value.ratio,1));
    temperature.value=state.initialK;
    stage.style.setProperty('--gas-volume',100/value.ratio+'%');
    stage.dataset.charged=String(state.charged);
    stage.dataset.piston=String(state.piston);
    stage.dataset.insulated=String(state.jacket);
    find('[data-adiabatic-display=ratio]').value=fmt(value.ratio,1);
    for(const [key,number,digits,unit] of [
      ['temperature',value.finalK,1,'K'],['pressure',value.pressureKPa,2,'kPa'],['volume',value.finalVolumeL,3,'L']
    ])find('[data-adiabatic-display='+key+']').textContent=state.probe&&state.charged?fmt(number,digits)+' '+unit:'—';
    for(const button of buttons){
      const type=button.dataset.adiabaticAction;
      const field=type==='seal'?'sealed':type==='charge'?'charged':type;
      if(Object.hasOwn(state,field))button.setAttribute('aria-pressed',String(state[field]));
    }
    status.textContent=t(copy[ready(state)??(!state.handled?'first':!state.probe?'probe':state.sampled?'ready':'reading')]);
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('[data-adiabatic-action]');
    if(button)dispatch({type:button.dataset.adiabaticAction});
  },listen);
  host.addEventListener('change',event=>{
    const input=event.target;
    const type=input===ratio?'ratio':input===temperature?'temperature':null;
    if(type&&!dispatch({type,value:Number(input.value)}))paint(getState());
  },listen);
  paint(getState());
  return {paint,destroy:()=>controller.abort()};
}

export const practice={
  id:'adiabatic',name:['Nén khí đoạn nhiệt thuận nghịch','Reversible adiabatic compression'],
  prompt:['Lắp pít-tông, nạp khí, khóa van và bọc áo cách nhiệt. Dịch pít-tông rồi đọc các cảm biến.',
    'Fit the piston, charge the cylinder, seal it and fit insulation. Move the piston and read the sensors.'],
  task:['Giữ cùng nhiệt độ ban đầu, nén đến nhiều thể tích và kiểm tra TV⁰·⁴. So sánh công khí nhận với nhiệt lượng bằng 0.',
    'Keep the initial temperature fixed, compress to several volumes and check TV⁰·⁴. Compare work on the gas with the zero heat input.'],
  limitations:['Khí lí tưởng hai nguyên tử, 0,10 mol tại 3,000 L ban đầu. Coi quá trình thuận nghịch và γ = 1,4 không đổi. Nhiệt kế chia 0,1 K, áp kế chia 0,01 kPa, thước chia 0,001 L.',
    'The ideal diatomic gas is 0.10 mol at an initial 3.000 L. Assume reversible compression and constant γ = 1.4. The thermometer reads to 0.1 K, the pressure gauge to 0.01 kPa and volume to 0.001 L.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,reading){
    const expected=measure(state);
    return !!expected&&plain(reading)&&Object.keys(reading).length===columns.length&&columns.every(({key})=>reading[key]===expected[key]);
  }
};
