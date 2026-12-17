import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {board,graduation,quadrant,springScale,logger} from './moment-panel.js?v=179';

const pi=Math.PI,V=T.Vector3,rad=pi/180;
export const unit=4.2,origin=new V(-15.55,8.12,-.13);
export const reach=force=>7.7+.068*force;

export function equipment(renderer,scene,en){
 const {paint,flat,mesh,box,cyl,group,wire,ring,shadow,panel,label,text,silver,chrome,gold,white,dark}=labKit(renderer,en);
 const blue=paint(0x117be2,.33,.25),azure=paint(0x32a8ff,.23,.25),ceramic=paint(0xf9fbff,.17,.32),
   orange=paint(0xff7004,.21,.26),amber=paint(0xffb220,.35,.28),mint=paint(0x05c58f,.22,.25);
 const ink='#234457',sky='#b7e4ff',sand='#ffdc98',leaf='#a3f5d7';
 const rack=group(scene),tray=group(scene,0,0,5.56),stand=group(scene,13.43,0,-1.26);
 const {x:X,y:Y,z:Z}=origin;
 const top=f=>{f.rotation.x=-pi/2;return f};
 const bit=new T.CylinderGeometry(.089,.089,.035,6);
 function bolt(p,x,y,z){
  cyl(p,chrome,x,y,z,.16,.081,'z');
  mesh(p,bit,dark,x,y,z+.048).rotation.x=pi/2;
 }
 function knob(p,x,y,z,r,mat){
  cyl(p,mat,x,y,z,r,.33,'z');
  for(let i=0;i<24;i++){
   const a=i*pi/12;
   cyl(p,silver,x+r*Math.cos(a),y+r*Math.sin(a),z,.024,.26,'z');
  }
  cyl(p,chrome,x,y,z+.176,r*.79,.061,'z');bolt(p,x,y,z+.23);
 }
 function foot(p,x,z,span){
  for(const k of [-1,1])cyl(p,dark,x,.115,z+k*(span/2-.5),.405,.23);
  box(p,blue,x,.392,z,1.92,.38,span,.15);
  box(p,silver,x,.63,z,1.77,.172,span-.12);
  box(p,azure,x,.83,z,1.507,.34,2.44);
  for(const k of [-1,1])cyl(p,chrome,x,.73,z+k*(span/2-.52),.18,.069);
 }

 // Freestanding magnetic board on two weighted feet with extruded rails.
 shadow(scene,-5,-2.65,31.1,10.4);
 const cx=-5.02,cy=9.74;
 for(const x of [-16.66,6.62]){
  foot(rack,x,-2.49,7.35);
  box(rack,silver,x,8.83,-3.27,.903,16.38,.843,.12);
  box(rack,blue,x,1.77,-3.19,1.26,1.84,1.23);
  for(const y of [1.68,17.49])bolt(rack,x,y,-3.72);
 }
 box(rack,blue,cx,cy,-2.72,25.58,17.97,.827,.229);
 box(rack,chrome,cx,cy,-2.38,25.39,17.88,.421,.16);
 box(rack,white,cx,cy,-2.136,25.067,17.556,.21);
 panel(rack,cx,cy,-2.021,24.9,17.39,2660,1858).update(board);
 for(const k of [-1,1]){
  box(rack,blue,cx,cy+k*8.803,-2,25.35,.291,.284,.083);
  box(rack,azure,cx+k*12.541,cy,-2,.191,17.6,.258,.074);
  for(const j of [-1,1]){
   const x=cx+k*12.264,y=cy+j*8.51;
   box(rack,blue,x,y,-1.978,.96,.893,.319,.148);
   bolt(rack,x,y,-1.788);
  }
 }
 label(rack,-12.27,17.09,-1.99,7.69,1.049,'QUANH LAB   /   M–30',sky,ink,.619);
 cyl(rack,blue,X,Y,-1.804,1.19,.489,'z');
 cyl(rack,silver,X,Y,-1.488,.989,.222,'z');
 ring(rack,chrome,X,Y,-1.336,.882,.081,true);
 cyl(rack,chrome,X,Y,-.822,.285,1.363,'z');
 for(let j=0;j<6;j++)bolt(rack,X+.73*Math.cos(j*pi/3),Y+.73*Math.sin(j*pi/3),-1.336);

 // Logger with a tilt joint and physical capture button.
 shadow(scene,13.41,-1.4,12.75,9.22);
 for(const k of [-1,1]){
  foot(stand,k*3.285,0,6.62);
  box(stand,silver,k*3.285,4.9,-.46,.79,8,.842);
  box(stand,blue,k*3.285,1.79,-.456,1.03,1.6,1.044);
  cyl(stand,blue,k*3.285,7.68,-.37,.614,1.066,'x');
 }
 box(stand,azure,0,3.08,-.43,6.278,.344,.5);
 const caseBox=group(stand,0,10.16,.69);caseBox.rotation.x=-.201;stand.rotation.y=-.124;
 box(caseBox,blue,0,0,-.146,10.614,12.62,1.22,.37);
 box(caseBox,silver,0,0,.14,10.421,12.458,.879,.248);
 box(caseBox,ceramic,0,0,.553,10.302,12.21,.435,.17);
 box(caseBox,azure,0,.568,.758,9.83,10.215,.224,.101);
 const lcd=panel(caseBox,0,.57,.883,9.552,9.87,1440,1488);
 label(caseBox,-1.791,-5.214,.787,5.784,.815,'QUANH LAB   /   M',sky,ink,.698);
 for(let j=0;j<5;j++)cyl(caseBox,j?azure:mint,1.542+j*.331,-5.21,.801,.103,.083,'z');
 for(const k of [-1,1]){
  for(let j=-5;j<=5;j++)box(caseBox,silver,k*2.82,j*.46,-.752,2.951,.182,.077);
  bolt(caseBox,k*4.78,-5.754,.784);
 }
 const read=group(caseBox,3.868,-5.21,.778);
 for(const [m,r,z] of [[blue,.59,.121],[chrome,.472,.234],[mint,.383,.36]])cyl(read,m,0,0,z,r,.19,'z');
 label(read,0,0,.464,.5,.47,'●',null,'#075b50',.925);

 // The three fitted recesses double as a distance, tension and angle display.
 shadow(scene,0,5.55,37.25,6.83);
 box(tray,blue,0,.248,0,32.994,.495,5.284,.181);
 box(tray,azure,0,.504,0,32.945,.28,5.21,.128);
 box(tray,silver,0,.716,0,32.882,.214,5.119,.087);
 box(tray,ceramic,0,.855,0,32.475,.15,4.838);
 const bays=[[-8.043,15.764],[4.953,9.677],[13.115,5.79]].map(([x,w],i)=>{
  box(tray,[blue,orange,mint][i],x,.945,-.488,w,.157,3.27,.056);
  box(tray,silver,x,1.001,-.489,w-.192,.099,3.055,.042);
  const b=panel(tray,x,.949,1.72,w,1.017,1024,144);top(b.face);return b;
 });
 for(const sign of [-1,1])for(let k=0;k<9;k++)box(tray,silver,sign*(10.84+k*.485),.394,2.64,.203,.367,.069);
 const strip=panel(tray,0,.377,2.666,19.494,.604,1900,86);

 // Beam scale, clamped eye and moving protractor. The eye centre is on OP.
 const arm=group(scene),slide=group(arm),sensor=group(scene);
 const length=unit*3;
 box(arm,blue,length/2,0,0,length+1.07,1.338,.572,.117);
 box(arm,chrome,length/2,.028,.305,length+.644,1.066,.09);
 box(arm,ceramic,length/2,.042,.361,length+.38,.925,.058);
 panel(arm,length/2,.042,.406,length,.923,2600,198).update((g,w,h)=>graduation(g,w,h,en));
 for(const z of [-.223,.219])cyl(arm,silver,length/2,.689,z,.086,length+.58,'x');
 for(const x of [-.4,length+.409])box(arm,azure,x,0,0,.25,1.45,.85,.074);
 box(slide,orange,0,0,.04,.777,1.755,.968,.109);
 box(slide,chrome,0,.044,.556,.623,1.26,.122);
 cyl(slide,amber,0,0,.688,.432,.168,'z');
 ring(slide,chrome,0,0,.812,.293,.085,true);
 cyl(slide,orange,0,0,.857,.149,.125,'z');
 for(const x of [-.233,.233])bolt(slide,x,-.68,.521);
 const pro=panel(slide,1.548,1.548,-.47,3.196,3.196,952,952,true);
 pro.update(quadrant);
 const hub=group(sensor);
 for(const [m,r,z,h] of [[silver,.852,-.221,.4],[blue,.788,.031,.245],[chrome,.629,.191,.124],[mint,.533,.286,.125]])
  cyl(hub,m,0,0,z,r,h,'z');
 for(let i=0;i<20;i++){
  const a=i*pi/10;
  cyl(hub,chrome,.823*Math.cos(a),.823*Math.sin(a),-.21,.052,.181,'z');
 }
 label(hub,0,0,.359,.759,.766,'O',null,'#183c39',.915);

 // Spring scale: fixed anchor on the board, aluminium spine, sliding
 // measuring rod and extensible coil. The hook stays on the line of pull.
 const gauge=group(scene),rod=group(gauge),anchor=group(gauge);
 box(gauge,orange,-2.65,0,0,4.911,1.636,.487,.171);
 box(gauge,ceramic,-2.61,0,.254,4.644,1.468,.136,.063);
 box(gauge,silver,-2.689,.234,.346,4.187,.655,.064);
 for(const y of [-.761,.734])cyl(gauge,chrome,-2.584,y,.188,.062,4.689,'x');
 box(gauge,amber,-5.007,0,.211,.252,1.534,.414,.103);
 for(const x of [-5.018,-.37])for(const y of [-.536,.539])bolt(gauge,x,y,.422);
 panel(gauge,-2.98,-.364,.354,2.423,.661,1024,228).update(springScale);
 label(gauge,-1.145,-.352,.367,1.013,.538,'N',sky,ink);
 knob(gauge,0,0,.003,.629,azure);
 cyl(anchor,silver,0,0,-.882,.31,1.77,'z');
 cyl(anchor,blue,0,0,-1.766,.577,.255,'z');
 const helix=Array.from({length:199},(_,i)=>{
  const u=i/198,a=u*pi*33;
  return [-u,.224*Math.cos(a),.224*Math.sin(a)];
 });
 const spring=wire(gauge,chrome,helix,.047,209);
 spring.position.set(-1.031,.168,.573);
 cyl(gauge,gold,-.88,.168,.571,.221,.301,'x');
 box(rod,orange,0,-.107,.595,.109,1.035,.111,.025);
 cyl(rod,chrome,-1.482,.168,.571,.077,2.968,'x');
 cyl(rod,amber,0,.168,.571,.257,.143,'x');
 ring(rod,chrome,-3.186,.052,.574,.235,.07,true);
 const cord=cyl(scene,flat(0xf27703),0,0,0,.052,1,'x');
 const setup=group(scene,X,Y,Z);

 const extension=cyl(setup,flat(0xf78e15),0,0,0,.044,1,'x');
 const forceTag=panel(setup,0,0,0,3.35,.951,520,136);
 // The instrument settings remain readable when a hand covers the scale.
 const plate=group(rack,2.25,4.054,-1.909);
 box(plate,blue,0,0,0,8.81,5.298,.211,.103);
 box(plate,silver,0,0,.121,8.676,5.169,.168,.08);
 box(plate,ceramic,0,0,.209,8.54,5.062,.122,.057);
 for(const k of [-1,1])for(const j of [-1,1])bolt(plate,k*4.061,j*2.309,.276);
 const settings=panel(plate,0,0,.281,7.55,4.438,1024,602);
 // The transversal through O ends at H on the line of action, so the
 // green edge remains at right angles even when H is below the lever.
 const violet=flat(0x8135cf),green=flat(0x00906c),warm=flat(0xef6400);
 const geom=group(setup),perp=group(geom);
 const lengths=cyl(perp,green,0,0,0,.058,1,'x');
 const footMark=group(perp);
 ring(footMark,green,0,0,0,.119,.045,true);
 cyl(footMark,green,-.199,.386,0,.036,.405,'x');
 cyl(footMark,green,-.398,.193,0,.036,.387);
 const dTag=panel(geom,0,0,0,3.852,.975,608,154);
 const trace=Array.from({length:17},()=>cyl(geom,warm,0,0,0,.033,1,'x'));
 const delta=group(setup),tip=new T.ConeGeometry(.212,.496,22);
 function arrow(m){
  const a=group(delta),bar=cyl(a,m,0,0,0,.089,1,'x'),head=mesh(a,tip,m,0,0,0,false);
  head.rotation.z=-pi/2;
  return (len,angle,x,y,z)=>{
   a.visible=len>.002;
   if(!a.visible)return;
   const k=Math.min(1,len/.6);
   a.position.set(x,y,z);a.rotation.z=angle;
   bar.scale.set(.089*k,len-.42*k,.089*k);bar.position.x=(len-.42*k)/2;
   head.scale.setScalar(k);head.position.x=len-.248*k;
  };
 }
 const F=arrow(warm),Fp=arrow(violet);
 // This arc shows the sense of the applied moment. The holding sensor
 // prevents the beam itself from rotating.
 const turn=group(delta,0,0,.82);
 const arc=mesh(turn,new T.TorusGeometry(1.578,.073,10,56,1.89),violet,0,0,0,false);
 arc.rotation.z=1.058;
 mesh(turn,tip,violet,-1.572,.153,0,false).rotation.z=pi-.079;
 label(turn,-.401,2.16,0,1.182,.84,'M','#eadbff','#6821ac');
 const projection=cyl(delta,violet,0,0,0,.03,1,'x');
 const perpTag=label(delta,0,0,0,1.36,.898,'F⊥','#ead8ff','#6315a0');
 const ringPin=origin.clone(),grip=origin.clone();
 const list=[
  {o:arm,home:new V(-14.422,1.584,5.011),grip:[6.31,0,.484]},
  {o:gauge,home:new V(8.855,1.469,5.001),grip:[-2.72,0,.567]},
  {o:sensor,home:new V(13.115,1.533,5.008),grip:[0,0,.397]}
 ];
 const goals=[origin.clone(),new V(),origin.clone()];
 // Use visual centres for the drag destinations, not the end pivots.
 const drops=[new V(X+length/2,Y,Z),new V(),origin.clone()];
 const fmt=(x,p=2)=>x.toFixed(p).replace('.',en?'.':',');
 function annotate(canvas,s,bg,fg){
  if(canvas.caption===s)return;
  canvas.caption=s;
  canvas.update((g,w,h)=>{
   g.fillStyle=bg;g.fillRect(0,0,w,h);
   text(g,s,w/2,h*.526,h*.72,fg,w*.92);
  });
 }
 let a=0,last='',lastRead='';
 function update(s,p,opts,placed){
  const n=placed.filter(Boolean).length,complete=n===3;
  a=p.angle*rad;
  const r=p.distance*unit,c=Math.cos(a),v=Math.sin(a),l=reach(p.force);
  ringPin.set(X+r,Y,Z);grip.set(X+r+l*c,Y+l*v,Z);
  slide.position.x=r;
  goals[0].z=Z-.841;
  goals[1].copy(grip);
  goals[2].z=Z-.051;
  drops[1].set(grip.x-2.493*c,grip.y-2.493*v,Z);
  const stretch=p.force*.068;
  spring.scale.x=.929+stretch;
  rod.position.x=-1.96-stretch;
  cord.visible=placed[1];
  const tether=l-1.96-stretch-3.396;
  cord.rotation.z=a+pi/2;cord.scale.y=tether;
  cord.position.set(X+r+c*tether/2,Y+v*tether/2,Z+.574);
  setup.visible=placed[1];
  geom.visible=complete&&opts.line;
  delta.visible=complete&&opts.vectors;
  const d=r*v;
  perp.rotation.z=a-pi/2;perp.position.z=.958;
  const trim=Math.min(.442,d*.3);
  lengths.scale.y=d-trim;lengths.position.x=(d+trim)/2;
  lengths.visible=d>1e-6;
  footMark.visible=d>.52&&r*c>.52;
  footMark.position.x=d;
  dTag.face.position.set(Math.min(11.041,d*v+2.567),-Math.max(1.68,d*c+.115),1.056);
  const span=r*c+Math.min(1.242,(Y-1.302-d*c)/Math.max(.001,v));
  trace.forEach((b,i)=>{
   const t=span*(i+.55)/trace.length;
   b.position.set(r-t*c,-t*v,.925);b.rotation.z=a+pi/2;
   b.scale.y=span*.032;
  });
  turn.visible=p.moment>0;
  const len=p.force*.143;
  F(len,a,r,0,1.012);
  Fp(p.angle>=88?0:len*v,pi/2,r,0,.97);
  projection.visible=len*c>.2&&v>.02;
  projection.position.set(r+len*c/2,len*v,.929);projection.scale.y=len*c;
  perpTag.visible=len*v>.44&&p.angle<84;
  perpTag.position.set(r-.922,Math.max(.982,len*v*.756),1.072);
  extension.rotation.z=a+pi/2;extension.scale.y=3.219;
  extension.position.set(r+1.617*c,1.617*v,.619);
  forceTag.face.position.set(Math.min(20.68,r+l*c+2.68*v),Math.min(9.48,l*v+1.681*c),.979);
  const signature=[n,p.distance,p.angle,p.force,s.sampled,s.recorded].join('/');
  if(last===signature)return;
  last=signature;
  const values=['r = '+fmt(p.distance)+' m','F = '+fmt(p.force,1)+' N','α = '+p.angle+'°'];
  const names=en?['1   LEVER ARM','2   SPRING SCALE','3   SENSOR']:['1   THANH ĐÒN','2   LỰC KẾ','3   ĐẦU ĐO'];
  bays.forEach((b,i)=>annotate(b,complete?values[i]:names[i],[sky,sand,leaf][i],ink));
  settings.update((g,w,h)=>{
    g.fillStyle='#e6f4ff';g.fillRect(0,0,w,h);
    g.fillStyle='#c5e7ff';g.fillRect(0,0,w,142);
    text(g,'M = F r sin α',w/2,72,114,'#6634ae',w*.921);
    const keys=['r','F','α'],vals=[fmt(p.distance)+' m',fmt(p.force,1)+' N',p.angle+'°'];
    for(let i=0;i<3;i++){
     const y=223+i*149,col=['#096698','#b04500','#007363'][i];
     g.fillStyle='#fff';g.fillRect(223,y-66,790,132);
     text(g,keys[i],110,y,112,col,188);
     text(g,placed[i===0?0:1]?vals[i]:'—',612,y,109,col,752);
    }
  });
  annotate(strip,complete?'M = '+fmt(p.moment,3)+' N·m    /    d = '+fmt(p.arm,3)+' m':'QUANH LAB     /     M–30',sky,ink);
  if(placed[1]){
   annotate(forceTag,fmt(p.force,1)+' N','#ffe7c4','#8a3300');
   annotate(dTag,'d = '+fmt(p.arm,3)+' m','#bff6e5','#006747');
  }
  const reading=complete?signature:String(n);
  if(reading!==lastRead){
   lastRead=reading;lcd.update((g,w,h)=>logger(g,w,h,en,p,n,s));
  }
 }
 function position(i,u){
  const {o,home}=list[i];
  // Lift to clear the front lip, rotate in free space and seat axially.
  const t=T.MathUtils.smoothstep(u,.139,.943);
  o.position.lerpVectors(home,goals[i],t);
  o.position.y+=2.59*Math.sin(pi*u);
  o.position.z+=1.23*Math.sin(pi*u);
  o.rotation.set(-pi/2*(1-u),0,i===1?a*u:0);
  if(i===0)pro.face.visible=u>.14;
  if(i===1){
   anchor.visible=u>.987;
   rod.visible=u>.981;
  }
 }
 batch(rack);batch(stand,[read]);batch(tray);batch(arm,[slide]);batch(gauge,[rod,anchor,spring]);batch(hub);
 return {list,drops,grip,ringPin,read,lcd,update,position};
}
function batch(root,skip=[]){
  const groups=new Map();
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4();
  function walk(parent){
    for(const o of parent.children){
      if(skip.includes(o))continue;
      if(o.isGroup){walk(o);continue}
      if(!o.isMesh||o.material.transparent||o.isInstancedMesh)continue;
      const key=[o.material.id,o.geometry.id,o.castShadow,o.receiveShadow].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(o);
    }
  }
  walk(root);
  for(const parts of groups.values()){
    if(parts.length<3)continue;
    const first=parts[0],many=new T.InstancedMesh(first.geometry,first.material,parts.length);
    many.castShadow=first.castShadow;many.receiveShadow=first.receiveShadow;
    parts.forEach((o,i)=>{
      many.setMatrixAt(i,m.multiplyMatrices(inv,o.matrixWorld));
      o.removeFromParent();
    });
    root.add(many);
  }
}
