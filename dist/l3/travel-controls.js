import {bindCanvasViews} from './bench-views.js?v=148';
import {model,parts,labels,hints,times} from './travel-model.js?v=153';

function text(el,value){
  if(el.textContent!==value)el.textContent=value;
}

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-tw-'+key+']');
  const ranges=[
    ['frequency',tr('Tần số f','Frequency f'),1.5,4,.1,'Hz'],
    ['amplitude',tr('Biên độ','Amplitude'),5,25,1,'mm'],
    ['a',tr('Đầu dò A','Probe A'),10,290,1,'cm'],
    ['b',tr('Đầu dò B','Probe B'),10,290,1,'cm']
  ];
  const meters=[
    ['delay',tr('Độ trễ Δt','Delay Δt'),'s','travelTimeS'],
    ['period',tr('Chu kì T','Period T'),'s','periodS'],
    ['v',tr('Tốc độ v','Speed v'),'m/s','speedMPerS'],
    ['lambda',tr('Bước sóng λ','Wavelength λ'),'m','wavelengthM']
  ];
  const modes=[
    ['string',tr('Sóng ngang','Transverse'),tr('Dây căng','String'),'M2 12C8 -1 12 -1 18 12S28 25 34 12'],
    ['spring',tr('Sóng dọc','Longitudinal'),tr('Lò xo','Spring'),'M2 5v14M5 4v16M8 5v14M12 5v14M18 5v14M24 5v14M28 5v14M31 4v16M34 5v14']
  ];
  const dataModes=()=>modes.map(([key,name,medium,path])=>`
    <button type="button" data-tw-mode="${key}">
      <svg aria-hidden="true" width="36" height="24" viewBox="0 0 36 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${path}"/></svg>
      <span>${name}<small>${medium}</small></span>
    </button>`).join('');
  const dataRange=([key,name,lo,hi,by])=>`
    <div class="tw-range">
      <label for="tw-${key}"><span>${name}</span><b data-tw-${key}-value></b></label>
      <input id="tw-${key}" data-tw-${key} type="range" min="${lo}" max="${hi}" step="${by}">
    </div>`;
  host.classList.add('travel-lab');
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
          'Kéo nền để xoay. Nhấn phím cách để lắp, phát hoặc tạm dừng. Dùng mũi tên trái phải để di chuyển A, giữ Shift để di chuyển B. Dùng mũi tên lên xuống để đổi tần số.',
          'Drag the background to rotate. Press Space to assemble, play or pause. Left and right move A, with Shift move B. Up and down change frequency.')}"></canvas>
        <button type="button" data-tw-pin hidden><b></b><span></span></button>
        <div data-tw-loading role="status">${tr('Đang dựng bộ thí nghiệm sóng cơ…','Preparing the wave apparatus…')}</div>
      </div>
      <button type="button" data-tw-next disabled></button>
      <div class="tw-player" hidden>
        <button type="button" data-tw-play></button>
        <button type="button" data-tw-stop>${tr('Dừng','Stop')}</button>
        <select data-tw-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(n=>`<option value="${n}">${String(n).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
        <label><input type="checkbox" data-tw-loop>${tr('Lặp','Loop')}</label>
        <div data-tw-save></div>
      </div>
      <p data-tw-note role="status"></p>
      <div class="tw-meters" hidden>
        ${meters.map(([key,name,unit])=>`<div><small>${name}</small><b data-tw-${key}></b> <span>${unit}</span></div>`).join('')}
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <div class="tw-modes" role="group" aria-label="${tr('Dạng sóng','Wave type')}">${dataModes()}</div>
      <details data-tw-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-tw-count></b></summary>
        <div class="tw-steps">
          ${parts.map((key,i)=>`<button type="button" data-tw-part="${key}"><b>${i+1}</b><span>${t(labels[key])}</span></button>`).join('')}
        </div>
      </details>
      <div class="tw-controls" hidden>
        ${ranges.slice(0,2).map(dataRange).join('')}
        <b id="tw-setting-title"></b>
        <div class="tw-values" role="group" aria-labelledby="tw-setting-title">
          ${[0,1,2].map(i=>`<button type="button" data-tw-setting="${i}"></button>`).join('')}
        </div>
        ${ranges.slice(2).map(dataRange).join('')}
        <div class="tw-distance">${tr('Khoảng cách AB','Distance AB')} <b data-tw-distance></b></div>
      </div>
      <div class="tw-reset">
        <button type="button" data-tw-reset>${tr('Đặt lại','Reset')}</button>
        <button type="button" data-tw-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="tw-method">
        <b>v = AB / Δt &nbsp; · &nbsp; λ = vT</b>
        <p data-tw-motion></p>
        <small>${tr('Δt là độ trễ giữa lần đầu A và B có li độ cực đại dương. T là thời gian giữa hai lần liên tiếp B đạt cực đại dương.',
           'Δt is the delay between the first positive peaks at A and B. T is the interval between successive positive peaks at B.')}</small>
      </div>
    </section>
  </div>`;
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const modeButtons=host.querySelectorAll('button[data-tw-mode]'),settings=host.querySelectorAll('[data-tw-setting]');
  const sliders=ranges.map(([key])=>field(key));
  const steps=q('.tw-steps'),setup=field('setup'),next=field('next'),pin=field('pin');
  const player=q('.tw-player'),play=field('play'),stop=field('stop'),speed=field('speed'),loop=field('loop');
  const note=field('note'),time=field('time'),status=field('status'),values=meters.map(([key])=>field(key));
  let view,record,shown=getState(),frame=0,epoch=0,elapsed=0,events,result;
  let previewing=false,wasDisabled=false;
  const complete=()=>shown.step===parts.length;
  const running=()=>shown.phase==='running';
  const partName=key=>key==='medium'?modes[shown.mode==='string'?0:1][2]:t(labels[key]);
  const instruction=()=>t(hints[parts[shown.step]]);
  function hint(){
    if(!complete())return (shown.step===0?tr('Chạm vào dụng cụ hoặc kéo đến vòng vàng. ','Tap a part or drag it to the yellow ring. '):'')+instruction();
    if(replay.preview)return tr('Đang phát lại. Tắt Lặp để trở về lượt đo.','Replaying. Turn off Loop to return to your measurement.');
    if(running())return clock.paused?tr('Bấm Tiếp tục để đo tiếp hoặc Dừng để chỉnh dụng cụ.','Resume the measurement or stop to adjust the apparatus.'):
      tr('Quan sát A và B. Khi nào B lặp lại chuyển động của A?','Watch A and B. When does B repeat the motion of A?');
    if(shown.recorded)return tr('Đã ghi vào sổ tay. Đổi tần số rồi đo lại để so sánh bước sóng.','Recorded. Change the frequency and repeat to compare wavelengths.');
    if(shown.phase==='captured')return tr('Đã đo xong. Đối chiếu bước sóng trên thước rồi ghi số đo.','Measurement complete. Compare the wavelength with the scale, then record the reading.');
    return tr('Kéo hai đầu dò A và B trên thước, cách nhau ít nhất 20 cm. Bấm Phát sóng.','Drag A and B along the ruler at least 20 cm apart, then start the wave.');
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
    const spring=s.mode==='spring';
    modeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.twMode===s.mode)));
    text(q('#tw-setting-title'),spring?tr('Độ cứng k (mN/m)','Stiffness k (mN/m)'):tr('Lực căng F (mN)','Tension F (mN)'));
    settings.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===s.setting));
      text(button,spring?fmt([1000/75,30,4000/75][i],2):String([40,90,160][i]));
    });
    text(field('motion'),spring?
      tr('Vòng lò xo dao động dọc theo hướng truyền sóng. Hai vùng nén liên tiếp cách nhau một bước sóng.',
         'Coils oscillate along the direction of propagation. Consecutive compressions are one wavelength apart.'):
      tr('Phần tử dây dao động vuông góc với hướng truyền sóng. Biên độ trên hình được phóng đại 6 lần.',
         'String elements oscillate perpendicular to the direction of propagation. Displacement is shown at 6× scale.'));
    field('a').setAttribute('aria-valuemax',s.b-20);
    field('b').setAttribute('aria-valuemin',s.a+20);
    ranges.forEach(([key],i)=>{
      const unit=ranges[i][5];
      const value=fmt(s[key],key==='frequency'?1:0)+' '+unit;
      sliders[i].value=s[key];
      sliders[i].setAttribute('aria-valuetext',value);
      text(field(key+'-value'),value);
    });
    text(field('distance'),fmt((s.b-s.a)/100,2)+' m');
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
      if(parts[i]==='medium')text(button.lastElementChild,partName('medium'));
    });
    next.hidden=ready;
    next.disabled=!view;
    pin.hidden=true;
    if(!ready){
      const name=partName(parts[step]);
      text(pin.firstElementChild,String(step+1));
      text(pin.lastElementChild,name);
      pin.setAttribute('aria-label',name);
      text(next,tr('Lắp ','Fit ')+name.charAt(0).toLowerCase()+name.slice(1));
    }
    time.hidden=player.hidden=q('.tw-meters').hidden=q('.tw-controls').hidden=!ready;
    text(play,active?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):
      done?tr('Đo lại','Repeat'):tr('Phát sóng','Start wave'));
    stop.disabled=!active;
    play.disabled=loop.disabled=!view;
    field('reset').disabled=!view || active || !ready;
    field('clear').disabled=!view || active || !step;
    for(const control of [...modeButtons,...sliders,...settings])control.disabled=!view || active;
    note.classList.remove('tw-warning');
    text(note,hint());
  }

  // Reveal each pair of readings only once the corresponding peak has
  // reached B. Use the model's millisecond timers for both view and notebook.
  function draw(){
    if(complete()){
      text(time,fmt(elapsed,3)+' s');
      for(let i=0;i<meters.length;i++){
        const reached=elapsed>=(i%2?events.secondB:events.firstB);
        text(values[i],reached?fmt(result[meters[i][3]],3):'—');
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
    events=times(shown);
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
  // Keep both probe sliders on the same scale while enforcing the
  // 20 cm gap. End, Home and touch all stop at the nearest valid mark.
  function limit(key,value){
    if(key==='a')return Math.min(shown.b-20,value);
    if(key==='b')return Math.max(shown.a+20,value);
    return value;
  }
  on(canvas,'keydown',event=>{
    if(event.altKey || event.metaKey || event.ctrlKey)return;
    if([' ','Enter'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      if(!event.repeat)complete()?toggle():advance();
    }else if(complete() && ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      if(running())return wrong();
      const key=['ArrowLeft','ArrowRight'].includes(event.key)?(event.shiftKey?'b':'a'):'frequency';
      const input=field(key),dir=['ArrowRight','ArrowUp'].includes(event.key)?1:-1;
      const value=Number((shown[key]+dir*Number(input.step)).toFixed(1));
      change(key,limit(key,Math.max(Number(input.min),Math.min(Number(input.max),value))));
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
  for(const button of modeButtons)on(button,'click',()=>change('mode',button.dataset.twMode));
  for(const button of settings)on(button,'click',()=>change('setting',Number(button.dataset.twSetting)));
  sliders.forEach((input,i)=>{
    const key=ranges[i][0];
    on(input,'input',()=>{
      const value=limit(key,input.valueAsNumber);
      if(value!==input.valueAsNumber)input.value=value;
      preview(key,value);
    });
    on(input,'change',()=>change(key,limit(key,input.valueAsNumber)));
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
  const handlers={quality:()=>quality.value,paused:()=>clock.paused,mark,part,preview,change,toggle,wrong};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./travel-three.js?v=153');
      return canvas=>build({canvas,en,handlers});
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
    paint,recorded(){paint(getState())},
    destroy(){clock.cancelAnimationFrame(frame);life.abort();view=null}
  };
}
