const mirrorLimit = 30;
const detectorLimit = 70;
const detectorTolerance = 1;
const radians = Math.PI / 180;
const labels = {
  mirror: ['Gương phẳng', 'Plane mirror'],
  detector: ['Màn dò tia', 'Ray detector'],
  placeMirror: ['Đặt gương lên trục', 'Mount the mirror'],
  placeDetector: ['Gắn màn lên cung đo', 'Mount the detector on the scale'],
  on: ['Bật nguồn sáng', 'Switch on the light source'],
  off: ['Tắt nguồn sáng', 'Switch off the light source'],
  invalid: ['Thao tác nằm ngoài giới hạn của bàn.', 'That action is outside the limits of the bench.'],
  missing: ['Đặt gương và màn dò vào bàn.', 'Mount the mirror and detector.'],
  dark: ['Nguồn sáng đang tắt.', 'The light source is off.'],
  misaligned: ['Màn chưa hứng được tia phản xạ. Dịch màn dọc theo thang góc.', 'The detector has missed the reflected ray. Move it along the angular scale.'],
  signal: ['Màn đã hứng tia phản xạ. Có thể ghi góc đo.', 'The detector has caught the reflected ray. The angles can be recorded.'],
  instructions: ['Kéo tay nắm gương để xoay. Kéo màn dọc cung để hứng tia, hoặc dùng phím mũi tên khi chọn dụng cụ.', 'Drag the mirror handle to rotate it. Move the detector along the arc to catch the ray, or focus a tool and use the arrow keys.']
};

function validAngle(value, limit) {
  return value === null || Number.isInteger(value) && Math.abs(value) <= limit;
}

export function validateReflection(state) {
  return !!state && typeof state === 'object' && Object.keys(state).length === 3
    && validAngle(state.mirrorDeg, mirrorLimit)
    && validAngle(state.detectorDeg, detectorLimit) && typeof state.lightOn === 'boolean';
}

export function applyReflection(state, action) {
  if (!validateReflection(state)) return {message: labels.invalid};
  switch (action?.type) {
    case 'mount-mirror':
      if (state.mirrorDeg === null) return {state: {...state, mirrorDeg: 15}};
      break;
    case 'mount-detector':
      if (state.detectorDeg === null) return {state: {...state, detectorDeg: -45}};
      break;
    case 'turn-mirror':
      if (state.mirrorDeg !== null && Number.isInteger(action.degrees) && Math.abs(action.degrees) <= mirrorLimit) {
        return {state: {...state, mirrorDeg: action.degrees}};
      }
      break;
    case 'move-detector':
      if (state.detectorDeg !== null && Number.isInteger(action.degrees) && Math.abs(action.degrees) <= detectorLimit) {
        return {state: {...state, detectorDeg: action.degrees}};
      }
      break;
    case 'switch-light':
      if (typeof action.on === 'boolean') return {state: {...state, lightOn: action.on}};
  }
  return {message: labels.invalid};
}

// Angles are measured toward the source from the left-facing horizontal axis.
// Reflection reverses the normal component of the unit incident direction (1,0).
export function reflectedDirection(mirrorDeg) {
  const angle = mirrorDeg * radians;
  const nx = -Math.cos(angle);
  const ny = Math.sin(angle);
  return {x: 1 - 2 * nx * nx, y: -2 * nx * ny};
}

export function measureReflection(state) {
  if (!validateReflection(state) || !state.lightOn || state.mirrorDeg === null || state.detectorDeg === null) return null;
  const direction = reflectedDirection(state.mirrorDeg);
  const rayDeg = Math.atan2(direction.y, -direction.x) / radians;
  if (Math.abs(state.detectorDeg - rayDeg) > detectorTolerance + 1e-8) return null;
  return {incidenceDeg: Math.abs(state.mirrorDeg), reflectionDeg: Math.abs(state.detectorDeg - state.mirrorDeg)};
}

const width = 640, height = 400;
const pivot = {x: 425, y: 200};
const source = {x: 75, y: 200};
const detectorRadius = 178;

function pointAt(degrees, radius) {
  return {x: pivot.x - radius * Math.cos(degrees * radians), y: pivot.y - radius * Math.sin(degrees * radians)};
}

function mount(host, {getState, dispatch, t}) {
  const win = host.ownerDocument.defaultView;
  const controller = new win.AbortController();
  const opts = {signal: controller.signal};
  host.innerHTML = `
    <div class="reflection-setup">
      <button type="button" data-reflection-action="mount-mirror">${t(labels.placeMirror)}</button>
      <button type="button" data-reflection-action="mount-detector">${t(labels.placeDetector)}</button>
      <button type="button" data-reflection-action="switch-light" aria-pressed="false">${t(labels.on)}</button>
    </div>
    <div class="reflection-stage">
      <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
      <button type="button" data-reflection-tool="mirror" aria-label="${t(labels.mirror)}" hidden>↻</button>
      <button type="button" data-reflection-tool="detector" aria-label="${t(labels.detector)}" hidden>◉</button>
    </div>
    <div class="reflection-setup">
      <label>${t(labels.mirror)} <input type="number" min="-30" max="30" step="1" data-reflection-angle="mirror" inputmode="numeric"> °</label>
      <label>${t(labels.detector)} <input type="number" min="-70" max="70" step="1" data-reflection-angle="detector" inputmode="numeric"> °</label>
    </div>
    <p class="reflection-hint">${t(labels.instructions)}</p><p data-reflection-status role="status"></p>`;
  const stage = host.querySelector('.reflection-stage');
  const ctx = stage.querySelector('canvas').getContext('2d');
  const mirror = stage.querySelector('[data-reflection-tool=mirror]');
  const detector = stage.querySelector('[data-reflection-tool=detector]');
  const status = host.querySelector('[data-reflection-status]');
  const angles = [...host.querySelectorAll('[data-reflection-angle]')];
  for (const input of angles) input.addEventListener('change',()=>{
    const command = input.dataset.reflectionAngle==='mirror'?'turn-mirror':'move-detector';
    if (!dispatch({type:command,degrees:input.valueAsNumber})) paint();
  },opts);
  let drag;

  function place(button, point) {
    button.style.left = point.x / width * 100 + '%';
    button.style.top = point.y / height * 100 + '%';
  }

  function line(a, b, color, thickness = 2, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function paint(state = getState()) {
    const shown = drag?.preview === undefined ? state : {...state, [drag.tool + 'Deg']: drag.preview};
    const hasMirror = shown.mirrorDeg !== null;
    const hasDetector = shown.detectorDeg !== null;
    for (const input of angles) {
      const value = shown[input.dataset.reflectionAngle+'Deg'];
      input.disabled=value===null;
      input.value=value??'';
    }
    mirror.hidden = !hasMirror;
    detector.hidden = !hasDetector;
    if (hasMirror) {
      place(mirror, pointAt(shown.mirrorDeg, 72));
      mirror.setAttribute('aria-label', t(labels.mirror) + ', ' + shown.mirrorDeg + '°');
    }
    if (hasDetector) {
      place(detector, pointAt(shown.detectorDeg, detectorRadius));
      detector.setAttribute('aria-label', t(labels.detector) + ', ' + shown.detectorDeg + '°');
    }
    host.querySelector('[data-reflection-action=mount-mirror]').disabled = state.mirrorDeg !== null;
    host.querySelector('[data-reflection-action=mount-detector]').disabled = state.detectorDeg !== null;
    const switcher = host.querySelector('[data-reflection-action=switch-light]');
    switcher.textContent = t(state.lightOn ? labels.off : labels.on);
    switcher.setAttribute('aria-pressed', String(state.lightOn));
    const result = measureReflection(shown);
    const message = t(!hasMirror || !hasDetector ? labels.missing : !state.lightOn ? labels.dark : result ? labels.signal : labels.misaligned);
    if (status.textContent !== message) status.textContent = message;
    detector.classList.toggle('reflection-signal', !!result);
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#162e3b';
    ctx.fillRect(0, 0, width, height);
    for (let degree = -detectorLimit; degree <= detectorLimit; degree += 5) {
      const major = degree % 10 === 0;
      line(pointAt(degree, detectorRadius - (major ? 9 : 4)), pointAt(degree, detectorRadius + 5), '#a2bac3');
      if (major && degree % 20 === 0) {
        const labelPoint = pointAt(degree, detectorRadius + 21);
        ctx.fillStyle = '#d6e7ed';
        ctx.font = '14px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(degree + '°', labelPoint.x, labelPoint.y);
      }
    }
    line({x: source.x + 9, y: source.y}, {x: pivot.x + 82, y: pivot.y}, '#7599a7', 1, [7, 5]);
    ctx.fillStyle = state.lightOn ? '#ffd564' : '#8ca2ac';
    ctx.fillRect(source.x - 32, source.y - 11, 36, 22);
    ctx.strokeStyle = '#bfd3db';
    ctx.strokeRect(pivot.x - 8, pivot.y - 8, 16, 16);
    if (hasMirror) {
      const angle = shown.mirrorDeg * radians;
      const dx = 52 * Math.sin(angle), dy = 52 * Math.cos(angle);
      line(pointAt(shown.mirrorDeg, 110), pivot, '#89d8e4', 2, [4, 5]);
      line({x: pivot.x - dx, y: pivot.y + dy}, {x: pivot.x + dx, y: pivot.y - dy}, '#e9f0f3', 10);
    }
    if (state.lightOn) {
      line(source, hasMirror ? pivot : {x: width - 25, y: pivot.y}, '#ffd564', 3);
      if (hasMirror) {
        const {x, y} = reflectedDirection(shown.mirrorDeg);
        line(pivot, {x: pivot.x + x * (result ? detectorRadius : 215), y: pivot.y - y * (result ? detectorRadius : 215)}, '#ffd564', 3);
      }
    }
  }

  stage.addEventListener('pointerdown', event => {
    const tool = event.target.closest('[data-reflection-tool]');
    if (!tool || drag || event.button !== 0) return;
    drag = {tool: tool.dataset.reflectionTool, pointerId: event.pointerId};
    stage.setPointerCapture(event.pointerId);
  }, opts);
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * width;
    const y = (event.clientY - rect.top) / rect.height * height;
    const limit = drag.tool === 'mirror' ? mirrorLimit : detectorLimit;
    const degrees = Math.round(Math.atan2(pivot.y - y, pivot.x - x) / radians);
    drag.preview = Math.max(-limit, Math.min(limit, degrees));
    paint();
  }, opts);
  function endDrag(event, cancel = false) {
    if (event.pointerId !== drag?.pointerId) return;
    const {tool, preview} = drag;
    drag = null;
    if (!cancel && preview !== undefined) dispatch({type: tool === 'mirror' ? 'turn-mirror' : 'move-detector', degrees: preview});
    paint();
  }
  stage.addEventListener('pointerup', endDrag, opts);
  stage.addEventListener('pointercancel', event => endDrag(event, true), opts);
  stage.addEventListener('lostpointercapture', event => endDrag(event, true), opts);
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) {
      endDrag({pointerId:drag.pointerId},true);
      return;
    }
    const tool = event.target.dataset.reflectionTool;
    const directions = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1};
    if (!tool || !Object.hasOwn(directions,event.key)) return;
    event.preventDefault();
    const limit = tool === 'mirror' ? mirrorLimit : detectorLimit;
    const degrees = Math.max(-limit, Math.min(limit,getState()[tool + 'Deg'] + directions[event.key]));
    dispatch({type: tool === 'mirror' ? 'turn-mirror' : 'move-detector', degrees});
  }, opts);
  host.addEventListener('click', event => {
    const type = event.target.closest('[data-reflection-action]')?.dataset.reflectionAction;
    if (!type) return;
    dispatch(type === 'switch-light' ? {type, on: !getState().lightOn} : {type});
  }, opts);
  paint();
  return {paint, destroy: () => controller.abort()};
}

export const practice = {
  id: 'reflection',
  name: ['Đo góc phản xạ trên gương phẳng', 'Measure reflection at a plane mirror'],
  prompt: ['Lắp gương lên trục và gắn màn dò vào cung đo. Bật nguồn sáng, xoay gương rồi dịch màn tới khi hứng được tia phản xạ.', 'Mount the mirror on its pivot and attach the detector to the scale. Switch on the light, rotate the mirror, then move the detector until it catches the reflected ray.'],
  task: ['Ghi ít nhất ba cặp góc tới và góc phản xạ. Đổi cả phía nghiêng của gương. So sánh hai góc và giải thích tại sao màn lệch vị trí không thu được tín hiệu.', 'Record at least three pairs of incidence and reflection angles. Tilt the mirror to both sides. Compare the angles and explain why a misplaced detector does not pick up a signal.'],
  limitations: ['Tia nằm trong mặt phẳng. Gương lí tưởng. Thang góc chia 1° và màn dò nhận tia trong khoảng lệch 1°.', 'Rays lie in the plane. The mirror is ideal. Scale resolution is 1° and the detector accepts rays within 1° of its position.'],
  columns: [
    {key: 'incidenceDeg', label: ['Góc tới', 'Angle of incidence'], unit: '°'},
    {key: 'reflectionDeg', label: ['Góc phản xạ', 'Angle of reflection'], unit: '°'}
  ],
  initial: () => ({mirrorDeg: null, detectorDeg: null, lightOn: false}),
  validate: validateReflection,
  apply: applyReflection,
  measure: measureReflection,
  mount
};
