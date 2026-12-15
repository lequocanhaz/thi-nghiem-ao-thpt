import {bindCanvasViews} from './bench-views.js?v=148';
import {model,parts,labels,hints,read,idealTicks,minTicks,maxTicks} from './charles-model.js?v=152';

const duration=2400, presets=[0,27,45,65,90];
const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};

export function mount(host,{getState,dispatch,t,labTime:clock,getReadings=()=>[]}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-ch-'+key+']');
  const meters=[
    ['k',tr('Nhiệt độ T','Temperature T'),'K'],
    ['v',tr('Thể tích khí V','Gas volume V'),'mL'],
    ['p',tr('Áp suất p','Pressure p'),'kPa'],
    ['ratio',tr('Tỉ số V/T','Ratio V/T'),'mL/K']
  ];
  const changeLabel=n=>(n<0?'−':'+')+'1 '+(Math.abs(n)===16?tr('vòng','turn'):tr('nấc','tick'));
  host.classList.add('charles-lab');
  host.innerHTML=`<div class="bench-split ch-layout">
    <section class="bench-scene">
      <div class="hl-bar">
        <b data-ch-status></b>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="ch-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr(
          'Kéo nền để xoay. Chạm vào dụng cụ hoặc nhấn phím cách để lắp từng bước. Kéo tay quay hoặc dùng phím mũi tên để chỉnh pít-tông.',
          'Drag the background to rotate. Tap parts or press Space to assemble. Drag the crank or use arrow keys to adjust the piston.')}"></canvas>
        <button type="button" data-ch-pin hidden><b></b><span></span></button>
        <div data-ch-loading role="status">${tr('Đang dựng bộ thí nghiệm Charles…','Preparing the Charles apparatus…')}</div>
      </div>
      <div class="ch-actions">
        <button type="button" data-ch-next disabled></button>
        <button type="button" data-ch-balance hidden>${tr('Cân bằng 100 kPa','Set to 100 kPa')}</button>
        <div data-ch-save hidden></div>
      </div>
      <p data-ch-note role="status"></p>
      <div class="ch-meters" hidden>
        ${meters.map(([key,name,unit])=>`<div><small>${name}</small><b data-ch-${key}></b> <span>${unit}</span></div>`).join('')}
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <details data-ch-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-ch-count></b></summary>
        <div class="ch-steps">
          ${parts.map((key,i)=>`<button type="button" data-ch-part="${key}"><b>${i+1}</b>${t(labels[key])}</button>`).join('')}
        </div>
      </details>
      <div class="ch-controls" hidden>
        <div class="ch-adjust">
          <label for="ch-bath">${tr('Nhiệt độ nước','Water bath')} <b data-ch-target></b></label>
          <input id="ch-bath" data-ch-temperature type="range" min="0" max="95" step="1" value="27">
          <div class="ch-presets" role="group" aria-label="${tr('Nhiệt độ bể nước','Water temperature')}">
            ${presets.map(value=>`<button type="button" data-ch-set="${value}" aria-label="${value} °C">${value}°</button>`).join('')}
          </div>
          <div class="ch-sub"><span>${tr('Nhiệt độ khí','Gas temperature')}</span><b><span data-ch-t></span> °C</b></div>
        </div>
        <div class="ch-adjust">
          <label for="ch-crank">${tr('Tay quay','Crank')} <b data-ch-turns></b></label>
          <input id="ch-crank" data-ch-slider type="range" min="${minTicks}" max="${maxTicks}" step="1" value="0">
          <div class="ch-nudges" role="group" aria-label="${tr('Điều chỉnh tay quay','Adjust the crank')}">
            ${[-16,-1,1,16].map(n=>`<button type="button" data-ch-nudge="${n}">${changeLabel(n)}</button>`).join('')}
          </div>
          <div class="ch-sub"><span>${tr('Xi lanh','Cylinder')}</span><b><span data-ch-cylinder></span> mL</b></div>
          <div class="ch-sub"><span>${tr('Ống nối','Hose')}</span><b>3 mL</b></div>
        </div>
      </div>
      <div class="ch-reset">
        <button type="button" data-ch-reset>${tr('Đặt lại','Reset')}</button>
        <button type="button" data-ch-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="ch-method">
        <b>V₁/T₁ = V₂/T₂</b>
        <p>${tr('Bấm nút nhiệt độ hoặc kéo núm trên đế. Chờ khí cân bằng nhiệt rồi kéo tay quay hoặc pít-tông để đưa áp suất về 100 kPa.',
          'Use a bath preset or drag the dial. Wait for thermal equilibrium, then drag the crank or piston to restore 100 kPa.')}</p>
        <small>${tr('1 vòng = 16 nấc = 0,825 mL','1 turn = 16 ticks = 0.825 mL')}</small>
        <small>${tr('Thể tích khí gồm xi lanh và ống nối.','Gas volume includes the cylinder and hose.')}</small>
        <div class="ch-key"><span>${tr('Hiện tại','Live')}</span><span>${tr('Đã ghi','Recorded')}</span></div>
      </div>
    </section>
  </div>`;
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const pin=field('pin'),next=field('next'),note=field('note'),balance=field('balance');
  const setup=field('setup'),steps=q('.ch-steps'),slider=field('slider'),water=field('temperature');
  const nudges=host.querySelectorAll('[data-ch-nudge]'),choices=host.querySelectorAll('[data-ch-set]');
  const [kelvin,v,p,ratio]=meters.map(([key])=>field(key));
  const temp=field('t'),cylinder=field('cylinder');
  let view,record,shown=getState(),frame=0,fraction=1,started=0,previewing=false,wasDisabled=false;
  const nextPart=()=>parts[shown.step];
  const ready=()=>shown.step===parts.length;
  clock.setSpeed(1);

  function hint(){
    if(!ready())return (shown.step===0?tr('Chạm vào dụng cụ hoặc kéo đến vòng vàng. ','Tap a part or drag it to the yellow ring. '):'')+t(hints[nextPart()]);
    if(shown.delta!==0)return tr('Chờ khí và nước cùng đạt ','Wait for both gas and water to reach ')+shown.bath+' °C.';
    if(!read(shown).balanced){
      const change=idealTicks(shown)-shown.ticks,count=Math.abs(change);
      const direction=change>0?tr('Nâng pít-tông','Raise the piston'):tr('Hạ pít-tông','Lower the piston');
      const step=tr(' nấc',count===1?' tick':' ticks');
      return direction+' ('+(change>0?'+':'−')+count+step+')'+tr(' để đưa áp suất về 100 kPa.',' to restore 100 kPa.');
    }
    return shown.recorded?tr('Đã ghi số đo. Bấm nút nhiệt độ hoặc kéo núm trên đế để thử lại.',
      'Saved. Press a temperature button or drag the dial on the base to repeat.'):
      tr('Khí đã cân bằng nhiệt, áp suất đạt yêu cầu. Ghi cặp số đo T và V.',
         'The gas is at equilibrium and the pressure is within tolerance. Record T and V.');
  }
  function warn(message){
    note.classList.add('ch-warning');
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
  function syncControls(){
    const complete=ready(),{step,recorded,delta}=shown;
    const phase=!complete?'assembly':delta!==0?'settling':!read(shown).balanced?'adjust':recorded?'recorded':'ready';
    host.dataset.chStep=String(step);
    host.dataset.chPhase=phase;
    text(field('status'),!complete?tr('Bước ','Step ')+(step+1)+' / '+parts.length:
      phase==='settling'?tr('Chờ cân bằng','Equilibrating'):
      phase==='adjust'?tr('Chỉnh áp suất','Adjust pressure'):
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
      text(next,['water','valve'].includes(nextPart())?name:tr('Lắp ','Fit ')+name.charAt(0).toLowerCase()+name.slice(1));
    }
    balance.hidden=field('save').hidden=q('.ch-meters').hidden=q('.ch-controls').hidden=!complete;
    balance.disabled=!view || phase!=='adjust';
    field('reset').disabled=!view || !complete;
    field('clear').disabled=!view || !step;
    slider.disabled=water.disabled=!view || !complete;
    choices.forEach(button=>button.disabled=water.disabled);
    note.classList.remove('ch-warning');
    text(note,hint());
  }
  function displaySettings(state){
    const {ticks,bath}=state,n=Math.abs(ticks);
    const whole=Math.floor(n/16),rest=n%16;
    const count=(ticks<0?'−':'')+(whole||!rest?whole:'')+(whole&&rest?' ':'')+(rest?rest+'/16':'');
    const turns=count+tr(' vòng',n===16?' turn':' turns');
    const target=bath+' °C';
    host.dataset.chTicks=String(ticks);
    host.dataset.chBath=String(bath);
    slider.value=ticks;
    water.value=bath;
    text(field('turns'),turns);
    text(field('target'),target);
    slider.setAttribute('aria-valuetext',turns);
    water.setAttribute('aria-valuetext',target);
    nudges.forEach(button=>{
      const n=ticks+Number(button.dataset.chNudge);
      button.disabled=slider.disabled || n<minTicks || n>maxTicks;
    });
    choices.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.chSet)===bath)));
  }
  function draw(state,remaining){
    if(ready()){
      const r=read(state,remaining);
      text(temp,fmt(r.temp,1));
      text(kelvin,fmt(r.kelvin,2));
      text(cylinder,fmt(r.cylinder,3));
      text(v,fmt(r.volume,3));
      text(p,fmt(r.pressure,2));
      text(ratio,fmt(r.ratio,5));
    }
    view?.show(state,remaining);
  }
  // Water settings start a new temperature transition. A turn of the
  // spindle must not restart the transition or roll back the gas reading.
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
    if(state.bath!==shown.bath || state.delta!==shown.delta || !state.delta)fraction=1;
    shown=state;
    syncControls();
    displaySettings(state);
    draw(state,fraction);
    resume();
  }
  function cancelPreview(){
    if(!previewing)return;
    endPreview();
    syncControls();
    displaySettings(shown);
    draw(shown,fraction);
    resume();
  }
  // A drag shows provisional readings without adding intermediate steps
  // to the notebook. Commit the last position on release.
  function preview(value,type='ticks'){
    if(value==null || value===shown[type])return cancelPreview();
    if(!view || !ready())return;
    const result=model.apply(shown,{type,value,fraction});
    if(!result.state)return cancelPreview();
    if(!previewing){
      previewing=true;
      clock.cancelAnimationFrame(frame);
      frame=0;
      if(record){wasDisabled=record.disabled;record.disabled=true}
      balance.disabled=true;
      text(field('status'),tr('Đang chỉnh','Adjusting'));
      text(note,type==='bath'?tr('Thả để đặt nhiệt độ nước.','Release to set the water temperature.'):
        tr('Thả để đặt vị trí pít-tông.','Release to set the piston position.'));
    }
    displaySettings(result.state);
    draw(result.state,1);
  }
  function ticks(value){
    if(!view || !ready() || value===shown.ticks)return cancelPreview();
    if(!send({type:'ticks',value}))cancelPreview();
  }
  function bath(value){
    if(!view || !ready() || value===shown.bath)return cancelPreview();
    if(!send({type:'bath',value,fraction}))cancelPreview();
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
    pin.style.setProperty('--ch-tip',Math.min(pad-18,Math.max(18-pad,x-center))+'px');
  }
  function advance(){
    if(ready())return;
    part(nextPart());
    if(ready())water.focus({preventScroll:true});
  }
  // A pin may move under the pointer on release of a canvas tap. It should
  // only respond if the same pointer started its press on the pin.
  let pinPress=null;
  q('.ch-stage').addEventListener('pointerdown',event=>{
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
    const button=event.target.closest('[data-ch-part]');
    if(!button)return;
    const keyboard=button.matches(':focus-visible');
    part(button.dataset.chPart);
    if(keyboard)(ready()?water:steps.children[shown.step]).focus();
  });
  on(canvas,'keydown',event=>{
    if(event.ctrlKey || event.metaKey || event.altKey)return;
    if([' ','Enter'].includes(event.key)){
      event.preventDefault();
      event.stopPropagation();
      if(!event.repeat&&!ready())advance();
    }else if(ready() && ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(event.key)){
      event.preventDefault();
      event.stopPropagation();
      const direction=['ArrowUp','ArrowRight'].includes(event.key)?1:-1;
      ticks(Math.max(minTicks,Math.min(maxTicks,shown.ticks+direction*(event.shiftKey?16:1))));
    }
  });
  on(balance,'click',()=>ticks(idealTicks(shown)));
  on(slider,'input',()=>preview(slider.valueAsNumber));
  on(slider,'change',()=>ticks(slider.valueAsNumber));
  on(water,'input',()=>preview(water.valueAsNumber,'bath'));
  on(water,'change',()=>bath(water.valueAsNumber));
  for(const range of [slider,water])on(range,'pointercancel',cancelPreview);
  on(window,'blur',cancelPreview);
  for(const button of nudges)on(button,'click',()=>ticks(shown.ticks+Number(button.dataset.chNudge)));
  for(const button of choices)on(button,'click',()=>bath(Number(button.dataset.chSet)));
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
  const handlers={quality:()=>quality.value,part,ticks,preview,bath,mark};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./charles-three.js?v=152');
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
