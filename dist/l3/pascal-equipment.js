import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';
import {dial,rule,display,zero,turn,gaugeMax} from './pascal-panel.js?v=181';

const pi=Math.PI,Vec=T.Vector3;
const x1=-14,x2=1.4,mid=(x1+x2)/2,z=-2.72;
const mm=.068,low=4.91,high=low+90*mm;
const colors=['#09649d','#ab4307'];
export function equipment(renderer,scene,en){
 const {paint,flat,group,mesh,box,cyl,ring,shell,wire,shadow,panel,label,text,silver,chrome,gold,white,dark}=labKit(renderer,en);
 const tr=(vi,english)=>en?english:vi;
 const fmt=v=>String(+v.toFixed(3)).replace('.',en?'.':',');
 const azure=paint(0x077ad6,.36,.21),blue=paint(0x149bfa,.28,.25),ice=paint(0x89d9ff,.11,.26),
   ivory=paint(0xf9fdff,.15,.27),orange=paint(0xff6506,.19,.24),honey=paint(0xffa20b,.39,.22),
   brass=paint(0xd89638,.64,.255),coral=paint(0xf42d15,.24,.28),sea=paint(0x00c0a4,.21,.3);
 const glass=paint(0x6ecef2,.10,.18,{transparent:true,opacity:.131,depthWrite:false,side:T.DoubleSide});
 const shine=flat(0xf1ffff,{transparent:true,opacity:.7,depthWrite:false});
 const oil=paint(0xff7900,.12,.21,{transparent:true,opacity:.91,depthWrite:false,emissive:0xe87104,emissiveIntensity:.027});
 const oilLine=paint(0xf88400,.25,.256);
 const steel=paint(0x8297ae,.74,.167);
 const guide=paint(0x388caa,.46,.23,{transparent:true,opacity:.56,depthWrite:false});
 const ink='#183f59',sky='#d9f2ff',tube=paint(0x50abdb,.17,.23,{transparent:true,opacity:.434,depthWrite:false});
 const screw=new T.CylinderGeometry(.1,.1,.04,6);
 function bolt(p,x,y,a,up=false){
   cyl(p,chrome,x,y,a,.18,.112,up?'y':'z');
   const tip=mesh(p,screw,dark,x,y+(up?.06:0),a+(up?0:.06));
   if(!up)tip.rotation.x=pi/2;
 }
 function twoLines(p,x,y,a,width,height,first,second,bg,fg){
   const face=panel(p,x,y,a,width,height,640);
   face.update((g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    text(g,first,w/2,h*.27,h*.35,fg,w*.93);
    text(g,second,w/2,h*.738,h*.389,fg,w*.94);
   });
   return face;
 }
 const parts={},sockets={},pointers={};
 const contact=group(scene,0,2.054,0);
 // Number badges travel with the parts, leaving the final apparatus uncluttered.
 function badge(p,x,y,a,index){
   const b=group(p,x,y,a);
   cyl(b,white,0,0,0,.904,.109,'z');
   ring(b,flat(0xf48216),0,0,.074,.812,.097,true);
   label(b,0,.01,.085,1.23,1.24,String(index),null,'#ae3f00',.92);
   return b;
 }
 function register(name,o,from,to,marker,index){
   const [x,y,a]=marker;
   const tag=badge(o,x,y,a,index);
   parts[name]={o,from:new Vec(...from),to:new Vec(...to),tag,aim:new Vec(x,y,a+.07)};
 }
 // Stable frame, anchor bolts and return manifold.
 const base=group(scene,mid,0,-1.72);
 shadow(scene,mid,-1.58,33,17);
 for(const x of [-11.63,11.63]){
   for(const a of [-4,4]){
    cyl(base,dark,x,.25,a,.808,.5);
    cyl(base,chrome,x,.444,a,.794,.197);
    bolt(base,x,2.061,a,true);
   }
   for(let j=0;j<8;j++)box(base,silver,Math.sign(x)*13.865,1.16,-2.544+j*.72,.079,.517,.28);
 }
 box(base,azure,0,1.135,0,27.75,1.42,10.73,.364);
 box(base,silver,0,1.849,0,27.62,.289,10.61,.143);
 box(base,ivory,0,2.003,0,27.216,.112,10.233);
 box(base,blue,0,1.123,5.277,26.66,1.195,.244,.108);
 box(base,ivory,0,1.136,5.422,25.998,.973,.093);
 label(base,.221,1.122,5.481,9.14,.782,'QUANH LAB   /   HP–03',null,ink,.878);
 label(base,8.414,1.132,5.484,6.177,.774,'F₁ / S₁  =  F₂ / S₂',null,colors[0],.845);
 for(const side of [-1,1])bolt(base,side*13.129,1.143,5.43);
 const fill=group(base,-8.62,1.151,5.548);
 box(fill,brass,0,0,0,5.78,1.252,.388,.161);
 const fillCap=cyl(fill,honey,-2.118,0,.338,.477,.39,'z');
 ring(fill,chrome,-2.118,0,.519,.404,.058,true);
 const fillTitle=panel(fill,.585,0,.229,4.123,.919,580,128);
 const fillTag=badge(fill,-2.1,.021,.756,5);
 pointers.fill=fillTag;
 // One scale pitch represents one millimetre on both sides. Only the
 // diameter is compressed at very large area ratios, to fit this frame.
 const rams=[];
 for(const [i,x,side,r] of [[0,x1,-1,1.465],[1,x2,1,2.5375]]){
   const color=i?orange:azure,accent=i?honey:blue,main=group(scene,x,0,z);
   const sleeve=group(main),piston=group(scene),seal=group(piston);
   shadow(contact,x,z,10.833,9.829);
   const name=i?'output':'input',top=i?low:high;
   const platenRadius=i?3.351:2.846;
   register(name,piston,[i?1.77:-14.77,.7075,6.569],[x,top,z],[0,8.28,platenRadius+.236],i+1);
   const dock=group(scene,i?1.77:-14.77,0,6.569);
   cyl(dock,blue,0,.142,0,2.889,.282);
   cyl(dock,white,0,.325,0,2.794,.12);
   ring(dock,silver,0,.389,0,2.607,.082);
   shadow(dock,0,0,7,7);
   parts[name].dock=dock;
   for(const [ry,radius,height,m] of [[2.255,3.35,.381,azure],[2.517,3.177,.177,chrome],[2.943,3.041,.742,color],[3.338,2.964,.148,silver]]){
    cyl(main,m,0,ry,0,radius,height);
   }
   for(const k of [-1,1]){
    cyl(main,chrome,k*3.001,7.25,-.819,.152,10.264);
    cyl(main,color,k*3.001,2.859,-.819,.313,1.38);
    cyl(main,silver,k*3.001,11.928,-.819,.293,.924);
    bolt(main,k*3.001,12.416,-.819,true);
    for(const a of [-1,1])bolt(main,k*2.16,2.489,a*2.192,true);
   }
   for(const k of [-1,1])box(main,silver,k*2.979,11.92,-.822,.445,.427,.539);
   // Clear bore, oil column, lapped metal piston and annular seals.
   shell(sleeve,glass,0,7.666,0,r+.059,r+.059,8.525);
   for(const y of [3.497,11.711,11.951]){
    ring(sleeve,chrome,0,y,0,r+.052,.088);
    ring(sleeve,accent,0,y+.102,0,r+.042,.054);
   }
   for(const sign of [-1,1]){
    const edge=mesh(sleeve,new T.CylinderGeometry(r+.071,r+.071,8.23,6,1,true,sign*1.474,.109),guide,0,7.57,0,false);
    edge.renderOrder=4;
   }
   for(const yaw of [-1.14,-.989,.81,1.251]){
    const thin=mesh(sleeve,new T.CylinderGeometry(r+.074,r+.074,8.014,8,1,true,yaw,yaw===-.989?.104:.036),shine,0,7.577,0,false);
    thin.renderOrder=4;
   }
   const liquid=cyl(sleeve,oil,0,3.417,0,r-.027,1);
   liquid.renderOrder=1;
   const lip=ring(sleeve,honey,0,3.417,0,r-.065,.042);
   cyl(seal,silver,0,0,0,r-.026,.605);
   for(const k of [-1,1]){
    cyl(seal,dark,0,k*.211,0,r-.008,.141);
    ring(seal,accent,0,k*.081,0,r-.013,.049);
   }
   cyl(piston,steel,0,4.021,0,i?.79:.593,7.568);
   for(const yaw of [-.86,-.44,.828]){
    const rod=i?.791:.594;
    mesh(piston,new T.CylinderGeometry(rod,rod,6.366,8,1,true,yaw,yaw===-.86?.272:.109),chrome,0,3.917,0,false);
   }
   for(let j=0;j<3;j++)cyl(piston,j===1?dark:chrome,0,6.605+.113*j,0,i?.833:.666,.084);
   cyl(piston,white,0,.56,0,i?.987:.77,.478);
   cyl(piston,color,0,7.266,0,1.112,.797);
   for(const [dy,h,mat,off] of [[6.924,.263,chrome,.17],[7.415,.796,color,0],[7.846,.11,chrome,.078],[7.967,.161,accent,.096]]){
     cyl(piston,mat,0,dy+.9,0,platenRadius-off,h);
   }
   for(let j=0;j<4;j++)ring(piston,i?gold:ice,0,8.95,0,.847+j*.523,.028);
   const sign=group(piston,0,8.259,platenRadius-.015);
   parts[name].sign=sign;
   box(sign,ivory,0,0,0,4.594,1.091,.362,.117);
   const force=panel(sign,0,0,.195,4.369,.944,648,140);
   // A small detent indicates the underside of the plunger on the ruler.
   const sx=side*3.697;
   box(main,azure,sx,7.969,0,1.279,8.813,.458,.131);
   box(main,silver,sx,3.239,0,1.507,1.898,1.041,.115);
   bolt(main,sx,3.119,.562);
   const strip=panel(main,sx,(high+low)/2,.257,1.108,(high-low)/.826,252,1680);
   strip.update((g,w,h)=>rule(g,w,h,!i));
   const pointer=group(main,sx-side*.914,top,.23);
   const tip=mesh(pointer,new T.ConeGeometry(.174,.685,16),coral);
   tip.rotation.z=-side*pi/2;
   const collar=group(main,0,2.8,3.194);
   box(collar,color,0,0,0,6.146,1.37,.5,.149);
   const area=panel(collar,0,0,.268,5.834,1.057,742,134);
   sockets[name]=group(main,0,11.928,0);
   ring(sockets[name],flat(0xffa51e),0,.14,0,r+.153,.121);
   rams.push({sleeve,seal,piston,force,area,liquid,lip,pointer,r,top,name,side,platenRadius});
 }
 // Clip-in circuit. Both hose ends are on the same assembly as the tap.
 const hose=group(scene);
 register('hose',hose,[mid,1.387,8.368],[mid,2.951,1.401],[0,.187,1.683],3);
 const pipes=[];
 for(const k of [-1,1]){
   const x=mid+k*7.7;
   const stub=group(scene,x-k*3.18,2.951,z);
   cyl(stub,chrome,0,0,0,.458,1.465,'x');
   cyl(stub,brass,-k*.596,0,0,.562,.46,'x');
   const line=[[k*3.747,0,z-1.401],[k*3.112,0,z-1.401],[k*2.738,0,-3.458],[k*3.708,.137,-.822],[k*3.383,.188,-.122],[k*1.197,0,0]];
   const pipe=wire(hose,tube,line,.388,55);pipe.renderOrder=3;
   const core=wire(hose,oilLine,line,.291,55);core.renderOrder=1;
   pipes.push(core);
   const ends=group(hose,k*3.421,0,z-1.401);
   for(const [u,r,h,m] of [[-.257,.398,.29,chrome],[0,.489,.406,brass],[.173,.506,.099,blue]]){
    cyl(ends,m,k*u,0,0,r,h,'x');
   }
   for(let j=0;j<4;j++)cyl(hose,j%2?gold:chrome,k*(1.43+j*.16),0,0,.452,.173,'x');
   cyl(hose,brass,k*1.22,0,0,.561,.612,'x');
 }
 const tap=group(hose);
 shadow(contact,mid,1.45,9.338,3.92);
 box(tap,brass,0,0,0,2.174,1.418,1.351,.226);
 cyl(tap,chrome,0,0,.684,.809,.251,'z');
 cyl(tap,coral,0,0,.96,.583,.451,'z');
 const knob=group(tap,0,0,1.25);
 box(knob,coral,0,0,0,2.805,.543,.406,.192);
 box(knob,white,.848,0,.217,.734,.132,.018);
 bolt(knob,0,0,.245);
 const valveTag=badge(tap,0,.02,1.59,6);
 pointers.valve=knob;
 const valveSign=panel(base,0,2.093,4.25,3.365,.872,504,128);
 valveSign.face.rotation.x=-pi/2;
 // Sensor stem taps the common line under the gauge. The dial latches
 // onto the brass socket above; its pointer rotates independently.
 cyl(hose,brass,0,0,-1.64,.34,3.26,'z');
 const tower=group(scene,mid,0,-1.67);
 shadow(contact,mid,-1.67,5.691,5.691);
 cyl(tower,azure,0,2.395,0,1.394,.66);
 cyl(tower,silver,0,3.235,0,.784,1.443);
 cyl(tower,chrome,0,5.451,0,.346,3.495);
 for(const y of [3.892,6.769,7.103])cyl(tower,brass,0,y,0,.604,.257);
 const sensor=group(tower,0,5.617,.553);
 box(sensor,azure,0,0,0,5.452,1.892,1.016,.214);
 box(sensor,silver,0,0,.464,5.177,1.649,.313,.139);
 const output=panel(sensor,0,0,.636,4.921,1.316,640,172);
 const gauge=group(scene);
 register('gauge',gauge,[12.097,4.539,6.511],[mid,11.484,-1.67],[0,-.033,1.034],4);
 cyl(gauge,chrome,0,-3.791,0,.447,.927);
 cyl(gauge,brass,0,-3.586,0,.583,.717);
 cyl(gauge,blue,0,0,-.06,3.692,1.156,'z');
 cyl(gauge,chrome,0,0,.385,3.634,.453,'z');
 ring(gauge,silver,0,0,.626,3.466,.144,true);
 cyl(gauge,ivory,0,0,.61,3.425,.088,'z');
 const face=panel(gauge,0,0,.672,6.863,6.863,1312,1312,true);
 const needle=group(gauge,0,0,.768);
 box(needle,coral,1.143,0,0,3.409,.11,.121);
 const point=mesh(needle,new T.ConeGeometry(.134,.553,16),coral,2.677,0,0);
 point.rotation.z=-pi/2;
 cyl(needle,azure,0,0,.042,.286,.187,'z');
 cyl(needle,chrome,0,0,.156,.177,.114,'z');
 const stand=group(scene,12.097,0,6.511);
 box(stand,blue,0,.283,0,5.691,.436,2.844,.216);
 box(stand,ivory,0,.55,0,5.41,.163,2.6);
 for(const k of [-1,1])box(stand,silver,k*2.087,.893,0,.532,1.131,1.345,.148);
 parts.gauge.dock=stand;
 shadow(stand,0,0,8.221,4.322);
 const rest=group(scene,mid,0,8.266);
 box(rest,azure,0,.357,0,4.624,.7,2.827,.223);
 shadow(rest,0,0,6.289,3.533);
 parts.hose.dock=rest;
 // Electronic comparator, on its own twin post stand.
 const rack=group(scene,13.939,0,-2.335);rack.rotation.y=-.177;
 shadow(rack,0,0,15.67,11.1);
 for(const k of [-1,1]){
   for(const b of [-1,1])cyl(rack,dark,k*3.496,.138,b*2.72,.489,.276);
   box(rack,azure,k*3.496,.465,0,2.161,.409,7.022,.149);
   box(rack,ivory,k*3.496,.748,0,2.011,.208,6.886);
   box(rack,silver,k*3.496,4.42,-.652,.961,7.223,.745);
   box(rack,blue,k*3.496,1.56,-.652,1.281,1.726,1.194,.166);
   for(const b of [-1,1])bolt(rack,k*3.496,.862,b*2.715,true);
 }
 box(rack,azure,0,2.865,-.621,7.031,.438,.575);
 const head=group(rack,0,10.158,0);head.rotation.x=-.147;
 box(head,azure,0,0,0,12.178,14.463,1.548,.47);
 box(head,silver,0,0,.406,12.106,14.299,1.033,.323);
 box(head,ivory,0,0,.866,11.896,14.061,.504,.216);
 box(head,blue,0,.614,1.081,11.215,12.492,.189,.089);
 const lcd=panel(head,0,.618,1.201,10.945,12.195,1260,1428);
 for(const k of [-1,1]){
  for(let j=0;j<7;j++)box(head,ice,k*3.055,j*.445,-.793,3,.179,.12,.053);
  bolt(head,k*5.38,-6.437,1.164);
 }
 label(head,-2.726,-6.168,1.129,4.53,.777,'QUANH LAB',null,ink,.786);
 const read=group(head,2.687,-6.183,1.171);
 box(read,sea,0,0,.068,4.382,1.061,.376,.163);
 label(read,0,0,.265,4.114,.903,tr('ĐỌC SỐ','READ'),null,'#053d36',.828);
 pointers.read=read;
 const tagFor={fill:fillTag,valve:valveTag};
 let prevScale,prevPanel,prevForce,prevArea,prevFill,prevOpen,prevPressure;
 function update(s,p,amount,open,next,active,flying){
   const gain=gaugeMax(Math.max(1,s.force*10/s.small*1.25));
   if(prevScale!==gain){
    face.update((g,w,h)=>dial(g,w,h,gain));
    prevScale=gain;
   }
   needle.rotation.z=-zero-turn*(p.pressureKPa/gain);
   const value=s.gauge&&s.filled?fmt(p.pressureKPa)+' kPa':'— kPa';
   if(prevPressure!==value){
     output.update((g,w,h)=>{
      g.fillStyle='#bff4e7';g.fillRect(0,0,w,h);
      text(g,value,w/2,h*.525,h*.713,'#006454',w*.959);
     });
     prevPressure=value;
   }
   valveSign.face.visible=s.hose&&!flying(hose);
   for(const core of pipes)core.visible=amount>.045;
   knob.rotation.z=(1-open)*pi/2;
   if(prevFill!==s.filled){
    fillCap.material=s.filled?sea:honey;
    fillTitle.update((g,w,h)=>{
     g.fillStyle=s.filled?'#b3f6e6':'#fff2ca';g.fillRect(0,0,w,h);
     text(g,s.filled?tr('ĐẦY DẦU','FILLED'):tr('NẠP DẦU','FILL'),w/2,h*.533,h*.803,ink,w*.924);
    });
    prevFill=s.filled;
   }
   if(prevOpen!==s.open){
    valveSign.update((g,w,h)=>{
     g.fillStyle=s.open?'#a9f9df':'#ffdecc';g.fillRect(0,0,w,h);
     text(g,s.open?tr('VAN MỞ','OPEN'):tr('VAN ĐÓNG','CLOSED'),w/2,h*.5,h*.83,ink,w*.96);
    });
    prevOpen=s.open;
   }
   for(const [k,o] of Object.entries(parts)){
    o.tag.visible=!s[k]&&!flying(o.o);
    if(o.sign)o.sign.visible=!o.tag.visible;
    o.dock.visible=!s[k]||flying(o.o);
   }
   for(const [k,o] of Object.entries(tagFor))o.visible=next===k&&!active;
   for(const [k,o] of Object.entries(sockets))o.visible=next===k&&!active;
   const areaKey=s.small+':'+s.large,forceKey=p.inputForceN+':'+p.outputForceN;
   for(const [i,ram] of rams.entries()){
    const {sleeve,seal,piston,liquid,lip,pointer,name,side,top,r}=ram;
    const area=i?p.largeAreaCm2:p.smallAreaCm2;
    const level=top+side*mm*(i?p.outputStrokeMm:p.inputStrokeMm);
    if(prevArea!==areaKey){
      const radius=T.MathUtils.clamp(.7325*Math.sqrt(area),.876,2.81);
      for(const o of [sleeve,seal,sockets[name]])o.scale.x=o.scale.z=radius/r;
      ram.area.update((g,w,h)=>{
        g.fillStyle=i?'#ffedd6':'#deefff';g.fillRect(0,0,w,h);
        text(g,(i?'S₂':'S₁')+' = '+fmt(area)+' cm²',w/2,h*.526,h*.736,colors[i],w*.934);
      });
    }
    if(prevForce!==forceKey){
     ram.force.update((g,w,h)=>{
       g.fillStyle=i?'#ffeedb':'#dff4ff';g.fillRect(0,0,w,h);
       text(g,(i?'↑ F₂  ':'↓ F₁  ')+fmt(i?p.outputForceN:p.inputForceN)+' N',w/2,h*.518,h*.746,colors[i],w*.971);
     });
    }
    const depth=Math.max(0,level-.314-3.411)*amount;
    liquid.visible=lip.visible=depth>.003;
    liquid.scale.y=Math.max(.001,depth);liquid.position.y=3.411+depth/2;
    lip.position.y=3.411+depth;
    pointer.visible=s[name]&&!flying(piston);pointer.position.y=level;
    if(pointer.visible)piston.position.y=level;
   }
   const key=[areaKey,s.force,p.inputStrokeMm.toFixed(2),s.gauge,s.filled,s.sampled].join('/');
   if(key!==prevPanel){
    lcd.update((g,w,h)=>display(g,w,h,p,en,s));prevPanel=key;
   }
   prevArea=areaKey;prevForce=forceKey;
 }
 function markSize(scale){
   for(const {tag} of Object.values(parts))tag.scale.setScalar(scale);
   valveTag.scale.setScalar(scale);fillTag.scale.setScalar(scale);
 }
 return {parts,pointers,read,fill,knob,lcd,update,markSize,high,low};
}
