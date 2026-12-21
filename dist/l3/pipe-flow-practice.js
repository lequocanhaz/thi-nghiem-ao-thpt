import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {experiments} from '../experiments.js?v=59';

const ports = ['inlet','throat','outlet'];
const hoses = ['high','low'];
const gravity = 9.81;
const collectionSeconds = 2;
export const cupLimits = {min:12,max:88,halfWidth:5};
const factor = {ratio:10,speed:100,radius:100,pressure:1,viscosity:10,length:100};
const words = {
  invalid:['Thao tác không phù hợp với bàn đo.','This operation is unavailable for the bench.'],
  installed:['Lắp ống vào giá trước.','Fit the tube to its holder first.'],
  primed:['Mồi đầy ống trước khi bật nguồn.','Prime the tube before starting the flow.'],
  powered:['Bật nguồn để tạo dòng ổn định trong ống.','Start the driver to establish steady flow.'],
  connect:['Gắn cả hai dây áp kế vào cửa đo.','Connect both manometer hoses to pressure taps.'],
  ports:['Chọn một cửa ở đoạn rộng và một cửa ở cổ hẹp.','Use one wide tap and the throat tap.'],
  off:['Tắt bơm rồi đặt mốc 0 cho áp kế.','Stop the pump before zeroing the manometer.'],
  zero:['Đặt mốc 0 cho áp kế khi bơm tắt.','Zero the manometer with the pump stopped.'],
  cup:['Đặt cốc đong lên ray.','Place the measuring cup on the rail.'],
  align:['Dịch cốc để đầu ống xả nằm trên miệng cốc.','Slide the cup under the outlet.'],
  ready:['Đã sẵn sàng lấy số đo.','The apparatus is ready for a measurement.'],
  collecting:['Đang hứng chất lỏng trong 2 giây.','Collecting the liquid for two seconds.'],
  complete:['Có thể ghi số đo vào sổ tay.','The measurement is ready to record.']
};
const copy = {
  inlet:['Cửa A, đoạn rộng','Tap A, wide inlet'],
  throat:['Cửa B, cổ hẹp','Tap B, throat'],
  outlet:['Cửa C, đoạn rộng','Tap C, wide outlet'],
  high:['Dây áp kế +','Manometer hose +'],
  low:['Dây áp kế −','Manometer hose −'],
  fit:['Lắp ống','Fit the tube'],
  unfit:['Tháo ống','Remove the tube'],
  fill:['Mồi đầy ống','Prime the tube'],
  drain:['Xả ống','Drain the tube'],
  start:['Bật nguồn','Start the driver'],
  stop:['Tắt nguồn','Stop the driver'],
  zero:['Đặt mốc 0','Zero the manometer'],
  read:['Đọc áp kế','Read the manometer'],
  cup:['Đặt cốc đong','Place the cup'],
  removeCup:['Nhấc cốc đong','Remove the cup'],
  collect:['Hứng trong 2 giây','Collect for 2 seconds'],
  disconnect:['Tháo dây đang chọn','Disconnect the selected hose'],
  ratio:['Tỉ số tiết diện rộng/cổ','Wide-to-throat area ratio'],
  speed:['Tốc độ vào ống','Inlet speed'],
  radius:['Bán kính trong','Inner radius'],
  pressure:['Chênh áp cấp','Applied pressure drop'],
  viscosity:['Độ nhớt động lực','Dynamic viscosity'],
  length:['Chiều dài ống','Tube length']
};
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const precise = value => Number(value.toPrecision(8)) || 0;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const column = (key,vi,en,unit = '') => ({key,label:[vi,en],unit});
const venturiColumns = [
  column('ratio','Tỉ số tiết diện rộng/cổ','Wide-to-throat area ratio'),
  column('pressureDropKPa','Chênh áp có dấu p₊ − p₋','Signed pressure difference p₊ − p₋','kPa'),
  column('inletSpeedMS','Tốc độ ở đoạn rộng','Wide-section speed','m/s'),
  column('throatSpeedMS','Tốc độ tại cổ','Throat speed','m/s'),
  column('waterHeadM','Chênh cột nước có dấu','Signed water head','m')
];
const capillaryColumns = [
  column('radiusMm','Bán kính trong','Inner radius','mm'),
  column('flowUlS','Lưu lượng','Flow rate','µL/s'),
  column('pressurePa','Chênh áp cấp','Applied pressure difference','Pa'),
  column('viscosityMpaS','Độ nhớt động lực','Dynamic viscosity','mPa·s'),
  column('lengthM','Chiều dài ống','Tube length','m'),
  column('collectedUl','Thể tích hứng trong 2 s','Volume collected in 2 s','µL'),
  column('centerSpeedMmS','Tốc độ dòng tại tâm','Centerline speed','mm/s'),
  column('reynolds','Số Reynolds','Reynolds number')
];

function settingsFor(id) {
  return Object.fromEntries(experiments.find(experiment=>experiment.id === id).params.map(parameter => {
    const scale = factor[parameter.key];
    const ticks = value => Math.round(scale*value);
    return [parameter.key,{scale,min:ticks(parameter.min),max:ticks(parameter.max),step:ticks(parameter.step),value:ticks(parameter.value),unit:parameter.unit}];
  }));
}

export const outletPosition = state => 44+(state.length-20)*36/280;
const cupPositionAllowed = position => Number.isInteger(position) && position >= cupLimits.min && position <= cupLimits.max;
const connected = state => Boolean(state.high && state.low);
const tapsReady = state => connected(state) && state.high !== state.low &&
  (state.high === 'throat' || state.low === 'throat');

function setupIssue(state) {
  if (!state.installed) return 'installed';
  if (!state.primed) return 'primed';
  return null;
}
function canReadVenturi(state) {
  return setupIssue(state) || (!connected(state) ? 'connect' : null) ||
    (!tapsReady(state) ? 'ports' : null) || (!state.zeroed ? 'zero' : null) ||
    (!state.powered ? 'powered' : null);
}
function canCollect(state) {
  return setupIssue(state) || (!state.powered ? 'powered' : null) ||
    (!state.cup ? 'cup' : null) ||
    (Math.abs(state.position - outletPosition(state)) > cupLimits.halfWidth ? 'align' : null);
}

function makePractice(id) {
  const venturi = id === 'venturi';
  const specifications = settingsFor(id);
  const flags = ['installed','primed','powered','sampled',...(venturi ? ['zeroed'] : ['cup','collecting'])];
  const keys = [...flags,...Object.keys(specifications),...(venturi ? hoses : ['position'])];
  const columns = venturi ? venturiColumns : capillaryColumns;
  const initial = () => ({
    ...Object.fromEntries(flags.map(key=>[key,false])),
    ...Object.fromEntries(Object.entries(specifications).map(([key,spec])=>[key,spec.value])),
    ...(venturi ? {high:null,low:null} : {position:23})
  });
  const validateSetting = (key,value) => {
    if (!Object.hasOwn(specifications,key)) return false;
    const {min,max,step}=specifications[key];
    return Number.isInteger(value) && value >= min && value <= max && (value-min)%step === 0;
  };
  const parameters = state => Object.fromEntries(Object.entries(specifications).map(([key,spec])=>[key,state[key]/spec.scale]));
  function validate(state) {
    if (!plain(state) || Object.keys(state).length !== keys.length || !keys.every(key=>Object.hasOwn(state,key)) ||
        !flags.every(key=>typeof state[key] === 'boolean') || !Object.keys(specifications).every(key=>validateSetting(key,state[key]))) return false;
    if ((!state.installed && state.primed) || (!state.primed && state.powered)) return false;
    if (venturi) {
      if (!hoses.every(hose=>state[hose] === null || ports.includes(state[hose]))) return false;
      if ((!state.installed && (state.high || state.low)) || (state.zeroed && !state.primed)) return false;
      return !state.sampled || !canReadVenturi(state);
    }
    return cupPositionAllowed(state.position) && !(state.collecting && state.sampled) &&
      (!(state.sampled || state.collecting) || !canCollect(state));
  }
  function apply(state,action) {
    const reject = reason => ({message:words[reason]});
    if (!validate(state) || !plain(action)) return reject('invalid');
    const change = patch => ({state:{...state,...patch,sampled:false,...(!venturi ? {collecting:false} : {})}});
    switch (action.type) {
      case 'fit':
        return change({installed:!state.installed,primed:false,powered:false,...(venturi ? {high:null,low:null,zeroed:false} : {})});
      case 'prime':
        if (!state.installed) return reject('installed');
        return change({primed:!state.primed,powered:false,...(venturi ? {zeroed:false} : {})});
      case 'power': {
        const issue = setupIssue(state);
        return issue ? reject(issue) : change({powered:!state.powered});
      }
      case 'setting': {
        const {key,value}=action;
        if (!validateSetting(key,value)) return reject('invalid');
        if (state[key] === value) return {state};
        const replacesTubeOrLiquid = !venturi && key !== 'pressure';
        return change({[key]:value,...(venturi ? {zeroed:false,powered:false} : {}),...(replacesTubeOrLiquid ? {primed:false,powered:false} : {})});
      }
      case 'connect': {
        if (!venturi || !hoses.includes(action.hose) || (action.port !== null && !ports.includes(action.port))) return reject('invalid');
        if (!state.installed) return reject('installed');
        return state[action.hose] === action.port ? {state} : change({[action.hose]:action.port,zeroed:false,powered:false});
      }
      case 'zero': {
        if (!venturi) return reject('invalid');
        const issue = setupIssue(state);
        if (issue) return reject(issue);
        if (!connected(state)) return reject('connect');
        if (!tapsReady(state)) return reject('ports');
        return state.powered ? reject('off') : change({zeroed:true});
      }
      case 'read': {
        if (!venturi) return reject('invalid');
        const issue = canReadVenturi(state);
        return issue ? reject(issue) : {state:{...state,sampled:true},message:words.complete};
      }
      case 'cup':
        return venturi ? reject('invalid') : change({cup:!state.cup});
      case 'position':
        if (venturi || !cupPositionAllowed(action.value)) return reject('invalid');
        if (!state.cup) return reject('cup');
        return state.position === action.value ? {state} : change({position:action.value});
      case 'collect': {
        if (venturi) return reject('invalid');
        const issue = canCollect(state);
        if (issue) return reject(issue);
        return state.collecting ? {state} :
          {state:{...state,collecting:true,sampled:false},message:words.collecting};
      }
      case 'finish':
        return !venturi && state.collecting ?
          {state:{...state,collecting:false,sampled:true},message:words.complete} : reject('invalid');
      default:
        return reject('invalid');
    }
  }
  function measure(state) {
    if (!validate(state) || !state.sampled) return null;
    const input = parameters(state);
    const result = evaluateAtlas(id,input);
    if (venturi) {
      const sign = state.high === 'throat' ? -1 : 1;
      return {ratio:input.ratio,pressureDropKPa:precise(sign*result.pressureDrop),
        inletSpeedMS:input.speed,throatSpeedMS:precise(result.neckSpeed),waterHeadM:precise(sign*result.head)};
    }
    return {radiusMm:input.radius,flowUlS:precise(result.flow),pressurePa:input.pressure,
      viscosityMpaS:input.viscosity,lengthM:input.length,collectedUl:precise(result.flow*collectionSeconds),
      centerSpeedMmS:precise(result.centerSpeed),reynolds:precise(result.reynolds)};
  }
  return {
    id,columns,initial,validate,apply,measure,
    mount:(host,api)=>mount(host,api,{venturi,specifications,parameters,measure}),
    validateReading(state,row) {
      const expected = measure(state);
      return expected !== null && plain(row) && Object.keys(row).length === columns.length &&
        columns.every(({key})=>Object.hasOwn(row,key) && row[key] === expected[key]);
    }
  };
}

const width = 640;
const height = 245;
const tapX = {inlet:17,throat:50,outlet:83};
const hoseX = {high:37,low:63};
const slugX = percent => width*percent/100;
const slugY = percent => height*percent/100;
function line(ctx,fromX,fromY,toX,toY,color,thickness=2) {
  ctx.beginPath();
  ctx.moveTo(fromX,fromY);
  ctx.lineTo(toX,toY);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}
function arrows(ctx,positions,centreY) {
  for (const x of positions) {
    line(ctx,x-14,centreY,x+10,centreY,'#daf9ff',2);
    line(ctx,x+4,centreY-5,x+10,centreY,'#daf9ff',2);
    line(ctx,x+4,centreY+5,x+10,centreY,'#daf9ff',2);
  }
}
function venturiPicture(ctx,state,input,activeHose,preview) {
  const mid = 161;
  const wide = 36;
  const narrow = wide/Math.sqrt(input.ratio);
  if (state.installed) {
    ctx.beginPath();
    ctx.moveTo(28,mid-wide);
    ctx.lineTo(190,mid-wide);
    ctx.lineTo(266,mid-narrow);
    ctx.lineTo(374,mid-narrow);
    ctx.lineTo(450,mid-wide);
    ctx.lineTo(width-28,mid-wide);
    ctx.lineTo(width-28,mid+wide);
    ctx.lineTo(450,mid+wide);
    ctx.lineTo(374,mid+narrow);
    ctx.lineTo(266,mid+narrow);
    ctx.lineTo(190,mid+wide);
    ctx.lineTo(28,mid+wide);
    ctx.closePath();
    ctx.fillStyle = state.primed ? '#237f99' : '#34495a';
    ctx.fill();
    ctx.strokeStyle = '#a8cadc';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (state.powered) arrows(ctx,[55,191,289,323,358,510,585],mid);
    for (const tap of ports) line(ctx,slugX(tapX[tap]),mid-(tap === 'throat' ? narrow : wide),slugX(tapX[tap]),slugY(45),'#b7d5e4',8);
  }
  for (const hose of hoses) {
    const port = state[hose];
    const target = activeHose === hose && preview ? preview : port ? {x:slugX(tapX[port]),y:slugY(45)} : null;
    if (!target) continue;
    const x = slugX(hoseX[hose]);
    const y = slugY(15);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x,y+34,target.x,target.y-25,target.x,target.y);
    ctx.strokeStyle = hose === 'high' ? '#ff9e91' : '#93d5ff';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}
function capillaryPicture(ctx,state,input,position) {
  const end = slugX(outletPosition(state));
  const mid = slugY(36);
  ctx.fillStyle = state.primed ? '#267f9a' : '#34495a';
  ctx.fillRect(33,mid-36,75,65);
  ctx.strokeStyle = '#acd1e0';
  ctx.lineWidth = 3;
  ctx.strokeRect(33,mid-36,75,65);
  if (state.installed) {
    const diameter = 8+21*input.radius/.8;
    line(ctx,108,mid,end,mid,'#b7d5e4',diameter);
    line(ctx,108,mid,end,mid,state.primed ? '#2998ae' : '#355062',diameter-5);
    if (state.powered) {
      arrows(ctx,[125,165,205,end-12],mid);
      ctx.beginPath();
      ctx.moveTo(end,mid);
      ctx.quadraticCurveTo(end+5,mid+39,end,slugY(70));
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#7cdce7';
      ctx.stroke();
    }
  }
  line(ctx,41,slugY(86),width-41,slugY(86),'#a0bcca',3);
  if (state.cup) {
    const x = slugX(position);
    const lip = slugX(cupLimits.halfWidth);
    const bottom = slugY(86);
    const top = slugY(67);
    if (state.sampled || state.collecting) {
      ctx.fillStyle = '#66c6de';
      ctx.fillRect(x-lip+4,bottom-(state.sampled ? 24 : 12),lip*2-8,state.sampled ? 23 : 11);
    }
    ctx.beginPath();
    ctx.moveTo(x-lip,top);
    ctx.lineTo(x-lip+4,bottom);
    ctx.lineTo(x+lip-4,bottom);
    ctx.lineTo(x+lip,top);
    ctx.strokeStyle = '#d7edf7';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let row=1;row<4;row++) line(ctx,x+lip-14,bottom-row*9,x+lip-5,bottom-row*9,'#d7edf7',1);
  }
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)},{venturi,specifications,parameters,measure}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const button = (action,label=action)=>'<button type="button" data-pipe-action="' + action + '">' + t(copy[label]) + '</button>';
  const settings = Object.entries(specifications).map(([key,spec])=>'<label>' + t(copy[key]) +
    (spec.unit ? ' (' + spec.unit + ')' : '') + '<input type="number" inputmode="decimal" data-pipe-setting="' + key +
    '" min="' + spec.min/spec.scale + '" max="' + spec.max/spec.scale + '" step="' + spec.step/spec.scale + '"></label>').join('');
  const taps = venturi ? ports.map((port,index)=>'<button type="button" data-pipe-tap="' + port + '" style="left:' + tapX[port] +
    '%" aria-label="' + t(copy[port]) + '">' + 'ABC'[index] + '</button>').join('') : '';
  const leads = venturi ? hoses.map(hose=>'<button type="button" data-pipe-hose="' + hose + '" style="left:' + hoseX[hose] +
    '%" aria-label="' + t(copy[hose]) + '">' + (hose === 'high' ? '+' : '−') + '</button>').join('') : '';
  const slider = venturi ? '' : '<button type="button" data-pipe-cup role="slider" aria-orientation="horizontal" aria-valuemin="' +
    cupLimits.min + '" aria-valuemax="' + cupLimits.max + '" aria-label="' + t(['Vị trí cốc trên ray','Cup position on the rail']) + '">↔</button>';
  host.innerHTML = '<div class="pipe-bench"><div class="pipe-controls">' + button('fit') + button('prime','fill') +
    button('power','start') + (venturi ? '' : button('cup')) +
    '</div><div class="pipe-stage" data-pipe-stage><canvas width="' + width + '" height="' + height + '" aria-hidden="true"></canvas>' +
    leads + taps + slider + '</div><div class="pipe-spatial-keys" hidden></div>' +
    (venturi ? '<p class="pipe-guidance">' + t(['Kéo dây + hoặc − đến cửa A, B hoặc C. Cũng có thể chọn dây rồi bấm cửa đo.',
      'Drag either hose to tap A, B or C. You can also select a hose and press the tap.']) + '</p>' :
      '<p class="pipe-guidance">' + t(['Kéo cốc dưới đầu ống. Phím mũi tên dịch cốc dọc ray.',
        'Slide the cup below the outlet. The arrow keys move it along the rail.']) + '</p>') +
    '<div class="pipe-controls">' + (venturi ? button('disconnect') + button('zero') + button('read') : button('collect')) +
    '<output class="pipe-meter" data-pipe-meter aria-label="' + t(venturi ? ['Số chỉ áp kế','Manometer reading'] : ['Thể tích đã hứng','Collected volume']) +
    '">—</output></div><div class="pipe-settings">' + settings + '</div><p class="pipe-feedback" role="status"></p></div>';
  const query = selector=>host.querySelector(selector);
  const stage = query('[data-pipe-stage]');
  const spatialKeys = query('.pipe-spatial-keys');
  const guidance = query('.pipe-guidance');
  const diagramGuidance = guidance.textContent;
  const spatialGuidance = venturi
    ? t(['Nhấn vòng vàng ở đầu ống để lắp, rồi kéo dây + và − đến hai cửa đo.',
      'Press the gold ring to fit the tube, then drag the + and − hoses to two taps.'])
    : t(['Nhấn vòng vàng để lắp ống. Nhấn vào cốc để đặt lên ray, rồi kéo tới dưới đầu ống.',
      'Press the gold ring to fit the tube. Press the cup to put it on the rail, then slide it below the outlet.']);
  const ctx = query('canvas').getContext('2d');
  const cup = query('[data-pipe-cup]');
  const meter = query('[data-pipe-meter]');
  const feedback = query('.pipe-feedback');
  const buttonFor = action=>query('[data-pipe-action="'+action+'"]');
  const tapNodes = [...host.querySelectorAll('[data-pipe-tap]')];
  const leadNodes = [...host.querySelectorAll('[data-pipe-hose]')];
  const inputs = [...host.querySelectorAll('[data-pipe-setting]')];
  let selected = null;
  let drag = null;
  let timer = null;
  let suppressHoseClick = false;
  let spatial = false;

  function selectHose(hose) {
    selected = hoses.includes(hose) ? hose : null;
    paint();
  }
  function setSpatialMode(enabled) {
    if (enabled === spatial) return;
    spatial = enabled;
    drag = null;
    (enabled ? spatialKeys : stage).append(...(venturi ? [...leadNodes,...tapNodes] : [cup]));
    spatialKeys.hidden = !enabled;
    guidance.textContent = enabled ? spatialGuidance : diagramGuidance;
    paint();
  }
  function paint() {
    const state = getState();
    const input = parameters(state);
    const position = drag?.position ?? state.position;
    const reading = measure(state);
    if (ctx && !spatial) {
      ctx.clearRect(0,0,width,height);
      if (venturi) venturiPicture(ctx,state,input,drag?.hose,drag?.preview);
      else capillaryPicture(ctx,state,input,position);
    }
    buttonFor('fit').textContent = t(copy[state.installed ? 'unfit' : 'fit']);
    buttonFor('fit').setAttribute('aria-pressed',String(state.installed));
    buttonFor('prime').textContent = t(copy[state.primed ? 'drain' : 'fill']);
    buttonFor('prime').setAttribute('aria-pressed',String(state.primed));
    buttonFor('power').textContent = t(copy[state.powered ? 'stop' : 'start']);
    buttonFor('power').setAttribute('aria-pressed',String(state.powered));
    if (venturi) {
      for (const node of leadNodes) {
        const hose = node.dataset.pipeHose;
        node.setAttribute('aria-pressed',String(selected === hose));
        node.dataset.connected = state[hose] || '';
      }
      for (const node of tapNodes) {
        const attached = hoses.filter(hose=>state[hose] === node.dataset.pipeTap);
        node.dataset.attached = attached.join(' ');
        node.setAttribute('aria-label',t(copy[node.dataset.pipeTap]) +
          (attached.length ? ' · ' + attached.map(hose=>t(copy[hose])).join(', ') : ''));
      }
      buttonFor('disconnect').disabled = !selected || !state[selected];
      buttonFor('zero').setAttribute('aria-pressed',String(state.zeroed));
    } else {
      cup.hidden = !state.cup;
      cup.style.left = position + '%';
      cup.setAttribute('aria-valuenow',String(position));
      cup.setAttribute('aria-valuetext',format.format(position) + '%');
      buttonFor('cup').textContent = t(copy[state.cup ? 'removeCup' : 'cup']);
      buttonFor('cup').setAttribute('aria-pressed',String(state.cup));
    }
    meter.textContent = reading ? format.format(venturi ? reading.pressureDropKPa : reading.collectedUl) +
      (venturi ? ' kPa' : ' µL') : '—';
    for (const field of inputs) field.value = input[field.dataset.pipeSetting];
    const condition = state.sampled ? 'complete' : state.collecting ? 'collecting' :
      (venturi ? canReadVenturi(state) : canCollect(state)) || 'ready';
    if (feedback.dataset.condition !== condition) {
      feedback.dataset.condition = condition;
      feedback.textContent = t(words[condition]);
    }
    if (state.collecting && timer === null) {
      timer = labTime.setTimeout(()=>{
        timer = null;
        dispatch({type:'finish'});
      },collectionSeconds*1000);
    } else if (!state.collecting && timer !== null) {
      labTime.clearTimeout(timer);
      timer = null;
    }
  }

  host.addEventListener('click',event=>{
    const control = event.target.closest('button');
    if (!control) return;
    const {pipeAction,pipeHose,pipeTap} = control.dataset;
    if (pipeHose) {
      if (event.detail && suppressHoseClick) {
        suppressHoseClick = false;
        return;
      }
      selectHose(selected === pipeHose ? null : pipeHose);
    } else if (pipeTap && selected) {
      dispatch({type:'connect',hose:selected,port:pipeTap});
    } else if (pipeAction === 'disconnect' && selected) {
      dispatch({type:'connect',hose:selected,port:null});
    } else if (pipeAction) dispatch({type:pipeAction});
  },options);
  host.addEventListener('change',event=>{
    const field = event.target;
    const key = field.dataset.pipeSetting;
    if (!Object.hasOwn(specifications,key)) return;
    const scaled = Number(field.value)*specifications[key].scale;
    const value = Math.round(scaled);
    if (field.value.trim() === '' || !Number.isFinite(scaled) || Math.abs(scaled-value)>1e-7 ||
        !dispatch({type:'setting',key,value})) paint();
  },options);

  function point(event) {
    const bounds = stage.getBoundingClientRect();
    return {x:(event.clientX-bounds.left)/bounds.width*width,y:(event.clientY-bounds.top)/bounds.height*height};
  }
  function begin(event) {
    if (spatial || drag || event.button !== 0) return;
    suppressHoseClick = false;
    const handle = event.currentTarget;
    const cursor = point(event);
    drag = {id:event.pointerId,handle,hose:handle.dataset.pipeHose,start:cursor,initialPosition:getState().position,moved:false};
    handle.setPointerCapture(event.pointerId);
  }
  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const cursor = point(event);
    if (!drag.moved && Math.hypot(cursor.x-drag.start.x,cursor.y-drag.start.y)<9) return;
    drag.moved = true;
    if (drag.hose) drag.preview = cursor;
    else drag.position = clamp(Math.round(drag.initialPosition+(cursor.x-drag.start.x)/width*100),cupLimits.min,cupLimits.max);
    paint();
  }
  function end(event,commit) {
    if (drag?.id !== event.pointerId) return;
    const finished = drag;
    if (!commit || !finished.moved) {
      drag = null;
      paint();
      return;
    }
    if (finished.hose) {
      suppressHoseClick = true;
      const tap = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-pipe-tap]');
      if (tap && stage.contains(tap)) {
        selected = finished.hose;
        dispatch({type:'connect',hose:finished.hose,port:tap.dataset.pipeTap});
      }
    } else if (finished.position !== undefined) dispatch({type:'position',value:finished.position});
    drag = null;
    paint();
  }
  for (const handle of [...leadNodes,cup].filter(Boolean)) {
    handle.addEventListener('pointerdown',begin,options);
    handle.addEventListener('pointermove',move,options);
    handle.addEventListener('pointerup',event=>end(event,true),options);
    handle.addEventListener('pointercancel',event=>end(event,false),options);
    handle.addEventListener('lostpointercapture',event=>end(event,false),options);
  }
  cup?.addEventListener('keydown',event=>{
    const step = {ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-5,PageUp:5}[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const next = event.key === 'Home' ? cupLimits.min : event.key === 'End' ? cupLimits.max : getState().position+step;
    dispatch({type:'position',value:clamp(next,cupLimits.min,cupLimits.max)});
  },options);
  paint();
  return {paint,setSpatialMode,selectHose,getHoseSelection:()=>selected,destroy(){abort.abort();labTime.clearTimeout(timer);}};
}

export const venturiPractice = {
  ...makePractice('venturi'),
  name:['Ống Venturi và áp kế vi sai','A Venturi tube and differential manometer'],
  prompt:['Lắp ống, mồi nước, nối hai dây áp kế và đặt mốc 0 khi bơm đang tắt. Bật bơm rồi đọc chênh áp giữa cổ hẹp và đoạn rộng.',
    'Fit and prime the tube, attach both hoses and zero the manometer with the pump off. Start the pump and observe the pressure difference.'],
  task:['Đo ở hai tỉ số tiết diện khi giữ tốc độ vào. Đảo hai dây áp kế và giải thích dấu của chênh áp.',
    'Measure two area ratios at fixed inlet speed. Reverse the two hoses and explain the sign of the pressure difference.'],
  limitations:['Nước không nén được, khối lượng riêng 1.000 kg/m³. Các cửa cùng độ cao, dòng ổn định, bỏ qua tổn hao. Ống được giữ đủ áp để nước không hóa hơi.',
    'Incompressible water at 1,000 kg/m³, steady flow and equal tap elevations. Head losses are neglected. The pipe is kept under sufficient pressure to avoid cavitation.']
};
export const poiseuillePractice = {
  ...makePractice('poiseuille'),
  name:['Dòng tầng trong ống mao quản','Laminar flow through a capillary tube'],
  prompt:['Lắp ống và mồi đầy chất lỏng. Tạo chênh áp, kéo cốc đến dưới đầu ống rồi hứng đủ hai giây.',
    'Fit and prime the tube. Apply a pressure difference, slide the cup under the outlet and collect for two full seconds.'],
  task:['Giữ chênh áp, chiều dài và độ nhớt, rồi đo với hai bán kính. Đối chiếu lưu lượng với lũy thừa bậc bốn của bán kính.',
    'Hold the pressure drop, length and viscosity constant. Compare two measured radii and check the fourth-power relationship.'],
  limitations:['Chất lỏng Newton có khối lượng riêng 1.000 kg/m³, dòng tầng đã phát triển. Nguồn giữ chênh áp không đổi. Hình vẽ không theo tỉ lệ.',
    'A Newtonian liquid at 1,000 kg/m³ and fully developed laminar flow. The driver holds a constant pressure difference. The diagram is not to scale.']
};
