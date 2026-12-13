import {engineConfig,engineControl,engineLinks,observeEngine,traceEngine} from './engine-cycle-practice.js?v=108';
import {thermalTools,clamp} from './thermal-three-tools.js?v=123';

function mountEngineThree(context,id){
  const {group,getState,dispatch,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,label,digits,plate,piece,probe,text}=b;
  const model=engineConfig(id),diesel=id==='diesel_cycle',stirling=id==='stirling_regenerator';
  const left=-1.76,full=3.34,y=1.32,z=-.15;
  const position=volumeL=>left+volumeL*full/3;
  const tr=(value,n)=>value.toLocaleString(t(['vi-VN','en-US']),{
    minimumFractionDigits:n,maximumFractionDigits:n
  });
  const act=(type,extra)=>dispatch({type,...extra});
  const bore=piece();
  tube(bore,p.glass,.48,full,left+full/2,y,z,true).rotation.z=Math.PI/2;
  tube(bore,p.frame,.48,.13,left-.02,y,z).rotation.z=Math.PI/2;
  for(const x of [left,position(3)])ring(bore,p.aluminum,.49,x,y,z).rotation.set(0,Math.PI/2,0);
  for(const x of [left+.28,position(3)-.16]){
    box(group,p.frame,.18,.72,.48,x,.61,z);
    box(group,p.aluminum,.42,.10,.70,x,.28,z);
  }
  const gasPaint=p.blue.clone();
  const gas=tube(bore,gasPaint,.419,full,left+full/2,y,z);
  gas.rotation.z=Math.PI/2;
  box(group,p.frame,full+.20,.19,.12,left+full/2,.85,.41);
  for(let step=0;step<=12;step++){
    const x=left+full*step/12;
    box(group,p.aluminum,.015,step%4===0?.075:.045,.013,x,.885,.4805);
    if(step%4===0)label(group,String(step/4)+' L',x,.806,.478,.28,.080,true);
  }
  const parkPiston=[2.48,.93,.65],piston=piece(...parkPiston);
  tube(piston,p.aluminum,.41,.105,0,0,0).rotation.z=Math.PI/2;
  rod(piston,p.aluminum,.057,[.04,0,0],[.62,0,0]);
  rod(piston,p.frame,.090,[.64,-.20,0],[.64,.20,0]);
  rod(piston,p.brass,.087,[.64,0,-.25],[.64,0,.25]);
  box(group,p.frame,.40,.19,.51,2.62,.39,.62);

  const dock=[-1.37,2.18,z],parkProbe=[-2.56,2.05,.16];
  const heads=probe(null,'p · V · T',...parkProbe);
  ring(group,p.brass,.094,dock[0],1.79,z);
  rod(group,p.copper,.055,[dock[0],1.73,z],[dock[0],1.87,z]);
  b.install(heads.node,'engine:probes',()=>getState().probes?parkProbe:dock,
    ()=>act('fit',{part:'probes'}),()=>paint(getState()),()=>act('placement'),.53);

  const jacket=piece(-.91,y,z);
  const jacketPaint=b.transparent(0xe2a955,.35);
  tube(jacket,jacketPaint,.56,1.34,0,0,0,true).rotation.z=Math.PI/2;
  for(const x of [-.69,.69])ring(jacket,p.brass,.56,x,0,0).rotation.set(0,Math.PI/2,0);
  const contactPoint=[-.82,y,z];
  const sources=[
    {side:'hot',x:-2.80,body:p.red,title:stirling?text('Nguồn nóng','Hot reservoir'):text('Bộ cấp nhiệt','Heater')},
    {side:'cold',x:2.78,body:p.blue,title:stirling?text('Nguồn lạnh','Cold reservoir'):text('Bộ thải nhiệt','Cooler')}
  ].map(({side,x,body,title})=>{
    const home=[x,.83,-.42];
    const station=piece(...home);
    box(station,p.frame,1.14,1.05,.92,0,0,0);
    box(station,body,.97,.66,.08,0,.09,.46);
    for(const band of [-.33,-.13,.07,.27])box(station,p.frame,.64,.033,.025,0,band+.11,.512);
    box(station,p.aluminum,.14,.13,.12,x<0?.45:-.45,.18,.51);
    label(station,title,0,-.32,.519,1.11,.15,true);
    let reading;
    if(stirling)reading=digits(station,0,.29,.522,.73,.15,true);
    const link=rod(group,body,.047,[home[0],.83,.01],[contactPoint[0],contactPoint[1]-.14,.22]);
    b.install(station,'engine:'+side,()=>getState().link===side?home:contactPoint,
      ()=>act('link',{link:side}),()=>paint(getState()),()=>act('placement'),.89);
    return {side,body,station,home,link,reading};
  });
  const moduleKey=stirling?'regenerator':'insulated';
  const modulePark=[-.94,.56,1.17],moduleBody=piece(...modulePark);
  const moduleColor=stirling?p.copper:p.amber;
  box(moduleBody,p.frame,1.30,.41,.49,0,0,0);
  box(moduleBody,moduleColor,1.20,.30,.44,0,.09,0);
  for(const x of [-.48,-.29,-.09,.10,.30,.48]){
    box(moduleBody,p.aluminum,.024,.19,.033,x,.13,.231);
  }
  label(moduleBody,t(engineLinks[moduleKey]),0,-.10,.26,1.20,.14,true);
  b.install(moduleBody,'engine:'+moduleKey,()=>getState().link===moduleKey?modulePark:contactPoint,
    ()=>act('link',{link:moduleKey}),()=>paint(getState()),()=>act('placement'),.72);
  const thermalLine=rod(group,moduleColor,.036,[modulePark[0],.59,modulePark[2]],[contactPoint[0],1.04,.38]);

  const stop=piece(.88,.71,.96);
  box(stop,p.frame,.39,.31,.44,0,0,0);
  const stopPin=box(stop,p.brass,.25,.125,.45,0,.20,.019);
  label(stop,text('Chốt V','V lock'),0,-.035,.23,.48,.105,true);
  b.tap(stop,'engine:lock',()=>act('lock'));
  let load;
  if(diesel){
    const parked=[2.18,.65,1.03],installed=[2.30,1.74,-.24];
    const node=piece(...parked);
    tube(node,p.charcoal,.24,.37,0,0,0);
    ring(node,p.aluminum,.234,0,.16,0);
    box(node,p.brass,.24,.10,.17,0,.23,0);
    label(node,text('Tải áp suất','Pressure load'),0,-.04,.246,.65,.13,true);
    b.install(node,'engine:load',()=>getState().loaded?parked:installed,
      ()=>act('load'),()=>paint(getState()),()=>act('placement'),.67);
    load={node,parked,installed};
  }
  const transfer=plate('engine:transfer',.14,.43,1.86,'Trao đổi nhiệt','Transfer heat',
    ()=>act('stroke',{direction:'transfer'}),1.38,p.amber);
  const read=plate('engine:read',2.64,.44,1.85,'Đọc chu trình','Read cycle',()=>act('sample'),1.35);
  plate('engine:reset',-2.56,.44,1.85,'Đặt lại','Reset cycle',()=>act('reset'),1.08,p.blue);

  for(const x of [-1.34,1.34]){
    box(group,p.aluminum,.46,.10,.68,x,.25,-.91);
    box(group,p.frame,.13,2.50,.14,x,1.51,-.91);
  }
  box(group,p.frame,4.80,.13,.16,0,2.71,-.55);
  const values=[
    {key:'temperatureK',name:'T',x:-1.65,decimals:1,suffix:' K'},
    {key:'pressureKPa',name:'p',x:0,decimals:2,suffix:' kPa'},
    {key:'volumeL',name:'V',x:1.65,decimals:3,suffix:' L'}
  ].map(({key,name,x,decimals,suffix})=>{
    box(group,p.frame,1.50,.43,.17,x,2.76,.25);
    box(group,p.frame,.16,.13,.76,x,2.70,-.22);
    label(group,name,x,2.871,.341,1.35,.107,true);
    const render=digits(group,x,2.713,.342,1.33,.192,true,name);
    return {key,decimals,suffix,render};
  });
  let preview;
  const correctMotion=(step,direction,state)=>step?.direction===direction&&step.link===state.link&&
    state.probes&&!state.locked&&(step.kind==='isobaric'?state.loaded:!state.loaded);
  function finishPiston(){
    preview=undefined;
    paint(getState());
  }
  b.move(piston,'engine:piston',{
    tap(){if(!getState().piston)act('fit',{part:'piston'});},
    preview(delta,start){
      const state=getState();
      if(!state.piston){
        piston.position.copy(start).add(delta);
        return;
      }
      const step=model.strokes[state.step];
      const direction=delta.x>0?'expand':'compress';
      if(!correctMotion(step,direction,state)){
        preview=undefined;
      }else{
        const result=observeEngine(id,state);
        const trace=traceEngine(id,state,22,result.corners)[state.step];
        const reach=Math.abs(position(trace.at(-1).volumeL)-position(trace[0].volumeL));
        preview=trace[Math.round(clamp(Math.abs(delta.x)/Math.max(.24,reach),0,1)*(trace.length-1))];
      }
      paint(state);
    },
    release(delta,start){
      const state=getState();
      preview=undefined;
      if(!state.piston){
        if(Math.hypot(start.x+delta.x-position(3),start.y+delta.y-y)<.75)act('fit',{part:'piston'});
        else act('placement');
      }else if(Math.abs(delta.x)>.12){
        act('stroke',{direction:delta.x>0?'expand':'compress'});
      }
    },
    paint:finishPiston
  });
  tag?.(piston,()=>getState().piston?text('Hành trình','Stroke')+' · '+getState().step+'/4':t(engineControl.piston),
    {priority:1,anchor:[.48,.25,0]});
  function paint(state){
    const observation=observeEngine(id,state);
    const current=preview??observation.current;
    const local=state.piston?[position(current.volumeL),y,z]:parkPiston;
    piston.position.set(...local);
    heads.node.position.set(...(state.probes?dock:parkProbe));
    const span=Math.max(.06,position(current.volumeL)-left-.05);
    gas.position.x=left+span/2;
    gas.scale.y=span;
    gas.visible=state.piston;
    const min=Math.min(...observation.corners.map(item=>item.temperatureK));
    const max=Math.max(...observation.corners.map(item=>item.temperatureK));
    gasPaint.color.copy(p.blue.color).lerp(p.red.color,clamp((current.temperatureK-min)/(max-min),0,1)*.74);
    jacket.visible=state.link!=='none';
    const mountedColor=state.link==='hot'?p.red:state.link==='cold'?p.blue:moduleColor;
    jacketPaint.color.copy(mountedColor.color);
    thermalLine.visible=state.link===moduleKey;
    for(const {side,station,home,link,reading} of sources){
      station.position.set(...home);
      link.visible=state.link===side;
      if(reading)reading(tr(state[side==='hot'?'hotK':'coldK'],0)+' K');
    }
    moduleBody.position.set(...modulePark);
    stopPin.material=state.locked?p.red:p.brass;
    stopPin.position.y=state.locked?.12:.20;
    if(load)load.node.position.set(...(state.loaded?load.installed:load.parked));
    const step=model.strokes[state.step];
    transfer.material=step?.direction==='transfer'?p.amber:p.teal;
    read.material=state.step===model.strokes.length?p.green:p.teal;
    for(const {key,decimals,suffix,render} of values){
      render(state.piston&&state.probes?tr(current[key],decimals)+suffix:'—');
    }
  }
  return {paint,view:{position:[.50,4.85,11.2],target:[0,1.44,.20]}};
}

export const mountOtto3D=context=>mountEngineThree(context,'otto_cycle');
export const mountDiesel3D=context=>mountEngineThree(context,'diesel_cycle');
export const mountStirling3D=context=>mountEngineThree(context,'stirling_regenerator');
