import {createFlights,arcHeight,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts,gateA,stop} from './newton-dynamics-practice.js?v=148';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,pi=Math.PI,scene=new T.Scene();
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
  const room=mountClassroom(T,scene,new T.Group(),false,false,
    {scale:1,theme:'mechanics',table:false,frontBench:false,sideX:11.8});
  const sun=new T.DirectionalLight(0xfff4df,2.56);sun.position.set(-8,14,6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-9,near:.1,far:38});
  sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00012;
  const rim=new T.DirectionalLight(0xe2eeff,1.24);rim.position.set(2,8,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xecf6ff,0xf3ddc0,.62));
  const finish=(color,metalness=.22,roughness=.3,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const unlit=(color,extra)=>new T.MeshBasicMaterial({color,toneMapped:false,...extra});
  const blue=finish(0x075cc4,.42,.21),navy=finish(0x082c5a,.39),ink=finish(0x0b203a,.18,.45);
  const white=finish(0xf6faff,.14),chrome=finish(0xe3ecf4,.91,.16),silver=finish(0xbacbda,.74,.3);
  const orange=finish(0xff6205,.28,.19),aqua=finish(0x00bcb3,.13,.25);
  const soft=finish(0x30455b,.08,.7),snow=unlit(0xffffff);
  function group(parent=scene,x=0,y=0,z=0){
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  }
  function mesh(p,geo,m,x,y,z,shadow=true){
    const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=shadow;return o;
  }
  const cylinder=new T.CylinderGeometry(1,1,1,64),plane=new T.PlaneGeometry(),sphere=new T.SphereGeometry(1,48,28);
  const blocks=new Map();
  function box(p,m,x,y,z,w,h,d,bevel=.045,shadow=true){
    const r=Math.min(bevel,w*.45,h*.45,d*.45),key=[w,h,d,r].join('/');
    if(!blocks.has(key)){
      const geom=new T.BoxGeometry(w,h,d,7,7,7);
      const {position,normal}=geom.attributes;
      const a=new V(),b=new V(),max=new V(w*.5-r,h*.5-r,d*.5-r),min=max.clone().negate();
      for(let i=0;i<position.count;i++){
        a.fromBufferAttribute(position,i);
        for(const axis of ['x','y','z']){
          const t=a[axis]/(max[axis]+r);
          a[axis]=Math.sign(t)*(max[axis]+(Math.abs(t)*7-1)*r/6);
        }
        b.copy(a).clamp(min,max);a.sub(b).normalize();b.addScaledVector(a,r);
        position.setXYZ(i,b.x,b.y,b.z);normal.setXYZ(i,a.x,a.y,a.z);
      }
      blocks.set(key,geom);
    }
    return mesh(p,blocks.get(key),m,x,y,z,shadow);
  }
  function cyl(p,m,x,y,z,r,h,axis='y',shadow=true){
    const o=mesh(p,cylinder,m,x,y,z,shadow);o.scale.set(r,h,r);
    if(axis==='x')o.rotation.z=pi/2;
    if(axis==='z')o.rotation.x=pi/2;
    return o;
  }
  function ring(p,m,x,y,z,r,t,front=false){
    const o=mesh(p,new T.TorusGeometry(r,t,10,80),m,x,y,z,false);
    if(!front)o.rotation.x=pi/2;
    return o;
  }
  function tube(p,m,points,r){
    const path=new T.CatmullRomCurve3(points.map(pt=>new V(...pt)));
    return mesh(p,new T.TubeGeometry(path,48,r,12,false),m,0,0,0);
  }
  function print(p,x,y,z,w,h,W,H,draw,transparent=false){
    const sheet=document.createElement('canvas');sheet.width=W;sheet.height=H;
    const g=sheet.getContext('2d');
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const face=mesh(p,plane,unlit(0xffffff,{map,transparent,depthWrite:!transparent}),x,y,z,false);
    face.scale.set(w,h,1);
    function paint(fn){g.clearRect(0,0,W,H);g.save();fn(g,W,H);g.restore();map.needsUpdate=true}
    if(draw)paint(draw);
    return {face,paint};
  }
  function label(g,s,x,y,size,color,width,font='Arial'){
    g.fillStyle=color;g.font='bold '+size+'px '+font;
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,width);
  }
  function plaque(parent,x,y,z,w,h,copy,bg='#0a3671',fg='#ffffff'){
    return print(parent,x,y,z,w,h,1536,Math.round(1536*h/w),(g,W,H)=>{
      g.fillStyle=bg;g.fillRect(0,0,W,H);label(g,copy,W/2,H*.54,H*.7,fg,W*.94);
    });
  }
  // Brushed faces and fine relief are tiled on the instrument, not on the glass.
  // Deterministic grain keeps the pattern stable as the camera moves.
  function surface(seed,stripes,repeatX,repeatY){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d'),pixels=g.createImageData(256,256);
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    for(let y=0;y<256;y++){
      const row=rand();
      for(let x=0;x<256;x++){
        const i=(y*256+x)*4;
        const v=Math.floor(255*(stripes?row*.67+rand()*.33:rand()));
        pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;
      }
    }
    g.putImageData(pixels,0,0);
    const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(repeatX,repeatY);return map;
  }
  const grain=surface(146,true,2,2),pores=surface(526,false,2,1);
  const alloy=finish(0xadbac1,.85,.345,{bumpMap:grain,bumpScale:.003});
  const brass=finish(0xdca254,.86,.29,{bumpMap:grain,bumpScale:.002});
  const graphite=finish(0x202427,.22,.68,{bumpMap:pores,bumpScale:.008});
  const enamel=finish(0x396488,.58,.39,{bumpMap:pores,bumpScale:.004});
  const cast=finish(0x4b555b,.74,.43,{bumpMap:pores,bumpScale:.006});
  const oil=finish(0xb98029,.38,.17);
  const hexGeo=new T.CylinderGeometry(1,1,1,6);
  function bolt(p,x,y,z,size=.047,front=true,m=chrome){
    const bolt=mesh(p,hexGeo,m,x,y,z,false);
    bolt.scale.set(size,size*.8,size);
    if(front)bolt.rotation.x=pi/2;
    cyl(p,ink,x,y+(front?0:size*.4),z+(front?size*.4:0),size*.45,.006,front?'z':'y',false);
  }
  const aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=96;
  const brush=aoCanvas.getContext('2d');
  const fade=brush.createRadialGradient(48,48,1,48,48,48);
  for(const [t,a] of [[0,.83],[.56,.56],[.85,.11],[1,0]])fade.addColorStop(t,'rgba(14,21,30,'+a+')');
  brush.fillStyle=fade;brush.fillRect(0,0,96,96);
  const ao=new T.CanvasTexture(aoCanvas);
  function contact(p,x,z,w,d,y=.009,opacity=.58){
    const patch=mesh(p,plane,unlit(0xffffff,{map:ao,transparent:true,depthWrite:false,opacity}),x,y,z,false);
    patch.rotation.x=-pi/2;patch.scale.set(w,d,1);
    return patch;
  }
  function band(p,m,x,y,z,r,h){
    return mesh(p,new T.CylinderGeometry(r,r,h,80,1,true),m,x,y,z,false);
  }
  function knurled(p,x,y,z,r,h,m,front=false){
    const body=group(p,x,y,z);
    if(front)body.rotation.x=pi/2;
    cyl(body,m,0,0,0,r,h);
    const ridges=new T.InstancedMesh(new T.BoxGeometry(r*.074,h*.78,r*.11),m,36);
    for(let i=0;i<36;i++){
      const a=i*pi/18;
      ridges.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(r*Math.sin(a),0,r*Math.cos(a)));
    }
    body.add(ridges);
  }
  const anodized=finish(0x146c9e,.64,.303,{bumpMap:grain,bumpScale:.0017});
  const cobalt=finish(0x064c88,.53,.285),red=finish(0xc52e22,.31,.25);
  const black=finish(0x12181b,.16,.49),gold=finish(0xfbc452,.79,.23);
  const bronze=finish(0x966136,.84,.29),darkBlue=finish(0x0d2031,.24,.35);
  const greenLED=unlit(0x41ffa3),litLED=unlit(0xffb432);
  const orangeEnamel=finish(0xe9550a,.4,.282,{bumpMap:pores,bumpScale:.002});
  const table=group();
  // Ground the rig on a worktop whose right edge is clear of the falling load.
  const benchMat=new T.MeshLambertMaterial({color:0xf1eee7,emissive:0x7c7b77});
  box(table,benchMat,-1.57,-.126,-.47,13.075,.252,8.48,.089);
  box(table,graphite,-1.57,-.307,-.47,13.076,.118,8.47,.053);
  box(table,cobalt,-1.57,-.611,-.47,12.77,.489,8.13,.059);
  box(table,white,-1.57,-.616,3.597,12.68,.027,.008,.002,false);
  box(table,new T.MeshLambertMaterial({color:0xc2cbd1,emissive:0x75767c}),-1.59,-4.5,2.64,12.14,7.35,.2);
  for(const x of [-7.35,4.34])for(const z of [-3.7,3.02]){
    box(table,enamel,x,-4.464,z,.494,7.964,.509);
    box(table,graphite,x,-8.444,z,.504,.32,.53);
  }
  for(let i=0;i<2;i++){
    const x=1.45+i*2.5;
    box(table,silver,x,-.61,3.597,.54,.236,.015,.006);
    for(const d of [-.18,.18])bolt(table,x+d,-.61,3.611,.034);
  }
  plaque(table,-2.2,-.614,3.603,2.7,.289,'Q U A N H    L A B','#143966');
  const catchPad=group(scene,5.846,-8.605,0);
  box(catchPad,cast,0,.183,0,1.277,.365,1.381,.1);
  box(catchPad,graphite,0,.545,0,1.167,.36,1.265,.13);
  ring(catchPad,orange,0,.725,0,.447,.028);
  const rig=group(),stand=group(rig);
  const zero=-4.12,top=1.242,pX=5.472,pR=.377,lineY=1.676;
  const body=group(),gates=[group(),group()],pulley=group(),hanger=group(),line=group();
  const pick=new Map();
  function tag(o,name){pick.set(o,name);return o}
  tag(body,'cart');tag(gates[0],'A');tag(gates[1],'B');tag(pulley,'pulley');tag(hanger,'hung');
  // Machined extrusion, recessed T-slots, steel running surfaces, a 1 m ruler.
  box(stand,alloy,-.31,.947,0,10.72,.482,1.364);
  for(const side of [-1,1]){
    const z=side*.68;
    box(stand,anodized,-.31,.933,z,10.606,.429,.059,.012);
    box(stand,ink,-.31,.822,z*1.042,10.57,.053,.018,.003);
    box(stand,silver,-.31,.777,z*1.047,10.59,.019,.026);
    box(stand,chrome,-.31,1.198,z*.976,10.73,.048,.048);
    box(stand,graphite,-.31,1.191,side*.447,10.65,.037,.148);
    box(stand,chrome,-.31,1.222,side*.447,10.65,.04,.121);
    box(stand,ink,-.31,1.184,side*.221,10.65,.037,.073);
  }
  box(stand,anodized,-.31,1.194,0,10.66,.029,.31);
  for(const x of [-5.675,5.045]){
    box(stand,graphite,x,.945,0,.072,.526,1.414,.034);
    for(const dz of [-.51,.51])cyl(stand,alloy,x+(x<0?-.043:.043),.991,dz,.057,.034,'x');
  }
  print(stand,-.287,1.011,.714,10.56,.216,4096,91,(g,w,h)=>{
    g.fillStyle='#f7f7f3';g.fillRect(0,0,w,h);
    for(let j=-144;j<=910;j++){
      const x=(j+144.7)*w/1056;
      const big=j%50===0,mid=j%10===0;
      g.fillStyle=big?'#b3381c':'#142232';g.fillRect(x,0,big?4:mid?2.4:1,big?36:mid?30:j%5?10:17);
      if(mid)label(g,j/10,x,62,big?42:28,g.fillStyle,36);
    }
  });
  for(const x of [-4.866,4.27]){
    box(stand,cast,x,.646,0,.574,.154,1.935);
    box(stand,alloy,x,.513,0,.377,.158,1.892);
    for(const z of [-.887,.887]){
      cyl(stand,graphite,x,.078,z,.244,.156);
      cyl(stand,alloy,x,.165,z,.225,.051);
      cyl(stand,chrome,x,.342,z,.073,.337);
      for(let i=0;i<6;i++)ring(stand,cast,x,.212+i*.031,z,.072,.009);
      knurled(stand,x,.441,z,.155,.105,graphite);
      bolt(stand,x,.739,z,.082,false);
      contact(stand,x,z,.87,.81);
    }
  }
  contact(stand,-.34,0,13.8,2.426,.006,.15);
  // A bubble level on the support and a rubber travel stop.
  box(rig,cast,4.347,1.267,.479,.834,.133,.247);
  cyl(rig,finish(0x9ecd25,.075,.255),4.347,1.349,.48,.057,.583,'x');
  cyl(rig,white,4.347,1.35,.48,.059,.108,'x');
  for(const d of [-.099,.099])cyl(rig,black,4.347+d,1.35,.48,.061,.019,'x');
  const endX=zero+stop*10+.971;
  for(const side of [-1,1]){
    const z=side*.441;
    box(rig,cast,endX+.146,1.449,z,.22,.474,.303);
    box(rig,orangeEnamel,endX+.14,1.64,z,.222,.127,.312);
    cyl(rig,graphite,endX,1.448,z,.114,.153,'x');
    bolt(rig,endX+.144,1.721,z,.065,false);
  }
  box(rig,cast,-5.385,1.429,0,.313,.479,1.075);
  cyl(rig,chrome,-5.217,1.587,0,.169,.347,'x');
  cyl(rig,graphite,-5.048,1.587,0,.161,.068,'x');
  cyl(rig,red,-5.399,1.765,0,.109,.171);
  ring(rig,chrome,-5.399,1.684,0,.133,.024);
  for(const z of [-.379,.379])bolt(rig,-5.397,1.671,z,.061,false);
  // Bearing wheels and screws share exact tyre contact with both strips.
  const wheels=[];
  const carShadow=contact(body,0,0,2.345,1.493,.006,.64);
  box(body,graphite,0,.251,0,1.719,.205,.907,.081);
  box(body,orangeEnamel,0,.448,0,1.772,.347,1.112,.091);
  box(body,chrome,0,.609,0,1.68,.058,1.035);
  box(body,graphite,0,.654,0,1.632,.057,.981);
  for(const x of [-.588,.588]){
    cyl(body,chrome,x,.205,0,.05,1.143,'z');
    for(const sign of [-1,1]){
      const hub=group(body,x,.205,sign*.475);
      if(sign<0)hub.rotation.y=pi;
      wheels.push({hub,sign});
      cyl(hub,black,0,0,0,.205,.16,'z',false);
      ring(hub,graphite,0,0,.062,.176,.028,true);
      cyl(hub,alloy,0,0,.085,.159,.027,'z');
      ring(hub,chrome,0,0,.101,.144,.012,true);
      cyl(hub,ink,0,0,.109,.085,.028,'z');
      bolt(hub,0,0,.132,.054);
      for(let j=0;j<6;j++)cyl(hub,graphite,.111*Math.cos(j*pi/3),.111*Math.sin(j*pi/3),.102,.021,.011,'z',false);
      bolt(body,x,.512,sign*.553,.042);
    }
  }
  plaque(body,0,.451,.564,.831,.224,'250 g','#273138');
  for(const sign of [-1,1]){
    box(body,black,.864*sign,.397,0,.064,.277,.822);
    bolt(body,.737*sign,.689,.387,.047,false);
    bolt(body,.737*sign,.689,-.387,.047,false);
  }
  ring(body,chrome,.962,lineY-top,0,.092,.021,true);
  // The right edge of the 50 mm flag defines x = 0 at release.
  box(body,cast,-.249,.758,0,.6,.155,.265);
  box(body,graphite,-.25,1.211,0,.5,.852,.061,.012);
  plaque(body,-.25,1.107,.033,.466,.148,'50 mm','#17212a');
  box(body,orange,-.25,1.603,0,.5,.052,.066,.01);
  cyl(body,alloy,.453,.703,0,.287,.046);
  cyl(body,chrome,.453,.953,0,.037,.5);
  for(const x of [-.491,-.049])bolt(body,x,.769,.136,.036);
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const slit=box(body,bronze,sign*(.476+i*.044),.409,.556,.019,.079,.008,.003,false);
      slit.rotation.z=-sign*.18;
    }
  }
  const gateColors=[0x1967e0,0x078478], ids=['A','B'];
  const LEDs=[],beams=[],gateClamps=[];
  gates.forEach((gate,i)=>{
    const tint=finish(gateColors[i],.27,.34),mark=i?'#006f64':'#1659b6';
    // Single rear upright. Sensor arms leave room for the axle and weights.
    const back=group(gate,0,0,-.913);
    box(back,cast,0,.977,.023,.466,.434,.441);
    box(back,alloy,0,.722,.191,.411,.116,.466);
    cyl(back,chrome,0,1.976,0,.063,2.75);
    ring(back,alloy,0,1.178,0,.093,.039);
    knurled(back,0,.679,.032,.145,.164,graphite);
    knurled(back,0,3.213,0,.114,.148,graphite);
    box(back,tint,0,2.961,0,.376,.294,.329);
    bolt(back,0,2.965,.175,.067);
    box(gate,graphite,0,3.031,-.218,.368,.233,1.366,.043);
    box(gate,tint,0,3.122,-.217,.37,.054,1.286,.014);
    for(const side of [-1,1]){
      box(gate,graphite,0,2.79,side*.393,.364,.544,.198,.04);
      cyl(gate,chrome,0,2.641,side*.283,.071,.042,'z');
      cyl(gate,unlit(0xfc4f14),0,2.641,side*.257,.041,.035,'z');
      bolt(gate,0,3.159,side*.369,.043,false);
    }
    box(gate,tint,0,2.92,.49,.419,.409,.087);
    plaque(gate,0,2.925,.54,.34,.34,ids[i],mark);
    const lamp=cyl(gate,ink,0,2.625,.507,.05,.034,'z',false);LEDs.push(lamp);
    const beam=cyl(gate,unlit(0xff4b16,{transparent:true,opacity:.53}),0,2.641,0,.008,.496,'z',false);
    beams.push(beam);
    const pointer=group(gate,0,0,.753);
    box(pointer,tint,0,.793,0,.302,.128,.071,.017);
    box(pointer,tint,0,.973,0,.026,.277,.03);
    box(pointer,cast,0,.658,-.77,.223,.077,1.586,.013);
    gateClamps.push(pointer);
    cyl(gate,black,0,2.996,-1.152,.069,.18,'z');
  });
  // Grooved spoked pulley with twin flanges, a visible axle, bearings and clamp.
  box(pulley,alloy,-.503,.819,0,.593,.163,.971,.047);
  box(pulley,cast,-.239,1.073,0,.194,.599,.811);
  knurled(pulley,-.279,.605,0,.15,.141,graphite);
  cyl(pulley,chrome,-.279,.695,0,.051,.25);
  const wheel=group(pulley,0,lineY-pR,0);
  for(const sign of [-1,1]){
    ring(wheel,anodized,0,0,sign*.063,pR-.004,.042,true);
    ring(wheel,chrome,0,0,sign*.087,pR+.007,.012,true);
    box(pulley,cast,-.056,1.097,sign*.207,.199,.547,.078,.034).rotation.z=-.41;
    cyl(pulley,chrome,0,lineY-pR,sign*.241,.122,.114,'z');
    ring(pulley,ink,0,lineY-pR,sign*.303,.094,.019,true);
    bolt(pulley,0,lineY-pR,sign*.322,.068);
  }
  for(let i=0;i<6;i++){
    const a=pi*i/3;
    box(wheel,anodized,.207*Math.cos(a),.207*Math.sin(a),0,.298,.071,.108,.02).rotation.z=a;
  }
  ring(wheel,graphite,0,0,0,pR-.039,.026,true);
  cyl(wheel,cast,0,0,0,.116,.379,'z');
  box(wheel,orange,0,.353,.114,.064,.074,.018);
  const cord=finish(0xb47719,.14,.65),cordInk=finish(0x53442f,.06,.76);
  const tangent=cyl(line,cordInk,0,lineY,0,.016,1,'x',false);
  const bend=mesh(line,new T.TorusGeometry(pR,.016,12,36,pi/2),cordInk,pX,lineY-pR,0,false);
  const vertical=cyl(line,cordInk,pX+pR,0,0,.016,1,'y',false);
  const knot=group(line);
  for(let i=0;i<6;i++)cyl(knot,cord,i*.018,0,0,.026,.015,'x',false);
  // Low-mass hanger. Its base is 72 cm above the padded catch at rest.
  const baseY=-.68;
  cyl(hanger,cast,0,.043,0,.263,.086);
  ring(hanger,chrome,0,.048,0,.258,.021);
  cyl(hanger,chrome,0,.528,0,.034,.951);
  cyl(hanger,brass,0,.934,0,.057,.123);
  ring(hanger,chrome,0,1.076,0,.085,.023,true);
  // Compression sleeve and crimp rings at the cord's lower eye.
  cyl(hanger,cordInk,0,1.172,0,.017,.064,'y',false);
  cyl(hanger,cord,0,1.208,0,.028,.076,'y',false);
  for(const y of [1.186,1.211,1.236])ring(hanger,bronze,0,y,0,.028,.005);
  for(const y of [.904,.928,.952])ring(hanger,bronze,0,y,0,.058,.004);
  for(let j=0;j<8;j++){
    const spin=group(pulley,0,lineY-pR,.298);
    spin.rotation.z=j*pi/4;
    cyl(spin,alloy,.094,0,.018,.009,.005,'z',false);
  }
  const load=group(body,.453,.733,0),hung=group(hanger,0,.095,0),bank=group();
  const plates=[load,hung,bank],diskStacks=[];
  // A continuous radial slot runs into the bore, just wide enough for the stem.
  const discOutline=new T.Shape(),outer=.251,inner=.069,halfSlot=.052;
  const outAngle=Math.acos(halfSlot/outer),inAngle=Math.acos(halfSlot/inner);
  discOutline.absarc(0,0,outer,Math.PI-outAngle,2*pi+outAngle,false);
  discOutline.lineTo(halfSlot,Math.sqrt(inner*inner-halfSlot*halfSlot));
  discOutline.absarc(0,0,inner,inAngle,-pi-inAngle,true);
  discOutline.closePath();
  const discGeo=new T.ExtrudeGeometry(discOutline,{depth:.061,bevelSize:.007,bevelThickness:.008,bevelSegments:3,curveSegments:40});
  discGeo.translate(0,0,-.0305).rotateX(pi/2);
  for(const [i,p] of plates.entries()){
    const rows=[];
    for(let j=0;j<6;j++){
      const disk=group(p,0,.039+j*.081,0);rows.push(disk);
      const code=['load','hung','bank'][i];tag(disk,code);
      disk.rotation.y=j*.172-.27;
      mesh(disk,discGeo,brass,0,0,0);
      mesh(disk,new T.TorusGeometry(.245,.004,7,66,pi*2-.45),gold,0,.039,0,false).rotation.set(pi/2,0,pi/2+.225);
    }
    diskStacks.push(rows);
  }
  tag(bank,'bank');
  box(bank,graphite,0,.092,0,1.579,.184,1.158,.089);
  box(bank,alloy,0,.204,0,1.529,.094,1.1,.037);
  contact(bank,0,0,2.57,1.8);
  for(const x of [-.534,.534])for(const z of [-.333,.333])bolt(bank,x,.259,z,.046,false);
  cyl(bank,graphite,0,.251,0,.309,.038);
  cyl(bank,chrome,0,.56,0,.033,.598);
  diskStacks[2].forEach(d=>d.position.y+=.275);
  plaque(bank,0,.097,.586,1.129,.147,'6  ×  10 g','#18262f');
  const loose=group();tag(loose,'line');
  for(let j=0;j<6;j++)ring(loose,cordInk,0,.024+j*.035,0,.325+(j%3)*.013,.019);
  tube(loose,cordInk,[[.26,.08,.08],[.443,.044,.196],[.38,.035,.4],[.191,.023,.464]],.016);
  contact(loose,0,0,1.01,1.03);
  const timer=group(scene,-.2,0,2.308);
  const face=group(timer,0,.637,.063);face.rotation.x=-.345;
  for(const x of [-1.194,1.194])for(const z of [-.397,.414])cyl(timer,graphite,x,.086,z,.118,.172);
  box(timer,navy,0,.224,0,2.869,.227,1.286,.098);
  box(face,finish(0xf1eadb,.17,.41),0,0,0,2.954,1.033,1.158,.106);
  box(face,cast,0,0,.532,2.875,.963,.14,.062);
  box(face,navy,0,0,.61,2.806,.881,.071,.039);
  for(const side of [-1,1]){
    for(let n=0;n<7;n++)box(face,graphite,side*1.477,.138,n*.087-.3,.011,.32,.035,.005,false);
    box(face,silver,side*1.475,0,.421,.012,.861,.015,.003,false);
  }
  for(const x of [-1.34,1.34])for(const y of [-.387,.387])bolt(face,x,y,.645,.031);
  plaque(face,0,.33,.654,2.39,.145,en?'QUANH LAB    /    DIGITAL TIMER':'QUANH LAB    /    ĐỒNG HỒ HIỆN SỐ','#17364e','#f0f6f8');
  const screen=print(face,0,-.025,.655,2.492,.495,1260,252);
  const lamps=[];
  for(const [i,x] of [-1.088,1.088].entries()){
    cyl(face,graphite,x,-.349,.647,.068,.05,'z');
    const led=cyl(face,ink,x,-.349,.676,.042,.016,'z');lamps.push(led);
  }
  plaque(face,0,-.345,.655,1.748,.103,'GATE      ·      1 µs      ·      DUAL','#0c2841','#e0efff');
  contact(timer,0,0,4.416,2.157);
  const sockets=[],leads=[],plugs=[],trace=[];
  for(const [i,side] of [-1,1].entries()){
    const socket=group(timer,side*1.482,.487,.112);
    const tint=i?finish(0x009684):blue;
    cyl(socket,chrome,0,0,0,.118,.119,'x');
    cyl(socket,graphite,side*.063,0,0,.076,.044,'x');
    const wire=group();tag(wire,i?'plugB':'plugA');
    const plug=group(wire);
    cyl(plug,chrome,-side*.112,0,0,.047,.216,'x');
    cyl(plug,tint,side*.067,0,0,.093,.235,'x');
    for(const d of [.131,.174,.217,.26])cyl(plug,graphite,side*d,0,0,.087-d*.121,.022,'x');
    const mat=finish(i?0x155548:0x212831,.12,.582);
    const wrap=group();leads.push({wire,plug,mat,wrap,side});
    sockets.push(socket);plugs.push(plug);
    // flexible segment geometry is rebuilt only on remount or gate adjustment
  }
  let cableKey='';
  function routeCables(){
    const key=[state.step,state.b].join(':');if(key===cableKey)return;
    cableKey=key;
    for(const [i,{wire,plug,mat,side}] of leads.entries()){
      if(trace[i]){wire.remove(trace[i]);trace[i].geometry.dispose()}
      const wired=state.step>=6+i;
      const x=gates[i].position.x,z=gates[i].position.z;
      if(state.step<=1+i){wire.visible=false;continue}
      wire.visible=true;
      plug.position.set(wired?timer.position.x+side*1.6:timer.position.x+side*2.3,wired?.487:.105,wired?2.42:3.005);
      const end=plug.position.x+side*.249;
      const channel=side<0?-3.048:wired?2.04:1.715;
      const nodes=[[x,2.996,z-1.238],[x,2.933,z-1.55],[x+side*.35,2.271,-1.69],
        [x+side*.41,.438,-1.59],[x,.124,-1.387],[channel,.069,-.969],
        [channel,.06,.523],[channel+side*.219,.064,1.454],
        wired?[end+side*.258,.259,2.258]:[end+side*.224,.085,2.925],[end,plug.position.y,plug.position.z]];
      trace[i]=tube(wire,mat,nodes,.038);
    }
  }
  // Graduated laser-etched asset plate on the right-hand foot.
  const plate=plaque(stand,3.842,.88,.727,1.429,.145,'AL  1000   /   QL-02','#26445c','#edfaff');
  let last='';
  function display(t,sim){
    const times=[sim.A,sim.B].map((gate,i)=>{
      const done=state.step>=6+i;
      const blocked=t>=gate.entry&&t<gate.exit;
      LEDs[i].material=!done?black:blocked?litLED:greenLED;
      lamps[i].material=LEDs[i].material;
      beams[i].visible=done&&!blocked;
      if(!done||i===1&&!sim.valid&&t>=sim.duration)return '—';
      const reading=Math.min(gate.blocked,Math.max(0,t-gate.entry));
      return (reading*1000).toFixed(3).replace('.',en?'.':',');
    });
    const sig=times.join('|');if(last===sig)return;last=sig;
    screen.paint((g,W,H)=>{
      g.fillStyle='#041b24';g.fillRect(0,0,W,H);
      for(let i=0;i<2;i++){
        const x=(i+.5)*W/2,clr=i?'#64f8cd':'#96d6ff';
        label(g,(en?'GATE ':'CỔNG ')+ids[i]+'     /     ms',x,49,54,clr,510);
        label(g,times[i],x,162,141,clr,558,'monospace');
      }
      g.fillStyle='#334e59';g.fillRect(W/2,15,4,H-30);
    });
  }
  const vectors=new V(),point=new T.Vector2(),caster=new T.Raycaster();
  let compact,state,sim,time=0,phase='ready',frame=0,drag,wide=1,selected='all',lastSize=0;
  const positions={},locations={},external={};
  const natural=()=>new V(.02,.551,0);
  const direction=new V(2.97,4.26,18.97);
  const gateX=i=>zero+(i?state.b/10:gateA*10);
  const sample=[body,gates[0],gates[1],pulley,loose,plugs[0],plugs[1]];
  const massZones=['load','hung','bank'];
  const spot=group();
  const dot=ring(spot,unlit(0x00aaff,{transparent:true,opacity:.88,depthTest:false}),0,0,0,.365,.033);
  dot.renderOrder=15;dot.rotation.x=0;
  const shadowParts=[contact(scene,-4.75,2.08,2.475,1.641),contact(scene,-3.065,1.16,1.047,.939),
    contact(scene,-2.231,1.16,1.047,.939),contact(scene,3.54,2.27,1.24,1.292),contact(scene,4.39,2.36,1.016,.911)];
  function place(){
    const n=state.step;
    body.position.set(n?zero:-4.676,n?top:0,n?0:2.097);
    bank.visible=n>=2;bank.position.set(-4.296,0,2.41);
    gates.forEach((o,i)=>{
      if(n>1+i)o.position.set(gateX(i),0,0);else o.position.set(-3.065+i*.834,-.59,2.02);
      gateClamps[i].visible=n>1+i;
    });
    pulley.position.set(n>=4?pX:3.576,n>=4?0:-.526,n>=4?0:2.245);
    loose.position.set(2.728,0,2.173);loose.visible=n<5;line.visible=n>=5;
    hanger.position.set(n>=5?pX+pR:4.39,n>=5?baseY:0,n>=5?0:2.36);
    shadowParts.forEach((o,i)=>o.visible=i>=n);carShadow.visible=n>0;
    for(const [i,qty] of [state.load,state.hung,6-state.load-state.hung].entries()){
      diskStacks[i].forEach((item,j)=>item.visible=j<qty);
    }
    routeCables();
    renderer.shadowMap.needsUpdate=true;
  }
  const flights=createFlights(),ramp=T.MathUtils.smoothstep;
  let settle;
  function finishFlight(){
    if(!flights.active)return;
    flights.clear();
    settle();
  }
  // Read the actual 3D pose, including the hand's last drag offset, before
  // place() lays out the next step and recreates the two sensor cables.
  function takePart(i){
    const item=sample[i];
    return {i,item,from:item.position.clone(),
      wire:i>=5?trace[i-5].geometry.attributes.position.array.slice():null,
      hook:i===4?hanger.position.clone():null};
  }
  function install({i,item,from,wire,hook}){
    const to=hook?new V(pX,lineY+.235,.41):item.position.clone();
    const hookEnd=hook&&hanger.position.clone();
    const attr=wire&&trace[i-5].geometry.attributes.position,end=attr&&attr.array.slice();
    const update=u=>{
      const done=u>=1;
      if(wire){
        // Reuse the existing tube rings. Only the end by the plug lifts.
        for(let j=0;j<attr.count;j++){
          const k=3*j;
          attr.setXYZ(j,wire[k]+(end[k]-wire[k])*u,
            wire[k+1]+(end[k+1]-wire[k+1])*u+.21*arcHeight(u)*ramp(j/attr.count,.7,.99),
            wire[k+2]+(end[k+2]-wire[k+2])*u);
        }
        attr.needsUpdate=true;
      }else if(hook){
        // The hanger can only drop once its base has cleared the worktop.
        hanger.position.lerpVectors(hook,hookEnd,ramp(u,.15,.79));
        hanger.position.y=hook.y+.29*arcHeight(u)+baseY*ramp(u,.72,1);
        loose.visible=!done;
        loose.scale.setScalar(done?1:1-ramp(u,.54,.98));
        line.visible=u>.53;
        const x=T.MathUtils.lerp(pX,body.position.x+1.009,ramp(u,.53,1));
        knot.position.x=x;tangent.position.x=(x+pX)/2;tangent.scale.y=pX-x;
        const bottom=hanger.position.y+1.157;
        vertical.visible=u>.76;
        vertical.position.y=(bottom+lineY-pR)/2;vertical.scale.y=lineY-pR-bottom;
      }else{
        // Raise the wheels and the feet of the gates before crossing the rail.
        const lift=Math.max(from.y,to.y)+(i===1||i===2?.86:.27);
        item.position.lerpVectors(from,to,ramp(u,.28,.74));
        item.position.y=from.y+(lift-from.y)*ramp(u,0,.34)-(lift-to.y)*ramp(u,.64,1);
        if(i===0)carShadow.visible=done;
        else if(i<=2){
          gateClamps[i-1].visible=done;
          leads[i-1].wire.visible=done;
        }
      }
      if(i!==0)renderer.shadowMap.needsUpdate=true;
    };
    settle=()=>{item.position.copy(to);update(1)};
    flights.move(item,{from,to,duration:wire?400:hook?590:515,
      lift:wire?.21:hook?.43:0,onUpdate:update});
  }
  function animate(){
    if(state.step===7){
      const distance=10*sim.at(time);
      body.position.x=zero+distance;
      for(const {hub,sign} of wheels)hub.rotation.z=-sign*distance/.205;
      wheel.rotation.z=-distance/pR;
      hanger.position.y=baseY-distance;
    }else{
      for(const {hub} of wheels)hub.rotation.z=0;
      wheel.rotation.z=0;
    }
    const x=body.position.x+1.009,bottom=hanger.position.y+1.157;
    knot.position.set(x,lineY,0);tangent.position.x=(x+pX)/2;tangent.scale.y=pX-x;
    vertical.position.y=(bottom+lineY-pR)/2;vertical.scale.y=lineY-pR-bottom;
    display(time,sim);
    if(selected==='cart'){
      orbit.target.set(body.position.x+.5,body.position.y+.70,body.position.z);
      camera.position.set(2.5,2.49,6.45).multiplyScalar(wide).add(orbit.target);
      orbit.update();
    }else if(selected==='all'&&state.step===7){
      // Ease into the framing change as the hanging mass clears the tabletop.
      const u=Math.max(0,baseY-hanger.position.y-1.7);
      const loss=u<.6?u*u/1.2:u-.3;
      const rise=loss*.558;
      orbit.target.set(0,.551-rise,0);
      camera.position.copy(direction).multiplyScalar(wide*(1+loss*.103)).add(orbit.target);
      orbit.update();
    }
  }
  function world(obj,x=0,y=0,z=0){return obj.localToWorld(new V(x,y,z))}
  function project(pt){
    const v=pt.clone().project(camera);
    return [(v.x+1)*.5*canvas.clientWidth,(1-v.y)*.5*canvas.clientHeight];
  }
  function matchesDrop(key,pt){
    const d=distance(...pt,external[key]);
    if(key==='line'&&distance(...pt,positions.pulley)<55)return true;
    if(d>=Math.max(46,canvas.clientWidth*.082))return false;
    // From oblique viewpoints the two socket hit areas can overlap.
    return !key.startsWith('plug')||d<distance(...pt,external[key==='plugA'?'plugB':'plugA']);
  }
  function anchors(){
    const n=state.step;
    const src=[world(body,0,.445,.475),...gates.map(o=>world(o,0,2.911,.472)),world(wheel,0,0,.163),world(loose,0,.13),...plugs.map(p=>world(p))];
    const dst=[new V(zero,top+.3,0),new V(gateX(0),top+.12,0),new V(gateX(1),top+.12,0),
      new V(pX,lineY-pR,0),new V(pX+pR,.47,0),...sockets.map(p=>world(p))];
    const markers=[world(load,0,.05+state.load*.072,0),world(hung,0,.07+state.hung*.072,0),world(bank,0,.39,0)];
    for(let i=0;i<7;i++){
      const key=parts[i];positions[key]=project(src[i]);locations[key]=src[i];
      external[key]=project(dst[i]);
    }
    massZones.forEach((key,i)=>{positions[key]=project(markers[i]);locations[key]=markers[i]});
    if(n<7){
      spot.visible=!!drag&&drag.key===parts[n];spot.position.copy(dst[n]);spot.quaternion.copy(camera.quaternion);
      spot.scale.setScalar(Math.min(1.15,Math.max(.28,camera.position.distanceTo(dst[n])*.056)));
      dot.material.color.setHex(drag?.last&&matchesDrop(parts[n],drag.last)?0x00bd80:0x0084f8);
    }else spot.visible=false;
    canvas.dataset.points=JSON.stringify(positions);canvas.dataset.drop=JSON.stringify(external);
    handlers.mark(positions[parts[n]],!!drag,drag?.last);
  }
  // The cart has its own moving contact patch. Keep these meshes out of
  // the cached static shadow map so a release needs only one render pass.
  for(const moving of [body,hanger,line,wheel])moving.traverse(o=>{o.castShadow=false});
  // Combine repeated screws and cylinders on the same rigid part. Preserve
  // separately selectable objects and the rotating wheel hubs.
  function groupDetails(parent){
    const batches=new Map();
    for(const obj of parent.children){
      if(!obj.isMesh||obj.isInstancedMesh||obj.material.transparent||
         LEDs.includes(obj)||lamps.includes(obj)||obj===tangent||obj===vertical)continue;
      const key=[obj.geometry.id,obj.material.id,obj.castShadow].join('/');
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(obj);
    }
    for(const items of batches.values()){
      if(items.length<3)continue;
      const base=items[0];
      const batch=new T.InstancedMesh(base.geometry,base.material,items.length);
      batch.castShadow=base.castShadow;batch.receiveShadow=base.receiveShadow;
      items.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);parent.remove(o)});
      parent.add(batch);
    }
  }
  for(const part of [stand,body,table,rig,face,bank,hanger,wheel,...wheels.map(o=>o.hub)])groupDetails(part);
  function draw(){
    frame=0;
    if(!state||!visible||lost||lifetime.signal.aborted||document.hidden||!canvas.isConnected)return;
    flights.tick();
    if(flights.active)request();else settle=null;
    if(phase!=='running'){
      camera.updateMatrixWorld();anchors();
    }
    room.beforeRender(camera);renderer.render(scene,camera);
  }
  function request(){if(!frame&&visible&&!lost&&!lifetime.signal.aborted)frame=requestAnimationFrame(draw)}
  function focus(which='all'){
    selected=which;
    if(which==='rear'){
      orbit.target.copy(natural());
      camera.position.set(-direction.x,direction.y,-direction.z).multiplyScalar(wide).add(orbit.target);
    }else if(which==='all'){
      const step=state?.step??0;
      if(canvas.clientWidth<520&&step>0&&step<7){
        const [aim,eye]=step<=2?[new V(step===1?-2.76:-.64,1.61,1),new V(.48,3.05,7.28)]:
          step<=4?[new V(4.19,.99,1.03),new V(1.53,2.68,6.62)]:
          [new V(step===5?-1.25:.85,.63,2.411),new V(step===5?-1.24:1.24,2.965,4.45)];
        orbit.target.copy(aim);camera.position.copy(eye).multiplyScalar(wide).add(aim);
      }else{
        orbit.target.copy(natural());camera.position.copy(direction).multiplyScalar(wide).add(orbit.target);
      }
      if(state)animate();
    }else{
      const [aim,eye]=which==='cart'?[new V(body.position.x+.5,body.position.y+.70,body.position.z),new V(2.5,2.49,6.45)]:
        which==='pulley'?(state.step<4?[new V(3.58,.593,2.24),new V(2,1.4,5)]:
        [new V(pX-.38,.54,0),new V(2.21,2.116,6.52)]):
        [new V(-.22,.564,2.5),new V(.392,1.91,5.06)];
      orbit.target.copy(aim);camera.position.copy(eye).multiplyScalar(wide).add(aim);
    }
    orbit.update();request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const short=w/h;
    wide=Math.max(1,1.76/short);
    camera.aspect=short;camera.updateProjectionMatrix();
    const quality=handlers.quality();
    const px=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2380,Math.max(840,Math.round(w*Math.max(1.3,devicePixelRatio))));
    const long=Math.min(px,renderer.capabilities.maxTextureSize);
    const ratio=Math.abs(short-16/9)<.004?16/9:short;
    renderer.setSize(long,Math.min(4096,Math.round(long/ratio)),false);
    if(Math.abs(lastSize-short)>.036||compact!==(w<520)){
      lastSize=short;compact=w<520;if(selected!=='manual')focus(selected);
    }
    request();
  }
  orbit.addEventListener('start',()=>{selected='manual';handlers.manual()});
  orbit.addEventListener('change',request);
  const distance=(x,y,v)=>Math.hypot(x-v[0],y-v[1]);
  function cursor(e){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    point.set(2*x/rect.width-1,1-2*y/rect.height);
    caster.setFromCamera(point,camera);
    return [x,y];
  }
  function choose(e){
    if(!state||!positions.cart||phase==='running'||phase==='paused')return;
    const [x,y]=cursor(e),expected=parts[state.step];
    if(expected&&distance(x,y,positions[expected])<25&&
      !parts.slice(state.step+1).some(k=>distance(x,y,positions[k])+2<distance(x,y,positions[expected])&&
      (k.startsWith('plug')?state.step>=2+(k==='plugB'?1:0):true)))return expected;
    if(!expected){
      for(const name of massZones)if(distance(x,y,positions[name])<15)return name;
      if(distance(x,y,positions.B)<22)return 'B';
    }
    let p=caster.intersectObjects([...pick.keys()].filter(o=>o.visible),true).find(hit=>{
      let parent=hit.object;
      while(parent){if(!parent.visible)return false;parent=parent.parent}
      return true;
    })?.object;
    while(p&&!pick.has(p))p=p.parent;
    let key=pick.get(p);
    if(!expected&&key==='cart')key='load';
    if(expected&&key==='hung')key='line';
    if(expected&&key==='load')key='cart';
    if(expected&&parts.indexOf(key)>=state.step)return key;
    if(!expected&&[...massZones,'B'].includes(key))return key;
  }
  on(canvas,'pointerdown',e=>{
    if(drag){e.stopImmediatePropagation();return}
    if(e.button!==0||!e.isPrimary)return;
    const key=choose(e);if(!key)return;
    const [x,y]=cursor(e);
    e.preventDefault();e.stopImmediatePropagation();orbit.enabled=false;
    const part=state.step<7?sample[parts.indexOf(key)]:null;
    const plane=new T.Plane(new V(0,0,1),-locations[key].z);
    const anchor=caster.ray.intersectPlane(plane,new V());
    if(!anchor){orbit.enabled=true;return}
    drag={id:e.pointerId,x,y,key,plane,anchor,part,at:part?.position.clone(),moved:false};
    canvas.setPointerCapture(e.pointerId);request();
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){
      if(!e.buttons&&e.pointerType==='mouse')canvas.style.cursor=choose(e)?'pointer':'grab';
      return;
    }
    if(e.pointerId!==drag.id)return;
    const [x,y]=cursor(e);drag.last=[x,y];
    if(Math.hypot(x-drag.x,y-drag.y)<tapSlop(e)&&!drag.moved)return;
    drag.moved=true;
    const delta=caster.ray.intersectPlane(drag.plane,vectors)?.sub(drag.anchor);
    if(!delta)return;
    if(drag.part&&drag.key===parts[state.step]){
      drag.part.position.copy(drag.at).add(delta);
      drag.part.position.y=Math.max(drag.at.y,drag.part.position.y);
      if(drag.key==='plugA'||drag.key==='plugB'){
        const index=drag.key==='plugA'?0:1;
        const cable=trace[index],attr=cable.geometry.attributes.position;
        if(!drag.rest)drag.rest=attr.array.slice();
        const d=drag.part.position.clone().sub(drag.at);
        for(let j=0;j<attr.count;j++){
          const u=Math.floor(j/13)/48,portion=Math.max(0,(u-.76)/.24)**2;
          attr.setXYZ(j,drag.rest[j*3]+d.x*portion,drag.rest[j*3+1]+d.y*portion,drag.rest[j*3+2]+d.z*portion);
        }
        attr.needsUpdate=true;
      }
    }else if(state.step===7&&drag.key==='B'){
      drag.b=Math.min(65,Math.max(25,Math.round(state.b+10*delta.x)));
      gates[1].position.x=zero+drag.b/10;
    }
    request();
  },true);
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {key,at,part,moved,b,last,rest}=drag;drag=null;orbit.enabled=true;
    const valid=e.type==='pointerup'&&key===parts[state.step]&&(!moved||matchesDrop(key,last));
    if(rest&&!valid){
      const attr=trace[key==='plugA'?0:1].geometry.attributes.position;
      attr.array.set(rest);attr.needsUpdate=true;
    }
    if(at&&!valid)part.position.copy(at);
    if(state.step===7&&key==='B')gates[1].position.x=gateX(1);
    request();
    if(e.type!=='pointerup')return;
    if(state.step<7){
      const accepted=!moved||matchesDrop(key,last);
      handlers.attach(key,accepted);
    }else if(key==='B'){if(b)handlers.adjust(b)}
    else if(moved){
      const nearest=massZones.find(t=>t!==key&&distance(...last,positions[t])<Math.max(43,canvas.clientWidth*.073));
      if(nearest)handlers.move(key,nearest);
    }else handlers.select(key);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,end,true);
  on(canvas,'keydown',e=>{if(e.key==='Escape'&&drag)end({pointerId:drag.id})});
  on(document,'visibilitychange',request);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true});
  on(canvas,'webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;resize()});
  const observer=new ResizeObserver(resize);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()});
  observer.observe(canvas);visibility.observe(canvas);resize();
  function destroy(){
    flights.clear();settle=null;
    lifetime.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame);
    orbit.dispose();room.dispose();sun.shadow.dispose();reflections.dispose();
    const resources=new Set([greenLED,litLED,ink,black]);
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
  return {
    spatial:true,resize,focus,reset:()=>focus('all'),destroy,
    show(s,m,t,p){
      const changed=!state||['step','b','load','hung'].some(k=>s[k]!==state[k]);
      if(drag&&(changed||p!=='ready')){
        const pointerId=drag.id;
        end({pointerId});
        if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);
      }
      if(changed||p!=='ready')finishFlight();
      const part=state&&s.step===state.step+1&&p==='ready'?takePart(state.step):null;
      state=s;sim=m;time=t;phase=p;
      if(changed)place();
      animate();
      if(part)install(part);
      // The clock is already inside requestAnimationFrame. Avoid queuing
      // another frame behind the simulation or rendering twice per tick.
      if(p==='running'){
        cancelAnimationFrame(frame);draw();
      }else request();
    }
  };
}
