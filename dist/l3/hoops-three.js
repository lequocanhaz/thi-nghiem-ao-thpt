import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {buildCourt} from './hoops-court.js?v=142';
import {buildStands} from './hoops-stands.js?v=142';
import {createPlayer} from './hoops-player.js?v=142';
import {buildPlan} from './hoops-plan.js?v=143';

const V=T.Vector3, rad=Math.PI/180, clamp=T.MathUtils.clamp;
export function build(ctx){
  const {canvas,options,adjust,getState,cancel,en,angleLabel,distanceLabel}=ctx;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if(!gl)return buildPlan(ctx);
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.08,145);
  scene.background=new T.Color(0xd9eeff);
  const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const reflection=pmrem.fromScene(env,.025);
  scene.environment=reflection.texture;scene.environmentIntensity=.48;
  env.dispose();pmrem.dispose();
  const base=new T.Group();base.position.y=-.22;
  const room=mountClassroom(T,scene,base,false,en,{
    x:-12.73,z:0,scale:1.72,table:{width:19.6,depth:11.52,z:-.79,pad:false},theme:'mechanics',frontBench:false,cabinetX:14.4
  });
  const sky=new T.HemisphereLight(0xf3fbff,0xf1d1b0,1.15);
  const key=new T.DirectionalLight(0xfff8ed,2.06);
  key.target.position.set(-4,1,0);key.position.set(-10,12,5);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,far:34,near:1});
  key.shadow.normalBias=.011;key.shadow.bias=-.00012;key.shadow.radius=3;
  const edge=new T.DirectionalLight(0xbadfff,.72);edge.position.set(4,7,-9);
  scene.add(sky,key,key.target,edge);
  const court=buildCourt(T,scene),stands=buildStands(T,scene);
  const actor=createPlayer(T,scene);
  const orbit=new OrbitControls(camera,canvas);
  orbit.enablePan=false;orbit.enableDamping=true;orbit.dampingFactor=.16;
  orbit.minPolarAngle=.055;orbit.maxPolarAngle=Math.PI/2-.055;
  orbit.minDistance=3;orbit.maxDistance=78;orbit.rotateSpeed=.58;orbit.zoomSpeed=.68;
  const life=new AbortController();
  const on=(el,ev,fn,capture=false)=>el.addEventListener(ev,fn,{capture,signal:life.signal});
  const basic=(color,extra={})=>new T.MeshBasicMaterial({color,toneMapped:false,...extra});
  const mesh=(geo,mat,parent=scene)=>{
    const o=new T.Mesh(geo,mat);parent.add(o);return o;
  };
  const flat=new T.PlaneGeometry(1,1);
  function contact(size){
    const c=document.createElement('canvas');c.width=c.height=96;
    const g=c.getContext('2d'),grad=g.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,'#35180cbd');grad.addColorStop(1,'#35180c00');g.fillStyle=grad;g.fillRect(0,0,96,96);
    const o=mesh(flat,basic(0xffffff,{map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
    o.rotation.x=-Math.PI/2;o.scale.set(size,size,1);o.position.y=.009;return o;
  }
  const foot=contact(1.44),shadow=contact(.48);
  const trail=new T.InstancedMesh(new T.SphereGeometry(1,12,8),basic(0xffffff),110);
  // A white back-face shell keeps the guide readable over fans and paint.
  const outline=new T.InstancedMesh(trail.geometry,basic(0xffffff,{side:T.BackSide}),110);
  outline.frustumCulled=false;scene.add(outline);
  const dots=new T.Object3D(),color=new T.Color();
  trail.frustumCulled=false;scene.add(trail);
  const arrow=new T.Group(),root=new T.Group();
  root.add(arrow);scene.add(root);
  const ink=basic(0xbb008c),mint=basic(0xff53bc),white=basic(0xffffff);
  const startMark=mesh(new T.TorusGeometry(.105,.016,10,44),ink,root);
  const plumb=new T.Line(new T.BufferGeometry().setFromPoints([new V(0,-.12,0),new V(0,-.77,0)]),
    new T.LineDashedMaterial({color:0x154365,dashSize:.044,gapSize:.039,toneMapped:false}));
  plumb.computeLineDistances();root.add(plumb);
  const arrowTip=new V(1.09,0,0);
  const beam=mesh(new T.CylinderGeometry(.023,.023,.87,12),ink,arrow);
  beam.position.x=.54;beam.rotation.z=-Math.PI/2;
  const head=mesh(new T.ConeGeometry(.089,.18,24),ink,arrow);
  head.position.x=.941;head.rotation.z=-Math.PI/2;
  const knob=mesh(new T.SphereGeometry(.097,32,20),mint,arrow);knob.position.copy(arrowTip);
  const ring=mesh(new T.TorusGeometry(.113,.019,8,40),ink,arrow);ring.position.copy(arrowTip);
  const dash=mesh(new T.CylinderGeometry(.009,.009,.79,8),white,root);
  dash.position.x=.52;dash.rotation.z=Math.PI/2;
  const sector=new T.InstancedMesh(new T.SphereGeometry(.016,8,6),ink,22);
  sector.frustumCulled=false;root.add(sector);
  // Floor endpoints correspond to the horizontal release coordinate and the rim.
  const baseline=mesh(new T.CylinderGeometry(.016,.016,1,8),white);
  baseline.rotation.z=Math.PI/2;baseline.position.set(0,.015,.78);
  const caps=[-1,0].map(()=>mesh(new T.BoxGeometry(.037,.018,.21),white));
  let width=0,height=0,frame=0,visible=true,auto=true,ended=false;
  let state,plan,drag=null,targets={},lastTime=-1,wasGuide=true;
  function request(){
    if(!ended&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  orbit.addEventListener('change',request);
  orbit.addEventListener('start',()=>{auto=false});
  function fit(){
    if(!state)return;
    const wide=options.wide,aspect=camera.aspect,d=state.distanceM;
    const peak=Math.max(4.82,plan.peakM+.43);
    const cx=wide?-12.73:-d*.5-.06,cy=wide?1.22:peak*.45;
    const radius=wide?Math.max(31.6,70/aspect):Math.max(10.15,peak*2.12,(d+4.6)*1.88/aspect);
    const yaw=wide?-.14:-.36, pitch=wide?.64:.213;
    orbit.target.set(cx,cy,0);
    camera.position.setFromSphericalCoords(radius,Math.PI*.5-pitch,yaw).add(orbit.target);
    camera.lookAt(orbit.target);camera.updateMatrixWorld();
    orbit.update();request();
  }
  function reset(){if(state)root.visible=baseline.visible=caps[0].visible=caps[1].visible=state.phase!=='flying'&&!options.wide;auto=true;orbit.enableDamping=false;orbit.update();orbit.enableDamping=true;fit()}
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const target=options.quality==='4k'?3840:options.quality==='fhd'?1920:0;
    const max=Math.min(renderer.capabilities.maxTextureSize,4096);
    const k=Math.min(target?target/width:Math.max(devicePixelRatio,width<550?2.5:2),Math.sqrt((target?8294400:4800000)/(width*height)),max/Math.max(width,height));
    const exact=target&&Math.abs(width/height-16/9)<.012&&target<=max;
    renderer.setSize(exact?target:Math.round(width*k),exact?target*9/16:Math.round(height*k),false);
    camera.aspect=width/height;camera.updateProjectionMatrix();
    if(auto)fit();
    request();
  }
  const tmp=new V();
  function project(v){
    tmp.copy(v).project(camera);
    return [(1+tmp.x)*width/2,(1-tmp.y)*height/2];
  }
  function tag(el,point,dx,dy){
    const [x,y]=point;
    if(x<0||y<0||x>width||y>height){el.hidden=true;return}
    el.hidden=false;
    el.style.transform='translate('+clamp(x+dx,4,width-el.offsetWidth-4)+'px,'+clamp(y+dy,4,height-el.offsetHeight-4)+'px)';
  }
  function labels(){
    const d=state.distanceM;
    const angle=project(knob.getWorldPosition(tmp));
    const player=project(new V(-d-.72,1.38,0));
    targets={angle,player,ball:project(actor.ball.position),hoop:project(new V(0,3.048,0))};
    canvas.dataset.targets=JSON.stringify(targets);
    if(root.visible){
      tag(angleLabel,angle,10,-16);
      tag(distanceLabel,project(new V(-d/2,.025,.78)),-26,4);
    }else angleLabel.hidden=distanceLabel.hidden=true;
  }
  function draw(){
    frame=0;if(!state||!visible||!width||document.hidden)return;
    orbit.update();camera.updateMatrixWorld();
    room.beforeRender(camera);
    stands.view(camera,options.wide);
    startMark.quaternion.copy(camera.quaternion);
    ring.quaternion.copy(arrow.quaternion).invert().multiply(camera.quaternion);
    labels();
    renderer.render(scene,camera);
  }
  const pathPoints=[];
  function prepare(){
    const d=state.distanceM,a=state.angleDeg*rad;
    actor.player.position.x=-d;
    foot.position.x=-d-.72;
    root.position.set(-d,2,.02);
    arrow.rotation.z=a;
    const n=Math.ceil(state.angleDeg/4);
    sector.count=n;
    dots.scale.setScalar(1);
    for(let i=0;i<n;i++){
      const b=i*a/n;
      dots.position.set(.53*Math.cos(b),.53*Math.sin(b),0);dots.updateMatrix();sector.setMatrixAt(i,dots.matrix);
    }
    sector.instanceMatrix.needsUpdate=true;
    baseline.position.x=-d*.5;baseline.scale.y=d;
    caps[0].position.set(-d,.018,.78);caps[1].position.set(0,.018,.78);
    angleLabel.textContent=state.angleDeg+'°';
    distanceLabel.textContent=d.toFixed(2).replace('.',en?'.':',')+' m';
    const until=Math.min(plan.firstImpactTime??Infinity,plan.scoreTime??Infinity,plan.duration);
    pathPoints.length=0;
    const steps=Math.min(104,Math.max(28,Math.round(until*36)));
    for(let i=1;i<steps;i++){
      const t=until*i/steps;
      pathPoints.push({...plan.at(t),t});
    }
  }
  function updateDots(t){
    let n=0, guides=0;
    function add(p,r,tint){
      dots.position.set(p.x,p.y,0);dots.scale.setScalar(r);dots.updateMatrix();
      trail.setMatrixAt(n,dots.matrix);trail.setColorAt(n++,color.setHex(tint));
    }
    const scale=clamp(600/height,.88,1.5)*Math.max(1,state.distanceM/6.5);
    for(const p of pathPoints){
      if(p.t<=t)add(p,.032*scale,0xde5108);
      else if(options.guide){
        add(p,.033*scale,0xc00091);
        dots.scale.setScalar(.046*scale);dots.updateMatrix();
        outline.setMatrixAt(guides++,dots.matrix);
      }
    }
    if(plan.firstImpactTime!==null&&t>plan.firstImpactTime){
      const dt=(t-plan.firstImpactTime)/Math.min(32,Math.max(3,Math.round((t-plan.firstImpactTime)*32)));
      for(let s=plan.firstImpactTime;s<t&&n<110;s+=dt)add(plan.at(s),.022*scale,0xd65e17);
    }
    outline.count=guides;outline.instanceMatrix.needsUpdate=true;
    trail.count=n;trail.instanceMatrix.needsUpdate=true;
    if(trail.instanceColor)trail.instanceColor.needsUpdate=true;
  }
  function show(s,shot,t,w,scored){
    const change=shot!==plan;
    state=s;plan=shot;
    if(change){prepare();if(auto&&!drag)fit()}
    const center=actor.pose(w,t,scored,shot.scoreTime);
    const p=plan.at(t);
    if(t>0)actor.ball.position.set(p.x,p.y,0);
    else actor.ball.position.copy(center).add(actor.player.position);
    actor.ball.rotation.z=t*7;
    shadow.position.x=actor.ball.position.x;
    shadow.material.opacity=clamp(1.03-actor.ball.position.y*.21,.08,.9);
    const since=scored?t-shot.scoreTime:0;
    court.shotClock(t,scored);
    stands.update(s.baskets+Number(scored&&s.phase==='flying'),s.attempts+Number(s.phase==='flying'),en);
    court.netPulse(since>0?Math.sin(Math.PI*Math.min(1,since/.35)):0);
    root.visible=baseline.visible=caps[0].visible=caps[1].visible=s.phase!=='flying'&&!options.wide;
    if(change||t!==lastTime||wasGuide!==options.guide)updateDots(t);
    lastTime=t;wasGuide=options.guide;
    request();
  }
  const ray=new T.Raycaster(),plane=new T.Plane(new V(0,0,1),0),ndc=new T.Vector2();
  function pointer(e){
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    ndc.set(2*x/r.width-1,1-2*y/r.height);
    ray.setFromCamera(ndc,camera);
    const p=ray.ray.intersectPlane(plane,new V());
    return {x,y,p};
  }
  function pick({x,y,p}){
    if(!targets.player||!p||getState().phase==='flying')return null;
    if(root.visible&&Math.hypot(x-targets.angle[0],y-targets.angle[1])<25)return 'angleDeg';
    if(Math.hypot(x-targets.player[0],y-targets.player[1])<24||
       (Math.abs(p.x+state.distanceM+.72)<.75&&p.y>=0&&p.y<2.25))return 'distanceM';
    return null;
  }
  on(canvas,'pointerdown',e=>{
    if(drag){e.stopImmediatePropagation();return}
    if(e.button!==0||!e.isPrimary)return;
    const cursor=pointer(e),key=pick(cursor);
    if(!key)return;
    e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    orbit.enabled=false;
    drag={...cursor,id:e.pointerId,key,start:getState(),value:null};
  },true);
  on(canvas,'pointermove',e=>{
    const cursor=pointer(e);
    if(!drag){
      if(!e.buttons&&e.pointerType!=='touch')canvas.style.cursor=pick(cursor)==='distanceM'?'ew-resize':pick(cursor)?'ns-resize':'grab';
      return;
    }
    if(drag.id!==e.pointerId||!cursor.p||Math.hypot(cursor.x-drag.x,cursor.y-drag.y)<3&&drag.value===null)return;
    const {key,start,p}=drag;
    const dx=cursor.p.x-p.x,dy=cursor.p.y-p.y;
    const a=start.angleDeg*rad;
    drag.value=key==='distanceM'?start.distanceM-dx:Math.atan2(Math.sin(a)*1.09+dy,Math.max(.005,Math.cos(a)*1.09+dx))/rad;
    adjust(key,drag.value,false);
  },true);
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {key,value,start}=drag;drag=null;orbit.enabled=true;
    if(value!==null&&e.type==='pointerup'&&getState()===start)adjust(key,value,true);
    else cancel();
    if(auto)fit();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(canvas,type,end,true);
  on(canvas,'keydown',e=>{
    if(e.key==='Escape'&&drag){
      const id=drag.id;end({type:'cancel',pointerId:id});canvas.releasePointerCapture(id);
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const s=getState();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')adjust('distanceM',s.distanceM+(e.key==='ArrowLeft'?.1:-.1),true);
    else adjust('angleDeg',s.angleDeg+(e.key==='ArrowUp'?1:-1),true);
  });
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;request()});
  io.observe(canvas);
  on(document,'visibilitychange',request);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0});
  on(canvas,'webglcontextrestored',resize);
  resize();
  function destroy(){
    ended=true;cancelAnimationFrame(frame);life.abort();ro.disconnect();io.disconnect();orbit.dispose();
    room.dispose();reflection.dispose();key.shadow.dispose();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o);
      if(o.geometry)resources.add(o.geometry);
      for(const m of [].concat(o.material||[])){
        resources.add(m);
        for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
      }
    });
    for(const obj of resources)obj.dispose();
    renderer.dispose();
  }
  return {show,resize,reset,spatial:true,destroy};
}