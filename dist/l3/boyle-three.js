import {createFlights,hitsPart,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts,read} from './boyle-model.js?v=151';
import {labKit} from './heat-kit.js?v=151';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  // Reject occluded fragments early at 3840 × 2160. Keep the full metal
  // shaders on the instruments and use diffuse paint on the worktop.
  renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.975;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  const reflections=pm.fromScene(env,.013);
  scene.environment=reflections.texture;pm.dispose();env.dispose();
  scene.environmentIntensity=.585;
  scene.background=new T.Color(0xe0edfa);
  scene.fog=new T.FogExp2(0xe4eff9,.013);
  const camera=new T.PerspectiveCamera(24,16/9,.06,150);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{enablePan:true,minDistance:3,maxDistance:42,minPolarAngle:.16,maxPolarAngle:1.62,zoomSpeed:.6,rotateSpeed:.70});
  const room=mountClassroom(T,scene,new T.Group(),false,en,
    {scale:1,theme:'thermal',table:{x:0,z:0,width:16.8,depth:8.6,pad:false},frontBench:false,sideX:11.8});
  const sun=new T.DirectionalLight(0xfff4df,2.56);sun.position.set(-8,14,6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-9,near:.1,far:38});
  sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00012;
  const rim=new T.DirectionalLight(0xe2eeff,1.24);rim.position.set(2,8,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xecf6ff,0xf3ddc0,.62));

  const k=labKit(renderer,en),pi=Math.PI;
  const {paint,flat,mesh,box,cyl,shell,panel,text,label,screen,bolt,foot,shadow,
    navy,blue,silver,chrome,gold,white,teal,glass,group,ring,wire,red,dark,orange,fmt}=k;
  const root=group(scene),base=group(root),cylinder=group(root),drive=group(root),
    gauge=group(root),probe=group(root),tube=group(root);
  const y=2.39,zero=-1.95,unit=.08,at=v=>zero+v*unit;
  const hardware={base,cylinder,piston:drive,gauge,tube,probe};
  const rubber=paint(0x132135,.12,.5),ice=paint(0xb0e4ff,.45,.25);
  const collar=(p,m,x,y,z,r,t)=>{ring(p,m,x,y,z,r,t,true).rotation.y=pi/2};
  // Folded enamel chassis. A separate sloped panel carries the digital repeaters.
  shadow(base,0,0,15,5);
  for(const x of [-5.36,5.36]){
    for(const z of [-1.24,1.24])foot(base,x,z);
    box(base,blue,x,.6,0,.76,.9,3.42,.15);
    box(base,navy,x,.28,0,.77,.13,3.43,.06);
    for(const z of [-1.18,1.18])cyl(base,silver,x,1.052,z,.087,.022);
    for(let j=-4;j<=4;j++)box(base,navy,x+Math.sign(x)*.38,.68,j*.22,.009,.28,.075);
  }
  box(base,navy,0,.25,0,10.9,.19,3.37,.085);
  box(base,white,0,.69,-.08,10.36,.77,3.14,.11);
  box(base,silver,0,1.048,0,9.95,.062,2.74);
  const face=group(base,0,.68,1.56);
  face.rotation.x=-.21;
  box(face,navy,0,0,0,9.99,.86,.19,.09);
  box(face,blue,-3.67,0,.1,2.34,.68,.045);
  label(face,-3.67,.09,.126,2.13,.34,'QUANH LAB',null,'#ffffff',.85);
  label(face,-3.67,-.185,.126,1.81,.157,'BOYLE  /  65 mL',null,'#caf7ff',.88);
  const windows=[[-1.38,'V','mL','#70eeff'],[.98,'p','kPa','#ffbe60'],[3.45,'T','°C','#7dffca']]
    .map(([x,q,u,color])=>{
      label(face,x-.863,0,.106,.255,.35,q,null,color,.8);
      label(face,x+.873,-.024,.106,.432,.241,u,null,'#ffffff',.79);
      return screen(face,x,0,.115,1.228,.463,color,'#051b32');
    });
  for(const x of [-5.35,5.35])for(const a of [.48,.83])bolt(base,x,a,1.712);
  for(const x of [-2.1,3.6]){
    box(base,blue,x,1.159,0,.74,.157,2.09,.074);
    box(base,silver,x,1.622,0,.324,.89,1.574,.075);
    cyl(base,blue,x,y,0,.945,.326,'x');
    cyl(base,silver,x,y,0,.849,.349,'x');
    for(const z of [-.89,.89])cyl(base,chrome,x,1.26,z,.087,.071);
    bolt(base,x,1.478,.789);
  }
  for(const z of [-.52,.52]){
    cyl(base,chrome,.75,1.543,z,.059,6.17,'x');
    for(const x of [-2.355,3.855])cyl(base,gold,x,1.543,z,.098,.165,'x');
  }
  // Clear tube graduated in mL. The leading edge of the seal is the reading.
  shell(cylinder,glass,.76,y,0,.76,.76,5.48).rotation.z=-pi/2;
  for(const x of [-1.93,3.42]){
    collar(cylinder,ice,x,y,0,.744,.048);
    collar(cylinder,chrome,x+(x<0?.09:-.09),y,0,.757,.025);
  }
  const gas=paint(0x18d5eb,.07,.22,{transparent:true,opacity:.46,depthWrite:false});
  const air=cyl(cylinder,gas,0,y,0,.71,1,'x');
  const ruler=panel(cylinder,at(32.5),y-.277,.742,5.38,.475,2304,212);
  ruler.update((g,w,h)=>{
    g.fillStyle='#eafaff';g.fillRect(0,0,w,h);
    for(let i=0;i<=65;i++){
      const xx=w/2+(i-32.5)*unit*w/5.38;
      g.fillStyle='#0b3a60';g.fillRect(xx-2,0,i%5?4:7,i%5?53:i%10?84:115);
      if(!(i%10))text(g,''+i,xx,h-51,77,'#072951',114);
    }
    text(g,'mL',w-89,h-51,64,'#087682',139);
  });
  for(const a of [.5,.94])cyl(cylinder,flat(0xf4feff,{transparent:true,opacity:.68}),.75,
    y+.76*Math.sin(a),.76*Math.cos(a),a>.6?.019:.009,5.07,'x');
  const piston=group(drive);
  for(const [dx,r,h,m] of [[.057,.696,.114,red],[.231,.69,.275,dark],[.416,.679,.107,silver],[.533,.286,.21,gold]]){
    cyl(piston,m,dx,y,0,r,h,'x');
  }
  for(const dx of [.164,.292])collar(piston,rubber,dx,y,0,.68,.044);
  box(piston,red,0,y-.106,.77,.041,.327,.038);
  const stem=group(drive);
  cyl(stem,chrome,.5,y,0,.118,1,'x');
  const turns=44;
  wire(stem,silver,Array.from({length:turns*10+1},(_,j)=>{
    const a=2*pi*j/10;return [j/(turns*10),y+.117*Math.sin(a),.117*Math.cos(a)];
  }),.009,turns*10);
  cyl(drive,navy,3.802,y,0,.422,.152,'x');
  cyl(drive,gold,3.98,y,0,.259,.315,'x');
  collar(drive,chrome,4.078,y,0,.26,.022);
  const wheel=group(drive,4.724,y);
  collar(wheel,blue,0,0,0,1.012,.127);
  collar(wheel,chrome,.078,0,0,1.057,.038);
  for(let i=0;i<3;i++){
    const spoke=group(wheel);spoke.rotation.x=i*2*pi/3;
    box(spoke,blue,0,.516,0,.152,.924,.166,.07);
  }
  cyl(wheel,silver,0,0,0,.239,.44,'x');
  cyl(wheel,blue,.224,0,0,.171,.047,'x');
  cyl(wheel,chrome,.234,1.012,0,.096,.396,'x');
  cyl(wheel,orange,.582,1.012,0,.159,.676,'x');
  for(let i=0;i<6;i++)collar(wheel,gold,.371+.079*i,1.012,0,.156,.009);
  for(const x of [.29,.88])collar(wheel,navy,x,1.012,0,.156,.024);
  // Absolute-pressure dial and three-way manifold.
  const gx=-4.239,gy=3.728;
  cyl(gauge,navy,gx,1.183,0,.571,.21);
  cyl(gauge,silver,gx,1.618,0,.4,.739);
  for(const h of [1.33,1.403,1.94])ring(gauge,chrome,gx,h,0,.403,.019);
  cyl(gauge,gold,gx,2.066,0,.251,.39);
  for(const [z,r,h,m] of [[-.14,1.47,.412,navy],[.121,1.516,.24,chrome],[.248,1.401,.084,rubber],[.291,1.34,.033,white]]){
    cyl(gauge,m,gx,gy,z,r,h,'z');
  }
  ring(gauge,silver,gx,gy,.285,1.439,.066,true);
  const theta=p=>(p/400-.5)*1.5*pi;
  const stowed=group(root);
  wire(stowed,navy,[[2.956,.159,3.415],[2.71,.142,3.88],[2.398,.118,3.64],[2.388,.132,2.054]],.04);
  cyl(stowed,teal,2.388,.132,2.054,.132,.19,'z');
  const dial=panel(gauge,gx,gy,.313,2.68,2.68,1536,1536,true);
  dial.update((g,w)=>{
    g.translate(w/2,w/2);
    for(let p=0;p<=400;p+=5){
      const a=theta(p),major=p%50===0;
      g.save();g.rotate(a);g.fillStyle=p>325?'#ce461f':'#0e2947';
      g.fillRect(major?-6:-3,-719,major?12:6,major?119:p%10===0?78:43);g.restore();
      if(major)text(g,p,490*Math.sin(a),-490*Math.cos(a),95,'#09213c',178);
    }
    text(g,'kPa',-196,-134,92,'#073564',208);
    text(g,en?'ABSOLUTE':'TUYỆT ĐỐI',0,235,62,'#16628b',528);
    text(g,'QUANH LAB',0,491,76,'#074da7',568);
    text(g,'0 – 400',0,584,54,'#38546d',325);
  });
  const needle=group(gauge,gx,gy,.358);
  const hand=mesh(needle,new T.ConeGeometry(.041,1.257,8),flat(0xd91e23),0,.624,0,false);
  hand.scale.z=.52;
  cyl(needle,navy,0,0,.027,.124,.096,'z');
  cyl(needle,chrome,0,0,.084,.074,.039,'z');
  cyl(gauge,gold,gx,1.799,.617,.159,.89,'z');
  cyl(gauge,chrome,gx,1.799,1.009,.222,.156,'z');
  const tap=group(gauge,gx,1.799,1.15);
  box(tap,red,0,0,0,1.102,.222,.166,.078);
  cyl(tap,red,0,0,0,.199,.203,'z');
  cyl(tap,chrome,0,0,.113,.093,.06,'z');
  const valveText=panel(base,gx+.817,1.365,1.174,1.024,.257,448);
  box(base,navy,gx+.817,1.365,.76,1.096,.51,.815);
  for(const x of [-2.601,-3.618])for(let j=0;j<3;j++){
    collar(tube,chrome,x+.034*j,x< -3?1.794:y,0,.163,.014);
  }
  for(const [x,h] of [[-3.79,1.794],[-2.408,y]]){
    cyl(tube,gold,x,h,0,.174,.393,'x');
    cyl(tube,teal,x+.188*(x< -3?1:-1),h,0,.134,.107,'x');
  }
  wire(tube,paint(0x009bd5,.28,.22),[[-3.59,1.794,0],[-3.318,1.816,0],[-2.96,2.332,0],[-2.539,y,0]],.096);
  const px=-1.466;
  cyl(probe,chrome,px,2.933,0,.067,1.343);
  cyl(probe,navy,px,3.175,0,.157,.19);
  cyl(probe,teal,px,3.419,0,.121,.318);
  const cable=group(probe);
  wire(cable,navy,[[px,3.54,0],[px-.213,3.747,.226],[-2.437,3.386,.438],[-2.725,1.553,.736],[-2.903,1.195,.916]],.037);
  cyl(cable,teal,-2.903,1.158,.916,.132,.19);
  // The board is attached to the rear rail. Only rebuild its axes on
  // sealing or changing the sample. The live point moves in scene space.
  const board=group(base,1.26,4.578,-1.22);
  for(const x of [-1.773,1.773]){
    cyl(board,chrome,x,-2.279,0,.056,2.404);
    cyl(board,blue,x,-3.346,0,.121,.268);
  }
  box(board,navy,0,0,0,4.808,2.345,.179,.083);
  for(const x of [-2.228,2.228])for(const h of [-.991,.991])cyl(board,silver,x,h,-.106,.058,.038,'z');
  label(board,0,.18,-.095,2.613,.386,'QUANH LAB',null,'#f3fafb').rotation.y=pi;
  for(let i=0;i<16;i++)box(board,dark,(i-7.5)*.135,-.337,-.091,.066,.212,.022);
  const plot=panel(board,0,0,.093,4.64,2.18,1392,654);
  const dot=group(board);
  cyl(dot,flat(0xffffff),0,0,.112,.089,.026,'z');
  cyl(dot,flat(0xf64e0f),0,0,.134,.067,.024,'z');
  const X=v=>201+(v-20)*24,Y=p=>515-p*1.044;
  let plotKey,readings=[];
  function samples(values){
    readings=values;plotKey=undefined;
  }
  function graph(s,r){
    const key=s.sealed?s.reference:s.step>=6?0:null;
    if(plotKey!==key){
      plotKey=key;
      valveText.update((g,w,h)=>text(g,s.sealed?(en?'CLOSED':'ĐÓNG'):(en?'OPEN':'MỞ'),w/2,h*.52,h*.82,'#ffffff',w*.9));
      plot.update((g,w,h)=>{
        g.fillStyle='#f4fcff';g.fillRect(0,0,w,h);
        const line=(x,y,u,v,c,width=3)=>{
          g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
        };
        const ink='#0b3661';
        text(g,'p (kPa)',124,37,48,ink,215);
        text(g,'V (mL)',1252,608,50,ink,212);
        if(key==null){
          text(g,en?'BOYLE’S LAW':'ĐỊNH LUẬT BOYLE',824,58,53,'#006b76',835);
        }else text(g,s.sealed?'pV = '+100*s.reference+' kPa·mL   /   27 °C':
          (en?'Open valve   /   100 kPa':'Van mở   /   100 kPa'),812,58,55,'#006b76',935);
        for(let p=0;p<=400;p+=100){
          line(X(20),Y(p),X(65),Y(p),p?'#c8ddec':ink);
          text(g,p,120,Y(p),46,ink,113);
        }
        for(let v=20;v<=65;v+=5){
          line(X(v),Y(0),X(v),Y(400),v===20?ink:'#c8ddec');
          if(!(v%10))text(g,v,X(v),566,47,ink,89);
        }
        if(key==null)return;
        g.strokeStyle='#0573c8';g.lineWidth=10;g.lineJoin='round';g.beginPath();
        for(let v=20;v<=65;v+=.25)g.lineTo(X(v),Y(key?100*key/v:100));
        g.stroke();
        // Reference volume identifies equal amounts at the same ambient p,T.
        for(const row of readings){
          if(row.referenceMl!==key)continue;
          g.beginPath();g.arc(X(row.volumeMl),Y(row.pressureKPa),21,0,2*pi);
          g.fillStyle='#fff';g.fill();
          g.strokeStyle='#008151';g.lineWidth=10;g.stroke();
        }
      });
    }
    dot.position.set((X(r.volume)-696)/300,(327-Y(r.pressure))/300,0);
    dot.visible=s.step>=6;
  }
  // Loose parts rest in front of the base. The hose and probe lie flat.
  const loose={
    base:[0,0,-.44],cylinder:[-1.586,-1.585,2.6],piston:[.887,-1.245,2.7],
    gauge:[-2.1,-1.078,0],tube:[-2.17,.185,.69,pi/2],probe:[4.422,.158,-.12,pi/2]
  };
  const anchors={
    base:[.1,.69,1.62],cylinder:[.441,y,.56],piston:[3.169,y,.54],
    gauge:[gx,gy,.375],tube:[-3.092,2.051,0],probe:[px,3.339,0],valve:[gx,1.799,1.242]
  };
  let state,manual=false,aspect=0,lostFocus=true,frame=0,drag=null;
  let points={},range=[],drop=null;
  const pickVec=new V();
  const project=([x,y,z],part)=>{
    pickVec.set(x,y,z);
    if(part)part.localToWorld(pickVec);
    pickVec.project(camera);
    return [(1+pickVec.x)*canvas.clientWidth/2,(1-pickVec.y)*canvas.clientHeight/2];
  };
  const rayPoint=(v,front=1)=>project([at(v),y,.735*front]);
  const target=ring(root,flat(0xffaf00,{depthTest:false}),0,0,0,.313,.054,true);
  target.renderOrder=10;target.visible=false;
  const indicator=ring(root,flat(0xffffff,{depthTest:false}),0,0,0,.219,.028,true);
  indicator.renderOrder=11;indicator.visible=false;
  function mark(){
    const key=parts[state.step];
    for(const [name,coord] of Object.entries(anchors))points[name]=project(coord,hardware[name]);
    const side=camera.position.z>=0?1:-1;
    range=[rayPoint(20,side),rayPoint(65,side)];
    points.crank=project([4.795,y,0],drive);
    points.grip=project([.618,1.012,0],wheel);
    if(state.step>=3)points.piston=rayPoint(state.volume,side);
    drop=key?project(anchors[key]):null;
    canvas.dataset.points=JSON.stringify(points);
    canvas.dataset.drop=JSON.stringify(drop);
    canvas.dataset.range=JSON.stringify(range);
    handlers.mark(points);lostFocus=false;
  }
  const pending=createFlights(),seat=new V(),level=new T.Euler();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let zoom=null;
  function arrange(s){
    stowed.visible=s.step<6;cable.visible=!stowed.visible;
    if(!manual&&(!state||((s.step>=6)!==(state.step>=6)))){
      zoom=state&&!reduced.matches?{start:performance.now(),pos:camera.position.clone(),aim:orbit.target.clone()}:null;
      if(!zoom)fit(s.step);
    }
    for(const [name,part] of Object.entries(hardware)){
      const i=parts.indexOf(name),[x,y,z,a=0]=loose[name];
      if(state?.step===i&&s.step>i&&!reduced.matches){
        const span=part.position.length();
        pending.move(part,{to:seat,toRotation:level,lift:Math.min(1.26,.27*span),duration:Math.min(560,270+80*span)});
      }else if(s.step<=i||!pending.has(part)){
        pending.cancel(part);
        part.position.set(0,0,0);part.rotation.x=0;
        if(s.step<=i){part.position.set(x,y,z);part.rotation.x=a}
      }
    }
  }
  function show(s,fraction=1){
    const r=read(s,fraction);
    if(s.step!==state?.step){
      if(drag)finish(null,true);
      arrange(s);
    }
    if(s.step!==state?.step||s.volume!==state?.volume||s.sealed!==state?.sealed){
      renderer.shadowMap.needsUpdate=true;lostFocus=true;
    }
    state=s;
    const head=at(s.volume);
    air.visible=s.step>=3;
    air.scale.y=unit*s.volume;
    air.position.x=(zero+head)/2;
    piston.position.x=head;
    stem.position.x=head+.511;
    stem.scale.x=4.75-stem.position.x;
    wheel.rotation.x=.67+(60-s.volume)*pi/6;
    tap.rotation.z=s.sealed?0:pi/2;
    needle.rotation.z=-theta(r.pressure);
    windows[0](s.step>=3?String(s.volume):'—');
    windows[1](s.step>=5?fmt(r.pressure):'—');
    windows[2](s.step>=6?fmt(r.temp):'—');
    graph(s,r);request();
  }
  let shadowAt=-Infinity;
  function draw(){
    frame=0;
    if(!visible||lost||!state||document.hidden||!canvas.clientWidth)return;
    if(zoom){
      const t=Math.min(1,(performance.now()-zoom.start)/420);
      fit(state.step,1-t*t*(3-2*t));
      if(t<1)request();else zoom=null;
    }
    camera.updateMatrixWorld();room.beforeRender(camera);
    const now=performance.now();
    if(pending.tick(now)){
      if(!pending.active||now-shadowAt>=33){
        shadowAt=now;renderer.shadowMap.needsUpdate=true;
      }
      lostFocus=true;
    }
    if(pending.active)request();
    if(lostFocus)mark();
    if(target.visible)target.quaternion.copy(camera.quaternion);
    if(indicator.visible)indicator.quaternion.copy(camera.quaternion);
    renderer.render(scene,camera);
  }
  function request(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function reset(){
    zoom=null;fit(state?.step||0);
  }
  function fit(step,blend=0){
    const loose=step<6;
    const scale=Math.max(1,1.695/camera.aspect)*(loose?1.19:1);
    orbit.target.set(loose?-.219:0,loose?2.36:2.59,0);
    camera.position.set(-3.149,5.22,18.3).multiplyScalar(scale).add(orbit.target);
    if(zoom){
      camera.position.lerp(zoom.pos,blend);orbit.target.lerp(zoom.aim,blend);
    }
    orbit.maxDistance=Math.max(42,scale*30);
    orbit.update();manual=false;lostFocus=true;request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=w/h,quality=handlers.quality();
    camera.aspect=ratio;camera.updateProjectionMatrix();
    const px=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2304,Math.max(840,Math.round(w*Math.max(1.34,devicePixelRatio))));
    const width=Math.min(px,renderer.capabilities.maxTextureSize);
    renderer.setSize(width,Math.min(4096,Math.round(width/(Math.abs(ratio-16/9)<.004?16/9:ratio))),false);
    if(!manual&&Math.abs(aspect-ratio)>.04)reset();
    aspect=ratio;lostFocus=true;request();
  }
  orbit.addEventListener('start',()=>{manual=true;zoom=null});
  orbit.addEventListener('change',()=>{lostFocus=true;request()});
  // Compare pointer locations with the current projection, not an assumed
  // front view. Dragging along the graduated scale also works from behind.
  const local=e=>{
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  };
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const snap=()=>Math.max(23,canvas.clientWidth*.035);
  function along(pt){
    const [[x,y],[u,v]]=range;
    const span=Math.max(1,(u-x)**2+(v-y)**2);
    return ((pt[0]-x)*(u-x)+(pt[1]-y)*(v-y))/span;
  }
  const picker=new T.Raycaster();
  function touches(part,pt){
    const xy=new T.Vector2(2*pt[0]/canvas.clientWidth-1,1-2*pt[1]/canvas.clientHeight);
    picker.setFromCamera(xy,camera);
    return hitsPart(picker,part);
  }
  function hit(pt,precise=false){
    if(!points.base||!state)return;
    const next=parts[state.step],r=snap();
    if(next&&dist(pt,points[next])<=r*(next==='gauge'?2.35:1.25))return next;
    if(next&&next!=='valve'&&precise&&touches(hardware[next],pt))return next;
    if(state.step<6)return;
    if(dist(pt,points.valve)<r*1.12)return 'valve';
    if(dist(pt,points.piston)<r)return 'piston';
    if(dist(pt,points.grip)<r*.85||dist(pt,points.crank)<r*1.99)return 'crank';
    const [[x,y],[u,v]]=range,f=along(pt);
    if(f>=-.035&&f<=1.04&&dist(pt,[x+(u-x)*f,y+(v-y)*f])<r*1.7)return 'scale';
  }
  function move(pt){
    const {start,type,initial}=drag;
    if(type==='crank'||type==='scale'||(type==='piston'&&state.step>=6)){
      const travel=type==='crank'||dist(...range)<50?
        (pt[0]-start[0]-(pt[1]-start[1]))/Math.max(148,canvas.clientWidth*.32):
        along(pt)-along(start);
      const v=type==='scale'?20+45*along(pt):initial+travel*45;
      const next=Math.max(20,Math.min(65,Math.round(v)));
      if(next!==drag.value){drag.value=next;handlers.preview(next)}
    }else if(type!=='valve'&&dist(start,pt)>drag.slop){
      drag.moved=true;
      target.visible=indicator.visible=true;
      const part=hardware[type],goal=anchors[type];
      const [x,y,z,a=0]=loose[type],from=drag.origin;
      target.position.set(...goal);
      const shift=[from[0]+pt[0]-start[0],from[1]+pt[1]-start[1]];
      // Move the piece along the camera plane under the hand. As it nears
      // its seat, turn the probe or hose upright and snap its connector in.
      const left=Math.min(1,dist(shift,drop)/Math.max(1,dist(from,drop)));
      part.rotation.x=a*left;
      part.position.set(x*left,y*left,z*left);
      const anchor=part.localToWorld(new V(...goal));
      const depth=anchor.clone().project(camera).z;
      indicator.position.set(2*shift[0]/canvas.clientWidth-1,1-2*shift[1]/canvas.clientHeight,depth).unproject(camera);
      part.position.add(pickVec.subVectors(indicator.position,anchor));
      const minHeight=type==='tube'?.184-1.79*Math.cos(a*left):
        type==='probe'?.158-2.26*Math.cos(a*left):y;
      part.position.y=Math.max(minHeight,part.position.y);
      if(type==='probe')stowed.visible=false;
      drag.aligned=Math.min(dist(shift,drop),dist(pt,drop))<snap()*1.65;
      target.material.color.setHex(drag.aligned?0x05a572:0xffaf00);
      renderer.shadowMap.needsUpdate=true;request();
    }
  }
  function finish(e,cancel=false){
    if(!drag||e&&drag.id!==e.pointerId)return;
    e?.stopImmediatePropagation();
    if(!cancel&&e)move(local(e));
    const {type,id,moved,value,aligned,start:dragStart}=drag;
    drag=null;indicator.visible=target.visible=false;canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    if(moved&&(cancel||!aligned)){
      const [x,y,z,a=0]=loose[type],part=hardware[type];
      part.position.set(x,y,z);part.rotation.x=a;
      if(type==='probe')stowed.visible=true;
      renderer.shadowMap.needsUpdate=true;lostFocus=true;
    }
    if(cancel)handlers.preview(null);
    else if(value!=null)handlers.volume(value);
    else if(type==='valve'){
      if(dist(dragStart,local(e))<snap())handlers.valve();
    }
    else handlers.part(!moved||aligned?type:'');
    request();
  }
  on(canvas,'pointerdown',e=>{
    if(drag||!e.isPrimary){if(drag)e.stopImmediatePropagation();return}
    if(e.button!==0)return;
    if(lostFocus&&state){camera.updateMatrixWorld();mark()}
    const start=local(e),type=hit(start,true);
    if(!type)return;
    e.preventDefault();e.stopImmediatePropagation();
    canvas.setPointerCapture(e.pointerId);
    zoom=null;
    drag={id:e.pointerId,slop:tapSlop(e),start,type,origin:points[type],initial:state.volume};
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
  return {spatial:true,reset,resize,destroy,show,samples};
}
