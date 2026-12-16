import {motionChoice} from './assembly-choice.js?v=166';
import {bindCanvasViews} from './bench-views.js?v=148';
import {current,plan} from './cradle-model.js?v=166';
import {format,steps as instructions} from './cradle-panel.js?v=166';

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const life=new AbortController();
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:life.signal});
  const q=k=>host.querySelector(k),ui=k=>q('[data-cm-'+k+']');
  const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const steps=instructions(en);
  const views=en?['Bench','Balls','Meter','Room']:['Toàn bàn','Cận bi','Đồng hồ','Phòng'];
  const fmt=(v,d)=>format(v,en,d);
  host.classList.add('collision-lab','nc-lab');
  host.innerHTML=`<div class="bench-split cm-shell nc-shell">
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm vào dụng cụ để lắp. Kéo một viên bi rồi thả. Phím mũi tên chỉnh góc. Phím cách để lắp hoặc thả.','Tap to fit a part. Drag and release a ball. Use arrow keys to change angle, Space to fit or release.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng bộ bi…','Building the cradle…')}</div>

      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <div data-cm-transport hidden>
          <button type="button" data-cm-contact>${tr('Qua đáy','Bottom')}</button>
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
          <div>${tr('Số bi thả','Released')}<strong data-cm-in></strong></div>
          <div>${tr('Số bi bật ra','Outgoing')}<strong data-cm-out></strong></div>
          <div>${tr('Tốc độ đáy','Bottom speed')}<strong data-cm-v></strong></div>
        </div>
        <div class="nc-energy">
          <div><span>${tr('Động năng','Kinetic')}</span><i><em></em></i><output></output></div>
          <div><span>${tr('Thế năng','Potential')}</span><i><em></em></i><output></output></div>
        </div>
        <div class="nc-foot"><span data-cm-pass></span><span data-cm-p></span></div>
      </div>
      <div data-cm-save></div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="8" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((name,i)=>`<button type="button" data-cm-part="${i}"><b>${i+1}</b>${name}</button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        <legend>${tr('Nhấc bi từ','Lift from')}</legend>
        <div class="nc-directions">
          <button type="button" data-cm-left>← ${tr('Bên trái','Left')}</button>
          <button type="button" data-cm-right>${tr('Bên phải','Right')} →</button>
        </div>
        <div class="cm-summary"><b>${tr('Số bi nâng','Balls lifted')}</b></div>
        <div class="nc-counts">${Array.from({length:5},(_,i)=>`<button type="button" data-balls="${i+1}">${i+1}</button>`).join('')}</div>
        <label><span class="cm-summary">${tr('Góc nâng','Release angle')}<output data-cm-deg></output></span>
          <input type="range" data-cm-angle min="0" max="60" step="1" value="0"></label>
        <div class="nc-presets">${[15,30,45,60].map(v=>`<button type="button" data-angle="${v}">${v}°</button>`).join('')}</div>
        <p class="nc-elev"><span>${tr('Độ cao nâng','Release height')}</span><b data-cm-height></b></p>
        <small>${tr('Mỗi bi nặng 45,6 g. Từ trục treo đến tâm bi là 18 cm. Bi được phóng to để dễ cầm.','Each ball weighs 45.6 g. Pivot to centre is 18 cm. Balls are enlarged for handling.')}</small>
      </fieldset>
      <label class="nc-sound" data-cm-audio hidden><input type="checkbox" data-cm-sound> ${tr('Tiếng bi chạm','Impact sound')}</label>
      <div class="cm-actions">
        <button type="button" data-cm-defaults>${tr('Hạ bi','Lower balls')}</button>
        <button type="button" data-cm-clear>${tr('Tháo bộ','Disassemble')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),scrub=ui('time'),speed=ui('speed'),loop=ui('loop');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const counts=[...host.querySelectorAll('[data-balls]')],angles=[...host.querySelectorAll('[data-angle]')];
  const note=ui('note'),timer=ui('clock'),slider=ui('angle'),sound=ui('sound');
  const reduced=motionChoice(ui('setup'),en,life.signal);
  const bars=[...host.querySelectorAll('.nc-energy em')],labels=[...host.querySelectorAll('.nc-energy output')];
  const inCount=ui('in'),outCount=ui('out'),velocity=ui('v'),pass=ui('pass'),momentum=ui('p');
  let view,s,model,time=0,epoch=0,frame=0,playing=false,busy=false,previewState=null,lastHit=0;
  let audio;
  function prepare(){
    if(!sound.checked||!window.AudioContext)return;
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{sound.checked=false});
  }
  on(sound,'change',prepare);
  function soundHit(){
    if(!sound.checked||audio?.state!=='running')return;
    const now=audio.currentTime;
    for(const [freq,level] of [[2510,.047],[4280,.026],[6980,.014]]){
      const tone=audio.createOscillator(),amp=audio.createGain();
      tone.frequency.value=freq;
      amp.gain.setValueAtTime(level*model.speed,now);amp.gain.exponentialRampToValueAtTime(.0001,now+.095);
      tone.connect(amp).connect(audio.destination);
      tone.start(now);tone.stop(now+.1);
    }
  }
  function hint(value,error=false){
    write(note,value);note.classList.toggle('cm-error',error);
  }
  function warn(){
    if(s.step<8)hint(tr('Bước ','Step ')+(s.step+1)+' · '+steps[s.step],true);
  }
  function draw(){
    const state=previewState||s;
    if(state.step===8){
      const f=model.at(time);
      scrub.value=String(time);write(timer,fmt(time,3)+' s');
      write(inCount,state.angle?String(state.count):'—');
      const measured=f.hits&&model.recordable;
      write(outCount,measured?String(state.count):'—');
      write(velocity,f.hits?fmt(model.speed,3)+' m/s':'—');
      write(pass,tr('Qua đáy ','Passes ')+f.hits+' / 6');
      write(momentum,'p₁ = '+(measured?fmt(model.momentum,4)+' kg·m/s':'—'));
      for(const [i,value] of [f.kinetic,f.potential].entries()){
        write(labels[i],fmt(value*1000,1)+' mJ');
        bars[i].style.transform='scaleX('+(model.energy?Math.min(1,value/model.energy):0)+')';
      }
      if(playing&&!clock.paused&&measured&&f.hits>lastHit)soundHit();
      lastHit=f.hits;
    }
    view?.show(state,model,time,playing&&!clock.paused);
  }
  function moving(active){
    busy=active;
    host.toggleAttribute('data-assembling',active);
    run.disabled=!view||busy||s.step===8&&!model.valid;
    buttons.forEach((b,i)=>b.disabled=!view||busy||i<s.step);
    ui('settings').disabled=playing||busy;
    ui('contact').disabled=scrub.disabled=busy||!model.valid;
    tabs[1].disabled=s.step<8||busy;
    ui('defaults').disabled=playing||busy;
    ui('reset').disabled=busy;
  }
  function sync(){
    const state=previewState||s,ready=state.step===8,done=state.phase==='done';
    host.dataset.cmStep=String(s.step);host.dataset.cmPhase=s.phase;
    ui('setup').hidden=ready;ui('settings').hidden=ui('transport').hidden=ui('results').hidden=ui('defaults').hidden=!ready;
    ui('save').hidden=!ready||!!previewState||done&&time<model.tHit;
    ui('audio').hidden=!ready||!window.AudioContext;
    ui('clear').disabled=!s.step;
    write(ui('count'),s.step+' / 8');q('progress').value=s.step;
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',String(i===s.step));
      write(b.firstChild,i<s.step?'✓':String(i+1));
    });
    moving(busy);
    scrub.max=String(model.duration||1);
    write(run,!ready?steps[s.step]:playing?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):done?tr('Thả lại','Repeat'):tr('Thả bi','Release'));
    if(!ready)hint(tr('Chạm dụng cụ có số xanh hoặc kéo đến vòng cam.','Tap the numbered part or drag it to the orange ring.'));
    else if(!model.valid)hint(en?model.reasonEn:model.reason);
    else if(!model.recordable)hint(en?model.reasonEn:model.reason,true);
    else if(previewState)hint(tr('Thả tay để quan sát va chạm.','Let go to observe the impact.'));
    else if(playing)hint(clock.paused?tr('Đã dừng. Tua chậm qua điểm va chạm rồi bấm Tiếp tục.','Paused. Scrub through impact and resume.'):
      tr('Đếm số bi bật lên ở đầu đối diện.','Count the balls rising at the opposite end.'));
    else if(done)hint(s.recorded?tr('Đã ghi số đo. Kéo một bi để đo lượt mới.','Reading saved. Drag a ball to start a new trial.'):
      time<model.tHit?tr('Tua đến lần qua đáy để xem kết quả.','Scrub to the first pass to see the results.'):
      tr('So sánh số bi đến và số bi bật ra, rồi ghi số đo.','Compare the incoming and outgoing counts, then record the trial.'));
    else hint(tr('Chọn Thả bi hoặc kéo rồi buông một viên bất kỳ.','Select Release, or drag any ball and let go.'));
    slider.value=String(state.angle);write(ui('deg'),fmt(state.angle,0)+'°');
    write(ui('height'),fmt(model.height*100,2)+' cm');
    for(const [i,b] of [ui('left'),ui('right')].entries())b.setAttribute('aria-pressed',String(state.side===2*i-1));
    counts.forEach((b,i)=>b.setAttribute('aria-pressed',String(state.count===i+1)));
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
    return dispatch({type:'fit',index});
  }
  function runOrFit(){
    if(!view||host.hasAttribute('data-assembling'))return;
    if(s.step<8)return fit(s.step);
    if(!model.valid)return;
    prepare();
    if(playing){clock.pause(!clock.paused);sync();return}
    if(s.phase==='done'&&!dispatch({type:'reset'}))return;
    dispatch({type:'start'});
  }
  function seek(target){
    if(!model.valid||s.step!==8)return;
    if(s.phase==='ready'&&!dispatch({type:'start'}))return;
    time=Math.min(model.duration,Math.max(0,target));
    if(playing){
      if(time===model.duration&&!replay.preview){
        dispatch({type:'finish',elapsedS:time});return;
      }
      clock.pause(true);epoch=clock.performance.now()-time*1000;
    }
    sync();
  }
  function unlocked(){return s.step===8&&!busy&&!playing}
  function raise(side,count,angle){
    if(!unlocked())return false;
    replay.stop();
    return dispatch({type:'raise',side,count,angle});
  }
  function group(index,angle){
    const side=angle<0?-1:angle>0?1:s.side;
    return {side,count:side===-1?index+1:5-index,angle:Math.abs(angle)};
  }
  function showLift(values){
    if(!unlocked())return;
    previewState={...s,...values,phase:'ready'};
    model=plan(previewState);time=0;sync();
  }
  function select(index){
    const side=index<2?-1:index>2?1:s.side;
    raise(side,side===-1?index+1:5-index,s.angle||30);
  }
  function preview(index,angle){showLift(group(index,angle))}
  function release(index,angle){
    const v=group(index,angle);
    if(raise(v.side,v.count,v.angle)&&angle)runOrFit();
  }
  const revert=()=>paint(getState());
  on(slider,'input',()=>showLift({angle:slider.valueAsNumber}));
  on(slider,'change',()=>raise(s.side,s.count,slider.valueAsNumber));
  on(slider,'pointercancel',revert);
  on(ui('left'),'click',()=>raise(-1,s.count,s.angle||30));
  on(ui('right'),'click',()=>raise(1,s.count,s.angle||30));
  for(const b of counts)on(b,'click',()=>raise(s.side,+b.dataset.balls,s.angle||30));
  for(const b of angles)on(b,'click',()=>raise(s.side,s.count,+b.dataset.angle));
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  on(ui('contact'),'click',()=>seek(model.tHit));
  on(scrub,'input',()=>seek(scrub.valueAsNumber));
  for(const type of ['clear','reset','defaults'])on(ui(type),'click',()=>{
    replay.stop();
    dispatch({type});
  });
  on(canvas,'keydown',e=>{
    if(unlocked()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.stopPropagation();e.preventDefault();
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')raise(e.key==='ArrowLeft'?-1:1,s.count,s.angle||30);
      else raise(s.side,s.count,Math.max(0,Math.min(60,s.angle+(e.key==='ArrowUp'?1:-1))));
      return;
    }
    if(e.key!==' '&&e.key!=='Enter')return;
    e.stopPropagation();e.preventDefault();
    if(!e.repeat)runOrFit();
  });
  clock.setSpeed(.5);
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
  const handlers={reduced,moving,fit,warn,prepare,preview,select,release,revert,
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./cradle-three.js?v=166');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the cradle.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();audio?.close();clock.cancelAnimationFrame(frame);view=null;
  }};
}
