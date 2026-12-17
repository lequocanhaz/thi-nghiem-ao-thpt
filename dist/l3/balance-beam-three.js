import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment,pivot,hooks} from './balance-beam-equipment.js?v=180';
import {observe} from './balance-beam-practice.js?v=180';
import {tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController();
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.77;
scene.background=new T.Color(0xeaf5ff);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.8,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:17.6,table:{x:0,z:0,width:45/scale,depth:21/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,3.08);sun.position.set(-13,24,16);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.2,far:72});
sun.shadow.radius=2;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xfff3df,.922));
const rig=equipment(renderer,scene,en);
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:145,minPolarAngle:.007,maxPolarAngle:1.58,zoomSpeed:.67,rotateSpeed:.63});
let lost=false,disposed=false,visible=true,shadowAt=-Infinity,lastPoint='';
let approach=null,drag=null,view='desk',frame=0;
let cfg,pose,options,theta=0,swing=null,busy=false,hover=null,releasePoint=null;
const weights=[],returning=[],pool=[];
const pi=Math.PI,V=T.Vector3,point=new V(),mouse=new T.Vector2(),ray=new T.Raycaster();
const clamp=T.MathUtils.clamp,ease=T.MathUtils.smoothstep;
const points={};
const project=v=>{
 const q=point.copy(v).project(camera);
 return [(1+q.x)*canvas.clientWidth/2,(1-q.y)*canvas.clientHeight/2];
};
const xy=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function request(){
 if(!frame&&!disposed&&!document.hidden&&!lost&&(visible||busy))frame=requestAnimationFrame(paint);
}
function fit(id='desk',animate=false){
 view=id;approach=null;
 const from=animate&&!handlers.reduced.matches?{eye:camera.position.clone(),focus:orbit.target.clone()}:null;
 const a=camera.aspect,tar=orbit.target,dir=new V();
 let h;
 if(id==='meter'){
  rig.lcd.face.getWorldPosition(tar);rig.lcd.face.getWorldDirection(dir);h=Math.max(11.62,11.5/a);
 }else if(id==='front'){
  tar.set(pivot.x,9.11,pivot.z);dir.set(0,.002,1);
  h=Math.max(18.85,30.98/a);
 }else{
  tar.set(-.64,7.6,-.56);dir.set(.95,11.57,43);
  h=Math.max(24.77,44.59/a);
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


// Reuse bodies between placements. The number of hanging masses is bounded,
// including during fast edits while other weights are still returning.
const ghost=rig.weight();ghost.o.visible=false;
const byMass=m=>m===.2?0:m===.5?1:m===1?2:3;
function take(){
 const w=pool.pop()||rig.weight();
 w.o.visible=true;w.flight=null;return w;
}
function release(w){
 w.o.visible=false;w.flight=null;pool.push(w);
}
function moving(next){
 if(busy===next)return;
 busy=next;
 if(next)canvas.dataset.moving='true';
 else delete canvas.dataset.moving;
 handlers.moving(next);
}
function start(w,from,ms,lift){
 w.flight={from:from.clone(),elapsed:0,ms,lift};
 w.o.position.copy(from);
}
let lastFrame=0;
function show(s,p,opts){
 rig.controls(opts.masses,opts.selected);options=opts;
 const changed=!cfg||cfg.loads.length!==s.loads.length||
   s.loads.some((v,i)=>v.hook!==cfg.loads[i].hook||v.massKg!==cfg.loads[i].massKg);
 if(!changed){request();return}
 if(drag)cancel();
 const action=opts.action;
 const animate=Boolean(cfg&&action&&!handlers.reduced.matches);
 const before=weights.splice(0);
 cfg=s;pose=p;
 // Preserve the identity of each body, even when two identical masses
 // share one peg and the student removes the lower one.
 if(animate&&action.type==='remove'){
  const [gone]=before.splice(action.load,1);
  if(gone){
   start(gone,gone.o.position,442,1.73);returning.push(gone);
  }
 }
 if(!animate||action.type==='clear'){
  for(const w of returning.splice(0))release(w);
  for(const w of before.splice(0))release(w);
 }
 const levels=new Map();
 s.loads.forEach(({hook,massKg},i)=>{
  const level=levels.get(hook)||0;
  levels.set(hook,level+1);
  const existing=before[i],w=existing||take(),slot=byMass(massKg);
  w.set(massKg,slot,String.fromCharCode(65+i));w.slot=slot;
  if(animate){
   if(!existing){
    start(w,releasePoint||rig.refs[slot].o.position,releasePoint?252:597,releasePoint?.85:3.2);
   }else if(w.hookId!==hook){
    start(w,releasePoint||w.o.position,releasePoint?238:461,releasePoint?.8:2.65);
   }else if(w.level!==level)start(w,w.o.position,277,.18);
  }
  w.hookId=hook;w.level=level;
  weights.push(w);
 });
 swing=null;
 if(!animate)theta=pose.angleRad;
 moving(animate);
 if(animate)lastFrame=0;
 request();
}
function updateFlight(w,dest,dt){
 const f=w.flight;
 if(!f){w.o.position.copy(dest);return false}
 f.elapsed+=dt;
 const u=ease(f.elapsed,0,f.ms);
 w.o.position.lerpVectors(f.from,dest,u);
 w.o.position.y+=4*f.lift*u*(1-u);
 w.o.position.z+=Math.sin(pi*u)*1.789;
 if(u>=1){w.flight=null;return false}
 return true;
}
const destination=new V();
function simulate(dt){
 let flying=null;
 for(let i=returning.length-1;i>=0;i--){
  const w=returning[i];
  if(!updateFlight(w,rig.refs[w.slot].o.position,dt)){
   returning.splice(i,1);release(w);
  }else flying=w;
 }
 for(const w of weights){
  if(!w.flight)continue;
  rig.position(w.hookId,w.level,theta,destination);
  if(updateFlight(w,destination,dt))flying=w;
 }
 if(!flying&&theta!==pose.angleRad){
  if(!swing)swing={angle:theta,time:0};
  swing.time+=dt;
  const u=Math.min(1,swing.time/534);
  // Quasi-static demonstration. Animate the transition after seating,
  // enforcing the ±12° stops. An equal pair is shown at the level mark.
  theta=u===1?pose.angleRad:T.MathUtils.lerp(swing.angle,pose.angleRad,
    pose.balanced?1-Math.cos(u*pi*1.57)*(1-u)**2:ease(u,0,1));
 }
 rig.rotate(theta,hover);
 for(const w of weights){
  if(!w.flight)rig.position(w.hookId,w.level,theta,w.o.position);
 }
 const active=!!flying||theta!==pose.angleRad;
 moving(active);
 if(flying)points.flying=project(flying.o.position);
 else delete points.flying;
 rig.display(active?observe(cfg,theta):pose,flying?'flying':active?'swing':'rest');
 if(active)request();
}
function markers(){
 for(const [h,p] of rig.holes)points['hook'+h]=project(p);
 rig.refs.forEach((w,i)=>points['tray'+i]=project(w.o.position));
 for(let i=0;i<12;i++){
  if(i<weights.length)points['load'+i]=project(weights[i].o.position);
  else delete points['load'+i];
 }
 const data=JSON.stringify(points);
 if(lastPoint!==data){canvas.dataset.points=data;lastPoint=data}
}
function paint(now){
 frame=0;
 if(!cfg||disposed||lost||(!visible&&!busy)||document.hidden)return;
 const dt=lastFrame?Math.min(64,Math.max(0,now-lastFrame)):0;
 lastFrame=now;
 if(approach){
  const u=ease(now-approach.start,0,340);
  camera.position.lerpVectors(approach.eye,approach.goal,u);
  orbit.target.lerpVectors(approach.focus,approach.target,u);
  orbit.update();
  if(u===1)approach=null;
  else request();
 }
 camera.updateMatrixWorld(true);
 simulate(dt);markers();
 // A student can use the mass buttons with the 3D surface scrolled out of view.
 // Finish seating and unlock the notebook without rendering hidden frames.
 if(!visible)return;
 room.beforeRender(camera);
 if(!busy&&!drag||now-shadowAt>=65){renderer.shadowMap.needsUpdate=true;shadowAt=now}
 renderer.render(scene,camera);
}
function cast(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
}
function pegAt(pos,tolerance){
 let target=null,best=tolerance;
 for(const hook of hooks){
  const p=points['hook'+hook];if(!p)continue;
  const d=dist(pos,p);
  if(d<best){target=hook;best=d}
 }
 return target;
}
function hit(pos){
 cast(pos);
 if(hitsPart(ray,rig.read))return {read:true};
 if(ray.intersectObject(rig.lcd.face).length)return {meter:true};
 if(view==='meter')return null;
 // On phones a hanging mass can be closer than a finger radius to its peg.
 // Select the nearest centre first, then the actual meshes at high zoom.
 const h=pegAt(pos,23);
 let item=h===null?null:{hook:h},best=h===null?22:dist(pos,points['hook'+h]);
 for(let i=0;i<weights.length;i++){
  const p=points['load'+i];if(!p||weights[i].flight)continue;
  const d=dist(pos,p);
  if(d<best){item={load:i};best=d}
 }
 for(let i=0;i<4;i++){
  const p=points['tray'+i];if(!p)continue;
  const d=dist(pos,p);if(d<best){item={tray:i};best=d}
 }
 if(item)return item;
 for(let i=0;i<4;i++){
  if(hitsPart(ray,rig.refs[i].o)||hitsPart(ray,rig.slots[i].frame)||hitsPart(ray,rig.slots[i].label.face))
   return {tray:i};
 }
 for(let i=0;i<weights.length;i++)if(!weights[i].flight&&hitsPart(ray,weights[i].o))return {load:i};
 if(hitsPart(ray,rig.beam)){
  const peg=pegAt(pos,Math.max(30,canvas.clientHeight*.108));
  if(peg!==null)return {hook:peg};
 }
 return null;
}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 ghost.o.visible=false;
 if(d.body)d.body.o.visible=true;
 hover=null;
 if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
 request();
}
on(canvas,'pointerdown',e=>{
 if(drag||!cfg||e.button!==0||!e.isPrimary)return;
 const start=xy(e),item=hit(start);if(!item)return;
 e.stopImmediatePropagation();e.preventDefault();canvas.focus({preventScroll:true});
 if(item.meter){fit(view==='meter'?'desk':'meter',true);return}
 if(item.read){handlers.record();return}
 if(item.tray!=null)handlers.choose(item.tray);
 const body=item.load!=null?weights[item.load]:null;
 drag={...item,id:e.pointerId,start,body,moved:false};
 canvas.setPointerCapture(e.pointerId);
},true);
function follow(pos){
 cast(pos);
 const v=ghost.o.position;
 ray.ray.at(Math.max(3,(pivot.z+2.7-ray.ray.origin.z)/ray.ray.direction.z),v);
 if(!Number.isFinite(v.y)||Math.abs(ray.ray.direction.z)<.18){
  ray.ray.at(camera.position.distanceTo(orbit.target),v);
 }
 v.y=clamp(v.y,1.24,19.1);
 hover=pegAt(pos,Math.max(24,canvas.clientHeight*.078));
 if(hover!==null){
  v.copy(rig.holes.get(hover));v.y-=1.9;v.z+=1.26;
 }
 request();
}
on(canvas,'pointermove',e=>{
 const pos=xy(e);
 if(!drag){
  if(cfg&&!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=hit(pos)?'pointer':'grab';
  return;
 }
 if(drag.id!==e.pointerId)return;
 e.stopImmediatePropagation();
 if(!drag.moved&&dist(drag.start,pos)<tapSlop(e))return;
 drag.moved=true;
 if(drag.hook!=null)return;
 const i=drag.tray??drag.body.slot;
 ghost.set(drag.body?cfg.loads[drag.load].massKg:options.masses[i],i);
 if(drag.body)drag.body.o.visible=false;
 ghost.o.visible=true;follow(pos);
},true);
function end(e){
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,pos=xy(e);
 e.stopImmediatePropagation();
 if(e.type!=='pointerup'){cancel();return}
 const peg=d.moved?pegAt(pos,Math.max(24,canvas.clientHeight*.078)):null;
 const placement=d.moved&&d.hook==null&&peg!=null;
 const drop=placement?ghost.o.position.clone():null;
 cancel();
 if(!d.moved){
  if(d.load!=null)handlers.action({type:'remove',load:d.load});
  else if(d.hook!=null)handlers.action({type:'add',hook:d.hook,massKg:options.masses[options.selected]});
 }else if(placement){
  releasePoint=drop;
  try{
   if(d.load!=null)handlers.action({type:'move',load:d.load,hook:peg});
   else handlers.action({type:'add',hook:peg,massKg:options.masses[d.tray]});
  }finally{releasePoint=null}
 }else if(d.load!=null&&rig.refs.some((_,i)=>dist(pos,points['tray'+i])<36)){
  handlers.action({type:'remove',load:d.load});
 }else handlers.warn();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end,true);
on(window,'blur',cancel);
on(document,'visibilitychange',request);
on(canvas,'webglcontextlost',()=>{lost=true});
on(canvas,'webglcontextrestored',()=>{lost=false;resize()});
const sizes=new ResizeObserver(resize),visibility=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;if(visible||busy)request()});
sizes.observe(canvas);visibility.observe(canvas);resize();fit();
function destroy(){
 disposed=true;life.abort();cancelAnimationFrame(frame);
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
