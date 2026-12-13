import {workshop} from './electrical-instruments-three.js?v=122';
import {G} from '../physics.js?v=17';

export function mountElevator3D(api) {
  const {THREE,group,getState,dispatch,register,t,apparatus,tag}=api;
  const {paints,material,box,cylinder,groupAt,label}=workshop(api);
  const cabinX=-.47,cabinZ=-.09,park=1.22;
  const glass=material(0x68b9c5,{transparent:true,opacity:.32,metalness:.03,roughness:.29,depthWrite:false});
  const windowEdge=material(0x3c6174,{metalness:.15,roughness:.32});
  const invisible=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const live=new THREE.MeshBasicMaterial({color:0xe67553,toneMapped:false});
  const formatter=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const show=(value,unit)=>formatter.format(Number(value.toFixed(2)))+' '+unit;

  box(group,paints.frame,[4.22,.22,3.40],0,-.01,0);
  box(group,paints.shell,[4.13,.06,3.31],0,.121,0);
  for(const side of [-1,1]) {
    box(group,paints.frame,[.21,4.25,.43],cabinX+side*1.12,2.29,-.66);
    box(group,paints.silver,[.074,4.14,.084],cabinX+side*.99,2.29,-.385);
    box(group,paints.deck,[.49,.16,.88],cabinX+side*1.12,.24,-.53);
  }
  box(group,paints.frame,[2.53,.24,.58],cabinX,4.48,-.61);
  box(group,paints.silver,[2.22,.13,.51],cabinX,.41,-.59);
  const motor=groupAt(cabinX,4.30,-.46);
  cylinder(motor,paints.blue,.203,.58,0,.01,0).rotation.z=Math.PI/2;
  cylinder(motor,paints.ink,.14,.047,.315,.012,0).rotation.z=Math.PI/2;
  const cable=box(group,paints.ink,[.045,1,.045],cabinX,3.11,-.41);
  for(const y of [.7,1.18,1.66,2.14,2.62,3.10,3.58,4.06]) {
    box(group,paints.silver,[.13,.032,.069],cabinX-1.21,y,-.422);
  }

  const cabin=groupAt(cabinX,park,cabinZ);
  box(cabin,paints.frame,[1.82,.125,1.23],0,0,0);
  box(cabin,paints.silver,[1.72,.042,1.16],0,.081,0);
  box(cabin,paints.frame,[1.81,.129,1.22],0,1.79,0);
  box(cabin,paints.deck,[1.58,1.74,.086],0,.918,-.526);
  for(const side of [-1,1]) {
    box(cabin,paints.frame,[.092,1.72,1.01],side*.843,.91,-.04);
    box(cabin,paints.silver,[.07,.07,.88],side*.795,.80,-.05);
  }
  const doors=[-1,1].map(side=>{
    const frame=new THREE.Group();
    cabin.add(frame);
    const finish=windowEdge;
    for(const y of [.146,1.64]) box(frame,finish,[.76,.078,.065],0,y,.555);
    for(const x of [-.34,.34]) box(frame,finish,[.075,1.49,.068],x,.90,.555);
    box(frame,glass,[.62,1.403,.045],0,.90,.555);
    box(frame,paints.ink,[.075,.22,.047],-side*.254,.77,.613);
    return {side,frame};
  });
  const scale=box(cabin,paints.teal,[.70,.095,.54],0,.148,.11);
  box(cabin,paints.ink,[.55,.065,.43],0,.103,.105);
  const scaleDrop=box(group,invisible,[.57,.18,.46],cabinX,park+.243,cabinZ+.107);
  register(scaleDrop,{id:'elevator-scale'});
  const tray=box(group,paints.deck,[.66,.077,.65],-1.49,.20,1.08);
  register(tray,{id:'elevator-tray'});
  const mass=groupAt(-1.49,.375,1.08);
  const body=cylinder(mass,paints.copper,.158,.225,0,0,0);
  const loop=cylinder(mass,paints.silver,.055,.071,0,.14,0);
  loop.scale.x=1.32;
  const normal=new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(.22,.34,.13),.52,0x24d49a,.125,.083);
  const weight=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(-.25,.86,.12),.42,0xd77060,.125,.083);
  cabin.add(normal,weight);

  box(group,paints.deck,[1.03,2.13,.68],1.32,1.31,.01);
  box(group,paints.frame,[.92,2.01,.087],1.32,1.31,.384);
  const screen=label(group,1.32,2.034,.439,.71,.265,{tilt:0,background:'#132d3b',ink:'#b8ffdf',size:.65,mobile:t(['Cân','Scale']),priority:3});
  const status=label(group,1.32,1.765,.44,.70,.16,{tilt:0,ink:'#eef8f9'});
  const led=cylinder(group,live,.069,.031,1.65,1.576,.454);
  led.rotation.x=Math.PI/2;
  function wallButton(id,y,copy,paint,activate) {
    const surface=box(group,paint,[.64,.201,.078],1.32,y,.463);
    label(group,1.32,y,.505,.58,.114,{tilt:0,ink:'#102d3b'})(t(copy));
    register(surface,{id,up:(_,{moved})=>{if(!moved) activate();}});
    return surface;
  }
  const doorButton=wallButton('elevator-door',1.49,['CỬA','DOOR'],paints.shell,()=>dispatch({type:'door'}));
  const motorButton=wallButton('elevator-power',1.187,['NGUỒN','POWER'],paints.orange,()=>dispatch({type:'power'}));
  const startButton=wallButton('elevator-start',.875,['CHẠY','RUN'],paints.teal,()=>dispatch({type:'start'}));
  const dockButton=wallButton('elevator-dock',.568,['VỀ TẦNG','RETURN'],paints.silver,()=>dispatch({type:'dock'}));
  box(group,paints.ink,[2.3,.14,.61],.65,.231,1.235);
  const presets=[
    ['down',-.17,-2,'−2'],['zero',.38,0,'0'],['up',.93,2,'+2'],['freefall',1.49,-G,'−g']
  ];
  const segments=presets.map(([name,x,value,caption])=>{
    const surface=box(group,paints.silver,[.40,.133,.43],x,.351,1.234);
    const textY=.42;
    label(group,x,textY,1.238,.36,.15,{ink:'#142d3d',size:.77})(caption);
    register(surface,{id:'elevator-acc-'+name,up:(_,{moved})=>{
      if(!moved) dispatch({type:'setting',key:'acc',value});
    }});
    return {surface,value};
  });
  label(group,.67,.163,1.62,1.06,.16,{ink:'#274858',size:.72})(t(['Gia tốc (m/s²)','Acceleration (m/s²)']));
  let dragOffset=null;
  const rest=new THREE.Vector3(-1.49,.375,1.08);
  tag?.(startButton,t(['Chạy buồng','Run cabin']),{priority:2});
  tag?.(doorButton,()=>t(getState().open?['Đóng cửa','Close door']:['Mở cửa','Open door']),{priority:2});
  tag?.(body,()=>getState().loaded?'':show(getState().mass,'kg'),{priority:1,anchor:[0,.08,0]});
  tag?.(motorButton,()=>t(getState().armed?['Đã bật','Power on']:['Bật nguồn','Power off']),{priority:1});

  function pose(s) {
    const active=s.phase!=='setup', current=apparatus.pose();
    cabin.position.y=park+(active?.78*current.dy:0);
    cable.position.y=(4.28+cabin.position.y+1.86)/2;
    cable.scale.y=Math.max(.028,4.28-(cabin.position.y+1.86));
    const shown=s.loaded?(active?current.normal:current.weight):null;
    if(s.loaded) mass.position.set(cabinX,cabin.position.y+.311,cabinZ+.10);
    else mass.position.copy(rest);
    normal.visible=shown!==null&&shown>0;
    weight.visible=s.loaded;
    normal.setLength(shown===null?.1:Math.max(.03,Math.min(.74,.36*shown/current.weight)),.103,.075);
    weight.setLength(.37,.115,.08);
    screen(shown===null?'—':show(shown,'N'));
    status(s.phase==='moving'?show(current.t,'s'):s.phase==='latched'?t(['ĐÃ CHỐT','LATCHED']):t(['TẦNG NẠP','LOADING LEVEL']));
  }

  function paint(s) {
    for(const {side,frame} of doors) frame.position.x=side*(s.open?.848:.379);
    led.material.color.setHex(s.armed?0x70ebba:0xec845f);
    dockButton.material=s.phase==='latched'?paints.teal:paints.silver;
    scale.material=s.loaded?paints.teal:paints.silver;
    scaleDrop.visible=!s.loaded;
    for(const {surface,value} of segments) surface.material=s.acc===value?paints.orange:paints.silver;
    pose(s);
  }
  register(body,{
    id:'elevator-mass',
    down(point) {
      if(getState().phase==='moving') return false;
      dragOffset=mass.position.clone().sub(point);
      return true;
    },
    move(point) {mass.position.copy(point).add(dragOffset);},
    up(_,{moved,targetId}) {
      const s=getState();
      pose(s);
      if(!moved) dispatch({type:s.loaded?'unload':'load'});
      else if(!s.loaded&&targetId==='elevator-scale') dispatch({type:'load'});
      else if(s.loaded&&targetId==='elevator-tray') dispatch({type:'unload'});
      else dispatch({type:'missed-drop'});
    },
    cancel:()=>pose(getState())
  });
  return {view:{target:[-.04,2.13,0],position:[3.02,3.80,7.62]},paint,
    frame() {if(getState().phase!=='moving') return false;pose(getState());return true;}};
}
