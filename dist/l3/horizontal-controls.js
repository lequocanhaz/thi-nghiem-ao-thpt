import {bindCanvasViews} from './bench-views.js?v=145';
export function mount(host,{getState,dispatch,t,labTime:clock,replay},settings,simulate){
  const tr=(vi,en)=>t([vi,en]), en=tr(false,true);
  const life=new AbortController();
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector);
  const fmt=(v,d=1)=>v.toFixed(d).replace('.',en?'.':',');
  const tip=tr('Kéo núm vàng để đổi độ cao. Kéo vòng cam tới vị trí dự đoán.','Drag the yellow knob to set the height. Move the orange ring to your prediction.');
  const keys=tr('Phím lên xuống chỉnh độ cao, trái phải dịch vòng đích.','Use up and down to set height, left and right to move the target.');
  const fields=[
    ['heightCm',tr('Độ cao h','Height h'),'cm'],
    ['speedMs',tr('Tốc độ đầu v₀','Speed v₀'),'m/s'],
    ['targetCm',tr('Vị trí đích','Target'),'cm']
  ];
  host.classList.add('horizontal-pair');
  host.innerHTML=`<div class="hz-layout">
    <section class="hz-bench">
      <div class="hz-bar">
        <span class="hz-orange">${tr('Ném ngang','Horizontal')}</span>
        <span class="hz-blue">${tr('Rơi tự do','Free fall')}</span>
        <button type="button" data-practice-fit title="${tr('Góc nhìn ban đầu','Reset view')}" aria-label="${tr('Góc nhìn ban đầu','Reset view')}">
          <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M3 10V4h6M3 10l3-3a8 8 0 1 1-1.5 8"/></svg>
        </button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}"><option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option></select>
      </div>
      <div class="hz-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tip} ${keys}"></canvas>
        <div data-hz-loading role="status">${tr('Đang chuẩn bị hai viên bi…','Preparing the two balls…')}</div>
      </div>
      <div class="hz-play">
        <button type="button" data-hz-release disabled>${tr('Thả hai bi','Release')}</button>
        <button type="button" data-practice-pause hidden>${tr('Tạm dừng','Pause')}</button>
        <button type="button" data-hz-again>${tr('Đặt lại','Reset')}</button>
        <select data-hz-rate aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(r=>`<option value="${r}">${String(r).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
        <input type="range" min="0" max="1000" step="1" value="0" data-hz-scrub aria-label="${tr('Tua thời gian','Scrub time')}">
      </div>
      <div class="hz-readings">
        <div><span>${tr('Thời gian','Time')} t</span><b data-hz-time></b></div>
        <div><span>${tr('Độ dời','Travel')} x</span><b data-hz-x></b></div>
        <div><span>${tr('Độ cao còn lại','Height left')}</span><b data-hz-y></b></div>
      </div>
    </section>
    <section class="hz-settings">
      <h2>${tr('Thiết lập thí nghiệm','Experiment setup')}</h2>
      ${fields.map(([name,label,unit])=>{
        const {min,max,step}=settings[name];
        const limits=`min="${min}" max="${max}" step="${step}"`;
        return `<div class="hz-field">
          <label for="hz-${name}">${label}</label>
          <div><input data-hz-value="${name}" id="hz-${name}" type="number" ${limits} inputmode="decimal"><span>${unit}</span></div>
          <input data-hz-range="${name}" type="range" ${limits} aria-label="${label} (${unit})">
        </div>`;
      }).join('')}
      <div class="hz-options">
        <label><input data-hz-guide type="checkbox" checked>${tr('Quỹ đạo dự đoán','Predicted path')}</label>
        <label><input data-hz-compare type="checkbox" checked>${tr('Nối hai bi cùng độ cao','Show equal heights')}</label>
        <label><input data-hz-loop type="checkbox">${tr('Lặp lại','Loop')}</label>
      </div>
      <div class="hz-note" role="status"><b></b><span></span></div>
    </section>
  </div>`;
  const loading=q('[data-hz-loading]'),quality=q('[data-practice-quality]'),fit=q('[data-practice-fit]');
  const release=q('[data-hz-release]'),pause=q('[data-practice-pause]'),again=q('[data-hz-again]');
  const rate=q('[data-hz-rate]'),loop=q('[data-hz-loop]'),scrub=q('[data-hz-scrub]');
  const time=q('[data-hz-time]'),x=q('[data-hz-x]'),y=q('[data-hz-y]');
  const note=q('.hz-note'),heading=q('.hz-note b'),message=q('.hz-note span');
  const controls=fields.map(([key])=>({key,input:q('[data-hz-value='+key+']'),slider:q('[data-hz-range='+key+']')}));
  const options={guide:true,compare:true,quality:'auto'};
  let view,shown,shot,pose,epoch,elapsed=0,frame=0,flying=false;
  const text=(el,str)=>{if(el.textContent!==str)el.textContent=str};
  function status(){
    const paused=clock.paused;
    const reviewing=shown.phase==='done'&&elapsed<shot.duration;
    const phase=reviewing?'review':shown.phase;
    note.dataset.result=phase==='done'?(shot.hit?'hit':'miss'):phase;
    if(phase==='ready'){
      text(heading,tr('Sẵn sàng','Ready'));
      text(message,tip);
    }else if(phase==='done'){
      const hit=tr('Trúng đích!','On target!');
      text(heading,shot.hit?hit:shot.offsetCm>0?tr('Bi vượt đích','Beyond the target'):tr('Bi chưa tới đích','Short of the target'));
      const seconds=fmt(shot.duration,3),miss=Math.abs(shot.offsetCm);
      const error=!shot.hit&&miss<4.05?tr('hơn 4','over 4'):fmt(miss);
      text(message,tr(`Hai bi chạm mặt đo sau ${seconds} s. Bi cam lệch tâm ${error} cm.`,
        `Both balls landed in ${seconds} s. The orange ball landed ${error} cm from the center.`));
    }else{
      text(heading,reviewing?tr('Xem lại','Review'):paused?tr('Đã tạm dừng','Paused'):tr('Đang rơi','In flight'));
      text(message,tr('Quan sát độ cao của hai bi tại cùng một thời điểm.','Compare the heights of both balls at the same instant.'));
    }
  }
  function render(){
    if(!shot)return;
    const p=shot.at(elapsed);
    pose={position:{...p,t:elapsed}};
    text(time,fmt(elapsed,3)+' s');text(x,fmt(p.x*100)+' cm');text(y,fmt(p.y*100)+' cm');
    scrub.value=String(Math.round(1000*elapsed/shot.duration));
    scrub.setAttribute('aria-valuetext',time.textContent);
    view?.show(shown,shot,elapsed);
  }
  function tick(stamp){
    frame=0;
    if(!flying||life.signal.aborted)return;
    elapsed=Math.min(shot.duration,Math.max(0,(stamp-epoch)/1000));
    if(elapsed===shot.duration){
      if(!dispatch({type:'finish',elapsedS:shot.duration})){flying=false;render()}
    }else{
      render();frame=clock.requestAnimationFrame(tick);
    }
  }
  function syncButtons(){
    const active=shown.phase==='flying';
    release.disabled=active||!view;release.hidden=active;
    pause.hidden=!active;pause.disabled=!active||!view;
    pause.textContent=clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause');
    pause.setAttribute('aria-pressed',String(clock.paused));
    again.disabled=!view;
    scrub.disabled=shown.phase==='ready'||!view;
    status();
  }
  function paint(s,preview=false){
    if(!shot||fields.some(([key])=>s[key]!==shown[key]))shot=simulate(s);
    shown=s;
    const active=s.phase==='flying';
    for(const {key,input,slider} of controls){
      input.value=slider.value=String(s[key]);
      input.disabled=slider.disabled=active;
    }
    if(!preview){
      if(!active){
        if(frame)clock.cancelAnimationFrame(frame);
        frame=0;flying=false;
        if(clock.paused)clock.pause(false);
      }else if(!flying&&view){
        flying=true;epoch=clock.performance.now();elapsed=0;
        frame=clock.requestAnimationFrame(tick);
      }
    }
    if(!active)elapsed=s.phase==='done'?shot.duration:0;
    syncButtons();render();
  }
  function adjust(key,value,commit){
    const s=getState();
    if(s.phase==='flying'||!Number.isFinite(value))return;
    const {min,max,step}=settings[key];
    value=Number(Math.min(max,Math.max(min,Math.round(value/step)*step)).toFixed(2));
    if(commit){
      if(value===s[key]||!dispatch({type:'setting',key,value}))paint(getState());
    }else paint({...s,[key]:value,phase:'ready'},true);
  }
  for(const {key,input,slider} of controls){
    on(slider,'input',()=>adjust(key,slider.valueAsNumber,false));
    on(slider,'change',()=>adjust(key,slider.valueAsNumber,true));
    on(slider,'pointercancel',()=>paint(getState()));
    on(input,'change',()=>{
      if(input.value===''||!input.checkValidity())paint(getState());
      else adjust(key,input.valueAsNumber,true);
    });
    on(input,'keydown',e=>{if(e.key==='Enter')input.blur()});
  }
  on(host,'keydown',e=>{
    if (e.target !== q('[data-practice-canvas]')) return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const key=['ArrowLeft','ArrowRight'].includes(e.key)?'targetCm':'heightCm';
    e.preventDefault();e.stopPropagation();
    adjust(key,getState()[key]+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1),true);
  });
  on(release,'click',()=>{if(!flying)dispatch({type:'release'})});
  on(pause,'click',()=>{clock.pause(!clock.paused);syncButtons()});
  on(again,'click',()=>{replay.stop();dispatch({type:'reset'})});
  on(scrub,'input',()=>{
    if(shown.phase==='ready')return;
    elapsed=scrub.valueAsNumber===1000?shot.duration:Math.min(shot.duration,Math.round(shot.duration*scrub.valueAsNumber)/1000);
    if(flying){
      clock.pause(true);
      epoch=clock.performance.now()-elapsed*1000;
    }
    syncButtons();render();
  });
  on(loop,'change',()=>{
    const requested=loop.checked,s=getState();
    if(requested&&s.phase==='done'&&!replay.ready){
      const before={...s,phase:'ready'};
      replay.accepted(before,{...before,phase:'flying'},{type:'release'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  rate.value=String(clock.speed);
  on(rate,'change',()=>clock.setSpeed(+rate.value));
  for(const key of ['guide','compare']){
    const box=q('[data-hz-'+key+']');
    on(box,'change',()=>{options[key]=box.checked;render()});
  }
  try{
    const value=localStorage.getItem('quanh-3d-quality-v1');
    if(['fhd','4k'].includes(value))options.quality=value;
  }catch{}
  quality.value=options.quality;
  on(quality,'change',()=>{
    options.quality=quality.value;
    try{localStorage.setItem('quanh-3d-quality-v1',options.quality)}catch{}
    view?.resize();
  });
  on(fit,'click',()=>view?.reset());
  const ctx={options,adjust,getState,cancel:()=>paint(getState()),en};
  bindCanvasViews(host,life,{
    async load(mode) {
      const create=mode==='2d' ? (await import('./horizontal-plan.js?v=144')).buildPlan
        : (await import('./horizontal-three.js?v=144')).build;
      return canvas=>create({...ctx,canvas});
    },
    activate(next,initial) {
      view=next;
      quality.hidden=!view.spatial;
      loading.hidden=true;
      if(initial)paint(getState());
      else render();
    },
    failed(error) {
      loading.textContent=tr('Không mở được bàn đo. Hãy tải lại trang.','Unable to open the bench. Reload this page.');
      console.error(error);
    }
  });
  return {paint,pose:()=>pose,destroy(){life.abort();clock.cancelAnimationFrame(frame);view=null}};
}
