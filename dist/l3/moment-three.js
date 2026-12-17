import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment,origin,reach,unit} from './moment-equipment.js?v=179';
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
const scale=1.8,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:14.4,table:{x:0,z:0,width:41/scale,depth:20/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,3.08);sun.position.set(-13,24,16);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.2,far:72});
sun.shadow.radius=2;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xfff3df,.922));
const rig=equipment(renderer,scene,en),{list}=rig;
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:145,minPolarAngle:.007,maxPolarAngle:1.58,zoomSpeed:.67,rotateSpeed:.63});
const {badge,target}=marker(T,scene);
let lost=false,disposed=false,visible=true,shadowAt=-Infinity,lastPoint='';
let approach=null,missedDrop=false;
let cfg,pose,stage=-1,flight=null,drag=null,view='desk',frame=0;
let progress=[0,0,0],placed=[false,false,false],guide;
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
  rig.lcd.face.getWorldPosition(tar);rig.lcd.face.getWorldDirection(dir);h=Math.max(11.62,11.5/a);
 }else if(id==='front'&&stage===3){
  tar.set(-5,9.76,-.3);dir.set(0,.002,1);
  h=Math.max(19.94,26.81/a);
 }else{
  tar.set(.12,8.084,-.32);dir.set(id==='front'?0:2.733,11.7,43);
  h=Math.max(24.69,42.08/a);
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
 const next=[state.arm,state.tether,state.meter];
 const changed=!cfg||next.some((b,i)=>b!==placed[i]);
 const add=cfg&&changed&&next[stage]&&!placed[stage]&&
  next.every((b,i)=>i===stage||b===placed[i])?stage:-1;
 if(changed){cancel();if(flight!==null)land()}
 cfg=state;pose=p;guide=options;
 if(changed){
  placed=next;stage=placed.indexOf(false);if(stage<0)stage=3;
  for(const k in points)delete points[k];
  if(view==='meter'||view==='front'||stage===0)fit();
 }
 rig.update(cfg,pose,guide,add<0?placed:placed.map((b,i)=>b&&i!==add));
 for(let i=0;i<3;i++)if(i!==add&&i!==flight)position(i,placed[i]?1:0);
 if(add>=0)glide(add,1);
 request();
}
function markers(){
 const step=flight===null?stage:flight;
 badge.visible=target.visible=step<3&&view!=='meter'&&camera.position.z>origin.z;
 if(badge.visible){
  const a=list[step];
  badge.userData.number(step+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.copy(rig.drops[step]);
  const size=clamp(32*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.68,3.45);
  badge.scale.setScalar(size);target.scale.setScalar(size);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(stage===3&&flight===null){
  points.ring=project(rig.ringPin);
  points.gauge=project(rig.grip);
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
 if(drag?.pending){
  const pos=drag.pending;
  drag.pending=null;
  handlers.preview(...valueAt(drag,pos));
 }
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
 room.beforeRender(camera);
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
 if(stage<3&&badge.visible&&points.part){
  if(dist(pos,points.part)<22||dist(pos,points.drop)<21||hitsPart(ray,list[stage].o))return {part:stage};
  for(let i=stage+1;i<3;i++)if(!placed[i]&&hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===3){
  if(camera.position.z>origin.z&&hitsPart(ray,rig.read))return {run:true};
  if(view!=='meter'&&camera.position.z>origin.z){
   const ringDist=points.ring?dist(pos,points.ring):Infinity;
   const gripDist=points.gauge?dist(pos,points.gauge):Infinity;
   if(Math.min(ringDist,gripDist)<21)return {ring:ringDist<=gripDist};
   if(hitsPart(ray,list[1].o))return {ring:false};
   const p=coord(pos);
   if(!p)return null;
   if(Math.abs(p.y)<.79&&p.x>0&&p.x<=unit*3+.35)return {ring:true,dial:true};
   const x=p.x-pose.distance*unit;
   if(x>=-.15&&p.y>=-.15&&Math.abs(Math.hypot(x,p.y)-2.95)<.57)return {dial:true};
  }
 }
 return ray.intersectObject(rig.lcd.face).length?{meter:true}:null;
}
// Rays meet the plane through the ring, not the surface of the screen.
function coord(pos,z=origin.z){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 const {direction:d,origin:o}=ray.ray;
 if(Math.abs(d.z)<.045)return null;
 const t=(z-o.z)/d.z;
 return new T.Vector2(o.x+t*d.x-origin.x,o.y+t*d.y-origin.y);
}
function valueAt(d,pos){
 const q=coord(pos);
 if(!q||!d.startPoint)return ['distance',d.distance];
 if(d.ring){
  const value=d.dial?q.x/unit:d.distance+(q.x-d.startPoint.x)/unit;
  return ['distance',Math.round(clamp(value,.2,3)*100)/100];
 }
 if(d.dial)q.x-=d.distance*unit;
 else q.sub(d.startPoint).add(d.handle);
 const a=Math.round(Math.atan2(Math.max(0,q.y),Math.max(0,q.x))*180/Math.PI);
 if(d.dial)return ['angle',a];
 const change=(q.length()-d.handle.length())/(reach(1)-reach(0));
 return ['pull',{angle:a,force:Math.round(clamp(d.force+change,0,30)*2)/2}];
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
  const a=pose.angle*Math.PI/180,l=reach(pose.force);
  drag={...common,...action,distance:pose.distance,force:pose.force,angle:pose.angle,startPoint:coord(start),handle:new T.Vector2(l*Math.cos(a),l*Math.sin(a))};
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
 }else{
  // A high-rate pointer can fire multiple moves before one WebGL frame.
  drag.pending=pos;
  request();
 }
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
