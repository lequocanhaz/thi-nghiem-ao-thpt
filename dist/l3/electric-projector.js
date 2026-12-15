import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {sourceKeys, charge} from './electric-map.js?v=139';
import {makeProjector} from './electric-projector-base.js?v=140';
import {buildRoom} from './electric-projector-room.js?v=140';
import {makeFlux} from './electric-projector-flux.js?v=140';
import {projectionBounds} from './electric-projector-field.js?v=140';
import {marker, optics} from './electric-projector-markers.js?v=140';
import {makeVectors} from './electric-projector-vectors.js?v=140';

const V=T.Vector3, up=new V(0,1,0), clamp=T.MathUtils.clamp;
const world=p=>new V(p.xM*100,p.zM*100,-p.yM*100);
const fromWorld=p=>({
  xM:clamp(Math.round(p.x*10),-340,340)/1000,
  yM:clamp(Math.round(-p.z*10),-180,180)/1000,
  zM:clamp(Math.round(p.y*10),10,300)/1000
});
const xyz=p=>({xM:p.xM,yM:p.yM,zM:p.zM});
const distance=(a,b)=>Math.hypot(a.xM-b.xM,a.yM-b.yM,a.zM-b.zM);

export async function mountProjector(canvas, ctx) {
  const {getState,dispatch,api}=ctx, {options}=api;
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if(!context){
    const {mountPlan}=await import('./electric-projector-plan.js?v=140');
    return mountPlan(canvas,ctx);
  }
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  renderer.autoClear=false;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.36,980);
  const room=buildRoom(renderer,scene), base=makeProjector(T,scene);
  base.scale.set(2,1.7,2);
  const light=optics(scene),flux=makeFlux(scene),vectors=makeVectors(T,scene,canvas);
  const holders=Array.from({length:12},()=>marker(scene));
  const orbit=new OrbitControls(camera,canvas);
  orbit.enableDamping=true;
  orbit.dampingFactor=.16;
  orbit.enablePan=false;
  orbit.minPolarAngle=.002;
  orbit.maxPolarAngle=Math.PI*.5-.025;
  orbit.rotateSpeed=.67;
  orbit.zoomSpeed=.85;
  orbit.touches.TWO=T.TOUCH.DOLLY_PAN;
  const life=new AbortController();
  const on=(target,name,fn,capture=false)=>target.addEventListener(name,fn,{capture,signal:life.signal});
  let state=getState(), sources=[], bounds=projectionBounds([]), drag=null, spinning=false;
  let dirty=true, reframe=true, sourcesKey='', quality='', lineWidth=1, frame=0;
  let width=0,height=0,shown=true,elapsed=0,lastTime=0,tracking=true;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pending=()=>{if(!life.signal.aborted&&!frame&&shown&&!document.hidden)frame=requestAnimationFrame(render)};
  function paint(next){
    state=next;dirty=true;pending();
  }
  function spin(on){
    spinning=on;api.spinChanged(on);
    if(on)tracking=true;
    pending();
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const max=renderer.capabilities.maxTextureSize;
    quality=options.quality;
    const requested={hd:1280,fhd:1920,'4k':3840}[quality];
    const scale=Math.min(requested?requested/width:Math.max(1.38,devicePixelRatio),
      Math.sqrt((requested===3840?8294400:requested?4150000:3500000)/(width*height)),
      Math.min(max,4096)/Math.max(width,height));
    // Fractional CSS widths often round a 16:9 stage to 2159 or 2161 rows.
    const standard=requested&&Math.abs(width/height-16/9)<.01&&max>=requested;
    renderer.setSize(standard?requested:Math.round(width*scale),
      standard?requested*9/16:Math.round(height*scale),false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    lineWidth=clamp(970/Math.min(width,height*1.7),1,2.22);
    sourcesKey='';dirty=true;reframe=true;pending();
  }
  // Fit both the glass and the field above it. Moving a source up expands
  // the integration domain independently of the 30 cm input limit.
  const cameraDir=new V(),right=new V(),vertical=new V(),tmp=new V();
  function fit(){
    cameraDir.copy(camera.position).sub(orbit.target).normalize();
    right.crossVectors(up,cameraDir).normalize();
    vertical.crossVectors(cameraDir,right);
    const slope=Math.tan(camera.fov*Math.PI/360);
    const horizontal=slope*camera.aspect*.943;
    const corners=[];
    for(const [w,d,h] of [[38,22,-4.25],[38,22,0],[bounds.xmax,bounds.zmax,bounds.ymax]]){
      for(const x of [-w,w])for(const z of [-d,d]){
        tmp.set(x,h,z);
        corners.push([tmp.dot(cameraDir),Math.abs(tmp.dot(right)),tmp.dot(vertical)]);
      }
    }
    let low=-3,high=bounds.ymax,dist=0,cy=0;
    for(let i=0;i<12;i++){
      cy=(low+high)/2;
      let above=0,below=0;
      for(const [depth,x,y] of corners){
        const d=depth-cameraDir.y*cy, v=y-vertical.y*cy;
        above=Math.max(above,d+v/(slope*.91));
        below=Math.max(below,d-v/(slope*.92));
      }
      if(above>below)low=cy;else high=cy;
      dist=Math.max(above,below);
    }
    for(const [depth,x] of corners)dist=Math.max(dist,depth-cameraDir.y*cy+x/horizontal);
    orbit.minDistance=38;
    orbit.maxDistance=Math.max(225,dist*1.65);
    orbit.target.set(0,cy,0);
    camera.position.copy(cameraDir).multiplyScalar(dist).add(orbit.target);
    camera.lookAt(orbit.target);
    camera.updateMatrixWorld();
  }
  function home(){
    spin(false);
    orbit.enableDamping=false;orbit.update();orbit.enableDamping=true;
    orbit.target.set(0,0,0);
    camera.position.setFromSphericalCoords(112,Math.PI/2-.283,.128);
    tracking=true;reframe=true;pending();
  }
  function sync(){
    const keys=sourceKeys(state);
    sources=keys.map(piece=>({...world(state[piece]),piece,q:charge(state,piece)}));
    const signature=sources.map(p=>[p.piece,p.q,p.x,p.y,p.z].join(',')).join('/');
    const next=projectionBounds(sources);
    if(bounds.ymax!==next.ymax||bounds.xmax!==next.xmax||bounds.zmax!==next.zmax){
      reframe=true;
      if(!drag&&next.ymax>bounds.ymax)tracking=true;
    }
    bounds=next;
    base.setGrid(options.grid);
    const key=signature+'|'+options.lines;
    if(key!==sourcesKey){
      const stats=options.lines?flux.draw(sources,lineWidth):{count:0,top:0};
      flux.show(options.lines);
      canvas.dataset.lineCount=String(stats.count);
      canvas.dataset.lineTop=stats.top.toFixed(2);
      sourcesKey=key;
    }
    holders.forEach((h,i)=>{
      const c=sources[i];
      let radius=1.88;
      if(c)for(const b of sources)if(b!==c)radius=Math.min(radius,.465*Math.hypot(c.x-b.x,c.y-b.y,c.z-b.z));
      h.update(c,c?.piece===api.selected,radius);
    });
    vectors.update(state,options,api.selected);
    dirty=false;
  }
  const screenPositions=new Map();
  function targets(){
    screenPositions.clear();
    const keys=sourceKeys(state);
    if(options.point&&state.probe)keys.push('probe');
    for(const key of keys){
      tmp.copy(world(state[key])).project(camera);
      if(tmp.z>=-1&&tmp.z<=1)screenPositions.set(key,[(tmp.x+1)*width/2,(1-tmp.y)*height/2]);
    }
    canvas.dataset.targets=JSON.stringify(Object.fromEntries(screenPositions));
  }
  let cameraDirty=true;
  orbit.addEventListener('change',()=>{cameraDirty=true;pending()});
  orbit.addEventListener('start',()=>{spin(false)});
  function render(time){
    frame=0;
    if(!shown||!canvas.clientWidth||document.hidden)return;
    const dt=lastTime?Math.min(.06,(time-lastTime)/1000):0;
    lastTime=time;
    if(quality!==options.quality)resize();
    const changed=dirty;
    if(dirty)sync();
    if(spinning){
      tmp.subVectors(camera.position,orbit.target).applyAxisAngle(up,dt*.26);
      camera.position.copy(orbit.target).add(tmp);
    }
    const zoomBefore=orbit.getDistance();
    orbit.update();
    if(Math.abs(orbit.getDistance()-zoomBefore)>.005)tracking=false;
    if(!drag&&tracking&&(reframe||cameraDirty||spinning)){
      fit();cameraDirty=true;reframe=false;
    }
    if(!motion.matches)elapsed+=dt;
    flux.time.value=elapsed;
    light(camera,elapsed,canvas.height/22);
    for(const h of holders)h.orient(camera);
    vectors.orient(camera);
    if(changed||cameraDirty)targets();
    cameraDirty=false;
    room(camera,orbit.target);
    renderer.render(scene,camera);
    if(spinning||!motion.matches)pending();
  }
  const ray=new T.Raycaster(),ndc=new T.Vector2();
  function pointer(x,y){
    const r=canvas.getBoundingClientRect();
    ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
    ray.setFromCamera(ndc,camera);
  }
  function projectPoint(x,y,zM=.15){
    pointer(x,y);
    if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)return null;
    const plane=new T.Plane(up,-100*zM);
    const hit=ray.ray.intersectPlane(plane,new V());
    if(!hit||Math.abs(hit.x)>36||Math.abs(hit.z)>20)return null;
    return fromWorld(hit);
  }
  function pick(e){
    const r=canvas.getBoundingClientRect();
    const x=e.clientX-r.left,y=e.clientY-r.top;
    let chosen=null,nearest=Infinity;
    for(const [piece,[cx,cy]] of screenPositions){
      if(!state[piece])continue;
      const radius=height/(camera.position.distanceTo(world(state[piece]))*2*Math.tan(camera.fov*Math.PI/360));
      const d=Math.hypot(x-cx,y-cy);
      if(d>Math.max(e.pointerType==='touch'?23:13,radius*(piece==='probe'?1.65:2.17)))continue;
      if(d<nearest||d===nearest&&piece===api.selected){chosen=piece;nearest=d}
    }
    return chosen;
  }
  let tap=null;
  on(canvas,'wheel',()=>{tracking=false},true);
  on(canvas,'pointerdown',e=>{
    if(drag){e.stopImmediatePropagation();return}
    if(!e.isPrimary){tracking=false;tap=null;return}
    if(e.button!==0)return;
    spin(false);
    const piece=pick(e);
    if(!piece){tap={id:e.pointerId,x:e.clientX,y:e.clientY};return}
    e.preventDefault();e.stopImmediatePropagation();
    canvas.focus({preventScroll:true});
    if(api.selected!==piece)api.select(piece);
    const source=getState();
    if(!source[piece])return;
    const pivot=world(source[piece]),normal=camera.getWorldDirection(new V());
    pointer(e.clientX,e.clientY);
    // A nearly edge-on horizontal plane is numerically unstable. In this
    // view switch to a vertical plane through the object, preserving depth.
    if(Math.abs(ray.ray.direction.y)<.085&&Math.abs(normal.y)<.92){
      normal.y=0;normal.normalize();
    }else normal.copy(up);
    const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,pivot);
    const hit=ray.ray.intersectPlane(plane,new V());
    if(!hit)return;
    canvas.setPointerCapture(e.pointerId);
    drag={piece,source,plane,pivot,offset:pivot.clone().sub(hit),id:e.pointerId,sy:e.clientY,
      lift:e.shiftKey,point:null};
    orbit.enabled=false;tap=null;
    canvas.style.cursor='grabbing';
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){
      if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>4)tap=null;
      if(!e.buttons&&e.pointerType!=='touch')canvas.style.cursor=pick(e)?'pointer':'grab';
      return;
    }
    if(drag.id!==e.pointerId)return;
    pointer(e.clientX,e.clientY);
    const hit=ray.ray.intersectPlane(drag.plane,new V());
    if(!hit)return;
    hit.add(drag.offset);
    if(drag.lift){
      hit.copy(drag.pivot);
      hit.y+=(drag.sy-e.clientY)*orbit.getDistance()*.6/height;
    }
    const point=fromWorld(hit),{piece,source}=drag;
    if(piece!=='probe'&&sourceKeys(source).some(k=>k!==piece&&distance(point,source[k])<.02-1e-12)){
      api.crowded();return;
    }
    drag.point=point;
    const next={...source,[piece]:{...source[piece],...point},read:false};
    paint(next);api.preview(next);
  },true);
  function end(e){
    if(!drag||drag.id!==e.pointerId){
      if(tap?.id===e.pointerId&&e.type==='pointerup'&&options.point&&getState().probe){
        const point=projectPoint(tap.x,tap.y,getState().probe.zM);
        if(point){api.select('probe');dispatch({type:'place-piece',piece:'probe',point})}
      }
      tap=null;return;
    }
    const {source,piece,point}=drag;
    drag=null;orbit.enabled=true;
    canvas.style.cursor='grab';
    if(e.type==='pointerup'&&point&&getState()===source&&distance(point,source[piece])>1e-8)
      dispatch({type:'place-piece',piece,point:xyz(point)});
    api.paint(getState());
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,end,true);
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visible=new IntersectionObserver(entries=>{
    shown=entries[0].isIntersecting;
    if(shown){lastTime=0;pending()}
  });
  visible.observe(canvas);
  on(document,'visibilitychange',()=>{lastTime=0;pending()});
  on(motion,'change',pending);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0});
  on(canvas,'webglcontextrestored',()=>{resize();home()});
  resize();home();
  function destroy(){
    life.abort();cancelAnimationFrame(frame);
    visible.disconnect();resizeObserver.disconnect();orbit.dispose();
    const resources=new Set();
    for(const root of [scene,room.roomScene])root.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.isInstancedMesh)resources.add(o);
      for(const m of [].concat(o.material||[])){
        resources.add(m);
        for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
      }
    });
    for(const r of resources)r.dispose();
    room.dispose();renderer.dispose();
  }
  return {paint,spin,home,destroy,projectPoint,spatial:true};
}
