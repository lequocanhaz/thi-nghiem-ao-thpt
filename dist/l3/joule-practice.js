import {evaluate} from '../models.js?v=74';

const messages = {
  invalid:['Thao tác không hợp lệ với bình đun.','This action is unavailable on the heater bench.'],
  live:['Tắt nguồn trước khi đổi dây hoặc chạm vào dây nung.','Switch off the source before rewiring or touching the heater.'],
  spent:['Thay nước để mở lượt mới trước khi đổi công suất.','Replace the water for a new trial before changing the power.'],
  pour:['Rót nước vào bình trước.','Fill the vessel with water first.'],
  insert:['Đặt dây nung xuống bình nước.','Put the heating element in the water vessel.'],
  open:['Mạch đang hở. Nối cả hai đầu dây nung với nguồn.','The circuit is open. Connect both heater terminals to the source.'],
  short:['Hai dây nguồn đang cùng cọc. Tách chúng ra trước khi bật nguồn.','Both supply leads are on the same terminal. Separate them before switching on.'],
  off:['Bật nguồn trước khi cấp nhiệt.','Switch on the source before heating.'],
  thermometer:['Hạ đầu nhiệt kế xuống nước, cách đáy ít nhất 2 mm.','Lower the thermometer into the water, at least 2 mm above the base.'],
  boundary:['Đã hết thời gian khảo sát 120 giây.','The 120-second limit has been reached.'],
  ready:['Đầu dò đã đặt đúng. Hãy đọc nhiệt kế.','The probe is in position. Read the thermometer.'],
  read:['Đã đọc nhiệt kế. Ghi số đo vào sổ tay.','Thermometer read. Record the reading in the notebook.']
};

const keys=['water','heater','live','read','massGram','voltageHalf','ohms','plus','minus','probeMm','seconds'];
const terminals=['A','B'];
const timeSteps=[.5,1,5,10];
const wireFits=p=>p===null||terminals.includes(p);
const isInteger=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const record=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const rounded=(value,places)=>Number(value.toFixed(places));
const depth=s=>s.water?s.massGram/5:0;

function initial() {
  return {water:false,heater:false,live:false,read:false,massGram:100,voltageHalf:12,ohms:10,
    plus:null,minus:null,probeMm:120,seconds:0};
}

function circuitIssue(s) {
  if (!s.water) return 'pour';
  if (!s.heater) return 'insert';
  if (!s.plus || !s.minus) return 'open';
  if (s.plus===s.minus) return 'short';
  return null;
}

function readingIssue(s) {
  return circuitIssue(s) || (s.probeMm<2 || s.probeMm>depth(s)-1 ? 'thermometer' : null);
}

function validate(s) {
  return record(s)&&Object.keys(s).length===keys.length&&keys.every(key=>Object.hasOwn(s,key))&&
    ['water','heater','live','read'].every(key=>typeof s[key]==='boolean')&&
    isInteger(s.massGram,50,500)&&s.massGram%10===0&&isInteger(s.voltageHalf,2,24)&&isInteger(s.ohms,2,30)&&
    wireFits(s.plus)&&wireFits(s.minus)&&(s.heater||(!s.plus&&!s.minus))&&isInteger(s.probeMm,0,120)&&
    typeof s.seconds==='number'&&isInteger(s.seconds*2,0,240)&&(s.water||s.seconds===0)&&
    (!s.live||!circuitIssue(s))&&(!s.read||!readingIssue(s));
}

function derive(s) {
  return evaluate('joule',{u:s.voltageHalf/2,r:s.ohms,m:s.massGram/1000,t:s.seconds});
}

function measure(s) {
  if (!validate(s)||!s.read) return null;
  const d=derive(s);
  return {seconds:s.seconds,temperatureC:rounded(d.temp,4),heatJ:rounded(d.heat,4),
    massKg:s.massGram/1000,supplyV:s.voltageHalf/2,resistanceOhm:s.ohms,
    currentA:s.live?rounded(d.i,6):0,powerW:s.live?rounded(d.power,5):0};
}

function apply(s,a) {
  const reject=key=>({message:messages[key]});
  if (!validate(s)||!record(a)) return reject('invalid');
  const next=fields=>({state:{...s,...fields,read:false}});
  switch (a.type) {
    case 'water':
      return s.live ? reject('live') : next({water:!s.water,seconds:0});
    case 'heater':
      return s.live ? reject('live') : next({heater:!s.heater,plus:null,minus:null});
    case 'wire': {
      if (s.live) return reject('live');
      if (!s.heater) return reject('insert');
      if (!['plus','minus'].includes(a.clip)||!wireFits(a.post)) return reject('invalid');
      return next({[a.clip]:a.post});
    }
    case 'power':
      return !s.live&&circuitIssue(s) ? reject(circuitIssue(s)) : next({live:!s.live});
    case 'duration':
      if (!s.live) return reject('off');
      if (s.seconds===120) return reject('boundary');
      if (!timeSteps.includes(a.seconds)) return reject('invalid');
      return next({seconds:Math.min(120,s.seconds+a.seconds)});
    case 'probe':
      if (!isInteger(a.value,0,120)) return reject('invalid');
      return a.value===s.probeMm ? {state:s} : next({probeMm:a.value});
    case 'setting':
      if (s.live) return reject('live');
      if (s.seconds) return reject('spent');
      if (a.key==='voltageHalf'&&isInteger(a.value,2,24)||a.key==='ohms'&&isInteger(a.value,2,30)||
          a.key==='massGram'&&isInteger(a.value,50,500)&&a.value%10===0) return next({[a.key]:a.value});
      return reject('invalid');
    case 'read': {
      const issue=readingIssue(s);
      return issue ? reject(issue) : {state:{...s,read:true},message:messages.read};
    }
    default:
      return reject('invalid');
  }
}

const name={
  water:['Rót nước','Fill with water'],empty:['Đổ nước ra','Empty the vessel'],
  heater:['Lắp dây nung','Fit heater element'],power:['Bật nguồn','Switch source on'],off:['Tắt nguồn','Switch source off'],
  removeHeater:['Tháo dây nung','Remove heater element'],
  plus:['Dây dương','Positive lead'],minus:['Dây âm','Negative lead'],
  massGram:['Khối lượng nước (g)','Water mass (g)'],voltageHalf:['Điện áp (V)','Voltage (V)'],ohms:['Điện trở (Ω)','Resistance (Ω)'],
  read:['Đọc nhiệt kế','Read thermometer'],probe:['Độ cao đầu nhiệt kế tính từ đáy','Probe height above vessel base'],
  heat:['Thời gian gia nhiệt','Heating time'],status:['Nhiệt độ nước','Water temperature']
};

function mount(host,{getState,dispatch,t}) {
  const abort=new AbortController();
  const options={signal:abort.signal};
  const timeFormat=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  const button=(type,caption)=>'<button type="button" data-joule-action="'+type+'">'+t(caption)+'</button>';
  const input=(key,min,max,step)=>'<label>'+t(name[key])+'<input type="number" inputmode="decimal" data-joule-setting="'+key+
    '" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
  host.innerHTML='<div class="joule-bench"><div class="joule-controls">'+button('water',name.water)+button('heater',name.heater)+
    button('power',name.power)+'</div><div class="joule-stage"><div class="joule-cup" aria-hidden="true"><i class="joule-water"></i>'+
    '<i class="joule-coil"></i><i class="joule-probe"></i></div><div class="joule-meter"><span>'+t(name.status)+'</span>'+
    '<output data-joule-temperature>—</output></div></div><label class="joule-slider">'+t(name.probe)+
    '<input type="range" min="0" max="120" step="1" data-joule-probe><output data-joule-mm></output></label>'+
    '<div class="joule-controls"><button type="button" data-joule-lead="plus">'+t(name.plus)+'</button>'+
    '<button type="button" data-joule-lead="minus">'+t(name.minus)+'</button>'+
    terminals.map(terminal=>'<button type="button" data-joule-post="'+terminal+'">'+t(['Cọc dây nung','Heater terminal'])+' '+terminal+
      '<small></small></button>').join('')+'</div><div class="joule-controls">'+input('massGram',50,500,10)+
    input('voltageHalf',1,12,.5)+input('ohms',2,30,1)+'</div><div class="joule-controls"><span>'+t(name.heat)+
    ' <output data-joule-time></output></span>'+timeSteps.map(s=>'<button type="button" data-joule-time-step="'+s+'">+'+
      timeFormat.format(s)+' s</button>').join('')+
    button('read',name.read)+'</div><p class="joule-feedback" role="status"></p></div>';
  const find=css=>host.querySelector(css);
  const actions=Object.fromEntries([...host.querySelectorAll('[data-joule-action]')].map(el=>[el.dataset.jouleAction,el]));
  const leads=[...host.querySelectorAll('[data-joule-lead]')];
  const posts=[...host.querySelectorAll('[data-joule-post]')];
  const settings=[...host.querySelectorAll('[data-joule-setting]')];
  const stage=find('.joule-stage'), slider=find('[data-joule-probe]'), mm=find('[data-joule-mm]');
  const meter=find('[data-joule-temperature]'), feedback=find('.joule-feedback');
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  let held='plus';
  function showProbe(value) {
    slider.setAttribute('aria-valuetext',value+' mm');
    mm.value=value+' mm';
    stage.style.setProperty('--probe',value/120*100+'%');
  }
  function paint() {
    const s=getState();
    stage.dataset.heater=String(s.heater);
    stage.dataset.live=String(s.live);
    stage.style.setProperty('--liquid',depth(s)/120*100+'%');
    actions.water.textContent=t(s.water?name.empty:name.water);
    actions.heater.textContent=t(s.heater?name.removeHeater:name.heater);
    actions.power.textContent=t(s.live?name.off:name.power);
    for(const key of ['water','heater','power']) actions[key].setAttribute('aria-pressed',String(s[key==='power'?'live':key]));
    for(const el of leads) el.setAttribute('aria-pressed',String(held===el.dataset.jouleLead));
    for(const post of posts) {
      const p=post.dataset.joulePost;
      const clips=['plus','minus'].filter(key=>s[key]===p);
      post.dataset.wires=clips.join(' ');
      post.querySelector('small').textContent=clips.map(key=>t(name[key])).join(' · ');
    }
    for(const input of settings) {
      const k=input.dataset.jouleSetting;
      input.value=k==='voltageHalf' ? s[k]/2 : s[k];
    }
    slider.value=s.probeMm;
    showProbe(s.probeMm);
    find('[data-joule-time]').value=timeFormat.format(s.seconds)+' s';
    const issue=readingIssue(s);
    const state=s.read?'read':issue||'ready';
    if (feedback.dataset.state!==state) {
      feedback.dataset.state=state;
      feedback.textContent=t(messages[state]);
    }
    meter.value=s.water&&s.probeMm>=2&&s.probeMm<=depth(s)-1 ? format.format(derive(s).temp)+' °C' : '—';
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {jouleAction:type,jouleLead:lead,joulePost:post,jouleTimeStep:step}=button.dataset;
    if (type) dispatch({type});
    if (step) dispatch({type:'duration',seconds:Number(step)});
    if (lead) {
      held=lead;
      paint();
    }
    if (post) {
      const next=getState()[held]===post ? null : post;
      if (dispatch({type:'wire',clip:held,post:next})&&next) {
        held=held==='plus'?'minus':'plus';
        paint();
      }
    }
  },options);
  host.addEventListener('change',event=>{
    const input=event.target;
    if (input===slider) dispatch({type:'probe',value:Number(slider.value)});
    const key=input.dataset.jouleSetting;
    if (key&&(!input.value.trim()||!dispatch({type:'setting',key,value:Number(input.value)*(key==='voltageHalf'?2:1)}))) paint();
  },options);
  slider.addEventListener('input',()=>showProbe(Number(slider.value)),options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}

const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
export const practice={
  id:'joule',name:['Tác dụng nhiệt của dòng điện','Heating effect of electric current'],
  prompt:['Rót nước, nối dây nung vào nguồn, hạ nhiệt kế rồi gia nhiệt theo từng khoảng thời gian.',
    'Fill the vessel, wire the heater to the supply, lower the thermometer and heat in timed steps.'],
  task:['Đọc nhiệt độ ban đầu. Sau đó đo ở các thời điểm khác nhau, đổi lượng nước hoặc điện trở và lặp lại.',
    'Read the initial temperature, measure again at different times, then change the water mass or resistance and repeat.'],
  limitations:['Nước ban đầu 20 °C, nhiệt dung riêng 4.180 J/(kg·K), bỏ qua thất thoát và nhiệt dung của bình. Giữ nguyên công suất trong một lượt.',
    'Water starts at 20 °C with specific heat 4,180 J/(kg·K). Heat loss and the vessel heat capacity are neglected. Keep power constant within a trial.'],
  columns:[col('seconds','Thời gian gia nhiệt','Heating time','s'),col('temperatureC','Nhiệt độ','Temperature','°C'),
    col('heatJ','Nhiệt lượng','Heat','J'),col('massKg','Khối lượng nước','Water mass','kg'),col('supplyV','Điện áp','Voltage','V'),
    col('resistanceOhm','Điện trở','Resistance','Ω'),col('currentA','Dòng điện','Current','A'),col('powerW','Công suất','Power','W')],
  initial,validate,apply,measure,mount,
  validateReading(s,row) {
    const actual=measure(s);
    return actual!==null&&record(row)&&Object.keys(row).length===this.columns.length&&
      this.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===actual[key]);
  }
};
