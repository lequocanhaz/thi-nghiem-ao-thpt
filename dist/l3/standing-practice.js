import {standingModel,standingSample,standingFrame,slowFactor,maxFrequency,probeValue} from './standing-model.js?v=129';
import {axis,top,span,screenH,screenW,drawScale,drawGraph,portAt,fmt} from './standing-draw.js?v=130';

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
      <span class="sw-preview">${t(['Tắt nguồn','Power off'])}</span>
      <span data-sw-rate hidden></span>
    </div>
    <div class="sw-steps">
      <div class="sw-index">
        <b data-sw-step></b>
        <progress data-sw-progress max="5" value="1" aria-label="${t(['Bước thực hành','Experiment step'])}"></progress>
      </div>
      <span data-sw-hint role="status" aria-atomic="true"></span>
      <button type="button" data-sw-assemble title="${t(['Nối cả hai dây, giữ máy phát tắt','Connect both leads and leave power off'])}">${t(['Lắp mẫu','Quick setup'])}</button>
    </div>
    <div class="sw-cables">
      ${['source','driver'].map((key,i)=>{
        const device=t(i?['Bộ rung','Vibrator']:['Máy phát','Generator']);
        return '<div><b>'+device+'</b>'+['red','black'].map((c,k)=>{
          const name=t(k?['Đen','Black']:['Đỏ','Red']);
          return '<button type="button" data-sw-jack="'+key+'-'+c+'" aria-label="'+device+' · '+name+'">'+name+'</button>';
        }).join('')+'</div>';
      }).join('')}
      <span data-sw-circuit></span>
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
        <div class="sw-tuning">
          <label class="sw-hz">${t(['Tần số máy phát','Drive frequency'])}
            <span><input type="number" inputmode="numeric" data-sw-hz min="1" max="${maxFrequency}" step="1"> Hz</span>
          </label>
          <div class="sw-band"><span>1</span>
            <input data-sw-frequency type="range" min="1" max="${maxFrequency}" step="1" aria-label="${t(['Tần số (Hz)','Frequency (Hz)'])}">
            <span>1000 Hz</span>
          </div>
          <small data-sw-tuning></small>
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
      <label class="sw-components"><input type="checkbox" data-sw-components>
        <span>${t(['Sóng tới','Incident'])} ←</span>
        <span>${t(['Phản xạ','Reflected'])} →</span>
      </label>
      <span data-sw-tip role="status"></span>
    </div>
    <details class="sw-fittings"><summary>${t(['Lắp dụng cụ','Set up equipment'])}</summary>
      ${['driver','part','probe'].map((k,i)=>'<button type="button" data-sw-fit="'+k+'">'+t([['Bộ rung','Vibrator'],['Kẹp đầu','End clamp'],['Đầu dò','Probe']][i])+'</button>').join('')}
      <p>${t(['Đo từ đầu trên. Li độ dương hướng trái trên dây và hướng xuống trên lò xo. Biên độ hiển thị được phóng đại. Đồ thị đo từ đầu trên xuống. Sóng tới từ bộ rung đi về x = 0 và phản xạ ngược pha ở đầu cố định. Kéo núm máy phát để đổi tần số. Các nút n chọn nhanh tần số cộng hưởng.','Measure from the top. Positive displacement points left on the string and down on the spring. Displacements are magnified. The incident wave from the vibrator travels towards x = 0 and reflects there with a phase reversal. Drag the generator dial to tune the frequency. The n buttons select resonances.'])}</p>
    </details>
  </section></div>`;
  const diagram=host.querySelector('.sw-diagram'),kit=diagram.firstElementChild;
  const q=selector=>host.querySelector(selector);
  const surface=q('.sw-surface'),guide=q('.sw-guide'),graph=q('.sw-graph canvas');
  const meters=[...kit.querySelectorAll('.sw-metrics strong')];
  const labels=q('[data-sw-labels]'),tip=q('[data-sw-tip]');
  const components=q('[data-sw-components]'),rate=q('[data-sw-rate]');
  const u=q('[data-sw-u]'),amp=q('[data-sw-amp]'),xOut=q('[data-sw-X]'),len=q('[data-sw-L]');
  const frequency=q('[data-sw-frequency]'),hz=q('[data-sw-hz]'),tuning=q('[data-sw-tuning]');
  const media=q('.sw-media'),graphBox=graph.parentElement;
  let shell=null,spatial=false,shown=true;
  const controls=[...kit.querySelectorAll('[data-sw-fit],[data-sw-mode],[data-sw-medium]')];
  const modes=controls.filter(b=>b.dataset.swMode);
  const input={length:q('[data-sw-length]'),probeX:q('[data-sw-probe]')};
  let state=getState(), running=false,cycles=0,stamp=0,frame=0,repeat=false,wide=false;
  let cyclesPerSecond=0,lastUI=-Infinity,lastState=null,lastSpeed=0;
  let renderer=null,callback=()=>{},gesture=null,preview=null;
  const jacks=[...kit.querySelectorAll('[data-sw-jack]')],info=q('[data-sw-circuit]');
  const steps=q('.sw-steps'),step=q('[data-sw-step]'),progress=q('[data-sw-progress]');
  const hint=q('[data-sw-hint]'),assemble=q('[data-sw-assemble]');
  const missingFit=s=>['driver','part','probe'].find(k=>!s[k]);
  const empty=s=>s.red===false&&s.black===false&&!missingFit(s)&&!s.running;
  let pending=null,probeCenter=null;
  function guideStep(count,note){
    const missing=missingFit(state);
    const index=missing?1:count<2?count+1:!state.running?3:state.read?5:4;
    put(step,t(['Bước ','Step '])+index+'/5');
    progress.value=index;
    assemble.hidden=!empty(state);
    assemble.disabled=Boolean(pending);
    steps.dataset.error=String(Boolean(note));
    if(note)return put(hint,note);
    if(pending){
      const [device,colour]=pending.split('-');
      const terminal=t(colour==='red'?['cọc đỏ','red terminal']:['cọc đen','black terminal']);
      const target=t(device==='source'?['bộ rung','vibrator']:['máy phát','generator']);
      return put(hint,t(['Chọn '+terminal+' trên '+target+'.','Select the '+terminal+' on the '+target+'.']));
    }
    if(missing){
      const part=q('[data-sw-fit="'+missing+'"]').textContent;
      return put(hint,t(['Trong Lắp dụng cụ, chọn '+part+'.','Under Set up equipment, select '+part+'.']));
    }
    if(count<2)return put(hint,t(state.red===false?
      ['Chọn cọc đỏ trên máy phát, rồi cọc đỏ trên bộ rung.','Select the red terminal on the generator, then red on the vibrator.']:
      ['Chọn cọc đen trên máy phát, rồi cọc đen trên bộ rung.','Select the black terminal on the generator, then black on the vibrator.']));
    if(!state.running)return put(hint,t(['Đã nối đủ hai dây. Bấm Chạy để bật máy phát.','Both leads connected. Select Play to start the generator.']));
    const sample=standingSample(state);
    if(state.read)return put(hint,'A = '+num(sample.amplitude)+' cm · x = '+num(sample.position*100)+' cm. '+
      t(['Bấm Ghi số đo để lưu.','Select Record reading to save.']));
    const action=Number.isInteger(sample.halfWaves)?
      'n = '+sample.halfWaves+'. '+t(['Kéo vòng cam rồi bấm Đọc số.','Move the orange ring, then select Read.']):
      t(['Ngoài cộng hưởng. Chọn bậc n hoặc bấm Đọc số.','Off resonance. Choose a harmonic n or select Read.']);
    put(hint,num(sample.frequency)+' Hz · '+action);
  }
  function wires(note){
    const next=pending?.replace(/^(source|driver)/,s=>s==='source'?'driver':'source');
    for(const b of jacks){
      const id=b.dataset.swJack,connected=state[id.split('-')[1]]!==false;
      b.dataset.connected=String(connected);
      b.setAttribute('aria-pressed',String(id===pending||connected));
      b.dataset.selected=String(id===pending);
      b.dataset.next=String(id===next);
    }
    const count=Number(state.red!==false)+Number(state.black!==false);
    guideStep(count,note);
    put(info,note||t(pending?['Chọn cọc cùng màu ở thiết bị kia.','Select the matching terminal on the other device.']:
      !count?['Nối hai cặp cọc cùng màu.','Connect both matching pairs.']:
      count===1?(state.red?['Nối thêm hai cọc đen.','Connect the black terminals.']:['Nối thêm hai cọc đỏ.','Connect the red terminals.']):
      !state.running?['Đã nối đủ. Bấm Chạy.','Connected. Select Play.']:['Đã nối đủ hai dây.','Both leads connected.']));
    info.dataset.error=String(Boolean(note));
  }
  on(assemble,'click',()=>{
    if(pending||!empty(getState()))return;
    // Wire through the same validated actions as manual assembly. Never toggle
    // an existing lead, reset a setting or power up the generator.
    for(const colour of ['red','black']){
      if(getState()[colour]!==false||!operate({type:'wire',from:'source-'+colour,to:'driver-'+colour}))break;
    }
  });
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
  function draw(animated=false){
    const s=preview||state;
    const a=standingFrame(s,cycles-.25);
    if(preview&&preview.probeX!==state.probeX&&a.plotSpan<1){
      const original=standingSample(state);
      if(a.fraction>=original.plotStart&&a.fraction<=original.plotStart+original.plotSpan)
        a.plotStart=original.plotStart;
    }
    // Freeze to one physical profile whenever the run or the probe is stopped.
    const exposure=running&&s.running&&s.part&&s.medium!=='spring'
      ? Math.min(1,a.frequency/25)*Math.min(1,labTime.speed*2) : 0;
    if(renderer)renderer(s,a,shown,pending,wide,components.checked,exposure);
    else{
      probeCenter=drawScale(guide,s,a,labels.checked,t,en,pending,gesture,exposure);
      if(shown)drawGraph(graph,s,a,en,wide,false,components.checked);
    }
    // Limit text layout, never the motion or the sampling clock.
    const now=performance.now();
    if(animated!==true||s!==lastState||now-lastUI>=50){
      put(u,s.running&&s.probe?num(a.u(a.fraction))+' cm':'—');
      lastUI=now;
    }
    if(s===lastState&&lastSpeed===labTime.speed)return;
    lastState=s;lastSpeed=labTime.speed;
    cyclesPerSecond=a.frequency*slowFactor(s);
    put(amp,s.running&&s.probe?num(a.amplitude)+' cm':'—');
    put(xOut,num(a.position*100)+' cm');
    put(len,num(s.length)+' cm');
    put(meters[0],num(a.frequency)+' Hz');
    if(s.medium){
      frequency.value=Math.round(a.frequency);
      frequency.setAttribute('aria-valuetext',num(a.frequency)+' Hz');
      if(document.activeElement!==hz||s!==state)hz.value=Number.isInteger(a.frequency)?a.frequency:'';
      hz.placeholder=num(a.frequency);
      const resonant=Number.isInteger(a.halfWaves);
      put(tuning, (resonant?t(['Cộng hưởng','Resonance'])+' · n = '+a.halfWaves:
        t(['Ngoài cộng hưởng','Off resonance']))+
        (a.plotSpan<1?t([' · Đồ thị phóng to quanh đầu dò',' · Plot magnified near probe']):''));
      for(const b of modes)b.setAttribute('aria-pressed',String(s.frequency===undefined&&s.mode===Number(b.dataset.swMode)));
    }
    put(meters[1],num(a.wavelength*100)+' cm');
    put(meters[2],s.running?a.nodes+' · '+a.antinodes:'—');
    rate.hidden=!s.running;
    if(s.running)put(rate,t(['Chậm ','Slow '])+num(1/(slowFactor(s)*lastSpeed))+'×');
  }
  function tick(now){
    cycles+=Math.max(0,now-stamp)*.001*cyclesPerSecond;
    stamp=now;
    if(cycles>=3){if(repeat)cycles%=3;else cycles=3;}
    draw(cycles<3);
    if(cycles>=3){
      play(false);
      put(tip,t(['Đã chạy 3 chu kì. Chọn Lặp rồi Chạy để quan sát liên tục.','Three cycles complete. Select Loop and Play for continuous motion.']));
    }else frame=labTime.requestAnimationFrame(tick);
  }
  function play(on){
    if(frame)labTime.cancelAnimationFrame(frame);
    running=on;frame=0;
    if(on){
      if(cycles>=3){
        cycles=0;
        put(tip,t(['Kéo vòng cam đến nút hoặc bụng rồi chọn Đọc số.','Drag the ring to a node or antinode, then select Read.']));
      }
      stamp=labTime.performance.now();frame=labTime.requestAnimationFrame(tick);
    }
    if(!on)draw();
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
    if(next.medium!==state.medium||!next.running)cycles=0;
    if(next.medium!==state.medium||(pending&&next[pending.split('-')[1]]!==false))pending=null;
    state=next;
    wires();
    q('.sw-preview').hidden=state.running;
    q('.sw-tuning').hidden=!state.medium;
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
    const missing=missingFit(state);
    if(missing)q('.sw-fittings').open=true;
    put(tip,t(missing?['Cần lắp đủ bộ rung, kẹp đầu và đầu dò.','Fit the vibrator, clamp and probe.']:
      state.read?['Đã đọc biên độ. Chọn Ghi số đo để lưu.','Amplitude captured. Select Record to save.']:
      state.red===false||state.black===false?['Nối hai cặp cọc đỏ và đen trước khi bật máy.','Connect the red and black leads before starting.']:
      !state.running?['Bật máy phát hoặc chọn Chạy, sau đó kéo vòng cam.','Select Play, then drag the orange ring.']:
      ['Kéo vòng cam đến nút hoặc bụng rồi chọn Đọc số.','Drag the ring to a node or antinode, then select Read.']));
    draw();
  }
  function setting(key,value){
    if(value!==getState()[key]||(key==='mode'&&getState().frequency!==undefined))return dispatch({type:'setting',key,value});
    return true;
  }
  function showPreview(key,value){
    preview={...state,[key]:value};
    if(key==='mode')delete preview.frequency;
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
  on(frequency,'input',()=>showPreview('frequency',Number(frequency.value)));
  on(frequency,'change',()=>{
    if(!setting('frequency',Number(frequency.value))||preview)paint(getState());
  });
  on(frequency,'pointercancel',()=>paint(getState()));
  function commitHz(){
    const value=hz.valueAsNumber;
    if(!Number.isFinite(value)){
      hz.value=Number.isInteger(standingSample(state).frequency)?standingSample(state).frequency:'';
      return;
    }
    const next=clamp(Math.round(value),1,maxFrequency);
    hz.value=next;
    setting('frequency',next);
  }
  on(hz,'change',commitHz);
  on(hz,'keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();commitHz();hz.blur();}
  });
  on(labels,'change',draw);
  on(components,'change',()=>{
    if(components.checked&&!shown)shell.querySelector('[data-practice-graph]').click();
    draw();
  });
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
      const delta=x-g.x+g.y-y;
      if(g.hz!==undefined)showPreview('frequency',clamp(g.hz+Math.round(delta*4),1,maxFrequency));
      else showPreview('mode',clamp(g.mode+Math.round(delta/26),1,6));
    }else if(g.kind==='probe'){
      const r=graph.getBoundingClientRect();
      const f=g.el===graph?g.sample.plotStart+clamp(((e.clientX-r.x)*480/r.width-56)/396,0,1)*g.sample.plotSpan:(y-top)/span+g.offset;
      const value=clamp(f,0,1);
      showPreview('probeX',g.grab&&Math.hypot(x-g.x,y-g.y)<2?state.probeX:
        probeValue(state,value));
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
    gesture={el,id:e.pointerId,kind,x,y,mode:state.mode,hz:state.medium?Math.round(standingSample(state).frequency):undefined,sample:standingSample(state),port,offset,grab};
    el.setPointerCapture(e.pointerId);
    pointer(e);
  }
  function end(e){
    if(!gesture||gesture.id!==e.pointerId)return;
    const {kind,mode,hz,port,x,y}=gesture;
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
    if(commit&&kind==='dial'){
      const click=Math.hypot(locate(e).x-x,locate(e).y-y)<4;
      if(hz!==undefined)setting('frequency',click?Math.min(maxFrequency,hz+1):preview.frequency);
      else setting('mode',click?mode%6+1:preview.mode);
    }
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
      setting('probeX',clamp(Math.round(state.probeX)+(event.shiftKey?100:10)*(['ArrowUp','ArrowLeft'].includes(event.key)?-1:1),0,1000));
    }
  });
  return {paint,kit,surface,draw,togglePower,togglePlayback,getMotion:()=>({running}),
    onMotionChange(fn){callback=fn;},setReplay(on){repeat=on;},
    connectView(view,stage){
      shell=view;
      stage.before(media,steps);
      on(view.querySelector('[data-practice-speed]'),'change',()=>queueMicrotask(draw));
    },
    setSpatialMode(enabled){
      spatial=enabled;
      if(enabled)shell.querySelector('.practice-auxiliary').before(kit);
      else diagram.append(kit);
      graphBox.hidden=enabled||!shown;
      draw();
    },
    setGraph(show,widen){shown=show;wide=widen;graphBox.hidden=spatial||!show;draw();},
    dockedPlot:()=>true,graph,labels,en,
    attach(render){renderer=render;if(render)draw();},
    jack,drop:()=>{pending=null;wires();draw();},
    change:setting,preview:showPreview,cancel:()=>paint(getState()),
    destroy(){events.abort();if(frame)labTime.cancelAnimationFrame(frame);}
  };
}
export const standingPractice={...standingModel,mount};
