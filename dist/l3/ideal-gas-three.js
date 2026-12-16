import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';

import {parts,range} from './ideal-gas-model.js?v=160';
import {makeBench,height} from './ideal-gas-hardware.js?v=160';
import {makeParticles} from './ideal-gas-particles.js?v=160';

export function build({canvas:screen,en,handlers}){
const pi=Math.PI,life=new AbortController();
const renderer=new T.WebGLRenderer({canvas:screen,antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),roomScene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.07,170),orbit=new OrbitControls(camera,screen);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
const env=pmrem.fromScene(studio,.018);pmrem.dispose();studio.dispose();
const moving=new T.Scene();
scene.environment=moving.environment=roomScene.environment=env.texture;
scene.environmentIntensity=.81;roomScene.environmentIntensity=.69;
moving.environmentIntensity=scene.environmentIntensity;
const keyLight=sun=>{const light=sun.clone();light.castShadow=false;return light};
const room=mountClassroom(T,roomScene,new T.Group(),false,en,{scale:1.14,theme:'thermal',table:false,frontBench:false,sideX:11.8});
roomScene.background=new T.Color(0xe7eff9);
roomScene.fog=new T.FogExp2(0xeaf6ff,.0101);
const sun=new T.DirectionalLight(0xfff4e4,2.56);sun.position.set(-6,15,8);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:42});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.00018;
const sideLight=new T.DirectionalLight(0xcce9ff,1.38);sideLight.position.set(6,8,-10);
scene.add(sun,sun.target,sideLight,new T.HemisphereLight(0xe8f6ff,0xffebdc,.68));
const warm=sun.clone();warm.intensity=3.3;warm.castShadow=false;
roomScene.add(warm,sideLight.clone(),new T.HemisphereLight(0xe8f8ff,0xf1ece6,.67));
moving.add(keyLight(sun),sideLight.clone(),new T.HemisphereLight(0xe8f6ff,0xffebdc,.68));
const back=new T.WebGLRenderTarget(1000,640);
const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{image:{value:back.texture},px:{value:new T.Vector2(.001,.0016)}},depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 loc;void main(){loc=uv;gl_Position=vec4(position.xy,0.9999,1.);}`,
 fragmentShader:`varying vec2 loc;uniform vec2 px;uniform sampler2D image;
 void main(){
 vec3 c=vec3(0.);
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
 vec2 v=vec2(float(i),float(j)); c+=texture2D(image,loc+v*px*1.38).rgb*.04;
 }
 gl_FragColor=vec4(mix(c,vec3(.718,.925,1.),.113),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
}));
quad.frustumCulled=false;quad.renderOrder=-100;scene.add(quad);

const rig=makeBench(renderer,scene,moving,en);
const atoms=makeParticles(moving,rig);
const {kit,anchors,grips,loose}=rig;
const guide=new T.Group();scene.add(guide);
const target=new T.Group();guide.add(target);
for(const [radius,width,color] of [[.56,.13,0xffffff],[.56,.085,0xff7100],[.19,.045,0xff7100]]){
 const m=new T.Mesh(new T.TorusGeometry(radius,width,10,64),rig.flat(color,{transparent:true,depthTest:false,depthWrite:false}));
 m.renderOrder=color===0xffffff?10:11;target.add(m);
}
const badge=document.createElement('canvas');badge.width=badge.height=192;
const ink=badge.getContext('2d'),map=new T.CanvasTexture(badge);
map.colorSpace=T.SRGBColorSpace;
const number=new T.Sprite(new T.SpriteMaterial({map,toneMapped:false,depthTest:false,depthWrite:false}));
number.renderOrder=12;guide.add(number);
function mark(i){
 ink.clearRect(0,0,192,192);
 ink.fillStyle='#005bdc';ink.strokeStyle='white';ink.lineWidth=12;
 ink.beginPath();ink.arc(96,96,84,0,2*pi);ink.fill();ink.stroke();
 ink.fillStyle='white';ink.textAlign='center';ink.textBaseline='middle';ink.font='bold 116px Arial';
 ink.fillText(String(i+1),96,103);map.needsUpdate=true;
}
// Keep the detailed instrument render while the camera and readings are still.
// Depth-only geometry clips the moving atoms and the front glass at any viewing angle.
let plate=null,plateDirty=true;
const cover=new T.MeshBasicMaterial({colorWrite:false});

const masks=[];
for(const group of [rig.base,...Object.values(kit),rig.gauge,rig.stat,rig.thermometer,rig.piston,rig.flag.parent]){
 for(const m of group.children){
  if(!m.isMesh||m.material.transparent||m.geometry.type==='PlaneGeometry'||m.geometry.type==='TorusGeometry')continue;
  const copy=new T.Mesh(m.geometry,cover);
  copy.matrixAutoUpdate=false;copy.renderOrder=-2;
  moving.add(copy);masks.push([m,copy])
 }
}

const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{snap:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D snap;varying vec2 coord;void main(){gl_FragColor=texture2D(snap,coord);}`
}));
layer.frustumCulled=false;layer.renderOrder=-10;moving.add(layer);

let cameraDirty=true,state,drag,snap,frame=0,visible=true,dead=false,then=0,lastPlot=-Infinity;
let mode={running:true,trails:true,impacts:false,rate:1};
const pos=new T.Vector3(),zero=new T.Vector3(),ray=new T.Raycaster(),mouse=new T.Vector2();
const ready=()=>state?.kit===parts.length;
const project=v=>{
 pos.copy(v).project(camera);
 return [(1+pos.x)*screen.clientWidth/2,(1-pos.y)*screen.clientHeight/2]
};
function syncGuide(){
 const id=parts[state.kit],points={};
 guide.visible=!!id;
 if(id){
  number.position.fromArray(grips[id]).applyQuaternion(kit[id].quaternion).add(kit[id].position);
  target.position.fromArray(anchors[id]);
  target.quaternion.copy(camera.quaternion);
  const size=Math.max(1.26,34*orbit.getDistance()*Math.tan(camera.fov*pi/360)*2/screen.clientHeight);
  number.scale.setScalar(size);target.scale.setScalar(size*.78);
  screen.dataset.drop=JSON.stringify(project(target.position));
 }else delete screen.dataset.drop;
 for(const name of parts)points[name]=project(pos.fromArray(grips[name]).applyQuaternion(kit[name].quaternion).add(kit[name].position));
 for(const name of ['cap','lever','thermometer'])points[name]=project(rig[name].getWorldPosition(pos));
 if(ready())points.piston=project(pos.set(0,rig.piston.position.y+.23,2.27));
 points.down=project(rig.heats[0].getWorldPosition(pos));points.up=project(rig.heats[1].getWorldPosition(pos));
 screen.dataset.points=JSON.stringify(points);
}
function fit(){
 const done=ready(),H=done?Math.max(10.07,15.85/camera.aspect):Math.max(11.3,24.52/camera.aspect);
 const len=H/(2*Math.tan(camera.fov*pi/360));
 orbit.target.set(0,done?3.72:3.04,0);
 camera.position.set(done?2.14:1,done?4.83:7.3,22).normalize().multiplyScalar(len).add(orbit.target);
 orbit.update();cameraDirty=true;request()
}
orbit.enablePan=false;orbit.minDistance=8;orbit.maxDistance=60;orbit.minPolarAngle=.24;orbit.maxPolarAngle=1.56;
orbit.rotateSpeed=.47;orbit.zoomSpeed=.63;
orbit.addEventListener('change',()=>{cameraDirty=true;request()});
function resize(){
 const w=screen.clientWidth,h=screen.clientHeight;
 if(dead||!w||!h)return;
 const quality=handlers.quality();
 const scale=quality==='4k'?3840:quality==='fhd'?1920:Math.min(3840,Math.max(1000,Math.round(w*Math.max(devicePixelRatio,1.45))));
 const ratio=w/h,W=Math.min(scale,Math.round(4096*ratio)),H=Math.round(W/(Math.abs(ratio-16/9)<.006?16/9:ratio));
 const fitView=Math.abs(camera.aspect-ratio)>.02||!plate;
 camera.aspect=ratio;camera.updateProjectionMatrix();
 if(!plate||screen.width!==W||screen.height!==H){
   renderer.setSize(W,H,false);
   plate?.dispose();plate=new T.FramebufferTexture(W,H);
   layer.material.uniforms.snap.value=plate;
 }
 const bw=Math.max(520,Math.min(1440,W));
 back.setSize(bw,Math.round(bw/ratio));
 quad.material.uniforms.px.value.set(1/back.width,1/back.height);
 if(fitView)fit();
 cameraDirty=true;request()
}
function paint(data){
 const old=state;
 state=data;rig.update(data);atoms.set(data);
 if(old?.kit!==data.kit){
  const id=parts[old?.kit],animate=id&&data.kit===old.kit+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  snap=animate?{id,from:kit[id].position.clone(),start:performance.now()}:null;
  for(const [i,name] of parts.entries())kit[name].position.fromArray(i<data.kit?[0,0,0]:loose[name]);
  if(data.kit<2)kit.piston.position.y=1.108-rig.piston.position.y;
  if(snap)kit[id].position.copy(snap.from);
  rig.assemble(data.kit);mark(data.kit);
  if(!old||!data.kit||(!snap&&ready()))fit();
  then=0
 }
 renderer.shadowMap.needsUpdate=true;lastPlot=-Infinity;request()
}
function request(){
 plateDirty=true;queue()
}
function queue(){
 if(!frame&&!dead&&!document.hidden&&visible)frame=requestAnimationFrame(render)
}
function render(now){
 frame=0;
 if(dead||!state||!plate||document.hidden||!visible)return;
 const dt=then?Math.max(0,Math.min(.052,(now-then)/1000))*mode.rate:0;
 then=now;
 if(snap){
  const t=Math.max(0,Math.min(1,(now-snap.start)/340));
  const p=kit[snap.id].position;
  p.lerpVectors(snap.from,zero,t*t*(3-2*t));p.y+=Math.sin(t*pi)*(snap.id==='piston'?2.7:.59);
  if(snap.id==='hose')kit.hose.rotation.x=-.968*(1-t);
  if(t===1){p.copy(zero);snap=null;if(ready())fit()}
  renderer.shadowMap.needsUpdate=true;plateDirty=true;
 }
 if(cameraDirty){
  room.beforeRender(camera);
  renderer.setRenderTarget(back);renderer.render(roomScene,camera);renderer.setRenderTarget(null);
  cameraDirty=false;plateDirty=true;
 }
 const active=ready()&&!snap;
 if(plateDirty){
  syncGuide();
  renderer.render(scene,camera);
  if(active){
   for(const [source,mask] of masks)mask.matrix.copy(source.matrixWorld);
   renderer.copyFramebufferToTexture(plate)
  }
  plateDirty=false
 }
 if(active){
  atoms.draw(mode.running?dt:0,mode.trails,mode.impacts);
  if(now-lastPlot>=125){handlers.histogram(atoms.speeds());lastPlot=now}
  renderer.render(moving,camera)
 }
 if(snap||active&&mode.running)queue();
 else then=0
}

function local(e){
 const r=screen.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]
}
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function pick(xy){
 const [x,y]=xy;
 mouse.set(x/screen.clientWidth*2-1,1-y/screen.clientHeight*2);
 ray.setFromCamera(mouse,camera);
 const touch=Math.max(18,screen.clientWidth*.024);
 if(!ready()){
  const part=parts[state.kit];
  if(distance(xy,project(number.position))<=touch||ray.intersectObject(kit[part],true).length)return part;
  for(const id of parts.slice(state.kit+1))if(ray.intersectObject(kit[id],true).length)return id;
 }else{
  const actions=[['valve',rig.lever],['up',rig.heats[1]],['down',rig.heats[0]],['V',rig.cap],['P',rig.gauge],['T',rig.thermometer]];
  let d=touch,nearest;
  for(const [id,obj] of actions){
   const dist=distance(xy,project(obj.getWorldPosition(pos)));
   if(dist<d){nearest=id;d=dist}
  }
  if(nearest)return nearest;
  if(ray.intersectObject(kit.piston,true).length||ray.intersectObject(rig.flag,true).length)return 'V';
  for(const [id,obj] of actions)if(ray.intersectObject(obj,true).length)return id;
 }
}
const on=(type,fn)=>screen.addEventListener(type,fn,{capture:true,signal:life.signal});
on('pointerdown',e=>{
 if(e.button!==0||!state||!plate)return;
 if(drag){e.stopImmediatePropagation();return}
 const xy=local(e),id=pick(xy);
 if(!id)return;
 e.preventDefault();e.stopImmediatePropagation();
 screen.focus({preventScroll:true});
 if(ready()&&['up','down','valve'].includes(id)){
  if(id==='valve')handlers.valve();
  else handlers.adjust('T',state.T+(id==='up'?10:-10),true);
  return
 }
 const a=parts[state.kit];
 if(a&&a!==id){handlers.fit(id);return}
 screen.setPointerCapture(e.pointerId);
 if(a){
  const start=kit[id].position.clone();
  const from=start.clone().add(pos.fromArray(grips[id]).applyQuaternion(kit[id].quaternion)).project(camera);
  drag={id,xy,start,from,pointer:e.pointerId,part:true,drop:project(target.position)};
 }else{
  const limits=range(state,id),u=rig.piston.getWorldPosition(pos);
  const dy=project(u)[1]-project(rig.piston.getWorldPosition(pos).add(new T.Vector3(0,height,0)))[1];
  const factor=id==='V'?1/Math.max(8,dy):(limits[1]-limits[0])/(screen.clientHeight*.41);
  drag={id,xy,factor,pointer:e.pointerId,base:state[id],value:state[id]};
 }
});
on('pointermove',e=>{
 const xy=local(e);
 if(!drag){
  if(state&&plate&&!e.buttons&&e.pointerType!=='touch'){
   const hit=pick(xy);
   screen.style.cursor=!hit?'grab':['V','T','P'].includes(hit)?'ns-resize':'pointer';
  }
  return
 }
 e.stopImmediatePropagation();
 if(drag.pointer!==e.pointerId)return;
 const {id,from}=drag;
 const dx=xy[0]-drag.xy[0],dy=xy[1]-drag.xy[1];
 if(!drag.moved&&Math.hypot(dx,dy)<5)return;
 drag.moved=true;
 if(drag.part){
  const v=kit[id].position.copy(from);
  v.x+=2*dx/screen.clientWidth;v.y-=2*dy/screen.clientHeight;
  v.unproject(camera).sub(pos.fromArray(grips[id]));
  request()
 }else{
  const value=drag.base-dy*drag.factor;
  drag.value=Number(value.toFixed(id==='V'?2:1));
  handlers.adjust(id,drag.value,false)
 }
});
function end(e){
 if(!drag||drag.pointer!==e.pointerId)return;
 e.stopImmediatePropagation();
 const d=drag;drag=null;
 const up=e.type==='pointerup';
 if(screen.hasPointerCapture(e.pointerId))screen.releasePointerCapture(e.pointerId);
 if(!d.part){
  if(d.moved)handlers.adjust(d.id,d.value,up?true:null);
  else if(up)handlers.adjust(d.id,d.value,false);
  return
 }
 const object=kit[d.id];
 const tol=Math.max(34,.067*screen.clientWidth);
 if(up&&(!d.moved||distance(local(e),d.drop)<tol||distance(project(pos.fromArray(anchors[d.id]).add(object.position)),d.drop)<tol)){
  handlers.fit(d.id)
 }else{
  object.position.copy(d.start);request();if(up)handlers.wrong()
 }
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])on(name,end);
on('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;resize()});
const observer=new ResizeObserver(resize);observer.observe(screen);
const intersection=new IntersectionObserver(([e])=>{visible=e.isIntersecting;then=0;if(visible)request()});
intersection.observe(screen);
document.addEventListener('visibilitychange',()=>{then=0;request()},{signal:life.signal});
function destroy(){
 dead=true;life.abort();observer.disconnect();intersection.disconnect();
 cancelAnimationFrame(frame);orbit.dispose();
 const resources=new Set();
 for(const world of [scene,moving,roomScene])world.traverse(o=>{
  if(o.geometry)resources.add(o.geometry);
  if(o.isInstancedMesh)resources.add(o);
  if(o.material)for(const m of [o.material].flat()){
   if(m.map)resources.add(m.map);
   resources.add(m)
  }
 });
 for(const a of resources)a.dispose();
 sun.shadow.dispose();env.dispose();plate?.dispose();back.dispose();renderer.dispose()
}
resize();
return {paint,resize,reset:fit,destroy,playback(m){mode=m;then=0;queue()}};
}
