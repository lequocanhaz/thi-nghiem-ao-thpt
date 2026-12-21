import {laboratory} from './precision-bench.js?v=195';
import {drawText} from './precision-display.js?v=195';

export function mountBench3D(api){ return laboratory(api, advancedBench); }
function advancedBench({T,k,root,part,post:registerPost,lead,button,adjust,views,screen,str,fmt,clamp,send,folded,apparatus}){
  const {group,box,cyl,ring,label,top,panel,chassis,hit,screw,knurl,wire,post,
    chrome,satin,brass,cream,enamel,edge,jade,signal,blueSteel,rubber,red,ink,dataLabel}=k;
  const id=apiId(apparatus);
  const W=folded?10.7:14.1, z=folded?.25:-.1;
  const bench=chassis(root,0,z,W,4.0,str('BÀN THÍ NGHIỆM ĐO LƯỜNG','MEASUREMENT WORKBENCH'),jade);
  const tray=chassis(root,0,3.22,W-0.25,2.65,str('KHAY LẮP RÁP  •  DỤNG CỤ QUANG / CHẤT LƯU / ĐIỆN TỪ','ASSEMBLY TRAY  •  OPTICS / FLUIDS / MAGNETISM'),enamel);
  const slots=[-4.45,-1.48,1.48,4.45].map(x=>x*(folded?.86:1));
  const all=[];
  function slot(x,w,n){mountPad(x,w); top(tray,x,.49,.93,w,.24,n,null,ink,.78);}
  function mountPad(x,w){k.box(tray,edge,x,.52,0,w,1.24,1.72,.052);k.box(tray,cream,x,.57,0,w-.16,1.08,1.56,.034);}
  function makeLamp(){const g=group(root), base=chassis(g,0,0,2.08,1.32,str('NGUỒN SÁNG','LIGHT SOURCE'),jade);cyl(g,brass,0,1.34,0,.34,.28);cyl(g,cream,0,1.73,0,.23,.62);const bulb=k.mesh(g,new T.SphereGeometry(.34,32,20),k.flat(0xfff4a8),0,2.12,0);bulb.material.emissive?.set(0xffb32b);label(g,0,2.58,.02,1.56,.24,'MONO  /  λ',null,ink,.78);return g;}
  function makeCell(){const g=group(root);chassis(g,0,0,2.2,1.42,str('TẾ BÀO QUANG ĐIỆN','PHOTO CELL'),blueSteel);box(g,cream,0,1.18,.72,1.48,.86,.69,.03);ring(g,brass,0,1.48,.73,.45,.055,true);for(const x of [-.63,.63]){post(g,x,1.11,.75,x<0?red:rubber,x<0?'+':'−');}label(g,0,1.86,.77,1.7,.23,'CATHODE  /  ANODE',null,ink,.65);return g;}
  function makeMeter(title='ĐỒNG HỒ ĐO'){const g=group(root);chassis(g,0,0,2.45,1.56,title,jade);box(g,edge,0,1.24,.78,1.86,.77,.06,.04);const readout=dataLabel(g,0,1.25,.84,1.58,.28,'#082a45','#a4ffe1');readout('0.000');g.userData.readout=readout;knurl(g,.72,.67,.86,.2,brass);return g;}
  function makeLed(){const g=group(root);chassis(g,0,0,2.35,1.46,str('BẢNG LED CHUẨN','CALIBRATED LED BOARD'),jade);for(let i=0;i<5;i++){const x=-.78+i*.39;const c=[0xff3b30,0xff8c24,0xffea35,0x59d76b,0x4ca8ff][i];cyl(g,k.flat(c),x,1.18,.75,.12,.12,'z');ring(g,cream,x,1.18,.75,.17,.025,true);}label(g,0,1.77,.78,1.92,.24,'λ  430  470  525  590  630  680 nm',null,ink,.55);return g;}
  function makeSupply(){const g=group(root);chassis(g,0,0,2.46,1.54,str('NGUỒN DC','DC SUPPLY'),blueSteel);box(g,edge,0,1.25,.78,1.88,.73,.06,.04);label(g,0,1.26,.84,1.62,.27,'U = 0.00 V', '#082a45','#a4ffe1',.78);for(const x of [-.68,.68])post(g,x,.73,.85,x<0?red:rubber,x<0?'+':'−');return g;}
  function makeTank(){const g=group(root);chassis(g,0,0,2.55,1.62,str('BÌNH CỘT ÁP','HEAD TANK'),blueSteel);const glass=k.flat(0x8ee4ff,{transparent:true,opacity:.34,depthWrite:false});cyl(g,glass,0,1.78,.74,1.05,1.95);cyl(g,k.flat(0x27b9e8,{transparent:true,opacity:.62}),0,1.02,.74,.88,1.16);for(let i=0;i<5;i++)label(g,0,1.17+i*.35,1.3,1.5,.12,String(i/2)+' m',null,ink,.52);cyl(g,brass,0,.61,.77,.16,.35,'x');label(g,0,2.89,.76,1.6,.22,'h / m',null,ink,.73);return g;}
  function makeNozzle(){const g=group(root);chassis(g,0,0,2.12,1.36,str('VÒI LỖ NHỎ','ORIFICE NOZZLE'),brass);cyl(g,brass,0,1.12,.78,.15,.82,'x');ring(g,signal,0,1.12,.78,.18,.035,true);label(g,0,1.74,.82,1.54,.22,'S  /  VAN',null,ink,.7);return g;}
  function makeCollector(){const g=group(root);chassis(g,0,0,2.32,1.48,str('ỐNG HỨNG + CÂN','COLLECTOR'),jade);cyl(g,cream,0,1.2,.77,.62,.22);cyl(g,k.flat(0x39b9e8,{transparent:true,opacity:.52}),0,1.34,.77,.52,.08);label(g,0,1.7,.8,1.65,.22,'mL  /  1 s',null,ink,.75);return g;}
  function makeProbe(){const g=group(root);chassis(g,0,0,2.1,1.38,str('ĐẦU DÒ','PROBE'),jade);cyl(g,chrome,0,1.38,.75,.10,1.34);cyl(g,signal,0,2.08,.75,.16,.26);label(g,0,2.45,.78,1.45,.22,'SENSOR',null,ink,.72);return g;}
  function makeWire(){const g=group(root);chassis(g,0,0,2.12,1.4,str('DÂY THẲNG','STRAIGHT WIRE'),blueSteel);cyl(g,red,0,1.28,.76,.10,1.62,'y');for(let i=-2;i<=2;i++)ring(g,brass,0,1.25,.76+i*.25,.14,.025,true);label(g,0,2.18,.78,1.54,.22,'I  /  A',null,ink,.75);return g;}
  const configFactories={
    photoelectric:()=>[['lamp',makeLamp(),slots[0],str('Đèn','Lamp')],['cell',makeCell(),slots[1],str('Tế bào','Cell')],['meter',makeMeter('VÔN KẾ HÃM'),slots[2],str('Vôn kế','Meter')]],
    planck_led:()=>[['led',makeLed(),slots[0],str('Bảng LED','LED board')],['supply',makeSupply(),slots[1],str('Nguồn','Supply')],['meter',makeMeter('VÔN KẾ CHÍNH XÁC'),slots[2],str('Vôn kế','Meter')]],
    torricelli:()=>[['tank',makeTank(),slots[0],str('Bình','Tank')],['nozzle',makeNozzle(),slots[1],str('Vòi','Nozzle')],['collector',makeCollector(),slots[2],str('Ống hứng','Collector')]],
    pressure:()=>[['tank',makeTank(),slots[0],str('Bể','Tank')],['probe',makeProbe(),slots[1],str('Đầu dò','Probe')],['gauge',makeMeter('ÁP KẾ SỐ'),slots[2],str('Áp kế','Gauge')]],
    wire_field:()=>[['supply',makeSupply(),slots[0],str('Nguồn','Supply')],['wire',makeWire(),slots[1],str('Dây','Wire')],['probe',makeProbe(),slots[2],str('Đầu dò Hall','Hall probe')],['meter',makeMeter('TỪ KẾ SỐ'),slots[3],str('Từ kế','Meter')]]
  };
  const list=(configFactories[id]??configFactories.pressure)();
  list.forEach(([key,obj,x,name],i)=>{slot(x,2.36,name);views[key]=obj;const dock=[x,.61,3.22],home=[x,.54,3.22];part(key,obj,home,dock,{mark:group(tray,x,.76,0),mount:hit(tray,x,.58,0,2.28,.9,1.62),target:hit(obj,0,1.2,.7,2.8,2.8,2.2),lift:1.35,delay:520,minY:.55});});
  const panelX=folded?2.9:4.75; const {display}=screen({x:panelX,y:4.75,z:-2.05,w:folded?4.4:4.9,h:2.25,yaw:-.04,tilt:-.1,caption:'QUANH LAB  /  LIVE READOUT'});
  const title=label(root,panelX,2.55,-1.25,2.8,.28,'THIẾT LẬP ĐO  •  3D',null,'#e9fbff',.78); title.rotation.x=-Math.PI/2;
  if(id==='wire_field'){const A=k.post(bench,-2.2,.69,1.67,red,'A'),B=k.post(bench,-1.4,.69,1.67,rubber,'B');registerPost('A',A);registerPost('B',B);lead('red',A,[-4.2,.68,z],{mat:red});lead('black',B,[-3.65,.68,z],{mat:rubber});}
  if(id==='photoelectric'||id==='planck_led'){
    const P=k.post(bench,-2.2,.69,1.67,red,'+'),N=k.post(bench,-1.4,.69,1.67,rubber,'−');
    registerPost('P',P);registerPost('N',N);
    lead('red',P,[-4.2,.68,z],{mat:red});lead('black',N,[-3.65,.68,z],{mat:rubber});
  }
  const viewParts=list.map(x=>[x[0],x[3],x[3]]);views.bench=bench;
  let lastReadout='';
  function paint(s,rows,busy){
    const values=id==='photoelectric'
      ? [['λ',fmt(s.wavelengthNm,0)+' nm'],['A',fmt(s.workFunction,2)+' eV'],['Kmax',fmt(1239.841984/s.wavelengthNm-s.workFunction,3)+' eV']]
      : id==='planck_led'
        ? [['λ',fmt(s.wavelengthNm,0)+' nm'],['U',fmt(s.voltageV,2)+' V'],['h',fmt(1.602176634e-19*s.voltageV*s.wavelengthNm*1e-9/299792458*1e34,4)+' ×10⁻³⁴ J·s']]
        : [['I',fmt(s.currentA,2)+' A'],['r',fmt(s.distanceCm,1)+' cm'],['B',fmt(20*s.currentA/s.distanceCm*Math.cos(s.orientationDeg*Math.PI/180),2)+' µT']];
    const meter=list.find(([key])=>key==='meter')?.[1];const meterValue=id==='photoelectric'?s.stoppingV:id==='planck_led'?s.voltageV:20*s.currentA/s.distanceCm*Math.cos(s.orientationDeg*Math.PI/180);meter?.userData?.readout?.(s.read?fmt(meterValue,id==='wire_field'?2:2):'—');const key=JSON.stringify([values,s.phase,s.read,busy]);if(key===lastReadout)return;lastReadout=key;
    display?.update?.((g,W,H)=>{g.fillStyle='#f7fbff';g.fillRect(0,0,W,H);g.fillStyle='#123b66';g.fillRect(0,0,W,122);drawText(g,str('BẢNG ĐỌC TRỰC TIẾP','LIVE READOUT'),42,61,58,'#fff','left',W-84,740);values.forEach(([name,value],i)=>{const y=220+i*130;drawText(g,name,58,y,62,'#123b66','left',180,740);drawText(g,value,W-58,y,70,i===values.length-1?'#d04b1b':'#00796e','right',W-230,720);if(i<values.length-1){g.fillStyle='#d4e3f0';g.fillRect(48,y+62,W-96,3);}});drawText(g,str(busy?'ĐANG LẮP / ĐO':s.read?'ĐÃ GHI SỐ ĐO':'SẴN SÀNG'),W/2,H-64,42,busy?'#b45116':'#176a76','center',W-96,720);});
  }
  return {support:bench,fitBounds:new T.Box3(new T.Vector3(-7.8,.1,-3.2),new T.Vector3(7.8,6.6,4.4)),view:{target:[0,2.1,.4],position:[0,9.9,18.2],padding:.93},focusDirection:()=>new T.Vector3(.2,.15,1),paint};
}
function apiId(a){return a?.apparatus?.id||a?.spec?.id||a?.model?.id||'pressure';}
