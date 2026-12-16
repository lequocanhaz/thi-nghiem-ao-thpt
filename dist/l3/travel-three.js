import {createFlights,hitsPart,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts} from './travel-model.js?v=153';
import {labKit} from './heat-kit.js?v=151';
import {makeBench} from './travel-hardware.js?v=153';
import {xAt} from './travel-display.js?v=153';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  // Reject occluded fragments early at 3840 × 2160. Keep the full metal
  // shaders on the instruments and use diffuse paint on the worktop.
  renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.09;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  const reflections=pm.fromScene(env,.013);
  scene.environment=reflections.texture;pm.dispose();env.dispose();
  scene.environmentIntensity=.66;
  scene.background=new T.Color(0xe0edfa);
  scene.fog=new T.FogExp2(0xe4eff9,.013);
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
  k.blue.color.setHex(0x008afb);
  k.navy.color.setHex(0x0055b0);
  k.blue.metalness=.22;
  k.red.color.setHex(0xf32911);
  k.blue.emissive.setHex(0x003084);
  k.navy.emissive.setHex(0x001a54);
  const {hardware,anchors,loose,change,target}=makeBench(k.group(scene),k,en);
  const pending=createFlights(),seat=new V(),points={},v=new V(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state,drag,drop,manual=false,dirty=true,aspect=0,frame=0;
  function project(xyz,part){
    v.set(...xyz);
    if(part)part.localToWorld(v);
    v.project(camera);
    return [(v.x+1)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2];
  }
  function mark(){
    for(const [key,xyz] of Object.entries(anchors))points[key]=project(xyz,hardware[key]||hardware.rail);
    const next=parts[state.step];
    drop=next?project(anchors[next]):null;
    canvas.dataset.points=JSON.stringify(points);
    canvas.dataset.drop=JSON.stringify(drop);
    if(!drag){
      target.visible=Boolean(next)&&next!=='rail';
      if(target.visible){target.position.set(...anchors[next]);target.material.color.setHex(0xffb913)}
    }
    handlers.mark(points);
    dirty=false;
  }
  function request(){if(!frame)frame=requestAnimationFrame(draw)}
  let shadowAt=-Infinity;
  function draw(){
    frame=0;
    if(!state||lost||!visible||document.hidden||!canvas.clientWidth)return;
    camera.updateMatrixWorld();room.beforeRender(camera);
    const now=performance.now();
    if(pending.tick(now)){
      if(!pending.active||now-shadowAt>=33){
        shadowAt=now;renderer.shadowMap.needsUpdate=true;
      }
      dirty=true;
    }
    if(pending.active)request();
    if(dirty){camera.updateMatrixWorld();mark()}
    if(target.visible)target.quaternion.copy(camera.quaternion);
    renderer.render(scene,camera);
  }
  function fit(step,animate=false){
    const setup=step<parts.length;
    const f=Math.max(1,(16/9)/camera.aspect);
    const aim=new V(0,setup?2.65:3.085,setup?1.39:0);
    const eye=new V(...(setup?[1.297,8.54,23.86]:[1.02,3.65,21.05])).multiplyScalar(f).add(aim);
    pending.cancel(camera);
    if(animate&&!manual){
      const from=orbit.target.clone();
      pending.move(camera,{to:eye,lift:0,duration:540,onUpdate:u=>{
        orbit.target.lerpVectors(from,aim,u);orbit.update()
      }});
    }else{orbit.target.copy(aim);camera.position.copy(eye)}
    orbit.maxDistance=Math.max(42,f*31);
    orbit.update();manual=false;dirty=true;request();
  }
  function reset(){fit(state?.step??0)}
  function paint(s,seconds){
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
      if(!manual&&(!state||(s.step===parts.length)!==(state.step===parts.length)))fit(s.step,Boolean(state&&s.step===parts.length));
    }
    if(s.step<4)hardware.medium.position.y=s.mode==='string'?-2.508:-2.28;
    if(s.step!==state?.step||s.a!==state?.a||s.b!==state?.b||s.mode!==state?.mode){
      renderer.shadowMap.needsUpdate=true;dirty=true;
    }
    state=s;change(s,seconds,handlers.paused());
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
    if(!manual&&Math.abs(ratio-aspect)>.04)reset();
    aspect=ratio;dirty=true;request();
  }
  orbit.addEventListener('start',()=>{pending.cancel(camera);manual=true});
  orbit.addEventListener('change',()=>{dirty=true;request()});

  const local=e=>{
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  };
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const radius=()=>Math.max(22,canvas.clientWidth*.033);
  const ray=new T.Raycaster();
  function hit(pt,precise=false){
    if(!points.rail||!state)return;
    const next=parts[state.step];
    if(next){
      if(distance(pt,points[next])<radius()*1.22)return next;
      if(precise){
        ray.setFromCamera(new T.Vector2(2*pt[0]/canvas.clientWidth-1,1-2*pt[1]/canvas.clientHeight),camera);
        if(hitsPart(ray,hardware[next]))return next;
      }
      return;
    }
    const keys=state.phase==='running'?['play']:['play','a','b','frequency'];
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
    if(key==='play')return;
    if(!drag.install){
      let value;
      if(key==='frequency'){
        const delta=Math.abs(dx)>Math.abs(dy)?dx:-dy;
        value=T.MathUtils.clamp(Math.round(initial*10+25*delta/Math.max(140,canvas.clientWidth*.29))/10,1.5,4);
      }else{
        // Resolve motion against the rail as projected by the current
        // orbit, including a view from behind and perspective foreshortening.
        const [,y,z]=anchors[key];
        const point=cm=>project([xAt(cm),y,z]);
        const l=point(0),r=point(300),vx=r[0]-l[0],vy=r[1]-l[1];
        const goal=(origin[0]+dx-l[0])*vx+(origin[1]+dy-l[1])*vy;
        let low=key==='a'?10:state.a+20,high=key==='a'?state.b-20:290;
        if(vx*vx+vy*vy<100)return;
        while(low<high){
          const mid=(low+high)>>1,p=point(mid+.5);
          if((p[0]-l[0])*vx+(p[1]-l[1])*vy<goal)low=mid+1;else high=mid;
        }
        value=low;
      }
      if(value!==drag.value){drag.value=value;handlers.preview(key,value)}
      return;
    }
    const part=hardware[key],anchor=anchors[key],dest=[origin[0]+dx,origin[1]+dy];
    const depth=v.set(...anchor).add(from).project(camera).z;
    v.set(2*dest[0]/canvas.clientWidth-1,1-2*dest[1]/canvas.clientHeight,depth).unproject(camera);
    part.position.set(v.x-anchor[0],Math.max(from.y,v.y-anchor[1]),v.z-anchor[2]);
    target.visible=true;target.position.set(...anchor);
    drag.aligned=Math.min(distance(pt,drop),distance(dest,drop))<radius()*1.31;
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
        if(!cancel)handlers.wrong();
      }else handlers.part(key);
    }else if(cancel)handlers.preview(null);
    else if(key==='play'){if(!moved)handlers.toggle()}
    else if(value!=null)handlers.change(key,value);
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
    drag={id:e.pointerId,slop:tapSlop(e),key,start,origin:points[key],from:hardware[key]?.position.clone(),
      install:state.step<parts.length,initial:state[key]};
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
  return {spatial:true,reset,resize,destroy,paint};
}
