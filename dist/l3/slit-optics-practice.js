import {evaluateDiscovery, fringe} from '../discovery-models.js?v=17';

const model = {
  young: {minimum:100, maximum:1000, step:50, normal:400, extent:12, name:['Khoảng cách hai khe', 'Slit separation']},
  diffraction: {minimum:50, maximum:500, step:10, normal:150, extent:20, name:['Độ rộng khe', 'Slit width']}
};
export const slitOpticsSetup = model;
const pitch = 10;
const tolerance = 15;
const messages = {
  install:['Lắp bản khe và màn để quan sát.', 'Fit the slit plate and screen to observe the pattern.'],
  dark:['Bật nguồn sáng để đo.', 'Turn on the light to take measurements.'],
  invalid:['Thiết lập dụng cụ chưa hợp lệ.', 'The apparatus setting is invalid.'],
  bright:['Đầu dò chưa nằm ở tâm vân sáng. Dịch đầu dò và thử lại.', 'The probe is off the centre of a bright fringe. Move it and try again.'],
  adjacent:['Tìm vân sáng kề mốc đã đánh dấu.', 'Find a bright fringe next to the one already marked.'],
  minimum:['Đưa đầu dò đến cực tiểu đầu tiên bên trái hoặc phải vân giữa.', 'Move the probe to the first minimum to the left or right of the central fringe.'],
  opposite:['Tìm cực tiểu đầu tiên ở phía đối diện.', 'Find the first minimum on the opposite side.'],
  outside:['Màn chưa đủ rộng để đo. Đưa màn lại gần bản khe hoặc chọn bản khe có thông số lớn hơn.', 'The pattern extends beyond the screen. Move it closer to the plate or select a plate with a larger value.'],
  clear:['Xóa mốc để bắt đầu phép đo khác.', 'Clear the marks to start another measurement.'],
  ready:['Đã xác định hai mốc. Có thể ghi kết quả.', 'Both points are marked. You can record the measurement.']
};
const integerIn = (value, minimum, maximum) => Number.isInteger(value) && value >= minimum && value <= maximum;
const optionsBetween = (from,to,step) => Array.from({length:Math.floor((to-from)/step)+1},(_,i)=>from+i*step);

function initial() {
  return {wavelengthNm:550, apertureUm:null, distanceCm:null, probeUm:0, lamp:false, firstUm:null, secondUm:null};
}

function pattern(id, state) {
  if (state.apertureUm === null || state.distanceCm === null) return null;
  const width = state.apertureUm / 1000;
  const optical = {wavelength:state.wavelengthNm, screen:state.distanceCm / 100, slits:width, width, probe:state.probeUm / 1000};
  const single = id === 'diffraction';
  const result = evaluateDiscovery(id,optical);
  return {scaleUm:(single ? result.firstMin : result.spacing)*1000,
    intensity:result.intensity, along:positionUm=>fringe(optical,positionUm/1000,single)};
}

function fringeOrder(id, patternScale, value) {
  const order = Math.round(value / patternScale);
  if (id === 'diffraction' && Math.abs(order)!==1) return null;
  return Math.abs(value - order * patternScale) <= tolerance + 1e-8 ? order : null;
}

function validProbe(id, value) {
  return integerIn(value,-model[id].extent*1000,model[id].extent*1000) && value%pitch===0;
}

function validState(id, s) {
  if (!s || Object.getPrototypeOf(s)!==Object.prototype || Object.keys(s).length!==7) return false;
  const {minimum,maximum,step}=model[id];
  if (!integerIn(s.wavelengthNm,380,750) || s.wavelengthNm%10!==0
      || (s.apertureUm!==null && (!integerIn(s.apertureUm,minimum,maximum) || (s.apertureUm-minimum)%step!==0))
      || (s.distanceCm!==null && (!integerIn(s.distanceCm,50,300) || s.distanceCm%10!==0))
      || !validProbe(id,s.probeUm) || typeof s.lamp!=='boolean'
      || (s.firstUm!==null && !validProbe(id,s.firstUm)) || (s.secondUm!==null && !validProbe(id,s.secondUm))) return false;
  if (s.firstUm===null) return s.secondUm===null;
  const optics=pattern(id,s);
  if (!optics) return false;
  const first=fringeOrder(id,optics.scaleUm,s.firstUm);
  if (first===null) return false;
  if (s.secondUm===null) return true;
  const second=fringeOrder(id,optics.scaleUm,s.secondUm);
  return second!==null && Math.abs(first-second)===(id==='young'?1:2);
}

function update(id, state, action) {
  if (!validState(id,state)) return {message:messages.invalid};
  const {minimum,maximum,step}=model[id];
  const setup=change=>({state:{...state,...change,firstUm:null,secondUm:null}});
  switch (action?.type) {
    case 'wavelength':
      if (integerIn(action.value,380,750) && action.value%10===0) return setup({wavelengthNm:action.value});
      break;
    case 'plate':
      if (action.value===null || integerIn(action.value,minimum,maximum) && (action.value-minimum)%step===0) return setup({apertureUm:action.value});
      break;
    case 'screen':
      return setup({distanceCm:state.distanceCm===null?150:null,probeUm:0});
    case 'distance':
      if (state.distanceCm!==null && integerIn(action.value,50,300) && action.value%10===0) {
        return action.value===state.distanceCm?{state}:setup({distanceCm:action.value});
      }
      break;
    case 'probe':
      if (state.distanceCm!==null && validProbe(id,action.value)) return {state:{...state,probeUm:action.value}};
      break;
    case 'lamp':
      return {state:{...state,lamp:!state.lamp}};
    case 'clear':
      return setup({});
    case 'mark': {
      const optics=pattern(id,state);
      if (!optics) return {message:messages.install};
      if (!state.lamp) return {message:messages.dark};
      if (state.secondUm!==null) return {message:messages.clear};
      if (optics.scaleUm>model[id].extent*1000+tolerance) return {message:messages.outside};
      const order=fringeOrder(id,optics.scaleUm,state.probeUm);
      if (order===null) return {message:id==='young'?messages.bright:messages.minimum};
      if (state.firstUm===null) return {state:{...state,firstUm:state.probeUm}};
      const first=fringeOrder(id,optics.scaleUm,state.firstUm);
      if (Math.abs(first-order)!==(id==='young'?1:2)) return {message:id==='young'?messages.adjacent:messages.opposite};
      return {state:{...state,secondUm:state.probeUm},message:messages.ready};
    }
  }
  return {message:messages.invalid};
}

function measure(id,state) {
  if (!validState(id,state) || !state.lamp || state.secondUm===null) return null;
  const leftMm=Math.min(state.firstUm,state.secondUm)/1000, rightMm=Math.max(state.firstUm,state.secondUm)/1000;
  const distanceM=state.distanceCm/100, apertureMm=state.apertureUm/1000;
  const difference=Math.abs(state.firstUm-state.secondUm);
  const common={distanceM,apertureMm,wavelengthNm:state.wavelengthNm,leftMm,rightMm};
  return id==='young'?{...common,spacingMm:difference/1000}:{...common,halfWidthMm:difference/2000,centralWidthMm:difference/1000};
}

function railPosition(distance) {
  return 30 + distance*.2;
}

function clamp(value,minimum,maximum) {
  return Math.max(minimum,Math.min(maximum,value));
}

export function slitHue(wavelength) {
  return wavelength < 435 ? 272 : wavelength < 627 ? 246*(627-wavelength)/192 : 0;
}

function lightColor(wavelength) {
  return `hsl(${slitHue(wavelength)} 94% 67%)`;
}

export {pattern as slitPattern,lightColor as slitLightColor};

function mount(host, {getState,dispatch,t}, id) {
  const single = id === 'diffraction';
  const {minimum,maximum,step,normal,name,extent}=model[id];
  const win=host.ownerDocument.defaultView;
  const lifecycle=new win.AbortController();
  const {signal}=lifecycle;
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const plateOption=value=>`<option value="${value}">${number.format(value/1000)} mm${value===normal?' · '+t(['Mẫu chuẩn','Standard']):''}</option>`;
  const zoomOptions=[extent/4,extent/2,extent];
  host.innerHTML=`
    <div class="slit-equipment">
      <label>${t(['Bản khe','Slit plate'])} <select data-slit-plate>
        <option value="">${t(['Chọn bản khe','Select a slit plate'])}</option>
        ${optionsBetween(minimum,maximum,step).map(plateOption).join('')}
      </select></label>
      <label>${t(['Bước sóng nguồn','Source wavelength'])} <select data-slit-wavelength>
        ${optionsBetween(380,750,10).map(value=>`<option value="${value}">${value} nm</option>`).join('')}
      </select></label>
      <button type="button" data-slit-action="screen" aria-pressed="false"></button>
      <button type="button" data-slit-action="lamp" aria-pressed="false"></button>
    </div>
    <div class="slit-rail" role="group" aria-label="${t(['Ray quang học','Optical rail'])}">
      <div class="slit-laser" aria-hidden="true"></div>
      <div class="slit-plate" data-slit-slot aria-hidden="true"></div>
      <div class="slit-line" aria-hidden="true"></div>
      <button type="button" data-slit-tool="distance" role="slider" aria-label="${t(['Khoảng cách màn','Screen distance'])}" aria-valuemin="0.5" aria-valuemax="3" hidden>▥</button>
      <p>${t(['Ray quang học','Optical rail'])} <output data-slit-distance></output></p>
    </div>
    <section class="slit-detector" aria-label="${t(['Màn và đầu dò','Screen and probe'])}">
      <div class="slit-screen-header"><strong>${t(['Mặt màn','Screen surface'])}</strong>
        <label>${t(['Phạm vi xem','Visible span'])} <select data-slit-zoom>${zoomOptions.map(value=>`<option value="${value}">±${value} mm</option>`).join('')}</select></label>
      </div>
      <div class="slit-pattern"><canvas width="1000" height="90" aria-hidden="true"></canvas>
        <span data-slit-guide="zero" class="slit-guide" aria-hidden="true"></span>
        <span data-slit-guide="firstUm" class="slit-guide slit-mark" aria-hidden="true" hidden></span>
        <span data-slit-guide="secondUm" class="slit-guide slit-mark" aria-hidden="true" hidden></span>
        <button type="button" class="slit-probe" data-slit-tool="probe" role="slider" aria-label="${t(['Đầu dò trên màn','Screen probe'])}" aria-valuemin="${-extent}" aria-valuemax="${extent}" hidden>⊕</button>
      </div>
      <div class="slit-ticks" aria-hidden="true"><span data-slit-edge="left"></span><span>0</span><span data-slit-edge="right"></span></div>
      <div class="slit-readings">
        <label>${t(['Khoảng cách màn','Screen distance'])} <input type="number" data-slit-distance-input min="0.5" max="3" step="0.1"> m</label>
        <label>${t(['Vị trí đầu dò','Probe position'])} <input type="number" data-slit-coordinate min="${-extent}" max="${extent}" step="0.01"> mm</label>
        <span>${t(['Cường độ tương đối','Relative intensity'])} <output data-slit-intensity>—</output></span>
      </div>
      <div class="slit-tools">
        <button type="button" data-slit-action="mark">${t(single?['Đánh dấu vân tối','Mark the dark fringe']:['Đánh dấu vân sáng','Mark the bright fringe'])}</button>
        <button type="button" data-slit-action="clear">${t(['Xóa mốc','Clear marks'])}</button>
      </div>
      <p class="slit-feedback" role="status"></p>
    </section>
    <p class="slit-hint">${t(['Kéo màn dọc ray và dịch đầu dò trên mặt màn. Phím mũi tên dịch từng bước. Giữ Shift để dịch đầu dò nhanh hơn.', 'Drag the screen along the rail and slide the probe over its surface. Use the arrow keys to move one step. Hold Shift to move the probe faster.'])}</p>`;

  const find=selector=>host.querySelector(selector);
  const rail=find('.slit-rail');
  const screen=find('.slit-pattern');
  const canvas=screen.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const zoom=find('[data-slit-zoom]');
  const coordinate=find('[data-slit-coordinate]');
  const distanceInput=find('[data-slit-distance-input]');
  const feedback=find('.slit-feedback');
  const action=key=>find(`[data-slit-action=${key}]`);
  const handle={distance:find('[data-slit-tool=distance]'),probe:find('[data-slit-tool=probe]')};
  const track={distance:rail,probe:screen};
  const guides=Object.fromEntries(['firstUm','secondUm'].map(key=>[key,find(`[data-slit-guide=${key}]`)]));
  let visible=extent, drag;

  const format=value=>number.format(value);
  const formatMm=value=>format(value/1000)+' mm';
  const probePercent=value=>50+value/(20*visible);
  function draw(optics,wavelength) {
    if (!ctx) return;
    ctx.fillStyle='#101d29';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if (!optics) return;
    ctx.fillStyle=lightColor(wavelength);
    for (let pixel=0;pixel<canvas.width;pixel++) {
      const position=(2*(pixel+.5)/canvas.width-1)*visible*1000;
      ctx.globalAlpha=optics.along(position);
      ctx.fillRect(pixel,0,1,canvas.height);
    }
    ctx.globalAlpha=1;
  }

  function paint(saved=getState()) {
    let state=saved;
    if (drag?.preview!==undefined) state=drag.tool==='distance'
      ? {...saved,distanceCm:drag.preview,firstUm:null,secondUm:null}
      : {...saved,probeUm:drag.preview};
    const mounted=state.distanceCm!==null;
    const optics=state.lamp?pattern(id,state):null;
    if (Math.abs(state.probeUm)>visible*1000) visible=zoomOptions.find(value=>value*1000>=Math.abs(state.probeUm));
    zoom.value=visible;
    for(const option of zoom.options) option.disabled=Math.abs(state.probeUm)>Number(option.value)*1000;
    find('[data-slit-wavelength]').value=String(state.wavelengthNm);
    find('[data-slit-plate]').value=state.apertureUm===null?'':String(state.apertureUm);
    find('[data-slit-slot]').dataset.installed=String(state.apertureUm!==null);
    rail.dataset.lit=String(state.lamp);
    rail.dataset.slitKind=single?'single':'double';
    rail.style.setProperty('--slit-light',lightColor(state.wavelengthNm));
    rail.style.setProperty('--slit-end',mounted?railPosition(state.distanceCm)+'%':'93%');
    action('screen').textContent=t(mounted?['Tháo màn','Remove screen']:['Lắp màn','Fit screen']);
    action('lamp').textContent=t(state.lamp?['Tắt đèn','Switch light off']:['Bật đèn','Switch light on']);
    action('screen').setAttribute('aria-pressed',String(mounted));
    action('lamp').setAttribute('aria-pressed',String(state.lamp));
    handle.distance.hidden=handle.probe.hidden=!mounted;
    if (mounted) {
      handle.distance.style.left=railPosition(state.distanceCm)+'%';
      handle.distance.setAttribute('aria-valuenow',String(state.distanceCm/100));
      handle.distance.setAttribute('aria-valuetext',format(state.distanceCm/100)+' m');
      handle.probe.style.left=probePercent(state.probeUm)+'%';
      handle.probe.setAttribute('aria-valuenow',String(state.probeUm/1000));
      handle.probe.setAttribute('aria-valuetext',formatMm(state.probeUm));
    }
    find('[data-slit-distance]').textContent=mounted?format(state.distanceCm/100)+' m':'—';
    distanceInput.disabled=!mounted;
    distanceInput.value=mounted?String(state.distanceCm/100):'';
    coordinate.disabled=!mounted;
    coordinate.value=String(state.probeUm/1000);
    find('[data-slit-intensity]').textContent=optics?format(optics.intensity):'—';
    for (const [key,node] of Object.entries(guides)) {
      node.hidden=state[key]===null||Math.abs(state[key])>visible*1000;
      if (!node.hidden) node.style.left=probePercent(state[key])+'%';
    }
    find('[data-slit-edge=left]').textContent='−'+format(visible)+' mm';
    find('[data-slit-edge=right]').textContent='+'+format(visible)+' mm';
    action('mark').disabled=!optics||state.secondUm!==null;
    action('clear').disabled=state.firstUm===null;
    const info=!mounted||state.apertureUm===null?messages.install:!state.lamp?messages.dark:
      state.secondUm!==null?messages.ready:
      optics.scaleUm>extent*1000+tolerance?messages.outside:
      state.firstUm===null
        ? (single?['Tìm một trong hai vân tối sát vân trung tâm.','Find either dark fringe next to the central region.']:['Dò tâm một vân sáng rồi đánh dấu.','Find the centre of a bright fringe and mark it.'])
        : (single?messages.opposite:messages.adjacent);
    const description=state.firstUm===null?t(info):formatMm(state.firstUm)+(state.secondUm===null?'':', '+formatMm(state.secondUm))+' · '+t(info);
    if (feedback.textContent!==description) feedback.textContent=description;
    draw(optics,state.wavelengthNm);
  }

  function pointerValue(event,tool) {
    const rect=track[tool].getBoundingClientRect();
    const percent=100*(event.clientX-rect.left)/rect.width;
    if (tool==='distance') return clamp(Math.round((percent-30)/2)*10,50,300);
    return clamp(Math.round((percent-50)*20*visible/pitch)*pitch,-visible*1000,visible*1000);
  }

  host.addEventListener('change', event=>{
    const target=event.target;
    if (target.matches('[data-slit-plate]')) dispatch({type:'plate',value:target.value?Number(target.value):null});
    if (target.matches('[data-slit-wavelength]')) dispatch({type:'wavelength',value:Number(target.value)});
    if (target===coordinate) {
      const value=target.value!=='' ? Number(target.value)*1000 : NaN;
      if (Number.isFinite(value)) dispatch({type:'probe',value:Math.round(value/pitch)*pitch});
      paint();
    }
    if (target===distanceInput) {
      if (Number.isFinite(target.valueAsNumber)) dispatch({type:'distance',value:Math.round(target.valueAsNumber*10)*10});
      paint();
    }
    if (target===zoom) {
      visible=Number(zoom.value);
      paint();
    }
  },{signal});
  host.addEventListener('click', event=>{
    const type=event.target.closest('[data-slit-action]')?.dataset.slitAction;
    if(type) dispatch({type});
  },{signal});
  host.addEventListener('keydown', event=>{
    const tool=event.target.dataset.slitTool;
    if(!tool || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const distance=tool==='distance';
    const [min,max]=distance?[50,300]:[-extent*1000,extent*1000];
    const direction=['ArrowRight','ArrowUp'].includes(event.key)?1:-1;
    const current=getState()[distance?'distanceCm':'probeUm'];
    const value=event.key==='Home'?(distance?min:0):event.key==='End'?max:clamp(current+direction*(distance?10:event.shiftKey?100:pitch),min,max);
    dispatch({type:tool,value});
  },{signal});
  host.addEventListener('pointerdown', event=>{
    const target=event.target.closest('[data-slit-tool]');
    if (!target || drag || event.button!==0) return;
    drag={tool:target.dataset.slitTool,pointer:event.pointerId};
    target.setPointerCapture(event.pointerId);
  },{signal});
  host.addEventListener('pointermove', event=>{
    if (event.pointerId!==drag?.pointer) return;
    drag.preview=pointerValue(event,drag.tool);
    paint();
  },{signal});
  function finish(event,commit) {
    if (event.pointerId!==drag?.pointer) return;
    const {tool,preview}=drag;
    drag=null;
    if (commit && preview!==undefined) dispatch({type:tool,value:preview});
    paint();
  }
  host.addEventListener('pointerup',event=>finish(event,true),{signal});
  for (const type of ['pointercancel','lostpointercapture']) host.addEventListener(type,event=>finish(event,false),{signal});
  paint();
  return {paint,destroy:()=>lifecycle.abort()};
}

const distance={key:'distanceM',label:['Khoảng cách màn','Screen distance'],unit:'m'};
const commonColumns=[
  {key:'wavelengthNm',label:['Bước sóng','Wavelength'],unit:'nm'},
  {key:'leftMm',label:['Mốc bên trái','Left mark'],unit:'mm'},
  {key:'rightMm',label:['Mốc bên phải','Right mark'],unit:'mm'}
];

function definePractice(id,name,prompt,task,limits,columns) {
  return Object.freeze({id,name,prompt,task,limitations:limits,columns,initial,
    validate:state=>validState(id,state),apply:(state,action)=>update(id,state,action),measure:state=>measure(id,state),
    validateReading(state,values) {
      const expected=measure(id,state);
      return !!expected&&!!values&&columns.every(({key})=>expected[key]===values[key]);
    },
    mount:(host,environment)=>mount(host,environment,id)});
}

export const youngPractice=definePractice('young',['Giao thoa khe Young',"Young's double-slit interference"],
  ['Lắp bản hai khe, đưa màn tới vị trí đo rồi đánh dấu hai vân sáng liền kề bằng đầu dò.', 'Fit a double-slit plate, position the screen, and mark two adjacent bright fringes with the probe.'],
  ['Giữ bước sóng và bản khe. Kéo màn tới ba vị trí và đo khoảng vân ở mỗi vị trí. Sau đó thay bản khe và so sánh.', 'Keep the wavelength and plate fixed. Place the screen at three distances and measure the fringe spacing at each. Then change the plate and compare.'],
  ['Dùng hai khe hẹp kết hợp, góc nhỏ và đầu dò chia vạch đến 0,01 mm. Bỏ qua bề rộng từng khe và bao nhiễu xạ.', 'The model uses narrow coherent slits, small angles and a probe with 0.01 mm graduations. It ignores finite slit width and the diffraction envelope.'],
  [distance,{key:'spacingMm',label:['Khoảng vân đo được','Measured fringe spacing'],unit:'mm'},
    {key:'apertureMm',label:model.young.name,unit:'mm'},...commonColumns]);

export const diffractionPractice=definePractice('diffraction',['Nhiễu xạ một khe','Single-slit diffraction'],
  ['Lắp bản một khe và màn, sau đó dò hai vân tối sát vân sáng trung tâm ở hai phía.', 'Fit a single-slit plate and screen, then find the first dark fringe on either side of the central bright region.'],
  ['Giữ bước sóng và khoảng cách màn. Lần lượt đo nửa bề rộng vân giữa cho các bản khe khác nhau để so sánh tích của nó với độ rộng khe.', 'Keep the wavelength and screen distance fixed. Measure the central half-width for different slit plates and compare its product with the slit width.'],
  ['Nhiễu xạ Fraunhofer ở góc nhỏ. Vạch đầu dò cách 0,01 mm; bề rộng vân giữa lấy từ hai mốc tối trên màn.', 'Small-angle Fraunhofer diffraction. Probe graduations are 0.01 mm; the central width is obtained from the two dark marks.'],
  [{key:'apertureMm',label:model.diffraction.name,unit:'mm'},{key:'halfWidthMm',label:['Nửa rộng vân giữa','Central half-width'],unit:'mm'},
    distance,{key:'centralWidthMm',label:['Bề rộng vân giữa','Central width'],unit:'mm'},...commonColumns]);
