import {motionChoice} from './assembly-choice.js?v=166';
import {bindCanvasViews} from './bench-views.js?v=148';
import {current,plan} from './pendulum-lab-model.js?v=167';
import {format,degrees,steps as instructions} from './pendulum-lab-panel.js?v=167';

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const life=new AbortController();
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:life.signal});
  const q=k=>host.querySelector(k),ui=k=>q('[data-cm-'+k+']');
  const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const steps=instructions(en,false);
  const views=en?['Bench','Bobs','Graph','Room']:['Toàn bàn','Cận cảnh','Đồ thị','Phòng'];
  const fmt=(v,d)=>format(v,en,d);
  host.classList.add('collision-lab','pl-lab');
  const config=[
    ['a1',tr('Góc thả θ₁','Release angle θ₁'),'°',-80,80],
    ['a2',tr('Góc thả θ₂','Release angle θ₂'),'°',-179,179],
    ['L1',tr('Chiều dài ℓ₁','Length ℓ₁'),'cm',30,100],
    ['L2',tr('Chiều dài ℓ₂','Length ℓ₂'),'cm',20,50],
    ['m1',tr('Khối lượng m₁','Mass m₁'),'g',50,300],
    ['m2',tr('Khối lượng m₂','Mass m₂'),'g',50,300],
    ['gate',tr('Vị trí cổng','Gate position'),'°',-25,25]
  ];
  host.innerHTML=`<div class="bench-split cm-shell pl-shell">
    <section class="bench-scene">
      <div class="pl-modes" role="group" aria-label="${tr('Bộ thí nghiệm','Apparatus')}">
        <button data-mode="single" type="button">${tr('Con lắc đơn','Simple pendulum')}</button>
        <button data-mode="double" type="button">${tr('Con lắc kép','Double pendulum')}</button>
      </div>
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm vào dụng cụ để lắp. Kéo quả nặng rồi thả. Phím mũi tên chỉnh góc. Phím cách để lắp hoặc thả.','Tap to fit a part. Drag and release a bob. Use arrow keys to change angle, Space to fit or release.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng con lắc…','Building the pendulum…')}</div>

      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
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
        <div class="nc-energy">
          <div><span>${tr('Động năng','Kinetic')}</span><i><em></em></i><output></output></div>
          <div><span>${tr('Thế năng','Potential')}</span><i><em></em></i><output></output></div>
        </div>
        <div class="nc-foot"><span data-cm-pass></span><span data-cm-total></span></div>
      </div>
      <div data-cm-save></div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="5" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((name,i)=>`<button type="button" data-cm-part="${i}"><b>${i+1}</b><span>${name}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        <div class="pl-presets">
          <button type="button" data-cm-small></button>
          <button type="button" data-cm-large></button>
        </div>
        ${config.map(([key,label,unit,min,max])=>`<label data-pl-row="${key}"><span class="cm-summary">${label}<output></output></span>
          <input type="range" step="1" min="${min}" max="${max}" data-setting="${key}" aria-label="${label}"></label>`).join('')}
        <button type="button" data-cm-center>${tr('Đưa cổng về 0°','Centre the gate')}</button>
        <small data-cm-explain></small>
      </fieldset>
      <label class="nc-sound" data-cm-trace hidden><input type="checkbox" data-cm-trail checked> ${tr('Vệt quỹ đạo','Motion trail')}</label>
      <div class="cm-actions">
        <button type="button" data-cm-defaults>${tr('Thông số gốc','Defaults')}</button>
        <button type="button" data-cm-clear>${tr('Tháo bộ','Disassemble')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),scrub=ui('time'),speed=ui('speed'),loop=ui('loop');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const modes=[...host.querySelectorAll('[data-mode]')];
  const fields=config.map(([key,,unit])=>{
    const el=q('[data-setting="'+key+'"]'),row=el.closest('label');
    return {key,unit,el,row,value:row.querySelector('output')};
  });
  const note=ui('note'),timer=ui('clock'),trail=ui('trail');
  const reduced=motionChoice(ui('setup'),en,life.signal);
  const bars=[...host.querySelectorAll('.nc-energy em')],labels=[...host.querySelectorAll('.nc-energy output')];
  const first=ui('first'),second=ui('second'),metric=ui('value'),pass=ui('pass'),total=ui('total');
  let view,s,model,time=0,epoch=0,frame=0,playing=false,busy=false,previewState=null,double=false;
  function hint(value,error=false){
    write(note,value);note.classList.toggle('cm-error',error);
  }
  function warn(){
    if(s.step<5)hint(tr('Bước ','Step ')+(s.step+1)+' · '+steps[s.step],true);
  }
  function draw(){
    const state=previewState||s;
    if(state.step===5){
      const f=model.at(time),done=state.phase==='done'&&time>=model.duration-1e-6;
      scrub.value=String(time);write(timer,fmt(time,3)+' s');
      write(first,fmt(degrees(f.a1),1)+'°');
      write(second,double?fmt(degrees(f.a2),1)+'°':fmt(f.v1,3)+' m/s');
      write(metric,double?fmt(f.v2,3)+' m/s':done?fmt(model.measuredPeriod,4)+' s':'—');
      const energy=f.kinetic+f.potential;
      write(total,'E = '+fmt(energy,4)+' J');
      write(pass,double?(done?'v₂ max = '+fmt(model.speed2Max,4)+' m/s':'v₁ = '+fmt(f.v1,3)+' m/s'):
        model.passes.map((t,i)=>['t₁','t₂','t₃'][i]+' '+(time+1e-9>=t?fmt(t,3)+' s':'—')).join('  ·  '));
      for(const [i,value] of [f.kinetic,f.potential].entries()){
        write(labels[i],fmt(value,4)+' J');
        bars[i].style.transform='scaleX('+(energy?Math.min(1,value/energy):0)+')';
      }
    }
    view?.show(state,model,time,playing&&!clock.paused,trail.checked);
  }
  function moving(active){
    busy=active;
    host.toggleAttribute('data-assembling',active);
    run.disabled=!view||busy||s.step===5&&!model.valid;
    modes.forEach(b=>b.disabled=!view||active);
    buttons.forEach((b,i)=>b.disabled=!view||busy||i<s.step);
    ui('settings').disabled=playing||busy;
    ui('contact').disabled=scrub.disabled=busy||!model.valid;
    tabs[1].disabled=tabs[2].disabled=s.step<5||busy;
    ui('defaults').disabled=playing||busy;
    ui('reset').disabled=busy;
  }
  function sync(){
    const state=previewState||s,ready=state.step===5,done=state.phase==='done';
    host.dataset.cmStep=String(s.step);host.dataset.cmPhase=s.phase;host.dataset.pendulum=s.mode;
    ui('setup').hidden=ready;ui('settings').hidden=ui('transport').hidden=ui('results').hidden=ui('defaults').hidden=ui('trace').hidden=!ready;
    ui('save').hidden=!ready||!!previewState||done&&time<model.duration-1e-6;
    ui('clear').disabled=!s.step;
    write(ui('count'),s.step+' / 5');q('progress').value=s.step;
    steps.splice(0,5,...instructions(en,double));
    modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===s.mode)));
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',String(i===s.step));
      write(b.firstChild,i<s.step?'✓':String(i+1));
      write(b.lastChild,steps[i]);
    });
    moving(busy);
    scrub.max=String(model.duration||1);
    write(run,!ready?steps[s.step]:playing?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):done?tr('Thả lại','Repeat'):tr('Thả vật','Release'));
    write(ui('contact'),double?tr('Tới 5 s','At 5 s'):tr('Qua cổng','Gate'));
    if(ready&&double&&!model.valid&&!state.a1&&!state.a2)hint(tr('Kéo quả cam hoặc quả xanh rồi thả. Có thể chỉnh trước cả hai góc.','Drag either bob and release it. You can preset both angles.'));
    else if(!ready)hint(tr('Chạm dụng cụ có số xanh để lắp, hoặc kéo đến vòng cam.','Tap the numbered part or drag it to the orange ring.'));
    else if(!model.valid)hint(en?model.reasonEn:model.reason,!!state.a1);
    else if(playing)hint(clock.paused?tr('Tua trên thanh thời gian rồi bấm Tiếp tục.','Scrub the timeline and resume.'):
      double?tr('Theo dõi vệt của quả thứ hai trong 10 s.','Follow the second bob for 10 s.'):
      tr('Cổng quang ghi ba lần qua cùng chiều.','The gate times three passes in the same direction.'));
    else if(done)hint(time<model.duration-1e-6?tr('Tua tới cuối để ghi số đo.','Scrub to the end to record.'):
      state.recorded?tr('Đã ghi số đo. Đổi thiết lập để đo lại.','Saved. Change the setup for another trial.'):
      double?tr('Đổi góc θ₂ thêm 1° rồi so sánh tốc độ cực đại.','Change θ₂ by 1° and compare peak speeds.'):
      tr('Chu kì T = (t₃ − t₁) / 2. Hãy ghi số đo để so sánh.','Period T = (t₃ − t₁) / 2. Record it to compare trials.'));
    else hint(double?tr('Kéo một trong hai quả rồi thả, hoặc chỉnh cả hai góc và bấm Thả vật.','Drag either bob and release, or set both angles and press Release.'):
      tr('Kéo quả nặng rồi thả, hoặc chọn góc và bấm Thả vật.','Drag the bob and let go, or pick an angle and press Release.'));
    write(ui('small'),double?tr('Góc nhỏ','Small angles'):'10°');
    write(ui('large'),double?tr('Góc lớn','Large angles'):'60°');
    write(ui('primary'),tr('Góc θ₁','Angle θ₁'));
    write(ui('secondary'),double?tr('Góc θ₂','Angle θ₂'):tr('Tốc độ','Speed'));
    write(ui('metric'),double?tr('Tốc độ v₂','Speed v₂'):tr('Chu kì T','Period T'));
    ui('center').hidden=double;
    write(ui('explain'),double?tr('Góc của mỗi thanh tính từ phương thẳng đứng hướng xuống. Hai thanh quay độc lập tại khớp nối.','Both angles are measured from vertical down. The two rods pivot at a free joint.'):
      tr('Chiều dài đo từ trục tới tâm quả. Cổng quang có độ chia 0,001 s.','Length runs from the pivot to the bob centre. Gate resolution is 0.001 s.'));
    for(const {key,unit,el,row,value} of fields){
      row.hidden=key==='gate'?double:key.endsWith('2')&&!double;
      if(key==='L1'){el.min=double?20:30;el.max=double?50:100}
      if(key==='a1'){el.min=double?-179:-80;el.max=double?179:80}
      el.value=String(state[key]);write(value,state[key]+(unit==='°'?'':' ')+unit);
      el.setAttribute('aria-valuetext',value.textContent);
    }
    draw();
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
    s=current(state);double=s.mode==='double';previewState=null;model=plan(s);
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
    return dispatch({type:'fit',index});
  }
  function runOrFit(){
    if(!view||host.hasAttribute('data-assembling'))return;
    if(s.step<5)return fit(s.step);
    if(!model.valid)return;
    if(playing){clock.pause(!clock.paused);sync();return}
    if(s.phase==='done'&&!dispatch({type:'reset'}))return;
    dispatch({type:'start'});
  }
  function seek(target){
    if(!model.valid||s.step!==5)return;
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
  function unlocked(){return s.step===5&&!busy&&!playing}
  function change(key,value){
    if(!unlocked())return false;
    replay.stop();
    return dispatch({type:'set',key,value});
  }
  function showSetting(key,value){
    if(!unlocked())return;
    previewState={...s,[key]:value,phase:'ready'};
    model=plan(previewState,true);time=0;sync();
  }
  const keyOf=index=>['gate','a1','a2'][index];
  function select(index){
    const key=keyOf(index);
    change(key,index===0?0:(s[key]||30));
  }
  function fromPose(index,angle,f){
    const limit=a=>Math.max(-179,Math.min(179,Math.round(degrees(a))));
    return {a1:limit(f.a1),a2:limit(f.a2),[keyOf(index)]:angle};
  }
  function preview(index,angle,f){
    if(!f)return showSetting(keyOf(index),angle);
    if(!unlocked())return;
    previewState={...s,...fromPose(index,angle,f),phase:'ready'};
    model=plan(previewState,true);time=0;sync();
  }
  function release(index,angle,f){
    if(!unlocked())return;
    const ok=f?dispatch({type:'pose',...fromPose(index,angle,f)}):change(keyOf(index),angle);
    if(ok&&index&&model.valid)runOrFit();
  }
  const revert=()=>paint(getState());
  for(const {key,el} of fields){
    on(el,'input',()=>showSetting(key,el.valueAsNumber));
    on(el,'change',()=>change(key,el.valueAsNumber));
    on(el,'pointercancel',revert);
    on(el,'pointerup',()=>{if(previewState&&s[key]===el.valueAsNumber)revert()});
  }
  for(const b of modes)on(b,'click',()=>{
    if(busy||b.dataset.mode===s.mode)return;
    replay.stop();dispatch({type:'mode',mode:b.dataset.mode});
  });
  function pose(a1,a2){
    replay.stop();dispatch({type:'pose',a1,a2});
  }
  on(ui('small'),'click',()=>pose(10,double?-8:0));
  on(ui('large'),'click',()=>pose(double?135:60,double?60:0));
  on(ui('center'),'click',()=>change('gate',0));
  on(trail,'change',draw);
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  on(ui('contact'),'click',()=>seek(double?5:model.passes.find(t=>t>time+1e-6)??model.passes[0]));
  on(scrub,'input',()=>seek(scrub.valueAsNumber));
  for(const type of ['clear','reset','defaults'])on(ui(type),'click',()=>{
    replay.stop();
    dispatch({type});
  });
  on(canvas,'keydown',e=>{
    if(unlocked()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.stopPropagation();e.preventDefault();
      const key=e.key==='ArrowLeft'||e.key==='ArrowRight'?'a1':double?'a2':'gate';
      const limit=key==='gate'?25:double?179:80;
      change(key,Math.max(-limit,Math.min(limit,s[key]+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1))));
      return;
    }
    if(e.key!==' '&&e.key!=='Enter')return;
    e.stopPropagation();e.preventDefault();
    if(!e.repeat)runOrFit();
  });
  clock.setSpeed(1);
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
      const {build}=await import('./pendulum-lab-three.js?v=167');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the pendulum.'));
      console.error(error);
    }
  });
  return {paint,release:()=>dispatch({type:'start'}),recorded:()=>paint(getState()),destroy(){
    life.abort();clock.cancelAnimationFrame(frame);view=null;
  }};
}
