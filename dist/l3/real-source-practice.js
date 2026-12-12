import {evaluate} from '../models.js?v=74';

const copy={
  source:['Lắp bộ nguồn','Fit the source'],
  detachSource:['Tháo bộ nguồn','Remove the source'],
  load:['Lắp tải ngoài','Fit the external load'],
  detachLoad:['Tháo tải ngoài','Remove the external load'],
  connect:['Đóng công tắc tải','Close load switch'],
  disconnect:['Mở công tắc tải','Open load switch'],
  meterPos:['Que đỏ','Red probe'],meterNeg:['Que đen','Black probe'],
  pos:['Cọc dương','Positive terminal'],neg:['Cọc âm','Negative terminal'],r1:['Đầu tải ngoài','External load terminal'],
  emf:['Suất điện động (V)','Electromotive force (V)'],
  resistance:['Điện trở trong (Ω)','Internal resistance (Ω)'],
  loadOhm:['Điện trở tải (Ω)','Load resistance (Ω)'],
  read:['Đọc đồng hồ','Read the meter'],
  hint:['Chọn que đo rồi chạm cọc. Công tắc mở giúp đo điện áp hở mạch.','Select a probe and tap a terminal. With the switch open, the meter shows open-circuit voltage.'],
  ready:['Có thể đọc điện áp hai cực và dòng tải.','Read terminal voltage and load current.'],
  sampled:['Đã đọc đồng hồ. Ghi số đo vào sổ tay.','Readings captured. Record them in the notebook.'],
  voltage:['Vôn kế','Voltmeter'],current:['Ampe kế','Ammeter']
};
const issues={
  invalid:['Thao tác không hợp lệ trên bàn nguồn.','This action is unavailable on the supply bench.'],
  source:['Lắp bộ nguồn trước.','Fit the source first.'],
  load:['Lắp tải ngoài để đóng mạch.','Fit the external load to close the circuit.'],
  live:['Mở công tắc tải trước khi đổi bộ nguồn hoặc lắp tải khác.','Open the load switch before changing the source or replacing the load.'],
  probes:['Đặt cả hai que vôn kế để đo.','Position both voltmeter probes.'],
  same:['Hai que vôn kế ở cùng một cọc.','Both voltmeter probes are on the same terminal.'],
  position:['Đặt hai que vào hai cực nguồn.','Put the two voltmeter probes across the source terminals.']
};
const fields=['source','load','closed','sampled','positive','negative','centiEmf','centiInternal','centiLoad'];
const posts=['pos','neg','r1'];
const knobs={
  emf:{key:'centiEmf',min:10,max:6000,increment:5},
  resistance:{key:'centiInternal',min:1,max:2500,increment:1},
  loadOhm:{key:'centiLoad',min:2,max:10000,increment:2}
};
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const round=x=>Number(x.toPrecision(8));
function initial(){
  return {source:false,load:false,closed:false,sampled:false,positive:null,negative:null,centiEmf:600,centiInternal:100,centiLoad:500};
}
function readingsIssue(s){
  if(!s.source)return 'source';
  if(!s.positive||!s.negative)return 'probes';
  if(s.positive===s.negative)return 'same';
  if(s.positive==='r1'||s.negative==='r1')return 'position';
  return null;
}
function within(v,{min,max,increment}){
  return Number.isInteger(v)&&v>=min&&v<=max&&(v-min)%increment===0;
}
function validate(s){
  return plain(s)&&Object.keys(s).length===fields.length&&fields.every(key=>Object.hasOwn(s,key))&&
    ['source','load','closed','sampled'].every(key=>typeof s[key]==='boolean')&&
    (!s.closed||(s.source&&s.load))&&Object.values(knobs).every(knob=>within(s[knob.key],knob))&&
    [s.positive,s.negative].every(post=>post===null||(post==='r1'?s.load:s.source&&posts.includes(post)))&&
    (!s.sampled||!readingsIssue(s));
}
function apply(s,a){
  const reject=key=>({message:issues[key]});
  if(!validate(s)||!plain(a))return reject('invalid');
  const next=patch=>({state:{...s,...patch,sampled:false}});
  switch(a.type){
    case 'source':
    case 'load':{
      if(s.closed)return reject('live');
      const source=a.type==='source', removed=s[a.type];
      const patch={[a.type]:!removed};
      if(removed){
        for(const lead of ['positive','negative']){
          if(s[lead]&&(source?s[lead]!=='r1':s[lead]==='r1'))patch[lead]=null;
        }
      }
      return next(patch);
    }
    case 'switch':
      if(!s.source)return reject('source');
      if(!s.load)return reject('load');
      return next({closed:!s.closed});
    case 'probe':
      if(!['positive','negative'].includes(a.clip)||!(a.post===null||posts.includes(a.post)))return reject('invalid');
      if(a.post==='r1'&&!s.load)return reject('load');
      if(a.post&&a.post!=='r1'&&!s.source)return reject('source');
      return next({[a.clip]:a.post});
    case 'setting':{
      if(!Object.hasOwn(knobs,a.knob))return reject('invalid');
      const knob=knobs[a.knob];
      if(knob.key==='centiLoad'&&!s.load)return reject('load');
      if(knob.key!=='centiLoad'&&!s.source)return reject('source');
      if(s.closed&&knob.key!=='centiLoad')return reject('live');
      if(!within(a.value,knob))return reject('invalid');
      return a.value===s[knob.key]?{state:s}:next({[knob.key]:a.value});
    }
    case 'read':{
      const issue=readingsIssue(s);
      return issue?reject(issue):{state:{...s,sampled:true},message:copy.sampled};
    }
    default:
      return reject('invalid');
  }
}
function observation(s){
  const emfV=s.centiEmf/100,internalOhm=s.centiInternal/100,loadOhm=s.centiLoad/100;
  const values=s.closed?evaluate('internalresistance',{emf:emfV,internalR:internalOhm,load:loadOhm}):
    {i:0,terminal:emfV,power:0,loss:0};
  const terminalV=(s.positive==='pos'?1:-1)*values.terminal;
  return {currentA:round(values.i),terminalV:round(terminalV),emfV,internalOhm,loadOhm,closed:Number(s.closed),
    loadW:round(values.power),lostW:round(values.loss)};
}
function measure(s){
  return validate(s)&&s.sampled?observation(s):null;
}
function mount(host,{getState,dispatch,t}){
  const abort=new AbortController();
  const options={signal:abort.signal};
  const find=selector=>host.querySelector(selector);
  const button=(key,caption)=>'<button type="button" data-real-source-action="'+key+'">'+t(caption)+'</button>';
  const knob=(name,spec)=>'<label>'+t(copy[name])+
    '<input type="number" inputmode="decimal" data-real-source-knob="'+name+'" min="'+spec.min/100+'" max="'+spec.max/100+
    '" step="'+spec.increment/100+'"></label>';
  host.innerHTML='<div class="real-source-bench"><div class="real-source-controls">'+button('source',copy.source)+button('load',copy.load)+
    button('switch',copy.connect)+'</div><div class="real-source-controls"><button type="button" data-real-source-probe="positive">'+
    t(copy.meterPos)+'</button><button type="button" data-real-source-probe="negative">'+t(copy.meterNeg)+
    '</button></div><div class="real-source-stage"><div class="real-source-pack" aria-hidden="true"><span>ℰ</span><span>r</span></div>'+
    '<div class="real-source-terminals">'+posts.map(post=>'<button type="button" data-real-source-post="'+post+'">'+
      t(copy[post])+'<small></small></button>').join('')+'</div><div class="real-source-meterview"><div>'+t(copy.voltage)+
    '<output data-real-source-voltage></output></div><div>'+t(copy.current)+'<output data-real-source-current></output></div></div></div>'+
    '<p class="real-source-hint">'+t(copy.hint)+'</p><div class="real-source-controls">'+Object.entries(knobs).map(([name,spec])=>
      knob(name,spec)).join('')+'</div><div class="real-source-controls">'+button('read',copy.read)+'</div>'+
    '<p role="status" class="real-source-feedback"></p></div>';
  const stage=find('.real-source-stage');
  const feedback=find('.real-source-feedback');
  const inputs=[...host.querySelectorAll('[data-real-source-knob]')];
  const leads=[...host.querySelectorAll('[data-real-source-probe]')];
  const terminals=[...host.querySelectorAll('[data-real-source-post]')];
  const btn=key=>find('[data-real-source-action='+key+']');
  const display=(name,text)=>{find('[data-real-source-'+name+']').value=text;};
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:8});
  let active='positive';
  function paint(){
    const s=getState();
    stage.dataset.installed=String(s.source);
    stage.dataset.closed=String(s.closed);
    for(const key of ['source','load','switch'])btn(key).setAttribute('aria-pressed',String(s[key==='switch'?'closed':key]));
    btn('source').textContent=t(s.source?copy.detachSource:copy.source);
    btn('load').textContent=t(s.load?copy.detachLoad:copy.load);
    btn('switch').textContent=t(s.closed?copy.disconnect:copy.connect);
    for(const element of inputs){
      const name=element.dataset.realSourceKnob;
      element.disabled=name==='loadOhm'?!s.load:!s.source;
      element.value=s[knobs[name].key]/100;
    }
    for(const lead of leads)lead.setAttribute('aria-pressed',String(lead.dataset.realSourceProbe===active));
    for(const terminal of terminals){
      const post=terminal.dataset.realSourcePost;
      const clips=['positive','negative'].filter(key=>s[key]===post);
      terminal.dataset.clips=clips.join(' ');
      terminal.querySelector('small').textContent=clips.map(key=>t(key==='positive'?copy.meterPos:copy.meterNeg)).join(' · ');
    }
    const issue=readingsIssue(s);
    const message=s.sampled?'sampled':issue||'ready';
    if(feedback.dataset.state!==message){
      feedback.dataset.state=message;
      feedback.textContent=t(issues[message]||copy[message]);
    }
    const reading=observation(s);
    display('voltage',issue?'—':format.format(reading.terminalV)+' V');
    display('current',s.source?format.format(reading.currentA)+' A':'—');
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const {realSourceAction:type,realSourceProbe:probe,realSourcePost:post}=button.dataset;
    if(type)dispatch({type});
    if(probe){active=probe;paint();}
    if(post){
      const selected=getState()[active]===post?null:post;
      if(dispatch({type:'probe',clip:active,post:selected})&&selected){
        active=active==='positive'?'negative':'positive';
        paint();
      }
    }
  },options);
  host.addEventListener('change',event=>{
    const knob=event.target.dataset.realSourceKnob;
    if(knob&&(!event.target.value.trim()||!dispatch({type:'setting',knob,value:Math.round(Number(event.target.value)*100)})))paint();
  },options);
  paint();
  return {paint,destroy:()=>abort.abort()};
}
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
export const practice={
  id:'internalresistance',name:['Nguồn điện thực','Real voltage source'],initial,apply,validate,measure,mount,
  prompt:['Lắp nguồn và đặt que vôn kế vào hai cực. Đo lúc mở mạch, sau đó lắp tải và đóng công tắc để đo độ sụt áp.',
    'Fit the source and put the voltmeter leads across it. Measure with the circuit open, then connect a load to measure the voltage drop.'],
  task:['Đọc điện áp hở mạch. Đo hai dòng tải và điện áp tương ứng. So sánh (ℰ − U)/I với điện trở trong.',
    'Read open-circuit voltage. Measure two load currents and corresponding voltages. Compare (ℰ − U)/I with internal resistance.'],
  limitations:['Nguồn một chiều với điện trở trong không đổi, tải thuần trở, đồng hồ lí tưởng.',
    'A DC source with fixed internal resistance, resistive load and ideal meters.'],
  columns:[col('currentA','Dòng tải','Load current','A'),col('terminalV','Hiệu điện thế hai cực','Terminal voltage','V'),
    col('emfV','Suất điện động','Electromotive force','V'),col('internalOhm','Điện trở trong','Internal resistance','Ω'),
    col('loadOhm','Điện trở tải','Load resistance','Ω'),col('closed','Mạch kín (1 có, 0 không)','Closed circuit (1 yes, 0 no)',''),
    col('loadW','Công suất ngoài','Load power','W'),col('lostW','Công suất tổn hao','Internal loss','W')],
  validateReading(s,row){
    const expected=measure(s);
    return expected!==null&&plain(row)&&Object.keys(row).length===this.columns.length&&
      this.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
  }
};
