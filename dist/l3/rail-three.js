import * as T from '../vendor/three.module.min.js';
import {createFlights} from './assembly-flight.js?v=164';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {mountClassroom} from './standing-room.js?v=136';
import {makeChartDisplay} from './laboratory-display.js?v=133';
import {motionLayer} from './laboratory-frame.js?v=134';
import {makeTimer,beamLight} from './rail-timer.js?v=136';
import {L,R,D,timerReading} from './rail-model.js?v=136';
import {makeCaliper} from './rail-caliper.js?v=136';

export function rig(host,s,english=false){
 let disposed=false, gap=null, tool=null;
 const instrument=new T.Scene(), closeup=new T.OrthographicCamera(-8.5,8.5,3.5,-3.5,.01,100);
 closeup.position.z=16;
 instrument.background=new T.Color(0xe1ecf7);
 const soft=new T.DirectionalLight(0xfff9ee,2);
 soft.position.set(-5,6,10);
 instrument.add(new T.HemisphereLight(0xffffff,0xd2e5fb,1.91),soft);
 // Avoid four extra samples per UHD pixel. Smaller viewports retain MSAA.
 const renderer=new T.WebGLRenderer({antialias:window.innerWidth<3000,powerPreference:'high-performance'});
 const canvas=renderer.domElement;
 canvas.dataset.practiceCanvas='';
 canvas.setAttribute('aria-label',english?'Rolling track and two photogates':'Máng lăn 3D và hai cổng quang');host.prepend(canvas);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.08,125);
 const orbit=new OrbitControls(camera,canvas);
 orbit.target.set(0,2,0);orbit.minDistance=6;orbit.maxDistance=48;
 orbit.minPolarAngle=.38;orbit.maxPolarAngle=1.56;
 const P=Math.PI,V=(...v)=>new T.Vector3(...v),light=new T.DirectionalLight(0xfffcf2,2.37);
 light.position.set(-8,13,6);light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-14,right:14,bottom:-11,top:11,near:.1,far:42});
 light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.013;light.shadow.bias=-.00034;
 const fill=new T.DirectionalLight(0xddeeff,.83);fill.position.set(6,6,-10);
 scene.add(light,fill,new T.HemisphereLight(0xffffff,0xf7f6fd,1.99));
 scene.background=new T.Color(0xe5eff9);
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.035;
 const room=mountClassroom(T,scene,new T.Group(),false,english,{scale:.95,sideX:12,table:{z:.2,width:25,depth:10.4,pad:false},frontBench:false});
 const sky=new T.DirectionalLight(0xe8f6ff,.52);
 sky.position.set(3,4,13);scene.add(sky);
 room.room.traverse(o=>{
   if(o.name==='Worktop') {o.material.color.setHex(0xcad5e0);o.material.metalness=.09}
   if(o.name==='Steel rail'){o.material.color.setHex(0x158adc);o.material.metalness=.19}
 });
 const stationary=motionLayer(T), flights=createFlights();
 const makeGroup=p=>{const o=new T.Group();p.add(o);return o;};
 const mat=(color,roughness=.42,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const blue=mat(0x0a85fc,.34,.10),cobalt=mat(0x0e55cc,.35,.13),cyan=mat(0x37c5ff),rubber=mat(0x21344b,.48),dark=mat(0x455c75,.31),slate=mat(0x587b9c,.28,.16),white=mat(0xf6f8f5),alu=mat(0xcad2da,.29,.53),gold=mat(0xffb63e,.29,.26),orange=mat(0xff7c20),red=mat(0xf04b1a);
 const pickables=[],lights=[],wires=[],projected={};
 const pick=(object,key)=>{object.userData.pick=key;pickables.push(object);return object};
 function mesh(o,g,m,x=0,y=0,z=0){let a=new T.Mesh(g,m);o.add(a);a.position.set(x,y,z);a.castShadow=a.receiveShadow=!m.isMeshBasicMaterial;return a}
 const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,32),sphere=new T.SphereGeometry(1,40,24);
 const rounded=new Map();
 function box(o,m,x,y,z,w,h,d){
   const edge=Math.min(w,h,d);
   if(edge<.12){let a=mesh(o,cube,m,x,y,z);a.scale.set(w,h,d);return a}
   const key=[w,h,d].join();
   if(!rounded.has(key)){
     const r=Math.min(.062,edge*.16),g=new T.BoxGeometry(w,h,d,5,5,5);
     const p=g.attributes.position,n=g.attributes.normal;
     const q=V(),a=V(),e=V(w/2-r,h/2-r,d/2-r),lo=e.clone().negate();
     function edgePos(t,len){const u=(t/len+.5)*5;return u<2.5?-len/2+r*u/2:len/2-r*(5-u)/2}
     for(let i=0;i<p.count;i++){
       q.set(edgePos(p.getX(i),w),edgePos(p.getY(i),h),edgePos(p.getZ(i),d));
       a.copy(q).clamp(lo,e);q.sub(a).normalize();
       n.setXYZ(i,q.x,q.y,q.z);a.addScaledVector(q,r);p.setXYZ(i,a.x,a.y,a.z);
     }
     rounded.set(key,g);
   }
   return mesh(o,rounded.get(key),m,x,y,z);
 }
 function cyl(o,m,x,y,z,r,h,axis){let a=mesh(o,rod,m,x,y,z);a.scale.set(r,h,r);if(axis==='z')a.rotation.x=P/2;if(axis==='x')a.rotation.z=P/2;return a}
 function line(o,m,p,q,r){const a=cyl(o,m,...p.clone().lerp(q,.5).toArray(),r,p.distanceTo(q));a.quaternion.setFromUnitVectors(V(0,1,0),q.clone().sub(p).normalize());return a;}
 function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  draw(g,w,h);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
 }
 function plate(o,x,y,z,w,h,map,transparent=false){return mesh(o,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent,toneMapped:false}),x,y,z)}
 function mark(o,x,y,z,w,h,label,bg,ink='#fff'){
  const map=paint(512,Math.round(512*h/w),(g,a,b)=>{g.fillStyle=bg;g.fillRect(0,0,a,b);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font='bold '+b*.74+'px Arial';g.fillText(label,a/2,b*.53,a*.91)});
  return plate(o,x,y,z,w,h,map);
 }
 const env=paint(1024,512,(g,w,h)=>{
  let grad=g.createLinearGradient(0,0,0,h);
  for(const [t,col] of [[0,'#ffffff'],[.17,'#e6efff'],[.31,'#85a5c5'],[.45,'#f6fdff'],[.47,'#2a4867'],[.51,'#172438'],[.57,'#8798a7'],[.69,'#fff8df'],[.85,'#909ca7'],[1,'#495562']])grad.addColorStop(t,col);
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(const x of [64,129,194,490,831,900]){
    g.fillStyle='#ffffff';g.fillRect(x,99,55,135);
    g.fillStyle='#344359';g.fillRect(x+55,95,6,138);
  }
 });env.mapping=T.EquirectangularReflectionMapping;
 const chrome=new T.MeshStandardMaterial({color:0xe4edf9,envMap:env,envMapIntensity:1.3,metalness:.93,roughness:.21});
 const mirror=new T.MeshStandardMaterial({color:0xe6ecf2,envMap:env,envMapIntensity:1.3,metalness:.98,roughness:.095});
 const scale=14.75,baseX=-9.25,z0=-1.05,join=3.23,len=join+scale,baseY=2.17;
 const stand=makeGroup(scene),rail=makeGroup(scene);stand.position.set(baseX,0,z0);
 const posts=[],mount=makeGroup(stand);pick(mount,'slope');
 for(const side of [-1,1]){
   const z=1.35*side;
   box(stand,blue,.33,.24,z,3.04,.32,.49);
   box(stand,cyan,.33,.388,z,2.88,.046,.47);
   for(const x of [-.86,1.52]){
    cyl(stand,rubber,x,.065,z,.18,.13);
    cyl(stand,chrome,x,.426,z,.105,.043);
    box(stand,dark,x,.451,z,.12,.009,.022);
   }
   const post=makeGroup(stand);post.position.set(0,3.68,z);posts.push(post);
   cyl(post,chrome,0,0,0,.069,6.68);
   cyl(post,blue,0,3.343,0,.099,.156);cyl(post,cyan,0,3.422,0,.092,.036);
   cyl(stand,slate,0,.484,z,.159,.18);
   cyl(stand,alu,0,.674,z,.104,.231);
   cyl(mount,slate,0,0,z,.175,.48);
   cyl(mount,chrome,0,0,z,.19,.27,'z');
   cyl(mount,chrome,0,0,side*1.57,.085,.38,'z');
   cyl(mount,blue,0,0,side*1.84,.219,.22,'z');
   cyl(mount,cyan,0,0,side*1.96,.161,.04,'z');
   box(mount,white,0,0,side*1.993,.19,.035,.016);
   box(mount,alu,.29,0,z*.76,.68,.19,.25);
 }
 box(stand,cobalt,.08,.24,0,.4,.26,2.56);
 cyl(mount,chrome,0,0,0,.106,2.71,'z');
 const foot=makeGroup(stand);
 cyl(foot,chrome,0,.87,0,.082,1.68);
 cyl(foot,slate,0,.31,0,.127,.42);
 cyl(foot,alu,0,.16,0,.122,1.65,'z');
 for(const k of [-1,1])cyl(foot,rubber,0,.11,k*.79,.132,.22);
 cyl(foot,blue,0,1.48,0,.19,.13);
 box(foot,slate,0,1.66,0,.46,.26,1.01);
 // Aluminium extrusion with indexed ruler and a rubber catch.
 const span=len+.66;
 box(rail,blue,span/2,-.407,0,span,.712,1.05);
 box(rail,cobalt,span/2,-.72,0,span,.095,1.12);
 box(rail,alu,span/2,-.047,0,span,.094,1.101);
 for(const side of [-1,1]){
   box(rail,chrome,span/2,.018,.50*side,span,.09,.099);
   box(rail,cyan,span/2,-.64,.531*side,span-.05,.046,.018);
 }
 box(rail,cobalt,len+.446,.086,0,.37,.81,1.11);
 box(rail,rubber,len+.27,.234,0,.06,.5,1.06);
 for(const x of [.16,len+.451])cyl(rail,chrome,x,-.414,.537,.079,.057,'z');
 const ruler=paint(4096,140,(g,w,h)=>{
  g.fillStyle='#f6f6ed';g.fillRect(0,0,w,h);g.fillStyle='#162b43';
  g.textAlign='center';g.font='bold 65px Arial';
  for(let i=0;i<=1000;i++){
    const x=(i+18)*w/1036;
    g.fillRect(x-1.5,0,i%50?i%10?1.6:3:6,i%50?i%10?22:42:64);
    if(i%100===0)g.fillText(i/10,x,127);
  }
 });
 plate(rail,join+scale/2,-.358,.536,scale*1.036,.51,ruler);
 mark(rail,2.68,-.357,.54,.498,.32,'cm','#0663c8');
 // Protractor, tick marks rotate with the scale, the bob remains vertical.
 const dial=makeGroup(rail);dial.position.set(1.356,-.344,.657);pick(dial,'slope');
 const arc=new T.CircleGeometry(1.2,96,P,P);
 mesh(dial,arc,alu);
 const dialFace=paint(1024,1024,(g,w,h)=>{
  g.beginPath();g.arc(512,512,500,0,P);g.closePath();g.fillStyle='#fffef7';g.fill();
  g.translate(512,512);g.textAlign='center';g.font='bold 46px Arial';
  for(let i=-90;i<=90;i++){
    g.save();g.rotate(i*P/180);g.fillStyle=i===0?'#d43614':'#183451';
    const n=i%10?i%5?24:43:68;
    g.fillRect(-2,492-n,i%10?3:7,n);
    if(i%10===0 && Math.abs(i)<90)g.fillText(Math.abs(i),0,402);
    g.restore();
  }
 });
 plate(dial,0,0,.012,2.4,2.4,dialFace,true);
 const plumb=makeGroup(dial);
 cyl(plumb,chrome,0,0,.047,.095,.149,'z');
 cyl(plumb,red,0,0,.132,.045,.027,'z');
 cyl(plumb,red,0,-.686,.117,.013,1.32);
 cyl(plumb,gold,0,-1.38,.117,.079,.2);
 mesh(plumb,new T.ConeGeometry(.08,.154,24),gold,0,-1.55,.117).rotation.z=P;
 const starter=makeGroup(rail);
 const release=makeGroup(rail);pick(release,'ball');
 const gateObjects=[];
 for(let i=0;i<2;i++){
   const a=makeGroup(rail),key=i?'b':'a';pick(a,key);
   const color=i?orange:blue;
   for(const side of [-1,1]){
     const z=side*.679;
     box(a,rubber,0,.152,z,.441,1.639,.285);
     box(a,dark,0,.188,z+side*.096,.381,1.399,.119);
     box(a,color,0,.837,z,.451,.095,.309);
     cyl(a,chrome,0,-.321,side*.886,.142,.212,'z');
     cyl(a,rubber,0,-.321,side*1.023,.131,.094,'z');
     cyl(a,alu,0,-.321,side*1.079,.076,.024,'z');
     cyl(a,slate,0,.236,.521*side,.114,.064,'z');
   }
   box(a,dark,0,-.774,0,.457,.119,1.64);
   box(a,slate,0,-.911,0,.36,.152,.99);
   cyl(a,chrome,0,-1.01,.245,.087,.257);
   cyl(a,color,0,-1.096,.245,.122,.157);
   box(a,color,0,1.15,.67,.68,.64,.23);
   mark(a,0,1.159,.791,.63,.57,key.toUpperCase(),i?'#ec560c':'#1064d6');
   cyl(a,rubber,0,.55,.839,.108,.05,'z');
   lights.push(cyl(a,basic(0x314355),0,.55,.873,.077,.031,'z'));
   const laser=line(a,basic(0xe33024),V(0,R*scale,-.5),V(0,R*scale,.5),.009);
   const nozzle=V(0,-1.143,.245);
   gateObjects.push({a,laser,nozzle,key});
 }
 const instant=s.mode==='instant';
 const timer=makeTimer(T,english,instant);const timerPos=V(-3.87,0,3.02);timer.group.position.copy(timerPos);scene.add(timer.group);pick(timer.reset,'reset');pick(timer.group,'reset');
 const live=makeGroup(scene);
 // Digital readout and lamps follow the beam crossings. The surrounding
 // plastic and the rest of the lab stay cached while the ball moves.
 const ball=mesh(live,sphere,mirror);ball.scale.setScalar(R*scale);ball.castShadow=false;pick(ball,'ball');
 const ring=mesh(ball,new T.TorusGeometry(.99,.043,8,48),orange);
 ring.rotation.y=P/2;
 const ballShadow=mesh(live,new T.PlaneGeometry(1.1,.68),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,g=>{
   const p=g.createRadialGradient(64,64,0,64,64,64);p.addColorStop(0,'rgba(16,25,40,.56)');p.addColorStop(1,'rgba(16,25,40,0)');g.fillStyle=p;g.fillRect(0,0,128,128);
 })}));
 const plotMap=paint(1536,620,()=>{});
 plotMap.generateMipmaps=false;
 plotMap.minFilter=T.LinearFilter;
 const plot=mesh(scene,new T.PlaneGeometry(5.86,2.365),new T.MeshBasicMaterial({map:plotMap,toneMapped:false}));
 const monitor=makeChartDisplay(T,scene,plot,{x:2.66,y:0,z:3,tilt:.804});
 pick(monitor,'plot');
 // The graph is on the actual tilted screen. Repaint labels only when
 // the setup changes. Advancing the trace costs one draw range and a dot.
 const pathGeometry=new T.BufferGeometry(),samples=512;
 const traceXY=new T.BufferAttribute(new Float32Array((samples+1)*6),3);
 const faces=[];
 for(let i=0;i<samples*2;i+=2)faces.push(i,i+1,i+2,i+2,i+1,i+3);
 pathGeometry.setAttribute('position',traceXY);pathGeometry.setIndex(faces);
 const trace=mesh(plot,pathGeometry,basic(0x1264c6));
 trace.material.side=T.DoubleSide;trace.frustumCulled=false;
 const dot=mesh(plot,new T.CircleGeometry(.088,32),basic(0xe84617));
 const gx=x=>5.86*(x/1536-.5),gy=y=>2.365*(.5-y/620);
 let chartModel,chartKey;
 function chart(m,t){
   const v=s.graph==='v';
   const prepared=s.built.ball&&s.built.wa&&s.built.wb&&s.b-s.a>=6;
   const stop=Math.min(m.end,Math.max(0,t));
   const max=v?Math.ceil((m.v0+m.end*m.a)*5)/5:1;
   const px=q=>166+1270*q/m.end,py=val=>490-351*val/max;
   const val=q=>v?m.v0+m.a*q:q*(m.v0+m.a*q/2);
   trace.visible=dot.visible=!!prepared&&t>=0;
   if(trace.visible){
     pathGeometry.setDrawRange(0,Math.floor(samples*stop/m.end)*6);
     dot.position.set(gx(px(stop)),gy(py(val(stop))),.009);
   }
   if(chartKey===v&&chartModel===m)return;
   chartKey=v;chartModel=m;
   if(prepared){
     for(let i=0;i<=samples;i++){
       const time=i*m.end/samples,x=gx(px(time)),y=gy(py(val(time)));
       traceXY.setXYZ(2*i,x,y-.026,.005);
       traceXY.setXYZ(2*i+1,x,y+.026,.005);
     }
     traceXY.needsUpdate=true;
   }
   const g=plotMap.image.getContext('2d');
   function text(label,x,y,size,color='#193755',align='left'){
    g.fillStyle=color;g.textAlign=align;g.font='bold '+size+'px Arial';g.fillText(label,x,y);
   }
   const fmt=(n,k)=>english?n.toFixed(k):n.toFixed(k).replace('.',',');
   g.fillStyle='#f9fcff';g.fillRect(0,0,1536,620);
   if(!s.built.ball||!s.built.wa||!s.built.wb){
     const items=['stand','rail','a','b','timer','wa','wb','ball'];
     const index=items.findIndex(k=>!s.built[k]), names=english?['Build the stand','Fit the rail','Attach gate A','Attach gate B','Place the timer','Plug in lead A','Plug in lead B',instant?'Measure the ball':'Place the ball']:['Dựng giá đỡ','Gắn máng đo','Kẹp cổng A','Kẹp cổng B','Đặt đồng hồ','Cắm dây A','Cắm dây B',instant?'Đo đường kính bi':'Đặt bi lên máng'];
     g.fillStyle='#e4efff';g.fillRect(0,0,1536,155);
     text('QUANH LAB',78,109,84,'#104996');
     text(english?'ASSEMBLY':'LẮP DỤNG CỤ',1460,107,72,'#16518f','right');
     text(String(index+1).padStart(2,'0'),69,395,185,'#1369d9');
     text(names[index],346,376,117,'#123256');
     for(let i=0;i<8;i++){g.fillStyle=s.built[items[i]]?'#0eaa85':index===i?'#1679ef':'#d8e5f4';g.fillRect(78+175*i,507,151,36)}
     plotMap.needsUpdate=true;return;
   }
   if(s.b-s.a<6){
     text(english?'Check the gates':'Kiểm tra hai cổng',86,184,121,'#c74315');
     text(english?'B must be 6 cm past A.':'Đặt B sau A ít nhất 6 cm.',86,366,97);
     text('A   '+s.a+' cm       B   '+s.b+' cm',86,522,88,'#2364c8');
     plotMap.needsUpdate=true;return;
   }
   text(v?(english?'Speed  v (m/s)':'Tốc độ  v (m/s)'):(english?'Position  x (m)':'Vị trí  x (m)'),51,79,72);
   text('t (s)',1404,85,67,'#193755','right');
   text(v?'v(t)':'x(t)',860,79,76,'#125bba','center');
   g.lineWidth=4;
   for(let i=0;i<=4;i++){
    const x=166+1270*i/4,y=490-351*i/4;
    g.strokeStyle=i?'#cfdfed':'#234664';g.beginPath();g.moveTo(x,129);g.lineTo(x,490);g.moveTo(166,y);g.lineTo(1452,y);g.stroke();
    if(!(i%2))text(fmt(i*max/4,1),135,y+18,59,'#47617d','right');
    if(!(i%2))text(fmt(i*m.end/4,2),x,586,61,'#47617d','center');
   }
   for(const [gate,lab,col] of [[m.A,'A','#145bcb'],[m.B,'B','#db4b18']]){
     if(!s.built[lab.toLowerCase()])continue;
     const x=px(gate.start),end=px(gate.end);
     if(instant){
       g.fillStyle=col+'30';
       g.fillRect(x,166,end-x,324);
     }
     g.strokeStyle=col;g.lineWidth=5;g.setLineDash([13,14]);
     g.beginPath();g.moveTo(x,166);g.lineTo(x,490);
     if(instant){g.moveTo(end,166);g.lineTo(end,490)}
     g.stroke();g.setLineDash([]);
     text(lab,instant?(x+end)/2:x,149,59,col,'center');
   }
   plotMap.needsUpdate=true;
 }
 // Detailed lead-in: the smooth path of the centre of the ball is offset
 // by the radius along the normal to give the metal support surface.
 let lastH;
 function leadIn(){
   if(lastH===s.height)return;lastH=s.height;
   for(const x of starter.children){x.geometry.dispose()}
   starter.clear();release.clear();
   const H=s.height/100;
   function path(f,z){
     const x=(f-1)*L, d=2*H*x/(L*L),k=Math.hypot(1,d);
     return V(join+scale*(x+R*d/k),scale*(H*(1-f)**2+R-R/k),z);
   }
   const pts=[],ids=[];
   for(let i=0;i<=48;i++){
     pts.push(...path(i/48,-.46).toArray(),...path(i/48,.46).toArray());
     const n=2*i;if(i)ids.push(n-2,n-1,n,n-1,n+1,n);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ids);g.computeVertexNormals();
   mesh(starter,g,alu);
   for(const side of [-1,1]){
     const path3=new T.CatmullRomCurve3(Array.from({length:33},(_,i)=>path(i/32,side*.45)));
     mesh(starter,new T.TubeGeometry(path3,48,.066,10),chrome);
     const q=path(.09,side*.335);
     cyl(release,alu,q.x,q.y/2,q.z,.055,q.y);
   }
   const y=scale*(H+R);
   box(release,slate,.258,y,0,.433,.702,.891);
   box(release,blue,.26,(y-.35)/2,0,.336,y-.35,.807);
   cyl(release,chrome,.26,y-.18,.454,.076,.039,'z');
   box(release,dark,.26,y-.18,.479,.081,.014,.011);
   mark(release,.261,y+.104,.449,.394,.148,english?'GO':'THẢ','#0d5fbc');
   box(release,dark,.489,y,0,.065,.63,.82);
   cyl(release,rubber,.258,y+.345,0,.202,.13);
   cyl(release,orange,.258,y+.46,0,.16,.128);
 }
 const loosePlug=i=>V(i?-1.05:-6.89,.135,2.28);
 function cable(i,from,to,connected,plugging){
   const body=makeGroup(scene);wires.push(body);
   const tint=i?red:blue;
   pick(body,i?'wb':'wa');
   let knots=[from,from.clone().add(V(i?.037:-.037,-.211,.031)),
      V(from.x+(i?.25:-.55),.064,.13),
      V(from.x+(i?.19:-1.49),.064,.77),
      V(to.x+(i?1.29:-1.39),.069,1.54)];
   const plug=makeGroup(body);plug.position.copy(to);
   if(connected){
    knots.push(V(to.x+(i?1.13:-1.09),.65,1.99),V(to.x+(i?.33:-.29),2.24,2.39),to.clone().add(V(0,.31,0)),to);
    cyl(plug,tint,0,.19,0,.104,.39);
    for(let j=0;j<3;j++)cyl(plug,tint,0,.19+j*.069,0,.128,.029);
   }else{
    knots.push(to);line(body,gold,to,to.clone().add(V(0,0,.26)),.05);cyl(body,tint,to.x,to.y,to.z-.11,.125,.361,'z');
   }
   const curve=new T.CatmullRomCurve3(knots);
   // A flexible cord can rest on the desk, but cannot pass through it.
   const point=curve.getPoint.bind(curve);
   curve.getPoint=(t,out)=>{const p=point(t,out);p.y=Math.max(.051,p.y);return p};
   const tube=mesh(body,new T.TubeGeometry(curve,92,.047,10),tint);
   if(!plugging)return;
   // Bend only the free tail. Keep the photogate end fixed and reuse the
   // tube's vertex buffer for the entire insertion.
   const pos=tube.geometry.attributes.position,rest=pos.array.slice();
   tube.frustumCulled=false;
   launch(plug,loosePlug(i),new T.Euler(-P/2,0,0),.56,u=>{
     const delta=plug.position.clone().sub(to);
     for(let n=46;n<=92;n++){
       const weight=T.MathUtils.smoothstep(n,46,92);
       for(let j=11*n;j<11*(n+1);j++){
         const k=j*3;
         pos.setXYZ(j,rest[k]+weight*delta.x,Math.max(.004,rest[k+1]+weight*delta.y),rest[k+2]+weight*delta.z);
       }
     }
     pos.needsUpdate=true;
     tube.frustumCulled=u===1;
   });
 }
 const targets={};
 const shadeMap=paint(256,160,(g,w,h)=>{
   const p=g.createRadialGradient(0,0,0,0,0,1);
   p.addColorStop(0,'rgba(23,47,73,.32)');p.addColorStop(.64,'rgba(23,47,73,.16)');p.addColorStop(1,'rgba(23,47,73,0)');
   g.translate(w/2,h/2);g.scale(w/2,h/2);g.fillStyle=p;g.fillRect(-1,-1,2,2);
 });
 const sm=new T.MeshBasicMaterial({transparent:true,map:shadeMap,depthWrite:false});
 function shade(parent,x,z,w,d){
   const o=mesh(parent,new T.PlaneGeometry(w,d),sm,x,.013,z);o.rotation.x=-P/2;
 }
 shade(scene,3.97,2.78,8.44,3.16);
 shade(timer.group,0,0,6.8,2.95);
 shade(foot,0,0,1.5,2.94);
 for(const z of [-1.35,1.35])shade(stand,.33,z,4.42,1.13);
 // The student starts with a disassembled stand, a rail resting on its
 // side, the gates on their rack and a ball in a recessed magnetic cup.
 const rack=pick(makeGroup(scene),'kit-stand');
 rack.position.copy(stand.position);
 for(const side of [-1,1]){
   const z=1.35*side;
   box(rack,blue,.33,.24,z,3.04,.32,.49);
   for(const x of [-.86,1.52]){
     cyl(rack,rubber,x,.065,z,.18,.13);
     cyl(rack,chrome,x,.423,z,.108,.043);
   }
   shade(rack,.33,z,4.42,1.1);
   cyl(rack,slate,0,.484,z,.159,.18);
   cyl(rack,rubber,0,.581,z,.081,.018);
   const q=-2.56+.27*side;
   cyl(rack,chrome,4.12,.115,q,.078,7.05,'x');
   cyl(rack,cobalt,.62,.115,q,.115,.26,'x');
   cyl(rack,cyan,7.56,.115,q,.115,.24,'x');
 }
 box(rack,cobalt,.08,.24,0,.4,.26,2.56);
 const pads=pick(makeGroup(scene),'kit-rail');
 for(const x of [-5.83,5.77])box(pads,slate,x,.08,z0,.63,.16,1.29);
 const gatesOnBench=gateObjects.map(({a,key},i)=>{
    const spare=pick(makeGroup(scene),'kit-'+key);
    const copy=a.clone();
    delete copy.userData.pick;
    copy.children.at(-1).visible=false;
    spare.add(copy);copy.position.y=1.184;
    box(spare,slate,0,.103,0,.85,.205,1.82);
    box(spare,i?orange:blue,0,.164,.92,.85,.064,.038);
    shade(spare,0,0,1.79,2.98);
    spare.position.set(i?-7.76:-9.04,0,2.23);
    return spare;
 });
 const cup=pick(makeGroup(scene),'kit-ball');cup.position.set(-8.17,0,4.14);
 cyl(cup,cobalt,0,.09,0,.419,.18);
 cyl(cup,cyan,0,.19,0,.387,.046);
 cyl(cup,rubber,0,.217,0,.24,.023);
 shade(cup,0,0,1.44,1.43);
 const spareBall=mesh(cup,sphere,mirror,0,.441,0);spareBall.scale.setScalar(R*scale);
 const stripe=mesh(spareBall,new T.TorusGeometry(.99,.036,8,48),orange);stripe.rotation.set(.25,1.9,.48);

 const coils=[blue,red].map((color,i)=>{
   const coil=pick(makeGroup(scene),i?'wb':'wa');
   coil.position.set(7.65,0,i?3.58:1.62);
   const pts=[V(-1.03,.136,.73)];
   for(let j=0;j<=64;j++){
      const t=P*(.59+j/16);
      pts.push(V(1.15*Math.cos(t),.055+j*.0019,.695*Math.sin(t)));
   }
   pts.push(V(-.72,.153,.813));
   mesh(coil,new T.TubeGeometry(new T.CatmullRomCurve3(pts),128,.052,10),color);
   for(const x of [-1.15,-.85]){
      const z=x===-1.15?.69:.86;
      cyl(coil,color,x,.136,z,.121,.47,'x');
      cyl(coil,gold,x-.334,.136,z,.055,.211,'x');
      cyl(coil,color,x-.192,.136,z,.137,.05,'x');
   }
   box(coil,slate,1.15,.144,0,.19,.288,.19);
   shade(coil,0,.06,3.28,2);
   return coil;
 });
 const socket=i=>timer.sockets[i].clone().add(timer.group.position);
 // The physics state is committed synchronously. A second tap, an undo
 // or an immediate release must always start from exact mounted poses.
 let fitted;
 const landings=[];
 function launch(object,from,fromRotation,lift,onUpdate){
   const to=object.position.clone(),rotation=object.rotation.clone();
   landings.push(()=>{
     object.position.copy(to);object.rotation.copy(rotation);
     onUpdate?.(1);
   });
   flights.move(object,{from,to,fromRotation,lift,onUpdate});
 }
 function settle(){
   if(flights.active)for(const land of landings)land();
   flights.clear();landings.length=0;
   stationary.invalidate();renderer.shadowMap.needsUpdate=true;
   delete canvas.dataset.railFlying;
 }
 function layout(added){
   const b=s.built,θ=s.angle*P/180;
   const oldView=added==='stand'&&s.viewHome?[camera.position.clone(),orbit.target.clone()]:null;
   if(stand.visible!==!!b.stand&&s.viewHome)home();
   stand.visible=!!b.stand;rack.visible=!b.stand;foot.visible=!!b.rail;
   pads.visible=!b.rail;cup.visible=!b.ball;
   for(const [i,k] of ['a','b'].entries())coils[i].visible=gatesOnBench[i].visible=!b[k];
   timer.group.position.copy(timerPos);
   if(!b.timer){timer.group.position.x=-4.64;timer.group.rotation.y=.16}
   else timer.group.rotation.y=0;
   timer.group.userData.pick=b.timer?'reset':'kit-timer';timer.reset.userData.pick=timer.group.userData.pick;
   const cy=baseY+len*Math.sin(θ);
   rail.position.set(baseX,cy,z0);rail.rotation.set(0,0,-θ);plumb.rotation.z=θ;
   mount.position.y=cy-.35;foot.position.x=(len-.14)*Math.cos(θ)-.08;
   leadIn();
   for(const g of wires){
     g.traverse(n=>{if(n.geometry?.type==="TubeGeometry")n.geometry.dispose()});
     pickables.splice(pickables.indexOf(g),1);scene.remove(g);
   }
   wires.length=0;
   rail.updateMatrixWorld(true);
   const here=(u,y=0,z=0)=>rail.localToWorld(V(u,y,z));
   targets.stand=V(baseX+.32,.45,z0);
   targets.rail=here(8,-.33);targets.timer=timerPos.clone().add(V(0,.8,0));
   targets.ball=here(join-scale*L,scale*(s.height/100+R));
   gateObjects.forEach(({a,laser,nozzle,key},i)=>{
    a.visible=!!b[key];a.position.x=join+scale*s[key]/100;

    const wire='w'+key;
    laser.visible=!!b[wire];targets[key]=here(a.position.x,.51);
    targets[wire]=socket(i);
    if(!b[key])return;
    const from=a.localToWorld(nozzle.clone());
    if(b[wire])cable(i,from,socket(b[wire]-1),true,added===wire);
    else cable(i,from,loosePlug(i),false);
    if(added===key){
      const origin=gatesOnBench[i].children[0].getWorldPosition(V());
      const lead=wires.at(-1);
      launch(a,rail.worldToLocal(origin),new T.Euler(0,0,θ),1.55,u=>{
        lead.visible=u===1;
        coils[i].visible=u<1;
      });
    }
   });
   if(!b.rail){
     rail.rotation.set(-P/2,0,0);rail.position.set(baseX+.64,.722,z0);
     plumb.rotation.z=0;rail.updateMatrixWorld(true);
   }
   release.userData.pick=b.rail?(b.ball?'ball':'kit-ball'):'kit-rail';
   dial.userData.pick=b.rail?'slope':'kit-rail';
   if(added==='stand'){
     const eye=camera.position.clone(),target=orbit.target.clone();
     posts.forEach((post,i)=>{
       const start=V(4.12,.115,-2.56+(i?.27:-.27));
       launch(post,start,new T.Euler(0,0,-P/2),1.18,i?null:u=>{
         mount.visible=u===1;
         if(oldView&&s.viewHome){
           camera.position.lerpVectors(oldView[0],eye,u);
           orbit.target.lerpVectors(oldView[1],target,u);
           camera.lookAt(orbit.target);
         }
       });
     });
   }else if(added==='rail'){
     launch(rail,V(baseX+.64,.722,z0),new T.Euler(-P/2,0,0),1.08,u=>{
       plumb.rotation.z=θ*u;
       foot.visible=u===1;
     });
   }else if(added==='timer'){
     launch(timer.group,V(-4.64,0,timerPos.z),new T.Euler(0,.16,0),.34);
   }
   stationary.invalidate();renderer.shadowMap.needsUpdate=true;
 }
 pick(rail,'rail');
 const foreground=[live,plot,...timer.moving,...lights];
 // Depth-only front faces prevent the moving ball from painting over
 // the optical housings when the rest of the bench is cached.
 const occluder=new T.MeshBasicMaterial({colorWrite:false,depthWrite:true});
 const masks=gateObjects.map(({a})=>{
   const group=makeGroup(a);
   const block=box(group,occluder,0,.152,.679,.443,1.64,.292);
   block.renderOrder=-95;block.castShadow=block.receiveShadow=false;
   group.layers.set(1);block.layers.set(1);foreground.push(group);return group;
 });
 let latestM,raf=0;
 function draw(){
   if(disposed||!latestM)return;
   if(gap!==null){
     renderer.render(instrument,closeup);
     return;
   }
   if(flights.tick()){
     renderer.shadowMap.needsUpdate=true;
     if(flights.active)invalidate();
     else settle();
   }
   room.beforeRender(camera);camera.updateMatrixWorld();
   stationary.draw(renderer,scene,camera,!flights.active&&orbit.enabled&&s.viewHome?foreground:null);
   if(!flights.active&&s.phase==='idle')projectParts();
   const sockets=projected['rail-portA']?.el.parentElement;
   if(projected['rail-mount']?.el.hidden!==false&&sockets?.hidden)return;
   for(const key in projected){
     const {el,p}=projected[key];if(el.hidden||el.parentElement.hidden)continue;
     const pt=project(p());el.style.left=Math.max(52,Math.min(canvas.clientWidth-52,pt.x))+'px';
     el.style.top=Math.max(28,Math.min(canvas.clientHeight-24,pt.y))+'px';
   }
   const a=projected['rail-portA']?.el,b=projected['rail-portB']?.el;
   if(a&&b&&!a.parentElement.hidden){
     const xa=parseFloat(a.style.left),xb=parseFloat(b.style.left);
     const gap=(a.offsetWidth+b.offsetWidth)*.5+12;
     if(Math.abs(xa-xb)<gap){
       const cx=Math.min(canvas.clientWidth-gap-5,Math.max(gap+5,(xa+xb)/2));
       a.style.left=cx-gap*.5+'px';b.style.left=cx+gap*.5+'px';
     }
   }
 }
 function invalidate(){if(!disposed&&!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
 function set(m,t,rebuild=false){
   if(disposed)return;
   latestM=m;
   if(landings.length)settle();
   // Do not replay assembly on load, reset, measurement or a bulk setup.
   const additions=rebuild&&fitted?Object.keys(s.built).filter(k=>!fitted[k]):[];
   const added=additions.length===1?additions[0]:null;
   if(rebuild){fitted={...s.built};layout(added)}
   const q=m.at(t),θ=s.angle*P/180,run=s.phase==='running'&&!s.paused;
   const local=V(join+scale*q.x,scale*(q.y+R),0);
   ball.position.copy(rail.localToWorld(local));ball.rotation.z=-q.path/R-θ;
   ball.visible=ballShadow.visible=!!s.built.ball;
   ballShadow.position.copy(rail.localToWorld(V(join+scale*q.x,scale*q.y+.011,0)));
   ballShadow.rotation.set(-P/2,0,-θ,'ZXY');
   if(added==='ball'){
     launch(ball,spareBall.getWorldPosition(V()),spareBall.rotation,1.32,u=>{
       ballShadow.visible=u===1;
     });
   }
   if(flights.active)canvas.dataset.railFlying=added;
   else if(landings.length)settle();
   masks.forEach((mask,i)=>{mask.visible=s.viewHome&&Math.abs(q.x-s[i?'b':'a']/100)<.07});
   const dialReading=timerReading(s,m,q.t);
   timer.update(dialReading);
   lights[0].material.color.setHex(beamLight[dialReading.a]);
   lights[1].material.color.setHex(beamLight[dialReading.b]);
   chart(m,q.t);
   if(run&&!rebuild&&!raf)draw();else invalidate();
 }
 function home(){
   const aspect=host.clientWidth/Math.max(1,host.clientHeight-inset);
   const bare=!s.built.stand;
   const distance=Math.max(bare?16.45:18.05,(bare?40.9:37.7)/aspect);
   orbit.target.set(-.35,bare?.84:aspect>1.65?3.23:2.64,.34);
   camera.position.copy(orbit.target).addScaledVector(V(.038,bare?.69:.25,1).normalize(),distance);
   orbit.maxDistance=distance*1.54;orbit.update();s.viewHome=true;stationary.invalidate();invalidate();
 }
 let inset=0, quality='auto';
 const desk=host.nextElementSibling;
 function resize(keepView=false){
   const w=host.clientWidth,h=host.clientHeight;
   if(!w||!h||disposed)return;
   const k=quality==='auto' ? Math.min(3840/w,2160/h,Math.max(1.5,devicePixelRatio))
     : Math.min(3840/w,2160/h)*(quality==='fhd' ? .5 : 1);
   // In desktop fullscreen the instrument panel is anchored to the
   // bottom, leaving the upper frustum exclusively for the apparatus.
   inset=desk&&getComputedStyle(desk).position==='absolute'?desk.offsetHeight:0;
   const usable=Math.max(1,h-inset);
   const width=Math.max(17,7.4*w/usable);
   closeup.left=-width/2;closeup.right=width/2;
   closeup.top=width*usable/(2*w);closeup.bottom=closeup.top-width*h/w;
   closeup.updateProjectionMatrix();
   const pw=Math.round(w*k),ph=Math.round(h*k);
   if(canvas.width!==pw||canvas.height!==ph)renderer.setSize(pw,ph,false);
   camera.setViewOffset(w,usable,0,0,w,h);
   if(keepView){stationary.invalidate();invalidate()}else home();
 }
 function setQuality(value){quality=value;resize(true)}
 const observer=new ResizeObserver(()=>resize());observer.observe(host);
 const panelObserver=new ResizeObserver(()=>{
   const next=getComputedStyle(desk).position==='absolute'?desk.offsetHeight:0;
   if(inset!==next)resize();
 });
 if(desk)panelObserver.observe(desk);
 orbit.addEventListener('change',()=>{s.viewHome=false;invalidate()});
 resize();
 const ray=new T.Raycaster();
 function aim(x,y){
   ray.setFromCamera({x:x/canvas.clientWidth*2-1,y:1-y/canvas.clientHeight*2},gap===null?camera:closeup);
 }
 // Project real touch points on the loose parts. Thin leads and the ball
 // also accept a near miss inside a small screen-space hit area.
 const loose=new Map();
 function projectParts(){
   loose.clear();
   const add=(key,point)=>{if(!s.built[key])loose.set(key,project(point))};
   add('stand',rack.localToWorld(V(4.12,.16,-2.56)));
   add('rail',rail.localToWorld(V(5.4,-.36,0)));
   add('timer',timer.group.localToWorld(V(0,.83,.89)));
   add('ball',spareBall.getWorldPosition(V()));
   gatesOnBench.forEach((spare,i)=>{
     const key=gateObjects[i].key;
     add(key,spare.localToWorld(V(0,2.342,.791)));
     if(s.built[key])add('w'+key,loosePlug(i));
   });
   canvas.dataset.railParts=JSON.stringify(Object.fromEntries(loose));
 }
 function hit(x,y){
   aim(x,y);
   if(gap!==null)return ray.intersectObject(tool.sliding,true).length?'slide':null;
   for(const {object} of ray.intersectObjects(pickables,true)){
     if(object.material===sm)continue;
     let key,show=true;
     for(let a=object;a;a=a.parent){if(!a.visible)show=false;if(!key)key=a.userData.pick}
     if(show&&key==='rail'){if(!s.built.rail)return 'kit-rail';continue}
     if(show&&key==='plot'&&!s.built.rail)continue;
     if(show&&key)return key;
   }
   if(!flights.active){
     let closest=18,id;
     for(const [k,p] of loose){
       const d=Math.hypot(p.x-x,p.y-y);
       if(!s.built[k]&&d<closest){closest=d;id=k.startsWith('w')?k:'kit-'+k}
     }
     return id;
   }
 }
 function project(v){
   const q=v.clone().project(camera);return {x:(q.x+1)*canvas.clientWidth/2,y:(1-q.y)*canvas.clientHeight/2}
 }
 function getPos(x,y){
   if(gap!==null)return {mm:(x/canvas.clientWidth-.5)*(closeup.right-closeup.left)/tool.unitsPerMm};
   aim(x,y);const pos=ray.ray.intersectPlane(new T.Plane(V(0,0,1),-z0),V());
   return pos?{cm:Math.round(100*(rail.worldToLocal(pos.clone()).x-join)/scale),angle:Math.round(180/P*Math.asin(Math.max(0,Math.min(.45,(pos.y+.35-baseY)/len))))}:null;
 }
 function bind(key,el,up=0){projected[el.id]={el,p:()=>targets[key].clone().add(V(0,up,0))}}
 function caliper(value){
   const before=gap;
   gap=value;
   if(value!==null){
     if(!tool){tool=makeCaliper(T,english,D*1000);instrument.add(tool.group)}
     tool.set(value);
   }else if(before!==null){
     stationary.invalidate();
     renderer.shadowMap.needsUpdate=true;
   }
   orbit.enabled=value===null;
   invalidate();
 }
 function destroy(){
   disposed=true;observer.disconnect();panelObserver.disconnect();cancelAnimationFrame(raf);
   flights.clear();landings.length=0;
   orbit.dispose();stationary.dispose();room.dispose();
   const resources=new Set([env,shadeMap,...rounded.values()]);
   for(const world of [scene,instrument])world.traverse(child=>{
     if(child.geometry)resources.add(child.geometry);
     if(child.shadow)resources.add(child.shadow);
     if(child.material){
       for(const mat of [child.material].flat()){
         resources.add(mat);
         for(const x of Object.values(mat))if(x?.isTexture)resources.add(x);
       }
     }
   });
   for(const x of resources)x.dispose();
   renderer.dispose();canvas.remove();
 }
 return {canvas,home,setQuality,project,targets,set,hit,bind,getPos,orbit,invalidate,caliper,destroy};
}
