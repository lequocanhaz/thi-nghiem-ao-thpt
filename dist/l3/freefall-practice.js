const gravity = 9.81;
const minHeightCm = 20;
const maxHeightCm = 200;
const stepHeightCm = 5;
const initial = () => ({heightCm:100, phase:'empty'});
const messages = {
  invalid:['Thao tác này chưa phù hợp với trạng thái của bàn.', 'This action is unavailable in the current setup.'],
  height:['Đặt nam châm từ 0,20 m đến 2,00 m, theo các vạch 5 cm.', 'Set the magnet between 0.20 m and 2.00 m at a 5 cm mark.'],
  busy:['Chờ bi chạm tấm hứng.', 'Wait for the ball to reach the impact plate.'],
  load:['Gắn bi vào nam châm trước khi nhả.', 'Attach the ball to the magnet before releasing it.'],
  impact:['Bi đã chạm tấm hứng. Đồng hồ đã chốt số đo.', 'The ball has reached the impact plate. The timer has latched the reading.']
};

function validHeight(heightCm) {
  return Number.isInteger(heightCm) && heightCm >= minHeightCm && heightCm <= maxHeightCm && heightCm % stepHeightCm === 0;
}

function validate(state) {
  return state !== null && typeof state === 'object' && !Array.isArray(state) && Object.keys(state).length === 2 &&
    validHeight(state.heightCm) && ['empty','armed','falling','landed'].includes(state.phase);
}

export function fallDurationS(heightM) {
  return Math.sqrt(2 * heightM / gravity);
}

export function ballClearanceM(heightM, elapsedS) {
  return Math.max(0, heightM - 0.5 * gravity * Math.max(0, elapsedS) ** 2);
}

function measure(state) {
  if (!validate(state) || state.phase !== 'landed') return null;
  const heightM = state.heightCm / 100;
  const timeS = Math.round(fallDurationS(heightM) * 1000) / 1000;
  return {heightM, timeS, timeSquaredS2:Number((timeS ** 2).toFixed(6))};
}

function apply(state, action) {
  if (!validate(state) || !action) return {message:messages.invalid};
  if (action.type === 'impact') {
    if (state.phase !== 'falling') return {message:messages.invalid};
    const arrival = fallDurationS(state.heightCm / 100);
    if (!Number.isFinite(action.elapsedS) || action.elapsedS < arrival || action.elapsedS > arrival + 1) return {message:messages.busy};
    return {state:{...state, phase:'landed'}, message:messages.impact};
  }
  if (state.phase === 'falling') return {message:messages.busy};
  switch (action.type) {
    case 'height':
      if (!validHeight(action.heightCm)) return {message:messages.height};
      if (action.heightCm === state.heightCm) return {};
      return {state:{heightCm:action.heightCm, phase:state.phase === 'armed' ? 'armed' : 'empty'}};
    case 'load':
      return state.phase === 'armed' ? {message:messages.invalid} : {state:{...state, phase:'armed'}};
    case 'release':
      return state.phase === 'armed' ? {state:{...state, phase:'falling'}} : {message:messages.load};
    default:
      return {message:messages.invalid};
  }
}

const diagramHeight = 342;
const plateY = 308;
const scale = 129;
const ballRadius = 10;
const yAt = heightM => plateY - heightM * scale;
const stopAt = heightCm => Math.max(minHeightCm, Math.min(maxHeightCm, Math.round(heightCm / stepHeightCm) * stepHeightCm));

function mount(host, {getState, dispatch, t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const {ownerDocument:document} = host;
  const view = document.defaultView;
  const controller = new view.AbortController();
  const on = (node, type, callback) => node.addEventListener(type, callback, {signal:controller.signal});
  const locale = t(['vi-VN','en-US']);
  const heightText = new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
  const timeText = new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
  const tickText = new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const ticks = Array.from({length:41}, (_, i) => {
    const heightM = i / 20;
    const y = yAt(heightM);
    const labeled = i % 10 === 0;
    return `<path d="M86 ${y}h${labeled ? 22 : i % 2 === 0 ? 15 : 8}"/>${labeled ? `<text x="80" y="${y+4}">${tickText.format(heightM)}</text>` : ''}`;
  }).join('');
  host.innerHTML = `<section class="freefall-practice" aria-label="${t(['Bàn Rơi tự do','Free-fall bench'])}">
    <div class="freefall-tower" data-freefall-tower>
      <svg viewBox="0 0 420 ${diagramHeight}" preserveAspectRatio="none" aria-hidden="true">
        <path class="freefall-rail" d="M124 19h12v289h-12z"/>
        <path class="freefall-base" d="M64 308h258l28 12H43z"/>
        <g class="freefall-ruler"><text x="80" y="34">m</text>${ticks}</g>
        <path class="freefall-plumb" d="M202 43v265"/>
        <path class="freefall-cable" d="M250 313h48v-51h25"/>
        <rect class="freefall-plate" x="158" y="308" width="88" height="9" rx="2" data-freefall-plate/>
        <path class="freefall-datum" d="M101 308h154"/>
        <path class="freefall-beam" d="M134 166h68" data-freefall-beam/>
        <circle class="freefall-ball" cx="202" cy="156" r="${ballRadius}" data-freefall-ball/>
        <g class="freefall-trail" data-freefall-trail></g>
        <text class="freefall-plate-label" x="254" y="301">${t(['Tấm hứng','Impact plate'])}</text>
      </svg>
      <button class="freefall-clamp" type="button" role="slider" aria-label="${t(['Độ cao nam châm','Magnet height'])}" aria-orientation="vertical" aria-valuemin="0.2" aria-valuemax="2" aria-describedby="freefallClampHelp" data-freefall-clamp>${t(['Nam châm','Magnet'])}</button>
    </div>
    <p class="freefall-help" id="freefallClampHelp">${t(['Kéo nam châm lên hoặc xuống. Dùng phím mũi tên để dịch 5 cm.', 'Drag the magnet up or down. Use the arrow keys to move 5 cm.'])}</p>
    <div class="freefall-controls">
      <label data-freefall-spatial hidden>${t(['Độ cao nam châm','Magnet height'])} <input type="number" min=".20" max="2" step=".05" data-freefall-height-input> m</label>
      <button type="button" data-freefall-load>${t(['Gắn bi vào nam châm','Attach ball to magnet'])}</button>
      <button type="button" data-freefall-release>${t(['Ngắt điện · Nhả bi','Cut power · Release ball'])}</button>
    </div>
    <dl class="freefall-instruments">
      <div><dt>${t(['Độ cao thả','Release height'])}</dt><dd data-freefall-height></dd></div>
      <div><dt>${t(['Đồng hồ điện tử','Electronic timer'])}</dt><dd data-freefall-time>—</dd></div>
      <div><dt>${t(['Mạch đo','Timing circuit'])}</dt><dd data-freefall-status></dd></div>
    </dl>
  </section>`;
  const q = selector => host.querySelector(selector);
  const tower = q('[data-freefall-tower]'), clamp = q('[data-freefall-clamp]');
  const beam = q('[data-freefall-beam]'), ball = q('[data-freefall-ball]'), trail = q('[data-freefall-trail]');
  const plate = q('[data-freefall-plate]'), time = q('[data-freefall-time]'), status = q('[data-freefall-status]');
  const load = q('[data-freefall-load]'), release = q('[data-freefall-release]');
  const heightReadout = q('[data-freefall-height]');
  const heightInput = q('[data-freefall-height-input]');
  const statusText = {
    empty:t(['Chưa gắn bi','Ball detached']),
    armed:t(['Chờ nhả bi','Ready to release']),
    falling:t(['Đang đếm','Timing']),
    landed:t(['Đã chạm tấm hứng','Impact detected'])
  };
  let drag = null, frameId = 0, phase, elapsedS = 0, lastFrame;

  function drawHeight(heightCm, armed) {
    const heightM = heightCm / 100;
    const y = yAt(heightM);
    const label = heightText.format(heightM) + ' m';
    clamp.style.top = `max(24px, ${100 * (y - ballRadius * 2 - 6) / diagramHeight}%)`;
    clamp.setAttribute('aria-valuenow', heightM);
    clamp.setAttribute('aria-valuetext', label);
    beam.setAttribute('d', `M132 ${y-24}h70v4`);
    heightReadout.textContent = label;
    if (armed) ball.setAttribute('cy', y - ballRadius);
  }

  function drawTime(state) {
    const heightM = state.heightCm / 100;
    const moving = state.phase === 'falling' || state.phase === 'landed';
    const clearanceM = state.phase === 'empty' || state.phase === 'landed' ? 0 : ballClearanceM(heightM, elapsedS);
    ball.setAttribute('cy', yAt(clearanceM) - ballRadius);
    time.textContent = moving || state.phase === 'armed' ? timeText.format(elapsedS) + ' s' : '—';
  }

  function animate(stamp) {
    frameId = 0;
    const state = getState();
    if (state.phase !== 'falling') return;
    if (lastFrame !== undefined && !document.hidden) elapsedS += Math.max(0, stamp - lastFrame) / 1000;
    lastFrame = stamp;
    const arrival = fallDurationS(state.heightCm / 100);
    if (elapsedS >= arrival) dispatch({type:'impact', elapsedS:arrival});
    else {
      drawTime(state);
      frameId = labTime.requestAnimationFrame(animate);
    }
  }

  function paint(state) {
    const falling = state.phase === 'falling';
    const landed = state.phase === 'landed';
    drawHeight(state.heightCm, false);
    clamp.disabled = falling;
    heightInput.disabled = falling;
    heightInput.value = state.heightCm / 100;
    load.disabled = falling || state.phase === 'armed';
    release.disabled = falling;
    clamp.dataset.energized = String(state.phase === 'armed');
    plate.dataset.impact = String(landed);
    status.textContent = statusText[state.phase];
    if (state.phase !== phase) {
      labTime.cancelAnimationFrame(frameId);
      frameId = 0;
      elapsedS = landed ? fallDurationS(state.heightCm / 100) : 0;
      lastFrame = undefined;
      if (falling) frameId = labTime.requestAnimationFrame(animate);
      phase = state.phase;
    }
    // Strobe positions at equal simulated time intervals reveal increasing gaps.
    const trailCount = landed ? Math.ceil(elapsedS * 10) : 0;
    trail.innerHTML = Array.from({length:trailCount}, (_, i) =>
      `<circle cx="202" cy="${yAt(ballClearanceM(state.heightCm / 100,i/10)) - ballRadius}" r="7"/>`).join('');
    drawTime(state);
  }

  function dragHeight(event) {
    const bounds = tower.getBoundingClientRect();
    const shift = (event.clientY - drag.clientY) * diagramHeight / bounds.height;
    return stopAt(drag.heightCm - shift * 100 / scale);
  }

  on(clamp,'pointerdown', event => {
    if (event.button !== 0 || drag || getState().phase === 'falling') return;
    drag = {id:event.pointerId, clientY:event.clientY, heightCm:getState().heightCm};
    clamp.setPointerCapture(event.pointerId);
  });
  on(clamp,'pointermove', event => {
    const state = getState();
    if (drag?.id === event.pointerId && state.phase !== 'falling') drawHeight(dragHeight(event),state.phase === 'armed');
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const heightCm = event.type === 'pointerup' ? dragHeight(event) : drag.heightCm;
    drag = null;
    if (clamp.hasPointerCapture(event.pointerId)) clamp.releasePointerCapture(event.pointerId);
    if (heightCm !== getState().heightCm) dispatch({type:'height',heightCm});
    drawHeight(getState().heightCm,getState().phase === 'armed');
  }
  on(clamp,'pointerup',finishDrag);
  on(clamp,'pointercancel',finishDrag);
  on(clamp,'lostpointercapture',finishDrag);
  on(clamp,'keydown', event => {
    const steps = {ArrowDown:-1,ArrowLeft:-1,ArrowUp:1,ArrowRight:1,PageDown:-5,PageUp:5};
    if (drag || (!Object.hasOwn(steps,event.key) && event.key !== 'Home' && event.key !== 'End')) return;
    event.preventDefault();
    const oldHeight = getState().heightCm;
    let heightCm = oldHeight;
    if (event.key === 'Home') heightCm = minHeightCm;
    else if (event.key === 'End') heightCm = maxHeightCm;
    else heightCm = stopAt(oldHeight + stepHeightCm * steps[event.key]);
    if (heightCm !== oldHeight) dispatch({type:'height',heightCm});
  });
  on(load,'click', () => dispatch({type:'load'}));
  on(heightInput,'change', () => {
    const heightCm = Number.isFinite(heightInput.valueAsNumber)?Math.round(heightInput.valueAsNumber * 100):null;
    if (!dispatch({type:'height',heightCm})) paint(getState());
  });
  on(release,'click', () => dispatch({type:'release'}));
  on(document,'visibilitychange', () => {lastFrame = undefined;});
  return {
    paint,
    elapsed:()=>elapsedS,
    setSpatialMode(enabled) {q('[data-freefall-spatial]').hidden=!enabled;},
    destroy() {controller.abort(); labTime.cancelAnimationFrame(frameId);}
  };
}

export const practice = {
  id:'freefall',
  name:['Đo gia tốc rơi tự do','Measure free-fall acceleration'],
  prompt:['Chỉnh độ cao nam châm, gắn bi rồi ngắt điện để nhả. Đồng hồ bắt đầu khi nhả và dừng khi bi chạm tấm hứng.', 'Set the magnet height, attach the ball and cut power to release it. The timer starts on release and stops on impact.'],
  task:['Đo ở ít nhất ba độ cao. Vẽ h theo t², rồi nhân đôi độ dốc của đường thẳng để ước lượng g.', 'Measure at three or more heights. Plot h against t², then double the slope of the line to estimate g.'],
  limitations:['Bi rơi từ trạng thái đứng yên, bỏ qua sức cản không khí và độ trễ công tắc. Đo độ cao từ đáy bi đến tấm hứng. Thước chia 0,05 m, đồng hồ chia 0,001 s. Các vòng mờ đánh dấu vị trí cách nhau 0,10 s.', 'The ball starts from rest. Air resistance and switch delay are omitted. Height is measured from the ball’s bottom to the impact plate. The ruler is marked every 0.05 m and the timer reads to 0.001 s. Ghost circles mark positions at 0.10 s intervals.'],
  columns:[
    {key:'heightM',label:['Độ cao h','Height h'],unit:'m'},
    {key:'timeS',label:['Thời gian t','Time t'],unit:'s'},
    {key:'timeSquaredS2',label:['Bình phương thời gian t²','Time squared t²'],unit:'s²'}
  ],
  initial, validate, apply, measure, mount
};
