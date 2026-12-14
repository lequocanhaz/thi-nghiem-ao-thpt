import {createRipplePlan} from './ripple-plan.js?v=137';

const parts=['driver','part','probe'];
const phases=[0,180,90];
const radians={0:'0',90:'π/2',180:'π',270:'3π/2',360:'2π'};
function phaseIcon(deg){
  const trace=phi=>Array.from({length:41},(_,i)=>
    (i?'L':'M')+(i+.5)+' '+(10-7*Math.cos(i*Math.PI/20+phi)).toFixed(2)).join(' ');
  return `<svg class="rp-phase-icon" aria-hidden="true" viewBox="0 0 41 20" fill="none" stroke-width="2.3">
    <path stroke="#1268cb" d="${trace(0)}"/><path stroke="#ec6414" stroke-dasharray="${deg?'':'4 3'}" d="${trace(deg*Math.PI/180)}"/></svg>`;
}
function placementIcon(facing){
  const points=facing?[[5,13],[34,13]]:[[13,5],[26,5]];
  return `<svg class="rp-source-icon" aria-hidden="true" viewBox="0 0 39 26">
    <rect x="2" y="2" width="35" height="22" rx="5" fill="#e0f4ff" stroke="#7097bc" stroke-width="1.5"/>
    ${points.map(([x,y],i)=>`<g transform="translate(${x} ${y}) rotate(${facing?i?90:-90:0})" fill="${i?'#e96114':'#1268cb'}">
      <circle r="3.8"/><path d="M-4 10h3V5h2v5h3l-4 5z"/></g>`).join('')}</svg>`;
}

export function mountRipple(host,{dispatch,t,getState,labTime,def,observe}){
  const en=t([false,true]),tr=(vi,eng)=>en?eng:vi;
  const fmt=(v,d=2)=>v.toFixed(d).replace('.',en?'.':',');
  const q=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)];
  const life=new AbortController(),opts={signal:life.signal};
  const configs=[tr('Cùng chiều','Same side'),tr('Đối diện','Facing')];
  const names=[tr('Cùng pha','In phase'),tr('Ngược pha','Antiphase'),tr('Vuông pha','Quadrature')];
  const items=[tr('Nguồn A','Source A'),tr('Nguồn B','Source B'),tr('Đầu dò M','Probe M')];
  const choice=(type,id,body)=>`<button type="button" data-ripple-${type}="${id}" aria-pressed="false">${body}</button>`;
  const setting=key=>{
    const f=def.fields[key];
    return `<label><span>${key==='phase'?tr('Pha B','Phase B'):key} (${f.unit})</span>
      <input type="number" data-wave-field-setting="${key}" min="${f.min/f.scale}" max="${f.max/f.scale}"
        step="${1/f.scale}" inputmode="decimal" aria-label="${t(f.label)} (${f.unit})"></label>`;
  };
  host.classList.add('ripple-lab');
  host.innerHTML=`<div class="rp-layout">
    <div class="rp-observe">
      <div class="rp-coach">
        <div><strong data-ripple-step></strong><span data-wave-field-status role="status"></span></div>
        <button type="button" data-ripple-assemble>${tr('Lắp mẫu','Quick setup')}</button>
      </div>
      <div class="wave-field-stage"><canvas role="img" aria-label="${t(def.name)}"></canvas></div>
      <div class="rp-under">
        <div class="rp-instruments">${parts.map((k,i)=>`<button type="button" data-wave-field-part="${k}"><i>${'ABM'[i]}</i>${items[i]}</button>`).join('')}</div>
        <div class="rp-actions">
          <button type="button" data-wave-field-action="power"></button>
          <button type="button" data-wave-field-action="read">${tr('Đọc số','Read')}</button>
        </div>
      </div>
    </div>
    <section class="rp-settings" aria-label="${tr('Cài đặt bể sóng','Ripple tank controls')}">
      <div class="rp-set">
        <h3>${tr('Bố trí hai nguồn','Source layout')}<span data-ripple-span></span></h3>
        <div class="rp-switch">${configs.map((title,i)=>choice('layout',i,placementIcon(i)+title)).join('')}</div>
        <small data-ripple-caption></small>
      </div>
      <div class="rp-set">
        <h3>${tr('Độ lệch pha','Phase difference')}<span data-ripple-radians></span></h3>
        <div class="rp-switch rp-phases">${phases.map((deg,i)=>choice('phase',deg,phaseIcon(deg)+names[i]+'<b>'+radians[deg]+' rad</b>')).join('')}</div>
        <div class="rp-markings">
          <label><input type="checkbox" data-ripple-lines> ${tr('Hiện đường','Show lines')}</label>
          <span>${tr('Cực đại','Maxima')}</span><span>${tr('Cực tiểu','Minima')}</span>
        </div>
      </div>
      <div class="rp-probe">
        <h3>${tr('Đầu dò M','Probe M')}<button type="button" data-ripple-centre>${tr('Về trung trực','On bisector')}</button></h3>
        <div class="rp-inputs">${setting('x')}${setting('z')}${setting('phase')}</div>
        <div class="rp-data">
          <div>${tr('Biên độ tại M','Amplitude at M')}<strong data-ripple-amplitude></strong></div>
          <div>BM − AM<strong data-ripple-path></strong></div>
        </div>
        <small data-ripple-result></small>
      </div>
      <div class="rp-drives">
        <h3>${tr('Li độ','Motion')} <span class="rp-key"><b>A</b><b>B</b></span><span>T = ${fmt(.8)} s</span></h3>
        <svg viewBox="0 0 320 94" role="img" aria-label="${tr('Li độ nguồn A và B theo thời gian trong một chu kì','Displacement of A and B over one cycle')}">
          <path d="M43 12H305 M43 71H305 M108.5 12V71 M174 12V71 M239.5 12V71 M305 12V71" fill="none" stroke="#c5d8eb" stroke-dasharray="3 3"/>
          <path d="M43 12V71 M43 41.5H305" fill="none" stroke="#7897b4"/>
          <g text-anchor="end" fill="#3d5878" font-size="11">
            <text x="36" y="16">+${fmt(.5,1)}</text><text x="36" y="46">cm</text><text x="36" y="75">−${fmt(.5,1)}</text>
          </g>
          <g text-anchor="middle" fill="#3d5878" font-size="11">
            <text x="43" y="88">0</text><text x="108.5" y="88">T/4</text><text x="174" y="88">T/2</text>
            <text x="239.5" y="88">3T/4</text><text x="305" y="88">T</text>
          </g>
          <g fill="none" stroke-width="2.65"><path data-drive-a stroke="#1164cc"/><path data-drive-b stroke="#ea5811" stroke-dasharray="6 3"/></g>
          <path data-drive-time stroke="#193650" stroke-width="1.4" d="M0 6V76"/>
        </svg>
        <small data-drive-caption></small>
      </div>
    </section>
  </div>
  <section class="rp-results">
    <h3>${tr('So sánh biên độ tại M','Compare amplitudes at M')}<span data-ripple-count></span></h3>
    <p data-ripple-summary></p>
    <table>
      <thead><tr><th scope="col">${tr('Bố trí','Layout')}</th>${names.map(n=>`<th scope="col">${n}</th>`).join('')}</tr></thead>
      <tbody>${configs.map((label,index)=>`<tr><th scope="row">${label}</th>${phases.map(p=>`<td data-ripple-cell="${index}-${p}">—</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  </section>`;
  const layout=q('.rp-layout'),diagram=q('.wave-field-stage');
  const readings=all('[data-ripple-cell]'),settings=all('[data-wave-field-setting]');
  const phaseOptions=all('[data-ripple-phase]'),arrangements=all('[data-ripple-layout]');
  const fit=all('[data-wave-field-part]'),power=q('[data-wave-field-action=power]'),read=q('[data-wave-field-action=read]');
  const status=q('[data-wave-field-status]'),step=q('[data-ripple-step]'),assemble=q('[data-ripple-assemble]');
  const mark=q('[data-ripple-lines]'),amplitude=q('[data-ripple-amplitude]'),path=q('[data-ripple-path]'),note=q('[data-ripple-result]');
  const record=host.closest('.practice-workspace').querySelector('[data-practice-action=record]');
  q('.rp-actions').append(record);
  let rows=[],refresh=()=>{};
  const lines=()=>mark.checked;
  const plan=createRipplePlan(q('canvas'),{getState,dispatch,labTime,english:en,lines,previewProbe});
  const active=(button,pressed)=>button.setAttribute('aria-pressed',String(pressed));
  function compare(s){
    // Compare like with like. Retain the most recent measurement at M for each
    // configuration, without merging or removing any notebook rows.
    const matches=new Map();
    for(const row of rows){
      const v=row.values;
      if(row.state.x===s.x&&row.state.z===s.z&&phases.includes(v.phase%360))
        matches.set(v.layout+'-'+(v.phase%360),v.amplitude);
    }
    for(const cell of readings){
      const key=cell.dataset.rippleCell,value=matches.get(key);
      cell.textContent=value===undefined?'—':fmt(value,3);
      cell.classList.toggle('rp-current',key===s.layout+'-'+(s.phase%360));
    }
    q('[data-ripple-count]').textContent=matches.size+'/6';
    q('[data-ripple-summary]').textContent=tr('Số đo mới nhất (cm) tại ','Latest reading (cm) at ')+
      'x = '+fmt(s.x/100)+' m · z = '+fmt(s.z/100)+' m';
  }
  function display(s,dragging=false){
    const r=observe(s),a=r.amplitude;
    amplitude.textContent=s.running?fmt(a,3)+' cm':'—';
    path.textContent=s.probe&&s.driver&&s.part?fmt(r.delta,3)+' m':'—';
    note.textContent=!s.running?tr('f = 1,25 Hz · λ = 0,60 m','f = 1.25 Hz · λ = 0.60 m'):
      a<1e-6?tr('Cực tiểu · Hai sóng triệt tiêu nhau.','Minimum · The waves cancel.'):
      a>1-1e-6?tr('Cực đại · Hai sóng tăng cường nhau.','Maximum · The waves reinforce.'):
      s.x===0&&s.phase%180===90?tr('Hai sóng vuông pha tại M.','The waves are in quadrature at M.'):
      tr('Di chuyển M để tìm cực đại và cực tiểu.','Move M to find maxima and minima.');
    for(const input of settings){
      const key=input.dataset.waveFieldSetting;
      if(dragging||input!==input.ownerDocument.activeElement)input.value=String(s[key]/def.fields[key].scale);
    }
  }
  function previewProbe(p){display(p?{...getState(),...p}:getState(),true)}
  const curve=phi=>Array.from({length:121},(_,i)=>
    (i?'L':'M')+(43+262*i/120).toFixed(2)+' '+(41.5-29.5*Math.cos(Math.PI*2*i/120+phi)).toFixed(2)).join(' ');
  const cursor=q('[data-drive-time]'),trace=q('[data-drive-b]'),relation=q('[data-drive-caption]');
  q('[data-drive-a]').setAttribute('d',curve(0));
  let clockFrame=0,lastPhase;
  function sweep(){
    cursor.setAttribute('transform','translate('+(43+262*(labTime.performance.now()%800)/800)+' 0)');
    clockFrame=labTime.requestAnimationFrame(sweep);
  }
  function driveGraph(s){
    if(lastPhase!==s.phase){
      lastPhase=s.phase;
      trace.setAttribute('d',curve(s.phase*Math.PI/180));
      const lead=fmt(.8*s.phase/360,s.phase%90?4:2);
      relation.textContent=s.phase%360===0?tr('A và B cùng lên, cùng xuống.','A and B rise and fall together.'):
        s.phase===180?tr('A lên thì B xuống và ngược lại.','A rises as B falls and vice versa.'):
        tr('B sớm pha hơn A, tương ứng ','B leads A by ')+lead+' s.';
    }
    cursor.style.display=s.running?'':'none';
    if(!s.running){labTime.cancelAnimationFrame(clockFrame);clockFrame=0}
    else if(!clockFrame)sweep();
  }
  function paint(s){
    driveGraph(s);
    mark.disabled=!s.running;
    const missing=parts.findIndex(k=>!s[k]);
    const count=parts.filter(k=>s[k]).length;
    const num=count<3?count+1:!s.running?4:!s.read?5:6;
    step.textContent=tr('Bước ','Step ')+num+'/6';
    status.textContent=missing>=0?[
      tr('Chọn Nguồn A để lắp đầu rung thứ nhất.','Select Source A to fit the first dipper.'),
      tr('Lắp nguồn B, rồi chọn cách đặt hai nguồn.','Fit B and choose the source layout.'),
      tr('Đặt đầu dò M vào bể.','Place probe M in the tank.')][missing]:
      !s.running?tr('Bật máy để hai đầu rung tạo sóng.','Start the generator to make waves.'):
      !s.read?tr('Kéo M hoặc chạm mặt nước, rồi bấm Đọc số.','Drag M or tap the water, then select Read.'):
      tr('Bấm Ghi số đo để lưu vào bảng so sánh.','Record the reading to add it to the comparison.');
    assemble.hidden=count!==0;
    fit.forEach((el,i)=>{
      active(el,s[parts[i]]);
      el.toggleAttribute('data-next',missing===i);
    });
    power.textContent=s.running?tr('Tắt máy','Power off'):tr('Bật máy','Power on');
    active(power,s.running);
    power.disabled=missing>=0;
    read.disabled=!s.running;
    power.toggleAttribute('data-next',num===4);
    read.toggleAttribute('data-next',num===5);
    record.toggleAttribute('data-next',num===6);
    arrangements.forEach((el,i)=>active(el,s.layout===i));
    phaseOptions.forEach((el,i)=>active(el,s.phase%360===phases[i]));
    const r=observe(s);
    q('[data-ripple-span]').textContent='AB = '+fmt(r.separation)+' m';
    q('[data-ripple-radians]').textContent='φB − φA = '+(radians[s.phase]??fmt(r.phaseRad,3))+' rad';
    q('[data-ripple-caption]').textContent=s.layout?
      tr('Hai đầu rung ở hai cạnh đối diện.','Dippers on opposite sides.'):
      tr('Hai đầu rung trên cùng một cạnh.','Both dippers on the same side.');
    display(s);
    compare(s);
    plan.paint(s);
  }
  host.addEventListener('click',e=>{
    const target=e.target.closest('button');
    if(!target||target.disabled)return;
    const attr=target.dataset;
    if(attr.waveFieldPart)dispatch({type:'fit',part:attr.waveFieldPart});
    else if(attr.waveFieldAction)dispatch({type:attr.waveFieldAction});
    else if(attr.rippleLayout!==undefined)dispatch({type:'layout',value:+attr.rippleLayout});
    else if(attr.ripplePhase!==undefined)dispatch({type:'setting',key:'phase',value:+attr.ripplePhase});
    else if(target===assemble&&!parts.some(k=>getState()[k])){
      for(const part of parts)if(!dispatch({type:'fit',part}))break;
    }else if(target.hasAttribute('data-ripple-centre'))dispatch({type:'probe',x:0,z:getState().z});
  },opts);
  for(const input of settings)input.addEventListener('change',()=>{
    const key=input.dataset.waveFieldSetting,f=def.fields[key],value=Math.round(input.valueAsNumber*f.scale);
    if(Number.isFinite(value))dispatch({type:'setting',key,value});
    if(!Number.isFinite(value)||value<f.min||value>f.max)
      status.textContent=tr('Nhập giá trị từ ','Enter a value from ')+input.min+tr(' đến ',' to ')+input.max+' '+f.unit+'.';
    input.value=String(getState()[key]/f.scale);
  },opts);
  mark.addEventListener('change',()=>{plan.paint(getState());refresh()},opts);
  paint(getState());
  return {
    paint,lines,previewProbe,
    connectView(shell,stage,redraw){
      refresh=redraw;
      layout.before(shell);
      shell.append(layout);
      diagram.before(stage);
      // Keep the optional graph and rendering options after the instruments.
      const extra=shell.querySelector('.practice-auxiliary');
      if(extra)shell.append(extra);
    },
    setSpatialMode(spatial){plan.setVisible(!spatial)},
    updateReadings(runs){rows=runs.flatMap(run=>run.readings);compare(getState())},
    recorded(){status.textContent=tr('Đã ghi. Giữ M cố định và đổi pha để so sánh.','Recorded. Keep M still and change phase to compare.')},
    destroy(){life.abort();labTime.cancelAnimationFrame(clockFrame);plan.destroy()}
  };
}
