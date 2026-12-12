const materials = {
  air: {index: 1, name: ['Không khí', 'Air'], color: '#233b4c'},
  water: {index: 1.33, name: ['Nước', 'Water'], color: '#195c71'},
  glass: {index: 1.5, name: ['Thủy tinh', 'Glass'], color: '#376961'}
};
export const snellMaterials = materials;
const copy = {
  incidentMedium: ['Môi trường tới', 'Incident medium'], exitMedium: ['Môi trường bên kia', 'Other medium'],
  source: ['Đèn chiếu tia', 'Ray source'], transmitted: ['Màn dò tia khúc xạ', 'Transmitted-ray detector'],
  reflected: ['Màn dò tia phản xạ', 'Reflected-ray detector'], collector: ['Bộ thu công suất truyền qua', 'Transmitted-power receiver'],
  mountSource: ['Gắn đèn lên cung', 'Mount the source'],
  mountTransmit: ['Gắn màn dò khúc xạ', 'Mount the transmitted-ray detector'],
  mountReflect: ['Gắn màn dò phản xạ', 'Mount the reflected-ray detector'],
  mountCollector: ['Đặt bộ thu bán nguyệt', 'Fit the semicircular receiver'],
  on: ['Bật đèn', 'Switch on the source'], off: ['Tắt đèn', 'Switch off the source'],
  prepare: ['Lắp đèn và các đầu dò trước khi đo.', 'Mount the source and receivers before measuring.'],
  dark: ['Đèn đang tắt.', 'The source is off.'],
  missed: ['Dịch màn dò dọc cung đo để hứng tia.', 'Move the detector along its scale until it catches the ray.'],
  noTransmission: ['Bộ dò không nhận được công suất truyền qua mặt phân cách ở góc này.', 'The detector receives no power across the interface at this angle.'],
  ready: ['Đầu dò đã hứng tia. Có thể ghi số đo.', 'The receiver has caught the ray. Record the readings.'],
  noReflection: ['Mặt phân cách này không cho tín hiệu phản xạ. Thử đổi một môi trường.', 'This interface gives no reflected signal. Try changing one medium.'],
  invalid: ['Thao tác này không phù hợp với vị trí hoặc dụng cụ.', 'That action is outside the tool or position limits.'],
  instructions: ['Kéo đèn và màn dọc theo hai cung đo. Có thể chọn dụng cụ rồi dùng phím mũi tên để chỉnh góc từng độ.', 'Drag the source and the detector along their scales. Focus either tool and use the arrow keys for one-degree adjustments.']
};
const degrees = Math.PI / 180;
const width = 640, height = 470;
const origin = {x: 320, y: 235};
const rails = {
  sourceDeg: {radius: 194, horizontal: -1, vertical: -1, max: 85, label: copy.source, glyph: '↘'},
  transmittedDeg: {radius: 172, horizontal: 1, vertical: 1, max: 90, label: copy.transmitted, glyph: '▥'},
  reflectedDeg: {radius: 89, horizontal: 1, vertical: -1, max: 85, label: copy.reflected, glyph: '▥'}
};

/** Fractions of incident power for an ideal, lossless dielectric interface with unpolarized light. */
export function interfaceRays(n1, n2, incidence) {
  const sinOut = n1 / n2 * Math.sin(incidence * degrees);
  if (sinOut > 1 + Number.EPSILON) return {exitDeg: null, reflection: 1, transmission: 0};
  const exit = Math.asin(Math.min(1, sinOut));
  if (n1 === n2) return {exitDeg: incidence, reflection: 0, transmission: 1};
  const cosIn = Math.cos(incidence * degrees);
  const cosOut = exit === Math.PI / 2 ? 0 : Math.cos(exit);
  const s = (n1 * cosIn - n2 * cosOut) / (n1 * cosIn + n2 * cosOut);
  const p = (n2 * cosIn - n1 * cosOut) / (n2 * cosIn + n1 * cosOut);
  const reflection = (s * s + p * p) / 2;
  return {exitDeg: exit / degrees, reflection, transmission: 1 - reflection};
}

function angleInRange(key, value) {
  return Number.isInteger(value) && value >= 0 && value <= rails[key].max;
}

function validState(state, tir) {
  if (!state || typeof state !== 'object' || Object.keys(state).length !== 6) return false;
  const detector = tir ? 'reflectedDeg' : 'transmittedDeg';
  return Object.hasOwn(materials, state.from) && Object.hasOwn(materials, state.to)
    && (state.sourceDeg === null || angleInRange('sourceDeg', state.sourceDeg))
    && (state[detector] === null || angleInRange(detector, state[detector]))
    && typeof state.light === 'boolean' && (state.sourceDeg !== null || !state.light)
    && typeof state.collector === 'boolean' && (tir || !state.collector);
}

function move(state, action, tir) {
  if (!validState(state, tir)) return {message:copy.invalid};
  const detector = tir ? 'reflectedDeg' : 'transmittedDeg';
  switch (action?.type) {
    case 'medium':
      if (['from', 'to'].includes(action.side) && Object.hasOwn(materials, action.material)) {
        return {state:{...state, [action.side]:action.material}};
      }
      break;
    case 'mount-source':
      if (state.sourceDeg === null) return {state:{...state, sourceDeg:tir ? 35 : 30}};
      break;
    case 'mount-detector':
      if (state[detector] === null) return {state:{...state, [detector]:65}};
      break;
    case 'mount-collector':
      if (tir && !state.collector) return {state:{...state, collector:true}};
      break;
    case 'aim':
      if (['sourceDeg', detector].includes(action.tool) && state[action.tool] !== null && angleInRange(action.tool, action.angle)) {
        return {state:{...state, [action.tool]:action.angle}};
      }
      break;
    case 'light':
      if (state.sourceDeg !== null) return {state:{...state, light:!state.light}};
      break;
  }
  return {message:copy.invalid};
}

function inspect(state, tir) {
  const n1 = materials[state.from].index, n2 = materials[state.to].index;
  const angle = state.sourceDeg;
  const rays = angle !== null && state.light ? interfaceRays(n1, n2, angle) : null;
  const detector = tir ? state.reflectedDeg : state.transmittedDeg;
  let status = copy.prepare, values = null;
  if (angle !== null && detector !== null && (!tir || state.collector)) {
    if (!rays) status = copy.dark;
    else if (tir && !rays.reflection) status = copy.noReflection;
    else if (!tir && !rays.transmission) status = copy.noTransmission;
    else if (Math.abs(detector - (tir ? angle : rays.exitDeg)) > 1) status = copy.missed;
    else {
      status = copy.ready;
      values = tir ? {
        incidenceDeg:angle, transmittedPct:Math.round(rays.transmission * 1000) / 10,
        reflectedPct:Math.round(rays.reflection * 1000) / 10, fromIndex:n1, toIndex:n2
      } : {incidenceDeg:angle, refractionDeg:detector, fromIndex:n1, toIndex:n2};
    }
  }
  return {status, values, rays};
}

function point(rail, angle, radius = rail.radius) {
  return {x:origin.x + rail.horizontal * radius * Math.sin(angle * degrees),
    y:origin.y + rail.vertical * radius * Math.cos(angle * degrees)};
}

function mount(host, {getState, dispatch, t}, tir) {
  const win = host.ownerDocument.defaultView;
  const controller = new win.AbortController();
  const opts = {signal:controller.signal};
  const detector = tir ? 'reflectedDeg' : 'transmittedDeg';
  const tools = ['sourceDeg', detector];
  const options = Object.entries(materials).map(([id, {name}]) => `<option value="${id}">${t(name)}</option>`).join('');
  host.innerHTML = `
    <div class="snell-media">
      <label>${t(copy.incidentMedium)} <select data-snell-side="from">${options}</select></label>
      <label>${t(copy.exitMedium)} <select data-snell-side="to">${options}</select></label>
    </div>
    <div class="snell-setup">
      <button type="button" data-snell-action="mount-source">${t(copy.mountSource)}</button>
      <button type="button" data-snell-action="mount-detector">${t(tir ? copy.mountReflect : copy.mountTransmit)}</button>
      ${tir ? `<button type="button" data-snell-action="mount-collector">${t(copy.mountCollector)}</button>` : ''}
      <button type="button" data-snell-action="light" aria-pressed="false">${t(copy.on)}</button>
    </div>
    <div class="snell-stage">
      <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
      ${tools.map(key => `<button type="button" data-snell-tool="${key}" hidden>${rails[key].glyph}</button>`).join('')}
    </div>
    <div class="snell-setup">${tools.map(key=>`<label>${t(rails[key].label)} <input type="number" min="0" max="${rails[key].max}" step="1" data-snell-angle="${key}" inputmode="numeric"> °</label>`).join('')}</div>
    <p class="snell-instructions">${t(copy.instructions)}</p><p class="snell-status" role="status"></p>`;
  const stage = host.querySelector('.snell-stage');
  const canvas = stage.querySelector('canvas').getContext('2d');
  const status = host.querySelector('.snell-status');
  const side = name => host.querySelector(`[data-snell-side=${name}]`);
  const action = name => host.querySelector(`[data-snell-action=${name}]`);
  const buttons = Object.fromEntries(tools.map(key => [key, stage.querySelector(`[data-snell-tool=${key}]`)]));
  const angles = [...host.querySelectorAll('[data-snell-angle]')];
  for (const input of angles) input.addEventListener('change',()=>{
    if (!dispatch({type:'aim',tool:input.dataset.snellAngle,angle:input.valueAsNumber})) paint();
  },opts);
  let drag;

  function line(a, b, color, thickness, alpha = 1) {
    canvas.globalAlpha = alpha;
    canvas.strokeStyle = color;
    canvas.lineWidth = thickness;
    canvas.beginPath();
    canvas.moveTo(a.x, a.y);
    canvas.lineTo(b.x, b.y);
    canvas.stroke();
    canvas.globalAlpha = 1;
  }

  function arc(rail, start, end, color, thickness = 1) {
    canvas.beginPath();
    for (let angle = start; angle <= end; angle++) {
      const {x,y} = point(rail, angle);
      if (angle === start) canvas.moveTo(x,y);
      else canvas.lineTo(x,y);
    }
    canvas.strokeStyle = color;
    canvas.lineWidth = thickness;
    canvas.stroke();
  }

  function paint(state = getState()) {
    const shown = drag?.angle === undefined ? state : {...state, [drag.tool]:drag.angle};
    const {values, rays, status:message} = inspect(shown, tir);
    for (const input of angles) {
      const value=shown[input.dataset.snellAngle];
      input.disabled=value===null;
      input.value=value??'';
    }
    side('from').value = state.from;
    side('to').value = state.to;
    action('mount-source').disabled = state.sourceDeg !== null;
    action('mount-detector').disabled = state[detector] !== null;
    if (tir) action('mount-collector').disabled = state.collector;
    const lamp = action('light');
    lamp.disabled = state.sourceDeg === null;
    lamp.setAttribute('aria-pressed', String(state.light));
    const lampLabel = t(state.light ? copy.off : copy.on);
    if (lamp.textContent !== lampLabel) lamp.textContent = lampLabel;
    const text = t(message);
    if (status.textContent !== text) status.textContent = text;
    for (const key of tools) {
      const button = buttons[key], angle = shown[key], rail = rails[key];
      button.hidden = angle === null;
      if (angle === null) continue;
      const {x,y} = point(rail, angle);
      button.style.left = x / width * 100 + '%';
      button.style.top = y / height * 100 + '%';
      button.setAttribute('aria-label', `${t(rail.label)}, ${angle}°`);
    }
    buttons[detector].classList.toggle('snell-signal', !!values);
    if (!canvas) return;
    canvas.fillStyle = materials[state.from].color;
    canvas.fillRect(0, 0, width, origin.y);
    canvas.fillStyle = materials[state.to].color;
    canvas.fillRect(0, origin.y, width, height - origin.y);
    canvas.fillStyle = '#f4fbff';
    canvas.font = '21px system-ui';
    canvas.fillText(t(materials[state.from].name), 22, 32);
    canvas.fillText(t(materials[state.to].name), 22, height - 22);
    line({x:0,y:origin.y}, {x:width,y:origin.y}, '#87a7b2', 2);
    canvas.setLineDash([7,6]);
    line({x:origin.x,y:23}, {x:origin.x,y:height - 23}, '#b2ced6', 1);
    canvas.setLineDash([]);
    for (const key of tools) {
      const rail = rails[key];
      arc(rail, 0, rail.max, '#95b7c2');
      canvas.font = '16px system-ui';
      for (let angle = 0; angle <= rail.max; angle += 5) {
        const numbered = angle % 30 === 0;
        const a = point(rail, angle, rail.radius - (numbered ? 9 : 4));
        const b = point(rail, angle, rail.radius + 4);
        line(a,b,'#95b7c2',1);
        if (numbered) {
          const label = point(rail,angle,rail.radius + 14);
          canvas.fillText(`${angle}°`, label.x - 12, label.y + (angle === 90 ? 20 : 4));
        }
      }
    }
    if (state.collector) {
      const lower = {...rails.transmittedDeg, radius:181};
      for (const horizontal of [-1,1]) {
        const receiver = {...lower,horizontal};
        arc(receiver, 0, 90, '#25323b', 18);
        arc(receiver, 0, 90, rays?.transmission > 0 ? '#65d4ab' : '#b1cbd2', 4);
      }
      canvas.fillStyle = '#f4fbff';
      canvas.font = '17px system-ui';
      canvas.fillText(t(copy.collector), origin.x + 8, height - 20);
    }
    if (!rays) return;
    const beam = '#ffd373';
    line(point(rails.sourceDeg, shown.sourceDeg), origin, beam, 3);
    if (rays.reflection > 0) {
      const target = values && tir ? rails.reflectedDeg.radius : 124;
      line(origin, point(rails.reflectedDeg, shown.sourceDeg, target), beam, 3, .3 + .7 * Math.sqrt(rays.reflection));
    }
    if (rays.transmission > 0) {
      const target = values && !tir ? rails.transmittedDeg.radius : 181;
      line(origin, point(rails.transmittedDeg, rays.exitDeg, target), beam, 3, .18 + .82 * Math.sqrt(rays.transmission));
    }
  }

  host.addEventListener('change', event => {
    const {snellSide} = event.target.dataset;
    if (snellSide) dispatch({type:'medium', side:snellSide, material:event.target.value});
  }, opts);
  host.addEventListener('click', event => {
    const type = event.target.closest('[data-snell-action]')?.dataset.snellAction;
    if (type) dispatch({type});
  }, opts);
  stage.addEventListener('pointerdown', event => {
    const tool = event.target.closest('[data-snell-tool]')?.dataset.snellTool;
    if (!tool || event.button !== 0 || drag) return;
    drag = {tool, pointer:event.pointerId};
    stage.setPointerCapture(drag.pointer);
  }, opts);
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointer) return;
    const rect = stage.getBoundingClientRect(), rail = rails[drag.tool];
    const x = rail.horizontal * ((event.clientX - rect.left) / rect.width * width - origin.x);
    const y = rail.vertical * ((event.clientY - rect.top) / rect.height * height - origin.y);
    drag.angle = Math.round(Math.atan2(Math.max(0,x), Math.max(0,y)) / degrees);
    drag.angle = Math.min(rail.max, drag.angle);
    paint();
  }, opts);
  function stop(pointer, commit) {
    if (pointer !== drag?.pointer) return;
    const {tool, angle} = drag;
    drag = null;
    if (commit && angle !== undefined) dispatch({type:'aim',tool,angle});
    paint();
  }
  stage.addEventListener('pointerup', event => stop(event.pointerId, true), opts);
  for (const type of ['pointercancel','lostpointercapture']) {
    stage.addEventListener(type, event => stop(event.pointerId, false), opts);
  }
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) stop(drag.pointer, false);
    const tool = event.target.dataset.snellTool;
    if (!tool || !['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const max = rails[tool].max;
    const change = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
    const angle = event.key === 'Home' ? 0 : event.key === 'End' ? max : Math.max(0, Math.min(max, getState()[tool] + change));
    dispatch({type:'aim',tool,angle});
  },opts);
  paint();
  return {paint, destroy:() => controller.abort()};
}

const incidence = {key:'incidenceDeg', label:['Góc tới','Angle of incidence'], unit:'°'};
const indices = [
  {key:'fromIndex', label:['Chiết suất tới','Incident index'], unit:''},
  {key:'toIndex', label:['Chiết suất bên kia','Other medium index'], unit:''}
];

function definePractice(id, tir, lesson) {
  const detector = tir ? 'reflectedDeg' : 'transmittedDeg';
  return {
    id, ...lesson,
    initial:() => ({from:tir ? 'glass' : 'air', to:tir ? 'air' : 'water', sourceDeg:null, [detector]:null, light:false, collector:false}),
    validate:state => validState(state,tir),
    apply:(state,action) => move(state,action,tir),
    measure:state => validState(state,tir) ? inspect(state,tir).values : null,
    validateReading(state, values) {
      const expected = this.measure(state);
      return expected !== null && this.columns.every(({key}) => values[key] === expected[key]);
    },
    mount:(host,api) => mount(host,api,tir)
  };
}

export const refractionPractice = definePractice('refraction',false,{
  name:['Khúc xạ ánh sáng','Refraction of light'],
  prompt:['Chọn hai môi trường. Gắn đèn và màn dò vào bàn quang, sau đó thay đổi góc chiếu và tìm tia ló trên cung đo.', 'Choose two media. Fit the source and receiver to the bench, then vary the incident angle and find the transmitted ray on the scale.'],
  task:['Giữ nguyên hai môi trường khi đo ít nhất ba cặp góc tới và góc khúc xạ. So sánh sin(i)/sin(r) ở các góc khác 0°. Đổi thứ tự hai môi trường và thử lại.', 'Keep the same media for at least three pairs of incidence and refraction angles. Compare sin(i)/sin(r) for nonzero angles. Swap the media and repeat.'],
  limitations:['Chiết suất cố định cho từng môi trường. Bỏ qua tán sắc và hấp thụ. Màn dò chia vạch 1° và hứng tia lệch tối đa 1°.', 'Each medium has a fixed refractive index. Dispersion and absorption are ignored. The detector has 1° graduations and accepts rays within 1°.'],
  columns:[incidence,{key:'refractionDeg',label:['Góc khúc xạ','Angle of refraction'],unit:'°'},...indices]
});

export const tirPractice = definePractice('tir',true,{
  name:['Phản xạ toàn phần','Total internal reflection'],
  prompt:['Gắn đèn, màn dò phản xạ và bộ thu bán nguyệt. Thay đổi góc chiếu, đưa màn vào đường tia phản xạ và quan sát hai phần công suất.', 'Fit the source, reflected-ray detector and semicircular receiver. Vary the angle, aim the detector into the reflected ray, and observe the two fractions of power.'],
  task:['Tìm hai góc kề nhau mà bộ thu còn nhận công suất truyền qua ở một góc và về 0 ở góc kia. Lặp lại với một cặp môi trường khác, rồi thử đảo thứ tự và giải thích kết quả.', 'Find two successive angles where the receiver registers transmission at the first and zero at the second. Repeat with another pair of media, then swap their order and explain the result.'],
  limitations:['Ánh sáng không phân cực, môi trường lí tưởng không hấp thụ. Màn dò nhận tia trong khoảng lệch 1°. Công suất được làm tròn đến 0,1% công suất tới, nên góc giới hạn được ước lượng theo khoảng.', 'Unpolarized light and lossless media. The angular detector accepts rays within 1°. Power is rounded to 0.1% of the incident power, so the critical angle is estimated as an interval.'],
  columns:[incidence,{key:'transmittedPct',label:['Công suất qua','Transmitted power'],unit:'%'},
    {key:'reflectedPct',label:['Công suất phản xạ','Reflected power'],unit:'%'},...indices]
});
