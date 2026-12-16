import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment} from './collision-equipment.js?v=165';
import {drawPanel} from './collision-panel.js?v=165';
import {createFlights,tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController(),flights=createFlights(handlers.reduced);
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.045;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.66;
scene.background=new T.Color(0xeaf5ff);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.37,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:11.8,table:{x:0,z:0,width:29/scale,depth:13.58/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,2.92);sun.position.set(-13,19,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.2,far:58});
sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xffebd7,.706));
const rig=equipment(renderer,scene,en),{list,screen,carts,badge,target}=rig;
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:115,minPolarAngle:.12,maxPolarAngle:1.56,zoomSpeed:.71,rotateSpeed:.65});

let cfg,p,stage=-1,t=0,playing=false,view='desk',drag=null,flight=null;
let frame=0,disposed=false,lost=false,visible=true,lastWeigh=0,stamp='',read=-1,shadowAt=0;
const offset=new T.Vector3(),pts={};
const clamp=T.MathUtils.clamp,vec=new T.Vector3(),mark=new T.Vector3();
const project=v=>{const a=vec.copy(v).project(camera);return [(1+a.x)*canvas.clientWidth/2,(1-a.y)*canvas.clientHeight/2]};

function request(){
 if(!frame&&!disposed&&!document.hidden&&!lost&&visible)frame=requestAnimationFrame(paint)
}
function fit(id='desk'){
 view=id;
 let a=camera.aspect,tar=orbit.target,dir=new T.Vector3(),h;
 if(id==='graph'){
  screen.face.getWorldPosition(tar);screen.face.getWorldDirection(dir);
  h=Math.max(8.69,14.68/a)
 }else if(id==='room'){
  tar.set(0,4.12,-1);dir.set(12.5,12.47,36);h=Math.max(20,40/a)
 }else if(id==='close'){
  const f=state(),mid=(f.x1+f.x2)/2;
  tar.set(rig.toX(mid),2.69,.32);dir.set(-9.86,8.56,23);
  h=Math.max(4.79,(10*(f.x2-f.x1)+3.54)/a);
 }else{
  tar.set(0,3.73,0);dir.set(2.18,13.61,34);
  h=Math.max(15.38,28.75/a)
 }
 const r=h/(2*Math.tan(camera.fov*Math.PI/360));
 camera.position.copy(dir.normalize().multiplyScalar(r)).add(tar);orbit.update();camera.updateMatrixWorld();

 handlers.camera(id);
 canvas.dataset.view=id;request()
}
orbit.addEventListener('change',request);
orbit.addEventListener('start',()=>{view='free';canvas.dataset.view=view;handlers.camera(view)});
function resize(){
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
function state(){return p.valid?p.at(t):{...cfg,v1:cfg.u1,v2:cfg.u2,hit:false}}

// Keep wheels, bumper inserts and the wireless receiver above the worktop.
// Overlapping the ascent, traverse and descent avoids a stop at each corner.
const ease=T.MathUtils.smoothstep;
function travel(i,r){
 const {o,slot,home}=list[i],lift=list[i].lift+(i<3?.95:.30);
 const alpha=ease(r,.06,.90);
 o.position.set(home[0]+(slot[0]-home[0])*alpha,
    home[1]+(lift-home[1])*ease(r,0,.40)-(lift-slot[1])*ease(r,.66,1),
    home[2]+(slot[2]-home[2])*alpha);
 if(i===3){rig.split(alpha,ease(r,.16,.71));o.visible=true}
 o.userData.progress=r;
}
function settle(){
 flights.finish();flight=null;
 delete canvas.dataset.flying;handlers.moving(false);
}
function glide(i,goal){
 const part=list[i].o,from=part.userData.progress||0;
 flight=i;canvas.dataset.flying=String(i);handlers.moving(true);
 flights.move(part,{duration:Math.max(155,Math.abs(goal-from)*(i===4?920:800)),lift:0,
   onUpdate:u=>travel(i,from+(goal-from)*u)});
 if(!flights.active)settle();
 request()
}
function cancelDrag(){
 if(!drag)return;
 const d=drag;drag=null;
 if(canvas.hasPointerCapture(d.pointer))canvas.releasePointerCapture(d.pointer);
 if(d.part!=null)travel(d.part,0);
}
function show(data,model,time,active,weigh){
 const changed=stage!==data.step;
 if(changed||cfg?.phase!==data.phase){
  cancelDrag();settle();
 }
 const add=stage>=0&&data.step===stage+1&&data.phase==='ready';
 cfg=data;p=model;t=time;playing=active;lastWeigh=weigh;
 if(changed){
  stage=data.step;
  if(stage<5)rig.step(stage);
  if(view==='close'||view==='graph')fit('desk');
  if(add)glide(stage-1,1);
  else list.forEach(({o},i)=>{o.userData.progress=i<stage?1:0});
 }
 if(!active)stamp='';
 // The playback clock is already running on requestAnimationFrame.
 if(active&&visible&&!lost&&!disposed&&!document.hidden){
  if(frame)cancelAnimationFrame(frame);
  paint(performance.now());
 }else request();
}
function paint(now){
 frame=0;
 if(!cfg||disposed||lost||!visible||document.hidden)return;
 const f=state();
 if(view==='close'&&stage===5&&!drag){
  const desired=rig.toX((f.x1+f.x2)/2);
  offset.copy(camera.position).sub(orbit.target);
  orbit.target.x=desired;
  const len=Math.max(4.79,(10*(f.x2-f.x1)+3.54)/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360));
  camera.position.copy(orbit.target).add(offset.setLength(len));
  camera.lookAt(orbit.target);
 }
 if(flights.tick(now)&&!flights.active)settle();
 const skip=flight??drag?.part??-1;
 rig.sceneState(stage,cfg,f,lastWeigh,skip);
 if(skip===3)list[3].o.visible=true;
 rig.guides.visible=stage<5&&flight===null;
 camera.updateMatrixWorld(true);
 const tab=stage+'|'+f.hit;
 if(stamp!==tab||Math.abs(read-t)>=.07*handlers.speed()||!playing&&read!==t){
   rig.impulse(stage,cfg,p,f.hit&&stage===5);
   screen.update((g,w,h)=>drawPanel(g,w,h,stage,p,t,en));read=t;stamp=tab;
 }
 if(!playing||view==='close'&&now-shadowAt>45){
   const points={};
 if(stage<5){
  const a=list[stage];
  badge.position.copy(a.o.position).add(mark.fromArray(a.grip));
  target.position.fromArray(a.drop||a.slot);if(!a.drop)target.position.y+=.31;
  if(camera.aspect<1.4&&stage===0){badge.position.x=-2.2;target.position.x=1.5}
  const sz=Math.max(.97,27*orbit.getDistance()*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight);
  badge.scale.setScalar(sz);target.quaternion.copy(camera.quaternion);target.scale.setScalar(sz*.91);
  points.part=project(badge.position);points.drop=project(target.position)
 }
 for(let i=0;i<2;i++){const {c}=carts[i];points[i?'B':'A']=project(mark.copy(c.position).add(offset.set(0,.76,.64)))}
 for(let j=0;j<2;j++)points['key'+j]=project(rig.keys[j].getWorldPosition(mark));
 points.graph=project(screen.face.getWorldPosition(mark));canvas.dataset.points=JSON.stringify(points);

   Object.assign(pts,points);
 }
 room.beforeRender(camera);
 if(!playing&&!flights.active||now-shadowAt>=33){renderer.shadowMap.needsUpdate=true;shadowAt=now}
 renderer.render(scene,camera);
 if(flights.active)request()
}
const xy=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.x,e.clientY-r.y]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const ray=new T.Raycaster(),mouse=new T.Vector2();

function hit(pos){
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 if(stage<5&&pts.part){
  if(dist(pts.part,pos)<Math.max(21,canvas.clientWidth*.023)||hitsPart(ray,list[stage].o))return 'part';
  for(let i=stage+1;i<5;i++)if(hitsPart(ray,list[i].o))return 'wrong';
 }else if(stage===5&&cfg.phase==='ready'){
  for(const i of [0,1])if(hitsPart(ray,rig.keys[i]))return 'm'+(i+1);
  for(const i of [0,1])if(hitsPart(ray,carts[i].c))return i?'B':'A';
 }
 if(ray.intersectObject(screen.face).length)return 'graph'
}
function axisX(u){
 const plane=new T.Plane(new T.Vector3(0,1,0),-2.37);
 mouse.set(u[0]/canvas.clientWidth*2-1,1-u[1]/canvas.clientHeight*2);ray.setFromCamera(mouse,camera);
 const p=ray.ray.intersectPlane(plane,vec);
 return p&&Number.isFinite(p.x)?p.x:null
}

on(canvas,'pointerdown',e=>{
 if(drag){e.stopImmediatePropagation();return}
 if(!cfg||e.button!==0||!e.isPrimary)return;
 const start=xy(e),action=hit(start);if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
 if(action==='wrong'){handlers.warn();return}
 if(action==='graph'){fit(view==='graph'?'desk':'graph');return}
 if(flight!==null)return;
 if(action[0]==='m'){
  if(cfg[action]===1)handlers.maxMass();
  else handlers.change(action,cfg[action]+.25);
  return
 }
 canvas.setPointerCapture(e.pointerId);
 if(action==='part'){
  const drop=pts.drop;
  drag={pointer:e.pointerId,part:stage,start,drop,span:Math.max(1,dist(start,drop))};
 }else{
  const id=action==='A'?'x1':'x2';
  drag={pointer:e.pointerId,id,x:cfg[id],zero:axisX(start),start}
 }
},true);
on(canvas,'pointermove',e=>{
 if(!cfg)return;
 const u=xy(e);
 if(!drag){
  if(!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=hit(u)?'pointer':'grab';
  return
 }
 if(drag.pointer!==e.pointerId)return;
 e.stopImmediatePropagation();
 if(!drag.moved&&dist(drag.start,u)<tapSlop(e))return;
 drag.moved=true;
 if(drag.id){
   const x=axisX(u);
   if(x!==null&&drag.zero!==null)handlers.preview(drag.id,drag.x+(x-drag.zero)/10);
 }else{travel(drag.part,.93*clamp(1-dist(u,drag.drop)/drag.span,0,1));request()}
},true);
function end(e){
 if(drag?.pointer!==e.pointerId)return;
 const d=drag;drag=null;e.stopImmediatePropagation();
 if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 const released=e.type==='pointerup';
 if(d.id){
  if(d.moved)handlers.commit(released);
  else if(released)handlers.weigh(d.id==='x1'?0:1);
  return
 }
 const aligned=dist(xy(e),d.drop)<Math.max(24,Math.min(d.span*.55,canvas.clientWidth*.061));
 if(released&&(!d.moved||aligned)){
  if(handlers.fit(d.part))return;
 }
 glide(d.part,0);
 if(released)handlers.warn();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end,true);
on(window,'blur',()=>{if(drag){const editing=drag.id;cancelDrag();if(editing)handlers.commit(false);request()}});
on(document,'visibilitychange',request);
on(canvas,'webglcontextlost',()=>{lost=true});
on(canvas,'webglcontextrestored',()=>{lost=false;stamp='';resize()});
const sizes=new ResizeObserver(resize),visibility=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)request()});
sizes.observe(canvas);visibility.observe(canvas);resize();fit();
function destroy(){
 disposed=true;life.abort();cancelAnimationFrame(frame);flights.clear();
 sizes.disconnect();visibility.disconnect();orbit.dispose();room.dispose();sun.shadow.dispose();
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
