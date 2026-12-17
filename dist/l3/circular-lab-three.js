import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment,centerX,centerZ,R} from './circular-lab-equipment.js?v=175';
import {marker} from './cradle-panel.js?v=166';
import {drawPanel} from './circular-lab-panel.js?v=175';
import {instrument} from './pendulum-lab-panel.js?v=167';
import {motionLayer} from './laboratory-frame.js?v=134';
import {createFlights,tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController(),flights=createFlights(handlers.reduced);
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.77;
scene.background=new T.Color(0xeaf5ff);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.8,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:14.4,table:{x:0,z:0,width:34/scale,depth:16/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,3.08);sun.position.set(-13,19,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.2,far:58});
sun.shadow.radius=2;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xfff3df,.922));
const rig=equipment(renderer,scene,en),{list}=rig,screen=instrument(renderer,scene,en);
const display=screen.face.parent.parent;
display.position.set(8.01,0,-3.96);display.scale.setScalar(1.09);
display.rotation.y=-.135;
screen.face.parent.rotation.x=-.33;
// Backplate and hinge bridge the two feet to the inclined meter housing.
rig.fitStand(display,screen.face.parent);
Object.assign(orbit,{enablePan:false,minDistance:6,maxDistance:110,minPolarAngle:.007,maxPolarAngle:1.48,zoomSpeed:.67,rotateSpeed:.63});
const {badge,target}=marker(T,scene),still=motionLayer(T);
let approach=null,missedDrop=false;
let cfg,pose,live=false,stage=-1,flight=null,drag=null,view='desk',frame=0;
let progress=[0,0,0],placed=[false,false,false],guide={v:true,force:true};
const foreground=[rig.front,screen.face];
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
  screen.face.getWorldPosition(tar);screen.face.getWorldDirection(dir);h=Math.max(8.46,12.6/a);
 }else if(id==='top'&&stage!==3){
  tar.set(0,1.2,0);dir.set(0,30,.34);h=Math.max(19.1,32.4/a);
 }else if(id==='top'){
  tar.set(centerX,2.2,centerZ);dir.set(0,30,.34);h=Math.max(17.52,18.66/a);
 }else{
  tar.set(.18,2.77,0);dir.set(4.55,a<1.45?27.3:21.1,28);
  h=Math.max(18.75,33.2/a);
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
 const max=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2560,Math.max(w>=760?1920:1080,Math.round(w*Math.max(1.65,devicePixelRatio))));
 const W=Math.min(max,Math.round(4096*aspect)),H=Math.round(W/(Math.abs(aspect-16/9)<.008?16/9:aspect));
 if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
 const change=Math.abs(camera.aspect-aspect)>.01;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 if(change&&view!=='free')fit(view);
 request()
}

function position(id,u){
 const {o,home}=list[id],slot=rig.drops[id],k=ease(u,.12,.83);
 const top=id===0?4.75:id===1?5.24:3.95;
 const y=home[1]+(top-home[1])*ease(u,0,.37)-(top-slot.y)*ease(u,.58,1);
 if(id===2){
   // Approach from the outer end of the fixed rail below the rotating arm.
   const enter=ease(u,.64,1),across=ease(u,.1,.54),outside=centerX+7.15;
   o.position.set(home[0]+(outside-home[0])*across+(slot.x-outside)*enter,
    home[1]+(top-home[1])*ease(u,0,.3)-(top-slot.y)*ease(u,.35,.66),
    home[2]+(slot.z-home[2])*across);
 }else o.position.set(home[0]+(slot.x-home[0])*k,y,home[2]+(slot.z-home[2])*k);
 rig.assemble(id,u);
 progress[id]=u;
}
function land(){
 flights.finish();flight=null;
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
function show(state,p,playing,options){
 const next=[state.arm,state.locked,state.gate!==null];
 const changed=!cfg||next.some((b,i)=>b!==placed[i]);
 const add=cfg&&changed&&next[stage]&&!placed[stage]&&
   next.every((b,i)=>i===stage||b===placed[i])?stage:-1;
 if(changed||playing&&!live){
  cancel();if(flight!==null)land();
 }
 cfg=state;pose=p;live=playing;guide=options||guide;
 if(changed){
  placed=next;stage=placed.indexOf(false);if(stage<0)stage=3;
  rig.update(cfg,pose,guide,placed);
  for(const k in points)delete points[k];
  for(let i=0;i<3;i++)if(i!==add)position(i,placed[i]?1:0);
  if(view==='meter'||view==='top'||stage===0)fit();
  if(add>=0)glide(add,1);
 }
 if(!live)stamp='';
 if(live&&visible&&!lost&&!disposed&&!document.hidden){
  if(frame)cancelAnimationFrame(frame);
  paint(performance.now());
 }else request();
}
function markers(){
 const step=flight===null?stage:flight;
 badge.visible=target.visible=step<3&&view!=='meter';
 if(badge.visible){
  const a=list[step];
  badge.userData.number(step+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.copy(rig.drops[step]);
  const size=clamp(32*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.68,3.45);
  badge.scale.setScalar(size);target.scale.setScalar(size);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(!live){
  if(stage===3&&flight===null){
   for(const [name,p] of Object.entries(rig.grips))points[name]=project(p);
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
 const state=flight===null?cfg:{...cfg,...[{arm:false},{locked:false},{gate:null}][flight]};
 rig.update(state,pose,guide,flight===null?placed:placed.map((b,i)=>b&&i!==flight));
 camera.updateMatrixWorld(true);
 markers();
 const key=flight??stage;
 if(key!==stamp||now-lastScreen>=75&&live){
  screen.update(g=>drawPanel(g,state,pose,en));
  stamp=key;lastScreen=now;
 }
 room.beforeRender(camera);
 // For a stationary camera the room and dial need a single draw. Free
 // orbit keeps full depth testing, even from the back of the instrument.
 const fixed=live&&!approach&&stage===3&&flight===null&&(view==='desk'||view==='top');
 if(!fixed&&(!live&&!flights.active||now-shadowAt>=52)||fixed&&!cached){
  renderer.shadowMap.needsUpdate=true;shadowAt=now;
 }
 cached=fixed;
 still.draw(renderer,scene,camera,fixed?foreground:null);
 if(flights.active)request();
}
function hit(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(flight!==null)return null;
 if(stage<3&&badge.visible&&points.part){
  if(dist(pos,points.part)<22||dist(pos,points.drop)<21||hitsPart(ray,list[stage].o))return {part:stage};
  for(let i=stage+1;i<3;i++)if(!placed[i]&&hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===3&&view!=='meter'){
  if((points.start&&!live&&dist(pos,points.start)<20)||hitsPart(ray,rig.startButton))return {run:true};
  if(cfg.phase!=='running'&&points.radius){
   const selected=['radius','gate'].map(index=>({index,d:dist(pos,points[index])})).sort((a,b)=>a.d-b.d)[0];
   if(selected.d<17)return selected;
   if(hitsPart(ray,list[1].o))return {index:'radius'};
   if(hitsPart(ray,list[2].o))return {index:'gate'};
   if(selected.d<23)return selected;
  }
 }
 return stage===3&&ray.intersectObject(screen.face).length?{meter:true}:null;
}
// Drag on the actual plane of the handle. Preserve the original grip
// offset and account for the perspective of an arbitrarily rotated view.
function coord(pos,height){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 const d=ray.ray.direction;
 if(Math.abs(d.y)<.002)return null;
 return ray.ray.origin.x+d.x*(height-ray.ray.origin.y)/d.y;
}
function valueAt(d,pos){
 const x=coord(pos,d.height);
 if(x===null||d.x===null)return d.initial;
 return Math.round(clamp(d.initial+(x-d.x)*cfg.span/R,.05,cfg.span)*100)/100;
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
  const index=action.index,height=rig.grips[index].y;
  drag={...common,index,height,x:coord(start,height),initial:cfg[index]};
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
 }else handlers.preview(drag.index,valueAt(drag,pos));
},true);
function end(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.part==null){
  if(!released)handlers.revert();
  else if(d.moved)handlers.release(d.index,valueAt(d,xy(e)));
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
