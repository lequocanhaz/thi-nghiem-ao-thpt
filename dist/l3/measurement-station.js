// Small instrument rigs share action validation and notebook integration.
// Each experiment supplies its fixtures, protocol, scale and physical observable.
import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';
import {englishTitle} from '../english-study.js?v=56';

const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const clean=x=>Number(x.toPrecision(10))||0;
const dictionary={
  invalid:['Giá trị ngoài thang chia. Kiểm tra bước chỉnh.','Outside the scale. Check the instrument increment.'],
  miss:['Đặt đúng đế có cùng kí hiệu.','Use the mount with the matching symbol.'],
  leads:['Cần nối cả hai dây đo.','Attach both test leads.'],
  short:['Hai dây cùng cọc. Tách hai đầu đo rồi thử lại.','Both leads share a post. Separate them and retry.'],
  reverse:['Đảo hai dây để đúng cực tham chiếu A và B.','Swap the leads to match reference terminals A and B.'],
  wait:['Đang lấy mẫu. Chờ tín hiệu ổn định.','Sampling. Wait for a stable signal.'],
  ready:['Đã xong. Bấm đồng hồ để đọc số.','Ready. Tap the meter to take a reading.'],
  taken:['Đã đọc số. Ghi vào sổ để so sánh.','Reading taken. Record it to compare trials.'],
  domain:['Ngoài miền đo của mô hình. Điều chỉnh lại thông số.','Outside the model range. Adjust the settings.'],
};
export function station(id,options){
  const e=experiments.find(item=>item.id===id);
  const {parts,action,task,limit,leads=false,scale={},axis,primary,labels,guard,readouts=e.readouts}=options;
  const fields=e.params.map((f,i)=>({...f,...scale[f.key],label:[f.label,labels[i]]}));
  const results=readouts.map((r,i)=>({...r,label:[r.label,labels[i+fields.length]]}));
  const rail=fields.find(f=>f.key===axis);
  const metric=results.find(r=>r.key===primary)||results[0];
  const columns=[rail,metric,...fields,...results].filter((f,i,all)=>all.findIndex(c=>c.key===f.key)===i)
    .map(({key,label,unit})=>({key,label,unit:unit||''}));
  if(!rail||columns.some(c=>!c.label[1]))throw Error('Missing instrument label for '+id);
  const initial=()=>({left:false,right:false,red:'',black:'',mode:'idle',sampled:false,
    settings:Object.fromEntries(fields.map(f=>[f.key,f.value]))});
  const validValue=(f,n)=>Number.isFinite(n)&&n>=f.min&&n<=f.max&&Math.abs((n-f.min)/f.step-Math.round((n-f.min)/f.step))<1e-6;
  const observe=(s,overrides={})=>{
    const p={...s.settings,...overrides};
    const q=evaluate(id,p);
    return {...p,...q,...options.convert?.(q,p)};
  };
  const fitMessage=part=>['Gắn '+parts[part][0]+' vào đế '+(part==='left'?'A':'B')+'.',
    'Fit '+parts[part][1]+' at mount '+(part==='left'?'A':'B')+'.'];
  function fault(s){
    if(!s.left||!s.right)return fitMessage(s.left?'right':'left');
    if(leads){
      if(!s.red||!s.black)return dictionary.leads;
      if(s.red===s.black)return dictionary.short;
      if(s.red!=='A')return dictionary.reverse;
    }
    const reason=guard?.(s.settings);
    if(reason)return reason;
    const q=observe(s);
    if(q.domainValid===false||columns.some(c=>!Number.isFinite(q[c.key])))return dictionary.domain;
    return null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===7&&plain(s.settings)&&Object.keys(s.settings).length===fields.length&&
      fields.every(f=>validValue(f,s.settings[f.key]))&&[s.left,s.right,s.sampled].every(v=>typeof v==='boolean')&&
      [s.red,s.black].every(v=>v===''||leads&&(v==='A'||v==='B'))&&
      ['idle','running','complete'].includes(s.mode)&&(!s.sampled||s.mode==='complete')&&(s.mode==='idle'||!fault(s));
  }
  function measure(s){
    if(!validate(s)||!s.sampled)return null;
    const q=observe(s);
    return Object.fromEntries(columns.map(c=>[c.key,clean(q[c.key])]));
  }
  const next=s=>fault(s)||['Bấm “'+action[0]+'” trước khi đọc.','Press “'+action[1]+'” before reading.'];
  function apply(s,a){
    const fail=message=>({message});
    if(!plain(a)||!validate(s))return fail(dictionary.invalid);
    const reset=delta=>{
      const state={...s,...delta,mode:'idle',sampled:false};
      return {state,message:next(state)};
    };
    if(a.type==='start'&&s.mode==='running')return reset({});
    if(a.type==='finish'&&s.mode==='running')return {state:{...s,mode:'complete'},message:dictionary.ready};
    if(s.mode==='running')return fail(dictionary.wait);
    if(a.type==='miss')return fail(dictionary.miss);
    if(a.type==='fit'&&['left','right'].includes(a.part))return reset({[a.part]:!s[a.part]});
    if(a.type==='wire'&&leads&&['red','black'].includes(a.lead)&&['','A','B'].includes(a.post))return reset({[a.lead]:a.post});
    if(a.type==='adjust'){
      const f=fields.find(f=>f.key===a.key);
      if(f&&validValue(f,a.value))return reset({settings:{...s.settings,[a.key]:clean(a.value)}});
    }
    if(a.type==='start')return fault(s)?fail(fault(s)):{state:{...s,mode:'running',sampled:false},message:dictionary.wait};
    if(a.type==='read')return s.mode!=='complete'?fail(next(s)):{state:{...s,sampled:true},message:dictionary.taken};
    return fail(dictionary.invalid);
  }
  function mount(host,{t,dispatch,getState,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    let startedAt=0;
    function progress(){
      const mode=getState().mode;
      return mode==='complete'?1:mode==='running'?Math.min(1,(labTime.performance.now()-startedAt)/duration):0;
    }
    const events=new AbortController(),signal=events.signal;
    const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    const stop=['Dừng','Stop'];
    host.innerHTML=`<div class="practice-force-table" data-station-stage>
      <svg role="img" viewBox="0 0 364 115" aria-label="${t(task)}">
        <rect width="364" height="115" rx="12" fill="#13384b"/>
        <path d="M65 46H299" fill="none" stroke="#f2ac53" stroke-width="4"/>
        ${['left','right'].map((k,i)=>`<g transform="translate(${i?289:75},45)">
          <rect data-base="${k}" x="-68" y="-27" width="136" height="54" rx="9"/>
          <text text-anchor="middle" fill="#fff" font-size="15">${i?'B':'A'}</text>
          <text text-anchor="middle" y="17" fill="#fff" font-size="13">${t(parts[k])}</text></g>`).join('')}
        <text data-gauge x="182" y="101" text-anchor="middle" font-size="16" fill="#baffed"></text>
      </svg>
      <div class="practice-force-controls" data-station-controls>
        ${Object.entries(parts).map(([k,title])=>`<button type="button" data-fixture="${k}">${k==='left'?'A':'B'} · ${t(title)}</button>`).join('')}
        ${leads?['red','black'].map(k=>`<label>${t(k==='red'?['Dây đỏ','Red lead']:['Dây đen','Black lead'])}<select data-lead="${k}"><option value="">—</option><option>A</option><option>B</option></select></label>`).join(''):''}
        ${fields.map(f=>`<label>${t(f.label)}${f.unit?' ('+f.unit+')':''}<input type="number" data-station-setting="${f.key}" step="${f.step}" min="${f.min}" max="${f.max}"><small>Δ ${number.format(f.step)} ${f.unit||''}</small></label>`).join('')}
        <button type="button" data-run></button><button type="button" data-sample>${t(['Đọc số','Read'])}</button>
      </div></div>`;
    const controls=host.querySelector('[data-station-controls]');
    let timer;
    function paint(s){
      for(const b of controls.querySelectorAll('[data-fixture]')){
        const mounted=s[b.dataset.fixture];
        b.setAttribute('aria-pressed',String(mounted));
        host.querySelector('[data-base='+b.dataset.fixture+']').setAttribute('fill',mounted?'#00736e':'#485d72');
      }
      for(const input of controls.querySelectorAll('input'))input.value=s.settings[input.dataset.stationSetting];
      for(const select of controls.querySelectorAll('select'))select.value=s[select.dataset.lead];
      const running=s.mode==='running';
      controls.querySelector('[data-run]').textContent=t(running?stop:action);
      if((s.mode==='running')&&!timer)startedAt=labTime.performance.now();
      if(running&&!timer)timer=labTime.setTimeout(()=>{timer=undefined;dispatch({type:'finish'});},duration);
      if(!running&&timer){labTime.clearTimeout(timer);timer=undefined;}
      const row=measure(s);
      host.querySelector('[data-gauge]').textContent=t(metric.label)+' · '+(row?number.format(row[metric.key])+' '+metric.unit:'—');
    }
    controls.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b)return;
      const part=b.dataset.fixture;
      dispatch(part?{type:'fit',part}:{type:b.hasAttribute('data-run')?'start':'read'});
    },{signal});
    controls.addEventListener('change',({target:n})=>{
      if(n.dataset.lead)dispatch({type:'wire',lead:n.dataset.lead,post:n.value});
      else if(n.dataset.stationSetting)dispatch({type:'adjust',key:n.dataset.stationSetting,value:Number.isFinite(n.valueAsNumber)?n.valueAsNumber:null});
      paint(getState());
    },{signal});
    paint(getState());
    return {paint,progress,destroy(){events.abort();labTime.clearTimeout(timer);}};
  }
  const duration=options.duration||1200;
  return {id,name:[e.title,englishTitle(id)],columns,initial,validate,apply,observe,measure,mount,task,limitations:limit,
    fields,parts,action,rail,metric,duration,leads,
    prompt:leads?['Lắp A, B rồi nối dây đỏ vào A và dây đen vào B. Khởi động, chờ ổn định rồi bấm đồng hồ.',
      'Fit A and B. Connect red to A and black to B. Start, wait for a stable reading and tap the meter.']:
      ['Kéo hai dụng cụ vào đế A và B. Chỉnh con trượt, khởi động rồi bấm đồng hồ khi đo xong.',
       'Drag each instrument to its matching base. Set the slider, start, then tap the meter when ready.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    }};
}
