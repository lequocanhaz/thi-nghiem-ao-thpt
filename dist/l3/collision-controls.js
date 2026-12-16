import {motionChoice} from './assembly-choice.js?v=166';
import {bindCanvasViews} from './bench-views.js?v=148';
import {current,plan} from './collision-model.js?v=165';
import {fmt,sign} from './collision-panel.js?v=165';

export function mount(host,{getState,dispatch,t,labTime:clock,replay}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const life=new AbortController();
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:life.signal});
  const q=sel=>host.querySelector(sel),ui=key=>q('[data-cm-'+key+']');
  const write=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const steps=en?['Set the rail on its feet','Place cart A','Place cart B','Fit the two bumpers','Pair the sensors']:
    ['Đặt ray lên chân đỡ','Đặt xe A lên ray','Đặt xe B lên ray','Gắn hai đầu va chạm','Kết nối cảm biến'];
  const views=en?['Bench','Carts','Graph','Room']:['Toàn bàn','Hai xe','Đồ thị','Phòng'];
  const labels=[tr('Xe A','Cart A'),tr('Xe B','Cart B'),tr('Tổng','Total')];
  const carts=[1,2].map(i=>`<div class="cm-cart">
    <label><b>${labels[i-1]}</b><select data-setting="m${i}" aria-label="${tr('Khối lượng','Mass')} ${labels[i-1]}">
      ${[.25,.50,.75,1].map(v=>`<option value="${v}">${v*1000} g</option>`).join('')}
    </select></label>
    ${[['u',tr('Vận tốc đầu','Initial velocity'),-1.2,1.2],['x',tr('Vị trí đầu','Starting position'),.09,2.11]].map(([k,name,min,max])=>
      `<label><span>${name}<output data-val="${k+i}"></output></span>
         <input type="range" data-setting="${k+i}" min="${min}" max="${max}" step="0.01" aria-label="${name} ${labels[i-1]}"></label>`).join('')}
  </div>`).join('');
  host.classList.add('collision-lab');
  host.innerHTML=`<div class="bench-split cm-shell">
    <section class="bench-scene">
      <div class="cm-bar">
        <div class="cm-views" role="group" aria-label="${tr('Góc nhìn','View')}">
          ${['desk','close','graph','room'].map((v,i)=>`<button type="button" data-cm-view="${v}">${views[i]}</button>`).join('')}
        </div>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="cm-stage">
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm dụng cụ hoặc kéo đến vòng cam. Kéo nền để xoay. Phím cách để lắp hoặc thả xe.','Tap a part or drag to the orange ring. Drag the background to rotate. Space fits a part or launches the carts.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng ray và hai xe…','Preparing the carts and track…')}</div>
        <div class="cm-speed-tags" data-cm-tags hidden><b></b><b></b></div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <div data-cm-transport hidden>
          <button type="button" data-cm-contact>${tr('Lúc chạm','At impact')}</button>
          <button type="button" data-cm-reset>${tr('Về đầu','Rewind')}</button>
          <select data-cm-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}</select>
          <label><input type="checkbox" data-cm-loop> ${tr('Lặp','Loop')}</label>
          <div class="cm-time"><input type="range" data-cm-time min="0" max="1" step="any" value="0" aria-label="${tr('Tua thời gian','Scrub time')}"><output data-cm-clock></output></div>
        </div>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results hidden>
        <div class="cm-summary"><b>${tr('Động lượng','Momentum')} · kg·m/s</b><strong data-cm-phase></strong></div>
        <table><thead><tr><th>${tr('Xe','Cart')}</th><th>${tr('Trước','Before')}</th><th>${tr('Sau','After')}</th><th>Δp</th></tr></thead>
        <tbody>${labels.map(label=>`<tr><th scope="row">${label}</th><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
        <div class="cm-summary"><span>${tr('Động năng','Kinetic energy')}</span><b data-cm-energy></b></div>
      </div>
      <div data-cm-save></div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="5" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((name,i)=>`<button type="button" data-cm-part="${i}"><b>${i+1}</b>${name}</button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        <label>${tr('Kiểu va chạm','Collision type')}
          <select data-setting="e">
            <option value="1">${tr('Đệm từ · Đàn hồi','Magnetic · Elastic')} (e = 1)</option>
            <option value="0">${tr('Miếng dính · Va chạm mềm','Velcro · Sticking')} (e = 0)</option>
            <option value="0.55">${tr('Đệm cao su · e = 0,55','Rubber · e = 0.55')}</option>
          </select>
        </label>
        ${carts}
        <small>${tr('Vị trí tính theo tâm xe. Chiều dương từ trái sang phải khi nhìn từ phía trước.','Positions refer to cart centres. Positive is to the right in the front view.')}</small>
      </fieldset>
      <div class="cm-actions">
        <button type="button" data-cm-defaults>${tr('Thông số gốc','Defaults')}</button>
        <button type="button" data-cm-clear>${tr('Tháo bộ','Disassemble')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),scrub=ui('time'),speed=ui('speed'),loop=ui('loop');
  const tabs=Array.from(host.querySelectorAll('[data-cm-view]'));
  const buttons=Array.from(host.querySelectorAll('[data-cm-part]'));
  const fields=Array.from(host.querySelectorAll('[data-setting]'));
  const cells=Array.from(host.querySelectorAll('td'));
  const tags=ui('tags'),speeds=tags.children;
  const note=ui('note'),phase=ui('phase'),energy=ui('energy'),timer=ui('clock');
  let view,model,s,previewState,lastWeigh=0,frame=0,epoch=0,time=0,impact,playing=false;
  function hint(message,bad=false){
    write(note,message);note.classList.toggle('cm-error',bad);
  }
  function warn(){
    if(s.step<5)hint(tr('Hãy lắp đúng thứ tự. Bước ','Fit the parts in order. Step ')+(s.step+1)+' · '+steps[s.step],true);
  }
  function summary(){
    const hit=model.valid&&time>=model.tHit;
    if(impact===hit)return;
    impact=hit;
    tags.hidden=!model.valid;
    if(model.valid){
      const cfg=previewState||s;
      write(speeds[0],'A  '+sign(hit?model.v1:cfg.u1,en)+' m/s');
      write(speeds[1],'B  '+sign(hit?model.v2:cfg.u2,en)+' m/s');
    }
    write(phase,!model.valid?'—':hit?tr('Sau va chạm','After impact'):tr('Trước va chạm','Before impact'));
    for(const [i,key] of ['p1','p2','p'].entries()){
      const a=model.before?.[key],b=model.after?.[key];
      for(const [j,v] of [a,b,b-a].entries())write(cells[3*i+j],model.valid&&(!j||hit)?sign(v,en):'—');
    }
    write(energy,model.valid?fmt(model.before.K,en,3)+' → '+(hit?fmt(model.after.K,en,3):'—')+' J':'—');
  }
  function draw(){
    if(s.step===5){
      summary();
      scrub.value=String(time);
      write(timer,fmt(time,en)+' s');
    }
    view?.show(previewState||s,model,time,playing&&!clock.paused,lastWeigh);
  }
  function sync(){
    const ready=s.step===5,done=s.phase==='done',valid=model.valid;
    host.dataset.cmStep=String(s.step);host.dataset.cmPhase=s.phase;
    ui('setup').hidden=ready;ui('settings').hidden=!ready;
    ui('transport').hidden=ui('results').hidden=ui('defaults').hidden=!ready;
    if(!ready)tags.hidden=true;
    ui('save').hidden=!ready||!!previewState||done&&time<model.tHit;
    ui('clear').disabled=!s.step;
    write(ui('count'),s.step+' / 5');
    q('progress').value=s.step;
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',String(i===s.step));
      write(b.firstChild,i<s.step?'✓':String(i+1));
    });
    moving(host.hasAttribute('data-assembling'));
    scrub.max=String(model.duration||1);
    write(run,!ready?steps[s.step]:playing?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):done?tr('Thả lại','Repeat'):tr('Thả xe','Release'));
    if(!ready)hint(tr('Chạm vào dụng cụ có số xanh hoặc kéo đến vòng cam.','Tap the numbered part or drag it to the orange ring.'));
    else if(!valid)hint(en?model.reasonEn:model.reason,true);
    else if(playing)hint(clock.paused?tr('Đã dừng. Kéo thanh thời gian để so sánh vận tốc hai xe.','Paused. Scrub the timeline to compare cart velocities.'):
      tr('Theo dõi vận tốc trên xe và đồ thị v(t).','Watch the cart speeds and the velocity graph.'));
    else if(done&&time<model.tHit)hint(tr('Đang xem lại trước va chạm. Chọn “Lúc chạm” để trở về kết quả.','Reviewing the approach. Choose “At impact” to see the result.'));
    else if(done)hint(s.recorded?tr('Đã ghi vào sổ tay. Đổi khối lượng hoặc đệm để đo tiếp.','Recorded. Change the masses or bumpers for another trial.'):
      tr('So sánh tổng động lượng trước và sau, rồi ghi số đo của lượt vừa hoàn tất.','Compare total momentum before and after, then record the completed trial.'));
    else hint(tr('Kéo xe để chọn vị trí. Chạm A hoặc B trên bảng phía trước để thêm 250 g.','Drag the carts to place them. Tap A or B on the front panel to add 250 g.'));
    updateFields();
    impact=null;draw();
  }
  function updateFields(){
    const state=previewState||s;
    for(const field of fields){
      const key=field.dataset.setting;
      field.value=String(state[key]);
      if(field.type==='range'){
        const label=fmt(state[key],en)+(key[0]==='x'?' m':' m/s');
        field.setAttribute('aria-valuetext',label);
        write(q('[data-val='+key+']'),label);
      }
    }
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
    if(s.step<5)return fit(s.step);
    if(!model.valid)return;
    if(playing){clock.pause(!clock.paused);sync();return}
    if(s.phase==='done'&&!dispatch({type:'reset'}))return;
    dispatch({type:'start'});
  }
  function seek(target){
    if(!model.valid||s.step!==5)return;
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
  function value(key,v){
    if(key==='x1')v=Math.max(.09,Math.min(s.x2-.19,v));
    if(key==='x2')v=Math.min(2.11,Math.max(s.x1+.19,v));
    return Math.round(v*100)/100;
  }
  function change(key,n){
    if(playing||s.step!==5)return;
    replay.stop();
    if(key[0]==='m')lastWeigh=Number(key[1])-1;
    const v=value(key,n);
    if(v===s[key]||!dispatch({type:'set',key,value:v}))paint(getState());
  }
  // A slider gesture is a single recorded setup change, including when
  // a cart is dragged from the back of the bench.
  function preview(key,n){
    if(playing||s.step!==5)return;
    previewState={...s,[key]:value(key,n),phase:'ready'};
    model=plan(previewState);time=0;sync();
  }
  function commit(accept){
    const key=previewState&&Object.keys(previewState).find(k=>k!=='phase'&&previewState[k]!==s[k]);
    if(accept&&key)change(key,previewState[key]);
    else paint(getState());
  }
  for(const el of fields){
    const key=el.dataset.setting;
    if(el.type==='range'){
      on(el,'input',()=>preview(key,el.valueAsNumber));
      on(el,'pointercancel',()=>commit(false));
    }
    on(el,'change',()=>change(key,+el.value));
  }
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  on(ui('contact'),'click',()=>seek(model.tHit));
  on(scrub,'input',()=>seek(scrub.valueAsNumber));
  for(const type of ['clear','reset','defaults'])on(ui(type),'click',()=>{
    replay.stop();
    if(type==='clear'||type==='defaults')lastWeigh=0;
    dispatch({type});
  });
  on(canvas,'keydown',e=>{
    if(e.key!==' '&&e.key!=='Enter')return;
    e.stopPropagation();e.preventDefault();
    if(!e.repeat)runOrFit();
  });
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
  const reduced=motionChoice(ui('setup'),en,life.signal);
  function moving(active){
    host.toggleAttribute('data-assembling',active);
    run.disabled=!view||active||s.step===5&&!model.valid;
    ui('reset').disabled=active;
    ui('defaults').disabled=playing||active;
    tabs[1].disabled=s.step!==5||active;
    buttons.forEach((b,i)=>b.disabled=!view||active||i<s.step);
    if(s.step===5){
      ui('contact').disabled=active||!model.valid;
      scrub.disabled=active||!model.valid;
      ui('settings').disabled=active||playing;
    }
  }
  const handlers={reduced,moving,fit,warn,preview,commit,change,
    maxMass(){hint(tr('Xe đã đạt 1 kg. Chọn khối lượng nhỏ hơn trong phần thiết lập để tháo gia trọng.','Cart at 1 kg. Select a lower mass in the settings to remove weights.'))},
    quality:()=>quality.value,speed:()=>clock.speed,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name))),
    weigh(i){lastWeigh=i;draw();hint(labels[i]+' · '+s[i?'m2':'m1']*1000+' g. '+tr('Kéo xe để đổi vị trí.','Drag to change the starting position.'))}
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./collision-three.js?v=166');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the track.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();clock.cancelAnimationFrame(frame);view=null;
  }};
}
