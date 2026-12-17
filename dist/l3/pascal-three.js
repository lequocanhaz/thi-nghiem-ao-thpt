import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {equipment} from './pascal-equipment.js?v=181';
import {observe,nextStep} from './pascal-practice.js?v=181';
import {createFlights,tapSlop,hitsPart} from './assembly-flight.js?v=166';

export function build({canvas,handlers,en}){
const life=new AbortController();
const on=(node,event,fn,capture=false)=>node.addEventListener(event,fn,{capture,signal:life.signal});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.56,220),orbit=new OrbitControls(camera,canvas);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.006;
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),env=pm.fromScene(studio,.018);
pm.dispose();studio.dispose();scene.environment=env.texture;scene.environmentIntensity=.77;
scene.background=new T.Color(0xeeeeee);scene.fog=new T.FogExp2(0xf0f8ff,.0028);
const scale=1.8,room=mountClassroom(T,scene,new T.Group(),false,en,{scale,theme:'mechanics',frontBench:false,sideX:17.6,table:{x:0,z:0,width:49/scale,depth:23/scale,pad:false}});
const sun=new T.DirectionalLight(0xfff9ee,3.08);sun.position.set(-13,24,16);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.2,far:72});
sun.shadow.radius=2;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00014;
const rim=new T.DirectionalLight(0xd6f1ff,1.664);rim.position.set(5,7,-8);
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4fbff,0xfff3df,.751));
const rig=equipment(renderer,scene,en);
Object.assign(orbit,{enablePan:false,minDistance:5,maxDistance:145,minPolarAngle:.007,maxPolarAngle:1.58,zoomSpeed:.67,rotateSpeed:.63});
let lost=false,disposed=false,visible=true,shadowAt=-Infinity,lastPoint='';
let approach=null,drag=null,view='desk',frame=0;
const {parts,pointers}=rig,flight=createFlights(handlers.reduced);
let state=null,busy=false,stroke=0,amount=0,open=0,transition=null;
const V=T.Vector3,mouse=new T.Vector2(),ray=new T.Raycaster(),v=new V();
const clamp=T.MathUtils.clamp,ease=T.MathUtils.smoothstep;
const points={};
function project(pos){
 const q=v.copy(pos).project(camera);
 return [(1+q.x)*canvas.clientWidth/2,(1-q.y)*canvas.clientHeight/2];
}
const point=(o,x=0,y=0,z=0)=>project(o.localToWorld(new V(x,y,z)));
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
  rig.lcd.face.getWorldPosition(tar);rig.lcd.face.getWorldDirection(dir);
  tar.y-=.64;h=Math.max(15.74,13.4/a);
 }else if(id==='front'){
  tar.set(-6.3,9.88,-1.19);dir.set(0,.011,1);
  h=Math.max(22.39,31.6/a);
 }else{
  tar.set(.06,9.35,.6);dir.set(1.46,10.67,49);
  h=Math.max(25.64,46.035/a);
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
 rig.markSize(clamp(570/w,1,1.69));
 const aspect=w/h,quality=handlers.quality();
 const max=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2560,Math.max(w>=760?1920:1080,Math.round(w*Math.max(1.65,devicePixelRatio))));
 const W=Math.min(max,Math.round(4096*aspect)),H=Math.round(W/(Math.abs(aspect-16/9)<.008?16/9:aspect));
 if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
 const change=Math.abs(camera.aspect-aspect)>.01;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 if(change&&view!=='free')fit(view);
 request()
}
function moving(next){
 if(busy===next)return;
 busy=next;
 if(next)canvas.dataset.moving='true';
 else delete canvas.dataset.moving;
 handlers.moving(next);
}
function seat(part,name,insert,animate){
 const {o,from,to}=part,dest=insert?to:from;
 flight.cancel(o);
 if(!animate){o.position.copy(dest);return}
 if(name==='input'||name==='output'){
  // Lift the entire ram clear of the glass, translate, then lower it.
  const a=o.position.clone(),peak=12.71;
  flight.move(o,{to:dest,duration:1030,onUpdate(u){
   const t=ease(u,.32,.73);
   o.position.lerpVectors(a,dest,t);
   o.position.y=u<.4?T.MathUtils.lerp(a.y,peak,ease(u,0,.4)):
                    T.MathUtils.lerp(peak,dest.y,ease(u,.67,1));
  }});
 }else if(name==='gauge'){
  // Stay in front of the output cylinder until the stem is over the port.
  const a=o.position.clone();
  flight.move(o,{to:dest,duration:965,onUpdate(u){
    o.position.lerpVectors(a,dest,ease(u,insert?.03:.34,insert?.66:.97));
    o.position.z=T.MathUtils.lerp(a.z,dest.z,ease(u,insert?.6:0,insert?1:.4));
    o.position.y+=Math.sin(Math.PI*u)*1.852;
  }});
 }else flight.move(o,{to:dest,duration:714,lift:2.584});
}
function show(s,{instant=false}={}){
 const animate=state&&!handlers.reduced.matches&&!instant;
 if(!animate)flight.finish();
 for(const [name,part] of Object.entries(parts)){
   if(!state||s[name]!==state[name])seat(part,name,s[name],animate);
 }
 if(!animate){
   transition=null;stroke=s.stroke;amount=+s.filled;open=+s.open;
 }else if(state.stroke!==s.stroke||state.filled!==s.filled||state.open!==s.open){
   transition=stroke===s.stroke&&amount===+s.filled&&open===+s.open?null:{stroke,amount,open,last:null,ms:0,
     duration:state.stroke!==s.stroke?680:state.filled!==s.filled?595:319};
 }
 state=s;
 moving(flight.active||!!transition);
 request();
}
function tick(now){
 flight.tick(now);
 const m=transition;
 if(m){
   if(m.last!==null)m.ms+=clamp(now-m.last,0,64);
   m.last=now;
   const t=handlers.reduced.matches?1:ease(m.ms,0,m.duration);
   stroke=T.MathUtils.lerp(m.stroke,state.stroke,t);
   amount=T.MathUtils.lerp(m.amount,+state.filled,t);
   open=T.MathUtils.lerp(m.open,+state.open,t);
   if(t===1)transition=null;
 }
 moving(flight.active||!!transition);
 if(busy){
   if(m)handlers.tick(stroke);
   request();
 }
}
function markers(){
 delete points.flying;
 for(const [name,{o,aim}] of Object.entries(parts)){
  points[name]=point(o,aim.x,aim.y,aim.z);
  if(flight.has(o))points.flying=points[name];
 }
 points.handle=points.input;
 points.platen=points.output;
 points.end=point(parts.input.o,0,parts.input.aim.y+rig.low-parts.input.o.position.y,parts.input.aim.z);
 points.fill=point(pointers.fill);
 points.valve=point(pointers.valve,0,0,.3);
 points.read=point(pointers.read,0,0,.273);
 const data=JSON.stringify(points);
 if(lastPoint!==data){canvas.dataset.points=data;lastPoint=data}
}
function paint(now){
 frame=0;
 if(!state||disposed||lost||(!visible&&!busy)||document.hidden)return;
 tick(now);
 if(!visible)return;
 if(approach){
  const u=ease(now-approach.start,0,340);
  camera.position.lerpVectors(approach.eye,approach.goal,u);
  orbit.target.lerpVectors(approach.focus,approach.target,u);
  orbit.update();
  if(u===1)approach=null;
  else request();
 }
 camera.updateMatrixWorld(true);
 const mm=drag?.draft??stroke;
 rig.update(state,observe(state,mm),amount,open,nextStep(state),busy,o=>flight.has(o));
 markers();
 room.beforeRender(camera);
 if(!busy&&!drag||now-shadowAt>=64){renderer.shadowMap.needsUpdate=true;shadowAt=now}
 renderer.render(scene,camera);
}
function hit(pos){
 if(!points.handle)return null;
 const names=['read'];
 for(const key of Object.keys(parts))if(!state[key]&&!flight.has(parts[key].o))names.push(key);
 if(state.input&&!flight.has(parts.input.o))names.push('handle');
 if(state.gauge)names.push('fill');
 if(state.hose)names.push('valve');
 let best=22,item=null;
 for(const name of names){
   const d=dist(pos,points[name]);
   if(d<best){best=d;item=name}
 }
 if(item)return item;
 mouse.set(pos[0]/canvas.clientWidth*2-1,1-pos[1]/canvas.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 for(const name of names){
  const target=parts[name]?.o||({handle:parts.input.o,read:rig.read,fill:rig.fill,valve:rig.knob})[name];
  if(target&&hitsPart(ray,target))return name;
 }
 if(hitsPart(ray,rig.lcd.face))return 'meter';
 if(state.gauge&&!flight.has(parts.gauge.o)&&hitsPart(ray,parts.gauge.o))return 'read';
 return null;
}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 if(d.draft!=null)handlers.preview(null);
 if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
 request();
}
on(canvas,'pointerdown',e=>{
 if(drag||!state||e.button!==0||!e.isPrimary)return;
 const start=xy(e),name=hit(start);if(!name)return;
 e.stopImmediatePropagation();e.preventDefault();canvas.focus({preventScroll:true});
 const {o,aim}=parts.input;
 const top=point(o,0,aim.y+rig.high-o.position.y,aim.z);
 const [dx,dy]=[points.end[0]-top[0],points.end[1]-top[1]];
 drag={id:e.pointerId,start,name,dx,dy,initial:stroke,slop:tapSlop(e),moved:false};
 canvas.setPointerCapture(e.pointerId);
},true);
function follow(pos){
 const d=drag;
 if(!d.moved&&dist(d.start,pos)<d.slop)return;
 d.moved=true;
 if(d.name!=='handle'||nextStep(state)||!state.force||busy)return;
 // Project the pointer onto the actual cylinder axis, also after an orbit.
 const length=d.dx*d.dx+d.dy*d.dy;
 const pixels=(pos[0]-d.start[0])*d.dx+(pos[1]-d.start[1])*d.dy;
 const mm=d.initial+90*(length>64?pixels/length:(pos[1]-d.start[1])/100);
 const n=clamp(Math.round(mm),0,90);
 if(d.draft===n)return;
 d.draft=n;handlers.preview(n);request();
}
on(canvas,'pointermove',e=>{
 const pos=xy(e);
 if(!drag){
  if(state&&!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=hit(pos)?'pointer':'grab';
  return;
 }
 if(drag.id!==e.pointerId)return;
 e.stopImmediatePropagation();
 follow(pos);
},true);
function end(e){
 if(!drag||e.pointerId!==drag.id)return;
 e.stopImmediatePropagation();
 if(e.type!=='pointerup'){cancel();return}
 follow(xy(e));
 const d=drag;cancel();
 if(d.draft!=null){
  if(d.draft!==state.stroke){
    stroke=d.draft;
    handlers.action({type:'stroke',value:d.draft});
  }
  return;
 }
 if(d.moved)return;
 if(d.name==='meter'){fit(view==='meter'?'desk':'meter',true);return}
 if(d.name==='handle'){
  if(!busy)handlers.action({type:'stroke',value:state.stroke?0:60});
  return;
 }
 handlers.action({type:d.name});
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
