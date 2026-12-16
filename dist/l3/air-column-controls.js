import {bindCanvasViews} from './bench-views.js?v=148';
import {model,parts,labels,hints,issue,complete,amplitude,atPeak,measure} from './air-column-model.js?v=156';

function text(el,value){
  if(el.textContent!==value)el.textContent=value;
}

export function mount(host,{getState,dispatch,t,labTime:clock}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-tw-'+key+']');
  const ranges=[
    ['length',tr('Cột khí L','Air column L'),0,660,1,'mm'],
    ['frequency',tr('Tần số f','Frequency f'),400,1200,1,'Hz'],
    ['temp',tr('Nhiệt độ T','Temperature T'),0,40,1,'°C']
  ];
  const meters=[
    ['first',tr('Mốc L₁','Peak L₁'),'mm'],['second',tr('Mốc L₂','Peak L₂'),'mm'],
    ['wave',tr('Bước sóng λ','Wavelength λ'),'mm'],['speed',tr('Tốc độ v','Speed v'),'m/s']
  ];
  const dataRange=([key,name,lo,hi,by])=>`
    <div class="tw-range">
      <label for="tw-${key}"><span>${name}</span><b data-tw-${key}-value></b></label>
      <input id="tw-${key}" data-tw-${key} type="range" min="${lo}" max="${hi}" step="${by}">
    </div>`;
  host.classList.add('travel-lab','air-lab');
  host.innerHTML=`<div class="bench-split tw-layout">
    <section class="bench-scene">
      <div class="hl-bar">
        <div class="tw-info"><b data-tw-status></b><span data-tw-time hidden></span></div>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="tw-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr(
          'Kéo nền để xoay. Phím cách để lắp hoặc bật máy. Mũi tên lên xuống dịch pít-tông 1 mm, giữ Shift để dịch 10 mm. Enter đánh dấu.',
          'Drag to rotate. Space to assemble or power on. Up/down arrows move the piston by 1 mm, Shift for 10 mm. Enter marks a peak.')}"></canvas>
        <button type="button" data-tw-pin hidden><b></b><span></span></button>
        <div data-tw-loading role="status">${tr('Đang dựng ống cộng hưởng…','Preparing the resonance tube…')}</div>
      </div>
      <button type="button" data-tw-next disabled></button>
      <div class="air-tools" hidden>
        <div class="air-row">
          <button type="button" data-tw-play></button>
          <button type="button" data-tw-scan></button>
          <button type="button" data-tw-focus></button>
          <button type="button" data-tw-listen></button>
        </div>
        <div class="air-ruler">
          <button type="button" data-tw-down aria-label="-1 mm">−</button>
          ${dataRange(ranges[0])}
          <button type="button" data-tw-up aria-label="+1 mm">+</button>
        </div>
        <div class="air-level"><span>${tr('Độ lớn tương đối','Relative level')}</span>
          <meter data-tw-level min="0" max="1" aria-label="%"></meter><b data-tw-percent></b>
        </div>
        <div class="air-actions">
          <button type="button" data-tw-mark></button>
          <button type="button" data-tw-undo>${tr('Bỏ mốc','Undo')}</button>
          <div data-tw-save></div>
        </div>
      </div>
      <p data-tw-note role="status"></p>
      <div class="tw-meters" hidden>
        ${meters.map(([key,name,unit])=>`<div><small>${name}</small><b data-tw-${key}></b> <span>${unit}</span></div>`).join('')}
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <details data-tw-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-tw-count></b></summary>
        <div class="tw-steps">
          ${parts.map((key,i)=>`<button type="button" data-tw-part="${key}"><b>${i+1}</b><span>${t(labels[i])}</span></button>`).join('')}
        </div>
      </details>
      <div class="tw-controls" hidden>
        ${ranges.slice(1).map(dataRange).join('')}
        <label class="air-set">L (mm)<input type="number" data-tw-mm min="0" max="660" step="1"></label>
        <small>${tr('Trên bàn 3D, dùng ↑ ↓ để chỉnh 1 mm. Giữ Shift để chỉnh 10 mm.','Use ↑ ↓ on the 3D bench for 1 mm steps. Hold Shift for 10 mm.')}</small>
        <b>${tr('Số lần đo mỗi mốc','Readings per peak')}</b>
        <div class="tw-modes">
          <button type="button" data-tw-once>${tr('1 lần','Once')}</button>
          <button type="button" data-tw-thrice>${tr('3 lần','Three times')}</button>
        </div>
        <p data-tw-readings></p>
        <small>${tr('Đổi tần số, nhiệt độ hoặc số lần đo sẽ xóa các mốc đang chọn. Sổ tay vẫn giữ các lượt đã ghi.','Changing frequency, temperature or repetitions clears the active marks. Saved readings stay in the notebook.')}</small>
      </div>
      <div class="tw-reset">
        <button type="button" data-tw-reset>${tr('Đo lại','Repeat')}</button>
        <button type="button" data-tw-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="tw-method">
        <b>λ = 2(L₂ − L₁) &nbsp; · &nbsp; v = fλ</b>
        <p data-tw-formula></p>
        <small>${tr('Đọc mặt dưới pít-tông theo vạch đỏ. Hai cực đại liên tiếp cách nhau nửa bước sóng. Đổi mm sang m trước khi tính tốc độ.','Read the red line at the lower piston face. Consecutive peaks are half a wavelength apart. Convert mm to m for speed.')}</small>
      </div>
    </section>
  </div>`;
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const pin=field('pin'),steps=host.querySelectorAll('[data-tw-part]');
  const tools=q('.air-tools'),controls=q('.tw-controls'),cards=q('.tw-meters');
  let view,record,shown,frame=0,audio;
  function ruler(close){
    field('focus').setAttribute('aria-pressed',String(close));
    text(field('focus'),close?tr('Toàn cảnh','Full view'):tr('Soi thước','Read scale'));
  }
  function silent(){
    if(!audio)return;
    clearTimeout(audio.timer);audio.ctx.close();audio=null;
    text(field('listen'),tr('Nghe âm','Listen'));
    field('listen').setAttribute('aria-pressed','false');
  }
  function updateTone(){
    if(!shown.powered)return silent();
    if(!audio)return;
    const {osc,gain,ctx}=audio;
    osc.frequency.setTargetAtTime(shown.frequency,ctx.currentTime,.01);
    gain.gain.setTargetAtTime(.065*amplitude(shown),ctx.currentTime,.018);
  }
  on(field('listen'),'click',()=>{
    if(audio)return silent();
    try{
      const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain();
      gain.gain.value=0;osc.connect(gain).connect(ctx.destination);
      audio={ctx,osc,gain,timer:setTimeout(silent,30000)};
      updateTone();osc.start();
      text(field('listen'),tr('Tắt âm','Mute'));
      field('listen').setAttribute('aria-pressed','true');
    }catch{silent();text(field('listen'),tr('Không có âm','Audio unavailable'))}
  });
  function note(msg,warn=false){
    text(field('note'),msg);field('note').classList.toggle('tw-warning',warn);
  }
  function render(s){
    const ready=s.step===parts.length,done=complete(s),problem=issue(s);
    const value=measure(s),a=amplitude(s),peak=s.powered&&atPeak(s),n=s.marks.length;
    const id=n<s.repeat?'L₁':'L₂';
    if(shown?.step!==s.step){
      field('setup').open=!ready;
      field('setup').dataset.complete=ready;
      text(field('count'),s.step+' / '+parts.length);
      steps.forEach((button,i)=>{
        button.disabled=i<s.step||!view;
        button.setAttribute('aria-current',i===s.step?'step':'false');
        text(button.firstElementChild,i<s.step?'✓':String(i+1));
      });
      tools.hidden=cards.hidden=controls.hidden=!ready;
      field('next').hidden=ready;pin.hidden=true;
      if(!ready){
        const name=t(labels[s.step]);
        text(field('next'),tr(s.step>=6?'Nối ':'Lắp ',s.step>=6?'Connect ':'Fit ')+name.toLowerCase()+'   ·   '+(s.step+1)+'/8');
        text(pin.firstElementChild,String(s.step+1));
        text(pin.lastElementChild,name);
      }
    }
    shown=s;
    field('reset').disabled=!ready;
    field('clear').disabled=!s.step;
    field('next').disabled=!view;
    text(field('status'),!ready?tr('Lắp dụng cụ','Assembly'):done?tr('Đủ hai mốc','Pair complete'):
      !s.powered?tr('Máy đang tắt','Power off'):peak?tr('Cộng hưởng','Resonance'):tr('Tìm cực đại','Find a peak'));
    text(field('play'),s.powered?tr('Tắt máy','Power off'):tr('Bật máy','Power on'));
    text(field('scan'),frame?tr('Dừng dò','Pause scan'):tr('Dò chậm','Slow scan'));
    field('scan').disabled=!s.powered||done;
    field('listen').disabled=!s.powered;
    if(!audio)text(field('listen'),tr('Nghe âm','Listen'));
    field('up').disabled=s.length>=660;field('down').disabled=s.length<=0;
    if(document.activeElement!==field('mm'))field('mm').value=s.length;
    field('level').value=a;
    text(field('percent'),fmt(100*a,1)+' %');
    tools.dataset.peak=String(peak);
    field('mark').disabled=!!problem;
    text(field('mark'),done?tr('Đủ mốc','Complete'):tr('Đánh dấu ','Mark ')+id+
      (s.repeat===3?' ('+(1+n%3)+'/3)':''));
    field('undo').disabled=!n||s.recorded;
    field('once').setAttribute('aria-pressed',String(s.repeat===1));
    field('thrice').setAttribute('aria-pressed',String(s.repeat===3));
    for(const [key,,,,,unit] of ranges){
      field(key).value=s[key];
      text(field(key+'-value'),s[key]+' '+unit);
    }
    let message;
    if(!ready)message=t(hints[s.step])+' '+tr('Kéo tới vòng vàng hoặc bấm nhãn để lắp.','Drag to the gold ring or tap the label to fit.');
    else if(done)message=s.recorded?tr('Đã ghi. Chọn Đo lại để so sánh.','Saved. Repeat to compare.'):
      tr('Đã có hai cực đại liên tiếp. Bấm Ghi số đo để lưu vào sổ tay.','Two successive peaks found. Record the measurement in the notebook.');
    else if(!s.armed&&n%s.repeat!==0)message=tr('Hạ pít-tông ít nhất 8 mm rồi dò lại cùng đỉnh.','Lower the piston by at least 8 mm and find the same peak again.');
    else if(!s.powered||!s.armed||peak&&problem)message=t(problem);
    else if(!problem)message=tr('Âm đạt cực đại. Đánh dấu ','Peak found. Mark ')+id+'.';
    else message=tr('Kéo pít-tông hoặc bấm Dò chậm. Khi âm to nhất, đánh dấu ','Drag the piston or use Slow scan. At maximum level, mark ')+id+'.';
    note(message);
    const sets=[s.marks.slice(0,s.repeat),s.marks.slice(s.repeat)];
    text(field('readings'),sets.map((a,i)=>(i?'L₂':'L₁')+' = '+(a.length?a.join(' · '):'—')+' mm').join('   /   '));
    const nums=sets.map(a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:null);
    nums.push(value?.wavelengthMm,value?.speedMps);
    meters.forEach(([key],i)=>text(field(key),nums[i]==null?'—':fmt(nums[i],Number.isInteger(nums[i])?0:2)));
    text(field('formula'),value?'v = 2 × '+s.frequency+' × '+fmt(value.distanceMm/1000,5)+
      ' ≈ '+fmt(value.speedMps,2)+' ± '+fmt(value.uncertaintyMps,2)+' m/s':
      tr('Tìm hai cực đại liên tiếp từ dưới lên.','Find two successive peaks from the bottom up.'));
    updateTone();view?.paint(s);
  }
  function cancel(){if(frame)clock.cancelAnimationFrame(frame);frame=0}
  let adjusting=false;
  function paint(state){adjusting=false;cancel();render(state)}
  function stop(){
    if(!frame&&!adjusting)return;
    adjusting=false;cancel();change('length',shown.length);
  }
  function act(type,extra={}){
    stop();
    const action={type,...extra};
    if(!dispatch(action)){
      const reason=model.apply(getState(),action).message;
      paint(getState());if(reason)note(t(reason),true);
    }
  }
  function change(type,value){cancel();adjusting=false;act(type,{value})}
  function preview(type,value){
    cancel();
    render(type?model.apply(getState(),{type,value}).state||getState():getState());
  }
  function part(key){act('part',{key})}
  function advance(){if(shown.step<parts.length)part(parts[shown.step])}
  function toggle(){act('power')}
  function wrong(key){
    const cable=key==='red'||key==='black';
    note(cable?tr('Thả dây vào cọc cùng màu trên loa hoặc máy phát.','Drop the lead on a matching speaker or generator terminal.'):
      tr('Thả vào vòng vàng hoặc bấm nhãn để lắp.','Drop inside the gold ring or tap the label.'),true);
  }
  // Only commit the last position, even during a long scan. Slow down near
  // resonance to give students time to judge the peak and mark it by hand.
  on(field('scan'),'click',()=>{
    if(frame)return stop();
    if(!shown.armed&&shown.marks.length%shown.repeat!==0)change('length',Math.max(0,shown.length-18));
    let pos=shown.length===660?0:shown.length,prev=clock.performance.now();
    function tick(){
      const now=clock.performance.now(),dt=Math.min(.08,Math.max(0,(now-prev)/1000));
      prev=now;
      // Subdivide slow frames so even a narrow 1200 Hz peak stays visible.
      const steps=Math.ceil(dt/.01);
      for(let i=0;i<steps;i++){
        const rate=atPeak(shown,pos)?3:amplitude(shown,pos)>.82?22:87;
        pos=Math.min(660,pos+dt*rate/steps);
      }
      const value=Math.round(pos);
      if(value===660)return change('length',value);
      frame=clock.requestAnimationFrame(tick);
      if(shown.length!==value)render(model.apply(getState(),{type:'length',value}).state);
    }
    tick();render(shown);
  });
  on(field('mm'),'focus',stop);
  on(field('mm'),'change',e=>{
    const input=e.target;
    if(!input.value||!input.validity.valid){
      input.value=shown.length;
      note(tr('Nhập số nguyên từ 0 đến 660 mm.','Enter a whole number from 0 to 660 mm.'),true);
    }else change('length',input.valueAsNumber);
  });
  on(field('mm'),'keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}});
  for(const [key] of ranges){
    on(field(key),'pointerdown',stop);
    on(field(key),'input',e=>preview(key,+e.target.value));
    on(field(key),'change',e=>change(key,+e.target.value));
  }
  for(const [key,delta] of [['down',-1],['up',1]])on(field(key),'click',()=>change('length',shown.length+delta));
  on(field('once'),'click',()=>change('repeat',1));
  on(field('thrice'),'click',()=>change('repeat',3));
  on(field('play'),'click',toggle);
  on(field('focus'),'click',()=>{stop();view.rulerView()});
  for(const type of ['mark','undo','reset','clear'])on(field(type),'click',()=>act(type));
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  on(quality,'change',()=>view?.resize());
  on(document,'visibilitychange',()=>{if(document.hidden){silent();stop()}});
  function mark(points){
    const point=points[parts[shown.step]];
    if(!point){pin.hidden=true;return}
    const [x,y]=point,w=canvas.clientWidth,h=canvas.clientHeight;
    pin.hidden=!(x>=0 && y>=0 && x<=w && y<=h);
    if(pin.hidden)return;
    const pad=pin.offsetWidth/2+5,center=Math.max(pad,Math.min(w-pad,x));
    const gap=Math.max(24,Math.min(h*.13,w*.062)),above=y>gap+pin.offsetHeight+4;
    pin.style.left=center+'px';
    pin.style.top=(above?y-gap:y+gap)+'px';
    pin.dataset.above=String(above);
    pin.style.setProperty('--tw-tip',Math.min(pad-18,Math.max(18-pad,x-center))+'px');
  }
  // A tap on the apparatus can move the pin under the same pointer.
  // Require a matching press on the pin before accepting its click.
  let pinPress=null;
  q('.tw-stage').addEventListener('pointerdown',event=>{
    pinPress=pin.contains(event.target)?event.pointerId:null;
  },{capture:true,signal:life.signal});
  on(pin,'pointercancel',()=>{pinPress=null});
  on(pin,'click',event=>{
    const pressed=pinPress!==null && (event.pointerId==null || event.pointerId===pinPress);
    pinPress=null;
    if(event.detail===0 || pressed)advance();
  });
  on(field('next'),'click',advance);
  steps.forEach(button=>on(button,'click',()=>part(button.dataset.twPart)));
  on(canvas,'keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!view)return;
    if(!['ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(shown.step<parts.length){if(!e.repeat&&[' ','Enter'].includes(e.key))advance();return}
    if(e.key===' '){if(!e.repeat)toggle();return}
    if(e.key==='Enter'){if(!e.repeat)act('mark');return}
    if(frame)stop();
    adjusting=true;
    preview('length',Math.max(0,Math.min(660,shown.length+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1))));
  });
  on(canvas,'blur',()=>{if(adjusting)stop()});
  on(canvas,'keyup',e=>{
    if(adjusting&&['ArrowUp','ArrowDown'].includes(e.key))stop();
  });
  const handlers={ruler,quality:()=>quality.value,mark,part,preview,change,toggle,wrong,stop};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./air-column-three.js?v=164');
      return canvas=>build({canvas,en,handlers});
    },
    activate(nextView){
      view=nextView;
      field('loading').hidden=true;
      record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)field('save').append(record);
      shown=null;paint(getState());
      view.reset();
    },
    failed(error){
      text(field('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại trang.','Enable WebGL 2 and reload the page.'));
      console.error(error);
    }
  });
  return {
    paint,recorded(){paint(getState())},
    destroy(){cancel();silent();life.abort();view=null}
  };
}
