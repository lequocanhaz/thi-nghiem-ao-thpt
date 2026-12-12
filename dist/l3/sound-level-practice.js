import {evaluate} from '../models.js?v=74';

const extent = 20;
const aperture = 4;
const width = 620, height = 320;
const micX = 486, mid = 160, pxPerCm = 4.6;
const words = {
  invalid:['Thao tác hoặc mức nguồn nằm ngoài miền đo.','The action or source level is outside the instrument range.'],
  missing:['Lắp bộ phát và micrô trước khi hiệu chuẩn hoặc đo.','Mount the source and microphone before calibrating or measuring.'],
  align:['Đưa micrô vào vùng đo giữa hai vạch xanh.','Move the microphone into the measurement zone between the green lines.'],
  reference:['Chọn tín hiệu chuẩn I₀ để đặt mốc 0 dB.','Select the I₀ reference signal to set the 0 dB reference.'],
  needCalibration:['Cần đặt mốc 0 dB với tín hiệu chuẩn trước.','Set the 0 dB reference first.'],
  chooseSample:['Chuyển bộ phát sang tín hiệu khảo sát rồi lấy số đo.','Switch the source to the test signal and take a reading.'],
  calibrated:['Đã đặt mốc 0 dB. Chuyển sang tín hiệu khảo sát.','The 0 dB reference is set. Switch to the test signal.'],
  ready:['Micrô đã thu tín hiệu. Có thể ghi số đo.','The microphone has captured the signal. Record the reading.'],
};
const range = (n,min,max) => Number.isInteger(n) && n >= min && n <= max;
const initial = () => ({source:false,micCm:null,tenths:-60,signal:'off',calibrated:false,read:false});
const fitted = state => state.source && state.micCm !== null;
const aligned = state => fitted(state) && Math.abs(state.micCm) <= aperture;

function validate(state) {
  return !!state && Object.getPrototypeOf(state) === Object.prototype && Object.keys(state).length === 6 &&
    typeof state.source === 'boolean' && (state.micCm === null || range(state.micCm,-extent,extent)) &&
    range(state.tenths,-120,-20) && ['off','reference','sample'].includes(state.signal) &&
    (state.source || state.signal === 'off') && typeof state.calibrated === 'boolean' &&
    (fitted(state) || !state.calibrated) && typeof state.read === 'boolean' &&
    (!state.read || (state.calibrated && aligned(state) && state.signal === 'sample'));
}

function apply(state,action) {
  if (!validate(state)) return {message:words.invalid};
  const set = update => ({state:{...state,...update,read:false}});
  switch (action?.type) {
    case 'mount-source':
      if (!state.source) return set({source:true});
      break;
    case 'mount-mic':
      if (state.micCm === null) return set({micCm:12});
      break;
    case 'position':
      if (state.micCm !== null && range(action.value,-extent,extent)) {
        return action.value === state.micCm ? {state} : set({micCm:action.value});
      }
      break;
    case 'level':
      if (range(action.value,-120,-20)) return set({tenths:action.value});
      break;
    case 'signal':
      if (!state.source) return {message:words.missing};
      if (['off','reference','sample'].includes(action.value)) return set({signal:action.value});
      break;
    case 'calibrate':
    case 'read':
      if (!fitted(state)) return {message:words.missing};
      if (!aligned(state)) return {message:words.align};
      if (action.type === 'calibrate') {
        return state.signal === 'reference' ? {...set({calibrated:true}),message:words.calibrated} : {message:words.reference};
      }
      if (!state.calibrated) return {message:words.needCalibration};
      if (state.signal !== 'sample') return {message:words.chooseSample};
      return {state:{...state,read:true},message:words.ready};
  }
  return {message:words.invalid};
}

function measure(state) {
  if (!validate(state) || !state.read) return null;
  const exponent = state.tenths / 10;
  const {level,intensity,ratio} = evaluate('sound_level',{exponent});
  return {exponent,decibels:Math.round(level),intensityMicro:intensity,ratio,micCm:state.micCm};
}

function mount(host,{getState,dispatch,t}) {
  const win = host.ownerDocument.defaultView;
  const cleanup = new win.AbortController();
  const opts = {signal:cleanup.signal};
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']));
  host.innerHTML = `
    <div class="meter-setup">
      <button type="button" data-spl-action="mount-source">${t(['Lắp bộ phát','Mount source'])}</button>
      <button type="button" data-spl-action="mount-mic">${t(['Đặt micrô lên ray','Fit microphone'])}</button>
    </div>
    <div class="meter-stage">
      <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
      <button data-spl-mic type="button" role="slider" aria-orientation="vertical"
        aria-label="${t(['Vị trí micrô','Microphone position'])}" aria-valuemin="-20" aria-valuemax="20" hidden>◉</button>
    </div>
    <p class="meter-hint">${t(['Kéo micrô trên ray để vào vùng đo. Dùng phím mũi tên nếu cần dịch từng centimét.',
        'Drag the microphone into the measurement zone. Use arrow keys for one-centimetre steps.'])}</p>
    <div class="meter-setup">
      <label>${t(['Tín hiệu','Signal'])}
        <select data-spl-signal><option value="off">${t(['Tắt','Off'])}</option>
          <option value="reference">${t(['Chuẩn I₀','I₀ reference'])}</option>
          <option value="sample">${t(['Khảo sát','Test signal'])}</option></select>
      </label>
      <label>${t(['Số mũ của I (W/m²)','Exponent of I (W/m²)'])}
        <input type="number" data-spl-level min="-12" max="-2" step=".1">
      </label>
    </div>
    <div class="meter-setup">
      <button data-spl-action="calibrate" type="button">${t(['Đặt mốc 0 dB','Set 0 dB reference'])}</button>
      <button data-spl-action="read" type="button" class="practice-primary">${t(['Đọc máy đo','Read the meter'])}</button>
      <span data-spl-calibration></span>
    </div>`;
  const q = selector => host.querySelector(selector);
  const stage = q('.meter-stage'), ctx = q('canvas').getContext('2d');
  const mic = q('[data-spl-mic]'), signal = q('[data-spl-signal]'), strength = q('[data-spl-level]');
  const label = q('[data-spl-calibration]');
  let drag;
  const micY = position => mid + pxPerCm * position;

  function line(x1,y1,x2,y2,color,thickness=1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }

  function paint(state=getState()) {
    const shown = drag?.position ?? state.micCm;
    mic.hidden = shown === null;
    if (shown !== null) {
      mic.style.left = (100 * micX / width) + '%';
      mic.style.top = (100 * micY(shown) / height) + '%';
      mic.setAttribute('aria-valuenow',String(shown));
      mic.setAttribute('aria-valuetext',format.format(shown) + ' cm');
    }
    q('[data-spl-action=mount-source]').disabled = state.source;
    q('[data-spl-action=mount-mic]').disabled = state.micCm !== null;
    signal.value = state.signal;
    strength.value = state.tenths / 10;
    label.textContent = t(state.calibrated ? ['Đã đặt mốc','Reference set'] : ['Chưa đặt mốc','Reference unset']);
    if (!ctx) return;
    ctx.fillStyle = '#183041';
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle = '#285b52';
    ctx.fillRect(150,micY(-aperture),micX-150,2*aperture*pxPerCm);
    for (const border of [-aperture,aperture]) line(150,micY(border),micX,micY(border),'#a6e0c1',2);
    if (state.source) {
      ctx.fillStyle = '#aacae2';
      ctx.fillRect(54,mid-47,96,94);
      ctx.fillStyle = '#152d3d';
      ctx.beginPath();
      ctx.arc(101,mid,29,0,Math.PI*2);
      ctx.fill();
      if (state.signal !== 'off') {
        for (let x=170;x<micX-10;x+=20) line(x,micY(-aperture)+3,x,micY(aperture)-3,'#f5d081',2);
      }
    }
    line(micX,micY(-extent),micX,micY(extent),'#c1d6e4',3);
    ctx.font = '24px system-ui';
    ctx.fillStyle = '#e3eff4';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const centimetres of [-20,-10,0,10,20]) {
      const y = micY(centimetres);
      line(micX+4,y,micX+18,y,'#b7cdda',2);
      ctx.fillText(centimetres + ' cm',micX+42,y);
    }
  }

  host.addEventListener('click',event => {
    const type = event.target.closest('[data-spl-action]')?.dataset.splAction;
    if (type) dispatch({type});
  },opts);
  signal.addEventListener('change',() => { if (!dispatch({type:'signal',value:signal.value})) paint(); },opts);
  strength.addEventListener('change',() => {
    const value = strength.valueAsNumber * 10;
    const rounded = Math.round(value);
    if (!dispatch({type:'level',value:Math.abs(rounded-value)<1e-8 ? rounded : null})) paint();
  },opts);
  const bounded = value => Math.max(-extent,Math.min(extent,value));
  mic.addEventListener('keydown',event => {
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const position = event.key === 'Home' ? 0 : event.key === 'End' ? extent :
      bounded(getState().micCm + (event.key === 'ArrowDown' ? 1 : -1));
    dispatch({type:'position',value:position});
  },opts);
  mic.addEventListener('pointerdown',event => {
    if (event.button !== 0 || drag) return;
    drag = {id:event.pointerId};
    mic.setPointerCapture(drag.id);
  },opts);
  mic.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    const box = stage.getBoundingClientRect();
    const pixels = (event.clientY - box.top) * height / box.height;
    drag.position = bounded(Math.round((pixels-mid)/pxPerCm));
    paint();
  },opts);
  function finish(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const position = drag.position;
    drag = null;
    if (!commit || position === undefined || !dispatch({type:'position',value:position})) paint();
  }
  mic.addEventListener('pointerup',event => finish(event,true),opts);
  mic.addEventListener('pointercancel',event => finish(event,false),opts);
  mic.addEventListener('lostpointercapture',event => finish(event,false),opts);
  paint();
  return {paint,destroy:()=>cleanup.abort()};
}

const columns = [
  {key:'exponent',label:['Số mũ của I','Exponent of I'],unit:''},
  {key:'decibels',label:['Mức cường độ âm','Sound intensity level'],unit:'dB'},
  {key:'intensityMicro',label:['Cường độ âm','Sound intensity'],unit:'µW/m²'},
  {key:'ratio',label:['Tỉ số I/I₀','I/I₀ ratio'],unit:''},
  {key:'micCm',label:['Vị trí micrô','Microphone position'],unit:'cm'},
];
export const practice = {
  id:'sound_level',
  name:['Mức cường độ âm và thang decibel','Sound intensity and the decibel scale'],
  prompt:['Lắp bộ phát và đưa micrô vào vùng đo. Đặt mốc theo tín hiệu chuẩn rồi đo cường độ khảo sát.',
    'Mount the source and place the microphone in the measurement zone. Set the reference, then measure the test intensity.'],
  task:['Giữ nguyên micrô. Tăng cường độ mỗi lần gấp 10 và ghi mức dB. Hãy dùng các số đo để giải thích độ tăng của mức cường độ.',
    'Keep the microphone fixed. Increase intensity by a factor of ten and record the level each time. Explain how the level increments using the readings.'],
  limitations:['Tín hiệu mô phỏng có cường độ đều trong vùng đo. Mốc I₀ = 10⁻¹² W/m², độ chia 1 dB. Cường độ và mức cường độ không mô phỏng cảm giác độ to.',
    'The simulated signal has uniform intensity in the measurement zone. I₀ is 10⁻¹² W/m² and the meter resolves 1 dB. Intensity and level do not simulate perceived loudness.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,values) {
    const actual = measure(state);
    return !!actual && !!values && columns.every(({key}) => values[key] === actual[key]);
  }
};
