import {workshop} from './electrical-instruments-three.js?v=123';
import {rigLayout,rigColors} from './mechanics-rig-layout.js?v=120';
import {double_inclinePractice,free_wedgePractice,ladder_balancePractice,beam_supportsPractice,three_stringsPractice,
  slide_tipPractice,accelerating_pendulumPractice,atwood_inertiaPractice} from './mechanics-rig-practice.js?v=123';

export function mountMechanicalRig(api,rig){
  const {THREE,group,getState,dispatch,register,tag,apparatus}=api;
  const {box,cylinder,material,groupAt,place,label,t}=workshop(api);
  const palette=Object.fromEntries(Object.entries(rigColors).map(([name,color])=>[name,
    material(color,name==='metal'||name==='silver'?{metalness:.33,roughness:.4}:{})]));
  const {ink,metal,silver,teal,orange}=palette;
  const invisible=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const language=t(['vi-VN','en-US']);
  const read=new Intl.NumberFormat(language,{minimumFractionDigits:3,maximumFractionDigits:3});
  const fmt=new Intl.NumberFormat(language,{maximumFractionDigits:2});
  const primary=rig.fields[0],metric=rig.columns[1];
  const {key,min,max,step}=primary;
  const busy=()=>getState().phase==='running';
  const z=-.58;
  const planeAt=z=>new THREE.Plane(new THREE.Vector3(0,0,1),-z);
  const setting=n=>fmt.format(n)+(primary.unit?' '+primary.unit:'');
  const snap=n=>Number(Math.max(min,Math.min(max,min+Math.round((n-min)/step)*step)).toFixed(6));
  box(group,ink,[8.24,.24,4.53],0,0,0);
  box(group,material(0xc5e3e8),[8.12,.081,4.41],0,.148,0);
  for(const x of [-3.90,3.90])for(const depth of [-2.058,2.058])cylinder(group,metal,.062,.021,x,.20,depth);
  // Empty stages still reserve space for the highest angle of each rig.
  const cameraTop=box(group,invisible,[.01,.01,.01],-.8,3.79,z);
  cameraTop.visible=false;
  const geometry={box:new THREE.BoxGeometry(1,1,1),ball:new THREE.SphereGeometry(.5,30,22),
    disc:new THREE.CylinderGeometry(.5,.5,1,42).rotateX(Math.PI/2)};
  const pool=[];
  const detail=mesh=>{mesh.raycast=()=>{};return mesh;};
  function frameGeometry(items){
    items.forEach((item,i)=>{
      const {shape,x,y,w,h,a,d,z:dz,tone}=item;
      const mesh=pool[i]??=place(geometry[shape],palette[tone],group,0,0,0);
      mesh.geometry=geometry[shape];mesh.material=palette[tone];
      mesh.scale.set(w,h,d);mesh.position.set(x,y,z+dz);mesh.rotation.z=a;
      mesh.visible=true;
    });
    for(let i=items.length;i<pool.length;i++)pool[i].visible=false;
  }
  let preview,drag;
  const assemblies=[];
  const prototype=rigLayout(rig,rig.initial(),0);
  const adjust=rig.adjust??{
    ladder_balance:'second',beam_supports:'probe',slide_tip:'probe',three_strings:'first',
    double_incline:'second',accelerating_pendulum:'second',atwood_inertia:'probe',free_wedge:'first',
  }[rig.id];
  function component(part){
    const obj=groupAt(0,0,0),coat=palette[part.tone],kind=part.shape;
    const body=new THREE.Group();
    obj.add(body);
    if(kind==='weight'){
      cylinder(body,ink,.43,.94,0,0,0);
      for(const y of [-.29,0,.29])cylinder(body,coat,.5,.19,0,y,0);
      detail(cylinder(body,silver,.35,.073,0,.474,0));
      detail(cylinder(body,metal,.23,.084,0,.525,0));
      place(new THREE.TorusGeometry(.15,.04,9,25),silver,body,0,.56,0);
    }else{
      place(geometry[kind],coat,body,0,0,0);
      if(kind==='disc'){
        const spoke=rig.id==='accelerating_pendulum'?ink:silver;
        cylinder(body,spoke,.36,.053,0,0,.515).rotation.x=Math.PI/2;
        box(body,ink,[.066,.42,.035],0,.21,.555);
        cylinder(body,metal,.128,.13,0,0,.57).rotation.x=Math.PI/2;
        if(rig.id!=='accelerating_pendulum'){
          for(const x of [-.228,.228])detail(cylinder(body,ink,.069,.026,x,0,.549)).rotation.x=Math.PI/2;
          detail(cylinder(body,ink,.055,.025,0,0,.639)).rotation.x=Math.PI/2;
        }
      }else if(kind==='box'){
        box(body,ink,[.78,.62,.06],0,0,.50);
        box(body,coat,[.61,.30,.044],0,0,.54);
        box(body,silver,[.40,.044,.65],0,.50,0);
        detail(box(body,ink,[.98,.10,.98],0,-.462,0));
        for(const x of [-.37,.37])detail(cylinder(body,silver,.055,.05,x,.503,0));
      }else{
        cylinder(body,ink,.139,.14,0,.48,0);
        detail(cylinder(body,silver,.087,.077,0,.576,0));
      }
    }
    box(body,invisible,[1.17,1.20,1.07],0,0,0);
    return {obj,body};
  }
  function valueAt(point){
    const dx=point.x-drag.start.x,dy=point.y-drag.start.y;
    const p=getState().params;
    if(rig.drag)return snap(rig.drag(p,dx,dy));
    switch(rig.id){
      case 'beam_supports':return snap(p.position+dx/4.36);
      case 'ladder_balance':{
        const a=p.angle*Math.PI/180;
        return snap(p.position+(dx*Math.cos(a)+dy*Math.sin(a))/3.21);
      }
      case 'slide_tip':return snap(p.height+dy/1.67);
      case 'three_strings':return snap(Math.atan2(point.y-1.19,-.85-point.x)*180/Math.PI);
      case 'accelerating_pendulum':return snap(9.81*(-.85-point.x)/Math.max(.15,3.13-point.y));
      case 'double_incline':return snap(p.right+dy*36);
      default:return snap(p[key]+dx*(max-min)/2.2);
    }
  }
  for(const [i,part] of Object.values(prototype.parts).entries()){
    const {obj,body}=component(part),name=part.key,color=palette[part.tone];
    const tray=[-3.05+i*1.23,.47,1.54];
    const slot=groupAt(0,0,0);
    box(slot,invisible,[.58,.47,.46],0,0,0);
    for(const x of [-.27,.27]){
      box(slot,color,[.046,.39,.045],x,0,.17);
      for(const y of [-.19,.19])box(slot,color,[.14,.05,.045],x*.81,y,.17);
    }
    const trayBase=box(group,metal,[.91,.045,.74],tray[0],.211,tray[2]);
    register(slot,{id:'rig-'+name+'-slot'});
    register(obj,{id:'rig-'+name,plane:()=>planeAt(slot.position.z),
      down(point){
        if(busy()||getState().fitted[name]&&name!==adjust)return false;
        drag={adjusting:getState().fitted[name],start:point.clone(),grip:obj.position.clone().sub(point)};
        return true;
      },
      move(point){
        if(drag.adjusting){preview=valueAt(point);paint(getState());}
        else obj.position.copy(point).add(drag.grip);
      },
      up(point,event){
        preview=undefined;
        if(drag.adjusting){
          if(event.moved)dispatch({type:'set',key,value:valueAt(point)});
        }else{
          const correct=!event.moved||event.targetId==='rig-'+name+'-slot'||point.distanceTo(slot.position)<.46;
          dispatch({type:correct?'fit':'wrong',key:name});
        }
        drag=undefined;
        paint(getState());
      },
      cancel(){drag=undefined;preview=undefined;paint(getState());},
    });
    tag?.(obj,()=>getState().fitted[name]?'':t(rig.parts[i]),{priority:1});
    assemblies.push({name,obj,body,slot,tray,trayBase});
  }
  function button(action,x,name,paint){
    const btn=groupAt(x,.284,1.62);
    box(btn,ink,[1.42,.17,.72],0,0,0);
    const cap=box(btn,paint,[1.33,.127,.62],0,.145,0);
    label(btn,0,.212,0,1.26,.293,{ink:'#102b3a',size:.70})(t(name));
    register(btn,{id:'rig-'+action,up(_p,event){if(!event.moved)dispatch({type:action});}});
    tag?.(cap,()=>action==='arm'&&getState().armed?'':t(name),{priority:action==='start'?3:2});
  }
  button('arm',1.56,rig.arm,teal);
  button('start',3.13,rig.run,orange);
  const scale=groupAt(2.35,.288,.54);
  box(scale,ink,[2.98,.19,.64],0,0,0);
  box(scale,silver,[2.56,.04,.064],0,.113,.12);
  const line=label(scale,0,.10,-.132,2.33,.202,{size:.75});
  const handle=box(scale,orange,[.278,.148,.286],0,.183,.117);
  detail(box(handle,ink,[.13,.039,.80],0,.507,0));
  const tick=1.234;
  const marker=box(group,invisible,[.01,.01,.01],2.35+tick,.471,.657);
  marker.visible=false;
  register(marker,{id:'rig-adjust-max'});
  let offset;
  const at=point=>snap(min+(max-min)*(point.x-scale.position.x+tick-offset)/(2*tick));
  register(handle,{id:'rig-adjust',plane:planeAt(.657),
    down(point){if(busy())return false;offset=point.x-scale.position.x-handle.position.x;return true;},
    move(point){preview=at(point);paint(getState());},
    up(point,event){preview=undefined;if(event.moved)dispatch({type:'set',key,value:at(point)});paint(getState());},
    cancel(){preview=undefined;paint(getState());},
  });
  tag?.(handle,()=>t(rig.primary)+' · '+setting(preview??getState().params[key]),{priority:5});
  const reader=groupAt(2.96,.31,-1.08);
  box(reader,ink,[1.92,.25,1.24],0,0,0);
  box(reader,silver,[1.82,.36,1.18],0,.236,0);
  label(reader,0,.42,-.33,1.44,.23,{ink:'#133444',size:.76})(t(rig.meter));
  const screen=label(reader,0,.42,.127,1.59,.504,{background:'#0b303b',ink:'#aeffe8',size:.75});
  const lamp=cylinder(reader,material(0x55e6c2,{emissive:0x198777}),.045,.038,.73,.42,-.35);
  let display;
  tag?.(reader,()=>t(rig.meter)+' · '+display,{priority:7,anchor:[0,2.45,0]});
  function draw(s,n){
    const {items,parts}=rigLayout(rig,s,n);
    frameGeometry(items);
    for(const {name,obj,body,slot,tray,trayBase} of assemblies){
      const p=parts[name],placed=s.fitted[name];
      slot.position.set(p.x,p.y,z+p.z);
      slot.visible=!placed;
      trayBase.visible=!placed;
      const size=placed?1:Math.min(.65/p.w,.45/p.h,.57/p.d,1.4);
      body.scale.set(p.w*size,p.h*size,p.d*size);
      if(placed)obj.position.copy(slot.position);
      else obj.position.set(...tray);
      obj.rotation.z=placed?p.a:0;
    }
  }
  function paint(state){
    const s=preview===undefined?state:{...state,params:{...state.params,[key]:preview}};
    const row=preview===undefined?rig.measure(s):null;
    display=(row?read.format(row[metric.key]):'—')+(metric.unit?' '+metric.unit:'');
    lamp.visible=s.armed&&!rig.issue(s)&&preview===undefined;
    screen(display);
    line(t(rig.primary)+' · '+setting(s.params[key]));
    handle.position.x=-tick+2*tick*(s.params[key]-min)/(max-min);
    draw(s,preview===undefined?apparatus.progress():0);
  }
  return {paint,view:{target:[0,1.13,-.04],position:[1.48,6.67,12.74]},frame(){
    if(!busy())return false;
    draw(getState(),apparatus.progress());
    return true;
  }};
}
export const mountDoubleIncline3D=api=>mountMechanicalRig(api,double_inclinePractice);
export const mountFreeWedge3D=api=>mountMechanicalRig(api,free_wedgePractice);
export const mountLadderBalance3D=api=>mountMechanicalRig(api,ladder_balancePractice);
export const mountBeamSupports3D=api=>mountMechanicalRig(api,beam_supportsPractice);
export const mountThreeStrings3D=api=>mountMechanicalRig(api,three_stringsPractice);
export const mountSlideTip3D=api=>mountMechanicalRig(api,slide_tipPractice);
export const mountAcceleratingPendulum3D=api=>mountMechanicalRig(api,accelerating_pendulumPractice);
export const mountAtwoodInertia3D=api=>mountMechanicalRig(api,atwood_inertiaPractice);
