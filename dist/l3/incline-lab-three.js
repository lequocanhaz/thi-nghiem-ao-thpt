import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment} from './incline-lab-equipment.js?v=170';
import {marker} from './cradle-panel.js?v=166';
import {drawPanel,drawClock} from './incline-lab-panel.js?v=170';
import {accessories} from './incline-lab-hardware.js?v=170';
import {instrument} from './pendulum-lab-panel.js?v=167';
import {motionLayer} from './laboratory-frame.js?v=134';
import {createFlights,tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController(),flights=createFlights(handlers.reduced);
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.045;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.66;
scene.background=new T.Color(0xeaf5ff);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.61,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:13.8,table:{x:0,z:0,width:34/scale,depth:16/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,2.92);sun.position.set(-13,19,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.2,far:58});
sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xffebd7,.706));
const rig=equipment(renderer,scene,en),extra=accessories(renderer,scene,rig,en),{list}=rig,screen=instrument(renderer,scene,en);
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:115,minPolarAngle:.12,maxPolarAngle:1.56,zoomSpeed:.71,rotateSpeed:.65});

const {badge,target}=marker(T,scene),still=motionLayer(T);
let approach=null,missedDrop=false;

let cfg,model,time=0,live=false,stage=-1,flight=null,drag=null,view='desk',frame=0;
let slots=[],progress=[],showVectors=true;
const hinge=new T.Vector3(3,1.55,0),axle=new T.Vector3(0,0,1);
const deg=Math.PI/180;
const foreground=[...list.map(p=>p.o),extra.vectorSet,screen.face];
let cached=false,lost=false,disposed=false,visible=true,shadowAt=-Infinity,lastScreen=-Infinity,stamp='',lastPoint='';
const V=T.Vector3,point=new V(),mouse=new T.Vector2(),ray=new T.Raycaster();
const clamp=T.MathUtils.clamp,ease=T.MathUtils.smoothstep;

const points={};
const project=v=>{
 const q=point.copy(v).project(camera);
 return [(1+q.x)*canvas.clientWidth/2,(1-q.y)*canvas.clientHeight/2];
};
const xy=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function request(){
 if(!frame&&!disposed&&!document.hidden&&!lost&&visible)frame=requestAnimationFrame(paint);
}
function fit(id='desk',animate=false){
 still.invalidate();view=id;approach=null;
 const from=animate&&!handlers.reduced.matches?{eye:camera.position.clone(),focus:orbit.target.clone()}:null;
 const a=camera.aspect,tar=orbit.target,dir=new V();
 let h;
 if(id==='meter'){
  screen.face.getWorldPosition(tar);screen.face.getWorldDirection(dir);h=Math.max(7.85,11.35/a);
 }else if(id==='room'){
  tar.set(0,6,0);dir.set(16,13,34);h=Math.max(24,45/a);
 }else if(id==='close'){
  tar.set(-5.59,7.07,0);dir.set(1,6,42);
  h=Math.max(19.5,22.4/a);
 }else{
  tar.set(-.1,7,.58);dir.set(1.65,10.5,44);
  h=Math.max(20.25,35.4/a);
 }
 camera.position.copy(dir.normalize().multiplyScalar(h/(2*Math.tan(camera.fov*Math.PI/360)))).add(tar);
 if(from){
  approach={...from,goal:camera.position.clone(),target:tar.clone(),start:performance.now()};
  camera.position.copy(from.eye);tar.copy(from.focus);
 }
 orbit.update();camera.updateMatrixWorld();handlers.camera(id);
 canvas.dataset.view=id;request();
}
orbit.addEventListener('change',request);
orbit.addEventListener('start',()=>{approach=null;view='free';canvas.dataset.view=view;handlers.camera(view)});
function resize(){
 still.invalidate();
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||disposed)return;
 const aspect=w/h,quality=handlers.quality();
 const max=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2560,Math.max(1080,Math.round(w*Math.max(1.5,devicePixelRatio))));
 const W=Math.min(max,Math.round(4096*aspect)),H=Math.round(W/(Math.abs(aspect-16/9)<.008?16/9:aspect));
 if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
 const change=Math.abs(camera.aspect-aspect)>.01;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 if(change&&view!=='free')fit(view);
 request()
}

function position(id,u){
 const {o,home}=list[id],slot=slots[id],k=ease(u,.06,.9);
 // Clear the bench first, then lower the part onto its mounting point.
 const lift=id===0?3.6:id===1?2.1:id===4?1.45:2.75;
 const top=Math.max(home[1],slot.y)+lift;
 const arc=id===0?1.3*Math.sin(Math.PI*k):0;
 o.position.set(home[0]+(slot.x-home[0])*k+arc,
  home[1]+(top-home[1])*ease(u,0,.48)-(top-slot.y)*ease(u,.57,1),
  home[2]+(slot.z-home[2])*k);
 o.rotation.z=slot.turn*k;
 if(id===1)rig.support(k*cfg.angle);
 progress[id]=u;
}
function layout(){
 list[5].o.position.set(-4.3,0,5);
 slots=list.map(({o})=>({...o.position,turn:o.rotation.z}));
 for(let id=0;id<list.length;id++)position(id,id<stage?1:0);
}
function land(){
 flights.finish();flight=null;
 delete canvas.dataset.flying;
 handlers.moving(false);
 if(missedDrop){missedDrop=false;handlers.warn()}
 if(stage===6&&canvas.clientWidth<540&&view==='desk')fit('close',true);
}
function glide(id,to){
 const {o}=list[id],from=progress[id]??0;
 flight=id;canvas.dataset.flying=String(id);handlers.moving(true,to?id:null);
 flights.move(o,{lift:0,duration:Math.max(180,Math.abs(to-from)*(id===0||id===1?1060:915)),onUpdate:u=>position(id,from+(to-from)*u)});
 if(!flights.active)land();
 request();
}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
 if(d.part!=null)position(d.part,0);
}
function show(state,p,t,playing,trace){
 const changed=state.step!==stage,add=stage>=0&&state.step===stage+1;
 const id=add?stage:null;
 const oldProgress=add?progress[id]:0;
 if(changed||state.phase==='running'&&cfg?.phase!=='running'){
  cancel();if(flight!==null)land();
 }
 cfg=state;model=p;time=t;live=playing;showVectors=trace;
 if(changed){
  stage=state.step;
  for(const key in points)delete points[key];
  rig.update(cfg,p.at(0),[false,false]);layout();
  if(view==='meter'||view==='close'||stage===0)fit();
  if(add){position(id,oldProgress);glide(id,1)}
  else if(stage===6&&canvas.clientWidth<540)fit('close');
 }
 if(!playing)stamp='';
 if(playing&&visible&&!lost&&!disposed&&!document.hidden){
  if(frame)cancelAnimationFrame(frame);
  paint(performance.now());
 }else request();
}
function markers(){
 const step=flight===null?stage:flight;
 const assembling=step<6&&view!=='meter';
 badge.visible=target.visible=assembling;
 if(assembling){
  const id=step,a=list[id];
  badge.userData.number(step+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.copy(slots[id]);
  if(id===0){target.position.x+=2.4;target.position.y+=.74}
  if(id===1)target.position.copy(hinge);
  if(id===2)target.position.copy(rig.gateA);
  if(id===3)target.position.copy(rig.gateB);
  if(id===4)target.position.copy(rig.block);
  if(id===5)target.position.y+=.9;
  const size=clamp(30*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.72,3.5);
  badge.scale.setScalar(size);target.scale.setScalar(size);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(!live){
  if(stage===6&&flight===null){
   for(const name of ['handle','gateA','gateB','block'])points[name]=project(rig[name]);
  }
  if(flight!==null)points.flying=project(list[flight].o.position);
  else delete points.flying;
  const data=JSON.stringify(points);
  if(lastPoint!==data){canvas.dataset.points=data;lastPoint=data}
 }
}
function paint(now){
 frame=0;
 if(!cfg||disposed||lost||!visible||document.hidden)return;
 if(flights.tick(now)&&!flights.active)land();
 if(approach){
  const u=ease(now-approach.start,0,340);
  camera.position.lerpVectors(approach.eye,approach.goal,u);
  orbit.target.lerpVectors(approach.focus,approach.target,u);
  orbit.update();
  if(u===1)approach=null;
  else request();
 }
 const f=model.at(time);
 const ready=stage===6&&flight===null;
 if(ready){
  rig.update(cfg,f,[0,1].map(i=>time>=model.passes[i]&&time-model.passes[i]<.1));
 }
 extra.vectors(cfg,model,ready&&showVectors);
 camera.updateMatrixWorld(true);
 markers();
 const step=flight===null?stage:flight;
 const key=step;
 if(key!==stamp||now-lastScreen>=65&&live){
   const display=step===stage?cfg:{...cfg,step};
   screen.update((g,w,h)=>drawPanel(g,w,h,display,model,f,time,en));
   extra.lcd.update((g,w,h)=>drawClock(g,w,h,display,model,time,en));
   stamp=key;lastScreen=now;
 }
 room.beforeRender(camera);
 // Cache only the stationary backdrop for a fixed front camera. Keep
 // the complete depth pass during assembly, free rotation and zoom.
 const fixed=live&&!approach&&stage===6&&flight===null&&(view==='desk'||view==='close');
 if(!fixed&&((!live&&!flights.active)||now-shadowAt>=38)||fixed&&!cached){
  renderer.shadowMap.needsUpdate=true;shadowAt=now;
 }
 cached=fixed;
 still.draw(renderer,scene,camera,fixed?foreground:null);
 if(flights.active)request();
}
// The centre line of the long track is also tappable between engraved marks.
function nearRail(pos){
 const o=list[1].o;
 const [x,y]=project(o.localToWorld(new V(-18,0,0)));
 const [u,v]=project(o.localToWorld(new V(0,0,0)));
 const dx=u-x,dy=v-y;
 const t=clamp(((pos[0]-x)*dx+(pos[1]-y)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(pos[0]-x-dx*t,pos[1]-y-dy*t)<13;
}
function hit(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(flight!==null)return null;
 if(stage<6&&badge.visible&&points.part){
  if(dist(pos,points.part)<22||dist(pos,points.drop)<21||hitsPart(ray,list[stage].o)||stage===1&&nearRail(pos))return {part:stage};
  for(let i=stage+1;i<list.length;i++)if(hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===6&&cfg.phase!=='running'&&points.block){
  const keys=['handle','gateA','gateB','block'];
  const selected=keys.map(index=>({index,d:dist(pos,points[index])})).sort((a,b)=>a.d-b.d)[0];
  if(selected.d<17)return selected;
  for(const i of [4,2,3,1])if(hitsPart(ray,list[i].o))return {index:keys[i-1]};
  if(selected.d<23)return selected;
 }
 return stage===6&&ray.intersectObject(screen.face).length?{meter:true}:null;
}
// Project each possible physical setting through the current camera. This
// preserves the grab offset and the direction of travel after orbiting.
function valueAt(d,pos){
 const x=d.center[0]+pos[0]-d.start[0],y=d.center[1]+pos[1]-d.start[1];
 const isAngle=d.index==='handle';
 let best=Infinity,value=d.initial;
 for(let n=isAngle?0:20;n<=(isAngle?45:95);n++){
  point.copy(d.origin);
  if(isAngle)point.sub(hinge).applyAxisAngle(axle,(d.initial-n)*deg).add(hinge);
  else point.addScaledVector(d.unit,n-d.initial);
  const [u,v]=project(point);
  const error=(x-u)**2+(y-v)**2;
  if(error<best){best=error;value=n}
 }
 return value;
}
on(canvas,'pointerdown',e=>{
 if(drag||flight!==null){e.stopImmediatePropagation();return}
 if(!cfg||e.button!==0||!e.isPrimary)return;
 const start=xy(e),action=hit(start);if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
 approach=null;
 if(action.wrong){handlers.warn();return}
 if(action.meter){fit(view==='meter'?'desk':'meter');return}
 canvas.setPointerCapture(e.pointerId);
 const common={id:e.pointerId,start,moved:false};
 if(action.part!=null){
  const drop=points.drop;
  drag={...common,part:action.part,drop,span:Math.max(1,dist(start,drop))};
 }else{
  const index=action.index,origin=rig[index].clone();
  const initial=index==='handle'?cfg.angle:cfg[index];
  const unit=new V(.15,0,0).applyAxisAngle(axle,-cfg.angle*deg);
  drag={...common,index,origin,initial,center:project(origin),unit};
 }
},true);
on(canvas,'pointermove',e=>{
 if(!cfg)return;
 const pos=xy(e);
 if(!drag){
  if(!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=hit(pos)?'pointer':'grab';
  return;
 }
 if(drag.id!==e.pointerId)return;
 e.stopImmediatePropagation();
 if(!drag.moved&&dist(drag.start,pos)<(drag.part==null?4:tapSlop(e)))return;
 drag.moved=true;
 if(drag.part!=null){
  position(drag.part,.95*clamp(1-dist(pos,drag.drop)/drag.span,0,1));request();
 }else if(drag.index!=='block')handlers.preview(drag.index,valueAt(drag,pos));
},true);
function end(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.part==null){
  if(!released)handlers.revert();
  else if(!d.moved)handlers.select(d.index);
  else if(d.index!=='block')handlers.release(d.index,valueAt(d,xy(e)));
  return;
 }
 const aligned=released&&dist(xy(e),d.drop)<Math.max(23,Math.min(d.span*.56,canvas.clientWidth*.06));
 if(released&&(!d.moved||aligned)&&handlers.fit(stage))return;
 missedDrop=released;
 glide(d.part,0);
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end,true);
on(window,'blur',()=>{if(drag){cancel();handlers.revert()}});
on(document,'visibilitychange',request);
on(canvas,'webglcontextlost',()=>{lost=true});
on(canvas,'webglcontextrestored',()=>{lost=false;stamp='';resize()});
const sizes=new ResizeObserver(resize),visibility=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)request()});
sizes.observe(canvas);visibility.observe(canvas);resize();fit();
function destroy(){
 disposed=true;life.abort();cancelAnimationFrame(frame);flights.clear();
 sizes.disconnect();visibility.disconnect();orbit.dispose();still.dispose();room.dispose();rig.dispose?.();sun.shadow.dispose();
 const resources=new Set();
 scene.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const mat of [].concat(o.material||[])){
     resources.add(mat);
     for(const key in mat)if(mat[key]?.isTexture)resources.add(mat[key]);
   }
   if(o.isInstancedMesh)resources.add(o)
 });
 for(const item of resources)item.dispose();
 env.dispose();renderer.dispose()
}
return {show,resize,fit,destroy};
}
