import {collisionCapture, dropSpan, energyCapture} from './mechanical-events-practice.js?v=102';
import {catchObservation} from './pendulum-catcher-practice.js?v=102';

const gravity = 9.81;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const quantize = (value,step,min,max) => Number(clamp(Math.round(value/step)*step,min,max).toFixed(3));

function workshop({THREE,group,tag}) {
  const material = (color,options={}) => new THREE.MeshStandardMaterial({color,roughness:.68,...options});
  const palette = {
    base:material(0x203d4d),
    enamel:material(0xdae8e9),
    alloy:material(0xa3c3cd,{metalness:.33,roughness:.46}),
    dark:material(0x274653),
    teal:material(0x078575),
    blue:material(0x176ba8),
    yellow:material(0xed9e25),
    orange:material(0xd45f3f),
    violet:material(0x8556a9),
    beam:new THREE.MeshBasicMaterial({color:0x35d4c8,toneMapped:false})
  };
  const geometry = new THREE.BoxGeometry(1,1,1), cylinders = new Map();
  function mount(parent,shape,finish,x=0,y=0,z=0) {
    const mesh = new THREE.Mesh(shape,finish);
    mesh.position.set(x,y,z);
    mesh.castShadow = !finish.transparent;
    mesh.receiveShadow = !finish.transparent;
    parent.add(mesh);
    return mesh;
  }
  function box(parent,finish,width,height,depth,x=0,y=0,z=0) {
    const mesh = mount(parent,geometry,finish,x,y,z);
    mesh.scale.set(width,height,depth);
    return mesh;
  }
  function axis(parent,x=0,y=0,z=0) {
    const item = new THREE.Group();
    item.position.set(x,y,z);
    parent.add(item);
    return item;
  }
  function cylinder(parent,finish,radius,length,x,y,z) {
    const key=radius+'/'+length;
    if(!cylinders.has(key))cylinders.set(key,new THREE.CylinderGeometry(radius,radius,length,32));
    return mount(parent,cylinders.get(key),finish,x,y,z);
  }
  function platform(width,depth) {
    box(group,palette.base,width,.19,depth,0,-.005);
    box(group,palette.enamel,width-.15,.07,depth-.15,0,.119);
    for (const x of [-width*.43,width*.43]) {
      for (const z of [-depth*.35,depth*.35]) {
        cylinder(group,palette.alloy,.085,.02,x,.165,z);
      }
    }
  }
  function label(parent,text,w,h,x,y,z,options={}) {
    const canvas = document.createElement('canvas');
    const width=canvas.width=w<.4?176:512, height=canvas.height=Math.round(width*h/w);
    const ink = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const plate = mount(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
    plate.castShadow = false;
    plate.receiveShadow = false;
    if (options.flat) plate.rotation.x = -Math.PI/2;
    let last;
    if(options.mobile)tag?.(plate,()=>last&&options.mobile+' · '+last,{priority:2});
    const write = value => {
      if (value===last) return;
      last = value;
      ink.fillStyle = options.background??'#213b49';
      ink.fillRect(0,0,width,height);
      ink.fillStyle = options.foreground??'#eef8ff';
      ink.font = '700 '+Math.round(height*.63)+'px "Be Vietnam Pro",system-ui,sans-serif';
      ink.textAlign = 'center';
      ink.textBaseline = 'middle';
      ink.fillText(value,width/2,height*.53,width*.94);
      texture.needsUpdate = true;
    };
    write(text);
    return write;
  }
  return {palette,mount,box,axis,cylinder,platform,label};
}

function leverButton(api,kit,{id,x,z,title,action,finish}) {
  const {group,register,getState,dispatch,t} = api;
  const {axis,box,label,palette} = kit;
  const button = axis(group,x,.27,z);
  box(button,palette.base,1.12,.19,.68);
  const top = box(button,finish??palette.teal,.99,.15,.55,0,.127);
  label(button,t(title),.87,.27,0,.204,0,{flat:true,background:'#164e4a'});
  register(top,{id,down:()=>getState().phase!=='running',up:(_,event)=>{
    if (!event.moved) dispatch(action);
  }});
}

function dragAxis(api,object,id,{axis:dimension,read,coordinate,project,preview,commit,activate}) {
  const {register,getState,requestRender} = api;
  let offset=0;
  function move(point) {
    const value=project(point[dimension]-offset);
    preview(value);
    return value;
  }
  register(object,{
    id,
    down(point) {
      if (getState().phase==='running') return false;
      offset=point[dimension]-coordinate(read());
      return true;
    },
    move,
    up(point,event) {
      if (event.moved) {
        const value=move(point);
        preview(null);
        commit(value);
      } else activate?.();
      requestRender();
    },
    cancel() {
      preview(null);
      requestRender();
    }
  });
}

export function mountEnergy3D(api) {
  const {THREE,group,getState,dispatch,t,register,apparatus} = api;
  const kit=workshop(api);
  const {palette,box,axis,cylinder,platform,mount,label}=kit;
  platform(5.4,3.35);
  const tower=axis(group,-.38,0,-.26);
  for (const x of [-1.36,1.36]) {
    box(tower,palette.dark,.25,3.72,.27,x,2.01);
    box(tower,palette.alloy,.115,3.55,.07,x,2.03,.175);
    box(tower,palette.base,.57,.24,.61,x,.26);
    box(tower,palette.base,.33,.24,.43,x,3.87);
    cylinder(tower,palette.alloy,.068,.047,x,3.87,.222).rotation.x=Math.PI/2;
  }
  box(tower,palette.dark,2.95,.18,.35,0,3.91);
  box(tower,palette.dark,2.36,.19,.53,0,.28);
  const y0=.43, length=3.16;
  const axisY=(metres,span)=>y0+metres/span*length;
  const ruler=axis(tower,-1.63,0,.135);
  box(ruler,palette.enamel,.32,3.31,.055,0,2.015);
  const rulerNumbers=[];
  for (let n=0;n<=20;n++) {
    const large=n%4===0, y=axisY(n,20);
    box(ruler,palette.dark,large?.23:.12,.015,.012,.035,y,.037);
    if (large) rulerNumbers.push(label(ruler,'',.29,.158,-.32,y,.048,{background:'#254553'}));
  }
  const release=axis(tower,0,0,.22);
  box(release,palette.dark,1.18,.19,.62);
  box(release,palette.yellow,.89,.165,.53,.09,.123);
  // The moving latch rides the two uprights. Its knob and centre jaw
  // travel with the latch, including during the height preview.
  box(release,palette.alloy,2.72,.11,.14,0,.012,-.23);
  for(const x of [-1.36,1.36])box(release,palette.base,.295,.29,.46,x,0,-.22);
  box(release,palette.alloy,.47,.099,.115,.599,0,.296);
  cylinder(release,palette.dark,.145,.12,0,-.073,.31);
  cylinder(release,palette.alloy,.105,.028,.79,.208,.34);
  const releaseGrip=cylinder(release,palette.yellow,.17,.31,.79,.05,.34);
  const gate=axis(tower,0,0,.13);
  box(gate,palette.teal,2.36,.12,.24,0,0,-.27);
  for (const x of [-1.06,1.06]) box(gate,palette.teal,.21,.18,.66,x,0,.035);
  const beam=box(gate,palette.beam,2.04,.017,.026,0,0,.325);
  const gateGrip=cylinder(gate,palette.teal,.176,.37,1.25,.02,.32);
  cylinder(gate,palette.alloy,.095,.029,1.25,.21,.32);
  box(tower,palette.alloy,.62,.049,.57,-1.7,.174,1.34);
  const mass=mount(tower,new THREE.SphereGeometry(.163,24,16),palette.orange,0,0,.61);
  register(mass,{id:'energy:mass',down:()=>getState().phase!=='running',up:(_,event)=>{
    if (!event.moved&&!getState().fitted.mass) dispatch({type:'fit',part:'mass'});
  }});
  leverButton(api,kit,{id:'energy:release',x:1.78,z:1.12,title:['Thả vật','Release'],action:{type:'start'}});
  let releasePreview=null,gatePreview=null,dragSpan=null;
  const meter = label(group,'',1.12,.37,1.7,.163,.58,{flat:true,mobile:t(['Cổng quang','Photogate'])});
  const format = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const settings=()=>getState().settings;
  const span=()=>dragSpan??dropSpan(settings());
  function dragHeight(mesh,id,key,isGate) {
    dragAxis(api,mesh,id,{
      axis:'y',
      read:()=>settings()[key],
      coordinate:value=>axisY(value,span()),
      project:y=>quantize((y-y0)*span()/length,.05,isGate?0:.1,100),
      preview:value=>{
        if (value!==null && dragSpan===null) dragSpan=dropSpan(settings());
        if (isGate) gatePreview=value; else releasePreview=value;
        if (value===null) dragSpan=null;
        paint(getState());
      },
      activate() {
        const state=getState();
        if (isGate&&!state.markerSet.gateM) dispatch({type:'mount',key});
        if (!isGate&&!state.fitted.latch) dispatch({type:'fit',part:'latch'});
      },
      commit(value) {
        if (isGate&&!getState().markerSet.gateM) dispatch({type:'mount',key});
        dispatch({type:'setting',key,value});
      }
    });
  }
  dragHeight(gateGrip,'energy:gate', 'gateM',true);
  dragHeight(releaseGrip,'energy:latch','releaseM',false);
  function paint(state) {
    const s=state.settings, scale=span();
    const drop=releasePreview??s.releaseM, mark=gatePreview??s.gateM;
    release.position.y=axisY(drop,scale);
    gate.position.y=axisY(mark,scale);
    beam.visible=state.markerSet.gateM;
    let time=0;
    if (state.phase!=='setup') {
      time=apparatus?.getVisualTime?.()??energyCapture(s).time;
    }
    const height = state.phase==='setup'?drop:Math.max(mark,drop-.5*gravity*time*time);
    if (state.fitted.mass) mass.position.set(0,axisY(height,scale),.61);
    else mass.position.set(-1.7,.36,1.34);
    for (const [i,write] of rulerNumbers.entries()) write(format.format(i*scale/5));
    meter(state.markerSet.gateM?format.format(mark)+' m':'— m');
  }
  return {paint,frame(){
    const state=getState();
    if (state.phase!=='running') return false;
    paint(state);
    return true;
  },view:{position:[-3.3,4.6,8.7],target:[0,1.89,0]}};
}

export function mountCollision3D(api) {
  const {THREE,group,getState,dispatch,t,register,apparatus}=api;
  const kit=workshop(api),{palette,box,axis,cylinder,platform,label}=kit;
  platform(8.75,3.25);
  const rail=axis(group,0,0,-.22);
  const toX=metres=>metres*.7;
  box(rail,palette.dark,7.48,.22,1.22,0,.31);
  for (const z of [-.34,.34]) box(rail,palette.alloy,7.42,.096,.105,0,.452,z);
  for (const x of [-3.62,3.62]) box(rail,palette.orange,.17,.61,1.15,x,.634);
  const scale=axis(rail,0,.2,.79);
  box(scale,palette.enamel,7.24,.045,.5);
  for (let n=-5;n<=5;n++) {
    box(scale,palette.dark,.022,.012,.16,toX(n),.033,-.145);
    label(scale,String(n),.22,.17,toX(n),.041,.06,{flat:true,background:'#e8f0ed',foreground:'#1b3646'});
  }
  const zoneTint=new THREE.MeshStandardMaterial({color:0x0d8d97,transparent:true,opacity:.34,depthWrite:false,roughness:.8});
  const zone=box(rail,zoneTint,1,.017,.57,0,.499,0);
  const mark=box(rail,palette.yellow,.037,.024,.92,0,.508);
  function cart(finish,id,direction) {
    const car=axis(rail);
    const chassis=box(car,finish,.99,.31,.65,.51*direction,.695);
    box(car,palette.enamel,.63,.073,.49,.53*direction,.888);
    box(car,palette.dark,.15,.19,.63,.123*direction,.70);
    box(car,palette.dark,.96,.053,.67,.51*direction,.57);
    box(car,palette.alloy,.46,.022,.32,.53*direction,.93);
    label(car,id==='cart1'?'1':'2',.16,.14,.535*direction,.762,.328);
    for(const x of [.3,.79]) {
      cylinder(car,palette.alloy,.038,.75,x*direction,.552,0).rotation.x=Math.PI/2;
      for(const z of [-.36,.36]) {
        cylinder(car,palette.dark,.134,.116,x*direction,.552,z).rotation.x=Math.PI/2;
        cylinder(car,palette.alloy,.079,.127,x*direction,.552,z).rotation.x=Math.PI/2;
        cylinder(car,palette.base,.035,.14,x*direction,.552,z).rotation.x=Math.PI/2;
      }
    }
    const buffer=box(car,palette.yellow,.125,.177,.37,.012*direction,.71);
    register(chassis,{id:'collision:'+id,down:()=>getState().phase!=='running',up:(_,event)=>{
      if (!event.moved&&!getState().fitted[id]) dispatch({type:'fit',part:id});
    }});
    return {car,buffer};
  }
  const carts=[cart(palette.blue,'cart1',-1),cart(palette.orange,'cart2',1)];
  function launcher(x,part,direction) {
    const base = box(rail,palette.dark,.31,.43,.67,x,.69,-.07);
    box(rail,palette.yellow,.33,.10,.5,x,.947,-.07);
    const push=cylinder(rail,palette.alloy,.077,.48,x-.31*direction,.72,-.07);
    push.rotation.z=Math.PI/2;
    register(base,{id:'collision:'+part,down:()=>getState().phase!=='running',up:(_,event)=>{
      if (!event.moved&&!getState().fitted[part]) dispatch({type:'fit',part});
    }});
    return push;
  }
  const launchers=[launcher(-3.36,'launcher1',-1),launcher(3.36,'launcher2',1)];
  const gates=[];
  const preview={gateA:null,gateB:null};
  function detector(key,caption,finish,z,height) {
    const sled=axis(rail,0,.25,z);
    box(sled,finish,.39,.09,.48);
    box(sled,palette.alloy,.072,height,.093,0,height/2);
    const grip=box(sled,finish,.335,.224,.26,0,height,.07);
    label(sled,caption,.245,.14,0,height,.21,{background:'#173b51'});
    const ray=box(sled,palette.beam,.018,.021,1.4,0,.445,-z);
    dragAxis(api,grip,'collision:'+key,{
      axis:'x',read:()=>getState().settings[key],coordinate:toX,
      project:x=>quantize(x/.7,.1,-4.5,4.5),
      preview(value){preview[key]=value;paint(getState());},
      activate(){if (!getState().markerSet[key]) dispatch({type:'mount',key});},
      commit(value){
        if (!getState().markerSet[key]) dispatch({type:'mount',key});
        dispatch({type:'setting',key,value});
      }
    });
    gates.push({key,sled,ray});
  }
  detector('gateA','A',palette.teal,-.84,.71);
  detector('gateB','B',palette.violet,-.84,1.19);
  leverButton(api,kit,{id:'collision:release',x:3.17,z:1.06,title:['Thả xe','Release'],action:{type:'start'}});
  const readout=label(group,'',1.1,.35,1.79,.162,.96,{flat:true,mobile:t(['Số đo','Reading'])});
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  function paint(state) {
    const s=state.settings;
    const plan=state.phase==='setup'?null:collisionCapture(s);
    const time=plan?(apparatus?.getVisualTime?.()??plan.time):0;
    const contacted=plan?.result && time>=plan.time;
    const first=contacted?plan.position+plan.result.out1*(time-plan.time):-3+s.before1Ms*time;
    const second=contacted?plan.position+plan.result.out2*(time-plan.time):3+s.before2Ms*time;
    carts[0].car.position.x=toX(first);
    carts[1].car.position.x=toX(second);
    for (const [i,item] of carts.entries()) {
      item.car.position.z=state.fitted['cart'+(i+1)]?0:1.25;
      item.buffer.visible=state.fitted.buffers;
      launchers[i].visible=state.fitted['launcher'+(i+1)];
    }
    const left=preview.gateA??s.gateA, right=preview.gateB??s.gateB;
    for(const {key,sled,ray} of gates) {
      sled.position.x=toX(key==='gateA'?left:right);
      ray.visible=state.markerSet[key];
    }
    zone.visible=state.markerSet.gateA&&state.markerSet.gateB&&right>left;
    zone.position.x=toX((left+right)/2);
    zone.scale.x=Math.max(.001,toX(right-left));
    mark.visible=Boolean(contacted);
    if (contacted) mark.position.x=toX(plan.position);
    readout(plan?format.format(Math.min(time,plan.time))+' s':'— s');
  }
  return {paint,frame(){
    const state=getState();
    if (state.phase!=='running') return false;
    paint(state);
    return true;
  },view:{position:[-3.5,7.1,10.4],target:[0,.66,-.11]}};
}

export function mountPendulumCatcher3D(api) {
  const {THREE,group,getState,dispatch,t,register,apparatus} = api;
  const kit=workshop(api);
  const {palette,box,axis,cylinder,platform,mount,label} = kit;
  platform(8.65,3.8);
  const assembly=axis(group,0,0,-.31);
  const postX=1.62, low=1.04, pivotY=3.33, length=pivotY-low;
  for (const z of [-.67,.64]) {
    box(assembly,palette.dark,.23,3.13,.24,postX,1.74,z);
    box(assembly,palette.alloy,.088,2.98,.077,postX-.15,1.75,z);
    box(assembly,palette.base,.64,.16,.64,postX,.249,z);
  }
  box(assembly,palette.dark,.34,.17,1.56,postX,pivotY+.1);
  cylinder(assembly,palette.alloy,.155,1.4,postX,pivotY,0).rotation.x=Math.PI/2;
  for(const z of [-.75,.75]){
    cylinder(assembly,palette.base,.197,.11,postX,pivotY,z).rotation.x=Math.PI/2;
    cylinder(assembly,palette.alloy,.091,.14,postX,pivotY,z).rotation.x=Math.PI/2;
  }
  const arm=axis(assembly,postX,pivotY,0);
  box(arm,palette.alloy,.077,length,.081,0,-length/2);
  box(arm,palette.blue,.145,.174,.16,0,-length+.254);
  cylinder(arm,palette.alloy,.044,.18,0,-length+.268,0).rotation.x=Math.PI/2;
  const cupShape=new THREE.CylinderGeometry(.25,.22,.43,22,1,true);
  const rimShape=new THREE.TorusGeometry(.243,.039,10,28);
  const lining=kit.palette.blue.clone();
  lining.side=THREE.DoubleSide;
  const bucket=mount(arm,cupShape,lining,0,-length,0);
  bucket.rotation.z=Math.PI/2;
  mount(arm,rimShape,palette.enamel,-.215,-length,0).rotation.y=Math.PI/2;
  cylinder(arm,palette.blue,.224,.037,.217,-length,0).rotation.z=Math.PI/2;
  const held=mount(arm,new THREE.SphereGeometry(.135,20,14),palette.yellow,-.035,-length,0);
  register(bucket,{id:'catch:cup',down:()=>getState().phase!=='running',up:(_,event)=>{
    if (!event.moved&&!getState().fitted.pendulum) dispatch({type:'fit',part:'pendulum'});
  }});
  const ruler=axis(assembly,2.74,0,.11);
  box(ruler,palette.enamel,.35,2.25,.064,0,1.39);
  for(let n=0;n<=16;n++) box(ruler,palette.dark,n%4===0?.25:.11,.016,.023,.046,low-.35+n*.123,.04);
  const rulerGrip=cylinder(ruler,palette.teal,.19,.18,0,low,.16);
  label(ruler,'0',.25,.19,-.31,low,.05,{background:'#244453'});
  register(rulerGrip,{id:'catch:zero',down:()=>getState().phase!=='running',up:(_,event)=>{
    if (event.moved) return;
    const {fitted,zeroed}=getState();
    if (!fitted.ruler) dispatch({type:'fit',part:'ruler'});
    else if (!zeroed) dispatch({type:'zero'});
  }});
  const mark=box(ruler,palette.yellow,.39,.034,.04,0,low,.12);
  const ramp=axis(assembly);
  const start=-3.61,end=1.125,out=-.38;
  const pieces=Array.from({length:9},()=>[-.197,0,.197].map((z,i)=>
    box(ramp,i===1?palette.alloy:palette.teal,1,i===1?.073:.13,i===1?.37:.076,0,0,z)));
  register(ramp,{id:'catch:ramp',up:(_,event)=>{
    if (!event.moved&&!getState().fitted.ramp) dispatch({type:'fit',part:'ramp'});
  }});
  for(const x of [-3.51,.46]) box(assembly,palette.dark,.14,1.27,.17,x,.806);
  const endKnob=cylinder(assembly,palette.teal,.188,.44,end,low,.43);
  const gate=axis(assembly,.32,0);
  const gateLeg=box(gate,palette.violet,.142,.46,.115,0,.216,.35);
  box(gate,palette.violet,.142,.46,.115,0,.216,-.35);
  box(gate,palette.beam,.022,.025,.7,0,.149);
  register(gateLeg,{id:'catch:photogate',down:()=>getState().phase!=='running',up:(_,event)=>{
    if (!event.moved&&!getState().fitted.gate) dispatch({type:'fit',part:'gate'});
  }});
  box(assembly,palette.alloy,.44,.068,.42,-3.68,.204,1.52);
  const ball=mount(assembly,new THREE.SphereGeometry(.135,20,14),palette.yellow);
  register(ball,{id:'catch:ball',down:()=>getState().phase!=='running',up:(_,event)=>{
    if (!event.moved&&!getState().fitted.ball) dispatch({type:'fit',part:'ball'});
  }});
  let offsetPreview=null;
  const outletY=offset=>low-.13+offset*.021;
  dragAxis(api,endKnob,'catch:ramp-exit',{
    axis:'y',read:()=>getState().offsetMm,coordinate:outletY,
    project:y=>quantize((y-low+.13)/.021,1,-40,40),
    preview(value){offsetPreview=value;paint(getState());},
    activate(){if (!getState().fitted.ramp) dispatch({type:'fit',part:'ramp'});},
    commit(value){
      if (!getState().fitted.ramp) dispatch({type:'fit',part:'ramp'});
      dispatch({type:'setting',key:'offsetMm',value});
    }
  });
  leverButton(api,kit,{id:'catch:release',x:2.87,z:1.09,title:['Thả bi','Release'],action:{type:'release'}});
  const meter=label(group,'',1.27,.36,1.42,.163,1.13,{flat:true,mobile:t(['Độ dâng','Rise'])});
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  function paint(state) {
    const offset=offsetPreview??state.offsetMm;
    const baseHeight=outletY(offset), head=baseHeight+state.dropCm*.062;
    const rampY=x=>{
      const f=clamp((x-start)/(out-start),0,1);
      return head+(baseHeight-head)*f*f*(3-2*f);
    };
    const rampSpan=end-start;
    for(const [i,row] of pieces.entries()) {
      const a=start+rampSpan*i/pieces.length,b=start+rampSpan*(i+1)/pieces.length;
      const ya=rampY(a),yb=rampY(b),extent=Math.hypot(b-a,yb-ya)+.03;
      for(const piece of row) {
        piece.position.x=(a+b)/2;
        piece.position.y=(ya+yb)/2;
        piece.rotation.z=Math.atan2(yb-ya,b-a);
        piece.scale.x=extent;
      }
    }
    endKnob.position.y=baseHeight;
    gate.position.y=state.fitted.gate?baseHeight:.22;
    gate.position.z=state.fitted.gate?0:1.35;
    ramp.position.y=state.fitted.ramp?0:.27-baseHeight;
    ramp.position.z=state.fitted.ramp?0:.77;
    const progress=state.phase==='setup'?0:(apparatus?.getVisualProgress?.()??1);
    const sample=state.phase==='setup'?null:catchObservation(state);
    const caught=Boolean(sample)&&progress>=.55;
    const swing=clamp((progress-.55)/.45,0,1);
    const maximum=sample?Math.acos(1-sample.height/.3):0;
    arm.rotation.z=caught?maximum*Math.sin(Math.PI*swing/2):0;
    held.visible=caught;
    mark.visible=caught&&state.zeroed;
    mark.position.y=low+length*(1-Math.cos(arm.rotation.z));
    const x=progress<.48?start+rampSpan*progress/.48:end+
      ((sample?postX-end:.95)*clamp((progress-.48)/.07,0,1));
    if (state.fitted.ball) ball.position.set(x,rampY(x)+.149-(sample?0:.29*clamp((progress-.55)/.42,0,1)),0);
    else ball.position.set(-3.68,.373,1.52);
    ball.visible=!caught&&progress<.92;
    arm.visible=state.fitted.pendulum||state.phase==='setup';
    // Store the unloaded arm horizontally along the front of the bench.
    if(state.fitted.pendulum)arm.position.set(postX,pivotY,0);
    else {
      arm.position.set(-1.78,.54,1.39);
      arm.rotation.z=Math.PI/2;
    }
    meter(state.phase==='sampled'&&sample?format.format(sample.height*1000)+' mm':state.zeroed?'0 mm':'— mm');
  }
  return {paint,frame(){
    const state=getState();
    if (state.phase!=='running') return false;
    paint(state);
    return true;
  },view:{position:[-4.2,6.4,11.4],target:[0,1.63,-.11]}};
}
