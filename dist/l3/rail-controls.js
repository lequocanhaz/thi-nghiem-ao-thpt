import {experiment,D} from './rail-model.js?v=136';
import {diagram} from './rail-diagram.js?v=136';

const kit={
 stand:['Giá đỡ','<path d="M16 4v28m9-27v28M6 33h33m-23-17h16" stroke="#55728b" stroke-width="3"/><path d="M4 36h39" stroke="#1265c9" stroke-width="6"/>'],
 rail:['Máng đo','<path d="M2 29L65 9" stroke="#1756a4" stroke-width="10"/><path d="M2 26L65 6" stroke="#a3b8d5" stroke-width="4"/><path d="M15 26a9 9 0 0 0 17-6" fill="#fff" stroke="#425879"/>'],
 a:['Cổng A',gateIcon('#1269da','A')],b:['Cổng B',gateIcon('#e95212','B')],
 timer:['Đồng hồ','<rect x="7" y="6" width="56" height="31" rx="5" fill="#f9f5eb" stroke="#a4b5c8"/><rect x="12" y="14" width="33" height="15" rx="1" fill="#262131" stroke="none"/><text x="15" y="25" fill="#ff6944" stroke="none" font-size="11">0.000</text><circle cx="54" cy="22" r="4" stroke="none" fill="#1d63cc"/>'],
 wa:['Dây A',leadIcon('#185ccd')],wb:['Dây B',leadIcon('#dd451d')],
 ball:['Đo bi','<defs><linearGradient id="silver" x2=".2" y2="1"><stop stop-color="#34445a"/><stop offset=".34" stop-color="#fafcff"/><stop offset=".5" stop-color="#68849e"/><stop offset=".57" stop-color="#162536"/><stop offset="1" stop-color="#aebed5"/></linearGradient></defs><circle cx="35" cy="21" r="15" fill="url(#silver)" stroke="#6b84a1" stroke-width="1"/><ellipse cx="29" cy="15" rx="4" ry="3" stroke="none" fill="white"/>']
};
function gateIcon(c,t){return '<path d="M18 6v29h31V6" stroke="#283956" stroke-width="8"/><rect x="8" y="3" width="23" height="22" rx="3" fill="'+c+'" stroke="none"/><text x="13" y="20" stroke="none" fill="white" font-size="17">'+t+'</text><path d="M23 27h22" stroke="'+c+'" stroke-dasharray="4 3"/>'}
function leadIcon(c){return '<path d="M12 8C-6 31 41 42 31 20S78 18 55 32" stroke="'+c+'" stroke-width="4"/><path d="M9 11l5-6m43 24-6 8" stroke="'+c+'" stroke-width="8"/><path d="M15 5l3-4m33 35-3 4" stroke="#b28141" stroke-width="3"/>'}

const englishNames=['Stand','Rail','Gate A','Gate B','Timer','Lead A','Lead B','Measure ball'];
const steps=[
 ['Chạm Giá đỡ trong khay để dựng hai trụ.','Select the stand to raise both posts.'],
 ['Gài máng vào khớp trên giá đỡ.','Fit the rail to the stand.'],
 ['Kẹp cổng A vào máng.','Attach gate A to the track.'],
 ['Kẹp cổng B sau cổng A.','Place B downstream of A.'],
 ['Đặt đồng hồ trước máng.','Place the timer in front of the rail.'],
 ['Cắm dây xanh vào ổ A.','Connect the blue lead to socket A.'],
 ['Cắm dây cam vào ổ B.','Connect the orange lead to socket B.'],
 ['Chọn Đo bi để mở thước cặp.','Select Measure ball to open the caliper.']
];
const icon=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
export function mountRail(host,{getState,dispatch,t,labTime},inclined,parts){
 const en=t([false,true]), copy=(vi,english)=>en?english:vi;
 const instant=getState().mode==='instant',id=inclined?'acceleration':'uniform';
 const suffix=instant?'?measure=instant':'';
 const labels=Object.keys(parts),name=k=>k==='ball'&&!instant?copy('Đặt bi','Place ball'):en?englishNames[labels.indexOf(k)]:kit[k][0];
 const fmt=(n,digits=3)=>n.toFixed(digits).replace('.',en?'.':',');
 const life=new AbortController(),signal=life.signal;
 const $=id=>host.querySelector('#rail-'+id);
 const s={...getState(),graph:instant?'v':'x',viewHome:true,paused:false};
 let view,spec,gap=null,wire='',request=0,frame=0,repeat=0,toast=0,loop=false;
 let elapsed=0,last=0,model,hold,suppress=false,dragFrame=0,dirty=false,previewBlocked=false;
 const other=inclined?'uniform':'acceleration';
 const button=(id,title,content,attr='')=>`<button id="rail-${id}" type="button" title="${title}" aria-label="${title}" ${attr}>${content}</button>`;
 const knob=(key,label,range)=>`<label>${label}<output id="rail-${key}Value"></output><input id="rail-${key}" type="range" ${range} aria-label="${label}"></label>`;
 const result=(key,label)=>`<div>${label}<strong id="rail-${key}">—</strong></div>`;
 const gate=(key,caption)=>`<div class="rail-gate rail-${key}"><b>${key}</b><div>${caption}<strong id="rail-v${key}">—</strong></div><div>${copy('Chắn tia','Blocked')} τ<output id="rail-t${key}">—</output></div></div>`;
 host.classList.add('rail-lab');
 host.innerHTML=`
 <div class="rail-shell">
  <nav class="rail-selector" aria-label="${copy('Chọn phép đo','Choose measurement')}">
    <a href="#lab/${id}" data-rail-mode="average" ${instant?'':'aria-current="page"'}>
      ${icon('M3 5v14M21 5v14M6 12h12m-3-3 3 3-3 3M9 9l-3 3 3 3')}
      ${copy('Tốc độ trung bình','Average speed')}<span>AB / Δt</span>
    </a>
    <a href="#lab/${id}?measure=instant" data-rail-mode="instant" ${instant?'aria-current="page"':''}>
      ${icon('M3 4v12a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4V4M3 11h4m10 0h4M16 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0')}
      ${copy('Tốc độ tức thời','Instantaneous speed')}<span>d / τ</span>
    </a>
  </nav>
  <div id="rail-stage" data-rail-stage>
    <div class="rail-badge"><i></i><span id="rail-phase"></span><b id="rail-progress"></b></div>
    <div class="rail-tools">
      <button type="button" data-practice-view="3d">3D</button>
      <button type="button" data-practice-view="2d">2D</button>
      ${button('home',copy('Vừa bàn','Fit view'),icon('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M8 12h8m-4-4v8'))}
      ${button('full',copy('Toàn màn hình','Full screen'),icon('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'))}
    </div>
    <div id="rail-ports" hidden>
      <button type="button" id="rail-portA">${copy('Ổ A','A')}</button>
      <button type="button" id="rail-portB">${copy('Ổ B','B')}</button>
    </div>
    <div id="rail-mount" hidden></div>
    <div id="rail-toast" role="status" hidden></div>
  </div>
  <div id="rail-desk">
    ${instant?`<div id="rail-measure" hidden>
      <div><strong>${copy('Đo đường kính bi','Measure diameter')}</strong><span id="rail-contact"></span></div>
      <div class="rail-jaws">
        ${button('minus',copy('Khép 0,1 mm','Close 0.1 mm'),'−')}
        <input type="range" min="32" max="52" step=".1" value="52" id="rail-gap" aria-label="${copy('Độ mở thước cặp','Caliper opening')}">
        ${button('plus',copy('Mở 0,1 mm','Open 0.1 mm'),'+')}
        <output id="rail-mm"></output>
      </div>
      <div class="rail-buttons">
        <button type="button" id="rail-back">${copy('Quay lại','Back')}</button>
        <button type="button" id="rail-confirm" class="rail-main" disabled>${copy('Ghi d và đặt bi','Use d and place ball')}</button>
      </div>
    </div>`:''}
    <div id="rail-controls">
     <div class="rail-row">
       <strong id="rail-hint" role="status"></strong>
       <div class="rail-buttons" id="rail-actions">
         <button type="button" id="rail-assemble">${copy('Lắp mẫu','Quick setup')}</button>
         <button type="button" id="rail-clear">${copy('Tháo bộ','Disassemble')}</button>
         <div class="rail-buttons" id="rail-playback" hidden>
           ${button('reset',copy('Đặt lại bi','Return ball'),icon('M4 4v6h6M4 10a8 8 0 1 1 1 7'))}
           ${button('loop',copy('Lặp thí nghiệm','Loop run'),icon('M4 12V9a3 3 0 0 1 3-3h12m-3-3 3 3-3 3m4 3v3a3 3 0 0 1-3 3H5m3-3-3 3 3 3'),'data-practice-loop aria-pressed="false"')}
           <select id="rail-rate" data-practice-speed aria-label="${copy('Tốc độ phát','Playback speed')}">
             ${[.125,.25,.5,1].map(n=>'<option value="'+n+'">'+String(n).replace('.',en?'.':',')+'×</option>').join('')}
           </select>
           <button type="button" id="rail-play" class="rail-main" data-practice-pause></button>
         </div>
       </div>
     </div>
     <div id="rail-parts">${labels.map((k,i)=>`<button type="button" data-part="${k}"><small>${i+1}</small><svg viewBox="0 0 70 42" aria-hidden="true">${kit[k][1]}</svg>${name(k)}</button>`).join('')}</div>
     <div id="rail-work" hidden>
       <div class="rail-knobs">
         ${inclined?knob('angle',copy('Góc máng','Angle'),'min="1" max="15" step="1"'):knob('height',copy('Độ cao lấy đà','Release height'),'min="2" max="6" step=".5"')}
         ${knob('a',copy('Cổng A','Gate A'),'min="10" max="90" step="1"')}
         ${knob('b',copy('Cổng B','Gate B'),'min="10" max="90" step="1"')}
       </div>
       ${instant?`<div id="rail-speeds">
         <button type="button" id="rail-remeasure"></button>
         ${gate('A',copy('Tốc độ tại A','Speed at A'))}
         ${gate('B',copy('Tốc độ tại B','Speed at B'))}
       </div>`:`<div class="rail-meters" id="rail-mean-results">
         ${result('distance',copy('Quãng đường AB','Distance AB'))}
         ${result('dt',copy('Thời gian Δt','Time Δt'))}
         ${result('mean',copy('Tốc độ trung bình','Average speed'))}
       </div>`}
     </div>
     <div class="rail-foot">
       <span id="rail-guide"></span>
       <button type="button" id="rail-chart" data-practice-graph hidden></button>
       <a href="#lab/${other}${suffix}">${inclined?copy('Thẳng đều','Uniform motion'):copy('Biến đổi đều','Accelerated motion')} →</a>
     </div>
    </div>
  </div>
 </div>`;
 if(host.closest('.bench-lab')){
   $('desk').insertAdjacentHTML('beforeend',`<select aria-label="${copy('Độ nét','Quality')}" data-practice-quality>
     <option value="auto">${copy('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option>
   </select>`);
 }
 const record=host.closest('.practice-workspace').querySelector('[data-practice-action="record"]');
 $('actions').append(record);
 $('rate').value=String(labTime.speed);
 const quality=host.querySelector('[data-practice-quality]');
 if(quality){
   try{const saved=localStorage.getItem('quanh-3d-quality-v1');if(['4k','fhd'].includes(saved))quality.value=saved}catch{}
   quality.onchange=()=>{
     try{localStorage.setItem('quanh-3d-quality-v1',quality.value)}catch{}
     view?.setQuality?.(quality.value);
   };
 }
 const buttons=[...host.querySelectorAll('[data-part]')];
 const displays=Object.fromEntries((instant?['vA','vB','tA','tB']:['mean','dt']).map(k=>[k,$(k)]));
 const next=()=>labels.find(k=>!s.built[k]);
 const moving=()=>s.phase==='running';
 function tell(text){
   clearTimeout(toast);$('toast').textContent=text;$('toast').hidden=!text;
   if(text)toast=setTimeout(()=>{$('toast').hidden=true},2900);
 }
 function error(k){
   if(k==='rail'&&!s.built.stand)return copy('Dựng giá đỡ trước.','Build the stand first.');
   if(['a','b','ball'].includes(k)&&!s.built.rail)return copy('Gắn máng trước.','Fit the rail first.');
   if(k[0]==='w'&&(!s.built.timer||!s.built[k[1]]))return copy('Lắp đồng hồ và cổng trước.','Fit the timer and gate first.');
   return '';
 }
 function choose(k){wire=k;sync();view?.invalidate()}
 function port(i){
   if(!wire)return;
   if(parts[wire]!==i)return tell(copy('Nhầm ổ. Cắm dây vào ổ cùng chữ.','Wrong socket. Match the letters.'));
   const part=wire;wire='';dispatch({type:'place',part,socket:i});
 }
 function setGap(n){
   gap=Math.max(D*1000,Math.min(52,Math.round(n*10)/10));
   const contact=gap===D*1000;
   $('gap').value=String(gap);$('mm').textContent=fmt(gap,1)+' mm';
   $('confirm').disabled=!contact;
   $('contact').textContent=contact?copy('Hai mỏ vừa chạm bi.','Both jaws touch the ball.'):copy('Kéo mỏ động hoặc thanh trượt sang trái đến khi chạm bi.','Drag the moving jaw or slider left until it touches the ball.');
   $('measure').classList.toggle('contact',contact);
   view?.caliper(gap);
 }
 function measure(){
   if(moving())return;
   wire='';cancelRepeat();setGap(52);sync();$('gap').focus({preventScroll:true});
 }
 function back(){gap=null;view?.caliper(null);sync()}
 function mount(k){
   if(moving()||gap!==null)return;
   if(s.built[k]){
     if(!dispatch({type:'remove',part:k}))tell(copy('Tháo các bộ phận gắn trên dụng cụ này trước.','Detach the parts mounted on this tool first.'));
     else choose('');
     return;
   }
   if(error(k))return tell(error(k));
   if(k==='ball'&&instant)return measure();
   if(k.startsWith('w'))return choose(wire===k?'':k);
   wire='';dispatch({type:'place',part:k});
 }
 function showResults(){
   const time=elapsed-model.join,active=!next()&&time>=model.A.start;
   const show=(key,text)=>{const field=displays[key];if(field.textContent!==text)field.textContent=text};
   if(!instant){
     show('dt',active?fmt(Math.min(time-model.A.start,model.dt))+' s':'—');
     show('mean',active&&time>=model.B.start?fmt(model.mean)+' m/s':'—');
     return;
   }
   for(const k of ['A','B']){
     const gate=model[k],ready=active&&time>=gate.end;
     const tau=gate.end-gate.start;
     show('t'+k,ready?fmt(1000*tau)+' ms':'—');
     show('v'+k,ready?fmt(s.diameter/(1000*tau))+' m/s':'—');
   }
 }
 function sync(){
   const k=next(),complete=!k,busy=moving(),checking=gap!==null,invalid=s.b-s.a<6;
   $('ports').hidden=!wire||checking;
   $('controls').hidden=checking;if(instant)$('measure').hidden=!checking;
   host.classList.toggle('rail-measuring',checking);
   $('parts').hidden=complete;$('work').hidden=!complete;
   $('assemble').hidden=complete;$('clear').disabled=busy||!Object.keys(s.built).length;
   $('playback').hidden=!complete;record.hidden=!complete;
   const results=instant?$('speeds'):$('mean-results');
   if(complete&&$('clear').parentElement!==results)results.prepend($('clear'));
   else if(!complete&&$('clear').parentElement!==$('actions'))$('assemble').after($('clear'));
   $('chart').hidden=!complete;if(instant)$('remeasure').disabled=busy;
   $('chart').textContent=s.graph==='v'?copy('Xem x(t)','Show x(t)'):copy('Xem v(t)','Show v(t)');
   $('play').disabled=!complete||invalid;
   $('play').textContent=busy?(s.paused?copy('▶ Tiếp','▶ Resume'):copy('Ⅱ Dừng','Ⅱ Pause')):s.phase==='done'?copy('↻ Thả lại','↻ Repeat'):copy('▶ Thả bi','▶ Release');
   $('phase').textContent=checking?copy('Thước cặp','Caliper'):!complete?copy('Lắp dụng cụ','Assembly'):busy?(s.paused?copy('Tạm dừng','Paused'):copy('Đang đo','Running')):invalid?copy('Kiểm tra','Check'):s.phase==='done'?copy('Đã đo','Measured'):copy('Sẵn sàng','Ready');
   $('progress').textContent=checking?'0.1 mm'.replace('.',en?'.':','):complete?s.angle+'°':Object.keys(s.built).length+'/8';
   $('hint').classList.toggle('warn',complete&&invalid);
   $('hint').textContent=!complete?(wire?copy('Chọn ổ ','Select socket ')+wire[1].toUpperCase()+copy(' trên đồng hồ.',' on the timer.'):k==='ball'&&!instant?copy('Chọn Đặt bi để đưa bi vào chốt đầu máng.','Select Place ball to load the release.'):t(steps[labels.indexOf(k)])):
    invalid?copy('Đặt B sau A ít nhất 6 cm.','Place B at least 6 cm after A.'):
    !instant?(busy?(s.paused?copy('Bấm Tiếp để tiếp tục đo.','Resume to finish.'):copy('Đồng hồ bắt đầu ở A và dừng ở B.','Timing starts at A and stops at B.')):
     s.phase==='done'?copy('Lấy quãng đường AB chia cho thời gian Δt.','Divide distance AB by the time Δt.'):
     copy('Thả bi để đo thời gian đi từ A đến B.','Release to time travel from A to B.')):
    busy?(s.paused?copy('Bấm Tiếp để tiếp tục đo.','Resume to finish.'):copy('Theo dõi thời gian bi chắn từng tia.','Watch each interruption.')):
    s.phase==='done'?(inclined?copy('Bi qua B nhanh hơn nên chắn tia ngắn hơn.','At B the ball moves faster and blocks the beam for less time.'):copy('Bi qua A và B với cùng tốc độ.','The ball has the same speed at A and B.')):
    copy('Thả bi để đo tốc độ tại A và B.','Release to measure both speeds.');
   $('guide').textContent=complete&&!instant?copy('Kéo cổng A hoặc B để thay đổi quãng đường đo.','Move either gate to change the distance.'):complete?copy('v = d/τ tại giữa khoảng chắn tia. Kéo cổng dọc máng để đo lại.','v = d/τ at mid-interruption. Drag a gate to repeat.'):copy('Chạm từng món hoặc kéo từ khay lên bàn.','Tap a tool or drag it from the tray.');
   if(instant)$('remeasure').textContent='d = '+(s.diameter?fmt(s.diameter,1):'—')+' mm · '+copy('Đo lại','Measure again');
   for(const [i,el] of buttons.entries()){
     const k1=labels[i],on=!!s.built[k1];
     el.className=on?'fitted':k1===(wire||k)?'current':'';
     el.firstChild.textContent=on?'✓':i+1;el.setAttribute('aria-pressed',String(on));
   }
   for(const key of [inclined?'angle':'height','a','b']){
     $(key).value=String(s[key]);$(key).disabled=busy;
     $(key+'Value').textContent=key==='angle'?s[key]+'°':fmt(s[key],key==='height'?1:0)+' cm';
   }
   if(!instant)$('distance').textContent=invalid?'—':fmt((s.b-s.a)/100,2)+' m';
   showResults();
 }
 function cancelRepeat(){labTime.clearTimeout(repeat);repeat=0}
 function tick(now){
   if(!moving()||s.paused)return;
   elapsed=Math.min(model.stop,elapsed+Math.max(0,now-last)/1000);last=now;
   if(elapsed>=model.stop){
     if(getState().phase==='running'){
       if(!dispatch({type:'finish'})){s.phase='idle';sync()}
     }else{
       // Repeat is a preview. Keep the measured trial and its event log intact.
       s.phase='done';record.disabled=previewBlocked;sync();view?.set(model,elapsed);
     }
     if(loop&&s.phase==='done')repeat=labTime.setTimeout(()=>{
       if(!loop||s.phase!=='done')return;
       previewBlocked=record.disabled;record.disabled=true;
       s.phase='running';elapsed=0;sync();start();
     },700*labTime.speed);
     return;
   }
   showResults();view?.set(model,elapsed);
   frame=labTime.requestAnimationFrame(tick);
 }
 function start(){
   last=labTime.performance.now();labTime.cancelAnimationFrame(frame);
   frame=labTime.requestAnimationFrame(tick);
 }
 function run(){
   if(next()||s.b-s.a<6||gap!==null)return;
   if(!moving()){dispatch({type:'release'});return}
   s.paused=!s.paused;
   if(s.paused)labTime.cancelAnimationFrame(frame);else start();
   sync();view?.set(model,elapsed);
 }
 function paint(state){
   cancelRepeat();labTime.cancelAnimationFrame(frame);
   const redraw=!model||state.phase==='idle'||state.angle!==s.angle;
   Object.assign(s,state,{paused:false});
   model=experiment(s.angle,s.height/100,s.a/100,s.b/100);
   elapsed=state.phase==='done'?model.stop:0;
   tell('');sync();view?.set(model,elapsed,redraw);
   if(moving())start();
 }
 function limits(key,value){
   if(key==='height')return Math.min(6,Math.max(2,Math.round(value*2)/2));
   if(key==='angle')return Math.min(15,Math.max(1,Math.round(value)));
   const other=key==='a'?s.b:s.a;
   let n=Math.max(10,Math.min(90,Math.round(value)));
   if(Math.abs(n-other)<5){
     const sign=Math.sign(n-other)||Math.sign(s[key]-other);
     n=other+5*sign;
     if(n<10||n>90)n=other-5*sign;
   }
   return n;
 }
 // A moving clamp is rendered at most once per animation frame. Only
 // release commits a change, keeping localStorage off the drag path.
 function preview(key,value){
   if(moving())return;
   const n=limits(key,value);
   if(n===s[key]){$(key).value=String(n);return}
   cancelRepeat();s[key]=n;s.phase='idle';dirty=key;
   if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
     dragFrame=0;if(!dirty)return;
     elapsed=0;model=experiment(s.angle,s.height/100,s.a/100,s.b/100);
     sync();record.disabled=true;view?.set(model,0,true);
   });
 }
 function commit(){
   if(!dirty)return;
   const key=dirty;dirty=false;
   cancelAnimationFrame(dragFrame);dragFrame=0;
   if(!dispatch({type:'adjust',key,value:s[key]}))paint(getState());
 }
 for(const key of ['a','b',inclined?'angle':'height']){
   const el=$(key);
   el.oninput=e=>{
     preview(key,+el.value);
     if(!el.matches(':active'))commit();
   };
   el.onchange=el.onblur=el.onpointerup=commit;
 }
 $('assemble').onclick=()=>{
   wire='';
   if(dispatch({type:'assemble'})&&instant)measure();
 };
 $('clear').onclick=()=>{wire='';dispatch({type:'clear'});view?.home()};
 $('rate').onchange=()=>labTime.setSpeed(+$('rate').value);
 $('reset').onclick=()=>dispatch({type:'reset'});
 $('play').onclick=run;
 $('loop').onclick=()=>{
   loop=!loop;$('loop').setAttribute('aria-pressed',String(loop));
   if(!loop)cancelRepeat();
   else if(!moving()&&s.phase==='done')run();
 };
 if(instant){
   $('back').onclick=back;
   $('gap').oninput=()=>setGap(+$('gap').value);
   $('minus').onclick=()=>setGap(gap-.1);$('plus').onclick=()=>setGap(gap+.1);
   $('confirm').onclick=()=>{
     if(gap!==D*1000)return;
     const measured=gap;back();
     if(dispatch({type:'caliper',gap:measured}))$('play').focus({preventScroll:true});
   };
   $('remeasure').onclick=measure;
 }
 $('home').onclick=()=>view?.home();
 if (!host.closest('.bench-lab')) $('full').onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen();
     else await host.requestFullscreen();
   }catch{tell(copy('Trình duyệt chưa hỗ trợ toàn màn hình.','Full screen unavailable.'))}
 };
 $('chart').onclick=()=>{s.graph=s.graph==='x'?'v':'x';sync();view?.set(model,elapsed)};
 $('portA').onclick=()=>port(1);$('portB').onclick=()=>port(2);
 function relative(e){
   const r=view.canvas.getBoundingClientRect();
   return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 function begin(e,id,part){
   if(!view||!id||hold||e.button!==0)return;
   if(gap!==null&&id!=='slide'||moving()&&!['reset','ball','plot'].includes(id))return;
   const p=relative(e),key=id==='slope'?(inclined?'angle':'height'):id;
   e.stopImmediatePropagation();
   e.currentTarget.setPointerCapture(e.pointerId);
   hold={id,key,part,p,start:view.getPos(p.x,p.y),initial:id==='slide'?gap:s[key],moved:false,pointer:e.pointerId};
 }
 for(const button of buttons){
   const k=button.dataset.part;
   button.onpointerdown=e=>begin(e,k,true);
   button.onclick=()=>{if(!suppress)mount(k)};
 }
 function pointer(e){
   const p=relative(e),id=view.hit(p.x,p.y);
   if(id?.startsWith('kit-'))begin(e,id.slice(4),'bench');
   else begin(e,id,false);
 }
 function move(e){
   if(!hold||hold.pointer!==e.pointerId)return;
   const q=relative(e),{id,key,p,part,start,initial}=hold;
   if(!hold.moved&&distance(q,p)<5)return;
   hold.moved=true;
   if(part||id[0]==='w'){
     if(s.built[id]||error(id))return;
     if(id[0]==='w'){if(wire!==id)choose(id)}
     else{
       view.bind(id,$('mount'));$('mount').textContent=name(id);$('mount').hidden=false;
       view.invalidate();
     }
   }else if(['slide','slope','a','b'].includes(id)){
     const end=view.getPos(q.x,q.y);
     if(!end||!start)return;
     if(id==='slide')setGap(initial+end.mm-start.mm);
     else if(key==='height')preview(key,initial+(p.y-q.y)/25);
     else if(key==='angle')preview(key,initial+end.angle-start.angle);
     else preview(key,initial+end.cm-start.cm);
   }
 }
 function finish(e){
   if(!hold||hold.pointer!==e.pointerId)return;
   const {id,part,moved}=hold;hold=null;$('mount').hidden=true;
   if(e.type==='pointercancel'){
     if(dirty){dirty=false;paint(getState());record.disabled=getState().phase!=='done'}
     return;
   }
   const p=relative(e);
   if(moved){
     suppress=true;setTimeout(()=>suppress=false,0);
     if(!part&&id[0]!=='w'){commit();return}
     if(error(id))return tell(error(id));
     if(s.built[id])return;
     if(id[0]==='w'){
       const socket=['portA','portB'].findIndex(k=>{
         const r=$(k).getBoundingClientRect();
         return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
       });
       const d=['wa','wb'].map(k=>distance(p,view.project(view.targets[k])));
       if(socket>=0)port(socket+1);
       else if(Math.min(...d)<Math.max(60,view.canvas.clientHeight*.09))port(d[0]<d[1]?1:2);
     }else if(distance(p,view.project(view.targets[id]))<Math.max(75,view.canvas.clientWidth*.14))mount(id);
     else tell(copy('Thả gần nhãn xanh hoặc chạm vào món trong khay.','Drop near the green label or tap the part in the tray.'));
   }else if(part==='bench')mount(id);
   else if(!part){
     if(id==='ball')run();
     else if(id==='reset'&&wire){
       const d=['wa','wb'].map(k=>distance(p,view.project(view.targets[k])));
       port(d[0]<d[1]?1:2);
     }else if(id==='reset')dispatch({type:'reset'});
     else if(id==='plot'&&!next())$('chart').click();
     else if(id[0]==='w')mount(id);
     else if(id==='a'||id==='b')tell(name(id)+' · '+s[id]+' cm');
   }
 }
 window.addEventListener('pointermove',move,{capture:true,signal});
 for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,finish,{capture:true,signal});
 async function open(mode){
   const attempt=++request;
   let create=diagram,failed=false;
   if(mode==='3d'){
     try{create=(await spec.load())[spec.exportName]}
     catch{failed=true}
   }
   if(signal.aborted||attempt!==request)return;
   hold=null;view?.destroy();view=null;s.viewHome=true;
   try{view=create($('stage'),s,en)}
   catch(error){
     if(mode!=='3d')throw error;
     console.warn('Rail WebGL unavailable',error);
     $('stage').querySelector('canvas')?.remove();
     failed=true;view=diagram($('stage'),s,en);
   }
   if(failed){mode='2d';tell(copy('Đã chuyển sang 2D. Chọn 3D để thử lại.','Using 2D. Choose 3D to retry.'))}
   host.dataset.practiceShown=mode;
   for(const b of host.querySelectorAll('[data-practice-view]'))b.setAttribute('aria-pressed',String(b.dataset.practiceView===mode));
   $('home').hidden=mode==='2d' && !host.closest('.bench-lab');
   if(quality && quality.value!=='auto')view.setQuality?.(quality.value);
   view.bind('wa',$('portA'),.43);view.bind('wb',$('portB'),.43);
   view.canvas.addEventListener('pointerdown',pointer,{capture:true});
   if(mode==='3d')view.canvas.addEventListener('webglcontextlost',()=>{if(!signal.aborted)open('2d')},{once:true});
   view.set(model,elapsed,true);view.caliper(gap);
   if(attempt===1&&window.scrollY<1&&!document.fullscreenElement){
     const box=host.getBoundingClientRect();
     const reveal=Math.min(box.top-6,box.bottom-window.innerHeight+6);
     if(reveal>0)window.scrollBy({top:Math.ceil(reveal),behavior:'instant'});
   }
 }
 for(const b of host.querySelectorAll('[data-practice-view]'))b.onclick=()=>{if(b.dataset.practiceView!==host.dataset.practiceShown)open(b.dataset.practiceView)};
 return {
   paint,
   attachRail(modelSpec){spec=modelSpec;open('3d');return null},
   recorded(){tell(copy('Đã ghi số đo vào sổ tay.','Reading saved in notebook.'))},
   destroy(){
     life.abort();request++;clearTimeout(toast);
     cancelRepeat();labTime.cancelAnimationFrame(frame);cancelAnimationFrame(dragFrame);view?.destroy();
   }
 };
}
