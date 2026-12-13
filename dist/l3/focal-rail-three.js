import {lensPowers,spotGapMm} from './focal-rail-practice.js?v=107';
import {opticsWorkshop} from './wave-optics-three.js?v=123';

const axisY=1.27,axisZ=-.24,sourceX=-3.48,lensX=-1.62;
const scale=.026;
const gripY=.50,gripZ=.54;
const low=50,high=2000;
const amber=0xffb954,blue=0x93eaff;
const at=centimetres=>lensX+centimetres*scale;

function mountFocalRail(api,id){
  const {getState,dispatch,t,tag}=api;
  const contact=id==='lenses_contact';
  const a=opticsWorkshop(api,8.78,4.06);
  const {THREE,group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold}=a;
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  function benchPart(name,x){
    const part=unit(name);
    part.position.set(x,0,axisZ);
    return part;
  }
  a.rail(-4.00,3.70,axisZ);
  for(let distance=0;distance<=200;distance+=5){
    const x=at(distance);
    const station=distance===10||distance===30;
    box(group,station?gold:silver,.010,.014,distance%25===0||station?.23:.13,x,.303,axisZ+.51);
    if(station||distance%50===0)a.label(group,.45,.23,x,.306,axisZ+(station?.76:.93))(String(distance));
  }
  for(const cm of [5,10,20,25,30,50,60,75,100,150,200])a.anchor('focal-marker-'+cm,at(cm),gripY,gripZ);

  const source=benchPart('parallel beam source',sourceX);
  const sourceLED=a.housing(source,gold,.94);
  for(const sign of [-1,1])cylinder(source,silver,.061,.052,.54,axisY+sign*.105,0).rotateZ(Math.PI/2);
  a.label(source,.82,.31,0,axisY+.28,0)(t(['Hai tia','Two beams']));
  api.register(source,{id:'focal-source-power',up:(_,{moved})=>{if(!moved)dispatch({type:'power'});}});
  a.slot('lens cradle',lensX,axisZ);

  function glassLens(name,x,finish){
    const part=benchPart(name,x);
    a.opticalStand(part);
    mesh(part,new THREE.TorusGeometry(.395,.045,10,42),dark,0,axisY,0).rotateY(Math.PI/2);
    mesh(part,new THREE.TorusGeometry(.396,.015,10,42),finish,.054,axisY,0).rotateY(Math.PI/2);
    const glass=a.metal(name==='lens 1'?0x72d9ef:0xbbacf6,{transparent:true,opacity:.63,depthWrite:false});
    function profile(convex){
      const points=[];
      for(const sign of [-1,1]){
        for(let i=0;i<=12;i++){
          const r=(sign===-1?i:12-i)/12;
          const thickness=convex?.020+.065*(1-r*r):.019+.065*r*r;
          points.push(new THREE.Vector2(r*.37,sign*thickness));
        }
      }
      return mesh(part,new THREE.LatheGeometry(points,42),glass,0,axisY,0).rotateZ(Math.PI/2);
    }
    const convex=profile(true),concave=profile(false);
    const flat=cylinder(part,glass,.369,.042,0,axisY,0).rotateZ(Math.PI/2);
    const label=a.label(part,.62,.30,0,axisY+.49,0);
    return {part,paint(power){
      convex.visible=power>0;concave.visible=power<0;flat.visible=power===0;
      label(format.format(power)+' D');
    }};
  }
  const first=glassLens('lens 1',lensX,cyan);
  const second=contact?glassLens('lens 2',lensX+.54,a.metal(0xa29bd6)):null;
  const clampHousing=benchPart('contact clamp',lensX+.12);
  box(clampHousing,dark,.49,.21,.58,0,.41,0);
  box(clampHousing,gold,.31,.07,.47,0,.534,0);

  const screen=benchPart('measurement screen',at(10));
  a.opticalStand(screen);
  const frame=box(screen,cyan,.099,1.43,1.02,.039,axisY,0);
  const face=box(screen,a.metal(0xe6e1cc),.039,1.27,.88,-.023,axisY,0);
  box(screen,dark,.038,.013,.88,-.049,axisY,0);
  for(let tick=-4;tick<=4;tick++)box(screen,silver,.034,.011,tick===0?.20:.11,-.049,axisY+tick*.12,-.37);
  const screenLabel=a.label(screen,1.0,.39,.021,axisY+.771,0);
  const spotMaterial=new THREE.MeshBasicMaterial({color:0xdb510e,transparent:true,opacity:.92,toneMapped:false,depthWrite:false});
  const spots=[-1,1].map(()=>cylinder(screen,spotMaterial,.077,.014,-.054,axisY,0).rotateZ(Math.PI/2));
  const handle=unit('screen carriage grip',screen);
  handle.position.set(0,gripY,gripZ-axisZ);
  box(handle,cyan,.40,.22,.36,0,0,0);
  box(handle,silver,.31,.035,.27,0,.126,0);
  let preview=null;
  const plane=new THREE.Plane(vec(0,1,0),-gripY);
  const fromPoint=point=>Math.min(high,Math.max(low,Math.round((point.x-lensX)/scale*10)));
  api.register(handle,{id:'focal-carriage',plane,
    move(point){preview=fromPoint(point);paint(getState());},
    cancel(){preview=null;paint(getState());},
    up(point,{moved}){
      preview=null;
      if(moved)dispatch({type:'screenTenth',value:fromPoint(point)});
      paint(getState());
    }
  });
  const switches=[
    ['source',['Nguồn','Source'],s=>s.source],['first',['Kính 1','Lens 1'],s=>s.first],
    ...(contact?[
      ['second',['Kính 2','Lens 2'],s=>s.second],['clamped',['Kẹp','Clamp'],s=>s.clamped],
    ]:[]),
    ['screen',['Màn','Screen'],s=>s.screen],['power',['Đèn','Light'],s=>s.lit],
    ['read',['Đọc','Read'],s=>s.focused||s.near&&s.far],
  ];
  const buttons=switches.map(([action,caption,test],i)=>{
    const button=a.button('focal-'+action,caption,(i-(switches.length-1)/2)*1.19,1.63,()=>({type:action}));
    return s=>button(Boolean(test(s)));
  });
  const focusPoint=(x,y)=>vec(x,y,axisZ);
  const beams=[-1,1].map(sign=>({sign,segments:[a.ray(.023),a.ray(.019),a.ray(.019)]}));
  const hasLenses=s=>s.first&&(!contact||s.second&&s.clamped);
  tag?.(first.part,()=>t(['Kính 1','Lens 1'])+' · '+format.format(lensPowers(id,getState()).first)+' D',
    {anchor:[-.24,1.84,0],priority:2});
  if(second)tag?.(second.part,()=>t(['Kính 2','Lens 2'])+' · '+format.format(lensPowers(id,getState()).second)+' D',
    {anchor:[.25,1.56,-.12],priority:2});
  tag?.(handle,()=>hasLenses(getState())?format.format((preview??getState().screenTenth)/10)+' cm':
    t(['Vị trí màn','Screen position'])+' · '+format.format((preview??getState().screenTenth)/10)+' cm',
    {anchor:[0,.22,0],priority:2});
  tag?.(screen,()=>{
    const s=getState(),distance=(preview??s.screenTenth)/10;
    if(!s.lit||!hasLenses(s))return '';
    return t(['Hai vết','Spot gap'])+' · '+format.format(spotGapMm(lensPowers(id,s).total,distance))+' mm';
  },{anchor:[0,1.71,.04],priority:3});
  function paint(s){
    const {first:powerFirst,second:powerSecond,total}=lensPowers(id,s);
    const distance=(preview??s.screenTenth)/10;
    const x=at(distance);
    const ready=hasLenses(s),light=s.lit&&s.source;
    source.visible=s.source;
    sourceLED(light?amber:0x92a8ab);
    first.part.visible=s.first;
    first.paint(powerFirst);
    if(second){
      second.part.visible=s.second;
      second.part.position.x=s.clamped?lensX+.12:lensX+.58;
      second.paint(powerSecond);
    }
    clampHousing.visible=Boolean(s.clamped);
    screen.visible=s.screen;
    screen.position.x=x;
    const spotGap=spotGapMm(total,distance);
    screenLabel(light&&ready?format.format(spotGap)+' mm':format.format(distance)+' cm');
    for(const toggle of buttons)toggle(s);
    const end=s.screen?distance:200;
    const secondDistance=.58/scale;
    const opticalEvents=s.clamped?[[0,total]]:[
      ...(s.first?[[0,powerFirst]]:[]),
      ...(s.second&&end>secondDistance?[[secondDistance,powerSecond]]:[]),
    ];
    opticalEvents.push([end,0]);
    for(const [i,beam] of beams.entries()){
      let y=axisY+beam.sign*.105,slope=0,last=(sourceX+.58-lensX)/scale,reachable=true;
      for(const [j,draw] of beam.segments.entries()){
        const event=opticalEvents[j];
        if(!light||!reachable||!event){draw(focusPoint(0,0),focusPoint(1,0));continue;}
        const [distanceCm,power]=event;
        const edge=slope===0?distanceCm:last+(Math.sign(slope)*.65+axisY-y)/slope;
        const visible=Math.min(distanceCm,edge);
        const endY=y+slope*(visible-last);
        draw(focusPoint(at(last),y),focusPoint(at(visible),endY),.94,j===0?amber:blue);
        y=endY;
        last=visible;
        slope-=(y-axisY)*power/100;
        reachable=visible===distanceCm;
      }
      const spot=spots[i];
      spot.visible=light&&reachable&&s.screen;
      spot.position.y=y;
    }
    frame.visible=face.visible=s.screen;
  }
  return {view:{target:[0,.62,.05],position:[-3.85,6.43,8.9]},paint};
}

export const mountLensPower3D=api=>mountFocalRail(api,'lens_power');
export const mountContactLenses3D=api=>mountFocalRail(api,'lenses_contact');
