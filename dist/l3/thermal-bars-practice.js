import {evaluateDiscovery} from '../discovery-models.js?v=17';

const ambientMc = 20_000;
const settlingSteps = 7;
const windowStepS = 5;
const maxWindowS = 60;
const field = (min, max, step, scale, label, unit) => ({min,max,step,scale,label,unit});
const tools = {
  bar: ['Thanh kim loại','Metal bar'],
  thermometer: ['Nhiệt kế tiếp xúc','Contact thermometer'],
  gauge: ['Đồng hồ so','Dial indicator'],
  jacket: ['Áo gia nhiệt','Heating jacket'],
  hotPlate: ['Mâm nhiệt nóng','Hot reservoir block'],
  coldPlate: ['Mâm nhiệt lạnh','Cold reservoir block'],
  hotProbe: ['Đầu dò nóng','Hot-side probe'],
  coldProbe: ['Đầu dò lạnh','Cold-side probe'],
  heatMeter: ['Cảm biến dòng nhiệt','Heat-flow meter'],
};
const models = {
  thermalexpansion: {
    equipment:['bar','thermometer','gauge','jacket'],
    settings:{
      lengthCm:field(20,200,10,100,['Chiều dài ban đầu','Initial length'],'m'),
      alpha:field(5,30,1,1,['Hệ số nở dài','Expansion coefficient'],'µK⁻¹'),
      targetC:field(20,200,5,1,['Nhiệt độ đặt','Target temperature'],'°C'),
    },
    state:{lengthCm:100,alpha:12,targetC:100,temperatureMc:ambientMc,zeroed:false},
  },
  heattransfer: {
    equipment:['bar','hotPlate','coldPlate','hotProbe','coldProbe','heatMeter'],
    settings:{
      lengthCm:field(10,100,5,100,['Chiều dài thanh','Bar length'],'m'),
      areaDeci:field(10,100,5,10,['Tiết diện','Cross-sectional area'],'cm²'),
      conductivity:field(10,400,10,1,['Hệ số dẫn nhiệt','Thermal conductivity'],'W/(m·K)'),
      hotC:field(40,150,5,1,['Nhiệt độ mâm nóng','Hot block setting'],'°C'),
      coldC:field(0,35,1,1,['Nhiệt độ mâm lạnh','Cold block setting'],'°C'),
    },
    state:{lengthCm:50,areaDeci:40,conductivity:200,hotC:100,coldC:20,settled:0,timing:false,elapsedS:0},
  },
};
const message = {
  invalid:['Thao tác nằm ngoài giới hạn của dụng cụ.','The action is outside the instrument limits.'],
  fit:['Đặt thanh vào hai gối đỡ trước.','Fit the bar on its supports first.'],
  wrongSlot:['Đặt dụng cụ vào đúng cổng có tên tương ứng.','Fit the instrument in its labeled slot.'],
  powered:['Tắt nguồn nhiệt trước khi tháo dụng cụ.','Turn off the thermal source before removing equipment.'],
  changeBar:['Tháo thanh ra khỏi giá trước khi đổi kích thước hoặc vật liệu.','Remove the bar before changing its dimensions or material.'],
  hotBar:['Chờ thanh nguội về 20 °C rồi tháo khỏi giá.','Let the bar cool to 20 °C before removing it.'],
  missing:['Lắp đủ dụng cụ trên bàn trước khi cấp nhiệt.','Install all the equipment before applying heat.'],
  zero:['Đưa thanh về 20 °C và chỉnh đồng hồ so về 0 trước khi cấp nhiệt.','Bring the bar to 20 °C and zero the indicator before heating.'],
  off:['Bật nguồn nhiệt để đo.','Turn on the thermal source to measure.'],
  settling:['Chờ nhiệt độ ổn định.','Wait for the temperatures to stabilize.'],
  window:['Bấm giờ và chờ ít nhất 5 giây mô phỏng.','Start timing and wait at least five simulated seconds.'],
  ready:['Có thể lấy mẫu theo số chỉ dụng cụ.','The instrument readings are ready to sample.'],
  held:['Đã chốt số chỉ. Ghi số đo vào sổ tay.','Reading captured. Record it in the notebook.'],
};

const plain = value => !!value && Object.getPrototypeOf(value) === Object.prototype;
const round = (value, digits) => Number(value.toFixed(digits));
const full = (id, state) => models[id].equipment.every(key => state.mounted[key]);
const inRange = (n, {min,max,step}) => Number.isInteger(n) && n >= min && n <= max && (n - min) % step === 0;
const targetMc = state => state.powered ? state.targetC * 1000 : ambientMc;
const hasTiming = state => state.timing || state.elapsedS > 0;

function initial(id) {
  const model = models[id];
  return {mounted:Object.fromEntries(model.equipment.map(tool => [tool,false])),powered:false,sampled:false,...model.state};
}

function validateState(id, state) {
  const model = models[id];
  if (!plain(state) || Object.keys(state).length !== Object.keys(model.state).length + 3 || !plain(state.mounted)
    || Object.keys(state.mounted).length !== model.equipment.length
    || !model.equipment.every(tool => Object.hasOwn(state.mounted,tool) && typeof state.mounted[tool] === 'boolean')
    || (!state.mounted.bar && model.equipment.some(tool => state.mounted[tool]))
    || typeof state.powered !== 'boolean' || typeof state.sampled !== 'boolean'
    || !Object.entries(model.settings).every(([name,limit]) => inRange(state[name],limit))
    || (state.powered && !full(id,state))) return false;
  if (id === 'thermalexpansion') {
    return Number.isInteger(state.temperatureMc) && state.temperatureMc >= ambientMc && state.temperatureMc <= 200_000
      && (state.mounted.bar || state.temperatureMc === ambientMc) && typeof state.zeroed === 'boolean'
      && (!state.zeroed || state.mounted.thermometer && state.mounted.gauge)
      && (!state.powered || state.zeroed)
      && (!state.sampled || state.powered && state.temperatureMc === targetMc(state));
  }
  return inRange(state.settled,{min:0,max:settlingSteps,step:1}) && typeof state.timing === 'boolean'
    && inRange(state.elapsedS,{min:0,max:maxWindowS,step:windowStepS})
    && (state.powered || state.settled === 0)
    && (!hasTiming(state) || state.powered && state.settled === settlingSteps)
    && (!state.timing || state.elapsedS < maxWindowS)
    && (!state.sampled || !state.timing && state.elapsedS >= windowStepS);
}

function stopWindow(state) {
  return {...state,settled:0,timing:false,elapsedS:0,sampled:false};
}

function obstruction(id, state) {
  if (!full(id,state)) return 'missing';
  if (id === 'thermalexpansion' && !state.zeroed) return 'zero';
  if (!state.powered) return 'off';
  if (id === 'thermalexpansion' ? state.temperatureMc !== targetMc(state) : state.settled < settlingSteps) return 'settling';
  if (id === 'heattransfer' && state.elapsedS === 0) return 'window';
  return null;
}

function apply(id, state, action) {
  if (!validateState(id,state) || !plain(action)) return {message:message.invalid};
  const expanding = id === 'thermalexpansion';
  const {type,tool,slot,key,value} = action;
  switch (type) {
    case 'fit': {
      if (!models[id].equipment.includes(tool)) break;
      if (slot !== tool) return {message:message.wrongSlot};
      if (tool !== 'bar' && !state.mounted.bar) return {message:message.fit};
      if (state.powered) return {message:message.powered};
      if (tool === 'bar' && state.mounted.bar) {
        if (expanding && state.temperatureMc !== ambientMc) return {message:message.hotBar};
        const clear = {mounted:initial(id).mounted,sampled:false};
        return {state:{...state,...clear,...(expanding ? {zeroed:false} : {})}};
      }
      const mounted = {...state.mounted,[tool]:!state.mounted[tool]};
      const patch = expanding ? {zeroed:state.zeroed && mounted.gauge && mounted.thermometer} : {};
      return {state:{...state,mounted,sampled:false,...patch}};
    }
    case 'setting': {
      const settings = models[id].settings;
      if (!Object.hasOwn(settings,key) || !inRange(value,settings[key])) break;
      if (state[key] === value) return {state};
      if (!['targetC','hotC','coldC'].includes(key) && state.mounted.bar) return {message:message.changeBar};
      const changed = {...state,[key]:value,sampled:false};
      return {state:expanding ? changed : stopWindow(changed)};
    }
    case 'zero':
      if (!expanding) break;
      if (!state.mounted.bar || !state.mounted.gauge || !state.mounted.thermometer) return {message:message.missing};
      if (state.powered || state.temperatureMc !== ambientMc) return {message:message.zero};
      return {state:{...state,zeroed:true,sampled:false}};
    case 'power': {
      if (!state.powered && !full(id,state)) return {message:message.missing};
      if (expanding && !state.powered && !state.zeroed) return {message:message.zero};
      const changed = {...state,powered:!state.powered,sampled:false};
      return {state:expanding ? changed : stopWindow(changed)};
    }
    case 'thermal-step': {
      if (expanding && state.temperatureMc !== targetMc(state)) {
        const goal = targetMc(state);
        const offset = Math.round((state.temperatureMc - goal) * .35);
        return {state:{...state,temperatureMc:goal + (Math.abs(offset) <= 50 ? 0 : offset)}};
      }
      if (!expanding && state.powered && state.settled < settlingSteps) return {state:{...state,settled:state.settled + 1}};
      break;
    }
    case 'start-window':
      if (expanding || !state.powered) return {message:message.off};
      if (state.settled < settlingSteps) return {message:message.settling};
      return {state:{...state,timing:true,elapsedS:0,sampled:false}};
    case 'window-step': {
      if (expanding || !state.timing) break;
      const elapsedS = state.elapsedS + windowStepS;
      return {state:{...state,elapsedS,timing:elapsedS < maxWindowS}};
    }
    case 'sample': {
      const blocked = obstruction(id,state);
      if (blocked) return {message:message[blocked]};
      return {state:{...state,sampled:true,...(expanding ? {} : {timing:false})},message:message.held};
    }
  }
  return {message:message.invalid};
}

function physicalReading(id, state) {
  if (id === 'thermalexpansion') {
    return evaluateDiscovery(id,{temp:state.temperatureMc / 1000,length:state.lengthCm / 100,alpha:state.alpha});
  }
  return evaluateDiscovery(id,{
    hot:state.hotC,cold:state.coldC,length:state.lengthCm / 100,
    conductivity:state.conductivity,area:state.areaDeci / 10,t:state.elapsedS,
  });
}

function readings(id, state) {
  if (!validateState(id,state) || !state.sampled) return null;
  const raw = physicalReading(id,state);
  if (id === 'thermalexpansion') {
    return {
      temperatureC:round(raw.temp,1),extensionMm:round(raw.extension,3),lengthM:raw.length,
      alphaMicro:raw.alpha,lengthNowM:round(raw.lengthNow,6),
    };
  }
  return {
    timeS:raw.t,energyJ:round(raw.heat,1),powerW:round(raw.power,2),gradientKPerM:round(raw.gradient,1),
    hotC:raw.hot,coldC:raw.cold,lengthM:raw.length,areaCm2:raw.area,conductivityWPerMK:raw.conductivity,
  };
}

export function instrumentDisplays(id, state) {
  if (id === 'thermalexpansion') {
    const raw = physicalReading(id,state);
    return {
      bar:[state.lengthCm / 100,'m',2],
      thermometer:[raw.temp,'°C',1],
      gauge:state.zeroed ? [raw.extension,'mm',3] : null,
      jacket:state.powered ? [state.targetC,'°C',0] : null,
    };
  }
  const stable = state.powered && state.settled === settlingSteps;
  const raw = stable ? physicalReading(id,state) : null;
  return {
    bar:[state.lengthCm / 100,'m',2],
    hotPlate:state.powered ? [state.hotC,'°C',0] : null,
    coldPlate:state.powered ? [state.coldC,'°C',0] : null,
    hotProbe:stable ? [state.hotC,'°C',1] : null,
    coldProbe:stable ? [state.coldC,'°C',1] : null,
    heatMeter:stable ? [raw.power,'W',2] : null,
  };
}

function mount(id, host, {getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const model = models[id], expanding = id === 'thermalexpansion';
  const page = host.ownerDocument, view = page.defaultView;
  const abort = new view.AbortController(), events = {signal:abort.signal};
  const tr = (vi,en) => t([vi,en]);
  const formats = [0,1,2,3].map(digits => new Intl.NumberFormat(tr('vi-VN','en-US'),{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  }));
  const format = ([value,unit,digits]) => formats[digits].format(value) + ' ' + unit;
  const trayLabel = tool => t(tools[tool]);
  const stageTools = expanding ? ['jacket','thermometer','gauge'] : ['hotProbe','heatMeter','coldProbe','hotPlate','coldPlate'];
  const slotButton = tool => `<button type="button" class="tb-slot" data-tb-slot="${tool}">
    <span>${trayLabel(tool)}</span><output data-tb-display="${tool}">—</output>
  </button>`;
  const settingsMarkup = Object.entries(model.settings).map(([name,s]) =>
    `<label><span>${t(s.label)}</span><span class="tb-input"><input type="number" data-tb-setting="${name}"
      min="${s.min/s.scale}" max="${s.max/s.scale}" step="${s.step/s.scale}"><span>${s.unit}</span></span></label>`).join('');
  host.innerHTML = `<div class="thermal-bar-bench" data-tb-model="${id}">
    <p class="tb-instructions">${tr('Kéo dụng cụ đến cổng tương ứng hoặc chọn tên dụng cụ để lắp và tháo.',
      'Drag an instrument to its matching slot, or select its name to install or remove it.')}</p>
    <div class="tb-ports">${stageTools.map(slotButton).join('')}</div>
    <div class="tb-stage" role="group" aria-label="${tr('Giá đỡ thanh','Bar supports')}">
      <span aria-hidden="true" class="tb-base"></span>
      <span aria-hidden="true" class="tb-support tb-support-left"></span>
      <span aria-hidden="true" class="tb-support tb-support-right"></span>
      <span aria-hidden="true" class="tb-jacket"></span>
      <span aria-hidden="true" class="tb-rod"></span>
      <span aria-hidden="true" class="tb-gradient"></span>
      ${expanding ? '<span aria-hidden="true" class="tb-gauge-pin"></span>' :
        '<span aria-hidden="true" class="tb-block tb-block-hot"></span><span aria-hidden="true" class="tb-block tb-block-cold"></span>'}
      ${slotButton('bar')}
    </div>
    <div class="tb-tray" role="group" aria-label="${tr('Dụng cụ rời','Detachable equipment')}">
      ${model.equipment.map(tool=>`<button type="button" data-tb-tool="${tool}"><span aria-hidden="true" class="tb-tool-dot"></span>${trayLabel(tool)}</button>`).join('')}
    </div>
    <div class="tb-settings">${settingsMarkup}</div>
    <div class="tb-commands">
      ${expanding ? `<button type="button" data-tb-action="zero">${tr('Chỉnh đồng hồ so về 0','Zero the indicator')}</button>` : ''}
      <button type="button" data-tb-action="power"></button>
      ${expanding ? '' : `<button type="button" data-tb-action="start-window">${tr('Bấm giờ đo','Start measurement clock')}</button><output data-tb-clock>0 s</output>`}
      <button type="button" class="practice-primary" data-tb-action="sample">${tr('Lấy mẫu','Take reading')}</button>
    </div>
    <p data-tb-status role="status"></p>
  </div>`;
  const bench = host.firstElementChild, stage = bench.querySelector('.tb-stage');
  const slots = new Map([...bench.querySelectorAll('[data-tb-slot]')].map(button => [button.dataset.tbSlot,button]));
  const displays = new Map([...bench.querySelectorAll('[data-tb-display]')].map(output => [output.dataset.tbDisplay,output]));
  const tray = [...bench.querySelectorAll('[data-tb-tool]')];
  const inputs = [...bench.querySelectorAll('[data-tb-setting]')];
  const clock = bench.querySelector('[data-tb-clock]');
  const status = bench.querySelector('[data-tb-status]');
  const powerButton = bench.querySelector('[data-tb-action=power]');
  let drag, suppressedClick;

  function paint(state = getState()) {
    const measured = instrumentDisplays(id,state);
    bench.dataset.powered = String(state.powered);
    bench.dataset.hasBar = String(state.mounted.bar);
    bench.dataset.jacket = String(Boolean(state.mounted.jacket));
    bench.toggleAttribute('data-tb-gauge-pin',Boolean(state.mounted.gauge));
    bench.toggleAttribute('data-tb-hot-block',Boolean(state.mounted.hotPlate));
    bench.toggleAttribute('data-tb-cold-block',Boolean(state.mounted.coldPlate));
    bench.dataset.gradient = String(!expanding && state.powered && state.settled === settlingSteps);
    const nominal = expanding ? 49 + state.lengthCm / 10 : 48 + state.lengthCm / 5;
    const length = nominal + (expanding ? (measured.gauge?.[0] ?? 0) * .65 : 0);
    stage.style.setProperty('--tb-nominal-width', nominal + '%');
    stage.style.setProperty('--tb-rod-width', length + '%');
    stage.style.setProperty('--tb-rod-depth', expanding ? '14px' : (10 + state.areaDeci / 8) + 'px');
    for (const [tool,slot] of slots) {
      slot.setAttribute('aria-pressed',String(state.mounted[tool]));
      const value = state.mounted[tool] && measured[tool] ? format(measured[tool]) : '—';
      if (displays.get(tool).textContent !== value) displays.get(tool).textContent = value;
    }
    for (const tool of tray) tool.setAttribute('aria-pressed',String(state.mounted[tool.dataset.tbTool]));
    for (const input of inputs) {
      const key = input.dataset.tbSetting;
      if (page.activeElement !== input) input.value = state[key] / model.settings[key].scale;
    }
    const powerText = state.powered ? tr('Tắt nguồn nhiệt','Turn thermal source off') : tr('Bật nguồn nhiệt','Turn thermal source on');
    if (powerButton.textContent !== powerText) powerButton.textContent = powerText;
    powerButton.setAttribute('aria-pressed',String(state.powered));
    if (clock) {
      const value = state.elapsedS + ' s';
      if (clock.textContent !== value) clock.textContent = value;
    }
    const summary = t(message[state.sampled ? 'held' : obstruction(id,state) || 'ready']);
    if (status.textContent !== summary) status.textContent = summary;
  }

  const fit = (tool,slot) => dispatch({type:'fit',tool,slot});
  bench.addEventListener('click',event => {
    const target = event.target.closest('button');
    if (!target) return;
    const tool = target.dataset.tbTool || target.dataset.tbSlot;
    if (tool) {
      if (!event.detail || suppressedClick?.tool !== target || view.performance.now() > suppressedClick.until) fit(tool,tool);
    } else if (target.dataset.tbAction) dispatch({type:target.dataset.tbAction});
  },events);
  bench.addEventListener('change',event => {
    const input = event.target, key = input.dataset.tbSetting;
    if (!Object.hasOwn(model.settings,key)) return;
    const scale = model.settings[key].scale;
    const count = input.valueAsNumber * scale;
    const integer = Math.round(count);
    const value = Math.abs(count - integer) <= 1e-8 ? integer : null;
    dispatch({type:'setting',key,value});
    input.value = getState()[key] / scale;
  },events);
  bench.addEventListener('pointerdown',event => {
    const tool = event.target.closest('[data-tb-tool]');
    if (!tool || event.button !== 0 || drag) return;
    drag = {tool,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    tool.setPointerCapture(event.pointerId);
  },events);
  bench.addEventListener('pointermove',event => {
    if (drag?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - drag.x,event.clientY - drag.y) >= 5) drag.moved = true;
    if (!drag.moved) return;
    bench.dataset.dragging = 'true';
    const slot = page.elementFromPoint(event.clientX,event.clientY)?.closest('[data-tb-slot]');
    for (const button of slots.values()) button.toggleAttribute('data-tb-drop',button === slot);
  },events);
  function finish(event,cancelled) {
    if (drag?.id !== event.pointerId) return;
    const {tool,moved} = drag;
    drag = null;
    delete bench.dataset.dragging;
    for (const button of slots.values()) button.removeAttribute('data-tb-drop');
    if (!moved || cancelled) return;
    suppressedClick = {tool,until:view.performance.now() + 350};
    const slot = page.elementFromPoint(event.clientX,event.clientY)?.closest('[data-tb-slot]');
    fit(tool.dataset.tbTool,slot && bench.contains(slot) ? slot.dataset.tbSlot : '');
  }
  bench.addEventListener('pointerup', event=>finish(event,false),events);
  for (const name of ['pointercancel','lostpointercapture']) bench.addEventListener(name,event=>finish(event,true),events);

  const interval = labTime.setInterval(() => {
    const state = getState();
    const changing = expanding ? state.temperatureMc !== targetMc(state) : state.powered && state.settled < settlingSteps;
    const type = changing ? 'thermal-step' : !expanding && state.timing ? 'window-step' : null;
    if (type && !dispatch({type})) labTime.clearInterval(interval);
  },250);
  paint();
  return {paint,destroy(){labTime.clearInterval(interval);abort.abort();}};
}

const column = (key, vi, en, unit) => ({key,label:[vi,en],unit});
function practice(id, name, prompt, task, limitations, columns) {
  return {
    id,name,prompt,task,limitations,columns,
    initial:()=>initial(id),validate:state=>validateState(id,state),apply:(state,action)=>apply(id,state,action),
    measure:state=>readings(id,state),mount:(host,context)=>mount(id,host,context),
    validateReading(state,values) {
      const expected = readings(id,state);
      return !!expected && plain(values) && Object.keys(values).length === columns.length &&
        columns.every(({key})=>expected[key] === values[key]);
    },
  };
}

export const thermalexpansionPractice = practice('thermalexpansion',['Sự nở dài vì nhiệt','Linear thermal expansion'],
  ['Lắp thanh, áo gia nhiệt, nhiệt kế và đồng hồ so. Căn mốc 20 °C, gia nhiệt rồi đo đầu thanh dịch chuyển.',
    'Fit the bar, heater jacket, thermometer and indicator. Zero at 20 °C, heat the bar and measure its end displacement.'],
  ['Giữ nguyên thanh và đo ở ít nhất ba nhiệt độ ổn định. So sánh độ nở theo nhiệt độ rồi đổi chiều dài hoặc vật liệu.',
    'Use the same bar at three or more stable temperatures. Compare extension with temperature, then change the length or material.'],
  ['Thanh đồng nhất và một đầu được tự do dịch chuyển. Quá trình ổn nhiệt được rút ngắn. Nhiệt kế chia 0,1 °C, đồng hồ so chia 0,001 mm. Ảnh độ nở được phóng đại.',
    'The bar is homogeneous with one end free to move. Thermal settling is accelerated. The thermometer reads to 0.1 °C and the indicator to 0.001 mm. The displayed extension is exaggerated.'],
  [
    column('temperatureC','Nhiệt độ thanh','Bar temperature','°C'),column('extensionMm','Độ nở dài','Expansion','mm'),
    column('lengthM','Chiều dài ở 20 °C','Length at 20 °C','m'),column('alphaMicro','Hệ số nở dài','Expansion coefficient','µK⁻¹'),
    column('lengthNowM','Chiều dài đo được','Measured length','m'),
  ]);

export const heattransferPractice = practice('heattransfer',['Dẫn nhiệt qua thanh','Heat conduction along a bar'],
  ['Đặt thanh nối giữa hai mâm nhiệt, lắp đầu dò và cảm biến dòng nhiệt. Bấm giờ sau khi hệ ổn định rồi lấy mẫu.',
    'Fit the bar between the thermal blocks and attach the probes and heat-flow meter. Time and sample the experiment after the system settles.'],
  ['Giữ nguyên thanh và nhiệt độ hai đầu, ghi nhiệt lượng theo thời gian. Lặp lại với thanh dài hơn hoặc vật liệu khác rồi so công suất.',
    'Keep the bar and both end temperatures fixed while measuring energy over time. Repeat with a longer bar or a different material and compare power.'],
  ['Chỉ đo dẫn nhiệt ổn định một chiều với hai đầu giữ nhiệt độ cố định và mặt bên cách nhiệt. Đồng hồ chạy nhanh qua các mốc 5 s. Cảm biến chia 0,01 W và nhiệt lượng chia 0,1 J.',
    'The bench measures one-dimensional steady conduction, with fixed end temperatures and insulated sides. The clock advances through 5 s intervals. Power resolves to 0.01 W and energy to 0.1 J.'],
  [
    column('timeS','Khoảng thời gian','Measurement interval','s'),column('energyJ','Nhiệt lượng truyền','Heat transferred','J'),
    column('powerW','Công suất nhiệt','Heat flow rate','W'),column('gradientKPerM','Gradient nhiệt','Temperature gradient','K/m'),
    column('hotC','Nhiệt độ đầu nóng','Hot-side temperature','°C'),column('coldC','Nhiệt độ đầu lạnh','Cold-side temperature','°C'),
    column('lengthM','Chiều dài thanh','Bar length','m'),column('areaCm2','Tiết diện','Cross-sectional area','cm²'),
    column('conductivityWPerMK','Hệ số dẫn nhiệt','Thermal conductivity','W/(m·K)'),
  ]);
