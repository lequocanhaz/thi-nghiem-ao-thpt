import {motionChoice} from './assembly-choice.js?v=169';
import {bindCanvasViews} from './bench-views.js?v=148';

export function mount(host,{getState,dispatch,t,normalize,observe}){
  const en=t([false,true]),tr=(vi,english)=>en?english:vi;
  const fmt=(value,digits=0)=>value.toFixed(digits).replace('.',en?'.':',');
  const life=new AbortController();
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal});
  const q=selector=>host.querySelector(selector),ui=key=>q('[data-cm-'+key+']');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  const views={desk:tr('Toàn bàn','Bench'),front:tr('Chính diện','Front'),meter:tr('Đồng hồ','Meter')};
  const masses=[.2,.5,1,2];
  let selected=1;
  const metrics={
    leftNm:tr('Moment trái','Left torque'),rightNm:tr('Moment phải','Right torque'),
    netNm:tr('Tổng moment ΣM','Net torque ΣM'),angle:tr('Góc nghiêng θ','Tilt angle θ')
  };
  const side=hook=>hook<0?tr('Trái','Left'):tr('Phải','Right');
  const position=hook=>side(hook)+' · '+Math.abs(hook)*30+' cm';
  const massLabel=m=>fmt(m,Number.isInteger(m)?0:1)+' kg';
  function row(sign){
    return `<div class="bb-row" data-side="${sign}" role="group" aria-label="${side(sign)}">
      <b>${side(sign)}</b>
      ${[1,2,3,4].map(n=>`<button type="button" data-beam-hook="${sign*n}">${n*30}<small></small></button>`).join('')}
    </div>`;
  }
  host.classList.add('collision-lab','vc-lab','bb-lab');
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
        <canvas data-practice-canvas aria-label="${tr('Cân đòn 3D. Chạm móc để treo quả cân hoặc dùng các nút trong phần thiết lập.','3D balance. Tap a hook to add a weight or use the setup buttons.')}"></canvas>
        <div role="status" data-cm-loading>${tr('Đang dựng cân đòn…','Loading the balance…')}</div>
      </div>
      <div class="cm-play">
        <fieldset data-cm-save disabled></fieldset>
        <button type="button" data-cm-undo disabled>${tr('Gỡ quả cuối','Remove last')}</button>
        <button type="button" data-cm-clear disabled>${tr('Gỡ hết','Remove all')}</button>
        <span data-cm-motion></span>
      </div>
      <p data-cm-note role="status"></p>
      <div data-cm-results>
        <div class="vc-measures">${Object.entries(metrics).map(([key,label])=>`<div><span>${label}</span><strong data-beam-readout="${key}"></strong></div>`).join('')}</div>
        <small>${tr('M = ±mgd, với d = r cos θ là khoảng cách ngang từ trục đến dây treo. Bên trái lấy dấu +, bên phải lấy dấu −.','M = ±mgd, where d = r cos θ is the horizontal distance from the pivot to the hanging string. Left is positive, right negative.')}</small>
      </div>
    </section>
    <section class="cm-settings">
      <h2></h2>
      <fieldset data-cm-settings disabled>
        <div class="cm-summary"><b>${tr('Chọn quả cân','Select a weight')}</b><strong data-beam-count></strong></div>
        <div class="bb-masses" role="group" aria-label="${tr('Khối lượng','Mass')}">
          ${masses.map((m,i)=>`<button type="button" data-beam-mass="${i}">${massLabel(m)}</button>`).join('')}
        </div>
        <div class="vc-field">
          <label><span>${tr('Tùy chỉnh','Custom mass')}</span>
            <input data-beam-custom type="number" inputmode="decimal" min="0.2" max="3" step="0.1" value="2" required><span>kg</span>
          </label>
        </div>
        <b>${tr('Vị trí móc cách trục (cm)','Hook distance from pivot (cm)')}</b>
        ${row(-1)+row(1)}
        <small>${tr('Chạm lại để treo thêm, tối đa 3 quả mỗi móc. Kéo quả cân để đổi móc hoặc chạm để gỡ.','Tap again to stack up to 3 weights per hook. Drag a weight to move it, or tap to remove it.')}</small>
        <div class="bb-loads" data-beam-loads role="group" aria-label="${tr('Gỡ từng quả cân','Remove an individual weight')}"></div>
        <small class="bb-tip">${tr('Treo 1 kg bên trái ở 30 cm và 0,5 kg bên phải ở 60 cm. Vì sao thanh cân bằng?','Hang 1 kg at 30 cm on the left and 0.5 kg at 60 cm on the right. Why is the beam balanced?')}</small>
      </fieldset>
    </section>
  </div>`;
  const canvas=q('canvas'),quality=q('[data-practice-quality]'),note=ui('note'),save=ui('save');
  const tabs=[...host.querySelectorAll('[data-cm-view]')];
  const choices=[...host.querySelectorAll('[data-beam-mass]')];
  const hooks=[...host.querySelectorAll('[data-beam-hook]')];
  const custom=q('[data-beam-custom]'),loads=q('[data-beam-loads]');
  const readings=Object.keys(metrics).map(key=>[key,q('[data-beam-readout="'+key+'"]')]);
  const reduced=motionChoice(ui('motion'),en,life.signal,'quanh-balance-beam-motion-v1');
  let state=normalize(getState()),view=null,recent=null,inMotion=false;

  function hint(text,error=false){
    write(note,text);
    note.classList.toggle('cm-error',error);
  }
  function warn(){
    hint(tr('Thả quả cân vào một trong tám móc trên thanh.','Drop a weight on one of the eight hooks.'),true);
  }
  function status(){
    const p=observe(state);
    // The runner owns the button's disabled state for limits and saved sessions.
    // The fieldset gates user input while the physical beam is moving.
    save.disabled=!view||!p.loaded||inMotion;
    host.dataset.cmPhase=inMotion?'moving':!p.loaded?'empty':p.balanced?'balanced':'tilted';
    for(const [key,node] of readings){
      const angle=key==='angle';
      const value=angle?p.angleRad*180/Math.PI:p[key];
      const sign=value>1e-9?'+':value< -1e-9?'−':'';
      write(node,inMotion?'…':sign+fmt(Math.abs(value),angle?1:3)+(angle?'°':' N·m'));
    }
    if(inMotion)return hint(tr('Đang chuyển động. Có thể treo thêm quả cân. Chờ thanh dừng để ghi số đo.','Still moving. Add more weights or wait for the beam to stop to record a reading.'));
    if(!p.loaded)return hint(tr('Chọn quả cân rồi chạm vào móc trên thanh hoặc kéo quả cân từ khay lên móc.','Choose a weight and tap a hook, or drag a weight from the tray onto a hook.'));
    if(p.balanced)return hint(tr('Thanh cân bằng, tổng moment bằng 0. Ghi số đo rồi thử đổi vị trí một quả cân.','The beam is balanced. Net torque is zero. Record the reading, then move one weight.'));
    hint(p.netNm>0
      ?tr('Đầu trái tựa vào chốt. Treo thêm quả cân bên phải hoặc đưa quả cân bên phải ra xa trục để cân bằng.','The left side is on the stop. Add weight on the right or move a right-hand weight farther from the pivot.')
      :tr('Đầu phải tựa vào chốt. Treo thêm quả cân bên trái hoặc đưa quả cân bên trái ra xa trục để cân bằng.','The right side is on the stop. Add weight on the left or move a left-hand weight farther from the pivot.'));
  }
  function moving(active){
    inMotion=active;
    status();
  }
  function draw(){
    view?.show(state,observe(state),{masses:[...masses],selected,action:recent});
  }
  function choose(index){
    if(!Number.isInteger(index)||index<0||index>=masses.length)return false;
    selected=index;
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)));
    write(choices[3],massLabel(masses[3]));
    choices[3].setAttribute('aria-label',tr('Tùy chỉnh','Custom')+' · '+massLabel(masses[3]));
    status();
    draw();
    return true;
  }
  const occupancy=hook=>state.loads.filter(w=>w.hook===hook).length;
  function paint(raw){
    state=normalize(raw);
    const count=state.loads.length;
    write(q('[data-beam-count]'),count+' / 12');
    ui('undo').disabled=ui('clear').disabled=!view||!count;
    ui('settings').disabled=!view;
    for(const button of hooks){
      const hook=Number(button.dataset.beamHook),n=occupancy(hook);
      button.dataset.beamOccupancy=String(n);
      write(button.lastElementChild,n+'/3');
      button.setAttribute('aria-label',position(hook)+' · '+n+'/3');
    }
    loads.hidden=!count;
    loads.innerHTML=state.loads.map(({hook,massKg},i)=>{
      const label=String.fromCharCode(65+i)+' · '+position(hook)+' · '+massLabel(massKg);
      return `<button type="button" data-beam-remove="${i}" data-side="${Math.sign(hook)}" aria-label="${tr('Gỡ','Remove')} ${i+1} · ${label}">${label} <b aria-hidden="true">×</b></button>`;
    }).join('');
    status();
    draw();
  }
  function action(change){
    if(!view)return false;
    if(change.type==='add'&&state.loads.length>=12){
      hint(tr('Đã treo đủ 12 quả. Gỡ bớt trước khi treo thêm.','All 12 weights are in use. Remove one before adding another.'),true);
      return false;
    }
    if(change.type==='move'&&state.loads[change.load]?.hook===change.hook)return false;
    if((change.type==='add'||change.type==='move')&&occupancy(change.hook)>=3){
      hint(tr('Móc này đã đủ 3 quả. Chọn móc khác hoặc gỡ bớt quả cân.','This hook already holds 3 weights. Try another hook or remove a weight.'),true);
      return false;
    }
    recent=change;
    try{return dispatch(change)}
    finally{recent=null}
  }
  choices.forEach((button,index)=>on(button,'click',()=>choose(index)));
  on(custom,'change',()=>{
    if(!custom.validity.valid||!Number.isFinite(custom.valueAsNumber)){
      custom.value=String(masses[3]);
      hint(tr('Chọn từ 0,2 đến 3 kg, bước 0,1 kg.','Choose 0.2 to 3 kg in steps of 0.1 kg.'),true);
      return;
    }
    masses[3]=custom.valueAsNumber;
    choose(3);
  });
  for(const b of hooks)on(b,'click',()=>action({type:'add',hook:Number(b.dataset.beamHook),massKg:masses[selected]}));
  on(loads,'click',event=>{
    const button=event.target.closest('[data-beam-remove]');
    if(!button)return;
    const load=Number(button.dataset.beamRemove);
    if(action({type:'remove',load})){
      const target=loads.children[load]||loads.lastElementChild||choices[selected];
      target.focus({preventScroll:true});
    }
  });
  on(ui('undo'),'click',()=>action({type:'remove',load:state.loads.length-1}));
  on(ui('clear'),'click',()=>action({type:'clear'}));
  for(const b of tabs)on(b,'click',()=>view?.fit(b.dataset.cmView,true));
  on(q('[data-practice-fit]'),'click',()=>view?.fit());
  function record(){
    if(!save.disabled)save.querySelector('button')?.click();
  }
  on(save,'click',event=>{
    if(save.disabled)event.stopPropagation();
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
  const handlers={reduced,moving,choose,action,warn,record,
    quality:()=>quality.value,
    camera:name=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmView===name)))
  };
  bindCanvasViews(host,life,{
    async load(){
      const {build}=await import('./balance-beam-three.js?v=180');
      return canvas=>build({canvas,handlers,en});
    },
    activate(nextView){
      view=nextView;
      ui('loading').hidden=true;
      const record=host.closest('#interactiveLabBody')?.querySelector('[data-practice-action=record]');
      if(record)save.append(record);
      paint(getState());
    },
    failed(error){
      write(ui('loading'),tr('Không mở được cân đòn 3D. Hãy bật WebGL 2 rồi tải lại.','Enable WebGL 2 and reload to use the balance.'));
      console.error(error);
    }
  });
  choose(selected);
  return {paint,recorded(){
    hint(tr('Đã ghi vào sổ. Thử đổi móc hoặc khối lượng để so sánh.','Recorded. Change the hook or mass to compare readings.'));
  },destroy(){
    life.abort();
    view=null;
  }};
}
