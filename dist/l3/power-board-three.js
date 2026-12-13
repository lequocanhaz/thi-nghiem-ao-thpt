import {workshop} from './electrical-instruments-three.js?v=122';
import {battery_seriesPractice,battery_parallelPractice,max_powerPractice,powerBoards,harnessLabels} from './power-board-practice.js?v=113';

function mountPowerBoard(api,practice){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,label,rack,meter,switchBlock,probes,continuous}=workshop(api);
  const pack=practice.id!=='max_power',loadKey=pack?'resistance':'load';
  const {fields}=powerBoards[practice.id];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const xForCell=index=>-3.29+index*.94;
  rack();

  const packCells=[];
  const harness=[];
  let source,renderSource;
  if(pack){
    box(group,paints.ink,[7.75,.15,1.40],0,.29,-1.26);
    for(let index=0;index<8;index++){
      const x=xForCell(index);
      box(group,paints.frame,[.75,.12,1.16],x,.39,-1.26);
      const cell=groupAt(x,.52,-1.22);
      const body=cylinder(cell,index%2?paints.orange:paints.copper,.235,.91,0,0,0);
      body.rotation.x=Math.PI/2;
      for(const [tail,paint] of [[-.44,paints.red],[.45,paints.silver]]){
        const cap=cylinder(cell,paint,.211,.075,0,0,tail);
        cap.rotation.x=Math.PI/2;
      }
      const tip=cylinder(cell,paints.silver,.103,.074,0,0,-.515);
      tip.rotation.x=Math.PI/2;
      const cellMark=label(cell,0,.239,.08,.41,.28,{size:.64,ink:'#10293c'});
      register(cell,{id:'power-cell-'+index,up:()=>dispatch({type:'cell',index})});
      packCells.push((state)=>{
        const fitted=index<state.cells;
        cell.position.set(x,fitted?.59:.81,fitted?-1.25:-1.45);
        cellMark(String(index+1));
      });
    }
    for(const [key,x] of [['series',-3.04],['parallel',-1.33]]){
      const flip=switchBlock('power-harness-'+key,x,1.92,[harnessLabels[key]],
        ()=>dispatch({type:'harness',value:key}),key==='series'?paints.orange:paints.silver);
      harness.push((s)=>flip(s.harness===key));
    }
  }else{
    source=groupAt(-.80,.25,-1.34);
    box(source,paints.frame,[3.20,.15,1.38],0,.08,0);
    box(source,paints.shell,[2.91,.73,1.20],0,.50,0);
    box(source,paints.ink,[2.49,.44,.05],0,.54,.615);
    const screen=label(source,0,.54,.649,2.36,.37,{tilt:0,ink:'#caffda',background:'#153344'});
    for(const [px,paint] of [[-1.10,paints.red],[1.10,paints.blue]]){
      const connector=cylinder(source,paint,.111,.2,px,.22,.615);
      connector.rotation.x=Math.PI/2;
    }
    register(source,{id:'power-source',up:()=>dispatch({type:'source'})});
    tag?.(source,()=>{
      const s=getState();
      return t(['Nguồn','Supply'])+' · '+fmt.format(s.voltage/2)+' V';
    },{priority:2,anchor:[0,.59,.66]});
    renderSource=s=>{
      source.position.z=s.source?-1.18:-1.64;
      screen(fmt.format(s.voltage/2)+' V · '+fmt.format(s.internal/2)+' Ω');
    };
  }

  const load=groupAt(0,.24,-.02);
  box(load,paints.frame,[2.43,.22,1.10],0,.10,0);
  box(load,paints.shell,[2.25,.29,.94],0,.31,0);
  const fitTab=box(load,paints.teal,[.66,.14,.42],0,.46,-.24);
  label(load,0,.54,-.25,.62,.21,{ink:'#173648'})(t(['Tải','Load']));
  register(fitTab,{id:'power-load-fit',up:()=>dispatch({type:'load'})});
  const resistor=cylinder(load,paints.ink,.127,1.70,0,.45,.14);
  resistor.rotation.z=Math.PI/2;
  for(let i=0;i<19;i++){
    const coil=cylinder(load,paints.copper,.149,.036,-.78+i*.087,.45,.14);
    coil.rotation.z=Math.PI/2;
  }
  const slider=box(load,paints.orange,[.28,.24,.30],0,.53,.13);
  tag?.(load,()=>{
    const s=getState();
    return (pack?t(['Tải','Load']):'R')+' · '+fmt.format(s[loadKey]/fields[loadKey].scale)+' Ω';
  },{priority:2,anchor:[0,.66,.20]});
  let previewValue=null;
  function position(value){
    const field=fields[loadKey];
    return -.77+1.54*(value-field.min)/(field.max-field.min);
  }
  function raw(point){
    const field=fields[loadKey];
    const part=Math.max(0,Math.min(1,(point.x+.77)/1.54));
    return Math.round(field.min+(field.max-field.min)*part);
  }
  const redraw=()=>{previewValue=null;slider.position.x=position(getState()[loadKey]);};
  continuous('power-rheostat',slider,{
    plane:new THREE.Plane(vector(0,1,0),-.83),
    preview(point){if(getState().loadMounted){previewValue=raw(point);slider.position.x=position(previewValue);}},
    commit(point){if(getState().loadMounted)dispatch({type:'field',key:loadKey,value:raw(point)});},
    restore:redraw,
  });

  const terminalPositions={P:{x:-2.69,z:.71,tag:'+'},N:{x:1.48,z:.91,tag:'−'}};
  const paintWire=probes({
    clips:[
      {id:'red',cColor:'red',alt:true,xOrigin:-1.55,zOrigin:.38},
      {id:'black',cColor:'blue',xOrigin:1.42,zOrigin:.38},
    ],
    positions:terminalPositions,clipState:getState,
    connect(lead,port){dispatch({type:'wire',lead,port});},
  });
  const toggle=switchBlock('power-switch',.43,1.92,[['Đóng mạch','Close'],['Mở mạch','Open']],
    ()=>dispatch({type:'switch'}),paints.orange);
  if(!pack)switchBlock('power-unplug',-2.60,1.92,[['Rút dây','Unplug']],()=>dispatch({type:'reset'}),paints.shell);
  const display=meter('power-read',2.98,1.89,pack?['Dòng tải','Load current']:['Công suất','Load power'],
    ()=>dispatch({type:'read'}));
  const clearDisplay=label(group,3.08,.17,-.72,1.80,.27,{ink:'#d3eef7'});

  const up=vector(0,1,0);
  const harnessPaths=pack?Array.from({length:29},(_,index)=>cylinder(group,index%2?paints.copper:paints.terminal,.034,1,0,.33,0)):[];
  function route(segments,a,b){
    segments.push([vector(a.x,.54,a.z),vector(b.x,.54,b.z)]);
  }
  function paintHarness(state){
    const links=[];
    if(state.cells&&state.harness!=='none'){
      const left=xForCell(0),right=xForCell(state.cells-1);
      const positive=zEnd('positive'),negative=zEnd('negative');
      const P=terminalPositions.P,N=terminalPositions.N;
      if(state.harness==='series'){
        for(let i=0;i<state.cells-1;i++)route(links,{x:xForCell(i),z:positive},{x:xForCell(i+1),z:negative});
        route(links,{x:right,z:positive},{x:right,z:-2.18});
        route(links,{x:right,z:-2.18},{x:P.x-.76,z:-2.18});
        route(links,{x:P.x-.76,z:-2.18},P);
        route(links,{x:left,z:negative},{x:left,z:-.41});
        route(links,{x:left,z:-.41},{x:N.x+.51,z:-.41});
        route(links,{x:N.x+.51,z:-.41},N);
      }else{
        for(let i=0;i<state.cells;i++){
          const x=xForCell(i);
          route(links,{x,z:positive},{x,z:-2.07});
          route(links,{x,z:negative},{x,z:-.53});
        }
        for(const [edge,port,outerX] of [[-2.07,P,-3.73],[-.53,N,3.54]]){
          route(links,{x:left,z:edge},{x:right,z:edge});
          route(links,{x:port===P?left:right,z:edge},{x:outerX,z:edge});
          route(links,{x:outerX,z:edge},port);
        }
      }
    }
    for(const [i,wire] of harnessPaths.entries()){
      const segment=links[i];
      wire.visible=Boolean(segment);
      if(!segment)continue;
      const [a,b]=segment;
      const direction=b.clone().sub(a);
      const length=direction.length();
      wire.visible=length>.01;
      wire.position.copy(a).add(b).multiplyScalar(.5);
      wire.scale.y=length;
      wire.quaternion.setFromUnitVectors(up,direction.normalize());
    }
  }
  function zEnd(contact){return contact==='positive'?-1.77:-.77;}
  function paint(state){
    for(const draw of packCells)draw(state);
    for(const draw of harness)draw(state);
    renderSource?.(state);
    if(pack)paintHarness(state);
    load.position.y=state.loadMounted?.27:.19;
    if(previewValue===null)slider.position.x=position(state[loadKey]);
    paintWire(state);
    toggle(state.powered);
    const row=practice.measure(state);
    display(row?fmt.format(pack?row.current:row.power)+(pack?' A':' W'):'—');
    clearDisplay(row?fmt.format(row.terminalVoltage)+' V':'');
  }
  return {paint,view:{position:[.82,7.4,11.1],target:[0,.55,0]}};
}

export const mountBatterySeries3D=api=>mountPowerBoard(api,battery_seriesPractice);
export const mountBatteryParallel3D=api=>mountPowerBoard(api,battery_parallelPractice);
export const mountMaximumPower3D=api=>mountPowerBoard(api,max_powerPractice);
