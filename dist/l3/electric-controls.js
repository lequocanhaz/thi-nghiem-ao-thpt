import {connectElectricScreen,charge,atPoint,pairForce} from './electric-screen.js?v=138';

const sources=['sourceA','sourceB'];
const presets=['dipole','like','single','negative'];
const modes=['field','positive','negative','pair'];
const signs=['aSign','bSign'];
const strength=['aNC','bNC'];

export function mount(host,{getState,dispatch,t}){
  const tr=(vi,en)=>t([vi,en]), lang=tr('vi-VN','en-US');
  const life=new AbortController(),opts={signal:life.signal};
  const number=new Intl.NumberFormat(lang,{maximumFractionDigits:1});
  const fmt=n=>number.format(Math.abs(n)<.05?0:n), whole=n=>fmt(Math.round(n));
  const q=sel=>host.querySelector(sel);
  const list=sel=>[...host.querySelectorAll(sel)];
  const options={grid:true,lines:true,arrows:false,voltage:true,point:true,components:false,test:0,pair:false};
  const presetLabels=[tr('Trái dấu','Opposite'),tr('Cùng dấu','Like charges'),tr('Một dương','Positive'),tr('Một âm','Negative')];
  const presetSymbols=['+−','++','+','−'];
  const layers=[
    ['lines',tr('Đường sức','Field lines')],['arrows',tr('Hướng E','E directions')],
    ['voltage',tr('Điện thế','Potential')],['components',tr('Cộng vectơ','Vector sum')],['point',tr('Điểm P','Point P')],['grid',tr('Lưới','Grid')]
  ];
  const label=piece=>piece==='probe'?'P':piece.slice(-1);
  const selectCharge=piece=>`<div class="et-source" data-source="${piece}">
    <label><b>${label(piece)}</b><select data-field-sign="${piece}" aria-label="${tr('Dấu điện tích','Charge sign')} ${label(piece)}">
    <option value="1">${tr('+ Dương','+ Positive')}</option><option value="-1">${tr('− Âm','− Negative')}</option></select></label>
    <select data-field-strength="${piece}" aria-label="${tr('Độ lớn điện tích','Magnitude')} ${label(piece)}">
      ${[1,2,3,4,5].map(n=>`<option value="${n}">${n} nC</option>`).join('')}
    </select>
    <button type="button" data-toggle-charge="${piece}"></button></div>`;
  host.classList.add('electric-lab');
  host.innerHTML=`<div class="et-layout">
    <div class="et-main">
      <div class="electric-plane-wrap"><canvas data-electric-screen tabindex="0" aria-label="${tr('Bản đồ điện trường. Chọn A, B hoặc P rồi dùng phím mũi tên.','Electric field. Select A, B or P then use the arrow keys.')}"></canvas></div>
      <div class="et-layers">${layers.map(([key,text])=>`<label><input type="checkbox" data-et-layer="${key}" ${options[key]?'checked':''}>${text}</label>`).join('')}</div>
      <div class="et-keys">
        <span data-et-volts hidden>${tr('Điện thế','Potential')} <i>−</i><em></em><i>+</i></span>
        <span data-et-sum hidden><i>A</i> + <i>B</i> = <i>${tr('Tổng','Net')}</i></span>
        <span>${tr('1 ô = 1 cm','1 square = 1 cm')}</span>
        <span data-et-scale></span>
      </div>
    </div>
    <div class="et-panel">
      <section class="et-meter">
        <div><strong data-et-point></strong><span data-et-pos></span></div>
        <div class="et-value"><span><b data-electric-e></b> N/C</span><span data-et-v></span></div>
        <div class="et-xy"><span data-et-ex></span><span data-et-ey></span></div>
        <p data-et-force hidden></p>
      </section>
      <p class="et-tip" data-et-tip></p>
      <div class="et-presets" role="group" aria-label="${tr('Bố trí điện tích','Charge configurations')}">
        ${presets.map((key,i)=>`<button type="button" data-electric-preset="${key}"><span aria-hidden="true">${[...presetSymbols[i]].map(sym=>`<i class="${sym==='+'?'et-red':'et-blue'}">${sym}</i>`).join('')}</span>${presetLabels[i]}</button>`).join('')}
      </div>
      <div class="et-charges">${sources.map(selectCharge).join('')}</div>
      <label class="et-vector">${tr('Vectơ trên TV','TV vector')}
        <select data-et-mode>${[tr('Điện trường tại P','Field at P'),tr('Lực lên q₀ = +1 nC','Force on q₀ = +1 nC'),tr('Lực lên q₀ = −1 nC','Force on q₀ = −1 nC'),tr('Lực Coulomb giữa A và B','Coulomb force on A and B')].map((text,i)=>`<option value="${modes[i]}">${text}</option>`).join('')}</select>
      </label>
      <details class="et-precise"><summary>${tr('Chỉnh tọa độ chính xác','Set exact coordinates')}</summary>
        <div>${['sourceA','sourceB','probe'].map(k=>`<label>${label(k)}
          <input data-et-x="${k}" aria-label="x ${label(k)} (cm)" type="number" min="-18" max="18" step="0.1">
          <input data-et-y="${k}" aria-label="y ${label(k)} (cm)" type="number" min="-10" max="10" step="0.1">
          <button type="button" data-et-put="${k}">${tr('Đặt','Set')}</button></label>`).join('')}
          <small>${tr('Nhập x, y theo cm. Dùng A, B, P để chọn điểm, phím mũi tên để di chuyển 1 mm, giữ Shift để đi 1 cm.','Enter x, y in cm. Select A, B or P. Arrow keys move 1 mm, Shift moves 1 cm.')}</small>
        </div>
      </details>
    </div>
  </div>`;
  const layout=q('.et-layout'),diagram=q('.electric-plane-wrap'),canvas=q('[data-electric-screen]');
  const tip=q('[data-et-tip]'),mode=q('[data-et-mode]'),component=q('[data-et-layer=components]');

  const pointLayer=q('[data-et-layer=point]');
  const displays=new Map(list('[data-et-point],[data-et-pos],[data-electric-e],[data-et-v],[data-et-ex],[data-et-ey],[data-et-force],[data-et-scale]').map(n=>[Object.keys(n.dataset)[0],n]));
  function set(id,text){
    const node=displays.get(id);
    if(node.textContent!==text)node.textContent=text;
  }
  let selected='probe', active=null, flat=null, isSpatial=true;
  function updateMode(s){
    const pair=Boolean(s.sourceA&&s.sourceB);
    mode.querySelector('[value=pair]').disabled=!pair;
    if(!pair&&mode.value==='pair')mode.value='field';
    options.pair=mode.value==='pair';
    options.test=mode.value==='negative'?-1:mode.value==='positive'?1:0;
    pointLayer.disabled=options.pair;
    component.disabled=!pair||options.pair||!options.point;
    options.components=component.checked&&!component.disabled;
    q('[data-et-sum]').hidden=!options.components;
    q('[data-et-volts]').hidden=!options.voltage;
    set('etScale',!options.pair&&!options.point?tr('Đang ẩn điểm P','Point P is hidden'):options.pair?tr('Hai lực trực đối','Equal and opposite forces'):
      options.components?tr('Các vectơ cùng tỉ lệ','Vectors share one scale'):
      options.test?tr('Mũi tên tím chỉ hướng lực','Purple arrow shows force direction'):
      tr('Mũi tên xanh lá chỉ hướng E','Green arrow shows field direction'));
  }
  function preview(s,temporary=false){
    const p=s.probe,f=atPoint(s),pair=pairForce(s);
    set('etPoint',temporary?tr('Xem nhanh','Preview'):tr('Điện trường tại P','Field at P'));
    set('etPos',p?'('+fmt(100*p.xM)+'; '+fmt(100*p.yM)+') cm':'');
    set('electricE',f?whole(f.E):'—');
    set('etV',f?'V = '+fmt(f.V)+' V':'');
    set('etEx','Eₓ = '+(f?whole(f.ex):'—'));
    set('etEy','Eᵧ = '+(f?whole(f.ey):'—')+' N/C');
    displays.get('etForce').hidden=!(options.pair||options.test);
    set('etForce',options.pair&&pair?'F = '+whole(Math.abs(pair.nN))+' nN  ·  '+(pair.nN<0?tr('Hút nhau','Attraction'):tr('Đẩy nhau','Repulsion')):
      options.test&&f?'F = '+whole(f.E)+' nN  ·  '+(f.E<1e-6?tr('Lực bằng 0','Zero force'):options.test===1?tr('Cùng hướng E','Along E'):tr('Ngược hướng E','Opposite E')):'');
    const text=!s.sourceA&&!s.sourceB?tr('Chọn một mẫu điện tích để bắt đầu.','Choose a charge configuration to begin.'):
      !options.pair&&!options.point?tr('Đang ẩn điểm P. Số liệu bên trên vẫn ứng với vị trí đã chọn.','P is hidden. Values still refer to the selected point.'):
      options.pair&&!f?tr('P ở quá gần điện tích để ghi E. Chọn điện trường tại P để đổi vị trí.','P is too close to record E. Select Field at P to change its position.'):
      !f?tr('Điểm P quá gần điện tích. Chạm cách điện tích ít nhất 1,2 cm.','Too close to a charge. Tap at least 1.2 cm away.'):
      options.pair?tr('Kéo A hoặc B để thay đổi khoảng cách. Sổ tay ghi điện trường tại P.','Drag A or B to vary separation. The notebook records the field at P.'):
      temporary?tr('Chạm để giữ vị trí P. Sổ tay chỉ ghi điểm đã chọn.','Tap to pin P. Only pinned points can be recorded.'):
      f.E<1e-6?tr('Hai điện trường triệt tiêu tại P. Đổi dấu B để so sánh.','Fields cancel at P. Reverse B to compare.'):
      tr('Kéo A hoặc B để đổi hình đường sức. Chạm vào màn hình để chọn điểm P.','Drag a charge to reshape the field. Tap anywhere to select P.');
    if(tip.textContent!==text)tip.textContent=text;
    tip.classList.toggle('et-warn',!f);
  }
  function crowded(){
    tip.textContent=tr('Giữ A và B cách nhau ít nhất 2 cm.','Keep A and B at least 2 cm apart.');
    tip.classList.add('et-warn');
  }
  const select=piece=>{selected=piece};
  function paint(s){
    updateMode(s);
    preview(s);
    for(const [i,k] of sources.entries()){
      const row=q('[data-source='+k+']'),toggle=q('[data-toggle-charge='+k+']');
      row.dataset.sign=s[signs[i]];
      toggle.textContent=s[k]?tr('Bỏ','Hide'):tr('Thêm','Add');
      toggle.setAttribute('aria-label',toggle.textContent+' '+label(k));
      q('[data-field-sign='+k+']').value=String(s[signs[i]]);
      q('[data-field-strength='+k+']').value=String(s[strength[i]]??2);
    }
    for(const k of [...sources,'probe'])for(const axis of ['x','y']){
      const input=q('[data-et-'+axis+'='+k+']');
      input.disabled=!s[k];
      input.value=s[k]?String(Math.round(s[k][axis+'M']*1000)/10):'';
      q('[data-et-put='+k+']').disabled=!s[k];
    }
    for(const el of list('[data-electric-preset]')){
      const a=charge(s,'sourceA'),b=charge(s,'sourceB');
      const type=!a?'':!b?(a>0?'single':'negative'):a*b<0?'dipole':'like';
      el.setAttribute('aria-pressed',String(el.dataset.electricPreset===type));
    }
    if(!isSpatial)flat?.paint(s);
  }
  function place(piece,point){
    if(!dispatch({type:'place-piece',piece,point})){
      paint(getState());
      if(Math.abs(point.xM)>.18||Math.abs(point.yM)>.10||![point.xM,point.yM].every(Number.isFinite)){
        tip.textContent=tr('Giới hạn x từ −18 đến 18 cm, y từ −10 đến 10 cm.','Use x within ±18 cm and y within ±10 cm.');
      }else crowded();
    }
  }
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {electricPreset,toggleCharge,etPut}=b.dataset;
    if(electricPreset){
      select('probe');
      dispatch({type:'preset',value:electricPreset});
    }else if(toggleCharge){
      const s=getState();
      if(s[toggleCharge])dispatch({type:'return-piece',piece:toggleCharge});
      else{
        const xM=toggleCharge==='sourceA'?-.05:.05;
        const taken=[s.sourceA,s.sourceB,s.probe].filter(Boolean);
        const yM=[0,.04,-.04,.08].find(y=>taken.every(p=>Math.hypot(xM-p.xM,y-p.yM)>=.02));
        place(toggleCharge,{xM,yM});
      }
    }else if(etPut){
      const read=axis=>Math.round(q('[data-et-'+axis+'='+etPut+']').valueAsNumber*10)/1000;
      place(etPut,{xM:read('x'),yM:read('y')});
    }
  },opts);
  host.addEventListener('change',e=>{
    const input=e.target;
    const {fieldSign,fieldStrength,etLayer}=input.dataset;
    if(fieldSign)dispatch({type:'set-polarity',piece:fieldSign,sign:+input.value});
    if(fieldStrength)dispatch({type:'set-strength',piece:fieldStrength,value:+input.value});
    if(etLayer||input===mode){
      if(etLayer)options[etLayer]=input.checked;
      if(input===mode&&mode.value!=='pair')options.point=pointLayer.checked=true;
      updateMode(getState());
      active?.();
    }
  },opts);
  host.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName!=='CANVAS'||e.target.dataset.inspect==='true'||e.target.dataset.orbit==='true')return;
    const hotkey={a:'sourceA',b:'sourceB',p:'probe'}[e.key.toLowerCase()];
    const s=getState();
    if(hotkey&&s[hotkey]){
      e.stopPropagation();e.preventDefault();select(hotkey);
      tip.textContent=tr('Đang chọn ','Selected ')+label(hotkey)+tr('. Dùng phím mũi tên để di chuyển.','. Use the arrow keys to move.');
      return;
    }
    const d={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!d||!s[selected])return;
    e.stopPropagation();e.preventDefault();
    const coord=(x,i)=>(Math.round(x*1000)+d[i]*(e.shiftKey?10:1))/1000;
    place(selected,{xM:coord(s[selected].xM,0),yM:coord(s[selected].yM,1)});
  },{...opts,capture:true});

  const api={
    options,select,paint,preview,crowded,
    bindScreen(fn){active=fn;return ()=>{if(active===fn)active=null}},
    connectView(shell,stage){
      layout.before(shell);
      shell.append(layout);
      diagram.before(stage);
      shell.append(shell.querySelector('.practice-auxiliary'));
    },
    dockedPlot(){return true},
    setSpatialMode(spatial){
      isSpatial=spatial;
      if(spatial){flat?.dispose();flat=null}
      else if(!flat&&diagram.isConnected&&!diagram.hidden)mountPlan();
    },
    destroy(){life.abort();resize.disconnect();flat?.dispose()}
  };
  let pointer=null;
  const pos=e=>{
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
  };
  canvas.addEventListener('pointerdown',e=>{
    if(!flat||pointer!==null||e.button!==0)return;
    if(flat.down(...pos(e))===false)return;
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    canvas.focus({preventScroll:true});
  },opts);
  canvas.addEventListener('pointermove',e=>{
    if(pointer===e.pointerId)flat?.move(...pos(e));
    else if(pointer===null&&e.pointerType==='mouse')flat?.hover(...pos(e));
  },opts);
  canvas.addEventListener('pointerup',e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    flat?.up(...pos(e));
  },opts);
  canvas.addEventListener('pointerleave',()=>flat?.hover(null),opts);
  canvas.addEventListener('lostpointercapture',e=>{
    if(pointer===e.pointerId){pointer=null;flat?.cancel()}
  },opts);
  const resize=new ResizeObserver(()=>{if(!isSpatial)flat?.paint(getState())});
  resize.observe(diagram);
  function mountPlan(){
    pointer=null;
    flat=connectElectricScreen({getState,dispatch,t,apparatus:api},{canvas,aspect:()=>canvas.clientWidth<620?1.1:1.8,update(){}});
  }
  return api;
}
