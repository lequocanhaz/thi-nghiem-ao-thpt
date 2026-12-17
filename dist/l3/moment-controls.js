import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';

const parts=['arm','tether','meter'];
function stepOf(s){
  const i=parts.findIndex(key=>!s[key]);
  return i===-1?parts.length:i;
}
const angles=[0,15,30,45,60,90];

export function mount(host,{getState,dispatch,t,normalize,torque}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=key=>q('[data-cm-'+key+']');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  const views={desk:tr('Toàn bàn','Bench'),front:tr('Chính diện','Front'),meter:tr('Đồng hồ','Meter')};
  const steps=[
    tr('Lắp thanh đòn vào trục','Fit the lever to the pivot'),
    tr('Móc lực kế vào vòng','Hook the gauge to the ring'),
    tr('Gắn đầu đo moment lực','Attach the torque sensor')
  ];
  const fields={
    distance:{title:tr('Khoảng cách r','Distance r'),min:.2,max:3,scale:100,digits:2,unit:'m'},
    force:{title:tr('Lực kéo F','Pull F'),min:0,max:30,scale:2,digits:1,unit:'N'},
    angle:{title:tr('Góc kéo α','Pull angle α'),min:0,max:90,scale:1,digits:0,unit:'°'}
  };
  const metrics={
    distance:tr('Khoảng cách r','Distance r'),force:tr('Lực kéo F','Pull F'),angle:tr('Góc kéo α','Pull angle α'),
    arm:tr('Cánh tay đòn d','Moment arm d'),perpendicular:tr('Thành phần F⊥','Component F⊥'),
    moment:tr('Moment lực M','Torque M')
  };
  function field(key){
    const {title,min,max,scale,digits,unit}=fields[key];
    const attrs=`min="${min}" max="${max}" step="${1/scale}" aria-label="${title} (${unit})"`;
    return `<div class="vc-field" data-axis="${key}">
      <label><span>${title}</span>
        <input type="number" data-moment-setting="${key}" inputmode="${digits?'decimal':'numeric'}" ${attrs}><span>${unit}</span></label>
      <input type="range" data-setting="${key}" ${attrs}>
    </div>`;
  }
  host.classList.add('collision-lab','vc-lab','mt-lab');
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm dụng cụ hoặc nhấn phím cách để lắp và đọc cảm biến. Kéo vòng để đổi vị trí đặt lực, kéo lực kế để đổi lực và góc.','Tap a part or press Space to assemble and read the sensor. Drag the ring to change the application point or the spring gauge to adjust force and angle.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng thanh đòn…','Loading the lever…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <div data-cm-save hidden></div>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results hidden>
        <div class="vc-measures">${Object.entries(metrics).map(([key,label])=>`<div><span>${label}</span><strong data-moment-readout="${key}"></strong></div>`).join('')}</div>
        <small>d = r sin α &nbsp;·&nbsp; F⊥ = F sin α &nbsp;·&nbsp; M = Fd = rF⊥</small>
        <small>${tr('Cánh tay đòn d là khoảng cách vuông góc từ trục đến giá của lực. Khi M > 0, lực kéo có xu hướng làm thanh quay ngược chiều kim đồng hồ. Cảm biến giữ thanh đứng yên.','The moment arm d is the perpendicular distance from the pivot to the line of action. A positive torque tends to turn the lever anticlockwise. The sensor holds it still.')}</small>
      </div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="3" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((label,i)=>`<button type="button" data-cm-part="${i}" data-moment-part="${parts[i]}"><b>${i+1}</b><span>${label}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        ${field('distance')+field('force')+field('angle')}
        <div class="vc-angles" role="group" aria-label="${tr('Chọn nhanh góc kéo','Quick angles')}">
          ${angles.map(a=>`<button type="button" data-moment-angle="${a}">${a}°</button>`).join('')}
        </div>
        <div class="vc-guides">
          <label><input type="checkbox" data-moment-vector="line" checked>${tr('Giá của lực và cánh tay đòn d','Line of action and moment arm d')}</label>
          <label><input type="checkbox" data-moment-vector="vectors" checked>${tr('Lực F và thành phần F⊥','Force F and component F⊥')}</label>
        </div>
        <small>${tr('Giữ nguyên r và F. Thử kéo ở 0°, 30° và 90°. Khi nào moment lực lớn nhất?','Hold r and F fixed. Try 0°, 30° and 90°. When is the torque greatest?')}</small>
      </fieldset>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),next=ui('run'),note=ui('note');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const presets=[...host.querySelectorAll('[data-moment-angle]')];
  const vectors=q('[data-moment-vector=vectors]'),line=q('[data-moment-vector=line]');
  const controls=Object.keys(fields).map(key=>({
    key,slider:q('[data-setting="'+key+'"]'),number:q('[data-moment-setting="'+key+'"]')
  }));
  const values={};
  for(const key of Object.keys(metrics))values[key]=q('[data-moment-readout="'+key+'"]');
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-moment-motion-v1');
  let state=normalize(getState()),view=null,pending=null,draft=null;

  function hint(text,error=false){
    write(note,text);
    note.classList.toggle('cm-error',error);
  }
  function warn(){
    const i=stepOf(state);
    if(i<parts.length)hint(tr('Bước ','Step ')+(i+1)+' · '+steps[i],true);
  }
  function draw(){
    const s=draft||state;
    view?.show(s,torque(s),false,{line:line.checked,vectors:vectors.checked});
  }
  function readouts(p){
    for(const {key,slider,number} of controls){
      slider.value=String(p[key]);
      number.value=p[key].toFixed(fields[key].digits);
    }
    for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.momentAngle)===p.angle));
    write(values.distance,fmt(p.distance,2)+' m');
    write(values.force,fmt(p.force,1)+' N');
    write(values.angle,fmt(p.angle)+'°');
    write(values.arm,fmt(p.arm,3)+' m');
    write(values.perpendicular,fmt(p.perpendicular,3)+' N');
    write(values.moment,fmt(p.moment,3)+' N·m');
  }
  function guide(s,p){
    if(s.sampled)return hint(tr('Đã đọc moment lực. Ghi số đo trước khi đổi thiết lập.','Torque captured. Record it before changing settings.'));
    if(s.recorded)return hint(tr('Đã ghi vào sổ. Đổi góc để so sánh hoặc đọc lại để lặp phép đo.','Recorded. Change the angle to compare or read again to repeat the measurement.'));
    if(!p.force)return hint(tr('Không có lực kéo nên moment lực bằng 0 ở mọi góc.','Without a pull, torque is zero at every angle.'));
    if(!p.angle)return hint(tr('Giá của lực đi qua trục nên d = 0 và M = 0. Hãy thay đổi góc kéo.','The line of action passes through the pivot, so d = 0 and M = 0. Change the pull angle.'));
    return hint(tr('Kéo vòng trên thanh để đổi r. Kéo lực kế để đổi lực và góc, rồi chọn “Đọc cảm biến”.','Drag the ring along the lever to change r. Drag the spring gauge to adjust pull and angle, then choose “Read sensor”.'));
  }
  function sync(){
    const s=draft||state,step=pending??stepOf(s),ready=step===parts.length,busy=pending!==null;
    const p=torque(s);
    host.dataset.cmStep=String(step);
    host.dataset.cmPhase=!ready?'setup':s.sampled?'sampled':'ready';
    host.toggleAttribute('data-assembling',busy);
    ui('setup').hidden=ui('motion').hidden=ready;
    ui('clear').hidden=!parts.some(part=>s[part]);
    ui('clear').disabled=busy||!view;
    ui('results').hidden=ui('settings').hidden=!ready;
    ui('save').hidden=!ready||!s.sampled;
    next.disabled=busy||!view||Boolean(draft)||s.sampled;
    next.toggleAttribute('data-moment-read',ready);
    write(next,!ready?steps[step]:s.sampled?tr('Đã đọc','Captured'):tr('Đọc cảm biến','Read sensor'));
    const count=parts.filter((p,i)=>s[p]&&i!==pending).length;
    write(ui('count'),count+' / '+parts.length);
    q('progress').value=count;
    buttons.forEach((button,i)=>{
      const done=s[parts[i]]&&i!==pending;
      button.disabled=!view||busy||done;
      button.setAttribute('aria-current',String(i===step));
      write(button.firstChild,done?'✓':String(i+1));
    });
    if(busy)hint(tr('Đang lắp · ','Fitting · ')+steps[step]);
    else if(!ready)hint(tr('Chạm dụng cụ theo số thứ tự hoặc nhấn phím cách để lắp.','Tap the numbered parts in order or press Space to fit each one.'));
    else{
      guide(s,p);
      readouts(p);
    }
  }
  function paint(s){
    state=normalize(s);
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
    if(i!==stepOf(state)||i>=parts.length){warn();return false}
    const rect=canvas.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
    return dispatch({type:'part',part:parts[i]});
  }
  function select(){
    if(!view||pending!==null||draft)return;
    const i=stepOf(state);
    if(i<parts.length)return fit(i);
    if(!state.sampled)return dispatch({type:'read'});
  }
  function revert(){
    if(draft)paint(getState());
  }
  // Convert SI input to integer ticks before previewing or recording.
  function ticks(key,value){
    const {min,max,scale}=fields[key];
    return Math.round(Math.max(min,Math.min(max,value))*scale);
  }
  function change(key,value,commit){
    if(pending!==null||stepOf(state)!==parts.length)return;
    let patch,action;
    if(key==='pull'){
      if(!Number.isFinite(value?.angle)||!Number.isFinite(value?.force))return revert();
      patch={angle:ticks('angle',value.angle),force:ticks('force',value.force)};
      action={type:'pull',...patch};
    }else{
      if(!Object.hasOwn(fields,key)||!Number.isFinite(value))return revert();
      patch={[key]:ticks(key,value)};
      action={type:'set',key,value:patch[key]};
    }
    const matches=s=>Object.keys(patch).every(k=>s[k]===patch[k]);
    if(matches(state))return revert();
    if(commit){
      if(!dispatch(action))paint(getState());
    }else if(!draft||!matches(draft)){
      draft={...state,...patch,sampled:false};
      delete draft.recorded;
      sync();
      draw();
    }
  }
  for(const {key,slider,number} of controls){
    on(slider,'input',()=>change(key,slider.valueAsNumber,false));
    on(slider,'change',()=>change(key,slider.valueAsNumber,true));
    on(slider,'pointercancel',revert);
    on(number,'change',()=>{
      if(!number.validity.valid||!Number.isFinite(number.valueAsNumber)){
        const {title,min,max,digits,scale}=fields[key];
        number.value=(state[key]/scale).toFixed(digits);
        hint(title+tr(' từ ',' ranges from ')+fmt(min,digits)+tr(' đến ',' to ')+max+tr(', bước ',' in steps of ')+fmt(1/scale,digits)+'.',true);
      }else change(key,number.valueAsNumber,true);
    });
  }
  for(const b of presets)on(b,'click',()=>change('angle',Number(b.dataset.momentAngle),true));
  for(const box of [vectors,line])on(box,'change',draw);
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
    preview:(key,value)=>change(key,value,false),
    release:(key,value)=>change(key,value,true),
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./moment-three.js?v=179');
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
      write(ui('loading'),tr('Không mở được thanh đòn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the lever.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();
    view=null;
  }};
}
