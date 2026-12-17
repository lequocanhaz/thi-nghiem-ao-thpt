import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {dial,logger,zero} from './vector-sum-panel.js?v=178';

const pi=Math.PI,rad=pi/180,V=T.Vector3;
export const origin=new V(-6.54,7.08,-.2);
export const azimuth=angle=>(zero+angle)*rad;
const X=origin.x,H=origin.y,Z=origin.z;
const polar=(r,a,h=H)=>new V(X+r*Math.cos(a),h,Z-r*Math.sin(a));

export function equipment(renderer,scene,en){
 const {paint,flat,mesh,box,cyl,ring,group,panel,text,shadow,label,
   chrome,white,silver,gold,dark}=labKit(renderer,en);
 const mint=paint(0x27e0c7,.23,.275),trim=paint(0x179b94,.35,.31);
 const teal=paint(0x00c68b,.27,.26),amber=paint(0xff800c,.25,.27),sky=paint(0x00b8ff,.26,.22);
 const enamel=paint(0xfffcf0,.14,.28),brass=paint(0xffbc52,.65,.26);
 const lime=flat(0x00dc9c),coral=flat(0xff6514),ink=flat(0x344641);
 const colors=['#815110','#a63900','#00648a','#006346'];
 const tints=['#ffe396','#ffceb0','#aae9ff','#a2f5ce'];
 const accents=['#f8b128','#ff7717','#12b8ed','#14c688'];
 const hub=group(scene,X,0,Z),fixed=group(scene),kit=group(scene);
 const top=o=>{o.rotation.x=-pi/2;return o};
 const hex=new T.CylinderGeometry(.106,.106,.069,6);
 const Vpin=new T.CylinderGeometry(.019,.019,.24,8);
 function bolt(p,x,y,z){
  cyl(p,silver,x,y,z,.17,.062);mesh(p,hex,dark,x,y+.044,z);
 }
 function screw(p,x,y,z){
  cyl(p,chrome,x,y,z,.132,.065,'z');mesh(p,hex,trim,x,y,z+.046).rotation.x=pi/2;
 }
 function knob(p,x,y,z,r=.34){
  cyl(p,trim,x,y,z,r,.254);cyl(p,silver,x,y+.127,z,r*.85,.066);
  for(let j=0;j<24;j++){
   const a=j*pi/12;
   mesh(p,Vpin,silver,x+Math.cos(a)*r,y,z+r*Math.sin(a));
  }
 }
 // Machined table, indexed outer rail and three screw-in legs.
 shadow(scene,X,Z,21,19);
 for(const a of [pi/2,pi*7/6,pi*11/6]){
  const p=group(hub,5.83*Math.cos(a),0,-5.83*Math.sin(a));
  shadow(scene,p.position.x+X,p.position.z+Z,4.1,3.42);
  for(const [mat,r,y,h] of [[dark,.831,.129,.258],[mint,.81,.34,.208],[chrome,.5,.56,.235],
    [silver,.347,2.94,4.69],[mint,.484,4.85,.986],[chrome,.53,5.26,.126],[trim,.677,5.42,.253]])
   cyl(p,mat,0,y,0,r,h);
  knob(p,0,.845,0,.57);
  for(let i=0;i<3;i++)ring(p,trim,0,4.66+i*.144,0,.488,.032);
 }
 const deck=H-.972;
 for(const [mat,r,y,height] of [[trim,7.27,deck-.644,.38],[mint,7.45,deck-.423,.45],
  [chrome,7.48,deck-.159,.094],[enamel,7.45,deck-.064,.127]])
   mesh(hub,new T.CylinderGeometry(r,r,height,192),mat,0,y,0);
 const scale=panel(hub,0,deck+.006,0,14.71,14.71,3072,3072);
 scale.face.geometry=new T.CircleGeometry(1,240);scale.face.scale.setScalar(7.355);top(scale.face);
 scale.update(dial);
 ring(hub,chrome,0,deck+.032,0,7.389,.053);
 for(let i=0;i<12;i++){
  const a=pi*i/6,part=group(hub);
  part.rotation.y=a;
  box(part,silver,7.436,deck-.405,0,.068,.218,.59,.025);
  cyl(part,trim,7.486,deck-.41,0,.079,.043,'x');
 }
 cyl(hub,silver,0,deck+.145,0,.364,.285);
 cyl(hub,chrome,0,deck+.722,0,.123,1.288);
 cyl(hub,trim,0,deck+1.371,0,.162,.124);
 cyl(hub,lime,0,deck+1.439,0,.111,.038);
 const centre=group(kit);
 ring(centre,brass,0,0,0,.522,.103);
 ring(centre,gold,0,.067,0,.53,.053);
 const lamps=Array.from({length:5},(_,j)=>{
   const x=(j-2)*.411,z=Math.sqrt(7.451**2-x*x);
   cyl(hub,silver,x,deck-.42,z,.136,.095,'z');
   return cyl(hub,lime,x,deck-.42,z+.058,.091,.026,'z');
 });
 // Right-side acquisition unit. Its hinged display can be viewed head-on.
 const stand=group(fixed,9.33,0,-3.42);stand.rotation.y=-.095;
 shadow(scene,9.33,-3.42,14.63,8.7);
 for(const s of [-1,1]){
   const x=s*3.28;
   for(const k of [-1,1])cyl(stand,dark,x,.136,k*2.038,.432,.272);
   box(stand,trim,x,.319,0,1.95,.235,5.23,.11);
   box(stand,mint,x,.531,0,1.93,.379,5.12,.144);
   box(stand,silver,x,.731,0,1.73,.082,4.84);
   bolt(stand,x,.812,1.978);
   box(stand,chrome,x,2.978,-.492,.827,4.46,.781);
   box(stand,mint,x,1.326,-.492,1.12,1.24,1.102);
   cyl(stand,trim,x,4.71,-.48,.655,1.215,'x');
   box(stand,silver,x,4.83,.244,.708,.91,1.76);
 }
 box(stand,trim,0,1.66,-.497,6.979,.659,.287);
 label(stand,0,1.673,-.314,4.32,.589,'QUANH LAB','#c6f7ee','#27554b');
 const body=group(stand,0,7.56,0);body.rotation.x=-.514;
 box(body,mint,0,0,-.212,11.9,9.78,1.37,.39);
 box(body,silver,0,0,.188,11.77,9.67,.728,.248);
 box(body,enamel,0,0,.481,11.582,9.51,.36,.173);
 box(body,trim,0,.473,.663,11.16,8.006,.186,.088);
 const lcd=panel(body,0,.474,.765,10.901,7.723,1792,1269);
 label(body,-2.61,-4.091,.673,5.21,.717,'QUANH LAB   /   FT–03','#b6f6e4','#215345');
 for(let j=0;j<7;j++)cyl(body,j===0?lime:trim,.584+j*.436,-4.097,.68,.142,.082,'z');
 for(const s of [-1,1]){
  screw(body,5.53*s,-4.11,.679);
  for(let j=-5;j<=5;j++)box(body,trim,s*3.29,j*.456,-.916,2.53,.185,.062);
 }
 const read=group(body,4.51,-4.102,.665);
 for(const [m,r,z,h] of [[trim,.491,.056,.159],[chrome,.439,.17,.096],[lime,.36,.269,.116]])
  cyl(read,m,0,0,z,r,h,'z');
 label(read,0,0,.34,.59,.47,'●',null,'#0a5469',.91);
 // Four padded seats for the loose components; shutters below the seats
 // become a live tension display once the corresponding part is mounted.
 const tray=group(fixed,8.79,0,4.664);
 const tx=[-4.83,-1.8,1.48,4.761];
 shadow(scene,8.79,4.67,16.4,8.126);
 box(tray,trim,0,.236,0,13.223,.45,6.3,.174);
 box(tray,mint,0,.535,0,13.184,.429,6.252,.184);
 box(tray,silver,0,.751,0,12.988,.137,6.083,.056);
 box(tray,white,0,.842,0,12.758,.153,5.878,.07);
 const bays=tx.map((x,i)=>{
   const w=i?3.01:2.567;
   box(tray,[gold,amber,sky,teal][i],x,.94,-.558,w,.106,4.174,.054);
   box(tray,trim,x,.988,-.558,w-.145,.069,4.009,.026);
   box(tray,silver,x,1.027,-.558,w-.266,.063,3.846);
   const b=panel(tray,x,.932,2.229,w,1.144,480,196);
   top(b.face);return b;
 });
 const peg=group(tray,tx[0],1.057,-.53);
 cyl(peg,dark,0,.352,0,.327,.703);cyl(peg,gold,0,.708,0,.321,.05);
 for(const sign of [-1,1])for(let j=0;j<7;j++)box(tray,dark,sign*(3.82+j*.342),.525,3.127,.151,.363,.078);
 for(const x of [-1.161,1.161])cyl(tray,silver,x,.494,3.143,.103,.054,'z');
 label(tray,0,.494,3.163,1.993,.383,'FT–03','#b6f6e4','#215345');

 // Bearing wheels with twin cheeks and a working groove. A clamp and
 // a pre-threaded hanger are one assembly. The load descends on seating.
 function pulley(mat,key,index){
   const o=group(kit),wheel=group(o,0,-.683,0);
   const strand=index===1?flat(0xe35a04):flat(0x009ddf);
   const clamp=group(o);
   box(clamp,mat,-.953,-.821,0,1.395,.296,1.168,.105);
   box(clamp,trim,-.881,-1.446,0,.345,1.253,1.013,.089);
   box(clamp,mat,-1.158,-1.976,0,.94,.241,1.07,.066);
   cyl(clamp,chrome,-1.354,-1.997,0,.11,.704);
   knob(clamp,-1.354,-2.345,0,.327);
   for(const side of [-1,1]){
     box(o,mat,-.363,-.716,side*.43,.997,.443,.195,.09);
     cyl(o,mat,0,-.683,side*.434,.331,.213,'z');
     cyl(o,chrome,0,-.683,side*.569,.23,.125,'z');
     screw(o,0,-.683,side*.653);
     cyl(wheel,trim,0,0,side*.146,.735,.101,'z');
     cyl(wheel,mat,0,0,side*.203,.637,.053,'z');
     ring(wheel,silver,0,0,side*.237,.572,.042,true);
     for(let j=0;j<6;j++){
       const t=j*pi/3;
       cyl(wheel,dark,.425*Math.cos(t),.425*Math.sin(t),side*.239,.105,.015,'z');
     }
   }
   cyl(wheel,chrome,0,0,0,.648,.222,'z');
   mesh(wheel,new T.TorusGeometry(.683,.047,10,40,pi/2),strand,0,0,0,false);
   const extension=group(o);
   box(extension,mint,-1.9,-2.046,0,3.51,.187,.83,.055);
   box(extension,silver,-3.393,-1.866,0,.38,.421,.71,.069);
   const marker=label(o,-1.107,-.634,0,1.015,.83,key,tints[index],colors[index]);
   top(marker);
   const load=group(kit),hang=cyl(kit,strand,0,0,0,.044,1),hook=group(load);
   cyl(load,mat,0,.114,0,.728,.227);
   cyl(load,chrome,0,.251,0,.724,.072);
   cyl(load,chrome,0,.991,0,.09,1.69);
   ring(hook,chrome,0,1.968,0,.162,.047,true);
   const discs=[];
   for(let k=0;k<8;k++){
     const d=group(load,0,.346+k*.152,0);
     cyl(d,brass,0,0,0,.693,.133);
     ring(d,gold,0,.048,0,.682,.021);
     box(d,trim,.09,.058,-.375,.084,.027,.628);
     discs.push(d);
   }
   const tag=panel(load,0,.568,.733,1.452,.541,480,180);
   const cap=cyl(load,mat,0,1.531,0,.485,.124);
   let last=-1;
   function masses(f){
     if(f===last)return;
     last=f;
     const count=Math.min(8,Math.ceil(f));
     discs.forEach((d,i)=>d.visible=i<count);
     cap.position.y=.351+.152*count;
     tag.face.position.y=Math.max(.263,.177+.072*count);
     tag.update((g,w,h)=>{
       g.fillStyle=tints[index];g.fillRect(0,0,w,h);
       text(g,Math.round(f*100)+' g',w/2,h*.524,130,colors[index],w*.94);
     });
   }
   batch(wheel);
   batch(o,[wheel,extension]);
   return {o,load,hang,extension,masses,mat,strand};
 }
 const pulleys=[pulley(amber,'A',1),pulley(sky,'B',2)];
 const sensor=group(kit),bracket=group(sensor);
 // The sensor sits on an independent inner rail. Its fork can be at the
 // same azimuth as a pulley at 0° or 180° without sharing the clamp.
 cyl(bracket,trim,0,-.853,0,.569,.238);
 cyl(bracket,chrome,0,-.572,0,.314,.373);
 box(bracket,teal,0,-.33,0,2.25,.329,1.38,.092);
 box(sensor,teal,0,0,0,2.569,.79,1.629,.173);
 box(sensor,enamel,0,.414,0,2.415,.196,1.47,.087);
 for(const side of [-1,1])for(const e of [-1,1])bolt(sensor,side*1.026,.525,e*.518);
 cyl(sensor,gold,-1.371,.016,0,.261,.279,'x');
 cyl(sensor,chrome,-1.627,0,0,.09,.368,'x');
 ring(sensor,chrome,-1.971,0,0,.201,.055);
 cyl(sensor,chrome,1.434,0,0,.318,.351,'x');
 cyl(sensor,teal,1.745,0,0,.426,.44,'x');
 for(let i=0;i<5;i++)cyl(sensor,chrome,1.561+i*.081,0,0,.426,.029,'x');
 // The instrument face can swivel independently of its mounting rail.
 const sensorDisplay=panel(sensor,0,.528,0,1.928,.87,512,232);top(sensorDisplay.face);
 const ropes=[pulleys[0].strand,pulleys[1].strand,flat(0x00866a)].map(m=>cyl(scene,m,0,0,0,.046,1));
 const vertical=new V(0,1,0),shaft=new V();
 function connect(mesh,start,end){
   shaft.subVectors(end,start);
   mesh.scale.y=shaft.length();
   mesh.position.lerpVectors(start,end,.5);
   if(mesh.scale.y>1e-6)mesh.quaternion.setFromUnitVectors(vertical,shaft.normalize());
 }
 const list=[centre,pulleys[0].o,pulleys[1].o,sensor].map((o,i)=>({
  o,home:new V(8.79+tx[i],i===0?1.708:i===3?2.037:3.525,i===0?4.13:i===3?4.11:3.88),
  grip:i===0?[0,.232,0]:i===3?[0,.561,0]:[0,.156,0]
 }));
 const drops=list.map(()=>new V()),dirs=[0,azimuth(0),0,0];
 const handles={pulleyB:new V(),sensorC:new V()};
 const vec=group(scene),labels=[];
 const cone=new T.ConeGeometry(.208,.492,18);
 function arrow(tone,name,bg,fg){
   const shaft=group(vec),m=flat(tone),rod=cyl(shaft,m,0,0,0,.081,1,'x');
   const head=mesh(shaft,cone,m,0,0,0,false);head.rotation.z=-pi/2;
   const tag=label(vec,0,0,0,.982,.756,name,bg,fg);
   labels.push(tag);
   return (angle,len,visible,offset,up=0,side=0)=>{
     shaft.visible=tag.visible=visible&&len>.000001;
     if(!shaft.visible)return;
     shaft.rotation.y=angle;shaft.position.set(side*Math.sin(angle),up,side*Math.cos(angle));
     const k=Math.min(1,len/.756),length=len-.472*k;
     head.scale.setScalar(k);head.position.x=len-.245*k;
     rod.scale.set(.081*k,length,.081*k);rod.position.x=length/2;
     const along=Math.max(1.53,len*.746),sn=Math.sin(angle),cs=Math.cos(angle);
     tag.position.set(along*cs+offset*sn,.249+up,-along*sn+offset*cs);
   };
 }
 const [aVec,bVec,rVec,cVec]=[
   arrow(0xf26700,'A','#ffb767','#552400'),arrow(0x009ce5,'B','#72dcff','#153943'),
   arrow(0x8824df,'R','#e2c4ff','#541589'),arrow(0x00a97d,'C','#76efb8','#064c35')
 ];
 const lines=Array.from({length:2},()=>Array.from({length:9},()=>cyl(vec,ink,0,0,0,.031,1,'x')));
 function dashed(index,from,angle,len,enabled){
   lines[index].forEach((bar,i)=>{
     bar.visible=enabled;
     if(!enabled)return;
     const u=len*(i+.5)/9;
     bar.scale.y=len*.073;
     bar.rotation.order='YXZ';bar.rotation.set(0,angle,pi/2);
     bar.position.set(from.x+u*Math.cos(angle),.041,from.z-u*Math.sin(angle));
   });
 }
 const A=new V(),B=new V(),end=new V(),off=new V(),grip=new V();
 function diagrams(p,opts,complete){
   vec.visible=complete&&(opts.vectors||opts.parallelogram);
   if(!vec.visible)return;
   vec.position.copy(drops[0]);vec.position.y=H+.224;
   const k=4.81/Math.max(1,p.a,p.b,p.result,p.c);
   const a=p.a*k,b=p.b*k,r=p.result*k;
   const straight=p.angle===0||p.angle===180;
   A.set(a*Math.cos(dirs[1]),0,-a*Math.sin(dirs[1]));
   B.set(b*Math.cos(dirs[2]),0,-b*Math.sin(dirs[2]));
   const draw=opts.parallelogram&&!straight&&a*b>0;
   dashed(0,A,dirs[2],b,draw);dashed(1,B,dirs[1],a,draw);
   // Offset parallel arrows just enough to keep each tip visible on the dial.
   const gap=.24*(1-T.MathUtils.smoothstep(Math.min(p.angle,180-p.angle),2,12));
   aVec(dirs[1],a,opts.vectors,-.67-gap,0,-gap);
   bVec(dirs[2],b,opts.vectors,.67+gap,.031,gap);
   const phi=p.direction===null?0:azimuth(p.direction);
   rVec(phi,r,opts.vectors,straight?.06:.621,.121);
   cVec(dirs[3],p.c*k,opts.vectors,-.731,.061,p.angle===180?gap:0);
 }
 // Billboard only the small vector tags. Their shafts and the construction
 // are geometry in the plane of the table, also when orbiting the apparatus.
 function faceCamera(camera){
   for(const label of labels)label.quaternion.copy(camera.quaternion);
 }

 const fmt=(f,n)=>f.toFixed(n).replace('.',en?'.':',');
 const names=en?['RING','PULLEY A','PULLEY B','SENSOR C']:['VÒNG','RÒNG RỌC A','RÒNG RỌC B','CẢM BIẾN C'];
 let signature='',ext=0;
 function update(s,p,opts,placed){
   const n=placed.filter(Boolean).length,complete=n===4;
   dirs[2]=azimuth(p.angle);dirs[3]=azimuth(p.beta);
   // A second sliding clamp avoids merging the two pulley bodies at zero.
   ext=2.83*(1-T.MathUtils.smoothstep(p.angle,8,18));
   drops[0].copy(origin);
   if(complete&&!p.balanced){
     // At the guide stop the pin reacts against the residual. Do not treat
     // this small qualitative deflection as a new force measurement.
     off.set(p.dx,0,-p.dy).applyAxisAngle(vertical,dirs[1]).normalize();
     drops[0].addScaledVector(off,.28);
   }
   drops[1].copy(polar(8.32,dirs[1]));
   drops[2].copy(polar(8.32+ext,dirs[2],H+ext*.22));
   const close=Math.min(360-p.beta,p.beta-p.angle);
   const raised=1-T.MathUtils.smoothstep(close,9,21);
   drops[3].copy(polar(7.395-1.28*raised,dirs[3],H+.619*raised));
   bracket.scale.y=1+.635*raised;
   handles.pulleyB.copy(drops[2]);
   handles.sensorC.copy(drops[3]);handles.sensorC.y+=.53;
   if(placed[0])centre.position.copy(drops[0]);
   ropes.forEach((rope,j)=>{
     const i=j+1,angle=dirs[i];
     rope.visible=placed[i]&&(!complete||[p.a,p.b,p.c][j]>0);
     if(!rope.visible)return;
     end.copy(drops[i]);
     if(i===3)end.addScaledVector(off.set(Math.cos(angle),0,-Math.sin(angle)),-1.971);
     grip.subVectors(end,drops[0]).normalize().multiplyScalar(.505).add(drops[0]);
     connect(rope,grip,end);
   });
   pulleys.forEach((o,i)=>{
     const f=i?p.b:p.a;
     o.load.visible=o.hang.visible=!complete||f>0;
     o.masses(f);
   });
   diagrams(p,opts,complete);
   const key=[n,p.a,p.b,p.angle,p.beta,p.c,s.sampled,s.recorded].join('/');
   if(signature!==key){
     signature=key;
     lcd.update((g,w,h)=>logger(g,w,h,en,p,n,s));
     for(const lamp of lamps)lamp.material=!complete?silver:p.balanced?lime:coral;
     sensorDisplay.update((g,w,h)=>{
       g.fillStyle='#aeffdf';g.fillRect(0,0,w,h);
       text(g,complete?fmt(p.c,2)+' N':'C',w/2,h*.51,137,'#064f3b',w*.93);
     });
     bays.forEach((bay,i)=>bay.update((g,w,h)=>{
       g.fillStyle=tints[i];g.fillRect(0,0,w,h);
       g.fillStyle=accents[i];g.fillRect(0,0,w,12);
       const values=[p.angle+'°',fmt(p.a,1)+' N',fmt(p.b,1)+' N',fmt(p.c,2)+' N'];
       const ids=['α','A','B','C'];
       text(g,complete?ids[i]+'  '+values[i]:names[i],w*.5,h*.51,complete?114:100,colors[i],w*.933);
     }));
   }
 }
 function position(i,t){
   const {o,home}=list[i],goal=drops[i];
   // Lift vertically to clear the tray and the rim before moving a hanger.
   const u=T.MathUtils.smoothstep(t,.178,.849);
   const loft=i===0?9.48:i===3?10.77:12.39;
   o.position.lerpVectors(home,goal,u);
   o.position.y=home.y+(loft-home.y)*T.MathUtils.smoothstep(t,0,.405)
      +(goal.y-loft)*T.MathUtils.smoothstep(t,.664,1);
   const start=i===0?0:-pi/2;
   o.rotation.y=start+Math.atan2(Math.sin(dirs[i]-start),Math.cos(dirs[i]-start))*u;
   if(i===3){
     sensorDisplay.face.rotation.order='YXZ';
     sensorDisplay.face.rotation.y=Math.cos(o.rotation.y)<0?pi:0;
   }
   if(i===1||i===2){
     const {load,hang,extension}=pulleys[i-1];
     extension.visible=i===2&&ext>.08&&t>.96;
     if(extension.visible)extension.scale.x=ext/2.83;
     const turn=o.rotation.y;
     const v=grip.set(Math.cos(turn),0,-Math.sin(turn));
     const tangent=end.copy(o.position).addScaledVector(v,.685);tangent.y-=.683;
     load.position.copy(tangent).addScaledVector(v,.653*(1-u));
     load.position.y=o.position.y-2.47-2.63*T.MathUtils.smoothstep(t,.24,.705);
     const high=off.copy(load.position);high.y+=2.091;
     connect(hang,tangent,high);
   }
 }
 batch(hub,lamps);batch(tray);batch(stand,[read]);batch(sensor,[bracket]);
 return {weights:{a:pulleys[0].load,b:pulleys[1].load},list,drops,handles,read,lcd,position,update,faceCamera};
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
