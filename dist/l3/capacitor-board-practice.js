import {evaluate} from '../models.js?v=74';

export const leads=['c1p','c1n','c2p','c2n'];
const captions={'c1p':'C₁ +','c1n':'C₁ −','c2p':'C₂ +','c2n':'C₂ −'};
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const round=(n,digits)=>Number(n.toFixed(digits))||0;
const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const input=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const c1=['Điện dung tụ 1 (µF)','Capacitor 1 (µF)'],c2=['Điện dung tụ 2 (µF)','Capacitor 2 (µF)'];
const voltage=input('Điện áp nguồn (V)','Supply voltage (V)',0,48,24,2);
const staticFields={c1:input(...c1,1,100,20),c2:input(...c2,1,100,30),voltage};
const capacity=col('capacityUF','Điện dung hệ','Equivalent capacitance','µF');
const supplies=col('voltageV','Điện áp nguồn','Supply voltage','V');
const readings={series:[capacity,col('u1','Điện áp tụ 1','Voltage of C₁','V'),col('u2','Điện áp tụ 2','Voltage of C₂','V')],
  parallel:[capacity,col('q1','Điện tích tụ 1','Charge on C₁','µC'),col('q2','Điện tích tụ 2','Charge on C₂','µC')]};
export const capacitorBoards={
  capacitor_series:{
    name:['Tụ điện ghép nối tiếp','Capacitors connected in series'],mode:'series',fields:staticFields,
    columns:[supplies,...readings.series,col('c1','Tụ 1','Capacitor 1','µF'),col('c2','Tụ 2','Capacitor 2','µF')],
    task:['Nối hai tụ qua nút giữa M. Đổi một tụ và so sánh mức chia điện áp.','Join the capacitors at the middle terminal M. Replace one capacitor and compare voltage division.'],
    row:d=>({voltageV:d.voltage,capacityUF:round(d.capacity,5),u1:round(d.u1,5),u2:round(d.u2,5),c1:d.c1,c2:d.c2}),
  },
  capacitor_parallel:{
    name:['Tụ điện ghép song song','Capacitors connected in parallel'],mode:'parallel',fields:staticFields,
    columns:[supplies,...readings.parallel,col('c1','Tụ 1','Capacitor 1','µF'),col('c2','Tụ 2','Capacitor 2','µF')],
    task:['Đặt cùng điện áp lên cả hai tụ qua hai thanh góp. So sánh điện tích của hai tụ khác nhau.','Connect both capacitors across the same bus voltage. Compare the charge stored by different capacitances.'],
    row:d=>({voltageV:d.voltage,capacityUF:round(d.capacity,5),q1:round(d.q1,5),q2:round(d.q2,5),c1:d.c1,c2:d.c2}),
  },
  charge_sharing:{
    name:['Nối hai tụ đã tích điện khác nhau','Charge sharing between two capacitors'],mode:'sharing',
    fields:{c1:input(...c1,10,500,100),c2:input(...c2,10,500,200),u1:input('Điện áp nạp tụ 1 (V)','Initial voltage C₁ (V)',0,24,18,2),
      u2:input('Điện áp nạp tụ 2 (V)','Initial voltage C₂ (V)',0,24,6,2)},
    columns:[col('differenceV','Chênh lệch điện áp đầu','Initial voltage difference','V'),
      col('lostUJ','Năng lượng điện trường giảm','Energy lost from the field','µJ'),col('finalV','Điện áp cuối','Final voltage','V'),
      col('chargeUC','Điện tích bảo toàn','Conserved charge','µC'),col('c1','Tụ 1','Capacitor 1','µF'),col('c2','Tụ 2','Capacitor 2','µF'),
      col('u1','Điện áp đầu C₁','Initial voltage C₁','V'),col('u2','Điện áp đầu C₂','Initial voltage C₂','V')],
    task:['Nạp riêng từng tụ, ngắt hai nguồn rồi nối các bản cùng dấu. So sánh lượt có và không có chênh điện áp.',
      'Charge each capacitor separately, isolate both supplies, and join like terminals. Compare trials with equal and unequal initial voltages.'],
    row:d=>({differenceV:Math.abs(d.u1-d.u2),lostUJ:round(d.lost,5),finalV:round(d.final,5),chargeUC:round(d.charge,5),
      c1:d.c1,c2:d.c2,u1:d.u1,u2:d.u2}),
  },
};
const text={
  fit:['Lắp cả hai tụ vào khe trước.','Fit both capacitors into their slots first.'],
  cable:['Còn đầu dây chưa nối.','At least one lead is disconnected.'],
  short:['Hai bản của cùng một tụ đang nối chung một nút. Dời dây để bỏ nối tắt tụ.','Both plates of a capacitor are on the same node. Move a lead to remove the bypass.'],
  series:['Nối hai tụ qua M, nối hai bản ngoài lần lượt về + và −.','Join the capacitors through M, and connect the two outer plates to + and −.'],
  parallel:['Nối cả hai bản dương về + và hai bản âm về −.','Join both positive plates to + and both negative plates to −.'],
  live:['Ngắt nguồn trước khi thay tụ hay nối dây.','Switch off before replacing capacitors or changing the leads.'],
  uncoupled:['Tháo các dây ghép trước khi nạp riêng từng tụ.','Disconnect the joining leads before charging each capacitor separately.'],
  isolate:['Ngắt cả hai nguồn nạp trước khi nối các tụ.','Isolate both charging supplies before joining the capacitors.'],
  charged:['Hai tụ đã nạp. Ngắt nguồn rồi nối các bản cùng dấu.','Both capacitors are charged. Isolate the supplies, then join like plates.'],
  join:['Nạp riêng, ngắt nguồn, ghép dây rồi đóng công tắc cân bằng.','Charge each capacitor, isolate, connect the leads, then close the balancing switch.'],
  reset:['Chuẩn bị lượt mới trước khi thay thiết lập nạp.','Start a new trial before changing the initial charging settings.'],
  measure:['Đóng công tắc rồi đọc bộ đo.','Close the switch before reading the instrument.'],
  saved:['Đã đọc số. Có thể ghi lượt này.','Reading captured. Record the trial.'],
  invalid:['Lệnh hoặc số đặt nằm ngoài thang.','The action or value is outside the calibrated range.'],
};
const emptyWiring=()=>Object.fromEntries(leads.map(key=>[key,'out']));
const switches={
  power:['Đóng/ngắt nguồn','Power switch'],charge:['Nạp riêng','Charge separately'],isolate:['Ngắt nguồn nạp','Isolate supplies'],
  equalize:['Cân bằng điện áp','Equalize voltage'],read:['Đọc bộ đo','Read the instrument'],reset:['Lượt mới','New trial'],
};
export function buildCapacitorBoard(id){
  const def=capacitorBoards[id], mode=def.mode, sharing=mode==='sharing';
  const keys=Object.keys(def.fields);
  const ports=mode==='series'?['out','P','M','N']:['out','P','N'];
  const phases=sharing?['off','charged','isolated','equalized']:['off','live'];
  const actions=sharing?['charge','isolate','equalize','read','reset']:['power','read','reset'];
  const initial=()=>({first:false,second:false,phase:'off',sampled:false,wiring:emptyWiring(),
    ...Object.fromEntries(keys.map(key=>[key,def.fields[key].initial]))});
  const validField=(key,value)=>Object.hasOwn(def.fields,key)&&valid(value,def.fields[key].min,def.fields[key].max);
  const observe=s=>evaluate(id,Object.fromEntries(keys.map(key=>[key,s[key]/def.fields[key].scale])));
  function fault(s){
    if(!s.first||!s.second)return 'fit';
    const {c1p,c1n,c2p,c2n}=s.wiring;
    if(leads.some(key=>s.wiring[key]==='out'))return 'cable';
    if(c1p===c1n||c2p===c2n)return 'short';
    if(mode==='series'){
      const firstOrder=c1p==='P'&&c1n==='M'&&c2p==='M'&&c2n==='N';
      const secondOrder=c2p==='P'&&c2n==='M'&&c1p==='M'&&c1n==='N';
      return firstOrder||secondOrder?null:'series';
    }
    return c1p==='P'&&c2p==='P'&&c1n==='N'&&c2n==='N'?null:'parallel';
  }
  const engaged=s=>s.phase==='live'||s.phase==='equalized';
  function validate(s){
    return plain(s)&&Object.keys(s).length===keys.length+5&&typeof s.first==='boolean'&&typeof s.second==='boolean'&&
      typeof s.sampled==='boolean'&&keys.every(key=>validField(key,s[key]))&&plain(s.wiring)&&
      Object.keys(s.wiring).length===4&&leads.every(key=>ports.includes(s.wiring[key]))&&phases.includes(s.phase)&&
      (s.phase==='off'||s.first&&s.second)&&(s.phase!=='charged'||leads.every(key=>s.wiring[key]==='out'))&&
      (!engaged(s)||!fault(s))&&(!s.sampled||engaged(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:text.invalid};
    const changed=patch=>({state:{...s,...patch,sampled:false}});
    switch(a.type){
      case 'fit':
        if(['first','second'].includes(a.part))return s.phase==='off'?changed({[a.part]:!s[a.part]}):{message:text[sharing?'reset':'live']};
        break;
      case 'field':
        if(validField(a.key,a.value)){
          if(sharing&&s.phase!=='off')return {message:text.reset};
          if(s.phase==='live'&&a.key!=='voltage')return {message:text.live};
          return changed({[a.key]:a.value});
        }
        break;
      case 'wire':
        if(leads.includes(a.lead)&&ports.includes(a.port)){
          if(engaged(s))return {message:text[sharing?'reset':'live']};
          if(s.phase==='charged')return {message:text.isolate};
          return changed({wiring:{...s.wiring,[a.lead]:a.port}});
        }
        break;
      case 'power':
        if(sharing)break;
        if(engaged(s))return changed({phase:'off'});
        return fault(s)?{message:text[fault(s)]}:changed({phase:'live'});
      case 'charge':
        if(!sharing)break;
        if(s.phase!=='off')return {message:text.reset};
        if(!s.first||!s.second)return {message:text.fit};
        return leads.some(key=>s.wiring[key]!=='out')?{message:text.uncoupled}:
          {state:{...s,phase:'charged'},message:text.charged};
      case 'isolate':
        if(sharing&&s.phase==='charged')return changed({phase:'isolated'});
        return {message:text.join};
      case 'equalize':
        if(!sharing)break;
        if(s.phase==='charged')return {message:text.isolate};
        if(s.phase!=='isolated')return {message:text.join};
        return fault(s)?{message:text[fault(s)]}:changed({phase:'equalized'});
      case 'read':
        if(engaged(s))return {state:{...s,sampled:true},message:text.saved};
        return {message:text[sharing?'join':fault(s)??'measure']};
      case 'reset':
        return changed({phase:'off',...(sharing?{wiring:emptyWiring()}:{})});
    }
    return {message:text.invalid};
  }
  function measure(s){return validate(s)&&s.sampled?def.row(observe(s)):null;}
  function mount(host,{getState,dispatch,t}){
    const page=host.ownerDocument.defaultView;
    const abort=new page.AbortController(),opts={signal:abort.signal};
    const portNames={out:t(['Chưa cắm','Disconnected']),P:'+',M:'M',N:'−'};
    const result=def.columns[1],fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="practice-force-table">
      <div data-cap-board-stage><svg viewBox="0 0 400 198" role="img" aria-label="${t(def.name)}">
        <rect width="400" height="198" rx="12" fill="#1e4459"/>
        ${ports.filter(x=>x!=='out').map(port=>`<circle cx="${port==='P'?83:port==='M'?200:317}" cy="150" r="10" fill="#f4bf6d"/>
          <text x="${port==='P'?83:port==='M'?200:317}" y="176" font-family="system-ui" text-anchor="middle" fill="#ecfaff">${portNames[port]}</text>`).join('')}
        <rect data-cap-body="first" x="104" y="37" width="69" height="48" rx="10" fill="#69aee3"/>
        <rect data-cap-body="second" x="225" y="37" width="69" height="48" rx="10" fill="#eda763"/>
        ${leads.map((lead,i)=>`<path data-cap-wire="${lead}" stroke="${i%2?'#7cdde1':'#ffcf76'}" stroke-width="3" fill="none"/>`).join('')}
      </svg></div>
      <div class="practice-force-controls">
        <button type="button" data-cap-board-fit="first">${t(['Lắp tụ 1','Fit C₁'])}</button>
        <button type="button" data-cap-board-fit="second">${t(['Lắp tụ 2','Fit C₂'])}</button>
        ${keys.map(key=>{const f=def.fields[key];return `<label>${t(f.label)}<input type="number" min="${f.min/f.scale}"
          max="${f.max/f.scale}" step="${1/f.scale}" data-cap-board-field="${key}"></label>`;}).join('')}
        ${leads.map(lead=>`<label>${captions[lead]}<select data-cap-board-wire="${lead}">${ports.map(port=>
          `<option value="${port}">${portNames[port]}</option>`).join('')}</select></label>`).join('')}
        ${actions.map(type=>`<button type="button" data-cap-board-action="${type}"${type==='read'?' class="practice-primary"':''}>
          ${t(switches[type])}</button>`).join('')}
      </div><output data-cap-board-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const numeric=[...host.querySelectorAll('[data-cap-board-field]')];
    const wiring=[...host.querySelectorAll('[data-cap-board-wire]')];
    function paint(s){
      for(const [i,part] of ['first','second'].entries()){
        q(`[data-cap-board-fit=${part}]`).setAttribute('aria-pressed',String(s[part]));
        q(`[data-cap-body=${part}]`).style.opacity=s[part]?'1':'.26';
        for(const [j,lead] of leads.slice(i*2,i*2+2).entries()){
          const port=s.wiring[lead], x=128+i*121+j*21;
          const end=port==='P'?83:port==='M'?200:317;
          q(`[data-cap-wire=${lead}]`).setAttribute('d',port==='out'?'':`M${x} 81 Q${x} 126 ${end} 150`);
        }
      }
      for(const field of numeric){
        const key=field.dataset.capBoardField;
        field.disabled=sharing?s.phase!=='off':engaged(s)&&key!=='voltage';
        if(field.ownerDocument.activeElement!==field)field.value=s[key]/def.fields[key].scale;
      }
      for(const select of wiring){
        const key=select.dataset.capBoardWire;
        select.value=s.wiring[key];
        select.disabled=engaged(s)||s.phase==='charged';
      }
      const row=measure(s);
      q('[data-cap-board-status]').textContent=row?fmt.format(row[result.key])+' '+result.unit:
        t(text[s.phase==='charged'?'charged':sharing?'join':fault(s)??'measure']);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.capBoardFit)dispatch({type:'fit',part:button.dataset.capBoardFit});
      if(button?.dataset.capBoardAction)dispatch({type:button.dataset.capBoardAction});
    },opts);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.capBoardField;
      if(key){
        const f=def.fields[key];
        dispatch({type:'field',key,value:Math.round(field.valueAsNumber*f.scale)});
        field.value=getState()[key]/f.scale;
      }else if(field.dataset.capBoardWire){
        const lead=field.dataset.capBoardWire;
        dispatch({type:'wire',lead,port:field.value});
        field.value=getState().wiring[lead];
      }
    },opts);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:def.name,task:def.task,columns:def.columns,initial,validate,apply,measure,observe,mount,
    prompt:sharing?['Lắp hai tụ, nạp riêng rồi ngắt cả hai nguồn trước khi ghép dây. Đóng công tắc cân bằng và đọc số.',
      'Fit both capacitors, charge separately, and isolate before joining the leads. Close the balancing switch and read the result.']:
      ['Lắp hai tụ, kéo đầu dây lên các nút rồi đóng nguồn và đọc bộ đo.',
      'Fit both capacitors, connect the leads to their terminals, and switch on before reading.'],
    limitations:sharing?['Bỏ qua rò. Dây nối có điện trở nhỏ. Đọc sau cân bằng; năng lượng giảm chuyển thành nhiệt và bức xạ.',
      'No leakage. The leads have small resistance. Read at equilibrium; energy lost from the field becomes heat and radiation.']:
      ['Tụ và dây lí tưởng. Chỉ đọc ở trạng thái đã nạp ổn định. Điện dung tương đương lấy từ thiết lập bộ đo.',
      'Ideal capacitors and leads. Read after charging settles. Equivalent capacitance comes from the instrument model.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>row[key]===expected[key]));
    },
  };
}

export const capacitor_seriesPractice=buildCapacitorBoard('capacitor_series');
export const capacitor_parallelPractice=buildCapacitorBoard('capacitor_parallel');
export const charge_sharingPractice=buildCapacitorBoard('charge_sharing');
