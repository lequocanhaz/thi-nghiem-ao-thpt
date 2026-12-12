import {evaluate} from '../models.js?v=74';

const messages = {
  invalid:['Thao tác không hợp lệ trên ray đo.','This action is unavailable on the measuring rail.'],
  fit:['Lắp nguồn và đầu thu trước khi đo.','Fit the source and detector before measuring.'],
  dark:['Tắt nguồn để đặt mốc nền.','Switch off the source before zeroing the background.'],
  zero:['Đặt mốc nền với nguồn đang tắt.','Zero the background with the source switched off.'],
  off:['Bật nguồn để có tín hiệu tại đầu thu.','Switch on the source to produce a detector signal.'],
  align:['Xoay mặt quang kế về phía đèn để tia tới vuông góc.','Turn the photometer toward the light for normal incidence.'],
  mute:['Mở nắp chắn để âm đến micrô.','Open the acoustic shield to expose the microphone.'],
  ready:['Đầu thu đã sẵn sàng. Hãy đọc số đo.','The detector is ready. Take a reading.'],
  sampled:['Đã đọc đầu thu. Ghi kết quả vào sổ tay.','Detector read. Record the result in the notebook.']
};
const column = (key,vi,en,unit) => ({key,label:[vi,en],unit});
const distance = column('distanceM','Khoảng cách','Distance','m');
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const keys = ['source','detector','powerOn','zero','receiverReady','sampled','distanceTicks','outputTicks','scale'];
const sig = value => Number(value.toPrecision(7));
const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;

const definitions = {
  inverse_square_light:{
    name:['Độ rọi từ nguồn sáng điểm','Illuminance from a point light source'],
    source:['Đèn điểm','Point light'],
    detector:['Quang kế','Photometer'],
    engage:['Xoay mặt quang kế về nguồn','Turn photometer toward light'],
    release:['Xoay mặt quang kế ra xa','Turn photometer away'],
    wrong:'align',
    scaleLimits:[100,500,2500],ticksPerM:100,minTicks:5,defaultDistance:200,defaultOutput:100,maxOutput:5000,
    output:['Cường độ sáng (cd)','Luminous intensity (cd)'],outputScale:1,
    observations(s) {
      const model = evaluate('inverse_square_light',{distance:s.distanceTicks/100,luminosity:s.outputTicks});
      return {distanceM:model.distance,illuminanceLx:sig(model.illuminance),luminousCd:s.outputTicks,fluxLm:sig(model.flux)};
    },
    prompt:['Lắp đèn và quang kế lên ray. Tắt đèn để đặt mốc nền, rồi kéo và xoay quang kế để mặt đo hướng về đèn.',
      'Fit the light and photometer to the rail. Zero the background with the light off, then slide and turn the photometer to face the light.'],
    task:['Giữ cường độ sáng cố định. So sánh độ rọi khi khoảng cách tăng gấp đôi, rồi đổi cường độ sáng và đo lại.',
      'Keep luminous intensity fixed. Compare the illuminance when distance doubles, then change the light output and measure again.'],
    limitations:['Nguồn điểm đẳng hướng và không hấp thụ. Độ chia ray 0,01 m, quang kế hiển thị tối đa bảy chữ số có nghĩa.',
      'The point source is isotropic with no absorption. The rail resolves 0.01 m, and the photometer shows up to seven significant figures.'],
    columns:[distance,column('illuminanceLx','Độ rọi','Illuminance','lx'),column('luminousCd','Cường độ sáng','Luminous intensity','cd'),
      column('fluxLm','Quang thông','Luminous flux','lm')]
  },
  intensity_distance:{
    name:['Âm từ nguồn điểm theo khoảng cách','Sound from a point source with distance'],
    source:['Loa điểm','Point speaker'],
    detector:['Micrô','Microphone'],
    engage:['Mở nắp chắn micrô','Open microphone shield'],
    release:['Đóng nắp chắn micrô','Close microphone shield'],
    wrong:'mute',
    scaleLimits:[80,400,2000],ticksPerM:20,minTicks:2,defaultDistance:100,defaultOutput:100,maxOutput:5000,
    output:['Công suất âm (W)','Acoustic power (W)'],outputScale:10000,
    observations(s) {
      const model = evaluate('intensity_distance',{distance:s.distanceTicks/20,power:s.outputTicks/10000});
      return {distanceM:model.distance,intensityMicroWm2:sig(model.intensity),acousticW:s.outputTicks/10000,levelDb:sig(model.level)};
    },
    prompt:['Lắp loa và micrô. Tắt loa để đặt mốc nền, mở nắp chắn rồi kéo micrô theo khoảng cách cần khảo sát.',
      'Fit the speaker and microphone. Zero the background with the speaker off, open the shield, then move the microphone to the required distance.'],
    task:['Giữ công suất âm cố định. Ghi cường độ và mức âm ở ít nhất ba khoảng cách, rồi đổi công suất và lặp lại.',
      'Keep acoustic power fixed. Record intensity and sound level at three distances, then change the acoustic power and repeat.'],
    limitations:['Nguồn điểm đẳng hướng trong không gian trống. Ray chia 0,05 m. Mức âm dùng mốc 10⁻¹² W/m².',
      'An isotropic point source in free space. The rail resolves 0.05 m. Sound level uses a reference of 10⁻¹² W/m².'],
    columns:[distance,column('intensityMicroWm2','Cường độ âm','Sound intensity','µW/m²'),column('acousticW','Công suất âm','Acoustic power','W'),
      column('levelDb','Mức cường độ','Sound level','dB')]
  }
};
export const pointSourceDefinitions = definitions;

function initial(def) {
  return {source:false,detector:false,powerOn:false,zero:false,receiverReady:false,sampled:false,
    distanceTicks:def.defaultDistance,outputTicks:def.defaultOutput,scale:1};
}
function setupIssue(s) {
  return s.source && s.detector ? null : 'fit';
}
function measureIssue(def,s) {
  return setupIssue(s) || (!s.zero ? 'zero' : !s.powerOn ? 'off' : !s.receiverReady ? def.wrong : null);
}
function validate(def,s) {
  return plain(s) && Object.keys(s).length === keys.length && keys.every(key=>Object.hasOwn(s,key)) &&
    ['source','detector','powerOn','zero','receiverReady','sampled'].every(key=>typeof s[key]==='boolean') &&
    (!s.powerOn || s.source) && (!s.zero || (s.source && s.detector)) && (!s.receiverReady || s.detector) &&
    integer(s.scale,0,def.scaleLimits.length-1) && integer(s.distanceTicks,def.minTicks,def.scaleLimits[s.scale]) &&
    integer(s.outputTicks,1,def.maxOutput) && (!s.sampled || !measureIssue(def,s));
}
function apply(def,s,action) {
  const reject = key => ({message:messages[key]});
  if (!validate(def,s) || !plain(action)) return reject('invalid');
  const next = patch => ({state:{...s,...patch,sampled:false}});
  switch (action.type) {
    case 'source':
      return next({source:!s.source,powerOn:false,zero:false});
    case 'detector':
      return next({detector:!s.detector,zero:false,receiverReady:false});
    case 'power':
      return s.source ? next({powerOn:!s.powerOn}) : reject('fit');
    case 'receiver':
      return s.detector ? next({receiverReady:!s.receiverReady}) : reject('fit');
    case 'distanceTicks':
      if (!s.detector) return reject('fit');
      if (!integer(action.value,def.minTicks,def.scaleLimits[s.scale])) return reject('invalid');
      return action.value === s.distanceTicks ? {state:s} : next({distanceTicks:action.value});
    case 'outputTicks':
      if (!s.source) return reject('fit');
      if (!integer(action.value,1,def.maxOutput)) return reject('invalid');
      return action.value === s.outputTicks ? {state:s} : next({outputTicks:action.value});
    case 'scale':
      if (!integer(action.value,0,def.scaleLimits.length-1)) return reject('invalid');
      return action.value === s.scale ? {state:s} :
        next({scale:action.value,distanceTicks:Math.min(s.distanceTicks,def.scaleLimits[action.value])});
    case 'zero':
      if (setupIssue(s)) return reject('fit');
      return s.powerOn ? reject('dark') : next({zero:true});
    case 'read': {
      const issue = measureIssue(def,s);
      return issue ? reject(issue) : {state:{...s,sampled:true},message:messages.sampled};
    }
    default:
      return reject('invalid');
  }
}

const labels = {
  power:['Bật nguồn','Switch source on'], off:['Tắt nguồn','Switch source off'],
  zero:['Đặt mốc nền','Zero the background'], read:['Đọc đầu thu','Read detector'],
  rail:['Tầm đo của ray','Rail span'], receiver:['Vị trí đầu thu','Detector position']
};

function mount(def,host,{getState,dispatch,t}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const decimals = new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:2,maximumFractionDigits:2});
  const button = (key,label) => '<button type="button" data-point-source-action="' + key + '">' + t(label) + '</button>';
  host.innerHTML = '<div class="point-source-bench"><div class="point-source-tools">' + button('source',def.source) +
    button('detector',def.detector) + '</div><div class="point-source-stage">' +
    '<div class="point-source-track" data-point-source-track><div class="point-source-waves" hidden aria-hidden="true"></div>' +
    '<span class="point-source-emitter" hidden aria-hidden="true"></span>' +
    '<button type="button" data-point-source-handle role="slider" aria-label="' + t(labels.receiver) +
    '"><span aria-hidden="true">↔</span></button></div><div class="point-source-ruler" aria-hidden="true"></div></div>' +
    '<div class="point-source-tools"><div class="point-source-adjust">' +
    '<button type="button" data-point-source-step="-1" aria-label="' + t(['Dịch đầu thu gần hơn','Move detector closer']) + '">−</button>' +
    '<output data-point-source-distance></output><button type="button" data-point-source-step="1" aria-label="' +
    t(['Dịch đầu thu xa hơn','Move detector farther']) + '">+</button></div><label>' + t(labels.receiver) +
    '<input type="number" data-point-source-position min="' + (def.minTicks/def.ticksPerM) +
    '" step="' + (1/def.ticksPerM) + '" inputmode="decimal"> m</label><label>' + t(labels.rail) +
    '<select data-point-source-scale>' + def.scaleLimits.map((max,i) => '<option value="' + i + '">' + (max/def.ticksPerM) +
    ' m</option>').join('') + '</select></label><label>' + t(def.output) +
    '<input type="number" data-point-source-output min="' + (1/def.outputScale) + '" max="' + (def.maxOutput/def.outputScale) +
    '" step="' + (1/def.outputScale) + '" inputmode="decimal"></label></div><div class="point-source-tools">' +
    button('receiver',def.engage) + button('power',labels.power) + button('zero',labels.zero) + button('read',labels.read) +
    '</div><p class="point-source-feedback" role="status"></p></div>';
  const find = selector => host.querySelector(selector);
  const actionControl = key => find('[data-point-source-action=' + key + ']');
  const handle = find('[data-point-source-handle]');
  const track = find('[data-point-source-track]');
  const ruler = find('.point-source-ruler');
  const scale = find('[data-point-source-scale]');
  const output = find('[data-point-source-output]');
  const position = find('[data-point-source-position]');
  const distanceReadout = find('[data-point-source-distance]');
  const emitter = find('.point-source-emitter');
  const waves = find('.point-source-waves');
  const feedback = find('.point-source-feedback');
  const stepButtons = [...host.querySelectorAll('[data-point-source-step]')];
  let drag = null;
  let markedScale = null;
  const depthPercent = (ticks,max) => (ticks-def.minTicks)/(max-def.minTicks)*100;

  function paint() {
    const s = getState();
    const max = def.scaleLimits[s.scale];
    const ticks = drag?.value ?? s.distanceTicks;
    const metres = ticks/def.ticksPerM;
    emitter.hidden = !s.source;
    emitter.dataset.active = String(s.powerOn);
    waves.hidden = !s.powerOn;
    handle.hidden = !s.detector;
    handle.dataset.ready = String(s.receiverReady);
    handle.style.left = depthPercent(ticks,max) + '%';
    handle.setAttribute('aria-valuemin',String(def.minTicks/def.ticksPerM));
    handle.setAttribute('aria-valuemax',String(max/def.ticksPerM));
    handle.setAttribute('aria-valuenow',String(metres));
    handle.setAttribute('aria-valuetext',decimals.format(metres) + ' m');
    distanceReadout.value = s.detector ? decimals.format(metres) + ' m' : '—';
    for (const key of ['source','detector']) actionControl(key).setAttribute('aria-pressed',String(s[key]));
    actionControl('power').textContent = t(s.powerOn ? labels.off : labels.power);
    actionControl('receiver').textContent = t(s.receiverReady ? def.release : def.engage);
    actionControl('power').setAttribute('aria-pressed',String(s.powerOn));
    actionControl('receiver').setAttribute('aria-pressed',String(s.receiverReady));
    output.disabled = !s.source;
    output.value = s.outputTicks/def.outputScale;
    position.disabled=!s.detector;
    position.max=String(max/def.ticksPerM);
    position.value=s.detector?String(metres):'';
    scale.value = s.scale;
    for (const step of stepButtons) step.disabled = !s.detector || ticks === (Number(step.dataset.pointSourceStep)<0 ? def.minTicks : max);
    if (s.scale !== markedScale) {
      const its = [0,.25,.5,.75,1].map(fraction => def.minTicks + (max-def.minTicks)*fraction);
      ruler.innerHTML = its.map(tick => '<span>' + decimals.format(tick/def.ticksPerM) + ' m</span>').join('');
      markedScale = s.scale;
    }
    const message = s.sampled ? 'sampled' : measureIssue(def,s) || 'ready';
    if (feedback.dataset.status !== message) {
      feedback.dataset.status = message;
      feedback.textContent = t(messages[message]);
    }
  }

  function reposition(ticks) {
    const max = def.scaleLimits[getState().scale];
    return dispatch({type:'distanceTicks',value:Math.min(max,Math.max(def.minTicks,ticks))});
  }
  host.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    const type = button.dataset.pointSourceAction;
    const step = button.dataset.pointSourceStep;
    if (type) dispatch({type});
    if (step) reposition(getState().distanceTicks + Number(step));
  },options);
  scale.addEventListener('change',() => dispatch({type:'scale',value:Number(scale.value)}),options);
  position.addEventListener('change',()=>{
    const ticks=Math.round(position.valueAsNumber*def.ticksPerM);
    if (!Number.isFinite(ticks) || !dispatch({type:'distanceTicks',value:ticks})) paint();
  },options);
  output.addEventListener('change',() => {
    const ticks = Math.round(Number(output.value)*def.outputScale);
    if (!dispatch({type:'outputTicks',value:ticks})) paint();
  },options);
  handle.addEventListener('keydown',event => {
    const s = getState();
    const step = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10}[event.key];
    if (!step && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    const ticks = event.key === 'Home' ? def.minTicks : event.key === 'End' ? def.scaleLimits[s.scale] :
      s.distanceTicks + step * (event.shiftKey ? 10 : 1);
    reposition(ticks);
  },options);
  handle.addEventListener('pointerdown',event => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    const box = handle.getBoundingClientRect();
    drag = {id:event.pointerId, offset:event.clientX-box.left-box.width/2};
    handle.setPointerCapture(event.pointerId);
  },options);
  handle.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return;
    const max = def.scaleLimits[getState().scale], box = track.getBoundingClientRect();
    const progress = (event.clientX - drag.offset - box.left)/box.width;
    drag.value = Math.round(def.minTicks+(max-def.minTicks)*Math.min(1,Math.max(0,progress)));
    paint();
  },options);
  function finish(event,commit) {
    if (event.pointerId !== drag?.id) return;
    const value = drag.value;
    drag = null;
    if (commit && value !== undefined) reposition(value);
    paint();
  }
  handle.addEventListener('pointerup',event=>finish(event,true),options);
  handle.addEventListener('pointercancel',event=>finish(event,false),options);
  handle.addEventListener('lostpointercapture',event=>finish(event,false),options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

function makePractice(id) {
  const def = definitions[id];
  const measure = s => validate(def,s) && s.sampled ? def.observations(s) : null;
  return {id,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limitations,columns:def.columns,
    initial:()=>initial(def),validate:s=>validate(def,s),apply:(s,a)=>apply(def,s,a),measure,
    mount:(host,api)=>mount(def,host,api),
    validateReading(s,row) {
      const expected = measure(s);
      return expected !== null && plain(row) && Object.keys(row).length === def.columns.length &&
        def.columns.every(({key})=>Object.hasOwn(row,key) && expected[key]===row[key]);
    }
  };
}
export const inverse_square_lightPractice = makePractice('inverse_square_light');
export const intensity_distancePractice = makePractice('intensity_distance');
