import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {dial,display} from './vector-components-panel.js?v=176';

const pi=Math.PI;
export const origin=new T.Vector3(-8.2,5.8,-2.1);
const axisZ=.8;
export const reach=force=>5.32+force*.048;

export function equipment(renderer,scene,en){
 const {paint,flat,mesh,box,cyl,ring,wire,group,panel,screen,text,shadow,label,
   blue,chrome,navy,white,silver,gold,dark,glass}=labKit(renderer,en);
 const teal=paint(0x00a99c,.28,.27),orange=paint(0xff6307,.21,.22),ice=paint(0xe3f3ff,.14,.32);
 const base=group(scene,-5.4,0,origin.z),board=group(base,0,7.8,0);
 const V=T.Vector3,front=group(scene);
 const green=flat(0x00e99b),darkBlue=flat(0x133967),tangerine=flat(0xff5800);
 const metal=new T.CylinderGeometry(.09,.09,.04,6);
 function screw(parent,x,y,z){
   cyl(parent,chrome,x,y,z,.145,.06,'z');
   mesh(parent,metal,navy,x,y,z+.03).rotation.x=pi/2;
 }
 function foot(p,x,z,width,depth){
   for(const s of [-1,1])cyl(p,dark,x,.088,z+s*(depth/2-.39),.32,.176);
   box(p,navy,x,.245,z,width,.24,depth,.085);
   box(p,blue,x,.462,z,width,.36,depth,.13);
   box(p,silver,x,.663,z,width*.84,.064,depth-.36);
   for(const s of [-1,1])cyl(p,chrome,x,.713,z+s*(depth/2-.45),.12,.065);
 }
 // Magnetic whiteboard, aluminium channels, clamps and levelling feet.
 shadow(scene,-5.4,origin.z,21,8);
 for(const s of [-1,1]){
   foot(base,s*7.72,-.43,1.86,5.73);
   box(base,navy,s*7.72,1.34,-.44,.98,1.39,1.061);
   box(base,silver,s*7.72,6.44,-.877,.71,11.51,.53);
   box(base,blue,s*7.72,1.3,.035,1.43,1.19,.63,.12);
   screw(base,s*7.72,1.18,.372);
 }
 box(board,navy,0,0,-.41,17.4,13.75,.7,.23);
 box(board,silver,0,0,-.23,17.3,13.68,.45,.19);
 box(board,white,0,0,-.063,16.8,13.17,.12,.042);
 panel(board,0,0,.005,16.6,13,3072,2406).update((g,w,h)=>dial(g,w,h,en));
 for(const s of [-1,1]){
   box(board,chrome,0,s*6.647,.044,16.96,.208,.159);
   box(board,blue,s*8.548,0,.03,.236,13.29,.223);
   for(const t of [-1,1]){
     box(board,blue,s*8.371,t*6.54,.078,.71,.68,.32,.128);
     screw(board,s*8.37,t*6.54,.246);
   }
 }
 const back=group(board,0,0,-.78);back.rotation.y=pi;
 label(back,0,2.6,.015,7.4,1.35,'QUANH LAB','#0c427c');
 for(let k=-7;k<=7;k++)box(back,navy,k*.33,-2.7,0,.139,1.1,.089);
 // The target ring and all three tension lines share the same working plane.
 const pin=group(base,-2.8,5.8,0);
 for(const [r,z,depth,mat] of [[.55,.076,.13,blue],[.46,.18,.15,chrome],[.28,.36,.27,navy],[.19,.568,.19,chrome]])
   cyl(pin,mat,0,0,z,r,depth,'z');
 ring(pin,gold,0,0,axisZ,.334,.102,true);
 ring(pin,chrome,0,0,axisZ+.019,.255,.033,true);
 // A removable cradle for each magnetic instrument, in reach along the front edge.
 const tray=group(scene,-5.4,0,4.32);
 shadow(scene,-5.4,4.32,19,5.15);
 box(tray,navy,0,.24,0,16.21,.394,3.94,.165);
 box(tray,blue,0,.46,0,16.13,.29,3.85,.109);
 box(tray,ice,0,.6,0,15.99,.136,3.67,.056);
 const kit=[[-5.24,orange,'F',en?'SPRING SCALE':'LỰC KẾ'],[0,blue,'X',en?'X SENSOR':'CẢM BIẾN X'],[5.24,teal,'Y',en?'Y SENSOR':'CẢM BIẾN Y']];
 kit.forEach(([x,c,key,title],i)=>{
   box(tray,c,x,.69,-.32,4.99,.102,2.42,.051);
   box(tray,navy,x,.74,-.32,4.81,.068,2.26,.032);
   box(tray,silver,x,.776,-.32,4.66,.059,2.12,.025);
   if(i===0){
     for(const dx of [-1.405,1.242])box(tray,dark,x+dx,.9,-.32,.487,.206,1.28,.071);
   }
   label(tray,x,.685,1.297,4.8,.788,title,['#b74109','#0651bb','#00776c'][i]).rotation.x=-pi/2;
 });
 // Bench data logger, metal kickstand, insulated lead, recessed controls.
 const stand=group(scene,8.68,0,-1.38);stand.rotation.y=-.125;
 shadow(scene,8.68,-1.38,13,7.4);
 for(const s of [-1,1]){
   foot(stand,s*3.46,-.396,1.94,5.06);
   box(stand,silver,s*3.46,2.943,-.75,.711,4.55,.656);
   box(stand,blue,s*3.46,1.33,-.75,1.06,1.287,.996,.125);
   cyl(stand,chrome,s*3.46,4.68,-.75,.69,1.11,'x');
 }
 box(stand,navy,0,2.19,-.75,7.15,.568,.279);
 label(stand,0,2.19,-.596,4.13,.55,'QUANH LAB');
 const monitor=group(stand,0,8,0);
 monitor.rotation.x=-.11;
 box(monitor,blue,0,0,-.19,10.86,8.83,1.09,.295);
 box(monitor,silver,0,0,.14,10.78,8.69,.611,.232);
 box(monitor,white,0,0,.36,10.58,8.54,.305,.138);
 box(monitor,navy,0,.381,.506,10.19,7.414,.173,.083);
 const lcd=panel(monitor,0,.38,.6,9.92,7.086,1536,1097);
 label(monitor,-2.55,-3.745,.534,4.61,.643,'QUANH LAB   /   XY–02');
 for(let i=0;i<6;i++)cyl(monitor,i===0?green:silver,.612+i*.422,-3.738,.546,.149,.079,'z');
 const read=group(monitor,4.13,-3.733,.55);
 cyl(read,navy,0,0,.038,.454,.13,'z');
 cyl(read,chrome,0,0,.132,.398,.095,'z');
 cyl(read,green,0,0,.224,.329,.142,'z');
 label(read,0,0,.303,.511,.41,'●',null,'#074668',.92);
 for(const s of [-1,1]){
   for(let i=-6;i<=6;i++)box(monitor,navy,3*s,i*.36,-.75,2.73,.141,.044);
   screw(monitor,5.107*s,-3.797,.534);
 }
 wire(scene,dark,[[2.54,2,-2.8],[3.3,.26,-2.93],[4,.146,-3.54],[6.44,.23,-3.38],[6.7,1.42,-2.74],[6.84,3.64,-2.2],[6.91,4.18,-1.84]],.088);
 // Rigid bodies and the drawbar of the adjustable spring scale.
 const scale=group(front),cartridge=group(scale);
 const digit=screen(scale,.025,-.816,.25,2.31,.593,'#ffde8b','#182941');
 cyl(scale,navy,1.265,0,-.411,.673,.378,'z');
 cyl(scale,orange,1.265,0,-.229,.617,.155,'z');
 box(scale,orange,0,0,-.179,3.182,1.034,.397,.158);
 box(scale,white,0,.241,.011,2.847,.503,.083);
 const rule=panel(scale,0,.272,.066,2.789,.419,1024,154);
 rule.update((g,w,h)=>{
   g.fillStyle='white';g.fillRect(0,0,w,h);
   for(let i=0;i<=30;i++){
     const x=(1.395+.17-i*.048)/2.79*w;
     g.fillStyle='#0b2e5a';g.fillRect(x-3,i%5?104:81,5,78);
     if(i%10===0)text(g,i,x,41,68,'#0c3159',112);
   }
   text(g,'N',844,71,92,'#ae3b06',90);
 });
 cyl(scale,glass,0,-.189,.196,.262,2.82,'x');
 for(const side of [-1,1]){
   cyl(scale,orange,side*1.484,-.189,.176,.403,.284,'x');
   cyl(scale,chrome,side*1.645,-.189,.176,.348,.06,'x');
   screw(scale,side*1.4,.33,.098);
 }
 const coil=[];
 for(let j=0;j<=239;j++)coil.push([j/239,.171*Math.sin(j*pi/8),.171*Math.cos(j*pi/8)]);
 const spring=wire(scale,navy,coil,.032,295);
 box(cartridge,tangerine,0,.051,.198,.087,.849,.13,.026);
 cyl(cartridge,orange,0,-.189,.196,.221,.108,'x');
 const shaft=cyl(scale,chrome,0,-.19,.196,.075,1,'x');
 cyl(scale,blue,1.785,0,.17,.39,.31,'x');
 for(let k=0;k<5;k++)cyl(scale,chrome,1.66+k*.078,0,.17,.396,.034,'x');
 ring(scale,orange,2.12,0,.158,.357,.135,true);
 const sensors=[],values=[];
 for(const [i,mat] of [blue,teal].entries()){
   const o=group(front),ends=group(o);
   // The Y cell uses the same upright LCD, with its couplings aligned vertically.
   if(i)ends.rotation.z=pi/2;
   sensors.push(o);
   cyl(ends,navy,i?-.32:-.68,0,-.56,.65,.48,'z');
   box(o,mat,0,0,-.084,2.595,1.394,.699,.167);
   box(o,ice,0,0,.218,2.43,1.236,.223,.103);
   box(o,mat,0,.336,.353,2.121,.44,.087);
   label(o,0,.342,.405,1.632,.412,(i?'Y':'X')+'    /   30 N',i?'#007e72':'#105ac6');
   values.push(screen(o,0,-.207,.354,2.15,.552,i?'#75ffed':'#99dcff','#103059'));
   for(const s of [-1,1])screw(o,s*1.002,.346,.418);
   cyl(ends,silver,i ? .82 : 1.358,0,0,.296,.236,'x');
   cyl(ends,gold,i?1.03:1.55,0,0,.168,.222,'x');
   ring(ends,chrome,i?1.285:1.825,0,0,.184,.062,true);
   cyl(ends,mat,i?-.814:-1.433,0,0,.383,.448,'x');
   for(let k=0;k<4;k++)cyl(ends,chrome,(i?-.757:-1.378)-k*.076,0,0,.394,.024,'x');
 }

 // Centre-to-sensor cables remain straight, even in a side view.
 const slots=[new V(),new V(-3.47,0,axisZ),new V(0,-2.74,axisZ)];
 const drops=slots.map(()=>new V());
 const grip=new V(),offset=new V();
 const list=[scale,...sensors].map((o,i)=>({
   o,home:new V(-5.4+kit[i][0],1.609,4),grip:[0,.14,.48]
 }));
 const cord=[navy,blue,teal].map(mat=>cyl(pin,mat,0,0,axisZ,.047,1,'x'));
 const hook=ring(pin,chrome,0,0,axisZ,.154,.055,true);
 function string(i,len,angle){
   const l=len-.33,c=(len+.33)/2;
   cord[i].scale.y=Math.max(.01,l);
   cord[i].position.set(c*Math.cos(angle),c*Math.sin(angle),axisZ);
   cord[i].rotation.z=angle+pi/2;
 }
 string(1,1.61,pi);string(2,1.45,-pi/2);
 // Flat arrow labels with solid 3D shafts, plus orthogonal dashed projections.
 const graphic=group(pin,0,0,.917);
 const cone=new T.ConeGeometry(.192,.437,16);
 function arrow(color,title,shade){
   const body=group(graphic),m=flat(color);
   const reaction=title.startsWith('R');
   if(reaction)body.position.z=.487;
   const line=cyl(body,m,0,0,0,.078,1,'x'),head=mesh(body,cone,m,0,0,0,false);
   head.rotation.z=-pi/2;
   const tag=label(graphic,0,0,.02,1.03,.63,title,shade);
   return (enabled,length,angle,x,y)=>{
     body.visible=tag.visible=enabled&&length>.001;
     if(!body.visible)return;
     const size=Math.min(1,length/.76),stem=length-.423*size;
     line.scale.set(.078*size,stem,.078*size);line.position.x=stem/2;
     head.scale.setScalar(size);head.position.x=length-.219*size;
     body.rotation.z=angle;tag.position.set(x,y,reaction ? .563 : .092);
     if(title==='Fₓ'||title==='Fᵧ')body.visible=theta!==0&&theta!==pi/2;
   };
 }
 const F=arrow(0xfb5500,'F','#b73808'),X=arrow(0x1459eb,'Fₓ','#1247ba'),Y=arrow(0x008675,'Fᵧ','#007461');
 const Rx=arrow(0x6f35ba,'Rₓ','#7333af'),Ry=arrow(0x6f35ba,'Rᵧ','#7333af');
 const dotted=Array.from({length:2},()=>Array.from({length:10},()=>cyl(graphic,darkBlue,0,0,0,.026,1)));
 const angleReadout=screen(board,5.9,5.21,.114,3.64,1.062,'#ffbd66','#112f55');
 const ruler=panel(board,5.02,-3.41,.019,4.6,.882,768,147);
 let last='',tick=0,theta=0;
 function arrows(p,options,ready){
   // Use one scale for all vectors. With the opposing forces visible,
   // leave the LCDs at −X and −Y clear even at the 30 N limit.
   const step=Math.max(1,Math.ceil(p.force/(options.reactions?6:10))),m=.32/step;
   const x=m*p.fx,y=m*p.fy;
   const show=ready&&options.projections;
   if(tick!==step){
     tick=step;
     ruler.update((g,w,h)=>{
       g.fillStyle='#e3f1ff';g.fillRect(0,0,w,h);
       g.fillStyle='#164476';g.fillRect(20,70,274,7);
       for(const u of [20,287])g.fillRect(u,35,7,76);
       text(g,5*step+' N',525,77,91,'#123b70',347);
     });
   }
   ruler.face.visible=ready;
   // At 0° and 90° the nonzero projection coincides with F.
   F(ready,m*p.force,theta,x*.73+(p.angle>60 ? .78 : .1),y*.73+(p.angle>60 ? .09 : .85));
   X(show,x,0,Math.max(.72,x*.63),-.54);
   Y(show,y,pi/2,-.66,Math.max(.72,y*.62));
   const r=ready&&options.reactions;
   Rx(r,x,pi,-1.98,.715);Ry(r,y,-pi/2,.708,-1.43);
   for(let j=0;j<2;j++)for(let k=0;k<10;k++){
     const item=dotted[j][k],t=(k+.5)/10;
     item.visible=show&&x>.06&&y>.06;
     item.position.set(j?t*x:x,j?y:t*y,-.093);
     item.rotation.z=j?pi/2:0;
     item.scale.y=(j?x:y)*.058;
   }
 }
 function update(s,p,options,placed){
   const stage=placed.filter(Boolean).length;
   theta=p.angle*pi/180;
   angleReadout(placed[0]?'α = '+p.angle+'°':'0°–90°');
   const sin=Math.sin(theta),cos=Math.cos(theta),d=reach(p.force);
   slots[0].set(d*cos-.19*sin,d*sin+.19*cos,axisZ-.196);
   for(let i=0;i<3;i++){
     drops[i].copy(origin).add(slots[i]);
     cord[i].visible=placed[i];
   }
   grip.copy(drops[0]).add(offset.set(1.89*cos,1.89*sin,.16));
   hook.visible=placed[0];
   const end=3.316;
   string(0,end,theta);hook.position.set(end*cos,end*sin,axisZ);
   const mark=.17-.048*p.force;
   cartridge.position.x=mark;
   spring.scale.x=1.394-mark;spring.position.set(mark,-.189,.196);
   const start=end+.138-d;
   shaft.position.set((start+mark)/2,-.19,.196);shaft.scale.y=mark-start;
   const key=[stage,p.force,p.angle,s.sampled,s.recorded].join('/');
   if(key!==last){
     last=key;
     lcd.update((g,w,h)=>display(g,w,h,en,p,stage,s));
     const n=(v,k=3)=>v.toFixed(k).replace('.',en?'.':',')+' N';
     digit(placed[0]?n(p.force,1):'0 – 30 N');
     values[0](stage===3?n(p.fx):'—');
     values[1](stage===3?n(p.fy):'—');
   }
   arrows(p,options,stage===3);
 }
 function position(i,u){
   const {o,home}=list[i];
   const dest=drops[i],a=i===0?theta:0;
   o.position.lerpVectors(home,dest,u);
   o.position.y+=Math.sin(pi*u)*1.58;
   o.position.z+=Math.sin(pi*u)*.55;
   o.rotation.set(-pi/2*(1-u),0,a*u,'XYZ');
 }
 batch(base,[pin]);batch(tray);batch(stand,[read]);batch(scale,[cartridge,shaft,spring]);
 for(const sensor of sensors)batch(sensor);
 return {list,drops,grip,update,position,read,lcd};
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
