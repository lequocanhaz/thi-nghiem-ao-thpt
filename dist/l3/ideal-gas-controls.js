import {bindCanvasViews} from './bench-views.js?v=148';
import {rc,parts,labels,read,range} from './ideal-gas-model.js?v=160';

const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const eye=icon('M2 12s3.2-7 10-7 10 7 10 7-3.2 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0');
const lock=icon('M7 10h10q2 0 2 2v7q0 2-2 2H7q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2');
const trace=icon('M1 7h10M4 12h4m-5 5h8M21 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0');
const burst=icon('M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3m0-14-3 3M8 16l-3 3M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0');
const reset=icon('M3 4v6h6M4.5 9A8 8 0 1 1 4 15');
const defaults={running:true,rate:1,trails:true,impacts:false};

// Bars show fractions per 50 m/s interval. Use the same bin width for the
// Maxwell curve, including when the speed range expands to fit faster atoms.
function speedPlot(canvas){
  const g=canvas.getContext('2d'),bin=50;
  let rms=0,amount=0,bins=20,history=[];
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!g||!rms||!w||!h)return;
    if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
    g.setTransform(2,0,0,2,0,0);
    g.clearRect(0,0,w,h);
    const values=Array.from({length:bins},(_,i)=>
      history.reduce((sum,counts)=>sum+(counts[i]||0),0)/(history.length||1));
    const scale=Math.max(.2,Math.ceil(Math.max(...values)*10)/10);
    const x=35,width=w-x-42,y=h-23,height=y-10,step=width/bins;
    g.font='500 11px "Be Vietnam Pro",sans-serif';
    g.fillStyle='#536983';g.textAlign='right';
    for(let i=0;i<=4;i++){
      const yy=y-i*height/4;
      g.fillStyle='#deebf8';g.fillRect(x,yy,width,1);
      g.fillStyle='#536983';
      if(i%2===0)g.fillText(Math.round(100*i*scale/4)+'%',x-6,yy+4);
    }
    const bars=g.createLinearGradient(0,0,0,y);
    bars.addColorStop(0,'#2672f4');bars.addColorStop(1,'#96caff');
    g.fillStyle=bars;
    values.forEach((fraction,i)=>{
      const size=height*fraction/scale;
      if(!size)return;
      g.beginPath();g.roundRect(x+step*i+1,y-size,step-2,size,[3,3,0,0]);g.fill();
    });
    const sigma=rms/Math.sqrt(3);
    g.strokeStyle='#ed721c';g.lineWidth=2.5;g.lineCap='round';g.beginPath();
    for(let i=0;i<=200;i++){
      const u=i*bins*bin/(200*sigma);
      const probability=Math.sqrt(2/Math.PI)*u*u*Math.exp(-u*u/2)*bin/sigma;
      g.lineTo(x+i*width/200,y-probability*height/scale);
    }
    g.stroke();
    g.fillStyle='#536983';g.textAlign='center';
    for(let i=0;i<=4;i++)g.fillText(String(i*bin*bins/4),x+i*width/4,y+16);
    g.textAlign='right';g.fillText('m/s',w-1,y+16);
  }
  function state(data){
    if(data.kit<parts.length){rms=0;history=[];return}
    if(data.rms!==rms||data.n!==amount){
      history=[];bins=20;rms=data.rms;amount=data.n;draw();
    }
  }
  function add(speeds){
    if(!speeds.length||!rms)return;
    const counts=[];
    for(const speed of speeds){
      const i=Math.floor(speed/bin);
      counts[i]=(counts[i]||0)+1/speeds.length;
    }
    bins=Math.max(bins,4*Math.ceil(counts.length/4));
    history.push(counts);
    if(history.length>14)history.shift();
    draw();
  }
  const observer=new ResizeObserver(draw);
  observer.observe(canvas);
  return {add,state,destroy:()=>observer.disconnect()};
}

export function mount(host,{getState,dispatch,t,getReadings=()=>[]}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),field=key=>q('[data-gas-'+key+']');
  const variables=[
    ['P',tr('Áp suất','Pressure'),'kPa',1],
    ['V',tr('Thể tích','Volume'),'L',2],
    ['T',tr('Nhiệt độ','Temperature'),'K',1]
  ];
  const keep=tr('Giữ cố định','Hold constant');
  const trails=tr('Vệt chuyển động','Motion trails');
  const impacts=tr('Đánh dấu va chạm với thành bình','Highlight wall collisions');
  const observations={
    T:tr('Nén khí ở nhiệt độ cố định. Các hạt va vào thành bình thường xuyên hơn. Áp suất tăng, tốc độ căn quân phương không đổi.',
      'Compress the gas at constant temperature. Particles hit the walls more often. Pressure rises while the root mean square speed stays constant.'),
    V:tr('Đun nóng khí ở thể tích cố định. Các hạt chuyển động nhanh hơn, va vào thành bình mạnh hơn và áp suất tăng.',
      'Heat the gas at constant volume. Particles move faster and hit the walls harder, increasing the pressure.'),
    P:tr('Đun nóng khí ở áp suất cố định. Các hạt chuyển động nhanh hơn. Pít-tông đi lên và thể tích khí tăng.',
      'Heat the gas at constant pressure. Particles move faster. The piston rises and the gas expands.')
  };
  const row=([id,name,unit])=>`<div class="gas-param" data-gas-row="${id}">
    <div class="gas-row">
      <label for="gas-${id}"><i>${id==='P'?'p':id}</i>${name}</label>
      <output for="gas-${id}" data-gas-value="${id}"></output><span>${unit}</span>
    </div>
    <input type="range" id="gas-${id}" data-gas-id="${id}" step="any" aria-label="${name} (${unit})">
    <div class="gas-bounds"><span></span><span></span></div>
  </div>`;
  host.classList.add('gas-lab');
  host.innerHTML=`<div class="bench-split gas-layout">
    <section class="bench-scene">
      <div class="gas-bench">
        <div class="hl-bar">
          <div class="gas-sample"><b data-gas-symbol></b><span data-gas-sample></span></div>
          <button type="button" data-practice-fit></button>
          <select data-practice-quality aria-label="${tr('Độ nét','Quality')}">
            <option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
          </select>
        </div>
        <div class="gas-stage">
          <canvas data-practice-canvas tabindex="0" aria-label="${tr(
            'Bàn 3D. Kéo nền để xoay. Phím cách để lắp hoặc tạm dừng. Dùng phím lên và xuống để chỉnh thể tích.',
            '3D bench. Drag the background to orbit. Space to assemble or pause. Use up and down arrows to adjust volume.')}"></canvas>
          <div data-gas-loading role="status">${tr('Đang dựng bàn 3D…','Preparing the 3D bench…')}</div>
        </div>
        <div class="gas-cameras" role="group" aria-label="${tr('Góc nhìn 3D','3D view')}">
          ${[
            ['bench',tr('Toàn bàn','Bench'),'M2 8l10-5 10 5-10 5ZM4 9v9m16-9v9M12 13v8'],
            ['kit',tr('Cận cảnh','Close-up'),'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8m-4-4v8'],
            ['chart',tr('Đồ thị','Graph'),'M3 3v18h18M6 6c1 7 4 10 14 11'],
            ['room',tr('Phòng','Room'),'M2 3h20v18H2zM2 3l6 5h8l6-5M2 21l6-5h8l6 5M8 8v8m8-8v8']
          ].map(([id,name,path])=>`<button type="button" data-gas-camera="${id}" disabled>${icon(path)}${name}</button>`).join('')}
        </div>
        <div class="gas-bottom">
          <button type="button" data-gas-next disabled></button>
          <div class="gas-toolbar" hidden>
            <button type="button" data-gas-play></button>
            <select data-gas-rate aria-label="${tr('Tốc độ mô phỏng','Playback speed')}">
              ${[.25,.5,1,2].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}
            </select>
            <i></i>
            <button type="button" data-gas-trails title="${trails}" aria-label="${trails}">${trace}<span>${trails}</span></button>
            <button type="button" data-gas-impacts title="${impacts}" aria-label="${impacts}">${burst}<span>${tr('Va chạm','Collisions')}</span></button>
          </div>
          <div data-gas-save hidden></div>
        </div>
      </div>
      <p data-gas-note role="status"></p>
      <div class="gas-explain" hidden>${eye}<span data-gas-observation></span></div>
    </section>
    <section class="hl-settings">
      <h2></h2>
      <div data-gas-setup>
        <div class="gas-steps">
          ${parts.map((part,i)=>`<button type="button" data-gas-part="${part}"><b>${i+1}</b>${t(labels[i])}</button>`).join('')}
        </div>
        <div class="gas-explain">${eye}<span>${tr('Kéo nền để xoay. Lăn chuột hoặc chụm hai ngón tay để thu phóng. Chọn Vừa bàn để trở về góc nhìn ban đầu.',
          'Drag the background to orbit. Scroll or pinch to zoom. Select Fit view to return to the initial angle.')}</span></div>
      </div>
      <div data-gas-settings hidden>
        <div class="gas-keep">${lock}${keep}</div>
        <div class="gas-mode" role="group" aria-label="${keep}">
          ${variables.map(([id,name])=>`<button type="button" data-gas-lock="${id}">${name}</button>`).join('')}
        </div>
        ${variables.map(row).join('')}
        <div class="gas-plot">
          <div class="gas-row">
            <h3>${tr('Phân bố tốc độ','Speed distribution')}</h3>
            <span class="gas-rms"><i>v</i><sub>rms</sub> <b data-gas-rms></b> m/s</span>
          </div>
          <canvas data-gas-hist role="img"></canvas>
          <div class="gas-legend"><span>${tr('Hạt mô phỏng','Simulated particles')}</span><span>${tr('Lí thuyết','Theory')}</span></div>
        </div>
        <div class="gas-supply">
          <div class="gas-row"><h3>${tr('Lượng khí','Gas amount')}</h3><strong data-gas-amount></strong></div>
          <div class="gas-valves">
            <button type="button" data-gas-valve></button>
            <button type="button" data-gas-pump>${tr('Bơm','Pump')}<small>+${fmt(.04,2)} mol</small></button>
            <button type="button" data-gas-vent>${tr('Xả','Vent')}<small>−${fmt(.04,2)} mol</small></button>
          </div>
        </div>
      </div>
      <div class="gas-reset">
        <button type="button" data-gas-reset>${reset}${tr('Đặt lại','Reset')}</button>
        <button type="button" data-gas-clear>${tr('Tháo bộ','Disassemble')}</button>
      </div>
    </section>
  </div>`;
  const quality=q('[data-practice-quality]'),canvas=q('[data-practice-canvas]');
  const next=field('next'),steps=host.querySelectorAll('[data-gas-part]');
  const histogram=field('hist'),plot=speedPlot(histogram);
  const toolbar=q('.gas-toolbar'),play=field('play'),rate=field('rate');
  const rows=variables.map(([id,name,unit,digits])=>{
    const row=q(`[data-gas-row="${id}"]`);
    return {id,unit,digits,row,input:row.querySelector('input'),output:row.querySelector('output'),
      ends:row.querySelectorAll('.gas-bounds span'),button:q(`[data-gas-lock="${id}"]`)};
  });
  let view,shown;
  let playback={...defaults};
  function syncPlayback(){
    const {running}=playback;
    play.title=running?tr('Tạm dừng','Pause'):tr('Tiếp tục','Resume');
    play.setAttribute('aria-label',play.title);
    play.innerHTML=icon(running?'M6 5h4v14H6zM14 5h4v14h-4z':'M6 4l14 8-14 8z');
    rate.value=String(playback.rate);
    for(const key of ['trails','impacts'])field(key).setAttribute('aria-pressed',String(playback[key]));
    view?.playback({...playback});
  }
  function note(message,warn=false){
    const el=field('note');
    if(el.textContent!==message)el.textContent=message;
    el.classList.toggle('gas-warning',warn);
  }
  function setup(data,ready){
    const {kit}=data;
    field('setup').hidden=next.hidden=ready;
    field('settings').hidden=toolbar.hidden=field('save').hidden=q('.bench-scene .gas-explain').hidden=!ready;
    next.disabled=ready||!view;
    field('reset').disabled=!ready;
    field('clear').disabled=kit===0;
    const title=q('.hl-settings h2');
    title.innerHTML=(ready
      ? tr('Thông số khí','Gas parameters')+'<span class="gas-formula"><i>pV</i> = <i>nRT</i></span>'
      : tr('Lắp dụng cụ','Assembly'))+'<span data-gas-count></span>';
    field('count').textContent=kit+' / '+parts.length;
    field('count').hidden=ready;
    if(!ready){
      next.textContent=tr('Lắp ','Fit ')+t(labels[kit]).toLowerCase()+'  ·  '+(kit+1)+'/'+parts.length;
      steps.forEach((button,i)=>{
        button.disabled=i<kit||!view;
        button.setAttribute('aria-current',i===kit?'step':'false');
        button.firstElementChild.textContent=i<kit?'✓':String(i+1);
      });
    }
  }
  function controls(data){
    const {open}=data;
    field('valve').textContent=open?tr('Khóa van','Close valve'):tr('Mở van','Open valve');
    field('valve').setAttribute('aria-pressed',String(open));
    field('pump').disabled=!open||data.n>=.48;
    field('vent').disabled=!open||data.n<=.04;
    field('amount').textContent=fmt(data.n,2)+' mol';
    field('rms').textContent=fmt(data.rms);
    histogram.setAttribute('aria-label',tr('Tỉ lệ hạt theo từng khoảng tốc độ 50 m/s và đường Maxwell. Tốc độ căn quân phương ',
      'Particle fraction per 50 m/s interval and Maxwell curve. Root mean square speed ')+fmt(data.rms)+' m/s.');
    let limited=false;
    for(const {id,unit,digits,row,input,output,ends,button} of rows){
      const [lo,hi]=range(data,id),fixed=data.lock===id&&!open;
      const value=fmt(data[id],digits),atLimit=hi-lo<1e-6;
      if(!fixed&&atLimit)limited=true;
      button.disabled=open;
      button.setAttribute('aria-pressed',String(fixed));
      row.classList.toggle('gas-fixed',fixed);
      output.textContent=value;
      input.min=String(lo);input.max=String(hi);input.value=String(data[id]);
      input.disabled=fixed||open||atLimit;
      input.setAttribute('aria-valuetext',value+' '+unit);
      input.style.setProperty('--gas-frac',100*(data[id]-lo)/(hi-lo||1)+'%');
      const bound=x=>fmt(x,Math.abs(x-Math.round(x))<.001?0:digits)+' '+unit;
      ends[0].textContent=fixed?tr('Đang giữ cố định','Held constant'):bound(lo);
      ends[1].textContent=fixed?(id==='T'?fmt(data.T-273.15,2)+' °C':''):bound(hi);
    }
    field('observation').textContent=open
      ? tr('Khi van mở, thể tích và nhiệt độ giữ nguyên. Bơm thêm khí làm tăng áp suất. Xả bớt khí làm giảm áp suất.',
        'With the valve open, volume and temperature stay fixed. Adding gas raises pressure. Venting gas lowers it.')
      : observations[data.lock];
    return limited;
  }
  function paint(state){
    const data=read(state),ready=data.kit===parts.length;
    if(data.kit!==shown?.kit)setup(data,ready);
    plot.state(data);
    const argon=data.molar===.039948;
    field('symbol').textContent=argon?'Ar':'M';
    field('sample').textContent=(argon?'Argon':'28 g/mol')+' · '+fmt(data.n,2)+' mol';
    if(!ready)note(tr('Kéo dụng cụ đến chỗ lắp. Khi vòng cam chuyển xanh, thả tay. Bạn cũng có thể chạm số xanh hoặc nhấn phím cách.','Drag the part into place. Release when the orange ring turns green. You can also tap the blue number or press Space.'));
    else{
      const limited=controls(data);
      if(data.open)note(tr('Van đang mở. Bơm hoặc xả từng liều rồi khóa van để ghi số đo.','Valve open. Pump or vent one dose at a time, then close the valve to record.'));
      else if(limited)note(tr('Đã đến giới hạn. Chọn giữ thể tích hoặc nhiệt độ để tiếp tục.','At the limit. Hold volume or temperature constant to continue.'),true);
      else if(data.saved)note(tr('Đã ghi vào sổ tay. Thay đổi thông số để so sánh.','Saved to the notebook. Adjust a value to compare readings.'));
      else if(!rc.canRecord(state))note(tr('Chọn đại lượng cần giữ cố định để tiếp tục đo.','Choose a quantity to hold constant to continue measuring.'));
      else note(tr('Kéo pít-tông, kim áp kế hoặc nhiệt kế. Chấm cam chỉ trạng thái hiện tại, vòng xanh là số đo đã ghi.',
        'Drag the piston, gauge needle or thermometer. Orange shows the current state, green rings mark saved readings.'));
    }
    shown=data;
    view?.paint(data);
  }
  function send(action){
    const result=rc.apply(getState(),action);
    if(!result.state){note(t(result.message),true);return false}
    if(!dispatch(action)){paint(getState());return false}
    if(result.message)note(t(result.message),true);
    return true;
  }
  function adjust(id,value,commit){
    if(commit===null){paint(getState());return}
    const action={type:'set',id,value};
    if(commit)return send(action);
    const result=rc.apply(getState(),action);
    if(result.state)paint(result.state);
    if(result.message)note(t(result.message),true);
  }
  function fit(part){send({type:'fit',part})}
  function advance(){if(view&&parts[shown.kit])fit(parts[shown.kit])}
  function wrong(){
    if(parts[shown.kit])note(tr('Kéo ','Drag the ')+t(labels[shown.kit]).toLowerCase()+
      tr(' vào vòng cam.',' into the orange ring.'),true);
  }
  function valve(){send({type:'toggle-valve'})}
  function restart(type){
    if(!send({type}))return;
    playback={...defaults};syncPlayback();view?.reset();
  }
  function toggle(key){playback[key]=!playback[key];syncPlayback()}
  function nudge(event,id){
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    const direction={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[event.key];
    if(!direction)return;
    event.preventDefault();event.stopPropagation();
    const step=(id==='V'?.1:1)*(event.shiftKey?10:1);
    adjust(id,shown[id]+direction*step,true);
  }
  on(canvas,'keydown',event=>{
    if(!view||event.ctrlKey||event.altKey||event.metaKey)return;
    if(event.key===' '||event.key==='Enter'){
      event.preventDefault();event.stopPropagation();
      if(event.repeat)return;
      if(parts[shown.kit])advance();
      else toggle('running');
    }else if(!parts[shown.kit])nudge(event,'V');
  });
  steps.forEach(button=>on(button,'click',()=>fit(button.dataset.gasPart)));
  for(const {id,input,button} of rows){
    on(input,'input',()=>adjust(id,+input.value,false));
    on(input,'change',()=>adjust(id,+input.value,true));
    on(input,'pointercancel',()=>paint(getState()));
    on(input,'keydown',event=>nudge(event,id));
    on(button,'click',()=>send({type:'lock',id}));
  }
  on(next,'click',advance);
  on(play,'click',()=>toggle('running'));
  on(rate,'change',()=>{playback.rate=+rate.value;syncPlayback()});
  for(const key of ['trails','impacts'])on(field(key),'click',()=>toggle(key));
  on(field('valve'),'click',valve);
  on(field('pump'),'click',()=>send({type:'pump-dose'}));
  on(field('vent'),'click',()=>send({type:'vent-dose'}));
  on(field('reset'),'click',()=>restart('reset'));
  on(field('clear'),'click',()=>restart('clear'));
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  on(quality,'change',()=>view?.resize());

  const cameras=host.querySelectorAll('[data-gas-camera]');
  for(const button of cameras)on(button,'click',()=>view?.camera(button.dataset.gasCamera));
  function camera(id){
    canvas.dataset.camera=id;
    for(const button of cameras)button.setAttribute('aria-pressed',String(button.dataset.gasCamera===id));
  }
  const handlers={camera,quality:()=>quality.value,fit,wrong,adjust,valve,histogram:plot.add};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./ideal-gas-three.js?v=164');
      return canvas=>build({canvas,en,handlers});
    },
    activate(nextView){
      view=nextView;
      for(const button of cameras)button.disabled=false;
      view.samples(getReadings());
      field('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)field('save').append(record);
      shown=null;paint(getState());syncPlayback();view.reset();
    },
    failed(error){
      field('loading').textContent=tr('Không mở được bàn 3D. Hãy bật WebGL 2 rồi tải lại trang.','Unable to open the 3D bench. Enable WebGL 2 and reload.');
      console.error(error);
    }
  });
  return {
    paint,recorded(){view?.samples(getReadings());paint(getState())},
    destroy(){life.abort();plot.destroy();view=null}
  };
}
