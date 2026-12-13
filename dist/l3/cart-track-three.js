const metres = .67;
const end = 5 * metres;
const ticks = Array.from({length:19},(_,index)=>index-9).filter(Boolean);
const gates = ['first','second'];
const benchParts = {
  uniform: ['cart','launcher'],
  acceleration: ['cart','launcher','drive'],
  newton: ['cart','drive'],
  incline: ['surface','cart']
};
const partCopy = {
  cart: ['Xe','Cart'],
  block: ['Vật trượt','Block'],
  launcher: ['Bộ thả','Latch'],
  drive: ['Bộ kéo','Drive'],
  surface: ['Mặt dốc','Ramp']
};

function mountTrack(id,{THREE,group,getState,dispatch,t,apparatus,register,tag,requestRender}) {
  const ramp = id==='incline';
  const number = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const material = (color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.68,...options});
  const navy = material(0x203946);
  const steel = material(0x9bb4bc,{metalness:.38});
  const cream = material(0xe1e9e4);
  const dark = material(0x172a2f);
  const orange = material(0xcf562a);
  const gold = material(0xe5a73b);
  const blue = material(0x397cc7);
  const cork = material(0x916746,{roughness:.9});
  const green = material(0x15857b);
  const guide = new THREE.MeshBasicMaterial({color:0xf29e33,transparent:true,opacity:.38});
  const cube = new THREE.BoxGeometry();
  const unitCylinder = new THREE.CylinderGeometry(1,1,1,32);
  const pickVolume = new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});

  function axis(parent,x=0,y=0,z=0) {
    const child=new THREE.Group();
    child.position.set(x,y,z);
    parent.add(child);
    return child;
  }
  function mesh(parent,geometry,finish,x,y,z) {
    const item=new THREE.Mesh(geometry,finish);
    item.position.set(x,y,z);
    item.castShadow=!finish.transparent;
    item.receiveShadow=!finish.transparent;
    parent.add(item);
    return item;
  }
  function box(parent,finish,w,h,d,x=0,y=0,z=0) {
    const item=mesh(parent,cube,finish,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function cylinder(parent,finish,radius,length,x,y,z) {
    const item=mesh(parent,unitCylinder,finish,x,y,z);
    item.scale.set(radius,length,radius);
    return item;
  }
  function plate(parent,caption,width,height,x,y,z,{flat=false,background='#183a46',ink='#f1fff9',mobile}={}) {
    const canvas=document.createElement('canvas');
    const w=canvas.width=width<.4?192:512,h=canvas.height=Math.round(w*height/width);
    const ctx=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const panel=mesh(parent,new THREE.PlaneGeometry(width,height),
      new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
    panel.castShadow=panel.receiveShadow=false;
    if(flat) panel.rotation.x=-Math.PI/2;
    let previous;
    if(mobile)tag?.(panel,()=>previous&&mobile+' · '+previous,{priority:2});
    function write(value) {
      if(value===previous) return;
      previous=value;
      ctx.fillStyle=background;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ink;
      ctx.font='700 '+Math.round(h*.65)+'px "Be Vietnam Pro",system-ui,sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText(value,w/2,h*.53,w*.94);
      texture.needsUpdate=true;
    }
    write(caption);
    return write;
  }

  box(group,navy,7.65,.21,3.28,0,-.045,0);
  box(group,cream,7.51,.069,3.17,0,.09,0);
  for(const x of [-3.54,3.54]) {
    for(const z of [-1.39,1.39]) cylinder(group,steel,.061,.02,x,.131,z);
  }
  if(ramp) {
    // Include the tallest supported ramp in the automatic camera fit.
    box(group,pickVolume,.04,.04,.04,-2.7,.66+2*end*Math.sin(40*Math.PI/180)+.58).visible=false;
  }

  const rail=axis(group,0,.63,-.24);
  box(rail,navy,2*end,.14,.88,0,-.065);
  const bed=box(rail,steel,2*end-.09,.045,.71,0,.015);
  for(const z of [-.36,.36]) box(rail,steel,2*end,.056,.047,0,.065,z);
  box(rail,dark,2*end,.094,.091,0,.047,.429);
  for(const x of [-end+.26,end-.26]){
    cylinder(rail,steel,.102,.12,x,-.139,.247).rotation.x=Math.PI/2;
    cylinder(rail,dark,.052,.14,x,-.139,.247).rotation.x=Math.PI/2;
  }
  for(const x of [-end,end]) {
    box(rail,orange,.12,.24,.79,x,.139);
    box(rail,dark,.13,.09,.69,x,.241);
  }
  const podpoles=[-end+.26,end-.26].map(x=>({x,body:box(group,navy,.23,1,.49,0,.15,-.24),
    shoe:box(group,steel,.45,.06,.7,0,.15,-.24)}));
  for(let tick=-10;tick<=10;tick++) {
    const x=tick/2*metres;
    box(rail,tick===0?gold:cream,.023,.009,tick%2===0?.114:.062,x,.1,.423);
    if(tick%2===0) plate(rail,String(tick/2),.21,.154,x,-.062,.443);
  }
  plate(rail,'m',.21,.154,end+.17,-.062,.443);
  for(const tick of ticks) {
    const mark=box(rail,pickVolume,.035,.035,.035,tick*metres/2,.27,0);
    mark.visible=false;
    register(mark,{id:'tick-'+tick});
  }

  const cart=axis(group);
  if(ramp) {
    box(cart,cork,.64,.27,.58,0,.173);
    box(cart,dark,.65,.037,.59,0,.059);
    box(cart,steel,.54,.035,.51,0,.305);
    box(cart,orange,.48,.12,.47,0,.354);
    box(cart,cream,.29,.045,.32,0,.436);
  } else {
    box(cart,orange,.76,.177,.55,0,.248);
    box(cart,dark,.54,.047,.48,0,.354);
    box(cart,steel,.12,.18,.1,.08,.411);
    box(cart,navy,.73,.039,.57,0,.18);
    for(const side of [-1,1])box(cart,dark,.068,.095,.365,side*.382,.241);
    for(const x of [-.249,.249]) {
      cylinder(cart,steel,.039,.59,x,.147,0).rotation.x=Math.PI/2;
      for(const z of [-.297,.297]) {
        cylinder(cart,dark,.119,.079,x,.147,z).rotation.x=Math.PI/2;
        cylinder(cart,steel,.073,.091,x,.147,z).rotation.x=Math.PI/2;
        cylinder(cart,navy,.029,.103,x,.147,z).rotation.x=Math.PI/2;
      }
    }
  }
  const weights = id==='newton'?Array.from({length:3},(_,i)=>cylinder(cart,gold,.142,.055,-.105,.38+i*.065,0)):[];
  const cartHit = box(cart,pickVolume,.73,.32,.63,0,.23);
  const launcher=axis(group);
  box(launcher,steel,.46,.126,.54,0,.127);
  box(launcher,gold,.31,.29,.47,-.065,.302);
  cylinder(launcher,dark,.091,.27,.03,.29,0).rotation.z=Math.PI/2;
  cylinder(launcher,cream,.097,.052,.166,.29,0).rotation.z=Math.PI/2;
  const drive=axis(group);
  box(drive,blue,.51,.34,.65,0,.22);
  box(drive,navy,.38,.06,.48,0,.421);
  cylinder(drive,gold,.095,.07,0,.472,0);
  // Decorative knurl and cooling slots stay outside the drag targets.
  const trim=mesh=>{mesh.raycast=()=>{};};
  trim(cylinder(launcher,navy,.076,.044,-.07,.46,0));
  trim(box(drive,cream,.028,.009,.084,0,.51,.038));
  for(const x of [-.12,0,.12])trim(box(drive,dark,.055,.134,.012,x,.219,.326));
  const surface=axis(group);
  box(surface,cork,.93,.12,.62,0,.091);
  for(const x of [-.32,-.16,0,.16,.32]) box(surface,cream,.012,.011,.52,x,.157);

  // Keep unused device geometry out of the frame and its picking targets.
  const parts={cart,launcher,drive,surface};
  for(const [part,item] of Object.entries(parts)) item.visible=benchParts[id].includes(part);

  const slots={};
  const parked={};
  const left = -3.0;
  const mountedX={cart:0,launcher:-.64,drive:.69,surface:-.63};
  const mountSpots={cart:.05,launcher:.13,drive:.13,surface:.06};
  benchParts[id].forEach((part,index)=>{
    const x=left+index*1.12, z=1.01;
    parked[part] = new THREE.Vector3(x,.136,z);
    box(group,navy,1.04,.041,.75,x,.146,z);
    plate(group,t(partCopy[ramp&&part==='cart'?'block':part]),.92,.214,x,.158,1.43,{flat:true});
    const slot=axis(rail,mountedX[part],mountSpots[part]);
    const distance=part==='surface'?.44:.3;
    for(const side of [-1,1]) {
      box(slot,guide,.079,.028,.76,side*distance,.099);
      box(slot,guide,distance*2,.026,.043,0,.097,side*.36);
    }
    const target=box(slot,pickVolume,distance*2,.195,.74,0,.146);
    slots[part]=slot;
    register(target,{id:part+'-slot'});
  });

  const gateKit={};
  const gateAxisY=.27;
  for(const [index,gate] of gates.entries()) {
    const tint=index===0?green:gold, x=index===0?.34:1.25;
    const device=axis(group);
    const holder=axis(group,x,.159,1.021);
    box(holder,navy,.79,.053,.73);
    plate(holder,index===0?'A':'B',.66,.197,0,.035,.42,{flat:true});
    for(const z of [-.34,.34]) {
      box(device,tint,.223,.43,.198,0,.285,z);
      cylinder(device,steel,.076,.033,0,.436,z);
    }
    box(device,tint,.224,.095,.869,0,.541,0);
    for(const z of [-.34,.34])cylinder(device,steel,.05,.023,0,.594,z);
    const lamp=new THREE.MeshBasicMaterial({color:0x194750,toneMapped:false});
    box(device,lamp,.151,.036,.574,0,.467,0);
    plate(device,index===0?'A':'B',.20,.194,0,.323,.446,
      {background:index===0?'#085955':'#804408'});
    const grip=box(device,pickVolume,.36,.46,.866,0,gateAxisY);
    gateKit[gate]={device,holder,lamp,grip};
  }

  const controller=axis(group,2.46,.22,1.016);
  box(controller,navy,1.44,.24,.91);
  cylinder(controller,steel,.227,.027,.425,.132,.059);
  box(controller,dark,.875,.016,.624,-.184,.114,-.01);
  const timer=plate(controller,'—',.78,.26,-.184,.125,-.186,{flat:true,mobile:t(['Đồng hồ','Timer'])});
  const settingsPlate=plate(controller,'',.82,.21,-.19,.124,.163,{flat:true,mobile:t(['Ray xe','Cart track'])});
  const button=cylinder(controller,orange,.202,.16,.425,.202,.059);
  plate(controller,t(['THẢ','GO']),.348,.126,.425,.29,.055,{flat:true,background:'#853625'});
  const thrust=axis(rail,0,.61,-.16);
  box(thrust,blue,.37,.056,.06,.172);
  mesh(thrust,new THREE.ConeGeometry(.105,.26,16),blue,.458,0,0).rotation.z=-Math.PI/2;

  let partDrag=null, gateDrag=null;
  const phaseBusy=()=>getState().phase==='running';
  const railPoint=(x,y,z=0)=>rail.localToWorld(new THREE.Vector3(x,y,z));

  function mountPart(part,state,position) {
    const item=parts[part];
    const fitted=state[part];
    if(part==='surface'&&fitted) { item.visible=false; return; }
    item.visible=true;
    item.rotation.z=fitted?rail.rotation.z:0;
    const x=part==='cart'?position*metres:mountedX[part];
    item.position.copy(fitted?railPoint(x,0):parked[part]);
  }
  function mountGate(gate,tick) {
    const {device,holder}=gateKit[gate];
    device.rotation.z=tick===null?0:rail.rotation.z;
    device.position.copy(tick===null?holder.position:railPoint(tick*metres/2,.06));
  }
  function place(state) {
    const pose=apparatus.pose(), x=Math.max(-5,Math.min(5,pose.x));
    mountPart('cart',state,x);
    gateKit.first.lamp.color.setHex(pose.first?0x61f6c1:0x194750);
    gateKit.second.lamp.color.setHex(pose.second?0xffd581:0x194750);
    timer(state.phase==='setup'?'—':number.format(pose.time)+' s');
    const direction=Math.sign(state.forceN??state.accelerationMs2??0);
    thrust.visible=state.drive&&direction!==0;
    thrust.position.x=x*metres;
    thrust.rotation.y=direction<0?Math.PI:0;
  }
  function paint(state) {
    const angle = (state.angleDeg??0)*Math.PI/180;
    rail.rotation.z=-angle;
    rail.position.y=.63+Math.sin(angle)*end;
    rail.updateWorldMatrix(true,true);
    for(const {x,body,shoe} of podpoles) {
      const point=railPoint(x,-.12);
      body.position.x=shoe.position.x=point.x;
      body.position.y=(point.y+.14)/2;
      body.scale.y=Math.max(.14,point.y-.14);
    }
    bed.material=state.surface?cork:steel;
    for(const part of benchParts[id]) {
      slots[part].visible=!state[part];
      if(part!=='cart') mountPart(part,state,0);
    }
    for(const gate of gates) mountGate(gate,state[gate]);
    for(const [index,item] of weights.entries()) item.visible=index<Math.max(1,Math.min(3,Math.ceil((state.massKg??1)/8)));
    settingsPlate(id==='newton'?number.format(state.forceN)+' N':ramp?number.format(state.angleDeg)+'°':
      id==='acceleration'?number.format(state.accelerationMs2)+' m/s²':number.format(state.launchSpeedMs)+' m/s');
    button.scale.y=state.phase==='running'?.10:.16;
    button.position.y=state.phase==='running'?.165:.202;
    place(state);
  }

  for(const part of benchParts[id]) {
    const object=parts[part], hit=part==='cart'?cartHit:object;
    const restore=()=>{partDrag=null;paint(getState());};
    register(hit,{
      id:part,
      down(point) {
        if(phaseBusy()||getState()[part]) return false;
        partDrag=object.position.clone().sub(point);
        return true;
      },
      move(point) {
        object.position.copy(point).add(partDrag);
      },
      up(_,{moved,targetId}) {
        restore();
        if(!moved||targetId===part+'-slot') dispatch({type:'install',part});
        else dispatch({type:'missed-drop'});
      },
      cancel:restore
    });
  }
  for(const gate of gates) {
    const toggle=(tick)=>dispatch({type:'gate',gate,tick});
    const restore=()=>{gateDrag=null;mountGate(gate,getState()[gate]);};
    function tickAt(point) {
      const local=rail.worldToLocal(point.clone());
      const estimate=(local.x-gateDrag.offset)*2/metres;
      if(Math.abs(local.z)>.79||Math.abs(estimate)>10.1) return null;
      return ticks.reduce((best,candidate)=>Math.abs(candidate-estimate)<Math.abs(best-estimate)?candidate:best,ticks[0]);
    }
    register(gateKit[gate].grip,{
      id:'gate-'+gate,
      down(point) {
        if(phaseBusy()) return false;
        const tick=getState()[gate];
        const local=rail.worldToLocal(point.clone());
        gateDrag = tick===null ? {offset:0,height:gateAxisY} : {offset:local.x-tick*metres/2,height:local.y};
        return true;
      },
      plane() {
        const normal=new THREE.Vector3(0,1,0).applyQuaternion(rail.quaternion);
        return new THREE.Plane().setFromNormalAndCoplanarPoint(normal,railPoint(0,gateDrag.height));
      },
      move(point) {
        const tick=tickAt(point);
        mountGate(gate,tick??getState()[gate]);
      },
      up(point,{moved}) {
        const original=getState()[gate], other=getState()[gate==='first'?'second':'first'];
        const defaults=gate==='first'?[1,2,-1]:[4,3,-2];
        const tick=moved?tickAt(point):defaults.find(candidate=>candidate!==other);
        restore();
        if(moved&&tick===null) dispatch({type:'missed-gate'});
        else if((moved||original===null)&&tick!==original) toggle(tick);
      },
      cancel:restore
    });
  }
  register(button,{id:'release',down:()=>!phaseBusy(),up:(_,event)=>{if(!event.moved) dispatch({type:'release'});}});

  return {
    view:{target:[0,ramp?2.07:.66,0],position:[3.25,ramp?6.3:5.3,8.85]},
    paint,
    frame() {
      if(!phaseBusy()) return false;
      place(getState());
      return true;
    }
  };
}

export const mountUniform3D = api=>mountTrack('uniform',api);
export const mountAcceleration3D = api=>mountTrack('acceleration',api);
export const mountNewton3D = api=>mountTrack('newton',api);
export const mountIncline3D = api=>mountTrack('incline',api);
