const gravity = 9.81;
const radians = Math.PI / 180;
const maxAngle = 15;
const intervals = 2;
const initial = () => ({lengthCm:100,massG:null,gateDeg:null,angleDeg:0,phase:'setup'});
const labels = {
  mount: ['Gắn cổng quang', 'Mount the photogate'],
  length: ['Chiều dài dây', 'String length'], mass: ['Quả nặng', 'Bob'],
  gate: ['Cổng quang', 'Photogate'], release: ['Thả quả nặng', 'Release the bob'], hold: ['Giữ quả nặng', 'Hold the bob'],
  ready: ['Đồng hồ đã bắt đủ ba lần qua cổng cùng chiều.', 'The timer captured three passes in the same direction.'],
  install: ['Treo quả nặng và gắn cổng quang trước khi thả.', 'Hang a bob and mount the photogate before release.'],
  minAngle: ['Kéo quả nặng lệch ít nhất 2° trước khi thả.', 'Pull the bob at least 2° from vertical before release.'],
  set: ['Dịch cổng dưới trục. Kéo quả nặng lệch, rồi thả.', 'Position the gate below the pivot. Pull the bob aside and release it.'],
  waiting: ['Cổng đang đếm các lần quả nặng đi qua theo chiều từ phải sang trái.', 'The gate is counting passes from right to left.'],
  miss: ['Quả nặng không cắt tia tại vị trí cổng này. Giữ quả nặng rồi chỉnh lại cổng hoặc góc thả.', 'The bob does not cross the beam here. Hold the bob, then adjust the gate or the release angle.'],
  interrupted: ['Lượt đo đang chạy đã bị gián đoạn. Giữ quả nặng rồi thả lại.', 'The running trial was interrupted. Hold the bob and release it again.'],
  bad: ['Thao tác không phù hợp với thiết lập hiện tại.', 'That action is unavailable in this setup.']
};
const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const attached = state => state.massG !== null && state.gateDeg !== null;
const frequency = state => Math.sqrt(gravity / (state.lengthCm / 100));

export function pendulumPasses(state) {
  if (!attached(state) || Math.abs(state.gateDeg) >= Math.abs(state.angleDeg)) return null;
  const rate = frequency(state), phase = Math.acos(state.gateDeg / state.angleDeg);
  const first = (state.angleDeg > 0 ? phase : 2 * Math.PI - phase) / rate;
  return Array.from({length:intervals + 1}, (_, pass) => first + pass * 2 * Math.PI / rate);
}

export function pendulumAngle(state, seconds) {
  return state.angleDeg * Math.cos(frequency(state) * seconds);
}

function validate(state) {
  if (!state || typeof state !== 'object' || Object.keys(state).length !== 5
      || !integer(state.lengthCm,50,200) || state.lengthCm % 10 !== 0
      || ![null,250,500,750].includes(state.massG)
      || !(state.gateDeg === null || integer(state.gateDeg,-maxAngle,maxAngle))
      || !integer(state.angleDeg,-maxAngle,maxAngle) || !['setup','swinging','measured'].includes(state.phase)) return false;
  if (state.phase === 'setup') return state.massG !== null || state.angleDeg === 0;
  if (!attached(state) || Math.abs(state.angleDeg) < 2) return false;
  return state.phase === 'swinging' || !!pendulumPasses(state);
}

function apply(state, action) {
  if (!validate(state)) return {message:labels.bad};
  const change = replacement => ({state:{...state,...replacement}});
  if (action?.type === 'hold') return change({phase:'setup',angleDeg:0});
  if (state.phase === 'swinging') {
    const passes = pendulumPasses(state);
    if (action?.type === 'complete' && passes && Number.isFinite(action.seconds) && action.seconds >= passes.at(-1)) {
      return change({phase:'measured'});
    }
    return {message:labels.bad};
  }
  const setup = {phase:'setup'};
  switch (action?.type) {
    case 'hang':
      if ([null,250,500,750].includes(action.massG)) return change({...setup,massG:action.massG,angleDeg:0});
      break;
    case 'length':
      if (integer(action.lengthCm,50,200) && action.lengthCm % 10 === 0) return change({...setup,lengthCm:action.lengthCm});
      break;
    case 'mount':
      if (state.gateDeg === null) return change({...setup,gateDeg:12});
      break;
    case 'aim':
      if (state.gateDeg !== null && integer(action.degrees,-maxAngle,maxAngle)) return change({...setup,gateDeg:action.degrees});
      break;
    case 'pull':
      if (state.massG !== null && integer(action.degrees,-maxAngle,maxAngle)) return change({...setup,angleDeg:action.degrees});
      break;
    case 'release':
      if (!attached(state)) return {message:labels.install};
      if (Math.abs(state.angleDeg)<2) return {message:labels.minAngle};
      return change({phase:'swinging'});
  }
  return {message:labels.bad};
}

function measure(state) {
  if (!validate(state) || state.phase !== 'measured') return null;
  const passes = pendulumPasses(state);
  const durationMs = Math.round(passes.at(-1) * 1000) - Math.round(passes[0] * 1000);
  const periodS = durationMs / (1000 * intervals);
  return {lengthM:state.lengthCm / 100, periodSquaredS2:periodS ** 2, massKg:state.massG / 1000,
    launchDeg:Math.abs(state.angleDeg), durationS:durationMs / 1000, periodS};
}

const width = 600, height = 492, pivot = {x:300,y:58};
const gateOffset = 104;
function position(state, angle, offset = 0) {
  const radius = state.lengthCm * 1.36 + offset;
  return {x:pivot.x + radius * Math.sin(angle * radians),y:pivot.y + radius * Math.cos(angle * radians)};
}

function mount(host, {getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win = host.ownerDocument.defaultView;
  const controller = new win.AbortController();
  const opts = {signal:controller.signal};
  host.innerHTML = `
    <div class="pendulum-setup">
      <label>${t(labels.length)} <select data-pendulum-length>${Array.from({length:16},(_,i) => 50 + i * 10).map(l => `<option value="${l}">${l} cm</option>`).join('')}</select></label>
      <label>${t(labels.mass)} <select data-pendulum-mass><option value="">${t(['Chọn quả để treo','Select a bob to hang'])}</option>
        <option value="250">250 g</option><option value="500">500 g</option><option value="750">750 g</option></select></label>
      <button data-pendulum-action="mount" type="button">${t(labels.mount)}</button>
    </div>
    <div class="pendulum-stage">
      <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
      <button data-pendulum-tool="bob" type="button" hidden>●</button>
      <button data-pendulum-tool="gate" type="button" hidden>⛶</button>
    </div>
    <p class="pendulum-directions">${t(['Kéo quả nặng sang bên và kéo cổng dọc theo cung dưới. Có thể dùng phím mũi tên để chỉnh từng độ.', 'Pull the bob to one side and move the photogate along the lower arc. Use the arrow keys for one-degree steps.'])}</p>
    <div class="pendulum-setup" data-pendulum-spatial hidden>
      <label>${t(['Góc thả','Release angle'])} <input data-pendulum-degree="pull" type="number" min="-15" max="15" step="1"> °</label>
      <label>${t(['Góc cổng','Gate angle'])} <input data-pendulum-degree="aim" type="number" min="-15" max="15" step="1"> °</label>
    </div>
    <div class="pendulum-console">
      <button data-pendulum-action="release" type="button">${t(labels.release)}</button>
      <button data-pendulum-action="hold" type="button" hidden>${t(labels.hold)}</button>
      <span>${t(['Góc thả','Release angle'])} <output data-pendulum-angle></output></span>
      <span>${t(['Góc cổng','Gate angle'])} <output data-pendulum-align></output></span>
      <span>${t(['Qua cổng','Gate passes'])} <output data-pendulum-passes>0/3</output></span>
    </div>
    <p class="pendulum-status" role="status"></p>`;
  const q = selector => host.querySelector(selector);
  const stage = q('.pendulum-stage'), ctx = q('canvas').getContext('2d');
  const bob = q('[data-pendulum-tool=bob]'), gate = q('[data-pendulum-tool=gate]');
  const length = q('[data-pendulum-length]'), mass = q('[data-pendulum-mass]');
  const angleInput = q('[data-pendulum-degree=pull]'), gateInput = q('[data-pendulum-degree=aim]');
  const action = id => q(`[data-pendulum-action=${id}]`);
  let drag, began = null, frame = 0, completionTried = false;
  let pose={angle:0,count:0};
  const setText = (node,value) => { if (node.textContent !== value) node.textContent = value; };

  function line(a,b,color,thickness = 1) {
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  function place(node,state,degrees,offset,label) {
    const {x,y} = position(state,degrees,offset);
    node.style.left = `${100 * x / width}%`;
    node.style.top = `${100 * y / height}%`;
    if (!node.disabled) node.setAttribute('aria-label', `${t(label)}, ${degrees}°`);
  }

  let elapsedSeconds=0;
  function draw(state, seconds) {
    elapsedSeconds=seconds??0;
    const shown = drag?.angle === undefined ? state : {...state,[drag.tool === 'bob' ? 'angleDeg' : 'gateDeg']:drag.angle};
    const angle = state.phase === 'measured' ? shown.gateDeg : seconds !== null ? pendulumAngle(shown,seconds) : shown.angleDeg;
    const count = state.phase === 'measured' ? 3 : (seconds !== null && pendulumPasses(state)?.filter(pass => pass <= seconds).length || 0);
    pose={angle,count};
    setText(q('[data-pendulum-angle]'), `${shown.angleDeg}°`);
    setText(q('[data-pendulum-align]'), shown.gateDeg === null ? '—' : `${shown.gateDeg}°`);
    setText(q('[data-pendulum-passes]'), `${count}/3`);
    if (!bob.hidden) place(bob,shown,angle,0,labels.mass);
    if (!gate.hidden) place(gate,shown,shown.gateDeg,gateOffset,labels.gate);
    if (!ctx) return;
    ctx.fillStyle = '#162e3b';
    ctx.fillRect(0,0,width,height);
    line({x:118,y:38},{x:482,y:38},'#a9c5cf',12);
    line({x:pivot.x,y:38},pivot,'#a9c5cf',4);
    ctx.setLineDash([5,5]);
    line(pivot,{x:pivot.x,y:height - 17},'#7ea4aa');
    ctx.setLineDash([]);
    for (let deg = -15; deg <= 15; deg++) {
      const major = deg % 5 === 0;
      line(position(shown,deg,40),position(shown,deg,major ? 51 : 45),'#a9c5cf',major ? 2 : 1);
    }
    if (!gate.hidden) line(position(shown,shown.gateDeg,gateOffset),position(shown,shown.gateDeg,-10),'#77d4b0',3);
    if (!bob.hidden) line(pivot,position(shown,angle),'#eaf5fb',3);
  }

  function tick(stamp) {
    const state = getState();
    if (state.phase !== 'swinging' || began === null) return;
    const seconds = Math.max(0,(stamp - began) / 1000), passes = pendulumPasses(state);
    if (state.phase === 'swinging' && !completionTried && passes && seconds >= passes.at(-1)) {
      completionTried = true;
      if (!dispatch({type:'complete',seconds})) draw(state,seconds);
    } else draw(state,seconds);
    if (getState().phase === 'swinging') frame = labTime.requestAnimationFrame(tick);
  }

  function paint(state = getState()) {
    const swing = state.phase === 'swinging';
    if (state.phase === 'setup') { labTime.cancelAnimationFrame(frame); began = null; }
    const live = began === null ? null : Math.max(0,(labTime.performance.now() - began) / 1000);
    bob.hidden = state.massG === null;
    gate.hidden = state.gateDeg === null;
    mass.value = state.massG === null ? '' : state.massG;
    length.value = state.lengthCm;
    mass.disabled = length.disabled = bob.disabled = gate.disabled = swing || live !== null;
    angleInput.disabled=bob.disabled||bob.hidden;
    gateInput.disabled=gate.disabled||gate.hidden;
    angleInput.value=state.angleDeg;
    gateInput.value=state.gateDeg??'';
    action('mount').disabled = !gate.hidden;
    action('hold').hidden = state.phase === 'setup';
    action('release').hidden = swing || live !== null;
    action('release').disabled = !attached(state) || Math.abs(state.angleDeg) < 2;
    const message = swing ? began === null ? labels.interrupted : !pendulumPasses(state) ? labels.miss : labels.waiting
      : state.phase === 'measured' ? labels.ready : attached(state) ? labels.set : labels.install;
    setText(q('.pendulum-status'),t(message));
    draw(state,live);
  }

  host.addEventListener('change', event => {
    if (event.target === length) dispatch({type:'length',lengthCm:Number(length.value)});
    if (event.target === mass) dispatch({type:'hang',massG:mass.value ? Number(mass.value) : null});
    if (event.target === angleInput || event.target === gateInput) {
      const field=event.target;
      if (!dispatch({type:field.dataset.pendulumDegree,degrees:Number.isFinite(field.valueAsNumber)?field.valueAsNumber:null})) paint();
    }
  },opts);
  function release() {
    if (getState().phase==='swinging') return;
    completionTried = false;
    began = labTime.performance.now();
    if (dispatch({type:'release'})) frame = labTime.requestAnimationFrame(tick);
    else began = null;
  }
  host.addEventListener('click', event => {
    const type = event.target.closest('[data-pendulum-action]')?.dataset.pendulumAction;
    if (!type) return;
    if (type === 'release') release();
    else dispatch({type});
  },opts);
  const move = (tool,degrees) => dispatch({type:tool === 'bob' ? 'pull' : 'aim',degrees});
  stage.addEventListener('keydown', event => {
    const tool = event.target.dataset.pendulumTool;
    if (!tool || !['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home'].includes(event.key)) return;
    event.preventDefault();
    const angle = tool === 'bob' ? getState().angleDeg : getState().gateDeg;
    const change = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
    move(tool,event.key === 'Home' ? 0 : Math.max(-maxAngle,Math.min(maxAngle,angle + change)));
  },opts);
  stage.addEventListener('pointerdown', event => {
    const target = event.target.closest('[data-pendulum-tool]');
    if (!target || target.disabled || event.button !== 0 || drag) return;
    drag = {pointer:event.pointerId,tool:target.dataset.pendulumTool};
    stage.setPointerCapture(drag.pointer);
  },opts);
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointer) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * width - pivot.x;
    const y = (event.clientY - rect.top) / rect.height * height - pivot.y;
    drag.angle = Math.max(-maxAngle,Math.min(maxAngle,Math.round(Math.atan2(x,Math.max(1,y)) / radians)));
    draw(getState(),null);
  },opts);
  function stop(event, commit) {
    if (event.pointerId !== drag?.pointer) return;
    const {angle,tool} = drag;
    drag = null;
    if (commit && angle !== undefined) move(tool,angle);
    else paint();
  }
  stage.addEventListener('pointerup', event => stop(event,true),opts);
  for (const type of ['pointercancel','lostpointercapture']) stage.addEventListener(type,event => stop(event,false),opts);
  paint();
  return {
    paint, release, pose:()=>pose, seconds:()=>elapsedSeconds,
    setSpatialMode(enabled) {q('[data-pendulum-spatial]').hidden=!enabled;},
    destroy() { labTime.cancelAnimationFrame(frame); controller.abort(); }
  };
}

export const practice = {
  id:'pendulum',name:['Con lắc đơn','Simple pendulum'],
  prompt:['Treo một quả nặng và đặt cổng quang trên cung. Kéo quả nặng sang bên rồi thả để đo thời gian giữa ba lần qua cổng cùng chiều.',
    'Hang a bob and position the photogate on the arc. Pull the bob aside and release it to time three passes in the same direction.'],
  task:['Đổi chiều dài và đo lại trong các lượt riêng. Vẽ T² theo chiều dài. Sau đó đổi quả nặng, giữ chiều dài và so sánh chu kì.',
    'Change the string length and repeat in separate trials. Plot T² against length. Then change the bob at a fixed length and compare periods.'],
  limitations:['Mô hình góc nhỏ (tối đa 15°), dây không dãn, g = 9,81 m/s². Cổng bỏ qua điểm quay đầu và đồng hồ chia 0,001 s.',
    'Small-angle model up to 15°, inextensible string and g = 9.81 m/s². The gate ignores turning points and the timer reads to 0.001 s.'],
  columns:[
    {key:'lengthM',label:labels.length,unit:'m'},
    {key:'periodSquaredS2',label:['Bình phương chu kì','Period squared'],unit:'s²'},
    {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
    {key:'launchDeg',label:['Góc thả','Release angle'],unit:'°'},
    {key:'durationS',label:['Thời gian hai chu kì','Time for two periods'],unit:'s'},
    {key:'periodS',label:['Chu kì đo','Measured period'],unit:'s'}
  ],
  initial, validate, apply, measure, mount,
  validateReading(state,values) {
    const expected = measure(state);
    return !!expected && this.columns.every(({key}) => values[key] === expected[key]);
  }
};
