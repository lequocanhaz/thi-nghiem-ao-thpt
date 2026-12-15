import {superpose} from '../physics.js?v=17';
import {SOURCE_KEYS, sourceKeys, charge} from './electric-map.js?v=139';

const edgeM = .10;
const resolutionNPerC = 1;
const pieces = ['sourceA', 'sourceB', 'probe'];
const additional = SOURCE_KEYS.slice(2);
const signs = {sourceA: 'aSign', sourceB: 'bSign'};
const strengths = {sourceA: 'aNC', sourceB: 'bNC'};
const validStrength = q => Number.isInteger(q) && q >= 1 && q <= 5;
const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1]};
const words = {
  sourceA: ['Nguồn A', 'Source A'], sourceB: ['Nguồn B', 'Source B'], probe: ['Điểm P', 'Point P'],
  invalid: ['Thao tác không hợp lệ trên bàn điện trường.', 'The action is invalid on the electric-field bench.'],
  outside: ['Đặt dụng cụ trong vùng trục từ −0,10 m đến 0,10 m, theo ô 1 cm.', 'Place the equipment within ±0.10 m on each axis, on the 1 cm grid.'],
  outsideTV: ['Chọn x từ −18 đến 18 cm và y từ −10 đến 10 cm theo từng 0,1 cm.', 'Choose x within ±18 cm and y within ±10 cm, in 0.1 cm steps.'],
  crowded: ['Hai nguồn cần cách nhau ít nhất 2 cm.', 'Keep the two source holders at least 2 cm apart.'],
  missing: ['Thêm ít nhất một điện tích và chọn điểm P trên màn hình.', 'Add at least one source and select P on the screen before reading.'],
  near: ['P quá gần điện tích. Chọn điểm cách mỗi điện tích ít nhất 1,2 cm.', 'P is too close. Keep it at least 1.2 cm from every source.'],
  ready: ['Đã đọc điện trường tại P. Ghi số đo vào sổ tay để so sánh.', 'Field at P measured. Record it in the notebook for comparison.'],
  unplaced: ['Trong khay', 'In tray'],
  placed: ['Trên bàn', 'On board'],
  drag: ['Kéo điện tích trên màn hình và chọn điểm P để xem điện trường.', 'Drag the charges on the screen and select point P to see the field.'],
  plane: ['Điện tích và điện trường trong mặt phẳng xy', 'Charges and electric field in the xy plane'],
  cursor: ['Vị trí chọn', 'Selected position'],
  nearest: ['Khoảng cách đến nguồn gần nhất', 'Distance to the nearest source'],
  field: ['Độ lớn điện trường E', 'Field magnitude E'],
  count: ['Số nguồn đã đặt', 'Number of placed sources'],
};

const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const validCoordinate = (value, edge, scale) => Number.isFinite(value) && Math.abs(value) <= edge &&
  Math.abs(value * scale - Math.round(value * scale)) < 1e-9;
function validPoint(point, tv) {
  const scale = tv ? 1000 : 100;
  return isRecord(point) && Object.keys(point).length === 2 &&
    validCoordinate(point.xM, tv ? .18 : edgeM, scale) && validCoordinate(point.yM, edgeM, scale);
}
const distance = (a, b) => Math.hypot(a.xM - b.xM, a.yM - b.yM);
function holdersOverlap(state) {
  const keys = sourceKeys(state);
  return keys.some((k,i) => keys.some((other,j) => j < i && distance(state[k], state[other]) < .02 - 1e-12));
}
function validAdditional(point) {
  return isRecord(point) && Object.keys(point).length === 3 && Number.isInteger(point.q) &&
    validStrength(Math.abs(point.q)) && validPoint({xM: point.xM, yM: point.yM}, true);
}

function initial() {
  return {sourceA: null, sourceB: null, probe: null, aSign: 1, bSign: -1, read: false};
}

function preset(value, tv) {
  const state = initial();
  if (tv) state.tv = true;
  if (value === 'empty') return state;
  if (value === 'single' || value === 'negative') {
    state.aSign = value === 'negative' ? -1 : 1;
    state.sourceA = {xM: 0, yM: 0};
    state.probe = {xM: .05, yM: 0};
  } else if (value === 'dipole' || value === 'like') {
    state.bSign = value === 'dipole' ? -1 : 1;
    state.sourceA = {xM: -.05, yM: 0};
    state.sourceB = {xM: .05, yM: 0};
    state.probe = {xM: 0, yM: 0};
  } else return null;
  return state;
}

const setupKeys = new Set([...Object.keys(initial()), ...Object.values(strengths), ...additional, 'tv']);
function checkSetup(state) {
  // Runs saved before v138 had fixed 2 nC magnitudes and no aNC/bNC keys.
  return isRecord(state) && Object.keys(state).every(key => setupKeys.has(key)) &&
    (!Object.hasOwn(state, 'tv') || state.tv === true) &&
    Object.values(strengths).every(key => !Object.hasOwn(state, key) || validStrength(state[key])) &&
    additional.every(key => !Object.hasOwn(state, key) || (state.tv && validAdditional(state[key]))) &&
    pieces.every(piece => state[piece] === null || validPoint(state[piece], state.tv)) &&
    [1, -1].includes(state.aSign) && [1, -1].includes(state.bSign) &&
    typeof state.read === 'boolean' && !holdersOverlap(state);
}

export function observeElectricPractice(state) {
  if (!checkSetup(state) || !state.probe) return null;
  // Work relative to P in whole mm so a separation of exactly 12 mm
  // does not fall just below the instrument limit after subtraction.
  const relative = key => point => Math.round((point[key] - state.probe[key]) * 1000) / 1000;
  const x = relative('xM'), y = relative('yM');
  const charges = sourceKeys(state).map(piece => ({
    q: charge(state, piece) * 1e-9, x: x(state[piece]), y: y(state[piece]),
  }));
  if (!charges.length) return null;
  const field = superpose(charges, 0, 0);
  if (!field) return null;
  return {
    nearestDistanceM: Math.min(...field.parts.map(part => part.r)),
    fieldNPerC: field.magnitude,
    exNPerC: field.x,
    eyNPerC: field.y,
    probeXM: state.probe.xM,
    probeYM: state.probe.yM,
    sourceCount: charges.length,
  };
}

function validate(state) {
  return checkSetup(state) && (!state.read || observeElectricPractice(state) !== null);
}

function measure(state) {
  if (!state?.read) return null;
  const reading = observeElectricPractice(state);
  if (!reading) return null;
  const roundField = value => Math.round(value / resolutionNPerC) * resolutionNPerC || 0;
  return {
    ...reading,
    nearestDistanceM: Number(reading.nearestDistanceM.toFixed(3)),
    fieldNPerC: roundField(reading.fieldNPerC),
    exNPerC: roundField(reading.exNPerC),
    eyNPerC: roundField(reading.eyNPerC),
  };
}

function apply(state, action) {
  if (!validate(state) || !action) return {message: words.invalid};
  if (action.type === 'preset') {
    const next = preset(action.value, state.tv);
    return next ? {state: next} : {message: words.invalid};
  }
  if (action.type === 'read-field') {
    if (!state.probe || !sourceKeys(state).length) return {message: words.missing};
    if (!observeElectricPractice(state)) return {message: words.near};
    return {state: {...state, read: true}, message: words.ready};
  }
  const {piece, point, q} = action;
  if (action.type === 'add-charge') {
    if (!state.tv || !SOURCE_KEYS.includes(piece) || state[piece] ||
        !Number.isInteger(q) || !validStrength(Math.abs(q))) return {message: words.invalid};
    if (!validPoint(point, true)) return {message: words.outsideTV};
    const next = {...state, read: false};
    if (additional.includes(piece)) next[piece] = {...point, q};
    else {
      next[piece] = {...point};
      next[signs[piece]] = Math.sign(q);
      next[strengths[piece]] = Math.abs(q);
    }
    return holdersOverlap(next) ? {message: words.crowded} : {state: next};
  }
  const extra = additional.includes(piece);
  if (extra) {
    if (!state.tv || !state[piece]) return {message: words.invalid};
    if (action.type === 'return-piece') {
      const next = {...state, read: false};
      delete next[piece];
      return {state: next};
    }
    const old = state[piece].q;
    let value;
    if (action.type === 'set-polarity' && [1, -1].includes(action.sign)) value = action.sign * Math.abs(old);
    else if (action.type === 'set-strength' && validStrength(action.value)) value = Math.sign(old) * action.value;
    else if (action.type !== 'place-piece') return {message: words.invalid};
    if (value) return {state: value === old ? state : {...state, [piece]: {...state[piece], q: value}, read: false}};
  } else if (!pieces.includes(piece)) return {message: words.invalid};
  if (action.type === 'set-strength' && action.piece !== 'probe' && validStrength(action.value)) {
    const key = strengths[action.piece];
    return {state: (state[key] ?? 2) === action.value ? state : {...state, [key]: action.value, read: false}};
  }
  if (action.type === 'return-piece') {
    return {state: state[action.piece] ? {...state, [action.piece]: null, read: false} : state};
  }
  if (action.type === 'set-polarity' && action.piece !== 'probe' && [1, -1].includes(action.sign)) {
    const key = signs[action.piece];
    return {state: state[key] === action.sign ? state : {...state, [key]: action.sign, read: false}};
  }
  if (action.type !== 'place-piece') return {message: words.invalid};
  if (!validPoint(point, state.tv)) return {message: state.tv ? words.outsideTV : words.outside};
  if (state[piece]?.xM === point.xM && state[piece]?.yM === point.yM) return {state};
  const next = {...state, [piece]: extra ? {...point, q: state[piece].q} : {...point}, read: false};
  return holdersOverlap(next) ? {message: words.crowded} : {state: next};
}

function mount(host, {getState, dispatch, t}) {
  const view = host.ownerDocument.defaultView;
  const controller = new view.AbortController();
  const {signal} = controller;
  const translated = (vi, en) => t([vi, en]);
  const trayPiece = piece => `<button type="button" data-field-piece="${piece}" aria-pressed="false">
    <span class="electric-symbol" data-field-symbol aria-hidden="true"></span><span>${t(words[piece])}<small data-field-piece-state></small></span>
  </button>`;
  const polarity = piece => `<label>${t(words[piece])}<select data-field-sign="${piece}"><option value="1">+2 nC</option><option value="-1">−2 nC</option></select></label>`;
  host.innerHTML = `<div class="practice-electric">
    <p id="electric-practice-keys" class="electric-instructions">${t(words.drag)}</p>
    <div class="electric-tray" role="group" aria-label="${translated('Khay dụng cụ', 'Equipment tray')}">${pieces.map(trayPiece).join('')}</div>
    <div class="electric-plane-wrap">
      <div class="electric-plane" data-field-plane role="group" tabindex="0" aria-label="${t(words.plane)}" aria-describedby="electric-practice-keys">
        <span class="electric-axis electric-axis-x" aria-hidden="true">x</span><span class="electric-axis electric-axis-y" aria-hidden="true">y</span>
        <svg class="electric-vector" viewBox="0 0 100 100" aria-hidden="true" focusable="false" hidden><path fill="none" /></svg>
        <span class="electric-cursor" aria-hidden="true" hidden></span>
        ${pieces.map(piece => `<button type="button" data-field-piece="${piece}" class="electric-marker" tabindex="-1" hidden><span data-field-symbol aria-hidden="true"></span></button>`).join('')}
      </div>
    </div>
    <div class="electric-coordinate-controls" data-field-coordinates hidden role="group" aria-label="${translated('Vị trí trên lưới', 'Position on the grid')}">
      <label>x (cm) <input type="number" data-field-coordinate="x" min="-10" max="10" step="1"></label>
      <label>y (cm) <input type="number" data-field-coordinate="y" min="-10" max="10" step="1"></label>
      <button type="button" data-field-place>${translated('Đặt dụng cụ','Place equipment')}</button>
    </div>
    <p class="electric-status" role="status" data-field-cursor-status></p>
    <div class="electric-actions">
      ${polarity('sourceA')}${polarity('sourceB')}
      <button type="button" data-field-return>${translated('Cất dụng cụ đã chọn', 'Return the selected piece')}</button>
      <button type="button" class="practice-primary" data-field-read>${translated('Đọc đầu dò', 'Read the probe')}</button>
    </div>
    <p class="electric-resolution">${translated('Ô lưới 1 cm. Độ chia điện trường 1 N/C. Mũi tên biểu diễn hướng điện trường tại P.', 'Grid spacing 1 cm. Field resolution 1 N/C. The arrow shows the field direction at P.')}</p>
  </div>`;

  const find = selector => host.querySelector(selector);
  const plane = find('[data-field-plane]');
  const cursorDot = find('.electric-cursor');
  const modeStatus = find('[data-field-cursor-status]');
  const returnButton = find('[data-field-return]');
  const vector = find('.electric-vector');
  const vectorPath = vector.querySelector('path');
  const coordinateControls=find('[data-field-coordinates]');
  const coordX=find('[data-field-coordinate=x]'),coordY=find('[data-field-coordinate=y]'),placeButton=find('[data-field-place]');
  const positionFormat = new Intl.NumberFormat(translated('vi-VN', 'en-US'), {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const boardXY = ({xM, yM}) => [50 + xM * 500, 50 - yM * 500];
  const pointLabel = ({xM, yM}) => `x ${positionFormat.format(xM)} m, y ${positionFormat.format(yM)} m`;
  const putAt = (element, point) => {
    const [x, y] = boardXY(point);
    element.style.left = `${x}%`;
    element.style.top = `${y}%`;
  };
  const snap = value => Math.round(value * 100) / 100 || 0;
  const tray = Object.fromEntries(pieces.map(piece => [piece, find(`.electric-tray [data-field-piece="${piece}"]`)]));
  const markers = Object.fromEntries(pieces.map(piece => [piece, plane.querySelector(`[data-field-piece="${piece}"]`)]));
  const signPickers = Object.fromEntries(Object.keys(signs).map(piece => [piece,find(`[data-field-sign="${piece}"]`)]));
  let selected = null, cursor = null, drag = null, ignoreClick = false, spatial=false;

  function paintCursor(announce = false) {
    cursorDot.hidden = !cursor;
    if (cursor) putAt(cursorDot, cursor);
    const current = getState();
    returnButton.disabled = !selected || !current[selected];
    if (announce) modeStatus.textContent = cursor && selected ? `${t(words[selected])} · ${t(words.cursor)} (${pointLabel(cursor)})` : '';
  }

  function paint(state) {
    for (const piece of pieces) {
      const placed = state[piece];
      const sign = state[signs[piece]];
      const symbol = piece === 'probe' ? 'P' : sign === 1 ? '+' : '−';
      const amount = piece === 'probe' ? '' : ` · ${symbol}2 nC`;
      const where = placed ? `${t(words.placed)} (${pointLabel(placed)})` : t(words.unplaced);
      for (const button of [tray[piece], markers[piece]]) {
        button.dataset.fieldPolarity = piece === 'probe' ? 'probe' : sign === 1 ? 'positive' : 'negative';
        button.querySelector('[data-field-symbol]').textContent = symbol;
        button.setAttribute('aria-label', `${t(words[piece])}${amount} · ${where}`);
        button.setAttribute('aria-pressed', String(selected === piece));
      }
      tray[piece].querySelector('[data-field-piece-state]').textContent = where;
      markers[piece].hidden = !placed;
      if (placed) putAt(markers[piece], placed);
      if (signPickers[piece]) signPickers[piece].value = String(sign);
    }
    const reading = state.read && observeElectricPractice(state);
    const showVector = reading && reading.fieldNPerC >= .5;
    vector.toggleAttribute('hidden', !showVector);
    if (showVector) {
      const {fieldNPerC, exNPerC, eyNPerC} = reading;
      const [x, y] = boardXY(state.probe);
      const dx = exNPerC / fieldNPerC, dy = -eyNPerC / fieldNPerC;
      const baseX = x + 7 * dx, baseY = y + 7 * dy;
      const tipX = x + 19 * dx, tipY = y + 19 * dy;
      vectorPath.setAttribute('d', `M${baseX} ${baseY}L${tipX} ${tipY}m${-5 * dx + 3 * dy} ${-5 * dy - 3 * dx}L${tipX} ${tipY}l${-5 * dx - 3 * dy} ${-5 * dy + 3 * dx}`);
    }
    paintCursor();
  }

  function select(piece, focus = false) {
    selected = piece;
    cursor = piece ? getState()[piece] || {xM: 0, yM: 0} : null;
    paint(getState());
    paintCursor(true);
    coordX.disabled=coordY.disabled=placeButton.disabled=!selected;
    coordX.value=cursor?String(Math.round(cursor.xM*100)):'';
    coordY.value=cursor?String(Math.round(cursor.yM*100)):'';
    if (focus) (spatial?coordX:plane).focus({preventScroll: true});
  }

  function pointAt(event) {
    const bounds = plane.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width, y = (event.clientY - bounds.top) / bounds.height;
    if (!bounds.width || !bounds.height || x < 0 || x > 1 || y < 0 || y > 1) return null;
    return {xM: snap((x - .5) * .20), yM: snap((.5 - y) * .20)};
  }

  function place(point) {
    if (!selected) return;
    if (dispatch({type: 'place-piece', piece: selected, point})) {
      cursor = null;
      modeStatus.textContent = `${t(words[selected])} · ${t(words.placed)} (${pointLabel(point)})`;
    } else if (point) {
      cursor = point;
    } else {
      cursor = getState()[selected];
    }
    paintCursor();
  }

  function begin(event) {
    const button = event.target.closest('[data-field-piece]');
    if (spatial || !button || drag || event.isPrimary === false || event.button !== 0) return;
    drag = {button, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    button.setPointerCapture?.(event.pointerId);
  }

  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= 6) {
      drag.moved = true;
      select(drag.button.dataset.fieldPiece);
    }
    if (drag.moved) {
      cursor = pointAt(event);
      paintCursor();
    }
  }

  function finish(event, cancelled = false) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const {button, id, moved} = drag;
    drag = null;
    if (button.hasPointerCapture?.(id)) button.releasePointerCapture(id);
    if (!moved) return;
    ignoreClick = true;
    view.setTimeout(() => { ignoreClick = false; }, 0);
    if (!cancelled) place(pointAt(event));
    else select(null);
  }

  function keyboard(event) {
    if (event.key === 'Escape' && (selected || drag)) {
      event.preventDefault();
      event.stopPropagation();
      finish(null, true);
      select(null);
      return;
    }
    if (event.target !== plane || !selected) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      place(cursor || getState()[selected]);
      return;
    }
    const direction = arrows[event.key];
    if (!Array.isArray(direction)) return;
    event.preventDefault();
    const {xM, yM} = cursor || getState()[selected] || {xM: 0, yM: 0};
    const advance = (value, amount) => Math.max(-edgeM, Math.min(edgeM, snap(value + amount / 100)));
    cursor = {xM: advance(xM, direction[0]), yM: advance(yM, direction[1])};
    paintCursor(true);
  }

  host.addEventListener('click', event => {
    if (ignoreClick) return;
    const button = event.target.closest('[data-field-piece]');
    if (button) select(button.dataset.fieldPiece, true);
    else if (event.target === returnButton && selected && dispatch({type: 'return-piece', piece: selected})) {
      const tool = tray[selected];
      select(null);
      tool.focus({preventScroll: true});
    } else if (event.target === placeButton) {
      const xM=coordX.valueAsNumber/100,yM=coordY.valueAsNumber/100;
      place(Number.isFinite(xM)&&Number.isFinite(yM)?{xM,yM}:null);
    }
    else if (event.target.closest('[data-field-read]')) dispatch({type: 'read-field'});
    else if (plane.contains(event.target)) place(pointAt(event));
  }, {signal});
  host.addEventListener('change', event => {
    const piece = event.target.dataset?.fieldSign;
    if (!piece) return;
    if (!dispatch({type: 'set-polarity', piece, sign: Number(event.target.value)})) paint(getState());
  }, {signal});
  host.addEventListener('keydown', keyboard, {signal});
  host.addEventListener('pointerdown', begin, {signal});
  host.addEventListener('pointermove', move, {signal});
  host.addEventListener('pointerup', finish, {signal});
  host.addEventListener('pointercancel', event => finish(event, true), {signal});
  host.addEventListener('lostpointercapture', event => finish(event, true), {signal});
  view.addEventListener('blur', () => finish(null, true), {signal});
  paint(getState());
  return {paint,setSpatialMode(value){spatial=value;coordinateControls.hidden=!value;if(value)select(selected);},
    destroy() { finish(null, true); controller.abort(); }};
}

export const practice = {
  id: 'electric',
  name: ['Đặt điện tích và đo điện trường', 'Place charges and measure the electric field'],
  prompt: ['Đặt một hoặc hai nguồn trên bàn rồi đưa đầu dò P tới điểm khảo sát. Đọc các thành phần điện trường trước khi ghi số đo.', 'Place one or two sources on the board, then move probe P to a test point. Read the field components before recording.'],
  task: ['Với một nguồn, đo ở 3 cm, 6 cm và 9 cm. So sánh tích Er². Sau đó bố trí hai nguồn cùng dấu cách đều P và thử đổi dấu một nguồn. So sánh hướng và độ lớn của điện trường tổng hợp.', 'For one source, measure at 3 cm, 6 cm, and 9 cm. Compare Er². Then place two equally distant sources with the same sign and change the sign of one. Compare the direction and magnitude of the net field.'],
  limitations: ['Nguồn điểm được cố định trên mặt phẳng xy. Đầu dò lí tưởng ghi E bằng N/C mà không làm dịch chuyển nguồn. Khoảng cách dưới 1,2 cm nằm ngoài miền đo. Các ô lưới là 1 cm, khoảng cách hiển thị đến 0,001 m và trường đến 1 N/C.', 'Point charges are held fixed in the xy plane. The ideal probe reads E in N/C without moving the sources. Distances below 1.2 cm are outside the measurement range. The grid is 1 cm, distance is shown to 0.001 m, and field readings to 1 N/C.'],
  columns: [
    {key: 'nearestDistanceM', label: words.nearest, unit: 'm'},
    {key: 'fieldNPerC', label: words.field, unit: 'N/C'},
    {key: 'exNPerC', label: ['Thành phần Eₓ', 'Eₓ component'], unit: 'N/C'},
    {key: 'eyNPerC', label: ['Thành phần Eᵧ', 'Eᵧ component'], unit: 'N/C'},
    {key: 'probeXM', label: ['Vị trí x của P', 'Probe x position'], unit: 'm'},
    {key: 'probeYM', label: ['Vị trí y của P', 'Probe y position'], unit: 'm'},
    {key: 'sourceCount', label: words.count, unit: '1'},
  ],
  initial, validate, measure, apply, mount,
};
