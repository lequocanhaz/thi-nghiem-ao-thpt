import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment} from './pendulum-lab-equipment.js?v=167';
import {marker} from './cradle-panel.js?v=166';
import {instrument,drawPanel} from './pendulum-lab-panel.js?v=167';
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
const rig=equipment(renderer,scene,en),{list,balls}=rig,screen=instrument(renderer,scene,en);
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:115,minPolarAngle:.12,maxPolarAngle:1.56,zoomSpeed:.71,rotateSpeed:.65});

const {badge,target}=marker(T,scene),still=motionLayer(T);

let cfg,model,time=0,live=false,stage=-1,flight=null,drag=null,view='desk',frame=0;
let parts=[],double=false,slots=[],progress=[],showTrail=true;
const pivot=new T.Vector3(-4,11.8,0);
const guide=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-4,11.8,.05),new T.Vector3(-4,.8,.05)]),
 new T.LineDashedMaterial({color:0x1b5984,dashSize:.17,gapSize:.13}));
guide.computeLineDistances();
const N=180,texture=new Float32Array(N*6),geometry=new T.BufferGeometry();
const coords=new T.BufferAttribute(texture,3).setUsage(T.DynamicDrawUsage);
geometry.setAttribute('position',coords);
const indices=[];
for(let i=0;i<N-1;i++)indices.push(2*i,2*i+1,2*i+2,2*i+1,2*i+2,2*i+3);
geometry.setIndex(indices);
const ribbon=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x065dcd,side:T.DoubleSide,transparent:true,opacity:.77,depthWrite:false}));
ribbon.frustumCulled=false;
scene.add(ribbon,guide);
const foreground=[rig.pointer,...list.slice(2).map(p=>p.o),ribbon,guide,screen.face];
function trail(){
 ribbon.visible=stage===5&&showTrail&&time>0;
 if(!ribbon.visible)return;
 const start=Math.max(0,time-(double?1.85:1.25)),z=double?1.29:-.14;
 let x,y;
 for(let i=0;i<N;i++){
  const f=model.at(start+(time-start)*i/(N-1));
  const u=-4+10*(double?f.x2:f.x1),v=11.8+10*(double?f.y2:f.y1);
  const a=i?Math.atan2(v-y,u-x):0,w=.071*i/(N-1);
  const dx=w*Math.sin(a),dy=w*Math.cos(a);
  coords.setXYZ(2*i,u+dx,v-dy,z);coords.setXYZ(2*i+1,u-dx,v+dy,z);
  x=u;y=v;
 }
 coords.needsUpdate=true;
}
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
  screen.face.getWorldPosition(tar);screen.face.getWorldDirection(dir);h=Math.max(7.85,11.35/a);
 }else if(id==='room'){
  tar.set(0,6,0);dir.set(16,13,34);h=Math.max(24,45/a);
 }else if(id==='close'){
  const span=double?(cfg.L1+cfg.L2)/10:(cfg?.L1||80)/10;
  tar.set(-4,double?11.8:11.8-span*.48,0);dir.set(0,1.4,38);
  h=Math.max(double?span*2+2.6:span+3.3,(span*2+2.2)/a);
 }else{
  const extended=double;
  tar.set(.25,extended?9.43:6.45,0);dir.set(1.7,extended?3.75:6.2,42);
  h=Math.max(extended?Math.max(23.7,6.9+(cfg.L1+cfg.L2)/5):17.7,34.6/a);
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

function position(id,u){
 const {o,home}=list[id],slot=slots[id],k=ease(u,.08,.9);
 const top=Math.max(home[1],slot.y)+(id<2?1.9:2.45);
 o.position.set(home[0]+(slot.x-home[0])*k,
  home[1]+(top-home[1])*ease(u,0,.48)-(top-slot.y)*ease(u,.59,1),
  home[2]+(slot.z-home[2])*k);
 if(id===2)rig.setHang(ease(u,.41,.95));
 progress[id]=u;
}
function layout(){
 for(const [id,{o}] of list.entries()){
  o.visible=parts.includes(id);
  if(o.visible){
   slots[id]=o.position.clone();
   position(id,parts.indexOf(id)<stage?1:0);
  }
 }
}
function land(){
 flights.finish();flight=null;
 delete canvas.dataset.flying;
 handlers.moving(false);
}
function glide(id,to){
 const {o}=list[id],from=progress[id]??0;
 flight=id;canvas.dataset.flying=String(id);handlers.moving(true);
 flights.move(o,{lift:0,duration:Math.max(180,Math.abs(to-from)*(id<2?920:805)),onUpdate:u=>position(id,from+(to-from)*u)});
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
 const switched=cfg?.mode!==state.mode,changed=state.step!==stage||switched;
 const add=!switched&&state.step===stage+1,id=add?parts[stage]:null;
 const oldProgress=add?progress[id]:0;
 const resized=cfg?.L1!==state.L1||cfg?.L2!==state.L2;
 if(changed||state.phase==='running'&&cfg?.phase!=='running'){
  cancel();if(flight!==null)land();
 }
 cfg=state;model=p;time=t;live=playing;showTrail=trace;
 if(changed){
  stage=state.step;double=state.mode==='double';parts=double?[0,1,4,5,6]:[0,1,2,3,6];
  for(const key in points)delete points[key];
  rig.update(cfg,p.at(0));layout();
  if(switched||view==='meter'||view==='close'||double&&view==='desk'&&(stage===5||stage===0))fit();
  if(add){position(id,oldProgress);glide(id,1)}
 }else if(resized&&(view==='close'||double&&view==='desk'))fit(view);
 if(!playing)stamp='';
 if(playing&&visible&&!lost&&!disposed&&!document.hidden){
  if(frame)cancelAnimationFrame(frame);
  paint(performance.now());
 }else request();
}
function center(index){
 if(index===0)return rig.gatePoint.clone();
 return balls[double?index:0].getWorldPosition(new V());
}
function markers(){
 const assembling=stage<5&&flight===null&&view!=='meter';
 badge.visible=target.visible=assembling;
 if(assembling){
  const id=parts[stage],a=list[id];
  badge.userData.number(stage+1);
  badge.position.copy(a.o.localToWorld(point.fromArray(a.grip)));
  target.position.copy(slots[id]);
  if(id===0){target.position.y+=.86;target.position.x+=2.4}
  if(id===1)target.position.set(-4,9.5,-1);
  if(id===3)target.position.copy(rig.gatePoint);
  const size=clamp(30*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,.72,3.5);
  badge.scale.setScalar(size);target.scale.setScalar(size);target.quaternion.copy(camera.quaternion);
  points.part=project(badge.position);points.drop=project(target.position);
 }
 if(!live){
  if(stage===5&&flight===null){
   points.pivot=project(pivot);points.ball1=project(center(1));
   if(double)points.ball2=project(center(2));
   else points.gate=project(center(0));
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
 const f=model.at(time);
 if(stage===5&&flight===null)rig.update(cfg,f,!double&&model.passes.some(t=>time>=t&&time-t<.15));
 guide.visible=stage===5;trail();
 camera.updateMatrixWorld(true);
 markers();
 const key=stage+'|'+cfg.mode;
 if(key!==stamp||now-lastScreen>=65&&live){
   screen.update((g,w,h)=>drawPanel(g,w,h,cfg,model,f,time,en));
   stamp=key;lastScreen=now;
 }
 room.beforeRender(camera);
 // Cache only the stationary backdrop for a fixed front camera. Keep
 // the complete depth pass during assembly, free rotation and zoom.
 const fixed=stage===5&&flight===null&&(view==='desk'||view==='close');
 if(!fixed&&((!live&&!flights.active)||now-shadowAt>=38)||fixed&&!cached){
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
 if(stage<5&&badge.visible&&points.part){
  const id=parts[stage];
  if(dist(pos,points.part)<22||hitsPart(ray,list[id].o))return {part:id};
  for(const i of parts.slice(stage+1))if(hitsPart(ray,list[i].o))return {wrong:true};
 }else if(stage===5&&cfg.phase!=='running'&&points.ball1){
  const visible=double?[balls[1],balls[2]]:[balls[0]];
  const actual=ray.intersectObjects(visible,false)[0];
  if(actual)return {index:visible.indexOf(actual.object)+1};
  const candidates=(double?[1,2]:[1]).map(index=>({index,d:dist(pos,points['ball'+index])})).sort((a,b)=>a.d-b.d);
  if(candidates[0].d<20)return candidates[0];
  if(!double&&hitsPart(ray,list[3].o))return {index:0};
 }
 return ray.intersectObject(screen.face).length?{meter:true}:null;
}
// Project the pointer onto the bob's own plane, preserving the grab offset
// at any camera azimuth. Near an edge-on view use the closest projected arc.
function angleAt(d,pos){
 const x=d.center[0]+pos[0]-d.start[0],y=d.center[1]+pos[1]-d.start[1];
 const limit=d.index===0?25:double?179:80;
 const b=d.pivot;
 mouse.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(Math.abs(ray.ray.direction.z)>.09){
  ray.ray.at((b.z-ray.ray.origin.z)/ray.ray.direction.z,point);
  return clamp(Math.round(Math.atan2(point.x-b.x,b.y-point.y)*180/Math.PI),-limit,limit);
 }
 let best=Infinity,angle=0;
 for(let a=-limit;a<=limit;a++){
  const r=a*Math.PI/180;
  const [u,v]=project(point.set(b.x+d.len*Math.sin(r),b.y-d.len*Math.cos(r),b.z));
  const error=(x-u)**2+(y-v)**2;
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
  drag={...common,part:action.part,drop,span:Math.max(1,dist(start,drop))};
 }else{
  const index=action.index,origin=index===2?center(1):pivot.clone(),target=center(index);
  origin.z=target.z;
  const fixedPose=double&&cfg.phase==='done'?model.at(time):null;
  drag={...common,index,center:project(target),pivot:origin,len:(index===2?cfg.L2:cfg.L1)/10,fixedPose};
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
 }else handlers.preview(drag.index,angleAt(drag,pos),drag.fixedPose);
},true);
function end(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.part==null){
  if(!released)handlers.revert();
  else if(!d.moved)handlers.select(d.index);
  else handlers.release(d.index,angleAt(d,xy(e)),d.fixedPose);
  return;
 }
 const aligned=released&&dist(xy(e),d.drop)<Math.max(23,Math.min(d.span*.56,canvas.clientWidth*.06));
 if(released&&(!d.moved||aligned)&&handlers.fit(stage))return;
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
