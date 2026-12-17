import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';
import {experiments} from '../experiments.js?v=59';

const parameters=experiments.find(e=>e.id==='hydraulic_press').params;
const steps=['input','output','hose','gauge','fill','valve'];
const prop=key=>key==='fill'?'filled':key==='valve'?'open':key;
const scale={small:20,large:10,force:20};

export function mount(host,{getState,dispatch,t,normalize,observe,nextStep}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const number=new Intl.NumberFormat(en?'en-US':'vi-VN',{maximumFractionDigits:3,useGrouping:false});
  const fmt=n=>number.format(n);
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=key=>q('[data-cm-'+key+']');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  const views={desk:tr('Toàn bàn','Bench'),front:tr('Chính diện','Front'),meter:tr('Đồng hồ','Meter')};
  const parts={
    input:tr('Pít-tông vào','Input piston'),output:tr('Pít-tông ra','Output piston'),
    hose:tr('Ống dẫn dầu','Oil hose'),gauge:tr('Áp kế','Gauge'),
    fill:tr('Nạp dầu','Fill oil'),valve:tr('Mở van','Open valve')
  };
  const tasks={
    input:tr('Lắp pít-tông vào','Fit input piston'),output:tr('Lắp pít-tông ra','Fit output piston'),
    hose:tr('Nối ống dẫn dầu','Connect the oil hose'),gauge:tr('Gắn áp kế','Fit the gauge'),
    fill:tr('Nạp dầu và xả khí','Fill and bleed'),valve:tr('Mở van thông','Open the valve')
  };
  const fields={
    small:tr('Tiết diện vào S₁','Input area S₁'),
    large:tr('Tiết diện ra S₂','Output area S₂'),
    force:tr('Lực đặt F₁','Set force F₁')
  };
  const readings={
    inputStrokeMm:[tr('Đi xuống h₁','Travel down h₁'),'mm'],
    outputStrokeMm:[tr('Đi lên h₂','Travel up h₂'),'mm'],
    pressureKPa:[tr('Áp suất dư p','Gauge pressure p'),'kPa'],
    outputForceN:[tr('Lực nâng F₂','Lift force F₂'),'N']
  };
  function field(key){
    const {min,max,step,unit}=parameters.find(p=>p.key===key);
    return `<div class="vc-field"><label>
      <span>${fields[key]}</span>
      <input type="number" inputmode="decimal" required data-press-setting="${key}" min="${min}" max="${max}" step="${step}">
      <span>${unit}</span>
    </label></div>`;
  }
  host.classList.add('collision-lab','vc-lab','pascal-lab');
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Máy ép thủy lực 3D. Chạm từng chi tiết hoặc nhấn phím cách để lắp. Kéo tay ép hoặc dùng các phím mũi tên để chỉnh hành trình.','3D hydraulic press. Tap each part or press Space to assemble. Drag the handle or use the arrow keys to set the stroke.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng máy ép…','Loading the press…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" class="cm-primary" data-cm-run disabled></button>
        <button type="button" data-press-action="press" disabled>${tr('Ép 60 mm','Press 60 mm')}</button>
        <button type="button" data-press-action="release" disabled>${tr('Trả về 0','Return to 0')}</button>
        <button type="button" data-press-action="read" disabled>${tr('Đọc đồng hồ','Read gauges')}</button>
        <fieldset data-cm-save disabled></fieldset>
      </div>
      <label class="pascal-travel">
        <span>${tr('Hành trình tay ép','Handle travel')}</span>
        <input data-press-stroke type="range" min="0" max="90" step="1" value="0" disabled>
        <strong data-cm-travel></strong>
      </label>
      <p data-cm-note role="status"></p>
      <div data-cm-results>
        <div class="vc-measures">${Object.entries(readings).map(([key,[label,unit]])=>`<div>
          <span>${label}</span><strong><span data-press-display="${key}"></span> ${unit}</strong>
        </div>`).join('')}</div>
        <small>p = F₁ / S₁ = F₂ / S₂ &nbsp; · &nbsp; S₁h₁ = S₂h₂</small>
      </div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
      <progress max="6" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
      <div class="cm-steps">${steps.map((key,i)=>`<button type="button" data-press-action="${key}"><b aria-hidden="true">${i+1}</b><span>${parts[key]}</span></button>`).join('')}</div>
      <div class="pascal-options">
        <span data-cm-motion></span>
        <button type="button" data-press-action="clear" disabled>${tr('Tháo hết','Dismantle')}</button>
      </div>
      <fieldset data-cm-settings disabled>
        ${Object.keys(fields).map(field).join('')}
      </fieldset>
      <div class="pascal-ratio">
        <div class="cm-summary"><b>${tr('Tỉ số tiết diện','Area ratio')}</b><strong>S₂ / S₁ = <span data-press-display="ratio"></span></strong></div>
        <small>${tr('Giữ nguyên lực và hành trình vào. Tăng S₂ rồi so sánh lực nâng và quãng đường đi lên.','Keep the force and input stroke fixed. Increase S₂ and compare the lift force and upward travel.')}</small>
      </div>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),slider=q('[data-press-stroke]');
  const note=ui('note'),save=ui('save'),next=ui('run'),settings=ui('settings');
  const controls=Object.fromEntries([...host.querySelectorAll('[data-press-action]')].map(b=>[b.dataset.pressAction,b]));
  const boxes=[...host.querySelectorAll('[data-press-setting]')];
  const tabs=[...host.querySelectorAll('[data-cm-view]')];
  const outputs=[...host.querySelectorAll('[data-press-display]')];
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-pascal-motion-v1');
  let state=normalize(getState()),view=null,inMotion=false,draft=null;

  function hint(text,error=false){
    write(note,text);
    note.classList.toggle('cm-error',error);
  }
  function guide(ready){
    if(!view)return;
    if(!ready)return hint(tr('Chạm chi tiết theo số hoặc nhấn phím cách để lắp.','Tap the parts in order or press Space to assemble.'));
    if(draft!==null)return hint(tr('Thả tay để giữ pít-tông ở vị trí này.','Release to hold the piston here.'));
    if(inMotion)return hint(tr('Đợi máy ổn định để đọc đồng hồ.','Wait for the press to settle before taking a reading.'));
    if(!state.force)return hint(tr('Lực đặt bằng 0. Tăng F₁ để bắt đầu ép.','The force is zero. Increase F₁ to start pressing.'));
    if(state.sampled)return hint(tr('Đã đọc đồng hồ. Ghi số đo trước khi thay đổi hành trình.','Reading captured. Record it before changing the stroke.'));
    if(state.stroke)return hint(tr('Đọc đồng hồ rồi ghi số đo. Trả về 0 để đổi lực hoặc tiết diện.','Read the gauges and record the result. Return to 0 to change force or area.'));
    hint(tr('Kéo tay ép xuống hoặc bấm “Ép 60 mm”. Quan sát pít-tông ra đi lên.','Drag the handle down or choose “Press 60 mm”. Watch the output piston rise.'));
  }
  const travel=ui('travel');
  // During a drag or a timed stroke, only the numeric displays change.
  function readouts(mm){
    const p=observe(state,mm),ready=!nextStep(state);
    const mark=String(Math.round(mm)),label=mark+' mm';
    if(slider.value!==mark)slider.value=mark;
    if(travel.textContent!==label){
      slider.setAttribute('aria-valuetext',label);
      write(travel,label);
    }
    for(const node of outputs){
      const key=node.dataset.pressDisplay;
      write(node,key==='ratio'||ready?fmt(p[key]):'—');
    }
  }
  function sync(){
    const step=nextStep(state),ready=!step;
    const busy=inMotion||draft!==null,held=state.stroke>0;
    host.dataset.cmPhase=!view?'loading':busy?'moving':!ready?'assembly':state.sampled?'sampled':held?'pressed':'ready';
    host.dataset.pressNext=step||'';
    next.hidden=ready;
    next.disabled=!view||ready;
    if(step)write(next,(steps.indexOf(step)+1)+' · '+tasks[step]);
    controls.press.hidden=controls.release.hidden=controls.read.hidden=save.hidden=!ready;
    controls.press.disabled=!view||!ready||busy||!state.force||state.stroke===60;
    controls.release.disabled=!view||busy||!held;
    controls.read.disabled=!view||busy||!ready||!held;
    controls.press.classList.toggle('cm-primary',!held);
    controls.read.classList.toggle('cm-primary',held&&!state.sampled);
    // Keep the runner's own recording limits intact, even on saved/replayed sessions.
    save.disabled=!view||busy||!ready||!state.sampled;
    settings.disabled=!view||held||busy;
    slider.disabled=!view||!ready||!state.force||inMotion;
    const count=steps.filter(k=>state[prop(k)]).length;
    controls.clear.disabled=!view||held||!count||busy;
    write(ui('count'),count+' / '+steps.length);
    q('progress').value=count;
    steps.forEach((key,i)=>{
      const b=controls[key],done=state[prop(key)];
      b.disabled=!view||held||draft!==null||(done&&inMotion);
      b.setAttribute('aria-current',String(step===key));
      b.setAttribute('aria-pressed',String(done));
      b.title=done?key==='valve'?tr('Đóng van','Close valve'):key==='fill'?tr('Xả dầu','Drain oil'):
        tr('Tháo chi tiết này và các phần lắp sau','Remove this and subsequent parts'):tasks[key];
      write(b.firstElementChild,done?'✓':String(i+1));
      if(key==='valve')write(b.lastElementChild,done?tr('Van mở','Valve open'):parts[key]);
      if(key==='fill')write(b.lastElementChild,done?tr('Đầy dầu','Oil filled'):parts[key]);
      b.setAttribute('aria-label',done?b.lastElementChild.textContent+' · '+b.title:tasks[key]);
    });
    if(!inMotion)readouts(draft??state.stroke);
    guide(ready);
  }
  function paint(s){
    state=normalize(s);
    draft=null;
    for(const input of boxes){
      const key=input.dataset.pressSetting;
      input.value=String(state[key]/scale[key]);
    }
    view?.show(state);
    sync();
  }
  function preview(mm){
    const changed=(draft===null)!==(mm===null);
    draft=mm;
    if(changed)sync();
    else if(mm!==null)readouts(mm);
  }
  function action(change){
    if(!view)return false;
    const step=nextStep(state);
    if(change.type==='read'&&(draft!==null||inMotion))return false;
    if(steps.includes(change.type)&&step&&step!==change.type&&!state[prop(change.type)]){
      hint(tr('Làm bước ','Complete step ')+(steps.indexOf(step)+1)+' · '+tasks[step],true);
      return false;
    }
    if(change.type==='stroke'&&change.value>0&&!state.force){
      hint(tr('Tăng lực đặt F₁ để bắt đầu ép.','Increase F₁ to start pressing.'),true);
      return false;
    }
    if(dispatch(change))return true;
    if(step)hint(tr('Cần thực hiện bước ','Complete step ')+(steps.indexOf(step)+1)+' · '+tasks[step],true);
    else if(state.stroke)hint(tr('Trả tay ép về 0 trước khi thay đổi thiết lập.','Return the handle to 0 before changing the setup.'),true);
    else guide(!step);
    return false;
  }
  function select(){
    const step=nextStep(state);
    if(step)return action({type:step});
    if(!state.stroke)return controls.press.click();
    if(!state.sampled)return controls.read.click();
  }
  on(next,'click',select);
  for(const key of steps)on(controls[key],'click',()=>action({type:key}));
  for(const type of ['clear','read'])on(controls[type],'click',()=>action({type}));
  on(controls.press,'click',()=>action({type:'stroke',value:60}));
  on(controls.release,'click',()=>action({type:'stroke',value:0}));
  on(canvas,'keydown',e=>{
    if(![' ','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key===' '||e.key==='Enter'){
      if(!e.repeat)select();
      return;
    }
    if(slider.disabled)return;
    const delta=(e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1);
    const value=e.key==='Home'?0:e.key==='End'?90:Math.max(0,Math.min(90,state.stroke+delta));
    if(value!==state.stroke)action({type:'stroke',value});
  });
  for(const input of boxes)on(input,'change',()=>{
    const key=input.dataset.pressSetting;
    if(!input.validity.valid||!Number.isFinite(input.valueAsNumber)){
      input.value=String(state[key]/scale[key]);
      hint(fields[key]+' · '+fmt(+input.min)+'–'+fmt(+input.max)+tr(', bước ', ', step ')+fmt(+input.step)+'.',true);
      return;
    }
    if(!action({type:'setting',key,value:Math.round(input.valueAsNumber*scale[key])})){
      input.value=String(state[key]/scale[key]);
    }
  });
  // Slider and 3D drags share a draft. Persist only a completed stroke.
  on(slider,'input',()=>{
    if(slider.disabled)return;
    preview(slider.valueAsNumber);
    view.show({...state,stroke:draft,sampled:false},{instant:true});
  });
  function cancel(){
    if(draft===null)return;
    preview(null);
    view?.show(state,{instant:true});
  }
  // A range drag ending at its starting mark does not fire change in Chrome.
  on(slider,'pointerup',()=>{if(draft===state.stroke)cancel()});
  on(slider,'pointercancel',cancel);
  on(slider,'change',()=>{
    const value=slider.valueAsNumber;
    if(value===state.stroke||!action({type:'stroke',value}))cancel();
  });
  on(save,'click',event=>{if(save.disabled)event.stopPropagation()});
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView,true));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  const pref='quanh-3d-quality-v1';
  try{
    const saved=localStorage.getItem(pref);
    if(['fhd','4k'].includes(saved))quality.value=saved;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem(pref,quality.value)}catch{}
    view?.resize();
  });
  const handlers={action,reduced,preview,
    moving(active){inMotion=active;sync()},
    tick(mm){if(inMotion&&draft===null)readouts(mm)},
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./pascal-three.js?v=181');
      return canvas=>build({canvas,handlers,en});
    },
    activate(nextView){
      view=nextView;
      ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)save.append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được máy ép 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the press.'));
      console.error(error);
    }
  });
  return {paint,recorded(){
    hint(tr('Đã ghi vào sổ. Đổi hành trình hoặc trả về 0 để thay đổi thiết lập.','Recorded. Try another stroke or return to 0 to change settings.'));
  },destroy(){
    life.abort();
    view=null;
  }};
}
