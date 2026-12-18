import {workshop} from './electrical-instruments-three.js?v=123';
import {banked_turnPractice,fitNames,gyroscopePractice,orbitSample,rotating_planetPractice} from './orbit-mechanics-practice.js?v=124';

const unitUp=[0,1,0];
function bench(api,practice,config){
  const kit=workshop(api),{t,paints,groupAt,box,cylinder,label}=kit;
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
  const display=(n,unit)=>fmt.format(n)+' '+unit;
  const transparent=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  box(group,paints.ink,[6.75,.20,4.51],0,0,0);
  box(group,paints.shell,[6.60,.066,4.37],0,.113,0);
  for(const x of [-3.19,3.19])for(const z of [-2.03,2.03])cylinder(group,paints.silver,.052,.024,x,.155,z);
  const busy=()=>getState().phase==='running';
  function key(id,x,z,text,paint,action){
    const body=groupAt(x,.225,z);
    box(body,paints.frame,[.81,.16,.67],0,0,0);
    const cap=box(body,paint,[.73,.14,.60],0,.138,0);
    label(body,0,.211,0,.63,.248,{ink:'#122b3a',size:.65})(t(text));
    register(body,{id,up:(_point,event)=>{if(!event.moved)dispatch({type:action});}});
    tag?.(cap,t(text),{priority:2});
  }
  key('orbit-zero',1.05,1.41,['Chỉnh mốc','Zero'],paints.orange,'zero');
  key('orbit-start',2.44,1.41,config.start,paints.red,'start');
  const panel=groupAt(2.20,.229,-1.44);
  box(panel,paints.ink,[1.61,.264,.95],0,0,0);
  box(panel,paints.silver,[1.49,.249,.85],0,.190,0);
  label(panel,0,.32,-.258,1.4,.174,{ink:'#132d43',size:.64})(t(config.meter));
  const meter=label(panel,0,.319,.084,1.35,.402,{background:'#112d41',ink:'#adffe0',size:.62,
    mobile:t(config.meter),priority:5});
  const lamp=cylinder(panel,paints.teal,.045,.025,.61,.328,-.271);
  const bar=groupAt(1.72,.222,.51);
  box(bar,paints.ink,[2.40,.159,.49],0,0,0);
  box(bar,paints.silver,[1.89,.019,.050],0,.091,.052);
  const thumb=box(bar,paints.orange,[.234,.193,.204],0,.177,.052);
  const valueDisplay=label(bar,0,.093,-.117,1.02,.152,{ink:'#dcfbef',size:.61});
  function target(id,position,size=[.52,.43,.54]){
    const body=box(group,transparent,size,...position);
    register(body,{id});
    return body;
  }
  const far=target('orbit-setting-max',[bar.position.x+.93,.40,.568],[.012,.012,.012]);far.visible=false;
  const slots=[];
  function part(name,object,position,restore,size){
    const socket=target('orbit-'+name+'-slot',position,size);
    let grab;
    slots.push({name,socket});
    register(object,{id:'orbit-'+name,plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),-socket.position.z),
      down(point){
        if(busy()||getState().fitted[name])return false;
        grab=object.position.clone().sub(point);
        return true;
      },
      move(point){object.position.copy(point).add(grab);},up(point,event){
        const landed=event.targetId==='orbit-'+name+'-slot'||point.distanceTo(socket.position)<.36;
        restore(getState());
        dispatch({type:!event.moved||landed?'fit':'drop',key:name});
      },
      cancel(){restore(getState());},
    });
    tag?.(object,()=>getState().fitted[name]?'':t(fitNames[name]),{priority:1});
    return socket;
  }
  let preview, x0=0, applyVisual=()=>{};
  const {parameter,unit}=config;
  const {min,max,step}=practice.fields.find(field=>field.key===parameter);
  function paint(state){
    const selected=preview??state.params[parameter],reading=practice.measure(state);
    const readingValue=reading?.[config.read]??(state.phase==='slipped'?
      orbitSample(practice.id,state.params).latAccel:undefined);
    meter(readingValue===undefined?'— '+config.readUnit:display(readingValue,config.readUnit));
    lamp.visible=state.zero;
    valueDisplay(display(selected,unit));
    thumb.position.x=-.93+1.86*(selected-min)/(max-min);
    for(const {name,socket} of slots)socket.visible=!state.fitted[name];
    applyVisual(state,{...state.params,[parameter]:selected});
  }
  const pointerPlane=new THREE.Plane(new THREE.Vector3(0,0,1),-.563);
  const controlValue=point=>{
    const portion=Math.min(1,Math.max(0,(point.x-x0-bar.position.x+.93)/1.86));
    return Number((min+Math.round(portion*(max-min)/step)*step).toFixed(5));
  };
  register(thumb,{id:'orbit-setting',plane:pointerPlane,down(point){
    if(busy())return false;
    x0=point.x-bar.position.x-thumb.position.x;
    return true;
  },move(point){preview=controlValue(point);paint(getState());},up(point,event){
    preview=undefined;
    if(event.moved)dispatch({type:'set',key:parameter,value:controlValue(point)});
    paint(getState());
  },cancel(){preview=undefined;paint(getState());}});
  tag?.(thumb,()=>t(config.setting)+' · '+display(preview??getState().params[parameter],unit),{priority:4});
  function finish(visual,motion,view){
    applyVisual=visual;
    return {paint,view,frame(){if(!busy())return false;motion(getState(),getState().params);return true;}};
  }
  return {...kit,THREE,group,apparatus,t,part,finish};
}

export function mountGyroscope3D(api){
  const k=bench(api,gyroscopePractice,{parameter:'omega',unit:'rad/s',
    setting:['Quay riêng','Spin speed'],meter:['Tiến động','Precession'],read:'precession',readUnit:'rad/s',start:['Chạy quay','Run gyro']});
  const {THREE,group,paints,place,material,groupAt,box,cylinder,part,finish,apparatus}=k;
  const x=-.83,z=-.61,y=1.33;
  cylinder(group,paints.ink,1.18,.19,x,.24,z);
  cylinder(group,paints.silver,1.05,.086,x,.374,z);
  cylinder(group,paints.blue,.155,1.01,x,.86,z);
  const dial=new THREE.Group();group.add(dial);dial.position.set(x,.421,z);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,tick=box(dial,paints.ink,[i%4?.054:.112,.013,.024],Math.cos(a)*.94,0,Math.sin(a)*.94);
    tick.rotation.y=-a;
  }
  const lever=groupAt(-2.48,.424,1.22);
  box(lever,paints.ink,[1.73,.123,.15],.31,0,0);
  cylinder(lever,paints.orange,.146,.112,0,0,0);
  const wheel=groupAt(-1.18,.532,1.29), rotate=new THREE.Group();wheel.add(rotate);
  const disk=cylinder(rotate,material(0x40a585,{metalness:.24,roughness:.42}),.54,.193,0,0,0);
  disk.rotation.z=-Math.PI/2;
  const cap=cylinder(rotate,paints.orange,.147,.22,0,0,0);cap.rotation.z=-Math.PI/2;
  box(rotate,paints.shell,[.017,.47,.044],.11,.14,0);
  const rim=place(new THREE.TorusGeometry(.50,.023,8,52),paints.ink,rotate,.111,0,0);
  rim.rotation.y=Math.PI/2;
  const pickup=groupAt(.18,.333,1.22);
  box(pickup,paints.ink,[.47,.25,.37],0,0,0);
  box(pickup,paints.orange,[.39,.203,.29],0,.20,0);
  box(pickup,paints.teal,[.04,.077,.124],-.226,.19,0);
  const axleReach=arm=>.67+.99*Math.sqrt(arm/.75);
  const scaleWheel=radius=>.55+.88*Math.sqrt(radius/1.5);
  function motion(s,p){
    const {yaw,spin}=apparatus.pose();
    lever.position.set(...(s.fitted.arm?[x,y,z]:[-2.48,.424,1.22]));
    lever.rotation.y=s.fitted.arm?yaw:0;
    const reach=axleReach(p.arm);
    if(s.fitted.disk)wheel.position.set(x+reach*Math.cos(yaw),y,z-reach*Math.sin(yaw));
    else wheel.position.set(-1.18,.532,1.29);
    wheel.rotation.y=s.fitted.disk?yaw:0;
    rotate.rotation.x=spin;
  }
  let initialDisk;
  function visual(s,p){
    const size=scaleWheel(p.radius);
    rotate.scale.set(1,size,size);
    pickup.position.set(...(s.fitted.encoder?[x-.74,.57,z+1.05]:[.18,.333,1.22]));
    initialDisk.position.set(x+axleReach(p.arm),y,z);
    motion(s,p);
  }
  const restore=s=>visual(s,s.params);
  part('arm',lever,[x,y,z],restore);
  initialDisk=part('disk',wheel,[x+axleReach(.05),y,z],restore,[.57,.58,.58]);
  part('encoder',pickup,[x-.74,.57,z+1.05],restore);
  return finish(visual,motion,{target:[-.17,.68,-.04],position:[2.19,6.2,9.62]});
}

export function mountRotatingPlanet3D(api){
  const k=bench(api,rotating_planetPractice,{parameter:'latitude',unit:'°',
    setting:['Vĩ độ','Latitude'],meter:['Số chỉ cân','Scale'],read:'scaleForce',readUnit:'N',start:['Quay cầu','Spin planet']});
  const {THREE,group,paints,material,place,groupAt,box,cylinder,part,finish,apparatus}=k;
  const x=-1.12,y=1.61,z=-.60,r=1.06;
  cylinder(group,paints.ink,1.27,.17,x,.241,z);
  cylinder(group,paints.silver,1.15,.08,x,.353,z);
  cylinder(group,paints.blue,.106,2.85,x,1.683,z);
  const globe=groupAt(-2.50,.626,1.28);
  place(new THREE.SphereGeometry(r,54,36),material(0x377ea6,{roughness:.59}),globe,0,0,0);
  const wire=new THREE.LineBasicMaterial({color:0x9cdcd5,transparent:true,opacity:.79});
  for(const angle of [-60,-30,0,30,60]){
    const a=angle*Math.PI/180;
    const pts=Array.from({length:84},(_,i)=>{
      const b=i*Math.PI/42;return new THREE.Vector3((r+.003)*Math.cos(a)*Math.cos(b),
        (r+.003)*Math.sin(a),(r+.003)*Math.cos(a)*Math.sin(b));
    });
    globe.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),wire));
  }
  for(const angle of [0,30,60,90,120,150]){
    const a=angle*Math.PI/180;
    const pts=Array.from({length:84},(_,i)=>{
      const b=i*Math.PI/42;return new THREE.Vector3((r+.004)*Math.cos(b)*Math.cos(a),
        (r+.004)*Math.sin(b),(r+.004)*Math.cos(b)*Math.sin(a));
    });
    globe.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),wire));
  }
  const motor=groupAt(-1.27,.343,1.40);
  box(motor,paints.ink,[.58,.41,.47],0,0,0);
  box(motor,paints.orange,[.45,.197,.38],0,.291,0);
  const gauge=groupAt(-.31,.395,1.28);
  box(gauge,paints.ink,[.43,.28,.41],0,0,0);
  box(gauge,paints.orange,[.37,.18,.36],0,.18,0);
  cylinder(gauge,paints.teal,.101,.11,0,.326,0);
  const vertical=new THREE.Vector3(...unitUp);
  let mountGauge;
  function radialization(latitude,yaw){
    const a=latitude*Math.PI/180;
    return new THREE.Vector3(Math.cos(a)*Math.cos(yaw),Math.sin(a),-Math.cos(a)*Math.sin(yaw));
  }
  function motion(s,p){
    const {yaw}=apparatus.pose(), normal=radialization(p.latitude,yaw);
    if(s.fitted.scale){
      gauge.position.copy(normal.clone().multiplyScalar(r+.16).add(new THREE.Vector3(x,y,z)));
      gauge.quaternion.setFromUnitVectors(vertical,normal);
    }else {gauge.position.set(-.31,.395,1.28);gauge.quaternion.identity();}
    globe.rotation.y=s.fitted.globe?yaw:0;
  }
  function visual(s,p){
    globe.position.set(...(s.fitted.globe?[x,y,z]:[-2.50,.626,1.28]));
    globe.scale.setScalar(s.fitted.globe?1:.42);
    motor.position.set(...(s.fitted.motor?[x-.55,.57,z]:[-1.27,.343,1.40]));
    mountGauge.position.copy(radialization(p.latitude,0).multiplyScalar(r+.16).add(new THREE.Vector3(x,y,z)));
    motion(s,p);
  }
  const restore=s=>visual(s,s.params);
  part('globe',globe,[x,y,z],restore,[.92,.78,.83]);part('motor',motor,[x-.55,.57,z],restore);
  mountGauge=part('scale',gauge,[x+r+.16,y,z],restore);
  return finish(visual,motion,{target:[-.28,1.08,0],position:[2.0,5.79,9.81]});
}

export function mountBankedTurn3D(api){
  const k=bench(api,banked_turnPractice,{parameter:'trial',unit:'m/s',
    setting:['Tốc độ thử','Trial speed'],meter:['Gia tốc dọc dốc','Lateral acceleration'],read:'latAccel',readUnit:'m/s²',
    start:['Thả xe','Release car']});
  const {THREE,group,paints,material,place,groupAt,box,cylinder,label,tag,t,part,finish,apparatus}=k;
  const x=-.87,z=-.57,y=.65;
  cylinder(group,paints.ink,1.49,.166,x,.253,z);
  cylinder(group,paints.silver,1.37,.055,x,.346,z);
  const road=groupAt(-2.43,.403,1.31);
  const positions=new Float32Array(78*18);
  const surface=new THREE.BufferGeometry();surface.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const turn=place(surface,material(0x417d90,{side:THREE.DoubleSide,roughness:.67}),road,0,0,0);
  const paintedLine=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:78},(_,i)=>{
    const a=i*Math.PI/39;return new THREE.Vector3(Math.sin(a),.009,Math.cos(a));
  })),new THREE.LineBasicMaterial({color:0xffdc7a}));
  road.add(paintedLine);
  // A real teaching turntable includes guard rails, lane markers and an
  // inclinometer. Keep these attached to the configurable road so the
  // apparatus remains legible when the radius or bank angle changes.
  const guardRails=[
    place(new THREE.TorusGeometry(1,.035,10,78),paints.silver,road,0,.20,0),
    place(new THREE.TorusGeometry(1,.035,10,78),paints.silver,road,0,.20,0),
  ];
  guardRails.forEach(rail=>{rail.rotation.x=Math.PI/2;});
  const posts=new THREE.Group();road.add(posts);
  for(let i=0;i<16;i++){
    const post=box(posts,paints.frame,[.035,.24,.035],0,.08,0);
    post.userData.angle=i*Math.PI/8;
  }
  const anglePanel=groupAt(1.52,.34,-1.67);
  box(anglePanel,paints.ink,[1.30,.20,.70],0,0,0);
  box(anglePanel,paints.silver,[1.18,.16,.58],0,.16,0);
  label(anglePanel,0,.255,-.18,1.02,.16,{ink:'#173b50',size:.60})(t(['Độ nghiêng','Bank angle']));
  const angleRead=label(anglePanel,0,.255,.10,.82,.20,{background:'#123748',ink:'#b8ffea',size:.66,mobile:t(['Góc','Angle']),priority:4});
  const car=groupAt(-1.18,.362,1.28);
  box(car,paints.orange,[.63,.25,.34],0,.084,0);
  box(car,paints.red,[.28,.166,.305],-.04,.282,0);
  for(const a of [-.185,.199])for(const b of [-.177,.177]){
    const wheel=cylinder(car,paints.ink,.095,.04,a,.028,b);wheel.rotation.x=Math.PI/2;
  }
  const probe=groupAt(.08,.375,1.24);
  box(probe,paints.ink,[.31,.31,.33],0,0,0);
  box(probe,paints.teal,[.26,.14,.27],0,.177,0);
  const clamp=number=>Math.min(1,Math.max(-1,number));
  const visualRadius=radius=>1.0+.41*Math.sqrt(radius/500);
  let carSlot,probeSlot;
  let signature;
  function configure(p){
    const key=p.angle+':'+p.radius;
    if(signature===key)return;
    signature=key;
    const angle=p.angle*Math.PI/180, radius=visualRadius(p.radius);
    // Inner and outer guard rails follow the two edges of the banked lane.
    guardRails[0].scale.set(radius-.38,1,radius-.38);
    guardRails[1].scale.set(radius+.38,1,radius+.38);
    guardRails[0].position.y=-.38*Math.sin(angle)+.20;
    guardRails[1].position.y=.38*Math.sin(angle)+.20;
    for(let i=0;i<posts.children.length;i++){
      const a=i*Math.PI/8;
      const edge=i%2?radius+.38:radius-.38;
      const rise=(i%2?1:-1)*.38*Math.sin(angle);
      posts.children[i].position.set(edge*Math.sin(a),rise+.05,edge*Math.cos(a));
      posts.children[i].scale.y=1+.7*Math.sin(angle);
    }
    angleRead(`${p.angle.toFixed(0)}°`);
    const w=.38*Math.cos(angle),rise=.38*Math.sin(angle);
    const point=(a,i)=>[(radius+i*w)*Math.sin(a),i*rise,(radius+i*w)*Math.cos(a)];
    for(let step=0;step<78;step++){
      const a=step*Math.PI/39,b=(step+1)*Math.PI/39;
      positions.set([...point(a,-1),...point(a,1),...point(b,1),...point(a,-1),...point(b,1),...point(b,-1)],step*18);
    }
    surface.attributes.position.needsUpdate=true;
    surface.computeVertexNormals();surface.computeBoundingSphere();
    paintedLine.scale.set(radius,1,radius);
  }
  function motion(s,p){
    const pose=apparatus.pose(), a=p.angle*Math.PI/180;
    const distance=clamp(pose.slip)*.41,offset=visualRadius(p.radius)+distance*Math.cos(a),yaw=pose.yaw-.60;
    if(s.fitted.car){
      car.position.set(x+offset*Math.sin(yaw),y+.118+distance*Math.sin(a),z+offset*Math.cos(yaw));
      car.rotation.set(-a,yaw,0,'YXZ');
    }else {car.position.set(-1.18,.362,1.28);car.rotation.set(0,0,0);}
    if(s.fitted.probe){
      probe.position.copy(car.position).add(new THREE.Vector3(0,.42,0).applyQuaternion(car.quaternion));
      probe.rotation.copy(car.rotation);
    }else {probe.position.set(.08,.375,1.24);probe.rotation.set(0,0,0);}
  }
  function visual(s,p){
    configure(p);
    road.position.set(...(s.fitted.track?[x,y,z]:[-2.43,.403,1.31]));
    road.scale.setScalar(s.fitted.track?1:.32);
    const r=visualRadius(p.radius),yaw=-.60;
    carSlot.position.set(x+r*Math.sin(yaw),y+.24,z+r*Math.cos(yaw));
    motion(s,p);
    probeSlot.position.copy(car.position).add(new THREE.Vector3(0,.42,0).applyQuaternion(car.quaternion));
    probeSlot.visible=s.fitted.car&&!s.fitted.probe;
    turn.visible=true;
  }
  const restore=s=>visual(s,s.params);
  part('track',road,[x,y,z],restore,[.62,.38,.58]);
  carSlot=part('car',car,[x,y+.24,z+.57],restore);
  probeSlot=part('probe',probe,[x,y+.64,z+.57],restore);
  return finish(visual,motion,{target:[-.24,.52,-.12],position:[2.08,7.26,8.97]});
}
