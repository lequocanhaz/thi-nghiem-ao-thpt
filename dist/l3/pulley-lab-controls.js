import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';
import {current,plan} from './pulley-lab-model.js?v=171';
import {format} from './pendulum-lab-panel.js?v=167';
import {steps as instructions} from './pulley-lab-panel.js?v=171';

export function mount(host,{getState,dispatch,t}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const life=new AbortController();
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:life.signal});
  const q=k=>host.querySelector(k),ui=k=>q('[data-cm-'+k+']');
  const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const steps=instructions(en,false);
  const views=en?['Bench','Close-up','Graph','Room']:['Toàn bàn','Cận cảnh','Đồ thị','Phòng'];
  const fmt=(v,d)=>format(v,en,d);
  host.classList.add('collision-lab','pl-lab','sl-lab','pu-lab');
  const config=[
    ['massG',tr('Khối lượng tải','Load mass'),'g',100,1000,10],
    ['wheelG',tr('Khối lượng bánh động','Moving pulley mass'),'g',0,100,10],
    ['ropeCm',tr('Dây đã kéo s','Rope travel s'),'cm',0,30,1]
  ];
  host.innerHTML=`<div class="bench-split cm-shell pl-shell">
    <section class="bench-scene">
      <div class="pl-modes" role="group" aria-label="${tr('Kiểu ròng rọc','Pulley type')}">
        <button type="button" data-pulley-mode="fixed">${tr('Ròng rọc cố định','Fixed pulley')}</button>
        <button type="button" data-pulley-mode="movable">${tr('Ròng rọc động','Movable pulley')}</button>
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm số xanh hoặc nhấn phím cách để lắp. Kéo lực kế theo mũi tên hoặc nhấn phím lên để nâng tải, phím xuống để hạ.','Tap the numbered parts or press Space to assemble. Drag the gauge along the arrow or use Up and Down to raise and lower the load.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng bộ ròng rọc…','Building the pulley rig…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
        <div data-cm-transport hidden>
          <button type="button" data-cm-goal>${tr('Tới mốc 20 cm','Move to 20 cm')}</button>
          <button type="button" data-cm-reset>${tr('Hạ về 0','Lower to zero')}</button>
          <select data-cm-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.25,.5,1].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}</select>
          <label><input type="checkbox" data-cm-loop> ${tr('Lặp','Loop')}</label>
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
          <div><span>${tr('Công kéo','Input work')}</span><i><em></em></i><output></output></div>
          <div><span>${tr('Công có ích','Useful work')}</span><i><em></em></i><output></output></div>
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
        ${config.map(([key,label,unit,min,max,step])=>`<label data-pl-row="${key}"><span class="cm-summary">${label}<output></output></span>
          <input type="range" step="${step}" min="${min}" max="${max}" data-setting="${key}" aria-label="${label}"></label>`).join('')}
        <small data-cm-explain></small>
        <div class="pu-ratio"><strong data-cm-law></strong><span data-cm-law-note></span></div>
      </fieldset>
      <label class="nc-sound" data-cm-trace hidden><input type="checkbox" data-cm-trail checked> ${tr('Hiện hướng kéo','Show pull direction')}</label>
      <div class="cm-actions">
        <button type="button" data-cm-defaults>${tr('Thông số gốc','Defaults')}</button>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),run=ui('run'),speed=ui('speed'),loop=ui('loop');
  const modes=[...host.querySelectorAll('[data-pulley-mode]')];
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const fields=config.map(([key,,unit])=>{
    const el=q('[data-setting="'+key+'"]'),row=el.closest('label');
    return {key,unit,el,row,value:row.querySelector('output')};
  });
  const note=ui('note'),trail=ui('trail');
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-pulley-motion-v1');
  on(ui('motion'),'change',()=>sync(false));
  const bars=[...host.querySelectorAll('.nc-energy em')],labels=[...host.querySelectorAll('.nc-energy output')];
  let view,s,busy=false,pending=null,previewState=null,animation=null,frame=0;
  speed.value='1';
  function hint(value,error=false){
    write(note,value);note.classList.toggle('cm-error',error);
  }
  function warn(){
    if(s.step<6)hint(tr('Bước ','Step ')+(s.step+1)+' · '+instructions(en,s.mode==='movable')[s.step],true);
  }
  const field=k=>fields.find(f=>f.key===k);
  const cm=num=>fmt(num,1)+' cm';
  function draw(){
    const state=previewState||s,p=plan(state);
    if(state.step===6){
      write(ui('first'),fmt(p.force,4)+' N');
      write(ui('second'),cm(p.ropeCm));
      write(ui('value'),cm(p.liftCm));
      const row=field('ropeCm');
      row.el.value=String(Math.round(state.ropeCm));
      write(row.value,cm(state.ropeCm));
      for(const [i,v] of [p.work,p.useful].entries()){
        write(labels[i],fmt(v,4)+' J');
        bars[i].style.transform='scaleX('+(v/(p.totalWeight*.30))+')';
      }
      write(ui('pass'),tr('Trọng lượng tải','Load weight')+'  '+fmt(p.weight,4)+' N');
      write(ui('total'),tr('Hiệu suất','Efficiency')+'  '+(p.liftCm?fmt(p.efficiency*100,1)+' %':'—'));
    }
    view?.show(state,p,!!animation,trail.checked);
  }
  function moving(active,index){
    busy=active;
    pending=active?index:null;
    sync(false);
  }
  function sync(render=true){
    const state=previewState||s,step=pending??state.step,ready=step===6;
    const mobile=state.mode==='movable',p=plan(state),names=instructions(en,mobile);
    const running=!!animation,raised=state.ropeCm>0;
    host.dataset.cmStep=String(s.step);
    host.dataset.cmPhase=running?'running':raised?'raised':'ready';
    host.toggleAttribute('data-assembling',busy);
    modes.forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.pulleyMode===s.mode));
      b.disabled=!view||busy||running;
    });
    ui('setup').hidden=ready;
    for(const key of ['settings','transport','results','defaults','trace'])ui(key).hidden=!ready;
    ui('save').hidden=!ready||!!previewState||running;
    ui('clear').hidden=!step;
    ui('clear').disabled=busy||running;
    ui('defaults').disabled=running;
    ui('goal').disabled=running||p.liftCm===20;
    ui('reset').disabled=!raised&&!running;
    tabs[1].disabled=tabs[2].disabled=!ready||busy;
    write(ui('count'),step+' / 6');q('progress').value=step;
    buttons.forEach((b,i)=>{
      b.disabled=!view||busy||i<s.step;
      b.setAttribute('aria-current',String(i===step));
      write(b.firstChild,i<step?'✓':String(i+1));
      write(b.lastChild,names[i]);
    });
    ui('motion').hidden=ready;
    run.disabled=!view||busy;
    write(run,!ready?names[step]:running?tr('Dừng kéo','Stop'):state.ropeCm===p.maxCm?tr('Nâng lại','Lift again'):tr('Nâng đều','Lift steadily'));
    if(pending!==null)hint(tr('Đang lắp · ','Fitting · ')+names[step]);
    else if(!ready)hint(reduced.matches?
      tr('Bật “Hiện chuyển động lắp” để xem từng dụng cụ bay vào vị trí.','Select “Animate assembly” to see each part fly into place.'):
      tr('Chạm dụng cụ có số xanh hoặc vòng cam để lắp.','Tap the numbered part or the orange ring to fit it.'));
    else if(running)hint(tr('Chọn Dừng kéo ở độ cao cần đo.','Select Stop at the desired height.'));
    else if(state.recorded&&!previewState)hint(tr('Đã ghi. Đổi bộ để so sánh với cùng tải.','Saved. Switch pulleys and compare the same load.'));
    else if(raised)hint(tr('Ghi số đo hoặc kéo tiếp. Hạ về 0 trước khi đổi khối lượng.','Record or keep pulling. Lower to zero before changing the mass.'));
    else hint(mobile?tr('Kéo lực kế lên. Quan sát hai nhánh dây cùng đỡ bánh động.','Pull the gauge up. Two strands support the moving wheel.'):
      tr('Kéo lực kế xuống. Quan sát chiều chuyển động của tải.','Pull the gauge down. Watch which way the load moves.'));
    write(ui('primary'),tr('Lực kéo F','Force F'));
    write(ui('secondary'),tr('Dây kéo s','Pull s'));
    write(ui('metric'),tr('Độ nâng h','Lift h'));
    write(ui('explain'),tr('Độ chia lực kế 0,0001 N. Mỗi nấc kéo dây dài 1 cm.','Gauge resolution 0.0001 N. Pull in 1 cm steps.'));
    write(ui('law'),mobile?'2F = (m + M)g   ·   s = 2h':'F = mg   ·   s = h');
    write(ui('law-note'),mobile?
      tr('Hai nhánh dây đỡ cả tải m và bánh động M. Đặt M = 0 để khảo sát trường hợp lí tưởng.','Two strands support load m and pulley M. Set M = 0 for an ideal pulley.'):
      tr('Một nhánh dây đỡ tải. Bánh cố định đổi hướng lực kéo.','One strand supports the load. The wheel changes the pull direction.'));
    for(const {key,unit,el,row,value} of fields){
      row.hidden=key==='wheelG'&&!mobile;
      if(key==='ropeCm')el.max=String(p.maxCm);
      el.disabled=running||key!=='ropeCm'&&raised;
      el.value=String(state[key]);
      if(key!=='ropeCm')write(value,state[key]+' '+unit);
    }
    if(render)draw();
  }
  function stop(){
    cancelAnimationFrame(frame);animation=previewState=null;
  }
  function paint(state){
    stop();s=current(state);sync();
  }
  function fit(index){
    if(host.hasAttribute('data-assembling'))return false;
    if(!view||index!==s.step){warn();return false}
    const rect=canvas.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
    return dispatch({type:'fit',index});
  }
  function change(key,value){
    stop();
    if(!dispatch({type:'set',key,value}))paint(getState());
  }
  function tick(now){
    const a=animation;
    if(!a||life.signal.aborted)return;
    const dt=document.hidden||!a.last?0:Math.min(80,now-a.last);
    a.last=now;
    const delta=dt*.01*plan(s).n*Number(speed.value);
    const v=a.end>=a.x?Math.min(a.end,a.x+delta):Math.max(a.end,a.x-delta);
    a.x=v;
    previewState={...s,ropeCm:v};
    draw();
    if(v===a.end){
      if(!loop.checked)return change('ropeCm',a.end);
      a.end=a.end?0:a.top;
    }
    frame=requestAnimationFrame(tick);
  }
  function lift(end){
    if(animation||busy||s.step!==6)return;
    const x=s.ropeCm===end?0:s.ropeCm;
    animation={x,end,top:end};
    previewState={...s,ropeCm:x};
    sync();frame=requestAnimationFrame(tick);
  }
  function runOrFit(){
    if(!view||busy)return;
    if(s.step<6)return fit(s.step);
    if(animation)return change('ropeCm',Math.round(animation.x));
    lift(plan(s).maxCm);
  }
  function preview(value){
    previewState={...s,ropeCm:value};
    if(!ui('save').hidden)sync();else draw();
  }
  const release=value=>change('ropeCm',Math.round(value));
  const revert=()=>{if(!animation)paint(getState())};
  for(const {key,el} of fields){
    on(el,'input',()=>{
      previewState={...s,[key]:el.valueAsNumber};
      sync();
    });
    on(el,'change',()=>change(key,el.valueAsNumber));
    on(el,'pointercancel',revert);
    on(el,'pointerup',()=>{if(previewState&&s[key]===el.valueAsNumber)revert()});
  }
  for(const b of modes)on(b,'click',()=>{
    if(s.mode!==b.dataset.pulleyMode)dispatch({type:'mode',mode:b.dataset.pulleyMode});
  });
  on(ui('goal'),'click',()=>lift(20*plan(s).n));
  on(trail,'change',draw);
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(run,'click',runOrFit);
  for(const type of ['clear','reset','defaults'])on(ui(type),'click',()=>{
    stop();if(!dispatch({type}))paint(getState());
  });
  on(canvas,'keydown',e=>{
    if(!view||busy)return;
    if(!animation&&s.step===6&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.stopPropagation();e.preventDefault();
      const delta=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
      change('ropeCm',Math.max(0,Math.min(plan(s).maxCm,s.ropeCm+delta*(e.shiftKey?5:1))));
      return;
    }
    if(e.key!==' '&&e.key!=='Enter')return;
    e.stopPropagation();e.preventDefault();
    if(!e.repeat)runOrFit();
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
      const {build}=await import('./pulley-lab-three.js?v=171');
      return canvas=>build({canvas,handlers,en});
    },
    activate(next){
      view=next;ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the pulley rig.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    stop();life.abort();view=null;
  }};
}
