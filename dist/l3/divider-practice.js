import {evaluate} from '../models.js?v=74';

const posts = {
  source:['Cực nguồn dương','Positive source terminal'],
  tap:['Điểm ra','Output terminal'],
  return:['Cực nguồn âm','Negative source terminal']
};
const clips = {
  red:['Que đỏ','Red probe'],
  black:['Que đen','Black probe']
};
const messages = {
  invalid:['Thao tác không hợp lệ trên bảng mạch.','This action is unavailable on the circuit board.'],
  live:['Tắt nguồn trước khi thay linh kiện hoặc đấu tải.','Switch off before replacing a component or connecting the load.'],
  mount:['Lắp nguồn và phần tử chia áp trước.','Fit the source and voltage divider first.'],
  probes:['Đặt cả hai que vôn kế lên cọc.','Place both voltmeter probes on terminals.'],
  same:['Hai que đang nằm trên cùng một cọc.','Both probes are on the same terminal.'],
  span:['Đặt que đo giữa điểm ra và cực nguồn âm.','Measure between the output terminal and the negative source terminal.'],
  power:['Bật nguồn để đo hiệu điện thế.','Switch on the source to measure voltage.'],
  ready:['Có thể đọc số chỉ vôn kế.','The voltmeter is ready to read.'],
  read:['Đã đọc vôn kế. Ghi số đo vào sổ tay.','Voltmeter read. Record the reading in the notebook.']
};
const copy = {
  panel:['Lắp bảng mạch','Fit the circuit board'],
  removePanel:['Tháo bảng mạch','Remove the circuit board'],
  source:['Lắp bộ nguồn một chiều','Fit the DC supply'],
  removeSource:['Tháo bộ nguồn một chiều','Remove the DC supply'],
  leads:['Que đo vôn kế','Voltmeter probes'],
  supplyV:['Điện áp nguồn (V)','Supply voltage (V)'],
  r1:['Điện trở trên R₁ (Ω)','Upper resistor R₁ (Ω)'],
  r2:['Điện trở dưới R₂ (Ω)','Lower resistor R₂ (Ω)'],
  load:['Điện trở tải (Ω)','Load resistance (Ω)'],
  total:['Điện trở toàn thanh (Ω)','Track resistance (Ω)'],
  wiper:['Con chạy trên thanh điện trở','Wiper on the resistor track'],
  output:['Số chỉ vôn kế','Voltmeter display'],
  off:['Bật nguồn','Switch on'],
  on:['Tắt nguồn','Switch off'],
  read:['Đọc vôn kế','Read voltmeter'],
  branch:['Nối tải vào điểm ra','Connect the output load'],
  disconnect:['Tháo tải khỏi điểm ra','Disconnect the load'],
  wireHint:['Kéo que lên cọc cần đo, hoặc chọn que rồi chạm cọc.','Drag a probe to a terminal, or select the probe and tap the terminal.']
};

const baseKeys = ['panel','supply','powered','red','black','measured','supplyTicks'];
const labels = (vi,en) => [vi,en];
const col = (key,vi,en,unit) => ({key,label:labels(vi,en),unit});
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const rounded = number => Number(number.toPrecision(8));
const isClip = clip => typeof clip === 'string' && Object.hasOwn(clips,clip);
const isPost = post => typeof post === 'string' && Object.hasOwn(posts,post);

const modes = {
  voltage_divider:{
    loaded:true,
    defaults:{r1:100,r2:200,load:500,attached:false},
    bounds:{r1:[1,5000,1],r2:[1,5000,1],load:[1,10000,1]},
    name:labels('Mạch chia áp có tải','Loaded voltage divider'),
    prompt:labels('Lắp nguồn và hai điện trở rồi đặt hai que vôn kế giữa điểm ra và cực âm. Đọc điện áp khi để đầu ra hở và khi gắn thêm tải.',
      'Fit the source and both resistors. Put the voltmeter probes across the output and negative terminals. Read the output with and without a load.'),
    task:labels('Giữ R₁, R₂ và điện áp nguồn. Nối hai tải khác nhau và so sánh với điện áp khi tháo tải. Thử đảo hai que đo.',
      'Keep R₁, R₂ and the supply voltage fixed. Try two loads and compare against the unloaded voltage. Reverse the probes.'),
    limitations:labels('Nguồn và vôn kế lí tưởng, điện trở không đổi. Sai số độ phân giải tối đa tám chữ số có nghĩa.',
      'Ideal supply and voltmeter with fixed resistances. Readings show up to eight significant figures.'),
    columns:[
      col('lowerEquivalentOhm','Điện trở tương đương nhánh dưới','Equivalent lower resistance','Ω'),
      col('outputV','Điện áp ra có dấu','Signed output voltage','V'),
      col('supplyV','Điện áp nguồn','Supply voltage','V'),
      col('r1','R₁','R₁','Ω'),col('r2','R₂','R₂','Ω'),col('loadOhm','Điện trở tải','Load resistance','Ω'),
      col('withLoad','Nối tải (1 có, 0 không)','Load connected (1 yes, 0 no)',''),
      col('supplyMa','Dòng nguồn','Supply current','mA'),
      col('loadMa','Dòng qua tải','Load current','mA')
    ],
    read(s,sign) {
      const supplyV = s.supplyTicks/20;
      const model = evaluate('voltage_divider',{r1:s.r1,r2:s.r2,load:s.load,voltage:supplyV});
      const lowerOhm = s.attached ? 1/(1/s.r2 + 1/s.load) : s.r2;
      return {lowerEquivalentOhm:rounded(lowerOhm),outputV:rounded(sign*(s.attached ? model.output : model.unloaded)),
        supplyV,r1:s.r1,r2:s.r2,loadOhm:s.load,withLoad:Number(s.attached),
        supplyMa:rounded(supplyV/(s.r1+lowerOhm)*1000),loadMa:s.attached?rounded(model.current):0};
    }
  },
  potentiometer:{
    loaded:false,
    defaults:{total:20,wiper:25},
    bounds:{total:[1,500,1]},
    name:labels('Biến trở con chạy','Potentiometer with a slider'),
    prompt:labels('Lắp nguồn và biến trở. Đặt hai que đo ở con chạy và cực âm. Kéo con chạy dọc thanh rồi đọc vôn kế.',
      'Fit the supply and potentiometer. Place the probes on the wiper and negative terminal. Slide the wiper along the track and read the voltmeter.'),
    task:labels('Đo ở hai đầu và giữa thanh. Giữ vị trí con chạy, thay điện trở toàn thanh rồi so sánh điện áp ra và dòng nguồn.',
      'Measure at both ends and at the midpoint. Keep the wiper in place, replace the resistor track and compare output voltage and supply current.'),
    limitations:labels('Thanh điện trở đồng nhất, vôn kế lí tưởng. Con chạy có các mức cách nhau 2% chiều dài thanh.',
      'Uniform resistor track and ideal voltmeter. Wiper positions are in 2% increments of track length.'),
    columns:[
      col('wiperPercent','Vị trí con chạy','Wiper position','%'),col('outputV','Điện áp ra có dấu','Signed output voltage','V'),
      col('supplyV','Điện áp nguồn','Supply voltage','V'),col('totalOhm','Điện trở toàn thanh','Track resistance','Ω'),
      col('upperOhm','Điện trở trên con chạy','Upper track resistance','Ω'),
      col('lowerOhm','Điện trở dưới con chạy','Lower track resistance','Ω'),
      col('supplyMa','Dòng nguồn','Supply current','mA')
    ],
    read(s,sign) {
      const supplyV = s.supplyTicks/20;
      const model = evaluate('potentiometer',{fraction:s.wiper/50,resistance:s.total,voltage:supplyV});
      return {wiperPercent:s.wiper*2,outputV:rounded(sign*model.output),supplyV,totalOhm:s.total,
        upperOhm:rounded(model.upper),lowerOhm:rounded(model.lower),supplyMa:rounded(supplyV/s.total*1000)};
    }
  }
};

function problem(s) {
  if (!s.panel || !s.supply) return 'mount';
  if (!s.red || !s.black) return 'probes';
  if (s.red === s.black) return 'same';
  if (s.red === 'source' || s.black === 'source') return 'span';
  if (!s.powered) return 'power';
  return null;
}

function initial(mode) {
  return {panel:false,supply:false,powered:false,red:null,black:null,measured:false,supplyTicks:240,...mode.defaults};
}

function validate(mode,s) {
  const keys = [...baseKeys,...Object.keys(mode.defaults)];
  return plain(s) && Object.keys(s).length === keys.length && keys.every(key=>Object.hasOwn(s,key)) &&
    ['panel','supply','powered','measured'].every(key=>typeof s[key]==='boolean') &&
    (!s.powered || (s.panel && s.supply)) && [s.red,s.black].every(post=>post===null || (s.panel && isPost(post))) &&
    integer(s.supplyTicks,0,2400) && Object.entries(mode.bounds).every(([key,[min,max]])=>integer(s[key],min,max)) &&
    (mode.loaded ? typeof s.attached==='boolean' && (s.panel || !s.attached) : integer(s.wiper,0,50)) &&
    (!s.measured || !problem(s));
}

function apply(mode,s,action) {
  const stop = key => ({message:messages[key]});
  if (!validate(mode,s) || !plain(action)) return stop('invalid');
  const next = fields => ({state:{...s,...fields,measured:false}});
  switch (action.type) {
    case 'panel':
      if (s.powered) return stop('live');
      return next({panel:!s.panel,red:null,black:null,...(mode.loaded?{attached:false}:{})});
    case 'supply':
      return s.powered ? stop('live') : next({supply:!s.supply});
    case 'power':
      return s.supply && s.panel ? next({powered:!s.powered}) : stop('mount');
    case 'lead':
      if (!s.panel) return stop('mount');
      if (!isClip(action.clip) || !(action.post===null || isPost(action.post))) return stop('invalid');
      return next({[action.clip]:action.post});
    case 'load':
      if (!mode.loaded) return stop('invalid');
      if (!s.panel) return stop('mount');
      return s.powered ? stop('live') : next({attached:!s.attached});
    case 'wiper':
      if (mode.loaded || !integer(action.value,0,50)) return stop('invalid');
      if (!s.panel) return stop('mount');
      return action.value===s.wiper ? {state:s} : next({wiper:action.value});
    case 'setting': {
      const {key,value} = action;
      if (key==='supplyV') {
        if (!s.supply) return stop('mount');
        if (!integer(value,0,2400)) return stop('invalid');
        return value===s.supplyTicks ? {state:s} : next({supplyTicks:value});
      }
      if (!Object.hasOwn(mode.bounds,key)) return stop('invalid');
      if (!s.panel) return stop('mount');
      if (s.powered) return stop('live');
      const [min,max] = mode.bounds[key];
      if (!integer(value,min,max)) return stop('invalid');
      return value===s[key] ? {state:s} : next({[key]:value});
    }
    case 'read': {
      const issue = problem(s);
      return issue ? stop(issue) : {state:{...s,measured:true},message:messages.read};
    }
    default:
      return stop('invalid');
  }
}

function mount(mode,host,{getState,dispatch,t}) {
  const abort = new AbortController();
  const options = {signal:abort.signal};
  const button = (key,caption) => '<button type="button" data-divider-action="' + key + '">' + t(caption) + '</button>';
  const setting = (key,min,max,step) => '<label>' + t(copy[key]) +
    '<input type="number" inputmode="decimal" min="' + min + '" max="' + max + '" step="' + step + '" data-divider-setting="' + key + '"></label>';
  const orderedPosts = mode.loaded ? ['source','tap','return'] : ['return','tap','source'];
  host.innerHTML = '<div class="divider-bench"><div class="divider-controls">' +
    button('supply',copy.source)+button('panel',copy.panel)+button('power',copy.off) +
    '</div><div class="divider-probes"><fieldset><legend>' + t(copy.leads) + '</legend>' +
    Object.keys(clips).map(clip=>'<button type="button" data-divider-clip="' + clip + '">' + t(clips[clip]) + '</button>').join('') +
    '</fieldset><div class="divider-surface" data-divider-panel><div class="divider-network" aria-hidden="true">' +
    '<span class="divider-device divider-device-upper"></span><span class="divider-device divider-device-lower"></span>' +
    (mode.loaded?'<span class="divider-load"></span>':'') +
    '</div><div class="divider-posts">' + orderedPosts.map(post=>
      '<button type="button" data-divider-post="' + post + '"><span class="divider-post-pin" aria-hidden="true"></span><span>' +
      t(posts[post]) + '</span><small aria-hidden="true"></small></button>').join('') +
    '</div></div><p class="divider-hint">' + t(copy.wireHint) + '</p></div>' +
    (mode.loaded ? '' : '<label class="divider-track">' + t(copy.wiper) +
      '<input type="range" min="0" max="50" step="1" data-divider-wiper><output data-divider-percent></output></label>') +
    '<div class="divider-controls">' + setting('supplyV',0,120,.05) +
    Object.entries(mode.bounds).map(([key,[min,max,step]])=>setting(key,min,max,step)).join('') +
    (mode.loaded?button('load',copy.branch):'') +
    '</div><div class="divider-controls">' + button('read',copy.read) +
    '<p class="divider-observation">' + t(copy.output) + ' <output data-divider-meter>—</output></p></div>' +
    '<p class="divider-feedback" role="status"></p></div>';
  const find = selector=>host.querySelector(selector);
  const actionButtons = Object.fromEntries([...host.querySelectorAll('[data-divider-action]')].map(el=>[el.dataset.dividerAction,el]));
  const surface = find('[data-divider-panel]');
  const meter = find('[data-divider-meter]');
  const wiper = find('[data-divider-wiper]');
  const settings = [...host.querySelectorAll('[data-divider-setting]')];
  const leadButtons = [...host.querySelectorAll('[data-divider-clip]')];
  const postButtons = [...host.querySelectorAll('[data-divider-post]')];
  const feedback = find('.divider-feedback');
  const format = new Intl.NumberFormat(t(labels('vi-VN','en-US')),{maximumSignificantDigits:8});
  let lead = 'red';
  let drag, skipPointerClick;

  function paint() {
    const s = getState();
    surface.dataset.installed = String(s.panel);
    surface.dataset.powered = String(s.powered);
    if (mode.loaded) surface.dataset.load = String(s.attached);
    actionButtons.panel.setAttribute('aria-pressed',String(s.panel));
    actionButtons.supply.setAttribute('aria-pressed',String(s.supply));
    actionButtons.panel.textContent=t(s.panel?copy.removePanel:copy.panel);
    actionButtons.supply.textContent=t(s.supply?copy.removeSource:copy.source);
    actionButtons.power.setAttribute('aria-pressed',String(s.powered));
    actionButtons.power.textContent = t(s.powered ? copy.on : copy.off);
    if (mode.loaded) {
      actionButtons.load.setAttribute('aria-pressed',String(s.attached));
      actionButtons.load.textContent = t(s.attached ? copy.disconnect : copy.branch);
    }
    for (const element of settings) {
      const key = element.dataset.dividerSetting;
      element.disabled = key==='supplyV' ? !s.supply : !s.panel;
      element.value = key==='supplyV' ? s.supplyTicks/20 : s[key];
    }
    if (wiper) {
      const percent = s.wiper*2 + '%';
      wiper.value = s.wiper;
      wiper.disabled = !s.panel;
      wiper.setAttribute('aria-valuetext',percent);
      find('[data-divider-percent]').value = percent;
      surface.style.setProperty('--wiper',percent);
    }
    for (const element of leadButtons) {
      const clip = element.dataset.dividerClip;
      element.setAttribute('aria-pressed',String(lead===clip));
      element.setAttribute('aria-label',t(clips[clip]) + (s[clip] ? ' · ' + t(posts[s[clip]]) : ''));
    }
    for (const element of postButtons) {
      const post = element.dataset.dividerPost;
      const attached = Object.keys(clips).filter(clip=>s[clip]===post);
      element.dataset.attached = attached.join(' ');
      const caption = attached.map(clip=>t(clips[clip])).join(' · ');
      element.querySelector('small').textContent = caption;
      element.setAttribute('aria-label',t(posts[post]) + (caption?' · '+caption:''));
    }
    const issue = problem(s);
    const status = s.measured?'read':issue||'ready';
    if (feedback.dataset.state!==status) {
      feedback.dataset.state = status;
      feedback.textContent = t(messages[status]);
    }
    meter.value = issue ? '—' : format.format(mode.read(s,s.red==='tap'?1:-1).outputV) + ' V';
  }

  function connect(clip,post) {
    if (dispatch({type:'lead',clip,post}) && post) {
      lead = clip==='red'?'black':'red';
      paint();
    }
  }

  host.addEventListener('click',event=>{
    const target = event.target.closest('button');
    if (!target) return;
    const {dividerAction:type,dividerClip:clip,dividerPost:post} = target.dataset;
    if (type) dispatch({type});
    if (clip) {
      if (event.detail && skipPointerClick===target) return;
      lead = clip;
      paint();
    }
    if (post) {
      const s = getState();
      connect(lead,s[lead]===post ? null : post);
    }
  },options);
  host.addEventListener('pointerdown',event=>{
    const source = event.target.closest('[data-divider-clip]');
    if (!source || drag || event.button!==0) return;
    skipPointerClick = null;
    drag = {source,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    source.setPointerCapture(event.pointerId);
  },options);
  host.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>=8) drag.moved = true;
  },options);
  const end = (event,accept) => {
    if (event.pointerId!==drag?.id) return;
    const {source,moved} = drag;
    drag = null;
    if (!moved) return;
    skipPointerClick = source;
    if (!accept) return;
    const post = host.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest('[data-divider-post]');
    if (post && host.contains(post)) connect(source.dataset.dividerClip,post.dataset.dividerPost);
  };
  host.addEventListener('pointerup',event=>end(event,true),options);
  host.addEventListener('pointercancel',event=>end(event,false),options);
  host.addEventListener('lostpointercapture',event=>end(event,false),options);
  host.addEventListener('change',event=>{
    const key = event.target.dataset.dividerSetting;
    if (!key) return;
    const raw = event.target.value.trim();
    const numeric = Number(raw);
    const value = key==='supplyV' ? Math.round(numeric*20) : numeric;
    if (!raw || !dispatch({type:'setting',key,value})) paint();
  },options);
  wiper?.addEventListener('change',()=>dispatch({type:'wiper',value:Number(wiper.value)}),options);
  wiper?.addEventListener('input',()=>{
    const percentage = Number(wiper.value)*2 + '%';
    surface.style.setProperty('--wiper',percentage);
    wiper.setAttribute('aria-valuetext',percentage);
    find('[data-divider-percent]').value = percentage;
  },options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

function practiceFor(id) {
  const mode = modes[id];
  const measure = s => validate(mode,s) && s.measured ? mode.read(s,s.red==='tap'?1:-1) : null;
  return {id,name:mode.name,prompt:mode.prompt,task:mode.task,limitations:mode.limitations,columns:mode.columns,
    initial:()=>initial(mode),validate:s=>validate(mode,s),apply:(s,a)=>apply(mode,s,a),measure,
    mount:(host,api)=>mount(mode,host,api),
    validateReading(s,row) {
      const expected = measure(s);
      return expected!==null && plain(row) && Object.keys(row).length===mode.columns.length &&
        mode.columns.every(({key})=>Object.hasOwn(row,key) && row[key]===expected[key]);
    }
  };
}

export const voltage_dividerPractice = practiceFor('voltage_divider');
export const potentiometerPractice = practiceFor('potentiometer');
