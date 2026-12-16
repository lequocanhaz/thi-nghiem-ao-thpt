import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment} from './cradle-equipment.js?v=166';
import {drawPanel,marker} from './cradle-panel.js?v=166';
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
const scale=1.37,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:11.8,table:{x:0,z:-3.35/scale,width:30/scale,depth:22.7/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,2.92);sun.position.set(-13,19,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.2,far:58});
sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xffebd7,.706));
const rig=equipment(renderer,scene,en),{list,screen,balls,pivots}=rig;
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:115,minPolarAngle:.12,maxPolarAngle:1.56,zoomSpeed:.71,rotateSpeed:.65});

const {badge,target}=marker(T,scene),still=motionLayer(T);
let cfg,model,time=0,live=false,stage=-1,flight=null,drag=null,view='desk',frame=0;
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
function fit(id='desk'){
 still.invalidate();view=id;
 const a=camera.aspect,tar=orbit.target,dir=new V();
 let h;
 if(id==='meter'){
  screen.face.getWorldPosition(tar);screen.face.getWorldDirection(dir);
  h=Math.max(4.9,15.4/a);
 }else if(id==='room'){
  tar.set(0,4.7,-.4);dir.set(16,13,34);h=Math.max(19,38/a);
 }else if(id==='close'){
  tar.set(0,3.92,0);dir.set(0,2,38);h=Math.max(7.3,21.15/a);
 }else{
  tar.set(0,4.56,.35);dir.set(.76,9.25,39);
  h=Math.max(14.58,27.8/a);
 }
 camera.position.copy(dir.normalize().multiplyScalar(h/(2*Math.tan(camera.fov*Math.PI/360)))).add(tar);
 orbit.update();camera.updateMatrixWorld();handlers.camera(id);
 canvas.dataset.view=id;request();
}
orbit.addEventListener('change',request);
orbit.addEventListener('start',()=>{view='free';canvas.dataset.view=view;handlers.camera(view)});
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

function position(i,u){
 const {o,home,slot,homeRot,lift}=list[i],a=ease(u,.18,.82);
 // Raise the catches clear of the case before moving inward. Extend the
 // two cords only after the bob is above its own hook.
 const top=i>=3?Math.max(3.26,slot[1]+1.4):lift;
 o.position.set(home[0]+(slot[0]-home[0])*a,
    home[1]+(top-home[1])*ease(u,0,.36)-(top-slot[1])*ease(u,.69,1),
    home[2]+(slot[2]-home[2])*a);
 if(homeRot)o.rotation.set(...homeRot.map(q=>q*(1-a)));
 if(i>=3)rig.setHang(i-3,ease(u,.58,1));
 o.userData.progress=u;
}
function layOut(){
 for(let i=0;i<list.length;i++)position(i,i<stage?1:0);
}
function land(){
 flights.finish();flight=null;
 delete canvas.dataset.flying;
 handlers.moving(false);
}
function glide(i,to){
 const o=list[i].o,from=o.userData.progress??0;
 flight=i;canvas.dataset.flying=String(i);handlers.moving(true);
 flights.move(o,{lift:0,duration:Math.max(185,Math.abs(to-from)*(i<3?880:735)),onUpdate:u=>position(i,from+(to-from)*u)});
 if(!flights.active)land();
 request();
}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
 if(d.part!=null)position(d.part,0);
}
function show(state,p,t,playing){
 const changed=state.step!==stage;
 const add=stage>=0&&state.step===stage+1;
 if(changed||state.phase==='running'&&cfg?.phase!=='running'){
  cancel();
  if(flight!==null)land();
 }
 cfg=state;model=p;time=t;live=playing;
 if(changed){
  stage=state.step;
  for(const key in points)delete points[key];
  if(view==='meter'||view==='close')fit();
  if(add)glide(stage-1,1);
  else layOut();
 }
 if(!playing)stamp='';
 if(playing&&visible&&!lost&&!disposed&&!document.hidden){
  if(frame)cancelAnimationFrame(frame);
  paint(performance.now());
 }else request();
}
function markers(){
 const assembling=stage<8&&flight===null&&view!=='meter';
 badge.visible=target.visible=assembling;
 if(assembling){
  const a=list[stage];
  badge.userData.number(stage+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.fromArray(a.slot);
  if(stage<3)target.position.y+=stage===0?1.05:7.7;
  if(stage===0)target.position.x=8.2;
  const size=clamp(28*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.62,2.6);
  badge.scale.setScalar(size);target.scale.setScalar(size*1.07);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(stage===8&&!live){
  for(let i=0;i<5;i++){
   points['ball'+i]=project(list[3+i].o.position);
   points['pivot'+i]=project(pivots[i]);
  }
 }
 if(!live){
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
 const f=model.at(time);
 if(stage===8&&flight===null)rig.setAngles(f.angles);
 camera.updateMatrixWorld(true);
 markers();
 const key=stage+'|'+f.hits+'|'+cfg.side+'|'+cfg.count;
 if(key!==stamp||now-lastScreen>=60&&live){
   screen.update((g,w,h)=>drawPanel(g,w,h,stage,cfg,model,f,time,en));
   stamp=key;lastScreen=now;
 }
 room.beforeRender(camera);
 // Cache only the stationary backdrop for a fixed front camera. Keep
 // the complete depth pass during assembly, free rotation and zoom.
 const fixed=stage===8&&flight===null&&(view==='desk'||view==='close');
 if(!fixed&&((!live&&!flights.active)||now-shadowAt>=38)||fixed&&!cached){
  renderer.shadowMap.needsUpdate=true;shadowAt=now;
 }
 cached=fixed;
 still.draw(renderer,scene,camera,fixed?rig.foreground:null);
 if(flights.active)request();
}
function hit(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(flight!==null)return null;
 if(stage<8&&badge.visible&&points.part&&points.drop){
  if(dist(pos,points.part)<Math.max(20,canvas.clientWidth*.02)||hitsPart(ray,list[stage].o))return {part:stage};
  for(let i=stage+1;i<8;i++)if(hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===8&&cfg.phase!=='running'&&points.ball0){
  // Prefer a real surface. The nearest projected centre also gives tiny
  // balls a usable touch margin without favouring their left neighbour.
  const actual=ray.intersectObjects(balls,false)[0];
  if(actual)return {index:balls.indexOf(actual.object)};
  let best=20,chosen=-1;
  for(let i=0;i<5;i++){
   const distance=dist(pos,points['ball'+i]);
   if(distance<best){best=distance;chosen=i}
  }
  if(chosen>=0)return {index:chosen};
 }
 return ray.intersectObject(screen.face).length?{meter:true}:null;
}
// Locate the grab point on the projected circular arc, not on an axis
// in world space. A rear view naturally reverses the direction of a pull.
function angleAt(d,pos){
 const x=d.center[0]+pos[0]-d.start[0],y=d.center[1]+pos[1]-d.start[1];
 const pivot=pivots[d.index];
 let best=Infinity,angle=0;
 for(let a=-60;a<=60;a++){
  const t=a*Math.PI/180;
  const [u,v]=project(point.set(pivot.x+7.2*Math.sin(t),pivot.y-7.2*Math.cos(t),0));
  const error=(x-u)**2+.5*(y-v)**2;
  if(error<best){best=error;angle=a}
 }
 return angle;
}
on(canvas,'pointerdown',e=>{
 if(drag){e.stopImmediatePropagation();return}
 if(!cfg||e.button!==0||!e.isPrimary)return;
 const start=xy(e),action=hit(start);if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
 if(action.wrong){handlers.warn();return}
 if(action.meter){fit(view==='meter'?'desk':'meter');return}
 canvas.setPointerCapture(e.pointerId);
 const common={id:e.pointerId,start,moved:false};
 if(action.part!=null){
  const drop=points.drop;
  drag={...common,part:stage,drop,span:Math.max(1,dist(start,drop))};
 }else{
  drag={...common,index:action.index,center:points['ball'+action.index]};
  handlers.prepare();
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
 }else handlers.preview(drag.index,angleAt(drag,pos));
},true);
function end(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.part==null){
  if(!released)handlers.revert();
  else if(!d.moved)handlers.select(d.index);
  else handlers.release(d.index,angleAt(d,xy(e)));
  return;
 }
 const aligned=released&&dist(xy(e),d.drop)<Math.max(23,Math.min(d.span*.56,canvas.clientWidth*.06));
 if(released&&(!d.moved||aligned)&&handlers.fit(d.part))return;
 glide(d.part,0);
 if(released)handlers.warn();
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
