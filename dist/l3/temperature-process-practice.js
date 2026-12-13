import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {evaluateDiscovery} from '../discovery-models.js?v=17';

const configs = {
  phasechange: {
    fixtures:['vessel','sample','lid','heater'], coarseMs:5000,
    fields:{
      initialC:{min:-30,max:-5,step:1,scale:1,label:['Nhiệt độ đầu của nước đá','Initial ice temperature'],unit:'°C'},
      massG:{min:20,max:100,step:10,scale:1000,label:['Khối lượng nước đá','Ice mass'],unit:'kg'},
      powerW:{min:50,max:500,step:25,scale:1,label:['Công suất gia nhiệt','Heating power'],unit:'W'},
    },
    settings:{initialC:-10,massG:50,powerW:200},
    start:['Đóng mạch bộ gia nhiệt','Connect the heater'],
    mountNotice:['Lắp cốc, nước đá, nắp và bộ gia nhiệt trước.','Fit the vessel, ice, lid and heater first.'],
  },
  newton_cooling: {
    fixtures:['vessel','sample','lid','ambientBath'], coarseMs:1000,
    fields:{
      initialC:{min:40,max:100,step:2,scale:1,label:['Nhiệt độ mẫu ban đầu','Initial sample temperature'],unit:'°C'},
      roomC:{min:10,max:35,step:1,scale:1,label:['Nhiệt độ bể làm nguội','Cooling bath temperature'],unit:'°C'},
      rateHundredths:{min:2,max:50,step:2,scale:100,label:['Hệ số nguội','Cooling coefficient'],unit:'s⁻¹'},
    },
    settings:{initialC:80,roomC:25,rateHundredths:10},
    start:['Chuyển cốc vào bể làm nguội','Move the vessel to the cooling bath'],
    mountNotice:['Lắp cốc, mẫu nóng, nắp và bể làm nguội trước.','Fit the vessel, warm sample, lid and cooling bath first.'],
  },
};
const names = {
  vessel:['Cốc thí nghiệm','Experiment vessel'],
  lid:['Nắp có lỗ đặt đầu dò','Lid with probe port'],
  heater:['Điện trở gia nhiệt','Heating element'],
  ambientBath:['Bể làm nguội','Cooling bath'],
  probe:['Đầu dò nhiệt kế','Thermometer probe'],
};
const guides = {
  invalid:['Thao tác không hợp lệ với dụng cụ.','The action is outside the instrument limits.'],
  slot:['Đặt dụng cụ vào đúng vị trí có tên tương ứng.','Fit the equipment into its labeled slot.'],
  vessel:['Lắp cốc trước khi đặt mẫu hoặc dụng cụ tiếp xúc.','Fit the vessel before inserting the sample or a contact instrument.'],
  sample:['Đặt mẫu vào cốc trước khi đậy nắp hoặc luồn đầu dò.','Load the sample before closing the lid or inserting a probe.'],
  lid:['Lắp nắp rồi luồn đầu dò qua lỗ dẫn.','Fit the lid before inserting the probe through its port.'],
  reset:['Đưa mẫu về ban đầu trước khi tháo dụng cụ hoặc đổi thông số.','Reset the sample before removing equipment or changing settings.'],
  prepared:['Đã thiết lập mốc 0 s. Chạy đồng hồ hoặc tiến từng bước.','The zero-time state is prepared. Run the clock or advance it in steps.'],
  elapsed:['Đồng hồ đang chạy. Lấy mẫu để giữ số đọc.','The clock is running. Take a sample to hold a reading.'],
  paused:['Có thể lấy mẫu hoặc tiến tiếp.','Take a reading or continue advancing.'],
  done:['Đã tới mốc cuối. Có thể lấy mẫu hoặc đưa mẫu về ban đầu.','The clock has reached its end. Take a reading or reset the sample.'],
  noProbe:['Đầu dò còn ngoài cốc. Luồn đầu dò vào giữa mẫu để đo.','The probe is outside the vessel. Insert it into the center of the sample.'],
  wall:['Đầu dò đang chạm thành cốc. Dịch đầu dò vào giữa mẫu.','The probe touches the vessel wall. Move it into the center of the sample.'],
  measured:['Đã giữ số đọc tại thời điểm này. Có thể ghi số đo.','The reading is held at this time. It can be recorded in the notebook.'],
};
const phases = ['setup','paused','running','done'];
const positions = ['out','sample','wall'];
const plain = value => !!value && Object.getPrototypeOf(value) === Object.prototype;
const inRange = (value,field) => Number.isInteger(value) && value >= field.min && value <= field.max && (value-field.min)%field.step === 0;
const complete = (id,state) => configs[id].fixtures.every(key=>state.fitted[key]);
const isIce = id => id === 'phasechange';
const zero = {timeMs:0,phase:'setup',sampled:false};

function initial(id) {
  const config = configs[id];
  return {...config.settings,fitted:Object.fromEntries(config.fixtures.map(key=>[key,false])),probe:'out',...zero};
}

function duration(id,state) {
  if (!isIce(id)) return 500 / state.rateHundredths;
  return evaluateDiscovery(id,{mass:state.massG/1000,power:state.powerW,initial:state.initialC,t:0}).duration;
}
const endMs = (id,state) => Math.ceil(duration(id,state)*1000);

export function observeTemperatureProcess(id,state) {
  const seconds = Math.min(state.timeMs/1000,duration(id,state));
  if (isIce(id)) return evaluateDiscovery(id,{mass:state.massG/1000,power:state.powerW,initial:state.initialC,t:seconds});
  return evaluateAtlas(id,{initial:state.initialC,room:state.roomC,rate:state.rateHundredths/100,t:seconds});
}

function validate(id,state) {
  const {fixtures,fields} = configs[id];
  return plain(state) && Object.keys(state).length === Object.keys(fields).length + 5
    && Object.entries(fields).every(([name,field])=>inRange(state[name],field))
    && plain(state.fitted) && Object.keys(state.fitted).length === fixtures.length
    && fixtures.every(key=>Object.hasOwn(state.fitted,key) && typeof state.fitted[key] === 'boolean')
    && (state.fitted.vessel || !state.fitted.sample && !state.fitted.lid && !state.fitted.heater)
    && (state.fitted.sample || !state.fitted.lid)
    && positions.includes(state.probe)
    && (state.probe === 'out' || state.fitted.vessel && state.fitted.sample && state.fitted.lid)
    && phases.includes(state.phase) && typeof state.sampled === 'boolean'
    && Number.isInteger(state.timeMs) && state.timeMs >= 0 && state.timeMs <= endMs(id,state)
    && (state.phase === 'setup' ? state.timeMs === 0 : complete(id,state))
    && (state.phase === 'done') === (state.timeMs === endMs(id,state))
    && (!state.sampled || state.probe === 'sample' && ['paused','done'].includes(state.phase));
}

function acquire(id,state) {
  if (!complete(id,state)) return configs[id].mountNotice;
  if (state.phase === 'setup') return configs[id].start;
  if (state.probe === 'out') return guides.noProbe;
  return state.probe === 'wall' ? guides.wall : null;
}

function apply(id,state,action) {
  if (!validate(id,state) || !plain(action)) return {message:guides.invalid};
  const {fixtures,fields,coarseMs} = configs[id];
  const {type,tool,slot,key,value,position,step} = action;
  switch (type) {
    case 'fit': {
      if (!fixtures.includes(tool) || tool !== slot) return {message:guides.slot};
      if (state.phase !== 'setup') return {message:guides.reset};
      if (!['vessel','ambientBath'].includes(tool) && !state.fitted.vessel) return {message:guides.vessel};
      if (tool === 'lid' && !state.fitted.sample) return {message:guides.sample};
      const fitted = {...state.fitted,[tool]:!state.fitted[tool]};
      if (tool === 'vessel' && !fitted.vessel) {
        fitted.sample = false;
        fitted.lid = false;
        if (isIce(id)) fitted.heater = false;
      }
      if (!fitted.sample) fitted.lid = false;
      return {state:{...state,fitted,probe:fitted.lid ? state.probe : 'out'}};
    }
    case 'probe':
      if (!positions.includes(position)) break;
      if (position !== 'out') {
        if (!state.fitted.vessel) return {message:guides.vessel};
        if (!state.fitted.sample) return {message:guides.sample};
        if (!state.fitted.lid) return {message:guides.lid};
      }
      return {state:{...state,probe:position,sampled:false}};
    case 'setting':
      if (!Object.hasOwn(fields,key) || !inRange(value,fields[key])) break;
      if (state.phase !== 'setup') return {message:guides.reset};
      return {state:{...state,[key]:value}};
    case 'start':
      if (!complete(id,state)) return {message:configs[id].mountNotice};
      if (state.phase !== 'setup') return {message:guides.reset};
      return {state:{...state,phase:'paused'},message:guides.prepared};
    case 'clock':
      if (state.phase === 'setup') return {message:configs[id].start};
      if (state.phase === 'done') return {message:guides.done};
      return {state:{...state,phase:state.phase === 'paused' ? 'running' : 'paused',sampled:false}};
    case 'advance': {
      if (state.phase === 'setup') return {message:configs[id].start};
      if (state.phase === 'done') return {message:guides.done};
      if (!['fine','coarse','direct-clock'].includes(step) || step === 'direct-clock' && state.phase !== 'running') break;
      const cap = endMs(id,state);
      const advanceMs = step === 'fine' ? 100 : step === 'coarse' ? coarseMs : Math.ceil(cap/(120*coarseMs))*coarseMs;
      const timeMs = Math.min(cap,state.timeMs + advanceMs);
      const phase = timeMs === cap ? 'done' : step === 'direct-clock' ? 'running' : 'paused';
      return {state:{...state,timeMs,phase,sampled:false}};
    }
    case 'sample': {
      const blocked = acquire(id,state);
      return blocked ? {message:blocked} : {
        state:{...state,phase:state.phase === 'done' ? 'done' : 'paused',sampled:true},message:guides.measured
      };
    }
    case 'reset':
      return {state:{...state,...zero}};
  }
  return {message:guides.invalid};
}

const round = (value,digits) => Number(value.toFixed(digits));
function measure(id,state) {
  if (!validate(id,state) || !state.sampled) return null;
  const data = observeTemperatureProcess(id,state);
  if (isIce(id)) return {
    timeS:round(data.t,3),temperatureC:round(data.temp,2),energyJ:round(data.heat,1),meltedPercent:round(data.melted*100,1),
    massKg:data.mass,powerW:data.power,initialC:data.initial,
  };
  return {
    timeS:round(data.t,3),differenceC:round(data.difference,2),temperatureC:round(data.temperature,2),coolingCPerS:round(data.cooling,3),
    initialC:data.initial,roomC:data.room,ratePerS:data.rate,
  };
}

function mount(id,host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const config = configs[id], ice = isIce(id);
  const page = host.ownerDocument, view = page.defaultView;
  const lifecycle = new view.AbortController(), events = {signal:lifecycle.signal};
  const tr = (vi,en) => t([vi,en]);
  const format = (value, digits) => new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumFractionDigits:digits}).format(value);
  function toolText(tool) {
    return tool === 'sample' ? (ice ? tr('Mẫu nước đá','Ice sample') : tr('Mẫu nóng','Warm sample')) : t(names[tool]);
  }
  const probes = {
    sample:['Giữa mẫu','Sample center'], wall:['Chạm thành cốc','Vessel wall'], out:['Ngoài cốc','Outside vessel'],
  };
  const fields = Object.entries(config.fields).map(([key,field])=>
    `<label><span>${t(field.label)}</span><span class="tp-numeric"><input type="number" data-tp-setting="${key}"
      min="${field.min/field.scale}" max="${field.max/field.scale}" step="${field.step/field.scale}"><span>${field.unit}</span></span></label>`).join('');
  host.innerHTML = `<div class="temperature-process" data-tp-mode="${id}">
    <p>${tr('Kéo dụng cụ vào vị trí có tên tương ứng hoặc nhấn tên dụng cụ để lắp. Đặt đầu dò vào giữa mẫu rồi lấy số đọc.',
      'Drag equipment to its matching slot or press its name to fit it. Position the probe in the sample before taking readings.')}</p>
    <div class="tp-fit-targets">${config.fixtures.map(tool=>
      `<button type="button" data-tp-slot="${tool}" aria-pressed="false">${toolText(tool)}</button>`).join('')}</div>
    <div class="tp-stage">
      <div class="tp-workbench" aria-hidden="true"></div>
      <div class="tp-cup">
        <div aria-hidden="true" class="tp-water"></div>
        ${ice ? '<div class="tp-cubes" aria-hidden="true"><i></i><i></i><i></i></div>' : ''}
        <div class="tp-lid" aria-hidden="true"></div>
        <div class="tp-probe" aria-hidden="true"></div>
        ${ice ? '' : `<button type="button" class="tp-transfer" data-tp-transfer>${tr('Cầm cốc','Pick up vessel')}</button>`}
      </div>
      ${ice ? '<div class="tp-heater" aria-hidden="true"></div>' :
        '<div class="tp-bath" aria-hidden="true"></div>'}
      <button type="button" data-tp-action="start">${t(config.start)}</button>
    </div>
    <div class="tp-probe-positions" role="group" aria-label="${tr('Vị trí đầu dò','Probe position')}">
      ${Object.entries(probes).map(([position,label])=>`<button type="button" data-tp-probe-slot="${position}" aria-pressed="false">${t(label)}</button>`).join('')}
    </div>
    <div class="tp-tools" role="group" aria-label="${tr('Dụng cụ rời','Detachable equipment')}">
      ${[...config.fixtures,'probe'].map(tool=>`<button type="button" data-tp-tool="${tool}" aria-pressed="false">${toolText(tool)}</button>`).join('')}
    </div>
    <div class="tp-fields">${fields}</div>
    <div class="tp-readouts" aria-label="${tr('Số đọc tại bàn','Bench readouts')}">
      <span>${tr('Đồng hồ','Clock')} <output data-tp-time>0 s</output></span>
      <span>${tr('Nhiệt kế trong mẫu','Sample thermometer')} <output data-tp-temperature>—</output></span>
      <span>${ice ? tr('Phần đã tan','Melted fraction') : tr('Nhiệt độ bể','Bath temperature')} <output data-tp-secondary>—</output></span>
    </div>
    <div class="tp-controls">
      <button type="button" data-tp-action="clock"></button>
      <button type="button" data-tp-action="advance" data-tp-step="fine">+${format(.1,1)} s</button>
      <button type="button" data-tp-action="advance" data-tp-step="coarse">+${config.coarseMs/1000} s</button>
      <button type="button" class="practice-primary" data-tp-action="sample">${tr('Lấy mẫu','Take reading')}</button>
      <button type="button" data-tp-action="reset">${tr('Đưa mẫu về ban đầu','Reset sample')}</button>
    </div>
    <p data-tp-status role="status"></p>
  </div>`;
  const bench = host.firstElementChild;
  const equipment = [...bench.querySelectorAll('[data-tp-tool],[data-tp-slot]')];
  const probeButtons = [...bench.querySelectorAll('[data-tp-probe-slot]')];
  const controls = [...bench.querySelectorAll('[data-tp-setting]')];
  const clockButton = bench.querySelector('[data-tp-action=clock]');
  const startButton = bench.querySelector('[data-tp-action=start]');
  const timerOutput = bench.querySelector('[data-tp-time]');
  const temperature = bench.querySelector('[data-tp-temperature]');
  const secondary = bench.querySelector('[data-tp-secondary]');
  const status = bench.querySelector('[data-tp-status]');
  const transfer = bench.querySelector('[data-tp-transfer]');
  let drag, suppressedClick;
  const write = (node,value) => {if (node.textContent !== value) node.textContent = value;};

  function paint(state = getState()) {
    const model = observeTemperatureProcess(id,state), active = state.phase !== 'setup';
    bench.dataset.hasVessel = String(state.fitted.vessel);
    bench.dataset.hasSample = String(state.fitted.sample);
    bench.dataset.hasLid = String(state.fitted.lid);
    bench.dataset.hasThermalSource = String(Boolean(state.fitted.heater || state.fitted.ambientBath));
    bench.dataset.probe = state.probe;
    bench.dataset.active = String(active);
    bench.style.setProperty('--tp-liquid',ice ? (model.melted*100) + '%' : '63%');
    bench.style.setProperty('--tp-ice-opacity',ice ? String(1-model.melted) : '0');
    for (const button of equipment) {
      const key = button.dataset.tpTool || button.dataset.tpSlot;
      button.setAttribute('aria-pressed',String(key === 'probe' ? state.probe !== 'out' : state.fitted[key]));
    }
    for (const button of probeButtons) button.setAttribute('aria-pressed',String(button.dataset.tpProbeSlot === state.probe));
    for (const input of controls) {
      const key = input.dataset.tpSetting;
      if (page.activeElement !== input) input.value = state[key]/config.fields[key].scale;
      input.disabled = active;
    }
    if (transfer) transfer.hidden = !state.fitted.vessel || active;
    startButton.setAttribute('aria-pressed',String(active));
    write(clockButton,state.phase === 'running' ? tr('Dừng đồng hồ','Pause clock') : tr('Chạy đồng hồ','Run clock'));
    write(timerOutput,format(model.t,3) + ' s');
    write(temperature,state.probe === 'sample' ? format(ice ? model.temp : model.temperature,2) + ' °C' : '—');
    write(secondary,ice ? (state.fitted.sample ? format(model.melted*100,1) + ' %' : '—') :
      state.fitted.ambientBath ? format(state.roomC,0) + ' °C' : '—');
    const blocked = acquire(id,state);
    const next = state.sampled ? guides.measured : blocked || guides[state.phase === 'running' ? 'elapsed' : state.phase];
    write(status,t(next));
  }

  const fit = (tool,slot) => dispatch({type:'fit',tool,slot});
  const setProbe = position => dispatch({type:'probe',position});
  bench.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button || event.detail && suppressedClick?.element === button && view.performance.now() <= suppressedClick.until) return;
    const {tpTool,tpSlot,tpProbeSlot,tpAction,tpStep} = button.dataset;
    if (button === transfer) dispatch({type:'start'});
    else if (tpTool === 'probe') setProbe(getState().probe === 'sample' ? 'out' : 'sample');
    else if (tpTool || tpSlot) fit(tpTool || tpSlot,tpTool || tpSlot);
    else if (tpProbeSlot) setProbe(tpProbeSlot);
    else if (tpAction === 'advance') dispatch({type:tpAction,step:tpStep});
    else if (tpAction) dispatch({type:tpAction});
  },events);
  bench.addEventListener('change',event=>{
    const input = event.target, key = input.dataset.tpSetting;
    if (!Object.hasOwn(config.fields,key)) return;
    const scale = config.fields[key].scale;
    const count = input.valueAsNumber*scale, integer = Math.round(count);
    const value = Math.abs(count-integer) <= 1e-8 ? integer : null;
    dispatch({type:'setting',key,value});
    input.value = getState()[key]/scale;
  },events);
  bench.addEventListener('pointerdown',event=>{
    const element = event.target.closest('[data-tp-tool],[data-tp-transfer]');
    if (!element || event.button !== 0 || drag) return;
    drag = {element,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    element.setPointerCapture(event.pointerId);
  },events);
  const targets = [...bench.querySelectorAll('[data-tp-slot],[data-tp-probe-slot],[data-tp-action=start]')];
  const overTarget = event=>page.elementFromPoint(event.clientX,event.clientY)?.closest('[data-tp-slot],[data-tp-probe-slot],[data-tp-action=start]');
  bench.addEventListener('pointermove',event=>{
    if (drag?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y) >= 5) drag.moved = true;
    if (drag.moved) {
      const target = overTarget(event);
      for (const button of targets) button.toggleAttribute('data-tp-over',button === target);
    }
  },events);
  function finish(event,cancelled) {
    if (drag?.id !== event.pointerId) return;
    const {element,moved} = drag;
    drag = null;
    for (const target of targets) target.removeAttribute('data-tp-over');
    if (!moved || cancelled) return;
    suppressedClick = {element,until:view.performance.now()+350};
    const recipient = overTarget(event);
    const slot = recipient && bench.contains(recipient) ? recipient.dataset : {};
    const tool = element.dataset.tpTool;
    if (element === transfer) {
      if (slot.tpAction === 'start') dispatch({type:'start'});
      else dispatch({type:'fit',tool:'vessel',slot:''});
    } else if (tool === 'probe') setProbe(slot.tpProbeSlot || '');
    else fit(tool,slot.tpSlot || '');
  }
  bench.addEventListener('pointerup',event=>finish(event,false),events);
  for (const name of ['pointercancel','lostpointercapture']) bench.addEventListener(name,event=>finish(event,true),events);
  const timer = labTime.setInterval(()=>{
    if (getState().phase === 'running' && !dispatch({type:'advance',step:'direct-clock'})) labTime.clearInterval(timer);
  },220);
  paint();
  return {paint,destroy(){labTime.clearInterval(timer);lifecycle.abort();}};
}

const column = (key, vi, en, unit) => ({key,label:[vi,en],unit});
function practice(id,name,prompt,task,limitations,columns) {
  return {
    id,name,prompt,task,limitations,columns,initial:()=>initial(id),validate:state=>validate(id,state),
    apply:(state,action)=>apply(id,state,action),measure:state=>measure(id,state),mount:(host,context)=>mount(id,host,context),
    validateReading(state,values) {
      const expected = measure(id,state);
      return !!expected && plain(values) && Object.keys(values).length === columns.length && columns.every(({key})=>expected[key] === values[key]);
    },
  };
}
const time = column('timeS','Thời gian','Time','s');
const temp = column('temperatureC','Nhiệt độ mẫu','Sample temperature','°C');
const starting = column('initialC','Nhiệt độ ban đầu','Initial temperature','°C');
export const phasechangePractice = practice('phasechange',['Nóng chảy của nước đá','Melting ice'],
  ['Đặt nước đá vào cốc, lắp nắp và bộ gia nhiệt. Đưa đầu dò vào giữa mẫu rồi ghi nhiệt độ qua ba giai đoạn.',
    'Load the ice, fit the lid and heater, then measure the sample temperature through three stages with a centered probe.'],
  ['Ghi điểm trước, trong và sau khi nước đá tan. Giữ khối lượng, làm lại với công suất khác và so thời gian đoạn nằm ngang của đồ thị.',
    'Record points before, during and after melting. Keep the mass fixed, repeat at another power and compare the plateau duration.'],
  ['Mô hình gia nhiệt lý tưởng không thất thoát nhiệt, dừng ở 80 °C. Nhiệt kế chia 0,01 °C. Lấy mẫu giữ đồng hồ mô phỏng tại thời điểm đo.',
    'The ideal heater model neglects heat loss and ends at 80 °C. The probe reads to 0.01 °C. Taking a sample pauses the simulated clock.'],
  [
    time,temp,column('energyJ','Nhiệt lượng đã cấp','Energy supplied','J'),column('meltedPercent','Phần đã tan','Melted fraction','%'),
    column('massKg','Khối lượng nước đá','Ice mass','kg'),column('powerW','Công suất gia nhiệt','Heating power','W'),starting,
  ]);
export const newton_coolingPractice = practice('newton_cooling',['Làm nguội theo định luật Newton','Newton’s law of cooling'],
  ['Đặt mẫu nóng trong cốc có nắp, lắp bể làm nguội và chuyển cốc sang bể. Đặt đầu dò vào giữa mẫu để khảo sát chênh nhiệt.',
    'Load the warm sample into a lidded vessel, fit the bath and move the vessel into it. Fit the probe in the sample to investigate the temperature difference.'],
  ['Ghi chênh nhiệt độ giữa mẫu và bể ở những thời điểm cách nhau đều. So tỉ số của các lần đo liên tiếp, rồi lặp lại với hệ số nguội khác.',
    'Measure the temperature difference at equal time intervals. Compare successive ratios, then repeat with a different cooling coefficient.'],
  ['Mẫu có nhiệt độ đồng đều, bể giữ nhiệt độ cố định và hệ số nguội không đổi. Đồng hồ dừng sau năm hằng số thời gian. Nhiệt kế chia 0,01 °C.',
    'The sample temperature is uniform, the bath stays fixed and the cooling coefficient is constant. The clock ends after five time constants. Probe resolution is 0.01 °C.'],
  [
    time,column('differenceC','Chênh nhiệt độ mẫu và bể','Sample-bath temperature difference','°C'),temp,
    column('coolingCPerS','Tốc độ nguội','Cooling rate','°C/s'),starting,
    column('roomC','Nhiệt độ bể','Bath temperature','°C'),column('ratePerS','Hệ số nguội','Cooling coefficient','s⁻¹'),
  ]);
