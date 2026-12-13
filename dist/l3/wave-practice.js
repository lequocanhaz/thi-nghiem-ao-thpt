const stringLengthM = 3;
const linearDensityKgPerM = 0.04;
const amplitudeM = 0.012;
const detectorLimitsMm = {first:300, last:2800, step:50, initial:1500};
export {stringLengthM,detectorLimitsMm};
const tensionsMilliN = [40, 90, 160];
const frequenciesHz = [2, 3, 4];
const initial = () => ({detectorMm:null, tensionMilliN:90, frequencyHz:3, phase:'setup'});
const say = {
  invalid: ['Thao tác này không phù hợp với trạng thái của bàn.', 'This action does not fit the current setup.'],
  busy: ['Chờ đầu dò chốt số đo hoặc dừng phép đo trước khi đổi thiết lập.', 'Wait for the detector to finish or stop the measurement before changing the setup.'],
  place: ['Gắn đầu dò lên vạch từ 0,30 đến 2,80 m.', 'Attach the detector to a mark from 0.30 to 2.80 m.'],
  early: ['Đầu dò chưa nhận được đỉnh thứ hai.', 'The second crest has not reached the detector.'],
  complete: ['Đầu dò đã nhận hai đỉnh. Đọc đồng hồ rồi ghi số đo.', 'The detector has received both crests. Read the timer and record the reading.']
};

function detectorIsValid(mm) {
  const {first,last,step} = detectorLimitsMm;
  return Number.isInteger(mm) && mm >= first && mm <= last && (mm - first) % step === 0;
}

function validate(state) {
  return state !== null && typeof state === 'object' && !Array.isArray(state) && Object.keys(state).length === 4
    && tensionsMilliN.includes(state.tensionMilliN) && frequenciesHz.includes(state.frequencyHz)
    && (detectorIsValid(state.detectorMm) || (state.detectorMm === null && state.phase === 'setup'))
    && ['setup','running','captured'].includes(state.phase);
}

export function waveSpeedMPerS(tensionMilliN) {
  return Math.sqrt(tensionMilliN / 1000 / linearDensityKgPerM);
}

// The source returns smoothly to rest after two cycles. The waveform at x is its retarded input.
export function stringDisplacementM(state, positionM, timeS) {
  const phase = state.frequencyHz * (timeS - positionM / waveSpeedMPerS(state.tensionMilliN));
  return phase > 0 && phase < 2 ? amplitudeM * Math.sin(Math.PI * phase) ** 2 : 0;
}

export function detectorTimes(state) {
  const firstAtSourceS = 0.5 / state.frequencyHz;
  const travelS = state.detectorMm / 1000 / waveSpeedMPerS(state.tensionMilliN);
  const firstAtDetectorS = firstAtSourceS + travelS;
  return {firstAtSourceS, firstAtDetectorS, secondAtDetectorS:firstAtDetectorS + 1/state.frequencyHz};
}

function measure(state) {
  if (!validate(state) || state.phase !== 'captured') return null;
  const times = detectorTimes(state);
  const distanceM = state.detectorMm / 1000;
  const travelTimeS = Math.round((times.firstAtDetectorS - times.firstAtSourceS) * 1000) / 1000;
  const periodS = Math.round((times.secondAtDetectorS - times.firstAtDetectorS) * 1000) / 1000;
  const measuredSpeed = distanceM / travelTimeS;
  return {distanceM, travelTimeS, speedMPerS:Number(measuredSpeed.toFixed(2)),
    periodS, wavelengthM:Number((measuredSpeed * periodS).toFixed(2)), tensionN:state.tensionMilliN/1000};
}

function apply(state, action) {
  if (!validate(state) || !action) return {message:say.invalid};
  if (action.type === 'capture') {
    if (state.phase !== 'running') return {message:say.invalid};
    const arrival = detectorTimes(state).secondAtDetectorS;
    if (!Number.isFinite(action.elapsedS) || action.elapsedS < arrival || action.elapsedS > arrival + 1) return {message:say.early};
    return {state:{...state, phase:'captured'}, message:say.complete};
  }
  if (action.type === 'stop') {
    return state.phase === 'running' ? {state:{...state, phase:'setup'}} : {message:say.invalid};
  }
  if (state.phase === 'running') return {message:say.busy};
  switch (action.type) {
    case 'attach-detector':
      return detectorIsValid(action.detectorMm)
        ? {state:{...state, detectorMm:action.detectorMm, phase:'setup'}} : {message:say.place};
    case 'detach-detector':
      return {state:{...state, detectorMm:null, phase:'setup'}};
    case 'set-tension':
      return tensionsMilliN.includes(action.tensionMilliN)
        ? {state:{...state, tensionMilliN:action.tensionMilliN, phase:'setup'}} : {message:say.invalid};
    case 'set-frequency':
      return frequenciesHz.includes(action.frequencyHz)
        ? {state:{...state, frequencyHz:action.frequencyHz, phase:'setup'}} : {message:say.invalid};
    case 'emit':
      return state.detectorMm !== null ? {state:{...state, phase:'running'}} : {message:say.place};
    default:
      return {message:say.invalid};
  }
}

const leftX = 66;
const lengthX = 528;
const trackY = 99;
const xAt = meters => leftX + lengthX * meters / stringLengthM;
export const clampDetector = mm => {
  const {first,last,step} = detectorLimitsMm;
  return Math.max(first, Math.min(last, Math.round(mm / step) * step));
};

function mount(host, {getState, dispatch, t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const view = host.ownerDocument.defaultView;
  const controller = new view.AbortController();
  const on = (node, type, fn) => node.addEventListener(type, fn, {signal:controller.signal});
  const locale = t(['vi-VN','en-US']);
  const fixed2 = new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
  const fixed3 = new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
  const ticks = Array.from({length:7}, (_, i) => {
    const d = i / 2, x = xAt(d);
    return `<path d="M${x} 174v8"/><text x="${x}" y="201">${Number.isInteger(d) ? d : new Intl.NumberFormat(locale).format(d)}</text>`;
  }).join('');
  host.innerHTML = `<section class="wave-practice" aria-label="${t(['Dây truyền sóng','Wave string'])}">
    <div class="wave-rail" data-wave-rail>
      <svg viewBox="0 0 660 215" preserveAspectRatio="none" aria-hidden="true">
        <rect class="wave-device-outline" x="40" y="77" width="34" height="44" rx="6"/>
        <path class="wave-baseline" d="M${leftX} ${trackY}h${lengthX}"/>
        <path class="wave-string" data-wave-string d="M${leftX} ${trackY}h${lengthX}"/>
        <g class="wave-ruler"><path d="M${leftX} 174h${lengthX}"/>${ticks}<text x="625" y="201">m</text></g>
      </svg>
      <button class="wave-source" type="button" data-wave-emit aria-label="${t(['Gạt cần nguồn phát','Throw the source lever'])}"><span aria-hidden="true">↟</span>${t(['Nguồn phát','Source'])}</button>
      <button class="wave-detector" type="button" data-wave-detector aria-describedby="waveDetectorHelp"><span aria-hidden="true">◎</span><span class="wave-detector-name">${t(['Đầu dò','Detector'])}</span></button>
    </div>
    <p id="waveDetectorHelp">${t(['Kéo đầu dò từ khay lên dây. Dùng Enter để gắn và phím mũi tên để dịch 5 cm.','Drag the detector from its tray onto the string. Press Enter to attach it or the arrow keys to move it by 5 cm.'])}</p>
    <div class="wave-controls">
      <label>${t(['Vị trí đầu dò (m)','Detector position (m)'])}
        <input type="number" min="0.3" max="2.8" step="0.05" inputmode="decimal" data-wave-position>
      </label>
      <button type="button" data-wave-key-detector>${t(['Gắn đầu dò','Attach detector'])}</button>
      <button type="button" data-wave-key-emit>${t(['Gạt cần phát','Throw the source lever'])}</button>
      <label>${t(['Bộ căng dây','String tensioner'])}
        <select data-wave-tension>${tensionsMilliN.map(value => `<option value="${value}">${fixed2.format(value/1000)} N</option>`).join('')}</select>
      </label>
      <label>${t(['Tần số nguồn','Source frequency'])}
        <select data-wave-frequency>${frequenciesHz.map(value => `<option value="${value}">${value} Hz</option>`).join('')}</select>
      </label>
      <button type="button" data-wave-detach>${t(['Tháo đầu dò','Detach detector'])}</button>
      <button type="button" data-wave-stop>${t(['Dừng phép đo','Stop measurement'])}</button>
    </div>
    <dl class="wave-instruments">
      <div><dt>${t(['Vị trí đầu dò','Detector position'])}</dt><dd data-wave-distance></dd></div>
      <div><dt>${t(['Đồng hồ từ lúc phát','Clock since launch'])}</dt><dd data-wave-time>0 s</dd></div>
      <div><dt>${t(['Số đỉnh đã nhận','Crests detected'])}</dt><dd data-wave-count>0 / 2</dd></div>
    </dl>
  </section>`;
  const q = selector => host.querySelector(selector);
  const rail = q('[data-wave-rail]'), detector = q('[data-wave-detector]'), trace = q('[data-wave-string]');
  const source = q('[data-wave-emit]'), tension = q('[data-wave-tension]'), frequency = q('[data-wave-frequency]');
  const detach = q('[data-wave-detach]'), stop = q('[data-wave-stop]'), count = q('[data-wave-count]');
  const position=q('[data-wave-position]'), attachKey=q('[data-wave-key-detector]'), emitKey=q('[data-wave-key-emit]');
  let drag = null, frameId = 0, elapsedS = 0, lastFrame, phase, capturedCount = 0;
  const distanceLabel = mm => mm === null ? t(['Trong khay','In tray']) : fixed2.format(mm/1000) + ' m';

  function placeDetector(mm) {
    detector.style.left = (mm === null ? 82 : xAt(mm/1000)) / 660 * 100 + '%';
    detector.dataset.attached = String(mm !== null);
    detector.setAttribute('aria-label', t(['Đầu dò','Detector']) + ' · ' + distanceLabel(mm));
    q('[data-wave-distance]').textContent = distanceLabel(mm);
  }

  function draw(state, timeS) {
    const times = state.phase === 'setup' ? null : detectorTimes(state);
    const segments = 144;
    let path = '';
    for (let i = 0; i <= segments; i++) {
      const x = stringLengthM * i / segments;
      const y = times ? stringDisplacementM(state, x, timeS) : 0;
      path += `${i ? 'L' : 'M'}${xAt(x).toFixed(1)} ${(trackY - 2600*y).toFixed(1)}`;
    }
    trace.setAttribute('d', path);
    const nextCount = times ? Number(timeS >= times.firstAtDetectorS) + Number(timeS >= times.secondAtDetectorS) : 0;
    if (nextCount !== capturedCount) {
      capturedCount = nextCount;
      count.textContent = `${nextCount} / 2`;
    }
    q('[data-wave-time]').textContent = fixed3.format(timeS) + ' s';
  }

  function animate(stamp) {
    frameId = 0;
    const state = getState();
    if (state.phase !== 'running') return;
    if (lastFrame !== undefined && !host.ownerDocument.hidden) elapsedS += Math.max(0, stamp - lastFrame) / 1000;
    lastFrame = stamp;
    const arrival = detectorTimes(state).secondAtDetectorS;
    if (elapsedS >= arrival) {
      draw(state, arrival);
      dispatch({type:'capture', elapsedS:arrival});
    } else {
      draw(state, elapsedS);
      frameId = labTime.requestAnimationFrame(animate);
    }
  }

  function paint(state) {
    const running = state.phase === 'running';
    tension.value = String(state.tensionMilliN);
    frequency.value = String(state.frequencyHz);
    tension.disabled = frequency.disabled = detector.disabled = source.disabled = running;
    position.disabled=running;
    attachKey.disabled=running||state.detectorMm!==null;
    emitKey.disabled=running;
    position.value=state.detectorMm===null?'':String(state.detectorMm/1000);
    detach.disabled = running || state.detectorMm === null;
    stop.disabled = !running;
    placeDetector(state.detectorMm);
    if (state.phase !== phase) {
      labTime.cancelAnimationFrame(frameId);
      frameId = 0;
      elapsedS = state.phase === 'captured' ? detectorTimes(state).secondAtDetectorS : 0;
      lastFrame = undefined;
      if (running) frameId = labTime.requestAnimationFrame(animate);
      phase = state.phase;
    }
    draw(state, elapsedS);
  }

  function detectorTarget(event) {
    const bounds = rail.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 660;
    const y = (event.clientY - bounds.top) / bounds.height * 215;
    if (x < xAt(0.25) || x > xAt(2.85) || Math.abs(y - trackY) > 42) return null;
    return clampDetector((x - leftX) / lengthX * stringLengthM * 1000);
  }

  on(detector,'pointerdown', event => {
    if (event.button !== 0 || drag || getState().phase === 'running') return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, moved:false};
    detector.setPointerCapture(event.pointerId);
  });
  on(detector,'pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    drag.moved ||= Math.hypot(event.clientX-drag.x,event.clientY-drag.y) >= 4;
    if (drag.moved) placeDetector(detectorTarget(event));
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const {moved} = drag;
    drag = null;
    if (detector.hasPointerCapture(event.pointerId)) detector.releasePointerCapture(event.pointerId);
    if (event.type === 'pointerup' && moved) {
      dispatch({type:'attach-detector', detectorMm:detectorTarget(event)});
    }
    placeDetector(getState().detectorMm);
  }
  on(detector,'pointerup', finishDrag);
  on(detector,'pointercancel', finishDrag);
  on(detector,'lostpointercapture', finishDrag);
  on(detector,'click', event => {
    if (event.detail === 0 && getState().detectorMm === null) dispatch({type:'attach-detector', detectorMm:detectorLimitsMm.initial});
  });
  on(detector,'keydown', event => {
    if (drag || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const {first,last,step,initial} = detectorLimitsMm;
    let mm = getState().detectorMm ?? initial;
    if (event.key === 'Home') mm = first;
    else if (event.key === 'End') mm = last;
    else mm = clampDetector(mm + (event.key === 'ArrowLeft' ? -step : step));
    dispatch({type:'attach-detector', detectorMm:mm});
  });
  on(source,'click', () => dispatch({type:'emit'}));
  on(emitKey,'click',()=>dispatch({type:'emit'}));
  on(attachKey,'click',()=>dispatch({type:'attach-detector',detectorMm:detectorLimitsMm.initial}));
  on(position,'change',()=>{
    if (!dispatch({type:'attach-detector',detectorMm:Math.round(position.valueAsNumber*1000)})) paint(getState());
  });
  on(detach,'click', () => dispatch({type:'detach-detector'}));
  on(stop,'click', () => dispatch({type:'stop'}));
  on(tension,'change', () => dispatch({type:'set-tension', tensionMilliN:Number(tension.value)}));
  on(frequency,'change', () => dispatch({type:'set-frequency', frequencyHz:Number(frequency.value)}));
  on(host.ownerDocument,'visibilitychange', () => { lastFrame = undefined; });
  return {paint, elapsedSeconds:()=>elapsedS, destroy() { controller.abort(); labTime.cancelAnimationFrame(frameId); }};
}

export const practice = {
  id:'wave',
  name:['Đo tốc độ truyền sóng trên dây','Measure wave speed on a string'],
  prompt:['Gắn đầu dò vào dây, gạt cần nguồn và quan sát hai đỉnh sóng đến đầu dò. Dùng thước và đồng hồ để đo tốc độ, chu kì và bước sóng.', 'Attach the detector to the string, throw the source lever and watch two crests reach the detector. Use the ruler and timer to find speed, period and wavelength.'],
  task:['Giữ lực căng và tần số. Đo ở ba vị trí đầu dò, vẽ đồ thị thời gian truyền theo khoảng cách. Lặp lại với lực căng khác để so sánh tốc độ và bước sóng.', 'Keep tension and frequency fixed. Measure at three detector positions and plot travel time against distance. Repeat at another tension to compare speed and wavelength.'],
  limitations:['Dây lí tưởng 0,04 kg/m và đầu dây hấp thụ sóng. Hình vẽ phóng đại biên độ để dễ quan sát. Đầu dò nhận đỉnh thứ nhất và thứ hai. Thước chia 5 cm, đồng hồ chia 0,001 s. Tốc độ lấy khoảng cách chia độ trễ. Bước sóng lấy tốc độ nhân chu kì đo được.', 'The ideal string has linear density 0.04 kg/m, small displacements and an absorbing end. The view magnifies the displacement. The sensor detects the first and second crests. The ruler has 5 cm marks and the timer reads to 0.001 s. Speed is distance divided by travel time. Wavelength is speed times the measured period.'],
  columns:[
    {key:'distanceM',label:['Khoảng cách','Distance'],unit:'m'},
    {key:'travelTimeS',label:['Thời gian truyền','Travel time'],unit:'s'},
    {key:'speedMPerS',label:['Tốc độ truyền','Wave speed'],unit:'m/s'},
    {key:'periodS',label:['Chu kì','Period'],unit:'s'},
    {key:'wavelengthM',label:['Bước sóng','Wavelength'],unit:'m'},
    {key:'tensionN',label:['Lực căng','Tension'],unit:'N'}
  ],
  initial, validate, apply, measure, mount
};
