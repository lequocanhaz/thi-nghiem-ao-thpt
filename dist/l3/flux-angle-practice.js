const areasCm2 = [25, 50, 100, 150, 200];
const strengthsMilliT = [100, 200, 300, 500, 750, 1000];
const radians = Math.PI / 180;
const messages = {
  invalid: ['Thiết lập hoặc thao tác chưa hợp lệ.', 'The apparatus setting or action is invalid.'],
  poles: ['Lắp cặp cực từ trước khi đảo cực hoặc đọc số đo.', 'Fit the magnetic poles before reversing the field or taking a reading.'],
  loop: ['Lắp vòng dây vào trục trong khe từ trước khi xoay hoặc đọc số đo.', 'Fit a loop on the shaft in the pole gap before rotating or reading.'],
  ready: ['Đã đọc từ thông. Ghi số đo vào sổ tay.', 'The flux reading is ready. Record it in the notebook.'],
  sample: ['Xoay vòng rồi bấm Đọc từ thông.', 'Rotate the loop and select Read flux.'],
  angle: ['Góc giữa B và pháp tuyến n', 'Angle between B and normal n'],
  turn: ['Tay xoay vòng dây', 'Loop rotation handle']
};
const center = {x:250,y:117};
const dial = {x:250,y:266,radius:54};
const dimensions = {width:500,height:306};

function initial() {
  return {poles:false, loopAreaCm2:null, fieldMilliT:500, polarity:1, orientationDeg:45, read:false};
}

const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const mounted = state => state.poles && state.loopAreaCm2 !== null;
const validAngle = angle => Number.isInteger(angle) && angle >= 0 && angle <= 180;

function validate(state) {
  return isRecord(state) && Object.keys(state).length === 6 && typeof state.poles === 'boolean' &&
    (state.loopAreaCm2 === null || areasCm2.includes(state.loopAreaCm2)) && strengthsMilliT.includes(state.fieldMilliT) &&
    [1,-1].includes(state.polarity) && validAngle(state.orientationDeg) &&
    typeof state.read === 'boolean' && (!state.read || mounted(state));
}

function observe(state) {
  const {orientationDeg, polarity} = state;
  const angleDeg = polarity === 1 ? orientationDeg : 180 - orientationDeg;
  const fieldT = state.fieldMilliT / 1000;
  const normalX = orientationDeg === 90 ? 0 : Math.cos(orientationDeg * radians);
  const projectedAreaCm2 = state.loopAreaCm2 * normalX * polarity;
  return {angleDeg, projectedAreaCm2, fieldT, fluxMicroWb:fieldT * projectedAreaCm2 * 100};
}

function apply(state, action) {
  if (!validate(state) || !isRecord(action)) return {message:messages.invalid};
  const change = (key, value) => ({state:state[key] === value ? state : {...state,[key]:value,read:false}});
  switch (action.type) {
    case 'toggle-poles':
      return change('poles', !state.poles);
    case 'fit-loop':
      if (action.value === null || areasCm2.includes(action.value)) return change('loopAreaCm2',action.value);
      break;
    case 'select-field':
      if (strengthsMilliT.includes(action.value)) return change('fieldMilliT',action.value);
      break;
    case 'reverse-field':
      return state.poles ? change('polarity',-state.polarity) : {message:messages.poles};
    case 'rotate':
      if (state.loopAreaCm2 === null) return {message:messages.loop};
      if (validAngle(action.value)) return change('orientationDeg',action.value);
      break;
    case 'read-flux':
      if (!state.poles) return {message:messages.poles};
      if (state.loopAreaCm2 === null) return {message:messages.loop};
      return {state:{...state,read:true},message:messages.ready};
  }
  return {message:messages.invalid};
}

function measure(state) {
  if (!validate(state) || !state.read) return null;
  const {angleDeg, projectedAreaCm2, fieldT, fluxMicroWb} = observe(state);
  const quantize = (value, resolution) => Math.sign(value) * Math.round(Math.abs(value) * resolution) / resolution || 0;
  return {
    angleDeg, fluxMicroWb:quantize(fluxMicroWb,1), fieldT, loopAreaCm2:state.loopAreaCm2,
    projectedAreaCm2:quantize(projectedAreaCm2,10), orientationDeg:state.orientationDeg, polarity:state.polarity
  };
}

function dialPoint(angle) {
  return {x:dial.x + dial.radius * Math.cos(angle * radians), y:dial.y - dial.radius * Math.sin(angle * radians)};
}

// Orthographic view of a 3D loop. Its plane contains y and the rotated perpendicular [-sin θ,0,cos θ].
function loopGeometry(area, angle) {
  const moment = angle * radians;
  const cosine = Math.cos(moment), sine = Math.sin(moment);
  const radius = 64 * Math.sqrt(area / 200);
  const points = Array.from({length:48}, (_, index) => {
    const phase = index * Math.PI / 24;
    const section = radius * Math.cos(phase);
    return [
      center.x + section * (-sine + .38 * cosine),
      center.y - radius * Math.sin(phase) - .22 * section * cosine
    ].map(coordinate => coordinate.toFixed(2)).join(' ');
  });
  return {
    outline:'M' + points.join(' L') + 'Z',
    nx:center.x + 93 * (cosine + .38 * sine),
    ny:center.y - 93 * .22 * sine
  };
}

function mount(host, {getState,dispatch,t}) {
  const view = host.ownerDocument.defaultView;
  const lifecycle = new view.AbortController();
  const {signal} = lifecycle;
  const tr = (vi,en) => t([vi,en]);
  const number = new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumFractionDigits:3});
  const areaChoices = areasCm2.map(value => `<option value="${value}">${value} cm²</option>`).join('');
  const bChoices = strengthsMilliT.map(value => `<option value="${value}">${number.format(value / 1000)} T</option>`).join('');
  const lines = [70,94,118,142,166].map(y => `<path data-flux-field-line="${y}"/>`).join('');
  host.innerHTML = `<div class="flux-angle-workbench">
    <div class="flux-angle-tools">
      <button type="button" data-flux-action="toggle-poles" aria-pressed="false"></button>
      <label>${tr('Vòng dây','Wire loop')}<select data-flux-loop-choice><option value="">${tr('Chọn vòng để lắp','Choose a loop to fit')}</option>${areaChoices}</select></label>
      <label>${tr('Độ lớn cảm ứng từ','Field magnitude')}<select data-flux-field-strength>${bChoices}</select></label>
      <button type="button" data-flux-action="reverse-field">${tr('Đảo cực N và S','Swap N and S poles')}</button>
    </div>
    <div class="flux-angle-stage" data-flux-stage>
      <svg viewBox="0 0 500 306" aria-hidden="true" focusable="false">
        <defs>
          <marker id="flux-field-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#126974"/></marker>
          <marker id="flux-normal-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#96323b"/></marker>
        </defs>
        <path class="flux-base" d="M26 192H474L445 207H55z"/>
        <g data-flux-poles hidden>
          <g data-flux-pole="left"><rect x="28" y="52" width="74" height="132" rx="8"/><text x="65" y="121">N</text></g>
          <g data-flux-pole="right"><rect x="398" y="52" width="74" height="132" rx="8"/><text x="435" y="121">S</text></g>
          <g class="flux-field-lines">${lines}</g>
          <text class="flux-field-caption" x="360" y="61">B</text>
        </g>
        <g data-flux-loop-piece hidden>
          <path class="flux-axle" d="M250 117V192M218 192H282"/>
          <path class="flux-loop-outline" data-flux-outline/>
          <path class="flux-normal-arrow" data-flux-normal/>
          <text class="flux-normal-caption" data-flux-normal-label>n̂</text>
          <path class="flux-dial-arc" d="M196 266a54 54 0 0 1 108 0"/>
          <path class="flux-dial-arc" d="M190 266h12M298 266h12M250 206v12"/>
          <g class="flux-dial-marks"><text x="175" y="271">180°</text><text x="325" y="271">0°</text><text x="250" y="192">90°</text></g>
        </g>
      </svg>
      <button type="button" class="flux-angle-handle" data-flux-tool role="slider" aria-label="${t(messages.turn)}"
        aria-valuemin="0" aria-valuemax="180" hidden><span aria-hidden="true">↶</span></button>
    </div>
    <div class="flux-angle-meter">
      <p>${t(messages.angle)} <output data-flux-angle-output>—</output></p>
      <button type="button" class="practice-primary" data-flux-action="read-flux">${tr('Đọc từ thông','Read flux')}</button>
    </div>
    <p data-flux-status class="flux-angle-status" role="status"></p>
    <p class="flux-angle-hint">${tr('Kéo tay xoay trên cung. Dùng phím mũi tên để xoay từng độ hoặc giữ Shift để xoay nhanh.', 'Drag the handle along the arc. Use the arrow keys for one-degree steps or hold Shift to turn faster.')}</p>
  </div>`;

  const find = selector => host.querySelector(selector);
  const stage = find('[data-flux-stage]');
  const handle = find('[data-flux-tool]');
  const loopPiece = find('[data-flux-loop-piece]');
  const loopOutline = find('[data-flux-outline]');
  const normal = find('[data-flux-normal]');
  const normalLabel = find('[data-flux-normal-label]');
  const poleGroup = find('[data-flux-poles]');
  const poleLeft = find('[data-flux-pole=left]');
  const poleRight = find('[data-flux-pole=right]');
  const fieldLines = [...stage.querySelectorAll('[data-flux-field-line]')];
  const position = find('[data-flux-angle-output]');
  const status = find('[data-flux-status]');
  const loopChoice = find('[data-flux-loop-choice]');
  const fieldStrength = find('[data-flux-field-strength]');
  const mountPoles = find('[data-flux-action=toggle-poles]');
  let drag = null;

  function showPole(pole, symbol) {
    pole.dataset.fluxPoleKind = symbol;
    pole.querySelector('text').textContent = symbol;
  }

  function paint(state = getState()) {
    const angle = drag?.angle ?? state.orientationDeg;
    const loop = state.loopAreaCm2;
    poleGroup.toggleAttribute('hidden', !state.poles);
    handle.hidden = loop === null;
    loopPiece.toggleAttribute('hidden', loop === null);
    mountPoles.textContent = state.poles ? tr('Tháo cặp cực từ','Remove magnetic poles') : tr('Lắp cặp cực từ','Fit magnetic poles');
    mountPoles.setAttribute('aria-pressed', String(state.poles));
    loopChoice.value = loop === null ? '' : String(loop);
    fieldStrength.value = String(state.fieldMilliT);
    showPole(poleLeft, state.polarity === 1 ? 'N' : 'S');
    showPole(poleRight, state.polarity === 1 ? 'S' : 'N');
    for (const line of fieldLines) {
      const y = Number(line.dataset.fluxFieldLine);
      line.setAttribute('d', state.polarity === 1 ? `M110 ${y}H388` : `M388 ${y}H110`);
    }
    if (loop !== null) {
      const {outline,nx,ny} = loopGeometry(loop,angle);
      loopOutline.setAttribute('d',outline);
      normal.setAttribute('d',`M${center.x} ${center.y}L${nx} ${ny}`);
      normalLabel.setAttribute('x',String(nx + (nx >= center.x ? 9 : -17)));
      normalLabel.setAttribute('y',String(ny - 7));
      const point = dialPoint(angle);
      handle.style.left = point.x / dimensions.width * 100 + '%';
      handle.style.top = point.y / dimensions.height * 100 + '%';
      handle.setAttribute('aria-valuenow',String(angle));
      handle.setAttribute('aria-valuetext',angle + '°');
    }
    const trueAngle = state.polarity === 1 ? angle : 180 - angle;
    position.textContent = mounted(state) ? trueAngle + '°' : '—';
    const copy = t(!state.poles ? messages.poles : loop === null ? messages.loop : state.read ? messages.ready : messages.sample);
    if (status.textContent !== copy) status.textContent = copy;
  }

  function dragAngle(event) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return getState().orientationDeg;
    const x = (event.clientX - rect.left) / rect.width * dimensions.width - dial.x;
    const y = Math.max(0,dial.y - (event.clientY - rect.top) / rect.height * dimensions.height);
    return Math.round(Math.atan2(y,x) / radians);
  }

  function endDrag(event, cancel = false) {
    if (!drag || event && drag.pointer !== event.pointerId) return;
    const {pointer, moved, angle} = drag;
    drag = null;
    if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer);
    if (!cancel && moved) dispatch({type:'rotate',value:angle});
    paint();
  }

  handle.addEventListener('pointerdown', event => {
    if (drag || event.isPrimary === false || event.button !== 0) return;
    drag = {pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    handle.setPointerCapture(event.pointerId);
  }, {signal});
  handle.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointer) return;
    drag.moved ||= Math.hypot(event.clientX - drag.x,event.clientY - drag.y) > 4;
    if (drag.moved) {
      drag.angle = dragAngle(event);
      paint();
    }
  }, {signal});
  handle.addEventListener('pointerup', endDrag, {signal});
  handle.addEventListener('pointercancel', event => endDrag(event,true), {signal});
  handle.addEventListener('lostpointercapture', event => endDrag(event,true), {signal});
  view.addEventListener('blur', () => endDrag(null,true), {signal});
  const direction = {ArrowUp:1, ArrowRight:1, ArrowDown:-1, ArrowLeft:-1};
  handle.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) {
      event.preventDefault();
      endDrag(null,true);
      return;
    }
    const arrow = direction[event.key];
    if (!arrow && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    const trial = event.key === 'Home' ? 0 : event.key === 'End' ? 180 :
      getState().orientationDeg + arrow * (event.shiftKey ? 10 : 1);
    dispatch({type:'rotate',value:Math.min(180,Math.max(0,trial))});
  }, {signal});
  host.addEventListener('change', event => {
    if (event.target === loopChoice) dispatch({type:'fit-loop',value:loopChoice.value === '' ? null : Number(loopChoice.value)});
    else if (event.target === fieldStrength) dispatch({type:'select-field',value:Number(fieldStrength.value)});
  }, {signal});
  host.addEventListener('click', event => {
    const type = event.target.closest('[data-flux-action]')?.dataset.fluxAction;
    if (type) dispatch({type});
  }, {signal});
  paint();
  return {paint,destroy() { endDrag(null,true); lifecycle.abort(); }};
}

const columns = [
  {key:'angleDeg',label:messages.angle,unit:'°'},
  {key:'fluxMicroWb',label:['Từ thông đo được Φ','Measured flux Φ'],unit:'µWb'},
  {key:'fieldT',label:['Độ lớn B','Magnitude of B'],unit:'T'},
  {key:'loopAreaCm2',label:['Diện tích vòng','Loop area'],unit:'cm²'},
  {key:'projectedAreaCm2',label:['Diện tích chiếu có dấu','Signed projected area'],unit:'cm²'},
  {key:'orientationDeg',label:['Góc vòng so với trục chuẩn','Loop angle to reference axis'],unit:'°'},
  {key:'polarity',label:['Chiều B so với trục chuẩn','Field direction along reference axis'],unit:'1'}
];

export const practice = {
  id:'flux_angle',
  name:['Từ thông theo góc pháp tuyến','Magnetic flux and the surface-normal angle'],
  prompt:['Lắp cặp cực từ và một vòng dây. Xoay vòng rồi đọc từ thông qua nó ở vài góc khác nhau.', 'Fit the magnetic pole pair and a wire loop. Rotate the loop and read its flux at several angles.'],
  task:['Giữ B và diện tích vòng. Đo khi pháp tuyến song song, vuông góc và ngược chiều B. Giữ nguyên vòng khi đảo cực rồi so sánh số đo; sau đó lặp ở một diện tích khác.', 'Keep B and loop area fixed. Measure with the normal parallel, perpendicular and antiparallel to B. Leave the loop in place, swap the poles and compare the readings, then repeat with a different loop area.'],
  limitations:['Một vòng dây trong khe có từ trường đều lí tưởng. Bộ đọc ảo tính từ thông theo diện tích chiếu có dấu, độ chia 1 µWb và 0,1 cm². Hình phối cảnh minh họa hướng và hình dạng.', 'One wire loop in an ideal uniform field in the pole gap. The virtual readout calculates flux from the signed projected area, with 1 µWb and 0.1 cm² resolution. The perspective diagram illustrates orientation and shape.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const expected = measure(state);
    return expected !== null && isRecord(row) && Object.keys(row).length === columns.length &&
      columns.every(({key}) => Object.hasOwn(row,key) && row[key] === expected[key]);
  }
};
