import {observeRefrigerator} from './refrigerator-practice.js?v=123';
import {thermalTools,clamp} from './thermal-three-tools.js?v=123';

export function mountRefrigerator3D(context){
  const {THREE,group,getState,dispatch,register,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,ball,piece,plate,label,digits,text}=b;
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const act=type=>dispatch({type});
  const ports={
    cold:{position:[-1.90,1.76,.29],color:p.blue},
    hot:{position:[1.90,1.76,.29],color:p.amber}
  };
  const viewPlane=point=>new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,0,1),point);
  const reservoir=(sign,bodyMat,frameMat,title)=>{
    const vessel=piece(sign*2.65,.37,-.26);
    box(vessel,frameMat,1.47,1.81,1.27,0,.87,0);
    box(vessel,bodyMat,1.22,1.37,.10,0,.95,.63);
    box(vessel,p.frame,1.34,.12,.14,0,.18,.65);
    box(vessel,p.aluminum,.11,.33,.12,-sign*.44,1.01,.72);
    label(vessel,title,0,1.58,.686,1.20,.15,true);
    return vessel;
  };
  const cold=reservoir(-1,p.blue,p.frame,text('Ngăn lạnh','Cold compartment'));
  const hot=reservoir(1,p.amber,p.frame,text('Phía nóng','Warm side'));
  const tempCold=digits(cold,0,.48,.696,.77,.16);
  const tempHot=digits(hot,0,.48,.696,.77,.16);
  const portParts=Object.entries(ports).map(([port,{position,color}])=>{
    const node=piece(...position);
    const collar=tube(node,color,.19,.095,0,0,0);
    collar.rotation.x=Math.PI/2;
    const pin=ring(node,p.aluminum,.125,0,0,.066);
    pin.rotation.x=0;
    b.tap(node,'refrigerator:port:'+port,()=>{
      if(selection)connect(selection,port);
    });
    return {port,collar};
  });

  const compressor=piece(0,.34,-.45);
  box(compressor,p.frame,1.81,.17,1.42,0,0,0);
  tube(compressor,p.frame,.58,.85,0,.54,0);
  const cap=ball(compressor,p.frame,.58,0,.96,0);
  cap.scale.y=.39;
  for(const y of [.32,.50,.68,.86])ring(compressor,p.charcoal,.60,0,y,0);
  box(compressor,p.frame,1.16,.59,.66,0,.49,.44);
  label(compressor,text('Máy nén','Compressor'),0,.48,.776,1.05,.15,true);
  const led=ball(compressor,p.green,.075,.40,.72,.781);
  const readyLamp=ball(compressor,p.brass,.075,.20,.72,.781);

  const parkedMeter=[.05,1.04,1.12],coupledMeter=[0,1.57,.39];
  const meter=piece(...parkedMeter);
  box(meter,p.frame,.96,.38,.31,0,0,0);
  box(meter,p.teal,.82,.28,.04,0,0,.17);
  label(meter,text('Bộ đo','Meter'),0,0,.196,.74,.15,true);
  ring(compressor,p.aluminum,.15,0,1.20,.83).rotation.x=0;
  b.install(meter,'refrigerator:meter',()=>getState().meter?parkedMeter:coupledMeter,
    ()=>act('fit'),()=>paint(getState()),()=>act('placement'),.57);
  tag?.(meter,()=>{
    const state=getState();
    return state.phase==='finished'||state.phase==='sampled'
      ?'COP · '+observeRefrigerator(state).cop.toLocaleString(t(['vi-VN','en-US']),{maximumFractionDigits:3})
      :text('Bộ đo','Energy meter');
  },{anchor:[0,.19,0]});

  const startButton=plate('refrigerator:start',-2.25,.41,1.73,'Chạy máy','Run compressor',()=>act('start'),1.4,p.green);
  const readButton=plate('refrigerator:read',2.26,.41,1.73,'Đọc bộ đo','Read meters',()=>act('sample'),1.43,p.teal);
  plate('refrigerator:reset',0,.40,1.88,'Đặt lại','Reset trial',()=>act('reset'),1.12,p.blue);

  const slider=piece(0,.53,1.02);
  box(slider,p.frame,1.42,.16,.16,0,0,0);
  box(slider,p.charcoal,1.15,.031,.027,0,.022,.092);
  label(slider,text('COP/COP Carnot','COP/Carnot COP'),0,-.127,.102,1.32,.092,true);
  const lever=piece(0,.53,1.02);
  box(lever,p.brass,.20,.17,.23,0,0,.09);
  let sliderPreview;
  const fractionX=value=>-.52+(value-20)*1.04/80;
  function sliderSetting(delta,start){
    return 20+5*Math.round(clamp((start.x+delta.x+.52)/1.04,0,1)*16);
  }
  b.move(lever,'refrigerator:performance',{
    preview(delta,start){
      if(getState().phase==='idle'){
        sliderPreview=sliderSetting(delta,start);
        paint(getState());
      }
    },
    release(delta,start){
      const value=sliderSetting(delta,start);
      sliderPreview=undefined;
      dispatch({type:'setting',key:'performance',value});
    },
    paint(){sliderPreview=undefined;paint(getState());}
  });

  for(const x of [-1.77,1.77]){
    box(group,p.frame,.12,2.46,.15,x,1.49,-1.01);
    box(group,p.aluminum,.43,.09,.67,x,.26,-1.01);
  }
  box(group,p.frame,5.05,.15,.23,0,2.69,-.68);
  const displays=[
    {name:'Qₗ',x:-1.79},
    {name:'W',x:0},
    {name:'Qₕ',x:1.79}
  ].map(({name,x})=>{
    box(group,p.frame,1.59,.47,.18,x,2.70,.18);
    box(group,p.frame,.17,.14,.72,x,2.68,-.23);
    label(group,name,x,2.815,.279,1.33,.129,true);
    return digits(group,x,2.635,.282,1.35,.202,true,name);
  });

  let selection,dragged,animationStart=0;
  function connect(part,port){
    selection=undefined;
    dragged=undefined;
    dispatch({type:'connect',part,port});
    paint(getState());
  }
  function choose(part){
    const state=getState();
    if(state[part])connect(part,null);
    else{
      selection=selection===part?undefined:part;
      paint(state);
    }
  }
  const hoses=[
    {part:'evaporator',origin:[-.57,.97,-.17],loose:[-1.09,.89,.98],color:p.blue},
    {part:'condenser',origin:[.57,.97,-.17],loose:[1.09,.89,.98],color:p.copper}
  ].map(({part,origin,loose,color},index)=>{
    const node=piece(...loose);
    const tip=box(node,color,.31,.18,.29,0,0,0);
    box(node,p.aluminum,.16,.095,.15,.026,.017,.18);
    const segments=Array.from({length:4},()=>tube(group,color,.038,1,0,0,0));
    const segmentEnds=segments.map(()=>[0,0,0]);
    const tracer=ball(group,index===0?p.white:p.brass,.078,0,0,0);
    tracer.visible=false;
    let start;
    register(node,{
      id:'refrigerator:hose:'+part,plane:viewPlane,
      down(point){start={origin:node.position.clone(),point:point.clone()};},
      move(point){
        if(!start||getState().phase!=='idle')return;
        dragged={part,position:start.origin.clone().add(point.clone().sub(start.point))};
        paint(getState());
      },
      up(point,{moved,targetId}){
        if(!moved){choose(part);return;}
        const match=Object.keys(ports).find(port=>targetId==='refrigerator:port:'+port);
        const position=start.origin.clone().add(point.clone().sub(start.point));
        const near=Object.entries(ports).find(([,port])=>Math.hypot(position.x-port.position[0],position.y-port.position[1])<.52);
        const chosen=match??near?.[0];
        if(chosen)connect(part,chosen);
        else{
          dragged=undefined;
          act('placement');
          paint(getState());
        }
      },
      cancel(){
        start=undefined;
        dragged=undefined;
        paint(getState());
      }
    });
    return {part,origin,loose,tip,node,segments,segmentEnds,tracer,color,index};
  });

  function paint(state){
    const measured=state.phase==='sampled'||state.phase==='finished';
    const running=state.phase==='running';
    if(running&&!animationStart)animationStart=(context.labTime?.performance??performance).now();
    if(!running)animationStart=0;
    led.visible=running;
    readyLamp.visible=measured;
    startButton.material=running?p.brass:p.green;
    readButton.material=state.phase==='sampled'?p.green:p.teal;
    tempCold(state.coldK+' K');
    tempHot(state.hotK+' K');
    meter.position.set(...(state.meter?coupledMeter:parkedMeter));
    lever.position.x=fractionX(sliderPreview??state.performance);
    const {workJ,rejectedJ}=observeRefrigerator(state);
    displays.forEach((draw,index)=>draw(measured?number.format([state.targetJ,workJ,rejectedJ][index])+' J':'—'));
    for(const {port,collar} of portParts){
      collar.material=selection?p.brass:ports[port].color;
    }
    for(const hose of hoses){
      const {part,origin,loose,node,tip,segments,segmentEnds,tracer,color,index}=hose;
      const port=state[part];
      const position=dragged?.part===part?dragged.position.toArray():port?ports[port].position:loose;
      node.position.set(...position);
      tip.material=selection===part?p.brass:color;
      tracer.visible=running&&!reduceMotion.matches;
      const runZ=index?.85:.66;
      const joints=[origin,[origin[0],.54,runZ],[position[0],.54,runZ],
        [position[0],position[1]-.18,position[2]],position];
      for(let i=0;i<segments.length;i++){
        rod(group,color,.038,joints[i],joints[i+1],segments[i]);
        segmentEnds[i]=joints[i+1];
      }
    }
  }

  function frame(){
    if(!animationStart||reduceMotion.matches)return false;
    for(const {origin,segmentEnds,tracer,index} of hoses){
      const elapsed=((context.labTime?.performance??performance).now()-animationStart)/1050;
      const progress=((index===0?1-elapsed:elapsed)%1+1)%1*segmentEnds.length;
      const segment=Math.trunc(progress),portion=progress-segment;
      const from=segment===0?origin:segmentEnds[segment-1];
      const to=segmentEnds[segment];
      tracer.position.set(...from.map((coordinate,axis)=>coordinate+(to[axis]-coordinate)*portion));
    }
    return true;
  }
  return {paint,frame,view:{position:[.54,4.8,10.7],target:[0,1.39,.20]},clearSelection(){
    if(!selection)return false;
    selection=undefined;
    paint(getState());
    return true;
  }};
}
