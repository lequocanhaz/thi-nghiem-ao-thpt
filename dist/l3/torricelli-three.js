import {observeTorricelli} from './torricelli-practice.js?v=124';
import {thermalTools,clamp} from './thermal-three-tools.js?v=123';

export function mountTorricelli3D(context) {
  const {group,getState,dispatch,tag}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,label,ball,piece,plate,dial,display,vessel,liquid,text,fmt}=b;
  const origin=-1.94, meters=.94, outletY=1.12, cupRimY=.59, waterZ=.17;
  const xAt=distance=>origin+distance*meters;
  const action=(type,extra)=>dispatch({type,...extra});
  const tank=piece(-2.69,0,waterZ);
  vessel(tank,.66,.60,3.24);
  box(tank,p.frame,1.38,.32,1.41,0,.40,0);
  const water=liquid(tank,.626,p.water);
  // Constant-head details found on teaching free-jet benches. The overflow
  // standpipe and level marks remain passive, while the water head stays an
  // explicit student-controlled parameter in the ideal model.
  const overflow=piece(-2.08,.06,waterZ);
  tube(overflow,p.aluminum,.065,1.68,0,1.32,0);
  tube(overflow,p.copper,.09,.08,0,.50,0);
  ring(overflow,p.brass,.11,0,2.15,0);
  tag?.(overflow,()=>text('Ống tràn giữ cột áp','Overflow standpipe'),{priority:1,anchor:[0,1.82,0]});
  for(let mark=1;mark<=5;mark++){
    box(tank,p.aluminum,.18,.018,.018,.72,.60+mark*.42,.04);
    if(mark===3)label(tank,'mực nước',.80,.60+mark*.42,.06,.56,.13,true);
  }
  const mouthShape=piece(origin,.95,waterZ);
  const nozzle=rod(mouthShape,p.copper,.112,[-.23,.17,0],[.035,.17,0]);
  const mouth=tube(mouthShape,p.frame,.12,.07,.034,.17,0);
  mouth.rotation.z=Math.PI/2;
  b.tap(mouthShape,'jet:nozzle',()=>action('nozzle'));
  const valve=dial('jet:valve',text('Van','Valve'),-2.61,.75,1.05,()=>action('valve'));
  const fill=plate('jet:fill',-2.61,2.05,1.00,'Nạp / xả','Fill / drain',()=>action('fill'),1.25,p.blue);
  tag?.(fill,()=>getState().filled?null:text('Nạp nước','Fill reservoir'),{priority:3});
  tag?.(mouthShape,()=>getState().nozzle?null:text('Đầu phun','Nozzle'),{priority:3,anchor:[0,.21,0]});
  tag?.(valve.node,()=>getState().nozzle
    ?getState().open?text('Van mở','Valve open'):text('Van đóng','Valve closed')
    :null,{priority:2});
  const measuredPosition=display(text('Vị trí cốc','Cup position'),1.08,2.17,.75,null,1.51,2);
  const readHead=display(text('Cột nước','Water head'),-2.67,2.75,.84,tank,1.23,2);
  const readVolume=display(text('Thể tích','Volume'),2.70,1.73,.91,null,1.21);
  const rail=piece(0,.27,waterZ);
  const railLength=5.5*meters;
  const railCenter=origin+railLength/2;
  for(const z of [-.27,.27])box(rail,p.frame,railLength+.42,.08,.11,railCenter,0,z);
  for(let step=0;step<=11;step++){
    const x=xAt(step/2),major=step%2===0;
    box(rail,p.aluminum,.035,.014,major?.19:.11,x,.06,.38);
    if(major)label(rail,String(step/2),x,.08,.48,.23,.135);
  }
  label(rail,'m',xAt(5.5),.08,.48,.24,.15,true);
  const probes=piece(0,.28,waterZ+.34);
  for(let index=0;index<8;index++){
    const x=xAt(.55+index*.55);
    rod(probes,p.brass,.028,[x-.02,0,0],[x-.02,.38,0]);
    ring(probes,p.copper,.065,x,.40,0);
    if(index%2===0)label(probes,String(index+1),x,.48,.05,.17,.11,true);
  }
  label(probes,'8 mốc quỹ đạo tia',xAt(2.2),.56,.05,1.0,.14,true);
  const cup=piece(2.73,.26,1.26);
  vessel(cup,.21,0,.33);
  const cupWater=liquid(cup,.176,p.water);
  for(const index of [1,2,3]){
    box(cup,p.aluminum,.067,.013,.02,.11,index*.07,.19);
  }
  tag?.(cup,()=>getState().cup?fmt(getState().position/10)+' m':text('Cốc đo','Measuring cup'),{priority:3,anchor:[0,.37,0]});
  const catchCup=plate('jet:collect',2.65,.68,.98,'Hứng 1 s','Collect 1 s',()=>action('collect'),1.38);
  const spot=ring(group,p.brass,.21,xAt(0),cupRimY,waterZ);
  const jetDots=Array.from({length:30},()=>ball(group,p.water,.035,0,0,waterZ));
  const scale=(state,shift)=>clamp(Math.round(state.position+shift/(meters/10)),0,55);
  let current;
  b.move(cup,'jet:cup',{
    tap:()=>action('cup'),
    preview(delta,start) {
      cup.position.x=getState().cup?xAt(scale(getState(),delta.x)/10):start.x+delta.x;
      if(!getState().cup)cup.position.y=start.y+delta.y;
    },
    release(delta,start) {
      const state=getState();
      if(state.cup)action('position',{value:scale(state,delta.x)});
      else if(start.x+delta.x>=origin-.25 && start.x+delta.x<=xAt(5.5)+.25 && Math.abs(start.y+delta.y-.26)<.54){
        action('cup');
        action('position',{value:clamp(Math.round((start.x+delta.x-origin)/meters*10),0,55)});
      } else action('wrong-drop');
    },
    paint:()=>paint(getState())
  });
  function paint(state) {
    const observed=observeTorricelli(state);
    current=observed;
    nozzle.material=state.nozzle?p.copper:p.aluminum;
    const bore=state.nozzle?.065+.095*Math.sqrt(observed.nozzleAreaCm2/8):.085;
    nozzle.scale.x=nozzle.scale.z=bore;
    mouth.scale.x=mouth.scale.z=bore+.015;
    mouth.material=state.nozzle?p.frame:p.charcoal;
    valve.knob.material=state.open?p.green:p.brass;
    water(.65,state.filled?outletY+.07+1.78*observed.headM/(1+observed.headM):.65);
    cup.position.set(state.cup?xAt(state.position/10):2.73,.26,state.cup?waterZ:1.26);
    const collected=state.sampled?observed.flowLS*1000:0;
    cupWater(.016,state.sampled?.08+Math.min(.19,collected/6500):.016);
    readHead(state.filled?fmt(observed.headM)+' m':'—');
    readVolume(state.sampled?fmt(collected)+' mL':'—');
    measuredPosition(state.cup?fmt(state.position/10)+' m':'—');
    catchCup.material=state.collecting?p.red:state.sampled?p.green:p.teal;
    spot.visible=observed.active;
    spot.position.x=xAt(observed.reachM);
    for(const dot of jetDots)dot.visible=observed.active;
  }
  function frame() {
    if(!current?.active)return false;
    const offset=((context.labTime?.performance??performance).now()/820)%1;
    for(const [index,dot] of jetDots.entries()){
      const fraction=(index+offset)/jetDots.length;
      dot.position.set(xAt(current.reachM*fraction),outletY-(outletY-cupRimY)*fraction*fraction,waterZ);
      dot.scale.setScalar(.022+.020*Math.min(1,current.nozzleAreaCm2/8));
    }
    return true;
  }
  return {paint,frame,view:{position:[.49,4.85,11.55],target:[0,1.48,.14]}};
}
