import {evaluate} from '../models.js?v=74';

const gravity = 9.81;
const armM = .3;
const toleranceMm = 7;
const parts = {
  pendulum:['Treo cốc hứng','Hang catcher cup'],
  ramp:['Đặt máng bi','Place ball ramp'],
  ball:['Đặt bi xốp','Load foam ball'],
  gate:['Lắp cổng quang','Fit photogate'],
  ruler:['Gắn thước đo','Fit height gauge']
};
const labels = {
  invalid:['Thao tác nằm ngoài giới hạn của bàn đo.','That action is outside the bench limits.'],
  install:['Gắn cốc hứng, máng bi, bi xốp, cổng quang và thước trước khi bắt đầu.','Set up the catcher, ramp, foam ball, photogate and height gauge before starting.'],
  ramp:['Đặt máng trước khi đặt bi hoặc lắp cổng quang.','Fit the ramp before loading the ball or attaching the photogate.'],
  cup:['Treo cốc trước khi gắn thước đo.','Hang the cup before fitting the height gauge.'],
  zero:['Đặt vạch 0 của thước ở đáy quỹ đạo.','Zero the height gauge at the low point of the swing.'],
  ready:['Thả bi để theo dõi va chạm rồi đo độ cao cốc nâng lên.','Release the ball to observe the contact and measure the rise of the cup.'],
  running:['Đang theo dõi bi và cốc con lắc.','Tracking the ball and pendulum cup.'],
  missed:['Bi không lọt vào cốc. Dịch đầu máng về ngang miệng cốc rồi thả lại.','The ball missed the cup. Align the ramp exit with the cup opening and try again.'],
  sampled:['Đã chốt tốc độ qua cổng quang và độ cao cực đại.','The incoming speed and peak height are latched.']
};
const fields = {
  ballG:{min:10,max:150,step:1,initial:50,label:['Khối lượng bi','Ball mass'],unit:'g'},
  cupG:{min:100,max:500,step:1,initial:200,label:['Khối lượng cốc','Cup mass'],unit:'g'},
  dropCm:{min:3,max:24,step:1,initial:12,label:['Độ cao đầu máng','Ramp height'],unit:'cm'},
  offsetMm:{min:-40,max:40,step:1,initial:25,label:['Độ lệch đầu máng','Ramp exit offset'],unit:'mm'}
};
const columns = [
  {key:'incomingMs',label:['Tốc độ bi lúc tới','Incoming ball speed'],unit:'m/s'},
  {key:'riseMm',label:['Độ cao nâng cực đại','Peak rise'],unit:'mm'},
  {key:'commonMs',label:['Tốc độ chung ngay sau','Shared speed just after contact'],unit:'m/s'},
  {key:'beforeMomentum',label:['Động lượng trước','Momentum before contact'],unit:'kg·m/s'},
  {key:'afterMomentum',label:['Động lượng sau','Momentum after contact'],unit:'kg·m/s'},
  {key:'lostJ',label:['Động năng giảm khi giữ bi','Kinetic energy lost on capture'],unit:'J'},
  {key:'ballG',label:fields.ballG.label,unit:'g'},
  {key:'cupG',label:fields.cupG.label,unit:'g'},
  {key:'dropCm',label:fields.dropCm.label,unit:'cm'}
];
const phases = ['setup','running','sampled','missed'];
const plain = value => value !== null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const quantize = (value,digits) => Number(value.toFixed(digits)) || 0;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const allowed = (def,value) => Number.isInteger(value) && value>=def.min && value<=def.max;

function initial() {
  return {fitted:Object.fromEntries(Object.keys(parts).map(key=>[key,false])),
    zeroed:false,phase:'setup',...Object.fromEntries(Object.entries(fields).map(([key,field])=>[key,field.initial]))};
}

function ready(state) {
  if (!Object.keys(parts).every(key=>state.fitted[key])) return 'install';
  return state.zeroed?null:'zero';
}

export function catchObservation(state) {
  if (Math.abs(state.offsetMm)>toleranceMm) return null;
  const ballKg=state.ballG/1000, cupKg=state.cupG/1000;
  const incomingMs=Math.sqrt(2*gravity*state.dropCm/100);
  const {common,height,lost}=evaluate('ballistic_pendulum',{bullet:ballKg,speed:incomingMs,mass:cupKg});
  return {incomingMs,common,height,lost,beforeMomentum:ballKg*incomingMs,afterMomentum:(ballKg+cupKg)*common};
}

function validate(state) {
  if (!plain(state)||Object.keys(state).length!==7||!plain(state.fitted)
      || Object.keys(state.fitted).length!==Object.keys(parts).length
      || !Object.keys(parts).every(key=>Object.hasOwn(state.fitted,key)&&typeof state.fitted[key]==='boolean')
      || typeof state.zeroed!=='boolean'||!phases.includes(state.phase)
      || !Object.entries(fields).every(([key,field])=>allowed(field,state[key]))) return false;
  if (state.fitted.ball&&!state.fitted.ramp || state.fitted.gate&&!state.fitted.ramp ||
      state.fitted.ruler&&!state.fitted.pendulum || state.zeroed&&!state.fitted.ruler) return false;
  if (state.phase==='setup') return true;
  if (ready(state)) return false;
  return state.phase==='running' || Boolean(catchObservation(state))===(state.phase==='sampled');
}

function apply(state,action) {
  const reject=key=>({message:labels[key]});
  if (!validate(state)||!plain(action)) return reject('invalid');
  if (state.phase==='running') {
    if (action.type!=='finish') return reject('running');
    const outcome=catchObservation(state)?'sampled':'missed';
    return {state:{...state,phase:outcome},message:labels[outcome]};
  }
  const update=changes=>({state:{...state,phase:'setup',...changes}});
  switch (action.type) {
    case 'fit': {
      const part=action.part;
      if (!Object.hasOwn(parts,part)||state.fitted[part]) break;
      if ((part==='ball'||part==='gate')&&!state.fitted.ramp) return reject('ramp');
      if (part==='ruler'&&!state.fitted.pendulum) return reject('cup');
      return update({fitted:{...state.fitted,[part]:true}});
    }
    case 'setting':
      if (Object.hasOwn(fields,action.key)&&allowed(fields[action.key],action.value)) {
        if ((action.key==='dropCm'||action.key==='offsetMm')&&!state.fitted.ramp) return reject('ramp');
        return update({[action.key]:action.value});
      }
      break;
    case 'zero':
      if (!state.fitted.ruler) return reject('zero');
      return update({zeroed:true});
    case 'release': {
      const issue=ready(state);
      return issue?reject(issue):{state:{...state,phase:'running'}};
    }
  }
  return reject('invalid');
}

function measure(state) {
  if (!validate(state)||state.phase!=='sampled') return null;
  const data=catchObservation(state);
  return {
    incomingMs:quantize(data.incomingMs,3),riseMm:quantize(data.height*1000,2),commonMs:quantize(data.common,3),
    beforeMomentum:quantize(data.beforeMomentum,4),afterMomentum:quantize(data.afterMomentum,4),lostJ:quantize(data.lost,4),
    ballG:state.ballG,cupG:state.cupG,dropCm:state.dropCm
  };
}

const pivot = {x:365,y:45};
const exit = {x:294,y:220};
const lengthPx = 172;
const pinX = 238;
const scaleOffset = mm => exit.y-1.1*mm;
const rampStartY = state => scaleOffset(state.offsetMm)-35-2.8*state.dropCm;

function scene() {
  return '<svg viewBox="0 0 560 300" preserveAspectRatio="none" aria-hidden="true">'+
    '<path class="catcher-table" d="M35 277h490l-12 7H47z"/><path class="catcher-frame" d="M337 43h67v12h-67zm44 58h13v176h-13z"/>'+
    '<path class="catcher-roll" data-catch-ramp />'+
    '<path class="catcher-gate" data-catch-gate d="M286 -12h16v25h-16v-25m0 12h16"/>'+
    '<g data-catch-ruler class="catcher-ruler"><path d="M485 113h27v114h-27zM483 220h28m-28-25h15m-15-25h15m-15-25h15m-15-25h15"/></g>'+
    '<path class="catcher-zero" data-catch-zero d="M474 220h37"/><path class="catcher-mark" data-catch-mark d="M473 0h39"/>'+
    '<g data-catch-cup><path class="catcher-arm" d="M365 45v172"/><circle cx="365" cy="45" r="7" class="catcher-joint"/>'+
    '<path class="catcher-cup" d="M344 209l5 27h40l4-27z"/><path class="catcher-opening" d="M342 214h44"/>'+
    '<circle cx="356" cy="220" r="8" class="catcher-ball" data-catch-held /></g>'+
    '<circle class="catcher-ball" r="8" data-catch-ball />'+
    '</svg>';
}

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView, life=new win.AbortController(), opts={signal:life.signal};
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const tray=Object.entries(parts).map(([key,label])=>'<button type="button" data-catch-fit="'+key+'">'+t(label)+'</button>').join('');
  const inputs=Object.entries(fields).map(([key,field])=>'<label>'+t(field.label)+' <small>'+field.unit+'</small>'+
    '<input type="number" data-catch-setting="'+key+'" min="'+field.min+'" max="'+field.max+'" step="'+field.step+'"></label>').join('');
  host.innerHTML='<section class="pendulum-catcher-apparatus" aria-label="'+t(['Con lắc hứng bi','Ball-catching pendulum'])+'">'+
    '<div class="pendulum-catcher-tray">'+tray+'</div><div class="pendulum-catcher-board" data-catch-board>'+scene()+
    '<button type="button" data-catch-handle role="slider" aria-orientation="vertical" aria-label="'+t(fields.offsetMm.label)+'">↕</button></div>'+
    '<div class="pendulum-catcher-controls">'+inputs+'</div><div class="pendulum-catcher-tray">'+
    '<button type="button" data-catch-zero-button>'+t(['Đặt vạch 0','Zero the height gauge'])+'</button>'+
    '<button type="button" class="practice-primary" data-catch-release>'+t(['Thả bi','Release ball'])+'</button></div>'+
    '<p data-catch-status role="status"></p></section>';
  const q=selector=>host.querySelector(selector);
  const board=q('[data-catch-board]'), handle=q('[data-catch-handle]'), status=q('[data-catch-status]');
  const partsControls=[...host.querySelectorAll('[data-catch-fit]')], fieldsControls=[...host.querySelectorAll('[data-catch-setting]')];
  const zero=q('[data-catch-zero-button]'), release=q('[data-catch-release]');
  const apparatus=Object.fromEntries(['ramp','gate','cup','ruler','zero','mark','ball','held'].map(name=>[name,q('[data-catch-'+name+']')]));
  let drag=null,active=false,request=0,visualProgress=0;
  const show=(key,visible)=>apparatus[key].style.display=visible?'':'none';
  const transform=(key,value)=>apparatus[key].setAttribute('transform',value);

  function draw(state,position=0,observation=null) {
    visualProgress=position;
    const offset=drag?.value??state.offsetMm;
    const y=scaleOffset(offset), startY=rampStartY({...state,offsetMm:offset});
    show('ramp',state.fitted.ramp);
    apparatus.ramp.setAttribute('d','M51 '+startY+'C109.333 '+startY+' 167.667 '+y+' 226 '+y+'H295');
    show('cup',state.fitted.pendulum);
    show('gate',state.fitted.gate);
    transform('gate','translate(0 '+y+')');
    show('ruler',state.fitted.ruler);
    show('zero',state.zeroed);
    const caught=position>.55&&Boolean(observation);
    const swing=clamp((position-.55)/.45,0,1);
    const maxAngle=observation?Math.acos(1-observation.height/armM):0;
    const angle=caught?maxAngle*Math.sin(Math.PI/2*swing):0;
    transform('cup','rotate('+(-angle*180/Math.PI)+' '+pivot.x+' '+pivot.y+')');
    show('held',caught);
    show('mark',caught);
    transform('mark','translate(0 '+(220-lengthPx*(1-Math.cos(angle)))+')');
    const downRamp=clamp(position/.47,0,1), travel=clamp((position-.47)/.08,0,1);
    const x=downRamp<1?51+243*downRamp:294+(observation?64:129)*travel;
    const fraction=clamp((x-51)/175,0,1);
    const ballY=startY+(y-startY)*fraction**2*(3-2*fraction)-8;
    show('ball',state.fitted.ball&&!caught&&position<.9);
    apparatus.ball.setAttribute('cx',x);
    apparatus.ball.setAttribute('cy',ballY);
    handle.hidden=!state.fitted.ramp;
    handle.style.left=(pinX/560*100)+'%';
    handle.style.top=((y-18)/300*100)+'%';
    handle.setAttribute('aria-valuemin',fields.offsetMm.min);
    handle.setAttribute('aria-valuemax',fields.offsetMm.max);
    handle.setAttribute('aria-valuenow',offset);
    handle.setAttribute('aria-valuetext',format.format(offset)+' mm');
  }

  function animate(state,observation) {
    active=true;
    const initialTime=labTime.performance.now(), shortened=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick=now=>{
      if(!active) return;
      const position=clamp((now-initialTime)/(shortened?10:950),0,1);
      if(!shortened||position===1) draw(state,position,observation);
      if(position<1) request=labTime.requestAnimationFrame(tick);
      else {active=false;dispatch({type:'finish'});}
    };
    request=labTime.requestAnimationFrame(tick);
  }

  function paint(state) {
    const running=state.phase==='running';
    if(!running&&active){labTime.cancelAnimationFrame(request);active=false;}
    for(const button of partsControls) button.disabled=running||state.fitted[button.dataset.catchFit];
    for(const field of fieldsControls) {
      const key=field.dataset.catchSetting;
      field.disabled=running||((key==='dropCm'||key==='offsetMm')&&!state.fitted.ramp);
      field.value=state[key];
    }
    for(const control of [release,zero,handle]) control.disabled=running;
    const observation=catchObservation(state);
    if(running) {
      if(!active) {draw(state,0,observation);animate(state,observation);}
      status.textContent=t(labels.running);
      return;
    }
    draw(state,state.phase==='setup'?0:1,state.phase==='sampled'?observation:null);
    const hint=state.phase==='setup'?(ready(state)??'ready'):state.phase;
    status.textContent=t(labels[hint]);
  }

  const changeOffset=value=>dispatch({type:'setting',key:'offsetMm',value});
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.catchFit) dispatch({type:'fit',part:button.dataset.catchFit});
    if(button===release) dispatch({type:'release'});
    if(button===zero) dispatch({type:'zero'});
  },opts);
  host.addEventListener('change',event=>{
    const key=event.target.dataset.catchSetting;
    if(!key) return;
    const raw=event.target.value.trim();
    dispatch({type:'setting',key,value:raw?Number(raw):null});
    event.target.value=getState()[key];
  },opts);
  handle.addEventListener('keydown',event=>{
    const field=fields.offsetMm,step=event.shiftKey?5:1;
    const shift={ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step};
    if (!Object.hasOwn(shift,event.key)&&!['Home','End'].includes(event.key)) return;
    event.preventDefault();
    changeOffset(event.key==='Home'?field.min:event.key==='End'?field.max:clamp(getState().offsetMm+shift[event.key],field.min,field.max));
  },opts);
  handle.addEventListener('pointerdown',event=>{
    if(handle.disabled||drag||event.button!==0) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    drag={pointer:event.pointerId,value:getState().offsetMm};
    handle.setPointerCapture(event.pointerId);
  },opts);
  handle.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.pointer) return;
    const box=board.getBoundingClientRect();
    const local=(event.clientY-box.top)*300/box.height;
    drag.value=clamp(Math.round((exit.y-18-local)/1.1),fields.offsetMm.min,fields.offsetMm.max);
    draw(getState());
  },opts);
  function stop(event,commit) {
    if(event.pointerId!==drag?.pointer) return;
    const {value}=drag;
    drag=null;
    if(commit&&getState().offsetMm!==value) changeOffset(value);
    else paint(getState());
  }
  handle.addEventListener('pointerup',event=>stop(event,true),opts);
  handle.addEventListener('pointercancel',event=>stop(event,false),opts);
  handle.addEventListener('lostpointercapture',event=>stop(event,false),opts);
  return {paint,getVisualProgress:()=>visualProgress,destroy(){active=false;labTime.cancelAnimationFrame(request);life.abort();}};
}

export const practice = {
  id:'ballistic_pendulum',name:['Con lắc hứng bi','Ball-catching pendulum'],
  prompt:['Lắp máng, cổng quang và cốc con lắc. Đặt thước tại vạch 0 rồi chỉnh đầu máng để bi lọt vào cốc.','Fit the ramp, photogate and pendulum cup. Zero the gauge and align the ramp so the foam ball enters the cup.'],
  task:['Giữ khối lượng, tăng độ cao đầu máng và so sánh động lượng trước và sau khi cốc giữ bi. Dùng độ cao cực đại để kiểm tra sự chuyển hóa động năng sau va chạm thành thế năng.','Keep the masses fixed and increase the ramp height. Compare momentum before and after the cup catches the ball. Use the peak rise to test the conversion from kinetic to potential energy after contact.'],
  limitations:['Bi xốp trượt theo máng lí tưởng, không quay. Va chạm giữ bi trong cốc. Bỏ qua ma sát ở trục, lực cản và biến dạng khi con lắc đang nâng. Hình động rút ngắn thời gian quan sát.','A foam ball slides along the ideal ramp without rotating and stays in the cup. Pivot friction, drag and deformation during the swing are neglected. Animation shortens the observation time.'],
  columns,initial,validate,apply,measure,mount,
  validateReading(state,row) {
    const reading=measure(state);
    return reading!==null && plain(row) && Object.keys(row).length===columns.length &&
      columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===reading[key]);
  }
};
