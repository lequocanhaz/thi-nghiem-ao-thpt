import {evaluateDiscovery} from '../discovery-models.js?v=17';
import {G} from '../physics.js?v=17';

const surfaces={
  smooth:{step:5,label:['Tấm nhẵn','Smooth plate']},
  rough:{step:15,label:['Tấm nhám','Rough plate']},
  custom:{label:['Tấm có μ điều chỉnh','Calibrated plate']}
};
const text={
  invalid:['Giá trị nằm ngoài miền đo của thiết bị.', 'The value is outside the instrument range.'],
  missing:['Chọn một tấm mặt ngang trước khi đặt hộp.', 'Choose a horizontal plate before placing the block.'],
  place:['Đưa hộp lên mặt tấm rồi mới móc lực kế.', 'Place the block on the plate before hooking up the force gauge.'],
  attach:['Móc lực kế vào hộp trước khi kéo.', 'Attach the force gauge to the block before pulling.'],
  moving:['Đang giữ lực kéo. Chờ kết thúc lượt đo.', 'The pull is in progress. Wait for the sample to finish.'],
  stopped:['Hộp vẫn đứng yên.', 'The block stayed at rest.'],
  limited:['Hộp vẫn đứng yên tại giới hạn 30 N của lực kế.', 'The block stayed at rest at the 30 N gauge limit.'],
  moved:['Hộp đã trượt.', 'The block slid.'],
  atStop:['Hộp vừa tới chốt 5 m. Số đo vận tốc lấy trước khi chạm chốt.', 'The block reached the 5 m stop. The velocity was sampled just before contact.'],
  load:['Giá đỡ nhận hộp từ 0,5 đến 5,0 kg.', 'The apparatus supports a block from 0.5 to 5.0 kg.'],
  excess:['Lực kế chỉ đo được từ 0 đến 30 N.', 'The force gauge is rated from 0 to 30 N.']
};
const initial=()=>({surface:null,customMuStep:15,placed:false,attached:false,massTenths:20,forceTwice:0,phase:'ready'});
const integerIn=(value,minimum,maximum)=>Number.isInteger(value)&&value>=minimum&&value<=maximum;
const validSurface=value=>typeof value==='string'&&Object.hasOwn(surfaces,value);

function validate(s) {
  return !!s&&Object.getPrototypeOf(s)===Object.prototype&&Object.keys(s).length===7
    && (s.surface===null||validSurface(s.surface))
    && integerIn(s.customMuStep,0,40)&&integerIn(s.massTenths,5,50)&&integerIn(s.forceTwice,0,60)
    && typeof s.placed==='boolean'&&typeof s.attached==='boolean'&&['ready','pulling','sampled'].includes(s.phase)
    && (!s.placed||s.surface!==null)&&(!s.attached||s.placed)&&(s.phase==='ready'||s.attached);
}

function coefficient(s) {
  if (!s.surface) return null;
  return (s.surface==='custom'?s.customMuStep:surfaces[s.surface].step)/50;
}

function modelAt(s,t) {
  return evaluateDiscovery('friction',{force:s.forceTwice/2,m:s.massTenths/10,mu:coefficient(s),t});
}

function apply(state,action) {
  if (!validate(state)) return {message:text.invalid};
  const change=fields=>({state:{...state,phase:'ready',...fields}});
  if (state.phase==='pulling') return action?.type==='sample'?change({phase:'sampled'}):{message:text.moving};
  switch (action?.type) {
    case 'surface':
      if (validSurface(action.value)) return change({surface:action.value});
      break;
    case 'coefficient':
      if (state.surface==='custom'&&integerIn(action.value,0,40)) return change({customMuStep:action.value});
      break;
    case 'mass':
      if (integerIn(action.value,5,50)) return change({massTenths:action.value});
      return {message:text.load};
    case 'place':
      return state.surface?change({placed:true}):{message:text.missing};
    case 'remove':
      return change({placed:false,attached:false});
    case 'attach':
      return state.placed?change({attached:true}):{message:text.place};
    case 'detach':
      return change({attached:false});
    case 'force':
      if (!state.attached) return {message:text.attach};
      return integerIn(action.value,0,60)?change({forceTwice:action.value}):{message:text.excess};
    case 'pull':
      return state.attached?change({phase:'pulling'}):{message:state.placed?text.attach:text.place};
    case 'missed-track':
      return {message:['Thả hộp trên mặt tấm để bắt đầu.', 'Drop the block onto the plate to begin.']};
    case 'missed-hook':
      return {message:state.placed?text.attach:text.place};
  }
  return {message:text.invalid};
}

const round=value=>Number(value.toFixed(4));
function measure(s) {
  if (!validate(s)||s.phase!=='sampled') return null;
  const model=modelAt(s,1);
  return {forceN:model.force,acceleration:round(model.acc),frictionN:round(model.friction),
    massKg:model.m,mu:model.mu,timeS:round(model.t),speed:round(model.v),distanceM:round(model.x)};
}

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const range=(min,max)=>Array.from({length:max-min+1},(_,index)=>index+min);

function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const doc=host.ownerDocument;
  const win=doc.defaultView;
  const life=new win.AbortController();
  const {signal}=life;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  host.innerHTML=`<section class="friction-apparatus" aria-label="${t(['Bàn đo ma sát ngang','Horizontal friction bench'])}">
    <div class="friction-setup">
      <label>${t(['Tấm mặt ngang','Horizontal plate'])}<select data-friction-surface>
        <option value="" hidden>${t(['Chọn tấm','Choose a plate'])}</option>
        ${Object.entries(surfaces).map(([key,s])=>`<option value="${key}">${t(s.label)}${s.step===undefined?'':' (μ = '+fmt.format(s.step/50)+')'}</option>`).join('')}
      </select></label>
      <label data-friction-calibration hidden>${t(['Hệ số ma sát μ','Friction coefficient μ'])}
        <select data-friction-mu>${range(0,40).map(step=>`<option value="${step}">${fmt.format(step/50)}</option>`).join('')}</select></label>
      <label>${t(['Khối lượng hộp','Block mass'])}<span><input data-friction-mass type="number" min="0.5" max="5" step="0.1"> kg</span></label>
    </div>
    <div class="friction-rig" data-friction-rig>
      <div class="friction-track" data-friction-track aria-hidden="true"></div>
      <div class="friction-cable" data-friction-cable hidden aria-hidden="true"></div>
      <span class="friction-anchor" aria-hidden="true"></span>
      <button type="button" class="friction-block" data-friction-piece="block">${t(['Hộp','Block'])}</button>
      <button type="button" class="friction-hook" data-friction-hook hidden>⊂<span class="sr-only">${t(['Móc trên hộp','Block hook'])}</span></button>
      <div class="friction-marks" aria-hidden="true">${range(0,5).map(i=>`<span>${i} m</span>`).join('')}</div>
    </div>
    <div class="friction-assembly">
      <button type="button" data-friction-spatial-block hidden>${t(['Đặt hộp lên tấm','Place block on plate'])}</button>
      <button type="button" data-friction-piece="gauge">${t(['Lực kế','Force gauge'])}</button>
      <span data-friction-assembly role="status"></span>
    </div>
    <div class="friction-force">
      <label>${t(['Lực đặt','Selected force'])}<span><input data-friction-force type="number" min="0" max="30" step="0.5"> N</span></label>
      <div class="friction-force-track" data-friction-force-track>
        <div class="friction-force-line" aria-hidden="true"></div>
        <div tabindex="0" role="slider" data-friction-handle aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" aria-label="${t(['Tay kéo lực kế','Force gauge pull handle'])}">↔</div>
        <span aria-hidden="true">0 N</span><span aria-hidden="true">30 N</span>
      </div>
      <button type="button" data-friction-action="pull">${t(['Kéo hộp','Pull the block'])}</button>
    </div>
    <dl class="friction-readouts">
      <div><dt>${t(['Lực ma sát','Friction force'])}</dt><dd data-friction-reading="f">—</dd></div>
      <div><dt>${t(['Gia tốc','Acceleration'])}</dt><dd data-friction-reading="a">—</dd></div>
      <div><dt>${t(['Vận tốc','Speed'])}</dt><dd data-friction-reading="v">—</dd></div>
    </dl>
    <p class="friction-feedback" data-friction-feedback role="status"></p>
    <p class="friction-tip">${t(['Kéo hộp lên ray, kéo lực kế vào móc rồi kéo tay nắm trên thang lực. Có thể dùng Tab, Enter và phím mũi tên để thao tác.', 'Drag the block onto the track, drag the gauge to the hook, then drag the handle along the force scale. You can also use Tab, Enter and the arrow keys.'])}</p>
  </section>`;
  const q=selector=>host.querySelector(selector);
  const rig=q('[data-friction-rig]'),track=q('[data-friction-track]'),forceTrack=q('[data-friction-force-track]');
  const block=q('[data-friction-piece=block]'),gauge=q('[data-friction-piece=gauge]'),hook=q('[data-friction-hook]');
  const handle=q('[data-friction-handle]'),cable=q('[data-friction-cable]');
  const spatialBlock=q('[data-friction-spatial-block]');
  const mass=q('[data-friction-mass]'),force=q('[data-friction-force]'),surface=q('[data-friction-surface]'),mu=q('[data-friction-mu]');
  const re=a=>q(`[data-friction-reading=${a}]`);
  const button=q('[data-friction-action=pull]'),status=q('[data-friction-feedback]'),assembly=q('[data-friction-assembly]');
  const transition=(value,unit)=>fmt.format(value)+' '+unit;
  let drag, skipClick, raf=0, startedAt, pose=null;

  function showModel(s,t) {
    const model=t===null?null:modelAt(s,t);
    pose=model;
    const xPercent=10+(model?.x||0)*15;
    block.style.left=(s.placed?xPercent:10)+'%';
    hook.style.left=`min(calc(${xPercent}% + 34px),calc(100% - 22px))`;
    cable.style.left=hook.style.left;
    re('f').textContent=model?transition(model.friction,'N'):'—';
    re('a').textContent=model?transition(model.acc,'m/s²'):'—';
    re('v').textContent=model?transition(model.v,'m/s'):'—';
    return model;
  }

  function positionHandle(value) {
    handle.style.left=(8+84*value/60)+'%';
    handle.setAttribute('aria-valuenow',String(value/2));
    handle.setAttribute('aria-valuetext',transition(value/2,'N'));
    force.value=String(value/2);
  }

  function tick(now) {
    const s=getState();
    if(s.phase!=='pulling'){raf=0;return;}
    startedAt??=now;
    const time=(now-startedAt)/1000;
    const model=showModel(s,Math.min(1,time));
    if(time>=1||model.x>=5-1e-8){raf=0;dispatch({type:'sample'});return;}
    raf=labTime.requestAnimationFrame(tick);
  }

  function paint(s=getState()) {
    const moving=s.phase==='pulling';
    surface.value=s.surface??'';
    mu.value=String(s.customMuStep);
    mass.value=String(s.massTenths/10);
    mass.disabled=surface.disabled=mu.disabled=force.disabled=block.disabled=gauge.disabled=hook.disabled=button.disabled=moving;
    spatialBlock.disabled=moving;
    spatialBlock.setAttribute('aria-pressed',String(s.placed));
    q('[data-friction-calibration]').hidden=s.surface!=='custom';
    handle.setAttribute('aria-disabled',String(moving));
    positionHandle(drag?.piece==='force'&&drag.preview!==undefined?drag.preview:s.forceTwice);
    rig.dataset.placed=String(s.placed);
    track.dataset.surface=s.surface??'none';
    cable.hidden=!s.attached;
    hook.hidden=!s.placed;
    gauge.setAttribute('aria-pressed',String(s.attached));
    block.setAttribute('aria-pressed',String(s.placed));
    assembly.textContent=t(!s.surface?text.missing:!s.placed?text.place:!s.attached?text.attach:['Đã móc lực kế','Gauge attached']);
    if(moving) {
      status.textContent=t(text.moving);
      if(!raf){startedAt=undefined;raf=labTime.requestAnimationFrame(tick);}
    } else {
      labTime.cancelAnimationFrame(raf);
      raf=0;
      const model=showModel(s,s.phase==='sampled'?1:null);
      const message=model?.x>=5-1e-8?text.atStop:model?.v>0?text.moved:s.forceTwice===60?text.limited:text.stopped;
      status.textContent=model?t(message)+(model.v===0?' '+t(['Ngưỡng trượt','Sliding threshold'])+' '+transition(model.mu*model.m*G,'N')+'.':''):'';
    }
  }

  function resetPointerVisual() {
    for(const node of [block,gauge]){node.style.removeProperty('--drag-x');node.style.removeProperty('--drag-y');}
  }

  function forceAt(event) {
    const rect=forceTrack.getBoundingClientRect();
    return clamp(Math.round(60*((event.clientX-rect.left)/rect.width-.08)/.84),0,60);
  }

  host.addEventListener('change',event=>{
    const node=event.target;
    if(node===surface) dispatch({type:'surface',value:node.value});
    if(node===mu) dispatch({type:'coefficient',value:Number(node.value)});
    if(node===mass) dispatch({type:'mass',value:node.value===''?null:Number(node.value)*10});
    if(node===force) dispatch({type:'force',value:node.value===''?null:Number(node.value)*2});
    paint();
  },{signal});
  host.addEventListener('click',event=>{
    const target=event.target.closest('button');
    if(skipClick===target&&event.detail>0){skipClick=undefined;return;}
    const s=getState();
    if(target===block||target===spatialBlock) dispatch({type:s.placed?'remove':'place'});
    if(target===gauge||target===hook) dispatch({type:s.attached?'detach':'attach'});
    if(target===button) dispatch({type:'pull'});
  },{signal});
  host.addEventListener('keydown',event=>{
    if(event.target!==handle||!['ArrowLeft','ArrowRight','Home','End',' ','Enter'].includes(event.key)) return;
    event.preventDefault();
    if(event.key===' '||event.key==='Enter') dispatch({type:'pull'});
    else dispatch({type:'force',value:event.key==='Home'?0:event.key==='End'?60:clamp(getState().forceTwice+(event.key==='ArrowRight'?1:-1),0,60)});
  },{signal});
  host.addEventListener('pointerdown',event=>{
    const node=event.target.closest('[data-friction-piece],[data-friction-handle]');
    if(!node||drag||event.button!==0||getState().phase==='pulling') return;
    const piece=node.dataset.frictionPiece??'force';
    skipClick=undefined;
    drag={node,piece,id:event.pointerId,x:event.clientX,y:event.clientY};
    node.setPointerCapture(event.pointerId);
  },{signal});
  host.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    drag.moved||=Math.hypot(dx,dy)>5;
    if(!drag.moved) return;
    if(drag.piece==='force') {
      drag.preview=forceAt(event);
      positionHandle(drag.preview);
    } else {
      drag.node.style.setProperty('--drag-x',dx+'px');
      drag.node.style.setProperty('--drag-y',dy+'px');
    }
  },{signal});
  function release(event,commit) {
    if(event.pointerId!==drag?.id) return;
    const {node,piece,moved,preview}=drag;
    drag=null;
    resetPointerVisual();
    if(!commit||!moved){paint();return;}
    skipClick=node;
    if(piece==='force') {
      if(dispatch({type:'force',value:preview})) dispatch({type:'pull'});
    } else if(piece==='block') {
      const box=rig.getBoundingClientRect();
      const onTrack=event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top+box.height*.24&&event.clientY<=box.top+box.height*.74;
      dispatch({type:onTrack?'place':getState().placed?'remove':'missed-track'});
    } else {
      const hit=hook.getBoundingClientRect();
      const onHook=!hook.hidden&&event.clientX>=hit.left-12&&event.clientX<=hit.right+12&&event.clientY>=hit.top-12&&event.clientY<=hit.bottom+12;
      dispatch({type:onHook?'attach':'missed-hook'});
    }
    paint();
  }
  host.addEventListener('pointerup',event=>release(event,true),{signal});
  for(const type of ['pointercancel','lostpointercapture']) host.addEventListener(type,event=>release(event,false),{signal});
  paint();
  return {
    paint, pose:()=>pose,
    setSpatialMode(enabled) {spatialBlock.hidden=!enabled;},
    destroy(){life.abort();labTime.cancelAnimationFrame(raf);}
  };
}

export const practice={
  id:'friction',name:['Ma sát trên mặt ngang','Friction on a horizontal surface'],
  prompt:['Chọn mặt tấm và đặt hộp lên ray. Móc lực kế vào hộp rồi dùng tay kéo để tìm lúc hộp bắt đầu trượt.', 'Choose a plate and place the block on the track. Hook up the force gauge, then pull to find when the block starts to slide.'],
  task:['Giữ nguyên khối lượng và tăng lực từng nấc để tìm ngưỡng trượt. So sánh hai mặt tấm và lặp lại với tải lớn hơn.', 'Keep the mass fixed and raise the pulling force in steps to find the sliding threshold. Compare two surfaces and repeat with a heavier block.'],
  limitations:['Lực kéo nằm ngang. Mô hình dùng cùng μ cho giới hạn ma sát tĩnh và ma sát trượt. Mỗi lượt bắt đầu từ nghỉ, kết thúc sau 1 s hoặc tại chốt 5 m.', 'The pull is horizontal. The model uses one μ for both limiting static and sliding friction. Each trial starts from rest and ends after 1 s or at the 5 m stop.'],
  columns:[
    {key:'forceN',label:['Lực kéo','Pulling force'],unit:'N'},
    {key:'acceleration',label:['Gia tốc','Acceleration'],unit:'m/s²'},
    {key:'frictionN',label:['Lực ma sát','Friction force'],unit:'N'},
    {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
    {key:'mu',label:['Hệ số μ','Coefficient μ'],unit:''},
    {key:'timeS',label:['Thời gian kéo','Pull duration'],unit:'s'},
    {key:'speed',label:['Vận tốc','Speed'],unit:'m/s'},
    {key:'distanceM',label:['Quãng đường','Displacement'],unit:'m'}
  ],
  initial,validate,apply,measure,mount,
  validateReading(state,values){
    const expected=measure(state);
    return !!expected&&!!values&&Object.keys(expected).every(key=>values[key]===expected[key]);
  }
};
