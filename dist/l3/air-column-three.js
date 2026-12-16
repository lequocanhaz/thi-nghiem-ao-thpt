import {createFlights,hitsPart,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts} from './air-column-model.js?v=156';
import {labKit} from './heat-kit.js?v=151';
import {makeBench,mm,zero} from './air-column-hardware.js?v=156';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  // Reject occluded fragments early at 3840 × 2160. Keep the full metal
  // shaders on the instruments and use diffuse paint on the worktop.
  renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.997;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  const reflections=pm.fromScene(env,.013);
  scene.environment=reflections.texture;pm.dispose();env.dispose();
  scene.environmentIntensity=.66;
  scene.background=new T.Color(0xe0edfa);
  scene.fog=new T.FogExp2(0xe4eff9,.010);
  const camera=new T.PerspectiveCamera(24,16/9,.06,150);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{enablePan:true,minDistance:3,maxDistance:42,minPolarAngle:.16,maxPolarAngle:1.62,zoomSpeed:.6,rotateSpeed:.70});
  const room=mountClassroom(T,scene,new T.Group(),false,en,
    {scale:1,theme:'mechanics',table:{x:0,z:0,width:20,depth:11.6,pad:false},frontBench:false,sideX:11.8});
  const sun=new T.DirectionalLight(0xfff4df,2.56);sun.position.set(-8,14,6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-9,near:.1,far:38});
  sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00012;
  const rim=new T.DirectionalLight(0xe2eeff,1.24);rim.position.set(2,8,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xecf6ff,0xf3ddc0,.62));

  const k=labKit(renderer,en);
  // Saturated enamel in daylight. These materials belong to this bench.
  k.blue.color.setHex(0x0071e9);
  k.navy.color.setHex(0x003d91);
  k.blue.metalness=.34;k.orange.color.setHex(0xff5802);
  k.red.color.setHex(0xf32911);
  k.blue.emissive.setHex(0x003084);
  k.navy.emissive.setHex(0x001a54);
  const {hardware,anchors,loose,change,target}=makeBench(k.group(scene),k,en);
  const pending=createFlights(),seat=new V(),points={},v=new V(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state,drag,drop,manual=false,dirty=true,aspect=0,frame=0;
  function project(xyz,part){
    v.set(...xyz);
    if(part)v.add(part.position);
    v.project(camera);
    return [(v.x+1)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2];
  }
  function mark(){
    for(const [key,xyz] of Object.entries(anchors))points[key]=project(xyz,hardware[key]);
    const next=parts[state.step];
    drop=next?project(anchors[next]):null;
    canvas.dataset.points=JSON.stringify(points);
    canvas.dataset.drop=JSON.stringify(drop);
    if(!drag){
      target.visible=Boolean(next);
      if(target.visible){target.position.set(...anchors[next]);target.material.color.setHex(0xffb913)}
    }
    handlers.mark(points);
    dirty=false;
  }
  let flight=null,close=false;
  const look=new V(),eye=new V();
  function pointCamera(animate){
    if(!animate||reduced.matches){
      flight=null;orbit.target.copy(look);camera.position.copy(eye);orbit.update();
    }else{
      flight={from:camera.position.clone(),at:orbit.target.clone(),t:performance.now()};
    }
    dirty=true;request();
  }
  function request(){if(!frame)frame=requestAnimationFrame(draw)}
  let shadowAt=-Infinity;
  function draw(){
    frame=0;
    if(!state||lost||!visible||document.hidden||!canvas.clientWidth)return;
    if(flight){
      const u=Math.min(1,(performance.now()-flight.t)/530),f=u*u*(3-2*u);
      camera.position.lerpVectors(flight.from,eye,f);
      orbit.target.lerpVectors(flight.at,look,f);
      if(u===1)flight=null;
      orbit.update();dirty=true;
    }
    camera.updateMatrixWorld();room.beforeRender(camera);
    const now=performance.now();
    if(pending.tick(now)){
      if(!pending.active||now-shadowAt>=33){
        shadowAt=now;renderer.shadowMap.needsUpdate=true;
      }
      dirty=true;
    }
    if(pending.active||flight)request();
    if(dirty)mark();
    if(target.visible)target.quaternion.copy(camera.quaternion);
    renderer.render(scene,camera);
  }
  function fit(step,animate=false){
    close=false;handlers.ruler(false);
    const setup=step<parts.length;
    const f=Math.max(1,1.57/camera.aspect);
    look.set(0,setup?4.15:4.09,setup?.88:.48);
    eye.set(...(setup?[1.76,4.23,24.62]:[1.34,2.19,22.95])).multiplyScalar(f).add(look);
    orbit.maxDistance=Math.max(42,f*31);
    manual=false;pointCamera(animate);
  }
  function reset(){fit(state?.step??0)}
  function rulerView(animate=true){
    if(!state||state.step<parts.length)return;
    if(close&&animate){fit(state.step,true);return}
    close=true;handlers.ruler(true);manual=false;
    look.set(-.32,zero+mm*state.length,.12);
    eye.set(.18,.088,5.65).multiplyScalar(Math.max(1,1.24/camera.aspect)).add(look);
    pointCamera(animate);
  }
  function paint(s){
    if(state?.step!==s.step){
      if(drag)finish(null,true);
      for(const [i,key] of parts.entries()){
        const p=hardware[key];
        if(i>=s.step){
          pending.cancel(p);
          p.position.set(...loose[key]);
        }else if(i===state?.step&&!reduced.matches){
          const distance=p.position.length();
          pending.move(p,{to:seat,lift:Math.min(.91,distance*.24),
            duration:Math.min(560,240+distance*89)});
        }else if(!pending.has(p))p.position.set(0,0,0);
      }
      if((close&&s.step<parts.length)||!manual&&(!state||(s.step===parts.length)!==(state.step===parts.length)))fit(s.step,Boolean(state&&s.step===parts.length));
    }
    if(s.step!==state?.step||s.length!==state?.length){
      renderer.shadowMap.needsUpdate=true;dirty=true;
    }
    state=s;change(s);
    if(close&&!manual&&!drag&&Math.abs(look.y-zero-mm*s.length)>.001){
      const dy=zero+mm*s.length-look.y;
      look.y+=dy;eye.y+=dy;
      if(!flight){orbit.target.copy(look);camera.position.copy(eye);orbit.update()}
    }
    request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=w/h,quality=handlers.quality();
    camera.aspect=ratio;camera.updateProjectionMatrix();
    const px=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2304,Math.max(820,Math.round(w*Math.max(1.3,devicePixelRatio))));
    const width=Math.min(px,renderer.capabilities.maxTextureSize);
    renderer.setSize(width,Math.min(4096,Math.round(width/(Math.abs(ratio-16/9)<.005?16/9:ratio))),false);
    if(!manual&&Math.abs(ratio-aspect)>.04)close?rulerView(false):reset();
    aspect=ratio;dirty=true;request();
  }
  orbit.addEventListener('start',()=>{manual=true;flight=null});
  orbit.addEventListener('change',()=>{dirty=true;request()});

  const local=e=>{
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  };
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const radius=()=>Math.max(22,canvas.clientWidth*.033);
  const ray=new T.Raycaster();
  // On a phone both terminals may lie within the same touch radius.
  // Snap to the nearer socket and reject a wire of the other colour.
  function socketHit(key,pt){
    const other=key==='red'?'black':'red';
    const gap=name=>Math.min(distance(pt,points[name+'In']),distance(pt,points[name+'Out']));
    const d=gap(key);
    return d<radius()*1.18&&d<=gap(other)+1;
  }
  function hit(pt,precise=false){
    if(!points.tube||!state)return;
    const next=parts[state.step];
    if(next){
      if(points[next+'Out']&&socketHit(next,pt))return next;
      if(distance(pt,points[next])<radius()*1.22)return next;
      if(precise){
        ray.setFromCamera(new T.Vector2(2*pt[0]/canvas.clientWidth-1,1-2*pt[1]/canvas.clientHeight),camera);
        if(hitsPart(ray,hardware[next]))return next;
      }
      return;
    }
    const keys=['piston','grip','frequency','power'];
    let best=radius(),key;
    for(const type of keys){
      const d=distance(pt,points[type]);
      if(d<best){key=type;best=d}
    }
    return key;
  }
  function move(pt){
    const {key,start,origin,from,initial}=drag;
    const dx=pt[0]-start[0],dy=pt[1]-start[1];
    if(!drag.moved&&Math.hypot(dx,dy)<(drag.install?drag.slop:5))return;
    drag.moved=true;
    if(key==='power')return;
    if(!drag.install){
      const delta=(Math.abs(dx)>Math.abs(dy)?dx:-dy)/Math.max(135,canvas.clientWidth*.30);
      const value=key==='frequency'?T.MathUtils.clamp(Math.round(initial+800*delta),400,1200):
        T.MathUtils.clamp(Math.round(initial+(dx*drag.ux+dy*drag.uy)),0,660);
      if(value!==drag.value){drag.value=value;handlers.preview(drag.field,value)}
      return;
    }
    const part=hardware[key],anchor=anchors[key],dest=[origin[0]+dx,origin[1]+dy];
    const depth=v.set(...anchor).add(from).project(camera).z;
    v.set(2*dest[0]/canvas.clientWidth-1,1-2*dest[1]/canvas.clientHeight,depth).unproject(camera);
    part.position.set(v.x-anchor[0],Math.max(Math.min(0,from.y),v.y-anchor[1]),v.z-anchor[2]);
    target.visible=true;target.position.set(...anchor);
    const socket=points[key+'Out'];
    drag.aligned=socket?socketHit(key,pt):Math.min(distance(pt,drop),distance(dest,drop))<radius()*1.31;
    target.material.color.setHex(drag.aligned?0x13ca79:0xffb913);
    renderer.shadowMap.needsUpdate=true;request();
  }
  function finish(e,cancel=false){
    if(!drag||(e&&drag.id!==e.pointerId))return;
    e?.stopImmediatePropagation();
    if(!cancel&&e)move(local(e));
    const {id,key,install,from,moved,aligned,value}=drag;
    drag=null;target.visible=false;canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    if(install){
      if(cancel||moved&&!aligned){
        hardware[key].position.copy(from);
        dirty=renderer.shadowMap.needsUpdate=true;
        if(!cancel)handlers.wrong(key);
      }else handlers.part(key);
    }else if(cancel)handlers.preview(null);
    else if(key==='power'){if(!moved)handlers.toggle()}
    else if(value!=null)handlers.change(key==='frequency'?key:'length',value);
    else if(key==='piston')rulerView();
    request();
  }
  on(canvas,'pointerdown',e=>{
    if(drag||!e.isPrimary){if(drag)e.stopImmediatePropagation();return}
    if(e.button!==0||!state)return;
    if(dirty){camera.updateMatrixWorld();mark()}
    const start=local(e),key=hit(start,true);
    if(!key)return;
    e.preventDefault();e.stopImmediatePropagation();
    canvas.setPointerCapture(e.pointerId);
    handlers.stop();
    const field=key==='frequency'?key:'length';
    const [x,y,z]=anchors[key],a=project([x,y,z]),b=project([x,y+mm*10,z]);
    const px=b[0]-a[0],py=b[1]-a[1],ratio=(key==='grip'?-10:10)/Math.max(.04,px*px+py*py);
    drag={id:e.pointerId,slop:tapSlop(e),key,start,origin:points[key],from:hardware[key]?.position.clone(),
      install:state.step<parts.length,initial:state[field],field,ux:px*ratio,uy:py*ratio};
    canvas.style.cursor='grabbing';
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){canvas.style.cursor=hit(local(e),e.pointerType==='mouse')?'pointer':'grab';return}
    if(e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();move(local(e));
  },true);
  on(canvas,'pointerup',e=>finish(e),true);
  for(const name of ['pointercancel','lostpointercapture'])on(canvas,name,e=>finish(e,true),true);
  on(window,'blur',()=>finish(null,true));
  on(document,'visibilitychange',request);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true});
  on(canvas,'webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;resize()});
  const observer=new ResizeObserver(resize);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()});
  observer.observe(canvas);visibility.observe(canvas);resize();
  function destroy(){
    pending.clear();
    lifetime.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame);
    orbit.dispose();room.dispose();sun.shadow.dispose();reflections.dispose();
    const resources=new Set([k.dark]);
    scene.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.isInstancedMesh)resources.add(o);
      for(const material of [].concat(o.material||[])){
        resources.add(material);
        for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
      }
    });
    for(const item of resources)item.dispose();
    renderer.dispose();
  }
  return {spatial:true,reset,resize,destroy,paint,rulerView};
}
