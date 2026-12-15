import {bindCanvasViews} from './bench-views.js?v=145';

export function mount(host,{getState,dispatch,t,labTime:clock,replay},simulate){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,d=3)=>value.toFixed(d).replace('.',en?'.':',');
  const seconds=value=>fmt(value)+' s';
  const q=selector=>host.querySelector(selector);
  const life=new AbortController();
  const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:life.signal});
  const names={heavy:tr('Bi thép','Steel ball'),balls:tr('Bi xốp','Foam ball'),feather:tr('Lông vũ','Feather')};
  const parts=['tube','heavy','light','lid','hose'];
  const labels=[tr('Lắp ống','Fit tube'),tr('Gắn bi thép','Load steel ball'),'',
    tr('Đậy nắp','Seal tube'),tr('Nối ống bơm','Connect pump')];
  const hints=[
    tr('Chọn ống thủy tinh để lắp vào đế có đệm hứng.','Select the glass tube to fit it onto the base.'),
    tr('Đặt bi thép lên chốt bên trái.','Place the steel ball on the left latch.'),
    tr('Gắn vật nhẹ vào chốt bên phải. Hai đáy vật phải ngang nhau.','Place the light object on the right latch. Align the two bottoms.'),
    tr('Đặt nắp có gioăng vào miệng ống.','Fit the cap and seal the tube.'),
    tr('Gắn đầu nối màu vàng vào van dưới chân ống.','Fit the gold connector to the valve at the base.')
  ];
  const help=tr('Chạm vào dụng cụ hoặc chọn từng bước lắp. Dùng phím lên, xuống để chỉnh độ cao.','Tap a part or use the assembly steps. Use the up and down arrows for height.');
  host.classList.add('newton-tube');
  host.innerHTML=`<div class="bench-split nt-layout">
    <section class="bench-scene">
      <div class="nt-bar">
        <b>${tr('Ống Newton','Newton tube')}</b>
        <span data-nt-pressure></span>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="nt-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${help}"></canvas>
        <div data-nt-loading role="status">${tr('Đang chuẩn bị ống Newton…','Preparing the Newton tube…')}</div>
      </div>
      <div class="nt-play">
        <button type="button" data-nt-next disabled></button>
        <button type="button" data-nt-release hidden>${tr('Thả đồng thời','Drop both')}</button>
        <button type="button" data-practice-pause hidden></button>
        <button type="button" data-nt-pump hidden></button>
        <button type="button" data-nt-reset hidden>${tr('Đặt lại','Reset')}</button>
        <select data-nt-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(r=>`<option value="${r}">${String(r).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
        <label><input type="checkbox" data-nt-loop> ${tr('Lặp lại','Loop')}</label>
        <input type="range" data-nt-scrub min="0" max="1000" value="0" aria-label="${tr('Tua thời gian','Scrub time')}">
      </div>
      <div class="nt-meters">
        <div><span data-nt-heavy></span><strong data-nt-time="heavy"></strong></div>
        <div><span data-nt-light></span><strong data-nt-time="light"></strong></div>
        <div><span>${tr('Chênh lệch','Difference')} Δt</span><strong data-nt-delta></strong></div>
      </div>
      <div role="status" class="nt-message"></div>
    </section>
    <section class="nt-settings">
      <h2></h2>
      <fieldset><legend>${tr('Cặp vật thả','Object pair')}</legend>
        <div class="nt-pairs">${['balls','feather'].map(key=>`<button type="button" data-nt-pair="${key}">${tr('Bi thép','Steel')} + ${names[key].toLowerCase()}</button>`).join('')}</div>
        <small data-nt-pair-note></small>
      </fieldset>
      <div class="nt-height">
        <label for="nt-height">${tr('Độ cao thả','Release height')}</label>
        <div><input id="nt-height" type="number" min="20" max="200" step="5" inputmode="numeric"> cm</div>
        <input type="range" data-nt-range min="20" max="200" step="5" aria-label="${tr('Độ cao thả (cm)','Release height (cm)')}">
      </div>
      <div class="nt-progress"><b>${tr('Lắp dụng cụ','Assembly')}</b><span data-nt-count></span></div>
      <ol>${parts.map((part,i)=>`<li><button type="button" data-nt-part="${part}"><i>${i+1}</i><span></span></button></li>`).join('')}</ol>
      <button type="button" data-nt-disassemble>${tr('Tháo bộ dụng cụ','Disassemble')}</button>
    </section>
  </div>`;
  const buttons=parts.map(id=>q('[data-nt-part='+id+']'));
  const pairs=Array.from(host.querySelectorAll('[data-nt-pair]'));
  const next=q('[data-nt-next]'),drop=q('[data-nt-release]'),pump=q('[data-nt-pump]');
  const pause=q('[data-practice-pause]'),reset=q('[data-nt-reset]'),remove=q('[data-nt-disassemble]');
  const speed=q('[data-nt-speed]'),loop=q('[data-nt-loop]'),scrub=q('[data-nt-scrub]');
  const quality=q('[data-practice-quality]'),loading=q('[data-nt-loading]');
  const height=q('#nt-height'),slider=q('[data-nt-range]'),note=q('.nt-message');
  const timerA=q('[data-nt-time=heavy]'),timerB=q('[data-nt-time=light]'),delta=q('[data-nt-delta]');
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const options={quality:'auto'};
  let shown,sim,view,epoch,elapsed=0,frame=0,running=false;
  function guide(){
    const {stage,phase,vacuum}=shown;
    if(stage<5)return hints[stage];
    if(phase==='ready')return vacuum
      ?tr('Đã hút chân không. Hai vật có khối lượng khác nhau sẽ chạm đáy lúc nào?','Vacuum ready. When will the two different masses land?')
      :tr('Thả trong không khí, ghi số đo, rồi hút chân không và thả lại từ cùng độ cao.','Drop in air, record the reading, then evacuate the tube and repeat at the same height.');
    if(phase==='done'&&elapsed<sim.duration)return tr('Đang xem lại. Khi ghi số đo, sổ tay sẽ lưu thời gian chạm đáy của cả hai vật.','Reviewing the drop. Recording saves both final impact times.');
    if(phase==='falling')return tr('So sánh vị trí hai vật tại cùng thời điểm. Kéo thanh thời gian để xem chậm từng đoạn.','Compare positions at the same instant. Drag the timeline to examine the fall.');
    return vacuum
      ?tr('Hai vật chạm đáy cùng lúc. Trong chân không, gia tốc rơi g không phụ thuộc khối lượng.','Both landed together. In vacuum, gravitational acceleration is independent of mass.')
      :tr('Bi thép chạm trước. Sức cản không khí làm vật nhẹ chậm đi rõ hơn. Hãy thử lại trong chân không.','Steel landed first. Air resistance slows the lighter object more here. Repeat in vacuum.');
  }
  function draw(){
    const loaded=shown.stage>=3,started=shown.phase!=='ready';
    const reading=time=>loaded&&started?seconds(Math.min(elapsed,time)):'—';
    text(timerA,reading(sim.heavyTime));text(timerB,reading(sim.lightTime));
    text(delta,started&&elapsed>=sim.duration?seconds(sim.deltaS):'—');
    scrub.value=String(Math.round(1000*elapsed/sim.duration));
    scrub.setAttribute('aria-valuetext',seconds(elapsed));
    view?.show(shown,sim,elapsed);
  }
  function tick(now){
    frame=0;
    if(!running||life.signal.aborted)return;
    elapsed=Math.min(sim.duration,Math.max(0,(now-epoch)/1000));
    if(elapsed>=sim.duration){
      if(!dispatch({type:'finish',elapsedS:sim.duration})){running=false;draw()}
    }else{
      draw();frame=clock.requestAnimationFrame(tick);
    }
  }
  function sync(){
    const {phase,stage,pair,heightCm,vacuum}=shown;
    const active=phase==='falling',ready=stage===5,feather=pair==='feather';
    const object=names[pair];
    host.dataset.ntStep=stage;host.dataset.ntPhase=phase;
    labels[2]=tr('Gắn '+object.toLowerCase(),'Load '+object.toLowerCase());
    text(q('[data-nt-count]'),stage+' / 5');
    text(q('[data-nt-pressure]'),(vacuum?tr('Chân không','Vacuum'):tr('Không khí','Air'))+' · '+fmt(sim.pressureKPa,vacuum?0:1)+' kPa');
    text(q('[data-nt-heavy]'),names.heavy+' · '+fmt(sim.massHeavyG,0)+' g');
    text(q('[data-nt-light]'),object+' · '+fmt(sim.massLightG,1)+' g');
    text(q('[data-nt-pair-note]'),(feather?tr('Lông vũ có diện tích cản lớn.','The feather has a large drag area.'):tr('Hai bi có cùng đường kính 3 cm.','Both balls are 3 cm across.'))+
      (stage>=3?tr(' Đổi cặp sẽ mở ống để thay vật.','Changing pairs opens the tube.'):''));
    for(const button of pairs){
      button.disabled=active;button.setAttribute('aria-pressed',String(button.dataset.ntPair===pair));
    }
    height.disabled=slider.disabled=active;height.value=slider.value=heightCm;
    buttons.forEach((button,i)=>{
      button.disabled=!view||active||i<stage;
      button.setAttribute('aria-current',i===stage?'step':'false');
      text(button.firstElementChild,i<stage?'✓':String(i+1));text(button.lastElementChild,labels[i]);
    });
    next.hidden=ready;next.disabled=!view;
    if(!ready)text(next,(stage+1)+'/5 · '+labels[stage]);
    pump.hidden=!ready||active;text(pump,vacuum?tr('Nạp không khí','Let air in'):tr('Hút chân không','Pump out air'));
    drop.hidden=!ready||active;drop.disabled=pump.disabled=!view;
    text(drop,phase==='done'?tr('Thả lại','Drop again'):tr('Thả đồng thời','Drop both'));
    pause.hidden=!active;pause.setAttribute('aria-pressed',String(clock.paused));
    text(pause,clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause'));
    reset.hidden=phase==='ready';remove.disabled=stage===0||active;
    scrub.disabled=phase==='ready'||!view;loop.disabled=!ready;
    text(note,guide());
  }
  function paint(state){
    shown=state;sim=simulate(state);
    if(state.phase!=='falling'){
      clock.cancelAnimationFrame(frame);frame=0;running=false;
      if(clock.paused)clock.pause(false);
      elapsed=state.phase==='done'?sim.duration:0;
    }else if(!running&&view){
      running=true;epoch=clock.performance.now();elapsed=0;frame=clock.requestAnimationFrame(tick);
    }
    sync();draw();
  }
  function setting(key,value){
    if(getState()[key]===value)return;
    replay.stop();dispatch({type:'setting',key,value});
  }
  function act(part){
    if(!view||shown.phase==='falling')return;
    const {stage,vacuum}=getState();
    if(stage<5&&part!==parts[stage]){
      text(note,tr('Bước '+(stage+1)+' trước nhé. ','First complete step '+(stage+1)+'. ')+hints[stage]);
      return;
    }
    if(part==='pump')setting('vacuum',!vacuum);
    else if(part==='release')dispatch({type:'release'});
    else if(stage<5)dispatch({type:'attach',part});
  }
  buttons.forEach((button,i)=>on(button,'click',()=>act(parts[i])));
  pairs.forEach(button=>on(button,'click',()=>setting('pair',button.dataset.ntPair)));
  on(next,'click',()=>act(parts[getState().stage]));
  on(drop,'click',()=>act('release'));on(pump,'click',()=>act('pump'));
  on(pause,'click',()=>{clock.pause(!clock.paused);sync()});
  on(reset,'click',()=>{replay.stop();dispatch({type:'reset'})});
  on(remove,'click',()=>{replay.stop();dispatch({type:'disassemble'})});
  on(height,'change',()=>{
    if(!height.value||!height.checkValidity()){
      height.value=getState().heightCm;text(note,tr('Chọn từ 20 đến 200 cm, mỗi vạch 5 cm.','Choose 20 to 200 cm in steps of 5 cm.'));
    }else setting('heightCm',height.valueAsNumber);
  });
  on(height,'keydown',e=>{if(e.key==='Enter')height.blur()});
  // Preview the full drag locally. Commit a single event and undo step on release.
  on(slider,'input',()=>{
    if(running)return;
    const draft={...getState(),heightCm:slider.valueAsNumber,phase:'ready'};
    height.value=draft.heightCm;
    view?.show(draft,simulate(draft),0);
  });
  on(slider,'change',()=>{
    const value=slider.valueAsNumber;
    if(value!==getState().heightCm)setting('heightCm',value);
    else{sync();draw()}
  });
  on(slider,'pointercancel',()=>{sync();draw()});
  on(host,'keydown',event=>{
    if(!event.target.matches('[data-practice-canvas]')||running)return;
    const key=event.key;
    if(!['ArrowUp','ArrowDown','Enter',' '].includes(key))return;
    event.stopPropagation();event.preventDefault();
    if(key.startsWith('Arrow'))setting('heightCm',Math.min(200,Math.max(20,getState().heightCm+(key==='ArrowUp'?5:-5))));
    else if(!event.repeat)act(parts[shown.stage]||'release');
  });
  on(scrub,'input',()=>{
    if(shown.phase==='ready')return;
    elapsed=sim.duration*scrub.valueAsNumber/1000;
    if(running){clock.pause(true);epoch=clock.performance.now()-elapsed*1000}
    sync();draw();
  });
  on(loop,'change',()=>{
    const requested=loop.checked,s=getState();
    if(requested&&s.phase==='done'&&!replay.ready){
      const before={...s,phase:'ready'};
      replay.accepted(before,{...before,phase:'falling'},{type:'release'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  speed.value=String(clock.speed);on(speed,'change',()=>clock.setSpeed(+speed.value));
  try{
    const stored=localStorage.getItem('quanh-3d-quality-v1');
    if(['fhd','4k'].includes(stored))options.quality=stored;
  }catch{}
  quality.value=options.quality;
  on(quality,'change',()=>{
    options.quality=quality.value;
    try{localStorage.setItem('quanh-3d-quality-v1',options.quality)}catch{}
    view?.resize();
  });
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  bindCanvasViews(host,life,{
    async load(mode){
      const build=mode==='2d'?(await import('./newton-tube-plan.js?v=146')).buildPlan:
        (await import('./newton-tube-three.js?v=146')).build;
      return canvas=>build({canvas,en,options,getState,act,setting});
    },
    activate(nextView,first){
      view=nextView;quality.hidden=!view.spatial;loading.hidden=true;
      if(first)paint(getState());else{sync();draw()}
    },
    failed(error){text(loading,tr('Không mở được dụng cụ. Hãy tải lại trang.','Unable to load the bench.'));console.error(error)}
  });
  return {paint,destroy(){life.abort();clock.cancelAnimationFrame(frame);view=null}};
}
