import {workshop} from './electrical-instruments-three.js?v=123';
import {
  angular_accelPractice, gateSpacing, rollingPractice, rotational_inertiaPractice
} from './rotor-family-practice.js?v=123';

const modes={
  inertia:{practice:rotational_inertiaPractice,key:'radius',min:.01,max:5,step:.002,
    selector:['Bán kính đĩa','Disk radius'],unit:'m',meter:['Mômen quán tính','Moment of inertia'],mobileMeter:['Quán tính I','Inertia I'],
    output:'inertia',readUnit:'kg·m²',run:['Xung','Pulse']},
  angular:{practice:angular_accelPractice,key:'torque',min:0,max:50,step:.01,
    selector:['Mômen lực','Torque'],unit:'N·m',meter:['Tốc độ góc','Angular speed'],
    output:'omega',readUnit:'rad/s',run:['Chạy','Run']},
  rolling:{practice:rollingPractice,key:'speed',min:0,max:50,step:.02,
    selector:['Tốc độ tâm','Center speed'],unit:'m/s',meter:['Tốc độ góc','Angular speed'],
    output:'omega',readUnit:'rad/s',run:['Thả','Release']},
};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

function mountBench(api,kind){
  const {THREE,group,tag,getState,dispatch,apparatus,register}=api;
  const {t,paints,material,place,groupAt,box,cylinder,label}=workshop(api);
  const config=modes[kind];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
  const show=(value,unit)=>fmt.format(value)+' '+unit;
  const clear=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const windowPaint=new THREE.MeshBasicMaterial({color:0x46e3ce,toneMapped:false});
  const darkLamp=new THREE.MeshBasicMaterial({color:0x447aa2,toneMapped:false});
  const roller=material(0x417d92,{roughness:.53,metalness:.15});
  const brushed=material(0x9bb6c1,{roughness:.39,metalness:.29});
  const rolling=kind==='rolling', horizontal=kind==='inertia';
  const x0=rolling?-2.08:-.87, z0=rolling?-.47:-.60, y0=horizontal?.71:1.32;
  const xSpan=3.38;
  const parked={
    wheel:[-2.42,rolling?.53:.54,1.19],
    drive:[-.99,.29,1.33],
    receiver:[.23,.38,1.31],
  };
  const rollingScale=state=>Math.min(2.7,.76/state.radius);
  const distanceMarkers=[];
  box(group,paints.ink,[6.55,.19,4.30],0,0,0);
  box(group,paints.shell,[6.43,.071,4.18],0,.112,0);
  for(const x of [-3.08,3.08])for(const z of [-1.95,1.95])cylinder(group,paints.silver,.056,.024,x,.157,z);
  for(const [x,_y,z] of Object.values(parked))box(group,paints.deck,[.85,.046,.7],x,.159,z);

  if(rolling){
    box(group,paints.frame,[5.55,.182,1.18],-.13,.24,z0);
    box(group,brushed,[5.44,.036,1.07],-.13,.331,z0);
    for(const distance of [0,gateSpacing]){
      const marker=groupAt(x0,.359,z0);
      box(marker,paints.orange,[.053,.021,1.08],0,0,0);
      label(marker,0,.011,.52,.50,.20,{background:'#243f54',size:.66})(show(distance,'m'));
      distanceMarkers.push(marker);
    }
  }else if(horizontal){
    box(group,paints.frame,[2.54,.20,1.81],x0,.234,z0);
    cylinder(group,brushed,.81,.13,x0,.35,z0);
    cylinder(group,paints.blue,.42,.26,x0,.46,z0);
    cylinder(group,paints.ink,.13,.28,x0,.59,z0);
  }else{
    box(group,paints.frame,[2.54,.18,1.69],x0,.25,z0);
    for(const x of [x0-.96,x0+.96]){
      box(group,paints.frame,[.18,2.18,.235],x,1.28,z0-.3);
      box(group,paints.deck,[.50,.084,.54],x,.362,z0-.3);
    }
    box(group,paints.frame,[2.05,.13,.23],x0,y0,z0-.3);
    const axle=cylinder(group,brushed,.137,.59,x0,y0,z0-.12);
    axle.rotation.x=Math.PI/2;
  }

  const wheel=groupAt(...parked.wheel), spin=new THREE.Group();
  wheel.add(spin);
  const drum=cylinder(spin,roller,1,1,0,0,0);
  const edge=cylinder(spin,paints.ink,1.015,.065,0,.12,0);
  const hub=cylinder(spin,paints.orange,.18,.065,0,.19,0);
  const ring=place(new THREE.TorusGeometry(.82,.022,8,60),paints.silver,spin,0,.168,0);
  ring.rotation.x=-Math.PI/2;
  const index=box(spin,clear,[.013,.013,.013],.46,.275,0);
  index.visible=false;
  register(index,{id:'rotor-index'});
  const marks=[];
  for(let i=0;i<6;i++){
    const tick=box(spin,i===0?paints.orange:paints.silver,[.38,.017,.027],0,.165,0);
    marks.push(tick);
  }
  function wheelSize(radius){
    const thickness=rolling?.52:horizontal?.18:.22;
    drum.scale.set(radius,thickness,radius);
    ring.scale.setScalar(radius);
    ring.position.y=thickness/2+.019;
    edge.scale.set(radius,1,radius);
    edge.position.y=thickness/2+.016;
    hub.position.y=thickness/2+.063;
    index.position.set(radius*.70,thickness/2+.061,0);
    for(const [i,mark] of marks.entries()){
      const a=i*Math.PI/3,r=radius*.46;
      mark.position.set(Math.cos(a)*r,thickness/2+.06,Math.sin(a)*r);
      mark.scale.x=radius*(i===0?.76:.36);
      mark.rotation.y=-a;
    }
  }
  const sizeFor=state=>rolling?(state.wheel?state.radius*rollingScale(state):.386):
    horizontal?.38+.72*Math.sqrt(state.radius/5):.57+.23*Math.sqrt(state.inertia/15);
  if(!horizontal)wheel.rotation.x=Math.PI/2;

  const drive=groupAt(...parked.drive);
  if(rolling){
    box(drive,paints.teal,[3.58,.04,.26],0,0,0);
    for(let i=0;i<22;i++)box(drive,paints.terminal,[.057,.058,.227],-1.70+i*.16,.017,0);
  }else{
    box(drive,paints.ink,[.77,.49,.58],0,.048,0);
    box(drive,paints.red,[.70,.29,.52],0,.304,0);
    const shaft=cylinder(drive,paints.silver,.112,.31,.48,.10,0);
    shaft.rotation.z=Math.PI/2;
    cylinder(drive,paints.orange,.070,.046,0,.473,0);
  }
  const receiver=groupAt(...parked.receiver);
  const lamps=[];
  if(rolling){
    for(const x of [-xSpan/2,xSpan/2]){
      for(const z of [-.57,.57])box(receiver,paints.teal,[.145,1.64,.142],x,.80,z);
      box(receiver,paints.teal,[.16,.145,1.29],x,1.66,0);
      const light=box(receiver,darkLamp,[.077,.042,.67],x,.72,0);
      lamps.push(light);
    }
    box(receiver,paints.ink,[xSpan+.14,.051,.11],0,.03,-.57);
  }else{
    box(receiver,paints.ink,[.53,.254,.46],0,0,0);
    box(receiver,paints.teal,[.42,.211,.39],0,.185,0);
    lamps.push(box(receiver,darkLamp,[.054,.083,.170],-.231,.189,0));
  }
  function target(id,x,y,z,w,h,d){
    const rect=box(group,clear,[w,h,d],x,y,z);
    register(rect,{id});
    return rect;
  }
  const slots={
    wheel:target('rotor-wheel-slot',x0,rolling?.87:y0,z0,.64,.54,.56),
    drive:target('rotor-drive-slot',rolling?-.40:-2.12,rolling?.444:.49,rolling?z0:z0-.42,rolling?1.52:.83,.39,.58),
    receiver:target('rotor-receiver-slot',rolling?-.39:.52,rolling?.99:y0,z0,rolling?.84:.66,rolling?.58:.31,.59),
  };
  const fitted={
    drive:rolling?[-.39,.37,z0]:[-2.12,.49,z0-.42],
    receiver:rolling?[-.39,.36,z0]:[.54,y0,z0],
  };
  const formatPart=(part,labels)=>tag?.(part,()=>t(labels),{priority:1});
  formatPart(wheel,rolling?['Trụ đặc','Solid cylinder']:horizontal?['Đĩa đặc','Solid disk']:['Bánh đà','Flywheel']);
  formatPart(drive,rolling?['Ray bám','No-slip guide']:horizontal?['Bộ xung mômen','Torque-pulse motor']:['Bộ kéo mômen','Torque drive']);
  formatPart(receiver,rolling?['Hai cổng quang','Two photogates']:['Đầu đọc quang','Optical encoder']);

  function button(id,x,z,pairs,paint,action){
    const body=groupAt(x,.23,z);
    box(body,paints.ink,[.82,.15,.71],0,0,0);
    const cap=box(body,paint,[.74,.147,.63],0,.141,0);
    label(body,0,.22,0,.66,.27,{ink:'#132b3e',size:.65})(t(pairs));
    register(body,{id,up:(_point,event)=>{if(!event.moved)action();}});
    return cap;
  }
  const calibration=button('rotor-zero',1.19,1.34,['MỐC','ZERO'],paints.orange,()=>dispatch({type:'zero'}));
  const start=button('rotor-start',2.44,1.34,config.run,paints.red,()=>dispatch({type:'start'}));
  tag?.(calibration,t(['Chỉnh mốc','Zero pickup']),{priority:2});
  tag?.(start,t(config.run),{priority:3});

  const panel=groupAt(2.25,.22,-1.27);
  box(panel,paints.ink,[1.41,.29,.91],0,0,0);
  box(panel,paints.silver,[1.30,.29,.80],0,.19,0);
  const gauge=label(panel,0,.337,.08,1.15,.39,{background:'#102d42',ink:'#91ffdb',size:.60,
    mobile:t(config.mobileMeter??config.meter),priority:5});
  const gaugeLabel=label(panel,0,.337,-.26,1.21,.18,{ink:'#16344b',size:.62});
  gaugeLabel(t(config.meter));
  const pilot=cylinder(panel,windowPaint,.051,.025,.51,.343,-.25);

  const dial=groupAt(1.80,.22,.57);
  box(dial,paints.frame,[2.40,.16,.52],0,0,0);
  box(dial,paints.silver,[1.85,.021,.045],0,.085,.08);
  const handle=box(dial,paints.orange,[.22,.18,.206],0,.17,.08);
  const targetX=dial.position.x+.92;
  const far=target('rotor-setting-max',targetX,.39,dial.position.z+.08,.014,.014,.014);
  far.visible=false;
  const dialLabel=label(dial,0,.089,-.157,1.03,.166,{ink:'#e9fff7',size:.58});
  let preview;
  tag?.(handle,()=>t(config.selector)+' · '+show(preview??getState()[config.key],config.unit),{priority:4});

  const bodyState=()=>getState().phase;
  function run(state){
    const pose=apparatus.pose(), radius=sizeFor(state);
    if(state.wheel){
      wheel.position.set(x0+(rolling?pose.distance*rollingScale(state):0),rolling?.361+radius:y0,z0);
      spin.rotation.y=rolling?-pose.angle:pose.angle;
    }else wheel.position.set(...parked.wheel);
    if(rolling){
      lamps[0].material=state.zero&&(bodyState()!=='setup')?windowPaint:darkLamp;
      lamps[1].material=pose.distance>=gateSpacing-1e-9?windowPaint:darkLamp;
    }else{
      lamps[0].material=state.zero&&(bodyState()==='captured'||Math.sin(pose.angle)>.2)?windowPaint:darkLamp;
    }
  }
  function paint(state){
    const reading=config.practice.measure(state), value=preview??state[config.key];
    wheelSize(sizeFor({...state,[config.key]:value}));
    drive.position.set(...(state.drive?fitted.drive:parked.drive));
    drive.scale.setScalar(rolling&&!state.drive?.27:1);
    receiver.position.set(...(state.receiver?fitted.receiver:parked.receiver));
    receiver.scale.setScalar(rolling&&!state.receiver?.24:1);
    if(rolling){
      const travel=gateSpacing*rollingScale(state);
      distanceMarkers[1].position.x=x0+travel;
      if(state.receiver){
        receiver.position.x=x0+travel/2;
        receiver.scale.x=travel/xSpan;
      }
    }
    for(const [name,slot] of Object.entries(slots))slot.visible=!state[name];
    pilot.visible=state.zero;
    gauge(reading?show(reading[config.output],config.readUnit):'— '+config.readUnit);
    dialLabel(show(value,config.unit));
    handle.position.x=-.92+1.84*(value-config.min)/(config.max-config.min);
    run(state);
  }
  let grab;
  function install(object,name){
    register(object,{id:'rotor-'+name,
      down(point){
        if(bodyState()==='running'||getState()[name])return false;
        grab=object.position.clone().sub(point);
        return true;
      },
      move(point){object.position.copy(point).add(grab);},
      up(_point,event){
        paint(getState());
        dispatch({type:!event.moved||event.targetId==='rotor-'+name+'-slot'?'install':'drop',part:name});
      },
      cancel:()=>paint(getState()),
    });
  }
  install(wheel,'wheel');install(drive,'drive');install(receiver,'receiver');
  let sliderOffset=0;
  const plane=new THREE.Plane(new THREE.Vector3(0,0,1),-(dial.position.z+.08));
  function sliderValue(point){
    const fraction=clamp((point.x-sliderOffset-dial.position.x+.92)/1.84,0,1);
    const count=Math.round(fraction*(config.max-config.min)/config.step);
    return Number((config.min+count*config.step).toFixed(4));
  }
  register(handle,{id:'rotor-setting',plane,
    down(point){
      if(bodyState()==='running')return false;
      sliderOffset=point.x-(dial.position.x+handle.position.x);
      return true;
    },
    move(point){preview=sliderValue(point);paint(getState());},
    up(point,event){
      preview=undefined;
      if(event.moved)dispatch({type:'setting',key:config.key,value:sliderValue(point)});
      paint(getState());
    },
    cancel(){preview=undefined;paint(getState());},
  });
  return {view:{target:[0,.58,0],position:[2.24,kind==='angular'?5.40:6.35,9.9]},paint,
    frame(){const state=getState();if(state.phase!=='running')return false;run(state);return true;},
  };
}

export const mountRotorInertia3D=api=>mountBench(api,'inertia');
export const mountAngularAcceleration3D=api=>mountBench(api,'angular');
export const mountRolling3D=api=>mountBench(api,'rolling');
