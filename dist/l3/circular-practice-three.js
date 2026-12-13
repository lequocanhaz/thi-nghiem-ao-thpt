import {circularAligned} from './circular-practice.js?v=123';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const offsetFor=(radius,span)=>radius/span*1.63;

export function mountCircular3D({THREE,group,getState,dispatch,register,tag,t,apparatus}) {
  const matte=color=>new THREE.MeshStandardMaterial({color,roughness:.65});
  const panel=matte(0xedece4), steel=matte(0xc1ccd5), navy=matte(0x2d54ba), red=matte(0xc85536);
  const gold=matte(0xe4ae43), mint=matte(0x168174), green=matte(0x20aa82), purple=matte(0x8553b6);
  const clear=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const beam=new THREE.MeshBasicMaterial({color:0x58bdc9,toneMapped:false,transparent:true,opacity:.77});
  const unitBox=new THREE.BoxGeometry();
  const unitPin=new THREE.CylinderGeometry(1,1,1,24);
  const pivotX=-.32,pivotY=.43,pivotZ=-.20;
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const show=(value,unit)=>number.format(value)+' '+unit;

  function place(parent,shape,material,x,y,z) {
    const object=new THREE.Mesh(shape,material);
    object.position.set(x,y,z);
    object.castShadow=object.receiveShadow=!material.transparent;
    parent.add(object);
    return object;
  }
  function block(parent,material,w,h,d,x=0,y=0,z=0) {
    const shape=place(parent,unitBox,material,x,y,z);
    shape.scale.set(w,h,d);
    return shape;
  }
  function pin(parent,material,r,h,x=0,y=0,z=0) {
    const shape=place(parent,unitPin,material,x,y,z);
    shape.scale.set(r,h,r);
    return shape;
  }
  function frame(x=0,y=0,z=0) {
    const object=new THREE.Group();
    object.position.set(x,y,z);
    group.add(object);
    return object;
  }
  function target(id,x,y,z,w=.06,h=.06,d=.06) {
    const invisible=block(group,clear,w,h,d,x,y,z);
    register(invisible,{id});
    return invisible;
  }
  function display(x,y,z) {
    const canvas=document.createElement('canvas');
    canvas.width=400;canvas.height=100;
    const ink=canvas.getContext('2d');
    const surface=new THREE.CanvasTexture(canvas);
    surface.colorSpace=THREE.SRGBColorSpace;
    const item=place(group,new THREE.PlaneGeometry(.96,.24),new THREE.MeshBasicMaterial({map:surface,toneMapped:false}),x,y,z);
    item.rotation.x=-Math.PI/2;
    item.castShadow=false;
    let previous;
    return value=>{
      if(value===previous) return;
      previous=value;
      ink.fillStyle='#132b39';ink.fillRect(0,0,400,100);
      ink.font='700 64px "Be Vietnam Pro",system-ui,sans-serif';ink.textAlign='center';ink.textBaseline='middle';
      ink.fillStyle='#effbf4';ink.fillText(value,200,55,378);surface.needsUpdate=true;
    };
  }

  block(group,navy,5.56,.18,4.57);
  block(group,panel,5.44,.072,4.43,0,.113);
  for(const x of [-2.53,2.53]) for(const z of [-2.05,2.05]) pin(group,steel,.053,.024,x,.161,z);
  for(const [x,z,w] of [[-2.02,1.54,1.04],[-.9,1.56,.65],[1.85,-1.21,.71]]) {
    block(group,navy,w,.045,.58,x,.169,z);
  }
  place(group,new THREE.CylinderGeometry(1.83,1.83,.23,60),steel,pivotX,.28,pivotZ);
  place(group,new THREE.CylinderGeometry(1.77,1.77,.055,60),navy,pivotX,.39,pivotZ);
  for(const radius of [.55,1.10,1.63]) {
    const ring=place(group,new THREE.TorusGeometry(radius,.009,5,70),steel,pivotX,.422,pivotZ);
    ring.rotation.x=-Math.PI/2;
  }
  pin(group,gold,.15,.19,pivotX,.56,pivotZ);
  block(group,steel,1.81,.055,.14,pivotX+.91,.535,pivotZ-.461);
  for(let i=0;i<=12;i++) {
    block(group,panel,.012,.018,.093,pivotX+i*.14,.575,pivotZ-.461);
  }

  const rotor=frame(pivotX,pivotY,pivotZ);
  const arm=frame();
  const armBar=block(arm,steel,1.89,.095,.165,.79,.09);
  block(arm,navy,1.67,.036,.085,.81,.154);
  const carrier=block(rotor,gold,.26,.126,.27,0,.199);
  const radiusHandle=block(rotor,gold,.24,.156,.25,0,.199,.43);
  const radiusLink=block(rotor,steel,.07,.04,.43,0,.199,.23);
  const weight=pin(group,red,.132,.23);
  const massSlot=target('circular-mass-slot',0,0,0,.38,.11,.37);
  const armSlot=target('circular-arm-slot',pivotX,.53,pivotZ,.41,.18,.44);

  const gate=frame();
  const gateGrip=block(gate,mint,.25,.17,.29,0,.25,-.35);
  block(gate,mint,.18,.43,.17,0,.202,-.35);
  block(gate,mint,.21,.078,.62,0,.426,-.10);
  block(gate,beam,.025,.347,.032,0,.232,.172);
  const gateSlot=target('circular-gate-slot',pivotX+1.2,.58,pivotZ-.55,.5,.23,.5);
  const go=pin(group,mint,.235,.171,2.00,.27,1.56);
  block(group,navy,1.97,.13,.68,.86,.198,1.58);
  const speedPast=block(group,steel,1.27,.028,.098,.63,.283,1.63);
  const speedGrip=block(group,gold,.173,.178,.27,0,.37,1.63);
  const speedDisplay=display(.75,.270,1.312);
  const pulses=display(1.87,.156,1.10);

  const inArrow=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,.389,0),.62,purple.color.getHex(),.20,.13);
  const tangent=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(0,.389,0),.64,green.color.getHex(),.19,.13);
  rotor.add(inArrow,tangent);
  const radiusTargets=[.05,.3,.5,1,1.5,2,3,5,15].map(value=>{
    const item=target('circular-radius-'+value,0,0,0), gate=target('circular-gate-'+value,0,0,0);
    item.visible=gate.visible=false;
    return {value,item,gate};
  });
  const speedTarget=target('circular-speed-fast',1.31,.37,1.63);
  speedTarget.visible=false;

  let dragOffset, axisOffset=0;
  const busy=()=>getState().phase==='running';
  const massRest=new THREE.Vector3(-.9,.304,1.56);
  const gateRest=new THREE.Vector3(1.85,.28,-.98);
  function rotate(s,theta) {
    const r=offsetFor(s.radius,s.span);
    rotor.rotation.y=-theta;
    carrier.position.x=radiusHandle.position.x=radiusLink.position.x=r;
    carrier.visible=radiusHandle.visible=radiusLink.visible=s.arm;
    rotor.updateWorldMatrix(true,true);
    if(s.arm) {
      arm.rotation.y=-theta;
      arm.position.set(pivotX,pivotY,pivotZ);
    }
    const end=rotor.localToWorld(new THREE.Vector3(r,.344,0));
    if(s.locked) weight.position.copy(end);
    else weight.position.copy(massRest);
    massSlot.position.copy(rotor.localToWorld(new THREE.Vector3(r,.277,0)));
    massSlot.visible=s.arm&&!s.locked;
    inArrow.visible=tangent.visible=s.locked;
    for(const arrow of [inArrow,tangent]) arrow.position.x=r;
    inArrow.setLength(Math.min(.62,.22+r*.4),.14,.095);
  }
  function placeGate(s,radius) {
    if(radius===null) gate.position.copy(gateRest);
    else gate.position.set(pivotX+offsetFor(radius,s.span),.43,pivotZ-.169);
  }
  function readouts(s) {
    const pose=apparatus.pose();
    speedDisplay(show(s.v,'m/s'));
    pulses(pose.pulses+' / 2');
    beam.color.setHex(circularAligned(s)?0x55d5a4:0xee9b4a);
    rotate(s,pose.theta);
  }
  function paint(s) {
    armBar.scale.x=s.arm?1.89:.92;
    if(!s.arm) {arm.position.set(-2.29,.199,1.53);arm.rotation.y=0;}
    armSlot.visible=!s.arm;
    gateSlot.visible=s.gate===null;
    placeGate(s,s.gate);
    speedGrip.position.x=.08+1.11*(s.v-.1)/29.9;
    for(const {value,item,gate:gateAnchor} of radiusTargets) {
      const x=pivotX+offsetFor(Math.min(value,s.span),s.span);
      item.position.set(x,pivotY+.199,pivotZ+.43);
      gateAnchor.position.set(x,.68,pivotZ-.519);
    }
    readouts(s);
  }

  function attachPart(object,hit,id,part,validTarget) {
    register(hit,{
      id,
      down(point) {
        if(busy()||part==='arm'&&getState().arm||part==='mass'&&getState().locked||part==='gate'&&getState().gate!==null) return false;
        dragOffset=object.position.clone().sub(point);
        return true;
      },
      move:point=>object.position.copy(point).add(dragOffset),
      up(_,{moved,targetId}) {
        paint(getState());
        dispatch({type:!moved||targetId===validTarget?'fit':'missed-drop',part});
      },
      cancel:()=>paint(getState())
    });
  }
  attachPart(arm,armBar,'circular-arm','arm','circular-arm-slot');
  attachPart(weight,weight,'circular-mass','mass','circular-mass-slot');
  const radiusAt=(point,s)=>Number(clamp(Math.round((point.x-pivotX-axisOffset)*s.span/1.63*100)/100,.05,s.span).toFixed(2));
  register(radiusHandle,{
    id:'circular-radius',
    down(point) {
      const s=getState();
      if(!s.arm||busy()) return false;
      axisOffset=point.x-pivotX-offsetFor(s.radius,s.span);
      return true;
    },
    move(point) {const s=getState();rotate({...s,radius:radiusAt(point,s)},0);},
    up(point,{moved}) {
      if(moved) dispatch({type:'setting',key:'radius',value:radiusAt(point,getState())});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  register(gateGrip,{
    id:'circular-gate',
    down(point) {
      if(busy()) return false;
      const s=getState();
      axisOffset=point.x-gate.position.x;
      dragOffset=gate.position.clone().sub(point);
      return true;
    },
    move(point) {
      const s=getState();
      if(s.gate===null) gate.position.copy(point).add(dragOffset);
      else placeGate(s,radiusAt(point,s));
    },
    up(point,{moved,targetId}) {
      const s=getState();
      if(s.gate===null) dispatch({type:!moved||targetId==='circular-gate-slot'?'fit':'missed-drop',part:'gate'});
      else if(moved) dispatch({type:'gate',radius:radiusAt(point,s)});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  function speedAt(point) {
    return Number(clamp(Math.round((point.x-.08-axisOffset)*29.9/1.11/.02)*.02+.1,.1,30).toFixed(2));
  }
  register(speedGrip,{
    id:'circular-speed',
    down(point) {axisOffset=point.x-speedGrip.position.x;return !busy();},
    move(point) {const speed=speedAt(point);speedGrip.position.x=.08+1.11*(speed-.1)/29.9;speedDisplay(show(speed,'m/s'));},
    up(point,{moved}) {if(moved) dispatch({type:'setting',key:'v',value:speedAt(point)});paint(getState());},
    cancel:()=>paint(getState())
  });
  register(go,{id:'circular-start',up:(_,{moved})=>{if(!moved) dispatch({type:'start'});}});
  tag?.(go,t(['Cho bàn quay','Start rotation']),{priority:3});
  tag?.(gateGrip,()=>getState().gate===null?t(['Cổng quang','Photogate']):show(getState().gate,'m'),{priority:2});
  tag?.(speedPast,()=>show(getState().v,'m/s'),{priority:2});
  tag?.(radiusHandle,()=>show(getState().radius,'m'),{priority:2,anchor:[0,.6,0]});

  return {view:{target:[-.1,.47,0],position:[2.5,5.9,8.4]},paint,
    frame() {if(!busy()) return false;readouts(getState());return true;}};
}
