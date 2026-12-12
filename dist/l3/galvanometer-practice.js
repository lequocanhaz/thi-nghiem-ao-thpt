const posts = ['P', 'N', 'G+', 'G−', 'RA', 'RB'];
const stateKeys = ['target', 'coilMa', 'coilOhm', 'resistorOhm', 'level', 'powered', 'verified', 'wires'];
const colors = ['#005cc8', '#a22b66', '#097260', '#894800', '#623bab', '#9c2d32'];
const settings = {
  coilOhm:{min:5,max:1000,step:1,label:['Điện trở cuộn Rg (Ω)','Coil resistance Rg (Ω)']},
  resistorOhm:{min:0,max:3e6,step:'any',label:['Hộp điện trở R (Ω)','Resistance box R (Ω)']}
};
const modes = {
  voltmeter: {
    id:'voltmeter_design', unit:'V', target:{min:.1,max:150,step:.05},
    coilMa:{min:.05,max:10,step:.01}, defaults:{target:10,resistorOhm:1000},
    name:['Tạo vôn kế từ điện kế','Making a voltmeter from a galvanometer'],
    prompt:['Mắc hộp điện trở nối tiếp với điện kế, cấp điện áp chuẩn rồi chỉnh điện trở để kim đúng vạch toàn thang.',
      'Wire a resistor in series with the galvanometer, apply a reference voltage, then select the resistance that gives full-scale deflection.'],
    task:['Giữ nguyên điện kế, hiệu chuẩn hai thang điện áp rồi so sánh điện trở phụ và điện trở vào.',
      'Use the same galvanometer to calibrate two voltage ranges, then compare the series resistor and input resistance.']
  },
  ammeter: {
    id:'ammeter_shunt', unit:'A', target:{min:.01,max:10,step:.001},
    coilMa:{min:.5,max:2,step:.1}, defaults:{target:.5,resistorOhm:1},
    name:['Mở rộng thang ampe kế bằng shunt','Extending an ammeter with a shunt'],
    prompt:['Mắc điện trở shunt song song với điện kế rồi cấp dòng chuẩn. Chỉnh shunt để kim đúng vạch toàn thang tại dòng mục tiêu.',
      'Wire a shunt in parallel with the galvanometer and apply a reference current. Select the shunt that gives full-scale deflection at the target current.'],
    task:['Giữ nguyên điện kế, hiệu chuẩn hai thang dòng điện. So sánh dòng qua cuộn dây và qua shunt.',
      'Calibrate two current ranges with the same galvanometer. Compare the coil and shunt currents.']
  }
};
const messages = {
  invalid:['Thao tác chưa hợp lệ.','This operation is unavailable.'],
  duplicate:['Hai cọc này đã có dây nối.','These posts already share a lead.'],
  samePost:['Chọn một cọc khác cho đầu dây thứ hai.','Choose a different post for the second lead.'],
  live:['Ngắt nguồn trước khi đổi dây hoặc điện trở.','Switch off before changing leads or resistance.'],
  short:['Nguồn đang bị nối tắt. Hãy tháo dây nối tắt.','The reference source is shorted. Remove the shorting lead.'],
  bypass:['Một linh kiện đang bị nối tắt. Hãy kiểm tra hai cọc của linh kiện.','A component is bypassed. Check its two posts.'],
  open:['Mạch chưa kín qua cả hai linh kiện.','The circuit is open or omits a component.'],
  polarity:['Đảo hai dây tại điện kế để cọc dương nhận dòng đi vào.','Swap the galvanometer leads so current enters its positive post.'],
  series:['Mạch đang song song. Hãy mắc điện trở nối tiếp với điện kế.','Wire the resistor in series with the galvanometer.'],
  parallel:['Mạch đang nối tiếp. Hãy mắc điện trở song song với điện kế.','Wire the resistor in parallel with the galvanometer.'],
  impossibleVoltage:['Điện áp mục tiêu thấp hơn điện áp toàn thang của điện kế. Tăng thang đo hoặc đổi điện kế.',
    'The target voltage is below the galvanometer full-scale voltage. Raise the range or change the galvanometer.'],
  impossibleCurrent:['Dòng mục tiêu phải lớn hơn dòng toàn thang qua cuộn điện kế.',
    'The target current must exceed the full-scale coil current.'],
  zeroShunt:['Shunt 0 Ω sẽ nối tắt cuộn điện kế. Hãy chọn điện trở dương.',
    'A 0 Ω shunt shorts the coil. Select a positive resistance.'],
  ready:['Mạch đã đúng. Đóng công tắc rồi tăng mức chuẩn từ từ.','The circuit is ready. Switch on and raise the reference level gradually.'],
  sourceOff:['Đóng công tắc trước khi hiệu chuẩn.','Switch on before calibrating.'],
  partial:['Đưa mức chuẩn đến 100% thang mục tiêu.','Set the reference to 100% of the target range.'],
  overload:['Kim vượt thang. Ngắt nguồn rồi chỉnh hộp điện trở.','The coil is over range. Switch off and adjust the resistance box.'],
  under:['Kim chưa chạm vạch toàn thang. Ngắt nguồn rồi chỉnh hộp điện trở.','The needle falls short of full scale. Switch off and adjust the resistance box.'],
  confirm:['Kim ở vạch toàn thang. Xác nhận để ghi số đo.','The needle is at full scale. Confirm the calibration to record the reading.'],
  verified:['Hiệu chuẩn đạt. Ghi số đo vào sổ tay.','Calibration passed. Record the result in the notebook.']
};
const terminalWords = {
  P:['Nguồn +','Source +'], N:['Nguồn −','Source −'], 'G+':['Điện kế +','Galvanometer +'],
  'G−':['Điện kế −','Galvanometer −'], RA:['Điện trở A','Resistor A'], RB:['Điện trở B','Resistor B']
};
const isRecord = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const between = (value,min,max) => Number.isFinite(value) && value >= min && value <= max;
const compare = (a,b) => posts.indexOf(a) - posts.indexOf(b);
const wireKey = ([a,b]) => a + ':' + b;
const rounded = (value,digits) => Number(value.toFixed(digits));

function initial(mode) {
  return {target:mode.defaults.target,coilMa:1,coilOhm:100,resistorOhm:mode.defaults.resistorOhm,
    level:0,powered:false,verified:false,wires:[]};
}

function circuitDiagnosis(wires,mode) {
  const nodes = new Map(posts.map(post=>[post,post]));
  for (const [a,b] of wires) {
    const origin = nodes.get(a), destination = nodes.get(b);
    for (const [post,node] of nodes) if (node === destination) nodes.set(post,origin);
  }
  const [p,n,gp,gn,a,b] = posts.map(post=>nodes.get(post));
  if (p === n) return 'short';
  if (gp === gn || a === b) return 'bypass';
  const spans = (first,second) => (first===p && second===n) || (first===n && second===p);
  const parallel = spans(gp,gn) && spans(a,b);
  const junction = [gp,gn].find(node=>node!==p && node!==n && (node===a || node===b));
  const series = junction !== undefined && spans(gp===junction?gn:gp,a===junction?b:a);
  if (mode === modes.voltmeter && parallel) return 'series';
  if (mode === modes.ammeter && series) return 'parallel';
  if (mode === modes.voltmeter ? !series : !parallel) return 'open';
  if (gp===n || gn===p) return 'polarity';
  return null;
}

function connectionIssue(state,mode) {
  const fullCurrent = state.coilMa/1000;
  if (mode === modes.voltmeter && state.target + 1e-12 < fullCurrent*state.coilOhm) return 'impossibleVoltage';
  if (mode === modes.ammeter && state.target <= fullCurrent) return 'impossibleCurrent';
  if (mode === modes.ammeter && state.resistorOhm === 0) return 'zeroShunt';
  return circuitDiagnosis(state.wires,mode);
}

function actualReading(state,mode) {
  const stimulus = state.target*state.level/100;
  if (mode === modes.voltmeter) {
    const inputOhm = state.coilOhm + state.resistorOhm;
    return {stimulus, inputOhm, coilA:stimulus/inputOhm};
  }
  const coilA = stimulus*state.resistorOhm/(state.resistorOhm+state.coilOhm);
  return {stimulus, coilA, shuntA:stimulus-coilA, burdenV:coilA*state.coilOhm};
}

function calibrationIssue(state,measured) {
  if (!state.powered) return 'sourceOff';
  const fraction = measured.coilA*1000/state.coilMa;
  if (fraction > 1.005) return 'overload';
  if (state.level !== 100) return 'partial';
  return fraction < .995 ? 'under' : null;
}

function numericSetting(mode,key,value) {
  const range = key==='target' ? mode.target : key==='coilMa' ? mode.coilMa : settings[key];
  return range && between(value,range.min,range.max);
}

function validate(state,mode) {
  if (!isRecord(state) || Object.keys(state).length!==stateKeys.length || !stateKeys.every(key=>Object.hasOwn(state,key)) ||
      !['target','coilMa','coilOhm','resistorOhm'].every(key=>numericSetting(mode,key,state[key])) ||
      !Number.isInteger(state.level) || !between(state.level,0,100) ||
      typeof state.powered!=='boolean' || typeof state.verified!=='boolean' ||
      !Array.isArray(state.wires) || state.wires.length>15 ||
      !Array.from(state.wires).every(wire=>Array.isArray(wire) && wire.length===2 &&
        posts.includes(wire[0]) && posts.includes(wire[1]) && compare(wire[0],wire[1])<0) ||
      new Set(state.wires.map(wireKey)).size!==state.wires.length) return false;
  return (!state.powered || connectionIssue(state,mode)===null) &&
    (!state.verified || calibrationIssue(state,actualReading(state,mode))===null);
}

function proceed(state,action,mode) {
  const reject = key=>({message:messages[key]});
  if (!validate(state,mode) || !isRecord(action)) return reject('invalid');
  const change = update=>({state:{...state,...update,verified:false}});
  if (action.type==='power') {
    if (state.powered) return change({powered:false,level:0});
    const issue = connectionIssue(state,mode);
    return issue ? reject(issue) : change({powered:true,level:0});
  }
  if (action.type==='level' && Number.isInteger(action.value) && between(action.value,0,100)) {
    return state.powered ? change({level:action.value}) : reject('sourceOff');
  }
  if (action.type==='verify') {
    const issue=calibrationIssue(state,actualReading(state,mode));
    return issue ? reject(issue) : {state:{...state,verified:true},message:messages.verified};
  }
  if (state.powered) return reject('live');
  if (action.type==='setting' && ['target','coilMa','coilOhm','resistorOhm'].includes(action.key) &&
      numericSetting(mode,action.key,action.value)) return change({[action.key]:action.value});
  if (!['wire','remove'].includes(action.type) || !posts.includes(action.from) || !posts.includes(action.to)) return reject('invalid');
  if (action.from===action.to) return reject('samePost');
  const lead=[action.from,action.to].sort(compare);
  const key=wireKey(lead);
  const exists=state.wires.some(wire=>wireKey(wire)===key);
  if (action.type==='wire') return exists ? reject('duplicate') : change({wires:[...state.wires,lead]});
  return exists ? change({wires:state.wires.filter(wire=>wireKey(wire)!==key)}) : reject('invalid');
}

function reading(state,mode) {
  if (!validate(state,mode) || !state.verified) return null;
  const measured=actualReading(state,mode);
  const controls={resistorOhm:state.resistorOhm,coilOhm:state.coilOhm,coilFullMa:state.coilMa};
  if (mode===modes.voltmeter) return {rangeV:state.target,...controls,inputOhm:measured.inputOhm,
    appliedV:measured.stimulus,coilMa:rounded(measured.coilA*1000,6),powerMw:rounded(measured.stimulus*measured.coilA*1000,6)};
  return {rangeA:state.target,...controls,appliedA:measured.stimulus,coilMa:rounded(measured.coilA*1000,6),
    shuntA:rounded(measured.shuntA,8),burdenV:rounded(measured.burdenV,8),shuntPowerW:rounded(measured.burdenV*measured.shuntA,8)};
}

function mount(host,{getState,dispatch,t},mode) {
  const document=host.ownerDocument;
  const view=document.defaultView;
  const abort=new view.AbortController();
  const options={signal:abort.signal};
  const find=selector=>host.querySelector(selector);
  const text=(vi,en)=>t([vi,en]);
  const format=new Intl.NumberFormat(text('vi-VN','en-US'),{maximumFractionDigits:8});
  const post=(key,short)=>'<button type="button" data-galv-post="'+key+'" aria-label="'+t(terminalWords[key])+
    '" aria-pressed="false">'+short+'</button>';
  const field=(key,label,range)=>'<label class="galv-setting">'+t(label)+'<input type="number" data-galv-setting="'+key+
    '" min="'+range.min+'" max="'+range.max+'" step="'+range.step+'" inputmode="decimal"></label>';
  const control=(key,copy)=>'<button type="button" data-galv-action="'+key+'">'+t(copy)+'</button>';
  const target=mode===modes.voltmeter?['Thang điện áp (V)','Voltage range (V)']:['Thang dòng điện (A)','Current range (A)'];
  host.innerHTML='<div class="galv-bench"><p class="galv-help">'+text('Kéo dây giữa hai cọc hoặc chọn lần lượt hai cọc. Dùng Esc để hủy đầu dây đang chọn.',
    'Drag a lead between posts or select two posts in sequence. Press Esc to cancel the selected end.')+
    '</p><div class="galv-board"><section class="galv-device"><h3>'+text('Nguồn chuẩn','Reference source')+'</h3>'+
    field('target',target,mode.target)+
    control('power',['Đóng công tắc','Switch on'])+
    '<div class="galv-posts">'+post('P','+')+post('N','−')+'</div></section>'+
    '<section class="galv-device"><h3>'+text('Điện kế','Galvanometer')+'</h3>'+
    '<div class="galv-dial" aria-hidden="true"><span>0</span><i></i><span>100%</span></div>'+
    '<output data-galv-needle class="galv-needle-readout" aria-label="'+text('Số chỉ điện kế','Galvanometer reading')+'"></output>'+
    field('coilMa',['Dòng toàn thang cuộn Ig (mA)','Full-scale coil current Ig (mA)'],mode.coilMa)+
    field('coilOhm',settings.coilOhm.label,settings.coilOhm)+
    '<div class="galv-posts">'+post('G+','+')+post('G−','−')+'</div></section>'+
    '<section class="galv-device"><h3>'+text('Hộp điện trở','Resistance box')+'</h3><span class="galv-resistor" aria-hidden="true"></span>'+
    field('resistorOhm',settings.resistorOhm.label,settings.resistorOhm)+
    '<div class="galv-posts">'+post('RA','A')+post('RB','B')+'</div></section>'+
    '<svg class="galv-wires" aria-hidden="true" focusable="false"></svg></div>'+
    '<p data-galv-selection role="status"></p><ul class="galv-leads" aria-label="'+text('Dây đang nối','Attached leads')+'"></ul>'+
    '<div class="galv-reference"><label>'+text('Mức nguồn chuẩn (%)','Reference source level (%)')+
    '<input data-galv-level type="range" min="0" max="100" step="5"></label>'+
    '<output data-galv-reference></output>'+
    control('verify',['Xác nhận toàn thang','Confirm full scale'])+'</div>'+
    '<p data-galv-feedback role="status"></p></div>';

  const board=find('.galv-board'), wires=find('.galv-wires'), list=find('.galv-leads');
  const selection=find('[data-galv-selection]'), power=find('[data-galv-action="power"]');
  const reference=find('[data-galv-reference]'), needle=find('[data-galv-needle]');
  const feedback=find('[data-galv-feedback]'), level=find('[data-galv-level]');
  const buttons=new Map([...host.querySelectorAll('[data-galv-post]')].map(button=>[button.dataset.galvPost,button]));
  const inputs=[...host.querySelectorAll('[data-galv-setting]')];
  let selected=null, drag=null, suppressed=null, lastFeedback='';

  function paintWires() {
    const rect=board.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const point=key=>{
      const bounds=buttons.get(key).getBoundingClientRect();
      return [bounds.left-rect.left+bounds.width/2,bounds.top-rect.top+bounds.height/2];
    };
    const path=(first,second,color,index)=>{
      const [a,b]=first,[c,d]=second;
      const slack=18+index%4*7;
      const node=document.createElementNS('http://www.w3.org/2000/svg','path');
      node.setAttribute('d','M '+a+' '+b+' C '+a+' '+(b+slack)+', '+c+' '+(d+slack)+', '+c+' '+d);
      node.setAttribute('stroke',color);
      return node;
    };
    wires.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
    const traces=getState().wires.map(([from,to],index)=>path(point(from),point(to),colors[index%colors.length],index));
    if (drag?.moved) traces.push(path(point(drag.post),[drag.x-rect.left,drag.y-rect.top],'#314957',0));
    wires.replaceChildren(...traces);
  }
  function select(key) {
    selected=key;
    for (const [postKey,button] of buttons) button.setAttribute('aria-pressed',String(postKey===key));
    selection.textContent=key?t(terminalWords[key])+' · '+text('Chọn cọc còn lại.','Select the second post.'):'';
  }
  function paint(state=getState()) {
    const observed=actualReading(state,mode);
    const ratio=state.powered?observed.coilA*1000/state.coilMa:0;
    const status=state.powered ? (state.verified?'verified':calibrationIssue(state,observed)||'confirm') :
      (connectionIssue(state,mode)||'ready');
    if (status!==lastFeedback) {
      feedback.textContent=t(messages[status]);
      feedback.dataset.condition=status;
      lastFeedback=status;
    }
    board.style.setProperty('--galv-angle',(-62+124*Math.min(1.1,ratio))+'deg');
    board.dataset.overload=String(ratio>1.005);
    needle.value=state.powered?format.format(rounded(ratio*100,2))+' % · '+format.format(rounded(observed.coilA*1000,6))+' mA':'—';
    reference.value=state.powered?format.format(observed.stimulus)+' '+mode.unit:'—';
    power.textContent=state.powered?text('Ngắt nguồn','Switch off'):text('Đóng công tắc','Switch on');
    power.setAttribute('aria-pressed',String(state.powered));
    level.disabled=!state.powered;
    level.value=state.level;
    for (const node of inputs) {
      node.value=state[node.dataset.galvSetting];
      node.disabled=state.powered;
    }
    const existing=new Map([...list.children].map(item=>[item.dataset.wire,item]));
    for (const [from,to] of state.wires) {
      const key=wireKey([from,to]);
      let item=existing.get(key);
      if (!item) {
        item=document.createElement('li');
        item.dataset.wire=key;
        const button=document.createElement('button');
        button.type='button';
        button.dataset.galvRemove=key;
        button.textContent=t(terminalWords[from])+' ↔ '+t(terminalWords[to])+' ×';
        button.setAttribute('aria-label',text('Tháo dây','Remove lead')+' '+button.textContent.slice(0,-2));
        item.append(button);
        list.append(item);
      }
      item.firstElementChild.disabled=state.powered;
      existing.delete(key);
    }
    for (const item of existing.values()) item.remove();
    paintWires();
  }

  function connect(from,to) {
    select(null);
    dispatch({type:'wire',from,to});
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const key=button.dataset.galvPost;
    if (key) {
      if (event.detail && suppressed===key) {
        suppressed=null;
        return;
      }
      if (selected===key) select(null);
      else if (selected) connect(selected,key);
      else select(key);
    } else if (button.dataset.galvRemove) {
      const [from,to]=button.dataset.galvRemove.split(':');
      dispatch({type:'remove',from,to});
    } else if (button.dataset.galvAction) {
      select(null);
      dispatch({type:button.dataset.galvAction});
    }
  },options);
  host.addEventListener('change',event=>{
    const key=event.target.dataset.galvSetting;
    if (key) {
      const value=event.target.valueAsNumber;
      if (!dispatch({type:'setting',key,value:Number.isFinite(value)?value:null})) paint();
    } else if (event.target===level) dispatch({type:'level',value:Number(level.value)});
  },options);
  host.addEventListener('keydown',event=>{
    if (event.key==='Escape') select(null);
  },options);
  board.addEventListener('pointerdown',event=>{
    const button=event.target.closest('[data-galv-post]');
    if (!button || event.button!==0 || drag) return;
    suppressed=null;
    drag={button,post:button.dataset.galvPost,id:event.pointerId,startX:event.clientX,startY:event.clientY,moved:false};
    button.setPointerCapture(event.pointerId);
  },options);
  board.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    if (!drag.moved && Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<7) return;
    drag.moved=true;
    drag.x=event.clientX;
    drag.y=event.clientY;
    paintWires();
  },options);
  function end(event,commit) {
    if (event.pointerId!==drag?.id) return;
    const {post,moved}=drag;
    drag=null;
    if (moved) {
      suppressed=post;
      const to=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-galv-post]')?.dataset.galvPost;
      if (commit && to && to!==post) connect(post,to);
      else select(null);
    }
    paintWires();
  }
  board.addEventListener('pointerup',event=>end(event,true),options);
  board.addEventListener('pointercancel',event=>end(event,false),options);
  board.addEventListener('lostpointercapture',event=>end(event,false),options);
  const resize=new view.ResizeObserver(paintWires);
  resize.observe(board);
  paint();
  return {paint,destroy() {resize.disconnect();abort.abort();}};
}

const column=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const shared=[
  column('resistorOhm','Điện trở phụ','Added resistance','Ω'),column('coilOhm','Điện trở cuộn','Coil resistance','Ω'),
  column('coilFullMa','Dòng toàn thang cuộn','Full-scale coil current','mA')
];
function practice(mode,columns) {
  return {
    id:mode.id,name:mode.name,prompt:mode.prompt,task:mode.task,
    limitations:['Nguồn chuẩn lí tưởng, điện kế tuyến tính. Chấp nhận kim lệch tối đa 0,5% vạch toàn thang. Nguồn ngắt trước khi đổi dây.',
      'Ideal reference source and linear galvanometer. Full-scale tolerance is ±0.5%. Switch off before changing the wiring.'],
    columns,initial:()=>initial(mode),validate:state=>validate(state,mode),apply:(state,action)=>proceed(state,action,mode),
    measure:state=>reading(state,mode),observe:state=>actualReading(state,mode),mount:(host,controls)=>mount(host,controls,mode),
    validateReading(state,row) {
      const expected=reading(state,mode);
      return Boolean(expected && isRecord(row) && Object.keys(row).length===columns.length &&
        columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
    }
  };
}
export const voltmeter_designPractice=practice(modes.voltmeter,[
  column('rangeV','Thang điện áp','Voltage range','V'),...shared,column('inputOhm','Điện trở vào','Input resistance','Ω'),
  column('appliedV','Điện áp chuẩn','Reference voltage','V'),column('coilMa','Dòng qua cuộn','Coil current','mA'),
  column('powerMw','Công suất tiêu thụ','Instrument power','mW')
]);
export const ammeter_shuntPractice=practice(modes.ammeter,[
  column('rangeA','Thang dòng','Current range','A'),...shared,column('appliedA','Dòng điện chuẩn','Reference current','A'),
  column('coilMa','Dòng qua cuộn','Coil current','mA'),column('shuntA','Dòng qua shunt','Shunt current','A'),
  column('burdenV','Điện áp rơi','Burden voltage','V'),column('shuntPowerW','Công suất shunt','Shunt power','W')
]);
