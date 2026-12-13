import {
  minSlabTrack, maxSlabTrack, slabExpected, shiftTarget, minDepthTrack, maxDepthTrack, depthFocus
} from './refraction-rail-practice.js?v=102';
import {fresnelRay} from './brewster-practice.js?v=102';

const rad = Math.PI/180;
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const desk = 0x3b5564;
const trim = 0x1b2f3e;
const blue = 0x456fbb;
const amber = 0xfda42e;
const teal = 0x199b88;
const silver = 0xc1d7d9;
const warmRay = 0xffbd58;
const coolRay = 0x60ddff;

function tools({THREE,group,t,register,dispatch,tag}, width, length) {
  const material = (color, options = {}) => new THREE.MeshStandardMaterial({color,roughness:.55,...options});
  const base = new THREE.BoxGeometry(1,1,1);
  const tube = new THREE.CylinderGeometry(1,1,1,24);
  const railMaterial = material(silver,{metalness:.22,roughness:.39});
  const dark = material(trim);
  const copper = material(0xdba46e,{metalness:.33,roughness:.43});
  const white = material(0xe1eff1,{roughness:.7});
  const vec = (x,y,z) => new THREE.Vector3(x,y,z);
  function mesh(parent, geometry, mat, x, y, z) {
    const object = new THREE.Mesh(geometry,mat);
    object.position.set(x,y,z);
    object.castShadow = !mat.transparent;
    object.receiveShadow = !mat.transparent;
    parent.add(object);
    return object;
  }
  function box(parent, mat, w,h,d,x,y,z) {
    const item = mesh(parent,base,mat,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function cylinder(parent,mat,r,h,x,y,z) {
    const item = mesh(parent,tube,mat,x,y,z);
    item.scale.set(r,h,r);
    return item;
  }
  function unit(name) {
    const item = new THREE.Group();
    item.name = name;
    group.add(item);
    return item;
  }
  function label(parent,w,d,x,y,z,{ink='#defff9',paper='#163440',top=true,mobile} = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = Math.max(64,Math.round(320*d/w));
    const context = canvas.getContext('2d');
    if (!context) return () => {};
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
    const plate = mesh(parent,new THREE.PlaneGeometry(w,d),mat,x,y,z);
    plate.castShadow = false;
    plate.receiveShadow = false;
    if (top) plate.rotation.x = -Math.PI/2;
    let previous;
    let words;
    if(mobile)tag?.(plate,()=>words&&mobile+' · '+words,{priority:2});
    return (text, color=ink) => {
      const key = text+'|'+color;
      if (previous===key) return;
      previous=key;
      words=text;
      context.fillStyle=paper;
      context.fillRect(0,0,canvas.width,canvas.height);
      context.fillStyle=color;
      context.font='700 '+Math.round(canvas.height*.61)+'px "Be Vietnam Pro",system-ui,sans-serif';
      context.textAlign='center';
      context.textBaseline='middle';
      context.fillText(text,canvas.width/2,canvas.height*.52,canvas.width*.93);
      texture.needsUpdate=true;
    };
  }
  function segment(color,{radius=.024,opacity=1,variable=false}={}) {
    const mat=new THREE.MeshBasicMaterial({color,transparent:variable||opacity<1,opacity,toneMapped:false,depthWrite:false});
    const ray=mesh(group,tube,mat,0,0,0);
    ray.castShadow = false;
    ray.receiveShadow = false;
    const up=vec(0,1,0);
    return (from,to,signal=1) => {
      ray.visible=Boolean(from && to && signal>0) && from.distanceToSquared(to)>.000001;
      if (!ray.visible) return;
      mat.opacity=opacity*signal;
      const direction=to.clone().sub(from);
      ray.position.copy(from).addScaledVector(direction,.5);
      ray.quaternion.setFromUnitVectors(up,direction.clone().normalize());
      ray.scale.set(radius,direction.length(),radius);
    };
  }
  function rail(x1,x2,y,z,step=10) {
    const bar=box(group,railMaterial,x2-x1,.075,.2,(x1+x2)/2,y,z);
    for (let i=0;i<=step;i++) {
      box(group,dark,.025,.01,i%5===0?.22:.12,x1+(x2-x1)*i/step,y+.04,z);
    }
    return bar;
  }
  function button(id,caption,x,z,color, action=id) {
    const plate=unit(id);
    plate.position.set(x,0,z);
    box(plate,dark,1.08,.11,.43,0,.25,0);
    const buttonMaterial=material(color);
    const surface=box(plate,buttonMaterial,1.01,.11,.38,0,.335,0);
    label(plate,.94,.255,0,.393,0)(t(caption));
    register(plate,{id,up:(_,drag)=>{if (!drag.moved) dispatch(typeof action==='string'?{type:action}:action);}});
    return active => {
      surface.position.y=active?.295:.335;
      surface.material.emissive.setHex(active?color:0);
      surface.material.emissiveIntensity=active?.25:0;
    };
  }
  function lamp(color=amber) {
    const holder=unit('ray box');
    box(holder,dark,.61,.13,.78,0,.36,0);
    box(holder,material(color,{roughness:.37}),.56,.5,.71,0,.63,0);
    const emitter = new THREE.MeshBasicMaterial({color:0x7d9da8,toneMapped:false});
    box(holder,dark,.35,.28,.045,0,.72,.37);
    box(holder,emitter,.17,.14,.052,0,.72,.4);
    return {holder,emitter};
  }
  function detector() {
    const body=unit('photometer');
    box(body,dark,.50,.13,.66,0,.40,0);
    box(body,material(teal,{roughness:.38}),.47,.43,.54,0,.65,0);
    box(body,dark,.29,.24,.065,0,.72,-.285);
    const face = new THREE.MeshBasicMaterial({color:0xa0bdc3,toneMapped:false});
    box(body,face,.15,.13,.072,0,.72,-.32);
    return {body,face,display:label(body,.42,.22,0,.87,.02)};
  }

  box(group,dark,width,.28,length,0,.015,0);
  box(group,material(desk,{roughness:.87}),width-.10,.12,length-.10,0,.195,0);
  for (const x of [-1,1]) for (const z of [-1,1]) {
    cylinder(group,copper,.052,.025,x*(width/2-.21),.27,z*(length/2-.21));
  }
  return {material,box,cylinder,unit,label,segment,rail,button,lamp,detector,vec,railMaterial,dark,copper,white};
}

function sliding(api, object, id, type, plane, getValue, fromPoint, limit, visual) {
  const {getState,dispatch,register} = api;
  let start=0,first=0;
  function next(point) { return limit(Math.round(start+fromPoint(point)-first),getState()); }
  register(object,{
    id,plane,
    down(point) {
      start=getValue(getState());
      first=fromPoint(point);
    },
    move(point) { visual(next(point)); },
    up(point,{moved}) {
      if (moved && getValue(getState())===start) {
        const value=next(point);
        if (value!==start) dispatch({type,value});
      }
      visual(null);
    },
    cancel() { visual(null); }
  });
}

const slabView={position:[-3.65,8.5,9],target:[0,.40,0]};
const slabX=-1.85, slabZ=-1.6, slabDetectorZ=2.14;
function slabUnits(state,beam) {
  const thickness=state.thicknessTicks/100;
  const angle=state.angleDeg*rad;
  const exitZ=thickness*Math.cos((state.angleDeg-beam.refracted)*rad)/Math.cos(beam.refracted*rad);
  return Math.min(1.9,5.51/(maxSlabTrack(state)/100),2.82/exitZ,2.5/Math.max(.3,thickness*Math.sin(angle)));
}

export function mountSlab3D(api) {
  const {THREE,group,getState,dispatch,t,register} = api;
  const kit=tools(api,8.6,6.7);
  const {box,unit,material,vec} = kit;
  const {holder:source,emitter}=kit.lamp();
  source.position.set(slabX,0,-2.73);
  register(source,{id:'ray-box',up:(_,meta)=>{if(!meta.moved)dispatch({type:'power'});}});
  const {body:detector,face,display:detectorDisplay}=kit.detector();
  detector.position.z=slabDetectorZ;
  const assembly=unit('parallel-sided slab');
  const glass=material(0x7ed1e1,{transparent:true,opacity:.50,depthWrite:false,roughness:.32});
  const optic=box(assembly,glass,1,1,1,0,.76,0);
  const mounts=[-.47,.47].map(sign=>box(assembly,kit.railMaterial,.11,.12,1,sign,.32,0));
  const insert=kit.button('slab-seat',['Bản kính','Slab'],2.5,-2.62,blue,'insert');
  const reference=kit.button('slab-zero',['Đặt mốc','Zero'],.95,2.82,blue,'zero');
  const measure=kit.button('slab-read',['Đọc số','Read'],2.36,2.82,teal,'read');
  const detectMount=kit.button('slab-detector-mount',['Đầu dò','Detector'],1.1,-2.62,teal,'detector');
  const laserMount=kit.button('slab-source-mount',['Đèn tia','Ray box'],-.03,-2.62,amber,'laser');
  kit.rail(-3.1,3.81,.40,slabDetectorZ+.32,20);
  box(group,kit.white,.029,.033,.36,slabX,.46,slabDetectorZ+.21);
  const zeroMark=box(group,kit.white,.065,.065,.055,slabX,.73,slabDetectorZ);
  register(zeroMark,{id:'slab-zero-mark'});
  const railLabel=kit.label(group,1.05,.25,slabX-.7,.258,2.81,{mobile:t(['Độ dời','Displacement'])});
  railLabel(t(['Vạch chuẩn','Reference']));
  const incoming=kit.segment(warmRay);
  const bent=kit.segment(coolRay);
  const exitRay=kit.segment(warmRay);
  const normal=kit.segment(0xc6e6ed,{radius:.012,opacity:.62});
  const locale=new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:2,maximumFractionDigits:2});
  let preview=null;

  function paint(s) {
    const beam=slabExpected(s), scale=slabUnits(s,beam);
    const i=s.angleDeg*rad, refracted=beam.refracted*rad;
    const thickness=s.thicknessTicks/100*scale;
    const path=thickness/Math.cos(refracted);
    const front=vec(slabX,.72,slabZ);
    const out=vec(slabX+Math.sin(i-refracted)*path,.72,slabZ+Math.cos(i-refracted)*path);
    const midpoint=vec(Math.sin(i),0,Math.cos(i));
    const ticks=clamp(preview??s.trackTicks,minSlabTrack,maxSlabTrack(s));
    detector.position.x=slabX+scale*ticks/100;
    detector.visible=s.detector;
    source.visible=s.laser;
    emitter.color.setHex(s.lit?0xffda76:0x7d9da8);
    const hit=s.lit && ticks===(s.inserted?shiftTarget(s):0);
    face.color.setHex(hit?0xa4ffda:0xb8d3da);
    detectorDisplay(locale.format(ticks/100)+' cm',hit?'#a4ffda':'#e4f2f6');
    const span=Math.max(1.75,2*(thickness*Math.tan(refracted)+.20));
    optic.scale.set(span,.83,Math.max(.026,thickness));
    mounts.forEach((shoe,index)=>{
      shoe.position.x=(index===0?-.5:.5)*span;
      shoe.scale.z=Math.max(.17,thickness+.16);
    });
    assembly.position.copy(front).addScaledVector(midpoint,thickness/2);
    assembly.position.y=0;
    assembly.rotation.y=i;
    assembly.visible=s.inserted;
    normal(s.inserted?front.clone().addScaledVector(midpoint,-.64):null,front.clone().addScaledVector(midpoint,.76));
    incoming(s.lit?vec(slabX,.72,-2.32):null,s.inserted?front:vec(slabX,.72,slabDetectorZ-.29));
    bent(s.lit&&s.inserted?front:null,out);
    exitRay(s.lit&&s.inserted?out:null,vec(out.x,.72,slabDetectorZ-.29));
    insert(s.inserted);
    reference(s.zeroed);
    measure(s.read);
    detectMount(s.detector);
    laserMount(s.laser);
  }

  sliding(api,detector,'slab-detector','trackTicks',new THREE.Plane(vec(0,1,0),-.70),
    s=>s.trackTicks,
    point=>point.x*100/slabUnits(getState(),slabExpected(getState())),
    (value,s)=>clamp(value,minSlabTrack,maxSlabTrack(s)),value=>{
      preview=value;
      paint(getState());
    });
  return {paint,view:slabView};
}

const depthView={position:[3.2,5.8,9.1],target:[0,1.88,0]};
const tankX=-1.12,targetZ=.10,waterTop=2.2;
const focusTop=4.34,focusTravel=1.47;

export function mountDepth3D(api) {
  const {THREE,group,getState,dispatch,t,register} = api;
  const kit=tools(api,8.15,5.50);
  const {box,cylinder,unit,material,vec} = kit;
  const glass=material(0x9bdfea,{transparent:true,opacity:.30,depthWrite:false,roughness:.32});
  const water=material(0x149acb,{transparent:true,opacity:.28,depthWrite:false,roughness:.29});
  const targetInk=new THREE.MeshBasicMaterial({color:0xffd27a,toneMapped:false});
  box(group,kit.dark,3.80,.15,2.30,tankX,.34,0);
  const corners=[-1,1];
  for(const x of corners) for(const z of corners) box(group,kit.railMaterial,.095,1.82,.105,tankX+x*1.77,1.32,z*1.08);
  for(const z of corners){
    box(group,glass,3.55,1.81,.035,tankX,1.32,z*1.08);
    box(group,kit.railMaterial,3.64,.065,.10,tankX,2.24,z*1.08);
  }
  for(const x of corners){
    box(group,glass,.035,1.81,2.12,tankX+x*1.77,1.32,0);
    box(group,kit.railMaterial,.10,.065,2.24,tankX+x*1.77,2.24,0);
  }
  const volume=box(group,water,3.47,1.70,2.08,tankX,1.28,0);
  const level=box(group,new THREE.MeshBasicMaterial({color:0x76d9fa,transparent:true,opacity:.36,depthWrite:false,toneMapped:false}),
    3.48,.025,2.09,tankX,waterTop,0);
  const targetMark=unit('crosshair target');
  box(targetMark,kit.dark,.38,.07,.34,0,0,0);
  box(targetMark,targetInk,.24,.014,.023,0,.042,0);
  box(targetMark,targetInk,.023,.014,.21,0,.043,0);
  targetMark.position.set(tankX,.8,targetZ);
  const supportX=2.30;
  box(group,kit.dark,1.08,.20,1.3,supportX,.35,.43);
  box(group,kit.railMaterial,.22,4.25,.22,supportX,2.49,.4);
  for(let i=0;i<=10;i++) box(group,kit.white,i%5===0?.25:.11,.022,.017,supportX+.15,focusTop-focusTravel*i/10,.53);
  const microscope=unit('travelling microscope');
  const blueBody=material(blue,{roughness:.38});
  box(microscope,kit.dark,.47,.27,.45,supportX,0,.4);
  box(microscope,blueBody,supportX-tankX,.20,.22,(supportX+tankX)/2,.055,.32);
  cylinder(microscope,blueBody,.23,.47,tankX,-.15,targetZ);
  cylinder(microscope,kit.dark,.18,.24,tankX,-.5,targetZ);
  cylinder(microscope,kit.railMaterial,.25,.085,tankX,.09,targetZ);
  const crosshair=kit.label(microscope,.29,.24,tankX,-.16,.341,{top:false});
  const handle=unit('focusing carriage');
  cylinder(handle,kit.copper,.24,.16,supportX,-.03,.73).rotation.x=Math.PI/2;
  box(handle,kit.dark,.51,.37,.18,supportX,.17,.63);
  const aperture=kit.label(handle,.45,.26,supportX,.17,.726,{top:false,mobile:t(['Kính','Microscope'])});
  const zero=kit.button('depth-zero',['Đặt mốc','Zero'],.50,1.96,blue,'zero');
  const read=kit.button('depth-read',['Đọc số','Read'],1.75,1.96,teal,'read');
  const fill=kit.button('tank-fill',['Rót / xả','Fill / drain'],-.72,1.96,blue,'water');
  const mark=kit.button('tank-target',['Vật dấu','Target'],-1.93,1.96,amber,'target');
  const scope=kit.button('microscope',['Lắp kính','Microscope'],-3.14,1.96,blue,'microscope');
  kit.label(group,.92,.28,-2.42,2.28,1.04)(t(['Mặt thoáng','Surface']));
  const zeroMark=box(group,kit.white,.058,.045,.05,supportX,focusTop-.03,.73);
  register(zeroMark,{id:'depth-zero-mark'});
  const sightline=kit.segment(0xf0cc92,{radius:.014,opacity:.45});
  const locale=new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:2,maximumFractionDigits:2});
  let preview=null;

  function paint(s) {
    const max=maxDepthTrack(s);
    const ticks=clamp(preview??s.trackTicks,minDepthTrack,max);
    const at=focusTop-focusTravel*ticks/max;
    microscope.position.y=at;
    handle.position.y=at;
    microscope.visible=s.microscope;
    handle.visible=s.microscope;
    level.visible=s.wet;
    volume.visible=s.wet;
    targetMark.visible=s.target;
    targetMark.position.y=waterTop-1.70*s.depthTicks/max;
    const focused=ticks===(!s.zeroed&&!s.wet?0:depthFocus(s));
    aperture(locale.format(ticks/100)+' m',focused?'#9af9c9':'#eff6ff');
    crosshair(s.target||!s.zeroed ? (focused?'✚':'◌') : '—',focused?'#ffe2a0':'#b1c0ca');
    sightline(s.microscope&&focused?vec(tankX,at-.62,targetZ):null,vec(tankX,waterTop-1.70*ticks/max,targetZ));
    zero(s.zeroed);
    read(s.read);
    fill(s.wet);
    mark(s.target);
    scope(s.microscope);
  }

  sliding(api,handle,'focus-carriage','trackTicks',new THREE.Plane(vec(0,0,1),-.72),
    s=>s.trackTicks,point=>-point.y*maxDepthTrack(getState())/focusTravel,
    (value,s)=>clamp(value,minDepthTrack,maxDepthTrack(s)),value=>{
      preview=value;
      paint(getState());
    });
  return {paint,view:depthView};
}

const brewsterView={position:[2.25,9.2,8.2],target:[0,.44,-.02]};
const meterRadius=2.32, sourceRadius=3.10;
export function mountBrewster3D(api) {
  const {THREE,group,getState,dispatch,t,register}=api;
  const kit=tools(api,8.75,8.20);
  const {box,cylinder,material,vec}=kit;
  const pivot=vec(0,.72,0);
  const edge=(angle,r,side=1,forward=false)=>vec(side*r*Math.sin(angle*rad),.72,(forward?1:-1)*r*Math.cos(angle*rad));
  const railPart=material(0xadd5d7,{metalness:.22,roughness:.43});
  for (const [r,side] of [[meterRadius,1],[sourceRadius,-1]]) {
    for(let a=0;a<80;a+=5) {
      const p=edge(a+2.5,r,side);
      const bar=box(group,railPart,.14,.055,.114,p.x,.32,p.z);
      bar.scale.z=r*5*rad+.02;
      bar.rotation.y=-side*(90-a-2.5)*rad;
    }
    for(let a=0;a<=80;a+=10) {
      const pos=edge(a,r+.14,side);
      const tick=box(group,kit.white,.13,.025,.025,pos.x,.34,pos.z);
      tick.rotation.y=-side*(90-a)*rad;
    }
  }
  const glass=material(0x79c8e5,{transparent:true,opacity:.43,depthWrite:false,roughness:.33});
  const interfaceBody=box(group,glass,6.86,.60,3.20,0,.55,1.60);
  const seam=box(group,kit.white,6.92,.027,.027,0,.86,0);
  cylinder(group,kit.copper,.10,.064,0,.34,0);
  const {holder:source,emitter}=kit.lamp();
  const {body:meter,face,display}=kit.detector();
  const sourceButton=kit.button('brewster-source-mount',['Đèn tia','Ray box'],-3.23,3.53,amber,'laser');
  const meterButton=kit.button('brewster-detector-mount',['Quang kế','Detector'],-2.16,3.53,teal,'meter');
  const mediaButton=kit.button('brewster-interface',['Mặt kính','Interface'],-1.09,3.53,blue,'media');
  const p=kit.button('brewster-p',['P','P'],.01,3.53,blue,{type:'filter',value:'p'});
  const s=kit.button('brewster-s',['S','S'],1.1,3.53,blue,{type:'filter',value:'s'});
  const zero=kit.button('brewster-zero',['Đặt mốc','Zero'],2.19,3.53,blue,'zero');
  const read=kit.button('brewster-read',['Đọc số','Read'],3.27,3.53,teal,'read');
  const power=kit.button('brewster-power',['Công tắc','Power'],-3.23,2.92,amber,'power');
  const incoming=kit.segment(warmRay);
  const normal=kit.segment(0x8ebacc,{radius:.015,opacity:.75});
  const guide=Array.from({length:9},()=>kit.segment(0xb2c9d2,{radius:.014,opacity:.62}));
  const reflected=kit.segment(0xffa961,{radius:.030,variable:true});
  const transmitted=kit.segment(coolRay);
  const reflectionMark=box(group,kit.white,.056,.033,.066,0,.335,0);
  register(reflectionMark,{id:'brewster-reflection-mark'});
  const angleRead=kit.label(group,1.22,.26,3.17,.305,-3.21,{mobile:t(['Góc tới','Incident angle'])});
  const indexRead=kit.label(group,1.28,.27,-3.10,.872,2.56);
  let preview={};
  const locale=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  const precision=new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:3,maximumFractionDigits:3});

  function paint(state) {
    const incidence=(preview.source10??state.source10)/10;
    const heading=(preview.meter10??state.meter10)/10;
    const ray=fresnelRay(incidence,state.n1Hundredths/100,state.n2Hundredths/100);
    const origin=edge(incidence,sourceRadius,-1);
    const reflection=edge(incidence,meterRadius);
    const head=edge(heading,meterRadius);
    source.position.set(origin.x,0,origin.z);
    source.rotation.y=incidence*rad;
    source.visible=state.laser;
    emitter.color.setHex(state.lit?0xffda76:0x7d9da8);
    meter.position.set(head.x,0,head.z);
    meter.rotation.y=Math.PI-heading*rad;
    meter.visible=state.meter;
    const aligned=state.lit && state.media && Math.abs(incidence-heading)<=.2;
    face.color.setHex(aligned?0x8efed6:0xc2d5db);
    const reflectance=state.filter?ray[state.filter]:(ray.p+ray.s)*.5;
    const taken=state.read && preview.source10===undefined && preview.meter10===undefined;
    display(taken?precision.format(reflectance*100)+'%':locale.format(heading)+'°',aligned?'#9af9c9':'#eef6f8');
    interfaceBody.visible=state.media;
    seam.visible=state.media;
    angleRead(t(['Góc tới','Incidence'])+' '+locale.format(incidence)+'°');
    indexRead('n₂ '+locale.format(state.n2Hundredths/100));
    normal(vec(0,.73,-2.87),vec(0,.73,2.93));
    guide.forEach((dash,index)=>dash(state.lit&&state.media?pivot.clone().lerp(reflection,(index+.25)/9):null,
      pivot.clone().lerp(reflection,(index+.75)/9)));
    reflectionMark.visible=state.lit&&state.media;
    reflectionMark.position.set(reflection.x,.335,reflection.z);
    const above=heading===0?0:.28;
    const strength=state.lit&&state.media&&reflectance>.000005?Math.min(1,2.2*Math.sqrt(reflectance)):0;
    incoming(state.lit?edge(incidence,sourceRadius-.4,-1):null,pivot);
    reflected(pivot,edge(incidence,meterRadius-(aligned?above:0)),strength);
    const refracted=state.media?ray.transmissionDeg:incidence;
    transmitted(state.lit&&refracted!==null?pivot:null,edge(refracted,3.17,1,true));
    sourceButton(state.laser);
    meterButton(state.meter);
    mediaButton(state.media);
    p(state.filter==='p');
    s(state.filter==='s');
    zero(state.zeroed);
    read(state.read);
    power(state.lit);
  }

  const plane=new THREE.Plane(vec(0,1,0),-.72);
  for(const [object,id,key,sign] of [
    [source,'brewster-source','source10',-1],[meter,'brewster-detector','meter10',1]
  ]) {
    sliding(api,object,id,key,plane,state=>state[key],
      point=>Math.atan2(sign*point.x,-point.z)*10/rad,value=>clamp(value,0,800),value=>{
        preview=value===null?{}:{[key]:clamp(value,0,800)};
        paint(getState());
      });
  }
  return {paint,view:brewsterView};
}
