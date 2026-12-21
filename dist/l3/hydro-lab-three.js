import {laboratory} from './precision-bench.js?v=195';
import {pressure} from './hydro-lab-practice.js?v=196';

export function mountBench3D(api){return laboratory(api,hydroBench);}

function hydroBench({T,k,root,part,button,screen,views,folded,str,fmt}){
  const {group,box,cyl,ring,label,chassis,hit,brass,chrome,blueSteel,glass,signal,cream,enamel,jade,ink,red,dataLabel}=k;
  const deck=chassis(root,0,0,folded?10.2:13.2,5.8,str('BÀN ĐO ÁP SUẤT THỦY TĨNH','HYDROSTATIC PRESSURE BENCH'),jade);
  const tank=group(root), tankHome=[-4.45,.54,-.1], tankDock=[-2.85,.56,.1];
  chassis(tank,0,0,3.25,2.15,str('BỂ CHẤT LỎNG','LIQUID TANK'),blueSteel);
  box(tank,glass,0,1.95,0,2.55,3.05,1.34,.04);
  const liquid=k.paint(0x46cfea,.02,.12,{transparent:true,opacity:.64,depthWrite:false});
  const water=cyl(tank,liquid,0,1.42,0,1.18,2.30); water.renderOrder=2;
  ring(tank,chrome,0,3.10,0,1.24,.05);
  for(let i=0;i<=6;i++){const y=.70+i*.40;box(tank,signal,-1.34,y,.69,.25,.018,.03,.01);label(tank,-1.02,y,.70,.55,.12,String(i*10)+' cm',null,ink,.45);}
  part('tank',tank,tankHome,tankDock,{target:hit(tank,0,1.6,0,3.5,3.5,2.3),mark:group(root,-2.85,.82,.1),lift:1.05,delay:560}); views.tank=tank;
  const rail=group(root); box(rail,blueSteel,.35,2.22,.75,.20,3.3,.20,.04);
  for(let i=0;i<7;i++)box(rail,chrome,.35,.72+i*.5,.75,.36,.026,.25,.01);
  const probe=group(root), probeHome=[-1.55,.58,-.1];
  cyl(probe,chrome,0,.5,0,.12,1.7); ring(probe,signal,0,1.30,0,.22,.05); cyl(probe,red,0,1.46,0,.18,.25);
  label(probe,0,1.72,.08,1.15,.21,str('ĐẦU DÒ','PROBE'),null,ink,.7);
  part('probe',probe,probeHome,s=>[-2.85,2.45-(Math.max(0,Math.min(60,s.depthCm))*.025),.1],{target:hit(probe,0,.8,0,.62,2.3,.62),mark:group(root,.35,.80,.75),lift:.85,delay:500,minY:.55}); views.probe=probe;
  const gauge=group(root), gaugeHome=[-1.0,-.05,-.1], gaugeDock=[2.62,.62,.15];
  chassis(gauge,0,0,2.35,1.45,str('ÁP KẾ SỐ','DIGITAL GAUGE'),enamel);
  box(gauge,cream,0,1.02,.73,1.75,.68,.06,.03); label(gauge,0,1.05,.77,1.45,.28,'000.0 kPa','#082a45','#0b725e',.9); const gaugeRead=dataLabel(gauge,0,1.05,.78,1.45,.28,'#082a45','#b7ffe5');
  part('gauge',gauge,gaugeHome,gaugeDock,{target:hit(gauge,0,1.0,.7,2.5,2.0,1.5),mark:group(root,2.62,.82,.15),lift:1.0,delay:560}); views.gauge=gauge;
  // Oversized, separated touch targets keep the two quick actions from
  // competing with the installed tank/probe geometry on a small viewport.
  const zeroButton=hit(root,.35,.73,.75,1.65,.78,1.45); button(zeroButton,'zero',()=>({type:'zero'}),probe);
  const fillButton=hit(root,-2.85,3.72,.1,1.20,.38,1.20); button(fillButton,'fill',()=>({type:'fill'}),tank);
  const {display,plot}=screen({x:3.85,y:4.25,z:-2.05,w:4.7,h:2.75,caption:str('ĐỒ THỊ p = p₀ + ρgh','PLOT p = p₀ + ρgh')}); views.monitor=display.face;
  function paint(s){
    const p=pressure(s),mounted=s.tank&&s.probe;
    water.visible=!!s.filled; water.scale.y=s.filled?1:.05; water.position.y=.72; gaugeRead(fmt(p.absoluteKPa,1)+' kPa');
    probe.visible=true; gauge.visible=true;
    plot({title:str('ÁP SUẤT THEO ĐỘ SÂU','PRESSURE VS DEPTH'),status:s.read?str('ĐÃ GHI','RECORDED'):mounted?str('SẴN SÀNG','READY'):str('LẮP THIẾT BỊ','FIT EQUIPMENT'),xLabel:str('Độ sâu h (cm)','Depth h (cm)'),yLabel:'p dư (kPa)',domain:[0,60],range:[0,6.5],curve:x=>p.densityKgM3*9.81*(x/100)/1000,marker:s.read?[s.depthCm,p.gaugeKPa]:null,bottom:s.read?[[str('h','h'),fmt(s.depthCm,0)+' cm'],[str('p dư','Gauge'),fmt(p.gaugeKPa,3)+' kPa'],[str('p tuyệt đối','Absolute'),fmt(p.absoluteKPa,3)+' kPa']]:[[str('Mặt thoáng','Surface'),fmt(p.surfaceKPa,1)+' kPa'],[str('ρ','Density'),fmt(p.densityKgM3,0)+' kg/m³']],revision:[s.filled,s.depthCm,s.read,s.liquid]});
  }
  return {support:deck,views,paint,tick(){return false;},fitBounds:new T.Box3(new T.Vector3(-7,.05,-3),new T.Vector3(7.5,6.5,4)),view:{target:[0,2.1,.2],position:[9,8.4,15],padding:.94}};
}
