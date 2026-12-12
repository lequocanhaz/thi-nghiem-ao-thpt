import {opticsWorkshop} from './wave-optics-three.js?v=104';
import {reflectedDirection,measureReflection} from './reflection-practice.js?v=104';
import {interfaceRays,snellMaterials} from './snell-practice.js?v=104';
import {mirrorGeometry,prismTrace} from './image-optics-practice.js?v=104';
import {drawGratingSpectrum,gratingOrderAngle,gratingSignal,gratingResult} from './grating-resolution-practice.js?v=104';

const rad = Math.PI/180;
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const amber=0xffad5d, cyan=0x78edd6, lampOff=0x789aa7;
const localized = (t,places) => new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:places});

function controls(a,getState,definitions,z,center=0) {
  return definitions.map(([id,copy,command,predicate],i)=>{
    const button=a.button(id,copy,center+(i-(definitions.length-1)/2)*1.42,z,
      ()=>typeof command==='function'?command(getState()):{type:command});
    return s=>button(predicate?.(s));
  });
}

function arc(a,point,from,to,radius,{height=.32,tickStep=5}={}) {
  const {THREE,group,mesh,box,silver}=a;
  const points=[];
  for (let angle=from;angle<=to;angle++) points.push(point(radius,angle,height));
  const path = new THREE.CatmullRomCurve3(points);
  mesh(group,new THREE.TubeGeometry(path,Math.max(to-from,12),.024,8,false),silver);
  for (let angle=from;angle<=to;angle+=tickStep) {
    const pos=point(radius+.09,angle,height+.008);
    const orientation=point(radius,angle,height).sub(pos);
    const mark=box(group,silver,angle%15===0?.14:.071,.014,.017,pos.x,pos.y,pos.z);
    mark.rotation.y=-Math.atan2(orientation.z,orientation.x);
  }
}

function sensor(a,name) {
  const {THREE,unit,box,cylinder,dark,silver}=a;
  const body=unit(name);
  box(body,dark,.49,.10,.52,0,.37,0);
  cylinder(body,silver,.072,.60,0,.66,0);
  box(body,a.cyan,.34,.42,.45,0,1.075,0);
  box(body,dark,.035,.265,.30,-.183,1.075,0);
  const led=new THREE.MeshBasicMaterial({color:lampOff,toneMapped:false});
  box(body,led,.041,.144,.146,-.201,1.075,0);
  return {body,led:color=>led.color.setHex(color)};
}

function lamp(a,name) {
  const body=a.unit(name);
  const led=a.housing(body,a.gold);
  body.position.y=-.195;
  return {body,led};
}

function rotary(a,id,object,point,radius,height,project,stateValue,command,preview) {
  const {THREE,vec,drag,anchor}=a;
  drag(object,id,new THREE.Plane(vec(0,1,0),-height),project,stateValue,command,preview);
  return angles=>{
    for(const angle of angles) {
      const p=point(radius,angle,height);
      anchor(id+'-'+angle,p.x,p.y,p.z);
    }
  };
}

export function mountReflection3D(api) {
  const {getState,t,tag}=api;
  const a=opticsWorkshop(api,9.0,5.28);
  const {THREE,group,vec,unit,box,mesh,silver,dark}=a;
  const xp=.99,zp=-.13, beamY=1.075, sensorR=2.61, gripR=1.21, offset=-58;
  const point=(r,degree,y=beamY)=>vec(xp-r*Math.cos(degree*rad),y,zp-r*Math.sin(degree*rad));
  const deg=p=>Math.atan2(zp-p.z,xp-p.x)/rad;
  arc(a,point,-70,70,sensorR);
  const fixedSource=lamp(a,'fixed ray box');
  fixedSource.body.position.set(-3.33,-.195,zp);
  const base=a.slot('mirror socket',xp,zp);
  const mirror=unit('plane mirror and dial',base);
  const grip=unit('reflection mirror grip',mirror);
  const p=point(gripR,offset,.47);
  grip.position.set(p.x-xp,p.y,p.z-zp);
  mesh(grip,new THREE.SphereGeometry(.15,20,14),a.cyan);
  a.cylinder(mirror,silver,.14,.61,0,.62,0);
  box(mirror,dark,.1,.72,1.48,0,beamY,0);
  box(mirror,a.metal(0xa5dce7,{roughness:.16,metalness:.64}),.028,.62,1.39,-.062,beamY,0);
  const lever=box(mirror,silver,gripR,.048,.071,grip.position.x/2,.42,grip.position.z/2);
  lever.rotation.y=-Math.atan2(grip.position.z,grip.position.x);
  const det=sensor(a,'detector carriage');
  const gripPlane=.47;
  const detGrip=unit('reflection detector handle',det.body);
  box(detGrip,a.cyan,.51,.15,.45,0,gripPlane,0);
  const drive=(field,value)=>paint({...getState(),[field]:value});
  rotary(a,'reflection-mirror',grip,(r,d,y)=>point(r,d+offset,y),gripR,gripPlane,
    p=>clamp(Math.round(deg(p)-offset),-30,30),()=>getState().mirrorDeg,
    degrees=>({type:'turn-mirror',degrees}),v=>drive('mirrorDeg',v))([-30,0,15,30]);
  rotary(a,'reflection-detector',detGrip,point,sensorR,gripPlane,
    p=>clamp(Math.round(deg(p)),-70,70),()=>getState().detectorDeg,
    degrees=>({type:'move-detector',degrees}),v=>drive('detectorDeg',v))([-60,-30,0,30,60]);
  const buttons=controls(a,getState,[
    ['reflection-fit-mirror',['Lắp gương','Fit mirror'],'mount-mirror',s=>s.mirrorDeg!==null],
    ['reflection-fit-detector',['Lắp màn','Fit detector'],'mount-detector',s=>s.detectorDeg!==null],
    ['reflection-light',['Đèn','Light'],s=>({type:'switch-light',on:!s.lightOn}),s=>s.lightOn]
  ],2.19,2.37);
  const incident=a.ray(),reflected=a.ray(),normal=a.ray(.012);
  tag?.(mirror,()=>{const d=getState().mirrorDeg;return d===null?'':t(['Gương','Mirror'])+' '+d+'°';},{priority:2,anchor:[0,1.62,0]});
  tag?.(det.body,()=>{const d=getState().detectorDeg;return d===null?'':t(['Màn','Detector'])+' '+d+'°';},{priority:3,anchor:[0,1.45,0]});
  function paint(s) {
    buttons.forEach(set=>set(s));
    const hasMirror=s.mirrorDeg!==null, hasDetector=s.detectorDeg!==null;
    mirror.visible=hasMirror;
    det.body.visible=hasDetector;
    const angle=s.mirrorDeg??0, heading=s.detectorDeg??0;
    mirror.rotation.y=-angle*rad;
    det.body.position.copy(point(sensorR,heading,0));
    det.body.rotation.y=Math.PI-heading*rad;
    const center=point(0,0);
    fixedSource.led(s.lightOn?amber:lampOff);
    const ready=!!measureReflection(s);
    det.led(ready?cyan:lampOff);
    incident(vec(-2.86,beamY,zp),hasMirror?center:vec(3.5,beamY,zp),s.lightOn?.87:0,amber);
    const d=reflectedDirection(angle);
    const aim=Math.atan2(d.y,-d.x)/rad;
    reflected(center,point(ready?sensorR-.20:sensorR+.17,aim),s.lightOn&&hasMirror?.93:0,cyan);
    normal(point(0,0,.325),point(1.7,angle,.325),hasMirror?.77:0,0x9ebccc);
  }
  return {view:{target:[0,.56,0],position:[-1.4,6.2,8.2]},paint};
}

function snellBench(api,tir) {
  const {getState,t,tag}=api;
  const a=opticsWorkshop(api,8.65,6.85);
  const {group,vec,unit,box,metal,silver}=a;
  const y=1.075, zp=-.38, sourceR=2.66, detectorR=2.47;
  const key=tir?'reflectedDeg':'transmittedDeg';
  const field=(x,z)=>(r,d,h=y)=>vec(x*r*Math.sin(d*rad),h,zp+z*r*Math.cos(d*rad));
  const from=field(-1,-1), across=field(1,1), back=field(1,-1), detector=tir?back:across;
  const angle=(x,z,p)=>clamp(Math.round(Math.atan2(x*p.x,z*(p.z-zp))/rad),0,x===1&&!tir?90:85);
  const swatches={air:0x536f80,water:0x2190aa,glass:0x447c72};
  const nearer=metal(swatches.air,{transparent:true,opacity:.49,depthWrite:false});
  const farther=metal(swatches.water,{transparent:true,opacity:.43,depthWrite:false});
  box(group,nearer,7.42,.09,2.95,0,.279,zp-1.477);
  box(group,farther,7.42,.09,2.92,0,.279,zp+1.462);
  box(group,silver,7.45,.016,.027,0,.334,zp);
  for (let n=-12;n<=12;n++) box(group,silver,.012,.016,.091,0,.337,zp+n*.21);
  arc(a,from,0,85,sourceR,{height:.34});
  arc(a,detector,0,tir?85:90,detectorR,{height:.34});
  const source=lamp(a,'ray source');
  const lightGrip=unit('source grip',source.body);
  const emitterGrip=.49;
  box(lightGrip,a.gold,.64,.14,.61,0,emitterGrip+.195,0);
  const det=sensor(a,'refraction receiver');
  const receiveGrip=unit('detector handle',det.body);
  box(receiveGrip,a.cyan,.50,.14,.51,0,emitterGrip,0);
  const drive=(field,value)=>paint({...getState(),[field]:value});
  rotary(a,'snell-source',lightGrip,from,sourceR,emitterGrip,p=>angle(-1,-1,p),()=>getState().sourceDeg,
    value=>({type:'aim',tool:'sourceDeg',angle:value}),value=>drive('sourceDeg',value))([0,30,35,50,60,85]);
  rotary(a,'snell-detector',receiveGrip,detector,detectorR,emitterGrip,p=>angle(1,tir?-1:1,p),()=>getState()[key],
    value=>({type:'aim',tool:key,angle:value}),value=>drive(key,value))([0,19,35,50,60,tir?85:90]);
  const collector=unit('semicircular power receiver');
  const disc=a.cylinder(collector,metal(0x3c8c89,{transparent:true,opacity:.73}),.62,.15,0,.42,zp+.50);
  disc.scale.z=.71;
  const meter=a.label(collector,1.02,.4,0,.51,zp+.51);
  const buttons=controls(a,getState,[
    ['snell-fit-source',['Gắn đèn','Fit source'],'mount-source',s=>s.sourceDeg!==null],
    ['snell-fit-detector',['Gắn màn','Fit detector'],'mount-detector',s=>s[key]!==null],
    ...(tir?[['snell-fit-collector',['Gắn bộ thu','Fit receiver'],'mount-collector',s=>s.collector]]:[]),
    ['snell-power',['Đèn','Light'],'light',s=>s.light]
  ],2.91);
  const incidence=a.ray(.023), reflected=a.ray(.023), transmitted=a.ray(.024);
  const center=from(0,0);
  const pct=localized(t,1);
  tag?.(source.body,()=>{const n=getState().sourceDeg;return n===null?'':t(['Tới','Incident'])+' '+n+'°';},{priority:3,anchor:[0,1.72,0]});
  tag?.(det.body,()=>{const n=getState()[key];return n===null?'':t(['Màn','Detector'])+' '+n+'°';},{priority:3,anchor:[0,1.54,0]});
  function pose(object,vector,dy,inward) {
    object.position.set(vector.x,dy,vector.z);
    object.rotation.y=Math.atan2(vector.z-zp,-vector.x)+(inward?0:Math.PI);
  }
  function paint(s) {
    buttons.forEach(set=>set(s));
    nearer.color.setHex(swatches[s.from]);
    farther.color.setHex(swatches[s.to]);
    source.body.visible=s.sourceDeg!==null;
    det.body.visible=s[key]!==null;
    collector.visible=tir&&s.collector;
    const d=s.sourceDeg??0, reading=s[key]??0;
    pose(source.body,from(sourceR,d),-.195,true);
    pose(det.body,detector(detectorR,reading),0,false);
    const rays=interfaceRays(snellMaterials[s.from].index,snellMaterials[s.to].index,d);
    const active=s.light&&s.sourceDeg!==null;
    const hit=det.body.visible&&active&&(tir?rays.reflection:rays.transmission)>0 &&
      Math.abs(reading-(tir?d:rays.exitDeg))<=1;
    source.led(active?amber:lampOff);
    det.led(hit?cyan:lampOff);
    meter(active&&collector.visible?pct.format(rays.transmission*100)+'%':'—');
    incidence(from(sourceR-.45,d),center,active?.87:0,amber);
    reflected(center,back(tir&&hit?detectorR-.21:detectorR+.15,d),active&&rays.reflection>0?.23+.71*rays.reflection:0,cyan);
    transmitted(center,across(!tir&&hit?detectorR-.21:detectorR+.15,rays.exitDeg??0),active&&rays.transmission>0?.25+.68*rays.transmission:0,0x82deff);
  }
  return {view:{target:[0,.54,-.19],position:[-1.2,7,8.8]},paint};
}

export const mountRefraction3D=api=>snellBench(api,false);
export const mountTir3D=api=>snellBench(api,true);

function imageButtons(a,getState,t,isMirror) {
  const name=isMirror?['Gương','Mirror']:['Lăng kính','Prism'];
  return controls(a,getState,[
    ['image-source',['Nguồn','Source'],()=>({type:'fit',part:'source'}),s=>s.source],
    ['image-optic',name,()=>({type:'fit',part:'optic'}),s=>s.optic],
    ['image-detector',['Dụng cụ đo','Receiver'],()=>({type:'fit',part:'detector'}),s=>s.detector],
    ['image-power',['Đèn','Light'],'power',s=>s.lit],
    ['image-read',['Đọc số','Read'],'read']
  ],2.00);
}

export function mountSphericalMirror3D(api) {
  const {getState,t,tag}=api;
  const a=opticsWorkshop(api,8.5,4.78);
  const {THREE,group,vec,unit,mesh,box,cylinder,dark,silver}=a;
  const mirrorX=.18, y=1.47, mmScale=.0295;
  const x=cm=>mirrorX-mmScale*cm;
  const aperture=.48;
  a.rail(-3.78,3.24);
  a.rail(-3.78,3.24,1.07);
  const focal=a.slot('mirror foot',mirrorX,0);
  const optic=unit('spherical mirror',focal);
  cylinder(optic,silver,.11,.72,0,.7,0);
  cylinder(optic,dark,aperture+.05,.035,0,y,0).rotateZ(Math.PI/2);
  const profile=(sign)=>Array.from({length:18},(_,i)=>{
    const r=i/17*aperture;
    return new THREE.Vector2(r,sign*.15*(r/aperture)**2);
  });
  const polish=a.metal(0x9bd6e1,{side:THREE.DoubleSide,roughness:.14,metalness:.68});
  const concave=mesh(optic,new THREE.LatheGeometry(profile(1),44),polish,0,y,0);
  const convex=mesh(optic,new THREE.LatheGeometry(profile(-1),44),polish,0,y,0);
  concave.rotation.z=convex.rotation.z=Math.PI/2;

  const object=unit('luminous target slide');
  box(object,dark,.42,.11,.62,0,.43,.05);
  const objectGrip=unit('target handle',object);
  box(objectGrip,a.gold,.47,.16,.45,0,.53,-.37);
  cylinder(object,silver,.067,.75,0,.83,0);
  const ink=a.metal(0xe5a83d,{emissive:0x573206,emissiveIntensity:.55});
  const stem=cylinder(object,ink,.032,1,0,y,0);
  const tip=mesh(object,new THREE.ConeGeometry(.080,.135,18),ink,0,y,0);

  const detector=unit('image measurement slide');
  box(detector,dark,.51,.108,1.56,0,.43,.48);
  const detGrip=unit('screen carriage handle',detector);
  box(detGrip,a.cyan,.46,.17,.45,0,.53,1.07);
  const screen=unit('focus screen',detector);
  const pin=unit('parallax pin',detector);
  const panel=a.metal(0xa4bec4,{transparent:true,opacity:.60,depthWrite:false});
  box(screen,panel,.077,1.98,1.24,0,y,0);
  for (const z of [-.64,.64]) box(screen,dark,.10,2.03,.041,0,y,z);
  for (const offset of [-.99,.99]) box(screen,silver,.10,.041,1.29,0,y+offset,0);
  const pinFinish=a.metal(0x43bba8);
  cylinder(pin,pinFinish,.054,.68,0,.75,0);
  mesh(pin,new THREE.ConeGeometry(.072,.16,14),pinFinish,0,1.14,0);
  const imageInk=a.metal(0x62fae1,{emissive:0x24b5ba,emissiveIntensity:.6});
  const stripe=unit('resolved image',detector);
  const trace=cylinder(stripe,imageInk,.037,1,-.069,y,0);
  const arrow=mesh(stripe,new THREE.ConeGeometry(.079,.12,16),imageInk,-.069,y,0);
  const opticY=.53;
  function slide(grip,id,field,min,max,z) {
    a.drag(grip,id,new THREE.Plane(vec(0,1,0),-opticY),p=>{
      const s=getState();
      const bounds=field==='objectTenth'?[min,max]:s.positionTenth>0?[10,max]:[min,-10];
      return clamp(Math.round((mirrorX-p.x)/mmScale*10),...bounds);
    },()=>getState()[field],field,value=>paint({...getState(),[field]:value,read:false}));
    for(const mark of field==='objectTenth'?[10,20,40,80]:[-20,-10,20,40,60,120]) {
      a.anchor(id+'-'+mark,x(mark),opticY,z);
    }
  }
  slide(objectGrip,'spherical-object','objectTenth',80,800,-.37);
  slide(detGrip,'spherical-screen','positionTenth',-1000,1200,1.07);
  const buttons=imageButtons(a,getState,t,true);
  const switchDetector=a.button('spherical-pin',['Đổi màn/kim','Screen / pin'],3.02,-1.76,()=>({type:'instrument',value:getState().positionTenth>0?-1:1}));
  const incident=[a.ray(.016),a.ray(.016),a.ray(.016)];
  const reflected=[a.ray(.017),a.ray(.017),a.ray(.017)];
  const reversed=[a.ray(.009),a.ray(.009),a.ray(.009)];
  const format=localized(t,1);
  tag?.(object,()=>t(['Vật','Object'])+' '+format.format(getState().objectTenth/10)+' cm',{priority:2,anchor:[0,2.10,0]});
  tag?.(detector,()=>t(getState().positionTenth>0?['Màn','Screen']:['Kim','Pin'])+' '+format.format(getState().positionTenth/10)+' cm',{priority:3,anchor:[0,2.53,0]});
  function paint(s) {
    buttons.forEach(set=>set(s));
    object.visible=s.source;
    optic.visible=s.optic;
    detector.visible=s.detector;
    concave.visible=s.focalCm>0;
    convex.visible=s.focalCm<0;
    screen.visible=s.positionTenth>0;
    pin.visible=!screen.visible;
    switchDetector(pin.visible&&s.detector);
    const g=mirrorGeometry(s);
    object.position.x=x(g.distance);
    detector.position.x=x(s.positionTenth/10);
    const heightScale=Math.min(.078,.86/Math.max(10,Math.abs(g.imageHeight??0)));
    const h=g.height*heightScale;
    stem.scale.y=h;
    stem.position.y=y+h/2;
    tip.position.y=y+h+.049;
    const hImage=(g.imageHeight??0)*heightScale;
    stripe.visible=s.lit&&s.optic&&s.detector&&s.source&&g.image!==null&&Math.abs(s.positionTenth/10-g.image)<=.25;
    trace.scale.y=Math.abs(hImage);
    trace.position.y=y+hImage/2;
    arrow.position.y=y+hImage;
    arrow.rotation.z=hImage<0?Math.PI:0;
    const active=s.lit&&s.source&&s.optic;
    const objectTop=vec(object.position.x,y+h,0);
    for (let i=0;i<incident.length;i++) {
      const v=(i-1)*.27, bounce=vec(mirrorX,y+v,0);
      incident[i](objectTop,bounce,active?.74:0,amber);
      const slope=g.image===null?-h/g.distance:(hImage-v)/g.image;
      const extrapolate=d=>vec(x(d),y+v+slope*d,0);
      const end=s.detector&&screen.visible?s.positionTenth/10:120;
      const floor=.30, ceiling=2.92;
      const near=extrapolate(end);
      const safe=slope===0?end:clamp((clamp(near.y,floor,ceiling)-y-v)/slope,0,end);
      reflected[i](bounce,extrapolate(safe),active?.80:0,cyan);
      reversed[i](bounce,extrapolate(Math.max(-100,g.image??0)),active&&g.image<0?.47:0,0xa4b5d0);
    }
  }
  return {view:{target:[0,.88,.12],position:[-2.0,4.25,9.5]},paint};
}

export function mountPrism3D(api) {
  const {THREE,getState,t,tag}=api;
  const a=opticsWorkshop(api,8.5,4.85);
  const {group,vec,unit,mesh,box,silver,dark}=a;
  const y=1.075, gripY=.49, entry=vec(-1.28,y,.36), prismRadius=.93, armR=2.08;
  const step=(pivot,r,d,h=pivot.y)=>vec(pivot.x+r*Math.cos(d*rad),h,pivot.z-r*Math.sin(d*rad));
  const source=lamp(a,'spectral source');
  source.body.position.set(-3.29,-.195,entry.z);
  const optic=unit('prism mount');
  optic.position.set(entry.x,0,entry.z);
  a.cylinder(optic,dark,.63,.14,0,.39,0);
  a.cylinder(optic,silver,.091,.55,0,.69,0);
  const cap=a.metal(0x82c5eb,{transparent:true,opacity:.59,roughness:.14,side:THREE.DoubleSide,depthWrite:false});
  const crystal=mesh(optic,new THREE.BufferGeometry(),cap);
  const edges=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x73cadf}));
  optic.add(edges);
  const disc=unit('prism rotation handle',optic);
  const offset=38;
  const knob=mesh(disc,new THREE.SphereGeometry(.15,20,14),a.gold,0,gripY,0);
  const rod=box(disc,silver,prismRadius,.038,.059,0,gripY-.03,0);
  const detector=sensor(a,'prism receiver');
  const grip=unit('prism detector grip',detector.body);
  box(grip,a.cyan,.50,.17,.49,0,gripY,0);
  const protractor=unit('prism detector arc');
  const path=new THREE.CatmullRomCurve3(Array.from({length:111},(_,theta)=>step(vec(),armR,theta,.36)));
  mesh(protractor,new THREE.TubeGeometry(path,72,.027,8,false),silver);
  for(let theta=0;theta<=110;theta+=5) {
    const tick=step(vec(),armR+.084,theta,.377);
    const mark=box(protractor,silver,theta%10===0?.18:.093,.01,.016,tick.x,tick.y,tick.z);
    mark.rotation.y=theta*rad;
  }
  const receiverTargets=new Map();
  for(const theta of [0,25,28,30,55,70,110]) receiverTargets.set(theta,a.anchor('prism-detector-'+theta,0,gripY,0));

  function exitGeometry(s) {
    const trace=prismTrace(s);
    const incidence=trace.incidence, normal=incidence-s.apexDeg;
    const apex=step(entry,-.45,incidence+90);
    const relative=(apex.x-entry.x)*Math.cos(normal*rad)-(apex.z-entry.z)*Math.sin(normal*rad);
    const exit=step(entry,relative/Math.cos(trace.second*rad),incidence-trace.first);
    return {trace,exit};
  }
  const angle=(p,c)=>Math.atan2(c.z-p.z,p.x-c.x)/rad;
  const drive=(field,value)=>paint({...getState(),[field]:value});
  const rotaryAngle=(p,c,shift,max)=>clamp(Math.round((angle(p,c)-shift)*10),0,max);
  const plane=new THREE.Plane(vec(0,1,0),-gripY);
  a.drag(knob,'prism-angle',plane,p=>rotaryAngle(p,entry,offset,895),()=>getState().incidenceTenth,
    'incidenceTenth',v=>drive('incidenceTenth',v));
  for(const theta of [0,39,40,60,89.5]) {
    const p=step(entry,prismRadius,theta+offset,gripY);
    a.anchor('prism-angle-'+theta,p.x,p.y,p.z);
  }
  a.drag(grip,'prism-detector',plane,p=>rotaryAngle(p,exitGeometry(getState()).exit,0,1100),()=>getState().detectorTenth,
    'detectorTenth',v=>drive('detectorTenth',v));
  const buttons=imageButtons(a,getState,t,false);
  const warm=a.button('prism-red',['Đỏ','Red'],-2.97,-1.83,()=>({type:'color',value:'red'}));
  const cool=a.button('prism-violet',['Tím','Violet'],-1.52,-1.83,()=>({type:'color',value:'violet'}));
  const incident=a.ray(.025), refracted=a.ray(.024), emerge=a.ray(.028), internal=a.ray(.014);
  const format=localized(t,1);
  tag?.(optic,()=>t(['Góc tới','Incidence'])+' '+format.format(getState().incidenceTenth/10)+'°',{priority:2,anchor:[0,1.92,0]});
  tag?.(detector.body,()=>t(['Đầu dò','Detector'])+' '+format.format(getState().detectorTenth/10)+'°',{priority:3,anchor:[0,1.53,0]});
  let lastApex;
  function changeCrystal(A) {
    if(lastApex===A) return;
    lastApex=A;
    const v=vec();
    const apex=step(v,-.45,90), top=step(v,.45,90), base=step(apex,1.43,90-A);
    const shape=new THREE.Shape();
    shape.moveTo(apex.x,-apex.z);
    shape.lineTo(top.x,-top.z);
    shape.lineTo(base.x,-base.z);
    shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.77,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    geometry.translate(0,y-.385,0);
    crystal.geometry.dispose();
    edges.geometry.dispose();
    crystal.geometry=geometry;
    edges.geometry=new THREE.EdgesGeometry(geometry);
  }
  function paint(s) {
    buttons.forEach(set=>set(s));
    warm(s.color==='red');
    cool(s.color==='violet');
    source.body.visible=s.source;
    optic.visible=s.optic;
    detector.body.visible=s.detector;
    protractor.visible=s.detector;
    const {trace,exit}=exitGeometry(s);
    changeCrystal(s.apexDeg);
    optic.rotation.y=trace.incidence*rad;
    const local=step(vec(),prismRadius,offset,gripY);
    knob.position.copy(local);
    rod.position.set(local.x/2,gripY-.03,local.z/2);
    rod.rotation.y=offset*rad;
    protractor.position.set(exit.x,0,exit.z);
    for(const [theta,target] of receiverTargets) target.position.copy(step(exit,armR,theta,gripY));
    const direction=s.detectorTenth/10;
    detector.body.position.copy(step(exit,armR,direction,0));
    detector.body.rotation.y=direction*rad;
    const lit=s.source&&s.lit;
    const color=s.color==='red'?0xff755c:0xca86ff;
    source.led(lit?color:lampOff);
    const hit=trace.delta!==null&&Math.abs(trace.delta-direction)<=.35;
    detector.led(lit&&s.optic&&hit?color:lampOff);
    incident(vec(-2.84,y,entry.z),s.optic?entry:vec(2.62,y,entry.z),lit?.84:0,color);
    refracted(entry,exit,lit&&s.optic?.78:0,color);
    emerge(exit,step(exit,hit?armR-.22:armR+.10,trace.delta??0),lit&&s.optic&&trace.delta!==null?.90:0,color);
    const reflectedHeading=trace.incidence-s.apexDeg+180+trace.second;
    internal(exit,step(exit,.35,reflectedHeading),lit&&s.optic&&trace.delta===null?.84:0,color);
  }
  return {view:{target:[0,.58,-.27],position:[-1.35,6.2,8.75]},paint};
}

export function mountGratingResolution3D(api) {
  const {getState,t,tag,THREE}=api;
  const a=opticsWorkshop(api,8.56,5.05);
  const {group,vec,unit,mesh,box,silver,dark}=a;
  const y=1.075, gx=-.96, gz=.09, sourceX=-3.20, gripY=.49, radius=3.01;
  const point=(r,deg,h=y)=>vec(gx+r*Math.cos(deg*rad),h,gz-r*Math.sin(deg*rad));
  const light=lamp(a,'two-line source');
  light.body.position.set(sourceX,-.195,gz);
  a.rail(-3.55,gx+.42,gz);
  const grating=unit('narrow-line grating');
  grating.position.set(gx,0,gz);
  a.opticalStand(grating);
  box(grating,dark,.11,.94,1.26,0,y,0);
  box(grating,a.metal(0x55b37a),.116,.73,1.11,0,y,0);
  for(let i=-14;i<=14;i++) box(grating,silver,.120,.73,.007,0,y,i*.035);
  const blades=[-1,1].map(sign=>({sign,mesh:box(grating,dark,.125,.76,.30,0,y,0)}));
  const maskGrip=unit('slit mask slider',grating);
  const maskZ=1.03;
  box(maskGrip,a.gold,.44,.17,.41,0,gripY,maskZ);
  const maskX=slits=>-1.10+(slits-100)/1900*2.14;
  for (const n of [100,500,1000,2000]) {
    a.anchor('grating-mask-'+n,gx+maskX(n),gripY,gz+maskZ);
    box(group,silver,.015,.013,.27,gx+maskX(n),.374,gz+maskZ);
  }
  box(grating,silver,2.20,.041,.11,-.03,.35,maskZ);
  box(grating,silver,.076,.041,maskZ,0,.352,maskZ/2);
  const drive=(field,value)=>paint({...getState(),[field]:value,read:false});
  a.drag(maskGrip,'grating-mask',new THREE.Plane(vec(0,1,0),-gripY),p=>
    clamp(Math.round((100+(p.x-gx+1.10)*1900/2.14)/100)*100,100,2000),()=>getState().slits,'slits',v=>drive('slits',v));

  arc(a,point,0,65,radius);
  const receiver=sensor(a,'spectrograph head');
  const grip=unit('spectrograph slide',receiver.body);
  box(grip,a.cyan,.51,.17,.54,0,gripY,0);
  rotary(a,'grating-detector',grip,point,radius,gripY,p=>
    clamp(Math.round(Math.atan2(gz-p.z,p.x-gx)/rad*10),0,650),()=>getState().angleTenth,
    'angleTenth',v=>drive('angleTenth',v))([0,16,33,56,65]);
  const display=unit('zoomed line spectrum monitor');
  display.position.set(2.78,0,.98);
  box(display,dark,1.47,.91,.34,0,1.10,0);
  box(display,a.cyan,.66,.11,.47,0,.55,0);
  const screen=a.graphic(display,1.35,.75,[0,1.11,.174],[0,0,0]);
  const caption=a.label(display,1.39,.31,0,1.567,.013);
  const buttons=controls(a,getState,[
    ['grating-fit',['Cách tử','Grating'],'plate',s=>s.plate],
    ['grating-fit-receiver',['Đầu thu','Receiver'],'detector',s=>s.detector],
    ['grating-light',['Đèn','Light'],'light',s=>s.lit],
    ['grating-read',['Đọc phổ','Read'],'read']
  ],2.07);
  const input=a.ray(.027);
  const orders=[1,2,3].map(order=>({order,ray:a.ray(.018)}));
  const picked=a.ray(.027);
  tag?.(grating,()=>getState().slits+' '+t(['khe','lines']),{priority:2,anchor:[0,1.75,0]});
  const angleFormat=localized(t,1);
  tag?.(receiver.body,()=>angleFormat.format(getState().angleTenth/10)+'°',{priority:3,anchor:[0,1.55,0]});
  let previous;
  function paint(s) {
    buttons.forEach(update=>update(s));
    grating.visible=s.plate;
    receiver.body.visible=s.detector;
    display.visible=s.detector;
    maskGrip.position.x=maskX(s.slits);
    const halfOpening=.085+.43*s.slits/2000;
    for(const blade of blades) {
      blade.mesh.scale.z=.55-halfOpening;
      blade.mesh.position.z=blade.sign*(.55+halfOpening)/2;
    }
    receiver.body.position.copy(point(radius,s.angleTenth/10,0));
    receiver.body.rotation.y=s.angleTenth/10*rad;
    light.led(s.lit?0xc0ffa2:lampOff);
    const hit=gratingSignal(s);
    receiver.led(hit?0xc0ffa2:lampOff);
    input(vec(sourceX+.45,y,gz),s.plate?point(0,0):point(3.32,0),s.lit?.83:0,0xb7fb87);
    for(const {ray,order} of orders) ray(point(0,0),point(radius+.12,gratingOrderAngle(order)),
      s.lit&&s.plate&&order!==s.order?.23:0,0x82e699);
    picked(point(0,0),point(hit?radius-.21:radius+.10,gratingOrderAngle(s.order)),s.lit&&s.plate?.91:0,0xa3f57f);
    const value=hit?gratingResult(s):null;
    caption(value?(value.resolved?t(['Phân giải','Resolved']):t(['Vạch chồng','Overlapping'])):'m = '+s.order);
    const key=JSON.stringify([hit,s.slits,s.order,s.differenceTicks]);
    if(key!==previous) {
      previous=key;
      drawGratingSpectrum(screen.ctx,screen.canvas.width,screen.canvas.height,s);
      screen.refresh();
    }
  }
  return {view:{target:[0,.63,-.10],position:[-.90,5.78,9.4]},paint};
}
