import {bindCanvasViews} from './bench-views.js?v=148';
import {model,parts,labels,hints,read} from './boyle-model.js?v=151';

const duration=1600, presets=[60,50,40,30,20];
const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};

export function mount(host,{getState,dispatch,t,labTime:clock,getReadings=()=>[]}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-by-'+key+']');
  const meters=[
    ['v',tr('Thể tích V','Volume V'),'mL'],
    ['p',tr('Áp suất p','Pressure p'),'kPa'],
    ['t',tr('Nhiệt độ','Temperature'),'°C'],
    ['pv',tr('Tích pV','Product pV'),'kPa·mL']
  ];
  host.classList.add('boyle-lab');
  host.innerHTML=`<div class="bench-split by-layout">
    <section class="bench-scene">
      <div class="hl-bar">
        <b data-by-status></b>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="by-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr(
          'Kéo nền để xoay. Chạm vào dụng cụ hoặc nhấn phím cách để lắp từng bước. Kéo pít-tông hoặc dùng phím mũi tên để đổi thể tích.',
          'Drag the background to rotate. Tap parts or press Space to assemble. Drag the piston or use arrow keys to change volume.')}"></canvas>
        <button type="button" data-by-pin hidden><b></b><span></span></button>
        <div data-by-loading role="status">${tr('Đang dựng bộ thí nghiệm Boyle…','Preparing the Boyle apparatus…')}</div>
      </div>
      <div class="by-actions">
        <button type="button" data-by-next disabled></button>
        <button type="button" data-by-valve hidden></button>
        <div data-by-save hidden></div>
      </div>
      <p data-by-note role="status"></p>
      <div class="by-meters" hidden>
        ${meters.map(([key,name,unit])=>`<div><small>${name}</small><b data-by-${key}></b> <span>${unit}</span></div>`).join('')}
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <details data-by-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-by-count></b></summary>
        <div class="by-steps">
          ${parts.map((key,i)=>`<button type="button" data-by-part="${key}"><b>${i+1}</b>${t(labels[key])}</button>`).join('')}
        </div>
      </details>
      <div class="by-volume">
        <label for="by-piston">${tr('Thể tích khí','Gas volume')} <b data-by-value></b></label>
        <div class="by-adjust">
          <button type="button" data-by-nudge="-1" aria-label="${tr('Giảm 1 mL','Decrease by 1 mL')}">−</button>
          <input id="by-piston" data-by-slider type="range" min="20" max="65" step="1" value="60">
          <button type="button" data-by-nudge="1" aria-label="${tr('Tăng 1 mL','Increase by 1 mL')}">+</button>
        </div>
        <div class="by-presets" role="group" aria-label="${tr('Mốc thể tích','Volume presets')}">
          ${presets.map(value=>`<button type="button" data-by-set="${value}" aria-label="${value} mL">${value}</button>`).join('')}
        </div>
        <p data-by-reference></p>
      </div>
      <div class="by-reset">
        <button type="button" data-by-reset>${tr('Đặt lại','Reset')}</button>
        <button type="button" data-by-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="by-method">
        <b>p₁V₁ = p₂V₂</b>
        <p>${tr('Kéo pít-tông hoặc tay quay để đổi thể tích. Đợi khí về 27 °C rồi ghi số đo. Chấm cam là giá trị hiện tại, vòng xanh là các điểm đã ghi với cùng lượng khí.',
          'Drag the piston or crank, wait for 27 °C and record. Orange marks the live reading. Green rings show recorded points for the same amount of gas.')}</p>
        <small>${tr('Độ chia 1 mL · 0,1 kPa · 0,1 °C','Resolution 1 mL · 0.1 kPa · 0.1 °C')}</small>
      </div>
    </section>
  </div>`;
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const pin=field('pin'),next=field('next'),note=field('note'),valveButton=field('valve');
  const setup=field('setup'),steps=q('.by-steps'),slider=field('slider');
  const nudges=host.querySelectorAll('[data-by-nudge]'),choices=host.querySelectorAll('[data-by-set]');
  const [v,p,temp,pv]=meters.map(([key])=>field(key));
  const output=field('value'),reference=field('reference');
  let view,record,shown=getState(),frame=0,fraction=1,started=0,previewing=false,wasDisabled=false;
  const nextPart=()=>parts[shown.step];
  const ready=()=>shown.step===parts.length;
  const adjustable=()=>shown.step>=parts.length-1;
  clock.setSpeed(1);

  function hint(){
    if(!ready())return (shown.step===0?tr('Chạm vào dụng cụ hoặc kéo đến vòng vàng. ','Tap the part or drag it to the yellow ring. '):'')+t(hints[nextPart()]);
    if(!shown.sealed)return tr('Van đang mở, khí thông với bên ngoài. Đóng van để bắt đầu đo với lượng khí mới.',
      'Air can flow through the open valve. Close it to start measuring a new sample.');
    if(shown.delta!==0)return tr('Chờ khí trở về 27 °C rồi ghi số đo.','Wait for the gas to return to 27 °C before recording.');
    return shown.recorded?tr('Đã ghi vào sổ tay. Giữ van đóng và đổi thể tích để đo tiếp.',
      'Saved to the notebook. Keep the valve closed and change the volume to measure again.'):
      tr('Ghi số đo hoặc kéo pít-tông để đổi thể tích. Giữ van đóng để lượng khí không đổi.',
      'Record the reading or drag the piston. Keep the valve closed to retain the same amount of air.');
  }
  function warn(message){
    note.classList.add('by-warning');
    text(note,message);
  }
  function send(action){
    if(dispatch(action))return true;
    const status=host.closest('#interactiveLabBody')?.querySelector('#practiceStatus[data-error="true"]');
    warn(status?.textContent || hint());
    return false;
  }
  function part(key){
    if(!view || ready() || previewing)return;
    if(key!==nextPart()){
      warn(tr('Bước ','Step ')+(shown.step+1)+'. '+t(hints[nextPart()]));
      return;
    }
    send({type:'part',key});
  }
  function valve(){
    if(!view || previewing)return;
    if(!ready())return part('valve');
    send({type:'valve'});
  }
  function syncControls(){
    const complete=ready(),{step,sealed,recorded,delta}=shown;
    const phase=!complete?'assembly':!sealed?'open':delta!==0?'settling':recorded?'recorded':'ready';
    host.dataset.byStep=String(step);
    host.dataset.byPhase=phase;
    text(field('status'),!complete?tr('Bước ','Step ')+(step+1)+' / '+parts.length:
      !sealed?tr('Van mở','Valve open'):delta!==0?tr('Chờ cân bằng','Equilibrating'):
      recorded?tr('Đã ghi','Recorded'):tr('Sẵn sàng đo','Ready'));
    text(field('count'),step+' / '+parts.length);
    if(setup.dataset.complete!==String(complete))setup.open=!complete;
    setup.dataset.complete=String(complete);
    [...steps.children].forEach((button,i)=>{
      button.disabled=!view || i<step;
      button.setAttribute('aria-current',i===step?'step':'false');
      text(button.firstElementChild,i<step?'✓':String(i+1));
    });
    if(complete || pin.firstElementChild.textContent!==String(step+1))pin.hidden=true;
    next.hidden=complete;
    next.disabled=!view;
    if(!complete){
      const name=t(labels[nextPart()]);
      text(pin.firstElementChild,String(step+1));
      text(pin.lastElementChild,name);
      pin.setAttribute('aria-label',name);
      text(next,nextPart()==='valve'?name:tr('Lắp ','Fit ')+name.charAt(0).toLowerCase()+name.slice(1));
    }
    valveButton.hidden=field('save').hidden=!complete;
    text(valveButton,sealed?tr('Mở van','Open valve'):tr('Đóng van','Close valve'));
    field('reset').disabled=!view || !adjustable();
    field('clear').disabled=!view || !step;
    slider.disabled=!view || !adjustable();
    choices.forEach(button=>button.disabled=slider.disabled);
    q('.by-meters').hidden=!adjustable();
    note.classList.remove('by-warning');
    text(note,hint());
    text(reference,!adjustable()?tr('Lắp nhiệt kế để chỉnh thể tích từ 20 đến 65 mL.','Fit the thermometer to adjust volume from 20 to 65 mL.'):
      sealed?tr('Thể tích lúc đóng van ','Volume at closure ')+shown.reference+' mL':
      tr('Van mở · áp suất khí quyển 100 kPa','Valve open · ambient pressure 100 kPa'));
  }
  function displayVolume(value){
    const label=value+' mL';
    host.dataset.byVolume=String(value);
    slider.value=value;
    slider.setAttribute('aria-valuetext',label);
    text(output,label);
    nudges.forEach(button=>button.disabled=slider.disabled || (Number(button.dataset.byNudge)<0?value===20:value===65));
    choices.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.bySet)===value)));
  }
  function draw(state,remaining){
    if(adjustable()){
      const r=read(state,remaining);
      text(v,fmt(r.volume));
      text(p,fmt(r.pressure,1));
      text(temp,fmt(r.temp,1));
      text(pv,fmt(r.product,1));
    }
    view?.show(state,remaining);
  }
  // Only the end of thermal relaxation is a notebook action. Repeated strokes
  // start at the temperature currently visible, including interrupted cooling.
  function tick(now){
    frame=0;
    fraction=Math.max(0,1-(now-started)/duration)**2;
    if(!fraction){send({type:'settle'});return}
    draw(shown,fraction);
    frame=clock.requestAnimationFrame(tick);
  }
  function resume(){
    if(view && shown.delta!==0 && !frame){
      started=clock.performance.now()-duration*(1-Math.sqrt(fraction));
      frame=clock.requestAnimationFrame(tick);
    }
  }
  function endPreview(){
    if(!previewing)return;
    previewing=false;
    if(record)record.disabled=wasDisabled;
  }
  function paint(state){
    clock.cancelAnimationFrame(frame);
    frame=0;
    endPreview();
    shown=state;
    fraction=1;
    syncControls();
    displayVolume(state.volume);
    draw(state,fraction);
    resume();
  }
  function cancelPreview(){
    if(!previewing)return;
    endPreview();
    syncControls();
    displayVolume(shown.volume);
    draw(shown,fraction);
    resume();
  }
  // A drag can produce hundreds of intermediate positions. Render those
  // locally and dispatch a single measured stroke when the pointer is released.
  function preview(value){
    if(value==null || value===shown.volume)return cancelPreview();
    if(!view || !adjustable())return;
    const result=model.apply(shown,{type:'volume',value,fraction});
    if(!result.state)return cancelPreview();
    if(!previewing){
      previewing=true;
      clock.cancelAnimationFrame(frame);
      frame=0;
      if(record){wasDisabled=record.disabled;record.disabled=true}
      text(field('status'),tr('Đang chỉnh','Adjusting'));
      text(note,tr('Thả pít-tông để đặt thể tích mới.','Release the piston to set the new volume.'));
    }
    displayVolume(value);
    draw(result.state,1);
  }
  function volume(value){
    if(!view || !adjustable() || value===shown.volume)return cancelPreview();
    if(!send({type:'volume',value,fraction}))cancelPreview();
  }

  function mark(points){
    const point=points[nextPart()];
    pin.hidden=ready() || !point || previewing;
    if(pin.hidden)return;
    const [x,y]=point,w=canvas.clientWidth,h=canvas.clientHeight;
    if(!(x>=0 && y>=0 && x<=w && y<=h)){pin.hidden=true;return}
    const pad=pin.offsetWidth/2+5,center=Math.max(pad,Math.min(w-pad,x));
    const gap=Math.max(20,Math.min(h*.14,w*.06)),above=y>gap+pin.offsetHeight+4;
    pin.style.left=center+'px';
    pin.style.top=(above?y-gap:y+gap)+'px';
    pin.dataset.above=String(above);
    pin.style.setProperty('--by-tip',Math.min(pad-18,Math.max(18-pad,x-center))+'px');
  }
  function advance(){
    if(ready())return;
    part(nextPart());
    if(ready())slider.focus({preventScroll:true});
  }
  // A pin may move under the pointer on release of a canvas tap. It should
  // only respond if the same pointer started its press on the pin.
  let pinPress=null;
  q('.by-stage').addEventListener('pointerdown',event=>{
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
    const button=event.target.closest('[data-by-part]');
    if(!button)return;
    const keyboard=button.matches(':focus-visible');
    part(button.dataset.byPart);
    if(keyboard)(ready()?slider:steps.children[shown.step]).focus();
  });
  on(canvas,'keydown',event=>{
    if(event.ctrlKey || event.metaKey || event.altKey)return;
    if([' ','Enter'].includes(event.key)){
      event.preventDefault();
      event.stopPropagation();
      if(!event.repeat)(ready()?valve():advance());
    }else if(adjustable() && ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(event.key)){
      event.preventDefault();
      event.stopPropagation();
      const direction=['ArrowUp','ArrowRight'].includes(event.key)?1:-1;
      volume(Math.max(20,Math.min(65,shown.volume+direction)));
    }
  });
  on(valveButton,'click',valve);
  on(slider,'input',()=>preview(slider.valueAsNumber));
  on(slider,'change',()=>volume(slider.valueAsNumber));
  on(slider,'pointercancel',cancelPreview);
  on(window,'blur',cancelPreview);
  for(const button of nudges)on(button,'click',()=>volume(shown.volume+Number(button.dataset.byNudge)));
  for(const button of choices)on(button,'click',()=>volume(Number(button.dataset.bySet)));
  on(field('reset'),'click',()=>send({type:'reset'}));
  on(field('clear'),'click',()=>send({type:'clear'}));
  try{
    const pref=localStorage.getItem('quanh-3d-quality-v1');
    if(['4k','fhd'].includes(pref))quality.value=pref;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem('quanh-3d-quality-v1',quality.value)}catch{}
    view?.resize();
  });
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  const handlers={quality:()=>quality.value,part,valve,volume,preview,mark};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./boyle-three.js?v=151');
      return canvas=>build({canvas,en,handlers});
    },
    activate(nextView){
      view=nextView;
      view.samples(getReadings());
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
    paint,recorded(){view?.samples(getReadings());paint(getState())},
    destroy(){clock.cancelAnimationFrame(frame);life.abort();view=null}
  };
}
