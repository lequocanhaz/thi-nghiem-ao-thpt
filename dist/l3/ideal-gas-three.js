import {tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';

import {parts,range} from './ideal-gas-model.js?v=160';
import {makeMonitor} from './ideal-gas-chart.js?v=161';
import {makeBench,height} from './ideal-gas-hardware.js?v=161';
import {makeParticles} from './ideal-gas-particles.js?v=161';

export function build({canvas:screen,en,handlers}){
const pi=Math.PI,life=new AbortController();
const renderer=new T.WebGLRenderer({canvas:screen,antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.56,205),orbit=new OrbitControls(camera,screen);
renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
const env=pmrem.fromScene(studio,.018);pmrem.dispose();studio.dispose();
const moving=new T.Scene();
scene.environment=moving.environment=env.texture;
scene.environmentIntensity=.85;
moving.environmentIntensity=scene.environmentIntensity;
const keyLight=sun=>{const light=sun.clone();light.castShadow=false;return light};
// Render all classroom surfaces, worktop and instruments in the same
// full-resolution pass. Only cache it between changes to the scene.
const scale=1.42;
const room=mountClassroom(T,scene,new T.Group(),false,en,{
 scale,theme:'thermal',frontBench:false,sideX:11.8,
 table:{x:1.39/scale,z:-.23/scale,width:33.15/scale,depth:13.46/scale,pad:false}
});
scene.background=new T.Color(0xe4f3ff);
scene.fog=new T.FogExp2(0xebf6ff,.003);
const sun=new T.DirectionalLight(0xfff4e4,2.56);sun.position.set(-10,25,12);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-18,right:18,top:17,bottom:-17,near:.5,far:55});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.00018;
const sideLight=new T.DirectionalLight(0xe0efff,1.46);sideLight.position.set(6,8,-10);
scene.add(sun,sun.target,sideLight,new T.HemisphereLight(0xf2f9ff,0xfff2da,.8));
moving.add(keyLight(sun),sideLight.clone(),new T.HemisphereLight(0xf2f9ff,0xfff2da,.8));
const rig=makeBench(renderer,scene,moving,en);
const monitor=makeMonitor(scene,rig.tools,en,screen);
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
for(const group of [rig.base,...Object.values(kit),rig.gauge,rig.stat,rig.thermometer,rig.piston,rig.flag.parent,monitor.head,monitor.stand]){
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
const pos=new T.Vector3(),ray=new T.Raycaster(),mouse=new T.Vector2();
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
 points.chart=project(monitor.face.getWorldPosition(pos));
 screen.dataset.points=JSON.stringify(points);
}
let view='bench',compact=false;
function fit(preset='bench'){
 if(drag?.part)end({type:'pointercancel',pointerId:drag.pointer,stopImmediatePropagation(){}});
 view=preset;
 const loose=!ready(),a=camera.aspect;
 const eye=new T.Vector3();
 let H;
 if(view==='chart'){
  // Look straight at the physical screen from its own front normal.
  monitor.face.getWorldPosition(orbit.target);
  monitor.face.getWorldDirection(eye);
  const size=monitor.stand.scale.x;
  H=Math.max(7.22,10.15/a)*size;

 }else if(view==='room'){
  orbit.target.set(1.44,3.94,-1);
  eye.set(12.2,10.25,36);
  H=Math.max(20,41/a)
 }else if(view==='kit'){
  orbit.target.set(0,loose?2.64:3.65,0);
  eye.set(-1.25,loose?7.8:4.5,22);
  H=loose?Math.max(10.6,compact?23/a:30.3/a):Math.max(9.85,15.1/a);
  if(loose&&!compact)orbit.target.x=-3.1
 }else if(compact){
  orbit.target.set(0,loose?5.7:6.79,0);
  eye.set(.9,6.25,28);
  H=Math.max(19.78,(loose?24.7:17.8)/a)
 }else{
  orbit.target.set(loose?1.1:4.79,loose?2.24:2.46,0);
  eye.set(loose?-1.8:1.55,loose?11.64:9.46,33);
  H=loose?Math.max(14.6,34.79/a):Math.max(13.36,26.99/a)
 }
 const len=H/(2*Math.tan(camera.fov*pi/360));
 orbit.maxDistance=Math.max(72,len*1.36);
 camera.position.copy(eye).normalize().multiplyScalar(len).add(orbit.target);
 orbit.update();cameraDirty=true;request();handlers.camera(view);
}
orbit.enablePan=false;orbit.minDistance=6;orbit.minPolarAngle=.16;orbit.maxPolarAngle=1.599;
orbit.rotateSpeed=.66;orbit.zoomSpeed=.66;
orbit.addEventListener('start',()=>handlers.camera('manual'));
orbit.addEventListener('change',()=>{cameraDirty=true;request()});
function layout(){
 monitor.place(compact);
 // Start the loose thermostat beside the pressure gauge. The monitor can
 // move above the cylinder on its telescoping stand on narrow screens.
 loose.cylinder[1]=.073;
 loose.heater[0]=compact?5.001:-17.43;
 loose.piston[0]=compact?5.54:5.51;
 loose.piston[2]=compact?0:-1.29;
 if(state?.kit<2&&drag?.id!=='piston'&&snap?.id!=='piston')kit.piston.position.fromArray(loose.piston);
 if(state?.kit<4&&drag?.id!=='heater'&&snap?.id!=='heater')kit.heater.position.fromArray(loose.heater);
 renderer.shadowMap.needsUpdate=true
}
function resize(){
 const w=screen.clientWidth,h=screen.clientHeight;
 if(dead||!w||!h)return;
 const quality=handlers.quality();
 const scale=quality==='4k'?3840:quality==='fhd'?1920:Math.min(3840,Math.max(1000,Math.round(w*Math.max(devicePixelRatio,1.45))));
 const ratio=w/h,W=Math.min(scale,Math.round(4096*ratio)),H=Math.round(W/(Math.abs(ratio-16/9)<.006?16/9:ratio));
 const fitView=Math.abs(camera.aspect-ratio)>.02||!plate||compact!==(ratio<1.33);
 camera.aspect=ratio;camera.updateProjectionMatrix();
 if(!plate||screen.width!==W||screen.height!==H){
   renderer.setSize(W,H,false);
   plate?.dispose();plate=new T.FramebufferTexture(W,H);
   layer.material.uniforms.snap.value=plate;
 }
 compact=ratio<1.33;
 if(fitView){layout();fit(view)}
 cameraDirty=true;request()
}
// Guided path used only for tap and keyboard assembly.
// Local coordinates are offsets from the seated assembly. Worktop y = 0,
// top of the platform = 1.096, highest clamp on the cylinder < 7.50.
const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const hoseBox=new T.Box3();
const shadows=Object.values(kit).flatMap(part=>part.children.filter(m=>
 m.isMesh&&m.geometry.type==='PlaneGeometry'&&m.material.transparent&&!m.material.depthWrite));
function travel(id,t){
 const part=kit[id],p=part.position,[x,y,z]=loose[id];
 part.userData.travel=t;part.userData.manual=false;
 let floor,slide;
 if(id==='piston'){
  // Lift the lower disc completely clear, align it, then lower it vertically.
  floor=rig.piston.position.y;
  slide=1-ramp(t,.31,.72);
  p.set(x*slide,1.108-floor+(7.72-1.108)*ramp(t,0,.31)-(7.72-floor)*ramp(t,.72,1),z*slide)
 }else if(id==='hose'){
  // Turn the line while it is still in front of the bench. Its actual low
  // point changes with angle, unlike the rigid feet on the other parts.
  part.rotation.x=-.968*(1-ramp(t,.24,.54));
  p.set(x*(1-ramp(t,.17,.64)),y+(.56-y)*ramp(t,0,.23)-.56*ramp(t,.89,1),
        z-2.15*ramp(t,.24,.54)-(z-2.15)*ramp(t,.55,.89));
  floor=hoseBox.setFromObject(part,true).min.y-p.y;
  p.y=Math.max(.003-floor,p.y)
 }else{
  floor=id==='gauge'?1.109:id==='heater'?1.1:1.076;
  const around=id==='heater'&&!compact;
  // On wide benches the thermostat starts to the left of the gauge.
  // Use the clear strip at the front, keeping its cable inside the table.
  const lift=around?.58:.37;
  slide=1-ramp(t,around?.25:.155,around?.68:.845);
  // Dock the heater from the right so its leads clear the graduated rail.
  const side=around?1.08*(1-slide-ramp(t,.8,.9)):0;
  p.set(x*slide+side,y+(lift-y)*ramp(t,0,.27)-lift*ramp(t,around?.89:.74,1),
        around?z+(4.12-z)*ramp(t,0,.28)-4.12*ramp(t,.64,.8):z*slide)
 }
 for(const m of shadows)if(m.parent===part)m.visible=t===0||t===1;
 renderer.shadowMap.needsUpdate=true;
 screen.dataset.gasLift=String(p.y+floor)
}
// Translate the point actually picked on the instrument. In screen space
// this is 1:1 at any azimuth, including when moving away from the socket.
const clamp=T.MathUtils.clamp,aim=new T.Vector3(),delta=new T.Vector3();
const bounds={
 // Minimum/maximum group translation on the 33.15 × 13.46 worktop.
 cylinder:[-11.88,14.66,-4.3,3.93],piston:[-12.64,15.44,-4.4,3.98],
 gauge:[-8.15,20.55,-5.77,5.26],heater:[-17.52,11.28,-5.52,5.02],
 hose:[-11,20,-4.2,5.97]
};
function bottom(id){
 if(id==='hose'){
  const o=kit.hose;
  if(o.userData.angle!==o.rotation.x){
   o.userData.low=hoseBox.setFromObject(o,true).min.y-o.position.y;
   o.userData.angle=o.rotation.x
  }
  return o.userData.low
 }
 return id==='piston'?rig.piston.position.y:id==='gauge'?1.109:id==='heater'?1.1:1.076
}
function support(id,p){
 if(id==='cylinder'||id==='piston')return 1.108;
 // Raise the instrument as its foot approaches the edge. Use the whole
 // foot, not just its centre. The two input leads extend left of the heater.
 const x=p.x+anchors[id][0];
 const edge=id==='gauge'?8.36:id==='heater'?9.32:8.69;
 const d=Math.max(Math.abs(x)-edge,Math.abs(p.z)-(id==='hose'?4.02:3.63));
 return .012+1.11*(1-ramp(d,0,.72))
}
function guideColour(ok){
 for(const m of target.children)if(m.renderOrder===11)m.material.color.setHex(ok?0x00a577:0xff7100)
}
function canSeat(d,xy){
 const close=point=>{
  const before=distance(point,d.xy),now=distance(point,xy);
  const tol=Math.max(17,Math.min(before*.62,Math.max(34,.059*screen.clientWidth)));
  return now<=tol&&now<before-2
 };
 return close(d.drop)||close(d.seated)||close(d.badgeDrop)
}
function grab(id,xy,pointer){
 const o=kit[id],start=o.position.clone(),offset=new T.Vector3().fromArray(grips[id]);
 const badgeXY=project(number.position),drop=project(target.position);
 const hit=ray.intersectObject(o,true).find(h=>!shadows.includes(h.object));
 const point=hit?.point.clone()||number.position.clone();
 const z=point.clone().project(camera).z;
 const coords=point.clone().applyMatrix4(camera.matrixWorldInverse);
 const toWorld=2*Math.tan(camera.fov*pi/360)*(-coords.z)/screen.clientHeight;
 // Save the same spot relative to the body in its installed orientation.
 if(hit&&distance(xy,badgeXY)>12)o.worldToLocal(point);
 else point.copy(offset);
 const seated=project(point);
 const badgeDrop=[drop[0]+xy[0]-badgeXY[0],drop[1]+xy[1]-badgeXY[1]];
 return {id,xy,pointer,part:true,start,drop,seated,badgeDrop,toWorld,z}
}
function place(d,xy){
 const {id,start}=d,o=kit[id],p=o.position;
 const [xmin,xmax,zmin,zmax]=bounds[id];
 delta.set((xy[0]-d.xy[0])*d.toWorld,(d.xy[1]-xy[1])*d.toWorld,0).applyQuaternion(camera.quaternion);
 p.copy(start).add(delta);
 p.x=clamp(p.x,xmin,xmax);p.z=clamp(p.z,zmin,zmax);
 const low=bottom(id),limit=support(id,p)-low,rise=limit-p.y;
 if(rise>0){
  // Once on the table, a downward gesture slides towards the viewer.
  // Follow the picking ray only up to the physical edge of the worktop.
  aim.set(xy[0]/screen.clientWidth*2-1,1-xy[1]/screen.clientHeight*2,d.z).unproject(camera).sub(camera.position).normalize();
  if(aim.y<-.035){
   let depth=Math.min(rise/-aim.y,7);
   if(Math.abs(aim.z)>1e-5)depth=Math.min(depth,(p.z-(aim.z>0?zmin:zmax))/aim.z);
   if(Math.abs(aim.x)>1e-5)depth=Math.min(depth,(p.x-(aim.x>0?xmin:xmax))/aim.x);
   p.addScaledVector(aim,-Math.max(0,depth))
  }
  p.y=Math.max(p.y,limit,support(id,p)-low)
 }
 for(const m of shadows)if(m.parent===o)m.visible=false;
 o.userData.manual=true;
 screen.dataset.gasLift=String(p.y+low);
 guideColour(canSeat(d,xy));renderer.shadowMap.needsUpdate=true;request()
}
// A free drag ends where the pointer stopped. Blend directly from there
// instead of teleporting back onto the predefined tap/keyboard animation.
function manualJourney(id,to){
 const o=kit[id],start=o.position.clone(),angle=o.rotation.x;
 travel(id,to);
 const end=o.position.clone(),turn=o.rotation.x;
 o.position.copy(start);o.rotation.x=angle;
 // Regrabbing a returning part should resume from its visible pose.
 o.userData.manual=true;
 return {id,to,duration:to?210:270,free:{start,end,angle,turn}}
}
function settle({id,to,free},t){
 if(t>=1){travel(id,to);return}
 const o=kit[id],p=o.position,u=ramp(t,0,1);
 p.lerpVectors(free.start,free.end,u);
 o.rotation.x=T.MathUtils.lerp(free.angle,free.turn,u);
 const low=bottom(id);
 // Fade only the clearance on approach to the exact final fitting.
 const base=support(id,p),rest=Math.max(0,low+free.end.y);
 p.y=Math.max(p.y,base-(base-Math.min(base,rest))*ramp(t,.91,1)-low);
 for(const m of shadows)if(m.parent===o)m.visible=false;
 screen.dataset.gasLift=String(p.y+low)
}
function journey(id,from,to){
 return {id,from,to,duration:Math.max(100,(id==='heater'?530:465)*Math.abs(to-from))}
}
function paint(data){
 const old=state;
 state=data;rig.update(data);atoms.set(data);monitor.draw(data);
 if(old?.kit!==data.kit){
  // Keyboard or a second touch can finish the step mid-drag.
  if(drag){
   const {pointer}=drag;drag=null;screen.style.cursor='grab';
   if(screen.hasPointerCapture(pointer))screen.releasePointerCapture(pointer)
  }
  const id=parts[old?.kit],animate=id&&data.kit===old.kit+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  guideColour(false);
  snap=animate&&kit[id].userData.manual?manualJourney(id,1):
    animate?journey(id,kit[id].userData.travel||0,1):null;
  rig.assemble(data.kit);mark(data.kit);
  for(const [i,name] of parts.entries())travel(name,i<data.kit?1:0);
  if(snap?.free)settle(snap,0);
  else if(snap)travel(id,snap.from);
  else delete screen.dataset.gasLift;
  if(!old||!data.kit||view==='chart'||(!snap&&ready()))fit();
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
  // A stalled first render must not skip the pick-up and docking phases.
  snap.elapsed=(snap.elapsed||0)+(snap.last==null?0:T.MathUtils.clamp(now-snap.last,0,64));
  snap.last=now;
  const t=Math.min(1,snap.elapsed/snap.duration);
  if(snap.free)settle(snap,t);
  else travel(snap.id,t===1?snap.to:T.MathUtils.lerp(snap.from,snap.to,t));
  if(t===1){
   snap=null;delete screen.dataset.gasLift;
   if(ready()&&view!=='room'&&view!=='chart')fit(view)
  }
  renderer.shadowMap.needsUpdate=true;plateDirty=true;
 }
 if(cameraDirty){
  room.beforeRender(camera);
  cameraDirty=false;plateDirty=true;
 }
 const active=ready()&&!snap;
 if(plateDirty){
  camera.updateMatrixWorld(true);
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
 const touch=Math.max(16,screen.clientWidth*.017);
 if(view==='chart'&&ray.intersectObject(monitor.face).length)return 'chart';
 if(!ready()){
  const part=parts[state.kit];
  if(distance(xy,project(number.position))<=touch||ray.intersectObject(kit[part],true).some(h=>!shadows.includes(h.object)))return part;
  for(const id of parts.slice(state.kit+1))if(ray.intersectObject(kit[id],true).some(h=>!shadows.includes(h.object)))return id;
 }else{
  const actions=[['valve',rig.lever],['up',rig.heats[1]],['down',rig.heats[0]],['V',rig.cap],['P',rig.gauge],['T',rig.thermometer]];
  let d=touch,nearest;
  for(const [id,obj] of actions){
   const dist=distance(xy,project(obj.getWorldPosition(pos)));
   if(dist<d){nearest=id;d=dist}
  }
  const grip=project(pos.set(0,rig.piston.position.y+.23,2.27));
  if(distance(xy,grip)<Math.min(touch,d))return 'V';
  if(nearest)return nearest;
  if(ray.intersectObject(kit.piston,true).length||ray.intersectObject(rig.flag,true).length)return 'V';
  for(const [id,obj] of actions)if(ray.intersectObject(obj,true).length)return id;
 }
 if(ray.intersectObject(monitor.face).length)return 'chart';
}
const on=(type,fn)=>screen.addEventListener(type,fn,{capture:true,signal:life.signal});
on('pointerdown',e=>{
 if(e.button!==0||!state||!plate)return;
 if(drag){e.stopImmediatePropagation();return}
 const xy=local(e),id=pick(xy);
 if(!id)return;
 e.preventDefault();e.stopImmediatePropagation();
 screen.focus({preventScroll:true});
 if(id==='chart'){fit(view==='chart'?'bench':'chart');return}
 if(ready()&&['up','down','valve'].includes(id)){
  if(id==='valve')handlers.valve();
  else handlers.adjust('T',state.T+(id==='up'?10:-10),true);
  return
 }
 const a=parts[state.kit];
 if(a&&a!==id){handlers.fit(id);return}
 screen.setPointerCapture(e.pointerId);
 if(a){
  if(snap&&snap.id!==id)travel(snap.id,snap.to);
  snap=null;
  drag=grab(id,xy,e.pointerId);screen.style.cursor='grabbing';request();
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
 const {id}=drag;
 const dx=xy[0]-drag.xy[0],dy=xy[1]-drag.xy[1];
 if(!drag.moved&&Math.hypot(dx,dy)<(drag.part?tapSlop(e):5))return;
 drag.moved=true;
 if(drag.part){
  place(drag,xy)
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
 guideColour(false);screen.style.cursor='grab';
 if(up&&(!d.moved||canSeat(d,local(e)))){
  handlers.fit(d.id)
 }else{
  if(kit[d.id].userData.manual&&!matchMedia('(prefers-reduced-motion: reduce)').matches)snap=manualJourney(d.id,0);
  else{travel(d.id,0);delete screen.dataset.gasLift}
  request();if(up)handlers.wrong()
 }
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])on(name,end);
on('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;resize()});
const observer=new ResizeObserver(resize);observer.observe(screen);
const intersection=new IntersectionObserver(([e])=>{visible=e.isIntersecting;then=0;if(visible)request()});
intersection.observe(screen);
document.addEventListener('visibilitychange',()=>{then=0;request()},{signal:life.signal});
function destroy(){
 dead=true;life.abort();observer.disconnect();room.dispose();intersection.disconnect();
 cancelAnimationFrame(frame);orbit.dispose();
 const resources=new Set();
 for(const world of [scene,moving])world.traverse(o=>{
  if(o.geometry)resources.add(o.geometry);
  if(o.isInstancedMesh)resources.add(o);
  if(o.material)for(const m of [o.material].flat()){
   if(m.map)resources.add(m.map);
   resources.add(m)
  }
 });
 for(const a of resources)a.dispose();
 sun.shadow.dispose();env.dispose();plate?.dispose();renderer.dispose()
}
resize();
return {paint,resize,camera:fit,reset:()=>fit(),samples:monitor.samples,destroy,playback(m){mode=m;then=0;queue()}};
}
