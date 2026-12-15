import {bindCanvasViews} from './bench-views.js?v=148';

export function mount(host,{getState,dispatch,t,labTime:clock,replay},motion,parts){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(v,d=3)=>v.toFixed(d).replace('.',en?'.':',');
  const q=sel=>host.querySelector(sel), field=key=>q('[data-nd-'+key+']');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const labels=en?['Place cart','Mount gate A','Mount gate B','Clamp pulley','Attach string and hanger','Plug in gate A','Plug in gate B']:
    ['Đặt xe lên ray','Lắp cổng A','Lắp cổng B','Kẹp ròng rọc','Nối dây và móc treo','Cắm dây cổng A','Cắm dây cổng B'];
  const short=en?['Cart','Gate A','Gate B','Pulley','String','Plug A','Plug B']:
    ['Đặt xe','Cổng A','Cổng B','Ròng rọc','Cuộn dây','Dây A','Dây B'];
  const hints=[
    tr('Chạm vào xe màu cam hoặc kéo xe tới vạch 0 trên ray.','Tap the orange cart or drag it to the zero mark on the track.'),
    tr('Đặt cổng A ở vạch 18 cm. Chỉ cờ đen trên xe được chắn tia.','Fit gate A at 18 cm. Only the black flag should break the beam.'),
    tr('Đặt cổng B ở vạch 54 cm. Em có thể dịch cổng sau khi lắp xong.','Fit gate B at 54 cm. You can slide it after assembly.'),
    tr('Kẹp ròng rọc ở đầu ray bên phải, nhô ra ngoài mép bàn.','Clamp the pulley to the right end of the track beyond the table.'),
    tr('Kéo cuộn dây tới ròng rọc để nối xe với móc treo.','Drag the string to the pulley to connect the cart and hanger.'),
    tr('Cắm đầu dây xanh dương vào bên trái đồng hồ.','Plug the blue lead into the left timer socket.'),
    tr('Cắm đầu dây xanh lục vào bên phải đồng hồ.','Plug the green lead into the right timer socket.')
  ];
  const zones=['load','hung','bank'],names=en?['Cart','Hanger','Tray']:['Xe lăn','Móc treo','Khay đĩa'];
  const paths=['M4 16h28v12H4zM8 16V9h8v7M21 16v-5h7v5M12 28a3 3 0 1 1-6 0M30 28a3 3 0 1 1-6 0','M18 6q-6-3-4-6M18 6v15M7 21h22v5H7zM7 26v5h22v-5','M5 26h26v5H5zM11 21h14v5H11zM11 16h14v5H11zM18 16V7'];
  host.classList.add('newton-dynamics');
  host.innerHTML=`<div class="bench-split nd-layout">
    <section class="bench-scene">
      <div class="nd-bar">
        <b data-nd-status></b>
        <select data-nd-camera aria-label="${tr('Góc quan sát','Camera')}">
          <option value="all">${tr('Toàn cảnh','Overview')}</option>
          <option value="rear">${tr('Phía sau','Rear view')}</option>
          <option value="manual" disabled>${tr('Tự xoay','Free view')}</option>
          <option value="cart">${tr('Xe và cờ chắn','Cart and flag')}</option>
          <option value="pulley">${tr('Ròng rọc','Pulley')}</option>
          <option value="timer">${tr('Đồng hồ','Timer')}</option>
        </select>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      <div class="nd-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr('Kéo nền để xoay 360° hoặc chọn góc Phía sau. Chọn dụng cụ hoặc dùng các bước lắp. Phím cách để thả hoặc tạm dừng xe.','Drag the background to rotate 360° or choose Rear view. Pick a part or use the assembly steps. Press Space to release or pause.')}"></canvas>
        <button type="button" data-nd-pin hidden></button>
        <div data-nd-loading role="status">${tr('Đang dựng ray và dụng cụ…','Preparing the equipment…')}</div>
      </div>
      <div class="nd-play">
        <button type="button" data-nd-run disabled></button>
        <button type="button" data-nd-reset>${tr('Đặt lại xe','Reset cart')}</button>
        <select data-nd-speed aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
        <input type="range" data-nd-time min="0" max="1000" value="0" aria-label="${tr('Tua thời gian','Scrub time')}">
        <output data-nd-seconds></output>
        <label><input type="checkbox" data-nd-loop> ${tr('Lặp','Loop')}</label>
      </div>
      <div class="nd-meters">
        ${[tr('Cổng A','Gate A')+' · v₁',tr('Cổng B','Gate B')+' · v₂',tr('Gia tốc đo được','Measured acceleration')].map((name,i)=>`<div><small>${name}</small><b>—</b> <span>${i===2?'m/s²':'m/s'}</span></div>`).join('')}
      </div>
      <p class="nd-note" role="status"></p>
      <div data-nd-save></div>
    </section>
    <section class="nd-settings">
      <h2></h2>
      <div data-nd-setup>
        <div class="nd-row"><b>${tr('Lắp dụng cụ','Assembly')}</b><b data-nd-count></b></div>
        <progress max="7" value="0" aria-label="${tr('Tiến độ lắp','Assembly progress')}"></progress>
        <div class="nd-steps">${labels.map((label,i)=>`<button type="button" data-nd-part="${parts[i]}"><b>${i+1}</b>${label}</button>`).join('')}</div>
      </div>
      <div data-nd-adjust hidden>
        <div class="nd-row"><b>${tr('Phân bố khối lượng','Mass distribution')}</b><button type="button" data-nd-clear>${tr('Tự lắp lại','Disassemble')}</button></div>
        <div class="nd-bins">${names.map((name,i)=>`<button type="button" data-nd-bin="${zones[i]}"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="${paths[i]}"/></svg><span>${name}<small></small></span><strong></strong></button>`).join('')}</div>
        <p>${tr('Chọn nơi lấy đĩa rồi chọn nơi đặt. Mỗi đĩa nặng 10 g.','Choose a stack, then a destination. Each disk has a mass of 10 g.')}</p>
        <div class="nd-summary">
          <div class="nd-row">${tr('Khối lượng hệ','Moving mass')}<b data-nd-mass></b></div>
          <div class="nd-row">${tr('Lực kéo hệ','Driving force')} · mg<b data-nd-force></b></div>
        </div>
        <div class="nd-row"><label for="nd-gate">${tr('Vị trí cổng B','Gate B position')}</label><b data-nd-gateval></b></div>
        <input type="range" id="nd-gate" min="25" max="65" step="1" value="54">
        <p>${tr('Cổng A ở 18 cm. Cờ rộng 5 cm. Xe chạm chặn tại 68 cm.','Gate A is at 18 cm. The flag is 5 cm wide. The bumper stops the cart at 68 cm.')}</p>
      </div>
    </section>
  </div>`;
  const [v1,v2,acc]=host.querySelectorAll('.nd-meters b');
  const buttons=[...host.querySelectorAll('[data-nd-part]')],bins=[...host.querySelectorAll('[data-nd-bin]')];
  const status=field('status'),pin=field('pin'),camera=field('camera'),stage=q('.nd-stage');
  const speed=field('speed'),loop=field('loop'),scrub=field('time'),seconds=field('seconds');
  const gate=q('#nd-gate'),quality=q('[data-practice-quality]'),run=field('run');
  const note=q('.nd-note'),ready=()=>shown.step===parts.length;
  let shown,sim,view,choice=null,elapsed=0,frame=0,epoch=0,playing=false,record;
  const warn=message=>{text(note,message);note.classList.add('nd-warn')};
  function mark(pos,moving){
    pin.hidden=!pos||moving||ready()||!['all','manual','rear'].includes(camera.value);
    if(pin.hidden)return;
    const [x,y]=pos,w=stage.clientWidth,h=stage.clientHeight;
    if(x<0||y<0||x>w||y>h){pin.hidden=true;return}
    text(pin,(shown.step+1)+' · '+short[shown.step]);
    const m=pin.offsetWidth/2+3;
    const dist=[.103,.044,.044,.047,.027,.038,.038][shown.step];
    const offset=w<520&&shown.step<5?Math.max(22,w*.103):Math.max(17,w*dist);
    pin.style.left=Math.min(w-m,Math.max(m,x))+'px';
    pin.style.top=Math.max(pin.offsetHeight+3,y-offset)+'px';
  }
  function draw(){
    const a=elapsed>=sim.A.exit,b=elapsed>=sim.B.exit&&sim.valid;
    text(v1,a?fmt(sim.A.v):'—');text(v2,b?fmt(sim.B.v):'—');
    text(acc,b?fmt(sim.measured):'—');text(seconds,fmt(elapsed)+' s');
    scrub.value=Math.round(1000*elapsed/sim.duration);
    scrub.setAttribute('aria-valuetext',seconds.textContent);
    view?.show(shown,sim,elapsed,shown.phase);
  }
  function sync(){
    const {step,phase,load,hung,b}=shown,active=phase==='running',done=phase==='done';
    host.dataset.ndStep=step;host.dataset.ndPhase=phase;
    field('setup').hidden=ready();field('adjust').hidden=!ready();
    q('.nd-meters').hidden=!ready();pin.hidden=true;
    text(field('count'),step+' / 7');q('progress').value=step;
    buttons.forEach((button,i)=>{
      button.disabled=!view||i<step;
      button.setAttribute('aria-current',i===step?'step':'false');
      text(button.firstElementChild,i<step?'✓':String(i+1));
    });
    text(status,!ready()?tr('Đang lắp dụng cụ','Assembling'):active?
      (clock.paused?tr('Tạm dừng','Paused'):tr('Đang đo','Measuring')):
      done?(sim.valid?tr('Đã đo xong','Complete'):tr('Thiếu số đo','Incomplete')):tr('Sẵn sàng thả xe','Ready to release'));
    run.disabled=!view;
    text(run,!ready()?labels[step]:active?(clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause')):
      done?tr('Thả lại','Repeat'):tr('Thả xe','Release'));
    gate.disabled=field('clear').disabled=active;gate.value=b;
    loop.disabled=!sim.valid;
    scrub.disabled=phase==='ready';
    text(field('mass'),sim.total+' g');text(field('force'),fmt(sim.force,4)+' N');text(field('gateval'),b+' cm');
    const counts=[load,hung,6-load-hung];
    bins.forEach((btn,i)=>{
      const chosen=choice===zones[i];
      btn.disabled=active;btn.setAttribute('aria-pressed',String(chosen));
      text(btn.querySelector('small'),choice?(chosen?tr('Đang chọn · Hủy','Selected · Cancel'):tr('Đặt 1 đĩa vào đây','Place disk here')):
        (i===0?'250 g + ':i===1?'20 g + ':tr('Còn ',''))+counts[i]+tr(' đĩa',counts[i]===1?' disk':' disks'));
      text(btn.querySelector('strong'),[sim.M,sim.m,10*counts[2]][i]+' g');
    });
    note.classList.remove('nd-warn');
    if(!ready())text(note,hints[step]);
    else if(!sim.valid)warn(tr('Cờ không qua hết cổng B trước khi xe chạm chặn. Kéo cổng về 62 cm hoặc nhỏ hơn.','The flag cannot clear gate B before impact. Move B to 62 cm or less.'));
    else if(choice)text(note,tr('Chọn nơi đặt đĩa 10 g. Chọn lại nguồn để hủy.','Choose a destination. Tap the source again to cancel.'));
    else if(done&&elapsed<sim.duration)text(note,tr('Đang xem lại. Sổ tay ghi kết quả của lượt đo hoàn chỉnh.','Reviewing the run. The notebook saves the completed trial.'));
    else if(done)text(note,tr('Cờ chắn A trong ','Gate A blocked for ')+fmt(sim.A.blocked*1000)+' ms, B '+fmt(sim.B.blocked*1000)+' ms. '+
      tr('Gia tốc lí thuyết','Predicted acceleration')+' mg/(M + m) = '+fmt(sim.a)+' m/s².');
    else if(active)text(note,tr('Quan sát cờ qua hai cổng. Kéo thanh thời gian để xem chậm từng đoạn.','Watch the flag pass through the gates. Scrub to inspect a single instant.'));
    else text(note,tr('Dự đoán gia tốc rồi thả xe. Chuyển đĩa giữa xe và móc để giữ nguyên tổng khối lượng.','Predict the acceleration, then release the cart. Transfer disks between cart and hanger to keep total mass fixed.'));
  }
  function tick(now){
    frame=0;
    if(!playing||life.signal.aborted)return;
    elapsed=Math.min(sim.duration,Math.max(0,(now-epoch)/1000));
    if(elapsed>=sim.duration){
      if(!dispatch({type:'finish',elapsedS:sim.duration})){playing=false;draw()}
    }else{draw();frame=clock.requestAnimationFrame(tick)}
  }
  function paint(state){
    const previous=shown;
    shown=state;sim=motion(state);choice=null;
    if(state.phase!=='running'){
      clock.cancelAnimationFrame(frame);frame=0;playing=false;
      if(clock.paused)clock.pause(false);
      elapsed=state.phase==='done'?sim.duration:0;
    }else if(!playing&&view){
      playing=true;epoch=clock.performance.now();elapsed=0;frame=clock.requestAnimationFrame(tick);
    }
    sync();draw();
    if(previous&&previous.step!==state.step&&!['manual','rear'].includes(camera.value))home();
  }
  function home(){camera.value='all';view?.reset()}
  function attach(part,dropped=true){
    if(!view||ready())return;
    if(!dropped||part!==parts[shown.step]){
      warn(tr('Bước ','Step ')+(shown.step+1)+'. '+hints[shown.step]);return;
    }
    dispatch({type:'attach',part});
  }
  function action(){
    if(!view)return;
    if(!ready())return attach(parts[shown.step]);
    if(playing){clock.pause(!clock.paused);sync();return}
    dispatch({type:'release'});
  }
  function move(from,to){
    if(!ready()||playing)return;
    replay.stop();
    if(!dispatch({type:'move',from,to}))warn(tr('Chọn nơi còn đĩa để chuyển.','Choose a stack with a disk.'));
  }
  function select(key){
    if(!ready()||playing)return;
    if(choice&&key!==choice)return move(choice,key);
    if(!choice&&![shown.load,shown.hung,6-shown.load-shown.hung][zones.indexOf(key)]){
      warn(tr('Nơi này đang trống. Chọn nơi còn đĩa trước.','This stack is empty. Select a disk first.'));return;
    }
    choice=choice?null:key;sync();draw();
  }
  function adjust(b){
    if(playing||!ready()||b===getState().b)return;
    replay.stop();dispatch({type:'setting',key:'b',value:b});
  }
  buttons.forEach((btn,i)=>on(btn,'click',()=>attach(parts[i])));
  bins.forEach((btn,i)=>on(btn,'click',()=>select(zones[i])));
  on(run,'click',action);on(pin,'click',action);
  on(field('reset'),'click',()=>{replay.stop();dispatch({type:'reset'})});
  on(field('clear'),'click',()=>{replay.stop();dispatch({type:'disassemble'})});
  // Slider previews are local. One completed drag is one undoable action.
  on(gate,'input',()=>{
    if(playing)return;
    const draft={...getState(),b:gate.valueAsNumber,phase:'ready'};
    text(field('gateval'),draft.b+' cm');
    view.show(draft,motion(draft),0,draft.phase);
  });
  on(gate,'change',()=>{adjust(gate.valueAsNumber);sync();draw()});
  on(gate,'pointercancel',()=>{sync();draw()});
  on(host,'keydown',e=>{
    if(!e.target.matches('[data-practice-canvas]'))return;
    if(![' ','Enter','ArrowLeft','ArrowRight','Escape'].includes(e.key))return;
    if(e.key==='Escape'){choice=null;sync();draw();return}
    e.preventDefault();e.stopPropagation();
    if(e.key.startsWith('Arrow'))adjust(Math.max(25,Math.min(65,shown.b+(e.key==='ArrowRight'?1:-1))));
    else if(!e.repeat)action();
  });
  on(scrub,'input',()=>{
    if(shown.phase==='ready')return;
    elapsed=sim.duration*scrub.valueAsNumber/1000;
    if(playing){clock.pause(true);epoch=clock.performance.now()-elapsed*1000}
    sync();draw();
  });
  on(loop,'change',()=>{
    const requested=loop.checked,s=getState();
    if(requested&&s.phase==='done'&&!replay.ready){
      const before={...s,phase:'ready'};
      replay.accepted(before,{...before,phase:'running'},{type:'release'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  speed.value=String(clock.speed);
  on(speed,'change',()=>clock.setSpeed(+speed.value));
  try{
    const pref=localStorage.getItem('quanh-3d-quality-v1');
    if(['4k','fhd'].includes(pref))quality.value=pref;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem('quanh-3d-quality-v1',quality.value)}catch{}
    view?.resize();
  });
  on(camera,'change',()=>view?.focus?.(camera.value));
  on(q('[data-practice-fit]'),'click',home);
  const handlers={manual:()=>{camera.value='manual'},mark,attach,adjust,move,select,choice:()=>choice,quality:()=>quality.value};
  bindCanvasViews(host,life,{
    async load(){
      const create=(await import('./newton-dynamics-three.js?v=148')).build;
      return canvas=>create({canvas,handlers,en});
    },
    activate(next,first){
      view=next;quality.hidden=camera.hidden=!view.spatial;field('loading').hidden=true;
      if(first){
        // Move the actual recorder beside the result so it stays in reach on
        // small screens and in fullscreen. The notebook still owns storage.
        record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
        if(record)field('save').append(record);
        paint(getState());home();
      }else{sync();draw();if(view.spatial&&!ready())home()}
    },
    failed(error){text(field('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại trang.','Enable WebGL 2 and reload the page.'));console.error(error)}
  });
  return {
    paint,pose:()=>({time:elapsed,x:sim.at(elapsed)}),
    destroy(){life.abort();clock.cancelAnimationFrame(frame);view=null}
  };
}
