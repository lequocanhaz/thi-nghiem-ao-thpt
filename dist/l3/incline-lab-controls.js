import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';
import {current,plan} from './incline-lab-model.js?v=170';
import {format} from './pendulum-lab-panel.js?v=167';
import {steps as instructions} from './incline-lab-panel.js?v=170';

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const life=new AbortController();
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:life.signal});
  const q=k=>host.querySelector(k),ui=k=>q('[data-cm-'+k+']');
  const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const steps=instructions(en);
  const views=en?['Bench','Close-up','Graph','Room']:['Toàn bàn','Cận cảnh','Đồ thị','Phòng'];
  const fmt=(v,d)=>format(v,en,d);
  host.classList.add('collision-lab','pl-lab','sl-lab','il-lab');
  const config=[
    ['angle',tr('Góc nghiêng α','Inclination α'),'°',0,45],
    ['massG',tr('Khối lượng m','Block mass m'),'g',100,500],
    ['muS',tr('Ma sát nghỉ μₛ','Static friction μₛ'),'',0,80],
    ['muK',tr('Ma sát trượt μₖ','Kinetic friction μₖ'),'',0,80],
    ['gateA',tr('Cổng A','Gate A'),'cm',20,95],
    ['gateB',tr('Cổng B','Gate B'),'cm',20,95]
  ];
  host.innerHTML=`<div class="bench-split cm-shell pl-shell">
    <section class="bench-scene">
      <div class="cm-bar">
        <div class="cm-views" role="group" aria-label="${tr('Góc nhìn','View')}">
          ${['desk','close','meter','room'].map((v,i)=>`<button type="button" data-cm-view="${v}">${views[i]}</button>`).join('')}
        </div>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="cm-stage">
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm số xanh để lắp. Kéo tay cầm cam để chỉnh góc, di chuyển hai cổng rồi chạm khối trượt để thả. Mũi tên lên xuống chỉnh góc, phím cách lắp hoặc thả.','Tap the numbered part to fit. Drag the orange grip and both gates. Tap the block to release. Use Up or Down to adjust the angle and Space to fit or release.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng mặt phẳng nghiêng…','Building the inclined plane…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
        <div data-cm-transport hidden>
          <button type="button" data-cm-contact>${tr('Qua cổng','Gate')}</button>
          <button type="button" data-cm-reset>${tr('Về đầu','Rewind')}</button>
          <select data-cm-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}</select>
          <label><input type="checkbox" data-cm-loop> ${tr('Lặp','Loop')}</label>
          <div class="cm-time"><input type="range" data-cm-time min="0" max="1" step="any" value="0" aria-label="${tr('Tua thời gian','Scrub time')}"><output data-cm-clock></output></div>
        </div>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results hidden>
        <div class="nc-readings">
          <div><span data-cm-primary></span><strong data-cm-first></strong></div>
          <div><span data-cm-secondary></span><strong data-cm-second></strong></div>
          <div><span data-cm-metric></span><strong data-cm-value></strong></div>
        </div>
        <div class="il-forces">
          <span data-cm-weight></span><span data-cm-normal></span><span data-cm-friction></span>
        </div>
        <div class="nc-energy">
          <div><span>${tr('Động năng','Kinetic')}</span><i><em></em></i><output></output></div>
          <div><span>${tr('Thế năng','Potential')}</span><i><em></em></i><output></output></div>
          <div><span>${tr('Nhiệt năng','Heat')}</span><i><em></em></i><output></output></div>
        </div>
        <div class="nc-foot"><span data-cm-pass></span><span data-cm-total></span></div>
      </div>
      <div data-cm-save></div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="6" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((name,i)=>`<button type="button" data-cm-part="${i}"><b>${i+1}</b><span>${name}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        <div class="pl-presets">
          <button type="button" data-cm-smooth>${tr('Không ma sát','Frictionless')}</button>
          <button type="button" data-cm-rough>${tr('Có ma sát','With friction')}</button>
        </div>
        ${config.map(([key,label,unit,min,max])=>`<label data-pl-row="${key}"><span class="cm-summary">${label}<output></output></span>
          <input type="range" step="1" min="${min}" max="${max}" data-setting="${key}" aria-label="${label}"></label>`).join('')}
        <button type="button" data-cm-center>${tr('Đặt lại hai cổng','Reset both gates')}</button>
        <small data-cm-explain></small>
      </fieldset>
      <label class="nc-sound" data-cm-trace hidden><input type="checkbox" data-cm-trail checked> ${tr('Hiện các vectơ lực','Show force vectors')}</label>
      <div class="cm-actions">
        <button type="button" data-cm-defaults>${tr('Thông số gốc','Defaults')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),scrub=ui('time'),speed=ui('speed'),loop=ui('loop');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const fields=config.map(([key,,unit])=>{
    const el=q('[data-setting="'+key+'"]'),row=el.closest('label');
    return {key,unit,el,row,value:row.querySelector('output')};
  });
  const note=ui('note'),timer=ui('clock'),trail=ui('trail');
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-incline-motion-v1');
  on(ui('motion'),'change',()=>sync(false));
  const bars=[...host.querySelectorAll('.nc-energy em')],labels=[...host.querySelectorAll('.nc-energy output')];
  const first=ui('first'),second=ui('second'),metric=ui('value'),pass=ui('pass'),total=ui('total');
  let view,s,model,time=0,epoch=0,frame=0,playing=false,busy=false,previewState=null;
  function hint(value,error=false){
    write(note,value);note.classList.toggle('cm-error',error);
  }
  function warn(){
    if(s.step<6)hint(tr('Bước ','Step ')+(s.step+1)+' · '+steps[s.step],true);
  }
  function draw(){
    const state=previewState||s;
    if(state.step===6){
      const f=model.at(time);
      scrub.value=String(time);write(timer,fmt(time,3)+' s');
      const gate=i=>time+1e-9>=model.passes[i];
      write(first,fmt(f.distance,3)+' m');
      write(second,fmt(f.v,3)+' m/s');
      write(metric,gate(1)?fmt(model.measuredAcceleration,4)+' m/s²':'—');
      const energy=f.kinetic+f.potential+f.heat;
      write(total,'Δt = '+(gate(1)?fmt(model.elapsed,3)+' s':'—'));
      write(pass,'tA = '+(gate(0)?fmt(model.timeA,3)+' s':'—')+'   ·   tB = '+(gate(1)?fmt(model.timeB,3)+' s':'—'));
      for(const [i,value] of [f.kinetic,f.potential,f.heat].entries()){
        write(labels[i],fmt(value,3)+' J');
        bars[i].style.transform='scaleX('+(energy?Math.min(1,value/energy):0)+')';
      }
    }
    view?.show(state,model,time,playing&&!clock.paused,trail.checked);
  }
  let pending=null;
  function moving(active,index){
    busy=active;
    pending=active?index:null;
    sync(false);
  }
  function lock(active){
    host.toggleAttribute('data-assembling',active);
    run.disabled=!view||busy||s.step===6&&!model.valid;
    buttons.forEach((b,i)=>b.disabled=!view||busy||i<s.step);
    ui('settings').disabled=playing||busy;
    ui('contact').disabled=scrub.disabled=busy||!model.valid;
    tabs[1].disabled=tabs[2].disabled=s.step<6||busy;
    ui('defaults').disabled=playing||busy;
    ui('reset').disabled=busy;
  }
  function sync(render=true){
    const state=previewState||s,step=pending??state.step,ready=step===6,done=state.phase==='done';
    host.dataset.cmStep=String(s.step);host.dataset.cmPhase=s.phase;
    ui('setup').hidden=ready;ui('settings').hidden=ui('transport').hidden=ui('results').hidden=ui('defaults').hidden=ui('trace').hidden=!ready;
    ui('save').hidden=!ready||!!previewState||done&&time<model.duration-1e-6;
    ui('clear').hidden=!step;
    ui('clear').disabled=busy;
    ui('motion').hidden=ready;
    write(ui('count'),step+' / 6');q('progress').value=step;
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',String(i===step));
      write(b.firstChild,i<step?'✓':String(i+1));
      write(b.lastChild,steps[i]);
    });
    lock(busy);
    scrub.max=String(model.duration||1);
    write(run,!ready?steps[step]:playing?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):done?tr('Thả lại','Repeat'):tr('Thả vật','Release'));
    if(pending!==null)hint(tr('Đang lắp bước ','Fitting step ')+(step+1)+' · '+steps[step]);
    else if(!ready)hint(reduced.matches?
      tr('Đang lắp tức thì. Bật “Hiện chuyển động lắp” để xem dụng cụ bay vào vị trí.','Instant assembly is on. Select “Animate assembly” to see each part move into place.'):
      tr('Chạm dụng cụ có số xanh hoặc vòng cam để dụng cụ bay vào vị trí.','Tap the numbered part or the orange ring to fly the part into place.'));
    else if(!model.valid)hint(en?model.reasonEn:model.reason,true);
    else if(playing)hint(clock.paused?tr('Dùng thanh thời gian hoặc nhấn Qua cổng để xem từng mốc.','Scrub time or press Gate to inspect each timestamp.'):
      tr('Đồng hồ ghi thời điểm vật qua A và B tính từ lúc thả.','The timer records both gate crossings from release.'));
    else if(done&&time<model.duration-1e-6)hint(tr('Tua tới cuối để ghi số đo.','Scrub to the end to save a reading.'));
    else if(done)hint((state.recorded?tr('Đã ghi. ','Saved. '):'')+
      tr('Gia tốc lí thuyết ','Theoretical acceleration ')+fmt(model.acceleration,4)+' m/s². '+
      tr('So sánh với kết quả đo từ hai cổng.','Compare this with the value measured by the gates.'));
    else hint(tr('Kéo núm cam để nâng máng, kéo A và B dọc thước rồi chạm khối gỗ để thả.','Drag the orange grip and move A and B along the scale. Tap the wooden block to release.'));
    write(ui('primary'),tr('Quãng đường','Distance'));
    write(ui('secondary'),tr('Tốc độ','Speed'));
    write(ui('metric'),tr('Gia tốc đo','Measured a'));
    write(ui('weight'),'P = '+fmt(model.weight,2)+' N');
    write(ui('normal'),'N = '+fmt(model.normal,2)+' N');
    write(ui('friction'),(model.stuck?tr('Ma sát nghỉ','Static friction'):tr('Ma sát trượt','Kinetic friction'))+' = '+fmt(model.friction,2)+' N');
    write(ui('explain'),tr('Thả từ vạch 12 cm. Đặt B sau A ít nhất 10 cm. Độ chia đồng hồ 0,001 s.','Release at 12 cm. Set B at least 10 cm beyond A. Timer resolution 0.001 s.'));
    for(const {key,unit,el,value} of fields){
      el.value=String(state[key]);
      write(value,key.startsWith('mu')?fmt(state[key]/100,2):state[key]+(unit==='°'?'':' ')+unit);
      el.setAttribute('aria-valuetext',value.textContent);
    }
    if(render)draw();
  }
  function tick(now){
    frame=0;
    if(!playing||life.signal.aborted)return;
    time=Math.min(model.duration,Math.max(0,(now-epoch)/1000));
    if(time>=model.duration){
      if(!dispatch({type:'finish',elapsedS:model.duration})){playing=false;sync()}
    }else{draw();frame=clock.requestAnimationFrame(tick)}
  }
  function paint(state){
    s=current(state);previewState=null;model=plan(s);
    if(s.phase!=='running'){
      clock.cancelAnimationFrame(frame);frame=0;playing=false;
      if(clock.paused)clock.pause(false);
      time=s.phase==='done'?model.duration:0;
    }else if(!playing&&view){
      time=0;epoch=clock.performance.now();playing=true;
      frame=clock.requestAnimationFrame(tick);
    }
    sync();
  }
  function fit(index){
    if(host.hasAttribute('data-assembling'))return false;
    if(!view||index!==s.step){warn();return false}
    const rect=canvas.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
    return dispatch({type:'fit',index});
  }
  function runOrFit(){
    if(!view||host.hasAttribute('data-assembling'))return;
    if(s.step<6)return fit(s.step);
    if(!model.valid)return;
    if(playing){clock.pause(!clock.paused);sync();return}
    if(s.phase==='done'&&!dispatch({type:'reset'}))return;
    dispatch({type:'start'});
  }
  function seek(target){
    if(!model.valid||s.step!==6)return;
    if(s.phase==='ready'&&!dispatch({type:'start'}))return;
    time=target>=model.duration-1e-9?model.duration:Math.max(0,target);
    if(playing){
      if(time===model.duration&&!replay.preview){
        dispatch({type:'finish',elapsedS:time});return;
      }
      clock.pause(true);epoch=clock.performance.now()-time*1000;
    }
    sync();
  }
  function unlocked(){return s.step===6&&!busy&&!playing}
  function change(key,value){
    if(!unlocked())return false;
    replay.stop();
    return dispatch({type:'set',key,value});
  }
  function showSetting(key,value){
    if(!unlocked())return;
    previewState={...s,[key]:value,phase:'ready'};
    model=plan(previewState);time=0;sync();
  }
  const keyOf=index=>index==='handle'?'angle':index;
  function select(index){
    if(index==='block')runOrFit();
    else if(unlocked())hint(index==='handle'?tr('Kéo núm cam lên hoặc xuống để chỉnh góc nghiêng.','Drag the orange grip up or down to tilt the track.'):
      tr('Kéo cổng dọc theo thước để đổi vạch đo.','Drag the gate along the ruler to move it.'));
  }
  function preview(index,value){showSetting(keyOf(index),value)}
  function release(index,value){change(keyOf(index),value)}
  const revert=()=>paint(getState());
  for(const {key,el} of fields){
    on(el,'input',()=>showSetting(key,el.valueAsNumber));
    on(el,'change',()=>change(key,el.valueAsNumber));
    on(el,'pointercancel',revert);
    on(el,'pointerup',()=>{if(previewState&&s[key]===el.valueAsNumber)revert()});
  }
  on(ui('smooth'),'click',()=>{change('muK',0);change('muS',0)});
  on(ui('rough'),'click',()=>{change('muS',35);change('muK',25)});
  on(ui('center'),'click',()=>{change('gateA',30);change('gateB',80)});
  on(trail,'change',draw);
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  on(ui('contact'),'click',()=>seek(model.passes.find(t=>t>time+1e-6)??model.passes[0]));
  on(scrub,'input',()=>seek(scrub.valueAsNumber));
  for(const type of ['clear','reset','defaults'])on(ui(type),'click',()=>{
    replay.stop();
    dispatch({type});
  });
  on(canvas,'keydown',e=>{
    if(unlocked()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.stopPropagation();e.preventDefault();
      const key=e.shiftKey?'gateA':e.altKey?'gateB':'angle';
      const delta=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
      change(key,key==='angle'?Math.max(0,Math.min(45,s.angle+delta)):Math.max(20,Math.min(95,s[key]+delta)));
      return;
    }
    if(e.key!==' '&&e.key!=='Enter')return;
    e.stopPropagation();e.preventDefault();
    if(!e.repeat)runOrFit();
  });
  clock.setSpeed(.25);
  speed.value=String(clock.speed);
  on(speed,'change',()=>clock.setSpeed(+speed.value));
  on(loop,'change',()=>{
    const requested=loop.checked;
    if(requested&&s.phase==='done'&&!replay.ready){
      const before={...s,phase:'ready'};delete before.recorded;
      replay.accepted(before,{...before,phase:'running'},{type:'start'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  const pref='quanh-3d-quality-v1';
  try{
    const saved=localStorage.getItem(pref);
    if(['fhd','4k'].includes(saved))quality.value=saved;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem(pref,quality.value)}catch{}
    view?.resize();
  });
  const handlers={reduced,moving,fit,warn,preview,select,release,revert,
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./incline-lab-three.js?v=170');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the inclined plane.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();clock.cancelAnimationFrame(frame);view=null;
  }};
}
