import {laboratory} from './precision-bench.js?v=195';
import {jet} from './jet-lab-practice.js?v=196';

export function mountBench3D(api){return laboratory(api,jetBench);}

function jetBench({T,k,root,part,button,screen,views,folded,str,fmt}){
  const {group,box,cyl,ring,label,chassis,hit,brass,chrome,blueSteel,glass,signal,cream,enamel,jade,ink,red}=k;
  const deck=chassis(root,0,0,folded?10.2:13.2,5.8,str('BÀN THÍ NGHIỆM TORRICELLI','TORRICELLI JET BENCH'),jade);
  const tank=group(root), tankHome=[-4.45,.54,-.1], tankDock=[-2.95,.56,.1];
  chassis(tank,0,0,2.9,2.05,str('BÌNH CỘT ÁP','HEAD TANK'),blueSteel);
  box(tank,glass,0,1.95,0,2.2,3.05,1.25,.04);
  const fluid=k.paint(0x48cdea,.02,.12,{transparent:true,opacity:.64,depthWrite:false});
  const level=cyl(tank,fluid,0,1.42,0,1.03,2.3); level.renderOrder=2;
  for(let i=0;i<=6;i++){const y=.70+i*.4;box(tank,signal,-1.15,y,.64,.28,.018,.03,.01);label(tank,-.88,y,.65,.45,.12,String(i*10)+' cm',null,ink,.43);}
  ring(tank,chrome,0,3.1,0,1.1,.05);
  tank.position.set(...tankHome); views.tank=tank;
  const nozzle=group(root), nozzleHome=[-1.45,.57,-.1], nozzleDock=[-.96,1.04,.1];
  chassis(nozzle,0,0,2.1,1.45,str('VÒI LỖ NHỎ','SMALL ORIFICE'),brass); cyl(nozzle,chrome,.18,1.0,.72,.16,.95,'x'); ring(nozzle,red,.64,1.0,.72,.22,.05,true); label(nozzle,0,1.68,.75,1.5,.22,'S / VAN',null,ink,.72);
  part('tap',nozzle,nozzleHome,nozzleDock,{target:hit(nozzle,0,1,0,2.4,2.2,1.6),mark:group(root,-.96,.83,.1),lift:.85,delay:500}); views.tap=nozzle;
  const cup=group(root), cupHome=[4.1,.55,-.1], cupDock=[2.45,.62,.1];
  chassis(cup,0,0,2.25,1.55,str('CỐC HỨNG 500 mL','500 mL COLLECTOR'),jade);
  cyl(cup,glass,0,1.3,0,.68,1.55); ring(cup,chrome,0,2.07,0,.72,.05); cyl(cup,k.paint(0x45ccea,.02,.12,{transparent:true,opacity:.45}),0,.92,0,.57,.08);
  label(cup,0,1.45,.72,1.42,.20,'mL  /  t',null,ink,.72);
  part('cup',cup,cupHome,cupDock,{target:hit(cup,0,1.25,0,2.5,2.6,1.8),mark:group(root,2.45,.82,.1),lift:1.0,delay:560}); views.cup=cup;
  const ruler=group(root); box(ruler,cream,0,.58,0,6.2,.09,.34,.02); for(let i=0;i<=12;i++){box(ruler,signal,-3.1+i*.516,.66,0,.018,.28,.03,.01); if(i%2===0)label(ruler,-3.1+i*.516,.83,.02,.26,.12,String(i*5),null,ink,.42);} part('ruler',ruler,[-3.45,.54,-.1],[0,.60,.1],{target:hit(ruler,0,.65,0,6.5,.45,.5),mark:group(root,0,.82,.1),lift:.7,delay:500}); views.ruler=ruler;
  const pts=new Float32Array(25*3), geometry=new T.BufferGeometry(); geometry.setAttribute('position',new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage)); const jetLine=new T.Line(geometry,new T.LineBasicMaterial({color:0x22bfe8,transparent:true,opacity:.86})); root.add(jetLine);
  const {display,plot}=screen({x:3.75,y:4.25,z:-2.05,w:4.7,h:2.75,caption:str('TẦM XA VÀ LƯU LƯỢNG','RANGE AND FLOW')}); views.monitor=display.face;
  function paint(s){
    const o=jet(s),ready=s.tap&&s.ruler&&s.cup; tank.position.set(...(s.tap?tankDock:tankHome));
    level.visible=!!s.water; level.scale.y=s.water?Math.max(.08,Math.min(1,s.hCm/60)):.08; level.position.y=.72+level.scale.y*1.15; jetLine.visible=!!s.open;
    cup.position.x=2.45+(s.cupXcm/100-o.rangeM)*7.5; const x0=-.32,y0=2.04,z0=.82,drop=1.32; for(let i=0;i<25;i++){const u=i/24,x=x0+o.rangeM*7.5*u,y=y0-drop*u*u,z=z0;pts[i*3]=x;pts[i*3+1]=y;pts[i*3+2]=z;} geometry.attributes.position.needsUpdate=true;
    plot({title:str('ĐỊNH LUẬT TORRICELLI','TORRICELLI LAW'),status:s.read?str('ĐÃ GHI','RECORDED'):ready?str('SẴN SÀNG','READY'):str('LẮP DỤNG CỤ','FIT EQUIPMENT'),xLabel:'Cột áp h (m)',yLabel:'Vận tốc v (m/s)',domain:[0,.6],range:[0,4],curve:x=>Math.sqrt(2*9.81*Math.max(0,x)),marker:s.read?[o.hM,o.velocityMPS]:null,bottom:s.read?[[str('v','v'),fmt(o.velocityMPS,3)+' m/s'],[str('Q','Q'),fmt(o.flowMlS,2)+' mL/s'],[str('V','V'),fmt(s.volumeMl,1)+' mL']]:[[str('h','h'),fmt(s.hCm,0)+' cm'],[str('S','S'),fmt(s.areaMm2,0)+' mm²']],revision:[s.water,s.open,s.hCm,s.areaMm2,s.cupXcm,s.read,s.volumeMl]});
  }
  return {support:deck,views,paint,tick(){return false;},fitBounds:new T.Box3(new T.Vector3(-7,.05,-3),new T.Vector3(7.5,6.5,4)),view:{target:[0,2.1,.2],position:[9,8.4,15],padding:.94}};
}
