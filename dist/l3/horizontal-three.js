import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';

import {buildPlan} from './horizontal-plan.js?v=144';

// One scene unit represents 10 cm. Height is the clearance below each ball.
export function build(ctx){
  const {canvas,en,options,adjust,getState,cancel}=ctx;
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
  if(!gl)return buildPlan(ctx);
  const scene=new T.Scene(),pi=Math.PI,V=T.Vector3;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.966;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment();
  const reflection=gen.fromScene(env,.018);scene.environment=reflection.texture;env.dispose();gen.dispose();
  scene.environmentIntensity=.74;
  scene.background=new T.Color(0xf4f9ff);
  scene.fog=new T.FogExp2(0xeaf5ff,.0045);
  const camera=new T.PerspectiveCamera(20,16/9,.1,150);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false; controls.minDistance=14;controls.maxDistance=46;
  controls.minPolarAngle=.32;controls.maxPolarAngle=Math.PI*.5-.025;
  controls.minAzimuthAngle=-1.31;controls.maxAzimuthAngle=1.31;
  controls.zoomSpeed=.6;controls.rotateSpeed=.48;
  const mid=5.3;
  function reset(){
    controls.target.set(mid,4.77,0);
    camera.position.set(mid,11.68,39.6);
    controls.update(); redraw();
  }
  const desk=mountClassroom(T,scene,new T.Group().translateY(-1.54),false,en,
   {x:mid,scale:1.23,theme:'mechanics',table:{width:24,depth:8.1,pad:false},frontBench:false,sign:false,teacherBoard:false,sideX:10.95});
  desk.room.getObjectByName('Flowers and books').position.x=-12.45;
  const sun=new T.DirectionalLight(0xfff2db,1.97);
  sun.position.set(-5,18,6);sun.target.position.set(5.3,2,0);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:.5,far:45});
  sun.shadow.normalBias=.008;sun.shadow.bias=-.00016;sun.shadow.radius=4;
  const edge=new T.DirectionalLight(0xcfe7ff,1.22);edge.position.set(8,7,-8);
  scene.add(sun,sun.target,edge,new T.HemisphereLight(0xf4fcff,0xf6dbbb,.89));
  const mat=(color,metalness=.14,roughness=.3,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const basic=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  const navy=mat(0x062659,.37), royal=mat(0x0744b9,.43,.23), blue=mat(0x116fe7,.33,.26),
  ink=mat(0x14263a,.42),rubber=mat(0x17212c,.07,.78),metal=mat(0xc6d4e1,.84,.23),chrome=mat(0xe1edfb,.94,.14),
  ivory=mat(0xf9fbff,.1,.38),gold=mat(0xffab09,.34,.23),amber=mat(0xff6710,.22,.25),
  cyan=basic(0x23eaff),mint=basic(0x1deea9),ice=basic(0xffffff);
  function group(parent=scene){const p=new T.Group();parent.add(p);return p}
  function mesh(p,geo,m,x,y,z,shadow=true){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);
   o.receiveShadow=o.castShadow=shadow;return o;
  }
  const geos=new Map();
  function bevel(w,h,d,r){
   const key=[w,h,d,r].join(',');
   if(geos.has(key))return geos.get(key);
   const g=new T.BoxGeometry(w,h,d,r?7:1,r?7:1,r?7:1);
   if(r){
    const pos=g.attributes.position, norm=g.attributes.normal;
    const a=new V(),b=new V(),n=new V(), lim=new V(w/2-r,h/2-r,d/2-r),lo=lim.clone().negate();
    for(let i=0;i<pos.count;i++){
      a.fromBufferAttribute(pos,i);
      for(const k of ['x','y','z']){
        const t=a[k]/(lim[k]+r);
        a[k]=Math.sign(t)*(lim[k]+(Math.abs(t)*7-1)*r/6);
      }
      b.copy(a).clamp(lo,lim);n.copy(a).sub(b).normalize();a.copy(b).addScaledVector(n,r);
      pos.setXYZ(i,a.x,a.y,a.z);norm.setXYZ(i,n.x,n.y,n.z);
    }
   }
   geos.set(key,g);return g;
  }
  function box(p,m,x,y,z,w,h,d,r=.035,sh=true){return mesh(p,bevel(w,h,d,Math.min(r,w*.48,h*.48,d*.48)),m,x,y,z,sh)}
  const cylinder=new T.CylinderGeometry(1,1,1,48);
  function cyl(p,m,x,y,z,r,h,axis='y',shadow=true){
   const o=mesh(p,cylinder,m,x,y,z,shadow);o.scale.set(r,h,r);
   if(axis==='x')o.rotation.z=pi/2;if(axis==='z')o.rotation.x=pi/2;return o;
  }
  function torus(p,m,x,y,z,r,t,flat=true){
   const o=mesh(p,new T.TorusGeometry(r,t,12,96),m,x,y,z);if(flat)o.rotation.x=pi/2;return o;
  }
  function print(p,x,y,z,w,h,W,H,paint,flat=false,unlit=false){
   const c=document.createElement('canvas');c.width=W;c.height=H;
   const ctx=c.getContext('2d');paint(ctx,W,H);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());
   const m=unlit?basic(0xffffff):mat(0xffffff,.02,.6);m.map=tex;
   const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,false);
   if(flat)o.rotation.x=-pi/2;o.receiveShadow=!unlit;
   return {ctx,tex,o}
  }
  function screw(p,x,y,z,flat=false,r=.092){
   const a=flat?'y':'z';
   cyl(p,ink,x,y,z,r*1.1,.023,a,false);
   const ht=flat?.025:0,f=flat?0:.025;
   cyl(p,chrome,x,y+ht,z+f,r,.045,a,false);
   const o=mesh(p,new T.CylinderGeometry(r*.48,r*.48,.013,6),ink,x,y+ht*2,z+f*2,false);
   if(!flat)o.rotation.x=pi/2;
  }
  function shadow(x,y,z,w,d,alpha){
   const c=document.createElement('canvas');c.width=c.height=160;
   const g=c.getContext('2d'),r=g.createRadialGradient(80,80,0,80,80,80);
   r.addColorStop(0,'rgba(12,29,58,1)');r.addColorStop(1,'rgba(12,29,58,0)');g.fillStyle=r;g.fillRect(0,0,160,160);
   const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:alpha});
   const o=mesh(scene,new T.PlaneGeometry(w,d),m,x,y,z,false);o.rotation.x=-pi/2;return o;
  }
  // Wide classroom board, with an empty central field so the trajectory reads clearly.
  // Leave the upper left of the board clear even at the highest setting.
  box(scene,metal,mid+3.95,9.97,-33.65,8.34,1.59,.16,.06,false);
  print(scene,mid+3.95,9.97,-33.554,8.22,1.48,1152,208,(g,w,h)=>{
    g.fillStyle='#f4f8fe';g.fillRect(0,0,w,h);
    g.fillStyle=g.strokeStyle='#153f79';
    g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);
    g.font='bold 136px Arial';g.textAlign='center';g.fillText('QUANH LAB',w/2,152);
  },false,true);
  box(scene,metal,mid,1.49,-33.65,21,12.42,.21,.1,false);
  box(scene,ivory,mid,1.49,-33.52,20.77,12.18,.14,.05,false);
  box(scene,metal,mid,-4.71,-33.47,20.92,.18,.41,.04,false);
  box(scene,blue,mid-7,-4.51,-33.32,.84,.19,.3,.02,false);
  const base=group(),off=-1.12;
  box(base,navy,mid,-.72,0,20.56,1.13,4.1,.17);
  box(base,royal,mid,-.661,0,20.59,.952,4.15,.13);
  box(base,blue,mid,-.209,0,20.55,.082,4.11,.038);
  box(base,metal,mid,-.117,0,20.48,.14,4.04,.065);
  box(base,ivory,mid,-.04,0,20.33,.074,3.9,.035);
  box(base,ink,mid,-1.263,0,20.16,.11,3.85,.049);
  for(const x of [-4.16,14.76])for(const z of [-1.56,1.56]){
   cyl(base,metal,x,-1.35,z,.34,.115);cyl(base,rubber,x,-1.46,z,.378,.16);
   shadow(x,-1.531,z,1.54,1.34,.52);
  }
  shadow(mid,-1.532,0,26,6.35,.55);
  for(const x of [-4.66,15.26])for(const z of [-1.69,1.69])screw(base,x,.006,z,true);
  print(base,6.65,.003,0,17.1,3.65,4096,880,(g,w,h)=>{
   const shade=g.createLinearGradient(0,0,0,h);
   shade.addColorStop(0,'#bfd3ec');shade.addColorStop(.075,'#e7f0ff');shade.addColorStop(.9,'#edf6ff');shade.addColorStop(1,'#c2d5ed');
   g.fillStyle=shade;g.fillRect(0,0,w,h);
   for(let i=-4;i<=30;i++){
     const x=(i*.5+1.9)*w/17.1;g.fillStyle=i%2?'#94b5db':'#5478ae';g.fillRect(x,0,i%2?3:5,h);
   }
   for(let i=-3;i<=3;i++){g.fillStyle=i?'#87acd7':'#3672be';g.fillRect(0,h/2+i*h*.5/3.65,w,i?6:10)}
   g.fillStyle='#153d78';g.fillRect(1.9*w/17.1-4,0,8,h);
  },true,true);
  const ruler=(g,w,h)=>{
   g.fillStyle='#f7faff';g.fillRect(0,0,w,h);g.fillStyle='#0b2042';g.textAlign='center';
   g.font='bold 72px Arial';
   for(let i=0;i<=150;i++){
     const x=(i+3)*w/156;
     g.fillRect(x-2,h-(i%10===0?61:i%5===0?44:25),i%5?3:5,64);
     if(i%10===0)g.fillText(String(i),x,81);
   }
  };
  box(base,ink,7.5,-.591,2.07,15.71,.709,.097,.043);
  print(base,7.5,-.591,2.122,15.6,.63,4096,166,ruler,false,true);
  box(base,navy,7.5,-1.035,2.057,15.67,.17,.1,.045);
  box(base,metal,7.5,-1.036,2.114,15.52,.069,.019,.008);
  print(base,-.63,-.56,2.08,.54,.36,216,144,(g,w,h)=>{
   g.fillStyle='#0b41a9';g.fillRect(0,0,w,h);g.fillStyle='white';g.font='bold 118px Arial';g.textAlign='center';g.fillText('cm',w*.5,106);
  },false,true);
  for(const x of [-4.604,15.363])for(const y of [-.37,-1.003])screw(base,x,y,2.073);
  box(base,metal,-2.85,-.691,2.095,3.065,.896,.177,.088);
  box(base,ink,-2.85,-.691,2.19,2.698,.758,.065,.032);
  for(const x of [-4.262,-1.438])for(const y of [-.96,-.415])screw(base,x,y,2.184,false,.055);
  const display=print(base,-2.85,-.691,2.23,2.59,.689,780,210,()=>{},false,true);
  let lastTime;
  function timer(t){
   const txt=t.toFixed(3).replace('.',en?'.':',');
   if(txt===lastTime)return;lastTime=txt;
   const g=display.ctx;g.fillStyle='#04172b';g.fillRect(0,0,780,210);
   g.font='bold 178px Consolas, monospace';g.shadowColor='#009ffe';g.shadowBlur=16;g.fillStyle='#75edff';g.textAlign='center';g.fillText(txt,340,157);
   g.font='bold 117px Arial';g.fillText('s',673,153);g.shadowBlur=0;display.tex.needsUpdate=true;
  }
  // Height rail, movable release carriage and optical gate.
  const mast=-3.6;
  box(base,metal,mast,.109,0,2.15,.213,2.07,.092);
  box(base,navy,mast,.274,0,1.58,.165,1.34,.065);
  for(const dx of [-.858,.858])for(const z of [-.79,.79])screw(base,mast+dx,.225,z,true);
  box(base,metal,mast,5.467,-.205,1.272,10.26,.99,.115);
  box(base,ink,mast,5.48,.28,1.15,10.365,.052,.021);
  box(base,royal,mast,10.668,-.182,1.373,.255,1.021,.102);
  for(const dx of [-.58,.58])cyl(base,chrome,mast+dx,5.424,.328,.077,10.319);
  print(base,mast,5.445,.317,.958,10.075,360,3800,(g,w,h)=>{
   g.fillStyle='#fbfdff';g.fillRect(0,0,w,h);g.fillStyle='#0a2244';g.textAlign='right';
   g.font='bold 94px Arial';g.fillText('cm',284,110);
   for(let i=5;i<=100;i++){
     const y=(10.4825-i/10)*h/10.075;
     g.fillRect(0,y-2,i%10===0?134:i%5===0?108:54,i%5?4:7);
     if(i%5===0){g.font=(i%10?'':'bold ')+ '91px Arial';g.fillText(String(i),324,y+30)}
   }
  },false,true);
  const carrier=group();
  box(carrier,royal,mast,.12,-.777,1.643,.927,.58,.096);
  box(carrier,royal,mast+.742,.135,-.097,.306,.93,1.374,.08);
  box(carrier,blue,mast-.741,.127,-.003,.366,.897,1.067,.07);
  box(carrier,metal,mast-.777,.001,.54,.42,.365,.061,.022);
  screw(carrier,mast-.777,0,.573);
  cyl(carrier,ink,-4.605,0,0,.177,.334,'x');cyl(carrier,gold,-4.826,0,0,.312,.337,'x');
  for(let i=0;i<26;i++)cyl(carrier,gold,-4.83,.31*Math.sin(i*pi/13),.31*Math.cos(i*pi/13),.019,.26,'x',false);
  const radius=.378, drawPlane=radius+.014;
  // The carriage points at the underside of the balls. The two pads
  // make contact at the top and stay clear of the falling spheres.
  box(carrier,royal,mast+.765,.76,-.097,.316,.997,.94,.068);
  const bridge=group(carrier); bridge.position.y=drawPlane+radius;
  box(bridge,navy,-1.47,.278,-.45,2.586,.51,.78,.07);
  for(const y of [.105,.424])cyl(bridge,chrome,-1.608,y,.107,.12,2.197,'x');
  box(bridge,royal,-.535,.362,-.082,1.744,.368,.95,.078);
  box(bridge,metal,-.535,.573,-.076,1.741,.086,.952,.032);
  box(bridge,ink,-.532,.363,.407,.488,.252,.061,.029);
  for(const x of [off,0]){
   cyl(bridge,chrome,x,.35,.42,.123,.081,'z');
   cyl(bridge,mint,x,.35,.467,.078,.027,'z',false);
   cyl(bridge,metal,x,.115,0,.151,.18);
   cyl(bridge,rubber,x,.016,0,.165,.035);
  }
  for(const x of [-.65,-.53,-.41])cyl(bridge,cyan,x,.363,.445,.036,.014,'z',false);
  box(bridge,navy,.49,.376,-.14,.56,.209,.249,.04);
  for(const s of [-1,1]){
   box(bridge,navy,.76,-.092,s*.511,.196,1.071,.18,.033);
   cyl(bridge,chrome,.76,-.373,s*.605,.065,.029,'z');
   cyl(bridge,mint,.76,-.373,s*.629,.047,.023,'z',false);
  }
  box(bridge,royal,.76,.396,0,.218,.188,1.208,.036);
  const tip=mesh(carrier,new T.ConeGeometry(.102,.247,3),basic(0xf63116),mast-.476,0,.549,false);tip.rotation.z=-pi/2;
  const target=group();
  cyl(base,navy,off,.006,0,.429,.005);cyl(base,metal,off,.009,0,.38,.003);
  cyl(base,ink,off,.012,0,.295,.003);torus(base,blue,off,.026,0,.38,.018);
  cyl(target,ink,0,.007,0,.472,.003);
  cyl(target,ivory,0,.009,0,.433,.003);
  torus(target,amber,0,.038,0,.827,.038);
  torus(target,gold,0,.068,0,.815,.015);
  cyl(target,amber,0,.012,0,.271,.003);
  torus(target,ivory,0,.015,0,.17,.007);
  box(target,amber,0,.024,1.42,.056,.027,1.136,.01);
  box(target,gold,0,-1.042,2.212,.85,.238,.22,.06);
  mesh(target,new T.ConeGeometry(.132,.229,3),amber,0,-.879,2.213,false);
  for(let i=-3;i<4;i++)box(target,amber,i*.091,-1.03,2.319,.021,.155,.018,.006,false);
  const shade1=shadow(0,.069,0,1.58,1.22,.29),shade2=shadow(off,.069,0,1.58,1.22,.29);
  const geo=new T.SphereGeometry(radius,84,56);
  const orange=mesh(scene,geo,new T.MeshPhysicalMaterial({color:0xff4b00,roughness:.181,metalness:.24,clearcoat:.68,clearcoatRoughness:.1}),0,0,0);
  const cobalt=mesh(scene,geo,new T.MeshPhysicalMaterial({color:0x002bf9,roughness:.161,metalness:.19,clearcoat:.71,clearcoatRoughness:.09}),0,0,0);
  const bead=new T.SphereGeometry(1,16,12), inst=new T.InstancedMesh(bead,basic(0xffffff),160);
  const shell=new T.InstancedMesh(bead,new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide,toneMapped:false}),160);
  for(const o of [inst,shell]){o.frustumCulled=false;scene.add(o)}
  const color=new T.Color(),matrix=new T.Matrix4();
  let count=0;
  function dot(x,y,r,c){
   matrix.makeScale(r,r,r).setPosition(x,y,.001);
   inst.setMatrixAt(count,matrix);inst.setColorAt(count,color.setHex(c));
   matrix.makeScale(r+.016,r+.016,r+.016).setPosition(x,y,.001);shell.setMatrixAt(count++,matrix);
  }
  // WebGL line primitives are one buffer pixel wide, which disappears
  // on a downscaled 4K canvas. Use a single draw for all the segments.
  const dashed=new T.InstancedMesh(new T.BoxGeometry(),basic(0x102d57),90);
  dashed.frustumCulled=false;
  scene.add(dashed);
  const projected=new V();
  const life=new AbortController();
  const on=(el,event,fn,capture=false)=>el.addEventListener(event,fn,{capture,signal:life.signal});
  let width=0,height=0,frame=0,alive=true,visible=true,lost=false;
  let points=null,targets=null,drag=null,previous=null,shownTime=0,shownState;
  function show(state,shot,t){
    shownState=state;shownTime=t;
    const p=shot.at(t),h=state.heightCm/10;
    carrier.position.y=h;target.position.x=state.targetCm/10;
    orange.position.set(10*p.x,10*p.y+drawPlane,0);
    cobalt.position.set(off,orange.position.y,0);
    shade1.position.x=10*p.x;
    shade1.material.opacity=shade2.material.opacity=.17+.43*Math.exp(-p.y*14);
    if(previous!==shot){
      previous=shot;
      // Equally spaced in time along the parabola. The vertical reference
      // uses evenly spaced height ticks so it remains clear near release.
      const steps=Math.round(13+shot.rangeM*17);
      points=Array.from({length:steps},(_,i)=>{
        const time=(i+1)*shot.duration/steps;
        return {...shot.at(time),time};
      });
    }
    count=0;
    for(const sample of points){
      if(sample.time<=t||options.guide)
        dot(sample.x*10,sample.y*10+drawPlane,width<550?.089:.068,sample.time<=t?0xf35a00:0xc00091);
    }
    const ticks=Math.round(h*3.2);
    for(let i=1;i<=ticks;i++){
      const y=h*(1-i/ticks);
      if(y>=p.y*10||options.guide)dot(off,y+drawPlane,width<550?.074:.049,y>=p.y*10?0x094dd6:0x6799ef);
    }
    inst.count=shell.count=count;
    inst.instanceMatrix.needsUpdate=shell.instanceMatrix.needsUpdate=true;
    if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
    dashed.visible=options.compare;
    if(dashed.visible){
      const length=10*p.x-off,step=width<550?.337:.206;
      const size=width<550?.054:.028;
      const n=Math.ceil(length/step);
      for(let i=0;i<n;i++){
        const w=Math.min(step*.57,length-i*step);
        matrix.makeScale(w,size,size).setPosition(off+i*step+w/2,orange.position.y,.003);
        dashed.setMatrixAt(i,matrix);
      }
      dashed.count=n;dashed.instanceMatrix.needsUpdate=true;
    }
    timer(t);redraw();
  }
  function project(x,y,z){
    projected.set(x,y,z).project(camera);
    return [(1+projected.x)*width/2,(1-projected.y)*height/2];
  }
  function draw(){
    frame=0;
    if(!alive||lost||!visible||!width||!height||document.hidden)return;
    camera.updateMatrixWorld();
    const handle=project(-4.826,carrier.position.y,0);
    const grip=project(target.position.x,-1.04,2.2);
    const ring=project(target.position.x,.04,0);
    targets={heightCm:handle,targetCm:grip,ring};
    const encoded=JSON.stringify(targets);
    if(canvas.dataset.targets!==encoded)canvas.dataset.targets=encoded;
    desk.beforeRender(camera);renderer.render(scene,camera);
  }
  function redraw(){
    if(alive&&!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(draw);
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const requested=options.quality==='4k'?3840:options.quality==='fhd'?1920:0;
    const max=Math.min(4096,renderer.capabilities.maxTextureSize);
    const w=Math.min(max,requested||Math.min(2560,Math.max(960,Math.round(width*Math.max(1.5,devicePixelRatio)))));
    renderer.setSize(w,Math.round(9*w/16),false);
    if(previous)show(shownState,previous,shownTime);
    else redraw();
  }
  const ray=new T.Raycaster(),cursor=new T.Vector2(),pos=new V();
  function point(e){
    const rect=canvas.getBoundingClientRect();
    cursor.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    ray.setFromCamera(cursor,camera);
    return [e.clientX-rect.left,e.clientY-rect.top];
  }
  function handle(e){
    if(!targets||getState().phase==='flying')return;
    const [x,y]=point(e);
    for(const [key,pt] of Object.entries(targets)){
      if(Math.hypot(pt[0]-x,pt[1]-y)<=22){
        return {key:key==='heightCm'?key:'targetCm',z:key==='targetCm'?2.2:0};
      }
    }
    const hit=ray.intersectObjects([target,carrier],true)[0];
    if(!hit)return;
    let o=hit.object;
    while(o.parent!==scene)o=o.parent;
    return {key:o===carrier?'heightCm':'targetCm',z:hit.point.z};
  }
  on(canvas,'pointerdown',e=>{
    if(drag){e.stopImmediatePropagation();return}
    if(!e.isPrimary||e.button!==0)return;
    const node=handle(e);
    if(!node)return;
    const plane=new T.Plane(new V(0,0,1),-node.z);
    if(!ray.ray.intersectPlane(plane,pos))return;
    const axis=node.key==='heightCm'?'y':'x';
    drag={plane,axis,key:node.key,id:e.pointerId,start:getState(),anchor:pos[axis],value:null};
    controls.enabled=false;e.stopImmediatePropagation();e.preventDefault();
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){
      if(e.pointerType==='mouse'&&!e.buttons){
        const hover=handle(e);
        canvas.style.cursor=hover?(hover.key==='heightCm'?'ns-resize':'ew-resize'):'grab';
      }
      return;
    }
    if(e.pointerId!==drag.id)return;
    point(e);if(!ray.ray.intersectPlane(drag.plane,pos))return;
    drag.value=drag.start[drag.key]+10*(pos[drag.axis]-drag.anchor);
    adjust(drag.key,drag.value,false);
  },true);
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {value,key,start}=drag;drag=null;controls.enabled=true;
    if(value!==null&&e.type==='pointerup'&&getState()===start)adjust(key,value,true);
    else cancel();
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,end,true);
  on(canvas,'keydown',e=>{
    if(e.key==='Escape'&&drag){
      const id=drag.id;end({type:'cancel',pointerId:id});canvas.releasePointerCapture(id);
    }
  });
  controls.addEventListener('change',redraw);
  const sizes=new ResizeObserver(resize);sizes.observe(canvas);
  const watch=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;redraw()});
  watch.observe(canvas);
  on(document,'visibilitychange',redraw);
  on(canvas,'webglcontextlost',e=>{lost=true;e.preventDefault()});
  on(canvas,'webglcontextrestored',()=>{lost=false;resize()});
  function destroy(){
    alive=false;life.abort();watch.disconnect();sizes.disconnect();cancelAnimationFrame(frame);
    controls.dispose();desk.dispose();reflection.dispose();sun.shadow.dispose();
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
  resize();reset();
  return {show,resize,reset,spatial:true,destroy};
}
