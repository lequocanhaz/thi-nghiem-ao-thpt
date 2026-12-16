import {createFlights,hitsPart} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts,read} from './heat-modes.js?v=150';
import {labKit} from './heat-kit.js?v=150';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  // Reject occluded fragments early at 3840 × 2160. Keep the full metal
  // shaders on the instruments and use diffuse paint on the worktop.
  renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.975;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  const reflections=pm.fromScene(env,.013);
  scene.environment=reflections.texture;pm.dispose();env.dispose();
  scene.environmentIntensity=.585;
  scene.background=new T.Color(0xe0edfa);
  scene.fog=new T.FogExp2(0xe4eff9,.013);
  const camera=new T.PerspectiveCamera(24,16/9,.06,150);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{enablePan:true,minDistance:3,maxDistance:42,minPolarAngle:.16,maxPolarAngle:1.62,zoomSpeed:.6,rotateSpeed:.70});
  const room=mountClassroom(T,scene,new T.Group(),false,en,
    {scale:1,theme:'thermal',table:{x:0,z:0,width:16.8,depth:8.6,pad:false},frontBench:false,sideX:11.8});
  const sun=new T.DirectionalLight(0xfff4df,2.56);sun.position.set(-8,14,6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-9,near:.1,far:38});
  sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00012;
  const rim=new T.DirectionalLight(0xe2eeff,1.24);rim.position.set(2,8,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xecf6ff,0xf3ddc0,.62));

  const rig=new T.Group();scene.add(rig);
  const k=labKit(renderer,en),src=k.supply(rig),meter=k.meter(rig);
  const vapor=handlers.mode==='vapor';
  const single=k.group(rig),pair=k.group(rig);
  const left=k.balance(rig,1.52,'A'),right=k.balance(pair,5.135,'B');
  const jug=k.jug(single),bath=vapor?k.boiler(single):k.bath(single),rack=k.tray(single),tool=k.tools(rig,vapor);
  const monitor=vapor?k.massMonitor(rig):null;
  const A=k.funnel(pair,1.52,'A'),B=k.funnel(pair,5.135,'B');
  const world=(p,x=0,y=0,z=0)=>p.localToWorld(new V(x,y,z));
  const socket=p=>world(p,0,0,.199);
  const pointer=k.ring(scene,k.orange,0,0,0,.235,.032,true);
  const anchors={},targets={},wires=new Map();
  const cables=['red','black','outRed','outBlack'];
  const otherPole={red:'black',black:'red',outRed:'outBlack',outBlack:'outRed'};
  let state,frame=0,lostFocus=false,manual=false,drag,aspect=0;
  function connect(key){
    const a=anchors[key],b=targets[key],output=key.startsWith('out');
    const plus=key==='red'||key==='outRed',m=plus?k.red:k.dark;
    const p=k.group(rig),[x,y,z]=a.toArray(),[u,v,w]=b.toArray();
    k.plug(p,m,x,y,z);
    p.userData.key=key;
    const tip=k.group(p);
    p.userData.tip=tip;k.plug(tip,m,u,v,w);
    if(output){
      const dx=plus?-.66:-.255,dz=plus?3.38:3.13;
      k.wire(p,m,[[x,y,z+.21],[x,y-.045,z+.534],[x+.28,.112,dz-.155],
        [x+.88,.057,dz],[.045,.83,2.938],[.005,v*.79,w+1.71],[u+dx,v-.024,w+.787],[u,v,w+.227]],.043,58);
    }else{
      const dz=plus?3.31:2.925;
      k.wire(p,m,[[x,y,z+.21],[x,y-.046,z+.502],[x-.011,.115,dz-.44],
        [(x+u)*.5,.05,dz],[u-.215,.148,dz-.156],[u,v-.047,w+.493],[u,v,w+.208]],.043);
    }
    return p;
  }
  const has=key=>{const i=parts(state.mode).indexOf(key);return i>=0&&i<state.step};
  const next=()=>parts(state.mode)[state.step]||'run';
  const flights=createFlights(),picker=new T.Raycaster(),pointerXY=new T.Vector2();
  function pieces(key){
    switch(key){
      case 'vessel':return [bath.p];
      case 'cups':return [A.glassware,B.glassware];
      case 'align':case 'funnels':return [A.cone,B.cone];
      case 'ice':return state.mode==='ice'?[A.cone,B.cone]:[bath.p];
      case 'water':return [jug.p];
      case 'tare':return [left.tare,...(state.mode==='ice'?[right.tare]:[])];
      case 'heater':case 'probe':case 'stir':return [tool[key]];
      case 'run':return [src.sw];
      default:return [];
    }
  }
  function onPart(key,pt){
    if(distance(pt,project(anchors[key]))<=Math.max(22,canvas.clientWidth*(cables.includes(key)?.022:.041)))return true;
    pointerXY.set(2*pt[0]/canvas.clientWidth-1,1-2*pt[1]/canvas.clientHeight);
    picker.setFromCamera(pointerXY,camera);
    return pieces(key).some(o=>hitsPart(picker,o));
  }
  // Capture the old poses before place() resolves the final geometry and
  // socket positions. The measurement model still owns each accepted step.
  function beforeFit(key){
    if(!key||key==='water'||key==='tare'||key==='ice'||cables.includes(key))return [];
    const items=pieces(key);
    if(key==='vessel')items.push(jug.p);
    if(key==='align')items.push(tool.heater);
    return items.map(o=>({o,from:o.position.clone(),fromRotation:o.rotation.clone()}))
  }
  function swing(key,poses){
    if(key==='ice'){
      const chunks=state.mode==='ice'?[A.ice,A.core,B.ice,B.core]:[bath.ice];
      for(const o of chunks)flights.move(o,{from:o.position.clone().add(new V(0,2.15,0)),lift:.035,duration:485});
    }
    for(const {o,from,fromRotation} of poses){
      const insert=o===tool.heater||o===tool.probe||o===tool.stir;
      const adjust=key==='align'||key==='funnels';
      const lift=adjust?0:insert?2.73:o===jug.p?.23:1.07;
      const to=o.position.clone();
      const onUpdate=insert&&!adjust?u=>{
        // The long tip must be over the opening before descending.
        const a=T.MathUtils.smoothstep(u,.15,.65);
        o.position.x=from.x+(to.x-from.x)*a;
        o.position.z=from.z+(to.z-from.z)*a;
      }:key==='align'&&o!==tool.heater?()=>{
        const f=o===A.cone?A:B;
        f.stem.position.z=(o.position.z-2.03)*.5;
        f.stem.scale.y=Math.abs(2.03+o.position.z);
      }:undefined;
      flights.move(o,{from,fromRotation,lift,duration:insert&&!adjust?595:482,onUpdate});
    }
    if(cables.includes(key)){
      const group=[...wires.values()].find(g=>g.visible&&g.userData.key===key);
      if(group){
        const cord=group.children.at(-1),count=cord.geometry.index.count;
        flights.move(group,{lift:0,duration:405,onUpdate:u=>{
          cord.geometry.setDrawRange(0,Math.floor(count*u/6)*6);
          group.userData.tip.visible=u>.95;
        }});
      }
    }
  }
  function place(){
    const dual=state.mode==='ice';
    pair.visible=dual;single.visible=!dual;
    const {probe,stir,heater,coil}=tool;
    probe.visible=!dual;
    stir.visible=!dual&&!vapor;
    if(vapor){
      rack.visible=!has('probe');
      monitor.p.visible=has('probe');
    }
    tool.rest.visible=dual;
    bath.lid.visible=has('heater');
    bath.p.position.set(has('vessel')?1.52:3.94,has('vessel')?.89:0,has('vessel')?-.12:2.444);
    jug.p.position.set(has('vessel')?5.14:5.938,0,has('vessel')?1.25:.365);
    for(const f of [A,B]){
      f.glassware.position.set(0,has('cups')?.89:0,has('cups')?-.12:2.856);
      f.cone.position.z=has('align')?-.12:-2.558;
      f.cone.position.y=4.116;
      f.cone.rotation.x=has('funnels')?0:.535;
      f.stem.visible=true;
      f.stem.position.z=(f.cone.position.z-2.03)*.5;
      f.stem.scale.y=Math.abs(2.03+f.cone.position.z);
      f.ice.visible=f.core.visible=has('ice');
    }
    if(dual){
      heater.position.set(has('heater')?1.52:-1.648,has('heater')?4.994:2.49,has('heater')?A.cone.position.z:-1.655);
      coil.scale.set(.86,has('heater')?.806:1,.86);
    }else{
      heater.position.set(...(has('heater')?[1.056,3.656,-.12]:[4.073,2.91,-1.69]));
      coil.scale.set(1,vapor?1.294:1.305,1);
      probe.position.set(...(has('probe')?[vapor?2.015:1.9,vapor?4.051:4.156,.107]:[4.956,3.396,-1.69]));
      if(vapor)probe.rotation.z=has('probe')?-.029:0;
      stir.position.set(...(has('stir')?[2.283,3.722,-.49]:[5.839,2.874,-1.69]));
    }
    Object.assign(anchors,{
      run:world(src.sw,0,0,.18),tare:world(left.tare,0,0,.1),
      cups:world(A.glassware,0,.83,.37),funnels:world(A.cone,0,0,.295),
      align:world(A.cone,0,-1.48),vessel:world(bath.p,0,1.32,.481),
      water:world(jug.p,0,1,.345),ice:dual?world(A.cone,0,.547):world(bath.p,0,2.688),
      heater:world(heater),probe:world(probe,0,.538,.206),stir:world(stir,0,.235),
      red:socket(src.pos),black:socket(src.neg),outRed:socket(meter.sockets[2]),outBlack:socket(meter.sockets[3])
    });
    const pan=world(left.p,0,.92,-.12),port=world(bath.p,0,2.757);
    Object.assign(targets,{
      red:socket(meter.sockets[0]),black:socket(meter.sockets[1]),outRed:socket(tool.pos),outBlack:socket(tool.neg),
      vessel:pan,cups:pan,align:world(A.glassware,0,1.442),water:port,
      heater:dual?world(A.cone,0,.46):world(bath.p,-.464,2.757),
      probe:world(bath.p,vapor?.495:.38,2.757,.227),stir:world(bath.p,.763,2.757,-.37)
    });
    for(const p of wires.values())p.visible=false;
    for(const key of cables){
      if(!has(key))continue;
      const id=key+(!key.startsWith('out')?'':dual?(has('align')?'dual':'stand'):'single');
      if(!wires.has(id))wires.set(id,connect(key));
      wires.get(id).visible=true;
    }
    pointer.position.copy(anchors[next()]);
    pointer.visible=state.phase==='ready';
    renderer.shadowMap.needsUpdate=true;
  }
  function fill(obj,height,base){
    obj.visible=height>.0001;
    obj.scale.y=height;obj.position.y=base+height/2;
  }
  // The jug pours into the open vessel before the lid and heater go on.
  // Derive the jet from the lip's world position, including while orbiting.
  let pouring=null,dripTimer=0;
  function pourStep(){
    const t=Math.min(1,(performance.now()-pouring)/1310);
    const q=Math.min(1,t/.33,(1-t)/.29);
    const u=q*q*(3-2*q),fraction=Math.max(0,Math.min(1,(t-.33)/.38));
    const amount=state.mode==='melt'?100:state.mass;
    jug.p.position.set(5.14-1.274*u,3.737*u,1.25-(vapor?.545:1.37)*u);
    jug.p.rotation.z=.758*u;
    const spout=world(jug.p,-1.132,2.191,0);
    const h=(state.mode==='melt'?state.mass:0)*.00568+.00568*amount*fraction;
    fill(bath.liquid,h,.39);
    if(vapor)bath.boiling(h,null,state.power);
    const surface=1.28+h;
    jug.stream.visible=t>=.33&&t<.71;
    jug.stream.position.set(spout.x,(spout.y+surface)/2,spout.z);
    jug.stream.scale.y=spout.y-surface;
    fill(jug.liquid,1.68-amount*.0042*fraction,.132);
    if(t<1)request();
    else {pouring=null;renderer.shadowMap.needsUpdate=true}
  }
  function animate(time){
    const {mode,mass,power,phase}=state,r=read(state,time),running=phase==='running';
    const ready=state.step===parts(mode).length;
    src.update(state,running);
    // Freeze the wattmeter at the last sample when power is switched off.
    meter.update(ready&&(running||r.t>0)?power:0,vapor?r.dt:r.t,r.energy);
    const tare=has('tare');
    left.ident.visible=mode==='ice';
    if(vapor){
      const water=has('water'),h=water?.00568*r.remaining:0;
      // The dry calorimeter, heater and probe are all tared together.
      const dry=(has('vessel')?186.3:0)+(has('heater')?46.7:0)+(has('probe')?28.4:0);
      left.weigh(tare?(water?r.remaining:0):dry);
      fill(bath.liquid,h,.39);
      fill(jug.liquid,1.68-(water?mass*.0042:0),.132);
      tool.temp(water?k.fmt(r.temp,2)+' °C':'— °C');
      monitor.update(state,r);
      // Slow down the illustrative bubbles at accelerated playback rates.
      // Physics and the balance still advance in SI seconds.
      bath.boiling(h,r.t>=r.boil?r.dt/Math.max(1,handlers.speed()):null,power);
    }else if(mode==='ice'){
      left.weigh(tare?r.a:has('cups')?67.5:0);
      right.weigh(tare?r.b:has('cups')?67.7:0);
      for(const f of [A,B]){
        const remaining=f===A?r.left:r.leftB;
        const scale=Math.cbrt(remaining/245);
        f.ice.scale.setScalar(scale);f.core.scale.setScalar(scale);
        f.ice.position.y=-.926+1.41*scale;
        f.core.position.y=-.926+.635*scale;
        const h=(f===A?r.a:r.b)*.0064;
        fill(f.liquid,h,.103);
        f.drop.visible=running&&remaining>0;
        f.drop.position.y=-1.56-(1.54-h)*Math.pow((r.t*(f===A?.11:.037))%1,2);
      }
    }else{
      const water=has('water'),ice=has('ice'),mix=mode==='melt';
      const m=(ice?mass:0)+(water?(mix?100:mass):0);
      left.weigh(tare?m:has('vessel')?186.3:0);
      const h=water?.00568*m:0;
      fill(bath.liquid,h,.39);
      bath.ice.visible=ice&&r.left>0;
      bath.ice.position.y=water?h+.407:.684;
      bath.ice.scale.setScalar(Math.cbrt(r.left/90));
      fill(jug.liquid,water?1.68-(mix?100:mass)*.0042:1.68,.132);
      tool.temp(has('probe')?k.fmt(r.temp,2)+' °C':'— °C');
      tool.stir.rotation.y=time*.235;
    }
  }

  function project(v){
    const a=v.clone().project(camera);
    return [Math.round((a.x+1)*canvas.clientWidth*.5),Math.round((1-a.y)*canvas.clientHeight*.5)];
  }
  function mark(){
    const points=Object.fromEntries(Object.entries(anchors).map(([key,v])=>[key,project(v)]));
    canvas.dataset.points=JSON.stringify(points);
    canvas.dataset.drop=JSON.stringify(targets[next()]?project(targets[next()]):null);
    canvas.dataset.ports=JSON.stringify(Object.fromEntries(cables.map(key=>[key,project(targets[key])])));
    handlers.mark(points);
    lostFocus=false;
  }
  function draw(){
    frame=0;
    if(!visible||lost||!state||document.hidden||!canvas.clientWidth)return;
    camera.updateMatrixWorld();
    room.beforeRender(camera);
    if(lostFocus)mark();
    if(flights.tick()){
      if(flights.active)request();
      renderer.shadowMap.needsUpdate=true;
    }
    if(pouring!==null)pourStep();
    // Drain to the waste trays until both funnels are aligned. The timed
    // experiment starts with the specified ice mass and two empty cups.
    if(next()==='align'){
      const now=performance.now();
      for(const f of [A,B]){
        f.drop.visible=true;
        f.drop.position.y=-1.56-2.29*((now/1040+(f===A?0:.42))%1)**2;
      }
      if(!dripTimer)dripTimer=setTimeout(()=>{dripTimer=0;request()},50);
    }
    pointer.quaternion.copy(camera.quaternion);
    renderer.render(scene,camera);
  }
  function request(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function reset(){
    const scale=Math.max(1,1.76/camera.aspect);
    orbit.target.set(0,2.22,0);
    camera.position.set(1.32,6.524,19.31).multiplyScalar(scale).add(orbit.target);
    orbit.maxDistance=Math.max(42,scale*30);
    orbit.update();manual=false;lostFocus=true;request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=w/h,quality=handlers.quality();
    camera.aspect=ratio;camera.updateProjectionMatrix();
    const px=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2304,Math.max(840,Math.round(w*Math.max(1.34,devicePixelRatio))));
    const width=Math.min(px,renderer.capabilities.maxTextureSize);
    renderer.setSize(width,Math.min(4096,Math.round(width/(Math.abs(ratio-16/9)<.004?16/9:ratio))),false);
    if(!manual&&Math.abs(aspect-ratio)>.04)reset();
    aspect=ratio;lostFocus=true;request();
  }
  orbit.addEventListener('start',()=>{manual=true});
  orbit.addEventListener('change',()=>{lostFocus=true;request()});
  const target=k.ring(scene,k.orange,0,0,0,.293,.032,true);
  target.visible=false;
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),
    new T.LineBasicMaterial({color:0xff9b15,depthTest:false,toneMapped:false}));
  scene.add(line);line.frustumCulled=false;line.renderOrder=25;line.visible=false;
  function local(e){
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  }
  function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
  // A forgiving snap radius must not allow a red lead to be dropped
  // directly onto the neighbouring black post on small screens.
  function wrongPole(key,pos,ports){
    const other=otherPole[key];
    return other && distance(pos,project(ports[other]))+.5<distance(pos,project(ports[key]));
  }
  on(canvas,'pointerdown',e=>{
    if(!state||drag||!e.isPrimary||e.button!==0)return;
    const key=next(),start=local(e),from=anchors[key],to=targets[key];
    if(!onPart(key,start))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(wrongPole(key,start,anchors)){handlers.part('');return}
    drag={id:e.pointerId,key,from,to,start};
    canvas.setPointerCapture(drag.id);
    if(to){
      target.position.copy(to);target.quaternion.copy(camera.quaternion);target.visible=true;
      line.geometry.attributes.position.setXYZ(0,from.x,from.y,from.z);
    }
    request();
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){
      if(state&&e.pointerType==='mouse'&&!e.buttons)canvas.style.cursor=onPart(next(),local(e))?'pointer':'grab';
      return
    }
    if(e.pointerId!==drag.id||!drag.to)return;
    const [x,y]=local(e);
    const v=new V(x*2/canvas.clientWidth-1,1-y*2/canvas.clientHeight,drag.from.clone().project(camera).z).unproject(camera);
    line.geometry.attributes.position.setXYZ(1,v.x,v.y,v.z);
    line.geometry.attributes.position.needsUpdate=true;line.visible=true;request();
  },true);
  function end(e){
    if(e.pointerId!==drag?.id)return;
    const {id,key,start,to}=drag;drag=null;
    line.visible=target.visible=false;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    request();
    if(e.type!=='pointerup'||key!==next())return;
    const pos=local(e);
    if(distance(pos,start)>12&&(!to||wrongPole(key,pos,targets)||distance(pos,project(to))>Math.max(24,canvas.clientWidth*.037))){
      handlers.part('');return;
    }
    if(key==='run')handlers.run();else handlers.part(key);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,end,true);
  on(canvas,'keydown',e=>{if(e.key==='Escape'&&drag)end({pointerId:drag.id})});
  on(document,'visibilitychange',request);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true});
  on(canvas,'webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;resize()});
  const observer=new ResizeObserver(resize);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()});
  observer.observe(canvas);visibility.observe(canvas);resize();
  function destroy(){
    flights.clear();clearTimeout(dripTimer);
    lifetime.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame);
    orbit.dispose();room.dispose();sun.shadow.dispose();reflections.dispose();
    const resources=new Set([k.dark]);
    scene.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.isInstancedMesh)resources.add(o);
      for(const material of [].concat(o.material||[])){
        resources.add(material);
        for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
      }
    });
    for(const item of resources)item.dispose();
    renderer.dispose();
  }
  return {
    spatial:true,resize,reset,destroy,
    show(s,time){
      const changed=!state||s.mode!==state.mode||s.step!==state.step||s.phase!==state.phase;
      const key=changed&&state&&s.mode===state.mode&&s.step===state.step+1?next():null;
      if(changed&&flights.active)flights.finish();
      const poses=beforeFit(key);
      if(changed){
        const pour=state && s.mode===state.mode && s.step===state.step+1 && next()==='water';
        pouring=pour&&!matchMedia('(prefers-reduced-motion: reduce)').matches?performance.now():null;
        jug.stream.visible=false;jug.p.rotation.z=0;
      }
      if(state!==s)lostFocus=true;
      state=s;
      if(changed){place();lostFocus=true}
      animate(time);
      if(key)swing(key,poses);
      if(s.phase==='running'){cancelAnimationFrame(frame);draw()}else request();
    }
  };
}
