import {workshop} from './electrical-instruments-three.js?v=123';
import {large_pendulumPractice,physical_pendulumPractice,torsion_pendulumPractice,pendulumBenchPose} from './pendulum-bench-practice.js?v=123';

function mountPendulumBench(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,large=id==='large_pendulum',twist=id==='torsion_pendulum',physical=!large&&!twist;
  const primary=practice.fields.find(field=>field.key===practice.primary),{key,min,max,step,unit}=primary;
  const angleName=large?['Góc thả','Release angle']:physical?['Điểm treo','Pivot offset']:['Độ cứng κ','Stiffness κ'];
  const locale=t(['vi-VN','en-US']);
  const format=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const seconds=new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
  const number=(value,fmt,unit)=>fmt.format(value)+(unit?' '+unit:'');
  const deck=material(0xc7e3e8),shaft=material(0x396682,{metalness:.46});
  const glow=material(0x63fff0,{emissive:0x1bd5b0,emissiveIntensity:.9});
  const token=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const paintKey={body:paints.orange,accessory:paints.blue,gate:paints.teal};
  const pivot=new THREE.Vector3(-.94,2.39,-.67);
  const rotorCenter=new THREE.Vector3(-.97,.93,-.65);
  const placements=twist
    ?{body:rotorCenter.toArray(),accessory:[-.97,1.32,-.65],gate:[-.17,.70,-.65]}
    :{body:physical?pivot.toArray():[-.94,1.20,-.67],
      accessory:physical?[-.94,2.31,-.62]:[-.94,2.39,-.94],gate:[-.94,.72,-.43]};
  const tray={body:physical?[-2.81,.62,1.43]:[-2.80,.37,1.44],
    accessory:twist?[-1.66,.25,1.41]:[-1.65,.43,1.40],gate:[-.38,.45,1.35]};
  const busy=()=>getState().phase==='swinging';
  const degree=Math.PI/180;
  const armLength=size=>1.19+(size-1)*.23;
  const rodLength=size=>.53+size*.41;
  const pivotDistance=distance=>.19+distance*.86;

  box(group,paints.ink,[8.22,.25,4.53],0,0,0);
  box(group,deck,[8.04,.071,4.36],0,.151,0);
  for(const x of [-3.88,3.88])for(const z of [-2.07,2.07])cylinder(group,paints.silver,.059,.03,x,.204,z);
  for(const x of [-2.73,.87]){
    box(group,paints.frame,[.17,2.24,.18],x,1.284,-1.13);
    box(group,paints.frame,[.56,.12,.69],x,.262,-1.13);
    box(group,paints.blue,[.21,.17,.24],x,2.33,-1.13);
    box(group,shaft,[.065,1.91,.027],x,1.28,-1.036);
    box(group,paints.ink,[.275,.136,.28],x,.364,-1.13);
    cylinder(group,paints.silver,.061,.05,x,2.33,-1.002).rotation.x=Math.PI/2;
  }
  box(group,shaft,[3.87,.18,.18],-.93,2.42,-1.13);
  box(group,paints.frame,[.41,.21,.69],-.94,2.41,-.98);
  cylinder(group,paints.ink,.124,.124,-.94,2.414,-.65).rotation.x=Math.PI/2;
  cylinder(group,paints.silver,.079,.144,-.94,2.414,-.65).rotation.x=Math.PI/2;
  if(twist){
    cylinder(group,paints.silver,.83,.058,rotorCenter.x,.243,rotorCenter.z);
    for(let i=0;i<29;i++){
      const angle=(i-14)*degree*5;
      const mark=box(group,i===14?paints.orange:shaft,[.025,.018,i%2?.065:.125],
        rotorCenter.x+Math.sin(angle)*.88,.286,rotorCenter.z+Math.cos(angle)*.88);
      mark.rotation.y=angle;
    }
  }else{
    box(group,paints.teal,[.045,.02,1.19],-.94,.21,-.53);
    for(let i=-5;i<=5;i++)box(group,shaft,[.025,.02,.12],-.94+i*.19,.212,-.20);
  }

  let axis,weightedBar,centerMark,fastener,orbitMark;
  const detail=part=>{part.raycast=()=>{};return part;};
  function body(){
    const part=groupAt(0,0,0);
    if(large){
      place(new THREE.SphereGeometry(.217,34,22),paints.orange,part,0,0,0);
      cylinder(part,paints.silver,.065,.111,0,.217,0);
      detail(cylinder(part,paints.ink,.095,.047,0,.214,0));
      detail(place(new THREE.TorusGeometry(.048,.015,10,28),shaft,part,0,.297,0));
    }else if(twist){
      cylinder(part,paints.frame,.658,.15,0,0,0);
      cylinder(part,paints.silver,.609,.07,0,.109,0);
      for(const x of [-.34,.34]){
        cylinder(part,paints.orange,.146,.13,x,.176,0);
        detail(cylinder(part,paints.ink,.08,.03,x,.244,0));
        detail(cylinder(part,paints.silver,.046,.03,x,.262,0));
      }
      orbitMark=box(part,paints.teal,[.06,.023,.26],0,.154,.460);
      cylinder(part,paints.blue,.095,.18,0,.18,0);
    }else{
      axis=box(part,paints.frame,[.081,1.0,.085],0,-.36,0);
      weightedBar=box(part,paints.orange,[.20,.87,.143],0,-.58,0);
      for(const y of [-.447,.447])detail(box(weightedBar,paints.ink,[1.04,.045,1.04],0,y,0));
      centerMark=box(part,paints.ink,[.215,.054,.151],0,-.58,0);
      fastener=cylinder(part,paints.silver,.055,.17,0,-.58,0);
      fastener.rotation.x=Math.PI/2;
    }
    return part;
  }
  function accessory(){
    const part=groupAt(0,0,0);
    if(large){
      const start=Math.PI*5/6,sweep=Math.PI*4/3;
      const dial=material(0x205cb4,{side:THREE.DoubleSide,roughness:.4});
      place(new THREE.RingGeometry(.30,.64,80,1,start,sweep),dial,part,0,0,0);
      const rim=new THREE.TorusGeometry(.629,.016,8,80,sweep);
      detail(place(rim,paints.silver,part,0,0,0)).rotation.z=start;
      for(let i=0;i<=16;i++){
        const phi=Math.PI*5/6+Math.PI*i/12;
        const line=box(part,i===8?paints.orange:paints.shell,[i===8?.033:.021,i%2?.052:.109,.012],
          Math.cos(phi)*.55,Math.sin(phi)*.55,.017);
        line.rotation.z=phi-Math.PI/2;
      }
    }else if(twist){
      const points=Array.from({length:73},(_,i)=>{
        const phase=6*Math.PI*2*i/72;
        return new THREE.Vector3(.043*Math.sin(phase),1.0*i/72,.043*Math.cos(phase));
      });
      place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),72,.034,6,false),paints.blue,part,0,0,0);
      cylinder(part,paints.ink,.09,.13,0,.02,0);
      cylinder(part,paints.ink,.09,.13,0,1.04,0);
    }else{
      box(part,paints.blue,[.53,.26,.41],0,0,0);
      cylinder(part,paints.silver,.098,.50,0,.027,0).rotation.x=Math.PI/2;
      cylinder(part,paints.orange,.086,.086,0,.027,.28).rotation.x=Math.PI/2;
    }
    return part;
  }
  let pulse;
  function detector(){
    const part=groupAt(0,0,0);
    box(part,paints.frame,[.65,.18,.53],0,-.101,0);
    box(part,paints.teal,[.56,.19,.43],0,.076,0);
    const y=twist?.24:.37;
    for(const x of [-.224,.224]){
      box(part,shaft,[.104,y,.13],x,.162+y/2,-.066);
      box(part,paints.silver,[.125,.067,.16],x,.17+y,-.066);
      detail(cylinder(part,paints.ink,.047,.121,x,.13+y,-.066)).rotation.z=Math.PI/2;
    }
    pulse=cylinder(part,glow,.054,.031,0,.185,.143);
    return part;
  }
  const parts={body:body(),accessory:accessory(),gate:detector()};
  const rope=large?cylinder(group,shaft,.028,1,0,0,0):null;
  const detectorBase=box(group,paints.frame,[.44,.075,.41],placements.gate[0],.231,placements.gate[2]);
  const detectorPost=cylinder(group,paints.silver,.070,1,placements.gate[0],0,placements.gate[2]);
  const direction=new THREE.Vector3(),yAxis=new THREE.Vector3(0,1,0);
  function joinRod(mesh,fixed,moving){
    direction.copy(moving).sub(fixed);
    mesh.position.copy(fixed).addScaledVector(direction,.5);
    mesh.scale.y=direction.length();
    mesh.quaternion.setFromUnitVectors(yAxis,direction.normalize());
  }

  let dragged=null,preview,fieldOffset;
  const sockets={},marks={};
  for(const [name,part] of Object.entries(parts)){
    const socket=box(group,token,name==='body'&&physical?[.65,.63,.50]:[.66,.53,.58],...placements[name]);
    sockets[name]=socket;
    const marker=groupAt(...placements[name]);
    marks[name]=marker;
    for(const x of [-.27,.27]){
      box(marker,paintKey[name],[.044,.09,.54],x,0,0);
      for(const z of [-.246,.246])box(marker,paintKey[name],[.18,.09,.044],x*.75,0,z);
    }
    register(socket,{id:'pendbench-'+name+'-slot'});
    const onArc=()=>large&&name==='body'&&getState().fitted.body;
    function pull(point){
      const angle=Math.atan2(Math.abs(point.x-pivot.x),pivot.y-point.y)/degree;
      return Math.max(min,Math.min(max,Math.round(angle/step)*step));
    }
    register(part,{id:'pendbench-'+name,
      plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),onArc()?-pivot.z:-socket.position.z),
      down(point){
        if(busy())return false;
        if(getState().fitted[name]&&!onArc())return false;
        dragged=part.position.clone().sub(point);
        return true;
      },
      move(point){
        if(onArc()){
          preview=pull(point);
          paint(getState());
        }else part.position.copy(point).add(dragged);
      },
      up(point,event){
        if(onArc()){
          preview=undefined;
          if(event.moved)dispatch({type:'set',key,value:pull(point)});
          paint(getState());
          return;
        }
        const fits=!event.moved||event.targetId==='pendbench-'+name+'-slot'||point.distanceTo(socket.position)<.56;
        paint(getState());
        dispatch({type:fits?'fit':'wrong',key:name});
      },
      cancel(){preview=undefined;paint(getState());},
    });
    tag?.(part,()=>getState().fitted[name]?'':t(practice.parts[name]),{priority:1});
  }

  function button(id,x,text,finish){
    const item=groupAt(x,.27,1.61);
    box(item,paints.ink,[1.21,.18,.66],0,0,0);
    const face=box(item,finish,[1.11,.13,.57],0,.14,0);
    label(item,0,.210,0,1.064,.259,{ink:'#18394c',size:.68})(t(text));
    register(item,{id:'pendbench-'+id,up(_point,event){if(!event.moved)dispatch({type:id});}});
    tag?.(face,()=>id==='arm'&&getState().armed?'':t(text),{priority:id==='start'?3:2});
  }
  button('arm',2.02,practice.arm,paints.teal);
  button('start',3.35,practice.start,paints.orange);
  const meter=groupAt(3.15,.29,-1.55);
  box(meter,paints.ink,[1.72,.24,.92],0,0,0);
  box(meter,paints.silver,[1.61,.24,.81],0,.18,0);
  label(meter,0,.308,-.235,1.48,.17,{ink:'#153749',size:.65})(t(['Chu kì đo','Measured period']));
  const show=label(meter,0,.309,.075,1.49,.37,{ink:'#adffe2',background:'#113541',size:.75});
  let display='— s';
  tag?.(meter,()=>t(['Chu kì','Period'])+' · '+display,{priority:5,anchor:[0,.50,0]});

  const slider=groupAt(2.53,.26,.60);
  box(slider,paints.ink,[2.48,.18,.58],0,0,0);
  box(slider,paints.silver,[2.03,.029,.064],0,.103,.07);
  const tab=box(slider,paints.orange,[.25,.18,.25],0,.184,.072);
  detail(box(tab,paints.ink,[.13,.039,.80],0,.507,0));
  const print=label(slider,0,.099,-.119,1.87,.15,{ink:'#effffd',size:.71});
  const end=box(group,token,[.025,.025,.025],slider.position.x+1,.443,.672);
  end.visible=false;
  register(end,{id:'pendbench-setting-max'});
  const knob=value=>-1+2*(value-min)/(max-min);
  function read(point){
    const fraction=Math.max(0,Math.min(1,(point.x-fieldOffset-slider.position.x+1)/2));
    return Number((min+Math.round((max-min)/step*fraction)*step).toFixed(6));
  }
  register(tab,{id:'pendbench-setting',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.672),
    down(point){
      if(busy())return false;
      fieldOffset=point.x-slider.position.x-tab.position.x;
      return true;
    },
    move(point){preview=read(point);paint(getState());},
    up(point,event){
      preview=undefined;
      if(event.moved)dispatch({type:'set',key,value:read(point)});
      paint(getState());
    },
    cancel(){preview=undefined;paint(getState());},
  });
  tag?.(tab,()=>t(angleName)+' · '+number(preview??getState().params[key],format,unit),
    {priority:4,anchor:[0,-.045,.099]});
  const arcEnd=large?box(group,token,[.02,.02,.02],0,0,0):null;
  if(arcEnd){
    arcEnd.visible=false;
    register(arcEnd,{id:'pendbench-pull-max'});
  }
  function draw(s,pose){
    const part=parts.body,angle=large&&preview!==undefined?preview*degree:pose.angle;
    if(large){
      rope.visible=s.fitted.body;
      const radius=armLength(s.params.length);
      if(arcEnd)arcEnd.position.set(pivot.x+radius*Math.sin(max*degree),pivot.y-radius*Math.cos(max*degree),pivot.z);
      if(s.fitted.body){
        part.position.set(pivot.x+radius*Math.sin(angle),pivot.y-radius*Math.cos(angle),pivot.z);
        part.rotation.z=angle;
        joinRod(rope,pivot,part.position);
      }
    }else if(twist){
      if(s.fitted.body)part.rotation.y=pose.angle;
      orbitMark.scale.z=1+s.params.inertia*.6;
    }else{
      const distance=pivotDistance(preview??s.params.pivot);
      const length=rodLength(s.params.length);
      axis.scale.y=distance;
      axis.position.y=-distance/2;
      weightedBar.scale.y=length/.87;
      centerMark.position.y=fastener.position.y=weightedBar.position.y=-distance;
      part.rotation.z=s.fitted.body?pose.angle:-Math.PI/2;
    }
    pulse.visible=s.fitted.gate&&pose.gates>0;
  }
  function paint(s){
    if(!twist){
      const gateY=large?pivot.y-armLength(s.params.length)-.41
        :pivot.y-pivotDistance(s.params.pivot)-rodLength(s.params.length)*.46-.38;
      placements.gate[1]=Math.max(.31,gateY);
      sockets.gate.position.y=marks.gate.position.y=placements.gate[1];
    }
    for(const [name,part] of Object.entries(parts)){
      part.position.set(...(s.fitted[name]?placements[name]:tray[name]));
      part.rotation.set(0,0,0);
      sockets[name].visible=!s.fitted[name];
      marks[name].visible=!s.fitted[name];
    }
    detectorPost.visible=detectorBase.visible=s.fitted.gate;
    const span=Math.max(.04,placements.gate[1]-.325);
    detectorPost.scale.y=span;
    detectorPost.position.y=.253+span/2;
    const value=preview??s.params[key];
    tab.position.x=knob(value);
    print(number(value,format,unit));
    const row=practice.measure(s);
    display=row?number(row.period,seconds,'s'):'— s';
    show(display);
    draw(s,s.phase==='setup'?pendulumBenchPose(id,s.params,0,s.armed):apparatus.pose());
  }
  return {paint,view:{target:[0,1.25,-.18],position:[2.06,5.87,10.68]},frame(){
    if(!busy())return false;
    draw(getState(),apparatus.pose());
    return true;
  }};
}
export const mountLargePendulum3D=api=>mountPendulumBench(api,large_pendulumPractice);
export const mountPhysicalPendulum3D=api=>mountPendulumBench(api,physical_pendulumPractice);
export const mountTorsionPendulum3D=api=>mountPendulumBench(api,torsion_pendulumPractice);
