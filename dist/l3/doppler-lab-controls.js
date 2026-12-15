import {bindCanvasViews} from './bench-views.js?v=148';
import {makeModel,parts,labels,instructions,motion} from './doppler-lab-model.js?v=155';

function text(el,value){
  if(el.textContent!==value)el.textContent=value;
}

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-tw-'+key+']');
  const mode=getState().mode,source=mode==='source',model=makeModel('doppler_'+mode),hints=instructions(mode);
  const ranges=[
    ['frequency',tr('Tần số phát f','Emitted frequency f'),500,10000,100,'Hz'],
    ['speed',tr('Tốc độ xe','Cart speed'),6,60,1,'cm/s']
  ];
  const meters=[
    ['interval',tr('Chắn sáng Δt','Gate time Δt'),'ms','gateMs',2],
    ['velocity',tr('Tốc độ xe','Cart speed'),'m/s','speedMps',4],
    ['received',tr('Tần số thu f′','Received f′'),'Hz','receivedHz',2],
    ['shift',tr('Độ lệch Δf','Shift Δf'),'Hz','shiftHz',2]
  ];
  const modes=[['source',tr('Loa chạy','Moving speaker'),'M3 8h5l7-6v20l-7-6H3z M18 7q5 5 0 10 M21 4q8 8 0 16'],
    ['observer',tr('Micrô chạy','Moving mic'),'M9 5a4 4 0 018 0v6a4 4 0 01-8 0z M6 10a7 7 0 0014 0 M13 17v5 M8 22h10']];
  const dataModes=()=>modes.map(([key,name,path])=>`
    <a href="#lab/doppler_${key}" ${key===mode?'aria-current="page"':''}>
      <svg aria-hidden="true" width="25" height="23" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>
      <span>${name}</span>
    </a>`).join('');
  const dataRange=([key,name,lo,hi,by])=>`
    <div class="tw-range">
      <label for="tw-${key}"><span>${name}</span><b data-tw-${key}-value></b></label>
      <input id="tw-${key}" data-tw-${key} type="range" min="${lo}" max="${hi}" step="${by}">
    </div>`;
  host.classList.add('travel-lab','doppler-lab');
  host.innerHTML=`<div class="bench-split tw-layout">
    <section class="bench-scene">
      <div class="hl-bar">
        <div class="tw-info"><b data-tw-status></b><span data-tw-time hidden></span></div>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="tw-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr(
          'Kéo nền để xoay. Nhấn phím cách để lắp, phát hoặc tạm dừng. Trái phải để chỉnh tốc độ xe. Dùng mũi tên lên xuống để đổi tần số.',
          'Drag the background to rotate. Press Space to assemble, play or pause. Left and right change cart speed. Up and down change frequency.')}"></canvas>
        <button type="button" data-tw-pin hidden><b></b><span></span></button>
        <div data-tw-loading role="status">${tr('Đang dựng bàn đo Doppler…','Preparing the Doppler apparatus…')}</div>
      </div>
      <button type="button" data-tw-next disabled></button>
      <div class="tw-player" hidden>
        <button type="button" data-tw-play></button>
        <button type="button" data-tw-stop>${tr('Dừng','Stop')}</button>
        <select data-tw-rate aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(n=>`<option value="${n}">${String(n).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
        <label><input type="checkbox" data-tw-loop>${tr('Lặp','Loop')}</label>
        <div data-tw-save></div>
      </div>
      <div data-dp-gate hidden>
        <button type="button" data-dp-focus aria-pressed="false"></button>
        <span data-dp-signal></span>
      </div>
      <p data-tw-note role="status"></p>
      <div class="tw-meters" hidden>
        ${meters.map(([key,name,unit])=>`<div><small>${name}</small><b data-tw-${key}></b> <span>${unit}</span></div>`).join('')}
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <div class="tw-modes" role="group" aria-label="${tr('Thiết bị trên xe','Moving device')}">${dataModes()}</div>
      <details data-tw-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-tw-count></b></summary>
        <div class="tw-steps">
          ${parts.map((key,i)=>`<button type="button" data-tw-part="${key}"><b>${i+1}</b><span>${t(labels[key])}</span></button>`).join('')}
        </div>
      </details>
      <div class="tw-controls" hidden>
        <b id="tw-setting-title">${tr('Chiều chuyển động','Direction')}</b>
        <div class="tw-values" role="group" aria-labelledby="tw-setting-title">
          <button type="button" data-tw-setting="1">${tr('Tiến lại gần','Approach')}</button>
          <button type="button" data-tw-setting="0">${tr('Ra xa','Recede')}</button>
        </div>
        ${ranges.map(dataRange).join('')}
        <div class="dp-audio">
          <button type="button" data-tw-listen>${tr('Nghe âm phát và âm thu','Listen to both tones')}</button>
          <small data-tw-tone aria-live="polite"></small>
        </div>
      </div>
      <div class="tw-reset">
        <button type="button" data-tw-reset>${tr('Đặt lại','Reset')}</button>
        <button type="button" data-tw-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="tw-method">
        <b>${source?'f′ = f · c / (c ∓ v)':'f′ = f · (c ± v) / c'}</b>
        <p data-tw-motion></p>
        <small>${tr('c = 343 m/s. Cờ dài 50 mm, tốc độ xe v = 0,050 / Δt với Δt tính bằng giây. Vệt sóng minh họa chậm.','c = 343 m/s. The 50 mm flag gives v = 0.050 / Δt with Δt in seconds. Wavefronts are shown in slow motion.')}</small>
      </div>
    </section>
  </div>`;
  const focus=q('[data-dp-focus]'),signal=q('[data-dp-signal]');
  function gate(close){
    focus.setAttribute('aria-pressed',String(close));
    text(focus,close?tr('Về toàn cảnh','Full view'):tr('Cận cảnh cổng quang','Photogate close-up'));
  }
  gate(false);
  on(focus,'click',()=>view?.gateView());
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const settings=host.querySelectorAll('[data-tw-setting]');
  const sliders=ranges.map(([key])=>field(key));
  const steps=q('.tw-steps'),setup=field('setup'),next=field('next'),pin=field('pin');
  const player=q('.tw-player'),play=field('play'),stop=field('stop'),speed=field('rate'),loop=field('loop');
  const note=field('note'),time=field('time'),status=field('status'),values=meters.map(([key])=>field(key));
  let view,record,shown=getState(),frame=0,epoch=0,elapsed=0,events,result;
  let previewing=false,wasDisabled=false;
  const complete=()=>shown.step===parts.length;
  const running=()=>shown.phase==='running';
  const partName=key=>t(labels[key]);
  const instruction=()=>t(hints[parts[shown.step]]);
  function hint(){
    if(!complete())return (shown.step===0?tr('Chạm vào dụng cụ hoặc kéo đến vòng vàng. ','Tap a part or drag it to the yellow ring. '):'')+instruction();
    if(replay.preview)return tr('Đang phát lại. Tắt Lặp để trở về lượt đo.','Replaying. Turn off Loop to return to your measurement.');
    if(running())return clock.paused?tr('Bấm Tiếp tục để đo tiếp hoặc Dừng để chỉnh dụng cụ.','Resume the measurement or stop to adjust the apparatus.'):
      tr('Quan sát cờ chắn đi qua cổng quang và tần số trên bộ đếm.','Watch the flag pass through the gate and read the counter.');
    if(shown.recorded)return tr('Đã ghi. Đảo chiều xe rồi đo lại để so sánh.','Saved. Reverse direction and repeat to compare.');
    if(shown.phase==='captured')return (shown.approach?tr('Tiến lại gần, âm thu cao hơn.','Approaching, the pitch rises.'):tr('Ra xa, âm thu thấp hơn.','Receding, the pitch falls.'))+
      tr(' Ghi số đo rồi đổi chiều xe.',' Record this result, then reverse the cart.');
    return tr('Chọn chiều, tốc độ xe và tần số. Dự đoán dấu của Δf rồi bấm Chạy xe.','Set direction, speed and frequency. Predict the sign of Δf, then start the cart.');
  }
  function warn(message){
    note.classList.add('tw-warning');
    text(note,message);
  }
  function wrong(){
    if(!complete())warn(tr('Bước ','Step ')+(shown.step+1)+'. '+instruction());
    else warn(running()?tr('Bấm Dừng trước khi chỉnh dụng cụ.','Stop before adjusting the apparatus.'):hint());
  }
  function send(action){
    if(dispatch(action))return true;
    const message=host.closest('#interactiveLabBody')?.querySelector('#practiceStatus[data-error=true]');
    warn(message?.textContent || hint());
    return false;
  }
  function part(key){
    if(!view || complete())return;
    if(key!==parts[shown.step])return wrong();
    send({type:'part',key});
  }
  function settingsFor(s){
    settings.forEach(button=>button.setAttribute('aria-pressed',String(s.approach===Boolean(Number(button.dataset.twSetting)))));
    text(q('.tw-method b'),source?'f′ = f · c / (c '+(s.approach?'−':'+')+' v)':'f′ = f · (c '+(s.approach?'+':'−')+' v) / c');
    text(field('motion'),source?
      tr('Loa chuyển động làm thay đổi khoảng cách giữa các mặt sóng đến micrô.','The moving speaker changes the spacing of the waves reaching the microphone.'):
      tr('Bước sóng trong không khí không đổi. Micrô chuyển động làm thay đổi số mặt sóng gặp mỗi giây.','Wavelength in air stays constant. The moving microphone crosses a different number of wavefronts per second.'));
    ranges.forEach(([key],i)=>{
      const unit=ranges[i][5];
      const value=fmt(s[key])+' '+unit;
      sliders[i].value=s[key];
      sliders[i].setAttribute('aria-valuetext',value);
      text(field(key+'-value'),value);
    });
  }
  function sync(){
    const {step,phase,recorded}=shown,active=running(),ready=complete(),done=phase==='captured';
    host.dataset.twStep=String(step);
    host.dataset.twMode=shown.mode;
    host.dataset.twPhase=active&&clock.paused?'paused':recorded?'recorded':phase;
    text(status,!ready?tr('Bước ','Step ')+(step+1)+' / '+parts.length:
      active?(clock.paused?tr('Tạm dừng','Paused'):replay.preview?tr('Phát lại','Replay'):tr('Đang đo','Measuring')):
      recorded?tr('Đã ghi','Recorded'):done?tr('Đã đo xong','Complete'):tr('Sẵn sàng','Ready'));
    text(field('count'),step+' / '+parts.length);
    if(setup.dataset.complete!==String(ready))setup.open=!ready;
    setup.dataset.complete=String(ready);
    [...steps.children].forEach((button,i)=>{
      button.disabled=!view || i<step;
      button.setAttribute('aria-current',i===step?'step':'false');
      text(button.firstElementChild,i<step?'✓':String(i+1));
    });
    next.hidden=ready;
    next.disabled=!view;
    pin.hidden=true;
    if(!ready){
      const name=partName(parts[step]);
      text(pin.firstElementChild,String(step+1));
      text(pin.lastElementChild,name);
      pin.setAttribute('aria-label',name);
      text(next,(step>=5?tr('Nối ','Connect '):tr('Lắp ','Fit '))+name.charAt(0).toLowerCase()+name.slice(1));
    }
    q('[data-dp-gate]').hidden=time.hidden=player.hidden=q('.tw-meters').hidden=q('.tw-controls').hidden=!ready;
    text(play,active?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):
      done?tr('Đo lại','Repeat'):tr('Chạy xe','Start cart'));
    stop.disabled=!active;
    play.disabled=loop.disabled=!view;
    field('listen').disabled=!done||replay.preview;
    if(!done)silent();
    field('reset').disabled=!view || active || !ready;
    field('clear').disabled=!view || active || !step;
    for(const control of [...sliders,...settings])control.disabled=!view || active;
    note.classList.remove('tw-warning');
    text(note,hint());
  }

  // Wait for the trailing edge before displaying the gate speed.
  function draw(){
    if(complete()){
      text(time,fmt(elapsed,2)+' s');
      const blocked=elapsed>=events.enter&&elapsed<events.exit,passed=elapsed>=events.exit;
      const gateTime=blocked?1000*(elapsed-events.enter):passed?events.gateMs:0;
      const gateStatus=blocked?'blocked':passed?'passed':'waiting';
      if(signal.dataset.status!==gateStatus)signal.dataset.status=gateStatus;
      const message=blocked?tr('Đang chắn tia','Blocked'):passed?tr('Đã qua cổng','Cleared'):tr('Chờ cờ chắn','Waiting for flag');
      text(signal,message+' · '+fmt(gateTime,2)+' ms');
      for(let i=0;i<meters.length;i++){
        const reached=elapsed>=(i<2?events.exit:.2);
        text(values[i],reached?(i===3&&result.shiftHz>0?'+':'')+fmt(result[meters[i][3]],meters[i][4]):'—');
      }
    }
    view?.paint(shown,elapsed);
  }
  function tick(now){
    frame=0;
    if(life.signal.aborted || !running())return;
    elapsed=Math.min(events.end,Math.max(0,(now-epoch)/1000));
    if(elapsed>=events.end){
      if(!send({type:'finish'}))draw();
      return;
    }
    draw();
    frame=clock.requestAnimationFrame(tick);
  }
  function endPreview(){
    if(!previewing)return;
    if(record)record.disabled=wasDisabled;
    previewing=false;
  }
  function paint(state){
    endPreview();
    shown=state;
    events=motion(shown);
    result=complete()?model.measure({...shown,phase:'captured'}):null;
    if(!running()){
      if(clock.paused)clock.pause(false);
      clock.cancelAnimationFrame(frame);
      frame=0;
      elapsed=shown.phase==='captured'?events.end:0;
    }else if(view && !frame){
      epoch=clock.performance.now();
      elapsed=0;
      frame=clock.requestAnimationFrame(tick);
    }
    sync();
    settingsFor(shown);
    draw();
  }
  function toggle(){
    if(!view || previewing)return;
    if(!complete())return wrong();
    if(running()){
      clock.pause(!clock.paused);
      sync();
      draw();
    }else send({type:'start'});
  }
  function halt(){
    replay.stop();
    if(running())send({type:'stop'});
  }
  function change(type,value){
    if(!view)return;
    if(value===shown[type])return cancelPreview();
    if(running())return wrong();
    replay.stop();
    if(!send({type,value}))cancelPreview();
  }
  // Dragging shows provisional positions only. A release creates one
  // action and a cancelled pointer restores the previous reading.
  function cancelPreview(){
    if(previewing)paint(getState());
  }
  function preview(type,value){
    if(!type || value===shown[type])return cancelPreview();
    if(!view || !complete() || running())return;
    const draft=model.apply(shown,{type,value});
    if(!draft.state){
      cancelPreview();
      warn(t(draft.message));
      return;
    }
    if(!previewing){
      replay.stop();
      previewing=true;
      if(record){wasDisabled=record.disabled;record.disabled=true}
      silent();field('listen').disabled=true;
      play.disabled=loop.disabled=true;
      text(status,tr('Đang chỉnh','Adjusting'));
      text(note,tr('Thả để đặt thông số mới.','Release to set the new value.'));
      for(const meter of values)text(meter,'—');
      text(time,fmt(0,3)+' s');
    }
    settingsFor(draft.state);
    view.paint(draft.state,0);
  }
  function mark(points){
    if(complete())return;
    const point=points[parts[shown.step]];
    if(!point){pin.hidden=true;return}
    const [x,y]=point,w=canvas.clientWidth,h=canvas.clientHeight;
    pin.hidden=!(x>=0 && y>=0 && x<=w && y<=h);
    if(pin.hidden)return;
    const pad=pin.offsetWidth/2+5,center=Math.max(pad,Math.min(w-pad,x));
    const gap=Math.max(24,Math.min(h*.13,w*.062)),above=y>gap+pin.offsetHeight+4;
    pin.style.left=center+'px';
    pin.style.top=(above?y-gap:y+gap)+'px';
    pin.dataset.above=String(above);
    pin.style.setProperty('--tw-tip',Math.min(pad-18,Math.max(18-pad,x-center))+'px');
  }
  function advance(){
    if(complete())return;
    part(parts[shown.step]);
    if(complete())play.focus({preventScroll:true});
  }
  // A tap on the apparatus can move the pin under the same pointer.
  // Require a matching press on the pin before accepting its click.
  let pinPress=null;
  q('.tw-stage').addEventListener('pointerdown',event=>{
    pinPress=pin.contains(event.target)?event.pointerId:null;
  },{capture:true,signal:life.signal});
  on(pin,'pointercancel',()=>{pinPress=null});
  on(pin,'click',event=>{
    const pressed=pinPress!==null && (event.pointerId==null || event.pointerId===pinPress);
    pinPress=null;
    if(event.detail===0 || pressed)advance();
  });
  on(next,'click',advance);
  on(steps,'click',event=>{
    const button=event.target.closest('[data-tw-part]');
    if(!button)return;
    const keyboard=button.matches(':focus-visible');
    part(button.dataset.twPart);
    if(keyboard)(complete()?play:steps.children[shown.step]).focus();
  });
  on(canvas,'keydown',event=>{
    if(event.altKey || event.metaKey || event.ctrlKey)return;
    if([' ','Enter'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      if(!event.repeat)complete()?toggle():advance();
    }else if(complete() && ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      if(running())return wrong();
      const key=['ArrowLeft','ArrowRight'].includes(event.key)?'speed':'frequency';
      const input=field(key),dir=['ArrowRight','ArrowUp'].includes(event.key)?1:-1;
      const value=Number((shown[key]+dir*Number(input.step)).toFixed(1));
      change(key,Math.max(Number(input.min),Math.min(Number(input.max),value)));
    }
  });
  on(play,'click',toggle);
  on(stop,'click',halt);
  speed.value=String(clock.speed);
  on(speed,'change',()=>clock.setSpeed(Number(speed.value)));
  on(loop,'change',()=>{
    const requested=loop.checked;
    if(requested && shown.phase==='captured' && !replay.ready){
      const before={...shown,phase:'ready',recorded:false};
      replay.accepted(before,{...before,phase:'running'},{type:'start'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  for(const button of settings)on(button,'click',()=>change('approach',button.dataset.twSetting==='1'));
  sliders.forEach((input,i)=>{
    const key=ranges[i][0];
    on(input,'input',()=>{
      const value=input.valueAsNumber;
      preview(key,value);
    });
    on(input,'change',()=>change(key,input.valueAsNumber));
    on(input,'pointercancel',cancelPreview);
  });
  on(window,'blur',cancelPreview);
  on(field('reset'),'click',()=>{replay.stop();send({type:'reset'})});
  on(field('clear'),'click',()=>{replay.stop();send({type:'clear'})});
  try{
    const pref=localStorage.getItem('quanh-3d-quality-v1');
    if(['fhd','4k'].includes(pref))quality.value=pref;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem('quanh-3d-quality-v1',quality.value)}catch{}
    view?.resize();
  });
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  // The comparison is opt-in, low gain and time limited, even in loop mode.
  let audio;
  function silent(){
    if(audio){audio.close().catch(()=>{});audio=null}
    text(field('tone'),'');
  }
  on(field('listen'),'click',async()=>{
    if(audio)return silent();
    if(!result||shown.phase!=='captured')return;
    try{
      const ctx=audio=new AudioContext();
      await ctx.resume();
      if(ctx!==audio)return;
      const reference=result;
      for(const [index,hz] of [reference.frequencyHz,reference.receivedHz].entries()){
        const oscillator=ctx.createOscillator(),gain=ctx.createGain();
        const t0=ctx.currentTime+.05+index*1.25;
        oscillator.frequency.value=hz;
        gain.gain.setValueAtTime(0,t0).linearRampToValueAtTime(.028,t0+.04)
          .setValueAtTime(.028,t0+.93).linearRampToValueAtTime(0,t0+1);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.onended=()=>{if(ctx===audio)index?silent():text(field('tone'),tr('Âm thu ','Received ')+fmt(reference.receivedHz,2)+' Hz')};
        oscillator.start(t0);oscillator.stop(t0+1);
      }
      text(field('tone'),tr('Âm phát ','Emitted ')+reference.frequencyHz+' Hz');
    }catch{silent();text(field('tone'),tr('Thiết bị không phát được âm.','Audio unavailable.'))}
  });
  on(document,'visibilitychange',()=>{if(document.hidden)silent()});
  life.signal.addEventListener('abort',silent);
  const handlers={gate,quality:()=>quality.value,paused:()=>clock.paused,mark,part,preview,change,toggle,wrong};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./doppler-lab-three.js?v=155');
      return canvas=>build({canvas,en,handlers,source});
    },
    activate(nextView){
      view=nextView;
      field('loading').hidden=true;
      record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)field('save').append(record);
      paint(getState());
      view.reset();
    },
    failed(error){
      text(field('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại trang.','Enable WebGL 2 and reload the page.'));
      console.error(error);
    }
  });
  return {
    paint,startFlight(){send({type:'start'})},recorded(){paint(getState())},
    destroy(){clock.cancelAnimationFrame(frame);life.abort();view=null}
  };
}
