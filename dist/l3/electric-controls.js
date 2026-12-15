import {connectElectricScreen,charge,atPoint,pairForce} from './electric-screen.js?v=139';
import {SOURCE_KEYS,sourceKeys} from './electric-map.js?v=139';

// Empty spots for a quick tap. The fallback search also handles custom arrangements.
const slots=[[-5,0],[5,0],[-5,5],[5,5],[-5,-5],[5,-5],[0,6],[0,-6],[-9,3],[9,3],[-9,-3],[9,-3]];
function openSpot(s){
  const occupied=sourceKeys(s).map(k=>s[k]);
  if(s.probe)occupied.push(s.probe);
  const points=[...slots];
  for(let i=-8;i<=8;i+=2)for(let j=-8;j<=8;j+=2)points.push([i,j]);
  let best, clearance=0;
  for(const [x,y] of points){
    const free=Math.min(...occupied.map(p=>Math.hypot(x-p.xM*100,y-p.yM*100)));
    if(free>clearance){
      best={xM:x/100,yM:y/100};clearance=free;
      if(free>=4.25)break;
    }
  }
  return best;
}
const presets=['dipole','like','single','negative'];
const modes=['field','positive','negative','pair'];

export function mount(host,{getState,dispatch,t}){
  const tr=(vi,en)=>t([vi,en]), lang=tr('vi-VN','en-US');
  const life=new AbortController(),opts={signal:life.signal};
  const number=new Intl.NumberFormat(lang,{maximumFractionDigits:1});
  const fmt=n=>number.format(Math.abs(n)<.05?0:n), whole=n=>fmt(Math.round(n));
  const q=sel=>host.querySelector(sel);
  const list=sel=>[...host.querySelectorAll(sel)];
  const options={focused:null,density:1,grid:true,lines:true,arrows:false,voltage:true,point:true,components:false,test:0,pair:false};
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
      <div class="et-tools">
        <div class="et-add" role="group" aria-label="${tr('Thêm điện tích','Add a charge')}">
          <button type="button" data-add-charge="positive"><i aria-hidden="true">+</i>${tr('Thêm dương','Add positive')}</button>
          <button type="button" data-add-charge="negative"><i aria-hidden="true">−</i>${tr('Thêm âm','Add negative')}</button>
        </div>
        <button type="button" data-et-room aria-pressed="false" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10"/></svg>
          <span>${tr('Phòng 3D','3D room')}</span>
        </button>
      </div>
      <div class="electric-plane-wrap"><canvas data-electric-screen tabindex="0" aria-label="${tr('Bản đồ điện trường. Chọn A–L hoặc P rồi dùng phím mũi tên.','Electric field. Select A–L or P then use the arrow keys.')}"></canvas></div>
      <div class="et-layers">${layers.map(([key,text])=>`<label><input type="checkbox" data-et-layer="${key}" ${options[key]?'checked':''}>${text}</label>`).join('')}</div>
      <div class="et-keys">
        <span data-et-volts hidden>${tr('Điện thế','Potential')} <i>−</i><em></em><i>+</i></span>
        <span data-et-sum hidden><i>A</i> + <i>B</i> = <i>${tr('Tổng','Net')}</i></span>
        <span>${tr('1 ô = 1 cm','1 square = 1 cm')}</span>
        <span data-et-scale></span>
        <label class="et-density">${tr('Mật độ đường sức','Line density')}<select data-et-density>
          <option value="0.65">${tr('Thưa','Sparse')}</option><option value="1" selected>${tr('Vừa','Medium')}</option><option value="1.4">${tr('Dày','Dense')}</option>
        </select></label>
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
      <section class="et-editor">
        <div class="et-header"><strong>${tr('Điện tích','Charges')} <span data-et-count></span></strong>
          <button type="button" data-et-clear>${tr('Xóa hết','Clear all')}</button>
        </div>
        <div class="et-badges" role="group" aria-label="${tr('Chọn điện tích để chỉnh','Select a charge to edit')}"></div>
        <div class="et-charges"></div>
      </section>
      <div class="et-presets" role="group" aria-label="${tr('Bố trí điện tích','Charge configurations')}">
        ${presets.map((key,i)=>`<button type="button" data-electric-preset="${key}"><span aria-hidden="true">${[...presetSymbols[i]].map(sym=>`<i class="${sym==='+'?'et-red':'et-blue'}">${sym}</i>`).join('')}</span>${presetLabels[i]}</button>`).join('')}
      </div>
      <label class="et-vector">${tr('Vectơ trên TV','TV vector')}
        <select data-et-mode>${[tr('Điện trường tại P','Field at P'),tr('Lực lên q₀ = +1 nC','Force on q₀ = +1 nC'),tr('Lực lên q₀ = −1 nC','Force on q₀ = −1 nC'),tr('Lực Coulomb giữa A và B','Coulomb force on A and B')].map((text,i)=>`<option value="${modes[i]}">${text}</option>`).join('')}</select>
      </label>
      <details class="et-precise"><summary>${tr('Chỉnh tọa độ chính xác','Set exact coordinates')}</summary>
        <div>${[...SOURCE_KEYS,'probe'].map(k=>`<label>${label(k)}
          <input data-et-x="${k}" aria-label="x ${label(k)} (cm)" type="number" min="-18" max="18" step="0.1">
          <input data-et-y="${k}" aria-label="y ${label(k)} (cm)" type="number" min="-10" max="10" step="0.1">
          <button type="button" data-et-put="${k}">${tr('Đặt','Set')}</button></label>`).join('')}
          <small>${tr('Nhập x, y theo cm. Dùng A–L hoặc P để chọn điểm, phím mũi tên để di chuyển 1 mm, giữ Shift để đi 1 cm.','Enter x, y in cm. Select A–L or P. Arrow keys move 1 mm, Shift moves 1 cm.')}</small>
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
  let selected='probe', editing='sourceA',active=null,flat=null,isSpatial=true;
  let project=null,changeRoom=null,showNew=null;
  const room=q('[data-et-room]'),density=q('[data-et-density]');
  const panel=q('.et-charges'),palette=q('.et-badges'),count=q('[data-et-count]');
  function roomChanged(wide){
    room.setAttribute('aria-pressed',String(wide));
    room.querySelector('span').textContent=wide?tr('Cận TV','Close-up'):tr('Phòng 3D','3D room');
  }
  function edit(s,piece){
    if(!piece||!s[piece]){
      panel.replaceChildren();
      return;
    }
    if(panel.firstElementChild?.dataset.source!==piece)panel.innerHTML=selectCharge(piece);
    const value=charge(s,piece),toggle=panel.querySelector('button');
    panel.firstElementChild.dataset.sign=Math.sign(value);
    toggle.textContent=tr('Xóa','Remove');
    toggle.setAttribute('aria-label',toggle.textContent+' '+label(piece));
    panel.querySelector('[data-field-sign]').value=String(Math.sign(value));
    panel.querySelector('[data-field-strength]').value=String(Math.abs(value));
  }
  function updateMode(s){
    const sources=sourceKeys(s);
    const pair=sources.length===2&&Boolean(s.sourceA&&s.sourceB);
    mode.querySelector('[value=pair]').disabled=!pair;
    if(!pair&&mode.value==='pair')mode.value='field';
    options.pair=mode.value==='pair';
    options.test=mode.value==='negative'?-1:mode.value==='positive'?1:0;
    pointLayer.disabled=options.pair;
    component.disabled=sources.length<2||options.pair||!options.point;
    density.disabled=!options.lines;
    const sum=q('[data-et-sum]');
    if(sources.length===2){
      sum.innerHTML='<i>'+label(sources[0])+'</i> + <i>'+label(sources[1])+'</i> = <i>'+tr('Tổng','Net')+'</i>';
    }else sum.textContent=tr('Cộng nối đuôi các vectơ','Head-to-tail vector sum');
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
    const text=!sourceKeys(s).length?tr('Bấm Thêm dương, Thêm âm hoặc kéo dấu vào TV.','Click an add button or drag its sign onto the TV.'):
      !options.pair&&!options.point?tr('Đang ẩn điểm P. Số liệu bên trên vẫn ứng với vị trí đã chọn.','P is hidden. Values still refer to the selected point.'):
      options.pair&&!f?tr('P ở quá gần điện tích để ghi E. Chọn điện trường tại P để đổi vị trí.','P is too close to record E. Select Field at P to change its position.'):
      !f?tr('Điểm P quá gần điện tích. Chạm cách điện tích ít nhất 1,2 cm.','Too close to a charge. Tap at least 1.2 cm away.'):
      options.pair?tr('Kéo A hoặc B để thay đổi khoảng cách. Sổ tay ghi điện trường tại P.','Drag A or B to vary separation. The notebook records the field at P.'):
      temporary&&p!==getState().probe?tr('Chạm để giữ vị trí P. Sổ tay chỉ ghi điểm đã chọn.','Tap to pin P. The notebook records the pinned point.'):
      f.E<1e-6?tr('Điện trường tổng hợp tại P bằng 0. Thử đổi dấu một điện tích.','The net field at P is zero. Try reversing a charge.'):
      tr('Kéo điện tích trên TV. Chọn một điện tích để đổi dấu hoặc độ lớn.','Drag a charge on the TV. Select it to change its sign or magnitude.');
    if(tip.textContent!==text)tip.textContent=text;
    tip.classList.toggle('et-warn',!f);
  }
  function crowded(){
    tip.textContent=tr('Giữ các điện tích cách nhau ít nhất 2 cm.','Keep the charges at least 2 cm apart.');
    tip.classList.add('et-warn');
  }
  function select(piece){
    selected=piece;
    options.focused=piece==='probe'?null:piece;
    if(piece!=='probe')editing=piece;
    edit(getState(),editing);
    for(const el of palette.children)el.setAttribute('aria-pressed',String(el.dataset.etSelect===editing));
  }
  function paint(s){
    updateMode(s);
    preview(s);
    const sources=sourceKeys(s);
    count.textContent=sources.length+' / '+SOURCE_KEYS.length;
    for(const el of list('[data-add-charge]'))el.disabled=sources.length===SOURCE_KEYS.length;
    q('[data-et-clear]').disabled=!sources.length;
    if(!s[editing])editing=sources[0];
    if(!s[selected])selected=editing||'probe';
    if(!s[options.focused])options.focused=null;
    const ids=sources.join('/');
    if(palette.dataset.ids!==ids){
      palette.dataset.ids=ids;
      palette.innerHTML=sources.map(k=>`<button type="button" data-et-select="${k}"><b>${label(k)}</b><span></span></button>`).join('');
    }
    for(const badge of palette.children){
      const k=badge.dataset.etSelect,n=charge(s,k),sign=n>0?'+':'−';
      badge.dataset.sign=Math.sign(n);
      badge.setAttribute('aria-pressed',String(k===editing));
      badge.setAttribute('aria-label',label(k)+' '+sign+Math.abs(n)+' nC');
      badge.lastElementChild.textContent=sign+Math.abs(n);
    }
    edit(s,editing);
    for(const k of [...SOURCE_KEYS,'probe']){
      const put=q('[data-et-put='+k+']');
      put.parentElement.hidden=!s[k];
      if(!s[k])continue;
      for(const axis of ['x','y']){
        const input=q('[data-et-'+axis+'='+k+']');
        input.value=String(Math.round(s[k][axis+'M']*1000)/10);
      }
    }
    for(const el of list('[data-electric-preset]')){
      const a=charge(s,'sourceA'),b=charge(s,'sourceB');
      const type=sources.length>2||sources.some(k=>k!=='sourceA'&&k!=='sourceB')||!a?'':!b?(a>0?'single':'negative'):a*b<0?'dipole':'like';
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
  function add(piece,value,point){
    if(!piece||!point)return;
    const previous=editing;
    editing=piece;
    if(dispatch({type:'add-charge',piece,point,q:value})){
      select(piece);active?.();
    }else{editing=previous;crowded()}
  }

  // Only a drop commits state. A tap on the same button finds free space.
  let pending=null,suppressClick=false,sampleFrame=0;
  function projectPoint(x,y){
    if(isSpatial)return project?.(x,y);
    const r=canvas.getBoundingClientRect();
    if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
    return [(x-r.left)/r.width,(y-r.top)/r.height];
  }
  const addBar=q('.et-add');
  addBar.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-add-charge]');
    if(pending||e.button!==0||!e.isPrimary||!b||b.disabled)return;
    suppressClick=false;
    const piece=SOURCE_KEYS.find(k=>!getState()[k]);
    if(!piece)return;
    b.setPointerCapture(e.pointerId);
    pending={x:e.clientX,y:e.clientY,id:e.pointerId,piece,value:b.dataset.addCharge==='positive'?2:-2,button:b};
  },opts);
  addBar.addEventListener('pointermove',e=>{
    if(pending?.id!==e.pointerId)return;
    if(!pending.moved&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)<6)return;
    pending.moved=true;
    pending.to=[e.clientX,e.clientY];
    pending.button.classList.add('et-dragging');
    if(!sampleFrame)sampleFrame=requestAnimationFrame(()=>{
      sampleFrame=0;
      if(pending?.to)showNew?.(projectPoint(...pending.to),pending.piece,pending.value);
    });
  },opts);
  function endAdd(e){
    if(pending?.id!==e.pointerId)return;
    const {piece,value,moved,button}=pending;
    pending=null;
    if(!moved)return;
    cancelAnimationFrame(sampleFrame);sampleFrame=0;
    button.classList.remove('et-dragging');
    suppressClick=true;
    const uv=e.type==='pointerup'&&projectPoint(e.clientX,e.clientY);
    const point=uv&&showNew?.(uv,piece,value);
    showNew?.(null);
    if(point)add(piece,value,point);
    else if(uv)crowded();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])addBar.addEventListener(type,endAdd,opts);
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {electricPreset,toggleCharge,etPut,etSelect,addCharge}=b.dataset;
    if(addCharge){
      if(suppressClick&&e.detail){suppressClick=false;return}
      const s=getState();
      add(SOURCE_KEYS.find(k=>!s[k]),addCharge==='positive'?2:-2,openSpot(s));
    }else if(etSelect){
      select(etSelect);active?.();
    }else if(b===room){
      changeRoom?.(room.getAttribute('aria-pressed')!=='true');
    }else if(electricPreset||b.hasAttribute('data-et-clear')){
      selected='probe';editing='sourceA';options.focused=null;
      dispatch({type:'preset',value:electricPreset||'empty'});
    }else if(toggleCharge){
      dispatch({type:'return-piece',piece:toggleCharge});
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
    if(input===density)options.density=Number(input.value);
    if(etLayer||input===mode||input===density){
      if(etLayer)options[etLayer]=input.checked;
      if(input===mode&&mode.value!=='pair')options.point=pointLayer.checked=true;
      updateMode(getState());
      active?.();
    }
  },opts);
  host.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName!=='CANVAS'||e.target.dataset.inspect==='true'||e.target.dataset.orbit==='true')return;
    const key=e.key.toUpperCase();
    const hotkey=key==='P'?'probe':/^[A-L]$/.test(key)?'source'+key:null;
    if((key==='DELETE'||key==='BACKSPACE')&&selected!=='probe'&&getState()[selected]){
      e.preventDefault();e.stopPropagation();
      dispatch({type:'return-piece',piece:selected});
      return;
    }
    const s=getState();
    if(hotkey&&s[hotkey]){
      e.stopPropagation();e.preventDefault();select(hotkey);active?.();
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
    bindScreen(fn,add){
      active=fn;showNew=add;
      return ()=>{if(active===fn){active=showNew=null}};
    },
    bindProjection(fn){project=fn;return ()=>{if(project===fn)project=null}},
    roomChanged,
    bindRoom(fn){
      changeRoom=fn;room.hidden=false;roomChanged(false);
      return ()=>{if(changeRoom===fn){changeRoom=null;room.hidden=true}};
    },
    connectView(shell,stage){
      layout.before(shell);
      shell.append(layout);
      diagram.before(stage);
      shell.append(shell.querySelector('.practice-auxiliary'));
    },
    dockedPlot(){return true},
    setSpatialMode(spatial){
      isSpatial=spatial;
      room.hidden=!spatial||!changeRoom;
      if(spatial){flat?.dispose();flat=null}
      else if(!flat&&diagram.isConnected&&!diagram.hidden)mountPlan();
    },
    destroy(){life.abort();cancelAnimationFrame(sampleFrame);resize.disconnect();flat?.dispose()}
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
