import {workshop} from './electrical-instruments-three.js?v=104';
import {brakingMark,brakingTickCount} from './braking-practice.js?v=105';

export function mountBraking3D(api) {
  const {THREE,group,getState,dispatch,register,t,apparatus,tag}=api;
  const {box,cylinder,groupAt,paints,material,label}=workshop(api);
  const railStart=-2.17,length=4.32,railZ=-.35,railY=.31;
  const clear=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const beam=new THREE.MeshBasicMaterial({color:0x6bc5bc,toneMapped:false});
  const detail=material(0xadcad1,{roughness:.34,metalness:.25});
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:5});
  const show=(value,unit)=>fmt.format(value)+' '+unit;

  box(group,paints.ink,[5.70,.20,2.89],0,0,0);
  box(group,paints.shell,[5.58,.062,2.78],0,.116,0);
  for(const x of [-2.61,2.61]) for(const z of [-1.21,1.21]) cylinder(group,paints.silver,.055,.021,x,.16,z);
  box(group,paints.frame,[4.94,.18,.98],0,.218,railZ);
  box(group,detail,[4.89,.05,.86],0,.306,railZ);
  for(const side of [-1,1]) box(group,paints.silver,[4.92,.044,.054],0,.351,railZ+side*.42);
  box(group,paints.orange,[.092,.17,.85],railStart+length+.32,.399,railZ);
  box(group,paints.teal,[.035,.018,.76],railStart,.337,railZ);
  const marks=[];
  for(let i=0;i<=20;i++) {
    const x=railStart+length*i/20;
    box(group,paints.frame,[.014,.014,i%4===0?.13:.072],x,.345,.044);
    if(i%4===0) marks.push(label(group,x,.159,.23,.37,.14,{background:'#253f51',size:.62}));
  }

  const cart=groupAt(-1.88,.29,1.03);
  box(cart,paints.red,[.66,.191,.44],0,.161,0);
  box(cart,paints.red,[.227,.144,.38],.02,.316,0);
  box(cart,paints.ink,[.22,.081,.392],.065,.349,0);
  box(cart,paints.silver,[.06,.061,.12],.332,.168,.108);
  box(cart,paints.silver,[.06,.061,.12],.332,.168,-.108);
  const wheels=[];
  for(const x of [-.224,.226]) for(const z of [-.242,.242]) {
    const wheel=new THREE.Group();
    wheel.position.set(x,.092,z);
    cart.add(wheel);
    cylinder(wheel,paints.black,.092,.058,0,0,0).rotation.x=Math.PI/2;
    cylinder(wheel,paints.silver,.044,.062,0,0,0).rotation.x=Math.PI/2;
    box(wheel,paints.frame,[.055,.014,.019],0,0,Math.sign(z)*.033);
    wheels.push(wheel);
  }
  const cartGrip=box(cart,clear,[.67,.34,.48],0,.21,0);
  const cartRest=new THREE.Vector3(-1.88,.29,1.03);
  box(group,paints.deck,[.92,.05,.65],-1.88,.164,1.03);
  const cartSlot=box(group,clear,[.72,.23,.63],railStart,.481,railZ);
  register(cartSlot,{id:'braking-cart-slot'});

  const brake=groupAt(-.92,.232,1.06);
  const brakeGrip=box(brake,paints.orange,[.242,.147,.32],0,.139,0);
  box(brake,paints.ink,[.07,.099,.27],-.12,.117,0);
  cylinder(brake,paints.silver,.049,.032,.03,.226,0);
  const brakeRest=new THREE.Vector3(-.92,.232,1.06);
  box(group,paints.deck,[.58,.05,.57],-.92,.164,1.06);
  const brakeSlot=box(group,clear,[.34,.18,.42],railStart-.205,.62,railZ);
  register(brakeSlot,{id:'braking-brake-slot'});

  const gate=groupAt(-.28,.194,.96);
  const gateGrip=box(gate,paints.teal,[.21,.12,.88],0,.57,0);
  for(const side of [-1,1]) box(gate,paints.teal,[.16,.563,.156],0,.311,side*.41);
  box(gate,beam,[.036,.04,.70],0,.345,0);
  const gateRest=new THREE.Vector3(-.28,.194,.96);
  box(group,paints.deck,[.56,.05,.96],-.28,.164,.96);
  const gateSlot=box(group,clear,[.52,.31,.97],railStart+.75*length,.551,railZ);
  register(gateSlot,{id:'braking-gate-slot'});
  const gateMarks=[.1,.4,.75,.9,1].map(fraction=>{
    const grip=box(group,clear,[.015,.015,.015],railStart+fraction*length,railY+.57,railZ);
    grip.visible=false;
    register(grip,{id:'braking-gate-'+fraction});
    return grip;
  });

  box(group,paints.ink,[1.79,.15,.68],1.32,.218,1.045);
  box(group,paints.silver,[.96,.018,.085],1.12,.304,1.168);
  const slide=box(group,paints.orange,[.166,.173,.25],1.08,.395,1.17);
  const hard=box(group,clear,[.015,.015,.015],1.66,.39,1.17);
  hard.visible=false;
  register(hard,{id:'braking-brake-hard'});
  const decelDisplay=label(group,1.16,.296,.853,.87,.21,{background:'#183346',ink:'#f0fff7',size:.62,
    mobile:t(['Gia tốc hãm','Deceleration']),priority:3});
  const trigger=box(group,paints.red,[.54,.16,.44],2.32,.342,1.027);
  label(group,2.32,.429,1.031,.49,.19,{ink:'#ffefe9',size:.69})(t(['PHANH','BRAKE']));
  const speed=label(group,.7,.154,.42,.98,.22,{background:'#183346',ink:'#eefcff',size:.65,
    mobile:t(['Tốc độ xe','Car speed']),priority:3});
  tag?.(trigger,t(['Cho xe phanh','Trigger braking']),{priority:3});
  tag?.(gateGrip,()=>{
    const {gate,span}=getState(),name=t(['Cổng quang','Photogate']);
    return gate===null?name:name+' · '+show(brakingMark(gate,span),'m');
  },{priority:4});
  tag?.(brakeGrip,()=>getState().brake?'':t(['Bộ phanh','Brake module']),{priority:1});
  let offset,axisOffset=0;
  const busy=()=>getState().phase==='running';
  const xAt=tick=>railStart+length*tick/brakingTickCount;
  const minDecel=.1,maxDecel=50, sliderMin=.66,sliderLength=.94;
  function placeGate(tick) {
    if(tick===null) gate.position.copy(gateRest);
    else gate.position.set(xAt(tick),railY,railZ);
  }
  function draw(s) {
    const pose=apparatus.pose(), x=xAt(pose.x/s.span*brakingTickCount);
    if(s.cart) cart.position.set(x,railY,railZ);
    else cart.position.copy(cartRest);
    if(s.brake) brake.position.set(x-.202,railY+.129,railZ);
    else brake.position.copy(brakeRest);
    for(const wheel of wheels) wheel.rotation.z=(x-railStart)/-.092;
    beam.color.setHex(pose.detected?0x87fda1:0x52b4ba);
    speed(show(pose.v,'m/s'));
  }
  function paint(s) {
    cartSlot.visible=!s.cart;
    brakeSlot.visible=s.cart&&!s.brake;
    gateSlot.visible=s.gate===null;
    slide.position.x=sliderMin+(s.deceleration-minDecel)/(maxDecel-minDecel)*sliderLength;
    decelDisplay(show(s.deceleration,'m/s²'));
    marks.forEach((write,index)=>write(show(index*s.span/5,'m')));
    placeGate(s.gate);
    draw(s);
  }

  function mountPart(object,hit,id,part,landing) {
    register(hit,{
      id,
      down(point) {
        if(busy()||getState()[part]) return false;
        offset=object.position.clone().sub(point);
        return true;
      },
      move:point=>object.position.copy(point).add(offset),
      up(_,{moved,targetId}) {
        paint(getState());
        dispatch({type:!moved||targetId===landing?'install':'missed-drop',part});
      },
      cancel:()=>paint(getState())
    });
  }
  mountPart(cart,cartGrip,'braking-cart','cart','braking-cart-slot');
  mountPart(brake,brakeGrip,'braking-brake','brake','braking-brake-slot');
  function tickAt(point) {
    return Math.max(1,Math.min(brakingTickCount,Math.round((point.x-axisOffset-railStart)*brakingTickCount/length)));
  }
  register(gateGrip,{
    id:'braking-gate',
    down(point) {
      if(busy()) return false;
      offset=gate.position.clone().sub(point);
      axisOffset=point.x-gate.position.x;
      return true;
    },
    move(point) {if(getState().gate===null) gate.position.copy(point).add(offset);else placeGate(tickAt(point));},
    up(point,{moved,targetId}) {
      if(getState().gate===null) dispatch({type:!moved||targetId==='braking-gate-slot'?'install':'missed-drop',part:'gate'});
      else if(moved) dispatch({type:'gate',tick:tickAt(point)});
      paint(getState());
    },
    cancel:()=>paint(getState())
  });
  function decelAt(point) {
    const index=Math.round((point.x-axisOffset-sliderMin)/sliderLength*(maxDecel-minDecel)/.02);
    return Math.max(minDecel,Math.min(maxDecel,Number((minDecel+index*.02).toFixed(2))));
  }
  register(slide,{
    id:'braking-control',
    down(point) {axisOffset=point.x-slide.position.x;return !busy();},
    move(point) {
      const value=decelAt(point);
      slide.position.x=sliderMin+(value-minDecel)/(maxDecel-minDecel)*sliderLength;
      decelDisplay(show(value,'m/s²'));
    },
    up(point,{moved}) {if(moved) dispatch({type:'setting',key:'deceleration',value:decelAt(point)});paint(getState());},
    cancel:()=>paint(getState())
  });
  register(trigger,{id:'braking-start',up:(_,{moved})=>{if(!moved) dispatch({type:'start'});}});
  return {view:{target:[0,.44,0],position:[1.4,4.75,8.05]},paint,
    frame() {if(!busy()) return false;draw(getState());return true;}};
}
