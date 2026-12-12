import {observePressureCell,pressureCellConfig,pressureCellTools} from './pressure-cell-practice.js?v=110';
import {thermalTools,clamp} from './thermal-three-tools.js?v=104';

function mountPressureCellThree(context,id){
  const {group,getState,dispatch,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,ball,label,digits,plate,piece,text}=b;
  const vapor=id==='vapor_pressure';
  const locale=t(['vi-VN','en-US']);
  const fixed=(value,digits)=>Number(value.toFixed(digits)).toLocaleString(locale,{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  });
  const act=(type,fields)=>dispatch({type,...fields});
  const fittings=[];
  const install=(key,park,dock,node)=>{
    const click=()=>act('fit',{tool:key});
    b.install(node,'cell:'+key,()=>getState().installed[key]?park:dock,
      click,()=>paint(getState()),()=>act('placement'),.76);
    fittings.push({key,node,park,dock});
  };
  const title=(node,key,y,z,w)=>label(node,t(pressureCellTools[key]),0,y,z,w,.14,true);
  const cy=1.35,cz=-.26,left=-1.75,full=3.28;
  const position=value=>left+full*value/2;
  box(group,p.frame,4.84,.17,1.27,0,.35,-.24);
  box(group,p.aluminum,4.69,.07,1.16,0,.47,-.25);
  const bathHome=[-.99,.62,1.13],bathDock=[0,.68,cz],bath=piece(...bathHome);
  const bathColor=p.teal.clone();
  box(bath,p.frame,2.11,.30,1.02,0,0,0);
  box(bath,bathColor,1.96,.19,.97,0,.17,0);
  for(const x of [-.82,-.58,.58,.82])box(bath,p.aluminum,.048,.12,.967,x,.27,0);
  title(bath,'bath',-.022,.532,1.43);
  install('bath',bathHome,bathDock,bath);

  let paintChamber,volumePreview;
  if(vapor){
    const park=[.89,.92,1.0],dock=[.09,1.40,cz],cell=piece(...park);
    tube(cell,p.glass,.61,1.44,0,.16,0,true);
    tube(cell,p.frame,.65,.14,0,-.55,0);
    tube(cell,p.aluminum,.64,.15,0,.88,0);
    for(const h of [-.49,.84])ring(cell,p.aluminum,.61,0,h,0);
    title(cell,'cell',-.44,.634,1.18);
    install('cell',park,dock,cell);
    const pool=tube(cell,p.water,.525,.24,0,-.34,0);
    const globes=[[-.21,.02,.12],[.18,.13,.17],[-.20,.53,-.09],[.09,.39,.20],
      [-.23,.29,.00],[.27,.49,.11],[.20,.67,.02],[.02,.63,.29]].map(([x,y,z])=>ball(cell,p.teal,.036,x,y,z));
    const vialHome=[-2.66,.82,.90],vialDock=[1.21,1.55,-.40],vial=piece(...vialHome);
    tube(vial,p.blue,.23,.41,0,0,0);
    tube(vial,p.aluminum,.12,.15,0,.26,0);
    title(vial,'liquid',-.13,.25,.67);
    install('liquid',vialHome,vialDock,vial);
    const valve=b.dial('cell:valve',text('Van','Valve'),-.76,1.97,.35,()=>act('valve'),p.copper);
    const pipeline=rod(group,p.copper,.037,[-.76,1.97,.30],[-.16,2.12,cz]);
    const pump=piece(-2.68,1.83,-.26);
    box(pump,p.frame,.98,.61,.75,0,0,0);
    tube(pump,p.teal,.24,.62,0,.25,0).rotation.z=Math.PI/2;
    ring(pump,p.aluminum,.23,-.26,.25,0).rotation.set(0,Math.PI/2,0);
    label(pump,text('Hút khí','Purge air'),0,-.12,.391,.90,.13,true);
    b.tap(pump,'cell:purge',()=>act('purge'));
    const vacuum=rod(group,p.aluminum,.040,[-2.21,1.92,.22],[-.91,1.97,.32]);
    paintChamber=(state,observation)=>{
      pool.visible=state.installed.liquid;
      for(const [index,globe] of globes.entries()){
        globe.visible=state.running&&index<Math.max(1,Math.round(clamp(observation.pressure/130,0,1)*globes.length));
      }
      valve.knob.rotation.z=state.valveOpen?0:Math.PI/2;
      pipeline.visible=state.installed.cell;
      vacuum.visible=state.purged;
    };
  }else{
    const park=[-.80,.87,1.0],dock=[0,cy,cz],cell=piece(...park);
    tube(cell,p.glass,.46,full,left+full/2,0,0,true).rotation.z=Math.PI/2;
    tube(cell,p.frame,.48,.12,left,0,0).rotation.z=Math.PI/2;
    for(const x of [left,position(2)])ring(cell,p.aluminum,.48,x,0,0).rotation.set(0,Math.PI/2,0);
    install('cell',park,dock,cell);
    const gasMaterial=p.blue.clone();
    const gas=tube(cell,gasMaterial,.407,full,left+full/2,0,0);
    gas.rotation.z=Math.PI/2;
    const pistonPark=[2.42,.93,.72],piston=piece(...pistonPark);
    tube(piston,p.aluminum,.41,.10,0,0,0).rotation.z=Math.PI/2;
    rod(piston,p.aluminum,.054,[.03,0,0],[.62,0,0]);
    rod(piston,p.frame,.082,[.64,-.17,0],[.64,.17,0]);
    rod(piston,p.brass,.069,[.64,0,-.23],[.64,0,.51]);
    const handle=piece(...pistonPark);
    box(handle,p.brass,.29,.35,.18,.64,.08,.56);
    const progress=x=>Number(clamp((x-left)/full*2,.15,2).toFixed(2));
    b.move(handle,'cell:piston',{
      tap(){if(!getState().running)act('fit',{tool:'piston'});},
      preview(delta,start){
        const state=getState();
        if(!state.installed.piston){
          piston.position.copy(start).add(delta);
          handle.position.copy(piston.position);
        }
        else{
          volumePreview=progress(start.x+delta.x);
          paint(state);
        }
      },
      release(delta,start){
        if(getState().installed.piston)act('setting',{key:'volume',value:progress(start.x+delta.x)});
        else if(Math.hypot(start.x+delta.x-position(2),start.y+delta.y-cy)<.74)act('fit',{tool:'piston'});
        else act('placement');
      },
      paint(){volumePreview=undefined;paint(getState());}
    });
    tag?.(handle,()=>getState().installed.piston?'Vₘ · '+fixed(volumePreview??getState().volume,2)+' L/mol':t(pressureCellTools.piston),
      {priority:1,anchor:[.64,.25,.56]});
    box(group,p.frame,3.48,.18,.11,left+full/2,.94,.33);
    for(let index=0;index<=8;index++){
      const value=index/4;
      const x=position(value);
      box(group,p.aluminum,.017,index%2===0?.076:.041,.02,x,.97,.395);
      if(index%2===0)label(group,String(value),x,.889,.391,.29,.086,true);
    }
    paintChamber=state=>{
      const volume=volumePreview??state.volume;
      const x=position(volume);
      piston.position.set(...(state.installed.piston?[x,cy,cz]:pistonPark));
      handle.position.copy(piston.position);
      gas.visible=state.installed.piston;
      const gap=x-left-.04;
      gas.position.x=left+gap/2;
      gas.scale.y=gap;
      gasMaterial.color.copy(p.blue.color).lerp(p.red.color,clamp((2-volume)/1.85,0,1)*.75);
    };
  }
  const probeHome=[-2.70,2.30,.11],probeDock=[vapor?.56:-1.00,2.07,.42];
  const gauge=b.probe(null,'p · T',...probeHome);
  install('probe',probeHome,probeDock,gauge.node);
  const mountRail=piece(0,.93,.96);
  box(mountRail,p.frame,1.26,.13,.13,0,0,0);
  box(mountRail,p.aluminum,1.08,.024,.020,0,.025,.077);
  label(mountRail,text('Nhiệt độ bể','Bath setpoint'),0,-.109,.08,1.16,.102,true);
  const knob=piece(0,.93,.96);
  box(knob,p.brass,.17,.16,.20,0,0,.084);
  const {min,max,step}=pressureCellConfig(id).inputs.temperature;
  const slider=value=>-.49+(value-min)/(max-min)*.98;
  const fromSlider=x=>min+step*Math.round(clamp((x+.49)/.98,0,1)*((max-min)/step));
  let heatPreview;
  b.move(knob,'cell:temperature',{
    preview(delta,start){heatPreview=fromSlider(start.x+delta.x);paint(getState());},
    release(delta,start){act('setting',{key:'temperature',value:fromSlider(start.x+delta.x)});},
    paint(){heatPreview=undefined;paint(getState());}
  });
  const start=plate('cell:start',-2.62,.43,1.79,'Bật bể','Switch on bath',()=>act('start'),1.17,p.green);
  plate('cell:wait',-.90,.43,1.79,'Chờ một bước','Wait one step',()=>act('wait'),1.23,p.brass);
  const read=plate('cell:read',.89,.43,1.79,'Đọc áp kế','Read gauges',()=>act('sample'),1.17);
  plate('cell:reset',2.55,.43,1.79,'Đặt lại','Reset trial',()=>act('reset'),1.11,p.blue);
  for(const x of [-1.48,1.48]){
    box(group,p.aluminum,.43,.11,.54,x,.28,-.96);
    box(group,p.frame,.14,2.43,.17,x,1.51,-.97);
  }
  box(group,p.frame,5.22,.14,.18,0,2.73,-.58);
  const meterLabels=['T',vapor?'p hơi':'p',vapor?'p/p₀':text('p lí tưởng','Ideal p')];
  const calibrations=meterLabels.map((name,index)=>{
    const x=(index-1)*1.81;
    box(group,p.frame,1.61,.45,.18,x,2.75,.25);
    box(group,p.frame,.16,.14,.80,x,2.71,-.24);
    label(group,name,x,2.862,.347,1.43,.108,true);
    return digits(group,x,2.694,.348,1.41,.191,true,name);
  });
  let waitCopy='0/3';
  const waitMeter=piece(.42,2.12,.52);
  box(waitMeter,p.frame,.63,.24,.14,0,0,0);
  const waitRead=digits(waitMeter,0,0,.079,.57,.15,true);
  if(vapor)tag?.(waitMeter,()=>text('Chờ','Wait')+' · '+waitCopy);
  function paint(state){
    const temperature=heatPreview??state.temperature;
    const observation=observePressureCell(id,state);
    for(const {key,node,park,dock} of fittings)node.position.set(...(state.installed[key]?dock:park));
    bathColor.color.copy(p.teal.color).lerp(p.red.color,clamp((temperature-min)/(max-min),0,1)*.72);
    knob.position.x=slider(temperature);
    paintChamber(state,observation);
    const ready=heatPreview===undefined&&volumePreview===undefined&&state.running&&state.settled===3&&(vapor||observation.stable);
    waitCopy=state.settled+'/3';
    waitRead(waitCopy);
    calibrations[0](ready?fixed(temperature,0)+' K':'—');
    calibrations[1](ready?fixed(observation.pressure,3)+(vapor?' kPa':' bar'):'—');
    calibrations[2](ready?(vapor?fixed(observation.ratio,5):fixed(observation.ideal,3)+' bar'):'—');
    start.material=state.running?p.amber:p.green;
    read.material=state.sampled?p.green:p.teal;
  }
  return {paint,view:{position:[.58,5.2,10.85],target:[0,1.44,.20]}};
}

export const mountVaporPressure3D=context=>mountPressureCellThree(context,'vapor_pressure');
export const mountVanDerWaals3D=context=>mountPressureCellThree(context,'van_der_waals');
