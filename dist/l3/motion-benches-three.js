import {ballClearanceM,fallDurationS} from './freefall-practice.js?v=123';
import {observeSpring} from './hooke-practice.js?v=104';

const bounded=(n,min,max)=>Math.max(min,Math.min(max,n));
const rad=Math.PI/180;
const plateWords=['Tấm hứng','Impact plate'];
const noSample='—';

function workshop({THREE,group,t,register,tag,getState}) {
  const material=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.59,...options});
  const palette={
    dark:material(0x193744), enamel:material(0x2d54ba,{roughness:.4}), body:material(0xedece4), steel:material(0xc0cbd3,{metalness:.84,roughness:.33}),
    mint:material(0x008a7e), blue:material(0x246daf), gold:material(0xe6a532,{metalness:.24,roughness:.38}),
    red:material(0xbd4f37), sand:material(0x91623d), rubber:material(0x21313a)
  };
  const volume=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const boxShape=new THREE.BoxGeometry(), cylinderShape=new THREE.CylinderGeometry(1,1,1,24);
  function axis(parent=group,x=0,y=0,z=0) {
    const item=new THREE.Group();
    parent.add(item);
    item.position.set(x,y,z);
    return item;
  }
  function mesh(parent,shape,finish,x=0,y=0,z=0) {
    const item=new THREE.Mesh(shape,finish);
    parent.add(item);
    item.position.set(x,y,z);
    item.castShadow=item.receiveShadow=!finish.transparent;
    return item;
  }
  function box(parent,finish,w,h,d,x=0,y=0,z=0) {
    const item=mesh(parent,boxShape,finish,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function cylinder(parent,finish,radius,length,x=0,y=0,z=0) {
    const item=mesh(parent,cylinderShape,finish,x,y,z);
    item.scale.set(radius,length,radius);
    return item;
  }
  function collar(parent,x,y,z) {
    box(parent,palette.blue,.276,.22,.332,x,y,z);
    cylinder(parent,palette.rubber,.085,.067,x,y,z+.18).rotation.x=Math.PI/2;
    cylinder(parent,palette.steel,.052,.076,x,y,z+.19).rotation.x=Math.PI/2;
  }
  function bench(w,d) {
    box(group,palette.blue,w,.19,d,0,-.03);
    box(group,palette.body,w-.13,.06,d-.13,0,.09);
    for(const x of [-w*.45,w*.45]) for(const z of [-d*.41,d*.41]) cylinder(group,palette.steel,.047,.021,x,.132,z);
  }
  function text(parent,initial,w,h,x,y,z,flat=false) {
    const surface=document.createElement('canvas');
    const width=surface.width=w<.4?192:512,height=surface.height=Math.round(width*h/w);
    const pen=surface.getContext('2d'), texture=new THREE.CanvasTexture(surface);
    texture.colorSpace=THREE.SRGBColorSpace;
    const item=mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
    item.castShadow=item.receiveShadow=false;
    if(flat) item.rotation.x=-Math.PI/2;
    let last;
    function write(copy) {
      if(copy===last) return;
      last=copy;
      pen.fillStyle='#142f45';pen.fillRect(0,0,width,height);
      pen.fillStyle='#f0fff9';pen.textAlign='center';pen.textBaseline='middle';
      pen.font='700 '+Math.round(height*.65)+'px "Be Vietnam Pro",system-ui,sans-serif';
      pen.fillText(copy,width/2,height*.53,width*.94);texture.needsUpdate=true;
    }
    write(initial);
    return write;
  }
  function button(id,words,click,x,z,finish=palette.mint) {
    const control=axis(group,x,.162,z);
    box(control,palette.enamel,.84,.105,.55);
    const handle=box(control,finish,.71,.135,.43,0,.108);
    text(control,t(words),.64,.18,0,.177,0,true);
    register(handle,{id,up:(_,{moved})=>{if(!moved) click();}});
    return handle;
  }
  function virtual(id,x,y,z) {
    const handle=box(group,volume,.01,.01,.01,x,y,z);
    handle.visible=false;
    register(handle,{id});
    return handle;
  }
  function target(id,x,y,z,w=.48,h=.22,d=.45) {
    const item=box(group,volume,w,h,d,x,y,z);
    register(item,{id});
    return item;
  }
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const show=(value,unit)=>format.format(value)+' '+unit;
  const busy=(phase)=>getState().phase===phase;
  return {palette,axis,mesh,box,cylinder,collar,bench,text,button,virtual,target,show,busy,tag};
}

export function mountFreefall3D(api) {
  const {THREE,group,getState,dispatch,apparatus,register,t}=api;
  const k=workshop(api), {palette:p,box,cylinder,axis,text,show}=k;
  k.bench(3.85,2.12);
  const x=-.37,z=.06, base=.24, scale=1.16, radius=.115;
  const sphereHeight=cm=>base+cm/100*scale+radius;
  box(group,p.enamel,.54,.16,.62,-1.02,.19);
  box(group,p.enamel,.18,2.67,.23,-1.02,1.52);
  box(group,p.steel,.065,2.55,.065,-.91,1.52,.154);
  box(group,p.body,.32,2.37,.068,-1.31,1.43,.166);
  for(let h=0;h<=200;h+=5) {
    const y=sphereHeight(h);
    box(group,p.dark,h%50===0?.23:.11,.011,.013,-1.29,y,.204);
    if(h%50===0) text(group,show(h/100,'m'),.49,.125,-1.68,y,.206);
  }
  const plate=cylinder(group,p.mint,.33,.102,x,.19,z);
  cylinder(group,p.rubber,.242,.018,x,.235,z);
  const magnet=axis(group,x,0,z);
  k.collar(magnet,-1.02-x,.146,-z);
  box(magnet,p.gold,.69,.12,.20,-.285,.145);
  const grip=box(magnet,p.gold,.35,.245,.34,0,.224);
  cylinder(magnet,p.dark,.125,.089,0,.058);
  cylinder(magnet,p.steel,.107,.028,0,.351);
  cylinder(magnet,p.rubber,.066,.041,0,.374);
  const ball=k.mesh(group,new THREE.SphereGeometry(radius,24,16),p.steel);
  const stand=k.target('fall-magnet-slot',x,0,z,.49,.13,.42);
  const clock=axis(group,.88,.25,.05);
  box(clock,p.enamel,.98,.26,.68);
  const clockText=text(clock,noSample,.81,.26,0,.135,0,true);
  const release=k.button('fall-release',['NHẢ BI','RELEASE'],()=>dispatch({type:'release'}),1.26,.72,p.red);
  cylinder(group,p.dark,.232,.08,.47,.163,.71);
  k.tag?.(grip,()=>show(getState().heightCm/100,'m'),{priority:3,anchor:[0,.5,0]});
  k.tag?.(release,t(['Nhả bi','Release ball']),{priority:2});
  k.tag?.(plate,t(plateWords),{priority:1});
  for(const h of [20,50,100,150,200]) k.virtual('fall-height-'+h,x,sphereHeight(h)+.224,z);
  let offset=0, dragVector;
  function placeBall(state) {
    const time=state.phase==='landed'?fallDurationS(state.heightCm/100):apparatus.elapsed();
    const active=state.phase!=='empty';
    const clearance=state.phase==='landed'?0:ballClearanceM(state.heightCm/100,time);
    if(active) ball.position.set(x,sphereHeight(100*clearance),z);
    clockText(active&&state.phase!=='armed'?show(time,'s'):noSample);
  }
  function paint(state) {
    magnet.position.y=sphereHeight(state.heightCm);
    stand.position.y=magnet.position.y+.02;
    ball.position.set(.47,.32,.71);
    placeBall(state);
  }
  const toHeight=y=>5*bounded(Math.round((y-base-radius-.224)*100/scale/5),4,40);
  function moveHeight(point) {
    const height=toHeight(point.y-offset), y=sphereHeight(height);
    magnet.position.y=y;
    if(getState().phase==='armed') ball.position.y=y;
    return height;
  }
  register(grip,{
    id:'fall-magnet',
    down(point) {
      if(k.busy('falling')) return false;
      offset=point.y-(magnet.position.y+.224);
      return true;
    },
    move:moveHeight,
    up(point,{moved}) {
      if(!moved) return;
      const heightCm=moveHeight(point);
      if(heightCm!==getState().heightCm) dispatch({type:'height',heightCm});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  register(ball,{
    id:'fall-ball',
    down(point) {
      if(k.busy('falling')||getState().phase==='armed') return false;
      dragVector=ball.position.clone().sub(point);
      return true;
    },
    move:point=>ball.position.copy(point).add(dragVector),
    up(_,{moved,targetId}) {
      paint(getState());
      if(!moved||targetId==='fall-magnet-slot'||targetId==='fall-magnet') dispatch({type:'load'});
    },
    cancel:()=>paint(getState())
  });
  paint(getState());
  return {view:{target:[-.25,1.34,0],position:[1.6,2.15,6.8]},paint,
    frame() {if(!k.busy('falling')) return false;placeBall(getState());return true;}};
}

export function mountPendulum3D(api) {
  const {THREE,group,getState,dispatch,register,apparatus,t}=api;
  const k=workshop(api),{palette:p,axis,box,cylinder,text}=k;
  k.bench(3.75,2.05);
  const pivot=2.67, z=-.14, length=s=>s.lengthCm*.01;
  box(group,p.enamel,.19,2.63,.25,-1.16,1.46,z);
  box(group,p.enamel,.52,.18,.65,-1.16,.19,z);
  box(group,p.steel,2.25,.17,.23,-.22,2.78,z);
  k.collar(group,-1.16,2.758,z);
  box(group,p.blue,.243,.222,.26,0,2.75,z);
  cylinder(group,p.steel,.118,.302,0,pivot,z).rotation.x=Math.PI/2;
  cylinder(group,p.gold,.1,.16,0,pivot,z+.089).rotation.x=Math.PI/2;
  const swing=axis(group,0,pivot,z);
  const wire=cylinder(swing,p.steel,.019,1,0,-.5);
  const bob=k.mesh(swing,new THREE.SphereGeometry(.14,24,16),p.gold,0,-1);
  const loose=k.mesh(group,new THREE.SphereGeometry(.14,20,14),p.gold,-.92,.32,.67);
  for(const sphere of [bob,loose]){
    cylinder(sphere,p.steel,.054,.061,0,.145).raycast=()=>{};
    k.mesh(sphere,new THREE.TorusGeometry(.037,.011,8,24),p.dark,0,.196).raycast=()=>{};
  }
  cylinder(group,p.dark,.225,.079,-.92,.167,.67);
  const gate=axis(group);
  const grip=box(gate,p.mint,.25,.155,.56,0,.09);
  for(const side of [-.255,.255]) {
    box(gate,p.mint,.16,.41,.10,0,.285,side);
    cylinder(gate,p.dark,.056,.125,0,.32,side).rotation.x=Math.PI/2;
  }
  box(gate,p.gold,.039,.039,.5,0,.32);
  const support=box(group,p.steel,.055,1,.055);
  const go=k.button('pendulum-release',['THẢ','RELEASE'],apparatus.release,1.27,.66);
  k.button('pendulum-hold',['GIỮ','HOLD'],()=>dispatch({type:'hold'}),.35,.66,p.red);
  const console=axis(group,1.03,.19,-.39);
  box(console,p.enamel,.93,.14,.61);
  const display=text(console,'0 / 3',.77,.23,0,.073,0,true);
  k.tag?.(go,t(['Thả quả nặng','Release the bob']),{priority:2});
  k.tag?.(bob,t(['Quả nặng','Bob']),{priority:3});
  k.tag?.(grip,t(['Cổng quang','Photogate']),{priority:2});
  const targets=[-15,-10,0,10,15].map(a=>({a,bob:k.virtual('pendulum-angle-'+a,0,0,z),
    gate:k.virtual('pendulum-gate-angle-'+a,0,0,z)}));
  const pos=(distance,degrees)=>[distance*Math.sin(degrees*rad),pivot-distance*Math.cos(degrees*rad)];
  function drawGate(s,degrees) {
    if(degrees===null) {
      gate.position.set(-.33,.166,.66);
      support.visible=false;
    } else {
      const [x,y]=pos(length(s)+.26,degrees);
      gate.position.set(x,y,z);
      support.visible=true;
      support.position.set(x,(y+.12)/2,z+.26);
      support.scale.y=Math.max(.03,y-.12);
    }
  }
  function drawBob(s,angle) {
    swing.rotation.z=angle*rad;
    const l=length(s);
    bob.position.y=-l;
    bob.scale.setScalar(s.massG===750?1.17:s.massG===500?1.09:1);
    wire.position.y=-l/2;
    wire.scale.y=l;
  }
  function paint(s) {
    loose.visible=s.massG===null;
    swing.visible=!loose.visible;
    drawBob(s,apparatus.pose().angle);
    drawGate(s,s.gateDeg);
    for(const marker of targets) {
      const [x,y]=pos(length(s),marker.a);
      marker.bob.position.set(x,y,z);
      const [gx,gy]=pos(length(s)+.26,marker.a);
      marker.gate.position.set(gx,gy+.09,z);
    }
    display(apparatus.pose().count+' / 3');
  }
  register(loose,{id:'pendulum-loose',up:(_,event)=>{
    if(!event.moved) dispatch({type:'hang',massG:250});
  }});
  function angleDrag(object,tool,isGate) {
    let offset=0;
    function read(point) {
      const s=getState(), distance=length(s)+(isGate?.26:0);
      return bounded(Math.round(Math.asin(bounded((point.x-offset)/distance,-1,1))/rad),-15,15);
    }
    register(object,{
      id:tool,
      down(point) {
        const s=getState();
        if(s.phase==='swinging') return false;
        offset=point.x-(isGate?gate.position.x:bob.getWorldPosition(new THREE.Vector3()).x);
        return true;
      },
      move(point) {const s=getState();if(isGate) drawGate(s,read(point));else drawBob(s,read(point));},
      up(point,{moved}) {
        const s=getState();
        if(isGate&&s.gateDeg===null) dispatch({type:'mount'});
        if(moved) dispatch({type:isGate?'aim':'pull',degrees:read(point)});
        paint(getState());
      },
      cancel:()=>paint(getState())
    });
  }
  angleDrag(bob,'pendulum-bob',false);
  angleDrag(grip,'pendulum-gate',true);
  return {view:{target:[-.18,1.39,0],position:[1.35,2.25,7.8]},paint,
    frame() {
      if(!k.busy('swinging')) return false;
      drawBob(getState(),apparatus.pose().angle);
      display(apparatus.pose().count+' / 3');
      return true;
    }};
}

export function mountHooke3D(api) {
  const {THREE,group,getState,dispatch,register,t}=api;
  const k=workshop(api),{palette:p,axis,box,cylinder,mesh,text,show}=k;
  k.bench(3.8,2.1);
  const springX=-.48,z=-.15, top=2.54, rest=1.97, scale=.00775;
  box(group,p.enamel,.2,2.51,.23,-1.17,1.42,z);
  box(group,p.enamel,.60,.16,.65,-1.17,.19,z);
  box(group,p.steel,1.18,.14,.19,-.71,2.65,z);
  k.collar(group,-1.17,2.631,z);
  cylinder(group,p.gold,.09,.165,springX,2.57,z);
  mesh(group,new THREE.TorusGeometry(.054,.015,10,24),p.steel,springX,2.475,z);
  const zeroRail=axis(group,.47,0,z);
  box(group,p.enamel,.10,2.30,.20,.72,1.45,z);
  box(zeroRail,p.body,.41,1.74,.067,0,1.37);
  for(let mm=-20;mm<=180;mm+=5) {
    const y=rest-scale*mm;
    box(zeroRail,p.dark,mm%50===0?.18:.09,.01,.014,.09,y,.041);
    if(mm%50===0) text(zeroRail,String(mm/10),.15,.11,-.115,y,.041);
  }
  const zero=box(zeroRail,p.gold,.40,.062,.075,0,rest,.05);
  text(zeroRail,'0',.17,.087,-.07,rest+.078,.052);
  k.virtual('hooke-zero-true',.47,rest,z+.05);
  const spring=axis(group,springX,top,z);
  const turns=Array.from({length:151},(_,i)=>{
    const angle=2*Math.PI*9*i/150;
    return new THREE.Vector3(.10*Math.cos(angle),-.73*i/150,.10*Math.sin(angle));
  });
  const coil=mesh(spring,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns),150,.015,6,false),p.steel);
  const hanger=axis(group,springX,rest,z);
  const hook=cylinder(hanger,p.gold,.143,.10,0,-.055);
  box(hanger,p.red,.84,.027,.054,.36,0,.042);
  const tray=box(group,p.enamel,2.68,.074,.60,-.11,.15,.72);
  register(tray,{id:'hooke-tray'});
  const weights=[50,100,200,450].map((grams,i)=>{
    const x=-1.2+i*.68, y=.306, z=.72;
    const puck=cylinder(group,grams===450?p.red:p.blue,.14+grams*.00015,.17,x,y,z);
    // The source cylinder has unit radius and unit height before scaling.
    cylinder(puck,p.rubber,.86,.12,0,-.48).raycast=()=>{};
    cylinder(puck,p.steel,.47,.12,0,.53).raycast=()=>{};
    cylinder(puck,p.dark,.23,.24,0,.65).raycast=()=>{};
    text(group,show(grams,'g'),.45,.136,x,.193,.991,true);
    return {grams,x,y,z,puck};
  });
  const install=k.button('hooke-install',['LÒ XO','SPRING'],()=>dispatch({type:'spring'}),1.32,.59);
  const meter=axis(group,1.19,.24,-.28);
  box(meter,p.enamel,.83,.24,.60);
  const display=text(meter,noSample,.70,.22,0,.122,0,true);
  k.tag?.(install,()=>t(getState().springInstalled?['Tháo lò xo','Remove spring']:['Lắp lò xo','Fit spring']),{priority:1});
  k.tag?.(zero,t(['Vạch 0','Zero mark']),{priority:3});
  k.tag?.(hook,t(['Móc treo','Hanger']),{priority:2});
  function paint(s) {
    const observation=observeSpring(s), tip=rest-scale*observation.travelMm;
    hanger.position.y=tip;
    spring.visible=hanger.visible=s.springInstalled;
    coil.scale.y=(top-tip)/.73;
    zeroRail.position.y=-scale*s.zeroMm;
    for(const slot of weights) {
      const i=s.weights.indexOf(slot.grams);
      slot.puck.position.set(i<0?slot.x:springX+(i-(s.weights.length-1)/2)*.20,i<0?slot.y:tip-.22,i<0?slot.z:z);
    }
    display(s.springInstalled?show(observation.rulerMm/10,'cm'):noSample);
  }
  let offset=0, selected=null, dragVector;
  function tune(point) {
    const mm=bounded(Math.round((rest-point.y+offset)/scale),-20,30);
    zeroRail.position.y=-scale*mm;
    return mm;
  }
  register(zero,{
    id:'hooke-zero',
    down(point) {offset=point.y-rest-zeroRail.position.y;return getState().springInstalled&&!getState().weights.length;},
    move:tune,
    up(point,{moved}) {
      if(moved) dispatch({type:'zero',zeroMm:tune(point)});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  register(hook,{id:'hooke-hanger',up:(_,event)=>{
    if(!event.moved&&selected!==null) {dispatch({type:'hang',grams:selected});selected=null;}
  }});
  for(const {grams,puck} of weights) register(puck,{
    id:'hooke-weight-'+grams,
    down(point) {dragVector=puck.position.clone().sub(point);return true;},
    move:point=>puck.position.copy(point).add(dragVector),
    up(_,{moved,targetId}) {
      const s=getState(), attached=s.weights.includes(grams);
      paint(s);
      if(attached&&(!moved||targetId==='hooke-tray')) dispatch({type:'return',grams});
      else if(moved) dispatch({type:targetId==='hooke-hanger'?'hang':'invalid-drop',grams});
      else selected=selected===grams?null:grams;
    },
    cancel:()=>paint(getState())
  });
  return {view:{target:[-.18,1.34,0],position:[1.7,2.46,7.6]},paint};
}

export function mountFriction3D(api) {
  const {THREE,group,getState,dispatch,register,apparatus,t}=api;
  const k=workshop(api), {palette:p,box,axis,cylinder,text,show}=k;
  k.bench(6.10,2.86);
  const railZ=-.35,start=-2.04, scale=.77;
  const track=box(group,p.steel,4.78,.083,.81,-.13,.208,railZ);
  box(group,p.enamel,4.83,.063,.87,-.13,.156,railZ);
  box(group,p.rubber,.063,.121,.63,1.874,.338,railZ);
  box(group,p.dark,.20,.22,.78,1.99,.33,railZ);
  for(let i=0;i<=5;i++) {
    box(group,p.dark,.019,.012,.23,start+i*scale,.261,.04);
    text(group,show(i,'m'),.29,.13,start+i*scale,.142,.244,true);
  }
  const placement=k.target('friction-track',start,.359,railZ,.55,.23,.73);
  const couponCopy={smooth:['Nhẵn','Smooth'],rough:['Nhám','Rough'],custom:['Chỉnh μ','Set μ']};
  const couponMaterial={smooth:p.blue,rough:p.sand,custom:p.mint};
  for(const [i,key] of Object.keys(couponCopy).entries()) {
    const x=-2.12+i*.71;
    const coupon=box(group,couponMaterial[key],.57,.09,.54,x,.19,1.0);
    text(group,t(couponCopy[key]),.59,.18,x,.24,1.0,true);
    register(coupon,{id:'friction-surface-'+key,up:(_,{moved})=>{if(!moved) dispatch({type:'surface',value:key});}});
  }
  const block=box(group,p.red,.43,.29,.48);
  box(block,p.rubber,1.018,.16,1.02,0,-.414).raycast=()=>{};
  box(block,p.steel,.735,.091,.69,0,.526).raycast=()=>{};
  const hook=cylinder(group,p.gold,.079,.105);
  hook.rotation.x=Math.PI/2;
  register(hook,{id:'friction-hook'});
  const gauge=axis(group);
  const gaugeGrip=box(gauge,p.blue,.57,.258,.31);
  box(gauge,p.dark,.405,.05,.227,0,.143);
  const gaugeText=text(gauge,noSample,.365,.156,0,.17,0,true);
  for(const x of [-.212,.212])box(gauge,p.dark,.046,.172,.032,x,0,.152);
  cylinder(gauge,p.steel,.058,.135,-.294,.027).rotation.z=Math.PI/2;
  cylinder(gauge,p.gold,.076,.18,-.34,.06);
  const cable=box(group,p.dark,1,.025,.027);
  const console=axis(group,.74,.205,.79);
  box(console,p.enamel,2.69,.15,.59);
  for(let i=0;i<=6;i++) box(console,p.steel,.02,.014,.14,-1.04+i*.34,.081,.117);
  const slider=box(console,p.gold,.22,.18,.32,-1.04,.165);
  const reading=text(console,noSample,.78,.19,0,.082,-.121,true);
  k.virtual('friction-force-max',1.88,.37,.79);
  const pull=k.button('friction-pull',['KÉO','PULL'],()=>dispatch({type:'pull'}),2.34,.72);
  k.tag?.(slider,()=>show(getState().forceTwice/2,'N'),{priority:3,anchor:[0,.48,0]});
  k.tag?.(pull,t(['Kéo hộp','Pull the block']),{priority:2});
  k.tag?.(gaugeGrip,t(['Lực kế','Force gauge']),{priority:1});

  function draw(s) {
    const pose=apparatus.pose(), x=start+(pose?.x??0)*scale;
    block.position.set(s.placed?x:-2.14,s.placed?.398:.292,s.placed?railZ:.42);
    placement.visible=!s.placed;
    hook.visible=s.placed;
    hook.position.set(x+.26,.413,railZ);
    gauge.position.set(s.attached?Math.min(x+.85,2.47):.58,s.attached?.415:.31,s.attached?railZ:.24);
    cable.visible=s.attached;
    cable.position.set((gauge.position.x+hook.position.x)/2,.419,railZ);
    cable.scale.x=Math.max(.04,gauge.position.x-hook.position.x);
    reading(show(s.forceTwice/2,'N'));
    gaugeText(s.attached?show(s.forceTwice/2,'N'):noSample);
  }
  function paint(s) {
    track.material=couponMaterial[s.surface]??p.steel;
    slider.position.x=-1.04+2.04*s.forceTwice/60;
    draw(s);
  }
  let dragVector, offset=0;
  function dragPiece(object,id,activate) {
    register(object,{
      id,
      down(point) {
        if(k.busy('pulling')) return false;
        const assembly=object===gaugeGrip?gauge:block;
        dragVector=assembly.position.clone().sub(point);
        return true;
      },
      move(point) {(object===gaugeGrip?gauge:block).position.copy(point).add(dragVector);},
      up(_,{moved,targetId}) {paint(getState());activate(moved,targetId);},
      cancel:()=>paint(getState())
    });
  }
  dragPiece(block,'friction-block',(moved,target)=>{
    const s=getState();
    dispatch({type:!moved?(s.placed?'remove':'place'):target==='friction-track'?'place':s.placed?'remove':'missed-track'});
  });
  dragPiece(gaugeGrip,'friction-gauge',(moved,target)=>{
    const s=getState();
    dispatch({type:!moved?(s.attached?'detach':'attach'):target==='friction-hook'?'attach':'missed-hook'});
  });
  function moveForce(point) {
    const force=bounded(Math.round((point.x-console.position.x-offset+1.04)*60/2.04),0,60);
    slider.position.x=-1.04+2.04*force/60;
    reading(show(force/2,'N'));
    gaugeText(getState().attached?show(force/2,'N'):noSample);
    return force;
  }
  register(slider,{
    id:'friction-force',
    down(point) {
      if(k.busy('pulling')) return false;
      offset=point.x-(console.position.x+slider.position.x);
      return true;
    },
    move:moveForce,
    up(point,{moved}) {
      if(moved&&dispatch({type:'force',value:moveForce(point)})) dispatch({type:'pull'});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  return {view:{target:[0,.47,0],position:[2.8,5.3,8.5]},paint,
    frame() {if(!k.busy('pulling')) return false;draw(getState());return true;}};
}

function mountBallFlight(id,api) {
  const {THREE,group,getState,dispatch,register,apparatus,t}=api;
  const k=workshop(api),{palette:p,axis,box,cylinder,mesh,text,show}=k;
  const horizontal=id==='horizontal', start=-2.7, length=5.42, floor=.26,z=-.34;
  k.bench(6.46,2.66);
  box(group,p.enamel,length+.13,.104,.91,.02,.185,z);
  box(group,p.steel,length+.08,.019,.84,.02,.245,z);
  box(group,p.enamel,.12,2.89,.09,start-.22,1.61,z);
  box(group,p.dark,.16,.25,.68,start-.12,.248,z);
  const metreTags=Array.from({length:5},(_,i)=>{
    const x=start+i*length/4;
    box(group,p.dark,.022,.019,.14,x,.267,.009);
    return text(group,'',.41,.16,x,.13,.27,true);
  });
  const launcher=axis(group);
  const muzzleLength=horizontal?.45:.77;
  box(launcher,p.blue,.49,.20,.27,.12);
  cylinder(launcher,p.dark,.092,muzzleLength-.21,(muzzleLength+.21)/2).rotation.z=-Math.PI/2;
  const handle=cylinder(launcher,p.gold,.084,.15,muzzleLength,.03,0);
  handle.rotation.z=-Math.PI/2;
  const sourceSlot=k.target('flight-source-slot',start,.49,z,.49,.35,.53);
  const sourceBase=box(group,p.mint,.43,.08,.56,start,.287,z);
  const tray=axis(group);
  const trayGrip=box(tray,p.mint,.34,.15,.32,0,.14,.084);
  const traySurface=box(tray,p.gold,.42,.064,.64,0,.05,-.085);
  for(const edge of [-.29,.29]) box(tray,p.dark,.34,.089,.064,0,.07,edge);
  const traySlot=k.target('flight-tray-slot',start+length/4,.345,z,.62,.22,.58);
  const radius=.084;
  const ball=mesh(group,new THREE.SphereGeometry(radius,24,16),p.red);
  cylinder(group,p.dark,.17,.094,-1.36,.174,.81);
  const traceBuffer=new Float32Array(25*3);
  const path=new THREE.BufferGeometry();
  path.setAttribute('position',new THREE.BufferAttribute(traceBuffer,3));
  const trail=new THREE.Line(path,new THREE.LineBasicMaterial({color:0x064e5b}));
  trail.frustumCulled=false;
  group.add(trail);
  const launch=k.button('flight-release',['THẢ BÓNG','RELEASE'],()=>dispatch({type:'release'}),2.35,.78,p.red);
  const monitor=axis(group,1.05,.23,.73);
  box(monitor,p.enamel,1.48,.22,.68);
  const timer=text(monitor,noSample,.63,.248,-.30,.114,-.015,true);
  const distance=text(monitor,noSample,.63,.248,.36,.114,-.015,true);
  const rulerMarkers=[3,4,5.6,6.5,8.1].map(m=>({m,mark:k.virtual('flight-metres-'+m,0,0,z)}));
  const widthPer=()=>length/apparatus.scale().span;
  const sourceY=s=>horizontal?floor+bounded(s.heightM*widthPer(),0,2.71):floor+radius;
  const mountTray=(metres)=>tray.position.set(start+metres*widthPer(),floor,z);
  const launchAngle=[10,30,45,60,80].map(angle=>({angle,mark:k.virtual('flight-angle-'+angle,0,0,z)}));
  const heightTargets=[.1,1,5,10].map(height=>({height,mark:k.virtual('flight-height-'+height,0,0,z)}));
  const muzzleAt=angle=>new THREE.Vector3(muzzleLength*Math.cos(angle*rad),muzzleLength*Math.sin(angle*rad),0);
  k.tag?.(launch,t(['Thả bóng','Release ball']),{priority:2});
  k.tag?.(handle,t(horizontal?['Giá thả','Release stand']:['Góc ném','Release angle']),{priority:2});
  k.tag?.(trayGrip,()=> {
    const s=getState();
    return s.tray===null?t(['Khay đo','Sensor tray']):show(s.tray*apparatus.scale().step,'m');
  },{priority:3});
  function launchAt(y,angle) {launcher.position.set(start,y,z);launcher.rotation.z=angle*rad;}
  function draw(s) {
    const {position,points}=apparatus.pose(), ratio=widthPer();
    if(s.phase==='setup'||!position) {
      trail.visible=false;
      ball.visible=true;
      if(s.loaded) ball.position.set(start,sourceY(s)+radius,z);
      else ball.position.set(-1.36,.31,.81);
    } else {
      const visible=position.x*ratio<=length+.12;
      ball.visible=visible;
      ball.position.set(start+position.x*ratio,floor+radius+position.y*ratio,z);
      const shown=points.filter(point=>point.x*ratio<=length+.12);
      trail.visible=shown.length>1;
      for(const [index,point] of shown.entries()) {
        traceBuffer[index*3]=start+point.x*ratio;
        traceBuffer[index*3+1]=floor+radius+point.y*ratio;
        traceBuffer[index*3+2]=z;
      }
      path.attributes.position.needsUpdate=true;
      path.setDrawRange(0,shown.length);
    }
    timer(s.phase==='caught'&&position?show(position.t,'s'):noSample);
    distance(s.phase==='caught'&&position?show(Number(position.x.toFixed(2)),'m'):noSample);
  }
  function paint(s) {
    const y=sourceY(s), venue=apparatus.scale();
    if(s.source) launchAt(y,s.angleDeg??0);
    else {launcher.position.set(-2.27,.345,.76);launcher.rotation.z=0;}
    sourceBase.material=s.source?p.blue:p.mint;
    sourceSlot.position.y=y;
    sourceSlot.visible=!s.source;
    traySlot.visible=s.tray===null;
    if(s.tray===null) tray.position.set(-.55,.14,.73);
    else mountTray(s.tray*venue.step);
    traySurface.scale.x=Math.max(.27,2*venue.sensorRadius*widthPer());
    metreTags.forEach((write,i)=>write(show(i*venue.span/4,'m')));
    for(const {m,mark} of rulerMarkers) mark.position.set(start+Math.min(m,venue.span)*widthPer(),floor+.14,z+.084);
    for(const {angle,mark} of launchAngle) mark.position.set(start,y,z).add(muzzleAt(angle));
    for(const {height,mark} of heightTargets) mark.position.set(start+.45,sourceY({...s,heightM:height}),z);
    draw(s);
  }
  let offset=0, movement;
  function aim(point) {
    const s=getState();
    if(horizontal) {
      const y=bounded(point.y-offset,floor,floor+2.71);
      const value=Number((Math.round((y-floor)/widthPer()*20)/20).toFixed(2));
      launchAt(y,0);
      return {type:'setting',key:'heightM',value:bounded(value,.1,75)};
    }
    const value=bounded(Math.round(Math.atan2(point.y-sourceY(s),Math.max(.05,point.x-start))/rad),10,80);
    launchAt(sourceY(s),value);
    return {type:'setting',key:'angleDeg',value};
  }
  register(handle,{
    id:'flight-source',
    down(point) {
      if(k.busy('flying')) return false;
      movement=launcher.position.clone().sub(point);
      offset=point.y-launcher.position.y;
      return true;
    },
    move(point) {if(getState().source) aim(point);else launcher.position.copy(point).add(movement);},
    up(point,{moved,targetId}) {
      if(getState().source) {
        if(moved) dispatch(aim(point));
      } else if(!moved||targetId==='flight-source-slot') dispatch({type:'install',part:'source'});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  function trayTick(point) {
    const {span,step}=apparatus.scale();
    return bounded(Math.round((point.x-offset-start)/widthPer()/step),0,Math.round(span/step));
  }
  register(trayGrip,{
    id:'flight-tray',
    down(point) {
      if(k.busy('flying')) return false;
      movement=tray.position.clone().sub(point);
      offset=point.x-tray.position.x;
      return true;
    },
    move(point) {if(getState().tray===null) tray.position.copy(point).add(movement);else mountTray(trayTick(point)*apparatus.scale().step);},
    up(point,{moved,targetId}) {
      if(getState().tray===null) {
        if(!moved||targetId==='flight-tray-slot') dispatch({type:'install',part:'tray'});
      } else if(moved) dispatch({type:'tray',tick:trayTick(point)});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  register(ball,{
    id:'flight-ball',
    down(point) {
      if(k.busy('flying')||getState().loaded) return false;
      movement=ball.position.clone().sub(point);
      return true;
    },
    move:point=>ball.position.copy(point).add(movement),
    up(_,{moved,targetId}) {
      if(!moved||['flight-source','flight-source-slot'].includes(targetId)) dispatch({type:'load'});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  return {view:{target:[-.11,1.33,0],position:[2.45,4.38,8.3]},paint,
    frame() {if(!k.busy('flying')) return false;draw(getState());return true;}};
}

export const mountHorizontal3D=api=>mountBallFlight('horizontal',api);
export const mountProjectile3D=api=>mountBallFlight('projectile',api);
