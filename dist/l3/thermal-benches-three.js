import {thermalTools,benchView,clamp} from './thermal-three-tools.js?v=104';
import {calorimetryProfile} from './calorimetry-practice.js?v=104';
import {instrumentDisplays} from './thermal-bars-practice.js?v=104';
import {observeTemperatureProcess} from './temperature-process-practice.js?v=104';

export function mountCalorimetry3D(context) {
  const {group,getState,dispatch,tag}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,label,piece,plate,probe,display,vessel,liquid,ruler,text,fmt}=b;
  const action=(type,extra)=>dispatch({type,...extra});
  const kettle=piece(0,0,-.05);
  const baseY=.43,topY=2.46,atDepth=mm=>topY-mm*(topY-baseY)/160;
  vessel(kettle,.89,baseY,topY);
  tube(kettle,p.frame,.98,.17,0,baseY,0);
  tube(kettle,p.aluminum,.93,.075,0,baseY+.11,0);
  ring(kettle,p.copper,.93,0,topY,0);
  ruler(1.08,baseY+.04,.77,[160,120,80,40,0],.49,'mm');
  const lowerColor=p.water.clone();
  const upperColor=p.amber.clone();
  const lower=liquid(kettle,.84,lowerColor);
  const upper=liquid(kettle,.84,upperColor);
  const cups=[
    {key:'cool',x:-2.48,color:p.blue,name:text('Cốc mát','Cool water')},
    {key:'warm',x:2.48,color:p.red,name:text('Cốc ấm','Warm water')}
  ].map(({key,x,color,name})=>{
    const cup=piece(x,.28,.61);
    vessel(cup,.47,.05,.95,{lip:color});
    for(const [bottom,top] of [[.37,.72],[.37,.37],[.72,.72]]){
      rod(cup,color,.045,[.43,bottom,0],[bottom!==top?.76:.44,top,0]);
    }
    box(cup,color,.14,.45,.13,.69,.53,0);
    label(cup,name,0,.55,.48,.88,.20);
    const fill=liquid(cup,.433,color);
    b.install(cup,'mix:'+key,()=>[0,2.22],()=>action('pour',{source:key}),
      ()=>cup.position.set(x,.28,.61),()=>action('wrong-drop'),.97);
    tag?.(cup,()=>getState()[key+'Poured']?text('Đã rót','Poured'):' '+fmt(getState()[key+'Ml'])+' mL',{priority:1,anchor:[0,1.0,0]});
    return {key,fill,cup};
  });
  const thermometer=probe(null,'T',0,3.00,.12);
  const needle=rod(thermometer.node,p.aluminum,.039,[0,.09,0],[0,-.65,0]);
  const thermometerDisplay=display('T',-1.93,2.72,.75,thermometer.node,1.37,3);
  const clock=display(text('Thời gian','Elapsed'),2.24,2.18,.81,null,1.33);
  const stir=plate('mix:stir',1.95,1.59,1.04,'Khuấy 10 s','Stir 10 s',()=>action('stir'),1.25,p.copper);
  plate('mix:wait',-1.95,1.56,1.04,'Chờ 10 s','Wait 10 s',()=>action('wait'),1.25,p.blue);
  rod(group,p.frame,.054,[-.43,baseY,.16],[-.43,3.14,.16]);
  rod(group,p.frame,.048,[-.43,3.13,.16],[.11,3.13,.16]);
  function moveProbe(y) {
    return clamp(Math.round((topY+.65-y)/(topY-baseY)*160),0,152);
  }
  b.move(thermometer.node,'mix:probe',{
    preview(delta,start){paint({...getState(),depthMm:moveProbe(start.y+delta.y)});},
    release(delta,start){action('move-probe',{depthMm:moveProbe(start.y+delta.y)});},
    paint:()=>paint(getState())
  });
  function paint(state) {
    const profile=calorimetryProfile(state);
    const border=atDepth(profile.boundaryMm),surface=atDepth(profile.surfaceMm);
    const blend=Math.min(1,(profile.differenceC??0)/32);
    lowerColor.color.copy(p.water.color);
    upperColor.color.copy(p.water.color).lerp(p.amber.color,blend*.84);
    lower(baseY,border);
    upper(border,surface);
    thermometer.node.position.y=atDepth(state.depthMm)+.65;
    needle.material=profile.probeC===null?p.aluminum:p.copper;
    thermometerDisplay(profile.probeC===null?'—':fmt(Math.round(profile.probeC*10)/10)+' °C');
    clock(fmt(profile.elapsedS)+' s');
    stir.material=profile.differenceC!==null&&profile.differenceC<=.2?p.green:p.copper;
    for(const {key,fill} of cups)fill(.11,state[key+'Poured']?.11:.12+.75*state[key+'Ml']/175);
  }
  return {paint,view:{position:[.55,5.12,11.68],target:[0,1.64,.14]}};
}

const rodSlots={
  thermalexpansion:[
    ['jacket','Áo nhiệt','Heating jacket',-.62,1.12,-2.36,.44],
    ['thermometer','T','T',-.69,1.92,-2.56,2.03],
    ['gauge','ΔL','ΔL',1.99,1.30,2.63,.50]
  ],
  heattransfer:[
    ['hotPlate','Mâm nóng','Hot block',-2.10,1.09,-2.71,.55],
    ['coldPlate','Mâm lạnh','Cold block',2.10,1.09,2.71,.55],
    ['hotProbe','T nóng','Hot T',-1.32,1.91,-2.66,2.00],
    ['coldProbe','T lạnh','Cold T',1.32,1.91,2.63,2.00],
    ['heatMeter','Φ','Φ',.12,1.88,.13,2.75]
  ]
};

function mountRod(context,id) {
  const {group,getState,dispatch,tag}=context;
  const b=thermalTools(context);
  const {p,box,tube,ring,label,piece,plate,probe,dial,display,text,fmt}=b;
  const expanding=id==='thermalexpansion';
  const prefix=expanding?'expansion':'conduction';
  const action=(type,extra)=>dispatch({type,...extra});
  const fit=(tool,slot=tool)=>action('fit',{tool,slot});
  const bar=piece(0,.46,.61);
  const metal=tube(bar,p.copper,.143,1,0,0,0);
  metal.rotation.z=Math.PI/2;
  const u=expanding?.135:.150;
  for(const side of [-1,1]){
    box(group,p.frame,.23,.78,.67,side*1.34,.66,-.11);
    const bearing=ring(group,p.brass,.205,side*1.34,1.11,-.11);
    bearing.rotation.y=Math.PI/2;
    box(group,p.dark,.50,.091,.91,side*1.34,.27,-.11);
  }
  b.install(bar,prefix+':bar',()=>getState().mounted.bar?[0,.46]:[0,1.11],
    ()=>fit('bar'),()=>paint(getState()),()=>fit('bar',''),.70);
  tag?.(bar,()=>text('Thanh','Bar')+' '+fmt(getState().lengthCm/100)+' m',{priority:1,anchor:[0,.20,0]});
  const power=dial(prefix+':power',text('Nguồn nhiệt','Thermal power'),-1.24,.54,1.38,()=>action('power'));
  const sample=plate(prefix+':sample',1.34,.56,1.35,'Lấy mẫu','Take reading',()=>action('sample'),1.42);
  const timer=expanding
    ?plate(prefix+':zero',.20,.54,1.39,'Chỉnh 0','Zero dial',()=>action('zero'),1.12,p.blue)
    :plate(prefix+':timer',.20,.54,1.39,'Bấm giờ','Start timer',()=>action('start-window'),1.17,p.blue);
  const clock=expanding?null:display('t',-1.72,2.7,.74,null,1.12);
  const instruments=rodSlots[id].map(([key,vi,en,x,y,restX,restY])=>{
    let node,face,out;
    if(key==='jacket') {
      node=piece();
      face=tube(node,p.glass,.34,1.30,0,0,0,true);
      face.rotation.z=Math.PI/2;
      box(node,p.red,1.30,.14,.30,0,-.24,.04);
      label(node,text(vi,en),0,-.22,.21,1.18,.12);
    } else if(key.endsWith('Plate')) {
      node=piece();
      const warm=key==='hotPlate';
      face=box(node,warm?p.red:p.blue,.77,.70,.76,0,0,0);
      for(let index=-2;index<=2;index++)box(node,p.aluminum,.67,.028,.032,0,index*.103,.393);
      label(node,text(vi,en),0,.01,.414,.72,.17,true);
    } else if(key==='gauge') {
      const indicator=dial(null,'ΔL',0,0,0,null,p.white);
      node=indicator.node;
      face=indicator.knob;
      box(node,p.frame,.08,.42,.1,-.04,-.23,0);
      tube(node,p.copper,.048,.34,-.36,-.19,-.01).rotation.z=Math.PI/2;
      out=display('ΔL',2.40,2.36,.72,node,1.41,3);
    } else {
      node=probe(null,text(vi,en),0,0,0).node;
      out=display(text(vi,en),x*1.72,2.45,.69,node,1.10,3);
    }
    const points=state=>state.mounted[key]?[x,y,-.11]:[restX,restY,.42];
    const opposite=()=>{
      const coordinates=points({...getState(),mounted:{[key]:!getState().mounted[key]}});
      return coordinates.slice(0,2);
    };
    b.install(node,prefix+':'+key,opposite,()=>fit(key),()=>paint(getState()),()=>fit(key,''));
    return {key,node,points,face,out};
  });
  const colorSteady=p.copper.clone(),shadeHot=0xff7c2f,shadeCold=0x508fc2;
  metal.material=colorSteady;
  function paint(state) {
    const values=instrumentDisplays(id,state);
    const mounted=state.mounted;
    bar.position.set(0,mounted.bar?1.11:.46,mounted.bar?-.11:.61);
    const extension=expanding?values.gauge?.[0]??0:0;
    metal.scale.set(u,state.mounted.bar?2.97+state.lengthCm/(expanding?310:125)+Math.min(.58,extension*.065):3.53,u);
    colorSteady.color.setHex(state.powered?shadeHot:0xd79147);
    power.knob.material=state.powered?p.green:p.brass;
    sample.material=state.sampled?p.green:p.teal;
    timer.material=state.zeroed||state.timing?p.green:p.blue;
    clock?.(state.elapsedS+' s');
    for(const instrument of instruments){
      const {key,node,points,face,out}=instrument;
      node.position.set(...points(state));
      const value=values[key];
      if(out)out(mounted[key]&&value?fmt(Number(value[0].toFixed(value[2])))+' '+value[1]:'—');
      if(key==='gauge')face.rotation.y=extension*.42;
      if(key==='jacket')face.material=state.powered?p.brass:p.glass;
      if(key.endsWith('Plate')){
        if(!face.userData.colorPrivate){
          face.material=face.material.clone();
          face.userData.colorPrivate=true;
        }
        face.material.color.setHex(state.powered?(key==='hotPlate'?shadeHot:shadeCold):key==='hotPlate'?0xc65341:0x2d88c6);
      }
    }
  }
  return {paint,view:benchView};
}

export const mountThermalExpansion3D = context => mountRod(context,'thermalexpansion');
export const mountHeatTransfer3D = context => mountRod(context,'heattransfer');

function mountTemperature(context,id) {
  const {group,getState,dispatch,tag}=context;
  const b=thermalTools(context);
  const {p,box,tube,ring,rod,piece,plate,probe,display,vessel,liquid,label,text,fmt}=b;
  const ice=id==='phasechange',prefix=ice?'melt':'cooling';
  const action=(type,extra)=>dispatch({type,...extra});
  const fit=(tool,slot=tool)=>action('fit',{tool,slot});
  const bathX=ice?0:1.72,cupX=ice?0:-.55;
  const sampleCup=piece(-2.38,.31,.44);
  vessel(sampleCup,.64,.03,1.22);
  const fluid=p.water.clone();
  const fluidFill=liquid(sampleCup,.59,fluid);
  const cubes=Array.from({length:6},(_,index)=>{
    const cube=box(sampleCup,p.white,.27,.26,.25,(index%3-1)*.29,.24+Math.floor(index/3)*.24,(index%2-.5)*.34);
    cube.rotation.y=index*.47;
    return cube;
  });
  const fixture=piece(bathX,.34,.14);
  const fixtureTool=ice?'heater':'ambientBath';
  if(ice){
    tube(fixture,p.frame,.77,.18,0,.07,0);
    const coil=ring(fixture,p.copper,.59,0,.21,0);
    coil.scale.y=.70;
    for (const x of [-.28,0,.28])rod(fixture,p.red,.047,[x,.17,-.38],[x,.17,.37]);
  } else {
    vessel(fixture,.94,.08,.86);
    liquid(fixture,.90,p.blue)(.13,.57);
    label(fixture,text('Bể làm nguội','Cooling bath'),0,.67,.958,1.58,.17);
  }
  const lidRest=[2.48,1.65,.30];
  const lid=piece(...lidRest);
  tube(lid,p.aluminum,.67,.098,0,0,0);
  ring(lid,p.frame,.092,0,.059,0);
  tube(lid,p.brass,.078,.074,-.46,.08,0);
  const stock=piece(-2.66,1.83,.18);
  const stockColor=ice?p.white:p.amber;
  vessel(stock,.45,.04,.65,{lip:stockColor});
  if(ice){
    for(const x of [-.20,0,.20])box(stock,stockColor,.19,.22,.25,x,.23,.10).rotation.y=x*3;
  } else liquid(stock,.40,stockColor)(.10,.49);
  label(stock,text(ice?'Nước đá':'Mẫu nóng',ice?'Ice':'Warm sample'),0,.42,.46,.85,.185,true);
  const thermometer=probe(null,'T',-2.66,2.77,.17);
  const stand=piece(0,.22,-.35);
  for(const x of [-.63,.63])box(stand,p.frame,.20,.11,1.13,x,0,0);
  rod(group,p.frame,.048,[-1.07,.24,-.32],[-1.07,2.75,-.32]);
  rod(group,p.frame,.043,[-1.07,2.74,-.32],[.12,2.74,-.32]);
  const T=display('T',-.96,2.83,.70,thermometer.node,1.28,3);
  const status=display(ice?'Q':'ΔT',2.54,2.42,.69,null,1.46);
  const elapsed=display('t',1.38,2.88,.64,fixture,1.24,2);
  const mountedX=state=>!ice&&state.phase!=='setup'?bathX:cupX;
  const mountedY=state=>!ice&&state.phase!=='setup'?.54:.36;
  function nextCup(state){return state.fitted.vessel?[mountedX(state),mountedY(state),.16]:[-2.38,.31,.44];}
  b.install(stock,prefix+':sample-stock',()=>[cupX,1.15],()=>fit('sample'),
    ()=>paint(getState()),()=>fit('sample',''),1.05);
  b.install(lid,prefix+':lid',()=>[cupX,1.56],()=>fit('lid'),()=>paint(getState()),()=>fit('lid',''),.64);
  b.install(fixture,prefix+':fixture',()=>[bathX,.34],()=>fit(fixtureTool),
    ()=>paint(getState()),()=>fit(fixtureTool,''),.76);
  b.move(sampleCup,prefix+':vessel',{
    tap(){fit('vessel');},
    preview(delta,start){sampleCup.position.copy(start).add(delta);},
    release(delta,start){
      const current=getState(),x=start.x+delta.x;
      if(!current.fitted.vessel&&Math.abs(x-cupX)<.68)fit('vessel');
      else if(!ice&&current.fitted.vessel&&Math.abs(x-bathX)<.69)action('start');
      else fit('vessel','');
    },
    paint:()=>paint(getState())
  });
  b.move(thermometer.node,prefix+':probe',{
    tap(){action('probe',{position:getState().probe==='sample'?'out':'sample'});},
    preview(delta,start){thermometer.node.position.copy(start).add(delta);},
    release(delta,start){
      const x=Math.abs(start.x+delta.x-mountedX(getState()));
      const position=x<.28?'sample':x<.76?'wall':'out';
      action('probe',{position});
    },
    paint:()=>paint(getState())
  });
  const start=plate(prefix+':start',ice?-1.21:-2.67,ice?1.74:1.53,1.15,ice?'Gia nhiệt':'Đưa vào bể',ice?'Heat':'Transfer to bath',
    ()=>action('start'),1.36,p.red);
  plate(prefix+':clock',-.65,.52,1.47,'Đồng hồ','Clock',()=>action('clock'),1.27,p.blue);
  plate(prefix+':step',.71,.52,1.47,ice?'+5 s':'+1 s',ice?'+5 s':'+1 s',()=>action('advance',{step:'coarse'}),.85,p.blue);
  plate(prefix+':read',2.42,.55,1.46,'Lấy mẫu','Take reading',()=>action('sample'),1.38);
  tag?.(start,()=>getState().phase==='setup'?text(ice?'Gia nhiệt':'Đưa vào bể',ice?'Heat':'Into bath'):null,{priority:1});
  function paint(state){
    const observed=observeTemperatureProcess(id,state);
    const temperature=ice?observed.temp:observed.temperature;
    const [x,y,z]=nextCup(state);
    sampleCup.position.set(x,y,z);
    lid.position.set(...(state.fitted.lid?[x,y+1.27,z]:lidRest));
    fixture.position.set(state.fitted[fixtureTool]?bathX:2.57,.34,ice?-.04:-.27);
    stock.position.set(-2.66,1.82,.12);
    stock.visible=!state.fitted.sample || state.phase==='setup';
    thermometer.node.position.set(...(state.probe==='out'?[-2.66,2.77,.17]:[x+(state.probe==='wall'?.57:0),y+1.54,z]));
    const melted=ice?observed.melted:1;
    for(const cube of cubes){
      cube.visible=state.fitted.sample&&ice&&melted<1;
      cube.scale.setScalar(.27*Math.max(.001,1-melted)**(1/3));
    }
    const amount=ice?.62*melted:.70;
    fluid.color.copy(p.water.color).lerp(p.amber.color,clamp((temperature-30)/60,0,1)*.65);
    fluidFill(.085,state.fitted.sample?.085+amount:.085);
    T(state.probe==='sample'?fmt(Number(temperature.toFixed(2)))+' °C':'—');
    elapsed(fmt(observed.t)+' s');
    status(state.phase==='setup'?'—':ice?fmt(observed.heat)+' J':fmt(Number(observed.difference.toFixed(2)))+' °C');
    start.material=state.phase==='setup'?p.red:p.green;
  }
  return {paint,view:{position:[.59,4.98,11.65],target:[0,1.62,.16]}};
}

export const mountPhaseChange3D = context => mountTemperature(context,'phasechange');
export const mountCooling3D = context => mountTemperature(context,'newton_cooling');
