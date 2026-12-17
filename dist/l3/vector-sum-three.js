import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment,origin,azimuth} from './vector-sum-equipment.js?v=177';
import {marker} from './cradle-panel.js?v=166';
import {createFlights,tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController(),flights=createFlights(handlers.reduced);
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.77;
scene.background=new T.Color(0xeaf5ff);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.8,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:14.4,table:{x:0,z:0,width:38/scale,depth:23/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,3.08);sun.position.set(-13,19,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.2,far:58});
sun.shadow.radius=2;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xfff3df,.922));
const rig=equipment(renderer,scene,en),{list}=rig;
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:145,minPolarAngle:.007,maxPolarAngle:1.52,zoomSpeed:.67,rotateSpeed:.63});
const {badge,target}=marker(T,scene);
let lost=false,disposed=false,visible=true,shadowAt=-Infinity,lastPoint='';
let approach=null,missedDrop=false;
let cfg,pose,stage=-1,flight=null,drag=null,view='desk',frame=0;
const progress=[0,0,0,0];let placed=[false,false,false,false],guide;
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
 view=id;approach=null;
 const from=animate&&!handlers.reduced.matches?{eye:camera.position.clone(),focus:orbit.target.clone()}:null;
 const a=camera.aspect,tar=orbit.target,dir=new V();
 let h;
 if(id==='meter'){
  rig.lcd.face.getWorldPosition(tar);rig.lcd.face.getWorldDirection(dir);h=Math.max(10.53,13.15/a);
 }else if(id==='top'){
  if(stage===4){
   tar.set(origin.x,origin.y,origin.z);
   h=Math.max(19.99,21.53/a);
  }else{
   tar.set(.1,4,0);h=Math.max(22.95,37.78/a);
  }
  dir.set(0,35,.4);
 }else{
  tar.set(.38,4.45,-.1);dir.set(1.36,25.85,32);
  h=Math.max(21.06,36.45/a);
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
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||disposed)return;
 const aspect=w/h,quality=handlers.quality();
 const max=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2560,Math.max(w>=760?1920:1080,Math.round(w*Math.max(1.65,devicePixelRatio))));
 const W=Math.min(max,Math.round(4096*aspect)),H=Math.round(W/(Math.abs(aspect-16/9)<.008?16/9:aspect));
 if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
 const change=Math.abs(camera.aspect-aspect)>.01;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 if(change&&view!=='free')fit(view);
 request()
}

function position(id,u){
 rig.position(id,u);
 progress[id]=u;
}
function land(){
 flights.finish();flight=null;
 rig.update(cfg,pose,guide,placed);
 delete canvas.dataset.flying;
 handlers.moving(false);
 if(missedDrop){missedDrop=false;handlers.warn()}
}
function glide(id,to){
 const {o}=list[id],from=progress[id]??0;
 flight=id;canvas.dataset.flying=String(id);handlers.moving(true,id);
 flights.move(o,{lift:0,duration:Math.max(195,Math.abs(to-from)*(id===2?1070:925)),onUpdate:u=>position(id,from+(to-from)*u)});
 if(!flights.active)land();
 request();
}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
 if(d.part!=null)position(d.part,0);
}
function show(state,p,_live,options){
 const next=[state.ring,state.first,state.second,state.meter];
 const changed=!cfg||next.some((b,i)=>b!==placed[i]);
 const add=cfg&&changed&&next[stage]&&!placed[stage]&&
  next.every((b,i)=>i===stage||b===placed[i])?stage:-1;
 if(changed){cancel();if(flight!==null)land()}
 cfg=state;pose=p;guide=options;
 if(changed){
  placed=next;stage=placed.indexOf(false);if(stage<0)stage=4;
  for(const k in points)delete points[k];
  if(view==='meter'||stage===0)fit();
 }
 rig.update(cfg,pose,guide,add<0?placed:placed.map((b,i)=>b&&i!==add));
 for(let i=0;i<4;i++)if(i!==add&&i!==flight)position(i,placed[i]?1:0);
 if(add>=0)glide(add,1);
 request();
}
function markers(){
 const step=flight===null?stage:flight;
 badge.visible=target.visible=step<4&&view!=='meter';
 if(badge.visible){
  const a=list[step];
  badge.userData.number(step+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.copy(rig.drops[step]);
  const size=clamp(32*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.68,3.45);
  badge.scale.setScalar(size);target.scale.setScalar(size);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(stage===4&&flight===null){
  for(const [key,v] of Object.entries(rig.handles))points[key]=project(v);
  for(const [key,o] of Object.entries(rig.weights))points['load'+key]=project(point.set(0,.5,0).add(o.position));
 }
 if(flight!==null)points.flying=project(list[flight].o.position);
 else delete points.flying;
 const data=JSON.stringify(points);
 if(lastPoint!==data){canvas.dataset.points=data;lastPoint=data}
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
 camera.updateMatrixWorld(true);
 markers();
 rig.faceCamera(camera);room.beforeRender(camera);
 if(!flights.active&&!drag||now-shadowAt>=60){
  renderer.shadowMap.needsUpdate=true;shadowAt=now;
 }
 renderer.render(scene,camera);
 if(flights.active)request();
}
function hit(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(flight!==null)return null;
 if(stage<4&&badge.visible&&points.part){
  if(dist(pos,points.part)<22||dist(pos,points.drop)<21||hitsPart(ray,list[stage].o))return {part:stage};
  for(let i=stage+1;i<4;i++)if(!placed[i]&&hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===4){
  if(hitsPart(ray,rig.read))return {run:true};
  if(view!=='meter'){
   const handles=[['pulleyB','angle',2],['sensorC','beta',3]].map(([name,key,i])=>({
    key,i,height:rig.handles[name].y,distance:points[name]?dist(pos,points[name]):Infinity
   })).sort((a,b)=>a.distance-b.distance);
   if(handles[0].distance<21)return handles[0];
   for(const item of handles)if(hitsPart(ray,list[item.i].o))return item;
   for(const [name,mass] of Object.entries(rig.weights)){
    if(mass.visible&&hitsPart(ray,mass))return {key:name,load:true};
   }
   const p=coord(pos,origin.y-.972);
   if(p&&Math.abs(p.length()-6.45)<.935){
    const deg=bearing(p);
    return {key:deg>180?'beta':'angle',height:origin.y-.972,dial:true};
   }
  }
 }
 return ray.intersectObject(rig.lcd.face).length?{meter:true}:null;
}
// Intersect the actual plane of the selected handle, then compensate
// for the initial grab offset. The physical zero mark rotates with the dial.
function coord(pos,height){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 const {direction:d,origin:o}=ray.ray;
 if(Math.abs(d.y)<.035)return null;
 const t=(height-o.y)/d.y;
 if(t<0)return null;
 return new T.Vector2(o.x+t*d.x-origin.x,origin.z-o.z-t*d.z);
}
function bearing(p){return ((Math.atan2(p.y,p.x)-azimuth(0))*180/Math.PI+360)%360}
function valueAt(d,pos){
 if(d.load)return [d.key,Math.round((d.initial+(pos[1]-d.start[1])*15/canvas.clientHeight)*10)/10];
 const p=coord(pos,d.height);
 if(!p||!d.startPoint||p.length()<.33)return [d.key,d.initial];
 const change=(bearing(p)-bearing(d.startPoint)+540)%360-180;
 const value=d.dial?bearing(p):d.initial+change;
 return [d.key,d.key==='angle'?Math.round(value):Math.round(10*value)/10];
}
on(canvas,'pointerdown',e=>{
 if(drag||flight!==null){e.stopImmediatePropagation();return}
 if(!cfg||e.button!==0||!e.isPrimary)return;
 const start=xy(e),action=hit(start);if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
 approach=null;
 if(action.wrong){handlers.warn();return}
 if(action.run){handlers.select('start');return}
 if(action.meter){fit(view==='meter'?'desk':'meter',true);return}
 canvas.setPointerCapture(e.pointerId);
 const common={id:e.pointerId,start,moved:false};
 if(action.part!=null){
  const drop=points.drop;
  drag={...common,part:action.part,drop,span:Math.max(1,dist(start,drop))};
 }else{
  drag={...common,...action,initial:pose[action.key],startPoint:action.load?null:coord(start,action.height)};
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
 }else handlers.preview(...valueAt(drag,pos));
},true);
function end(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.part==null){
  if(!released)handlers.revert();
  else if(d.moved||d.dial)handlers.release(...valueAt(d,xy(e)));
  return;
 }
 const aligned=released&&dist(xy(e),d.drop)<Math.max(23,Math.min(d.span*.56,canvas.clientWidth*.06));
 if(released&&(!d.moved||aligned)){handlers.fit(d.part);if(placed[d.part])return}
 missedDrop=released;
 glide(d.part,0);
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end,true);
on(window,'blur',()=>{if(drag){cancel();handlers.revert()}});
on(document,'visibilitychange',request);
on(canvas,'webglcontextlost',()=>{lost=true});
on(canvas,'webglcontextrestored',()=>{lost=false;resize()});
const sizes=new ResizeObserver(resize),visibility=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)request()});
sizes.observe(canvas);visibility.observe(canvas);resize();fit();
function destroy(){
 disposed=true;life.abort();cancelAnimationFrame(frame);flights.clear();
 sizes.disconnect();visibility.disconnect();orbit.dispose();room.dispose();rig.dispose?.();sun.shadow.dispose();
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
