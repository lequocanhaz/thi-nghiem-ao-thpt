import {evaluateDiscovery} from '../discovery-models.js?v=17';

const resistors=['r1','r2','r3','r4'];
const nodes=['P','A','B','N'];
const probes=['red','black'];
const settings=['sourceV','meterOhm',...resistors];
const stateKeys=['slots','red','black','powered','sampled',...settings];
const nodeLabels={P:['Cực nguồn +','Positive supply'],A:['Nút A','Node A'],B:['Nút B','Node B'],N:['Cực nguồn −','Negative supply']};
const probesLabels={red:['Que đỏ (+)','Red probe (+)'],black:['Que đen (−)','Black probe (−)']};
const modes={
  ideal:{id:'bridge',finite:false,defaultValues:{sourceV:6,meterOhm:null,r1:20,r2:40,r3:30,r4:45},
    name:['Cầu Wheatstone','Wheatstone bridge'],
    prompt:['Lắp bốn điện trở vào cầu. Đặt que đỏ ở A, que đen ở B rồi chỉnh R₄ tới khi UAB bằng 0.',
      'Fit all four resistors, place the red probe at A and the black probe at B, then adjust R₄ until UAB is zero.'],
    task:['Ghi số đo khi cầu lệch về hai phía và khi cân bằng. Đổi R₃ rồi kiểm tra lại tỉ số R₁/R₂ và R₃/R₄.',
      'Record the readings on either side of balance and at balance. Change R₃ and compare the two resistance ratios again.'],
    limit:['Nguồn lí tưởng, vôn kế có điện trở vô hạn. Vôn kế đọc đến 0,001 V; vạch 0 thể hiện giới hạn độ chia.',
      'Ideal source and infinite voltmeter resistance. The display resolves 0.001 V; zero is limited by this resolution.']},
  finite:{id:'unbalanced_bridge',finite:true,defaultValues:{sourceV:12,meterOhm:100,r1:30,r2:40,r3:50,r4:60},
    name:['Cầu điện lệch cân bằng có điện kế','Unbalanced bridge with a finite galvanometer'],
    prompt:['Lắp cầu điện rồi gắn điện kế giữa A và B. Đổi điện trở của điện kế để khảo sát dòng qua nhánh giữa.',
      'Assemble the bridge and connect the galvanometer between A and B. Change its resistance to investigate current in the center branch.'],
    task:['Giữ cầu lệch rồi đo dòng với hai điện trở điện kế. Sau đó chỉnh R₄ để tìm điểm đổi chiều dòng.',
      'With the bridge unbalanced, measure the current for two galvanometer resistances. Then adjust R₄ to find the current reversal.'],
    limit:['Nguồn cố định 12 V. Điện kế có điện trở hữu hạn, đọc tới 0,001 mA. Chiều dương từ A sang B.',
      'The source is fixed at 12 V. The finite galvanometer resolves 0.001 mA. Positive current flows from A to B.']}
};
const words={
  invalid:['Thao tác không hợp lệ.','This operation is unavailable.'],
  open:['Lắp đủ bốn điện trở trước khi đóng nguồn.','Fit all four resistors before switching on.'],
  live:['Ngắt nguồn trước khi tháo hoặc lắp điện trở.','Switch off before inserting or removing a resistor.'],
  off:['Đóng nguồn trước khi đọc số đo.','Switch on before taking a reading.'],
  missing:['Đặt cả hai que đo lên cầu.','Connect both probes to the bridge.'],
  same:['Hai que đang ở cùng một nút. Chuyển một que sang nút giữa còn lại.','Both probes are on one node. Move one to the other midpoint.'],
  reversed:['Hai que đang đảo chiều. Đặt que đỏ ở A và que đen ở B.','The probes are reversed. Connect red to A and black to B.'],
  incorrect:['Đo giữa hai nút A và B. Que đỏ vào A, que đen vào B.','Measure between the two midpoints. Connect red to A and black to B.'],
  vacant:['Lắp điện trở vào vị trí trước khi chỉnh giá trị.','Fit this resistor before adjusting its value.'],
  ready:['Dụng cụ đã đúng vị trí. Đọc đồng hồ để ghi số đo.','The probes are ready. Read the meter to record the observation.'],
  balance:['Đồng hồ chỉ 0 trong độ chia. Hãy ghi số đo tại điểm cân bằng.','The meter shows zero at its resolution. Record the balance reading.'],
  read:['Đã đọc đồng hồ. Có thể ghi số đo.','Meter read. You can record the observation.']
};
const isRecord=value=>value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const number=(value,min,max,step=1)=>Number.isFinite(value)&&value>=min&&value<=max&&
  Math.abs(value/step-Math.round(value/step))<1e-8;
const round=(value,digits)=>Number(value.toFixed(digits))||0;

function initial(mode) {
  return {...mode.defaultValues,slots:[false,false,false,false],red:null,black:null,powered:false,sampled:false};
}

function setupIssue(state) {
  if (!state.powered) return 'off';
  if (!state.red || !state.black) return 'missing';
  if (state.red===state.black) return 'same';
  if (state.red==='B' && state.black==='A') return 'reversed';
  return state.red==='A' && state.black==='B' ? null : 'incorrect';
}

function inputValid(key,value,mode) {
  if (resistors.includes(key)) return number(value,mode.finite?1:.5,500,.5);
  if (key==='sourceV') return mode.finite?value===12:number(value,.1,60,.05);
  return key==='meterOhm' && (mode.finite?number(value,1,2500):value===null);
}

function validate(state,mode) {
  return isRecord(state) && Object.keys(state).length===stateKeys.length && stateKeys.every(key=>Object.hasOwn(state,key)) &&
    settings.every(key=>inputValid(key,state[key],mode)) && Array.isArray(state.slots) && state.slots.length===4 &&
    Array.from(state.slots).every(value=>typeof value==='boolean') &&
    probes.every(probe=>state[probe]===null||nodes.includes(state[probe])) &&
    typeof state.powered==='boolean' && typeof state.sampled==='boolean' &&
    (!state.powered || state.slots.every(Boolean)) &&
    (!state.sampled || setupIssue(state)===null);
}

function observe(state,mode) {
  const {r1,r2,r3,r4,sourceV,meterOhm}=state;
  const {va:openA,vb:openB,difference:openDifference}=evaluateDiscovery('bridge',{r1,r2,r3,r4,u:sourceV});
  if (!mode.finite) return {aV:openA,bV:openB,differenceV:openDifference};
  // From the meter terminals, the two open-circuit divider voltages form a Thévenin source.
  const left=r1*r2/(r1+r2),right=r3*r4/(r3+r4);
  const meterA=openDifference/(left+right+meterOhm);
  return {aV:openA-meterA*left,bV:openB+meterA*right,meterMa:meterA*1000,openDifferenceV:openDifference};
}

function apply(state,action,mode) {
  const reject=key=>({message:words[key]});
  if (!validate(state,mode)||!isRecord(action)) return reject('invalid');
  const change=patch=>({state:{...state,...patch,sampled:false}});
  switch(action.type) {
    case 'fit': {
      const index=resistors.indexOf(action.key);
      if (index<0) return reject('invalid');
      if (state.powered) return reject('live');
      const slots=state.slots.slice();
      slots[index]=!slots[index];
      return change({slots});
    }
    case 'power':
      if (!state.powered&&!state.slots.every(Boolean)) return reject('open');
      return change({powered:!state.powered});
    case 'place':
      if (!probes.includes(action.probe) || !(action.node===null || nodes.includes(action.node))) return reject('invalid');
      return action.node===state[action.probe] ? {state} : change({[action.probe]:action.node});
    case 'setting':
      if (!settings.includes(action.key)||!inputValid(action.key,action.value,mode)) return reject('invalid');
      if (resistors.includes(action.key)&&!state.slots[resistors.indexOf(action.key)]) return reject('vacant');
      return state[action.key]===action.value ? {state} : change({[action.key]:action.value});
    case 'read': {
      const issue=setupIssue(state);
      return issue ? reject(issue) : {state:{...state,sampled:true},message:words.read};
    }
    default:
      return reject('invalid');
  }
}

function measure(state,mode) {
  if (!validate(state,mode)||!state.sampled) return null;
  const observed=observe(state,mode);
  const {sourceV,r1,r2,r3,r4,meterOhm}=state;
  const setup={sourceV,r1,r2,r3,r4,aV:round(observed.aV,3),bV:round(observed.bV,3)};
  return mode.finite ? {...setup,meterOhm,meterMa:round(observed.meterMa,3),openDifferenceV:round(observed.openDifferenceV,3)} :
    {...setup,differenceV:round(observed.differenceV,3)};
}

function mount(host,{getState,dispatch,t},mode) {
  const document=host.ownerDocument,view=document.defaultView;
  const controller=new view.AbortController();
  const options={signal:controller.signal};
  const text=(vi,en)=>t([vi,en]);
  const formatter=new Intl.NumberFormat(text('vi-VN','en-US'),{minimumFractionDigits:3,maximumFractionDigits:3});
  const field=(key,label,min,max,step)=>'<label>'+label+'<input type="number" data-bridge-setting="'+key+'" inputmode="decimal" min="'+min+
    '" max="'+max+'" step="'+step+'"></label>';
  const arm=(index,sub)=>{
    const key=resistors[index];
    return '<section class="bridge-arm"><button type="button" data-bridge-fit="'+key+'" aria-pressed="false">R'+sub+'</button>'+
      field(key,'R'+sub+' (Ω)',mode.finite?1:.5,500,.5)+'</section>';
  };
  const node=key=>'<button type="button" data-bridge-node="'+key+'" aria-label="'+t(nodeLabels[key])+
    '">'+({P:'+',N:'−',A:'A',B:'B'}[key])+'</button>';
  const probe=key=>'<button type="button" data-bridge-probe="'+key+'" aria-pressed="false">'+t(probesLabels[key])+'</button>';
  host.innerHTML='<div class="bridge-bench"><p>'+text('Nhấp vào bốn ổ điện trở để lắp. Kéo que đo vào nút hoặc chọn lần lượt que và nút.',
    'Select all four resistor sockets to fit the resistors. Drag a probe to a post or select the probe and then the post.')+
    '</p><div class="bridge-board"><div class="bridge-supply">'+
    (mode.finite?'<span>12 V</span>':field('sourceV',text('Nguồn (V)','Source (V)'),.1,60,.05))+
    '<button type="button" data-bridge-action="power" aria-pressed="false"></button></div>'+
    '<div class="bridge-rail bridge-rail-plus">'+node('P')+'</div>'+arm(0,'₁')+arm(2,'₃')+
    '<div class="bridge-midpoint">'+node('A')+'</div><div class="bridge-midpoint">'+node('B')+'</div>'+
    arm(1,'₂')+arm(3,'₄')+'<div class="bridge-rail bridge-rail-minus">'+node('N')+'</div>'+
    '<div class="bridge-meter"><strong>'+text(mode.finite?'Điện kế':'Vôn kế',mode.finite?'Galvanometer':'Voltmeter')+
    '</strong><output data-bridge-screen></output>'+
    (mode.finite?field('meterOhm',text('Điện trở điện kế (Ω)','Galvanometer resistance (Ω)'),1,2500,1):'')+
    '<div class="bridge-probes">'+probe('red')+probe('black')+'</div></div>'+
    '<svg aria-hidden="true" focusable="false" class="bridge-leads"></svg></div>'+
    '<p data-bridge-probe-status role="status"></p><div class="bridge-controls">'+
    '<button type="button" data-bridge-action="clear">'+text('Tháo hai que đo','Disconnect both probes')+'</button>'+
    '<button type="button" data-bridge-action="read">'+text('Đọc đồng hồ','Read the meter')+'</button></div>'+
    '<p data-bridge-feedback role="status"></p></div>';
  const find=selector=>host.querySelector(selector);
  const board=find('.bridge-board'), drawing=find('.bridge-leads'), screen=find('[data-bridge-screen]');
  const button=find('[data-bridge-action=power]'), feedback=find('[data-bridge-feedback]'), probeStatus=find('[data-bridge-probe-status]');
  const probeButtons=new Map(probes.map(key=>[key,find('[data-bridge-probe='+key+']')]));
  const nodeButtons=new Map(nodes.map(key=>[key,find('[data-bridge-node='+key+']')]));
  const fields=[...host.querySelectorAll('[data-bridge-setting]')];
  const slots=[...host.querySelectorAll('[data-bridge-fit]')];
  let selected=null,drag=null,suppressed=null;
  function paintWires() {
    const rect=board.getBoundingClientRect();
    if (!rect.width||!rect.height) return;
    const point=element=>{
      const b=element.getBoundingClientRect();
      return [b.x+b.width/2-rect.x,b.y+b.height/2-rect.y];
    };
    const pathFor=(from,to,color)=>{
      const [x1,y1]=from,[x2,y2]=to,bend=Math.abs(y1-y2)/2;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d','M '+x1+' '+y1+' C '+x1+' '+(y1-bend)+', '+x2+' '+(y2+bend)+', '+x2+' '+y2);
      path.setAttribute('stroke',color);
      return path;
    };
    const state=getState();
    const traces=[];
    for (const [key,color] of [['red','#ba2d3b'],['black','#172a3d']]) {
      if (drag?.moved && drag.key===key) {
        traces.push(pathFor(point(probeButtons.get(key)),[drag.x-rect.x,drag.y-rect.y],color));
      } else if (state[key]) {
        traces.push(pathFor(point(probeButtons.get(key)),point(nodeButtons.get(state[key])),color));
      }
    }
    drawing.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
    drawing.replaceChildren(...traces);
  }
  function paintPlacement(state) {
    for (const [key,control] of probeButtons) {
      control.setAttribute('aria-pressed',String(selected===key));
      control.textContent=t(probesLabels[key])+(state[key]?' · '+t(nodeLabels[state[key]]):'');
    }
    for (const [key,control] of nodeButtons) control.dataset.probe=probes.filter(probe=>state[probe]===key).join(' ');
    probeStatus.textContent=selected?t(probesLabels[selected])+'. '+text('Chọn nút muốn đặt que.','Select the post for this probe.'):'';
  }
  function paint(state=getState()) {
    const issue=setupIssue(state);
    const values=issue?null:observe(state,mode);
    const observed=values?(mode.finite?values.meterMa:values.differenceV):null;
    screen.value=observed===null?'—':formatter.format(round(observed,3))+(mode.finite?' mA':' V');
    screen.dataset.zero=String(observed!==null&&round(observed,3)===0);
    button.textContent=state.powered?text('Ngắt nguồn','Switch off'):text('Đóng nguồn','Switch on');
    button.setAttribute('aria-pressed',String(state.powered));
    for (const slot of slots) {
      const key=slot.dataset.bridgeFit, mounted=state.slots[resistors.indexOf(key)];
      slot.setAttribute('aria-pressed',String(mounted));
      const resistanceLabel=key.toUpperCase();
      slot.setAttribute('aria-label',(mounted?text('Tháo','Remove'):text('Lắp','Fit'))+' '+resistanceLabel);
    }
    for (const field of fields) {
      const key=field.dataset.bridgeSetting;
      field.disabled=resistors.includes(key) && !state.slots[resistors.indexOf(key)];
      field.value=state[key];
    }
    const status=state.sampled?'read':issue==='off'&&!state.slots.every(Boolean)?'open':issue||
      (round(observed,3)===0?'balance':'ready');
    if (feedback.dataset.condition!==status) {
      feedback.dataset.condition=status;
      feedback.textContent=t(words[status]);
    }
    paintPlacement(state);
    paintWires();
  }
  function place(key,node) {
    selected=null;
    dispatch({type:'place',probe:key,node});
    paintPlacement(getState());
    paintWires();
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {bridgeProbe,bridgeNode,bridgeFit,bridgeAction}=button.dataset;
    if (bridgeProbe) {
      if (event.detail&&suppressed===bridgeProbe) {
        suppressed=null;
        return;
      }
      selected=selected===bridgeProbe?null:bridgeProbe;
      paintPlacement(getState());
    } else if (bridgeNode && selected) place(selected,bridgeNode);
    else if (bridgeFit) dispatch({type:'fit',key:bridgeFit});
    else if (bridgeAction==='clear') {
      for (const key of probes) if (getState()[key]!==null) place(key,null);
    } else if (bridgeAction) dispatch({type:bridgeAction});
  },options);
  host.addEventListener('change',event=>{
    const key=event.target.dataset.bridgeSetting;
    const value=event.target.valueAsNumber;
    if (key&&!dispatch({type:'setting',key,value:Number.isFinite(value)?value:null})) paint();
  },options);
  host.addEventListener('keydown',event=>{
    if (event.key==='Escape') {
      selected=null;
      paintPlacement(getState());
    }
  },options);
  board.addEventListener('pointerdown',event=>{
    const button=event.target.closest('[data-bridge-probe]');
    if (!button || event.button!==0 || drag) return;
    suppressed=null;
    drag={key:button.dataset.bridgeProbe,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    button.setPointerCapture(event.pointerId);
  },options);
  board.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    if (!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<7) return;
    drag.moved=true;
    drag.x=event.clientX;
    drag.y=event.clientY;
    paintWires();
  },options);
  function end(event,commit) {
    if (event.pointerId!==drag?.id) return;
    const {key,moved}=drag;
    drag=null;
    if (moved) {
      suppressed=key;
      const node=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-bridge-node]')?.dataset.bridgeNode;
      if (commit&&node) place(key,node);
    }
    paintWires();
  }
  board.addEventListener('pointerup',event=>end(event,true),options);
  board.addEventListener('pointercancel',event=>end(event,false),options);
  board.addEventListener('lostpointercapture',event=>end(event,false),options);
  const resize=view.ResizeObserver?new view.ResizeObserver(paintWires):null;
  if (resize) resize.observe(board);
  else view.addEventListener('resize',paintWires,options);
  paint();
  return {paint,destroy(){resize?.disconnect();controller.abort();}};
}

const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const r4=col('r4','Điện trở R₄','Resistance R₄','Ω');
const source=col('sourceV','Điện áp nguồn','Supply voltage','V');
const detail=[
  col('r1','Điện trở R₁','Resistance R₁','Ω'),col('r2','Điện trở R₂','Resistance R₂','Ω'),
  col('r3','Điện trở R₃','Resistance R₃','Ω'),col('aV','Điện thế A','Potential A','V'),
  col('bV','Điện thế B','Potential B','V')
];
function practice(mode,columns) {
  return {
    id:mode.id,name:mode.name,prompt:mode.prompt,task:mode.task,limitations:mode.limit,columns,
    initial:()=>initial(mode),validate:state=>validate(state,mode),apply:(state,action)=>apply(state,action,mode),
    measure:state=>measure(state,mode),observe:state=>setupIssue(state)?null:observe(state,mode),
    mount:(host,controls)=>mount(host,controls,mode),
    validateReading(state,row) {
      const expected=measure(state,mode);
      return Boolean(expected&&isRecord(row)&&Object.keys(row).length===columns.length&&
        columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
    }
  };
}
export const bridgePractice=practice(modes.ideal,[r4,col('differenceV','Hiệu điện thế A−B','Voltage A−B','V'),source,...detail]);
export const unbalanced_bridgePractice=practice(modes.finite,[
  col('meterOhm','Điện trở điện kế','Galvanometer resistance','Ω'),
  col('meterMa','Dòng điện kế A → B','Galvanometer current A → B','mA'),r4,source,...detail,
  col('openDifferenceV','Hiệu điện thế khi hở nhánh giữa','Open-circuit voltage difference','V')
]);
