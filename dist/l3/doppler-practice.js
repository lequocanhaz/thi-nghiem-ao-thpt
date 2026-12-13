export const waveSpeed = 343;
const pulseCount = 6;
const scaleTime = 36;
const gap = {min:12,max:48};
const width = 660, height = 232;
const rail = {left:34,right:626,min:-16,max:84,mid:116};
const labels = {
  mountSource: ['Đặt loa lên ray', 'Mount the speaker'],
  mountReceiver: ['Gắn micrô lên ray', 'Mount the microphone'],
  start: ['Phát 6 xung và đo', 'Emit six pulses and measure'],
  reset: ['Chuẩn bị lượt tiếp theo', 'Prepare the next run'],
  distance: ['Vị trí ban đầu của micrô', 'Microphone starting position'],
  frequency: ['Tần số nguồn', 'Source cadence'],
  sourceSpeed: ['Tốc độ loa về phía micrô', 'Speaker speed towards microphone'],
  receiverSpeed: ['Vận tốc micrô hướng về loa', 'Microphone velocity towards speaker'],
  fit: ['Đặt cả loa và micrô lên ray để đo.', 'Mount both the speaker and the microphone.'],
  prepare: ['Kéo micrô trên ray để chọn khoảng cách ban đầu. Dùng phím mũi tên để chỉnh từng mét.', 'Drag the microphone on the rail to set its starting position. Use the arrow keys for one-metre steps.'],
  sample: ['Chờ micrô nhận đủ xung.', 'Wait for the microphone to receive all six pulses.'],
  result: ['Micrô đã bắt đủ sáu xung. Có thể ghi số đo.', 'The microphone captured six pulses. The readings can be recorded.'],
  interrupted: ['Lượt đo bị gián đoạn. Chuẩn bị lại để phát xung mới.', 'The run was interrupted. Prepare the track to send a fresh pulse train.'],
  invalid: ['Thao tác không phù hợp với thiết lập đang dùng.', 'This action is unavailable for the current setup.'],
};
const inRange = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const ready = state => state.speaker && state.receiver;
const round = (value,digits) => Number(value.toFixed(digits));

function initial() {
  return {speaker:false,receiver:false,gapM:30,frequencyHz:440,speedMps:30,phase:'idle'};
}

function valid(state,movingSource) {
  return !!state && Object.getPrototypeOf(state) === Object.prototype && Object.keys(state).length === 6 &&
    typeof state.speaker === 'boolean' && typeof state.receiver === 'boolean' &&
    inRange(state.gapM,gap.min,gap.max) && inRange(state.frequencyHz,100,1000) && state.frequencyHz % 10 === 0 &&
    inRange(state.speedMps,movingSource ? 0 : -100,100) &&
    (state.phase === 'idle' || (ready(state) && ['running','complete'].includes(state.phase)));
}

export function pulseFlight(state,movingSource) {
  const interval = 1 / state.frequencyHz;
  const sourceSpeed = movingSource ? state.speedMps : 0;
  const detectorSpeed = movingSource ? 0 : -state.speedMps;
  const pulses = Array.from({length:pulseCount},(_,index) => {
    const emitted = index * interval;
    const sourceX = sourceSpeed * emitted;
    const arrives = (state.gapM - sourceX + waveSpeed * emitted) / (waveSpeed - detectorSpeed);
    return {emitted,sourceX,arrives};
  });
  return {pulses,sourceSpeed,detectorSpeed};
}

function measure(state,movingSource) {
  if (!valid(state,movingSource) || state.phase !== 'complete') return null;
  const {pulses} = pulseFlight(state,movingSource);
  const span = pulses.at(-1).arrives - pulses[0].arrives;
  const common = {speedMps:state.speedMps,receivedHz:round((pulseCount - 1) / span,1),
    sourceHz:state.frequencyHz,gapM:state.gapM,spanMs:round(span * 1000,3)};
  const front = (waveSpeed - (movingSource ? state.speedMps : 0)) / state.frequencyHz;
  return movingSource
    ? {...common,frontM:round(front,3),rearM:round((waveSpeed + state.speedMps) / state.frequencyHz,3)}
    : {...common,wavelengthM:round(front,3)};
}

function apply(state,action,movingSource) {
  if (!valid(state,movingSource)) return {message:labels.invalid};
  const set = change => ({state:{...state,...change,phase:'idle'}});
  switch (action?.type) {
    case 'reset':
      return set({});
    case 'complete':
      if (state.phase !== 'running') break;
      if (!Number.isFinite(action.seconds) || action.seconds < pulseFlight(state,movingSource).pulses.at(-1).arrives) {
        return {message:labels.sample};
      }
      return {state:{...state,phase:'complete'},message:labels.result};
    case 'start':
      if (!ready(state)) return {message:labels.fit};
      if (state.phase !== 'idle') break;
      return {state:{...state,phase:'running'}};
    case 'install':
      if (state.phase !== 'running' && ['speaker','receiver'].includes(action.part) && !state[action.part]) {
        return set({[action.part]:true});
      }
      break;
    case 'gap':
      if (state.phase !== 'running' && state.receiver && inRange(action.value,gap.min,gap.max)) {
        return action.value === state.gapM ? {state} : set({gapM:action.value});
      }
      break;
    case 'frequency':
      if (state.phase !== 'running' && inRange(action.value,100,1000) && action.value % 10 === 0) {
        return set({frequencyHz:action.value});
      }
      break;
    case 'speed':
      if (state.phase !== 'running' && inRange(action.value,movingSource ? 0 : -100,100)) {
        return set({speedMps:action.value});
      }
  }
  return {message:labels.invalid};
}

function railX(metres) {
  return rail.left + (rail.right - rail.left) * (metres - rail.min) / (rail.max - rail.min);
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)},movingSource) {
  const win = host.ownerDocument.defaultView;
  const controller = new win.AbortController();
  const opts = {signal:controller.signal};
  const number = new Intl.NumberFormat(t(['vi-VN','en-US']));
  const speedCaption = t(movingSource ? labels.sourceSpeed : labels.receiverSpeed);
  host.innerHTML = `
    <div class="doppler-instruments">
      <button type="button" data-doppler-install="speaker">${t(labels.mountSource)}</button>
      <button type="button" data-doppler-install="receiver">${t(labels.mountReceiver)}</button>
    </div>
    <div class="doppler-stage">
      <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
      <span class="doppler-speaker" hidden aria-hidden="true">▶</span>
      <button class="doppler-mic" type="button" data-doppler-mic role="slider" aria-label="${t(labels.distance)}"
        aria-valuemin="${gap.min}" aria-valuemax="${gap.max}" hidden>●</button>
    </div>
    <p class="doppler-hint">${t(labels.prepare)}</p>
    <div class="doppler-instruments">
      <label>${t(labels.frequency)} <input type="number" data-doppler-setting="frequency" min="100" max="1000" step="10"> Hz</label>
      <label>${speedCaption} <input type="number" data-doppler-setting="speed" min="${movingSource?0:-100}" max="100"> m/s</label>
    </div>
    <div class="doppler-instruments">
      <button type="button" class="practice-primary" data-doppler-action="start">${t(labels.start)}</button>
      <button type="button" data-doppler-action="reset" hidden>${t(labels.reset)}</button>
      <output data-doppler-pulses aria-live="off">0/6</output>
    </div>
    <p class="doppler-feedback" role="status"></p>`;
  const q = selector => host.querySelector(selector);
  const stage = q('.doppler-stage'), ctx = q('canvas').getContext('2d');
  const mic = q('[data-doppler-mic]'), speaker = q('.doppler-speaker');
  const feedback = q('.doppler-feedback'), pulseDisplay = q('[data-doppler-pulses]');
  const installSource = q('[data-doppler-install=speaker]'), installReceiver = q('[data-doppler-install=receiver]');
  const frequency = q('[data-doppler-setting=frequency]'), speed = q('[data-doppler-setting=speed]');
  const start = q('[data-doppler-action=start]'), reset = q('[data-doppler-action=reset]');
  let began = null, frame = 0, drag = null, completionTried = false, frameSeconds=0, spatial=false;

  function place(element,x) {
    element.style.left = (100 * railX(x) / width) + '%';
  }

  function line(x1,y1,x2,y2,color,lineWidth=1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }

  function draw(state,seconds=0) {
    frameSeconds=seconds;
    const shown = drag?.metres === undefined ? state : {...state,gapM:drag.metres};
    const flight = pulseFlight(shown,movingSource);
    const receiverX = shown.gapM + flight.detectorSpeed * seconds;
    const emitterX = flight.sourceSpeed * seconds;
    place(mic,receiverX);
    place(speaker,emitterX);
    mic.setAttribute('aria-valuenow',String(shown.gapM));
    mic.setAttribute('aria-valuetext',number.format(shown.gapM) + ' m');
    const received = (state.phase === 'idle' || !seconds) ? 0 : flight.pulses.filter(pulse => pulse.arrives <= seconds).length;
    const progress = received + '/' + pulseCount;
    if (pulseDisplay.textContent !== progress) pulseDisplay.textContent = progress;
    if (!ctx || spatial) return;
    ctx.fillStyle = '#182e3e';
    ctx.fillRect(0,0,width,height);
    const y = rail.mid;
    line(rail.left,y,rail.right,y,'#bdcbd4',4);
    ctx.font = '24px system-ui';
    ctx.fillStyle = '#e3eff3';
    ctx.textAlign = 'center';
    for (let metres=-10;metres<=80;metres+=10) {
      const x=railX(metres);
      line(x,y+12,x,y+23,'#99b6c6');
      ctx.fillText(metres + ' m',x,y+46);
    }
    if (state.phase === 'idle' || !seconds) return;
    for (const pulse of flight.pulses) {
      if (seconds < pulse.emitted) break;
      const radius = waveSpeed * (seconds - pulse.emitted);
      const front = pulse.sourceX + radius;
      const rear = pulse.sourceX - radius;
      if (front <= rail.max) {
        const x = railX(front);
        line(x,y-54,x,y-15,pulse.arrives<=seconds ? '#66e0bc' : '#ffd37b',2);
      }
      if (rear >= rail.min) {
        const x=railX(rear);
        line(x,y-54,x,y-15,'#ffd37b',2);
      }
    }
  }

  function paint(state=getState()) {
    const running = state.phase === 'running';
    const live = running && began !== null;
    if (!running) {
      labTime.cancelAnimationFrame(frame);
      began = null;
    }
    installSource.disabled = state.speaker;
    installReceiver.disabled = state.receiver;
    frequency.value = state.frequencyHz;
    speed.value = state.speedMps;
    frequency.disabled = speed.disabled = mic.disabled = running;
    mic.hidden = !state.receiver;
    speaker.hidden = !state.speaker;
    start.hidden = state.phase !== 'idle';
    reset.hidden = state.phase === 'idle';
    const status = state.phase === 'complete' ? labels.result : running ?
      (live ? labels.sample : labels.interrupted) : ready(state) ? labels.prepare : labels.fit;
    const message = t(status);
    if (feedback.textContent !== message) feedback.textContent = message;
    draw(state,state.phase === 'complete' ? pulseFlight(state,movingSource).pulses.at(-1).arrives : 0);
  }

  function tick(stamp) {
    const state = getState();
    if (began === null || state.phase !== 'running') return;
    const seconds = Math.max(0,(stamp - began) / (1000 * scaleTime));
    const end = pulseFlight(state,movingSource).pulses.at(-1).arrives;
    if (seconds >= end && !completionTried) {
      completionTried = true;
      if (!dispatch({type:'complete',seconds})) draw(state,end);
      return;
    }
    draw(state,seconds);
    frame = labTime.requestAnimationFrame(tick);
  }

  function startFlight() {
    began = labTime.performance.now();
    completionTried = false;
    if (dispatch({type:'start'})) frame = labTime.requestAnimationFrame(tick);
    else began = null;
  }
  host.addEventListener('click',event => {
    const element = event.target.closest('button');
    if (!element) return;
    if (element.dataset.dopplerInstall) dispatch({type:'install',part:element.dataset.dopplerInstall});
    if (element === start) startFlight();
    if (element === reset) dispatch({type:'reset'});
  },opts);
  host.addEventListener('change',event => {
    const type = event.target.dataset.dopplerSetting;
    if (type && !dispatch({type,value:event.target.valueAsNumber})) paint();
  },opts);
  const clamped = value => Math.max(gap.min,Math.min(gap.max,value));
  mic.addEventListener('keydown',event => {
    if (mic.disabled || !['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
    const value = event.key === 'Home' ? gap.min : event.key === 'End' ? gap.max : clamped(getState().gapM + direction);
    dispatch({type:'gap',value});
  },opts);
  mic.addEventListener('pointerdown',event => {
    if (spatial || mic.disabled || event.button !== 0 || drag) return;
    drag = {id:event.pointerId};
    mic.setPointerCapture(event.pointerId);
  },opts);
  mic.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    const rect = stage.getBoundingClientRect();
    const relativeX = (event.clientX - rect.left) / rect.width * width;
    drag.metres = clamped(Math.round(rail.min + (relativeX - rail.left) / (rail.right - rail.left) * (rail.max - rail.min)));
    draw(getState());
  },opts);
  function finish(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const value = drag.metres;
    drag = null;
    if (!commit || value === undefined || !dispatch({type:'gap',value})) paint();
  }
  mic.addEventListener('pointerup',event => finish(event,true),opts);
  mic.addEventListener('pointercancel',event => finish(event,false),opts);
  mic.addEventListener('lostpointercapture',event => finish(event,false),opts);
  paint();
  return {paint,startFlight,time:()=>frameSeconds,active:()=>began!==null&&getState().phase==='running',
    setSpatialMode(value){spatial=value;if(!value)draw(getState(),frameSeconds);},
    destroy() { labTime.cancelAnimationFrame(frame); controller.abort(); }};
}

const limit = [
  'Không khí đứng yên, tốc độ âm 343 m/s. Bàn quay chậm để quan sát đường đi của xung. Đồng hồ vẫn dùng thời gian mô hình và làm tròn tần số đến 0,1 Hz.',
  'Still air, with sound speed 343 m/s. The bench slows the pulse motion for observation. The timer uses model time and rounds frequency to 0.1 Hz.'
];

function bench(id,movingSource,spec) {
  const columns = [
    {key:'speedMps',label:movingSource ? labels.sourceSpeed : labels.receiverSpeed,unit:'m/s'},
    {key:'receivedHz',label:['Tần số nhận','Received frequency'],unit:'Hz'},
    {key:'sourceHz',label:labels.frequency,unit:'Hz'},
    {key:'spanMs',label:['Thời gian giữa xung đầu và cuối','Time between first and last pulses'],unit:'ms'},
    {key:'gapM',label:['Khoảng cách ban đầu','Starting distance'],unit:'m'},
    ...spec.wavelengths
  ];
  return {id,name:spec.name,prompt:spec.prompt,task:spec.task,limitations:limit,columns,initial,
    validate:state=>valid(state,movingSource),apply:(state,action)=>apply(state,action,movingSource),
    measure:state=>measure(state,movingSource),mount:(host,api)=>mount(host,api,movingSource),
    validateReading(state,values) {
      const actual = measure(state,movingSource);
      return !!actual && !!values && columns.every(({key}) => values[key] === actual[key]);
    }
  };
}

export const doppler_sourcePractice = bench('doppler_source',true,{
  name:['Doppler khi nguồn tiến lại','Doppler shift from a moving source'],
  prompt:['Đặt loa và micrô lên ray. Kéo micrô đến một mốc, chọn tốc độ loa rồi phát một chuỗi xung để đo tần số nhận.',
    'Mount the speaker and microphone. Place the microphone at a mark, choose the speaker speed, then send a pulse train and measure its frequency.'],
  task:['Giữ nguyên tần số phát. Đo khi loa đứng yên và ở hai tốc độ tiến lại khác nhau. So sánh khoảng cách giữa các mặt sóng trước và sau loa.',
    'Hold the emitted frequency fixed. Measure with the speaker at rest and at two approaching speeds. Compare the wave spacing ahead of and behind the speaker.'],
  wavelengths:[{key:'frontM',label:['Khoảng cách mặt sóng phía trước','Wave spacing ahead'],unit:'m'},
    {key:'rearM',label:['Khoảng cách mặt sóng phía sau','Wave spacing behind'],unit:'m'}]
});

export const doppler_observerPractice = bench('doppler_observer',false,{
  name:['Doppler khi người nghe chuyển động','Doppler shift from a moving receiver'],
  prompt:['Lắp loa cố định và micrô trên ray. Chọn vị trí xuất phát rồi cho micrô tiến gần, đứng yên hoặc đi xa loa.',
    'Mount the fixed speaker and the microphone on the track. Set the starting position, then move the microphone closer, leave it still, or move it away.'],
  task:['Giữ nguyên loa. So sánh tần số nhận và bước sóng ở cùng độ lớn vận tốc khi micrô tiến về phía loa và khi rời xa loa.',
    'Keep the speaker settings fixed. Compare the received frequency and wavelength at the same speed while the microphone approaches and recedes.'],
  wavelengths:[{key:'wavelengthM',label:['Bước sóng trong không khí','Wavelength in air'],unit:'m'}]
});
