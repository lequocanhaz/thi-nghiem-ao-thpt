import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';

const parts=['ring','first','second','meter'];
function stepOf(s){
  const i=parts.findIndex(key=>!s[key]);
  return i===-1?parts.length:i;
}
const angles=[0,45,60,90,120,180];

export function mount(host,{getState,dispatch,t,normalize,resultant}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=key=>q('[data-cm-'+key+']');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  const views={desk:tr('Toàn bàn','Bench'),top:tr('Từ trên','Top'),meter:tr('Đồng hồ','Meter')};
  const steps=[
    tr('Đặt vòng vào tâm bàn','Place the centre ring'),
    tr('Gắn ròng rọc A','Mount pulley A'),
    tr('Gắn ròng rọc B','Mount pulley B'),
    tr('Gắn cảm biến lực C','Fit force sensor C')
  ];
  const fields={
    a:{title:tr('Lực A','Force A'),min:0,max:30,digits:1,unit:'N'},
    b:{title:tr('Lực B','Force B'),min:0,max:30,digits:1,unit:'N'},
    angle:{title:tr('Góc α giữa A và B','Angle α between A and B'),min:0,max:180,digits:0,unit:'°'},
    c:{title:tr('Lực C','Force C'),min:0,max:60,digits:2,unit:'N'},
    beta:{title:tr('Góc β của C','Direction β of C'),min:180,max:360,digits:1,unit:'°'}
  };
  const metrics={
    result:tr('Hợp lực R','Resultant R'),direction:tr('Hướng R','Direction of R'),
    c:tr('Cảm biến C','Sensor C'),error:tr('Độ lệch lực','Net force')
  };
  function field(key){
    const {title,min,max,digits,unit}=fields[key];
    const attrs=`min="${min}" max="${max}" step="${10**-digits}" aria-label="${title} (${unit})"`;
    return `<div class="vc-field" data-axis="${key}">
      <label><span>${title}${key==='a'||key==='b'?`<small data-mass="${key}"></small>`:''}</span>
        <input type="number" data-force-setting="${key}" inputmode="${digits?'decimal':'numeric'}" ${attrs}><span>${unit}</span></label>
      <input type="range" data-setting="${key}" ${attrs}>
    </div>`;
  }
  host.classList.add('collision-lab','vc-lab','vs-lab');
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
        <canvas tabindex="0" data-practice-canvas aria-label="${tr('Chạm dụng cụ hoặc nhấn phím cách để lắp và đọc cảm biến. Kéo ròng rọc B hoặc cảm biến C để đổi góc.','Tap a part or press Space to assemble and read the sensor. Drag pulley B or sensor C to adjust its angle.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng bàn lực…','Loading the force table…')}</div>
      </div>
      <div class="cm-play">
        <button type="button" data-cm-align hidden>${tr('Cân chỉnh','Auto-balance')}</button>
        <button type="button" data-cm-run class="cm-primary" disabled></button>
        <div data-cm-save hidden></div>
        <button type="button" data-cm-clear hidden>${tr('Lắp lại từ đầu','Reassemble')}</button>
        <span data-cm-motion></span>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results hidden>
        <div class="vc-measures">${Object.entries(metrics).map(([key,label])=>`<div><span>${label}</span><strong data-force-readout="${key}"></strong></div>`).join('')}</div>
        <small>R² = A² + B² + 2AB cos α</small>
        <small>${tr('Khi R khác 0, chỉnh lực C (xanh lá) cùng độ lớn và ngược chiều với hợp lực R (tím) để cân bằng.','To balance a nonzero resultant R (purple), apply an equal and opposite force C (green).')}</small>
      </div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <div data-cm-setup>
        <div class="cm-summary"><b>${tr('Lắp dụng cụ','Assembly')}</b><strong data-cm-count></strong></div>
        <progress max="4" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="cm-steps">${steps.map((label,i)=>`<button type="button" data-cm-part="${i}" data-force-part="${parts[i]}"><b>${i+1}</b><span>${label}</span></button>`).join('')}</div>
      </div>
      <fieldset data-cm-settings hidden>
        ${field('a')+field('b')+field('angle')}
        <div class="vc-angles" role="group" aria-label="${tr('Chọn nhanh góc giữa hai lực','Quick angles')}">
          ${angles.map(a=>`<button type="button" data-force-angle="${a}">${a}°</button>`).join('')}
        </div>
        <div class="vs-sensor">
          <strong>${tr('Cân bằng vòng','Balance the ring')}</strong>
          <span data-cm-balance></span>
        </div>
        ${field('c')+field('beta')}
        <div class="vc-guides">
          <label><input type="checkbox" data-force-vector="vectors" checked>${tr('Vectơ lực','Force vectors')}</label>
          <label><input type="checkbox" data-force-vector="parallelogram" checked>${tr('Hình bình hành','Parallelogram')}</label>
        </div>
        <small>${tr('Kéo ròng rọc B hoặc cảm biến C để đổi góc. Kéo quả nặng lên hoặc xuống để đổi tải. Tải treo gồm cả móc. Lấy g = 10 m/s². Các góc tính ngược chiều kim đồng hồ từ lực A.','Drag pulley B or sensor C to adjust angles. Drag a weight up or down to change its load. Loads include their hangers. Use g = 10 m/s². Angles run anticlockwise from force A.')}</small>
      </fieldset>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),next=ui('run'),note=ui('note');
  const tabs=[...host.querySelectorAll('[data-cm-view]')],buttons=[...host.querySelectorAll('[data-cm-part]')];
  const presets=[...host.querySelectorAll('[data-force-angle]')];
  const vectors=q('[data-force-vector=vectors]'),parallelogram=q('[data-force-vector=parallelogram]');
  const controls=Object.keys(fields).map(key=>({
    key,slider:q('[data-setting="'+key+'"]'),number:q('[data-force-setting="'+key+'"]')
  }));
  const values={};
  for(const key of Object.keys(metrics))values[key]=q('[data-force-readout="'+key+'"]');
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-vector-sum-motion-v1');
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
    view?.show(s,resultant(s),false,{vectors:vectors.checked,parallelogram:parallelogram.checked});
  }
  function readouts(s,p){
    for(const {key,slider,number} of controls){
      slider.value=String(s[key]);
      number.value=s[key].toFixed(fields[key].digits);
    }
    for(const key of ['a','b'])write(q('[data-mass="'+key+'"]'),fmt(s[key]*100)+' g');
    for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.forceAngle)===s.angle));
    write(values.result,fmt(p.result,3)+' N');
    write(values.direction,p.direction===null?'—':fmt(p.direction,1)+'°');
    write(values.c,fmt(p.c,2)+' N');
    write(values.error,fmt(p.error,3)+' N');
    write(ui('balance'),p.balanced?tr('Đạt','Balanced'):tr('Mục tiêu ≤ ','Target ≤ ')+fmt(.06,2)+' N');
  }
  function guide(s,p){
    if(s.sampled)return hint(tr('Đã đọc cảm biến. Ghi số đo trước khi thay đổi thiết lập.','Captured. Save the reading before changing settings.'));
    if(s.recorded)return hint(tr('Đã ghi vào sổ. Đổi góc hoặc đọc lại để lặp phép đo.','Recorded. Adjust the angle or read again to repeat the measurement.'));
    if(p.balanced){
      if(p.direction===null)return hint(tr('Hợp lực bằng 0 nên không có hướng xác định. Hãy đọc cảm biến C.','The resultant is zero and has no direction. Read sensor C.'));
      return hint(tr('Vòng đã cân bằng. Đọc cảm biến C và so sánh với hợp lực R.','The ring is balanced. Read sensor C and compare with the resultant R.'));
    }
    const suggestions=[];
    if(p.direction!==null&&s.beta!==p.targetBeta)suggestions.push(s.beta<p.targetBeta?tr('tăng β','increase β'):tr('giảm β','decrease β'));
    if(s.c!==p.targetC)suggestions.push(s.c<p.targetC?tr('tăng lực C','increase C'):tr('giảm lực C','decrease C'));
    hint(tr('Vòng chưa cân bằng. Hãy ','Ring off centre. Try to ')+suggestions.join(tr(' và ',' and '))+
      tr(' hoặc chọn “Cân chỉnh”.',' or choose “Auto-balance”.'),true);
  }
  function sync(){
    const s=draft||state,step=pending??stepOf(s),ready=step===parts.length,busy=pending!==null;
    const p=resultant(s);
    host.dataset.cmStep=String(step);
    host.dataset.cmPhase=!ready?'setup':!p.balanced?'unbalanced':s.sampled?'sampled':'ready';
    host.toggleAttribute('data-assembling',busy);
    ui('setup').hidden=ui('motion').hidden=ready;
    ui('clear').hidden=!parts.some(part=>s[part]);
    ui('clear').disabled=busy||!view;
    ui('results').hidden=ui('settings').hidden=!ready;
    ui('save').hidden=!ready||!s.sampled;
    ui('align').hidden=!ready||p.balanced;
    ui('align').disabled=busy||!view||Boolean(draft);
    next.disabled=busy||!view||Boolean(draft)||s.sampled||(ready&&!p.balanced);
    next.toggleAttribute('data-force-read',ready);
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
      readouts(s,p);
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
    if(!state.sampled&&resultant(state).balanced)return dispatch({type:'read'});
  }
  function revert(){
    if(draft)paint(getState());
  }
  // While dragging, redraw immediately but store only one action at release.
  function change(key,value,commit){
    if(pending!==null||stepOf(state)!==parts.length||!Object.hasOwn(fields,key))return;
    if(!Number.isFinite(value))return revert();
    const {min,max,digits}=fields[key];
    const v=Number(Math.max(min,Math.min(max,value)).toFixed(digits));
    if(v===state[key])return revert();
    if(commit){
      if(!dispatch({type:'set',key,value:v}))paint(getState());
    }else if(draft?.[key]!==v){
      draft={...state,[key]:v,sampled:false,recorded:false};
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
        const {title,min,max,digits}=fields[key];
        number.value=state[key].toFixed(digits);
        hint(title+tr(' từ ',' ranges from ')+min+tr(' đến ',' to ')+max+tr(', bước ',' in steps of ')+fmt(10**-digits,digits)+'.',true);
      }else change(key,number.valueAsNumber,true);
    });
  }
  for(const b of presets)on(b,'click',()=>change('angle',Number(b.dataset.forceAngle),true));
  for(const box of [vectors,parallelogram])on(box,'change',draw);
  buttons.forEach((b,i)=>on(b,'click',()=>fit(i)));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView,true));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  on(next,'click',select);
  on(ui('align'),'click',()=>dispatch({type:'align'}));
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
      const {build}=await import('./vector-sum-three.js?v=178');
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
      write(ui('loading'),tr('Không mở được bàn lực 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the force table.'));
      console.error(error);
    }
  });
  return {paint,recorded:()=>paint(getState()),destroy(){
    life.abort();
    view=null;
  }};
}
