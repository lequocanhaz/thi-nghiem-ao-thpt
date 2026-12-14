import {sampleOscillator, seekSeconds, oscillatorFrame} from './oscillation-phase.js?v=125';
export {sampleOscillator};

const reachM = .1;
export const oscillatorTravelM = reachM;
const minimumPullM = .001;
const timeLimitS = 120;
const runtimeByState = new WeakMap();
const setting = {
  massKg: {min:.1, max:1.5, step:.05},
  stiffnessNPerM: {min:5, max:40, step:.5}
};
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const isTime = value => inRange(value, 0, timeLimitS);
const velocityRate = ({massKg, stiffnessNPerM}) => Math.sqrt(stiffnessNPerM / massKg);

function fullCycles(state, startS, endS) {
  return Math.floor((endS - startS) * velocityRate(state) / (2 * Math.PI) + 1e-9);
}

function elapsedReading(startS, endS) {
  return Math.round((endS - startS) * 100) / 100;
}

const initial = () => ({massKg:.5, stiffnessNPerM:10, heldM:.08, released:false, startS:null, result:null});

function validate(state) {
  if (!state || typeof state !== 'object') return false;
  const {massKg, stiffnessNPerM, heldM, released, startS, result} = state;
  if (!inRange(massKg, setting.massKg.min, setting.massKg.max)
      || !inRange(stiffnessNPerM, setting.stiffnessNPerM.min, setting.stiffnessNPerM.max)
      || !inRange(heldM, -reachM, reachM) || typeof released !== 'boolean') return false;
  if (!released) return startS === null && result === null;
  if (Math.abs(heldM) < minimumPullM) return false;
  if (startS !== null) return isTime(startS) && result === null;
  return result === null || (typeof result === 'object' && isTime(result.startS)
    && isTime(result.endS) && result.endS > result.startS
    && fullCycles(state, result.startS, result.endS) >= 1);
}

function measure(state) {
  if (!validate(state) || !state.result) return null;
  const {startS, endS} = state.result;
  const cycles = fullCycles(state, startS, endS);
  // The watch captures a timestamp each time the mass returns to its starting phase.
  const lastCrossingS = startS + cycles * (2 * Math.PI / velocityRate(state));
  const durationS = elapsedReading(startS, lastCrossingS);
  return {massKg:state.massKg, stiffnessNPerM:state.stiffnessNPerM,
    amplitudeCm:Math.abs(state.heldM) * 100, durationS, cycles, meanPeriodS:durationS / cycles};
}

const reject = (vi, en) => ({message:[vi,en]});
function apply(state, action) {
  if (!validate(state) || !action || typeof action !== 'object') {
    return reject('Thiết lập con lắc không hợp lệ.', 'The oscillator setup is invalid.');
  }
  switch (action.type) {
    case 'pull':
      if (!inRange(action.value, -reachM, reachM)) return reject('Chỉ kéo vật trong khoảng ±10 cm.', 'Pull the mass within ±10 cm.');
      return {state:{...state, heldM:action.value, released:false, startS:null, result:null}};
    case 'setting': {
      const limits = Object.hasOwn(setting, action.key) && setting[action.key];
      if (!limits || !inRange(action.value, limits.min, limits.max)) {
        return reject('Giá trị của dụng cụ nằm ngoài miền cho phép.', 'The apparatus setting is outside its range.');
      }
      return {state:{...state, [action.key]:action.value, released:false, startS:null, result:null}};
    }
    case 'release':
      if (Math.abs(state.heldM) < minimumPullM) return reject('Kéo vật lệch vị trí cân bằng ít nhất 0,1 cm rồi thả.', 'Pull the mass at least 0.1 cm from equilibrium before releasing.');
      return {state:{...state, released:true, startS:null, result:null}};
    case 'start-watch':
      if (!state.released || state.startS !== null || !isTime(action.timeS) || action.timeS >= timeLimitS) {
        return reject('Thả vật rồi mới bấm giờ.', 'Release the mass before starting the watch.');
      }
      return {state:{...state, startS:action.timeS, result:null}};
    case 'stop-watch':
      if (!isTime(state.startS) || !isTime(action.timeS) || action.timeS <= state.startS
          || fullCycles(state, state.startS, action.timeS) < 1) {
        return reject('Chờ ít nhất một vòng trọn rồi chốt số đo.', 'Wait for at least one full cycle before stopping the watch.');
      }
      return {state:{...state, startS:null, result:{startS:state.startS,endS:action.timeS}}};
    default:
      return reject('Thao tác này không thuộc bàn con lắc.', 'This action is unavailable on the oscillator bench.');
  }
}

const restX = 360;
const rangeX = 185;
const railY = 145;
const pixelsAt = meters => restX + meters * rangeX / reachM;
const clampPull = meters => Math.round(1000 * Math.max(-reachM, Math.min(reachM, meters))) / 1000;

function railMarkup(eqLabel) {
  const ticks = [-10,-5,0,5,10].map(cm => {
    const x = pixelsAt(cm / 100);
    return `<path d="M ${x} 191 v 10"/><text x="${x}" y="220" text-anchor="middle">${cm > 0 ? '+' : ''}${cm}</text>`;
  }).join('');
  return `<svg class="osc-rail-diagram" viewBox="0 0 640 233" aria-hidden="true">
    <path class="osc-equilibrium" d="M ${restX} 35 V 190"/>
    <text class="osc-equilibrium-label" x="${restX}" y="44" text-anchor="middle">${eqLabel}</text>
    <path class="osc-track" d="M 45 176 H 601 M 80 176 V 184 M 575 176 V 184"/>
    <path class="osc-wall" d="M 48 103 V 176 M 30 109 L 48 103 M 30 122 L 48 116 M 30 135 L 48 129 M 30 148 L 48 142 M 30 161 L 48 155 M 30 174 L 48 168"/>
    <path class="osc-spring" d=""/>
    <g class="osc-ruler"><path d="M 155 191 H 575"/>${ticks}<text x="581" y="219">cm</text></g>
  </svg>`;
}

function settingMarkup(t, key, label, unit) {
  const {min,max,step} = setting[key];
  return `<label class="osc-setting"><span>${t(label)} <output data-setting-value="${key}"></output> ${unit}</span>
    <input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}"></label>`;
}

const coilPoints = Array.from({length:132}, (_, index) => {
  const fraction = (index + 1) / 132;
  return {fraction,y:(railY + 12 * Math.sin(fraction * 22 * Math.PI)).toFixed(2)};
});
function coilPath(endX) {
  const width = endX - 62;
  let path = `M 48 ${railY} L 62 ${railY}`;
  for (const {fraction,y} of coilPoints) path += `L ${(62 + width * fraction).toFixed(2)} ${y} `;
  return path + `L ${endX + 8} ${railY}`;
}

function mount(host, {getState, dispatch, t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  host.classList.add('practice-oscillation');
  host.innerHTML = `<div class="osc-visual">
    <div class="osc-rail" data-osc-rail>
      ${railMarkup(t(['Cân bằng','Equilibrium']))}
      <button class="osc-mass" type="button" data-osc-mass aria-label="${t(['Khối nặng. Kéo trên ray hoặc dùng phím mũi tên, rồi thả.','Mass. Drag on the rail or use arrow keys, then release.'])}"><span aria-hidden="true">m</span></button>
    </div>
    <figure class="osc-phase">
      <figcaption>${t(['Vòng tròn pha','Phase circle'])}</figcaption>
      <svg viewBox="0 0 168 136" aria-hidden="true">
        <path class="osc-dial-axis" d="M 15 66 H 150 M 84 14 V 116"/>
        <circle class="osc-dial-ring" cx="84" cy="66" r="47"/>
        <path class="osc-phase-reference" data-osc-reference d="" hidden/>
        <path class="osc-phase-projection" data-osc-projection d=""/>
        <path class="osc-phase-vector" data-osc-vector d=""/>
        <circle class="osc-phase-point" data-osc-point cx="84" cy="66" r="5"/>
        <circle class="osc-phase-shadow" data-osc-shadow cx="84" cy="66" r="3"/>
        <text x="94" y="16">x</text>
      </svg>
    </figure>
  </div>
  <div class="osc-console">
    <div class="osc-controls">
      <label class="osc-setting"><span>${t(['Li độ đặt vật','Launch displacement'])} <output data-osc-held></output> cm</span>
        <input type="range" data-osc-pull min="-10" max="10" step=".1"></label>
      ${settingMarkup(t,'massKg',['Khối lượng','Mass'],'kg')}
      ${settingMarkup(t,'stiffnessNPerM',['Độ cứng lò xo','Spring constant'],'N/m')}
      <div class="osc-actions">
        <button type="button" data-osc-release>${t(['Thả vật','Release mass'])}</button>
        <button type="button" data-osc-pause hidden>${t(['Tạm dừng','Pause'])}</button>
      </div>
    </div>
    <div class="osc-watch" role="group" aria-label="${t(['Đồng hồ bấm giây','Stopwatch'])}">
      <div class="osc-watch-values">
        <span>${t(['Thời gian đo','Measured elapsed time'])}<strong><output data-osc-elapsed aria-live="off">0</output> s</strong></span>
        <span>${t(['Vòng trọn từ lúc bấm','Full cycles since start'])}<strong><output data-osc-cycles aria-live="off">0</output></strong></span>
      </div>
      <div class="osc-actions">
        <button type="button" data-osc-start>${t(['Bấm giờ','Start stopwatch'])}</button>
        <button type="button" data-osc-stop hidden>${t(['Chốt số đo','Stop stopwatch'])}</button>
      </div>
      <p data-osc-status aria-live="polite"></p>
    </div>
  </div>`;
  const $ = selector => host.querySelector(selector);
  const visual = $('.osc-visual');
  const rail = $('[data-osc-rail]');
  const mass = $('[data-osc-mass]');
  const releaseButton = $('[data-osc-release]');
  const pauseButton = $('[data-osc-pause]');
  const startButton = $('[data-osc-start]');
  const stopButton = $('[data-osc-stop]');
  const pullControl = $('[data-osc-pull]');
  const settings = Object.keys(setting).map(key => ({
    key, input:$('[data-setting="' + key + '"]'), value:$('[data-setting-value="' + key + '"]')
  }));
  const spring = $('.osc-spring');
  const reference = $('[data-osc-reference]');
  const vector = $('[data-osc-vector]');
  const projection = $('[data-osc-projection]');
  const phasePoint = $('[data-osc-point]');
  const phaseShadow = $('[data-osc-shadow]');
  const status = $('[data-osc-status]');
  const elapsed = $('[data-osc-elapsed]');
  const cycles = $('[data-osc-cycles]');
  const held = $('[data-osc-held]');
  const controller = new AbortController();
  const motionListeners = new Set();
  const frameListeners = new Set();
  const traces = {v:false, a:false};
  let terminalPhase=false, shell;
  function presentFrame(state, seconds) {
    for(const listener of frameListeners) listener(state, seconds, terminalPhase);
  }
  const notifyMotion = () => motionListeners.forEach(listener => listener());
  const on = (node, event, listener) => node.addEventListener(event, listener, {signal:controller.signal});
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']), {maximumFractionDigits:3});
  const watchFormat = new Intl.NumberFormat(t(['vi-VN','en-US']), {minimumFractionDigits:2,maximumFractionDigits:2});
  const text = (node, value) => { if (node.textContent !== String(value)) node.textContent = value; };

  let running = false, repeat = false;
  let beganAt = 0;
  let priorS = 0;
  let hasRun = false;
  let frame = 0;
  let drag = null;
  let springEndOffset = 52;
  let paintedState;

  const time = (stamp = labTime.performance.now()) => Math.min(timeLimitS, priorS + (running ? Math.max(0, stamp - beganAt) / 1000 : 0));
  const xy = (state, phaseS) => {
    const phase = oscillatorFrame(state,phaseS);
    const radius = 47 * phase.A / (100 * reachM);
    return [84 + radius * Math.cos(2*Math.PI*phase.p), 66 - radius * Math.sin(2*Math.PI*phase.p)];
  };

  function draw(state, timeS) {
    const diagramState = drag ? {...state, heldM:drag.heldM} : state;
    const diagramTime = drag ? 0 : timeS;
    const startS = hasRun ? state.startS : null;
    if (!visual.hidden) {
      const {positionM} = sampleOscillator(diagramState, diagramTime);
      const x = pixelsAt(positionM);
      spring.setAttribute('d', coilPath(x - springEndOffset));
      mass.style.left = (x / 640 * 100) + '%';
      const [phaseX,phaseY] = xy(diagramState, diagramTime);
      vector.setAttribute('d', `M 84 66 L ${phaseX} ${phaseY}`);
      projection.setAttribute('d', `M ${phaseX} ${phaseY} H 84`);
      phasePoint.setAttribute('cx', phaseX);
      phasePoint.setAttribute('cy', phaseY);
      phaseShadow.setAttribute('cx', 84);
      phaseShadow.setAttribute('cy', phaseY);
      reference.toggleAttribute('hidden', startS === null);
      if (startS !== null) {
        const [guideX,guideY] = xy(state,startS);
        reference.setAttribute('d', `M 84 66 L ${guideX} ${guideY}`);
      }
    }
    presentFrame(diagramState, diagramTime);
    const interval = state.result ?? (startS === null ? null : {startS,endS:Math.max(startS,timeS)});
    const durationS = state.result ? measure(state).durationS : interval ? elapsedReading(interval.startS, interval.endS) : 0;
    text(elapsed, watchFormat.format(durationS));
    text(cycles, interval ? fullCycles(state, interval.startS, interval.endS) : 0);
    text(held, format.format((drag ? drag.heldM : state.heldM) * 100));
  }

  function paint(state) {
    paintedState = state;
    const timing = state.startS !== null && priorS < timeLimitS;
    const locked = running || timing;
    for (const {key,input,value} of settings) {
      input.value = state[key];
      input.disabled = locked;
      text(value, format.format(state[key]));
    }
    pullControl.value = state.heldM * 100;
    pullControl.disabled = locked;
    mass.disabled = locked;
    releaseButton.hidden = running || timing;
    releaseButton.textContent = hasRun ? t(['Thả lại','Release again']) : t(['Thả vật','Release mass']);
    pauseButton.hidden = !hasRun || priorS >= timeLimitS;
    pauseButton.textContent = running ? t(['Tạm dừng','Pause']) : t(['Tiếp tục','Resume']);
    startButton.hidden = hasRun && state.startS !== null;
    startButton.disabled = !running || !state.released || priorS >= timeLimitS;
    stopButton.hidden = !hasRun || state.startS === null;
    text(status, state.result ? t(['Đã chốt đến lần trở lại vạch pha gần nhất. Ghi số đo vào sổ tay.', 'Captured through the last return to the starting phase. Record it in the notebook.'])
      : running && state.startS !== null ? t(['Dừng sát lúc kim pha quay lại vạch màu cam.', 'Stop when the phase hand returns to the orange mark.'])
      : running ? t(['Chọn thời điểm bắt đầu bấm giờ.', 'Choose when to start the stopwatch.'])
      : hasRun ? t(['Đồng hồ mô phỏng đã tạm dừng.', 'The simulation clock is paused.'])
      : t(['Kéo vật rồi thả hoặc chọn Chạy.', 'Drag and release the mass or select Play.']));
    draw(state, time());
  }

  function pause(stampS = time()) {
    if (!running) return;
    priorS = stampS;
    running = false;
    labTime.cancelAnimationFrame(frame);
    frame = 0;
    paint(getState());
    notifyMotion();
  }

  function animate(stamp) {
    const state=getState();
    let timeS = time(stamp);
    // Repeat a three-period trace. A stopwatch measurement has its own
    // continuous time origin and must never be wrapped mid-measurement.
    const span=6*Math.PI/velocityRate(state);
    if(repeat && state.startS===null && timeS>=span){
      priorS=timeS%span;
      beganAt=stamp;
      timeS=priorS;
    }
    if (timeS >= timeLimitS) {
      pause();
      return;
    }
    draw(getState(), timeS);
    frame = labTime.requestAnimationFrame(animate);
  }

  function resume() {
    terminalPhase=false;
    beganAt = labTime.performance.now();
    running = true;
    frame = labTime.requestAnimationFrame(animate);
    paint(getState());
    notifyMotion();
  }

  function resetPosition() {
    terminalPhase=false;
    hasRun = false;
    priorS = 0;
  }

  function operate(action) {
    const accepted = dispatch(action);
    if (!accepted) {
      const error = apply(getState(), action).message;
      if (error) text(status, t(error));
    }
    return accepted;
  }
  function release(focusPause = true) {
    if (running || !operate({type:'release'})) return false;
    hasRun = true;
    terminalPhase=false;
    priorS = 0;
    resume();
    if (focusPause) pauseButton.focus({preventScroll:true});
    return true;
  }

  function releaseFrom(value, focusPause = false) {
    if (running || drag || !Number.isFinite(value)) return false;
    const heldM = clampPull(value);
    // The dispatcher paints immediately. Start the new pull at rest rather
    // than drawing one stale frame at the previous trial's phase.
    const previous={priorS,hasRun,terminalPhase};
    resetPosition();
    if (!dispatch({type:'pull',value:heldM})) {
      ({priorS,hasRun,terminalPhase}=previous);
      return false;
    }
    if (Math.abs(heldM) >= minimumPullM && release(focusPause)) return true;
    paint(getState());
    notifyMotion();
    return true;
  }

  function togglePlayback() {
    if(running) return pause();
    if(!hasRun || priorS>=timeLimitS) return release(false);
    if(!getState().released && !operate({type:'release'})) return;
    resume();
  }

  function seek(turn) {
    const current=getState();
    if(!current.heldM || current.startS!==null || !Number.isFinite(turn)) return false;
    pause();
    terminalPhase=turn===1;
    priorS=seekSeconds(current,turn);
    hasRun=true;
    paint(current);
    notifyMotion();
    return true;
  }

  on(releaseButton,'click',() => release());
  on(pauseButton,'click',togglePlayback);
  on(startButton,'click',() => {
    if (operate({type:'start-watch',timeS:time()})) stopButton.focus({preventScroll:true});
  });
  on(stopButton,'click',() => {
    const stampS=time();
    if (operate({type:'stop-watch',timeS:stampS})) {
      pause(stampS);
      host.closest('.practice-workspace')?.querySelector('[data-practice-action=record]')?.focus({preventScroll:true});
    }
  });
  on(pullControl,'input',() => {
    resetPosition();
    dispatch({type:'pull',value:clampPull(Number(pullControl.value) / 100)});
  });
  for (const {key,input} of settings) on(input,'input',() => {
    resetPosition();
    dispatch({type:'setting',key,value:Number(input.value)});
  });

  on(mass,'click',event => { if (event.detail === 0) release(); });
  on(mass,'keydown',event => {
    if (event.key === 'Escape' && drag) {
      event.preventDefault();
      cancelDrag();
    }
    if (mass.disabled || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? .01 : .001;
    const initialPosition = sampleOscillator(getState(), time()).positionM;
    resetPosition();
    dispatch({type:'pull',value:clampPull(initialPosition + (event.key === 'ArrowRight' ? step : -step))});
  });
  on(mass,'pointerdown',event => {
    if (mass.disabled || drag || event.button !== 0) return;
    const state = getState();
    const startM = sampleOscillator(state, time()).positionM;
    drag = {pointerId:event.pointerId, startX:event.clientX, startM, heldM:startM};
    mass.setPointerCapture(event.pointerId);
    mass.classList.add('is-grabbed');
  });
  on(mass,'pointermove',event => {
    if (event.pointerId !== drag?.pointerId) return;
    drag.heldM = pointerPosition(event);
    draw(getState(), time());
  });
  on(mass,'pointerup',event => {
    if (event.pointerId !== drag?.pointerId) return;
    const startX = drag.startX;
    const heldM = pointerPosition(event);
    cancelDrag();
    if (Math.abs(event.clientX - startX) < 3) return;
    releaseFrom(heldM, true);
  });
  function pointerPosition(event) {
    const scale = rail.getBoundingClientRect().width || 1;
    return clampPull(drag.startM + (event.clientX - drag.startX) / scale * 640 / rangeX * reachM);
  }
  function cancelDrag() {
    if (!drag) return;
    const {pointerId} = drag;
    drag = null;
    mass.classList.remove('is-grabbed');
    if (mass.hasPointerCapture(pointerId)) mass.releasePointerCapture(pointerId);
    draw(getState(), time());
  }
  on(mass,'pointercancel',cancelDrag);
  on(mass,'lostpointercapture',cancelDrag);
  on(document,'visibilitychange',() => { if (document.hidden) { cancelDrag(); pause(); } });
  function resizeRail() {
    const width = rail.clientWidth;
    if (!width) return;
    springEndOffset = mass.offsetWidth / width * 320;
    mass.style.setProperty('--osc-block-height', (width * 56 / 640) + 'px');
    draw(getState(),time());
  }
  const resize = new ResizeObserver(resizeRail);
  resize.observe(rail);
  const visibility = new MutationObserver(() => {
    if (!visual.hidden) draw(getState(),time());
  });
  visibility.observe(visual,{attributes:true,attributeFilter:['hidden']});

  // A locale redraw remounts the view with the same logical state object.
  // A new trial or imported session gets its own clock.
  const current = getState();
  const previousClock = runtimeByState.get(current);
  if (previousClock || current.released) {
    hasRun = true;
    priorS = previousClock?.seconds ?? current.result?.endS ?? current.startS ?? 0;
    if(previousClock){
      terminalPhase=previousClock.terminalPhase;
      Object.assign(traces,previousClock.traces);
      hasRun=previousClock.hasRun;
      runtimeByState.delete(current);
    }
  }
  if (previousClock?.running && priorS < timeLimitS) resume();
  else paint(current);
  return {paint, releaseFrom, pause, togglePlayback, seek, traces,
    connectView(view) { shell=view; },
    setSpatialMode(enabled) {
      const controls=$('.osc-console');
      if(enabled) shell.querySelector('.practice-auxiliary').before(controls);
      else host.append(controls);
    },
    dockedPlot:()=>true,
    onFrame(listener) {
      frameListeners.add(listener);
      return ()=>frameListeners.delete(listener);
    },
    getMotion: () => ({state:getState(),timeS:time(),running,terminalPhase}),
    setReplay(enabled){repeat=enabled;},
    onMotionChange(listener) {
      motionListeners.add(listener);
      return () => motionListeners.delete(listener);
    },
    destroy() {
      runtimeByState.set(paintedState, {seconds:time(),running,hasRun,traces,terminalPhase});
      frameListeners.clear();
      controller.abort();
      resize.disconnect();
      visibility.disconnect();
      labTime.cancelAnimationFrame(frame);
      motionListeners.clear();
      drag = null;
    }
  };
}

export const practice = {
  id:'oscillation',
  name:['Thực hành con lắc lò xo','Spring oscillator practical'],
  prompt:['Kéo M để xem pha, kéo vật rồi thả để đo chu kì. Bật vận tốc hoặc gia tốc để so sánh trên băng giấy.', 'Drag M to inspect the phase. Pull and release the mass to measure its period. Select velocity or acceleration on the paper to compare phases.'],
  task:['Bấm giờ trong khi vật đang chạy. Chờ kim pha trở lại vạch màu cam khoảng ba lần, chốt rồi ghi số đo. Lặp lại với khối lượng khác và giữ độ cứng lò xo.', 'Start the stopwatch while the mass is moving. Wait for the phase hand to return to the orange mark about three times, stop the watch, then record. Repeat with a different mass and the same spring constant.'],
  limitations:['Bỏ qua ma sát. Với mỗi cặp m và k, mốc 0 trùng với vị trí cân bằng của vật. Li độ x = A sin φ. Pha tính bằng radian, khi thả ở +A thì φ₀ = π/2. Vận tốc sớm pha π/2, gia tốc ngược pha với li độ. Mỗi đường chuẩn hóa được chia cho biên độ riêng. Khi chốt, đồng hồ hiển thị thời gian từ lúc bấm đến lần qua vạch pha gần nhất, theo độ chia 0,01 s.', 'Friction is neglected. For each m and k, zero marks the equilibrium position. Displacement is x = A sin φ. Phase is in radians and starts at π/2 for a release at +A. Velocity leads displacement by π/2, acceleration by π. Each normalized trace is divided by its own amplitude. When stopped, the watch displays time from the start to the most recent crossing of the reference phase, to 0.01 s.'],
  columns:[
    {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
    {key:'meanPeriodS',label:['Chu kì đo được','Measured period'],unit:'s'},
    {key:'stiffnessNPerM',label:['Độ cứng','Spring constant'],unit:'N/m'},
    {key:'amplitudeCm',label:['Biên độ','Amplitude'],unit:'cm'},
    {key:'durationS',label:['Thời gian đo','Elapsed time'],unit:'s'},
    {key:'cycles',label:['Số vòng','Cycles'],unit:''}
  ],
  initial, validate, measure, apply, mount
};
