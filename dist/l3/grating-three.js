import {opticsWorkshop} from './wave-optics-three.js?v=123';
import {slitHue} from './slit-optics-practice.js?v=103';
import {diffractionOrder,hasGratingSignal} from './grating-practice.js?v=105';

const rad=Math.PI/180;
const axisY=1.27;
const gripY=.51;
const radius=2.63;
const originX=-.95,originZ=-.08;
const lightOff=0x8ba8b4;

export function mountGrating3D(api) {
  const {THREE,getState,t,tag}=api;
  const a=opticsWorkshop(api,8.28,7.24);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold}=a;
  const point=(r,d,y=axisY)=>vec(originX+r*Math.cos(d*rad),y,originZ-r*Math.sin(d*rad));
  const sourceX=-3.10;
  a.rail(-3.63,originX+.12,originZ);
  const source=unit('monochromatic lamp');
  source.position.set(sourceX,0,originZ);
  const led=a.housing(source,gold,1.04);
  const sourceSetting=a.label(source,.90,.40,0,axisY+.284,.02);

  const holder=a.slot('grating cartridge socket',originX,originZ);
  const grating=unit('transmission grating',holder);
  a.opticalStand(grating);
  box(grating,dark,.102,1.07,1.10,0,axisY,0);
  const plateFinish=a.metal(0x699eac,{transparent:true,opacity:.84,depthWrite:false});
  box(grating,plateFinish,.128,.87,.92,0,axisY,0);
  const grooves=Array.from({length:29},()=>box(grating,silver,.134,.84,.012,0,axisY,0));
  const density=a.label(grating,.79,.37,0,axisY+.552,0);

  // Scale origin is the illuminated spot on the plate. The positive rail spans 0–90°.
  const track=new THREE.CatmullRomCurve3(Array.from({length:91},(_,degree)=>point(radius,degree,.364)));
  mesh(group,new THREE.TubeGeometry(track,72,.029,9,false),silver);
  for(let d=0;d<=90;d+=5) {
    const p=point(radius+.10,d,.379);
    const tick=box(group,silver,d%15===0?.19:.105,.016,.018,p.x,p.y,p.z);
    tick.rotation.y=d*rad;
    if(d%30===0) a.label(group,.39,.22,p.x+.15*Math.cos(d*rad),.306,p.z-.15*Math.sin(d*rad))(d+'°');
  }
  const detector=unit('rotating detector');
  box(detector,dark,.54,.12,.64,0,.415,0);
  cylinder(detector,silver,.075,.69,0,.82,0);
  box(detector,cyan,.46,.47,.54,0,axisY,0);
  box(detector,dark,.043,.31,.30,-.244,axisY,0);
  const diodeFinish=new THREE.MeshBasicMaterial({color:lightOff,toneMapped:false});
  cylinder(detector,diodeFinish,.104,.05,-.274,axisY,0).rotateZ(Math.PI/2);
  const display=a.label(detector,.64,.33,0,axisY+.252,0);
  const handle=unit('detector carriage grip',detector);
  box(handle,cyan,.53,.17,.50,0,gripY,0);
  const plane=new THREE.Plane(vec(0,1,0),-gripY);
  a.drag(handle,'grating-bearing',plane,p=>{
    const d=Math.atan2(originZ-p.z,p.x-originX)/rad;
    return Math.min(900,Math.max(0,Math.round(d*10)));
  },()=>getState().bearingTenth,'bearingTenth',bearingTenth=>paint({...getState(),bearingTenth,read:false}));
  for(const d of [0,16,30,44,60,90]) {
    const p=point(radius,d,gripY);
    a.anchor('diffraction-bearing-'+d,p.x,p.y,p.z);
  }
  const fit=a.button('diffraction-fit',['Lắp cách tử','Fit grating'],-2.64,3.01,()=>({type:'plate'}));
  const receiver=a.button('diffraction-detector',['Lắp đầu dò','Fit detector'],-.88,3.01,()=>({type:'detector'}));
  const power=a.button('diffraction-power',['Nguồn','Source'],.88,3.01,()=>({type:'light'}));
  a.button('diffraction-read',['Đọc góc','Read angle'],2.64,3.01,()=>({type:'read'}));

  const lineIn=a.ray(.025), undiffracted=a.ray(.018);
  const beams=Array.from({length:3},(_,i)=>({order:i+1,plus:a.ray(.023),minus:a.ray(.015)}));
  const origin=point(0,0);
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  tag?.(grating,()=>getState().lines+' '+t(['vạch/mm','lines/mm']),{priority:2,anchor:[-.32,1.08,.74]});
  tag?.(detector,()=>format.format(getState().bearingTenth/10)+'°',{priority:3,anchor:[0,1.74,0]});
  function paint(s) {
    grating.visible=s.plate;
    detector.visible=s.detector;
    fit(s.plate);
    receiver(s.detector);
    power(s.lit);
    density(s.lines+' / mm');
    sourceSetting(s.wavelengthNm+' nm');
    const lineCount=Math.round(9+(s.lines-100)*20/900);
    for(const [i,groove] of grooves.entries()) {
      groove.visible=i<lineCount;
      groove.position.z=i*.84/(lineCount-1)-.42;
    }
    const bearing=s.bearingTenth/10;
    detector.position.copy(point(radius,bearing,0));
    detector.rotation.y=bearing*rad;
    const light=new THREE.Color().setHSL(slitHue(s.wavelengthNm)/360,.94,.67,THREE.SRGBColorSpace);
    const hit=hasGratingSignal(s);
    led(s.lit?light:lightOff);
    diodeFinish.color.set(hit?light:lightOff);
    display(hit?format.format(bearing)+'°':'—');
    lineIn(vec(sourceX+.61,axisY,originZ),s.plate?origin:point(radius+.64,0),s.lit?.93:0,light);
    const active=s.plate&&s.lit;
    undiffracted(origin,point(radius+.68,0),active?.52:0,light);
    for(const {order,plus,minus} of beams) {
      const {angle}=diffractionOrder(s,order);
      const present=active&&angle!==null, chosen=order===s.order;
      plus(origin,point(hit&&chosen?radius-.28:radius+.18,angle??0),present?(chosen?.98:.31):0,light);
      minus(origin,point(radius+.18,-(angle??0)),present?.22:0,light);
    }
  }
  return {view:{target:[0,.63,-.16],position:[-1.45,6.6,8.5]},paint};
}
