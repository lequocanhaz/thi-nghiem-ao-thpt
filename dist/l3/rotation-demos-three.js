import {workshop} from './electrical-instruments-three.js?v=104';
import {angular_momentumPractice,labels,rolling_racePractice,yoyo_dropPractice} from './rotation-demos-practice.js?v=109';

function toolkit(api,practice,descriptor){
  const {THREE,group,tag,register,dispatch,getState,apparatus}=api;
  const kit=workshop(api),{t,paints,place,groupAt,box,cylinder,label}=kit;
  const clear=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:6});
  const show=(value,unit)=>fmt.format(value)+' '+unit;
  const busy=()=>getState().phase==='running';
  const adjust=(key,value)=>dispatch({type:'set',key,value});
  box(group,paints.ink,[6.5,.20,4.40],0,0,0);
  box(group,paints.shell,[6.36,.067,4.26],0,.117,0);
  for(const x of [-3.05,3.05])for(const z of [-1.98,1.98])cylinder(group,paints.silver,.056,.022,x,.16,z);
  function button(id,x,z,name,paint,action){
    const unit=groupAt(x,.227,z);
    box(unit,paints.ink,[.80,.15,.68],0,0,0);
    const cap=box(unit,paint,[.71,.14,.58],0,.129,0);
    label(unit,0,.201,0,.61,.245,{ink:'#142e43',size:.65})(t(name));
    register(unit,{id,up:(_point,event)=>{if(!event.moved)action();}});
    return cap;
  }
  const zero=button('demo-tare',1.41,1.46,['MỐC','ZERO'],paints.orange,()=>dispatch({type:'tare'}));
  const release=button('demo-start',2.52,1.46,descriptor.start,paints.red,()=>dispatch({type:'start'}));
  tag?.(zero,t(labels.tare),{priority:2});
  tag?.(release,t(descriptor.start),{priority:2});
  const meter=groupAt(2.19,.24,-1.32);
  box(meter,paints.ink,[1.66,.29,1.02],0,0,0);
  box(meter,paints.silver,[1.55,.256,.91],0,.199,0);
  label(meter,0,.331,-.296,1.42,.20,{ink:'#172f43',size:.63})(t(descriptor.meter));
  const gauge=label(meter,0,.332,.06,1.39,.43,{background:'#102d41',ink:'#a6ffdf',size:.66,
    mobile:t(descriptor.meter),priority:5});
  const pilot=cylinder(meter,paints.teal,.047,.024,.59,.332,-.29);

  function target(id,x,y,z,w=.56,h=.38,d=.53){
    const mark=box(group,clear,[w,h,d],x,y,z);
    register(mark,{id});
    return mark;
  }
  let offset;
  const fitted=[];
  function physicalPart(key,body,slot,restore,read){
    fitted.push({key,slot});
    tag?.(body,()=>read?read(getState()):t(labels[key]),{priority:1});
    register(body,{id:'demo-'+key,plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),-slot.position.z),down(point){
      if(busy()||getState().fitted[key])return false;
      offset=body.position.clone().sub(point);
      return true;
    },move(point){body.position.copy(point).add(offset);},up(point,event){
      const landed=event.targetId==='demo-'+key+'-slot'||point.distanceTo(slot.position)<.36;
      restore(getState());
      dispatch({type:!event.moved||landed?'fit':'drop',key});
    },cancel:()=>restore(getState())});
  }

  const {key,min,max,step,unit,setting}=descriptor;
  const dial=groupAt(1.73,.228,.48);
  box(dial,paints.frame,[2.35,.14,.56],0,0,0);
  box(dial,paints.silver,[1.78,.025,.053],0,.079,.03);
  const knob=box(dial,paints.orange,[.242,.192,.246],0,.162,.03);
  target('demo-setting-max',dial.position.x+.89,.389,.51,.015,.015,.015).visible=false;
  const dialDisplay=label(dial,0,.084,-.156,1.06,.169,{ink:'#e7fff4',size:.61});
  let preview, grab;
  tag?.(knob,()=>t(setting)+' · '+show(preview??getState().params[key],unit),{priority:4});
  const plane=new THREE.Plane(new THREE.Vector3(0,0,1),-.51);
  const sliderValue=point=>{
    const fraction=Math.max(0,Math.min(1,(point.x-grab-dial.position.x+.89)/1.78));
    return Number((min+Math.round(fraction*(max-min)/step)*step).toFixed(5));
  };
  let onVisual=()=>{};
  function paint(s){
    const value=preview??s.params[key], reading=practice.measure(s);
    gauge(reading?show(reading[descriptor.read],descriptor.readUnit):'— '+descriptor.readUnit);
    dialDisplay(show(value,unit));
    knob.position.x=-.89+1.78*(value-min)/(max-min);
    pilot.visible=s.zero;
    for(const {key,slot} of fitted)slot.visible=!s.fitted[key];
    onVisual(s,value);
  }
  register(knob,{id:'demo-setting',plane,down(point){
    if(busy())return false;
    grab=point.x-dial.position.x-knob.position.x;
    return true;
  },move(point){preview=sliderValue(point);paint(getState());},up(point,event){
    preview=undefined;
    if(event.moved)adjust(key,sliderValue(point));
    paint(getState());
  },cancel(){preview=undefined;paint(getState());}});

  function finish(visual,motion,view){
    onVisual=visual;
    return {view,paint,frame(){if(!busy())return false;motion(getState());return true;}};
  }
  return {...kit,THREE,group,tag,getState,apparatus,place,t,box,target,physicalPart,finish};
}

export function mountRollingRace3D(api){
  const k=toolkit(api,rolling_racePractice,{key:'angle',min:5,max:55,step:1,unit:'°',
    setting:['Góc dốc','Ramp angle'],meter:['Cầu về đích','Sphere finish'],read:'sphereTime',readUnit:'s',start:['Thả ba vật','Release all']});
  const {THREE,group,paints,material,place,groupAt,box,cylinder,target,physicalPart,finish,apparatus}=k;
  const guide=groupAt(-.55,1.0,-.60);
  const bed=box(guide,paints.frame,[1,.18,2.06],0,0,0);
  const boards=[-.62,0,.62].map(z=>box(guide,paints.silver,[1,.065,.57],0,.121,z));
  const grip=groupAt(-.67,.244,1.30);
  for(const z of [-.62,0,.62]){
    box(grip,paints.teal,[1,.04,.49],0,0,z);
    for(let i=0;i<15;i++)box(grip,paints.terminal,[.018,.042,.43],-.46+i*.066,.017,z);
  }
  const posts=[-1,1].map(()=>box(group,paints.frame,[.30,1,.46],0,.8,-.60));
  const gate=groupAt(.41,.212,1.22);
  for(const z of [-1.02,1.02])box(gate,paints.blue,[.122,.64,.16],0,.313,z);
  box(gate,paints.blue,[.15,.146,2.15],0,.658,0);
  const lamps=[-.62,0,.62].map(z=>box(gate,paints.orange,[.12,.061,.105],0,.744,z));
  const glow=material(0x35eea4,{emissive:0x35ae78,emissiveIntensity:.55});
  const waiting=material(0xf48a36);
  const shapes=['sphere','disk','ring'], sizes=[.222,.220,.235];
  const stored=shapes.map((key,i)=>[-2.57+i*.67,.402,1.52]);
  const pieces=stored.map((position,i)=>{
    const body=groupAt(...position),rotor=new THREE.Group();body.add(rotor);
    if(i===0){
      place(new THREE.SphereGeometry(sizes[i],30,20),paints.orange,rotor,0,0,0);
      const stripe=place(new THREE.TorusGeometry(.194,.017,6,32),paints.ink,rotor,0,0,.11);
      stripe.rotation.z=.33;
    }else if(i===1){
      const disk=cylinder(rotor,paints.blue,sizes[i],.144,0,0,0);disk.rotation.x=Math.PI/2;
      box(rotor,paints.orange,[.27,.036,.016],0,0,.076);
    }else{
      place(new THREE.TorusGeometry(.198,.037,9,36),paints.purple,rotor,0,0,0);
      box(rotor,paints.terminal,[.091,.024,.018],.16,0,.031);
    }
    return {body,rotor};
  });
  const sockets=shapes.map(key=>target('demo-'+key+'-slot',0,0,0,.54,.49,.53));
  const stripSlot=target('demo-grip-slot',-.47,.85,-.54,.84,.37,.69);
  const gateSlot=target('demo-gate-slot',1.39,.72,-.66,.64,.51,.84);
  let length=3.04;
  const lane=([x,y,z])=>guide.localToWorld(new THREE.Vector3(x,y,z));
  function motion(state){
    const progress=apparatus.pose();
    pieces.forEach(({body,rotor},i)=>{
      if(state.fitted[shapes[i]])body.position.copy(lane([-length/2+length*progress[i],.159+sizes[i],boards[i].position.z]));
      else body.position.set(...stored[i]);
      rotor.rotation.z=-length*progress[i]/sizes[i];
      lamps[i].material=progress[i]>=1?glow:waiting;
    });
  }
  function visual(state,angle){
    length=2.71+1.40*Math.sqrt(state.params.distance/20);
    const pitch=angle*Math.PI/180;
    guide.rotation.z=-pitch;guide.position.y=.42+length*.5*Math.sin(pitch);
    guide.updateMatrixWorld(true);
    bed.scale.x=length+.25;
    boards.forEach(board=>{board.scale.x=length;});
    posts.forEach((post,i)=>{
      const contact=lane([(i?1:-1)*(length/2-.16),-.083,0]);
      const height=contact.y-.152;
      post.position.set(contact.x,.152+height/2,contact.z);
      post.scale.y=height;
    });
    sockets.forEach((socket,i)=>socket.position.copy(lane([-length/2,.159+sizes[i],boards[i].position.z])));
    stripSlot.position.copy(lane([0,.28,0]));
    gateSlot.position.copy(lane([length/2,.43,0]));
    if(state.fitted.grip){grip.position.copy(lane([0,.163,0]));grip.rotation.z=-pitch;grip.scale.set(length,1,1);}
    else{grip.position.set(-.67,.253,1.35);grip.rotation.z=0;grip.scale.set(.77,1,.31);}
    if(state.fitted.gate)gate.position.copy(lane([length/2,.159,0]));
    else gate.position.set(.40,.218,1.32);
    gate.scale.setScalar(state.fitted.gate?1:.40);
    motion(state);
  }
  const restore=s=>visual(s,s.params.angle);
  pieces.forEach(({body},i)=>physicalPart(shapes[i],body,sockets[i],restore));
  physicalPart('grip',grip,stripSlot,restore);
  physicalPart('gate',gate,gateSlot,restore);
  return finish(visual,motion,{target:[-.15,.73,-.12],position:[1.8,6.3,9.7]});
}

export function mountYoyoDrop3D(api){
  const k=toolkit(api,yoyo_dropPractice,{key:'ratio',min:.15,max:1,step:.05,unit:'',
    setting:['Trục / thân','Axle / body'],meter:['Lực căng','Tension'],read:'tension',readUnit:'N',start:['Thả yo-yo','Release']});
  const {THREE,group,paints,material,groupAt,box,cylinder,physicalPart,target,finish,apparatus}=k;
  const x=-.73,z=-.66,y=2.67;
  box(group,paints.frame,[.27,3.12,.30],-2.42,1.737,z);
  box(group,paints.frame,[1.83,.178,.32],-1.64,3.225,z);
  box(group,paints.frame,[2.45,.155,.81],-1.66,.229,z);
  box(group,paints.deck,[1.01,.16,.63],x,.245,z);
  const spring=groupAt(-1.71,.371,1.35);
  box(spring,paints.ink,[.55,.49,.42],0,0,0);
  box(spring,paints.teal,[.41,.42,.44],0,.04,0);
  box(spring,paints.terminal,[.22,.20,.02],0,.083,.236);
  const hanger=groupAt(-2.38,.344,1.34);
  cylinder(hanger,paints.copper,.185,.188,0,0,0);
  const bracket=cylinder(hanger,paints.ink,.206,.048,0,.106,0);
  bracket.rotation.z=.045;
  const spool=groupAt(-1.05,.45,1.37), wheel=new THREE.Group();spool.add(wheel);
  const drum=cylinder(wheel,paints.orange,.371,.31,0,0,0);
  drum.rotation.x=Math.PI/2;
  for(const edgeZ of [-.166,.166]){
    const edge=cylinder(wheel,paints.red,.402,.080,0,0,edgeZ);
    edge.rotation.x=Math.PI/2;
  }
  const axle=cylinder(wheel,paints.ink,.20,.42,0,0,0);
  axle.rotation.x=Math.PI/2;
  box(wheel,paints.terminal,[.27,.038,.017],-.186,0,.215);
  const gate=groupAt(-.23,.373,1.34);
  for(const side of [-1,1])box(gate,paints.blue,[.114,.702,.124],.48*side,0,0);
  box(gate,paints.blue,[1.08,.12,.14],0,.35,0);
  const beam=box(gate,material(0x48c7c2,{emissive:0x17636f}),[1,.035,.033],0,-.13,.021);
  const rope=cylinder(group,paints.copper,.021,1,x,0,z);
  const socket={
    hanger:target('demo-hanger-slot',x,2.92,z),spool:target('demo-spool-slot',x,y,z,.69,.56,.50),
    sensor:target('demo-sensor-slot',x,3.17,z,.47,.34,.45),gate:target('demo-gate-slot',x,.85,z,.72,.62,.62),
  };
  let drop=1.02;
  function motion(state,ratio=state.params.ratio){
    const pose=apparatus.pose();
    if(state.fitted.spool)spool.position.set(x,y-drop*pose.fraction,z);
    else spool.position.set(-1.05,.45,1.37);
    wheel.rotation.z=-pose.angle;
    const top=2.91,bottom=state.fitted.spool?spool.position.y:2.42;
    rope.visible=state.fitted.hanger;rope.position.set(x-.40*ratio,(top+bottom)/2,z);rope.scale.y=top-bottom;
    beam.visible=state.fitted.gate&&state.zero;
  }
  function visual(state,ratio){
    drop=.41+1.79*Math.sqrt(state.params.height/10);
    gate.position.set(state.fitted.gate?x:-.23,state.fitted.gate?y-drop+.13:.373,state.fitted.gate?z:1.34);
    gate.scale.setScalar(state.fitted.gate?1:.69);
    socket.gate.position.set(x,y-drop+.13,z);
    const tangent=x-.40*ratio;
    spring.position.set(state.fitted.sensor?tangent:-1.71,state.fitted.sensor?3.01:.371,state.fitted.sensor?z:1.35);
    hanger.position.set(state.fitted.hanger?tangent:-2.38,state.fitted.hanger?2.86:.344,state.fitted.hanger?z:1.34);
    socket.hanger.position.x=socket.sensor.position.x=tangent;
    axle.scale.set(ratio*2,1,ratio*2);
    motion(state,ratio);
  }
  const restore=s=>visual(s,s.params.ratio);
  physicalPart('hanger',hanger,socket.hanger,restore);physicalPart('spool',spool,socket.spool,restore);
  physicalPart('sensor',spring,socket.sensor,restore);physicalPart('gate',gate,socket.gate,restore);
  return finish(visual,motion,{target:[-.32,1.24,-.1],position:[1.92,5.56,9.9]});
}

export function mountAngularMomentum3D(api){
  const k=toolkit(api,angular_momentumPractice,{key:'radius',min:.02,max:6,step:.005,unit:'m',
    setting:['Bán kính cuối','Final radius'],meter:['Tốc độ góc','Angular speed'],read:'omega',readUnit:'rad/s',
    start:['Quay và dời tải','Spin and shift']});
  const {THREE,group,paints,place,groupAt,box,cylinder,target,physicalPart,finish,apparatus}=k;
  const x=-.71,y=.73,z=-.47,rotor=groupAt(x,y,z);
  cylinder(group,paints.frame,1.40,.18,x,.246,z);
  cylinder(group,paints.silver,.34,.42,x,.45,z);
  cylinder(rotor,paints.blue,1.13,.153,0,0,0);
  const rim=place(new THREE.TorusGeometry(1.12,.031,10,60),paints.silver,rotor,0,.083,0);
  rim.rotation.x=-Math.PI/2;
  const arm=box(rotor,paints.ink,[4.34,.107,.171],0,.135,0);
  for(let i=-8;i<=8;i++)box(rotor,paints.shell,[.017,.019,.115],i*.244,.199,0);
  cylinder(rotor,paints.orange,.14,.112,0,.25,0);
  const weightColors=[paints.orange,paints.teal], trays=[[-2.20,.351,1.28],[-1.18,.351,1.28]];
  const weights=trays.map((position,i)=>{
    const weight=groupAt(...position);
    cylinder(weight,weightColors[i],.194,.272,0,0,0);
    box(weight,paints.ink,[.44,.067,.37],0,-.169,0);
    return weight;
  });
  const encoder=groupAt(-.27,.366,1.16);
  box(encoder,paints.frame,[.574,.26,.48],0,0,0);
  box(encoder,paints.orange,[.408,.199,.418],0,.17,0);
  box(encoder,paints.teal,[.06,.095,.173],-.296,.174,0);
  const edge=target('demo-encoder-slot',.71,.81,z,.58,.43,.56);
  const reach=r=>.26+.75*Math.sqrt(r);
  const sockets=trays.map((_position,i)=>target('demo-'+(i?'right':'left')+'-slot',
    x+(i?1:-1)*reach(1),y+.37,z,.54,.49,.49));
  function motion(state){
    const pose=apparatus.pose();
    rotor.rotation.y=pose.angle;
    rotor.updateMatrixWorld(true);
    weights.forEach((weight,i)=>{
      if(state.fitted[i?'right':'left']){
        const radius=reach(pose.radius);
        weight.position.copy(rotor.localToWorld(new THREE.Vector3((i?1:-1)*radius,.379,0)));
      }else weight.position.set(...trays[i]);
    });
  }
  function visual(state,radius){
    const targetRadius=reach(radius);
    arm.scale.x=2*(Math.max(reach(1),targetRadius)+.16);
    encoder.position.set(state.fitted.encoder?.71:-.27,state.fitted.encoder?.81:.366,state.fitted.encoder?z:1.16);
    motion(state);
  }
  const restore=s=>visual(s,s.params.radius);
  weights.forEach((weight,i)=>physicalPart(i?'right':'left',weight,sockets[i],restore));
  physicalPart('encoder',encoder,edge,restore);
  return finish(visual,motion,{target:[-.18,.52,-.05],position:[1.89,7.38,8.85]});
}
