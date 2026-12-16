import {bindCanvasViews} from './bench-views.js?v=148';
import {rc,model,indicator,forwardV,dischargePath,pathError,portAllowed,wiring,cycled,parts,labels,built,leads,terminals,settings,circuit,modes,message} from './capacitor-model.js?v=159';

function text(el,value){
  if(el.textContent!==value)el.textContent=value;
}

export function mount(host,{getState,dispatch,t,labTime:clock}){
  const en=t([false,true]), tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector), field=key=>q('[data-tw-'+key+']');
  const meters=[
    ['voltage',tr('Điện áp Uc','Voltage Uc'),'V'],['current',tr('Dòng điện I','Current I'),'mA'],
    ['charge',tr('Điện tích Q','Charge Q'),'mC'],['energy',tr('Năng lượng W','Energy W'),'mJ']
  ];
  const captions={anode:'LED+',cathode:'LED−',common:'K',input:'R₁',output:'R₂',positive:'C+',ground:'C−'};
  const cordNames={red:tr('Đỏ · D','Red · D'),black:tr('Đen · C−','Black · C−'),orange:tr('Dây cam','Orange'),blue:tr('Dây xanh','Blue'),probe:tr('Que tím','Probe')};
  const ranges=Object.entries(settings).map(([key,c])=>[key,t(c.label),c.min,c.max,c.step,c.unit]);
  const dataRange=([key,name,lo,hi,by])=>`
    <div class="tw-range">
      <label for="tw-${key}"><span>${name}</span><b data-tw-${key}-value></b></label>
      <input id="tw-${key}" data-tw-${key} type="range" min="${lo}" max="${hi}" step="${by}">
    </div>`;
  host.classList.add('travel-lab','rc-lab');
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
          'Kéo nền để xoay, kéo dây vào cọc. Phím cách để lắp hoặc tạm dừng. N nạp, P phóng, M mở.',
          'Drag to orbit, drag leads onto sockets. Space to fit or pause. N to charge, P to discharge, M to open.')}"></canvas>
        <button type="button" data-tw-pin hidden><b></b><span></span></button>
        <div data-tw-loading role="status">${tr('Đang dựng mạch RC…','Preparing the RC circuit…')}</div>
      </div>
      <button type="button" data-tw-next disabled></button>
      <div class="rc-actions" hidden>
        <button type="button" class="rc-indicator" data-tw-led aria-pressed="false">
          <i aria-hidden="true"></i><span data-tw-direction></span>
          <span class="rc-led-view" data-tw-lens></span>
        </button>
        <div class="rc-modes">
          ${Object.entries(modes).map(([key,name])=>`<button type="button" data-rc-mode="${key}">${t(name)}</button>`).join('')}
          <button type="button" data-tw-focus aria-pressed="false"></button>
        </div>
        <div class="rc-time">
          <button type="button" data-tw-play></button>
          <input type="range" data-tw-seek min="0" max="40" step=".01" aria-label="${tr('Thời gian từ khi gạt','Time since switching')}">
          <select data-tw-rate aria-label="${tr('Tốc độ mô phỏng','Playback speed')}">
            ${[.125,.25,.5,1].map(v=>`<option value="${v}">${String(v).replace('.',en?'.':',')}×</option>`).join('')}
          </select>
          <div data-tw-save></div>
        </div>
        <div class="rc-marks">
          ${[0,1,2,3,5,10].map(v=>`<button type="button" data-rc-at="${v}">${v?v===1?'τ':v+'τ':'0 s'}</button>`).join('')}
          <label><input type="checkbox" data-tw-loop> ${tr('Lặp','Loop')}</label>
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
      <div class="rc-wiring" hidden>
        <strong>${tr('Nối dây và đặt que đo','Wiring and voltage probe')}</strong>
        <div class="rc-leads">
          ${Object.entries(leads).map(([key,l])=>`${key==='red'?'<strong class="rc-led-title">'+tr('Nối đèn vào nhánh phóng','Wire the discharge LED')+'</strong>':''}<button type="button" data-rc-lead="${key}" title="${t(l.label)}"><i></i>${cordNames[key]}<b></b></button>`).join('')}
        </div>
        <div class="rc-ports" hidden>
          ${Object.entries(terminals).map(([key,l])=>`<button type="button" data-rc-port="${key}" aria-label="${captions[key]} · ${t(l)}">${captions[key]}</button>`).join('')}
          <button type="button" data-tw-detach>${tr('Rút dây','Unplug')}</button>
        </div>
        <p data-tw-guide></p>
      </div>
      <div class="tw-controls">
        ${ranges.map(dataRange).join('')}
        <div class="tw-modes">
          <button type="button" data-tw-u>Uc (V)</button>
          <button type="button" data-tw-i>I (mA)</button>
        </div>
        <div class="tw-reset">
          <button type="button" data-tw-reset>${tr('Làm lại','Restart')}</button>
          <button type="button" data-tw-clear>${tr('Tháo bộ','Disassemble')}</button>
        </div>
      </div>
      <div class="tw-method">
        <b data-tw-formula></b>
        <p data-tw-explain></p>
        <p class="rc-help">${tr('Dây đỏ D → LED+, dây đen C− → LED−. Chọn Nạp đến 3τ rồi Phóng. Đèn dùng điện từ tụ. Khi đèn tắt, tụ có thể vẫn còn điện. Để so sánh, chọn Mở rồi chuyển dây đỏ D sang C− để chỉ xả qua R.','Red D → LED+, black C− → LED−. Charge to 3τ, then discharge. The capacitor powers the LED and can retain charge when it goes dark. For comparison, select Open and move red D to C− to discharge through R alone.')}</p>
        <small>${tr('Chọn mốc để dừng đúng thời điểm. Chấm vàng chỉ chiều dòng điện quy ước. Khi bật Lặp, máy tự đổi pha sau 5τ.','Select a time mark to pause there. Yellow dots show conventional current. Loop changes the switch position after 5τ.')}</small>
      </div>
    </section>
  </div>`;
  const canvas=q('[data-practice-canvas]'),quality=q('[data-practice-quality]');
  const pin=field('pin'),steps=host.querySelectorAll('[data-tw-part]');
  const each=(selector,fn)=>host.querySelectorAll(selector).forEach(fn);
  const loop=field('loop'),slider=field('seek');
  let view,shown,selected=null,amps=false,frame=0,started=0,turns=0,firstEnd=20;
  const led=field('led');
  function ledStatus(s,level,uc,ledA){
    const path=dischargePath(s.links);
    if(path==='incomplete')return tr('LED chưa nối đủ','LED not wired');
    if(path==='reversed')return tr('LED ngược cực','LED reversed');
    if(path==='bridged')return tr('Trùng chân LED','Shared LED pin');
    if(path==='resistor')return tr('Chỉ xả qua R','R only');
    if(level>0)return (level<.25?tr('LED mờ','LED dim'):tr('LED sáng','LED on'))+' · '+fmt(ledA*1000,3)+' mA';
    if(s.switchMode==='discharge'&&uc<=forwardV)return tr('LED tắt · Uc ≤ 1,9 V','LED off · Uc ≤ 1.9 V');
    return tr('LED tắt','LED off');
  }
  function focus(close,macro=false){
    led.setAttribute('aria-pressed',String(macro));
    text(field('lens'),macro?tr('Toàn cảnh','Full view'):tr('Soi LED','Zoom LED'));
    field('focus').setAttribute('aria-pressed',String(close));
    text(field('focus'),close?tr('Toàn cảnh','Full view'):tr('Soi mạch','Close-up'));
  }
  function note(msg,warn=false){
    text(field('note'),msg);field('note').classList.toggle('tw-warning',warn);
  }
  function nextLead(){
    if(!shown||built(shown)!==4||shown.switchMode!=='off')return;
    const {orange,blue,probe,red,black}=wiring(shown.links);
    if(!orange)return 'orange';
    if(!blue)return 'blue';
    if(!probe)return 'probe';
    if(red==='ground')return;
    if(red!=='anode')return 'red';
    if(black!=='cathode')return 'black';
  }
  function hint(){
    if(!shown||built(shown)!==4||shown.switchMode!=='off')return;
    if(!selected)return nextLead();
    const {orange,blue}=shown.links;
    if(selected==='red')return 'anode';
    if(selected==='black')return 'cathode';
    if(selected==='probe')return 'positive';
    return (selected==='blue'?orange!=='positive':blue==='common')?'positive':'common';
  }
  function accepts(lead,terminal){
    const possible=rc.apply(shown,{type:'connect',lead,terminal}).state;
    if(!possible)return false;
    if(lead==='red')return terminal==='anode'||terminal==='ground';
    if(lead==='black')return terminal==='cathode';
    const c=circuit(possible.links);
    return lead==='probe'?c.probeValid:c.status!=='short'&&['positive','common'].includes(terminal);
  }
  function read(s){
    const {time,tau,uc,current,ledA}=model(s),valid=circuit(s.links).probeValid;
    const charge=s.capacitanceUf*.001*uc;
    text(field('time'),'t = '+fmt(time,3)+' s');
    text(field('voltage'),valid?(uc>0&&uc<.001?'< '+fmt(.001,3):fmt(uc,3)):'—');
    const {direction,level}=indicator(ledA);
    if(led.dataset.signal!==direction)led.dataset.signal=direction;
    text(field('direction'),ledStatus(s,level,uc,ledA));
    led.style.setProperty('--light',level.toFixed(3));
    const ma=1000*current;
    text(field('current'),(ma>.0005?'+':'')+fmt(Math.abs(ma)<.0005?0:ma,3));
    text(field('charge'),valid?fmt(charge,3):'—');
    text(field('energy'),valid?fmt(.5*charge*uc,3):'—');
    if(document.activeElement!==slider||frame)slider.value=s.quarters;
    slider.setAttribute('aria-valuetext',fmt(time,3)+' s');
    text(field('formula'),'τ = RC = '+fmt(tau,2)+' s');
    view?.paint(s,amps);
  }
  function render(s){
    const step=built(s),ready=step===4,open=s.switchMode==='off',w=circuit(s.links);
    if(shown?.kit!==s.kit||!shown){
      field('setup').open=!ready;
      text(field('count'),step+' / 4');
      steps.forEach((b,i)=>{
        b.disabled=i<step||!view;
        b.setAttribute('aria-current',i===step?'step':'false');
        text(b.firstElementChild,i<step?'✓':String(i+1));
      });
      q('.rc-actions').hidden=q('.tw-meters').hidden=q('.rc-wiring').hidden=!ready;
      field('time').hidden=!ready;
      field('next').hidden=ready;pin.hidden=true;
      if(!ready){
        const name=t(labels[step]);
        text(field('next'),tr('Lắp ','Fit ')+name+'   ·   '+(step+1)+'/4');
        text(pin.firstElementChild,String(step+1));text(pin.lastElementChild,name);
      }
    }
    shown=s;
    const links=wiring(s.links),path=dischargePath(links),issue=pathError(links);
    loop.disabled=!!issue;
    if(issue)loop.checked=false;
    if(!ready||!open)selected=null;
    field('next').disabled=!view;
    field('i').disabled=field('u').disabled=!ready;field('reset').disabled=!ready;field('clear').disabled=!step;
    field('rate').value=String(clock.speed);
    each('[data-rc-lead]',b=>{
      const key=b.dataset.rcLead,terminal=links[key];
      b.disabled=!open;b.setAttribute('aria-pressed',String(selected===key));
      text(b.lastElementChild,terminal?'→ '+captions[terminal]:'—');
    });
    q('.rc-ports').hidden=!selected;
    each('[data-rc-port]',b=>{
      b.hidden=b.disabled=!!selected&&!portAllowed(selected,b.dataset.rcPort);
      b.setAttribute('aria-pressed',String(hint()===b.dataset.rcPort));
    });
    field('detach').disabled=!selected||!links[selected];
    each('[data-rc-mode]',b=>b.setAttribute('aria-pressed',String(b.dataset.rcMode===s.switchMode)));
    each('[data-rc-at]',b=>{b.disabled=open;b.setAttribute('aria-pressed',String(!open&&!frame&&+b.dataset.rcAt*4===s.quarters))});
    slider.disabled=open;slider.value=s.quarters;
    field('play').disabled=open;
    text(field('play'),frame?tr('Tạm dừng','Pause'):s.quarters===40?tr('Xem lại','Replay'):tr('Chạy','Play'));
    for(const [key,,,,,unit] of ranges){
      field(key).value=s[key];field(key).disabled=!ready||!open;
      text(field(key+'-value'),String(s[key]).replace('.',en?'.':',')+' '+unit);
    }
    field('u').setAttribute('aria-pressed',String(!amps));
    field('i').setAttribute('aria-pressed',String(amps));
    const stateName=!ready?tr('Lắp dụng cụ','Assembly'):open?(w.status==='ready'?t(modes.off):tr('Nối mạch','Wiring')):t(modes[s.switchMode]);
    text(field('status'),stateName);
    let guide=tr('Chọn dây, sau đó chọn cọc. Dây đen COM đã nối sẵn với C−.','Select a lead, then a socket. COM is already connected to C−.');
    if(!open)guide=tr('Gạt sang Mở để đổi dây hoặc chỉnh thông số.','Open the switch to rewire or adjust settings.');
    else if(selected==='red')guide=tr('D → LED+ để thử đèn, hoặc D → C− để chỉ xả qua R.','D → LED+ for the lamp or D → C− for R alone.');
    else if(selected)guide=t(leads[selected].label)+' → '+captions[hint()]+'.';
    else if(w.status==='ready'&&issue)guide=t(issue);
    else if(path==='resistor')guide=tr('Muốn thử đèn, chuyển dây đỏ vào LED+ và dây đen vào LED−.','To test the LED, move red to LED+ and black to LED−.');
    text(field('guide'),guide);
    if(!ready)note(tr('Kéo dụng cụ vào vòng vàng hoặc bấm nhãn để lắp.','Drag the part to the gold ring or tap its label.'));
    else if(w.status==='short')note(t(message.short),true);
    else if(w.status!=='ready')note(tr('Nối dây cam từ R₁ đến K, dây xanh từ R₂ đến C+.','Wire orange from R₁ to K and blue from R₂ to C+.'));
    else if(!w.probeValid)note(tr('Cắm que tím vào C+ để đo điện áp.','Place the purple probe at C+ to measure voltage.'),true);
    else if(issue)note(t(issue),true);
    else if(open&&path==='led')note(tr('Nạp đến 3τ rồi chọn Phóng. Bấm Soi LED để theo dõi đèn mờ dần.','Charge to 3τ, then discharge. Use Zoom LED to watch it fade.'));
    else if(open)note(tr('Mạch đã nối đủ. Chọn Nạp để bắt đầu hoặc Phóng để xả tụ.','Ready. Select Charge to start or Discharge to drain the capacitor.'));
    else if(s.switchMode==='discharge'&&s.startV===0&&!s.saved)note(tr('Tụ chưa tích điện nên dòng phóng bằng 0. Chọn Nạp trước.','The capacitor is uncharged. Charge first to see a discharge current.'));
    else if(s.switchMode==='discharge'&&path==='led'&&s.startV<=forwardV&&!s.saved)
      note(tr('Điện áp tụ chưa vượt 1,9 V. Tăng điện áp nguồn và nạp lâu hơn rồi thử lại.','Uc is at or below 1.9 V. Raise the supply and charge longer, then retry.'),true);
    else if(frame)note(tr('Bấm Tạm dừng để giữ số đo hoặc chọn mốc τ bên dưới.','Pause to hold a reading or select a time mark.'));
    else if(s.quarters===4&&!s.saved&&s.sampled){
      const value=s.switchMode==='charge'?
        tr('Sau 1τ, điện áp đã thay đổi 63,2% khoảng chênh ban đầu với nguồn.','At 1τ the voltage has covered 63.2% of the initial gap to the supply.'):
        path==='led'?tr('Sau 1τ, độ lớn dòng qua LED còn 36,8% ban đầu. Điện áp tụ giảm về 1,9 V.','At 1τ LED current is 36.8% of its initial value. Capacitor voltage approaches 1.9 V.'):
        tr('Sau 1τ, điện áp còn 36,8% giá trị lúc bắt đầu phóng.','After 1τ the voltage is 36.8% of the starting voltage.');
      note(value+' '+tr('Bấm Ghi số đo để lưu.','Record to save.'));
    }
    else if(path==='led'&&s.switchMode==='discharge'&&s.quarters>=20&&!s.saved)
      note(tr('Đèn có thể tắt khi tụ còn điện. Chọn Mở, chuyển dây đỏ D vào C− rồi Phóng để xả tiếp qua R.','The LED can go dark with charge remaining. Select Open, move red D to C−, then discharge through R.'));
    else if(!s.sampled)note(tr('Chọn thời điểm để giữ một số đo.','Choose a time to hold a reading.'));
    else if(s.saved)note(tr('Đã lưu vào sổ. Chọn thời điểm khác để so sánh.','Saved. Select another time to compare.'));
    else note(tr('Chọn Ghi số đo để lưu vào sổ tay.','Record this reading in the notebook.'));
    const decay=path!=='led'?'Uc = U₀ exp(−t/τ)':s.startV<=forwardV?
      tr('LED chưa dẫn, Uc = U₀','LED below threshold, Uc = U₀'):
      'Uc = Vf + (U₀ − Vf) exp(−t/τ) · Vf ≈ '+fmt(forwardV,1)+' V';
    text(field('explain'),open?tr('Khi mở mạch, tụ giữ điện áp và I = 0.','With the switch open, voltage holds and I = 0.'):
      (s.switchMode==='charge'?'Uc = U + (U₀ − U) exp(−t/τ)':decay)+' · U₀ = '+fmt(s.startV,3)+' V');
    read(s);view?.highlight();
  }
  function cancel(){
    if(frame)clock.cancelAnimationFrame(frame);
    frame=0;
  }
  function paint(state){cancel();turns=0;firstEnd=20;render(state)}
  function send(action){
    const result=rc.apply(getState(),action);
    if(!result.state){note(t(result.message),true);return false}
    if(dispatch(action))return true;
    paint(getState());return false;
  }
  function at(quarters){
    cancel();
    send({type:'time',turns,firstEnd,quarters:Math.min(40,Math.max(0,quarters))});
  }
  function pause(){if(frame)at(shown.quarters)}
  function play(){
    if(frame){pause();return}
    let s=getState();
    if(s.switchMode==='off')return;
    let initial=s.quarters===40?0:s.quarters;
    // Keep one event per measurement, never an event per rendered frame.
    if(!send({type:'resume',quarters:initial}))return;
    s=getState();started=clock.performance.now();
    const tau=model(s).tau;
    function tick(){
      const now=clock.performance.now();
      let q=initial+(now-started)*.004/tau;
      if(loop.checked&&q>=20){
        if(!turns)firstEnd=Math.max(20,shown.quarters);
        q-=turns?20:firstEnd;
        turns+=1+Math.floor(q/20);q%=20;
        s=cycled(getState(),turns,firstEnd);
        initial=q;started=now;render(s);
      }
      if(q>=40){at(40);return}
      shown={...s,quarters:q};
      read(shown);
      frame=clock.requestAnimationFrame(tick);
    }
    frame=clock.requestAnimationFrame(tick);render(s);
  }
  function flip(mode){
    if(shown.switchMode===mode){if(mode!=='off'&&!frame)play();return}
    pause();
    if(send({type:'switch',mode})&&mode!=='off')play();
  }
  function select(key){
    if(shown.switchMode!=='off'){note(t(message.protected),true);return}
    selected=key===selected?null:key;
    render(shown);
  }
  function wire(lead,terminal){
    selected=null;
    if(!send({type:'connect',lead,terminal})){
      const msg=field('note').textContent;render(shown);note(msg,true);
    }
  }
  function part(key){send({type:'fit',part:key})}
  function advance(){if(built(shown)<4)part(parts[built(shown)])}
  function wrong(key){
    note(leads[key]?tr('Thả đầu dây vào cọc kim loại hoặc chọn dây rồi chọn cọc.','Drop on a socket or select a lead and a terminal.'):
      tr('Hãy thả dụng cụ vào vòng vàng.','Drop the instrument inside the gold ring.'),true);
  }
  function plot(value=!amps){amps=value;render(shown)}
  function setting(key,value){
    if(!send({type:'setting',key,value})){
      field(key).value=getState()[key];read(getState());
      text(field(key+'-value'),String(getState()[key]).replace('.',en?'.':',')+' '+settings[key].unit);
    }
  }
  function preview(value){
    if(shown.switchMode!=='off')return;
    const result=rc.apply(getState(),{type:'setting',key:'supplyV',value});
    const state=result.state||getState();
    field('supplyV').value=state.supplyV;
    text(field('supplyV-value'),fmt(state.supplyV,1)+' V');
    read(state);
  }
  for(const [key,,,,,unit] of ranges){
    on(field(key),'input',e=>{
      const value=+e.target.value;
      const result=rc.apply(getState(),{type:'setting',key,value});
      if(result.state){
        text(field(key+'-value'),String(value).replace('.',en?'.':',')+' '+unit);
        read(result.state);
      }else note(t(result.message),true);
    });
    on(field(key),'change',e=>setting(key,+e.target.value));
  }
  each('[data-rc-lead]',b=>on(b,'click',()=>select(b.dataset.rcLead)));
  each('[data-rc-port]',b=>on(b,'click',()=>wire(selected,b.dataset.rcPort)));
  each('[data-rc-mode]',b=>on(b,'click',()=>flip(b.dataset.rcMode)));
  each('[data-rc-at]',b=>on(b,'click',()=>at(+b.dataset.rcAt*4)));
  on(field('detach'),'click',()=>wire(selected,null));
  on(field('play'),'click',play);
  on(loop,'change',()=>{if(frame){pause();play()}});
  on(field('rate'),'change',e=>clock.setSpeed(+e.target.value));
  on(field('focus'),'click',()=>view?.zoomBoard());
  on(led,'click',()=>view?.zoomLed());
  on(field('u'),'click',()=>plot(false));
  on(field('i'),'click',()=>plot(true));
  on(slider,'pointerdown',pause);
  on(slider,'input',e=>{cancel();read({...shown,quarters:+e.target.value})});
  on(slider,'change',e=>at(+e.target.value));
  on(field('clear'),'click',()=>{selected=null;loop.checked=false;send({type:'clear'})});
  on(field('reset'),'click',()=>{loop.checked=false;send({type:'reset'})});
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  on(quality,'change',()=>view?.resize());
  on(document,'visibilitychange',()=>{if(document.hidden)pause()});
  on(window,'pagehide',pause);
  function mark(points){
    const point=points[parts[built(shown)]];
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

  steps.forEach(b=>on(b,'click',()=>part(b.dataset.twPart)));
  on(canvas,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!view)return;
    const key=e.key.toLowerCase();
    if(![' ','enter','n','p','m'].includes(key))return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat)return;
    if(built(shown)<4)advance();
    else if(key===' '||key==='enter')play();
    else flip({n:'charge',p:'discharge',m:'off'}[key]);
  });
  const handlers={focus,quality:()=>quality.value,mark,part,preview,flip,wire,select,selected:()=>selected,
    plot,accepts,hint,wrong,supply:value=>setting('supplyV',value)};
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./capacitor-three.js?v=164');
      return canvas=>build({canvas,en,handlers});
    },
    activate(nextView){
      view=nextView;
      field('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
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
    destroy(){cancel();life.abort();view=null}
  };
}
