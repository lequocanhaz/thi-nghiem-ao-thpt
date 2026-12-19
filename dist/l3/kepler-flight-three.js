import {workshop} from './electrical-instruments-three.js?v=123';
import {escape_speedPractice,flightParts,flightSample,keplerPractice,orbitPractice} from './kepler-flight-practice.js?v=188';

const units={
  orbit:{start:['Phóng tiếp tuyến','Launch tangentially'],tune:['Khớp tốc độ','Set circular speed'],meter:['Chu kì','Period']},
  kepler:{start:['Chạy quỹ đạo','Start orbit'],meter:['Chu kì','Period']},
  escape_speed:{start:['Phóng xuyên tâm','Launch radially'],tune:['Đặt ngưỡng','Set threshold'],meter:['Cơ năng','Energy']},
};

function mountFlight(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,radial=id==='escape_speed',stellar=id==='kepler',names=units[id];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:7});
  const show=(number,unit)=>fmt.format(number)+(unit?' '+unit:'');
  const {key,min,max,step,unit,label:setting}=practice.fields.find(f=>f.key===practice.control);
  const meterUnit=practice.columns.find(col=>col.key===practice.metric).unit;
  const center=radial?[-2.46,1.16,-.60]:stellar?[-.27,1.15,-.42]:[-.91,.66,-.42];
  const parked={host:[-2.54,.62,1.22],vehicle:[-1.19,.55,1.40],receiver:[.19,.44,1.40]};
  const vehicleKey=stellar?'orbiter':'launcher',receiverKey=radial?'energy':'gate';
  const busy=()=>getState().phase==='running';
  box(group,paints.ink,[7.98,.24,4.46],0,0,0);
  box(group,paints.shell,[7.83,.06,4.31],0,.14,0);
  for(const x of [-3.78,3.78])for(const z of [-2.03,2.03])cylinder(group,paints.silver,.056,.026,x,.18,z);

  // Real-apparatus reference: a low-friction air table / air-track station,
  // two fixed focus pins, a glider, a tangent launcher and an optical gate.
  // The rear wall and cabinet keep the apparatus in a bright school lab.
  let referenceRing=null;
  if(id==='orbit'){
    box(group,paints.shell,[7.86,2.15,.12],0,1.32,-2.16);
    box(group,paints.frame,[2.05,1.18,.08],-2.62,1.72,-2.08);
    box(group,paints.frame,[2.05,1.18,.08],2.62,1.72,-2.08);
    box(group,paints.teal,[1.78,.88,.06],-2.62,1.72,-2.00);
    box(group,paints.blue,[1.78,.88,.06],2.62,1.72,-2.00);
    box(group,paints.ink,[6.94,.12,3.52],0,.30,-.02);
    box(group,paints.deck,[6.76,.055,3.34],0,.39,-.02);
    for(const x of [-3.28,3.28])box(group,paints.silver,[.055,.09,3.18],x,.47,-.02);
    for(const z of [-1.56,1.56])box(group,paints.silver,[6.58,.09,.055],0,.47,z-.02);
    const airRing=new THREE.Mesh(new THREE.TorusGeometry(1,.012,8,96),new THREE.MeshBasicMaterial({color:0xf6b54c}));
    airRing.position.set(center[0],.67,center[2]); airRing.rotation.x=-Math.PI/2; airRing.scale.setScalar(1); referenceRing=airRing; group.add(airRing);
    const ruler=new THREE.Mesh(new THREE.BoxGeometry(5.7,.018,.07),new THREE.MeshBasicMaterial({color:0x203eac}));
    ruler.position.set(center[0],.50,center[2]+1.18); group.add(ruler);
    for(let i=-10;i<=10;i++){
      const tick=box(group,paints.shell,[.018,.04,.14],center[0]+i*.24,.53,center[2]+1.18);
      tick.scale.z=i%5===0?.20:.11;
    }
    label(group,0,2.45,-2.01,2.65,.30,{background:'#173b62',ink:'#e9fbff',size:.60})(t(['BÀN QUỸ ĐẠO KEPLER','KEPLER ORBIT AIR TABLE']));
  }

  function keycap(id,x,z,copy,color,type){
    const part=groupAt(x,.24,z);
    box(part,paints.ink,[.97,.17,.69],0,0,0);
    const top=box(part,color,[.88,.13,.58],0,.14,0);
    label(part,0,.21,0,.83,.24,{ink:'#123344',size:.66})(t(copy));
    register(part,{id,up(_point,event){if(!event.moved)dispatch({type});}});
    tag?.(top,()=>{
      const state=getState();
      return (type==='zero'&&state.zero)||(type==='tune'&&state.tuned)?'':t(copy);
    },{priority:type==='start'?3:2});
  }
  keycap('flight-zero',1.08,1.55,['Đặt mốc','Zero'],paints.orange,'zero');
  if(names.tune)keycap('flight-tune',2.20,1.55,names.tune,paints.teal,'tune');
  keycap('flight-start',3.34,1.55,names.start,paints.red,'start');

  const panel=groupAt(2.97,.30,-1.52);
  box(panel,paints.ink,[1.67,.27,1.00],0,0,0);
  box(panel,paints.silver,[1.52,.22,.86],0,.19,0);
  label(panel,0,.307,-.26,1.42,.20,{ink:'#132d42'})(t(names.meter));
  const read=label(panel,0,.307,.081,1.38,.384,{background:'#103444',ink:'#b4ffe3',size:.63});
  let meterText='— '+meterUnit;
  tag?.(panel,()=>t(names.meter)+' · '+meterText,{priority:5,anchor:[0,.70,0]});
  const statusLight=cylinder(panel,paints.teal,.046,.033,.61,.311,-.277);

  const guide=groupAt(2.27,.29,.33);
  box(guide,paints.ink,[2.73,.18,.54],0,0,0);
  box(guide,paints.silver,[2.18,.025,.05],0,.106,.062);
  const grip=box(guide,paints.orange,[.27,.21,.22],0,.18,.062);
  const scaleMark=label(guide,0,.107,-.122,1.52,.156,{ink:'#e5fcf5',size:.61});
  const targetMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const maxMark=box(group,targetMaterial,[.01,.01,.01],guide.position.x+1.07,.47,.39);
  maxMark.visible=false;
  register(maxMark,{id:'flight-adjust-max'});
  let preview,offset=0;
  const position=number=>-1.07+2.14*(number-min)/(max-min);
  function controlAt(point){
    const portion=Math.min(1,Math.max(0,(point.x-offset-guide.position.x+1.07)/2.14));
    return Number((min+Math.round(portion*(max-min)/step)*step).toFixed(6));
  }
  register(grip,{id:'flight-adjust',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.391),
    down(point){
      if(busy())return false;
      offset=point.x-guide.position.x-grip.position.x;
      return true;
    },
    move(point){preview=controlAt(point);paint(getState());},
    up(point,event){
      preview=undefined;
      if(event.moved)dispatch({type:'set',key,value:controlAt(point)});
      paint(getState());
    },
    cancel(){preview=undefined;paint(getState());},
  });
  tag?.(grip,()=>t(setting)+' · '+show(preview??getState().params[key],unit),{priority:4,anchor:[0,-.05,.1]});

  const centralBody=groupAt(...parked.host);
  const globeMaterial=material(stellar?0xffb644:0x4597c4,{roughness:.63,
    emissive:stellar?0x97661e:0x123556,emissiveIntensity:stellar?.67:.17});
  place(new THREE.SphereGeometry(1,40,28),globeMaterial,centralBody,0,0,0);
  const guidePaint=new THREE.LineBasicMaterial({color:stellar?0xffdf8d:0xb5ecf2,transparent:true,opacity:.66});
  for(const degrees of [-56,-30,0,30,56]){
    const latitude=degrees*Math.PI/180;
    const points=Array.from({length:64},(_,i)=>new THREE.Vector3(Math.cos(latitude)*1.006*Math.cos(i*Math.PI/32),
      Math.sin(latitude)*1.006,Math.cos(latitude)*1.006*Math.sin(i*Math.PI/32)));
    centralBody.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),guidePaint));
  }
  cylinder(group,paints.ink,.76,.14,center[0],.24,center[2]);
  cylinder(group,paints.silver,.59,.055,center[0],.347,center[2]);

  const launchTray=groupAt(...parked.vehicle);
  box(launchTray,paints.frame,[.80,.23,.54],0,-.04,0);
  box(launchTray,paints.orange,[.66,.12,.45],0,.13,0);
  const object=groupAt(...parked.vehicle);
  if(radial){
    const body=cylinder(object,paints.orange,.114,.51,0,0,0);
    body.rotation.z=-Math.PI/2;
    const tip=place(new THREE.ConeGeometry(.114,.21,24),paints.red,object,.36,0,0);
    tip.rotation.z=-Math.PI/2;
    for(const z of [-.105,.105])box(object,paints.silver,[.20,.049,.18],-.22,0,z);
  }else{
    box(object,paints.orange,[.27,.23,.28],0,0,0);
    for(const x of [-.29,.29]){
      box(object,paints.blue,[.25,.04,.26],x,0,0);
      for(const z of [-.07,0,.07])box(object,paints.silver,[.19,.016,.013],x,.029,z);
    }
    const dish=cylinder(object,paints.silver,.078,.069,.029,.158,-.038);
    dish.rotation.x=.28;
  }
  object.visible=false;

  const receiver=groupAt(...parked.receiver);
  box(receiver,paints.ink,[.51,.24,.55],0,-.075,0);
  cylinder(receiver,paints.frame,.060,.65,0,.315,0);
  if(radial){
    box(receiver,paints.blue,[.41,.28,.33],0,.64,0);
    box(receiver,paints.teal,[.28,.098,.025],0,.67,.177);
  }else{
    box(receiver,paints.orange,[.46,.14,.29],0,.63,0);
    for(const z of [-.145,.145])box(receiver,paints.teal,[.12,.27,.095],.17,.55,z);
  }
  const guideGeometry=new THREE.BufferGeometry();
  const guidePoints=new Float32Array(3*122);
  guideGeometry.setAttribute('position',new THREE.BufferAttribute(guidePoints,3));
  const pathPaint=new THREE.LineBasicMaterial({color:0x216e85});
  const path=new THREE.Line(guideGeometry,pathPaint);
  group.add(path);
  let lastShape='';
  const landingSlots={};
  function draggable(name,object,restore){
    const slot=box(group,targetMaterial,[.77,.58,.58],0,0,0);
    let grab;
    landingSlots[name]=slot;
    register(slot,{id:'flight-'+name+'-slot'});
    register(object,{id:'flight-'+name,plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),-slot.position.z),
      down(point){
        if(busy()||getState().fitted[name])return false;
        grab=object.position.clone().sub(point);
        return true;
      },
      move(point){object.position.copy(point).add(grab);},
      up(point,event){
        const onTarget=event.targetId==='flight-'+name+'-slot'||point.distanceTo(slot.position)<.47;
        restore(getState());
        dispatch({type:!event.moved||onTarget?'fit':'drop',key:name});
      },
      cancel(){restore(getState());},
    });
    tag?.(object,()=>getState().fitted[name]?'':t(flightParts[name]),{priority:3});
  }
  draggable('host',centralBody,paint);
  draggable(vehicleKey,launchTray,paint);
  draggable(receiverKey,receiver,paint);

  function sceneSize(p){
    const e=p.eccentricity??0;
    if(radial)return .58+.23*(p.radius-2000)/8000;
    if(stellar)return (.90+1.37*(p.axis/5)**.49)/(1+e);
    return 1.06+1.12*Math.sqrt((p.radius-6500)/23500);
  }
  const rayColor=state=>{
    if(!radial||state.phase==='setup')return 0x216e85;
    const regime=flightSample(id,state).regime;
    return regime<0?0x985433:regime===0?0x3b7b89:0x297d58;
  };
  function applyPath(p,scale){
    const e=p.eccentricity??0,signature=scale+':'+e;
    if(signature===lastShape)return;
    lastShape=signature;
    for(let i=0;i<122;i++){
      const a=i*Math.PI*2/121;
      const x=radial?1+3*i/121:Math.cos(a)-e,z=radial?0:-Math.sin(a)*Math.sqrt(1-e*e);
      guidePoints.set([center[0]+scale*x,center[1],center[2]+scale*z],3*i);
    }
    guideGeometry.attributes.position.needsUpdate=true;
    guideGeometry.computeBoundingSphere();
  }
  function fly(s,p=s.params){
    const size=sceneSize(p);
    const apoapsis=stellar?-1-(p.eccentricity??0):1;
    const pose=s.phase==='setup'?radial?{distance:1}:{x:apoapsis,z:0}:apparatus.pose();
    const x=radial?pose.distance:pose.x,z=radial?0:pose.z;
    object.visible=s.fitted[vehicleKey];
    object.position.set(center[0]+x*size,center[1],center[2]+z*size);
    if(!radial&&s.phase==='running'){
      const eccentricity=p.eccentricity??0,cosine=x+eccentricity;
      object.rotation.y=Math.atan2(cosine*Math.sqrt(1-eccentricity**2),z/Math.sqrt(1-eccentricity**2));
    }else object.rotation.y=radial?0:Math.PI/2;
  }
  function paint(s){
    const p={...s.params,[key]:preview??s.params[key]},size=sceneSize(p),e=p.eccentricity??0;
    if(referenceRing)referenceRing.scale.setScalar(size);
    const gatePosition=stellar?-1-e:1;
    const edgeX=center[0]+size*gatePosition,receiverX=center[0]+size*(radial?3.85:gatePosition);
    const receiverY=radial?.48:.57,receiverZ=center[2]+(radial?.56:.27);
    centralBody.position.set(...(s.fitted.host?center:parked.host));
    const bodyRadius=radial?size:stellar?Math.min(.45,Math.max(.105,.55*size*(1-e))):.23;
    centralBody.scale.setScalar(s.fitted.host?bodyRadius:.40);
    launchTray.position.set(...(s.fitted[vehicleKey]?[edgeX,.41,center[2]-.38]:parked.vehicle));
    receiver.position.set(...(s.fitted[receiverKey]?[receiverX,receiverY,receiverZ]:parked.receiver));
    landingSlots.host.position.set(...center);
    landingSlots[vehicleKey].position.set(edgeX,.47,center[2]-.40);
    landingSlots[receiverKey].position.set(receiverX,receiverY+.25,receiverZ);
    landingSlots.host.visible=!s.fitted.host;
    landingSlots[vehicleKey].visible=s.fitted.host&&!s.fitted[vehicleKey];
    landingSlots[receiverKey].visible=s.fitted[vehicleKey]&&!s.fitted[receiverKey];
    grip.position.x=position(p[key]);
    scaleMark(show(p[key],unit));
    const row=practice.measure(s);
    meterText=row?show(row[practice.metric],meterUnit):'— '+meterUnit;
    read(meterText);
    statusLight.visible=s.zero;
    path.visible=s.fitted.host;
    pathPaint.color.setHex(rayColor(s));
    applyPath(p,size);
    fly(s,p);
  }
  return {paint,view:{target:[-.05,.67,-.06],position:[1.78,7.30,10.59]},frame(){
    if(!busy())return false;
    fly(getState());
    return true;
  }};
}

export const mountCircularOrbit3D=api=>mountFlight(api,orbitPractice);
export const mountKeplerPeriod3D=api=>mountFlight(api,keplerPractice);
export const mountEscapeFlight3D=api=>mountFlight(api,escape_speedPractice);
