import {workshop} from './electrical-instruments-three.js?v=123';
import {partNames,vector_componentsPractice,vector_sumPractice} from './force-table-practice.js?v=105';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const toRadians=Math.PI/180;
const toDegrees=1/toRadians;

function mountForceTable(api,id){
  const sum=id==='vector_sum', {measure}=sum?vector_sumPractice:vector_componentsPractice;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,label}=workshop(api);
  const {getState,dispatch,tag}=api;
  const center={x:0,y:.46,z:.31};
  const minRadius=.94,maxRadius=2.45;
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const withUnit=value=>format.format(value)+' N';
  const section=(paint,points)=>new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({color:paint.color}));
  const pointAt=(angle,radius)=>vector(center.x+Math.cos(angle*toRadians)*radius,center.y,
    center.z-Math.sin(angle*toRadians)*radius);
  rack();
  cylinder(group,paints.ink,2.48,.11,0,.22,.31);
  cylinder(group,paints.frame,2.42,.08,0,.29,.31);
  const ring=place(new THREE.TorusGeometry(.23,.05,10,34),paints.silver,group,0,.42,.31);
  ring.rotation.x=-Math.PI/2;
  cylinder(group,paints.blue,.112,.055,0,.36,.31);
  const axes=groupAt(0,.345,.31);
  axes.add(section(paints.silver,[vector(-2.21,0,0),vector(2.32,0,0)]),
    section(paints.silver,[vector(0,0,-2.32),vector(0,0,2.21)]));
  for(let degrees=0;degrees<=90;degrees+=5){
    const a=degrees*toRadians,cos=Math.cos(a),sin=Math.sin(a);
    const r=degrees%15===0?2.09:2.22;
    axes.add(section(paints.silver,[vector(r*cos,0,-r*sin),vector(2.38*cos,0,-2.38*sin)]));
  }
  label(axes,2.69,.04,0,.41,.22)('+X');
  label(axes,0,.04,-2.5,.41,.22)('+Y');
  const baseProbe=groupAt(-2.8,.32,.9);
  box(baseProbe,paints.ink,[.92,.29,.72],0,0,0);
  box(baseProbe,paints.silver,[.77,.26,.56],0,.13,0);
  cylinder(baseProbe,paints.teal,.11,.095,0,.30,0);
  if(sum)register(baseProbe,{id:'force-meter',up:()=>dispatch({type:'part',part:'meter'})});
  else baseProbe.visible=false;

  function loadCell(part,x,z,axis){
    const cell=groupAt(x,.39,z);
    box(cell,paints.ink,[.67,.23,.63],0,0,0);
    box(cell,paints.silver,[.54,.29,.51],0,.09,0);
    const led=cylinder(cell,paints.terminal,.075,.04,0,.26,0);
    label(cell,0,.258,.16,.5,.18,{ink:'#132c3d'})(axis);
    register(cell,{id:'force-'+part,up:()=>dispatch({type:'part',part})});
    tag?.(cell,()=>{
      const state=getState();
      if(!state[part])return '';
      const row=measure(state), value=row?.[axis==='X'?'fx':'fy'];
      return axis+' · '+(value===undefined?'— N':withUnit(value));
    },{priority:2});
    return state=>{
      const installed=state[part];
      if(axis==='X')cell.position.x=installed?-1.94:x;
      else cell.position.z=installed?2.11:z;
      led.visible=installed;
    };
  }
  const cells=sum?[]:[loadCell('sensorX',-3.08,.31,'X'),loadCell('sensorY',0,1.45,'Y')];
  const monitor=meter('force-read',2.93,1.72,sum?['Hợp lực','Resultant']:['Lực kéo','Applied force'],
    ()=>dispatch({type:'read'}));
  const screenY=label(group,2.92,.19,2.52,2.26,.31,{ink:'#b9f8ff'});

  let currentDrag=null;
  const plane=new THREE.Plane(vector(0,1,0),-center.y);
  function gauge(part,park,paint){
    const railOffset=part==='second'?-.46:0;
    const grip=groupAt(...park);
    box(grip,paints.ink,[.79,.31,.47],0,0,0);
    box(grip,paint,[.70,.19,.39],0,.151,0);
    for(const x of [-.2,-.08,.04,.16])box(grip,paints.ink,[.025,.017,.25],x,.257,0);
    const cord=cylinder(group,paint,.021,1,0,0,0);
    const installed=name=>Boolean(getState()[name]);
    tag?.(grip,()=>t(partNames[part])+' · '+withUnit((currentDrag?.part===part?currentDrag.force:getState()[part==='first'?'forceA':'forceB'])/2),{priority:1});
    function fromPoint(point){
      const x=point.x-center.x,z=center.z+railOffset-point.z;
      const angle=sum&&part==='first'?0:clamp(Math.round(Math.atan2(Math.max(0,z),Math.max(0,x))*toDegrees),0,90);
      const radius=sum&&part==='first'?x:Math.hypot(x,z);
      const force=clamp(Math.round((radius-minRadius)/(maxRadius-minRadius)*60),0,60);
      return {type:'pull',part,force,angle};
    }
    register(grip,{id:'force-'+part,plane,move(point){
      if(installed(part)){currentDrag=fromPoint(point);paintBench(getState());}
    },cancel(){
      currentDrag=null;paintBench(getState());
    },up(point,{moved}){
      const linked=installed(part);
      currentDrag=null;
      if(moved&&linked)dispatch(fromPoint(point));
      else if(!linked)dispatch({type:'part',part});
      paintBench(getState());
    }});
    return state=>{
      cord.visible=Boolean(state[part]);
      if(!cord.visible){grip.position.set(...park);grip.rotation.y=0;return;}
      const preview=currentDrag?.part===part?currentDrag:null;
      const force=preview?.force??state[part==='first'?'forceA':'forceB'];
      const angle=sum&&part==='first'?0:preview?.angle??state.angle;
      const end=pointAt(angle,minRadius+(maxRadius-minRadius)*force/60);
      end.z+=railOffset;
      grip.position.copy(end);
      grip.rotation.y=angle*toRadians;
      const origin=pointAt(angle,.23), direction=end.clone().sub(origin);
      cord.position.copy(origin).addScaledVector(direction,.5);
      cord.quaternion.setFromUnitVectors(vector(0,1,0),direction.clone().normalize());
      cord.scale.y=direction.length();
    };
  }
  const gauges=[gauge('first',[3.06,.44,-.57],paints.orange)];
  if(sum)gauges.push(gauge('second',[-2.89,.44,-.63],paints.blue));
  function paintBench(state){
    for(const paint of [...gauges,...cells])paint(state);
    if(sum)baseProbe.position.x=state.meter?-1.87:-2.8;
    const row=measure(state);
    monitor(row?withUnit(row.result):'— N');
    screenY(row?`X ${withUnit(row.fx)} · Y ${withUnit(row.fy)}`:'');
  }
  return {paint:paintBench,view:{position:[1.65,8.7,8.3],target:[0,.27,0]}};
}

export const mountVectorSum3D=api=>mountForceTable(api,'vector_sum');
export const mountVectorComponents3D=api=>mountForceTable(api,'vector_components');
