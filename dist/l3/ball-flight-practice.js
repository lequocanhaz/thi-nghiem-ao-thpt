import {evaluate} from '../models.js?v=74';

const venues = [
  {span:2, step:.02, sensorRadius:.06},
  {span:12, step:.10, sensorRadius:.25},
  {span:80, step:.5, sensorRadius:1.25},
  {span:400, step:2, sensorRadius:4.5},
];
const data = {
  heightM:{key:'heightM',label:['Độ cao thả','Release height'],unit:'m'},
  speedMs:{key:'speedMs',label:['Tốc độ đầu','Initial speed'],unit:'m/s'},
  angleDeg:{key:'angleDeg',label:['Góc ném','Release angle'],unit:'°'},
  timeS:{key:'timeS',label:['Thời gian bay','Flight time'],unit:'s'},
  rangeM:{key:'rangeM',label:['Tầm xa','Horizontal range'],unit:'m'},
  peakM:{key:'peakM',label:['Độ cao cực đại','Peak height'],unit:'m'},
  vxMs:{key:'vxMs',label:['Vận tốc ngang','Horizontal velocity'],unit:'m/s'},
  vyMs:{key:'vyMs',label:['Vận tốc đứng khi chạm','Vertical impact velocity'],unit:'m/s'},
  trayM:{key:'trayM',label:['Vị trí tâm khay','Tray center'],unit:'m'},
};
const settings = {
  heightM:{min:.1,max:75,step:.05,initial:5},
  speedHorizontal:{min:.1,max:50,step:.02,initial:4},
  speedAngled:{min:.2,max:60,step:.02,initial:8},
  angleDeg:{min:10,max:80,step:1,initial:45},
};
const definitions = {
  horizontal:{
    name:['Ném ngang','Horizontal ball motion'],
    prompt:['Lắp giá thả ngang và khay đo. Đặt bóng, chọn độ cao rồi đưa khay tới nơi em dự đoán bóng sẽ chạm.',
      'Fit the horizontal release stand and sensor tray. Load the ball, set the height and move the tray to the predicted landing point.'],
    task:['Giữ nguyên độ cao, thử hai tốc độ khác nhau và kiểm tra thời gian chạm sàn. Rồi giữ tốc độ và thay đổi độ cao để so sánh.',
      'Hold the release height fixed, try two speeds and compare landing times. Then hold speed fixed and vary the height.'],
    assumption:['Bóng rời khỏi giá theo phương ngang. Độ cao đo từ sàn đặt khay.','The ball leaves the stand horizontally. Height is measured above the tray floor.'],
    settings:{speedMs:settings.speedHorizontal,heightM:settings.heightM},
    columns:['speedMs','rangeM','timeS','heightM','vxMs','vyMs','trayM'],
    input:s=>({v0:s.speedMs,h0:s.heightM}),
    startHeight:s=>s.heightM,
  },
  projectile:{
    name:['Ném xiên','Angled ball motion'],
    prompt:['Lắp giá xoay và khay đo. Chỉnh hướng ném, đặt bóng và dời khay tới điểm rơi dự đoán.',
      'Fit the angle stand and sensor tray. Aim the stand, load the ball and position the tray near the predicted landing point.'],
    task:['Giữ tốc độ đầu, đo tầm xa ở 30°, 45° và 60°. So sánh cặp góc bù nhau đến 90° và xác định góc cho tầm xa lớn nhất.',
      'Hold initial speed fixed, then measure range at 30°, 45° and 60°. Compare angles that sum to 90° and find which gives the longest range.'],
    assumption:['Bóng rời giá và chạm khay tại cùng độ cao. Góc tính từ phương ngang.','The ball leaves the stand and lands at the same elevation. Angles are measured from horizontal.'],
    settings:{speedMs:settings.speedAngled,angleDeg:settings.angleDeg},
    columns:['angleDeg','rangeM','speedMs','timeS','peakM','trayM'],
    input:s=>({v0:s.speedMs,angle:s.angleDeg}),
    startHeight:()=>0,
  },
};
const text = {
  invalid:['Thiết lập nằm ngoài miền của dụng cụ.','This setting is outside the equipment range.'],
  busy:['Chờ bóng chạm sàn trước khi điều chỉnh.','Wait for the ball to reach the floor before adjusting the bench.'],
  mount:['Lắp giá trước khi gắn bóng.','Fit the stand before loading the ball.'],
  load:['Đặt bóng lên giá trước khi thả.','Load the ball on the stand before releasing it.'],
  tray:['Lắp khay đo ở phía trước điểm thả.','Install the sensor tray ahead of the release point.'],
  wider:['Thang đã chọn không bao hết độ cao của quỹ đạo. Chọn thang rộng hơn.','The selected scale cannot show the full flight height. Select a wider scale.'],
  miss:['Bóng chạm sàn ngoài khay. Dời khay rồi đặt bóng vào giá để thử lại.','The ball landed outside the tray. Move the tray and load the ball to try again.'],
  beyond:['Bóng rơi ngoài thang vị trí. Chọn thang rộng hơn và thử lại.','The landing is outside the position scale. Select a wider scale and try again.'],
  caught:['Khay đã chốt thời gian và vị trí chạm.','The tray has latched the landing time and position.'],
  setup:['Đặt bóng và khay vào vị trí để bắt đầu.','Place the ball and tray to begin.'],
};

const plain = value=>value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const round = (value,precision)=>Number(value.toFixed(precision)) || 0;
const venueValid = key=>Number.isInteger(key)&&key>=0&&key<venues.length;
const maxTick = venue=>Math.round(venue.span/venue.step);
const inGrid = (number,field)=>Number.isFinite(number) && number>=field.min && number<=field.max
  && Math.abs((number-field.min)/field.step-Math.round((number-field.min)/field.step))<=1e-7;

function initial(def) {
  return {venue:1,source:false,loaded:false,tray:null,phase:'setup',
    ...Object.fromEntries(Object.entries(def.settings).map(([key,field])=>[key,field.initial]))};
}
function flight(id,def,state) {
  const input=def.input(state);
  const start=evaluate(id,input);
  const landing=evaluate(id,{...input,t:start.duration});
  const peak=start.height??def.startHeight(state);
  const venue=venues[state.venue];
  const trayM=round(state.tray*venue.step,2);
  const outside=landing.range>venue.span+1e-9;
  const caught=state.tray!==null&&!outside&&Math.abs(landing.range-trayM)<=venue.sensorRadius+1e-9;
  return {input,start,landing,peak,trayM,caught,outside};
}
function validate(id,def,s) {
  if(!plain(s)||Object.keys(s).length!==5+Object.keys(def.settings).length||!venueValid(s.venue)
      ||typeof s.source!=='boolean'||typeof s.loaded!=='boolean'||(s.loaded&&!s.source)
      ||!['setup','flying','caught','missed'].includes(s.phase)
      ||!Object.entries(def.settings).every(([key,field])=>inGrid(s[key],field))) return false;
  const venue=venues[s.venue];
  if(s.tray!==null&&(!Number.isInteger(s.tray)||s.tray<0||s.tray>maxTick(venue))) return false;
  if(s.phase==='setup') return true;
  if(!s.source||s.tray===null||s.loaded!==(s.phase==='flying')) return false;
  const plan=flight(id,def,s);
  return plan.peak<=venue.span/2+1e-9 && (s.phase==='flying'||plan.caught===(s.phase==='caught'));
}
function apply(id,def,state,action) {
  if(!validate(id,def,state)||!plain(action)) return {message:text.invalid};
  const change=fields=>({state:{...state,phase:'setup',...fields}});
  if(state.phase==='flying') {
    if(action.type!=='finish') return {message:text.busy};
    const plan=flight(id,def,state);
    if(!Number.isFinite(action.elapsedS)||action.elapsedS<plan.landing.t-1e-9||action.elapsedS>plan.landing.t+.01) {
      return {message:text.busy};
    }
    return {state:{...state,loaded:false,phase:plan.caught?'caught':'missed'},
      message:plan.caught?text.caught:plan.outside?text.beyond:text.miss};
  }
  switch(action.type) {
    case 'install':
      if(action.part==='source'&&!state.source) return change({source:true});
      if(action.part==='tray'&&state.tray===null) return change({tray:Math.round(maxTick(venues[state.venue])/4)});
      break;
    case 'load':
      if(!state.source) return {message:text.mount};
      if(!state.loaded) return change({loaded:true});
      break;
    case 'venue':
      if(venueValid(action.value)) {
        if(action.value===state.venue) return {state};
        // Moving the apparatus to a new scale clears the landing sensor placement.
        return change({venue:action.value,tray:null});
      }
      break;
    case 'setting':
      if(Object.hasOwn(def.settings,action.key)&&inGrid(action.value,def.settings[action.key])) return change({[action.key]:action.value});
      break;
    case 'tray':
      if(state.tray===null) return {message:text.tray};
      if(Number.isInteger(action.tick)&&action.tick>=0&&action.tick<=maxTick(venues[state.venue])) return change({tray:action.tick});
      break;
    case 'release':
      if(!state.loaded) return {message:state.source?text.load:text.mount};
      if(state.tray===null) return {message:text.tray};
      if(flight(id,def,state).peak>venues[state.venue].span/2+1e-9) return {message:text.wider};
      return change({phase:'flying'});
  }
  return {message:text.invalid};
}
function measure(id,def,state) {
  if(!validate(id,def,state)||state.phase!=='caught') return null;
  const plan=flight(id,def,state), {landing}=plan;
  const values={...state,timeS:round(landing.t,3),rangeM:round(landing.range,2),peakM:round(plan.peak,2),
    vxMs:round(landing.vx,2),vyMs:round(landing.vy,2),trayM:plan.trayM};
  return Object.fromEntries(def.columns.map(key=>[key,values[key]]));
}

const width=560, height=345, originX=49, floorY=288, widthOfScale=480;
const pathTo=(x,y)=>x+','+y;
const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));

function renderBench(id,def,t) {
  const title=id==='horizontal'?['Lắp giá thả ngang','Fit horizontal stand']:['Lắp giá xoay','Fit angle stand'];
  return `<section class="ball-flight-apparatus" aria-label="${t(['Bàn đo chuyển động của bóng','Ball motion apparatus'])}">
    <div class="ball-flight-kit">
      <button type="button" data-ball-install="source">${t(title)}</button>
      <button type="button" data-ball-install="tray">${t(['Lắp khay đo','Fit sensor tray'])}</button>
      <button type="button" data-ball-load>${t(['Đặt bóng lên giá','Load ball'])}</button>
    </div>
    <div class="ball-flight-board" data-ball-board>
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
        <defs><clipPath id="ballFlightField"><rect x="31" y="30" width="506" height="259"/></clipPath></defs>
        <path class="ball-flight-field" d="M49 45h480v243H49z"/>
        <g class="ball-flight-ruler" data-ball-ruler></g>
        <path class="ball-flight-floor" d="M29 289h520M44 300h483"/>
        <line class="ball-flight-stand" data-ball-stand x1="42" x2="42" y1="286" y2="286"/>
        <g class="ball-flight-source" data-ball-source>
          <path d="M-17 6h33M-11 7v7m20-7v7"/>
        </g>
        <line class="ball-flight-tray-strip" data-ball-strip y1="287" y2="287"/>
        <g clip-path="url(#ballFlightField)">
          <polyline class="ball-flight-trace" data-ball-trace/>
          <g class="ball-flight-ball" data-ball-sphere>
            <circle r="9"/><path d="M-8 -3q6 9 15 8M-5 7q5-8 6-15"/>
          </g>
        </g>
      </svg>
      <button type="button" data-ball-tray role="slider" hidden aria-label="${t(['Vị trí khay đo','Sensor tray position'])}" aria-valuemin="0">⊔</button>
    </div>
    <div class="ball-flight-controls">
      <label>${t(['Thang vị trí','Position scale'])}<select data-ball-scale>
        ${venues.map((venue,index)=>`<option value="${index}">0–${venue.span} m</option>`).join('')}
      </select></label>
      ${Object.entries(def.settings).map(([key,field])=>`<label>${t(data[key].label)}
        <span><input type="number" data-ball-setting="${key}" min="${field.min}" max="${field.max}" step="${field.step}"> ${data[key].unit}</span></label>`).join('')}
      <label>${t(data.trayM.label)}<span><input type="number" data-ball-tray-position min="0"> m</span></label>
    </div>
    <div class="ball-flight-actions"><button type="button" class="practice-primary" data-ball-release>${t(['Thả bóng','Release ball'])}</button></div>
    <dl class="ball-flight-readouts">
      <div><dt>${t(data.timeS.label)}</dt><dd data-ball-time>—</dd></div>
      <div><dt>${t(data.rangeM.label)}</dt><dd data-ball-distance>—</dd></div>
      <div><dt>${t(['Nửa bề rộng vùng dò','Sensor half-width'])}</dt><dd data-ball-aperture>—</dd></div>
    </dl>
    <p class="ball-flight-help" data-ball-status role="status"></p>
  </section>`;
}

function mount(id,def,host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView;
  const life=new win.AbortController(), eventOptions={signal:life.signal};
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  host.innerHTML=renderBench(id,def,t);
  const q=selector=>host.querySelector(selector);
  const board=q('[data-ball-board]'), tray=q('[data-ball-tray]'), load=q('[data-ball-load]'), release=q('[data-ball-release]');
  const scale=q('[data-ball-scale]'), trayPosition=q('[data-ball-tray-position]');
  const trace=q('[data-ball-trace]'), ball=q('[data-ball-sphere]');
  const stand=q('[data-ball-stand]'), source=q('[data-ball-source]'), strip=q('[data-ball-strip]');
  const ruler=q('[data-ball-ruler]'), clock=q('[data-ball-time]'), distance=q('[data-ball-distance]');
  const message=q('[data-ball-status]'), aperture=q('[data-ball-aperture]');
  const install=[...host.querySelectorAll('[data-ball-install]')], fields=[...host.querySelectorAll('[data-ball-setting]')];
  let drag=null, frame=0, moving=false, renderedVolume=-1, pose={position:null,points:[]};
  const write=(el,copy)=>{ if(el.textContent!==copy) el.textContent=copy; };
  const xAt=(meters,venue)=>originX+meters*widthOfScale/venue.span;
  const yAt=(meters,venue)=>floorY-meters*widthOfScale/venue.span;
  const show=(value,digits,unit)=>number.format(round(value,digits))+' '+unit;

  function paintRuler(state,venue) {
    if(renderedVolume===state.venue) return;
    renderedVolume=state.venue;
    const horizontal=Array.from({length:5},(_,index)=>{
      const at=xAt(venue.span*index/4,venue);
      return `<path d="M${at} 284v17"/><text x="${at}" y="322" text-anchor="middle">${number.format(venue.span*index/4)}</text>`;
    });
    const vertical=Array.from({length:3},(_,index)=>{
      const at=yAt(venue.span*index/4,venue);
      return `<path d="M44 ${at}h485"/><text x="37" y="${at+4}" text-anchor="end">${number.format(venue.span*index/4)}</text>`;
    });
    ruler.innerHTML=[...horizontal,...vertical,`<text x="535" y="322">m</text><text x="32" y="35">m</text>`].join('');
  }

  function positionTray(state,tick=state.tray) {
    tray.hidden=tick===null;
    strip.style.display=tick===null?'none':'';
    if(tick===null) return;
    const venue=venues[state.venue], meters=round(tick*venue.step,2);
    const at=xAt(meters,venue);
    strip.setAttribute('x1',String(xAt(Math.max(0,meters-venue.sensorRadius),venue)));
    strip.setAttribute('x2',String(xAt(Math.min(venue.span,meters+venue.sensorRadius),venue)));
    tray.style.left=at/width*100+'%';
    tray.style.top=floorY/height*100+'%';
    tray.setAttribute('aria-valuenow',String(meters));
    tray.setAttribute('aria-valuetext',number.format(meters)+' m');
    trayPosition.value=meters;
  }

  function positionBall(x,y) {
    ball.setAttribute('transform','translate('+x+' '+(y-8)+')');
  }

  function drawAt(state,plan,time) {
    const venue=venues[state.venue], position=evaluate(id,{...plan.input,t:time});
    const points=Array.from({length:25},(_,index)=>evaluate(id,{...plan.input,t:time*index/24}));
    pose={position,points};
    trace.setAttribute('points',points.map(sample=>pathTo(xAt(sample.x,venue),yAt(sample.y,venue)-8)).join(' '));
    ball.style.display='';
    positionBall(xAt(position.x,venue),yAt(position.y,venue));
  }

  function animate(state,plan) {
    moving=true;
    const start=labTime.performance.now();
    const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const wallMs=reduced?180:Math.min(2500,Math.max(1000,plan.landing.t*820));
    const tick=timestamp=>{
      if(!moving) return;
      const progress=clamp((timestamp-start)/wallMs,0,1);
      if(!reduced||progress===1) drawAt(state,plan,plan.landing.t*progress);
      if(progress<1) frame=labTime.requestAnimationFrame(tick);
      else {
        moving=false;
        dispatch({type:'finish',elapsedS:plan.landing.t});
      }
    };
    frame=labTime.requestAnimationFrame(tick);
  }

  function paint(state) {
    const venue=venues[state.venue], isBusy=state.phase==='flying';
    if(!isBusy&&moving){labTime.cancelAnimationFrame(frame);moving=false;}
    paintRuler(state,venue);
    const startY=clamp(yAt(def.startHeight(state),venue),42,floorY);
    source.setAttribute('transform','translate('+originX+' '+startY+') rotate('+(-(state.angleDeg??0))+')');
    stand.setAttribute('y1',String(startY));
    source.style.display=stand.style.display=state.source?'':'none';
    scale.value=state.venue;
    for(const field of fields) field.value=state[field.dataset.ballSetting];
    for(const button of install) button.disabled=isBusy||(button.dataset.ballInstall==='source'?state.source:state.tray!==null);
    for(const control of [tray,load,release,scale,...fields]) control.disabled=isBusy;
    load.disabled=isBusy||state.loaded;
    trayPosition.disabled=isBusy||state.tray===null;
    trayPosition.step=String(venue.step);
    trayPosition.max=String(venue.span);
    tray.setAttribute('aria-valuemax',String(venue.span));
    if(state.tray===null) trayPosition.value='';
    positionTray(state,drag?.preview??state.tray);
    write(aperture,show(venue.sensorRadius,2,'m'));
    if(state.phase==='setup') {
      pose={position:null,points:[]};
      trace.removeAttribute('points');
      ball.style.display=state.loaded?'':'none';
      if(state.loaded) positionBall(originX,startY);
      for(const display of [clock,distance]) write(display,'—');
      write(message,t(text.setup));
      return;
    }
    const plan=flight(id,def,state);
    if(isBusy) {
      if(!moving) animate(state,plan);
      write(message,t(text.busy));
      return;
    }
    drawAt(state,plan,plan.landing.t);
    write(clock,plan.caught?show(plan.landing.t,3,'s'):'—');
    write(distance,plan.caught?show(plan.landing.range,2,'m'):'—');
    write(message,t(plan.caught?text.caught:plan.outside?text.beyond:text.miss));
  }

  function hitTick(event) {
    const rect=board.getBoundingClientRect(), venue=venues[getState().venue];
    const at=(event.clientX-rect.left)/rect.width*width;
    return clamp(Math.round((at-originX)/widthOfScale*maxTick(venue)),0,maxTick(venue));
  }
  tray.addEventListener('pointerdown',event=>{
    if(tray.disabled||drag||event.button!==0) return;
    drag={pointer:event.pointerId,preview:getState().tray};
    tray.setPointerCapture(event.pointerId);
  },eventOptions);
  tray.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.pointer) return;
    drag.preview=hitTick(event);
    positionTray(getState(),drag.preview);
  },eventOptions);
  function endPointer(event,commit) {
    if(event.pointerId!==drag?.pointer) return;
    const original=getState().tray, {preview}=drag;
    drag=null;
    if(commit&&preview!==original) dispatch({type:'tray',tick:preview});
    paint(getState());
  }
  tray.addEventListener('pointerup',event=>endPointer(event,true),eventOptions);
  for(const eventName of ['pointercancel','lostpointercapture']) tray.addEventListener(eventName,event=>endPointer(event,false),eventOptions);
  tray.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const state=getState(), last=maxTick(venues[state.venue]);
    const step=event.key==='ArrowRight'||event.key==='ArrowUp'?1:-1;
    const tick=event.key==='Home'?0:event.key==='End'?last:clamp(state.tray+step,0,last);
    if(tick!==state.tray) dispatch({type:'tray',tick});
  },eventOptions);
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    const part=button?.dataset.ballInstall;
    if(part) dispatch({type:'install',part});
    if(button===load) dispatch({type:'load'});
    if(button===release) dispatch({type:'release'});
  },eventOptions);
  host.addEventListener('change',event=>{
    const field=event.target, key=field.dataset.ballSetting;
    let action;
    if(field===scale) action={type:'venue',value:Number(field.value)};
    if(key&&Number.isFinite(field.valueAsNumber)) action={type:'setting',key,value:field.valueAsNumber};
    if(field===trayPosition) {
      const venue=venues[getState().venue];
      const value=field.valueAsNumber;
      const tick=inGrid(value,{min:0,max:venue.span,step:venue.step})?Math.round(value/venue.step):-1;
      action={type:'tray',tick};
    }
    if(!action||!dispatch(action)) paint(getState());
  },eventOptions);
  return {
    paint,
    pose:()=>pose,
    scale:()=>venues[getState().venue],
    destroy(){moving=false;labTime.cancelAnimationFrame(frame);life.abort();}
  };
}

function buildPractice(id) {
  const def=definitions[id];
  const limits=[
    'Bỏ qua lực cản không khí. Khay chỉ ghi khi bóng chạm trong vùng dò. Độ chia của đồng hồ là 0,001 s, của vị trí là 0,01 m.',
    'Air resistance is ignored. The tray records only a landing in its detection window. Time resolution is 0.001 s and position resolution is 0.01 m.',
  ];
  return {
    id,name:def.name,prompt:def.prompt,task:def.task,limitations:limits.map((copy,index)=>def.assumption[index]+' '+copy),
    columns:def.columns.map(key=>data[key]),
    initial:()=>initial(def),
    validate:s=>validate(id,def,s),
    apply:(s,action)=>apply(id,def,s,action),
    measure:s=>measure(id,def,s),
    validateReading(s,values) {
      const expected=measure(id,def,s);
      return Boolean(expected&&plain(values)&&Object.keys(values).length===def.columns.length
        &&def.columns.every(key=>values[key]===expected[key]));
    },
    mount:(host,environment)=>mount(id,def,host,environment),
  };
}

export const horizontalPractice=buildPractice('horizontal');
export const projectilePractice=buildPractice('projectile');
