import {standingModel,standingSample} from './standing-model.js?v=126';
import {axis,top,span,screenH,screenW,drawScale,drawGraph,portAt,fmt} from './standing-draw.js?v=126';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const put=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
function mount(host,{getState,dispatch,t,labTime}){
  const en=t(['vi','en'])==='en',num=n=>fmt(n,en);
  const events=new AbortController();
  const on=(el,type,cb)=>el.addEventListener(type,cb,{signal:events.signal});
  host.classList.add('practice-standing');
  host.innerHTML=`<div class="sw-diagram"><section class="sw-kit">
    <div class="sw-media" role="group" aria-label="${t(['Môi trường truyền sóng','Wave medium'])}">
      <button type="button" data-sw-medium="string">${t(['Dây','String'])}</button>
      <button type="button" data-sw-medium="spring">${t(['Lò xo','Spring'])}</button>
      <span class="sw-kind"></span>
      <span class="sw-preview">${t(['Xem trước','Preview'])}</span>
    </div>
    <div class="sw-cables">
      ${['source','driver'].map((key,i)=>{
        const device=t(i?['Bộ rung','Vibrator']:['Máy phát','Generator']);
        return '<div><b>'+device+'</b>'+['red','black'].map((c,k)=>{
          const name=t(k?['Đen','Black']:['Đỏ','Red']);
          return '<button type="button" data-sw-jack="'+key+'-'+c+'" aria-label="'+device+' · '+name+'">'+name+'</button>';
        }).join('')+'</div>';
      }).join('')}
      <span role="status" data-sw-circuit></span>
    </div>
    <div class="sw-main">
      <div class="sw-window"><div class="sw-surface">
        <canvas class="sw-guide" width="1620" height="2334" role="img"></canvas>
      </div></div>
      <div class="sw-panel">
        <div class="sw-metrics">
          ${[['Tần số','Frequency'],['Bước sóng','Wavelength'],['Nút · Bụng','Nodes · Antinodes']].map(pair=>'<div><span>'+t(pair)+'</span><strong></strong></div>').join('')}
        </div>
        <div class="sw-graph">
          <div><b>${t(['Li độ u (cm)','Displacement (cm)'])}</b><span>${t(['Vị trí x (cm)','Position (cm)'])}</span></div>
          <canvas width="1440" height="624" aria-label="${t(['Li độ theo vị trí, kéo để đặt đầu dò','Displacement versus position, drag to position the probe'])}"></canvas>
        </div>
        <div class="sw-mode" role="group" aria-label="${t(['Bậc dao động','Harmonic'])}">
          <b>${t(['Bậc n','Mode n'])}</b>
          ${[1,2,3,4,5,6].map(n=>'<button type="button" data-sw-mode="'+n+'">'+n+'</button>').join('')}
        </div>
        <label>${t(['Chiều dài L','Length L'])} <b data-sw-L></b>
          <input data-sw-length type="range" min="50" max="200" step="1"></label>
        <label>${t(['Vị trí đầu dò x','Probe position x'])} <b data-sw-X></b>
          <input data-sw-probe type="range" min="0" max="1000" step="1"></label>
        <div class="sw-probe-read">
          <div>${t(['Li độ','Displacement'])}<strong data-sw-u></strong></div>
          <div>${t(['Biên độ','Amplitude'])}<strong data-sw-amp></strong></div>
          <button type="button" data-sw-read>${t(['Đọc số','Read'])}</button>
        </div>
      </div>
    </div>
    <div class="sw-bottom">
      <label><input type="checkbox" data-sw-labels checked> ${t(['Chú thích','Labels'])}</label>
      <span data-sw-tip role="status"></span>
    </div>
    <details class="sw-fittings"><summary>${t(['Lắp dụng cụ','Set up equipment'])}</summary>
      ${['driver','part','probe'].map((k,i)=>'<button type="button" data-sw-fit="'+k+'">'+t([['Bộ rung','Vibrator'],['Kẹp đầu','End clamp'],['Đầu dò','Probe']][i])+'</button>').join('')}
      <p>${t(['Đo từ đầu trên. Li độ dương hướng trái trên dây và hướng xuống trên lò xo. Biên độ hiển thị được phóng đại. Ở tốc độ 1×, mỗi chu kì kéo dài 2 giây trên màn hình.','Measure from the top. Positive displacement points left on the string and down on the spring. Displacements are magnified. At 1× one cycle takes two seconds on screen.'])}</p>
    </details>
  </section></div>`;
  const diagram=host.querySelector('.sw-diagram'),kit=diagram.firstElementChild;
  const q=selector=>host.querySelector(selector);
  const surface=q('.sw-surface'),guide=q('.sw-guide'),graph=q('.sw-graph canvas');
  const meters=[...kit.querySelectorAll('.sw-metrics strong')];
  const labels=q('[data-sw-labels]'),tip=q('[data-sw-tip]');
  const media=q('.sw-media'),graphBox=graph.parentElement;
  let shell=null,spatial=false,shown=true;
  const controls=[...kit.querySelectorAll('[data-sw-fit],[data-sw-mode],[data-sw-medium]')];
  const input={length:q('[data-sw-length]'),probeX:q('[data-sw-probe]')};
  let state=getState(), running=false,cycles=0,stamp=0,frame=0,repeat=false,wide=false;
  let renderer=null,callback=()=>{},gesture=null,preview=null;
  const jacks=[...kit.querySelectorAll('[data-sw-jack]')],info=q('[data-sw-circuit]');
  let pending=null,probeCenter=null;
  function wires(note){
    for(const b of jacks){
      const id=b.dataset.swJack,connected=state[id.split('-')[1]]!==false;
      b.dataset.connected=String(connected);
      b.setAttribute('aria-pressed',String(id===pending||connected));
      b.dataset.selected=String(id===pending);
    }
    const count=Number(state.red!==false)+Number(state.black!==false);
    put(info,note||t(pending?['Chọn cọc cùng màu ở thiết bị kia.','Select the matching terminal on the other device.']:
      !count?['Nối hai cặp cọc cùng màu.','Connect both matching pairs.']:
      count===1?(state.red?['Nối thêm hai cọc đen.','Connect the black terminals.']:['Nối thêm hai cọc đỏ.','Connect the red terminals.']):
      !state.running?['Đã nối đủ. Bấm Chạy.','Connected. Select Play.']:['Đã nối đủ hai dây.','Both leads connected.']));
    info.dataset.error=String(Boolean(note));
  }
  function operate(action){
    if(dispatch(action))return true;
    const error=standingModel.apply(getState(),action).message;
    if(error)wires(t(error));
    return false;
  }
  function jack(id,target){
    if(id===pending&&!target){pending=null;wires();draw();return;}
    if(!target&&!pending&&state[id.split('-')[1]]===false){
      pending=id;wires();draw();return;
    }
    const from=target?id:pending||id;
    const to=target||(pending?id:id.replace(/^(source|driver)/,s=>s==='source'?'driver':'source'));
    pending=null;
    operate({type:'wire',from,to});draw();
  }
  function draw(){
    const s=preview||state;
    const frequency=standingSample(s).frequency;
    // A slow-motion clock with a calibrated physical time for both media.
    const a=standingSample(s,cycles/frequency),f=s.probeX/1000;
    probeCenter=drawScale(guide,s,a,!!renderer,labels.checked,t,en,pending,gesture);
    if(shown)drawGraph(graph,s,a,en,wide,!!renderer);
    renderer?.(s,a,shown,pending);
    put(q('[data-sw-u]'),s.probe&&s.part?num(a.u(f))+' cm':'—');
    put(q('[data-sw-amp]'),s.probe&&s.part?num(a.amplitude)+' cm':'—');
    put(q('[data-sw-X]'),num(a.position*100)+' cm');
    put(q('[data-sw-L]'),num(s.length)+' cm');
    put(meters[0],num(a.frequency)+' Hz');
    put(meters[1],num(a.wavelength*100)+' cm');
    put(meters[2],a.nodes+' · '+a.antinodes);
  }
  function tick(now){
    cycles+=Math.max(0,now-stamp)/2000;stamp=now;
    if(cycles>=3){if(repeat)cycles%=3;else cycles=3;}
    draw();
    if(cycles>=3)play(false);else frame=labTime.requestAnimationFrame(tick);
  }
  function play(on){
    if(frame)labTime.cancelAnimationFrame(frame);
    running=on;frame=0;
    if(on){
      if(cycles>=3)cycles=0;
      stamp=labTime.performance.now();frame=labTime.requestAnimationFrame(tick);
    }
    callback();
  }
  function togglePlayback(){
    if(running){play(false);return;}
    if(!getState().running&&!operate({type:'power'}))return;
    play(true);
  }
  function togglePower(){
    if(getState().running)operate({type:'power'});
    else togglePlayback();
  }
  function paint(next){
    preview=null;
    if(next.medium!==state.medium||next.mode!==state.mode||next.length!==state.length||!next.running)cycles=0;
    if(next.medium!==state.medium)pending=null;
    state=next;
    wires();
    q('.sw-preview').hidden=state.running;
    if(!state.running&&running)play(false);
    const medium=state.medium||'string';
    kit.dataset.medium=medium;media.dataset.medium=medium;
    const kind=t(medium==='spring'?['Sóng dọc','Longitudinal']:['Sóng ngang','Transverse']);
    const speed=standingSample(state).speed;
    put(q('.sw-kind'),kind+'  ·  '+num(speed)+' m/s');
    guide.setAttribute('aria-label',kind);
    for(const b of controls){
      const {swFit,swMode,swMedium}=b.dataset;
      b.setAttribute('aria-pressed',String(swFit?state[swFit]:swMode?state.mode===Number(swMode):medium===swMedium));
    }
    for(const [key,el] of Object.entries(input)){
      el.value=state[key];
      el.setAttribute('aria-valuetext',num(key==='probeX'?state.length*state.probeX/1000:state.length)+' cm');
    }
    const missing=['driver','part','probe'].find(k=>!state[k]);
    if(missing)q('.sw-fittings').open=true;
    put(tip,t(missing?['Cần lắp đủ bộ rung, kẹp đầu và đầu dò.','Fit the vibrator, clamp and probe.']:
      state.read?['Đã đọc biên độ. Chọn Ghi số đo để lưu.','Amplitude captured. Select Record to save.']:
      state.red===false||state.black===false?['Nối hai cặp cọc đỏ và đen trước khi bật máy.','Connect the red and black leads before starting.']:
      !state.running?['Bật máy phát hoặc chọn Chạy, sau đó kéo vòng cam.','Select Play, then drag the orange ring.']:
      ['Kéo vòng cam đến nút hoặc bụng rồi chọn Đọc số.','Drag the ring to a node or antinode, then select Read.']));
    draw();
  }
  function setting(key,value){
    if(value!==getState()[key])return dispatch({type:'setting',key,value});
    return true;
  }
  function showPreview(key,value){
    preview={...state,[key]:value};
    if(input[key])input[key].value=value;
    if(key==='mode')for(const b of controls){
      if(b.dataset.swMode)b.setAttribute('aria-pressed',String(Number(b.dataset.swMode)===value));
    }
    draw();
  }
  for(const [key,el] of Object.entries(input)){
    on(el,'input',()=>showPreview(key,Number(el.value)));
    on(el,'change',()=>{if(!setting(key,Number(el.value))||preview)paint(getState());});
    on(el,'pointercancel',()=>paint(getState()));
  }
  on(labels,'change',draw);
  on(host,'click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const {swMode,swMedium,swFit}=b.dataset;
    if(b.dataset.swJack)jack(b.dataset.swJack);
    if(swMedium&&swMedium!==state.medium)dispatch({type:'medium',value:swMedium});
    if(swMode)setting('mode',Number(swMode));
    if(swFit)dispatch({type:'fit',part:swFit});
    if(b.hasAttribute('data-sw-read')){
      if(operate({type:'read'}))play(false);
      else put(tip,t(standingModel.apply(state,{type:'read'}).message||['Vui lòng thử lại.','Please retry.']));
    }
  });
  function locate(e){
    const r=surface.getBoundingClientRect();
    return {x:(e.clientX-r.x)*screenW/r.width,y:(e.clientY-r.y)*screenH/r.height};
  }
  function pointer(e){
    const g=gesture;
    if(!g||e.pointerId!==g.id)return;
    const {x,y}=locate(e);
    if(g.kind==='port'){
      g.tx=x;g.ty=y;draw();
    }else if(g.kind==='dial'){
      const steps=Math.round((x-g.x+g.y-y)/26);
      showPreview('mode',clamp(g.mode+steps,1,6));
    }else if(g.kind==='probe'){
      const r=graph.getBoundingClientRect();
      const f=g.el===graph?((e.clientX-r.x)*480/r.width-56)/396:(y-top)/span+g.offset;
      showPreview('probeX',Math.round(clamp(f,0,1)*1000));
    }
  }
  function start(e){
    if(gesture||e.button!==0||e.defaultPrevented)return;
    const {x,y}=locate(e);
    const port=e.currentTarget===surface&&portAt(x,y);
    const kind=e.currentTarget===graph?'probe':port?'port':
      y>655&&y<740&&x>48&&x<262?x>194?'dial':'power':
      y>=top-27&&y<=top+span+25&&Math.abs(x-axis)<124?'probe':null;
    if(!kind)return;
    e.preventDefault();
    const el=e.currentTarget;
    const grab=el===surface&&kind==='probe'&&probeCenter&&Math.hypot(x-probeCenter.x,y-probeCenter.y)<21;
    const offset=grab?state.probeX/1000-(y-top)/span:0;
    gesture={el,id:e.pointerId,kind,x,y,mode:state.mode,port,offset};
    el.setPointerCapture(e.pointerId);
    pointer(e);
  }
  function end(e){
    if(!gesture||gesture.id!==e.pointerId)return;
    const {kind,mode,port,x,y}=gesture;
    const commit=e.type==='pointerup';
    if(commit)pointer(e);
    gesture=null;
    if(kind==='port'){
      const p=locate(e),target=portAt(p.x,p.y);
      if(commit&&target&&target!==port)jack(port,target);
      else if(commit&&Math.hypot(p.x-x,p.y-y)<21)jack(port);
      else draw();
    }
    if(commit&&kind==='power')togglePower();
    if(commit&&kind==='dial')setting('mode',preview.mode===mode?mode%6+1:preview.mode);
    if(commit&&kind==='probe')setting('probeX',preview.probeX);
    if(preview)paint(getState());
  }
  for(const el of [surface,graph]){
    on(el,'pointerdown',start);on(el,'pointermove',pointer);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(el,event,end);
  }
  on(surface,'keydown',event=>{
    if(event.defaultPrevented)return;
    if(event.key===' '){event.preventDefault();togglePlayback();}
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();
      setting('probeX',clamp(state.probeX+(event.shiftKey?100:10)*(['ArrowUp','ArrowLeft'].includes(event.key)?-1:1),0,1000));
    }
  });
  return {paint,kit,surface,draw,togglePower,togglePlayback,getMotion:()=>({running}),
    onMotionChange(fn){callback=fn;},setReplay(on){repeat=on;},
    connectView(view,stage){
      shell=view;
      stage.before(media);
    },
    setSpatialMode(enabled){
      spatial=enabled;
      if(enabled)shell.querySelector('.practice-auxiliary').before(kit);
      else diagram.append(kit);
      graphBox.hidden=enabled||!shown;
      draw();
    },
    setGraph(show,widen){shown=show;wide=widen;graphBox.hidden=spatial||!show;draw();},
    dockedPlot:()=>true,guide,graph,labels,
    attach(render){renderer=render;if(render)draw();},
    jack,drop:()=>{pending=null;wires();draw();},
    change:setting,preview:showPreview,cancel:()=>paint(getState()),
    destroy(){events.abort();if(frame)labTime.cancelAnimationFrame(frame);}
  };
}
export const standingPractice={...standingModel,mount};
