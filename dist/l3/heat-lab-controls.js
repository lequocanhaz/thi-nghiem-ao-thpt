import {bindCanvasViews} from './bench-views.js?v=148';
import {parts,labels,hints,read} from './heat-modes.js?v=150';

const massRanges={water:[100,300],ice:[160,300],melt:[20,100],vapor:[120,300]};
const glyph=path=>`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

export function mount(host,{getState,dispatch,t,labTime:clock}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(number,digits=0)=>number.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-hl-'+key+']');
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const speedLabel=tr('Tốc độ mô phỏng','Playback speed');
  const vapor=getState().mode==='vapor';
  const speedOptions=vapor?[1,10,30,60,120]:[1,10,30,60];
  const channels=vapor?['time','first','initial','second','loss','energy']:['time','first','second','energy'];
  const settings=[
    ['mass', '', 'g', 0, 300, 10],
    ['power',tr('Công suất','Power'), 'W', 12, 60, 1],
    ['duration',vapor?tr('Thời gian sôi','Boiling time'):tr('Thời gian đun','Heating time'), 's', 120, 900, 60]
  ];
  const isIceLab=['ice','melt'].includes(getState().mode);
  host.classList.add('heat-lab');
  host.innerHTML=`<div class="bench-split hl-layout">
    <section class="bench-scene">
      <div class="hl-bar">
        <b data-hl-status></b>
        <button type="button" data-practice-fit></button>
        <select data-practice-quality aria-label="${tr('Độ nét','Resolution')}">
          <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
        </select>
      </div>
      ${isIceLab?`<div class="hl-method" role="group" aria-label="${tr('Phương pháp đo','Method')}">
        <button type="button" data-hl-mode="ice">${glyph('M2 4h9l-3 7v3l-3 1v-4zM13 4h9l-3 7v3l-3 1v-4zM3 17v4h7v-4m4 0v4h7v-4')}${tr('Hai phễu','Two funnels')}</button>
        <button type="button" data-hl-mode="melt">${glyph('M5 8v13h14V8M3 8h18M16 3l-6 14m-2-1 4 2')}${tr('Bình khuấy','Calorimeter')}</button>
      </div>`:''}
      <div class="hl-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${tr('Kéo nền để xoay bàn. Chạm vào dụng cụ hoặc nhấn phím cách để lắp từng bước, bắt đầu đo và tạm dừng.','Drag the background to rotate. Tap the equipment or press Space to assemble each part, start or pause.')}"></canvas>
        <button type="button" data-hl-pin hidden><b></b><span></span></button>
        <div data-hl-loading role="status">${tr('Đang dựng bàn nhiệt…','Preparing the bench…')}</div>
      </div>
      <div class="hl-play">
        <button type="button" data-hl-run disabled></button>
        <button type="button" data-hl-checkpoint hidden></button>
        <select data-hl-speed aria-label="${speedLabel}" title="${speedLabel}" hidden>
          ${speedOptions.map(x=>`<option value="${x}"${x===30?' selected':''}>${x}×</option>`).join('')}
        </select>
      </div>
      <p data-hl-note role="status"></p>
      <div data-hl-sample hidden></div>
      <div data-hl-live hidden>
        ${vapor?`<div class="hl-phases">
          <span data-hl-heating><b>1</b>${tr('Đun tới sôi','Heat to boiling')}</span>
          <span data-hl-boiling><b>2</b>${tr('Đo khi sôi','Measure at boil')}</span>
        </div>`:''}
        <progress data-hl-progress value="0" max="600" aria-label="${tr('Thời gian đã đo','Measurement progress')}"></progress>
        <div class="hl-meters">${channels.map(key=>`<div><small></small><b data-hl-${key}></b> <span></span></div>`).join('')}</div>
        <div data-hl-result hidden><span></span><b></b></div>
        <div data-hl-save hidden></div>
      </div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <details data-hl-setup open>
        <summary>${tr('Lắp dụng cụ','Assembly')} <b data-hl-count></b></summary>
        <div class="hl-steps"></div>
      </details>
      <div class="hl-inputs">
        ${settings.map(([key,label,unit,min,max,step])=>`<label>
          <span>${label}</span><b data-hl-value="${key}"></b>
          <input type="range" min="${min}" max="${max}" step="${step}" data-hl-set="${key}">
        </label>`).join('')}
      </div>
      <div class="hl-reset">
        <button type="button" data-hl-reset>${glyph('M3 5v6h6M3.5 11a8.5 8.5 0 1 1 2 7')}${tr('Đặt lại','Reset')}</button>
        <button type="button" data-hl-clear>${tr('Tháo dụng cụ','Disassemble')}</button>
      </div>
      <div class="hl-method-note"><b data-hl-formula></b><p data-hl-explain></p></div>
    </section>
  </div>`;
  const pin=field('pin'),run=field('run'),checkpoint=field('checkpoint'),speed=field('speed');
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const note=field('note'),result=field('result'),steps=q('.hl-steps'),setup=field('setup');
  const progress=field('progress'),meters=channels.map(field);
  const modes=host.querySelectorAll('button[data-hl-mode]');
  const inputs=settings.map(([key,,unit])=>({
    key,unit,input:q('[data-hl-set="'+key+'"]'),value:q('[data-hl-value="'+key+'"]')
  }));
  let view,shown=getState(),sequence=[],elapsed=0,frame=0,last=0,limit=0,configured;
  const ready=()=>shown.step===sequence.length;
  const nextPart=()=>sequence[shown.step];
  const active=()=>shown.phase==='running';
  // Total simulation time includes warm-up. The measurement clock starts
  // at the (usually fractional) instant the water reaches boiling point.
  let origin=0;
  function milestone(){
    if(elapsed<origin)return origin;
    const next=(Math.floor((elapsed-origin+1e-8)/120)+1)*120;
    return Math.min(limit,origin+next);
  }
  clock.setSpeed(1);

  function configure(mode){
    configured=mode;
    sequence=parts(mode);
    const ice=mode==='ice', water=mode==='water';
    steps.innerHTML=sequence.map((key,i)=>`<button type="button" data-hl-part="${key}"><b>${i+1}</b>${t(labels[key])}</button>`).join('');
    const mass=inputs[0].input;
    [mass.min,mass.max]=massRanges[mode];
    text(mass.parentElement.firstElementChild,water||vapor?tr('Khối lượng nước','Water mass'):
      ice?tr('Đá mỗi phễu','Ice per funnel'):tr('Khối lượng đá','Ice mass'));
    inputs[2].input.parentElement.hidden=mode==='melt';
    const titles=vapor?[
      [tr('Thời gian sôi','Boiling time'),'s'],
      [tr('Nhiệt độ','Temperature'),'°C'],
      [tr('Ban đầu m₀','Initial m₀'),'g'],
      [tr('Số cân m','Mass m'),'g'],
      [tr('Đã hóa hơi Δm','Vaporized Δm'),'g'],
      [tr('Điện năng Pt','Energy Pt'),'J']
    ]:[
      [tr('Thời gian','Time'),'s'],
      ice?[tr('Cốc A · đun','A · heated'),'g']:[tr('Nhiệt độ','Temperature'),'°C'],
      ice?[tr('Cốc B · đối chứng','B · control'),'g']:water?[tr('Độ tăng ΔT','Rise ΔT'),'K']:[tr('Đá còn lại','Ice left'),'g'],
      [tr('Điện năng','Energy'),'J']
    ];
    meters.forEach((meter,i)=>{
      text(meter.previousElementSibling,titles[i][0]);
      text(meter.nextElementSibling,titles[i][1]);
    });
    if(vapor){
      text(field('formula'),'L = Pt / (m₀ − m)');
      text(field('explain'),tr(
        'Ở 1 atm, nước sôi ở 100 °C. Ghi nhớ số cân m₀ khi nước vừa sôi. Đo thời gian sôi t và đổi phần khối lượng giảm (m₀ − m) sang kg. Mô hình bỏ qua thất thoát nhiệt.',
        'Water boils at 100 °C at 1 atm. Note m₀ when boiling begins. Measure the boiling time t and convert the mass loss (m₀ − m) to kg. The model neglects heat loss.'));
      return;
    }
    field('formula').innerHTML=water?'c = Pt / (m · ΔT)':ice?'λ = Pt / (m<sub>A</sub> − m<sub>B</sub>)':'λ = Pt / m';
    text(field('explain'),water?
      tr('Nước ban đầu ở 25 °C. Đổi khối lượng sang kg rồi tính c từ độ tăng nhiệt độ và điện năng đã dùng.','Water starts at 25 °C. Convert its mass to kg, then calculate c from the temperature rise and energy used.'):
      ice?tr('Cả hai phễu nhận nhiệt như nhau từ môi trường. Lấy khối lượng nước ở A trừ đi khối lượng nước ở B rồi đổi sang kg.','Both funnels receive equal ambient heat. Subtract the water mass in B from A and convert to kg.'):
      tr('Khuấy đá với 100 g nước ở 0 °C. Đồng hồ tự dừng khi viên đá cuối cùng tan hết.','Stir the ice with 100 g of water at 0 °C. The timer stops when the last piece of ice melts.'));
  }

  function hint(){
    if(!ready()){
      const how=shown.step===0?tr('Chạm vào dụng cụ hoặc nút xanh. ','Tap the part or the blue button. '):'';
      return how+t(hints(shown.mode,nextPart()));
    }
    if(vapor){
      if(shown.time<origin)return tr(
        'Đun nước từ 80 °C đến 100 °C. Mô phỏng tự dừng khi nước vừa sôi để bạn đọc cân.',
        'Heat the water from 80 °C to 100 °C. The simulation pauses at boiling point so you can read the balance.');
      if(shown.time===origin&&!active())return tr(
        'Nước vừa sôi. Đọc m₀ trên cân rồi nhấn Bắt đầu đo. Đồng hồ tính từ 0 s.',
        'The water has reached boiling point. Read m₀ and press Start timing. The timer starts at 0 s.');
      if(active())return tr(
        'Quan sát số cân giảm trong khi nhiệt độ giữ ở 100 °C. Tạm dừng để ghi số đo.',
        'Watch the mass decrease while the temperature stays at 100 °C. Pause to record a reading.');
    }
    if(active())return shown.mode==='melt'?
      tr('Theo dõi khối lượng đá giảm trong khi nhiệt độ vẫn ở 0 °C.','Watch the mass of ice decrease while the temperature stays at 0 °C.'):
      tr('Tạm dừng để đọc số đo hoặc chuyển đến mốc tiếp theo.','Pause for a reading or advance to the next mark.');
    if(shown.recorded)return shown.phase==='paused'?
      tr('Đã ghi vào sổ tay. Tiếp tục đo ở mốc sau hoặc nhấn Đặt lại để đổi thông số.','Saved to the notebook. Continue to the next mark or press Reset to change the settings.'):
      tr('Đã ghi vào sổ tay. Thử đổi công suất để so sánh.','Saved to the notebook. Try another power setting.');
    if(shown.phase==='ready')return tr('Bật công tắc trên bàn hoặc nhấn Bắt đầu đo.','Turn on the bench switch or press Start.');
    if(read(shown).result!=null)return tr('Nhấn Ghi số đo để lưu kết quả vào sổ tay.','Press Record to save this reading to the notebook.');
    return shown.mode==='melt'?tr('Tiếp tục đun đến khi đá tan hết.','Continue heating until all the ice melts.'):
      tr('Độ thay đổi còn nhỏ. Tiếp tục đun để đọc số đo.','The change is too small. Continue heating for a reading.');
  }
  function warn(message){
    note.classList.add('hl-warning');
    text(note,message);
  }
  function send(action){
    if(dispatch(action))return true;
    const status=host.closest('#interactiveLabBody')?.querySelector('#practiceStatus[data-error="true"]');
    warn(status?.textContent || (ready()?tr('Kiểm tra thiết lập và thử lại.','Check the setup and try again.'):hint()));
    return false;
  }
  // The pin follows an instrument's projection, even after orbiting the camera.
  // It stays outside the actual picking surface so the pupil can drag the part.
  function mark(points){
    const key=ready()?'run':nextPart();
    const point=points[key];
    pin.hidden=!point || shown.phase!=='ready';
    if(pin.hidden)return;
    const [x,y]=point,w=canvas.clientWidth,h=canvas.clientHeight;
    if(!(x>=0&&x<=w&&y>=0&&y<=h)){pin.hidden=true;return}
    const pad=pin.offsetWidth/2+5;
    const center=Math.max(pad,Math.min(w-pad,x));
    const below=['run','red','black','outRed','outBlack','tare'].includes(key);
    const tall=['vessel','water','cups'].includes(key);
    const gap=Math.max(18,w*(tall ? .125 : below ? .038 : .055));
    const space=gap+pin.offsetHeight+3;
    const above=below?h-y<space:y>space;
    pin.style.left=center+'px';
    pin.style.top=(above?y-gap:y+gap)+'px';
    pin.dataset.above=String(above);
    pin.style.setProperty('--hl-tip',Math.min(pad-17,Math.max(17-pad,x-center))+'px');
  }
  // Mirror small instrument digits on the bench, especially during assembly
  // when the live four-channel readout is not yet shown.
  function sample(r){
    const {mode,step,mass,power}=shown;
    const complete=sequence.slice(0,step), fitted=key=>complete.includes(key);
    const row=field('sample');
    row.hidden=!fitted('tare');
    if(row.hidden)return;
    const values=[];
    if(mode==='ice'){
      if(fitted('ice'))values.push(tr('Đá mỗi phễu','Ice per funnel')+' '+mass+' g');
      else values.push('A · '+fmt(0,1)+' g','B · '+fmt(0,1)+' g');
    }else if(mode==='melt'&&fitted('ice')){
      values.push(tr('Đá','Ice')+' '+fmt(mass,1)+' g');
      if(fitted('water'))values.push(tr('Nước','Water')+' '+fmt(100,1)+' g');
    }else{
      values.push(tr('Cân','Scale')+' '+fmt(fitted('water')?mass:0,1)+' g');
    }
    if(vapor&&ready()){
      text(row,'P = '+power+' W  ·  '+tr('Áp suất','Pressure')+' 1 atm');
      return;
    }
    if(vapor&&fitted('water'))values.push('T₀ = '+fmt(r.temp,2)+' °C');
    if(!vapor&&fitted('probe'))values.push('T₀ = '+fmt(r.t0,2)+' °C');
    if(ready())values.push('P = '+power+' W');
    text(row,values.join('  ·  '));
  }
  function syncControls(){
    const {step,phase,mode}=shown,measuring=active(),paused=phase==='paused',done=phase==='done';
    host.dataset.hlStep=step;
    host.dataset.hlPhase=phase;
    host.dataset.hlMode=mode;
    const changed=mode!==configured;
    if(changed)configure(mode);
    const assembled=ready();
    const r=read(shown);
    limit=r.end;
    origin=vapor?r.boil:0;
    if(vapor){
      const boiling=r.t>=origin;
      host.dataset.hlStage=boiling?'boil':'heat';
      field('heating').setAttribute('aria-current',boiling?'false':'step');
      field('boiling').setAttribute('aria-current',boiling?'step':'false');
      progress.setAttribute('aria-label',boiling?
        tr('Thời gian sôi','Boiling time'):tr('Đun tới sôi','Heating to boiling point'));
    }
    text(field('status'),!assembled?tr('Lắp','Step')+' '+(step+1)+' / '+sequence.length:
      measuring?tr('Đang đo','Measuring'):paused?tr('Tạm dừng','Paused'):
      done?tr('Đã đo xong','Complete'):tr('Sẵn sàng','Ready'));
    text(field('count'),step+' / '+sequence.length);
    if(changed || setup.dataset.complete!==String(assembled))setup.open=!assembled;
    setup.dataset.complete=String(assembled);
    [...steps.children].forEach((button,i)=>{
      button.disabled=!view || i<step;
      button.setAttribute('aria-current',i===step?'step':'false');
      text(button.firstElementChild,i<step?'✓':String(i+1));
    });
    modes.forEach(button=>{
      button.disabled=measuring;
      button.setAttribute('aria-pressed',String(button.dataset.hlMode===mode));
    });
    const action=!assembled?t(labels[nextPart()]):measuring?tr('Tạm dừng','Pause'):
      vapor&&phase==='ready'?tr('Đun nước','Heat water'):
      vapor&&paused&&shown.time===origin?tr('Bắt đầu đo','Start timing'):
      paused?tr('Tiếp tục','Resume'):done?tr('Đo lại','Repeat'):tr('Bắt đầu đo','Start');
    pin.hidden=true;
    text(pin.firstElementChild,assembled?'▶':String(step+1));
    text(pin.lastElementChild,assembled?tr('Bật','On'):action);
    pin.setAttribute('aria-label',action);
    text(run,action);
    run.disabled=!view;
    speed.hidden=!assembled;
    checkpoint.hidden=!assembled||done;
    checkpoint.disabled=!view || done;
    field('reset').disabled=measuring || phase==='ready';
    field('clear').disabled=measuring || step===0;
    field('live').hidden=!assembled;
    for(const item of inputs){
      item.input.disabled=measuring||paused;
      item.input.value=shown[item.key];
      showSetting(item);
    }
    note.classList.remove('hl-warning');
    text(note,hint());
    sample(r);
    progress.max=vapor?(r.t<origin?origin:shown.duration):limit;
    result.hidden=field('save').hidden=!(done||paused)||r.result==null;
    if(!result.hidden&&vapor){
      text(result.firstElementChild,'L = '+fmt(r.energy,1)+' J / '+fmt(r.loss/1000,4)+' kg');
      text(result.lastElementChild,'L ≈ '+r.result.toLocaleString(en?'en-US':'vi-VN')+' J/kg');
    }else if(!result.hidden){
      const water=mode==='water',ice=mode==='ice';
      const denominator=water?fmt(shown.mass/1000,3)+' × '+fmt(r.temp-r.t0,2):
        ice?fmt((r.a-r.b)/1000,4):fmt(shown.mass/1000,3);
      const symbol=water?'c':'λ';
      text(result.firstElementChild,(ice?'Δm = '+fmt(r.a-r.b,1)+' g · ':'')+symbol+' = '+
        fmt(r.energy,1)+' / '+(water?'('+denominator+')':denominator));
      text(result.lastElementChild,symbol+' ≈ '+fmt(r.result)+(water?' J/(kg·K)':' J/kg'));
    }
  }
  function showSetting({input,value,unit}){
    const label=input.value+' '+unit;
    text(value,label);
    input.setAttribute('aria-valuetext',label);
  }
  function draw(){
    if(ready()){
      const r=read(shown,elapsed),ice=shown.mode==='ice';
      if(vapor){
        text(meters[0],fmt(r.dt,1));
        text(meters[1],fmt(r.temp,2));
        text(meters[2],r.t>=origin?fmt(shown.mass,1):'—');
        text(meters[3],fmt(r.remaining,1));
        text(meters[4],fmt(r.loss,1));
        text(meters[5],fmt(r.energy,1));
      }else{
        text(meters[0],fmt(Math.round(r.t*10)/10,1));
        text(meters[1],ice?fmt(r.a,1):fmt(r.temp,2));
        text(meters[2],ice?fmt(r.b,1):shown.mode==='melt'?fmt(r.left,1):fmt(r.temp-r.t0,2));
        text(meters[3],fmt(r.energy,1));
      }
      progress.value=vapor&&r.t>=origin?r.dt:r.t;
      const target=milestone();
      text(checkpoint,target===origin?tr('Đến lúc sôi','To boil'):
        target===limit?tr('Đến cuối','To end'):tr('Đến ','To ')+Math.round(target-origin)+' s');
    }
    view?.show(shown,elapsed);
  }
  // Only commit a time on pause or completion. The practice clock excludes
  // hidden tabs, and changing playback speed never rescales previous readings.
  function frameAt(now){
    frame=0;
    elapsed=Math.min(limit,elapsed+Math.max(0,now-last)*Number(speed.value)/1000);
    last=now;
    if(shown.time<origin&&elapsed>=origin){send({type:'pause',time:origin});return}
    if(elapsed>=limit){send({type:'finish'});return}
    draw();
    frame=clock.requestAnimationFrame(frameAt);
  }
  function paint(state){
    clock.cancelAnimationFrame(frame);
    frame=0;
    shown=state;
    elapsed=shown.time;
    syncControls();
    draw();
    if(active()&&view){
      last=clock.performance.now();
      frame=clock.requestAnimationFrame(frameAt);
    }
  }
  function part(key){
    if(!view||active())return;
    if(key!==nextPart()){
      warn(ready()?hint():tr('Bước ','Step ')+(shown.step+1)+'. '+t(hints(shown.mode,nextPart())));
      return;
    }
    send({type:'part',key});
  }
  function action(){
    if(!view)return;
    if(!ready())return part(nextPart());
    if(active())send({type:'pause',time:elapsed});
    else send({type:'start'});
  }
  function forward(){
    if(!view || !ready() || shown.phase==='done')return;
    if(!active()&&!send({type:'start'}))return;
    const time=milestone();
    send(time===limit?{type:'finish'}:{type:'pause',time});
  }
  on(run,'click',action);
  // A tap on the canvas may move the next pin beneath the same finger before
  // the browser dispatches click. Accept only presses begun on this pin.
  let pinPress=null;
  q('.hl-stage').addEventListener('pointerdown',event=>{
    pinPress=pin.contains(event.target)?event.pointerId:null;
  },{capture:true,signal:life.signal});
  on(pin,'pointercancel',()=>{pinPress=null});
  on(pin,'click',event=>{
    const pressed=pinPress!==null && (event.pointerId==null || event.pointerId===pinPress);
    pinPress=null;
    if(event.detail!==0&&!pressed)return;
    action();
    if(pin.hidden)run.focus({preventScroll:true});
  });
  on(steps,'click',event=>{
    const button=event.target.closest('[data-hl-part]');
    if(!button)return;
    const focus=button.matches(':focus-visible');
    part(button.dataset.hlPart);
    if(focus)(ready()?run:steps.children[shown.step]).focus();
  });
  on(canvas,'keydown',event=>{
    if(![' ','Enter'].includes(event.key))return;
    event.preventDefault();
    event.stopPropagation();
    if(!event.repeat)action();
  });
  on(checkpoint,'click',forward);
  on(field('reset'),'click',()=>send({type:'reset'}));
  on(field('clear'),'click',()=>send({type:'clear'}));
  for(const button of modes)on(button,'click',()=>{
    const mode=button.dataset.hlMode;
    if(mode!==shown.mode)send({type:'mode',mode});
  });
  for(const item of inputs){
    on(item.input,'input',()=>showSetting(item));
    on(item.input,'pointercancel',()=>{item.input.value=shown[item.key];showSetting(item)});
    on(item.input,'change',()=>{
      const {key,input}=item,value=input.valueAsNumber;
      if(value!==shown[key] && !send({type:'set',key,value})){
        input.value=shown[key];showSetting(item);
      }
    });
  }
  try{
    const pref=localStorage.getItem('quanh-3d-quality-v1');
    if(['4k','fhd'].includes(pref))quality.value=pref;
  }catch{}
  on(quality,'change',()=>{
    try{localStorage.setItem('quanh-3d-quality-v1',quality.value)}catch{}
    view?.resize();
  });
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  const handlers={mode:getState().mode,speed:()=>Number(speed.value),quality:()=>quality.value,part,run:action,mark};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./heat-lab-three.js?v=164');
      return canvas=>build({canvas,en,handlers});
    },
    activate(next){
      view=next;
      field('loading').hidden=true;
      // Keep a single record button. Validation and storage belong to the notebook.
      const button=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(button)field('save').append(button);
      paint(getState());
      view.reset();
    },
    failed(error){
      text(field('loading'),tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại trang.','Enable WebGL 2 and reload the page.'));
      console.error(error);
    }
  });
  return {
    paint,recorded(){paint(getState())},
    pose:()=>({time:elapsed}),
    destroy(){life.abort();clock.cancelAnimationFrame(frame);view=null}
  };
}
