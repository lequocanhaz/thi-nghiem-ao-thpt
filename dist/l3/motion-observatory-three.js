import {workshop} from './electrical-instruments-three.js?v=123';
import {average_speedPractice,drag_fallPractice,observatoryPose,observatorySample,relative_motionPractice} from './motion-observatory-practice.js?v=124';

const captions={
  relative_motion:{start:['Chạy hai xe','Run both carts'],meter:['Vận tốc tương đối','Relative velocity'],setting:['Xe mốc','Reference cart']},
  average_speed:{start:['Chạy hai chặng','Run both legs'],meter:['Tốc độ trung bình','Average speed'],setting:['Tốc độ chặng 2','Second leg speed']},
  drag_fall:{start:['Thả vật','Release mass'],meter:['Tốc độ rơi','Falling speed'],setting:['Hệ số cản','Drag coefficient']},
};

function mountObservatory(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,relative=id==='relative_motion',drop=id==='drag_fall',average=id==='average_speed',names=captions[id];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const value=(number,unit)=>fmt.format(number)+' '+unit;
  const {key,min,max,step,unit}=practice.fields.find(f=>f.key===practice.primary);
  const meterUnit=practice.columns.find(c=>c.key===practice.metric).unit;
  const targetInk=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const railInk=material(0x3d6f88,{metalness:.38});
  const floorColor=material(0xc9e5e9);
  const objects={},sockets={},guides={};
  const targetPaint={cart:paints.orange,frame:paints.blue,receiver:paints.teal,brake:paints.orange,
    lineA:paints.teal,lineB:paints.teal,lineC:paints.teal};
  const busy=()=>getState().phase==='running';
  const runningOrDone=s=>s.phase==='running'||s.phase==='latched';
  const origins=drop
    ?{cart:[-.01,.56,1.20],brake:[-2.35,.50,1.48],receiver:[-1.12,.52,1.48]}
    :relative?{cart:[-2.85,.46,1.19],frame:[-1.64,.43,1.48],receiver:[-.43,.51,1.16]}
      :{cart:[-3.01,.47,1.25],lineA:[-1.91,.45,1.53],lineB:[-.94,.45,1.47],lineC:[.05,.45,1.41]};
  const fit=drop
    ?{cart:[-.62,3.00,-.62],brake:[-2.34,.37,-1.03],receiver:[.22,1.64,-.88]}
    :relative?{cart:[0,.80,-1.18],frame:[0,.72,-.12],receiver:[-2.96,.40,-1.96]}
      :{cart:[-2.71,.75,-.73],lineA:[-2.57,.42,-.73],lineB:[0,.42,-.73],lineC:[2.57,.42,-.73]};
  const trackLeft=average?-2.57:-2.71,trackRight=-trackLeft;

  box(group,paints.ink,[7.98,.23,4.47],0,0,0);
  box(group,floorColor,[7.80,.062,4.29],0,.138,0);
  for(const x of [-3.75,3.75])for(const z of [-2.03,2.03])cylinder(group,paints.silver,.059,.024,x,.178,z);

  function rail(z,y){
    box(group,paints.frame,[5.81,.19,.76],0,y,z);
    box(group,paints.silver,[5.73,.065,.68],0,y+.12,z);
    for(const edge of [-.28,.28])box(group,railInk,[5.75,.045,.063],0,y+.17,z+edge);
    for(let i=0;i<=12;i++){
      const x=trackLeft+i*(trackRight-trackLeft)/12;
      box(group,i===6?paints.orange:paints.frame,[.036,.011,i%3===0?.19:.12],x,y+.159,z+.40);
    }
  }
  if(!drop){
    rail(relative?-1.18:-.73,.49);
    if(relative){
      rail(-.12,.41);
      const origin=box(group,paints.orange,[.08,.054,1.73],0,.237,-.72);
      tag?.(origin,()=>getState().phase==='setup'?t(['Vạch 0','Zero mark']):'',{priority:0});
    }else{
      for(const [letter,x] of [['A',-2.57],['B',0],['C',2.57]]){
        label(group,x,.186,-.07,.34,.19,{ink:'#154052',size:.72})(letter);
      }
    }
  }else{
    const glass=material(0x76bed0,{roughness:.2,transparent:true,opacity:.21,depthWrite:false});
    const tube=place(new THREE.CylinderGeometry(.37,.37,2.52,40,1,true),glass,group,-.62,1.86,-.62);
    tube.renderOrder=2;
    for(const y of [.59,3.12]){
      const flange=place(new THREE.TorusGeometry(.38,.04,10,40),paints.silver,group,-.62,y,-.62);
      flange.rotation.x=Math.PI/2;
    }
    for(const z of [-1.13,-.13]){
      box(group,paints.frame,[.098,3.04,.098],-.62,1.70,z);
      box(group,paints.ink,[.50,.14,.28],-.62,.26,z);
    }
    box(group,paints.frame,[.91,.13,.30],-.63,3.24,-.61);
    for(let i=0;i<9;i++)box(group,paints.teal,[i%2===0?.16:.09,.027,.032],-.12,.68+.28*i,-.13);
    // A release coil and graduated speed-sensor rail make the falling-mass
    // bench read like a real teaching apparatus rather than a bare tube.
    const release=groupAt(-.62,3.35,-.62);
    cylinder(release,paints.ink,.25,.12,0,0,0,.25,true);
    for(let i=0;i<4;i++)cylinder(release,paints.orange,.29,.045,0,-.12+i*.08,0,.29,true);
    box(release,paints.silver,[.46,.08,.18],0,.28,0);
    tag?.(release,()=>getState().fitted.cart?'':t(['Cuộn nhả điện từ','Electromagnetic release coil']),{priority:2,anchor:[0,.50,0]});
    const speedRail=groupAt(.12,1.72,-.24);
    box(speedRail,paints.silver,[.055,2.10,.055],0,0,0);
    for(let i=0;i<=7;i++){
      box(speedRail,i%2?paints.teal:paints.orange,[.13,.022,.06],0,-.92+i*.26,.04);
      if(i%2===0)label(speedRail,-.11,-.92+i*.26,.04,.16,.13,{tilt:0,ink:'#173d51',size:.62})(String(i/2));
    }
    label(speedRail,0,1.18,.04,.50,.15,{tilt:0,ink:'#173d51',size:.58})(t(['Cảm biến tốc độ','Speed sensor']));
  }

  function cart(finish){
    const part=groupAt(0,0,0);
    box(part,finish,[.65,.22,.43],0,0,0);
    box(part,paints.shell,[.40,.047,.38],.01,.119,.006);
    box(part,paints.frame,[.12,.17,.093],.14,.17,.01);
    for(const x of [-.213,.213])for(const z of [-.236,.236]){
      const wheel=cylinder(part,paints.ink,.093,.067,x,-.097,z);
      wheel.rotation.x=Math.PI/2;
      cylinder(part,paints.silver,.043,.072,x,-.097,z).rotation.x=Math.PI/2;
    }
    return part;
  }
  function gate(letter){
    const part=groupAt(0,0,0);
    for(const z of [-.43,.43]){
      box(part,paints.frame,[.29,.13,.21],0,.06,z);
      box(part,paints.teal,[.13,.61,.14],0,.44,z);
    }
    box(part,paints.ink,[.31,.14,.99],0,.80,0);
    const lamp=place(new THREE.SphereGeometry(.062,16,12),paints.orange,part,0,.80,.49);
    label(part,0,.885,.09,.23,.19,{ink:'#e5faf9',size:.82})(letter);
    part.userData.lamp=lamp;
    return part;
  }
  function recorder(isTower){
    const part=groupAt(0,0,0);
    box(part,paints.ink,[.63,.20,.50],0,0,0);
    box(part,paints.teal,[.62,.22,.30],0,.17,-.035);
    box(part,paints.orange,[.3,.075,.21],0,.31,.015);
    if(isTower){
      const tube=cylinder(part,paints.silver,.083,.43,-.30,.15,.0);
      tube.rotation.z=Math.PI/2;
    }
    return part;
  }
  function braking(){
    const part=groupAt(0,0,0);
    box(part,paints.ink,[.64,.19,.47],0,0,0);
    box(part,paints.orange,[.47,.27,.39],-.035,.18,0);
    const axle=cylinder(part,paints.silver,.115,.25,.24,.18,0);
    axle.rotation.z=Math.PI/2;
    return part;
  }
  function slug(){
    const part=groupAt(0,0,0);
    cylinder(part,paints.orange,.213,.31,0,0,0);
    cylinder(part,paints.silver,.219,.036,0,.14,0);
    cylinder(part,paints.ink,.077,.089,0,.18,0);
    return part;
  }
  objects.cart=drop?slug():cart(paints.orange);
  if(relative)objects.frame=cart(paints.blue);
  if(!average)objects.receiver=recorder(drop);
  if(drop)objects.brake=braking();
  if(average)for(const letter of ['A','B','C'])objects['line'+letter]=gate(letter);

  let grabbed=null;
  for(const [name,part] of Object.entries(objects)){
    const socket=box(group,targetInk,[.60,.44,.43],...fit[name]);
    sockets[name]=socket;
    const [x,y,z]=fit[name];
    const mountHeight=drop&&name==='cart'?y+.14
      :name==='cart'||name==='frame'?y-.11:y+.02;
    const mount=groupAt(x,mountHeight,z);
    guides[name]=mount;
    for(const a of [-1,1])for(const b of [-1,1]){
      box(mount,targetPaint[name],[.13,.044,.055],a*.24,0,b*.25);
      box(mount,targetPaint[name],[.055,.044,.13],a*.31,0,b*.19);
    }
    register(socket,{id:'observatory-'+name+'-slot'});
    register(part,{id:'observatory-'+name,
      plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),-fit[name][2]),
      down(point){
        if(busy()||getState().fitted[name])return false;
        grabbed=part.position.clone().sub(point);
        return true;
      },
      move(point){part.position.copy(point).add(grabbed);},
      up(point,event){
        const valid=!event.moved||event.targetId==='observatory-'+name+'-slot'||point.distanceTo(socket.position)<.46;
        paint(getState());
        dispatch({type:valid?'fit':'misplaced',key:name});
      },
      cancel(){paint(getState());},
    });
    tag?.(part,()=>getState().fitted[name]?'':t(practice.parts[name]),{priority:1});
  }

  function button(id,x,z,copy,finish,type){
    const part=groupAt(x,.27,z);
    box(part,paints.ink,[1.12,.18,.66],0,0,0);
    const cap=box(part,finish,[1.00,.15,.58],0,.15,0);
    label(part,0,.232,0,.94,.26,{ink:'#193b4b',size:.68})(t(copy));
    register(part,{id,up(_point,event){if(!event.moved)dispatch({type});}});
    tag?.(cap,()=>type==='zero'&&getState().zero?'':t(copy),{priority:type==='start'?3:2});
  }
  button('observatory-zero',2.06,1.58,['Đặt mốc','Zero clock'],paints.teal,'zero');
  button('observatory-start',3.23,1.58,names.start,paints.orange,'start');

  const panel=groupAt(2.82,.30,-1.72);
  box(panel,paints.ink,[1.66,.24,.88],0,0,0);
  box(panel,paints.silver,[1.57,.22,.78],0,.19,0);
  label(panel,0,.303,-.243,1.43,.17,{ink:'#193745',size:.64})(t(names.meter));
  const display=label(panel,0,.303,.078,1.42,.37,{background:'#103643',ink:'#b9ffec',size:.65});
  const diode=cylinder(panel,paints.teal,.052,.027,.69,.302,-.253);
  let displayText='— '+meterUnit;
  tag?.(panel,()=>t(names.meter)+' · '+displayText,{priority:5,anchor:[0,.51,0]});

  const guide=groupAt(2.44,.25,.53);
  box(guide,paints.ink,[2.55,.16,.54],0,0,0);
  box(guide,paints.silver,[2.16,.029,.055],0,.092,.072);
  const handle=box(guide,paints.orange,[.25,.19,.24],0,.165,.068);
  const marker=label(guide,0,.089,-.114,1.42,.154,{ink:'#edfff9',size:.71});
  const endStop=box(group,targetInk,[.02,.02,.02],guide.position.x+1.03,.415,.598);
  endStop.visible=false;
  register(endStop,{id:'observatory-slider-max'});
  let proposed,offset=0;
  const sliderX=n=>-1.02+2.04*(n-min)/(max-min);
  function sliderValue(point){
    const portion=Math.max(0,Math.min(1,(point.x-offset-guide.position.x+1.02)/2.04));
    return Number((min+Math.round(portion*(max-min)/step)*step).toFixed(6));
  }
  register(handle,{id:'observatory-slider',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.598),
    down(point){
      if(busy())return false;
      offset=point.x-guide.position.x-handle.position.x;
      return true;
    },
    move(point){proposed=sliderValue(point);paint(getState());},
    up(point,event){
      proposed=undefined;
      if(event.moved)dispatch({type:'set',key,value:sliderValue(point)});
      paint(getState());
    },
    cancel(){proposed=undefined;paint(getState());},
  });
  tag?.(handle,()=>t(names.setting)+' · '+value(proposed??getState().params[key],unit),{priority:4,anchor:[0,-.05,.1]});

  function draw(s,pose){
    if(s.fitted.cart){
      if(drop){
        const end=observatorySample(id,s.params).x;
        objects.cart.position.y=fit.cart[1]-2.17*pose.position/(end||1);
      }else{
        const extent=relative?Math.max(1,Math.abs(s.params.speed*s.params.t),Math.abs(s.params.frame*s.params.t)):2*s.params.distance;
        objects.cart.position.x=relative?2.48*pose.position/extent:trackLeft+(trackRight-trackLeft)*pose.position/extent;
        if(relative&&s.fitted.frame)objects.frame.position.x=2.48*pose.reference/extent;
      }
    }
    if(average)for(const [letter,passed] of [['A',runningOrDone(s)],['B',pose.passedB],['C',pose.passedC]]){
      objects['line'+letter].userData.lamp.visible=s.fitted['line'+letter]&&passed;
    }
  }
  function paint(s){
    for(const [name,part] of Object.entries(objects)){
      part.position.set(...(s.fitted[name]?fit[name]:origins[name]));
      sockets[name].visible=!s.fitted[name];
      guides[name].visible=!s.fitted[name];
    }
    handle.position.x=sliderX(proposed??s.params[key]);
    marker(value(proposed??s.params[key],unit));
    const reading=practice.measure(s);
    displayText=reading?value(reading[practice.metric],meterUnit):'— '+meterUnit;
    display(displayText);
    diode.visible=s.zero;
    const pose=runningOrDone(s)?apparatus.pose():observatoryPose(id,s.params,0);
    draw(s,pose);
  }
  return {paint,view:{target:[0,drop?1.19:.67,-.13],position:drop?[3.30,6.56,10.07]:[1.63,7.04,10.37]},frame(){
    if(!busy())return false;
    draw(getState(),apparatus.pose());
    return true;
  }};
}

export const mountRelativeMotion3D=api=>mountObservatory(api,relative_motionPractice);
export const mountAverageSpeed3D=api=>mountObservatory(api,average_speedPractice);
export const mountDragFall3D=api=>mountObservatory(api,drag_fallPractice);
