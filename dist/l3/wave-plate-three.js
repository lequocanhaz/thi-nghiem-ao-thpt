import {opticsWorkshop} from './wave-optics-three.js?v=123';
import {channels,drawPolarizationLocus,polarizationChannels} from './wave-plate-practice.js?v=105';

const radians=Math.PI/180;
const axisY=1.27;
const white=0xffda8f, filtered=0xfeab57;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

export function mountWavePlate3D(api) {
  const {THREE,getState,dispatch,t,tag}=api;
  const a=opticsWorkshop(api,8.4,5.28);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold,ink}=a;
  const sourceX=-3.16,plateX=-1.34,insertX=.14,meterX=1.55;
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  a.rail(-3.76,2.55,-.22);
  const axisZ=-.22;
  function optic(name,x) {
    const base=unit(name);
    base.position.set(x,0,axisZ);
    return base;
  }
  const source=optic('polarized lamp',sourceX);
  const lampLED=a.housing(source,gold,.96);
  a.label(source,1,.35,0,1.61,0)(t(['Nguồn H','H source']));
  const polarizationMark=mesh(source,new THREE.BoxGeometry(.09,.37,.026),gold,.56,axisY,0);
  api.register(source,{id:'wave-source',up:(_,{moved})=>{if(!moved)dispatch({type:'power'});}});

  a.slot('retarder socket',plateX,axisZ);
  const plate=optic('retarder',plateX);
  a.opticalStand(plate);
  const glass=a.metal(0x29bdb6,{transparent:true,opacity:.58,depthWrite:false});
  const rim=mesh(plate,new THREE.TorusGeometry(.49,.063,10,44),dark,0,axisY,0).rotateY(Math.PI/2);
  cylinder(plate,glass,.443,.067,0,axisY,0).rotateZ(Math.PI/2);
  const turn=unit('retarder degree wheel',plate);
  turn.position.y=axisY;
  box(turn,silver,.09,.79,.036,.062,0,0);
  const turnGrip=unit('retarder grip',turn);
  turnGrip.position.set(.11,.62,0);
  box(turnGrip,gold,.30,.28,.29,0,0,0);
  box(plate,dark,.17,.26,.16,0,axisY+.58,-.20);
  const rightFaceX=plateX+.11;
  const radialPlane=new THREE.Plane(vec(1,0,0),-rightFaceX);
  let lastAngle=null,lastPhase=null;
  function angleFrom(point) {
    return clamp(Math.round(Math.atan2(point.z-axisZ,point.y-axisY)/radians),0,90);
  }
  api.register(turnGrip,{id:'wave-retarder-angle',plane:radialPlane,
    move(point){lastAngle=angleFrom(point);paint(getState());},
    cancel(){lastAngle=null;paint(getState());},
    up(point,{moved}) {
      lastAngle=null;
      if(moved)dispatch({type:'angleDeg',value:angleFrom(point)});
      paint(getState());
    }
  });
  for(const angle of [0,45,90]) a.anchor('wave-angle-'+angle,rightFaceX,
    axisY+.62*Math.cos(angle*radians),axisZ+.62*Math.sin(angle*radians));
  const rotationLabel=a.label(plate,.65,.30,0,axisY+.86,-.05);

  a.slot('quarter-wave insert socket',insertX,axisZ);
  const insert=optic('quarter-wave insert',insertX);
  a.opticalStand(insert);
  const insertTint=a.metal(0xbe9ae6,{transparent:true,opacity:.65,depthWrite:false});
  mesh(insert,new THREE.TorusGeometry(.42,.052,9,40),silver,0,axisY,0).rotateY(Math.PI/2);
  cylinder(insert,insertTint,.38,.072,0,axisY,0).rotateZ(Math.PI/2);
  a.label(insert,.54,.28,0,axisY+.505,0)('λ/4');

  a.slot('polarimeter socket',meterX,axisZ);
  const meter=optic('polarimeter',meterX);
  const meterLED=a.housing(meter,cyan,1.03);
  const analyser=unit('analyser orientation marker',meter);
  analyser.position.y=axisY;
  box(analyser,silver,.034,.26,.026,-.57,0,0);
  const digital=a.label(meter,1.27,.48,0,1.655,0);
  const graph=unit('polarization display');
  graph.position.set(3.22,0,-.15);
  box(graph,dark,1.21,.20,.46,0,.38,0);
  box(graph,dark,1.36,1.23,.16,0,1.14,0);
  const display=a.graphic(graph,1.23,1.08,[0,1.15,.084],[0,0,0]);
  const plotLabel=a.label(graph,1.26,.31,0,1.765,.01);
  plotLabel(t(['Quỹ đạo điện trường','Field locus']));

  const phaseLeft=-3.36,phaseRight=-1.34,phaseZ=1.34,phaseY=.45;
  box(group,dark,2.27,.16,.37,(phaseLeft+phaseRight)/2,.33,phaseZ);
  box(group,silver,phaseRight-phaseLeft,.028,.055,(phaseLeft+phaseRight)/2,.425,phaseZ);
  for(let d=0;d<=360;d+=90) {
    const x=phaseLeft+(phaseRight-phaseLeft)*d/360;
    box(group,silver,.025,.017,.17,x,.423,phaseZ+.10);
    a.anchor('wave-phase-'+d,x,phaseY,phaseZ);
  }
  const phaseGrip=unit('variable retardance slider');
  box(phaseGrip,gold,.23,.19,.27,0,0,0);
  const phaseDisplay=a.label(group,.94,.35,-2.35,.32,1.77);
  const slidePlane=new THREE.Plane(vec(0,1,0),-phaseY);
  const phaseFrom=point=>clamp(Math.round((point.x-phaseLeft)/(phaseRight-phaseLeft)*72)*5,0,360);
  api.register(phaseGrip,{id:'wave-phase',plane:slidePlane,
    move(point){lastPhase=phaseFrom(point);paint(getState());},
    cancel(){lastPhase=null;paint(getState());},
    up(point,{moved}) {
      lastPhase=null;
      if(moved)dispatch({type:'phaseDeg',value:phaseFrom(point)});
      paint(getState());
    }
  });

  const fitPlate=a.button('wave-fit-plate',['Bản trễ','Retarder'],-3.39,2.21,()=>({type:'plate'}));
  const fitMeter=a.button('wave-fit-meter',['Bộ phân tích','Analyser'],-2.03,2.21,()=>({type:'meter'}));
  const fitInsert=a.button('wave-fit-quarter',['Bản λ/4','λ/4 insert'],-.67,2.21,()=>({type:'quarter'}));
  const zero=a.button('wave-zero',['Mốc tối','Dark zero'],.73,2.21,()=>({type:'zero'}));
  const read=a.button('wave-read',['Đọc kênh','Read channel'],2.30,2.21,()=>({type:'sample'}));
  const channelFaces=channels.map((label,i)=>{
    const key=unit('channel '+label);
    key.position.set(-.52+i*.67,.35,1.19);
    box(key,dark,.61,.14,.53,0,0,0);
    const face=a.metal(0x418394);
    box(key,face,.56,.10,.46,0,.117,0);
    a.label(key,.52,.33,0,.169,0)(label);
    api.register(key,{id:'wave-channel-'+i,up:(_,{moved})=>{if(!moved)dispatch({type:'channel',value:i});}});
    return (selected,sampled)=>face.color.setHex(selected?0xd29b55:sampled?0x2c9e88:0x418394);
  });
  const rayIn=a.ray(.022),rayOut=a.ray(.029),rayDetected=a.ray(.023);
  const opticPoint=x=>vec(x,axisY,axisZ);
  tag?.(source,()=>t(['Nguồn','Source'])+' · '+(getState().lit?t(['Bật','On']):t(['Tắt','Off'])),
    {priority:1,anchor:[0,1.73,0]});
  tag?.(plate,()=>t(['Trục nhanh','Fast axis'])+' · '+(lastAngle??getState().angleDeg)+'°',
    {priority:2,anchor:[-.15,1.88,.15]});
  tag?.(phaseGrip,()=>t(['Trễ pha','Retardance'])+' · '+(lastPhase??getState().phaseDeg)+'°',
    {priority:2,anchor:[0,.24,0]});
  const channelIndex=s=>channels[s.channel];
  const channelReading=s=>{
    if(!s.lit||!(s.samples&(1<<s.channel)))return '—';
    return format.format(polarizationChannels(s)[s.channel])+' I₀';
  };
  tag?.(meter,()=>channelIndex(getState())+' · '+channelReading(getState()),
    {priority:3,anchor:[0,1.95,.12]});
  let previousPlot;
  function paint(s) {
    const angleDeg=lastAngle??s.angleDeg,phaseDeg=lastPhase??s.phaseDeg;
    plate.visible=s.plate;
    meter.visible=s.meter;
    phaseGrip.visible=s.plate;
    insert.visible=s.quarter;
    fitPlate(s.plate);
    fitMeter(s.meter);
    fitInsert(s.quarter);
    zero(s.zero);
    read(Boolean(s.samples&(1<<s.channel)));
    for(const [i,face] of channelFaces.entries())face(s.meter&&s.channel===i,Boolean(s.samples&(1<<i)));
    turn.rotation.x=angleDeg*radians;
    rim.rotation.x=angleDeg*radians;
    rotationLabel(angleDeg+'°');
    phaseGrip.position.set(phaseLeft+(phaseRight-phaseLeft)*phaseDeg/360,phaseY,phaseZ);
    phaseDisplay(phaseDeg+'°');
    analyser.rotation.x=(angleDeg+[0,90,45,-45,45,-45][s.channel])*radians;
    digital(channelIndex(s)+'  '+channelReading(s));
    lampLED(s.lit?0xe29343:0x8ba8b4);
    meterLED(s.lit&&s.zero?0x5bdca6:0x8ba8b4);
    polarizationMark.visible=s.lit;
    const end=s.meter?meterX-.59:meterX+.56;
    rayIn(opticPoint(sourceX+.57),opticPoint(s.plate?plateX:end),s.lit?.95:0,white);
    const output=s.plate&&s.lit;
    rayOut(opticPoint(plateX+.08),opticPoint(s.quarter?insertX-.04:end),output?.78:0,filtered);
    rayDetected(opticPoint(insertX+.066),opticPoint(end),output&&s.quarter?.72:0,filtered);
    const key=[s.lit,s.plate,angleDeg,phaseDeg].join(' ');
    if(key!==previousPlot){
      previousPlot=key;
      drawPolarizationLocus(display.ctx,display.canvas.width,display.canvas.height,{...s,angleDeg,phaseDeg});
      display.refresh();
    }
  }
  return {view:{target:[0,.68,.15],position:[4.55,6.65,9.4]},paint};
}
