import {createFlights,arcHeight,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';

export function build(ctx){
  const {canvas,en,options,getState,act,setting}=ctx;
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
  if(!gl)throw new Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  const scene=new T.Scene(),V=T.Vector3,pi=Math.PI;
  const controlsLife=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{capture,signal:controlsLife.signal});
  const camera=new T.PerspectiveCamera(22,16/9,.1,155);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{enablePan:false,minDistance:9,maxDistance:45,rotateSpeed:.52,zoomSpeed:.62,
    minPolarAngle:.46,maxPolarAngle:pi/2-.016});
  const tr=(vi,us)=>en?us:vi;
  const fmt=(n,d=3)=>n.toFixed(d).replace('.',en?'.':',');
  const room=mountClassroom(T,scene,new T.Group(),false,en,{theme:'mechanics',frontBench:false,
    table:{width:21,depth:8.2,pad:false},sideX:10.7});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const pmrem=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
  const env=pmrem.fromScene(studio,.017);
  studio.dispose();pmrem.dispose();
  scene.environment=env.texture;scene.environmentIntensity=.74;
  scene.background=new T.Color(0xf0f7ff);
  scene.fog=new T.FogExp2(0xe5f4ff,.0065);
  const sun=new T.DirectionalLight(0xfff2e4,2.16);
  sun.position.set(-6,15,7);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:11,bottom:-7,near:.2,far:36});
  sun.shadow.bias=-.00019;sun.shadow.normalBias=.011;
  const rim=new T.DirectionalLight(0xc7e4ff,1.35);rim.position.set(6,8,-7);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf3faff,0xf9dfc6,.8));

  const finish=(color,metalness=.22,roughness=.3,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const unlit=(color,extra)=>new T.MeshBasicMaterial({color,toneMapped:false,...extra});
  const navy=finish(0x082c5a,.39),ink=finish(0x0b203a,.18,.45);
  const chrome=finish(0xe3ecf4,.91,.16),silver=finish(0xbacbda,.74,.3);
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
    return print(parent,x,y,z,w,h,640,Math.round(640*h/w),(g,W,H)=>{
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

  // Contact planes and vertical ruler are fixed in the same coordinates.
  // The two enlarged specimens share the same bottom clearance, even for the feather.
  const floor=1,unit=2.94,top=7.85,r=.224,separation=.325;
  const stand=group(),glass=group(),carrier=group(),lid=group();
  const pump=group(),meter=group(),tray=group();
  const heavy=group(),lightBall=group(),feather=group();
  const parts=['tube','heavy','light','lid','hose'];
  const pickable=new Map();
  function target(key,o){pickable.set(o,key);return o}

  // The rail sits behind a narrow borosilicate tube. Only the clear opening
  // is enlarged, along with the specimens, so both lanes read at phone size.
  contact(stand,0,0,4.5,3.45);
  box(stand,cast,0,.181,0,3.04,.197,2.37,.081);
  box(stand,alloy,0,.312,0,3.03,.076,2.35,.033);
  for(const side of [-1,1]){
    for(const z of [-.95,.945]){
      cyl(stand,graphite,side*1.27,.055,z,.164,.11);
      bolt(stand,side*1.27,.367,z,.073,false);
    }
    const x=side*1.04;
    cyl(stand,chrome,x,4.145,-.44,.073,7.61);
    if(side<0){
      for(const y of [1.16,6.74])box(stand,alloy,-1.172,y,-.106,.342,.107,.59);
    }
    cyl(stand,cast,x,.554,-.44,.164,.402);
    ring(stand,alloy,x,.751,-.44,.137,.022);
    cyl(stand,graphite,x,7.97,-.44,.082,.084);
    for(const y of [.78,7.525]){
      cyl(stand,brass,x,y,-.44,.122,.243);
      box(stand,cast,x*.91,y,-.403,.377,.22,.37,.037);
      bolt(stand,x,y,-.207,.065);
      cyl(stand,chrome,x+side*.157,y,-.44,.047,.276,'x');
      cyl(stand,graphite,x+side*.3,y,-.44,.093,.112,'x');
    }
  }
  for(const [y,rad,h,m] of [[.423,.957,.146,cast],[.586,.905,.18,alloy],[.729,.877,.12,brass],
     [.813,.86,.052,graphite],[.877,.865,.08,chrome],[.95,.777,.1,soft]]){
    cyl(stand,m,0,y,0,rad,h);
  }
  ring(stand,graphite,0,.962,0,.773,.043);
  for(const side of [-1,1])ring(stand,side<0?orange:aqua,side*separation,.999,0,.226,.014);
  // Engraved reference marks at the rear of the glass. The classroom
  // remains visible through the two walls, including while orbiting.
  for(let i=0;i<=8;i++){
    const y=floor+i*unit/4;
    for(const side of [-1,1])box(stand,alloy,side*.681,y,-.276,.119,.014,.011,.004,false);
  }
  for(const side of [-1,1]){
    box(stand,cast,side*.875,7.527,-.31,.329,.152,.17);
    box(stand,cast,side*.916,.769,-.329,.282,.154,.248);
  }
  // A Fresnel edge keeps the center clear. Narrow reflections pick up the
  // classroom windows without rendering a second refracted scene per frame.
  const lens=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 normalV,eye;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        normalV=normalMatrix*normal;
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 normalV,eye;
      void main(){
        vec3 n=normalize(normalV);
        float f=pow(1.-abs(dot(n,normalize(eye))),2.);
        float w=smoothstep(.34,.43,-n.x)*(1.-smoothstep(.47,.52,-n.x));
        float edge=1.-smoothstep(.0,.03,abs(n.x-.75));
        vec3 c=mix(vec3(.21,.61,.68),vec3(.10,.36,.42),f);
        gl_FragColor=vec4(mix(c,vec3(1.),w+edge),.085+.76*f+.2*w+.35*edge);
        #include <colorspace_fragment>
      }`
  });
  band(glass,lens,0,(top+floor)/2,0,.765,top-floor);
  band(glass,finish(0xb1e6eb,.41,.13,{side:T.BackSide,transparent:true,opacity:.071,depthWrite:false}),0,(top+floor)/2,0,.747,top-floor);
  target('tube',glass);
  for(const [angle,arc,alpha] of [[-1.36,.044,.68],[-1.19,.058,.57],[-1.072,.014,.82],[1.22,.037,.69],[1.092,.129,.22]]){
    const strip=new T.CylinderGeometry(.767,.767,top-floor-.06,8,1,true,angle,arc);
    mesh(glass,strip,unlit(0xf1ffff,{transparent:true,opacity:alpha,depthWrite:false}),0,(top+floor)/2,0,false);
  }
  for(const y of [floor,top]){
    ring(glass,chrome,0,y,0,.758,.021);ring(glass,unlit(0xb2e4e7),0,y+.034,0,.756,.012);
  }
  for(const y of [1.123,7.536]){
    band(glass,graphite,0,y,0,.773,.136);
    band(glass,alloy,0,y,0,.789,.089);
    box(glass,alloy,.63,y,.457,.135,.152,.114,.02);
    bolt(glass,.635,y,.515,.061);
  }
  const clips=group(stand);
  for(const sign of [-1,1])box(clips,brass,sign*.889,1.16,-.3,.427,.25,.36);
  const rule=group(stand,-1.35,floor+unit,.17);
  box(rule,navy,0,0,-.06,.54,6.45,.12);
  print(rule,0,0,.005,.49,6.37,180,2320,(g,w,h)=>{
    g.fillStyle='#f4faff';g.fillRect(0,0,w,h);
    for(let i=0;i<=40;i++){
      const y=h*(.5+(20-i)*.147/6.37);
      g.fillStyle='#153862';g.fillRect(w-(i%5?35:55),y,i%5?35:55,i%5?4:7);
      if(i%5===0)label(g,String(i*5),63,y,62,'#0e325e',115);
    }
    label(g,'cm',70,28,50,'#035cb8',125);
  });
  const knob=target('heightCm',group(carrier,-1.041,0,.478));
  cyl(knob,navy,0,0,0,.196,.24,'z');knurled(knob,0,0,.19,.172,.17,brass,true);
  cyl(knob,chrome,0,0,.29,.065,.035,'z');
  box(carrier,cast,-.138,-.035,-.414,1.488,.096,.126);
  box(carrier,alloy,-1.039,-.029,0,.088,.111,.986);
  const gates=[];
  for(const side of [-1,1]){
    const cradle=group(carrier,side*separation,0,-.422);
    box(cradle,silver,0,-.034,.429,.532,.068,.513);
    box(cradle,side<0?orange:aqua,0,-.031,.685,.464,.053,.027);
    gates.push(cradle);
  }
  box(stand,cast,0,.298,1.187,2.011,.39,.088);
  const heightTag=print(stand,0,.298,1.237,1.913,.32,630,100);
  // The dark elastomer plugs sit inside turned brass collars. A spring
  // plunger trips both catches. The lid has the same diameter on the tray.
  cyl(lid,graphite,0,.034,0,.758,.19);
  cyl(lid,brass,0,.172,0,.843,.164);
  knurled(lid,0,.27,0,.809,.118,brass);
  cyl(lid,alloy,0,.374,0,.766,.091);
  ring(lid,ink,0,.42,0,.546,.023);
  cyl(lid,brass,0,.47,0,.293,.12);
  cyl(lid,chrome,0,.573,0,.126,.144);
  cyl(lid,graphite,0,.663,0,.251,.062);
  cyl(lid,finish(0xba3823,.25,.33),0,.741,0,.225,.112);
  ring(lid,chrome,0,.779,0,.223,.011);
  for(let i=0;i<6;i++)bolt(lid,.654*Math.sin(i*pi/3),.428,.654*Math.cos(i*pi/3),.045,false);
  target('lid',lid);
  target('heavy',heavy);target('light',lightBall);target('light',feather);
  mesh(heavy,sphere,finish(0xa2a9ac,.987,.095,{envMapIntensity:.94}),0,r,0,false).scale.setScalar(r);
  const foam=finish(0xfff4dc,.01,.91,{bumpMap:pores,bumpScale:.013});
  // Diffuse foam has a darker, porous edge against bright walls.
  foam.onBeforeCompile=program=>{
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.28+.72*smoothstep(.01,.74,abs(dot(normal,normalize(vViewPosition))));
      #include <opaque_fragment>
    `);
  };
  mesh(lightBall,sphere,foam,0,r,0,false).scale.setScalar(r);
  const pads=[-1,1].map(side=>contact(stand,side*separation,0,.595,.595,floor+.006));

  // Each tapered barb is a strip. Gaps between tufts and a curved shaft give
  // the feather a readable silhouette even viewed almost edge on.
  const quill=group(feather),vertices=[],colors=[],indices=[];
  const quillRoot=u=>new V(-.59+1.14*u,-.06+.11*u+.028*Math.sin(u*pi),.02*Math.sin(u*pi));
  const bone=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>quillRoot(i/11)));
  mesh(quill,new T.TubeGeometry(bone,30,.018,8,false),finish(0xfff1cf,.04,.54),0,0,0,false);
  for(const sign of [-1,1])for(let i=0;i<62;i++){
    const u=i/62;
    const l=Math.pow(Math.sin((u+.04)*pi/1.04),.65);
    const tint=new T.Color(i%9===0?0xb96a0e:sign>0?0xffc339:0xe49116);
    const split=(i%13===0||i===5||i===27)?.64:1;
    const barb=l*split*(.94+.063*Math.cos(i*54));
    const base=quillRoot(.195+.8*u);
    const dx=Math.min(.24*barb+.025,.54-base.x+.027);
    const dy=sign*barb*(sign>0?.304:.235);
    for(let j=0;j<4;j++){
      const t=j/3,w=.0115*(1-.85*t);
      const x=base.x+dx*t*(t+.83)*.55;
      const y=base.y+t*dy,z=base.z-.068*t*t;
      const c=tint.clone().lerp(new T.Color(0xffedbb),t*t*.59);
      vertices.push(x-w,y,z,x+w,y,z);
      for(let k=0;k<2;k++)colors.push(c.r,c.g,c.b);
      const p=vertices.length/3-2;
      if(j)indices.push(p-2,p-1,p,p,p-1,p+1);
    }
  }
  const plume=new T.BufferGeometry();
  plume.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  plume.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  plume.setIndex(indices);plume.computeVertexNormals();
  mesh(quill,plume,unlit(0xffffff,{side:T.DoubleSide,vertexColors:true}),0,0,0,false);
  quill.rotation.x=-.62;
  quill.position.y=-new T.Box3().setFromObject(quill,true).min.y;
  // Oil-sealed laboratory pump. Ribbed motor, exposed pump body with
  // sight glass, exhaust cap, handle, and absolute pressure gauge.
  target('pump',pump);
  contact(pump,0,0,5.24,3.16);
  for(const dx of [-1.53,1.53])for(const dz of [-.701,.701]){
    cyl(pump,graphite,dx,.09,dz,.148,.18);
    bolt(pump,dx,.329,dz,.074,false);
  }
  box(pump,cast,0,.249,0,3.86,.178,1.844,.058);
  box(pump,alloy,0,.32,0,3.85,.024,1.837,.01);
  const motor=group(pump,-.679,1.183,0);
  cyl(motor,enamel,0,0,0,.725,1.81,'x');
  for(const x of [-1.058,.985]){
    cyl(motor,cast,x,0,0,.761,.261,'x');
    cyl(motor,alloy,x+.112,0,0,.77,.052,'x');
  }
  for(let i=0;i<22;i++){
    const a=i*pi/11;
    box(motor,enamel,0,.765*Math.cos(a),.765*Math.sin(a),1.79,.102,.035,.009,false).rotation.x=a;
  }
  const vents=new T.InstancedMesh(new T.BoxGeometry(.17,.023,.127),graphite,28);
  for(let i=0;i<28;i++){
    const a=i*pi/14;
    vents.setMatrixAt(i,new T.Matrix4().makeRotationX(a).setPosition(-1.062,.752*Math.cos(a),.752*Math.sin(a)));
  }
  motor.add(vents);
  cyl(motor,ink,-1.197,0,0,.588,.042,'x');
  for(let i=1;i<=5;i++)ring(motor,alloy,-1.224,0,0,i*.11,.012,true).rotation.y=pi/2;
  for(const x of [-1.348,.029,.969])box(pump,cast,x,.449,0,.179,.247,1.28);
  box(motor,alloy,0,0,.809,1.38,.521,.086,.035);
  plaque(motor,0,.094,.856,1.28,.216,tr('BƠM CHÂN KHÔNG','VACUUM PUMP'),'#dadbd3','#102b40');
  plaque(motor,0,-.112,.856,1.28,.128,'2    STAGE     ·     VP  12','#23333a','#dbdfdb');
  for(const x of [-.62,.62])bolt(motor,x,-.107,.869,.035);
  const head=group(pump,1.098,1.071,0);
  box(head,alloy,0,0,0,1.29,1.456,1.45,.176);
  box(head,cast,.608,0,0,.192,1.412,1.405,.086);
  for(const x of [-.439,.414])for(const y of [-.527,.527])bolt(head,x,y,.724,.064);
  cyl(head,ink,.025,-.084,.757,.369,.104,'z');
  cyl(head,oil,.025,-.084,.817,.263,.022,'z');
  ring(head,chrome,.025,-.084,.85,.32,.047,true);
  box(head,unlit(0xffdda0),.025,-.075,.843,.492,.018,.02);
  box(head,snow,.025,-.052,.843,.029,.141,.014);
  cyl(head,brass,0,.808,0,.181,.225);
  knurled(head,0,1.033,0,.228,.37,graphite);
  for(const y of [1.906,2.058])ring(pump,alloy,1.097,y,0,.237,.016);
  const handle=group(pump,-.66,0,-.115);
  tube(handle,cast,[[-.783,1.711,0],[-.725,2.233,0],[-.576,2.38,0],[.567,2.38,0],[.731,2.238,0],[.757,1.72,0]],.084);
  cyl(handle,graphite,0,2.403,0,.129,1.105,'x');
  for(const x of [-.553,.553])cyl(handle,alloy,x,2.405,0,.134,.056,'x');
  box(pump,graphite,-1.364,1.883,.437,.5,.391,.346);
  box(pump,ink,-1.364,1.886,.639,.312,.304,.14);
  const pumpButton=box(pump,aqua,-1.364,1.886,.72,.241,.234,.072,.022);
  plaque(pump,-1.364,1.886,.759,.18,.177,'I / O','#202829');
  // Brass tee and gauge line. The suction port routes along the worktop.
  cyl(pump,brass,.34,1.841,-.28,.187,.337);
  cyl(pump,chrome,.34,2.341,-.28,.101,.76);
  cyl(pump,brass,.34,2.33,.47,.129,1.545,'z');
  cyl(pump,brass,.34,2.33,-.28,.18,.344);
  cyl(pump,alloy,.34,2.846,-.28,.141,.598);
  knurled(pump,.34,2.749,-.28,.206,.163,brass);
  const dial=group(pump,.34,4.054,-.28);
  cyl(dial,cast,0,0,0,1.287,.531,'z');
  ring(dial,chrome,0,0,.293,1.215,.088,true);
  ring(dial,graphite,0,0,.312,1.173,.024,true);
  const gauge=print(dial,0,0,.342,2.4,2.4,768,768,null,true);
  const needle=group(dial,0,0,.375);
  box(needle,orange,0,.4,0,.052,1.01,.031,.01,false);
  cyl(dial,ink,0,0,.415,.11,.079,'z');
  cyl(dial,chrome,0,0,.464,.065,.025,'z');
  function updateGauge(pressure){
    needle.rotation.z=pi*(.75-1.5*pressure/120);
    gauge.paint((g,W,H)=>{
      g.translate(W/2,H/2);
      g.fillStyle='#f6fbff';g.beginPath();g.arc(0,0,383,0,pi*2);g.fill();
      for(let i=0;i<=60;i++){
        const a=pi*(1.25-i*.025),x=Math.cos(a),y=-Math.sin(a);
        g.strokeStyle=i<8?'#008b82':'#16416d';g.lineWidth=i%5?4:8;
        const l=i%5?341:320;
        g.beginPath();g.moveTo(x*l,y*l);g.lineTo(x*363,y*363);g.stroke();
        if(i%10===0)label(g,2*i,x*267,y*267,53,'#0a3159',100);
      }
      label(g,'kPa',0,125,48,'#315676',195);
      label(g,fmt(pressure,1),0,225,85,'#074899',260);
    });
  }

  const port=group(stand,-.978,.656,.28);
  cyl(port,alloy,-.113,0,0,.097,.69,'x');
  cyl(port,brass,-.257,0,0,.153,.388,'x');
  cyl(port,brass,-.257,.164,0,.107,.362);
  const valve=group(port,-.257,.371,0);
  cyl(valve,chrome,0,.024,0,.064,.151);
  box(valve,finish(0xb9301a,.48,.36),0,.118,0,.489,.082,.118,.033);
  cyl(valve,chrome,0,.165,0,.041,.028);
  cyl(port,brass,-.51,0,0,.106,.157,'x');
  const hose=target('hose',group()),plug=group(hose);
  cyl(plug,brass,0,0,0,.132,.42,'x');
  cyl(plug,graphite,-.168,0,0,.158,.096,'x');
  for(const dx of [-.081,.018,.115])cyl(plug,alloy,dx,0,0,.142,.035,'x');
  const rubber=finish(0x48342a,.08,.62,{bumpMap:pores,bumpScale:.002});
  const socket=group(pump,.34,2.33,1.12);
  cyl(socket,chrome,0,0,.13,.174,.19,'z');
  ring(socket,brass,0,0,.201,.169,.017,true);
  bolt(socket,0,.19,.165,.05);
  let lead,route;
  function layHose(connected){
    // Replace the hose only when its end position changes.
    const key=String(connected)+compact;
    if(key===route)return;
    route=key;
    const x=pump.position.x+.34*pump.scale.x;
    plug.position.set(connected?-1.727:-2.19,connected?.656:.158,connected?.28:2.18);
    if(lead){hose.remove(lead);lead.geometry.dispose()}
    const joint=connected?[[-2.399,.224,1.44],[-2.235,.493,.603],[-2.067,.617,.315]]:
      [[-2.959,.108,2.34],[-2.752,.119,2.234]];
    const bottom=compact?x-.229:x+.258;
    lead=tube(hose,rubber,[[x,2.33,1.302],[x,2.297,1.586],[x+.108,1.951,1.896],
      [bottom,.741,2.092],[bottom+.039,.326,2.202],[bottom+.214,.143,2.317],
      ...joint,[plug.position.x-.153,plug.position.y,plug.position.z]],.102);
  }
  // Twin timer above the parts tray. Rasterize only the digits during a drop.
  contact(meter,0,0,5.2,2.58);
  contact(tray,0,0,6.12,2.88);
  const consoleBase=group(meter);
  box(consoleBase,navy,0,.15,0,3.6,.3,1.39,.11);
  for(const dx of [-1.14,1.14]){
    cyl(meter,chrome,dx,1.94,0,.105,3.56);
    cyl(meter,cast,dx,.49,0,.171,.39);
  }
  box(meter,cast,0,4.22,0,4.3,3.23,.73,.17);
  box(meter,alloy,0,4.22,.263,4.14,3.07,.38,.124);
  plaque(meter,0,5.35,.471,3.25,.435,tr('THỜI GIAN RƠI','FALL TIME'),'#d8dcdc','#1d2c39');
  for(const x of [-1.88,1.88])for(const y of [2.98,5.48])cyl(meter,chrome,x,y,.483,.053,.055,'z');
  box(meter,ink,0,3.91,.497,3.82,2.12,.12,.052);
  const panel=print(meter,0,3.91,.564,3.73,2.03,768,416);
  let lastPanel;
  function updatePanel(a,b,pair){
    const content=a+'|'+b+'|'+pair;
    if(content===lastPanel)return;
    lastPanel=content;
    panel.paint((g,W,H)=>{
      g.fillStyle='#081e34';g.fillRect(0,0,W,H);
      g.fillStyle='#32516b';g.fillRect(18,207,W-36,3);
      for(const [i,value] of [a,b].entries()){
        const y=107+i*208,color=i?'#52f9df':'#ffa448';
        const name=i?(pair==='balls'?tr('XỐP','FOAM'):tr('LÔNG','FEATHER')):tr('THÉP','STEEL');
        label(g,name,126,y,55,color,212);
        label(g,value,470,y+3,147,color,427,'monospace');
        label(g,'s',717,y+18,78,'#c7e8ff',54);
      }
    });
  }
  // Recesses keep the loose samples in place until the student loads them.
  box(tray,cast,0,.153,0,4.76,.297,1.88,.125);
  box(tray,alloy,0,.326,0,4.67,.104,1.8,.05);
  for(const [x,material] of [[.87,orange],[1.82,aqua]]){
    cyl(tray,ink,x,.416,0,.37,.078);
    ring(tray,material,x,.48,0,.292,.046);
  }
  // Use a compact storage position away from the dedicated seats.
  cyl(tray,graphite,-.88,.416,0,.86,.077);

  // Two independent sensor leads terminate below the rim, routed behind
  // the frame so neither wire crosses the line of fall.
  const harness=group();
  function wireSensors(){
    for(const piece of [...harness.children]){
      harness.remove(piece);piece.traverse(o=>{if(o.userData.flex)o.geometry.dispose()});
    }
    for(const [i,m] of [graphite,finishCable].entries()){
      const x=meter.position.x+(.91+i*.56)*meter.scale.x;
      const jack=group(harness,x,2.636,-.937);
      cyl(jack,alloy,0,-.097,0,.087,.204);
      cyl(jack,m,0,-.244,0,.072,.179);
      const line=tube(harness,m,[[x,2.361,-.937],[x+.052,1.211,-.873],[x-.064,.538,-.28],
        [x-.31,.153,.016+i*.095],[x-.95,.052,.2+i*.117],
        [1.978,.041,.213+i*.154],[1.596,.098,.199+i*.143],
        [1.485,.469,.165+i*.157],[1.135,.514,.16+i*.174],[.913,.57,.137+i*.158]],.033);
      line.userData.flex=true;
      cyl(harness,chrome,.925,.57,.137+i*.158,.07,.213,'x');
      cyl(harness,m,1.078,.526,.16+i*.174,.057,.13,'x').rotation.z=pi*.42;
    }
  }
  const finishCable=finish(0x963227,.05,.57);
  for(const sign of [-1,1]){
    bolt(meter,sign*1.39,.308,.497,.054,false);
    cyl(meter,alloy,sign*1.14,2.563,0,.174,.165);
    ring(meter,graphite,sign*1.14,2.51,0,.166,.017);
    box(meter,cast,sign*2.153,4.169,0,.027,1.77,.427,.011);
    for(let i=0;i<8;i++)box(meter,ink,sign*2.173,3.463+i*.201,0,.014,.075,.38,.005,false);
    for(const z of [-.737,.737])bolt(tray,sign*2.221,.39,z,.041,false);
  }
  const lightReady=unlit(0x31f588);
  const statusLed=cyl(meter,lightReady,1.812,5.316,.479,.056,.025,'z',false);
  ring(meter,ink,1.812,5.316,.48,.07,.014,true);
  for(const x of [.87,1.82]){
    const labelID=x<1?'A':'B';
    const mark=plaque(tray,x,.381,.646,.361,.264,labelID,'#28323a','#f4f4f2');
    mark.face.rotation.x=-pi/2;
  }

  const badge=print(scene,0,0,0,.93,1.09,288,338,null,true);
  badge.face.material.depthTest=false;badge.face.renderOrder=64;
  function drawBadge(step){
    badge.paint((g,w,h)=>{
      g.fillStyle='#ffffff';g.strokeStyle='#ffffff';g.lineWidth=34;
      g.beginPath();g.moveTo(94,218);g.lineTo(144,301);g.lineTo(194,218);g.closePath();g.stroke();g.fill();
      g.beginPath();g.arc(144,141,116,0,pi*2);g.stroke();g.fillStyle='#0c54c5';g.fill();
      label(g,step,144,151,166,'#ffffff',205);
    });
  }
  let frame=0,visible=true,lost=false,disposed=false,compact,width,height,drag=null;
  let state,sim,time=0,currentStage=-1,lastHeight;
  let points={},badgeKey;
  function layout(){
    pump.position.set(compact?-3.36:-4.63,0,.06);
    dial.scale.y=compact?.7:1;
    dial.position.y=compact?3.852:4.015;
    meter.position.set(compact?3.18:4.43,0,-1.05);
    tray.position.set(compact?3.18:4.45,0,1.34);
    pump.scale.set(compact?.7:1,1,1);
    meter.scale.set(compact?.652:1,1,1);
    tray.scale.set(compact?.569:1,1,1);wireSensors();
  }
  function samplePosition(sample,loaded,heavySide,h){
    if(loaded)sample.position.set(heavySide?-separation:separation,floor+h*unit,0);
    else sample.position.set(tray.position.x+(heavySide?.87:1.82)*tray.scale.x,.473,tray.position.z);
    sample.scale.setScalar((loaded||!compact?1:.87)*(sample===feather?.702:1));
  }
  function moveSamples(){
    const {heavyM,lightM}=sim.at(time);
    samplePosition(heavy,state.stage>=2,true,heavyM);
    lightBall.visible=state.pair==='balls';feather.visible=!lightBall.visible;
    samplePosition(lightBall,state.stage>=3,false,lightM);
    samplePosition(feather,state.stage>=3,false,lightM);

    // Retract into the rear rail instead of swinging through the falling balls.
    for(const gate of gates)gate.scale.z=state.phase==='ready'?1:Math.max(.12,1-time*42);
    pads[0].material.opacity=.69*Math.exp(-heavyM*17);
    pads[1].material.opacity=.69*Math.exp(-lightM*17);
    const start=state.phase==='ready';
    updatePanel(start?'—':fmt(Math.min(time,sim.heavyTime)),start?'—':fmt(Math.min(time,sim.lightTime)),state.pair);
  }
  function raise(cm){
    carrier.position.y=floor+unit*cm/100;
    if(cm===lastHeight)return;
    lastHeight=cm;
    heightTag.paint((g,W,H)=>{
      g.fillStyle='#24303b';g.fillRect(0,0,W,H);
      label(g,'h = '+cm+' cm',W/2,54,83,'#ffffff',W*.94);
    });
  }
  function assemble(){
    const {stage,vacuum,heightCm}=state;
    clips.visible=!stage;statusLed.material=stage===5?lightReady:ink;
    glass.position.y=stage?0:.32;
    if(stage>=4){
      lid.scale.setScalar(1);lid.position.set(0,top,0);
    }else{
      lid.position.set(tray.position.x-.88*tray.scale.x,.516,tray.position.z);
      lid.scale.setScalar(compact?.7:1);
    }
    if(currentStage!==stage&&stage<5)drawBadge(stage+1);
    currentStage=stage;badge.face.visible=stage<5;
    layHose(stage===5);
    pumpButton.material=vacuum?orange:aqua;
    valve.rotation.y=vacuum?pi/2:0;
    updateGauge(sim.pressureKPa);
    raise(heightCm);
    renderer.shadowMap.needsUpdate=true;
  }
  const flights=createFlights(),ramp=T.MathUtils.smoothstep;
  let settle;
  function finishFlight(){
    if(!flights.active)return;
    flights.clear();
    settle();
    renderer.shadowMap.needsUpdate=true;
  }
  function startFlight(item,from,size,wire){
    const to=item.position.clone(),scale=item.scale.clone();
    const attr=wire&&lead.geometry.attributes.position,end=attr&&attr.array.slice();
    const update=u=>{
      item.scale.lerpVectors(size,scale,u);
      if(wire){
        // The hose has identical tessellation at both ends of the move.
        // Blend its rings, keeping the pump fixed and the plug attached.
        for(let i=0;i<attr.count;i++){
          const j=i*3;
          attr.setXYZ(i,wire[j]+(end[j]-wire[j])*u,
            wire[j+1]+(end[j+1]-wire[j+1])*u+.27*arcHeight(u)*ramp(i/attr.count,.58,.99),
            wire[j+2]+(end[j+2]-wire[j+2])*u);
        }
        attr.needsUpdate=true;
      }else if(item!==glass){
        // The samples and lid must clear the rim before descending vertically.
        const lip=Math.max(top+.19,from.y);
        item.position.lerpVectors(from,to,ramp(u,.27,.72));
        item.position.y=from.y+(lip-from.y)*ramp(u,0,.44)-(lip-to.y)*ramp(u,.72,1);
      }
      if(item===glass||item===lid||wire)renderer.shadowMap.needsUpdate=true;
    };
    settle=()=>{item.position.copy(to);update(1)};
    flights.move(item,{from,to,duration:item===glass?330:wire?460:650,lift:wire?.27:0,onUpdate:update});
  }
  function show(s,model,elapsed){
    const refresh=state!==s;
    if(drag&&(s.stage!==state?.stage||s.phase!=='ready')){
      const pointerId=drag.id;
      end({pointerId});
      if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);
    }
    if(refresh||s.phase!=='ready')finishFlight();
    const item=state&&s.stage===state.stage+1&&s.phase==='ready'
      ?[glass,heavy,state.pair==='balls'?lightBall:feather,lid,plug][state.stage]:null;
    const from=item?.position.clone(),size=item?.scale.clone();
    const wire=item===plug?lead.geometry.attributes.position.array.slice():null;
    state=s;sim=model;time=elapsed;
    if(refresh)assemble();
    moveSamples();
    if(item)startFlight(item,from,size,wire);
    redraw();
  }

  const cursor=new T.Vector2(),ray=new T.Raycaster(),pos=new V();
  const world=(obj,x=0,y=0,z=0)=>obj.localToWorld(new V(x,y,z));
  function project(p){
    p.project(camera);
    return [Math.round((p.x+1)*width/2),Math.round((1-p.y)*height/2)];
  }
  function anchors(){
    const loaded=state.stage===5,lightPart=lightBall.visible?lightBall:feather;
    const anchors={
      tube:world(glass,0,5.46,.765),heavy:world(heavy,0,r),light:world(lightPart,0,lightBall.visible?r:.065),
      lid:world(lid,0,.35,.625),hose:world(plug),heightCm:world(knob,0,0,.3),
      pump:world(pumpButton),release:world(lid,0,.78,.22)
    };
    badgeKey=parts[state.stage];
    if(!loaded){
      const size=compact?1.15:.88;
      badge.face.scale.set(size,size*1.18,1);
      badge.face.position.copy(anchors[badgeKey]);
      badge.face.position.y+=size*.72+(badgeKey==='tube'?0:badgeKey==='lid'?.37:.22);
      badge.face.quaternion.copy(camera.quaternion);
    }
    points={};
    if(badgeKey)points.guide=project(badge.face.position.clone());
    for(const [key,p] of Object.entries(anchors)){
      if(parts.includes(key)&&parts.indexOf(key)<state.stage)continue;
      if(key==='release'&&!loaded)continue;
      points[key]=project(p);
    }
    const data=JSON.stringify(points);
    if(canvas.dataset.targets!==data)canvas.dataset.targets=data;
  }
  function draw(){
    frame=0;
    if(!state||!width||!height||disposed||lost||document.hidden||!visible)return;
    flights.tick();
    camera.updateMatrixWorld();
    anchors();room.beforeRender(camera);renderer.render(scene,camera);
    if(flights.active)redraw();else settle=null;
  }
  function redraw(){
    if(!frame&&visible&&!lost&&!disposed&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function reset(){
    const distance=compact?32.4:26.8;
    orbit.target.set(0,compact?3.85:4.18,0);
    camera.position.set(compact?1.14:2.89,compact?10.72:10.22,distance);
    orbit.update();redraw();
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const flipped=compact!==(width<height);
    compact=width<height;camera.aspect=width/height;camera.updateProjectionMatrix();
    const limit=Math.min(renderer.capabilities.maxTextureSize,4096);
    const long=Math.max(width,height);
    const requested=options.quality==='4k'?3840:options.quality==='fhd'?1920:0;
    const size=Math.min(limit,requested||Math.min(2560,Math.max(960,Math.round(long*Math.max(1.5,devicePixelRatio)))));
    renderer.setSize(compact?Math.round(size*.8):size,compact?size:Math.round(size*9/16),false);
    if(flipped){
      finishFlight();layout();
      if(state){assemble();moveSamples()}
      reset();
    }
    redraw();
  }
  function pointer(e){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    cursor.set(x*2/rect.width-1,1-y*2/rect.height);
    ray.setFromCamera(cursor,camera);
    return [x,y];
  }
  function pick(e){
    if(!state||state.phase==='falling')return;
    const [x,y]=pointer(e);
    if(points.guide&&Math.hypot(x-points.guide[0],y-points.guide[1])<=16)return badgeKey;
    let key,best=23;
    for(const [part,[cx,cy]] of Object.entries(points)){
      const distance=Math.hypot(cx-x,cy-y);
      if(distance<best){key=part;best=distance}
    }
    if(key)return key==='guide'?badgeKey:key;
    const hit=ray.intersectObjects([...pickable.keys()].filter(o=>o.visible),true)[0];
    if(!hit)return;
    let obj=hit.object;
    while(obj&&!pickable.has(obj))obj=obj.parent;
    const part=pickable.get(obj);
    if(part==='lid'&&state.stage===5)return 'release';
    if(parts.indexOf(part)>=0&&parts.indexOf(part)<state.stage)return;
    return part;
  }
  function intersect(z){
    return ray.ray.intersectPlane(new T.Plane(new V(0,0,1),-z),pos);
  }
  on(canvas,'pointerdown',e=>{
    if(drag){e.stopImmediatePropagation();return}
    if(!e.isPrimary||e.button!==0)return;
    const part=pick(e);
    if(!part)return;
    if(part==='heightCm')finishFlight();
    const item=({heavy,light:lightBall.visible?lightBall:feather,lid,hose:plug,tube:glass})[part];
    const z=item?.position.z??.67;
    if(!intersect(z))return;
    drag={part,id:e.pointerId,x:e.clientX,y:e.clientY,start:getState(),p:pos.clone(),z,item,
      base:item?.position.clone(),moved:false,cm:state.heightCm};
    orbit.enabled=false;e.stopImmediatePropagation();e.preventDefault();
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){
      if(!e.buttons&&e.pointerType==='mouse'){
        const key=pick(e);canvas.style.cursor=key==='heightCm'?'ns-resize':key?'pointer':'grab';
      }
      return;
    }
    if(e.pointerId!==drag.id||drag.start!==getState())return;
    pointer(e);
    if(!intersect(drag.z))return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<tapSlop(e)&&!drag.moved)return;
    drag.moved=true;
    const offset=pos.sub(drag.p);
    if(drag.part==='heightCm'){
      drag.cm=Math.max(20,Math.min(200,drag.start.heightCm+5*Math.round(offset.y*20/unit)));
      raise(drag.cm);
      for(const obj of [heavy,lightBall,feather]){
        if(state.stage>=(obj===heavy?2:3))obj.position.y=carrier.position.y;
      }
    }else if(drag.item&&drag.part===badgeKey){
      if(drag.part==='tube'){
        glass.position.y=Math.min(.6,Math.max(0,.32+offset.y));
      }else{
        drag.item.position.copy(drag.base).add(offset);
        const p=drag.item.position;
        p.y=Math.max(drag.part==='hose'?.158:.1,p.y);
        if(drag.part==='hose'){
          const attr=lead.geometry.attributes.position;
          drag.wire??=attr.array.slice();
          for(let i=0;i<attr.count;i++){
            const j=i*3,u=ramp(i/attr.count,.65,.99);
            attr.setXYZ(i,drag.wire[j]+(p.x-drag.base.x)*u,drag.wire[j+1]+(p.y-drag.base.y)*u,drag.wire[j+2]);
          }
          attr.needsUpdate=true;
        }
      }
    }
    redraw();
  },true);
  function end(e){
    if(drag?.id!==e.pointerId)return;
    const {start,part,cm,moved,item}=drag;
    drag=null;orbit.enabled=true;
    if(!state)return;
    // A tap guides a part automatically. For a manual drag, check both
    // screen axes so the foot of the tube cannot accept a sample or lid.
    let dropped=!moved||part==='tube';
    if(item&&!dropped){
      const target=part==='hose'?new V(-1.727,.656,.28):new V(0,top,0);
      const [x,y]=project(target),[px,py]=project(world(item));
      dropped=Math.hypot(x-px,y-py)<=Math.max(34,Math.min(66,height*.12));
    }
    const valid=e.type==='pointerup'&&start===getState()&&part===badgeKey&&dropped;
    if(moved&&!valid){route=null;assemble();moveSamples();redraw()}
    if(e.type!=='pointerup'||start!==getState())return;
    if(part==='heightCm')setting(part,cm);
    else if(!moved||dropped)act(part);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end,true);
  on(canvas,'keydown',e=>{
    if(e.key==='Escape'&&drag){
      const id=drag.id;end({pointerId:id});canvas.releasePointerCapture(id);
    }
  });
  orbit.addEventListener('change',redraw);
  const sizes=new ResizeObserver(resize);sizes.observe(canvas);
  const watch=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;redraw()});watch.observe(canvas);
  on(document,'visibilitychange',redraw);
  on(canvas,'webglcontextlost',e=>{lost=true;e.preventDefault()});
  on(canvas,'webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;resize()});
  function destroy(){
    flights.clear();settle=null;
    disposed=true;controlsLife.abort();watch.disconnect();sizes.disconnect();cancelAnimationFrame(frame);
    orbit.dispose();room.dispose();env.dispose();sun.shadow.dispose();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      for(const mat of [].concat(o.material||[])){
        resources.add(mat);
        for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
      }
      if(o.isInstancedMesh)resources.add(o);
    });
    resources.add(orange);resources.add(aqua);resources.add(lightReady);
    for(const obj of resources)obj.dispose();
    renderer.dispose();
  }
  resize();
  return {show,resize,reset,spatial:true,destroy};
}
