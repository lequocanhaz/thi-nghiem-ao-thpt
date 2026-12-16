import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI;
export const bottom=1.537,height=.48,radius=2.282;

export function makeBench(renderer,scene,moving,en){
 const fmt=(n,k=0)=>n.toFixed(k).replace('.',en?'.':',');
const k=labKit(renderer,en),{group,box,mesh,cyl,ring,flat,paint,wire,panel,bolt,foot,shadow,gold,white,dark,navy,chrome}=k;
const azure=paint(0x0078f3,.31,.21),ocean=paint(0x005ecb,.36,.23),ink=paint(0x0d2943,.38,.34),rubber=paint(0x1a2b40,.12,.53);
const silver=paint(0xc8d5e2,.76,.235),titan=paint(0x758aa8,.82,.22),amber=paint(0xff6106,.22,.23),copper=paint(0xc87632,.62,.27),porcelain=paint(0xfafcfe,.09,.255);
const base=group(scene),ice=flat(0x00eaf6),scarlet=paint(0xe82428,.16,.19);
const draw=(g,c,x,y,sz,color,weight=620,align='center')=>{g.font=weight+' '+sz+'px "Be Vietnam Pro", Arial, sans-serif';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(c,x,y)};
function sign(p,x,y,z,w,h,txt,fg='#18324a',bg=null,size=.78,weight=695){
 let a=panel(p,x,y,z,w,h,1024,Math.max(100,Math.round(h/w*1024)),!bg);
 a.update((g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}draw(g,txt,W/2,H*.53,H*size,fg,weight)});
 return a.face
}
function lcd(p,x,y,z,w,h,col,unit){
 box(p,ink,x,y,z,w+.139,h+.129,.112,.05);
 const a=panel(p,x,y,z+.06,w,h,768,Math.round(h/w*768));
 let last;
 return s=>{if(s===last)return;last=s;a.update((g,W,H)=>{
 let grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#132d46');grad.addColorStop(1,'#05192e');
 g.fillStyle=grad;g.fillRect(0,0,W,H);
 g.shadowColor=col+'5b';g.shadowBlur=10;
 draw(g,s,W*.39,H*.52,Math.min(H*.786,W*.21),col,680);
 g.shadowBlur=0;draw(g,unit,W*.864,H*.59,H*.436,'#edfcff',580);
 g.fillStyle='#e2faff0c';g.beginPath();g.moveTo(W*.05,0);g.lineTo(W*.59,0);g.lineTo(W*.41,H);g.lineTo(0,H);g.lineTo(0,0);g.fill();
 })}
}
function nut(p,x,y,z,r=.1){
 mesh(p,new T.CylinderGeometry(r,r,.118,6),silver,x,y,z);
 cyl(p,ink,x,y+.062,z,r*.50,.014);
}
function spindle(p,x,y,z,r,h,m,N=36){
 const a=group(p,x,y,z);cyl(a,m,0,0,0,r,h);
 for(let i=0;i<N;i++){const rib=group(a);rib.rotation.y=2*pi*i/N;
  box(rib,m,r,0,0,.037,h*.76,.034,.012)
 }
 return a;
}
shadow(base,0,.29,21,8);shadow(base,-3.87,.19,10,7);shadow(base,4.03,.25,10,7);
function contact(p,x,z,w,d,y=1.099){
 const a=shadow(p,x,z,w,d);a.position.y=y;
}
for(let x of [-5.96,5.96])for(let z of [-1.89,1.89]){
 cyl(base,rubber,x,.115,z,.272,.209);cyl(base,silver,x,.208,z,.264,.087);
 shadow(base,x,z,1.07,1.2)
}
box(base,ink,0,.356,0,13.59,.27,4.832,.13);
box(base,ocean,0,.639,0,13.718,.586,4.92,.203);
box(base,azure,0,.748,.015,13.772,.494,4.936,.174);
box(base,silver,0,.986,0,13.63,.107,4.813,.052);
box(base,porcelain,0,1.052,0,13.506,.087,4.761,.042);
box(base,ink,0,.61,2.478,12.466,.61,.055,.026);
box(base,ocean,0,.61,2.508,12.355,.564,.018,.008);
for(let side of [-1,1]){
 bolt(base,side*6.429,.64,2.48);
 for(let z of [-2,2])nut(base,side*6.394,1.099,z,.08);
 for(let i=-6;i<=6;i++)box(base,ink,side*6.889,.717,i*.229,.012,.272,.085)
}
sign(base,-4.716,.615,2.523,2.537,.409,'QUANH LAB','#f9fcff',null,.789,785);
const tag=panel(base,-2.842,.608,2.523,.768,.327,256,112);
const indicators=[['p','#6ddfff','kPa',-2.023],['V','#62f5d1','L',.813],['T','#ffbb67','K',3.563]].map(([id,col,unit,x])=>{
 sign(base,x,.615,2.522,.365,.365,id,col,null,.894,690);
 return lcd(base,x+1.204,.625,2.544,1.81,.401,col,unit)
});
for(let j=0;j<3;j++)cyl(base,j?chrome:ice,5.968,.501+.125*j,2.526,.036,.024,'z');

const cylinder=group(base),plunger=group(base),pressure=group(base),heater=group(base),hose=group(base);
contact(pressure,-4.817,.06,5.31,3.724);contact(pressure,-4.817,.132,4.57,3.471);
contact(heater,4.739,.11,5.72,3.891);contact(heater,4.739,.13,5.13,3.57);
contact(cylinder,0,0,7.652,7.5);
contact(pressure,-4.817,.06,2.12,2.155,2.233);contact(heater,4.739,.04,2.54,2.27,3.035);
// Gas chamber with a double lip, clamped glass and a sliding seal.
cyl(cylinder,ink,0,1.144,0,2.47,.099);
cyl(cylinder,titan,0,1.196,0,2.483,.196);cyl(cylinder,ocean,0,1.315,0,2.46,.222);
ring(cylinder,chrome,0,1.262,0,2.444,.032);ring(cylinder,ice,0,1.406,0,2.392,.021);
cyl(cylinder,silver,0,1.463,0,2.435,.101);cyl(cylinder,paint(0xc2e9f8,.17,.37),0,1.522,0,2.287,.026);
for(let i=0;i<16;i++){
 const a=group(cylinder);a.rotation.y=i*pi/8;nut(a,0,1.514,2.395,.056)
}
for(const side of [-1,1]){
 for(const z of [-.72,.72]){
  const x=side*2.465;
  cyl(cylinder,ocean,x,1.246,z,.184,.34);
  cyl(cylinder,chrome,x,4.19,z,.069,5.917);
  for(const y of [1.24,7.234]){
    box(cylinder,azure,x*.94,y,z,.651,.216,.367,.057);
    cyl(cylinder,silver,x,y,z,.146,.282);
    nut(cylinder,x,y+.162,z,.11)
  }
  for(const y of [1.488,6.856]){cyl(cylinder,silver,x,y,z,.114,.321);ring(cylinder,ink,x,y,z,.11,.012)}
 }
}
const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,forceSinglePass:true,uniforms:{level:{value:.55},frontSide:{value:0}},
 vertexShader:`varying vec3 norm,eye;varying vec2 tex;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.); eye=-pos.xyz;norm=normalMatrix*normal;tex=uv;gl_Position=projectionMatrix*pos;}`,
 fragmentShader:`uniform float level;uniform float frontSide;varying vec3 norm,eye;varying vec2 tex;
 void main(){vec3 n=normalize(norm);float f=abs(dot(n,normalize(eye)));float rim=pow(1.-f,2.);
 float streak=exp(-520.*pow(abs(n.x+.81),2.))*.57+exp(-5500.*pow(abs(n.x+.72),2.))*.66+exp(-1480.*pow(abs(n.x-.92),2.))*.61;
 streak+=exp(-1100.*pow(abs(n.x-.695),2.))*.175+exp(-250.*pow(abs(n.x+.287),2.))*.09;
 float thin=smoothstep(.12,.19,tex.y)*(1.-smoothstep(.90,.99,tex.y));
 vec3 c=mix(vec3(.12,.68,.95),vec3(.36,.69,.86),rim);
 float alpha=.062+rim*.55;
 if(frontSide>.5){c=mix(c,vec3(1.),min(1.,streak*2.));alpha+=thin*streak;}
 else{
 float inside=1.-smoothstep(level-.009,level+.003,tex.y);
 c=mix(vec3(.8,.94,1.),vec3(.25,1.,.987),inside);
 c*=1.-.32*rim;
 alpha=.28+inside*.265+rim*.46;
 }
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
 }`});
const tube=mesh(cylinder,new T.CylinderGeometry(2.325,2.325,5.55,120,1,true),glass,0,4.3,0,false);tube.renderOrder=4;
const front=tube.clone();front.material=glass.clone();front.material.side=T.FrontSide;front.material.uniforms.frontSide.value=1;cylinder.add(front);
for(const y of [1.55,7.038])ring(cylinder,chrome,0,y,0,2.324,.027);
const piston=group(plunger);
cyl(piston,titan,0,.064,0,2.283,.126);
cyl(piston,amber,0,.197,0,2.292,.181);
ring(piston,rubber,0,.102,0,2.275,.028);
ring(piston,flat(0xffefb9),0,.238,0,2.288,.012);
cyl(piston,silver,0,.332,0,2.285,.112);ring(piston,ink,0,.3,0,2.278,.027);
cyl(piston,ocean,0,.421,0,1.12,.102);ring(piston,silver,0,.46,0,1.01,.023);
cyl(piston,silver,0,.57,0,.419,.261);
ring(piston,ink,0,.469,0,.431,.023);
for(let i=0;i<8;i++){
 const f=group(piston);f.rotation.y=i*pi*.25;nut(f,0,.474,.854,.075);
}
cyl(piston,chrome,0,.375,0,1.993,.067);
ring(piston,titan,0,.409,0,1.795,.031);
const shaft=cyl(plunger,chrome,0,5.642,0,.223,2.745);
cyl(plunger,silver,0,7.097,0,2.456,.121);
cyl(plunger,azure,0,7.255,0,2.487,.228);
ring(plunger,navy,0,7.157,0,2.482,.014);
cyl(plunger,silver,0,7.389,0,2.438,.064);
for(let i=0;i<12;i++){const a=group(plunger);a.rotation.y=i*pi/6;nut(a,0,7.461,2.224,.083)}
cyl(plunger,titan,0,7.525,0,.516,.179);
const cap=spindle(plunger,0,7.797,0,.895,.364,amber,44);
ring(cap,chrome,0,.171,0,.852,.023);cyl(cap,rubber,0,.195,0,.623,.06);
cyl(cap,white,0,.229,0,.552,.015);
cyl(cap,ocean,0,.24,0,.375,.036);
box(cap,ocean,0,.24,.398,.062,.01,.28);

// Graduated volume rail. The pointer tracks the piston underside.
const scale=group(cylinder,2.621,0,1.008);
box(scale,titan,0,4.134,0,.624,5.98,.146,.059);
const ruler=panel(scale,0,4.114,.077,.551,5.852,256,2680);
ruler.update((g,w,h)=>{
 g.fillStyle='#f5fbff';g.fillRect(0,0,w,h);
 draw(g,'L',w*.47,100,134,'#1461ce',785);
 for(let i=0;i<=50;i++){
  const y=h*(.5-(bottom+height*i/5-4.114)/5.852);
  g.fillStyle=i%5?'#6e889f':'#254866';g.fillRect(0,y,i%5?50:83,i%5?4:8);
  if(i%5===0)draw(g,String(i/5),161,y,91,'#153658',650)
 }
});
const flag=group(scale,0,4.5,.111);
mesh(flag,new T.ConeGeometry(.102,.23,4),flat(0xff5c0c),-.232,0,0,false).rotation.z=-pi/2;
// Independent mechanical gauge and its brass manifold
const pump=group(pressure,-4.817,1.104,.084);
for(const side of [-1,1])for(const z of [-.642,.642])cyl(pump,rubber,side*1.06,.058,z,.102,.106);
box(pump,azure,0,.302,0,2.815,.468,1.773,.166);
box(pump,silver,0,.578,0,2.741,.103,1.671,.047);
box(pump,white,0,.857,0,2.661,.531,1.612,.134);
sign(pump,0,.87,.817,2.32,.317,en?'PRESSURE':'ÁP SUẤT','#0c4789',null,.872);
for(let side of [-1,1])bolt(pump,side*1.115,.864,.824);
cyl(pump,silver,0,1.26,0,.613,.333);
cyl(pump,gold,0,1.84,0,.276,.865);
cyl(pump,ink,0,2.005,0,.367,.215);
cyl(pump,silver,0,2.035,0,.379,.086);
for(let y=1.477;y<1.935;y+=.055)ring(pump,copper,0,y,0,.276,.018);
ring(pump,titan,0,1.395,0,.584,.026);
mesh(pump,new T.CylinderGeometry(.355,.355,.246,6),gold,0,1.662,0);
cyl(pump,copper,.402,1.421,0,.116,.782,'x');
for(const x of [.552,.728])cyl(pump,gold,x,1.421,0,.177,.111,'x');
const conduit=group(hose,-4.817,1.104,.084);
wire(conduit,ocean,[[.76,1.421,0],[1.35,1.42,.54],[1.618,1.187,1.068],[1.827,.44,.966],[2.104,.24,.865],[2.445,.235,.834]],.089);
cyl(conduit,chrome,2.26,.237,.837,.167,.28,'x');
cyl(conduit,gold,2.106,.237,.841,.134,.11,'x');
cyl(cylinder,gold,-2.36,1.341,.918,.156,.263,'x');
for(const x of [2.34,2.19,2.25])ring(conduit,ink,x,.237,.837,.168,.01).rotation.z=pi/2;
const valve=group(cylinder,-3.207,1.251,1.473);
wire(cylinder,gold,[[-1.68,1.303,1.57],[-2.12,1.303,1.47],[-3.23,1.303,1.47]],.083);
cyl(valve,gold,0,.157,0,.183,.4);
cyl(valve,chrome,0,.38,0,.142,.176);
const lever=group(valve,0,.524,0);
box(lever,scarlet,0,.018,0,.786,.164,.278,.07);
nut(lever,0,.092,0,.083);
const valveStatus=panel(cylinder,-3.215,1.108,2.069,1.28,.393,512,157);
valveStatus.face.rotation.x=-pi/2;
const gauge=group(pump,0,3.827,0);gauge.rotation.y=.118;
cyl(gauge,ocean,0,0,-.092,1.793,.531,'z');
cyl(gauge,silver,0,0,.155,1.795,.198,'z');
ring(gauge,ink,0,0,.165,1.784,.018,true);
ring(gauge,chrome,0,0,.263,1.719,.077,true);
cyl(gauge,ink,0,0,.227,1.649,.091,'z');
ring(gauge,titan,0,0,.284,1.593,.038,true);
// Back cover, retaining screws and calibration plug are visible when orbiting.
const rear=group(gauge,0,0,-.356);rear.rotation.y=pi;
cyl(rear,chrome,0,0,.017,1.654,.062,'z');
cyl(rear,titan,0,0,.052,1.575,.045,'z');
cyl(rear,navy,0,0,.073,1.294,.043,'z');
ring(rear,silver,0,0,.096,1.232,.026,true);
for(let i=0;i<6;i++){
 const a=pi*i/3;bolt(rear,1.438*Math.cos(a),1.438*Math.sin(a),.082)
}
cyl(rear,rubber,0,.584,.11,.203,.081,'z');
cyl(rear,silver,0,.584,.154,.135,.024,'z');
box(rear,ink,0,.584,.17,.185,.032,.012).rotation.z=-.3;
sign(rear,0,-.031,.099,1.926,.304,'QUANH LAB','#f8fcff',null,.85,740);
for(const y of [-.45,-.63,-.81])box(rear,ink,0,y,.102,1.36,.068,.016,.008);
const dial=panel(gauge,0,0,.29,3.177,3.177,1536,1536,true);
let maxP,gasMass,opened;
function dialScale(limit){
dial.update((g,w,h)=>{
 g.translate(w/2,h/2);
 const paint=g.createRadialGradient(-183,-234,40,0,0,770);
 paint.addColorStop(0,'#ffffff');paint.addColorStop(.86,'#f2f9ff');paint.addColorStop(1,'#cfdde9');
 g.beginPath();g.arc(0,0,760,0,2*pi);g.fillStyle=paint;g.fill();
 for(const [lo,hi,col] of [[0,40,'#1572e4'],[40,50,'#f37529']]){
  g.beginPath();g.arc(0,0,688,.75*pi+lo*1.5*pi/50,.75*pi+hi*1.5*pi/50);
  g.strokeStyle=col;g.lineWidth=18;g.stroke()
 }
 for(let i=0;i<=50;i++){
  let a=.75*pi+i*pi*1.5/50;
  g.save();g.rotate(a);g.fillStyle='#173655';g.fillRect(i%5?606:556,-(i%5?3:7),i%5?49:99,i%5?6:14);g.restore();
  if(i%5===0)draw(g,String(i*limit/50),Math.cos(a)*451,Math.sin(a)*451,83,'#092d50',670)
 }
 draw(g,'kPa',0,-211,103,'#105cc1',720);draw(g,'QUANH LAB',0,200,52,'#446181',720)
});
}
const needle=group(gauge,0,0,.337);
box(needle,scarlet,0,.159,0,.085,.876,.024,.013);
mesh(needle,new T.ConeGeometry(.054,1.01,12),scarlet,0,.827,0);
cyl(gauge,ink,0,0,.379,.143,.082,'z');cyl(gauge,chrome,0,0,.436,.084,.063,'z');
const pLCD=lcd(gauge,0,-1.011,.308,1.328,.344,'#83e6ff','kPa');
for(const x of [-1,1])bolt(gauge,x*.739,-1.139,.281);
// Thermostat with calibrated glass capillary and two active keys.
const stat=group(heater,4.739,1.099,.05);stat.rotation.y=-.09;
for(let side of [-1,1])for(let z of [-.68,.68])cyl(stat,rubber,side*1.076,.065,z,.109,.128);
box(stat,azure,0,.355,0,2.972,.531,1.934,.136);
box(stat,silver,0,.623,0,2.97,.096,1.923);
box(stat,porcelain,0,1.278,0,2.868,1.283,1.839,.16);
box(stat,ocean,0,1.247,.93,2.628,.988,.076,.042);
const vents=group(stat,0,1.274,-.924);vents.rotation.y=pi;
box(vents,silver,0,0,0,2.556,.952,.064);
for(let j=-6;j<=6;j++)box(vents,ink,j*.144,0,.04,.062,.614,.026);
for(const x of [-1.11,1.11])bolt(vents,x,0,.056);
const tLCD=lcd(stat,-.34,1.248,.993,1.564,.459,'#ffb56c','K');
const heats=[];
for(let i=0;i<2;i++){
 let y=i?1.462:1.038;
 const bt=group(stat,.876,y,1.044);
 cyl(bt,ink,0,0,0,.196,.145,'z');
 cyl(bt,i?amber:azure,0,0,.069,.163,.078,'z');
 box(bt,white,0,0,.114,.18,.032,.012);
 if(i)box(bt,white,0,0,.114,.032,.188,.012);
 heats.push(bt)
}
sign(stat,0,.345,.976,2.673,.304,en?'THERMOSTAT':'ĐIỀU NHIỆT','white',null,.789,675);
for(const x of [-1.16,1.16])bolt(stat,x,.356,.974);
for(let i=-6;i<=6;i++)box(stat,rubber,i*.174,1.933,-.605,.082,.014,.358);
for(let i=0;i<2;i++){
 const z=(i-.52)*.54;
 wire(stat,i?scarlet:ocean,[[-1.464,.396,z],[-1.624,.389,z],[-1.89,.204,z],[-2.305,.215,z]],.056);
 for(const x of [-1.51,-2.242])cyl(stat,chrome,x,x<-2?.215:.398,z,.119,.225,'x')
}
const thermometer=group(stat,0,1.952,0);
cyl(thermometer,titan,0,.156,0,.635,.281);
ring(thermometer,chrome,0,.301,0,.552,.037);
box(thermometer,silver,0,2.232,.028,1.537,4.278,.277,.128);
box(thermometer,white,0,2.239,.175,1.414,4.114,.087,.04);
const backProbe=group(thermometer,0,2.235,-.111);backProbe.rotation.y=pi;
box(backProbe,titan,0,0,.017,.91,3.894,.055);
for(const y of [-1.712,1.712])bolt(backProbe,0,y,.057);
sign(backProbe,0,0,.052,.77,.448,'K','#f9fcff',null,.894,720);
const thermScale=panel(thermometer,0,2.237,.228,1.396,4.071,768,2240,true);
thermScale.update((g,w,h)=>{
 const y=k=>h*(.5-(.792+(k-200)*.00971-2.237)/4.071);
 draw(g,'K',w*.709,97,116,'#153764',740);
 for(let i=0;i<=30;i++){
  const v=200+10*i;
  g.fillStyle=i%5?'#546f8d':'#173c65';
  g.fillRect(298,y(v),i%5?68:107,i%5?5:9);
  if(i%5===0)draw(g,String(v),550,y(v)+3,107,'#123659',660)
 }
 for(let i=0;i<3;i++){
  g.fillStyle=['#1d89f2','#f3a51b','#ff542d'][i];g.fillRect(51,y(300+i*100),13,524)
 }
});
const mercury=flat(0xfa4319),warmGlass=paint(0xa5d8f8,.04,.08,{transparent:true,opacity:.237,depthWrite:false});
cyl(thermometer,silver,-.344,2.222,.249,.111,3.671);
cyl(thermometer,warmGlass,-.344,2.222,.35,.095,3.604);
const column=cyl(thermometer,mercury,-.344,2,.369,.053,2);
mesh(thermometer,new T.SphereGeometry(.18,40,24),scarlet,-.344,.437,.371);
ring(thermometer,chrome,-.344,.437,.301,.184,.023,true);
for(const y of [1.16,3.334]){
 box(thermometer,silver,-.339,y,.459,.273,.033,.027);
}

function update({P,V,T,molar,open,kit}){
 const ready=kit===5;
 const limit=P>500?1000:500;
 if(maxP!==limit){maxP=limit;dialScale(maxP)}
 if(molar!==gasMass){
  gasMass=molar;
  tag.update((g,w,h)=>{
   g.fillStyle='#166ce2';g.fillRect(0,0,w,h);
   draw(g,molar===.028?'28 g/mol':'Ar',w/2,h*.54,molar===.028?h*.46:h*.8,'#e2ffff',720)
  })
 }
 if(open!==opened){
  opened=open;
  valveStatus.update((g,w,h)=>{
   g.fillStyle=open?'#008669':'#173e7a';g.fillRect(0,0,w,h);
   draw(g,open?(en?'OPEN':'MỞ VAN'):(en?'CLOSED':'KHÓA'),w*.5,h*.53,h*.66,'white',690)
  });
  lever.rotation.y=open?0:pi/2;
 }
 piston.position.y=flag.position.y=bottom+height*V;
 flag.visible=kit>=2;
 glass.uniforms.level.value=front.material.uniforms.level.value=kit>=2?V*height/5.55:0;
 shaft.position.y=(piston.position.y+7.16)/2;
 shaft.scale.y=7.16-piston.position.y;
 cap.rotation.y=V*1.4;
 needle.rotation.z=(.5-(ready?P:0)/maxP)*1.5*pi;
 column.scale.y=.792+(T-200)*.00971-.438;
 column.position.y=.438+column.scale.y*.5;
 pLCD(ready?fmt(P,1):'—');tLCD(kit>=4?fmt(T,1):'—');
 indicators[0](ready?fmt(P,1):'—');indicators[1](kit>=2?fmt(V,2):'—');indicators[2](kit>=4?fmt(T,1):'—');
}
const kit={cylinder,piston:plunger,gauge:pressure,heater,hose};
const anchors={
 cylinder:[0,1.38,.12],piston:[0,7.15,0],gauge:[-4.817,1.55,.17],
 heater:[4.739,1.55,.17],hose:[-2.623,1.36,.94]
};
const grips={
 cylinder:[0,4.15,0],piston:[0,6.26,0],gauge:[-4.817,4.94,.24],
 heater:[4.739,5.09,.17],hose:[-3.035,1.692,1.084]
};
const loose={
 cylinder:[-3.44,0,0],piston:[5.54,-3.315,0],gauge:[-4.25,-1.095,.395],
 heater:[5.001,-1.096,.395],hose:[3.14,-1.314,5.92]
};
// The pressure line rests on the desk until its two fittings are connected.
const seats=Object.entries(anchors).map(([id,[x,,z]],i)=>{
 if(i===1||i===4)return null;
 const seat=group(base,x,1.099,z);
 if(!i){
   cyl(seat,ink,0,.006,0,2.521,.02);
   cyl(seat,porcelain,0,.018,0,2.464,.02);
   ring(seat,azure,0,.03,0,2.253,.043)
 }else{
   box(seat,ocean,0,.008,0,3.084,.022,2.049);
   box(seat,white,0,.021,0,2.989,.011,1.975);
 }
 sign(seat,0,.045,0,1.303,.707,i===0?'V':i===2?'p':'T','#2472bc',null,.89).rotation.x=-pi/2;
 return seat
});
function assemble(step){
 hose.rotation.x=step<5?-.968:0;
 seats.forEach((slot,i)=>{if(slot)slot.visible=i>=step});
 if(step===5&&front.parent!==moving)moving.add(front);
 if(step!==5&&front.parent!==cylinder)cylinder.add(front);
}
return {tools:k,base,kit,anchors,grips,loose,piston,flag,cap,gauge,stat,thermometer,heats,lever,shaft,update,assemble,paint,flat,mesh};
}
