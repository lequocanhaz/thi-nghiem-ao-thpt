import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';

const parts=['first','sensorX','sensorY'];
const stepOf=s=>!s.first?0:!s.sensorX?1:!s.sensorY?2:3;
const angles=[0,30,45,60,90];

export function mount(host,{getState,dispatch,t,components}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=key=>q('[data-cm-'+key+']');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  const views={desk:tr('Toàn bàn','Bench'),front:tr('Chính diện','Front'),meter:tr('Đồng hồ','Meter')};
  const steps=[
    tr('Móc lực kế vào vòng','Hook the gauge to the ring'),
    tr('Gắn cảm biến trục X','Fit the X sensor'),
    tr('Gắn cảm biến trục Y','Fit the Y sensor')
  ];
  const fields={
    forceA:{title:tr('Lực kéo F','Pull F'),max:30,step:.5,unit:'N'},
    angle:{title:tr('Góc α với +X','Angle α to +X'),max:90,step:1,unit:'°'}
  };
  const metrics={
    force:tr('Lực kéo F','Pull F'),angle:tr('Góc α','Angle α'),
    fx:tr('Thành phần Fₓ','Component Fₓ'),fy:tr('Thành phần Fᵧ','Component Fᵧ')
  };
  function field(key){
    const {title,max,step,unit}=fields[key];
    const attrs=`min="0" max="${max}" step="${step}" aria-label="${title} (${unit})"`;
    return `<div class="vc-field">
      <label><span>${title}</span><input type="number" data-force-setting="${key}" inputmode="${step===1?'numeric':'decimal'}" ${attrs}><span>${unit}</span></label>
      <input type="range" data-setting="${key}" ${attrs}>
    </div>`;
  }
  host.classList.add('collision-lab','vc-lab');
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm dụng cụ hoặc nhấn phím cách để lắp và đọc cảm biến. Kéo lực kế hoặc dùng các thanh trượt để đổi lực và góc.','Tap a part or press Space to assemble and read the sensors. Drag the gauge or use the sliders to adjust the pull and angle.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng bảng lực…','Loading the force board…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <div data-cm-save hidden></div>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results hidden>
        <div class="vc-measures">${Object.entries(metrics).map(([key,label])=>`<div><span>${label}</span><strong data-force-readout="${key}"></strong></div>`).join('')}</div>
        <small>${tr('Vạch tỉ lệ trên bảng tự đổi theo thang lực.','The scale bar on the board adjusts to the force range.')}</small>
        <small>Fₓ = F cos α &nbsp;·&nbsp; Fᵧ = F sin α &nbsp;·&nbsp; F² = Fₓ² + Fᵧ²</small>
        <small>${tr('Hai cảm biến giữ vòng tại O. Màn hình đổi dấu phản lực để hiển thị Fₓ và Fᵧ, độ chia 0,001 N.','Two sensors hold the ring at O. The display reverses the reaction signs to show Fₓ and Fᵧ at 0.001 N resolution.')}</small>
      </div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="3" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((label,i)=>`<button type="button" data-cm-part="${i}" data-force-part="${parts[i]}"><b>${i+1}</b><span>${label}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        ${field('forceA')+field('angle')}
        <div class="vc-angles" role="group" aria-label="${tr('Chọn nhanh góc kéo','Quick angles')}">
          ${angles.map(a=>`<button type="button" data-force-angle="${a}">${a}°</button>`).join('')}
        </div>
        <div class="vc-guides">
          <label><input type="checkbox" data-force-vector="projection" checked>${tr('Hình chiếu Fₓ và Fᵧ','Projections Fₓ and Fᵧ')}</label>
          <label><input type="checkbox" data-force-vector="reactions">${tr('Phản lực của cảm biến','Sensor reactions')}</label>
        </div>
        <small>${tr('Giữ nguyên lực kéo. Thử các góc 0°, 45° và 90°. Khi nào hai thành phần bằng nhau?','Keep the pull constant. Try 0°, 45° and 90°. When are the two components equal?')}</small>
      </fieldset>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),next=ui('run'),note=ui('note');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const presets=[...host.querySelectorAll('[data-force-angle]')];
  const projection=q('[data-force-vector=projection]'),reactions=q('[data-force-vector=reactions]');
  const controls=Object.keys(fields).map(key=>({
    key,slider:q('[data-setting="'+key+'"]'),number:q('[data-force-setting="'+key+'"]')
  }));
  const values={};
  for(const key of Object.keys(metrics))values[key]=q('[data-force-readout="'+key+'"]');
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-vector-components-motion-v1');
  let state=getState(),view=null,pending=null,draft=null;

  function hint(text,error=false){
    write(note,text);
    note.classList.toggle('cm-error',error);
  }
  function warn(){
    const i=stepOf(state);
    if(i<3)hint(tr('Bước ','Step ')+(i+1)+' · '+steps[i],true);
  }
  function draw(){
    const s=draft||state;
    view?.show(s,components(s),false,{projections:projection.checked,reactions:reactions.checked});
  }
  function readouts(s){
    const {force,angle,fx,fy}=components(s);
    for(const {key,slider,number} of controls){
      const v=key==='angle'?angle:force;
      slider.value=String(v);
      number.value=v.toFixed(key==='angle'?0:1);
    }
    for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.forceAngle)===angle));
    write(values.force,fmt(force,1)+' N');
    write(values.angle,fmt(angle)+'°');
    write(values.fx,fmt(fx,3)+' N');
    write(values.fy,fmt(fy,3)+' N');
  }
  function sync(){
    const s=draft||state,step=pending??stepOf(s),ready=step===3,busy=pending!==null;
    host.dataset.cmStep=String(step);
    host.dataset.cmPhase=!ready?'setup':s.sampled?'sampled':'ready';
    host.toggleAttribute('data-assembling',busy);
    ui('setup').hidden=ui('motion').hidden=ready;
    ui('clear').hidden=!parts.some(part=>s[part]);
    ui('clear').disabled=busy||!view;
    ui('results').hidden=ui('settings').hidden=!ready;
    ui('save').hidden=!ready||!s.sampled;
    next.disabled=busy||!view||Boolean(draft)||s.sampled;
    next.toggleAttribute('data-force-read',ready);
    write(next,!ready?steps[step]:s.sampled?tr('Đã đọc','Captured'):tr('Đọc cảm biến','Read sensors'));
    const count=parts.filter((p,i)=>s[p]&&i!==pending).length;
    write(ui('count'),count+' / 3');
    q('progress').value=count;
    buttons.forEach((button,i)=>{
      const done=s[parts[i]]&&i!==pending;
      button.disabled=!view||busy||done;
      button.setAttribute('aria-current',String(i===step));
      write(button.firstChild,done?'✓':String(i+1));
    });
    if(busy)hint(tr('Đang lắp · ','Fitting · ')+steps[step]);
    else if(!ready)hint(tr('Chạm dụng cụ theo số thứ tự hoặc nhấn phím cách để lắp.','Tap the numbered parts in order or press Space to fit each one.'));
    else if(s.sampled)hint(tr('Đã đọc hai cảm biến. Ghi số đo vào sổ trước khi đổi lực hoặc góc.','Both sensors have been read. Record the reading before changing the pull or angle.'));
    else if(s.recorded)hint(tr('Đã ghi vào sổ. Đổi góc để so sánh hoặc đọc lại để lặp phép đo.','Recorded. Change the angle to compare or read again to repeat the measurement.'));
    else if(!s.forceA)hint(tr('Lực kéo bằng 0 nên cả hai thành phần đều bằng 0, bất kể góc đặt lực kế.','With no pull, both components are zero at every gauge angle.'));
    else hint(tr('Chạm thước chia độ để đổi góc mà giữ nguyên lực. Kéo tay cầm cam để đổi cả hai. Chọn “Đọc cảm biến” để chốt số đo.','Tap the protractor to keep the pull fixed, or drag the orange handle to vary both force and angle. Choose “Read sensors” to capture the values.'));
    if(ready)readouts(s);
  }
  function paint(s){
    state=s;
    draft=null;
    sync();
    draw();
  }
  function moving(active,index){
    pending=active?index:null;
    sync();
  }
  function fit(i){
    if(!view||pending!==null)return false;
    if(i!==stepOf(state)||i>=3){warn();return false}
    const rect=canvas.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
    return dispatch({type:'part',part:parts[i]});
  }
  function select(){
    if(!view||pending!==null||draft)return;
    const i=stepOf(state);
    if(i<3)return fit(i);
    if(!state.sampled)return dispatch({type:'read'});
  }
  function revert(){
    if(draft)paint(getState());
  }
  // While dragging, redraw immediately but store only one action at release.
  function adjust(force,angle,commit){
    if(pending!==null||stepOf(state)!==3)return;
    if(!Number.isFinite(force)||!Number.isFinite(angle))return revert();
    const forceA=Math.max(0,Math.min(60,Math.round(2*force)));
    angle=Math.max(0,Math.min(90,Math.round(angle)));
    if(forceA===state.forceA&&angle===state.angle)return revert();
    if(commit){
      if(!dispatch({type:'pull',part:'first',force:forceA,angle}))paint(getState());
    }else if(draft?.forceA!==forceA||draft?.angle!==angle){
      draft={...state,forceA,angle,sampled:false,recorded:false};
      sync();
      draw();
    }
  }
  function change(key,value,commit){
    adjust(key==='forceA'?value:state.forceA/2,key==='angle'?value:state.angle,commit);
  }
  for(const {key,slider,number} of controls){
    on(slider,'input',()=>change(key,slider.valueAsNumber,false));
    on(slider,'change',()=>change(key,slider.valueAsNumber,true));
    on(slider,'pointercancel',revert);
    on(number,'change',()=>{
      if(!number.validity.valid||!Number.isFinite(number.valueAsNumber)){
        const {title,max,step}=fields[key];
        number.value=String(key==='angle'?state.angle:state.forceA/2);
        hint(title+tr(' từ 0 đến ',' ranges from 0 to ')+max+tr(', bước ',' in steps of ')+fmt(step,step===1?0:1)+'.',true);
      }else change(key,number.valueAsNumber,true);
    });
  }
  for(const b of presets)on(b,'click',()=>change('angle',Number(b.dataset.forceAngle),true));
  for(const box of [projection,reactions])on(box,'change',draw);
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView,true));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(next,'click',select);
  on(ui('clear'),'click',()=>dispatch({type:'clear'}));
  on(canvas,'keydown',e=>{
    if(![' ','Enter'].includes(e.key))return;
    e.stopPropagation();
    e.preventDefault();
    if(!e.repeat)select();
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
  const handlers={reduced,moving,fit,warn,select,revert,
    preview:(force,angle)=>adjust(force,angle,false),
    release:(force,angle)=>adjust(force,angle,true),
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./vector-components-three.js?v=176');
      return canvas=>build({canvas,handlers,en});
    },
    activate(nextView){
      view=nextView;
      ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)ui('save').append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được bảng lực 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the force board.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();
    view=null;
  }};
}
