import {evaluate} from '../models.js?v=74';

const planeSize = {width:560,height:300};
const gravity = 9.81;
const railEnd = 5;
const phaseValues = ['setup','running','sampled','missed'];
const copy = {
  invalid:['Thao tác nằm ngoài giới hạn của bàn đo.','That action is outside the bench limits.'],
  dropSetup:['Gắn vật, khóa nhả và cổng quang trước khi thả.','Fit the test mass, release latch and photogate before dropping.'],
  cartSetup:['Đặt hai xe, lắp hai bộ phóng, bộ đệm và hai đầu dò trước khi thả.','Fit both carts, both launchers, bumpers and both detector heads before releasing.'],
  dropAim:['Đặt cổng quang tại vạch thả hoặc thấp hơn.','Place the photogate at or below the release mark.'],
  cartAim:['Đặt đầu dò A bên trái đầu dò B.','Set detector A to the left of detector B.'],
  energyReady:['Thả vật để cổng quang chốt độ cao, thời gian và tốc độ.','Release the mass to capture height, time and speed at the photogate.'],
  collisionReady:['Thả hai xe. Hai đầu dò cần bao quanh điểm va chạm.','Release both carts. The detector heads must bracket the point of contact.'],
  measuring:['Thiết bị đang thu số đo.','The instruments are acquiring the reading.'],
  sampled:['Đã chốt số đọc. Có thể ghi vào sổ tay.','The reading is latched and can be recorded.'],
  separating:['Hai xe không tiến lại gần nhau. Hãy chỉnh vận tốc rồi thử lại.','The carts are not approaching. Adjust their velocities and try again.'],
  bumper:['Xe chạm chốt cuối ray trước khi gặp nhau.','A cart reached the end stop before the carts met.'],
  outside:['Va chạm nằm ngoài vùng ghi. Dời hai đầu dò về hai phía của vạch đánh dấu rồi thử lại.','The contact was outside the capture zone. Move the detectors to either side of the contact mark and try again.']
};
const parts = {
  mass:['Gắn vật thử','Fit test mass'],latch:['Gắn khóa nhả','Fit release latch'],
  cart1:['Đặt xe 1','Place cart 1'],cart2:['Đặt xe 2','Place cart 2'],
  launcher1:['Gắn bộ phóng 1','Fit launcher 1'],launcher2:['Gắn bộ phóng 2','Fit launcher 2'],buffers:['Gắn bộ đệm','Fit bumpers']
};
const formatColumn = (key,label,unit) => ({key,label,unit});
const field = (min,max,step,initial,label,unit) => ({min,max,step,initial,label,unit});
const dropFields = {
  massKg:field(.01,50,.01,1,['Khối lượng vật','Test mass'],'kg'),
  releaseM:field(.1,100,.05,10,['Độ cao thả','Release height'],'m'),
  gateM:field(0,100,.05,4,['Độ cao cổng quang','Photogate height'],'m'),
};
const cartFields = {
  mass1Kg:field(.05,30,.01,1,['Khối lượng xe 1','Cart 1 mass'],'kg'),
  mass2Kg:field(.05,30,.01,2,['Khối lượng xe 2','Cart 2 mass'],'kg'),
  before1Ms:field(-25,25,.02,3,['Vận tốc đầu xe 1','Cart 1 launch velocity'],'m/s'),
  before2Ms:field(-25,25,.02,-1,['Vận tốc đầu xe 2','Cart 2 launch velocity'],'m/s'),
  restitution:field(0,1,.1,1,['Hệ số hồi phục bộ đệm','Bumper coefficient of restitution'],''),
  gateA:field(-4.5,4.5,.1,-1,['Vị trí đầu dò A','Detector A position'],'m'),
  gateB:field(-4.5,4.5,.1,1,['Vị trí đầu dò B','Detector B position'],'m'),
};

const definitions = {
  energy:{
    id:'energy',name:['Cơ năng','Mechanical energy'],
    prompt:['Gắn vật và khóa nhả, sau đó kéo cổng quang đến độ cao muốn đo.','Fit the mass and latch, then slide the photogate to the height you want to measure.'],
    task:['Giữ độ cao thả và khối lượng. Đo ở ít nhất năm độ cao từ lúc thả đến sát mặt đất. So sánh tổng động năng và thế năng, sau đó đổi khối lượng rồi đo lại.','Keep the release height and mass fixed. Measure at five heights from release to just above the ground. Compare the sum of kinetic and potential energy, then change the mass and repeat.'],
    limitations:['Vật thả từ nghỉ, g = 9,81 m/s². Bỏ qua lực cản. Vạch 0 m lấy số đo ngay trước tiếp xúc. Tốc độ hình động có thể khác đồng hồ đo.','The mass starts from rest, with g = 9.81 m/s² and no drag. The 0 m mark samples immediately before contact. Animation speed may differ from the measuring clock.'],
    parts:['mass','latch'],fields:dropFields,markers:['releaseM','gateM'],
    columns:[
      formatColumn('heightM',['Độ cao đo','Measured height'],'m'),
      formatColumn('kineticJ',['Động năng','Kinetic energy'],'J'),
      formatColumn('potentialJ',['Thế năng','Potential energy'],'J'),
      formatColumn('totalJ',['Cơ năng','Mechanical energy'],'J'),
      formatColumn('timeS',['Thời gian rơi','Fall time'],'s'),
      formatColumn('speedMs',['Tốc độ','Speed'],'m/s'),
      formatColumn('releaseM',dropFields.releaseM.label,'m'),
      formatColumn('massKg',dropFields.massKg.label,'kg')
    ],
  },
  collision:{
    id:'collision',name:['Va chạm & động lượng','Collision and momentum'],
    prompt:['Lắp hai xe và bộ phóng trên ray. Đặt hai đầu dò bao quanh điểm va chạm để ghi vận tốc ngay trước và sau khi tiếp xúc.','Fit both carts and launchers on the rail. Place the two detector heads around the contact point to capture velocities immediately before and after impact.'],
    task:['Giữ khối lượng và vận tốc phóng. So sánh động lượng và động năng với bộ đệm e = 1, e = 0 và một giá trị trung gian. Nếu đầu dò bỏ lỡ va chạm, dựa vào dấu trên ray để dời vùng ghi rồi đo lại.','Keep masses and launch velocities fixed. Compare momentum and kinetic energy with bumpers at e = 1, e = 0 and an intermediate value. If the detectors miss the contact, use the contact mark on the rail to reposition them and repeat.'],
    limitations:['Ray ngang lí tưởng có chốt ở −5 m và +5 m. Các vạch vị trí dùng hai mặt tiếp xúc của xe. Đầu dò đo tại thời điểm va chạm, trước mọi tương tác với chốt. Quy ước chiều sang phải là dương.','The ideal rail has end stops at −5 m and +5 m. Position marks refer to the two contact faces. The detectors sample at impact, before either cart hits an end stop. Rightward velocities are positive.'],
    parts:['cart1','cart2','launcher1','launcher2','buffers'],fields:cartFields,markers:['gateA','gateB'],
    columns:[
      formatColumn('restitution',cartFields.restitution.label,''),
      formatColumn('lostJ',['Động năng giảm','Kinetic energy lost'],'J'),
      formatColumn('before1Ms',cartFields.before1Ms.label,'m/s'),
      formatColumn('before2Ms',cartFields.before2Ms.label,'m/s'),
      formatColumn('after1Ms',['Vận tốc sau xe 1','Cart 1 final velocity'],'m/s'),
      formatColumn('after2Ms',['Vận tốc sau xe 2','Cart 2 final velocity'],'m/s'),
      formatColumn('pBefore',['Động lượng trước','Initial momentum'],'kg·m/s'),
      formatColumn('pAfter',['Động lượng sau','Final momentum'],'kg·m/s'),
      formatColumn('kBeforeJ',['Động năng trước','Initial kinetic energy'],'J'),
      formatColumn('kAfterJ',['Động năng sau','Final kinetic energy'],'J'),
      formatColumn('timeS',['Thời điểm va chạm','Contact time'],'s'),
      formatColumn('impactM',['Vị trí va chạm','Contact position'],'m'),
      formatColumn('mass1Kg',cartFields.mass1Kg.label,'kg'),
      formatColumn('mass2Kg',cartFields.mass2Kg.label,'kg')
    ],
  }
};

const plain = value => value !== null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const rounded = (value,digits=3) => Number(value.toFixed(digits)) || 0;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const onGrid = (value,def) => Number.isFinite(value) && value>=def.min && value<=def.max &&
  Math.abs((value-def.min)/def.step-Math.round((value-def.min)/def.step))<1e-7;
const grid = (value,def) => rounded(clamp(def.min+Math.round((value-def.min)/def.step)*def.step,def.min,def.max),4);
const bumperTime = (position,speed) => speed ? (Math.sign(speed)*railEnd-position)/speed : Infinity;

function initial(def) {
  return {
    fitted:Object.fromEntries(def.parts.map(key=>[key,false])),
    markerSet:Object.fromEntries(def.markers.map(key=>[key,def.id==='energy'&&key==='releaseM'])),
    settings:Object.fromEntries(Object.entries(def.fields).map(([key,def])=>[key,def.initial])),
    phase:'setup'
  };
}

function readiness(def,state) {
  if (!def.parts.every(key=>state.fitted[key]) || !def.markers.every(key=>state.markerSet[key])) {
    return def.id==='energy'?'dropSetup':'cartSetup';
  }
  const s=state.settings;
  if (def.id==='energy' && s.gateM>s.releaseM) return 'dropAim';
  if (def.id==='collision' && s.gateA>=s.gateB) return 'cartAim';
  return null;
}

export function energyCapture(s) {
  const time=Math.sqrt(2*(s.releaseM-s.gateM)/gravity);
  const result=evaluate('energy',{m:s.massKg,h0:s.releaseM,t:time});
  return {time,position:s.gateM,outcome:'sampled',result};
}

export function collisionCapture(s) {
  const {before1Ms:v1,before2Ms:v2,mass1Kg:m1,mass2Kg:m2,restitution:e}=s;
  const stop=Math.min(bumperTime(-3,v1),bumperTime(3,v2));
  const contact=v1>v2?6/(v1-v2):Infinity;
  if (!Number.isFinite(contact)) return {time:Math.min(stop,2),position:null,outcome:'separating'};
  if (stop<=contact) return {time:stop,position:null,outcome:'bumper'};
  const position=-3+v1*contact;
  const result=evaluate('collision',{m1,m2,v1,v2,e,t:contact});
  return {time:contact,position,outcome:position>=s.gateA && position<=s.gateB?'sampled':'outside',result};
}

const capture = (def,state) => def.id==='energy'?energyCapture(state.settings):collisionCapture(state.settings);

function visualEnd(def,plan) {
  if (def.id!=='collision'||!plan.result) return plan.time;
  return plan.time+Math.min(.45,bumperTime(plan.position,plan.result.out1),bumperTime(plan.position,plan.result.out2));
}

function valid(def,state) {
  if (!plain(state) || Object.keys(state).length!==4 || !phaseValues.includes(state.phase) ||
      !plain(state.fitted) || Object.keys(state.fitted).length!==def.parts.length ||
      !def.parts.every(key=>Object.hasOwn(state.fitted,key) && typeof state.fitted[key]==='boolean') ||
      !plain(state.markerSet) || Object.keys(state.markerSet).length!==def.markers.length ||
      !def.markers.every(key=>Object.hasOwn(state.markerSet,key) && typeof state.markerSet[key]==='boolean') ||
      !plain(state.settings) || Object.keys(state.settings).length!==Object.keys(def.fields).length ||
      !Object.entries(def.fields).every(([key,setting])=>onGrid(state.settings[key],setting))) return false;
  if (def.id==='energy' && (state.fitted.latch&&!state.fitted.mass || !state.markerSet.releaseM)) return false;
  if (def.id==='collision' && (state.fitted.launcher1&&!state.fitted.cart1 || state.fitted.launcher2&&!state.fitted.cart2 ||
      state.fitted.buffers&&!(state.fitted.cart1&&state.fitted.cart2))) return false;
  if (state.phase==='setup') return true;
  if (readiness(def,state)) return false;
  if (state.phase==='running') return true;
  return (capture(def,state).outcome==='sampled')===(state.phase==='sampled');
}

function apply(def,state,action) {
  const reject=key=>({message:copy[key]});
  if (!valid(def,state)||!plain(action)) return reject('invalid');
  if (state.phase==='running') {
    if(action.type!=='finish') return reject('measuring');
    const plan=capture(def,state);
    if (action.elapsedS!==plan.time) return reject('measuring');
    return {state:{...state,phase:plan.outcome==='sampled'?'sampled':'missed'},message:copy[plan.outcome]};
  }
  const change=patch=>({state:{...state,...patch,phase:'setup'}});
  switch (action.type) {
    case 'fit': {
      const part=action.part;
      if (!def.parts.includes(part)||state.fitted[part]) break;
      if (part==='latch'&&!state.fitted.mass) return reject('dropSetup');
      if (part==='launcher1'&&!state.fitted.cart1 || part==='launcher2'&&!state.fitted.cart2 ||
         part==='buffers'&&!(state.fitted.cart1&&state.fitted.cart2)) return reject('cartSetup');
      return change({fitted:{...state.fitted,[part]:true}});
    }
    case 'mount':
      if (def.markers.includes(action.key)&&!state.markerSet[action.key]) {
        return change({markerSet:{...state.markerSet,[action.key]:true}});
      }
      break;
    case 'setting':
      if (Object.hasOwn(def.fields,action.key)&&onGrid(action.value,def.fields[action.key]) &&
          (!def.markers.includes(action.key)||state.markerSet[action.key])) {
        return change({settings:{...state.settings,[action.key]:action.value}});
      }
      break;
    case 'start': {
      const issue=readiness(def,state);
      return issue?reject(issue):{state:{...state,phase:'running'}};
    }
  }
  return reject('invalid');
}

function observe(def,state) {
  if (!valid(def,state)||state.phase!=='sampled') return null;
  const s=state.settings, plan=capture(def,state), model=plan.result;
  if (def.id==='energy') return {heightM:s.gateM,kineticJ:rounded(model.k),potentialJ:rounded(model.u),totalJ:rounded(model.total),
    timeS:rounded(model.t),speedMs:rounded(model.v),releaseM:s.releaseM,massKg:s.massKg};
  const afterP=s.mass1Kg*model.out1+s.mass2Kg*model.out2;
  const afterK=.5*(s.mass1Kg*model.out1**2+s.mass2Kg*model.out2**2);
  return {restitution:s.restitution,lostJ:rounded(Math.max(0,model.k0-afterK)),before1Ms:s.before1Ms,before2Ms:s.before2Ms,
    after1Ms:rounded(model.out1),after2Ms:rounded(model.out2),pBefore:rounded(model.momentum),pAfter:rounded(afterP),
    kBeforeJ:rounded(model.k0),kAfterJ:rounded(afterK),timeS:rounded(plan.time),impactM:rounded(plan.position),
    mass1Kg:s.mass1Kg,mass2Kg:s.mass2Kg};
}

const colX=metres=>280+44*metres;
const dropY=(metres,span)=>248-210*metres/span;
export const dropSpan = s => {
  const high=Math.max(s.releaseM,s.gateM);
  return [1,2,5,10,20,50,100].find(candidate=>high<=candidate) ?? 100;
};

function towerMarkup() {
  return '<svg viewBox="0 0 560 300" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="mechanical-base" d="M168 248h224l25 14v7H143v-7z"/>' +
    '<path class="mechanical-post" d="M211 34h19v213h-19zM322 34h13v213h-13z"/>' +
    '<path class="mechanical-rail" d="M248 35v211"/><g data-mech-ruler class="mechanical-ruler"></g>' +
    '<g data-mech-latch class="mechanical-launcher"><path d="M232 -13h24v26h-24m2-13h28" /></g>' +
    '<g data-mech-gate="gateM" class="mechanical-sensor"><path d="M227 -9h13m22 0h74M227 9h13m22 0h74M232 -8V8M325 -8v16m0-8h66"/><path class="mechanical-beam" d="M239 0h86"/></g>' +
    '<g data-mech-vehicle="mass" class="mechanical-mass"><circle cx="250" cy="0" r="13"/><circle cx="246" cy="-4" r="4" class="mechanical-glint"/></g>' +
    '</svg>';
}

function cartMarkup() {
  const ticks=Array.from({length:11},(_,i)=>i-5).map(mark=>'<path d="M'+colX(mark)+' 156v9"/><text x="'+colX(mark)+'" y="185">'+mark+'</text>').join('');
  return '<svg viewBox="0 0 560 300" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="mechanical-base" d="M71 227h418l16 15v6H55v-6z"/><path class="mechanical-post" d="M99 158h15v70H99zM446 158h15v70h-15z"/>' +
    '<path class="mechanical-rail" d="M59 150h442m-442-15v26m442-26v26"/>' +
    '<g class="mechanical-ruler" text-anchor="middle">'+ticks+'<text x="514" y="185">m</text></g>' +
    '<rect data-mech-zone class="mechanical-zone" x="0" y="66" width="0" height="73" rx="8"/>' +
    '<path class="mechanical-sensor" data-mech-gate="gateA" d="M0 71v52m-9-43h18"/>' +
    '<path class="mechanical-sensor" data-mech-gate="gateB" d="M0 71v52m-9-43h18"/>' +
    '<path class="mechanical-contact" data-mech-contact d="M0 105v43m-7-33h14"/>' +
    '<path class="mechanical-launcher" data-mech-cart-launcher="launcher1" d="M67 142v-31h16v28m-10-16h19"/>' +
    '<path class="mechanical-launcher" data-mech-cart-launcher="launcher2" d="M493 142v-31h-16v28m10-16h-19"/>' +
    '<g data-mech-vehicle="cart1" class="mechanical-cart"><rect x="-47" y="111" width="46" height="23" rx="5"/><path data-mech-buffer d="M0 114v16"/><circle cx="-33" cy="139" r="7"/><circle cx="-13" cy="139" r="7"/></g>' +
    '<g data-mech-vehicle="cart2" class="mechanical-cart"><rect x="1" y="111" width="46" height="23" rx="5"/><path data-mech-buffer d="M0 114v16"/><circle cx="13" cy="139" r="7"/><circle cx="33" cy="139" r="7"/></g>' +
    '</svg>';
}

function render(def,t) {
  const drop=def.id==='energy';
  const attachLabels={gateM:['Lắp cổng quang','Fit photogate'],gateA:['Lắp đầu dò A','Fit detector A'],gateB:['Lắp đầu dò B','Fit detector B']};
  const markerSymbols={releaseM:'↕',gateM:'G',gateA:'A',gateB:'B'};
  const place=Object.keys(attachLabels).filter(key=>def.markers.includes(key));
  const tray=def.parts.map(part=>'<button type="button" data-mech-fit="'+part+'">'+t(parts[part])+'</button>').join('')+
    place.map(key=>'<button type="button" data-mech-mount="'+key+'">'+t(attachLabels[key])+'</button>').join('');
  const fields=Object.entries(def.fields).map(([key,field])=>'<label>'+t(field.label)+(field.unit?' <small>'+field.unit+'</small>':'')+
    '<input type="number" data-mech-setting="'+key+'" min="'+field.min+'" max="'+field.max+'" step="'+field.step+'"></label>').join('');
  const handles=def.markers.map(key=>'<button type="button" data-mech-marker="'+key+'" role="slider" '+
    (drop?'aria-orientation="vertical" ':'')+'aria-label="'+t(def.fields[key].label)+'">'+markerSymbols[key]+'</button>').join('');
  return '<section class="mechanical-events-apparatus" aria-label="'+t(def.name)+'"><div class="mechanical-events-parts">'+tray+'</div>'+
    '<div class="mechanical-events-board" data-mech-board data-kind="'+def.id+'">'+(drop?towerMarkup():cartMarkup())+handles+'</div>'+
    '<div class="mechanical-events-controls">'+fields+'</div>'+
    '<button type="button" class="practice-primary" data-mech-release>'+t(drop?['Thả vật','Release mass']:['Thả hai xe','Release both carts'])+'</button>'+
    '<p class="mechanical-events-status" data-mech-status role="status"></p>'+
    '<output class="mechanical-events-clock" data-mech-clock aria-label="'+t(['Đồng hồ thu số đo','Acquisition clock'])+'">—</output></section>';
}

function mount(def,host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}) {
  const win=host.ownerDocument.defaultView, life=new win.AbortController(), opts={signal:life.signal};
  const drop=def.id==='energy';
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  host.innerHTML=render(def,t);
  const q=selector=>host.querySelector(selector);
  const board=q('[data-mech-board]'), status=q('[data-mech-status]'), clock=q('[data-mech-clock]');
  const fields=[...host.querySelectorAll('[data-mech-setting]')], markers=[...host.querySelectorAll('[data-mech-marker]')];
  const fit=[...host.querySelectorAll('[data-mech-fit]')], mountFields=[...host.querySelectorAll('[data-mech-mount]')];
  const carts=drop?null:[q('[data-mech-vehicle=cart1]'),q('[data-mech-vehicle=cart2]')];
  const mass=drop?q('[data-mech-vehicle=mass]'):null;
  const ruler=drop?q('[data-mech-ruler]'):null;
  const gates=Object.fromEntries(def.markers.filter(key=>key!=='releaseM').map(key=>[key,q('[data-mech-gate='+key+']')]));
  const place=(object,transform)=>object.setAttribute('transform',transform);
  const visible=(element,show)=>element.style.display=show?'':'none';
  let drag=null,animation=0,active=false,spanDisplayed=null,visualTime=0;
  const write=(element,value)=>{if(element.textContent!==value) element.textContent=value;};

  function showMarkers(state) {
    const s=state.settings, span=drag?.span??(drop?dropSpan(s):null);
    if (drop && span!==spanDisplayed) {
      const marks=Array.from({length:6},(_,index)=>span*index/5);
      ruler.innerHTML=marks.map(value=>'<g transform="translate(0 '+dropY(value,span)+')"><path d="M195 0h16"/><text x="187" y="5" text-anchor="end">'+format.format(value)+'</text></g>').join('')+'<text x="192" y="23" text-anchor="end">m</text>';
      spanDisplayed=span;
    }
    for (const marker of markers) {
      const key=marker.dataset.mechMarker, value=drag?.key===key?drag.value:s[key];
      const field=def.fields[key];
      const x=drop?(key==='releaseM'?280:391):colX(value);
      const y=drop?dropY(value,span):key==='gateA'?53:126;
      marker.hidden=!state.markerSet[key];
      marker.style.left=x/planeSize.width*100+'%';
      marker.style.top=y/planeSize.height*100+'%';
      marker.setAttribute('aria-valuemin',field.min);
      marker.setAttribute('aria-valuemax',field.max);
      marker.setAttribute('aria-valuenow',value);
      marker.setAttribute('aria-valuetext',format.format(value)+' m');
      if (gates[key]) {
        visible(gates[key],state.markerSet[key]);
        place(gates[key],drop?'translate(0 '+y+')':'translate('+x+' 0)');
      }
    }
    if (drop) {
      const release=drag?.key==='releaseM'?drag.value:s.releaseM;
      const latch=q('[data-mech-latch]');
      visible(latch,state.fitted.latch);
      place(latch,'translate(0 '+dropY(release,span)+')');
      return span;
    }
    const zone=q('[data-mech-zone]');
    const gateA=drag?.key==='gateA'?drag.value:s.gateA, gateB=drag?.key==='gateB'?drag.value:s.gateB;
    visible(zone,state.markerSet.gateA&&state.markerSet.gateB&&gateA<gateB);
    zone.setAttribute('x',colX(gateA));
    zone.setAttribute('width',Math.max(0,colX(gateB)-colX(gateA)));
    return null;
  }

  function draw(state,time=0,plan=null) {
    visualTime=time;
    const s=state.settings, span=showMarkers(state);
    if (drop) {
      const release=drag?.key==='releaseM'?drag.value:s.releaseM;
      visible(mass,state.fitted.mass);
      place(mass,'translate(0 '+dropY(Math.max(s.gateM<=release?s.gateM:0,release-gravity*time*time/2),span)+')');
    } else {
      const after=Boolean(plan?.result)&&time>=plan.time;
      const elapsed=after?time-plan.time:0;
      const first=after?plan.position+plan.result.out1*elapsed:-3+s.before1Ms*time;
      const second=after?plan.position+plan.result.out2*elapsed:3+s.before2Ms*time;
      visible(carts[0],state.fitted.cart1);
      visible(carts[1],state.fitted.cart2);
      place(carts[0],'translate('+colX(first)+' 0)');
      place(carts[1],'translate('+colX(second)+' 0)');
      for (const buffer of host.querySelectorAll('[data-mech-buffer]')) visible(buffer,state.fitted.buffers);
      for (const key of ['launcher1','launcher2']) visible(q('[data-mech-cart-launcher='+key+']'),state.fitted[key]);
      const contact=q('[data-mech-contact]');
      visible(contact,Boolean(plan&&plan.position!==null&&time>=plan.time));
      if(plan?.position!==null&&plan?.position!==undefined) place(contact,'translate('+colX(plan.position)+' 0)');
    }
    write(clock,plan?format.format(rounded(Math.min(time,plan.time)))+' s':'—');
  }

  function animate(state,plan) {
    active=true;
    const reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const end=visualEnd(def,plan);
    const start=labTime.performance.now(), length=reduce?10:clamp(end*470,1000,1550);
    const frame=now=>{
      if(!active) return;
      const progress=clamp((now-start)/length,0,1);
      if(!reduce||progress===1) draw(state,end*progress,plan);
      if(progress<1) animation=labTime.requestAnimationFrame(frame);
      else {
        active=false;
        dispatch({type:'finish',elapsedS:plan.time});
      }
    };
    animation=labTime.requestAnimationFrame(frame);
  }

  function paint(state) {
    const running=state.phase==='running';
    if(!running&&active){labTime.cancelAnimationFrame(animation);active=false;}
    for (const button of fit) button.disabled=running||state.fitted[button.dataset.mechFit];
    for (const button of mountFields) button.disabled=running||state.markerSet[button.dataset.mechMount];
    for (const field of fields) {
      const key=field.dataset.mechSetting;
      field.disabled=running||(def.markers.includes(key)&&!state.markerSet[key]);
      field.value=state.settings[key];
    }
    for (const marker of markers) marker.disabled=running;
    q('[data-mech-release]').disabled=running;
    if (state.phase==='setup') {
      draw(state);
      write(status,t(copy[readiness(def,state)??(drop?'energyReady':'collisionReady')]));
      return;
    }
    const plan=capture(def,state);
    if(running) {
      if(!active) {
        draw(state,0,plan);
        animate(state,plan);
      }
      write(status,t(copy.measuring));
    } else {
      draw(state,visualEnd(def,plan),plan);
      write(status,t(copy[plan.outcome]));
    }
  }

  function update(key,value) {
    dispatch({type:'setting',key,value});
  }
  host.addEventListener('change',event=>{
    const key=event.target.dataset.mechSetting;
    if (key) {
      const value=event.target.value.trim();
      update(key,value?Number(value):null);
      event.target.value=getState().settings[key];
    }
  },opts);
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.mechFit) dispatch({type:'fit',part:button.dataset.mechFit});
    if(button.dataset.mechMount) dispatch({type:'mount',key:button.dataset.mechMount});
    if(button.hasAttribute('data-mech-release')) dispatch({type:'start'});
  },opts);
  host.addEventListener('keydown',event=>{
    const key=event.target.dataset.mechMarker;
    if (!key||!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const state=getState(),field=def.fields[key],old=state.settings[key];
    const offset=['ArrowUp','ArrowRight'].includes(event.key)?1:-1;
    update(key,event.key==='Home'?field.min:event.key==='End'?field.max:grid(old+offset*field.step*(event.shiftKey?10:1),field));
  },opts);
  host.addEventListener('pointerdown',event=>{
    const marker=event.target.closest('[data-mech-marker]');
    if(!marker||marker.disabled||drag||event.button!==0) return;
    event.preventDefault();
    marker.focus({preventScroll:true});
    const key=marker.dataset.mechMarker, settings=getState().settings;
    drag={key,pointer:event.pointerId,value:settings[key],span:drop?dropSpan(settings):null};
    marker.setPointerCapture(event.pointerId);
  },opts);
  host.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.pointer) return;
    const rect=board.getBoundingClientRect();
    const x=(event.clientX-rect.left)*planeSize.width/rect.width;
    const y=(event.clientY-rect.top)*planeSize.height/rect.height;
    drag.value=grid(drop?(248-y)*drag.span/210:(x-280)/44,def.fields[drag.key]);
    draw(getState());
  },opts);
  function clearDrag(event,commit) {
    if(event.pointerId!==drag?.pointer) return;
    const {key,value}=drag;
    drag=null;
    if(commit && value!==getState().settings[key]) update(key,value);
    else paint(getState());
  }
  host.addEventListener('pointerup',event=>clearDrag(event,true),opts);
  host.addEventListener('pointercancel',event=>clearDrag(event,false),opts);
  host.addEventListener('lostpointercapture',event=>clearDrag(event,false),opts);
  return {paint,getVisualTime:()=>visualTime,destroy(){active=false;labTime.cancelAnimationFrame(animation);life.abort();}};
}

function practice(def) {
  return {...def,initial:()=>initial(def),validate:state=>valid(def,state),apply:(state,action)=>apply(def,state,action),
    measure:state=>observe(def,state),mount:(host,api)=>mount(def,host,api),
    validateReading(state,row) {
      const expected=observe(def,state);
      return expected!==null && plain(row) && Object.keys(row).length===def.columns.length &&
        def.columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]);
    }};
}
export const energyPractice=practice(definitions.energy);
export const collisionPractice=practice(definitions.collision);
