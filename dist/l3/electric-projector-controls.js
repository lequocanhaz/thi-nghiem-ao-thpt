import {bindCanvasViews} from './bench-views.js?v=145';
import {sample, pairForce3D} from './electric-volume.js?v=140';
import {SOURCE_KEYS, sourceKeys, charge} from './electric-map.js?v=139';

const pieces = [...SOURCE_KEYS, 'probe'];
const name = key => key === 'probe' ? 'P' : key.slice(-1);
const axes = ['x','y','z'];
const limits = [[-34,34],[-18,18],[1,30]];
const cm = metres => Math.round(metres * 1000) / 10;
const metres = n => Math.round(n * 10) / 1000;
const coordinate = p => ({xM:p.xM, yM:p.yM, zM:p.zM});
function freePoint(state) {
  const occupied = pieces.map(k => state[k]).filter(Boolean);
  for (const z of [15, 23, 8, 28]) {
    for (const [x, y] of [[-20,6],[20,-6],[-10,-9],[10,9],[0,12],[0,-12],[-24,-10],[24,10]]) {
      const point = {xM:metres(x), yM:metres(y), zM:metres(z)};
      if (occupied.every(p => Math.hypot(p.xM-point.xM,p.yM-point.yM,p.zM-point.zM) >= .07)) return point;
    }
  }
}
const signs = symbol => [...symbol].map(ch =>
  `<i aria-hidden="true" class="${ch === '+' ? 'ep-positive' : 'ep-negative'}">${ch}</i>`).join('');
const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

export function mount(host, {getState, dispatch, t}) {
  const tr = (vi,en) => t([vi,en]);
  const num = new Intl.NumberFormat(tr('vi-VN','en-US'), {maximumFractionDigits:1});
  const fmt = n => num.format(Math.abs(n)<.05 ? 0 : n);
  const whole = n => fmt(Math.round(n));
  const q = sel => host.querySelector(sel);
  const list = sel => [...host.querySelectorAll(sel)];
  const life = new AbortController();
  const on = (el,event,fn) => el.addEventListener(event,fn,{signal:life.signal});
  const options = {lines:true, arrows:false, voltage:true, components:false, point:true, grid:true,
    mode:'field', quality:'auto'};
  const qualityKey = 'quanh-3d-quality-v1';
  try {
    const quality = localStorage.getItem(qualityKey);
    if (['hd','fhd','4k'].includes(quality)) options.quality = quality;
  } catch { /* Browsers may disable preferences. */ }

  const layers = [
    ['lines',tr('Đường sức','Field lines'),tr('Đường sức trong không gian 3D','Field lines in 3D')],
    ['arrows',tr('Hướng E','E directions'),tr('Hướng điện trường tại độ cao của P','Field directions at P’s height')],
    ['voltage',tr('Điện thế','Potential'),tr('Bản đồ điện thế tại độ cao của P','Potential map at P’s height')],
    ['components',tr('Cộng vectơ','Vector sum'),tr('Cộng các vectơ thành phần tại P','Add component vectors at P')],
    ['point',tr('Điểm P','Point P'),tr('Hiển thị điểm đo P','Show measurement point P')],
    ['grid',tr('Lưới','Grid'),tr('Mỗi ô nhỏ dài 1 cm','Small squares are 1 cm wide')]
  ];
  const configs = [
    ['dipole','+−',tr('Trái dấu','Opposite')],['like','++',tr('Cùng dấu','Like signs')],
    ['single','+',tr('Một dương','Positive')],['negative','−',tr('Một âm','Negative')]
  ];
  const modes = [
    ['field',tr('Điện trường tại P','Electric field at P')],
    ['positive',tr('Lực lên q₀ = +1 nC','Force on q₀ = +1 nC')],
    ['negative',tr('Lực lên q₀ = −1 nC','Force on q₀ = −1 nC')],
    ['pair',tr('Lực Coulomb giữa A và B','Coulomb force between A and B')]
  ];
  const fitText = tr('Đưa máy chiếu vào giữa','Fit projector in view');
  const spinText = tr('Xoay tự động','Auto-rotate');
  const qualityText = tr('Độ nét','Quality');
  const pointText = tr('Chọn điểm P','Select point P');
  const label = tr('Kéo điện tích hoặc P. Chạm vùng trống để đặt P, kéo để xoay.',
    'Drag a charge or P. Tap empty space to place P or drag to rotate.');
  const planLabel = tr('Hình chiếu lên mặt phẳng xy. Kéo điện tích hoặc P, chạm vùng trống để đặt P.',
    'Projection on the xy plane. Drag a charge or P, or tap empty space to place P.');
  host.classList.add('electric-projector');
  host.innerHTML = `
    <div class="ep-layout">
      <div class="ep-main">
        <div class="ep-toolbar">
          <div class="ep-add">
            <button type="button" data-add-charge="positive">${signs('+')}${tr('Thêm dương','Add positive')}</button>
            <button type="button" data-add-charge="negative">${signs('−')}${tr('Thêm âm','Add negative')}</button>
          </div>
          <div class="ep-camera">
            <label><span>${qualityText}</span><select data-practice-quality aria-label="${qualityText}">
              <option value="auto">${tr('Tự động','Auto')}</option>
              <option value="hd">HD</option><option value="fhd">Full HD</option><option value="4k">4K</option>
            </select></label>
            <button type="button" data-et-spin aria-pressed="false" aria-label="${spinText}" title="${spinText}">
              ${icon('M10 6c-4.6.4-8 2.7-8 5.5S6.4 17 12 17s10-2.5 10-5.5c0-1.6-1.3-3.1-3.6-4.1M8 2.5 12 6 8 10M12 14v6')}
            </button>
            <button type="button" data-practice-fit aria-label="${fitText}" title="${fitText}">
              ${icon('M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M8 8h8v8H8Z')}
            </button>
          </div>
        </div>
        <div class="ep-stage">
          <canvas data-practice-canvas tabindex="0" aria-label="${label}"
            aria-description="${tr('Chọn A–L hoặc P. Dùng phím mũi tên để di chuyển, Page Up hoặc Page Down để nâng hạ. Giữ Shift để đi từng cm.',
              'Choose A–L or P. Use arrow keys to move and Page Up or Page Down to change height. Hold Shift for 1 cm steps.')}"></canvas>
          <div class="ep-loading" role="status">${tr('Đang dựng máy chiếu 3D…','Loading the 3D projector…')}</div>
        </div>
        <div class="ep-height">
          <label for="epElevation">${tr('Độ cao','Height')} <b data-ep-active></b></label>
          <input type="range" id="epElevation" data-et-height min="1" max="30" step="0.1">
          <output for="epElevation"></output>
          <button type="button" data-et-select="probe" title="${pointText}" aria-label="${pointText}">P</button>
        </div>
        <div class="ep-views">
          <div class="ep-layers" role="group" aria-label="${tr('Hiển thị','Display')}">
            ${layers.map(([key,text,help])=>`<label title="${help}"><input type="checkbox" data-et-layer="${key}" ${options[key]?'checked':''}>${text}</label>`).join('')}
          </div>
          <div class="ep-legend">
            <span data-et-volts>${tr('Điện thế','Potential')} −<i></i>+</span>
            <span data-et-scale></span>
            <span class="ep-grid-key">${tr('1 ô = 1 cm','1 square = 1 cm')}</span>
          </div>
        </div>
      </div>
      <div class="ep-panel">
        <div class="ep-live">
          <div class="ep-meter">
            <div class="ep-line"><strong>${tr('Điện trường tại P','Electric field at P')}</strong><span data-et-pos></span></div>
            <div class="ep-line ep-value"><span><b data-electric-e></b> N/C</span><span data-et-v></span></div>
            <div class="ep-line ep-components">${['x','y','z'].map(a=>`<span>E<sub>${a}</sub> = <b data-et-e${a}></b></span>`).join('')}<span>N/C</span></div>
            <div data-et-force hidden></div>
          </div>
          <p class="ep-tip" role="status"></p>
        </div>
        <section class="ep-editor">
          <div class="ep-line ep-count">
            <strong>${tr('Điện tích','Charges')} <span data-et-count></span></strong>
            <button type="button" data-et-clear>${tr('Xóa hết','Clear all')}</button>
          </div>
          <div class="ep-badges" role="group" aria-label="${tr('Chọn điện tích','Select a charge')}"></div>
          <div class="ep-source">
            <b></b>
            <select data-field-sign aria-label="${tr('Dấu điện tích','Charge sign')}">
              <option value="1">${tr('+ Dương','+ Positive')}</option><option value="-1">${tr('− Âm','− Negative')}</option>
            </select>
            <select data-field-strength aria-label="${tr('Độ lớn điện tích','Magnitude')}">
              ${[1,2,3,4,5].map(n=>`<option value="${n}">${n} nC</option>`).join('')}
            </select>
            <button type="button" data-toggle-charge>${tr('Xóa','Remove')}</button>
          </div>
        </section>
        <div class="ep-config">
          <div class="ep-presets" role="group" aria-label="${tr('Mẫu thiết lập','Presets')}">
            ${configs.map(([key,symbol,text])=>`<button type="button" data-electric-preset="${key}"><span>${signs(symbol)}</span>${text}</button>`).join('')}
          </div>
          <label class="ep-vector">${tr('Vectơ trên máy chiếu','Projected vector')}
            <select data-et-mode>${modes.map(([mode,text])=>`<option value="${mode}">${text}</option>`).join('')}</select>
          </label>
          <details class="ep-precise">
            <summary>${tr('Chỉnh tọa độ chính xác','Set exact coordinates')}</summary>
            <div class="ep-coords">
              <div class="ep-row"><span></span><b>x</b><b>y</b><b>z ↑</b><span>cm</span></div>
              ${pieces.map(k=>`<div class="ep-row">
                <b>${name(k)}</b>${axes.map((a,i)=>`<input type="number" aria-label="${a} ${name(k)} (cm)" data-et-${a}="${k}" min="${limits[i][0]}" max="${limits[i][1]}" step="0.1">`).join('')}
                <button type="button" data-et-put="${k}" aria-label="${tr('Đặt','Set')} ${name(k)}">${tr('Đặt','Set')}</button>
              </div>`).join('')}
              <small>${tr('x từ −34 đến 34, y từ −18 đến 18, độ cao z từ 1 đến 30 cm. Bước 0,1 cm.',
                'x ±34 cm, y ±18 cm, height z from 1 to 30 cm. Step 0.1 cm.')}</small>
            </div>
          </details>
        </div>
      </div>
    </div>`;

  const slider = q('[data-et-height]'), tip = q('.ep-tip');
  const badges = q('.ep-badges'), editor = q('.ep-source'), sign = q('[data-field-sign]');
  const strength = q('[data-field-strength]'), remove = q('[data-toggle-charge]'), mode = q('[data-et-mode]');
  const quality = q('[data-practice-quality]'), spin = q('[data-et-spin]'), probe = q('[data-et-select=probe]');
  const toggles = Object.fromEntries(list('[data-et-layer]').map(el => [el.dataset.etLayer, el]));
  const rows = list('[data-et-put]').map(button => ({
    piece:button.dataset.etPut, button, row:button.parentElement, fields:[...button.parentElement.querySelectorAll('input')]
  }));
  const displays = Object.fromEntries(['pos','v','ex','ey','ez','force','scale'].map(k => [k,q('[data-et-'+k+']')]));
  const magnitude = q('[data-electric-e]'), active = q('[data-ep-active]'), height = q('output');
  let view, spinning = false, dragging = null;
  const api = {
    options, selected:'sourceA', select, preview, paint, crowded,
    spinChanged(on) {
      spinning = on;
      spin.setAttribute('aria-pressed',String(on));
      spin.title = spin.ariaLabel = on ? tr('Dừng xoay','Stop rotating') : spinText;
    },
    destroy() {
      life.abort();
      view=null;
    }
  };

  function message(text, warning=false) {
    if (tip.textContent !== text) tip.textContent = text;
    tip.classList.toggle('ep-warning',warning);
  }
  function crowded() {
    message(tr('Giữ các điện tích cách nhau ít nhất 2 cm.', 'Keep charges at least 2 cm apart.'),true);
  }
  function preview(s) {
    const p = s.probe, field = sample(s), pair = options.mode === 'pair' && pairForce3D(s);
    const test = options.mode === 'negative' || options.mode === 'positive';
    const point = s[api.selected];
    if (point) {
      const z = cm(point.zM);
      slider.value = String(z);
      height.textContent = fmt(z)+' cm';
      slider.setAttribute('aria-valuetext',height.textContent);
    }
    displays.pos.textContent = p ? '('+axes.map(a=>fmt(cm(p[a+'M']))).join('; ')+') cm' : '';
    magnitude.textContent = field ? whole(field.E) : '—';
    displays.v.textContent = field ? 'V = '+fmt(Math.round(field.V*10)/10)+' V' : 'V = —';
    for (const k of ['ex','ey','ez']) displays[k].textContent = field ? whole(field[k]) : '—';
    displays.force.hidden = !pair && !(test && field);
    displays.force.textContent = pair ? 'F = '+whole(Math.abs(pair.nN))+' nN · '+
      (pair.nN < 0 ? tr('Hút nhau','Attraction') : tr('Đẩy nhau','Repulsion')) :
      test && field ? 'F = '+whole(field.E)+' nN · '+(field.E < 1e-6 ? tr('Lực bằng 0','Zero force') :
        options.mode === 'negative' ? tr('Ngược hướng E','Opposite to E') : tr('Cùng hướng E','Along E')) : '';
    const sources = sourceKeys(s);
    if (!sources.length) message(tr('Thêm một điện tích để bắt đầu.', 'Add a charge to start.'));
    else if (!field && p && sources.every(key=>Math.hypot(p.xM-s[key].xM,p.yM-s[key].yM,p.zM-s[key].zM)>=.012-1e-12)) crowded();
    else if (!field) message(tr('P quá gần điện tích. Đặt P cách mỗi nguồn ít nhất 1,2 cm.', 'P is too close. Keep it at least 1.2 cm from every charge.'),true);
    else if (pair) message(tr('Kéo A hoặc B để đổi khoảng cách. Sổ tay vẫn ghi điện trường tại P.', 'Move A or B to change the distance. The notebook still records E at P.'));
    else if (!options.point) message(tr('P đang ẩn. Số đo vẫn tính tại vị trí P đã chọn.', 'P is hidden. Readings still refer to its position.'));
    else if (field.E < 1e-6) message(tr('Điện trường tổng hợp tại P bằng 0. Thử đổi dấu một điện tích.', 'The net field at P is zero. Try reversing a charge.'));
    else message(view?.spatial===false ? planLabel : label);
  }

  function select(piece) {
    if (!getState()[piece]) return;
    api.selected = piece;
    if (piece === 'probe') toggles.point.checked = true;
    paint(getState());
  }
  function paint(s) {
    const keys = sourceKeys(s), count = keys.length;
    const pairAllowed = count === 2 && s.sourceA && s.sourceB;
    mode.querySelector('[value=pair]').disabled = !pairAllowed;
    if (!pairAllowed && mode.value === 'pair') mode.value = 'field';
    options.mode = mode.value;
    toggles.components.disabled = count < 2 || options.mode === 'pair' || !toggles.point.checked;
    for (const [key, input] of Object.entries(toggles)) options[key] = !input.disabled && input.checked;
    if (!s[api.selected] || (api.selected === 'probe' && !options.point)) api.selected = keys[0] || 'probe';
    const k = api.selected, editing = k !== 'probe';
    active.textContent = name(k);
    slider.disabled = !s[k] || (!editing && !options.point);
    probe.setAttribute('aria-pressed',String(!editing && options.point));
    q('[data-et-volts]').hidden = !options.voltage;
    q('.ep-grid-key').hidden = !options.grid;
    displays.scale.textContent = options.mode === 'pair' ? tr('Hai lực trực đối','Equal and opposite forces') :
      options.components ? tr('Cộng vectơ cùng tỉ lệ','Vectors share one scale') :
      !options.point ? tr('Đang ẩn điểm P','P is hidden') :
      options.mode === 'field' ? tr('Xanh lục · E tại P','Teal · E at P') : tr('Vàng · Lực tại P','Gold · Force at P');
    q('[data-et-count]').textContent = count+' / 12';
    q('[data-et-clear]').disabled = !count;
    for (const b of list('[data-add-charge]')) b.disabled = count >= 12;
    if (badges.dataset.keys !== keys.join(',')) {
      badges.dataset.keys = keys.join(',');
      badges.innerHTML = keys.map(key => `<button type="button" data-et-select="${key}"><b>${name(key)}</b><span></span></button>`).join('');
    }
    for (const badge of badges.children) {
      const key = badge.dataset.etSelect, value = charge(s,key);
      const n = (value > 0 ? '+' : '−')+Math.abs(value);
      badge.dataset.sign = Math.sign(value);
      badge.setAttribute('aria-pressed',String(key===k));
      badge.setAttribute('aria-label',name(key)+' '+n+' nC');
      badge.lastElementChild.textContent = n;
    }
    editor.hidden = !editing;
    if (editing) {
      const n = charge(s,k);
      sign.dataset.fieldSign = strength.dataset.fieldStrength = remove.dataset.toggleCharge = k;
      editor.firstElementChild.textContent = name(k);
      editor.dataset.sign = Math.sign(n);
      sign.value = String(Math.sign(n));
      strength.value = String(Math.abs(n));
      remove.setAttribute('aria-label',tr('Xóa ','Remove ')+name(k));
    }
    for (const {row,piece,fields} of rows) {
      row.hidden = !s[piece];
      if (s[piece]) fields.forEach((f,i)=>{f.value = String(cm(s[piece][axes[i]+'M']));});
    }
    const a = charge(s,'sourceA'), b = charge(s,'sourceB');
    const config = pairAllowed ? (a*b<0?'dipole':'like') : count===1 && a ? (a>0?'single':'negative') : '';
    for (const button of list('[data-electric-preset]')) button.setAttribute('aria-pressed',String(config===button.dataset.electricPreset));
    preview(s);
    view?.paint(s);
  }

  function place(piece, point) {
    if (!dispatch({type:'place-piece',piece,point})) {
      paint(getState());
      crowded();
      return false;
    }
    return true;
  }
  function withHeight() {
    const s = getState(), k = api.selected;
    return {...s, [k]:{...s[k], zM:metres(slider.valueAsNumber)}};
  }
  // Continuous preview is local. Commit once on release to keep undo and the notebook consistent.
  on(slider,'input',()=>{
    const next = withHeight();
    preview(next);
    view?.paint(next);
  });
  on(slider,'change',()=>place(api.selected,coordinate(withHeight()[api.selected])));
  on(slider,'pointercancel',()=>paint(getState()));
  for (const {button,piece,fields} of rows) {
    const put = ()=>{
      for (const input of fields) if (!input.reportValidity()) return;
      const values = fields.map(f=>f.valueAsNumber);
      if (!values.every(Number.isFinite)) {
        message(tr('Hãy nhập đủ ba tọa độ x, y, z.', 'Enter x, y and z.'),true);
        return;
      }
      if (place(piece,{xM:metres(values[0]),yM:metres(values[1]),zM:metres(values[2])})) select(piece);
    };
    on(button,'click',put);
    for (const field of fields) on(field,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();put();}});
  }
  on(badges,'click',e=>{
    const b = e.target.closest('[data-et-select]');
    if (b) select(b.dataset.etSelect);
  });
  on(probe,'click',()=>select('probe'));
  on(sign,'change',()=>dispatch({type:'set-polarity',piece:api.selected,sign:Number(sign.value)}));
  on(strength,'change',()=>dispatch({type:'set-strength',piece:api.selected,value:Number(strength.value)}));
  on(remove,'click',()=>dispatch({type:'return-piece',piece:api.selected}));
  function preset(value) {
    if (dispatch({type:'preset',value})) select(value==='empty'?'probe':'sourceA');
  }
  on(q('[data-et-clear]'),'click',()=>preset('empty'));
  for (const button of list('[data-electric-preset]')) on(button,'click',()=>preset(button.dataset.electricPreset));
  for (const el of Object.values(toggles)) on(el,'change',()=>paint(getState()));
  on(mode,'change',()=>{
    if (mode.value !== 'pair') toggles.point.checked = true;
    paint(getState());
  });
  quality.value = options.quality;
  on(quality,'change',()=>{
    options.quality = quality.value;
    try { localStorage.setItem(qualityKey,quality.value); } catch { /* Use a local selection. */ }
    view?.paint(getState());
  });
  on(spin,'click',()=>{api.spinChanged(!spinning);view?.spin(spinning);});
  on(q('[data-practice-fit]'),'click',()=>view?.home());
  function add(b,point) {
    const piece = SOURCE_KEYS.find(k=>!getState()[k]);
    if (!piece || !point) return;
    const value = b.dataset.addCharge==='positive' ? 2 : -2;
    if (dispatch({type:'add-charge',piece,q:value,point})) select(piece);
    else crowded();
  }
  for (const button of list('[data-add-charge]')) {
    let dropped = false;
    on(button,'click',e=>{
      if (!dropped || e.detail===0) add(button,freePoint(getState()));
      dropped=false;
    });
    on(button,'pointerdown',e=>{
      dropped=false;
      if (dragging || !view?.projectPoint || !e.isPrimary || e.button!==0) return;
      dragging = {id:e.pointerId,x:e.clientX,y:e.clientY};
      button.setPointerCapture(e.pointerId);
    });
    on(button,'pointerup',e=>{
      if (e.pointerId!==dragging?.id) return;
      dropped = Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)>8;
      dragging=null;
      if (dropped) add(button,view.projectPoint(e.clientX,e.clientY));
    });
    on(button,'lostpointercapture',e=>{if (e.pointerId===dragging?.id) dragging=null;});
  }
  on(host,'keydown',e=>{
    if (e.target !== q('[data-practice-canvas]')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = api.selected, current = getState()[k], key = e.key.toUpperCase();
    const hotkey = key==='P'?'probe':/^[A-L]$/.test(key)?'source'+key:null;
    const delta = {ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,1],ArrowDown:[1,-1],PageUp:[2,1],PageDown:[2,-1]}[e.key];
    if (hotkey) select(hotkey);
    else if (current && k!=='probe' && ['DELETE','BACKSPACE'].includes(key)) dispatch({type:'return-piece',piece:k});
    else if (current && delta) {
      const point = coordinate(current), [axis,d] = delta, a = axes[axis]+'M', [min,max] = limits[axis];
      point[a] = metres(Math.max(min,Math.min(max,cm(point[a])+d*(e.shiftKey?1:.1))));
      if (point[a]!==current[a]) place(k,point);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });

  const ctx = {getState,dispatch,t,api};
  bindCanvasViews(host,life,{
    async load(mode) {
      const mount = mode === '2d'
        ? (await import('./electric-projector-plan.js?v=140')).mountPlan
        : (await import('./electric-projector.js?v=140')).mountProjector;
      return canvas => mount(canvas,ctx);
    },
    activate(next) {
      view = next;
      api.spinChanged(false);
      spin.hidden = !view.spatial;
      slider.title = view.spatial ? tr('Giữ Shift và kéo điện tích hoặc P để nâng hạ trực tiếp.',
        'Hold Shift and drag a charge or P to change its height.') : '';
      q('.ep-loading').hidden = true;
      paint(getState());
    },
    failed(error) {
      q('.ep-loading').textContent=tr('Không tải được máy chiếu. Hãy tải lại trang.', 'Could not load the projector. Reload this page.');
      console.error(error);
    }
  });
  return api;
}
