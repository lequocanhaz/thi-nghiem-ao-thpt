import {evaluateDiscovery} from '../discovery-models.js?v=17';
import {gas} from '../physics.js?v=17';

const initialVolumeL = 4;
const minVolumeL = 1;
const maxVolumeL = 18;
const maxPackets = 60;
const temperatureStart = 300;
const heatRange = [-200,300];
const workRange = [-150,150];
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const allowedAmount = value => Number.isInteger(value) && value >= 10 && value <= 50 && value % 2 === 0;
const allowedPulse = value => Number.isInteger(value) && Math.abs(value) >= 10 && Math.abs(value) <= 100 && value % 10 === 0;
const numerically = (value, digits) => Number(value.toFixed(digits)) || 0;
const scale = volumeL => volumeL / maxVolumeL * 100;

const messages = {
  invalid: ['Thao tác không hợp lệ với bàn đo.', 'This action is invalid for the bench.'],
  wrongDrop: ['Đưa pít-tông vào xi lanh hoặc lắp nhiệt kế vào cổng đo.', 'Place the piston in the cylinder or insert the thermometer into its port.'],
  fit: ['Lắp pít-tông vào xi lanh trước.', 'Fit the piston in the cylinder first.'],
  charge: ['Nạp một mẫu khí vào xi lanh.', 'Charge the cylinder with a gas sample.'],
  jacket: ['Lắp áo nóng hoặc áo lạnh trước khi trao đổi nhiệt.', 'Fit the heating or cooling jacket before exchanging heat.'],
  detach: ['Tháo áo điều nhiệt để nén hoặc giãn khí đoạn nhiệt.', 'Remove the thermal jacket before compressing or expanding the gas adiabatically.'],
  latch: ['Khóa pít-tông để thể tích không đổi trong lúc trao đổi nhiệt.', 'Lock the piston to keep the volume constant during heat transfer.'],
  release: ['Mở chốt để pít-tông dịch chuyển.', 'Release the latch so the piston can move.'],
  thermometer: ['Lắp nhiệt kế vào buồng khí để đọc số đo.', 'Fit the thermometer in the gas chamber to take a reading.'],
  exchange: ['Truyền nhiệt hoặc dịch pít-tông trước khi đọc.', 'Transfer heat or move the piston before reading.'],
  sample: ['Đã đọc nhiệt độ và năng lượng. Ghi số đo vào sổ tay.', 'Temperature and energy have been read. Record the reading.'],
  ready: ['Có thể đọc nhiệt độ khí và các phần năng lượng đã trao đổi.', 'Read the gas temperature and exchanged energy.'],
  range: ['Đã đến giới hạn nhiệt lượng hoặc công của lượt khảo sát.', 'This trial has reached its allowed heat or work range.'],
  rail: ['Pít-tông sẽ vượt thang thể tích. Giảm mức công hoặc đổi trạng thái đầu.', 'The piston would leave the volume scale. Reduce the work step or change the starting state.'],
  absolute: ['Thao tác sẽ đưa nhiệt độ tới hoặc dưới 0 K. Giảm năng lượng lấy khỏi khí.', 'The action would bring the temperature to or below 0 K. Withdraw less energy from the gas.'],
  steps: ['Lượt này đã dùng hết số nhịp trao đổi. Nạp mẫu lại để khảo sát tiếp.', 'This trial has reached the transfer step limit. Recharge to continue.'],
};

function initial() {
  return {piston:false,amount:null,probe:false,jacket:null,latch:false,packets:[],sampled:false};
}

function conditionForReading(state) {
  if (!state.piston) return 'fit';
  if (state.amount === null) return 'charge';
  if (!state.probe) return 'thermometer';
  if (!state.packets.length) return 'exchange';
  return null;
}

function initialObservation(amountMol) {
  const {internal} = evaluateDiscovery('firstlaw',{heat:0,workOn:0,n:amountMol});
  return {amountMol,heatJ:0,workOnJ:0,temperatureK:temperatureStart,volumeL:initialVolumeL,deltaUJ:0,internalJ:internal};
}

function evolve(old, packet) {
  const {amountMol,heatJ:oldHeatJ,workOnJ:oldWorkJ} = old;
  const heatJ = oldHeatJ + (packet.kind === 'heat' ? packet.joules : 0);
  const workOnJ = oldWorkJ + (packet.kind === 'work' ? packet.joules : 0);
  const {temp:temperatureK,internal:internalJ,deltaU:deltaUJ} = evaluateDiscovery('firstlaw',{heat:heatJ,workOn:workOnJ,n:amountMol});
  if (temperatureK <= 0) return {error:'absolute'};
  if (heatJ < heatRange[0] || heatJ > heatRange[1] || workOnJ < workRange[0] || workOnJ > workRange[1]) {
    return {error:'range'};
  }
  // Each work packet is a reversible adiabatic step in gas with gamma = 5/3.
  // Each heat packet is a constant-volume step.
  const volumeL = packet.kind === 'work' ? old.volumeL * (old.temperatureK/temperatureK)**1.5 : old.volumeL;
  if (volumeL < minVolumeL || volumeL > maxVolumeL) return {error:'rail'};
  return {amountMol,heatJ,workOnJ,temperatureK,volumeL,deltaUJ,internalJ};
}

function replay(amount, packets) {
  let observation = initialObservation(amount/100);
  for (const packet of packets) {
    if (!plain(packet) || Object.keys(packet).length !== 2 ||
        !['heat','work'].includes(packet.kind) || !allowedPulse(packet.joules)) return null;
    observation = evolve(observation,packet);
    if (observation.error) return null;
  }
  return observation;
}

function validate(state) {
  if (!plain(state) || Object.keys(state).length !== 7 || typeof state.piston !== 'boolean' ||
      typeof state.probe !== 'boolean' || typeof state.latch !== 'boolean' || typeof state.sampled !== 'boolean') return false;
  if (![null,'hot','cold'].includes(state.jacket) || !Array.isArray(state.packets) || state.packets.length > maxPackets) return false;
  if (state.amount === null) {
    return !state.latch && state.jacket === null && state.packets.length === 0 && !state.sampled;
  }
  return state.piston && allowedAmount(state.amount) && replay(state.amount,state.packets) !== null &&
    (!state.sampled || conditionForReading(state) === null);
}

export function evaluateFirstLawPractice(state) {
  if (!validate(state) || state.amount === null) return null;
  const observation = replay(state.amount,state.packets);
  return {...observation,pressureKPa:gas(observation.amountMol,observation.temperatureK,observation.volumeL).p};
}

function apply(state, action) {
  const reject = key => ({message:messages[key]});
  if (!validate(state) || !plain(action)) return reject('invalid');
  const update = next => ({state:{...state,...next,sampled:false}});
  switch (action.type) {
    case 'piston':
      return state.piston ? {state:{...initial(),probe:state.probe}} : update({piston:true});
    case 'probe':
      return update({probe:!state.probe});
    case 'charge':
      if (!state.piston) return reject('fit');
      if (!allowedAmount(action.amount)) return reject('invalid');
      return update({amount:action.amount,packets:[],jacket:null,latch:false});
    case 'jacket':
      if (state.amount === null) return reject(state.piston ? 'charge' : 'fit');
      return [null,'hot','cold'].includes(action.mode) ? update({jacket:action.mode}) : reject('invalid');
    case 'latch':
      if (state.amount === null) return reject(state.piston ? 'charge' : 'fit');
      return update({latch:!state.latch});
    case 'heat':
    case 'work': {
      if (state.amount === null) return reject(state.piston ? 'charge' : 'fit');
      const heat = action.type === 'heat';
      if (heat && state.jacket === null) return reject('jacket');
      if (heat && !state.latch) return reject('latch');
      if (!heat && state.latch) return reject('release');
      if (!heat && state.jacket !== null) return reject('detach');
      if (!allowedPulse(action.joules) || (heat && action.joules < 0)) return reject('invalid');
      if (state.packets.length >= maxPackets) return reject('steps');
      const joules = heat && state.jacket === 'cold' ? -action.joules : action.joules;
      const packet = {kind:action.type,joules};
      const result = evolve(replay(state.amount,state.packets),packet);
      return result.error ? reject(result.error) : update({packets:[...state.packets,packet]});
    }
    case 'sample': {
      const problem = conditionForReading(state);
      return problem ? reject(problem) : {state:{...state,sampled:true},message:messages.sample};
    }
    case 'wrong-drop':
      return reject('wrongDrop');
    default:
      return reject('invalid');
  }
}

function measure(state) {
  if (!state?.sampled) return null;
  const observed = evaluateFirstLawPractice(state);
  if (!observed) return null;
  const {heatJ,workOnJ,deltaUJ,temperatureK,internalJ,amountMol,volumeL} = observed;
  return {heatJ,deltaUJ,workOnJ,temperatureK:numerically(temperatureK,1),internalJ:numerically(internalJ,2),
    volumeL:numerically(volumeL,2),amountMol};
}

const column = (key,vi,en,unit) => ({key,label:[vi,en],unit});
const columns = [
  column('heatJ','Nhiệt lượng khí nhận Q','Heat to the gas Q','J'),
  column('deltaUJ','Độ biến thiên nội năng ΔU','Internal energy change ΔU','J'),
  column('workOnJ','Công khí nhận A','Work on the gas A','J'),
  column('temperatureK','Nhiệt độ tuyệt đối T','Absolute temperature T','K'),
  column('internalJ','Nội năng U','Internal energy U','J'),
  column('volumeL','Thể tích V','Volume V','L'),
  column('amountMol','Lượng khí n','Amount of gas n','mol'),
];

function mount(host,{getState,dispatch,t}) {
  const {ownerDocument:doc} = host;
  const view = doc.defaultView;
  const controller = new view.AbortController();
  const options = {signal:controller.signal};
  const format = digits => new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const one = format(1), two = format(2);
  const button = (action,label,value='') => '<button type="button" data-first-law-action="'+action+'" data-value="'+value+'">'+t(label)+'</button>';
  const select = (key,label,choices,render=String) => '<label>'+t(label)+'<select data-first-law-setting="'+key+'">'+
    choices.map(value=>'<option value="'+value+'">'+render(value)+'</option>').join('')+'</select></label>';
  const readout = (key,label,unit) => '<div><dt>'+t(label)+'</dt><dd><span data-first-law-value="'+key+'">—</span> '+unit+'</dd></div>';
  const ticks = [0,3,6,9,12,15,18].map(value=>'<span>'+value+'</span>').join('');
  host.innerHTML = '<div class="first-law-bench"><div class="first-law-stage">'+
    '<dl class="first-law-readouts">'+readout('temperatureK',['Nhiệt kế','Thermometer'],'K')+
      readout('volumeL',['Thể tích','Volume'],'L')+readout('pressureKPa',['Áp suất','Pressure'],'kPa')+'</dl>'+
    '<div class="first-law-hardware"><div class="first-law-rail">'+
      '<div class="first-law-cylinder"><div class="first-law-gas"></div><div class="first-law-plate"></div></div>'+
      '<button type="button" class="first-law-handle" data-first-law-handle aria-label="'+t(['Kéo tay pít-tông. Dùng mũi tên trái để nén, phải để giãn.','Drag the piston handle. Use the left arrow to compress or the right arrow to expand.'])+'">↔</button>'+
      '<div class="first-law-ruler" aria-hidden="true">'+ticks+'</div></div>'+
      '<div class="first-law-jacket" data-first-law-jacket></div></div>'+
    '<dl class="first-law-readouts first-law-ledger">'+readout('heatJ',['Nhiệt lượng Q','Heat Q'],'J')+
      readout('workOnJ',['Công khí nhận A','Work input A'],'J')+readout('deltaUJ',['Độ biến thiên ΔU','Change ΔU'],'J')+'</dl></div>'+
    '<div class="first-law-row">'+button('piston',['Lắp pít-tông','Fit piston'])+button('probe',['Lắp nhiệt kế','Fit thermometer'])+
      button('latch',['Khóa pít-tông','Lock piston'])+'</div>'+
    '<div class="first-law-row">'+select('charge',['Lượng khí (mol)','Gas amount (mol)'],Array.from({length:21},(_,i)=>10+i*2),value=>two.format(value/100))+
      button('charge',['Nạp mẫu khí','Charge gas sample'])+'</div>'+
    '<div class="first-law-row">'+button('jacket',['Gắn áo nóng','Fit hot jacket'],'hot')+
      button('jacket',['Gắn áo lạnh','Fit cold jacket'],'cold')+button('jacket',['Tháo áo','Remove jacket'])+'</div>'+
    '<div class="first-law-row">'+select('pulse',['Năng lượng một nhịp (J)','Energy per step (J)'],[10,20,30,40,50,60,70,80,90,100])+
      button('heat',['Truyền nhiệt','Transfer heat'])+button('compress',['Nén khí','Compress'])+button('expand',['Giãn khí','Expand'])+'</div>'+
    '<div><button type="button" class="practice-primary" data-first-law-action="sample">'+t(['Đọc năng lượng và nhiệt độ','Read energy and temperature'])+'</button></div>'+
    '<p class="first-law-feedback" role="status"></p></div>';

  const find = selector => host.querySelector(selector);
  const rail = find('.first-law-rail');
  const stage = find('.first-law-stage');
  const handle = find('[data-first-law-handle]');
  const jacket = find('[data-first-law-jacket]');
  const feedback = find('.first-law-feedback');
  const charge = find('[data-first-law-setting=charge]');
  const pulse = find('[data-first-law-setting=pulse]');
  const readouts = [...host.querySelectorAll('[data-first-law-value]')];
  charge.value = String(getState().amount ?? 20);
  pulse.value = '50';
  let drag = null;

  function paint(state) {
    const result = evaluateFirstLawPractice(state);
    const volume = result?.volumeL ?? initialVolumeL;
    rail.style.setProperty('--first-law-volume',scale(volume)+'%');
    stage.dataset.piston = String(state.piston);
    stage.dataset.charged = String(result !== null);
    stage.dataset.latch = String(state.latch);
    stage.dataset.jacket = state.jacket ?? 'none';
    jacket.textContent = state.jacket === 'hot' ? t(['Áo nóng','Hot jacket'])
      : state.jacket === 'cold' ? t(['Áo lạnh','Cold jacket']) : t(['Buồng cách nhiệt','Insulated chamber']);
    const formats = {temperatureK:one,volumeL:two,pressureKPa:one};
    for (const value of readouts) {
      const key = value.dataset.firstLawValue;
      const found = result?.[key];
      const visible = found !== undefined && (key !== 'temperatureK' || state.probe);
      value.textContent = visible ? formats[key]?.format(found) ?? String(found) : '—';
    }
    for (const [key, active, ready, removed] of [
      ['piston',state.piston,['Lắp pít-tông','Fit piston'],['Tháo pít-tông','Remove piston']],
      ['probe',state.probe,['Lắp nhiệt kế','Fit thermometer'],['Tháo nhiệt kế','Remove thermometer']],
      ['latch',state.latch,['Khóa pít-tông','Lock piston'],['Mở chốt','Release piston']],
    ]) {
      const item = find('[data-first-law-action="'+key+'"]');
      item.textContent = t(active ? removed : ready);
      item.setAttribute('aria-pressed',String(active));
    }
    for (const item of host.querySelectorAll('[data-first-law-action=jacket]')) {
      item.setAttribute('aria-pressed',String((item.dataset.value || null) === state.jacket));
    }
    const status = state.sampled ? 'sample' : conditionForReading(state) ?? 'ready';
    if (status !== feedback.dataset.firstLawState) {
      feedback.dataset.firstLawState = status;
      feedback.textContent = t(messages[status]);
    }
  }

  const transferWork = sign => dispatch({type:'work',joules:sign*Number(pulse.value)});
  const adjustByKey = event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    transferWork(event.key === 'ArrowLeft' ? 1 : -1);
  };

  host.addEventListener('click',event => {
    const item = event.target.closest('[data-first-law-action]');
    if (!item) return;
    const action = item.dataset.firstLawAction;
    if (action === 'charge') dispatch({type:action,amount:Number(charge.value)});
    else if (action === 'heat') dispatch({type:action,joules:Number(pulse.value)});
    else if (action === 'jacket') dispatch({type:action,mode:item.dataset.value || null});
    else if (action === 'compress') transferWork(1);
    else if (action === 'expand') transferWork(-1);
    else dispatch({type:action});
  },options);

  handle.addEventListener('keydown',adjustByKey,options);
  handle.addEventListener('pointerdown',event => {
    if (drag || event.button !== 0) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    drag = {pointer:event.pointerId,x:event.clientX};
    handle.setPointerCapture(event.pointerId);
  },options);
  handle.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.pointer) return;
    const delta = event.clientX-drag.x;
    if (Math.abs(delta)<8) return;
    const result = apply(getState(),{type:'work',joules:(delta<0 ? 1 : -1)*Number(pulse.value)});
    const preview = result.state ? evaluateFirstLawPractice(result.state) : null;
    if (preview) rail.style.setProperty('--first-law-volume',scale(preview.volumeL)+'%');
    else paint(getState());
  },options);
  function finish(event,commit) {
    if (!drag || (event && event.pointerId !== drag.pointer)) return;
    const before = drag;
    drag = null;
    if (commit) {
      const delta = event.clientX-before.x;
      if (Math.abs(delta)>=8) transferWork(delta<0 ? 1 : -1);
    }
    paint(getState());
  }
  handle.addEventListener('pointerup',event=>finish(event,true),options);
  handle.addEventListener('pointercancel',event=>finish(event,false),options);
  handle.addEventListener('lostpointercapture',event=>finish(event,false),options);
  view.addEventListener('blur',()=>finish(null,false),options);

  paint(getState());
  return {paint,getCharge:()=>Number(charge.value),getPulse:()=>Number(pulse.value),
    destroy() { finish(null,false); controller.abort(); }};
}

export const practice = {
  id:'firstlaw',
  name:['Nguyên lí I nhiệt động lực học','First law of thermodynamics'],
  prompt:['Lắp pít-tông và nhiệt kế, nạp khí ở 300 K. Khóa pít-tông để truyền nhiệt hoặc tháo áo và mở chốt để nén, giãn khí.',
    'Fit the piston and thermometer and charge the gas at 300 K. Lock the piston to transfer heat, or remove the jacket and release the latch to compress or expand the gas.'],
  task:['Ghi hai lượt có cùng Q + A nhưng cách trao đổi khác nhau. So sánh ΔU và nhiệt độ, rồi thử làm nguội hoặc cho khí sinh công.',
    'Record two trials with equal Q + A and different transfers. Compare ΔU and temperature, then try cooling the gas or letting it do work.'],
  limitations:['Khí lí tưởng đơn nguyên tử. Mỗi nhịp nhiệt giữ thể tích, mỗi nhịp công là đoạn nhiệt thuận nghịch với γ = 5/3. Q dương khi khí nhận nhiệt, A dương khi khí nhận công. Thước thể tích đọc tới 0,01 L, nhiệt kế tới 0,1 K.',
    'Ideal monatomic gas. Each heat step has fixed volume and each work step is reversible adiabatic with γ = 5/3. Q is positive for heat input and A for work on the gas. Volume resolves to 0.01 L and temperature to 0.1 K.'],
  columns,initial,apply,validate,measure,mount,
  validateReading(state,values) {
    const expected = measure(state);
    return expected !== null && plain(values) && Object.keys(values).length === columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && expected[key] === values[key]);
  },
};
