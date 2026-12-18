import {workshop} from './electrical-instruments-three.js?v=123';
import {banked_turnPractice,fitNames,gyroscopePractice,orbitSample,rotating_planetPractice} from './orbit-mechanics-practice.js?v=184';

const unitUp=[0,1,0];
function bench(api,practice,config){
  const kit=workshop(api),{t,paints,groupAt,box,cylinder,label}=kit;
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:practice.id==='banked_turn'?5:8});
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
  const {THREE,group,paints,material,place,groupAt,box,cylinder,label,t,part,finish,apparatus}=k;
  const x=-1.05,z=-.52,y=.97, startYaw=-.65;
  const road=groupAt(-2.47,.37,1.44), car=groupAt(-1.16,.33,1.41), probe=groupAt(.01,.33,1.4);
  const enamel=material(0x136fd7,{roughness:.34}), ivory=material(0xf7fafc), asphalt=material(0x284966),
    lime=material(0x36cdb0), amber=material(0xff9a24), light=material(0xffe373);
  const deck=groupAt(x,0,z);
  cylinder(deck,paints.ink,1.49,.16,0,.247,0);
  cylinder(deck,enamel,1.435,.072,0,.363,0);
  cylinder(deck,ivory,1.34,.025,0,.408,0);
  cylinder(deck,paints.ink,.46,.14,0,.49,0);
  cylinder(deck,paints.silver,.37,.20,0,.62,0);
  cylinder(deck,lime,.295,.03,0,.73,0);
  label(deck,0,.746,0,.43,.23,{ink:'#0f2b49'})(t(['TÂM','AXIS']));
  const supports=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const arm=groupAt(x,0,z);
    arm.rotation.y=a;
    box(arm,paints.silver,[.115,.087,1.13],0,.50,.76);
    cylinder(arm,paints.ink,.073,.055,0,.46,1.27);
    const strut=cylinder(arm,enamel,.068,.40,0,.718,1);
    const cap=cylinder(arm,paints.silver,.094,.054,0,.914,1);
    supports.push({strut,cap});
  }
  // Sample every stripe on the same conical surface. Each width is measured
  // along the slope, so the horizontal projection shrinks at high angles.
  const count=144, halfWidth=.43;
  const bands=[];
  function band(lo,hi,finish,offset=0,dashed=false){
    const geometry=new THREE.BufferGeometry(),coords=new Float32Array((count+1)*6);
    geometry.setAttribute('position',new THREE.BufferAttribute(coords,3));
    const indices=[];
    for(let i=0;i<count;i++){
      if(dashed&&i%6>=3)continue;
      const j=2*i;
      indices.push(j,j+1,j+3,j,j+3,j+2);
    }
    geometry.setIndex(indices);
    finish.side=THREE.DoubleSide;
    place(geometry,finish,road,0,0,0);
    bands.push({geometry,coords,lo,hi,offset});
  }
  band(-halfWidth,halfWidth,asphalt);
  band(-.018,.018,light,.005,true);
  for(const sign of [-1,1]){
    band(sign*.32,sign*.348,ivory,.006);
    band(sign*.36,sign*.43,ivory,.005);
    band(sign*.36,sign*.43,paints.red,.009,true);
  }
  const rims=[-1,1].map(sign=>{
    const mesh=place(new THREE.TorusGeometry(1,.019,10,count),paints.silver,road,0,0,0);
    mesh.rotation.x=Math.PI/2;
    const pins=Array.from({length:16},()=>box(road,paints.frame,[.03,.095,.03],0,0,0));
    return {sign,mesh,pins};
  });
  const slotPlate=groupAt(2.21,.252,-.44);
  box(slotPlate,paints.ink,[1.61,.182,.75],0,0,0);
  box(slotPlate,ivory,[1.52,.052,.68],0,.116,0);
  label(slotPlate,0,.145,-.188,1.35,.19,{ink:'#163c62'})(t(['Góc nghiêng   /   Bán kính','Bank angle   /   Radius']));
  const angleRead=label(slotPlate,0,.146,.087,1.38,.292,{background:'#0f2945',ink:'#ffe87b',size:.65,mobile:true,priority:3});
  // The wheels turn about the local cross-track axis. The body and logger
  // inherit the bank from the local road normal.
  box(car,paints.ink,[.59,.067,.306],0,.026,0);
  box(car,amber,[.642,.117,.329],0,.10,0);
  box(car,paints.ink,[.332,.102,.277],-.041,.203,0);
  box(car,ivory,[.309,.03,.297],-.041,.27,0);
  box(car,ivory,[.037,.116,.281],-.04,.204,0);
  for(const side of [-1,1]){
    box(car,light,[.012,.055,.087],.322,.112,.1*side);
    box(car,paints.red,[.012,.055,.087],-.322,.112,.1*side);
    box(car,paints.silver,[.16,.018,.025],.216,.17,.057*side);
  }
  const wheels=[];
  for(const a of [-.196,.2])for(const side of [-1,1]){
    const wheel=new THREE.Group();
    wheel.position.set(a,0,side*.172);car.add(wheel);
    cylinder(wheel,paints.black,.093,.066,0,0,0).rotation.x=Math.PI/2;
    cylinder(wheel,paints.silver,.055,.07,0,0,0).rotation.x=Math.PI/2;
    box(wheel,paints.ink,[.079,.014,.073],0,0,0);
    wheels.push(wheel);
  }
  box(probe,paints.ink,[.261,.103,.248],0,0,0);
  box(probe,lime,[.242,.061,.235],0,.071,0);
  label(probe,0,.104,0,.197,.136,{ink:'#103459'})('a ↔');
  cylinder(probe,light,.019,.013,.092,.104,-.087);
  // Clear numbered seats remain visible until the corresponding part is fitted.
  const seats=[[-2.47,.18,1.44,1.08],[-1.16,.18,1.41,1.08],[.01,.18,1.4,.88]];
  const keys=['track','car','probe'], pads=[];
  seats.forEach(([cx,cy,cz,width],i)=>{
    const pad=groupAt(cx,cy,cz);
    const tile=box(pad,paints.frame,[width,.056,1.14],0,0,0);
    pads.push(tile);
    box(pad,ivory,[width-.063,.023,.81],0,.039,-.093);
    const captions=[['Đường vòng','Track'],['Xe đo','Car'],['Đầu đo','Sensor']];
    label(pad,0,.031,.44,width-.06,.186,{size:.72})((i+1)+'  '+t(captions[i]));
  });
  const visualRadius=radius=>1.09+.31*Math.sqrt(radius/500);
  let carSlot,probeSlot,signature;
  function configure(p){
    const key=p.angle+':'+p.radius;
    if(signature===key)return;
    signature=key;
    const angle=p.angle*Math.PI/180, radius=visualRadius(p.radius);
    const c=Math.cos(angle),sn=Math.sin(angle);
    for(const {geometry,coords,lo,hi,offset} of bands){
      for(let i=0;i<=count;i++){
        const a=i*2*Math.PI/count;
        for(let j=0;j<2;j++){
          const distance=j?hi:lo,r=radius+distance*c-offset*sn;
          coords.set([r*Math.sin(a),distance*sn+offset*c,r*Math.cos(a)],6*i+3*j);
        }
      }
      geometry.attributes.position.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
    }
    for(const {sign,mesh,pins} of rims){
      const edge=radius+sign*halfWidth*c, elevation=sign*halfWidth*sn;
      mesh.scale.set(edge,edge,1);
      mesh.position.y=elevation+.095;
      pins.forEach((pin,i)=>{
        const a=2*Math.PI*i/pins.length;
        pin.position.set(edge*Math.sin(a),elevation+.0475,edge*Math.cos(a));
      });
    }
    // The upper bearing face is tangent to the inclined track. Keep the
    // support column below its lowest edge even at the 70° limit.
    for(const {strut,cap} of supports){
      cap.rotation.x=-angle;
      cap.position.set(0,y-.029*c,radius+.029*sn);
      strut.position.z=radius+.078*sn;
      const top=y-.055*c-.068*sn;
      strut.position.y=(.516+top)/2;
      strut.scale.y=(top-.516)/.40;
    }
    angleRead(p.angle+'°  /  '+p.radius+' m');
  }
  const sensorOffset=new THREE.Vector3();
  function motion(s,p){
    const pose=apparatus.pose(), a=p.angle*Math.PI/180;
    const distance=pose.slip*.202, r=visualRadius(p.radius),yaw=pose.yaw+startYaw;
    // Contact is displaced along the slope, the axle along its normal.
    const offset=r+distance*Math.cos(a)-.096*Math.sin(a);
    if(s.fitted.car){
      car.position.set(x+offset*Math.sin(yaw),y+.096*Math.cos(a)+distance*Math.sin(a),z+offset*Math.cos(yaw));
      car.rotation.set(-a,yaw,0,'YXZ');
    }else {car.position.set(-1.16,.334,1.41);car.rotation.set(0,0,0);}
    for(const wheel of wheels)wheel.rotation.z=s.fitted.car?-pose.yaw*r/.093:0;
    sensorOffset.set(0,.338,0).applyQuaternion(car.quaternion).add(car.position);
    if(s.fitted.probe&&s.fitted.car){
      probe.position.copy(sensorOffset);
      probe.rotation.copy(car.rotation);
      probe.scale.setScalar(1);
    }else {probe.position.set(.01,.328,1.4);probe.rotation.set(0,0,0);probe.scale.setScalar(1.65);}
  }
  function visual(s,p){
    configure(p);
    road.position.set(...(s.fitted.track?[x,y,z]:[-2.47,.365,1.344]));
    road.scale.setScalar(s.fitted.track?1:.245);
    const next=keys.findIndex(key=>!s.fitted[key]);
    pads.forEach((tile,i)=>{tile.material=s.fitted[keys[i]]?lime:i===next?amber:paints.frame;});
    const r=visualRadius(p.radius);
    carSlot.position.set(x+r*Math.sin(startYaw),y+.126,z+r*Math.cos(startYaw));
    carSlot.visible=s.fitted.track&&!s.fitted.car;
    motion(s,p);
    probeSlot.position.copy(sensorOffset);
    probeSlot.visible=s.fitted.car&&!s.fitted.probe;
  }
  const restore=s=>visual(s,s.params);
  part('track',road,[x,y,z],restore,[.62,.38,.58]);
  carSlot=part('car',car,[x,y+.24,z+.57],restore);
  probeSlot=part('probe',probe,[x,y+.64,z+.57],restore);
  return finish(visual,motion,{target:[-.1,.44,-.08],position:[1.15,6.37,8.97],plotWidth:5.5,daylight:true});
}
