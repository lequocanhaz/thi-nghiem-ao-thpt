import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';

const parts=['arm','mass','gate'];
const stepOf=s=>!s.arm?0:!s.locked?1:s.gate===null?2:3;

export function mount(host,{getState,dispatch,t,labTime:clock,replay,fields,spans,circularPose,circularAligned,circularAperture}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(v,d=2)=>v.toFixed(d).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=k=>q('[data-cm-'+k+']');
  const write=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  const steps=[
    tr('Gắn tay quay vào trục','Fit the rotating arm'),
    tr('Khóa quả nặng','Lock on the mass'),
    tr('Lắp cổng quang','Mount the photogate')
  ];
  const views={desk:tr('Toàn bàn','Bench'),top:tr('Từ trên','Top'),meter:tr('Đồng hồ','Meter')};
  const config={
    radius:tr('Bán kính r','Radius r'),gate:tr('Vị trí cổng','Gate radius'),
    v:tr('Tốc độ v','Speed v'),m:tr('Khối lượng m','Mass m')
  };
  const metrics={
    pulse:tr('Xung cổng quang','Gate pulses'),time:tr('Thời gian t','Time t'),
    first:tr('Xung đầu t₁','First pulse t₁'),period:tr('Chu kì đo T','Measured T'),
    theta:tr('Góc quay θ','Angle θ'),omega:tr('Tốc độ góc ω','Angular speed ω'),
    acc:tr('Gia tốc hướng tâm','Centripetal acc.'),force:tr('Lực hướng tâm','Centripetal force')
  };
  const limits=key=>fields[key==='gate'?'radius':key];
  function input(key){
    const {min,max,step,unit}=limits(key),label=config[key];
    const attrs=`min="${min}" max="${max}" step="${step}" aria-label="${label} (${unit})"`;
    return `<div class="ci-field">
      <label><span>${label}</span><input type="number" inputmode="decimal" ${attrs}
        ${key==='gate'?'data-circular-gate-field':'data-circular-setting="'+key+'"'}><small>${unit}</small></label>
      <input type="range" data-setting="${key}" ${attrs}>
    </div>`;
  }
  host.classList.add('collision-lab','ci-lab');
  host.innerHTML=`<div class="bench-split cm-shell">
    <section class="bench-scene">
      <div class="cm-bar">
        <div class="cm-views" role="group" aria-label="${tr('Góc nhìn','View')}">
          ${Object.entries(views).map(([key,label])=>`<button type="button" data-cm-view="${key}">${label}</button>`).join('')}
        </div>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="cm-stage">
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm dụng cụ hoặc nhấn phím cách để lắp, chạy và tạm dừng. Kéo quả nặng hoặc cổng quang để chỉnh vị trí.','Tap a part or press Space to assemble, run and pause. Drag the mass or the photogate to adjust its position.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng bàn quay…','Building the turntable…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run data-circular-start class="cm-primary" disabled></button>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
        <div data-cm-transport hidden>
          <button type="button" data-cm-reset>${tr('Dừng','Stop')}</button>
          <select data-cm-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
            <option value="1">${tr('Tốc độ thường','Normal speed')}</option>
            <option value="0.5">${tr('Chậm ½','Slow ½')}</option>
            <option value="0.25">${tr('Chậm ¼','Slow ¼')}</option>
          </select>
          <label><input type="checkbox" data-cm-loop> ${tr('Lặp','Loop')}</label>
          <small data-cm-rate></small>
        </div>
      </div>
      <p data-cm-note data-circular-status role="status"></p>
      <div data-cm-results hidden>
        <div class="ci-measures">${Object.entries(metrics).map(([key,label])=>`<div><span>${label}</span><strong data-circular-readout="${key}"></strong></div>`).join('')}</div>
        <small>T = t₂ − t₁ · ω = 2π/T · a = v²/r · F = ma</small>
        <small>${tr('Cổng quang đo chu kì. Các giá trị ω, a và F được tính từ thông số mô hình.','The gate measures the period. The model calculates ω, a and F from your settings.')}</small>
      </div>
      <div data-cm-save hidden></div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="3" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((label,i)=>`<button type="button" data-cm-part="${i}" data-circular-fit="${parts[i]}"><b>${i+1}</b><span>${label}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        <label class="ci-span">${tr('Thang bán kính','Radius scale')}
          <select data-circular-span>${spans.map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')} m</option>`).join('')}</select>
        </label>
        ${input('radius')}
        <div class="ci-gate">
          ${input('gate')}
          <div><small>${tr('Sai lệch cho phép','Tolerance')} <b data-circular-readout="tolerance"></b></small>
          <button type="button" data-circular-align>${tr('Căn cổng','Align gate')}</button></div>
        </div>
        ${input('v') + input('m')}
      </fieldset>
      <div class="ci-vectors" data-cm-vectors hidden>
        <label><input type="checkbox" data-circular-vector="v" checked>${tr('Vận tốc v','Velocity v')}</label>
        <label><input type="checkbox" data-circular-vector="force" checked>${tr('Lực hướng tâm F','Centripetal force F')}</label>
      </div>
      <div class="cm-actions">
        <button type="button" data-cm-defaults hidden>${tr('Thông số gốc','Defaults')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),speed=ui('speed'),loop=ui('loop');
  const scale=q('[data-circular-span]'),align=q('[data-circular-align]'),note=ui('note');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const controls=Object.keys(config).map(key=>{
    const slider=q('[data-setting="'+key+'"]'),number=slider.previousElementSibling.querySelector('input');
    return {key,slider,number};
  });
  const values={};
  for(const key of [...Object.keys(metrics),'tolerance'])values[key]=q('[data-circular-readout="'+key+'"]');
  const vectors={v:true,force:true};
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-circular-motion-v1');
  let s=getState(),pose=circularPose(s),view=null,previewState=null,pending=null,paused=false;
  let frame=0,last=0,stamp=0;
  clock.setSpeed(1);

  function hint(text,error=false){
    write(note,text);
    note.classList.toggle('cm-error',error);
  }
  function warn(){
    const i=stepOf(s);
    if(i<3)hint(tr('Bước ','Step ')+(i+1)+' · '+steps[i],true);
  }
  function moving(active,index){
    pending=active?index:null;
    sync(false);
  }
  // Keep two revolutions within a readable interval. The model and timer use SI time.
  const factor=p=>2*p.period/Math.max(4,Math.min(8,2*p.period));
  function rateLabel(){
    const rate=factor(pose)*clock.speed;
    write(ui('rate'),tr('1 giây xem ≈ ','1 s playback ≈ ')+fmt(rate,rate<.1?4:2)+tr(' giây mô phỏng',' s simulated'));
  }
  function updateValues(){
    const time=v=>fmt(v,3)+' s';
    const quantity=v=>fmt(v,v<.001?8:v<1?4:2);
    host.dataset.cmPulses=String(pose.pulses);
    write(values.pulse,pose.pulses+'/2');
    write(values.time,time(pose.t));
    write(values.first,pose.pulses?time(pose.period):'—');
    write(values.period,pose.pulses===2?time(pose.period):'—');
    write(values.theta,fmt(pose.theta)+' rad');
    write(values.omega,quantity(pose.omega)+' rad/s');
    write(values.acc,quantity(pose.acc)+' m/s²');
    write(values.force,pose.force<.001?fmt(pose.force*1e6,2)+' µN':quantity(pose.force)+' N');
  }
  function draw(){
    view?.show(previewState||s,pose,s.phase==='running'&&!paused,vectors);
  }
  function sync(render=true){
    const state=previewState||s,step=pending??stepOf(state),ready=step===3;
    const busy=pending!==null,running=state.phase==='running';
    const phase=paused?'paused':state.phase;
    host.dataset.cmStep=String(step);
    host.dataset.cmPhase=phase;
    host.toggleAttribute('data-assembling',busy);
    ui('setup').hidden=ready;
    ui('motion').hidden=ready;
    ui('clear').hidden=step===0;
    ui('clear').disabled=busy||running;
    ui('reset').disabled=!running;
    ui('settings').disabled=running;
    ui('defaults').disabled=running;
    ui('save').hidden=phase!=='captured'||state.recorded===true||replay.preview;
    for(const key of ['settings','transport','results','defaults','vectors'])ui(key).hidden=!ready;
    write(ui('count'),step+' / 3');
    q('progress').value=step;
    buttons.forEach((button,i)=>{
      button.disabled=!view||busy||i<step;
      button.setAttribute('aria-current',String(i===step));
      write(button.firstChild,i<step?'✓':String(i+1));
    });
    run.disabled=!view||busy;
    write(run,!ready?steps[step]:paused?tr('Tiếp tục','Resume'):running?tr('Tạm dừng','Pause'):
      phase==='setup'?tr('Cho quay','Start'):tr('Đo lại','Run again'));
    if(busy)hint(tr('Đang lắp · ','Fitting · ')+steps[step]);
    else if(!ready)hint(reduced.matches?
      tr('Bật “Hiện chuyển động lắp” để xem từng dụng cụ bay vào vị trí.','Select “Animate assembly” to see the parts move into place.'):
      tr('Chạm dụng cụ theo số thứ tự hoặc nhấn phím cách để lắp.','Tap the numbered parts in order or press Space to fit each one.'));
    else if(!circularAligned(state))hint(phase==='missed'?
      tr('Không thu được xung. Căn cổng quang theo bán kính rồi đo lại.','No pulses captured. Align the photogate with the orbit and try again.'):
      tr('Cổng quang lệch quỹ đạo. Kéo cổng về đúng bán kính hoặc chọn “Căn cổng”.','The gate is off the orbit. Drag it to the orbit or choose “Align gate”.'),true);
    else if(paused)hint(tr('Vận tốc tiếp tuyến với quỹ đạo. Lực hướng tâm vuông góc với vận tốc.','Velocity is tangent to the orbit. Centripetal force is perpendicular to velocity.'));
    else if(replay.preview)hint(tr('Đang phát lại. Bỏ chọn “Lặp” để xem số đo đã chốt.','Replaying. Turn off “Loop” to review the measurement.'));
    else if(running)hint(tr('Cổng đếm mỗi lần vật trở lại. Tạm dừng để xem hướng các vectơ.','Each return triggers a pulse. Pause to inspect the vectors.'));
    else if(state.recorded)hint(tr('Đã ghi vào sổ. Thử tăng gấp đôi tốc độ và so sánh lực hướng tâm.','Recorded. Double the speed and compare the centripetal forces.'));
    else if(phase==='captured')hint(tr('Đã nhận hai xung. Hiệu hai thời điểm là chu kì T. Ghi số đo vào sổ để so sánh.','Two pulses captured. Their time difference gives the period T. Record the reading for comparison.'));
    else hint(tr('Kéo quả nặng và cổng quang đến cùng bán kính. Cho quay hai vòng để đo chu kì.','Move the mass and photogate to the same radius. Run two turns to measure the period.'));
    if(ready){
      scale.value=String(state.span);
      for(const {key,slider,number} of controls){
        if(key==='radius'||key==='gate')slider.max=number.max=String(state.span);
        slider.value=String(state[key]);
        number.value=state[key].toFixed(2);
      }
      align.disabled=state.radius===state.gate;
      host.dataset.cmAligned=String(circularAligned(state));
      write(values.tolerance,'±'+fmt(circularAperture(state.span),3)+' m');
      rateLabel();
      updateValues();
    }
    if(render)draw();
  }
  function stop(){
    if(frame)clock.cancelAnimationFrame(frame);
    frame=last=stamp=0;
  }
  function tick(now){
    frame=0;
    if(life.signal.aborted||paused||s.phase!=='running')return;
    const end=2*pose.period;
    const elapsed=pose.t+Math.max(0,now-last)*factor(pose)/1000;
    last=now;
    if(elapsed>=end){
      if(!dispatch({type:'finish',elapsedS:end})){
        paused=true;
        sync();
        hint(tr('Không thể chốt hai xung. Hãy mở lượt mới.','Could not complete the reading. Start a new trial.'),true);
      }
      return;
    }
    const previous=pose.pulses;
    pose=circularPose(s,elapsed);
    if(now-stamp>=60*clock.speed||pose.pulses!==previous){
      stamp=now;
      updateValues();
    }
    draw();
    frame=clock.requestAnimationFrame(tick);
  }
  function animate(){
    last=clock.performance.now();
    frame=clock.requestAnimationFrame(tick);
  }
  function paint(state){
    stop();
    s=state;
    previewState=null;
    paused=false;
    pose=circularPose(s);
    sync();
    if(view&&s.phase==='running')animate();
  }
  function fit(index){
    if(!view||pending!==null)return false;
    if(index!==stepOf(s)||index>=3){warn();return false}
    const rect=canvas.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
    return dispatch({type:'fit',part:parts[index]});
  }
  function runOrFit(){
    if(!view||pending!==null||previewState)return;
    const index=stepOf(s);
    if(index<3)return fit(index);
    if(s.phase!=='running')return dispatch({type:'start'});
    paused=!paused;
    if(paused)stop();else animate();
    sync();
  }
  function editable(){
    return stepOf(s)===3&&s.phase!=='running'&&pending===null;
  }
  function snap(key,value){
    const {min,max,step}=limits(key);
    const cap=key==='radius'||key==='gate'?s.span:max;
    return Number(Math.min(cap,Math.max(min,min+Math.round((value-min)/step)*step)).toFixed(2));
  }
  function preview(key,value){
    if(!editable()||!Number.isFinite(value))return;
    const next=snap(key,value);
    if(previewState?.[key]===next)return;
    previewState={...s,[key]:next,phase:'setup',recorded:false};
    pose=circularPose(previewState);
    sync();
  }
  function revert(){
    if(previewState)paint(getState());
  }
  function release(key,value){
    if(!editable())return;
    if(!Number.isFinite(value))return paint(getState());
    const next=snap(key,value);
    if(next===s[key])return paint(getState());
    const action=key==='gate'?{type:'gate',radius:next}:{type:'setting',key,value:next};
    if(!dispatch(action))paint(getState());
  }
  for(const {key,slider,number} of controls){
    on(slider,'input',()=>preview(key,slider.valueAsNumber));
    on(slider,'change',()=>release(key,slider.valueAsNumber));
    on(slider,'pointercancel',revert);
    on(slider,'pointerup',()=>{if(slider.valueAsNumber===s[key])revert()});
    on(number,'change',()=>{
      if(!number.validity.valid||!Number.isFinite(number.valueAsNumber)){
        const {min,max,step}=number;
        number.value=s[key].toFixed(2);
        const range=fmt(+min)+' – '+fmt(+max);
        hint(config[key]+tr(' cần nằm trong khoảng ',' must be in the range ')+range+
          tr(', bước ',' in steps of ')+fmt(+step)+'.',true);
        return;
      }
      release(key,number.valueAsNumber);
    });
  }
  on(scale,'change',()=>{
    const value=Number(scale.value);
    if(s.radius>value||s.gate>value){
      scale.value=String(s.span);
      return hint(tr('Đưa quả nặng và cổng quang vào trong thang mới trước.','Move both the mass and the gate inside the new scale first.'),true);
    }
    if(!dispatch({type:'span',value}))paint(getState());
  });
  on(align,'click',()=>release('gate',s.radius));
  for(const box of host.querySelectorAll('[data-circular-vector]'))on(box,'change',()=>{
    vectors[box.dataset.circularVector]=box.checked;
    draw();
  });
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  on(speed,'change',()=>{
    clock.setSpeed(Number(speed.value));
    rateLabel();
  });
  on(loop,'change',()=>replay.toggle());
  replay.listen(()=>{loop.checked=replay.enabled});
  on(ui('motion'),'change',()=>sync(false));
  on(ui('reset'),'click',()=>{
    if(replay.preview)return replay.stop();
    if(s.phase==='running')dispatch({type:'cancel'});
  });
  for(const type of ['clear','defaults'])on(ui(type),'click',()=>{
    replay.stop();
    dispatch({type});
  });
  on(canvas,'keydown',event=>{
    if(!view||pending!==null||![' ','Enter'].includes(event.key))return;
    event.stopPropagation();
    event.preventDefault();
    if(!event.repeat)runOrFit();
  });
  const pref='quanh-3d-quality-v1';
  try{
    const saved=localStorage.getItem(pref);
    if(['fhd','4k'].includes(saved))quality.value=saved;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem(pref,quality.value)}catch{}
    view?.resize();
  });
  const handlers={reduced,moving,fit,warn,preview,select:runOrFit,release,revert,
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./circular-lab-three.js?v=175');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;
      ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn quay 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the turntable.'));
      console.error(error);
    }
  });
  return {paint,pose:()=>pose,recorded:()=>paint(getState()),destroy(){
    stop();life.abort();view=null;
  }};
}
