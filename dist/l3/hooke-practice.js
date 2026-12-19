import {G} from '../physics.js?v=17';

export const weightGrams = [50, 100, 200, 450];
const stiffness = 24;
const stopMm = 170;
const zeroMinMm = -20;
const zeroMaxMm = 30;
const initial = () => ({springInstalled:false, zeroMm:12, weights:[]});
const copy = {
  invalid:['Thao tác này không phù hợp với trạng thái của bàn.', 'This action is unavailable in the current setup.'],
  missing:['Lắp lò xo vào giá trước.', 'Install the spring on the stand first.'],
  unload:['Hạ toàn bộ quả cân xuống khay trước.', 'Return all weights to the tray first.'],
  pick:['Chọn một quả cân rồi chọn móc treo.', 'Choose a weight, then choose the hanger.'],
  drop:['Đặt quả cân vào móc treo hoặc trả về khay.', 'Drop the weight on the hanger or return it to the tray.'],
  align:['Căn vạch 0 ngang với kim chỉ khi lò xo chưa chịu tải.', 'Align the zero mark with the pointer while the spring is unloaded.'],
  misaligned:['Vạch 0 lệch khi chưa tải. Hạ quả cân và căn lại thước.', 'The unloaded zero mark is misaligned. Remove the weights and adjust the ruler.'],
  empty:['Treo ít nhất một quả cân để lấy số đo.', 'Hang at least one weight to take a reading.'],
  overload:['Móc đã chạm chốt chặn. Dỡ bớt quả cân để đo.', 'The hanger is against the end stop. Remove some weight to measure.'],
  ready:['Lò xo đang cân bằng. Đọc thước rồi ghi số đo.', 'The spring is in equilibrium. Read the scale and record the measurement.']
};

const validZero = value => Number.isInteger(value) && value >= zeroMinMm && value <= zeroMaxMm;

function validate(state) {
  return state !== null && typeof state === 'object' && !Array.isArray(state) && Object.keys(state).length === 3 &&
    typeof state.springInstalled === 'boolean' && validZero(state.zeroMm) && Array.isArray(state.weights) &&
    state.weights.length <= weightGrams.length && [...state.weights].every((grams,i) => weightGrams.includes(grams) && (i === 0 || state.weights[i-1] < grams)) &&
    (state.springInstalled || state.weights.length === 0);
}

export function observeSpring(state) {
  const addedMassKg = state.weights.reduce((sum, grams) => sum + grams, 0) / 1000;
  const forceN = addedMassKg * G;
  const extensionMm = 1000 * forceN / stiffness;
  const travelMm = Math.min(extensionMm, stopMm);
  let status = 'ready';
  if (!state.springInstalled) status = 'missing';
  else if (extensionMm > stopMm) status = 'overload';
  else if (state.zeroMm !== 0) status = state.weights.length ? 'misaligned' : 'align';
  else if (!state.weights.length) status = 'empty';
  return {addedMassKg, forceN, extensionMm, travelMm, rulerMm:Math.round(travelMm - state.zeroMm), status};
}

function measure(state) {
  if (!validate(state)) return null;
  const result = observeSpring(state);
  return result.status === 'ready' ? {forceN:Number(result.forceN.toFixed(4)), extensionM:result.rulerMm/1000, addedMassKg:result.addedMassKg} : null;
}

function apply(state, action) {
  if (!validate(state) || !action) return {message:copy.invalid};
  const {grams} = action;
  switch (action.type) {
    case 'spring':
      return state.weights.length ? {message:copy.unload} : {state:{...state,springInstalled:!state.springInstalled}};
    case 'zero':
      if (!state.springInstalled) return {message:copy.missing};
      if (state.weights.length) return {message:copy.unload};
      if (!validZero(action.zeroMm)) return {message:copy.invalid};
      return {state:{...state,zeroMm:action.zeroMm}};
    case 'hang':
      if (!state.springInstalled) return {message:copy.missing};
      if (!weightGrams.includes(grams) || state.weights.includes(grams)) return {message:copy.invalid};
      return {state:{...state,weights:[...state.weights,grams].sort((a,b) => a-b)}};
    case 'return':
      if (!state.weights.includes(grams)) return {message:copy.invalid};
      return {state:{...state,weights:state.weights.filter(weight => weight !== grams)}};
    case 'choose': return {message:copy.pick};
    case 'invalid-drop': return {message:copy.drop};
    default: return {message:copy.invalid};
  }
}

const width = 420;
const height = 390;
const unloadedY = 105;
const scale = .95;
const hangerX = 160;
const trayY = 359;
const yAt = mm => unloadedY + scale * mm;
const positionPct = (coordinate, length) => `${coordinate / length * 100}%`;
const clampZero = mm => Math.max(zeroMinMm, Math.min(zeroMaxMm, Math.round(mm)));

function mount(host, {getState, dispatch, t, getReadings, refreshState}) {
  const document = host.ownerDocument;
  const controller = new document.defaultView.AbortController();
  const on = (node, type, handler) => node.addEventListener(type, handler, {signal:controller.signal});
  const locale = t(['vi-VN','en-US']);
  const display = new Intl.NumberFormat(locale,{maximumFractionDigits:3});
  const rulerReading = new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1});
  const forceReading = new Intl.NumberFormat(locale,{minimumFractionDigits:4,maximumFractionDigits:4});
  const ticks = Array.from({length:45},(_,i) => {
    const offsetMm = -20 + i*5;
    const labeled = offsetMm % 50 === 0;
    const y = yAt(offsetMm);
    return `<path d="M334 ${y}h${labeled ? 16 : 8}"/>${labeled ? `<text x="330" y="${y+4}">${display.format(offsetMm/10)}</text>` : ''}`;
  }).join('');
  host.innerHTML = `<section class="hooke-practice" aria-label="${t(['Giá đo độ dãn lò xo','Spring extension stand'])}">
    <div class="hooke-guide" data-hooke-guide role="status" aria-atomic="true">
      <div class="hooke-progress"><strong data-hooke-step>${t(['Bước 1/3','Step 1/3'])}</strong><i aria-hidden="true"></i><span data-hooke-count>0/3</span></div>
      <div class="hooke-directions"><strong data-hooke-route>${t(['Lắp lò xo','Install the spring'])}</strong><span data-hooke-instruction>${t(['Chạm vào lò xo trên đế để đưa lên giá.','Tap the spring on the base to fit it to the stand.'])}</span></div>
      <button type="button" data-hooke-assemble>${t(['Lắp mẫu','Quick setup'])}</button>
    </div>
    <div class="hooke-rig" data-hooke-rig>
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
        <path class="hooke-stand" d="M70 18h90v10H82v287h-12z M48 315h227v10H48z"/>
        <path class="hooke-datum" d="M91 ${unloadedY}H289"/>
        <path class="hooke-stop" d="M175 ${yAt(stopMm)}h26v6h-26"/>
        <g class="hooke-ruler" data-hooke-ruler>
          <rect x="302" y="${yAt(-23)}" width="57" height="${226*scale}" rx="4"/>
          ${ticks}<path class="hooke-zero-line" d="M289 ${unloadedY}h70"/>
        </g>
        <text class="hooke-unit" x="312" y="44">cm</text>
        <path class="hooke-spring" data-hooke-spring/>
        <path class="hooke-pointer" data-hooke-pointer/>
        <path class="hooke-rack" data-hooke-rack/>
        <rect class="hooke-tray" x="12" y="337" width="396" height="45" rx="7"/>
      </svg>
      <button type="button" class="hooke-zero" role="slider" aria-orientation="vertical" aria-valuemin="-30" aria-valuemax="20" aria-label="${t(['Vạch 0 của thước','Ruler zero'])}" aria-describedby="hookeInstructions" data-hooke-zero>0</button>
      <button type="button" class="hooke-hook" data-hooke-hook>${t(['Móc treo','Hanger'])}</button>
      ${weightGrams.map(grams => `<button type="button" class="hooke-weight" aria-pressed="false" data-hooke-weight="${grams}">${grams} g</button>`).join('')}
    </div>
    <div class="hooke-panel">
      <div class="hooke-settings">
        <div class="hooke-action-grid"><button type="button" data-hooke-install></button><button type="button" data-hooke-zero-reset>${t(['Căn vạch 0','Set zero'])}</button></div>
        <div class="hooke-panel-controls" data-hooke-panel-controls>
          <h3>${t(['Chọn quả cân','Choose a weight'])}</h3>
          <div class="hooke-panel-weights">${weightGrams.map(grams=>`<button type="button" data-hooke-panel-weight="${grams}" data-hooke-spatial-weight="${grams}" aria-pressed="false">${grams} g</button>`).join('')}</div>
        </div>
        <div class="hooke-controls" data-hooke-spatial hidden>
          <label>${t(['Độ lệch vạch 0','Zero offset'])} <input data-hooke-offset type="number" min="-20" max="30" step="1"> mm</label>
        </div>
        <p class="hooke-formula"><strong>F = kΔℓ</strong><span>${t(['k = 24 N/m · g = 9,81 m/s²','k = 24 N/m · g = 9.81 m/s²'])}</span></p>
        <p id="hookeInstructions" class="hooke-help">${t(['Chạm quả cân để treo hoặc tháo. Bạn cũng có thể kéo từ khay tới móc. Kéo nền để xoay, cuộn để phóng to.', 'Tap a weight to hang or remove it, or drag it between the tray and hanger. Drag the background to orbit and scroll to zoom.'])}</p>
        <dl class="hooke-readouts">
          <div><dt>${t(['Số chỉ thước','Ruler reading'])}</dt><dd data-hooke-reading>—</dd></div>
          <div><dt>${t(['Trọng lượng tải','Load weight'])}</dt><dd data-hooke-force>—</dd></div>
        </dl>
        <p class="hooke-status" role="status" data-hooke-status></p>
      </div>
    </div>  </section>`;
  const q = selector => host.querySelector(selector);
  const rig = q('[data-hooke-rig]'), zero = q('[data-hooke-zero]'), ruler = q('[data-hooke-ruler]');
  const hanger = q('[data-hooke-hook]'), spring = q('[data-hooke-spring]'), pointer = q('[data-hooke-pointer]');
  const rack = q('[data-hooke-rack]');
  const install = q('[data-hooke-install]'), zeroReset=q('[data-hooke-zero-reset]'), reading = q('[data-hooke-reading]'), force = q('[data-hooke-force]'), status = q('[data-hooke-status]');
  const assemble=q('[data-hooke-assemble]'), guide=q('[data-hooke-guide]'), guideStep=q('[data-hooke-step]'), guideCount=q('[data-hooke-count]'), guideRoute=q('[data-hooke-route]'), guideInstruction=q('[data-hooke-instruction]');
  const weights = [...host.querySelectorAll('[data-hooke-weight]')];
  const offsetInput=q('[data-hooke-offset]'), spatialWeights=[...host.querySelectorAll('[data-hooke-panel-weight]')];
  let busy=false, redraw, chart=true, wide=false;
  let drag = null, selected = null, guidance = 'guided';

  function placeZero(offsetMm) {
    zero.style.top = positionPct(yAt(offsetMm),height);
    const positionMm = 0-offsetMm;
    zero.setAttribute('aria-valuenow',positionMm);
    zero.setAttribute('aria-valuetext',display.format(positionMm) + ' mm');
    ruler.setAttribute('transform',`translate(0,${offsetMm*scale})`);
  }

  function paint(state) {
    const {travelMm, forceN, rulerMm, status:level} = observeSpring(state);
    if (state.weights.includes(selected)) selected = null;
    const tipY = yAt(travelMm);
    let coil = `M${hangerX} 27v7`;
    for (let i = 1; i <= 20; i++) coil += `L${hangerX + (i%2 ? -11 : 11)} ${34 + (tipY-44)*i/21}`;
    coil += `L${hangerX} ${tipY-9}v9`;
    spring.setAttribute('d',state.springInstalled ? coil : '');
    pointer.setAttribute('d',state.springInstalled ? `M${hangerX} ${tipY}h130l-10 -5m10 5l-10 5` : '');
    rack.setAttribute('d',state.springInstalled ? `M${hangerX} ${tipY}v24l-8 5m8 -5l8 5` : '');
    hanger.style.top = positionPct(tipY-12,height);
    hanger.disabled = !state.springInstalled;
    install.textContent = t(state.springInstalled ? ['Tháo lò xo','Remove spring'] : ['Lắp lò xo','Install spring']);
    install.disabled = Boolean(state.weights.length);
    zero.disabled = !state.springInstalled || Boolean(state.weights.length);
    offsetInput.disabled=zero.disabled;
    offsetInput.value=state.zeroMm;
    for(const button of spatialWeights) button.setAttribute('aria-pressed',String(state.weights.includes(Number(button.dataset.hookeSpatialWeight ?? button.dataset.hookePanelWeight))));
    placeZero(state.zeroMm);
    weights.forEach((button,index) => {
      const grams = weightGrams[index];
      const slot = state.weights.indexOf(grams);
      const attached = slot !== -1;
      const left = attached ? `calc(${positionPct(hangerX,width)} + ${(slot-(state.weights.length-1)/2)*48}px)` : `${14+24*index}%`;
      button.style.left = left;
      button.style.top = positionPct(attached ? tipY+32 : trayY,height);
      button.dataset.attached = String(attached);
      button.setAttribute('aria-label',`${grams} g · ${t(attached ? ['Đang treo. Bấm để hạ xuống','Attached. Press to remove'] : ['Trong khay. Bấm để chọn','In tray. Press to select'])}`);
      button.setAttribute('aria-pressed',String(!attached && selected === grams));
    });
    reading.textContent = state.springInstalled ? rulerReading.format(rulerMm/10) + ' cm' : '—';
    force.textContent = state.springInstalled ? forceReading.format(forceN) + ' N' : '—';
    status.dataset.level = level;
    if (status.textContent !== t(copy[level])) status.textContent = t(copy[level]);
    const step = !state.springInstalled ? 1 : state.zeroMm !== 0 ? 2 : 3;
    const route = !state.springInstalled ? ['Lắp lò xo','Install the spring'] : state.zeroMm !== 0 ? ['Căn vạch 0','Align the zero mark'] : !state.weights.length ? ['Chọn quả cân','Choose a weight'] : level==='ready' ? ['Đọc số đo','Read the measurement'] : ['Kiểm tra thiết lập','Check the setup'];
    const instruction = !state.springInstalled ? ['Chạm vào lò xo trên đế để đưa lên giá.','Tap the spring on the base to fit it to the stand.'] : state.zeroMm !== 0 ? ['Kéo vạch 0 ngang với kim chỉ khi chưa treo tải.','Drag the zero mark to the pointer before adding a load.'] : !state.weights.length ? ['Chạm một quả cân hoặc kéo từ khay vào móc treo.','Tap a mass or drag it onto the hanger.'] : level==='ready' ? ['Lò xo đã cân bằng. Đọc Δℓ và F rồi ghi số đo.','The spring is at equilibrium. Read Δℓ and F, then record the reading.'] : copy[level];
    guideStep.textContent=t([`Bước ${step}/3`,`Step ${step}/3`]);
    guideRoute.textContent=t(route); guideInstruction.textContent=t(instruction);
    const completed = Math.min(3,(state.springInstalled?1:0)+(state.zeroMm===0?1:0)+(state.weights.length?1:0));
    guideCount.textContent=`${completed}/3`;
    guide.style.setProperty('--hooke-progress', `${completed / 3 * 100}%`);
    guide.dataset.level=level;
    if (busy) {
      guideInstruction.textContent=t(['Chờ dụng cụ vào vị trí rồi đọc số đo.','Wait for the apparatus to settle.']);
      status.textContent=guideInstruction.textContent;
      reading.textContent=force.textContent='…';
    }
    install.disabled = busy || Boolean(state.weights.length);
    zeroReset.disabled = offsetInput.disabled = busy || zero.disabled;
    assemble.disabled = busy || Boolean(state.weights.length);
    for (const button of spatialWeights) button.disabled=busy;
  }

  function guard(state, action) {
    if (guidance !== 'guided' || !action || action.type !== 'hang') return null;
    if (state.springInstalled && state.zeroMm !== 0) return {message:copy.misaligned};
    return null;
  }

  function setGuidance(value) {
    guidance = value;
    paint(getState());
  }

  function choose(type, grams) {
    if (dispatch({type, grams})) selected = null;
    paint(getState());
  }

  function diagramPoint(event) {
    const bounds = rig.getBoundingClientRect();
    return {
      x:(event.clientX-bounds.left)*width/bounds.width,
      y:(event.clientY-bounds.top)*height/bounds.height
    };
  }

  function start(event, grams) {
    if (event.button !== 0 || drag) return;
    const origin = diagramPoint(event);
    drag = {id:event.pointerId, grams, origin, zeroMm:getState().zeroMm, moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function preview(event) {
    if (drag?.id !== event.pointerId) return;
    const point = diagramPoint(event);
    drag.moved ||= Math.hypot(point.x-drag.origin.x,point.y-drag.origin.y) > 5;
    if (!drag.moved) return;
    if (drag.grams === undefined) placeZero(clampZero(drag.zeroMm+(point.y-drag.origin.y)/scale));
    else {
      const button = event.currentTarget;
      button.dataset.dragging = 'true';
      button.style.left = positionPct(point.x,width);
      button.style.top = positionPct(point.y,height);
    }
  }

  const suppressClick = new WeakSet();
  function finish(event) {
    if (drag?.id !== event.pointerId) return;
    const token = drag;
    drag = null;
    const button = event.currentTarget;
    delete button.dataset.dragging;
    if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
    if (event.type !== 'pointerup' || !token.moved) {
      paint(getState());
      return;
    }
    suppressClick.add(button);
    const {x,y} = diagramPoint(event);
    const state = getState();
    if (token.grams === undefined) {
      const zeroMm = clampZero(token.zeroMm+(y-token.origin.y)/scale);
      if (zeroMm !== state.zeroMm) dispatch({type:'zero',zeroMm});
    } else if (x >= 12 && x <= 408 && Math.abs(y-trayY) <= 24) {
      if (state.weights.includes(token.grams)) choose('return',token.grams);
    } else {
      const tipY = yAt(observeSpring(state).travelMm);
      if (x >= 25 && x <= 220 && Math.abs(y-tipY) <= 32) choose('hang', token.grams);
      else dispatch({type:'invalid-drop'});
    }
    paint(getState());
  }

  for (const button of [zero,...weights]) {
    on(button,'pointerdown',event => {
      suppressClick.delete(button);
      start(event,button === zero ? undefined : Number(button.dataset.hookeWeight));
    });
    on(button,'pointermove',preview);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) on(button,type,finish);
  }
  for (const button of weights) on(button,'click',event => {
    if (suppressClick.delete(button) && event.detail > 0) return;
    const grams = Number(button.dataset.hookeWeight);
    if (getState().weights.includes(grams)) choose('return',grams);
    else {
      selected = selected === grams ? null : grams;
      paint(getState());
    }
  });
  on(zero,'keydown',event => {
    const steps = {ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1,PageUp:-5,PageDown:5};
    if (drag || !Object.hasOwn(steps,event.key)) return;
    event.preventDefault();
    const old = getState().zeroMm;
    const zeroMm = clampZero(old+steps[event.key]);
    if (old !== zeroMm) dispatch({type:'zero',zeroMm});
  });
  on(install,'click',() => { dispatch({type:'spring'}); paint(getState()); });
  on(zeroReset,'click',() => { if(getState().springInstalled && !getState().weights.length){ dispatch({type:'zero',zeroMm:0}); paint(getState()); } });
  on(assemble,'click',() => { const s=getState(); if(!s.springInstalled) dispatch({type:'spring'}); const next=getState(); if(next.springInstalled&&!next.weights.length) dispatch({type:'zero',zeroMm:0}); paint(getState()); });
  on(hanger,'click',() => choose(selected === null ? 'choose' : 'hang',selected));
  on(offsetInput,'change',()=>{
    const zeroMm = Number.isFinite(offsetInput.valueAsNumber)?offsetInput.valueAsNumber:null;
    if(!dispatch({type:'zero',zeroMm})) paint(getState());
  });
  for(const button of spatialWeights) on(button,'click',()=>{
    const grams=Number(button.dataset.hookeSpatialWeight ?? button.dataset.hookePanelWeight);
    choose(getState().weights.includes(grams)?'return':'hang',grams);
  });
  return {
    paint,
    guard,
    setGuidance,
    getReadings,
    setBusy(value){
      if(busy===value)return;
      busy=value;
      host.dataset.hookeMoving=String(busy);
      paint(getState());
      refreshState?.();
    },
    isBusy:()=>busy,
    setGraph(visible,widen){chart=visible;wide=widen;redraw?.();},
    graph:()=>({chart,wide}),
    updateReadings(){redraw?.();},
    connectPanel(fn){redraw=fn;},
    setSpatialMode(enabled) {q('[data-hooke-spatial]').hidden=!enabled;},
    destroy() {controller.abort();}
  };
}

export const practice = {
  id:'hooke',
  sessionTools:true,
  defaultGuidance:'guided',
  name:['Đo độ cứng của lò xo','Measure spring stiffness'],
  prompt:['Lắp lò xo, căn vạch 0 khi chưa có tải rồi treo các quả cân. Đọc độ dãn và lực kéo ở trạng thái cân bằng.', 'Install the spring, align the zero mark with no load, and hang weights. Read extension and pulling force at equilibrium.'],
  task:['Lấy ít nhất ba số đo. Vẽ lực F theo độ dãn Δℓ và lấy độ dốc để xác định độ cứng k. Hạ bớt tải và kiểm tra số đo khi lặp lại.', 'Take at least three readings. Plot force F against extension Δℓ and use the slope to find stiffness k. Remove some weight and check whether the reading repeats.'],
  limitations:['Bàn biểu diễn cân bằng tĩnh. Bỏ qua khối lượng móc. Lực do quả cân là mg với g = 9,81 m/s². Thước chia 1 mm, đồng hồ tải chia 0,1 N. Chuyển động lắp chỉ để minh họa. Chốt chặn giới hạn hành trình ở 17 cm.', 'The bench shows static equilibrium. Hanger mass is neglected. The weights exert mg with g = 9.81 m/s². The ruler reads to 1 mm and the dial to 0.1 N. Assembly motion is illustrative. The travel stop is at 17 cm.'],
  columns:[
    {key:'forceN',label:['Lực kéo F','Pulling force F'],unit:'N'},
    {key:'extensionM',label:['Độ dãn Δℓ','Extension Δℓ'],unit:'m'},
    {key:'addedMassKg',label:['Khối lượng quả cân','Added mass'],unit:'kg'}
  ],
  initial, validate, apply, measure, mount
};
