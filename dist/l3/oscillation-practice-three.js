import {createOscillationStudio, graphWidth, unit, wavelength, viewTop, wideView, narrowView} from './oscillation-studio.js?v=133';
import {oscillatorFrame, radianLabel} from './oscillation-phase.js?v=125';

const tau=2*Math.PI;
const wrap=p=>p-Math.floor(p);
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const put=(node,value)=>{if(node.textContent!==value)node.textContent=value;};

// The board and the controls use the original apparatus clock. No animation,
// stopwatch, physical settings or notebook state live in this view.
export function mountBench3D({stage, canvas, apparatus, t, quality, livePlot, onUnavailable, onInspect, cameraState}) {
  const english=t(['vi','en'])==='en';
  const format=new Intl.NumberFormat(english?'en-US':'vi-VN',{maximumFractionDigits:2});
  const fmt=n=>format.format(Math.abs(n)<.005?0:n).replace('-','−');
  const rad=p=>radianLabel(p,english);
  const labels={x:t(['Li độ','Position']),v:t(['Vận tốc','Velocity']),a:t(['Gia tốc','Acceleration'])};
  const board=document.createElement('div');
  board.className='osc-board';
  board.dataset.oscBoard='';
  const trace=k=>`<button type="button" data-phase-trace="${k}" aria-pressed="false"
    title="${k==='v'?t(['Vận tốc sớm pha π/2 so với li độ','Velocity leads displacement by π/2']):t(['Gia tốc ngược pha với li độ','Acceleration is π out of phase with displacement'])}">
    <i></i><span>${labels[k]} ${k}</span><b data-angle="${k}"></b></button>`;
  board.innerHTML=`
    <div class="osc-window"><div class="osc-surface">
      <div class="osc-plate"></div>
      <div class="osc-diameter"><span>${t(['Đường kính','Diameter'])}</span><strong data-diameter></strong></div>
      <div class="osc-angle"><span>${t(['Góc pha','Phase'])} φ</span><strong data-phase-angle></strong></div>
      <div class="osc-traces" role="group" aria-label="${t(['So sánh pha theo radian','Compare phases in radians'])}">
        <div><i></i><span>${labels.x} x</span><b data-angle="x"></b></div>${trace('v')}${trace('a')}
      </div>
    </div></div>
    <canvas class="osc-paper" aria-hidden="true"></canvas>
    <div class="osc-values" data-osc-values aria-live="off">
      ${['x','v','a'].map((k,i)=>`<div><span>${labels[k]} ${k}</span><strong><b data-value="${k}"></b> <small>${['cm','cm/s','cm/s²'][i]}</small></strong></div>`).join('')}
      <div class="osc-energy">
        <div><span>${t(['Cơ năng','Energy'])}</span><b data-energy></b></div>
        <div class="osc-bar"><i></i></div>
        <div><span data-kinetic></span><span data-potential></span></div>
      </div>
    </div>
    <div class="osc-phase-control">
      <label><span>${t(['Pha','Phase'])} φ (rad)</span>
      <input type="range" min="0" max="3600" step="1" aria-label="${t(['Chọn pha theo radian','Set phase in radians'])}" data-osc-phase></label>
      <div>${[0,.25,.5,.75,1].map(p=>`<button type="button" data-phase-mark="${p}">${rad(p)}</button>`).join('')}</div>
    </div>
    <p class="osc-coach"></p>`;
  const $=selector=>board.querySelector(selector);
  const plate=$('.osc-plate'),paper=$('.osc-paper'),surface=$('.osc-surface');
  const slider=$('[data-osc-phase]'),marks=[...board.querySelectorAll('[data-phase-mark]')];
  const traceButtons=Array.from(board.querySelectorAll('[data-phase-trace]'));
  const fields=['x','v','a'].map((key,i)=>({key,i,number:$('[data-value='+key+']'),angle:$('[data-angle='+key+']')}));
  const phaseReadout=$('[data-phase-angle]'),diameter=$('[data-diameter]'),coach=$('.osc-coach');
  const energy=$('[data-energy]'),kinetic=$('[data-kinetic]'),potential=$('[data-potential]'),bar=$('.osc-bar i');
  const traces=apparatus.traces;
  const kineticLabel=t(['Động năng ','Kinetic ']),potentialLabel=t(['Thế năng ','Potential ']);
  bar.style.width='100%';bar.style.transformOrigin='left';
  let nextMove=0,lastPointer;

  const events=new AbortController();
  const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:events.signal});
  canvas.setAttribute('aria-label',t(['Kéo vật để thả, kéo M để chọn pha. Phím mũi tên đổi pha, phím cách chạy hoặc dừng.','Drag and release the mass, or drag M to set phase. Arrow keys change phase. Space plays or pauses.']));
  plate.append(canvas);
  stage.append(board);
  let studio;
  try{
    studio=createOscillationStudio({canvas,paper,t});
    studio.resize(quality);
  }catch(error){
    board.remove();
    studio?.destroy();
    throw error;
  }
  let frame,gesture,disposed=false,inspecting=false,panning=false;
  const digits=(v,unit)=>fmt(v)+' '+unit;
  function paint(state,seconds,terminal){
    if(disposed)return;
    const data=oscillatorFrame(state,seconds);
    const active=data.A>0;
    const p=terminal&&data.p===0?1:data.p;
    const timed=state.startS!==null;
    const traceV=active&&traces.v,traceA=active&&traces.a;
    const normalized=traceV||traceA;
    frame={...data,p,traceV,traceA,massKg:state.massKg,
      startP:timed?oscillatorFrame(state,state.startS).p:null};
    if(board.dataset.normalized!==String(normalized))board.dataset.normalized=String(normalized);
    const angle=active?rad(p):'—';
    put(phaseReadout,active?angle+' rad':'—');
    put(diameter,'2A = '+digits(2*data.A,'cm'));
    for(const {key,number,angle:label,i} of fields){
      put(number,fmt(i===0?data.pos:data[key]));
      put(label,!active?'—':i===0?angle:rad(wrap(p+i*.25)));
    }
    for(const b of traceButtons){
      const on=String(active&&traces[b.dataset.phaseTrace]);
      if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on);
      if(b.disabled===active)b.disabled=!active;
    }
    put(energy,digits(data.E,'mJ'));
    bar.style.transform='scaleX('+(active?clamp(data.K/data.E,0,1):0)+')';
    put(kinetic,kineticLabel+digits(data.K,'mJ'));
    put(potential,potentialLabel+digits(data.E-data.K,'mJ'));
    slider.value=String(Math.round(p*3600));
    slider.setAttribute('aria-valuetext',angle+' rad');
    const locked=timed||!active;
    if(slider.disabled!==locked){
      slider.disabled=locked;
      for(const mark of marks)mark.disabled=locked;
    }
    const cue=!active?t(['Kéo vật ra khỏi vị trí cân bằng để tạo dao động.','Move the mass away from equilibrium to start.']):
      timed?t(['Đang đo. Chờ ít nhất một vòng trọn rồi chốt.','Timing in progress. Wait for one complete cycle before stopping.']):
      normalized?[traceV?t(['v sớm pha π/2 so với x.','v leads x by π/2.']):'',traceA?t(['a ngược pha với x.','a is π out of phase with x.']):''].filter(Boolean).join(' '):
      t(['Kéo M để xem pha. Bật v hoặc a trên băng giấy để so sánh.','Drag M to set phase. Select v or a on the paper to compare.']);
    put(coach,cue);
    if(livePlot.visible)livePlot.update();
    studio.paint(frame);
  }
  const redraw=()=>{
    const m=apparatus.getMotion();
    paint(m.state,m.timeS,m.terminalPhase);
  };
  const unsubscribe=apparatus.onFrame(paint);
  for(const b of traceButtons){
    on(b,'click',()=>{
      const k=b.dataset.phaseTrace;
      traces[k]=!traces[k];
      redraw();
    });
    // A browser may suppress the first compatibility click after dragging M.
    // Claim only a completed single-finger tap. Leave scroll and pinch native.
    let tap;
    on(b,'touchstart',e=>{
      tap=!b.disabled&&e.touches.length===1?e.touches[0]:null;
    });
    const matches=p=>tap&&p&&p.identifier===tap.identifier&&
      Math.hypot(p.clientX-tap.clientX,p.clientY-tap.clientY)<=8;
    on(b,'touchmove',e=>{if(e.touches.length!==1||!matches(e.touches[0]))tap=null;});
    on(b,'touchcancel',()=>{tap=null;});
    b.addEventListener('touchend',e=>{
      const p=e.changedTouches[0],accept=matches(p);
      tap=null;
      if(!accept||e.touches.length||!e.cancelable||e.defaultPrevented||b.disabled)return;
      if(!b.contains(document.elementFromPoint(p.clientX,p.clientY)))return;
      e.preventDefault(); // suppress the duplicate compatibility click
      b.click();
    },{passive:false,signal:events.signal});
  }
  on(slider,'input',()=>apparatus.seek(Number(slider.value)/3600));
  for(const b of marks)on(b,'click',()=>apparatus.seek(Number(b.dataset.phaseMark)));
  const view=()=>paper.clientWidth?narrowView:wideView;
  function world(e){
    const r=canvas.getBoundingClientRect(),{width,center}=view(),scale=width/r.width;
    return {x:center+width/2+(e.clientX-r.right)*scale,y:viewTop+(r.y-e.clientY)*scale+.023};
  }
  function project(id){
    if(!frame)return null;
    const r=canvas.getBoundingClientRect(),{width,center}=view(),scale=r.width/width;
    const cx=id==='mass'?1.15:5.48+frame.A*unit*Math.cos(frame.p*tau);
    return {x:r.right-(center+width/2-cx)*scale,y:r.y+(viewTop-frame.pos*unit+.023)*scale};
  }
  // Zoom the labels and bench together so the axes stay registered.
  let zoom=cameraState?.zoom??1,dx=0,dy=0;
  function transform(){
    const maxX=(zoom-1)*surface.clientWidth/2,maxY=(zoom-1)*surface.clientHeight/2;
    dx=clamp(dx,-maxX,maxX);dy=clamp(dy,-maxY,maxY);
    surface.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';
  }
  function focus(point){
    const w=surface.parentElement.getBoundingClientRect();
    zoom=2.15;
    dx=(w.left+w.width/2-point.x)*zoom;
    dy=(w.top+w.height/2-point.y)*zoom;
    transform();
  }
  function fit(){zoom=1;dx=dy=0;transform()}
  function move(e){
    const g=gesture;
    if(!g||e.pointerId!==g.id)return;
    const q=world(e);
    if(g.kind==='pan'){
      dx=g.dx+e.clientX-g.left;dy=g.dy+e.clientY-g.top;transform();
    }else if(g.kind==='mass'){
      const vertical=q.y-g.q.y,horizontal=q.x-g.q.x;
      const offset=Math.abs(horizontal)>Math.abs(vertical)?-horizontal:vertical;
      const cm=clamp(g.pos+offset/unit,-10,10);
      g.held=Math.round(cm*10)/1000;
      paint({...g.state,heldM:g.held},0,false);
    }else if(g.kind==='dial'){
      if(Math.hypot(q.x-5.48,q.y)<.08)return;
      const p=wrap(Math.atan2(q.y,q.x-5.48)/tau);
      const nearest=Math.round(24*p)/24;
      apparatus.seek(Math.abs(p-nearest)<.006?nearest:p);
    }else{
      const dist=g.kind==='mobile'?(g.left-e.clientX)*graphWidth/paper.clientWidth:g.q.x-q.x;
      apparatus.seek(wrap(g.start+dist/wavelength(frame.T,frame.traceA||frame.traceV)));
    }
  }
  // Pointer events may arrive faster than the refresh rate on pen displays.
  // Commit the final event synchronously so releasing never loses travel.
  function moveAtRefresh(e){
    if(!gesture||gesture.id!==e.pointerId)return;
    lastPointer=e;
    if(!nextMove)nextMove=requestAnimationFrame(()=>{
      nextMove=0;move(lastPointer);lastPointer=null;
    });
  }
  function clearMove(){
    if(nextMove)cancelAnimationFrame(nextMove);
    nextMove=0;lastPointer=null;
  }
  function start(e){
    if(gesture||e.button!==0)return;
    const q=world(e);
    const kind=e.currentTarget===paper?'mobile':panning?'pan':
      Math.abs(q.y)>2.9?null:Math.hypot(q.x-5.48,q.y)<2.9?'dial':
      q.x>-.12&&q.x<1.96?'mass':!paper.clientWidth&&q.x> -9&&q.x<0?'paper':null;
    if(inspecting&&e.currentTarget===canvas){
      fit();focus({x:e.clientX,y:e.clientY});onInspect();return;
    }
    const m=apparatus.getMotion();
    if(!kind||kind!=='pan'&&(m.state.startS!==null||!m.state.heldM&&kind!=='mass'))return;
    e.preventDefault();
    if(kind==='pan'&&zoom===1){zoom=1.6;transform()}
    if(kind!=='pan')apparatus.pause();
    canvas.focus({preventScroll:true});
    gesture={kind,id:e.pointerId,node:e.currentTarget,q,dx,dy,left:e.clientX,top:e.clientY,
      start:frame.p,state:m.state,pos:frame.pos,running:m.running};
    e.currentTarget.setPointerCapture(e.pointerId);
    canvas.dataset.dragging='';
    if(kind==='dial')move(e);
  }
  function finish(e){
    const g=gesture;
    if(!g||e?.pointerId!==undefined&&g.id!==e.pointerId)return;
    clearMove();
    const accepted=e?.type==='pointerup';
    const moved=accepted&&Math.hypot(e.clientX-g.left,e.clientY-g.top)>2;
    if(moved)move(e);
    gesture=null;
    delete canvas.dataset.dragging;
    if(g.node.hasPointerCapture(g.id))g.node.releasePointerCapture(g.id);
    if(g.kind==='pan')return;
    if(g.kind==='mass'&&moved)apparatus.releaseFrom(g.held);
    else if(!accepted){
      if(g.kind!=='mass')apparatus.seek(g.start);
      if(g.running&&!apparatus.getMotion().running)apparatus.togglePlayback();
    }
    redraw();
  }
  for(const target of [canvas,paper]){
    on(target,'pointerdown',start);
    on(target,'pointermove',moveAtRefresh);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(target,name,finish);
  }
  on(canvas,'keydown',e=>{
    if(e.key==='Escape'){finish();return}
    if(e.key===' '){e.preventDefault();apparatus.togglePlayback();return}
    if(inspecting&&e.key==='Enter'){fit();focus(project('mass'));onInspect();return}
    if(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const sign=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
      apparatus.seek(wrap(frame.p+sign*(e.shiftKey?.25:1/24)));
    }
  });
  on(canvas,'webglcontextlost',e=>{e.preventDefault();if(!disposed)onUnavailable()});
  const observer=new ResizeObserver(()=>{
    if(disposed)return;
    studio.resize(quality);
    transform();
  });
  observer.observe(canvas);
  observer.observe(paper);
  redraw();
  return {
    ids:()=>['mass','dial'],project,
    // State changes are painted by onFrame, including the exact stopwatch time.
    paint(){},redraw,showPlot:redraw,
    setQuality(next){quality=next;studio.resize(quality)},
    snapshot:()=>({zoom}),fit,
    zoom(factor){zoom=clamp(zoom/factor,1,3);transform()},
    inspect(enabled){inspecting=enabled;canvas.dataset.inspect=String(enabled);if(enabled)canvas.focus({preventScroll:true})},
    setOrbit(enabled){panning=enabled;canvas.dataset.orbit=String(enabled)},
    destroy(){
      disposed=true;
      clearMove();unsubscribe();events.abort();observer.disconnect();
      studio.destroy();board.remove();
    }
  };
}
