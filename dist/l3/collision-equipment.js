import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {fmt,sign} from './collision-panel.js?v=165';
const pi=Math.PI;
export function equipment(renderer,scene,en=false){
const tr=(vi,english)=>en?english:vi;
const k=labKit(renderer,en),{box,group,cyl,mesh,paint,flat,panel,wire,bolt,ring,shadow,chrome,white,gold,navy,blue,orange,dark}=k;
const metal=paint(0xd9e3ed,.71,.25),satin=paint(0x9fb0bf,.68,.31),ink=paint(0x12263c,.17,.33),rubber=paint(0x192335,.06,.64);
const red=paint(0xff3012,.21,.221),azure=paint(0x0064ff,.214,.194),turq=flat(0x00ffcd),sunny=flat(0xffbb22);
const L=1.61,zRail=.32;
const toX=x=>x*10-11;
function text(g,v,x,y,size,fill,align='center',weight=700,limit=4096){
 g.fillStyle=fill;g.font=weight+' '+size+'px "Be Vietnam Pro",Arial,sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(v,x,y,limit)
}
// Share printed labels, particularly those on the twelve ballast plates.
const prints=new Map();
function label(p,x,y,z,w,h,s,fg='#fff',bg=null,f=.73){
 const id=[s,fg,bg,f,w,h].join('/');
 if(prints.has(id)){
  const face=prints.get(id).clone();
  face.position.set(x,y,z);face.rotation.set(0,0,0);p.add(face);return face;
 }
 const a=panel(p,x,y,z,w,h,640,Math.max(60,Math.round(640*h/w)),!bg);
 a.update((g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}
  text(g,s,W/2,H*.525,H*f,fg,'center',780,W*.95)});
 prints.set(id,a.face);
 return a.face
}
function top(p,x,y,z,w,h,s,fg,bg){const m=label(p,x,y,z,w,h,s,fg,bg);m.rotation.x=-pi/2;return m}
function pad(p,x,y,z,w,d){let a=shadow(p,x,z,w,d);a.position.y=y;return a}
function screw(p,x,y,z){cyl(p,chrome,x,y,z,.065,.032);box(p,dark,x,y+.017,z,.085,.007,.016).rotation.y=.69}
// Batch repeated hardware only within each rigid body. Wheels, plates,
 // status LEDs and the two bumpers remain independently animated.
function batch(root,movable=[]){
 const byMaterial=new Map();
 function collect(part){
  for(const obj of part.children){
   if(movable.includes(obj))continue;
   if(obj.isGroup){collect(obj);continue}
   if(!obj.isMesh||obj.isInstancedMesh||obj.material.map||obj.material.transparent)continue;
   const id=[obj.material.id,obj.geometry.id,obj.castShadow,obj.receiveShadow].join('/');
   if(!byMaterial.has(id))byMaterial.set(id,[]);
   byMaterial.get(id).push(obj);
  }
 }
 collect(root);
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),matrix=new T.Matrix4();
 for(const items of byMaterial.values()){
  if(items.length<3)continue;
  const first=items[0],many=new T.InstancedMesh(first.geometry,first.material,items.length);
  many.castShadow=first.castShadow;many.receiveShadow=first.receiveShadow;
  items.forEach((obj,i)=>{
   many.setMatrixAt(i,matrix.multiplyMatrices(inv,obj.matrixWorld));
   obj.removeFromParent();
  });
  root.add(many);
 }
}
// Satin laminate with soft daylight from the left-hand windows.
const slab=scene.getObjectByName('Worktop');
if(slab){
 const surface=slab.material,tex=surface.map.image;
 tex.width=2048;tex.height=960;
 const g=tex.getContext('2d'),a=g.createLinearGradient(0,0,2020,374);
 for(const [x,c] of [[0,'#ffffff'],[.18,'#f4faff'],[.7,'#e5eef8'],[1,'#d7e8f3']])a.addColorStop(x,c);
 g.fillStyle=a;g.fillRect(0,0,2048,960);
 // A small tile keeps the grain visible at 4K without reading back a large canvas.
 const tile=document.createElement('canvas');tile.width=tile.height=128;
 const tc=tile.getContext('2d'),img=tc.createImageData(128,128);
 let seed=761;
 for(let i=0;i<img.data.length;i+=4){
   seed=seed*16807%2147483647;
   img.data[i+3]=seed/2147483647*7;
 }
 tc.putImageData(img,0,0);g.fillStyle=g.createPattern(tile,'repeat');
 g.fillRect(0,0,tex.width,tex.height);surface.map.needsUpdate=true;
 surface.color.setHex(0xb7c4cd);surface.roughness=.55;surface.metalness=.12;
}
const strip=paint(0x008fe4,.52,.224);
box(scene,strip,0,-.219,6.812,28.9,.083,.023);
for(let d of [-1,1])box(scene,chrome,d*14.389,-.207,6.831,.163,.164,.045);
const satinMap=document.createElement('canvas');satinMap.width=128;satinMap.height=256;
const grain=satinMap.getContext('2d');
for(let i=0;i<256;i++){
 const l=218+(i*2917%37);grain.fillStyle='rgb('+l+','+l+','+l+')';grain.fillRect(0,i,128,1)
}
metal.map=new T.CanvasTexture(satinMap);metal.map.colorSpace=T.SRGBColorSpace;metal.map.anisotropy=4;
// Levelling feet, bubble level and locating pins.
for(const side of [-1,1]){
 const pos=side*9.31,b=group(scene,pos,0,zRail);
 box(b,blue,0,.39,0,1.38,.29,3.61,.115);
 box(b,ink,0,.56,0,1.21,.065,2.24);
 for(const z of [-1.537,1.537]){
  pad(b,0,.012,z,1.46,1.11);cyl(b,rubber,0,.085,z,.397,.164);
  cyl(b,chrome,0,.146,z,.345,.088);cyl(b,satin,0,.318,z,.119,.387);
  cyl(b,navy,0,.563,z,.311,.11);cyl(b,metal,0,.635,z,.293,.085);
  for(let i=0;i<16;i++){const f=group(b,0,.627,z);f.rotation.y=i*pi/8;box(f,chrome,.292,0,0,.03,.09,.03)}
  screw(b,0,.68,z)
 }
 label(b,0,.391,1.81,1,.197,side===1?'02':'01');
 batch(b);
}
const rail=group(scene,0,0,zRail);
const railPad=pad(scene,0,.013,zRail,28,5.78);
box(rail,satin,0,.738,0,22.94,.31,2.012);
box(rail,metal,0,1.145,0,22.96,.78,2.11,.042);
box(rail,navy,0,.81,1.066,22.94,.292,.06,.021);
box(rail,azure,0,.952,1.078,22.937,.07,.057);
box(rail,ink,0,.802,-1.074,22.945,.218,.042);
for(const z of [-1.026,-.699,-.436,.436,.699,1.026]){
 box(rail,dark,0,1.551,z,22.88,.054,.065);
 box(rail,chrome,0,1.589,z-.015,22.9,.042,.058,.011);
}
box(rail,ink,0,1.539,0,22.88,.016,.452);
box(rail,metal,0,1.547,0,22.87,.013,.302);
for(const x of [-11.24,11.24]){
 box(rail,blue,x,1.221,0,.426,1.22,2.17,.07);
 box(rail,ink,x,1.978,0,.251,1.02,1.476,.08);
 box(rail,orange,x-Math.sign(x)*.165,2.065,0,.067,.653,1.18);
 cyl(rail,chrome,x,2.521,0,.185,.14);
 cyl(rail,navy,x,2.686,0,.203,.214);
 for(const z of [-.742,.742])screw(rail,x,1.837,z);
 for(const y of [.884,1.51])bolt(rail,x,y,1.097)
}
// Encoder heads and protective end guards, visible from either side.
for(const dir of [-1,1]){
 const x=dir*11.24;
 const plate=group(rail,x,0,0);
 for(const j of [-1,1]){
  const g=group(plate,0,1.21,1.089*j);if(j<0)g.rotation.y=pi;
  box(g,ink,0,0,.012,.284,.348,.037);
  for(const y of [-.09,0,.09])box(g,chrome,0,y,.031,.194,.025,.013);
  box(plate,metal,0,2.065,.754*j,.213,.612,.051);
  cyl(plate,navy,0,2.07,j*.798,.1,.066,'z');
  cyl(plate,gold,0,2.07,j*.84,.064,.029,'z')
 }
 for(let i=0;i<14;i++){
   const r=i*pi/7;box(plate,ink,.201*Math.cos(r),2.695,.201*Math.sin(r),.033,.151,.033)
 }
 for(const s of [-1,1])box(plate,ink,0,1.637,.961*s,.328,.117,.15);
}
for(const z of [-1,1]){
 const edge=group(rail);if(z<0)edge.rotation.y=pi;
 box(edge,chrome,0,1.56,1.054,21.987,.043,.035);
 box(edge,chrome,0,.645,1.06,21.984,.044,.04);
 for(const side of [-1,1]){
   box(edge,azure,side*9.368,.808,1.099,2.02,.197,.028);
   for(const i of [-1,0,1]){
    const arrow=group(edge,side*9.434+i*.33,.814,1.114);
    for(const t of [-1,1])box(arrow,white,0,t*.037,.005,.169,.031,.012).rotation.z=-t*.486
   }
 }
}

const scale=panel(rail,0,1.287,1.063,22,.511,Math.min(8192,renderer.capabilities.maxTextureSize||4096),192);
scale.update((g,w,h)=>{
 g.fillStyle='#fff4c9';g.fillRect(0,0,w,h);
 for(let i=0;i<=1100;i++){
  const main=i%50===0,px=i*w/1100;
  g.fillStyle='#132c50';g.fillRect(px,0,main?8:i%5?2:4,main?87:i%5?24:49);
  if(main)text(g,String(i/5),Math.min(w-90,Math.max(38,px)),134,93,'#112e50')
 }
});
label(rail,0,.803,1.104,2.38,.228,'QUANH LAB');
for(const s of [-1,1]){
 label(rail,s*5,.80,1.102,3.38,.209,s>0?'x   →      cm':tr('RAY NHÔM    /    2,20 m','ALUMINIUM RAIL    /    2.20 m'),'#ffffff');
 for(let x=1.68;x<10.34;x+=2.74)bolt(rail,s*x,.78,1.103);
}
const level=group(rail,-9.61,1.702,-1.08);
box(level,navy,0,0,0,1.476,.275,.095);
box(level,flat(0xb4f03c),0,0,.052,1.25,.17,.08);
for(const x of [-.206,.206])box(level,ink,x,0,.097,.026,.179,.021);
mesh(level,new T.SphereGeometry(.079,24,14),white,0,0,.082).scale.x=1.8;
batch(rail);
function createCart(i){
 const side=i?-1:1,body=i?azure:red,code=i?'B':'A';
 const c=group(scene),wheels=[],bars=[];
 const under=pad(c,0,.01,0,2.81,2.29);
 box(c,ink,0,.345,0,1.513,.235,1.344,.084);
 for(const x of [-.52,.52])for(const sign of [-1,1]){
   const wh=group(c,x,.228,sign*.707);
   cyl(wh,rubber,0,0,0,.228,.151,'z');
   cyl(wh,satin,0,0,sign*.086,.165,.044,'z');
   ring(wh,chrome,0,0,sign*.119,.141,.011,true);
   cyl(wh,navy,0,0,sign*.116,.091,.03,'z');
   cyl(wh,chrome,0,0,sign*.139,.043,.023,'z');
   box(wh,white,0,.114,sign*.119,.021,.049,.009);wheels.push(wh)
 }
 box(c,body,0,.667,0,1.58,.721,1.491,.125);
 box(c,body,0,.454,0,1.576,.091,1.57,.037);
 box(c,ink,0,.539,0,1.588,.041,1.512,.017);
 box(c,metal,0,1.013,0,1.402,.081,1.236,.038);
 box(c,rubber,0,1.051,0,1.287,.029,1.048);
 for(const z of [-.663,.663])box(c,body,0,1.062,z,1.309,.111,.088);
 for(const x of [-.676,.676])for(const z of [-.562,.562])screw(c,x,1.07,z);
 for(const sign of [1,-1]){
  const face=group(c,0,0,sign*.751);if(sign<0)face.rotation.y=pi;
  label(face,-.41,.77,.008,.454,.42,code,'#ffffff',null,.93);
  box(face,navy,.24,.758,.012,.671,.244,.042);
  label(face,.24,.758,.037,.598,.191,'QL • 0'+(i+1),'#f4fcff');
  for(const x of [-.679,.679])bolt(face,x,.65,.007)
 }
 for(let j=0;j<3;j++){
  const part=group(c,0,1.129+j*.137,0);
  box(part,metal,0,0,0,1.20,.129,1.01,.051);
  box(part,gold,0,.021,.502,.654,.062,.018);
  top(part,0,.066,0,.951,.284,'+250 g','#243553');bars.push(part)
 }
 const cap=group(c,side*.795,.729,0);cap.rotation.z=-side*pi/2;
 cyl(cap,dark,0,.021,0,.246,.051);cyl(cap,chrome,0,.054,0,.219,.032);
 const indicator=cyl(c,turq,.609,.879,.754,.054,.037,'z');
 // The velocity display sits on a telescoping bracket at the back of the cart.
 box(c,navy,0,1.529,-.651,.169,1.027,.139);
 box(c,chrome,0,1.603,-.657,.11,.68,.175);
 const head=group(c,0,2.025,-.631);
 box(head,ink,0,0,0,1.716,.704,.174,.085);
 box(head,body,0,.318,0,1.523,.064,.172,.025);
// Side walls, encoder, flush pairing switch and machined bearing caps.
 for(const s of [-1,1]){
  const end=group(c,-side*.792,.747,s*.438);end.rotation.y=-side*pi/2;
  box(end,ink,0,0,.002,.299,.177,.021,.035);
  box(end,chrome,0,0,.016,.215,.087,.012,.017);
  box(end,rubber,0,0,.025,.179,.054,.01,.012)
 }
 const end=group(c,-side*.792,.758,0);end.rotation.y=-side*pi/2;
 cyl(end,navy,0,0,.013,.151,.045,'z');ring(end,turq,0,0,.041,.097,.01,true);
 box(end,white,0,.077,.047,.018,.094,.015);
 for(const s of [-1,1]){
  const w=group(c,0,0,.76*s);if(s<0)w.rotation.y=pi;
  box(w,navy,0,.486,.028,1.458,.059,.035,.009);
  for(let n=0;n<7;n++)box(w,metal,n*.086-.28,.488,.049,.045,.023,.009);
  for(let n=0;n<4;n++)box(w,metal,.091+.107*n,.956,.006,.067,.021,.009);
  for(const j of [-1,1]){
   const collar=group(w,j*.52,.228,.075);
   ring(collar,metal,0,0,0,.109,.009,true);
   for(let a=0;a<6;a++)cyl(collar,ink,Math.cos(a*pi/3)*.117,Math.sin(a*pi/3)*.117,.003,.013,.012,'z')
  }
 }
 top(c,0,1.067,0,1.156,.523,'250 g','#acd2ee','#142b44');
 for(const a of [-1,1]){
  box(c,body,a*.738,1.034,0,.082,.058,.803);
  for(let j=0;j<5;j++)box(c,dark,a*.74,1.065,j*.116-.232,.048,.009,.046)
 }
 // Edge-lit display and support with a real rear housing.
 box(head,navy,0,0,-.097,1.424,.56,.118,.055);
 for(const x of [-.614,.614])for(const y of [-.183,.183])bolt(head,x,y,-.155);
 for(let a=0;a<8;a++)box(head,ink,a*.097-.34,0,-.156,.046,.302,.015);
 for(const s of [-1,1]){
  box(head,metal,.814*s,0,.089,.028,.484,.019);
  box(c,navy,s*.169,1.174,-.66,.134,.212,.172)
 }
 const a=group(c,side*.76,.728,0);a.rotation.y=side*pi/2;
 for(const s of [-1,1]){box(a,ink,.484*s,0,.046,.209,.303,.036);bolt(a,.484*s,.026,.07)}
 const display=panel(head,0,0,.093,1.601,.56,768,268);
 let key,live;
 function show(v,m,active){
  for(let j=0;j<bars.length;j++)bars[j].visible=j+1<m/.25;
  indicator.material=active?turq:sunny;
  const next=active?v:m;if(next===key&&active===live)return;key=next;live=active;
  display.update((g,w,h)=>{
   g.fillStyle='#0a1e36';g.fillRect(0,0,w,h);
   const shade=i?'#54dfff':'#ff9072';
   text(g,active?sign(v,en,3)+' m/s':code+'   '+m*1000+' g',w*.5,84,116,'white','center',780,730);
   g.save();g.translate(w/2,204);if(v<0)g.scale(-1,1);
   g.fillStyle=shade;
   if(active&&Math.abs(v)>.00001){
     const a=54+Math.min(287,Math.abs(v)*253);
     g.beginPath();g.moveTo(-a,-14);g.lineTo(a-61,-14);g.lineTo(a-61,-48);g.lineTo(a,0);
     g.lineTo(a-61,48);g.lineTo(a-61,14);g.lineTo(-a,14);g.fill()
   }else g.fillRect(-105,-10,210,20);
   g.restore()
  })
 }
 batch(c,[...wheels,...bars,indicator]);
 return {c,wheels,show,under}
}
const carts=[createCart(0),createCart(1)];
// Precision balance and spare 250 g plates.
const balance=group(scene,-9.57,0,4.968);
balance.rotation.y=.068;
pad(balance,0,.013,0,6.58,5.42);
box(balance,navy,0,.215,0,4.55,.39,3.004,.154);
box(balance,white,0,.739,0,4.619,.92,3.13,.192);
box(balance,metal,0,1.234,-.253,4.206,.168,2.375,.063);
box(balance,satin,0,1.346,-.253,4.057,.125,2.294,.057);
box(balance,navy,-.419,.727,1.555,2.827,.707,.119);
const readout=panel(balance,-.419,.733,1.62,2.569,.557,768,170);
for(const x of [1.362,1.835])cyl(balance,x>1.4?orange:blue,x,.697,1.581,.161,.123,'z');
// Calibrated 250 g mass. The display reads what's physically on the balance.
const cal=group(balance,0,1.411,-.25);
cyl(cal,chrome,0,.104,0,.692,.205);cyl(cal,metal,0,.446,0,.657,.638);
cyl(cal,chrome,0,.804,0,.643,.09);cyl(cal,gold,0,.928,0,.269,.208);
cyl(cal,chrome,0,1.097,0,.388,.153);
for(let i=0;i<32;i++){
 const a=i*pi/16;cyl(cal,satin,.389*Math.cos(a),1.093,.389*Math.sin(a),.015,.125)
}
label(cal,0,.479,.662,.849,.291,'250 g','#ffffff','#0569ce');
top(balance,1.797,1.203,1.155,.699,.241,'TARE','#00334a');
function weigh(){readout.update((g,w,h)=>{
 g.fillStyle='#091b2c';g.fillRect(0,0,w,h);
 text(g,fmt(250,en,1)+' g',w/2,h/2,131,'#92ffdd')
})}
weigh();batch(balance);
const rack=group(scene,9.58,0,4.951);rack.rotation.y=-.097;
pad(rack,0,.013,0,6.8,4.52);box(rack,navy,0,.224,0,4.808,.415,2.419,.155);
box(rack,strip,0,.394,0,4.84,.246,2.436,.091);
box(rack,white,0,.538,0,4.706,.117,2.31);
label(rack,0,.33,1.223,3.968,.276,tr('GIA TRỌNG     /     250 g','BALLAST     /     250 g'));
const spares=[];
for(let row=0;row<2;row++)for(let j=0;j<3;j++){
 const mass=group(rack,1.461*(j-1),.686,row*1.091-.542);
 box(mass,metal,0,0,0,1.308,.207,.965,.061);
 top(mass,0,.106,0,.942,.328,'250 g','#233d5a');
 box(mass,gold,0,0,.487,.633,.083,.012);
 spares.push(mass)
}
const monitor=group(scene,0,0,-5.35);
pad(monitor,0,.011,0,15.4,4.82);
box(monitor,navy,0,.129,0,9.391,.245,1.96,.098);
box(monitor,metal,0,.301,0,9.237,.146,1.835);
for(const s of [-1,1]){
 box(monitor,chrome,s*3.862,2.656,0,.365,4.627,.414);
 box(monitor,navy,s*3.862,.585,0,.664,.536,.76);
 for(const x of [-.504,.504])screw(monitor,3.86*s+x,.386,.48)
}
const head=group(monitor,0,6.053,0);head.rotation.x=-.09;
box(head,ink,0,0,-.154,13.61,7.104,.485,.217);
box(head,metal,0,0,0,13.421,6.949,.431,.18);
box(head,ink,0,0,.175,13.32,6.879,.217,.105);
const screen=panel(head,0,0,.29,13.039,6.557,2400,1208);
box(head,navy,0,0,-.27,11.79,5.01,.132);
const back=group(head,0,0,-.35);back.rotation.y=pi;
label(back,0,0,0,4.484,.714,'QUANH LAB');
for(let j=-18;j<=18;j++)box(back,ink,j*.237,1.723,0,.124,.669,.032);
for(const x of [-3.864,3.864])box(back,metal,x,-1.96,.06,.856,1.7,.713);
batch(monitor);
// On-bench impulse display and two physical keys for the ballast plates.
const pod=group(scene,0,0,5.215),keys=[];
pad(pod,0,.011,0,8.44,3.96);
for(const s of [-1,1]){
  for(const z of [-.877,.877])cyl(pod,ink,s*2.625,.053,z,.192,.105);
  box(pod,azure,s*2.862,.251,1.116,.261,.25,.024)
}
box(pod,navy,0,.258,0,6.06,.493,2.226,.132);
box(pod,satin,0,.446,0,6.024,.177,2.173,.073);
const bank=group(pod,0,.88,0);bank.rotation.x=-.93;
box(bank,strip,0,0,0,6.08,1.923,.57,.196);
box(bank,ink,0,0,.261,5.957,1.837,.188,.133);
const lcd=panel(bank,0,0,.361,4.221,1.545,1344,494);
for(let i=0;i<2;i++){
 const x=i?2.54:-2.54,mat=i?azure:red;
 const key=group(bank,x,0,.311);
 cyl(key,metal,0,.069,.049,.364,.118,'z');
 cyl(key,mat,0,.069,.143,.32,.129,'z');
 label(key,0,.079,.212,.562,.387,i?'B':'A','#fff',null,.91);
 label(key,0,-.502,.05,.68,.264,'+250 g','#f5fdff');
 keys.push(key)
}
let last='';
function impulse(n,cfg,p,hit){
 const id=[n,cfg.m1,cfg.m2,p.valid,hit,hit?p.after.p1-p.before.p1:0].join('|');
 if(last===id)return;last=id;
 lcd.update((g,w,h)=>{
  g.fillStyle='#071f31';g.fillRect(0,0,w,h);
  text(g,hit?tr('XUNG LƯỢNG   /   N·s','IMPULSE   /   N·s'):tr('KHỐI LƯỢNG   /   g','MASS   /   g'),w/2,81,93,'#c2ecff');
  g.fillStyle='#315467';g.fillRect(32,159,w-64,5);g.fillRect(w/2,197,4,243);
  for(let i=0;i<2;i++){
    const k=i?'p2':'p1';
    text(g,hit?sign(p.after[k]-p.before[k],en):String(1000*(i?cfg.m2:cfg.m1)),w*(i?.75:.25),319,172,i?'#48d9fe':'#ff835c','center',760,608)
  }
 })
}
// The two charging pads become colour-coded position readouts when vacated.
const pads=[];
for(const side of [-1,1]){
 const mat=group(scene,5.78*side,0,5.16),colour=side<0?red:azure;
 pad(mat,0,.008,0,3.38,3.68);
 box(mat,ink,0,.098,0,2.281,.194,2.36,.076);
 box(mat,colour,0,.218,0,2.272,.17,2.361,.053);
 box(mat,metal,0,.286,0,2.262,.061,2.318);
 box(mat,rubber,0,.334,0,2.151,.035,2.26);
 for(const n of [-1,1]){
   box(mat,colour,n*.977,.37,0,.105,.057,2.047);
   for(const z of [-.956,.956])screw(mat,n*.964,.391,z)
 }
 const read=panel(mat,0,.357,0,1.79,2.097,428,504);
 read.face.rotation.x=-pi/2;
 pads.push({read,side,last:''});
 label(mat,0,.148,1.194,1.68,.256,side===1?'B   •   02':'A   •   01','#ffffff');
 for(let i=0;i<3;i++)box(mat,turq,.626+i*.111,.164,1.189,.066,.093,.015)
}
function position(i,m,x,active){
 const d=pads[i],mm=active?Math.round(x*1000):null;
 if(d.last===mm&&d.mass===m)return;
 d.last=mm;d.mass=m;
 const accent=i?'#0462ed':'#f14719';
 d.read.update((g,w,h)=>{
   g.fillStyle='#071f33';g.fillRect(0,0,w,h);
   g.fillStyle=accent;g.fillRect(0,0,w,155);
   text(g,(i?'B':'A')+'  '+m*1000+' g',w/2,83,105,'#ffffff','center',750,w-27);
   text(g,active?fmt(mm/10,en,1):'—',w/2,297,152,i?'#72e2ff':'#ffaa66','center',820,w-22);
   text(g,'x  /  cm',w/2,436,87,'#d7e9fc');
 })
}
const sensor=group(scene),dock=group(scene,8.51,0,-5.282);
box(dock,navy,0,.152,0,1.602,.289,1.185);
box(dock,satin,0,.295,0,1.44,.061,1.042);
wire(scene,ink,[[8.51,.186,-5.88],[8.1,.212,-6.22],[6.04,.135,-5.613],[4.16,.46,-5.41],[3.862,3.41,-5.542]],.052);
box(sensor,azure,0,.228,0,1.371,.445,.966,.104);
box(sensor,white,0,.255,.462,1.102,.261,.056);
label(sensor,0,.255,.501,.952,.217,'A   +   B','#075ed0');
for(const x of [-.296,.296])cyl(sensor,turq,x,.458,0,.08,.021);
const plug=group(scene),tips=[];
for(let i=0;i<2;i++){
 const f=group(plug,i?.364:-.364,.182,0);
 tips.push(f);
 cyl(f,metal,0,0,0,.315,.347);
 cyl(f,i?azure:red,0,.11,0,.324,.122);
 top(f,0,.183,0,.5,.341,i?'B':'A','#153550')
}
const guides=group(scene);
const target=group(guides);
for(const [r,w,col] of [[.48,.116,0xffffff],[.48,.073,0xff7800],[.118,.051,0xff7800]]){
 const o=mesh(target,new T.TorusGeometry(r,w,8,48),flat(col,{transparent:true,depthTest:false,depthWrite:false}),0,0,0,false);o.renderOrder=col===0xffffff?10:11
}
const img=document.createElement('canvas');img.width=img.height=192;const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;
const badge=new T.Sprite(new T.SpriteMaterial({map,toneMapped:false,depthTest:false,depthWrite:false}));badge.renderOrder=13;guides.add(badge);
function step(i){
 const g=img.getContext('2d');g.clearRect(0,0,192,192);
 g.beginPath();g.arc(96,96,83,0,pi*2);g.fillStyle='#0757e2';g.fill();g.strokeStyle='#fff';g.lineWidth=11;g.stroke();
 text(g,String(i+1),96,99,110,'#fff');map.needsUpdate=true;
}
const list=[
 {o:rail,home:[0,-.581,-2.85],slot:[0,0,zRail],grip:[0,1.365,0],drop:[0,.71,zRail+.93],lift:1.355},
 {o:carts[0].c,home:[-5.78,.361,5.16],slot:[-6,L,zRail],grip:[0,.867,.485],lift:2.153},
 {o:carts[1].c,home:[5.78,.361,5.16],slot:[5.2,L,zRail],grip:[0,.867,.485],lift:2.153},
 {o:plug,home:[-3.853,.002,5.207],slot:[-5.145,L+.73,zRail],grip:[0,.31,0],lift:3.074},
 {o:sensor,home:[3.91,.002,5.13],slot:[8.51,.326,-5.282],grip:[0,.331,0],lift:4.616}
];
const bumper=[];
for(const [i,cart] of carts.entries()){
 const part=group(cart.c,i?-.855:.855,.73,0);
 cyl(part,metal,0,0,0,.268,.086,'x');
 const face=cyl(part,navy,i?-.039:.039,0,0,.232,.012,'x');
 const foam=box(part,rubber,i?-.037:.037,0,0,.016,.5,.654);
 bumper.push({part,face,foam})
}
function sceneState(n,cfg,f,id,skip=-1){
 for(let j=0;j<list.length;j++){
  const a=list[j];
  if(j===skip)continue;
  a.o.position.fromArray(j<n?a.slot:a.home);
 }
 railPad.position.z=rail.position.z;
 plug.visible=n<4||skip===3;
 if(n<4&&skip!==3)split(0,0);
 carts.forEach(({c,show,wheels},i)=>{
  const x=i?f.x2:f.x1;
  if(n>i+1&&skip!==i+1)c.position.x=toX(x);
  for(const wh of wheels)wh.rotation.z=-c.position.x/.228;
  position(i,i?cfg.m2:cfg.m1,x,n===5);
  show(i?f.v2:f.v1,i?cfg.m2:cfg.m1,n===5&&skip!==4);
  const b=bumper[i];b.part.visible=n>=4&&skip!==3;b.foam.visible=cfg.e===0;b.face.visible=cfg.e!==0;
  b.face.material=cfg.e===1?navy:orange
 });
 for(let i=0;i<6;i++)spares[i].visible=i>=(cfg.m1+cfg.m2)/.25-2;
 guides.visible=n<5;
}
function split(a,b){
 for(let j=0;j<2;j++){
  const tip=tips[j];
  tip.position.x=(j?.364:-.364)*(1-a)+(j?9.49:0)*a;
  tip.position.y=.182*(1-b);
  tip.rotation.z=(j?1:-1)*pi*b/2;
  tip.scale.set(1-.17*b,1-.75*b,1-.17*b)
 }
}
return {k,split,keys,impulse,list,carts,screen,badge,target,guides,step,sceneState,head,weigh,toX,rail,rack,balance,monitor}
}
