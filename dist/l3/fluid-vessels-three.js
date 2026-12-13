import {thermalTools,clamp} from './thermal-three-tools.js?v=122';
import {fluidVesselConfig,observeFluidVessel,fluidVesselReading} from './fluid-vessels-practice.js?v=112';

function rig(api,id){
  const {group,getState,dispatch,tag,t,apparatus}=api;
  const b=thermalTools(api);
  const {p,box,digits,label,tap,plate}=b;
  const config=fluidVesselConfig(id);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:10});
  const act=(type,extra)=>dispatch({type,...extra});
  const equipment=[];
  let refresh, preview=null;
  const current=()=>preview?{...getState(),[preview.key]:preview.value}:getState();
  function fit(key,node,park,installed){
    equipment.push({key,node,park,installed});
    tap(node,'fluid:'+key,()=>act('fit',{tool:key}));
  }
  function preset(node,copy,w=.94){
    label(node,t(copy),0,-.235,.275,w,.139,true);
  }
  function gauges(specs){
    return specs.map(([copy,unit],index)=>{
      const x=(index-(specs.length-1)/2)*1.98,y=3.16,z=-.18;
      box(group,p.frame,1.84,.47,.21,x,y,z);
      box(group,p.frame,.11,2.82,.15,x,1.59,z-.17);
      const name=t(copy);
      label(group,name,x,y+.13,z+.112,1.71,.12,true);
      const digit=digits(group,x,y-.075,z+.115,1.72,.20,true,name);
      return value=>digit(value===null?'—':fmt.format(value)+(unit?' '+unit:''));
    });
  }
  function slider(key,node,axis,lo,hi,fixed,anchor){
    const f=config.fields[key];
    const extent=hi-lo;
    const position=value=>lo+(value-f.min)/(f.max-f.min)*extent;
    const value=at=>f.min+f.step*Math.round(clamp((at-lo)/extent,0,1)*(f.max-f.min)/f.step);
    b.move(node,'fluid:'+key,{
      preview(delta,start){
        if(getState().phase==='running')return;
        preview={key,value:value(start[axis]+delta[axis])};
        refresh(current());
      },
      release(delta,start){act('field',{key,value:value(start[axis]+delta[axis])});},
      paint(){preview=null;refresh(getState());}
    });
    if(anchor)tag?.(node,()=>anchor+' · '+fmt.format(current()[key]/f.scale)+' '+f.unit,{priority:1});
    return state=>{node.position.set(...fixed);node.position[axis]=position(state[key]);};
  }
  function controls(){
    const siphon=id==='siphon';
    if(siphon)plate('fluid:prime',-2.64,.44,1.83,'Mồi nước','Prime tube',()=>act('prime'),1.26,p.blue);
    const [vi,en]=config.activate;
    const start=plate('fluid:start',siphon?-.89:-2.25,.44,1.83,vi,en,()=>act('start'),1.27,p.green);
    const read=plate('fluid:read',siphon?.89:0,.44,1.83,'Đọc bộ đo','Read instrument',()=>act('read'),1.30,p.teal);
    plate('fluid:reset',siphon?2.63:2.24,.44,1.83,'Đặt lại','Reset trial',()=>act('reset'),1.23,p.blue);
    return s=>{
      start.material=s.phase==='running'?p.amber:p.green;
      read.material=s.phase==='sampled'?p.green:p.teal;
    };
  }
  function finish(visual){
    const panel=controls();
    const view={position:[.55,5.45,11.2],target:[0,1.53,.10]};
    function paint(state){
      for(const {key,node,park,installed} of equipment)node.position.set(...(state.fitted[key]?installed:park));
      const measuring=state.phase==='running';
      const settled=preview===null&&(state.phase==='complete'||state.phase==='sampled');
      const fraction=measuring?apparatus?.progress?.()??0:settled?1:0;
      visual(state,observeFluidVessel(id,state),fraction,settled);
      panel(state);
    }
    refresh=paint;
    return {paint,view,frame(){if(getState().phase!=='running')return false;paint(getState());return true;}};
  }
  return {...b,fmt,fit,preset,gauges,slider,finish};
}

export function mountSiphon3D(api){
  const {group,t}=api;
  const b=rig(api,'siphon');
  const {p,box,rod,tube,ball,shellTank,piece,fit,preset,gauges,slider,finish}=b;
  const base=piece(-2.18,.29,.85), receiver=piece(2.26,.31,-.27), pipe=piece(0,0,0);
  shellTank(base,1.43,1.17,.06,1.03,-.06);
  const water=p.water.clone();
  water.transparent=true;water.opacity=.65;water.depthWrite=false;
  box(base,water,1.31,.70,1.06,0,.44,-.06);
  shellTank(receiver,1.27,1.17,.04,.70,-.05);
  box(receiver,water,1.12,.09,1.02,0,.091,-.05);
  preset(base,['Bể cấp','Header tank'],.93);
  fit('base',base,[-2.16,.33,.67],[-2.05,.33,-.32]);

  const part=piece(-.26,.71,.88);
  tube(part,p.aluminum,.115,1.27,0,0,0).rotation.z=Math.PI/2;
  tube(part,p.copper,.17,.19,-.17,0,0).rotation.z=Math.PI/2;
  box(part,p.blue,.77,.17,.40,0,-.15,0);
  preset(part,['Ống xi-phông','Siphon tube'],1.02);
  fit('device',part,[-.25,.69,.99],[.13,.48,.01]);

  const joints=Array.from({length:5},()=>ball(pipe,p.aluminum,.095,0,0,0));
  const line=Array.from({length:6},()=>tube(pipe,p.aluminum,.086,1,0,0,0));
  const beads=Array.from({length:9},()=>ball(pipe,p.teal,.061,0,0,0));
  const probe=b.probe(null,'p',2.44,1.48,.58).node;
  fit('meter',probe,[2.46,1.25,.65],[-.72,1.53,-.02]);
  const topHandle=piece(-.40,1.55,.53), outletHandle=piece(2.17,1.01,.58);
  box(topHandle,p.brass,.36,.28,.29,0,0,.12);
  box(outletHandle,p.brass,.34,.28,.29,0,0,.14);
  box(group,p.frame,.135,1.34,.10,-.39,1.87,.60);
  box(group,p.frame,.135,.86,.10,2.17,.81,.64);
  const crest=s=>1.29+(s.top-1)*.0235;
  const outlet=s=>1.08-(s.drop-1)*.021;
  const setTop=slider('top',topHandle,'y',crest({top:1}),crest({top:50}),[-.39,0,.78],t(['Đỉnh ống','Crest']));
  const setOutlet=slider('drop',outletHandle,'y',outlet({drop:1}),outlet({drop:30}),[2.17,0,.81],t(['Độ chênh','Drop']));
  const displays=gauges([[['Áp suất','Pressure'],'kPa'],[['Tốc độ','Speed'],'m/s'],[['Trên áp suất hơi','Above vapor pressure'],'kPa']]);
  const glow=p.aluminum.clone();
  glow.color.copy(p.water.color).lerp(p.teal.color,.4);
  glow.transparent=true;glow.opacity=.75;glow.depthWrite=false;
  const pointOn=(nodes,fraction)=>{
    const lengths=nodes.slice(1).map((point,index)=>Math.hypot(...point.map((value,axis)=>value-nodes[index][axis])));
    let distance=fraction*lengths.reduce((sum,value)=>sum+value,0);
    let segment=0;
    while(segment<lengths.length-1&&distance>lengths[segment]){distance-=lengths[segment];segment++;}
    const ratio=distance/lengths[segment];
    return nodes[segment].map((value,axis)=>value+(nodes[segment+1][axis]-value)*ratio);
  };
  return finish((state,observed,fraction,settled)=>{
    const show=state.fitted.device, primed=state.primed;
    pipe.visible=show;
    receiver.visible=state.fitted.base;
    part.visible=!show;
    topHandle.visible=outletHandle.visible=show;
    setTop(state);setOutlet(state);
    const y=crest(state), z=-.21, out=outlet(state);
    const route=[[-1.68,.69,z],[-1.68,y-.22,z],[-1.43,y,z],[1.67,y,z],[1.89,y-.22,z],[1.89,out+.14,z],[2.08,out,z]];
    line.forEach((segment,i)=>{
      rod(pipe,segment.material,.086,route[i],route[i+1],segment);
      segment.material=primed?glow:p.aluminum;
    });
    joints.forEach((joint,i)=>{
      joint.position.set(...route[i+1]);
      joint.material=primed?glow:p.aluminum;
    });
    for(const [index,bead] of beads.entries()){
      bead.visible=state.phase==='running';
      bead.position.set(...pointOn(route,(index/beads.length+fraction*observed.speed*.6)%1));
    }
    if(state.fitted.meter)probe.position.set(-.65,y+.12,-.03);
    const result=settled?fluidVesselReading('siphon',observed):null;
    displays[0](result?.pressureKPa??null);
    displays[1](result?.velocity??null);
    displays[2](result?.marginKPa??null);
  });
}

export function mountStokesSettling3D(api){
  const {group,t}=api;
  const b=rig(api,'stokes_settling');
  const {p,box,ball,rod,tube,piece,vessel,liquid,fit,preset,gauges,slider,finish}=b;
  const vesselNode=piece(.08,.33,-.12);
  vessel(vesselNode,.61,.07,2.10);
  const media=p.teal.clone();
  media.transparent=true;media.opacity=.48;media.depthWrite=false;
  const fill=liquid(vesselNode,.575,media);
  fill(.10,1.94);
  preset(vesselNode,['Bình nhớt','Viscous column']);
  fit('base',vesselNode,[.02,.28,.76],[.05,.27,-.19]);

  const holder=piece(-2.10,.88,.70), specimen=ball(group,p.brass,.088,0,0,0);
  box(holder,p.frame,.63,.21,.48,0,0,0);
  box(holder,p.aluminum,.38,.16,.36,0,.16,0);
  ball(holder,p.brass,.12,0,.29,.05);
  preset(holder,['Chốt thả','Release latch']);
  fit('device',holder,[-1.91,.76,.79],[.06,2.57,-.17]);
  const gates=piece(2.03,1.37,.61);
  const gateBody=(parent,y)=>{
    box(parent,p.frame,1.08,.148,.34,0,y,0);
    box(parent,p.aluminum,.35,.13,.48,-.45,y,.23);
    return box(parent,p.teal,.29,.105,.047,-.45,y,.49);
  };
  const upper=gateBody(gates,.47), lower=piece(0,0,0);
  gates.add(lower);
  const indicator=gateBody(lower,0);
  rod(gates,p.aluminum,.069,[.38,-.55,-.10],[.38,.67,-.10]);
  preset(gates,['Cổng quang','Optical gates']);
  fit('meter',gates,[2.34,1.10,.56],[.79,1.47,-.24]);

  const knob=piece(1.52,.99,.70);
  box(group,p.frame,.14,.84,.12,1.53,1.13,.72);
  box(knob,p.brass,.33,.225,.26,0,0,.11);
  const setSpacing=slider('spacing',knob,'y',1.43,.81,[1.54,0,.82],t(['Khoảng cổng','Gate gap']));
  const displays=gauges([[['Tốc độ','Speed'],'mm/s'],[['Thời gian','Time'],'s'],[['Reynolds','Reynolds'],'']]);
  return finish((s,d,progress,settled)=>{
    lower.position.y=.47-d.spacing*.020;
    knob.visible=s.fitted.meter;
    setSpacing(s);
    specimen.visible=s.fitted.device;
    specimen.scale.setScalar(.072+d.radius*.43);
    specimen.position.set(.06,2.54-(2.54-(1.47+lower.position.y-.09))*progress,-.17);
    upper.material=progress>.25?p.green:p.teal;
    indicator.material=settled?p.green:p.teal;
    const result=settled?fluidVesselReading('stokes_settling',d):null;
    displays[0](result?.speed??null);
    displays[1](result?.timeS??null);
    displays[2](result?.reynolds??(s.fitted.meter&&d.terminal===null?d.reynolds:null));
  });
}

export function mountMetacentric3D(api){
  const {group,t}=api;
  const b=rig(api,'metacentric');
  const {p,box,ball,rod,shellTank,piece,preset,gauges,fit,slider,finish}=b;
  const tank=piece(-.46,.35,.63);
  shellTank(tank,3.22,1.63,.09,1.27,-.08);
  const blue=p.water.clone();
  blue.transparent=true;blue.opacity=.48;blue.depthWrite=false;
  box(tank,blue,3.12,.71,1.53,0,.58,-.08);
  fit('base',tank,[-.66,.29,.50],[-.43,.29,-.28]);

  const hull=piece(1.95,.90,.67);
  const body=box(hull,p.blue,1.29,.39,.70,0,0,0);
  const deck=box(hull,p.aluminum,1.34,.13,.78,0,.23,0);
  const ballast=box(hull,p.brass,.32,.21,.27,0,.62,0);
  rod(hull,p.frame,.042,[0,0,0],[0,1.01,0]);
  const buoyancy=ball(hull,p.teal,.072,0,-.05,.35);
  const centerG=ball(hull,p.brass,.078,0,.24,.36);
  preset(hull,['Khối nổi','Float'],1.00);
  fit('device',hull,[2.36,.58,.70],[-.40,1.16,-.11]);
  const torque=piece(-2.41,1.46,.50);
  box(torque,p.frame,.66,.35,.50,0,.31,0);
  box(torque,p.teal,.49,.19,.07,0,.32,.28);
  rod(torque,p.aluminum,.044,[0,.21,0],[0,-.36,0]);
  preset(torque,['Đo mômen','Torque sensor'],.98);
  fit('meter',torque,[-2.62,1.31,.54],[-2.20,1.41,-.19]);

  const balance=piece(.85,1.74,.67), tilt=piece(-.43,.65,.94);
  box(group,p.frame,.14,1.06,.12,.87,1.91,.71);
  box(balance,p.brass,.36,.23,.25,0,0,.12);
  box(group,p.frame,1.58,.12,.13,-.37,.635,.93);
  box(tilt,p.brass,.33,.24,.25,0,0,.14);
  const setBG=slider('bg',balance,'y',1.46,2.32,[.87,0,.84],t(['Trọng tâm','Center of gravity']));
  const setAngle=slider('angle',tilt,'x',-1.05,.30,[0,.638,1.00],t(['Góc nghiêng','Heel']));
  const displays=gauges([[['Tâm nghiêng GM','Metacentric GM'],'m'],[['Mômen','Torque'],'N·m'],[['Góc đo','Test angle'],'°']]);
  return finish((s,d,progress,settled)=>{
    const width=.74+d.width*1.19, draft=.17+d.draft*.47;
    body.scale.set(width,.23+draft,.75);
    body.position.y=.115-draft/2;
    deck.scale.x=width+.07;
    deck.position.y=.23;
    buoyancy.position.y=-draft*.52;
    centerG.position.y=buoyancy.position.y+d.bg*1.89;
    ballast.position.y=.34+d.bg*1.89;
    balance.visible=tilt.visible=s.fitted.device;
    setBG(s);setAngle(s);
    const initial=s.angle;
    const deflection=clamp(initial+d.torque*.82*progress,-12,12);
    hull.rotation.z=s.fitted.device?-deflection*Math.PI/180:0;
    const result=settled?fluidVesselReading('metacentric',d):null;
    displays[0](result?.gmM??null);
    displays[1](result?.torqueNM??null);
    displays[2](result?.angleDeg??null);
  });
}
