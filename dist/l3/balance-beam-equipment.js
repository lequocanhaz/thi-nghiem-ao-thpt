import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {monitor,ruler,inclinometer} from './balance-beam-panel.js?v=180';
export const hooks=[-4,-3,-2,-1,1,2,3,4];
export const pivot=new T.Vector3(-5.71,12.66,-2.341);
export const pitch=3.097;
const pi=Math.PI;
export function equipment(renderer,scene,en){
 const {paint,flat,mesh,box,cyl,group,wire,ring,shadow,panel,label,text,silver,chrome,gold,white,dark}=labKit(renderer,en);
 const blue=paint(0x167add,.33,.25),azure=paint(0x31a4fa,.21,.3),ceramic=paint(0xf9fcff,.18,.31),
   orange=paint(0xff7415,.23,.27),amber=paint(0xffb10b,.35,.28),mint=paint(0x06bc96,.22,.29);
 const ink='#214059',sky='#c3e8ff';
 const {x:X,y:Y,z:Z}=pivot;
 const rig=group(scene,X,0,Z-1.4),beam=group(scene,X,Y,Z),tray=group(scene,X+1.581,0,5.311);
 const stand=group(scene,14.489,0,-2.17);
 const bit=new T.CylinderGeometry(.098,.098,.035,6);
 function bolt(p,x,y,z){
  cyl(p,chrome,x,y,z,.173,.097,'z');
  mesh(p,bit,dark,x,y,z+.057).rotation.x=pi/2;
 }
 function foot(p,x,z,span){
  for(const k of [-1,1])cyl(p,dark,x,.115,z+k*(span/2-.5),.405,.23);
  box(p,blue,x,.392,z,1.92,.38,span,.15);
  box(p,silver,x,.63,z,1.77,.172,span-.12);
  box(p,azure,x,.83,z,1.507,.34,2.44);
  for(const k of [-1,1])cyl(p,chrome,x,.73,z+k*(span/2-.52),.18,.069);
 }
 // Ball-bearing fulcrum on a twin-column aluminium stand.
 shadow(scene,X,Z-1,26,11);
 for(const k of [-1,1]){
  foot(rig,k*8.72,0,7.24);
  box(rig,blue,0,.97,k*1.166,20.581,.884,.864,.171);
  box(rig,silver,0,1.44,k*1.166,20.013,.119,.703);
 }
 box(rig,azure,0,1.121,0,19.64,.685,2.484,.127);
 box(rig,ceramic,0,1.68,0,5.663,.503,3.342,.199);
 box(rig,blue,0,2.311,0,3.687,1.17,2.39,.16);
 for(const k of [-1,1]){
  bolt(rig,k*1.444,2.444,1.205);
  cyl(rig,chrome,k*.666,7.418,0,.367,9.737);
  cyl(rig,blue,k*.666,3,0,.548,1.22);
  for(let j=0;j<4;j++)ring(rig,silver,k*.666,2.746+.212*j,0,.542,.037);
  const brace=group(rig,k*2.67,4.36,-.542);brace.rotation.z=k*.707;
  box(brace,silver,0,0,0,.692,6.811,.57);
  box(brace,blue,0,0,.297,.351,6.363,.068);
  box(rig,blue,k*4.73,1.82,-.591,1.26,.662,1.644,.135);
  cyl(rig,chrome,k*4.73,2.141,-.148,.172,.121);
  bolt(rig,k*9.67,.96,1.63);
 }
 box(rig,white,0,7.323,0,.846,8.96,.658);
 box(rig,blue,0,10.642,0,2.375,2.856,1.431,.221);
 label(rig,0,10.657,.726,1.976,.72,'QL',sky,ink);
 label(rig,0,.978,1.61,7.861,.708,'QUANH LAB    /    L–120',sky,ink,.795);
 cyl(rig,blue,0,Y,.291,1.842,.945,'z');
 cyl(rig,chrome,0,Y,.981,.817,1.387,'z');
 // Fixed sector with a moving index and paired mechanical stops.
 const radius=4.247;
 mesh(rig,new T.CylinderGeometry(radius,radius,.31,112,1,false,pi/2,pi),azure,0,Y,-.438).rotation.x=pi/2;
 const face=panel(rig,0,Y+2.099,-.244,8.54,4.37,1400,716,true);
 face.update(inclinometer);
 const tiltMat=flat(0xe7431a),indicator=group(beam,0,0,-1.423);
 box(indicator,tiltMat,0,1.866,0,.122,3.73,.091);
 mesh(indicator,new T.ConeGeometry(.165,.477,20),tiltMat,0,3.782,0);
 for(const k of [-1,1]){
  const bar=group(rig,k*2.281,Y-1.58,-.386);bar.rotation.z=-k*.631;
  box(bar,silver,0,0,0,4.954,.587,.582);
  const x=k*4.186,y=Y-2.23;
  cyl(rig,azure,x,y,.523,.402,1.966,'z');
  cyl(rig,dark,x,y,1.373,.315,.604,'z');
  bolt(rig,x,y,1.695);
 }
 const card=panel(rig,0,5.29,.571,3.265,1.364,512,214);
 box(rig,silver,0,5.29,.391,3.514,1.606,.301,.133);
 // Opposed colour bands and numbered hanging points on both faces.
 box(beam,blue,0,.294,0,pitch*8.911,2.28,.794,.147);
 box(beam,chrome,0,.455,0,pitch*8.864,1.869,.895,.075);
 const holes=new Map(),focus=flat(0xffb323),rim=flat(0xc1ecff);
 const pegs=new Map();
 for(const k of [-1,1]){
  box(beam,k<0?blue:orange,k*pitch*2.227,.195,0,pitch*4.461,2.384,.819,.095);
  box(beam,chrome,k*pitch*4.413,.179,0,.316,2.443,.933,.083);
  for(const side of [-1,1]){
   box(beam,k<0?blue:orange,k*pitch*2.224,-.191,side*.501,pitch*4.389,1.457,.191,.086);
   bolt(beam,k*pitch*4.362,-.21,side*.576);
  }
 }
 const rule=panel(beam,0,.984,.566,pitch*8.8,1.142,3608,152);
 rule.update(ruler);
 const back=panel(beam,0,.984,-.566,pitch*8.8,1.142,3608,152);
 back.face.rotation.y=pi;back.update(ruler);
 for(const h of hooks){
  const x=h*pitch;
  const stem=group(beam,x,0,0);
  cyl(stem,silver,0,0,-.593,.394,.342,'z');
  cyl(stem,chrome,0,0,.873,.278,.974,'z');
  cyl(stem,gold,0,0,1.203,.475,.142,'z');
  cyl(stem,ceramic,0,0,1.323,.437,.16,'z');
  const edge=ring(stem,rim,0,0,1.438,.45,.075,true);
  const plus=label(stem,0,0,1.456,.793,.782,'+',null,ink,.987);
  pegs.set(h,{stem,edge,plus});
  holes.set(h,new T.Vector3());
 }
 for(const [m,r,z,w] of [[silver,1.151,.744,.484],[blue,.958,.983,.222],[chrome,.774,1.114,.17],[amber,.56,1.239,.167]])
  cyl(beam,m,0,0,z,r,w,'z');
 ring(beam,gold,0,0,1.164,.722,.041,true);
 for(let i=0;i<8;i++)bolt(beam,.957*Math.cos(i*pi/4),.957*Math.sin(i*pi/4),1.045);
 label(rig,0,Y,2.758,.739,.777,'O',null,'#563406',.922);
 shadow(scene,14.464,-2.15,12.9,9.162);
 for(const k of [-1,1]){
  foot(stand,k*3.285,0,6.62);
  box(stand,silver,k*3.285,4.9,-.46,.79,8,.842);
  box(stand,blue,k*3.285,1.79,-.456,1.03,1.6,1.044);
  cyl(stand,blue,k*3.285,7.68,-.37,.614,1.066,'x');
 }
 box(stand,azure,0,3.08,-.43,6.278,.344,.5);
 const caseBox=group(stand,0,9.53,.69);caseBox.rotation.x=-.201;stand.rotation.y=-.124;
 box(caseBox,blue,0,0,-.146,10.614,12.62,1.22,.37);
 box(caseBox,silver,0,0,.14,10.421,12.458,.879,.248);
 box(caseBox,ceramic,0,0,.553,10.302,12.21,.435,.17);
 box(caseBox,azure,0,.568,.758,9.83,10.215,.224,.101);
 const lcd=panel(caseBox,0,.57,.883,9.552,9.87,1420,1464);
 label(caseBox,-1.791,-5.214,.787,5.784,.815,'QUANH LAB   /   L',sky,ink,.698);
 for(let j=0;j<5;j++)cyl(caseBox,j?azure:mint,1.542+j*.331,-5.21,.801,.103,.083,'z');
 for(const k of [-1,1]){
  for(let j=-5;j<=5;j++)box(caseBox,silver,k*2.82,j*.46,-.752,2.951,.182,.077);
  bolt(caseBox,k*4.78,-5.754,.784);
 }
 const read=group(caseBox,3.868,-5.21,.778);
 for(const [m,r,z] of [[blue,.59,.121],[chrome,.472,.234],[mint,.383,.36]])cyl(read,m,0,0,z,r,.19,'z');
 label(read,0,0,.464,.5,.47,'●',null,'#075b50',.925);


 // Each tray holds a reusable reference mass. Placed masses are independent
 // objects and stay vertical while the beam pivots underneath their hooks.
 const colors=[0x00bea6,0xf98012,0x2089fa,0x9767eb].map(c=>paint(c,.231,.298));
 const tags=['#a3f5d8','#ffdc92','#acddff','#e3d1ff'];
 const band=['#00584c','#803900','#174f83','#592991'];
 const brass=paint(0xffbe54,.64,.26),matte=paint(0xdfe9f5,.41,.366);
 const value=(n,k=1)=>n.toFixed(k).replace('.',en?'.':',');
 const size=m=>.78+.142*Math.sqrt(m);
 const centres=[-9.945,-3.315,3.315,9.945],slots=[],refs=[];
 function weight(){
  const o=group(scene),body=group(o);
  const bandMesh=cyl(body,azure,0,0,0,1,1.165);
  cyl(body,silver,0,-.62,0,.99,.116);
  cyl(body,brass,0,.623,0,.995,.119);
  for(const sign of [-1,1]){
   ring(body,chrome,0,sign*.493,0,.988,.044);
   ring(body,brass,0,sign*.422,0,.985,.027);
  }
  cyl(body,chrome,0,.727,0,.528,.124);
  cyl(body,gold,0,.832,0,.308,.121);
  const hook=wire(o,chrome,[[0,.748,0],[0,1.402,0],[-.29,1.897,0],[-.345,2.193,0],
   [-.177,2.459,0],[.165,2.478,0],[.344,2.201,0],[.298,2.054,0]],.082,30);
  ring(o,chrome,0,-.833,0,.205,.068,true);
  const plate=panel(o,0,0,1.029,2.021,.787,428,168);
  const back=panel(o,0,0,-1.029,2.021,.787,428,168);
  back.face.rotation.y=pi;
  let last='';
  function set(m,i,tag=''){
   const key=[m,i,tag].join('/');
   if(last===key)return;
   last=key;
   const R=size(m);
   body.scale.set(R,1,R);bandMesh.material=colors[i];
   plate.face.position.z=R+.022;back.face.position.z=-R-.022;
   for(const f of [plate,back])f.update((g,w,h)=>{
    g.fillStyle=tags[i];g.fillRect(0,0,w,h);
    text(g,(tag?tag+'  ':'')+value(m),w/2,h*.523,125,band[i],w*.943);
   });
  }
  batch(body,[bandMesh]);
  return {o,set,hook};
 }
 shadow(scene,X+1.581,5.39,30,7.476);
 box(tray,blue,0,.291,0,27.648,.568,5.238,.206);
 box(tray,silver,0,.609,0,27.458,.202,5.174,.098);
 box(tray,ceramic,0,.782,0,27.341,.18,5.095,.086);
 for(let j=0;j<4;j++){
  const x=centres[j];
  box(tray,matte,x,.9,-.434,6.317,.129,3.651,.075);
  const frame=box(tray,colors[j],x,.985,-.453,5.965,.15,3.342,.072);
  cyl(tray,silver,x,1.092,-.417,1.49,.145);
  const halo=ring(tray,colors[j],x,1.181,-.417,1.373,.105);
  for(let k=0;k<=1;k++)for(let sign of [-1,1]){
   cyl(tray,chrome,x+sign*(1.956+k*.42),1.091,-.421,.143,.11);
  }
  const label=panel(tray,x,.907,1.798,6.245,1.233,692,138);
  label.face.rotation.x=-pi/2;
  const w=weight();w.o.position.set(tray.position.x+x,1.881,5.311-.417);
  w.o.rotation.y=-.061;w.hook.scale.y=.797;
  refs.push(w);
  slots.push({frame,halo,label});
 }
 const trayNote=panel(tray,0,.342,2.631,26.428,.544,1872,66);
 let prev='';
 function controls(masses,index){
  const key=masses.join('/')+'/'+index;
  if(key===prev)return;
  prev=key;
  refs.forEach((w,i)=>{
   const {label,frame,halo}=slots[i],chosen=i===index;
   w.set(masses[i],i);
   frame.material=chosen?amber:colors[i];
   halo.material=chosen?focus:white;
   label.update((g,W,H)=>{
    g.fillStyle=chosen?'#ffdc83':tags[i];g.fillRect(0,0,W,H);
    text(g,(chosen?'✓  ':'')+value(masses[i])+' kg',W/2,H*.52,104,ink,W*.963);
   });
  });
  trayNote.update((g,w,h)=>{
   g.fillStyle='#cfedff';g.fillRect(0,0,w,h);
   text(g,en?'SELECT  •  TAP A HOOK     /     kg':'CHỌN QUẢ CÂN  •  CHẠM MÓC TREO     /     kg',w/2,h*.527,51,ink,w*.963);
  });
 }
 function rotate(a,hover){
  beam.rotation.z=a;
  for(const [h,v] of holes){
   v.set(X+h*pitch*Math.cos(a),Y+h*pitch*Math.sin(a),Z+1.452);
   pegs.get(h).edge.material=h===hover?focus:rim;
  }
 }
 function position(h,level,a,v){
  return v.set(X+h*pitch*Math.cos(a),Y+h*pitch*Math.sin(a)-2.168-level*2.952,Z+.865);
 }
 // LEDs, labels and graph describe the same sampled pose as the lever.
 let displayKey='';
 function display(p,stage){
  const key=[stage,p.loaded,p.leftNm.toFixed(3),p.rightNm.toFixed(3),p.leftKg,p.rightKg,p.angleRad.toFixed(4)].join('/');
  if(key===displayKey)return;
  displayKey=key;
  lcd.update((g,w,h)=>monitor(g,w,h,p,stage,en));
  card.update((g,w,h)=>{
   g.fillStyle=p.loaded&&p.balanced&&stage==='rest'?'#aaf7dc':sky;g.fillRect(0,0,w,h);
   text(g,value(Math.abs(p.angleRad)*180/pi)+'°',w/2,h*.529,143,ink,w*.942);
  });
 }
 batch(rig);batch(stand,[read]);batch(tray,slots.flatMap(v=>[v.halo,v.frame]));
 batch(beam,[indicator,...[...pegs.values()].map(p=>p.stem)]);
 return {beam,holes,refs,read,lcd,weight,controls,position,rotate,display,slots};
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
