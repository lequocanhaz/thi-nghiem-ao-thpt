import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {circularAligned} from './circular-practice.js?v=175';

const tau=2*Math.PI;
export const centerX=-5.92,centerZ=-.93,R=5.82;
const ax=centerX,az=centerZ;

// The fixed scale, rotating rail and fork use the same radial scale.
function degreePlate(g,n){
 const c=n/2;
 g.translate(c,c);g.scale(n/2048,n/2048);
 function arc(r,w,color){
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();
 }
 const paper=g.createRadialGradient(-260,-500,60,0,0,1030);
 paper.addColorStop(0,'#ffffff');paper.addColorStop(1,'#dfecf6');
 g.fillStyle=paper;g.fillRect(-1024,-1024,2048,2048);
 arc(936,147,'#113d76');arc(1012,19,'#23aee7');arc(863,6,'#89c6e3');
 for(let r=1;r<=5;r++)arc(r*170,3,'#74a9c8');
 for(let i=0;i<360;i++){
  g.save();g.rotate(tau*i/360);
  if(i%15===0){
   g.fillStyle=i%90?'#b8d4e2':'#649bbb';
   g.fillRect(0,-1.6,855,3.2);
  }
  g.fillStyle=i%30===0?'#ffba32':'#e3f5ff';
  const len=i%10===0?55:i%5===0?38:21;
  g.fillRect(996-len,-(len===55?3:1.6),len,len===55?6:3.2);
  if(i%30===0){
   g.translate(906,0);g.rotate(-tau*i/360);
   g.font='bold 55px Arial';g.textAlign='center';g.textBaseline='middle';
   g.fillText(i+'°',0,0);
  }
  g.restore();
 }
 g.fillStyle='#325887';g.font='bold 53px Arial';g.textAlign='center';
 g.fillText('QUANH LAB',0,-680);
 g.fillStyle='#477092';g.font='bold 44px Arial';g.fillText('CM–01',0,744);
}

export function equipment(renderer,scene,en){
 const {paint,flat,mesh,box,cyl,ring,wire,group,panel,text,shadow,label,blue,chrome,navy,white,silver,gold,dark}=labKit(renderer,en);
 const cyan=paint(0x13abcb,.28,.28),yellow=paint(0xffb10e,.25,.24),orange=paint(0xff5208,.26,.28);
 const enamel=paint(0x0066dd,.35,.255),steel=paint(0xc9d8e2,.74,.23),rubber=paint(0x18263a,.16,.62);
 const lime=flat(0x00d693),red=flat(0xfb4823),azure=flat(0x0067d4),pulse=flat(0xd2ff45);
 const front=group(scene),base=group(scene,ax,0,az);
 function fitStand(display,unit){
  for(const x of [-2.91,2.91]){
   box(display,steel,x,2.5,.16,.52,.55,.99,.094);
   cyl(display,navy,x,2.5,.22,.314,.63,'x');
   for(const side of [-1,1])cyl(display,chrome,x+.324*side,2.5,.22,.219,.036,'x');
   box(unit,blue,x,-2.26,-.55,1.03,1.45,.38,.128);
  }
  for(let i=-8;i<=8;i++)box(unit,navy,i*.385,2.57,-.56,.168,.551,.061,.03);
  const plate=group(unit,0,0,-.583);plate.rotation.y=Math.PI;
  label(plate,0,0,0,4.83,.821,'QUANH LAB   /   CM–01','#063e8a','#ffffff',.64);
  batch(unit);
 }
 const circle=new T.CircleGeometry(1,160),top=(face)=>{face.rotation.x=-Math.PI/2;return face};
 const screwGeo=new T.CylinderGeometry(.071,.071,.029,6);
 function bolt(p,x,y,z){
  cyl(p,steel,x,y,z,.145,.052);
  mesh(p,screwGeo,dark,x,y+.022,z);
 }
 const steelPin=new T.CylinderGeometry(.017,.017,.13,6);
 function knurl(p,x,y,z,r,h){
  cyl(p,dark,x,y,z,r,h);cyl(p,chrome,x,y+h*.48,z,r*.84,.026);
  for(let i=0;i<24;i++){
   const a=tau*i/24;
   mesh(p,steelPin,steel,x+r*Math.sin(a),y,z+r*Math.cos(a)).scale.y=h/.144;
  }
 }
 shadow(scene,ax,az,19,17);
 for(const x of [-6.5,6.5])for(const z of [-5.75,5.75]){
  cyl(base,rubber,x,.14,z,.42,.28);cyl(base,silver,x,.29,z,.38,.08);
  cyl(base,navy,x,.355,z,.32,.12);
 }
 box(base,navy,0,.51,0,14.85,.47,13.35,.22);
 box(base,enamel,0,.77,0,14.81,.43,13.31,.2);
 box(base,silver,0,.958,0,14.55,.08,13.04,.04);
 box(base,white,0,.999,0,14.37,.04,12.87,.015);
 for(const x of [-6.89,6.89])for(const z of [-4.65,-3.93,3.93,4.65])bolt(base,x,1.025,z);
 for(const x of [-6.72,6.72]){
  const flange=group(base,x,1.022,0);
  box(flange,navy,0,.01,0,.5,.045,5.3);
  for(let j=-6;j<=6;j++)box(flange,steel,0,.037,j*.385,.385,.04,.122);
 }
 cyl(base,navy,0,1.069,0,6.41,.1);
 cyl(base,chrome,0,1.109,0,6.31,.08);
 for(const sign of [-1,1]){
  const x=sign*6.55;
  for(const z of [-5.68,5.68]){
   ring(base,navy,x,1.044,z,.235,.033);
   bolt(base,x,1.039,z);
  }
  box(base,cyan,x,.822,6.645,.72,.164,.068);
 }
 const dial=panel(base,0,1.154,0,12.46,12.46,2048,2048);
 dial.face.geometry=circle;dial.face.scale.setScalar(6.23);top(dial.face);dial.update(degreePlate);
 ring(base,silver,0,1.156,0,6.27,.041);
 // Circular scales are planar decals. The moving hardware above is fully 3D.
 const line=top(mesh(base,new T.TorusGeometry(1,.009,8,144),azure,0,1.188,0,false));
 const track=group(base,0,1.2,0);
 box(track,navy,3.48,.033,0,5.98,.085,1.09);
 for(const sign of [-1,1])cyl(track,steel,3.45,.086,.396*sign,.064,5.86,'x');
 box(track,cyan,3.48,.092,0,5.94,.03,.09);
 const bearing=group(base,0,1.165,0);
 for(const [mat,y,r,h] of [[navy,.07,1.04,.135],[steel,.19,.91,.14],[blue,.38,.8,.25],[chrome,.57,.73,.13],[gold,.7,.55,.14],[navy,.84,.52,.19],[steel,1.08,.333,.49]])
  cyl(bearing,mat,0,y,0,r,h);
 for(let j=0;j<6;j++)bolt(bearing,.84*Math.sin(j*tau/6),.144,.84*Math.cos(j*tau/6));
 const arm=group(front),weight=group(front),gate=group(front),balance=group(front);
 const list=[
  {o:arm,home:[ax,.31,6.93],grip:[0,.88,0]},
  {o:weight,home:[5.32,.368,-.01],grip:[0,1.94,0]},
  {o:gate,home:[10.95,.20,-.085],grip:[0,1.05,0]}
 ];
 for(const {home:[x,,z]} of list)shadow(scene,x,z,x===ax?16:3.1,2.6);
 // The rail is supported on two low saddles while waiting for assembly.
 for(const x of [ax-4.6,ax+4.6]){
   box(scene,rubber,x,.125,6.93,1.25,.25,1.26,.08);
   box(scene,steel,x,.275,6.93,1.16,.06,1.17);
 }
 for(const [x,name] of [[5.32,en?'MASS':'QUẢ NẶNG'],[10.95,en?'PHOTOGATE':'CỔNG QUANG']]){
  box(scene,navy,x,.078,.32,4.58,.15,3.12);
  box(scene,paint(0xd5ebfa),x,.17,.32,4.44,.055,2.96);
  top(label(scene,x,.21,1.345,3.93,.60,name,'#154678','#fff',.79));
 }
 box(arm,enamel,0,.218,0,12.9,.426,.91,.12);
 for(const side of [-1,1]){
  box(arm,steel,0,.152,side*.461,12.66,.137,.038);
  box(arm,chrome,0,.433,side*.358,12.5,.081,.128);
  box(arm,navy,side*6.34,.238,0,.235,.498,.99);
  bolt(arm,side*6.31,.5,0);
 }
 box(arm,dark,0,.443,0,12.38,.062,.29);
 const hub=group(arm);
 cyl(hub,silver,0,.42,0,.655,.25);
 cyl(hub,navy,0,.593,0,.577,.123);knurl(hub,0,.815,0,.398,.36);
 cyl(hub,cyan,0,1.011,0,.212,.047);
 const ruler=panel(arm,0,.487,0,2*R+.71,.59,3072,147);top(ruler.face);
 function printRuler(span){
  ruler.update((g,w,h)=>{
    g.fillStyle='#fbfdff';g.fillRect(0,0,w,h);
    g.scale(1.5,1.5);w/=1.5;
    for(let i=-50;i<=50;i++){
      const x=w/2+i*(w/100)*(2*R)/(2*R+.71);
      g.fillStyle='#0c375a';g.fillRect(x-1.5,0,3,i%10===0?38:i%5?13:24);
      if(i%10===0 && i)text(g,String(Number((Math.abs(i)*span/50).toFixed(2))).replace('.',en?'.':','),x,70,55,'#123760',136);
    }
  });
 }
 // Matched mass opposite the orange test mass balances the bearing. Its
 // underside is unmarked and cannot trigger the optical pickup.
 box(balance,navy,0,.165,0,1.52,.33,1.26,.09);
 for(const [m,y,r,h] of [[steel,.405,.702,.152],[cyan,.692,.67,.422],[chrome,.91,.66,.081],[cyan,1.015,.611,.131]])
  cyl(balance,m,0,y,0,r,h);
 knurl(balance,0,1.19,0,.32,.192);
 for(const z of [-.674,.674])box(balance,cyan,0,.065,z,1.15,.458,.128);
 box(weight,orange,0,.175,0,1.53,.35,1.25,.115);
 for(const z of [-.665,.665])box(weight,orange,0,.065,z,1.3,.467,.152);
 for(const [m,y,r,h] of [[navy,.38,.731,.11],[steel,.49,.706,.124],[orange,.87,.704,.65],[gold,1.24,.701,.09],[chrome,1.351,.656,.138],[orange,1.455,.606,.092]])
   cyl(weight,m,0,y,0,r,h);
 for(let i=0;i<4;i++)ring(weight,gold,0,.649+i*.151,0,.697,.025);
 knurl(weight,0,1.653,0,.374,.277);
 cyl(weight,yellow,0,1.806,0,.23,.025);
 const massTag=panel(weight,0,.919,.71,1.235,.508,512);
 const flag=group(weight);
 box(flag,navy,0,-.32,-.63,.36,.84,.1);box(flag,silver,0,-.766,-.31,.36,.076,.71);
 // Optical fork on a fixed guide below the rail. The flag reflects
 // only this beam. Neither the guide nor the detector rotates with the arm.
 box(gate,dark,0,.106,0,1.25,.212,1.84,.083);
 box(gate,yellow,0,.233,0,1.16,.17,1.87,.07);
 for(const z of [-.795,.795]){
  box(gate,yellow,0,.448,z,1.14,.662,.346,.095);
  box(gate,navy,0,.57,z,1.15,.37,.359,.082);
  cyl(gate,chrome,0,.55,z*.765,.147,.1,'z');
 }
 cyl(gate,steel,0,.471,0,.32,.289);
 cyl(gate,navy,0,.656,0,.251,.114);
 cyl(gate,red,0,.717,0,.162,.026);
 const beam=cyl(gate,red,0,.768,0,.045,.075);
 const light=cyl(gate,lime,.376,.797,.795,.099,.072);
 const signal=group(front);
 // The optical detector is stationary and counts one marked passage per turn.
 for(const side of [-1,1]){
  cyl(gate,steel,-.392,.788,.805*side,.086,.023);
 }
 ring(gate,chrome,0,.733,0,.177,.021);
 const lights=[-1,1].map(side=>{
  const x=ax+6.82,z=az+side*1.43;
  cyl(base,steel,6.82,1.088,side*1.43,.211,.094);
  return cyl(signal,navy,x,1.149,z,.157,.084);
 });
 label(gate,0,.555,.985,.85,.244,en?'GATE':'CỔNG','#163950','#ffffff',.93);
 // Dedicated physical controller, with the same SI settings as the sliders.
 const pad=group(scene,8.16,0,5.41);
 shadow(scene,8.16,5.41,15,5.7);
 for(const x of [-4.45,4.45])for(const z of [-1,1])cyl(pad,rubber,x,.11,z,.34,.22);
 box(pad,navy,0,.368,0,10.44,.41,3.16,.164);
 box(pad,blue,0,.71,0,10.36,.537,3.14,.16);
 box(pad,blue,0,1.03,-1.114,10.1,.34,.834,.09);
 for(const sign of [-1,1])for(let i=0;i<7;i++)
  box(pad,navy,sign*(3.12+i*.236),.526,1.594,.105,.34,.025);
 const panelMount=group(pad,0,1.215,0);
 panelMount.rotation.x=.235;
 box(panelMount,chrome,0,-.17,0,10.22,.515,3.14,.152);
 box(panelMount,white,0,.065,0,10.11,.179,3.06,.077);
 for(const x of [-4.79,4.79])for(const z of [-1.26,1.26])bolt(panelMount,x,.169,z);
 box(panelMount,navy,-1.084,.187,0,6.955,.148,2.34,.064);
 const lcd=panel(panelMount,-1.084,.268,0,6.71,2.1,1232,386);top(lcd.face);
 const startButton=group(panelMount,3.52,.15,-.146);
 ring(startButton,navy,0,.082,0,.947,.045);
 cyl(startButton,steel,0,.103,0,.877,.235);
 cyl(startButton,navy,0,.233,0,.756,.102);
 cyl(startButton,paint(0x069657,.34,.29),0,.359,0,.683,.21);
 top(label(startButton,0,.47,0,1.04,.549,'▶',null,'#fff',1));
 top(label(panelMount,3.52,.167,1.043,1.72,.389,en?'START':'QUAY',null,'#004d70',.94));
 label(pad,0,.464,1.593,4.68,.365,'QUANH LAB   /   CM–01','#0758a3','#fff',.85);
 wire(scene,rubber,[[2.97,.52,5.26],[2.08,.24,5.15],[1.78,.109,4.52],[1.62,.56,3.32]],.072);
 wire(scene,navy,[[13.34,.63,4.49],[14.29,.26,3.74],[14.54,.081,1.2],[14.04,.1,-1.56],[11.72,.39,-2.51]],.065);
 // Arrows are direction indicators in the actual horizontal plane.
 const arrows=group(front);
 function vector(color,s,w,length,angle){
   const mat=flat(color),o=group(arrows);o.rotation.y=angle;
   const shaft=cyl(o,mat,(length-.42)/2,0,0,.091,length-.42,'x');
   const tip=mesh(o,new T.ConeGeometry(.257,.601,24),mat,length-.24,0,0,false);
   shaft.castShadow=false;tip.rotation.z=-Math.PI/2;
   const tag=label(o,length*.635,.62,angle===Math.PI?1.1:-1.16,w,.69,s,'#'+color.toString(16).padStart(6,'0'),'#fff',.82);
   const sprite=new T.Sprite(new T.SpriteMaterial({map:tag.material.map,toneMapped:false,depthWrite:false}));
   sprite.position.copy(tag.position);sprite.scale.set(w,.75,1);
   o.remove(tag);tag.material.dispose();o.add(sprite);
   return o;
 }
 const inward=vector(0xd83c0c,en?'F':'Fₕₜ',1.38,3,Math.PI);
 const tangent=vector(0x0053d1,'v',.86,3.65,-Math.PI/2);
 const right=group(arrows);
 for(const [x,z,w,d] of [[-.57,.292,.063,.59],[-.29,.57,.59,.063]]){
  const m=box(right,navy,x,.032,z,w,.07,d);m.castShadow=false;
 }
 mesh(arrows,new T.SphereGeometry(.161,20,12),flat(0xffb508),0,0,0,false);
 const pin=cyl(arrows,flat(0xffc118),0,-.263,0,.037,.525);
 pin.castShadow=false;
 const drops=[new T.Vector3(ax,2.49,az),new T.Vector3(),new T.Vector3()];
 const grips={radius:new T.Vector3(),gate:new T.Vector3(),start:new T.Vector3()};
 startButton.localToWorld(grips.start.set(0,.48,0));
 let lastSettings='',span=0;
 function update(s,p,opts,placed){
  const r=s.radius*R/s.span,g=(s.gate??s.radius)*R/s.span;
  const a=-p.theta,x=r*Math.cos(a),z=-r*Math.sin(a);
  // At the lower limits shrink the hub and carriage, never displace
  // the measured centre away from its true scaled radius.
  const shrink=Math.min(1,r/1.54);
  hub.scale.set(shrink,1,shrink);
  drops[1].set(ax+x,2.984,az+z);drops[2].set(ax+g,1.358,az);
  grips.radius.copy(drops[1]);grips.radius.y+=1.22;
  grips.gate.copy(drops[2]);grips.gate.y+=.64;grips.gate.z+=.81;
  bearing.scale.set(Math.min(1,r/1.3,g/1.3),1,Math.min(1,r/1.3,g/1.3));
  line.visible=placed[1];line.scale.setScalar(r);
  if(placed[0])arm.rotation.y=a;
  // The blue slider comes with the balanced arm, including during assembly.
  balance.position.copy(arm.position);
  balance.position.x-=x;balance.position.y+=.494;balance.position.z-=z;
  balance.rotation.y=a;balance.scale.x=shrink;
  if(placed[1]){
   weight.rotation.y=a;weight.position.copy(drops[1]);
   weight.scale.x=shrink;
  }
  if(placed[2])gate.position.copy(drops[2]);
  gate.scale.x=placed[2]?Math.min(1,g/1.32):1;
  arrows.visible=placed[1]&&(opts.v||opts.force);
  arrows.position.set(ax+x,5.305,az+z);arrows.rotation.y=a;
  inward.visible=opts.force;tangent.visible=opts.v;
  right.visible=opts.v&&opts.force;
  inward.scale.x=Math.min(1.05,Math.max(.64,r/3.08));
  const on=circularAligned(s);
  beam.visible=placed[2]&&placed[1]&&Math.abs(z)<.29&&x>0&&on;
  light.material=!on?red:beam.visible?pulse:lime;
  lights[0].material=p.pulses>=1?lime:navy;
  lights[1].material=p.pulses>=2?lime:navy;
  const stamp=[s.m,s.radius,s.v,s.span].join('/');
  if(stamp!==lastSettings){
   const fmt=(n,d=2)=>n.toFixed(d).replace('.',en?'.':',');
   massTag.update((ctx,w,h)=>{
    ctx.fillStyle='#9e3406';ctx.fillRect(0,0,w,h);
    text(ctx,Math.round(s.m*1000)+' g',w/2,h*.515,h*.71,'#ffffff',w*.94);
   });
   lcd.update((ctx,w,h)=>{
    ctx.fillStyle='#082643';ctx.fillRect(0,0,w,h);
    for(const [i,num,title,color] of [[0,fmt(s.radius),'r  /  m','#6deaff'],[1,fmt(s.v),'v  /  m/s','#ffbe5c'],[2,fmt(s.m),'m  /  kg','#74ffcb']]){
     const x=w*(i+.5)/3;
     text(ctx,title,x,96,82,'#e3eef7',w*.31);
     text(ctx,num,x,252,132,color,w*.302);
     if(i){ctx.fillStyle='#386381';ctx.fillRect(w*i/3,67,4,h-134)}
    }
   });
   lastSettings=stamp;
   if(span!==s.span){span=s.span;printRuler(span)}
  }
 }
 // Only repeated opaque parts of individual rigid assemblies are instanced.
 batch(base,[line,bearing]);batch(hub);batch(arm,[hub]);batch(balance);batch(weight,[flag]);batch(pad,[startButton]);
 return {front,list,grips,drops,update,startButton,fitStand,
  assemble(i,k){
   if(i===1){flag.visible=k>.98;if(!flag.visible){weight.scale.x=1;weight.rotation.y=0}}
   if(i===0)arm.rotation.y=0;
  }
 };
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
