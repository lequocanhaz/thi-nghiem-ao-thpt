import {workshop} from './electrical-instruments-three.js?v=123';
import {collision_2dPractice,newton_cradlePractice,moving_wallPractice,collision_springPractice,impactPose} from './impact-lab-practice.js?v=123';

function mountImpact(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,oblique=id==='collision_2d',cradle=id==='newton_cradle';
  const wall=id==='moving_wall',spring=id==='collision_spring';
  const metric=practice.columns.find(item=>item.key===practice.metric);
  const {key,min,max,step,unit}=practice.fields.find(item=>item.key===practice.primary);
  const integer=cradle?0:3;
  const locale=t(['vi-VN','en-US']);
  const meterFormat=new Intl.NumberFormat(locale,{minimumFractionDigits:integer,maximumFractionDigits:integer});
  const fieldFormat=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const displayValue=(n,unit,fmt)=>fmt.format(n)+(unit?' '+unit:'');
  const floor=material(0xcfeced),metal=material(0x497d92,{metalness:.42});
  const sensorPaint=material(0x3d7580),token=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const gripMaterial={input:paints.orange,target:paints.blue,sensor:paints.teal};
  const origins=cradle?{input:[-.95,-.19,1.28],target:[-2.71,.35,1.48],sensor:[.57,.43,1.57]}
    :{input:[-3.02,.45,1.41],target:[-1.94,.49,1.54],sensor:[-.69,.50,1.47]};
  const mounts=cradle?{input:[-.56,.38,-.60],target:[-2.90,.70,-.92],sensor:[1.75,.43,-.91]}
    :oblique?{input:[-2.65,.54,-.64],target:[.25,.54,-.20],sensor:[-1.58,.38,-1.62]}
      :{input:[-2.78,.53,-.72],target:[wall?0:.11,.56,-.72],sensor:[-1.33,.43,-1.72]};
  const inTrial=s=>s.phase==='running'||s.phase==='latched';
  const busy=()=>getState().phase==='running';

  box(group,paints.ink,[8.35,.25,4.53],0,0,0);
  box(group,floor,[8.18,.075,4.35],0,.150,0);
  for(const x of [-3.88,3.88])for(const z of [-2.02,2.02])cylinder(group,paints.silver,.061,.034,x,.204,z);
  if(oblique){
    box(group,paints.shell,[5.75,.099,2.79],-.38,.231,-.59);
    for(let i=0;i<=10;i++)box(group,i===5?paints.teal:metal,[.025,.011,2.69],-3.04+.53*i,.287,-.59);
    for(let i=0;i<=5;i++)box(group,i===2?paints.orange:metal,[5.64,.012,.023],-.38,.289,-1.87+.51*i);
    label(group,2.25,.295,-.78,.32,.20,{ink:'#233b51'})('x');
    label(group,-.29,.295,-1.72,.26,.20,{ink:'#233b51'})('y');
  }else if(!cradle){
    box(group,paints.frame,[6.19,.19,.79],-.3,.358,-.72);
    box(group,paints.silver,[6.05,.075,.71],-.3,.483,-.72);
    for(const edge of [-.27,.27])box(group,metal,[6.10,.073,.075],-.30,.56,-.72+edge);
    if(spring){
      box(group,paints.frame,[.18,.64,.56],2.30,.56,-.72);
      box(group,paints.orange,[.089,.37,.43],2.20,.64,-.72);
      for(let i=0;i<15;i++)box(group,metal,[.021,.012,i%3?.106:.18],.08+i*.133,.315,.03);
    }
  }else{
    for(const x of [-2.34,1.25]){
      box(group,paints.frame,[.15,2.18,.17],x,1.32,-.61);
      box(group,paints.frame,[.46,.14,.77],x,.28,-.61);
    }
    for(const z of [-.89,-.33])box(group,metal,[3.79,.16,.15],-.55,2.40,z);
    box(group,paints.silver,[3.65,.10,1.02],-.55,.30,-.60);
    for(const x of [-1.62,.51]){
      box(group,paints.frame,[.119,.42,.11],x,2.14,-.61);
      box(group,paints.teal,[.22,.079,.17],x,1.95,-.61);
    }
  }
  function sphere(finish){
    return place(new THREE.SphereGeometry(.255,36,22),finish,group,0,0,0);
  }
  function cart(finish){
    const item=groupAt(0,0,0);
    box(item,finish,[.63,.24,.49],0,.022,0);
    box(item,paints.shell,[.43,.052,.44],0,.163,0);
    box(item,paints.ink,[.09,.15,.15],.34,.045,0);
    for(const x of [-.224,.224])for(const z of [-.24,.24]){
      cylinder(item,paints.ink,.091,.079,x,-.067,z).rotation.x=Math.PI/2;
      cylinder(item,paints.silver,.049,.083,x,-.067,z).rotation.x=Math.PI/2;
    }
    return item;
  }
  function movingBarrier(){
    const item=groupAt(0,0,0);
    box(item,paints.ink,[.58,.16,.68],0,0,0);
    box(item,paints.blue,[.19,1.02,.72],0,.51,0);
    for(const z of [-.25,0,.25])box(item,paints.orange,[.033,.82,.05],-.11,.53,z);
    return item;
  }
  const swings=[];
  function pendulumRack(){
    const rack=groupAt(0,0,0);
    box(rack,paints.teal,[2.79,.16,.26],0,1.55,0);
    for(let i=0;i<5;i++){
      const pivot=new THREE.Group();
      rack.add(pivot);
      pivot.position.set((i-2)*.436,1.54,0);
      place(new THREE.SphereGeometry(.213,32,20),i<2?paints.orange:paints.silver,pivot,0,-1.17,0);
      for(const z of [-.13,.13])box(pivot,paints.frame,[.021,1.13,.021],0,-.556,z).rotation.x=z*.85;
      swings.push(pivot);
    }
    return rack;
  }
  function fork(){
    const item=groupAt(0,0,0);
    box(item,paints.blue,[.44,.19,.53],0,.01,0);
    box(item,paints.ink,[.14,.57,.14],0,.30,0);
    for(const z of [-.22,.22])box(item,paints.orange,[.52,.10,.10],.17,.57,z);
    return item;
  }
  function sensor(){
    const item=groupAt(0,0,0);
    box(item,paints.ink,[.55,.16,.46],0,0,0);
    if(spring){
      box(item,paints.teal,[.63,.12,.20],0,.13,0);
      for(let i=0;i<7;i++)box(item,paints.silver,[.027,.021,.065],-.25+.083*i,.202,0);
    }else if(oblique){
      box(item,metal,[.08,.56,.08],0,.23,0);
      box(item,paints.teal,[.48,.17,.33],0,.53,0);
      cylinder(item,paints.ink,.106,.08,0,.42,0);
    }else{
      for(const z of [-.36,.36])box(item,sensorPaint,[.12,.63,.14],0,.30,z);
      box(item,paints.teal,[.29,.14,.80],0,.625,0);
    }
    return item;
  }
  const parts={input:cradle?pendulumRack():oblique?sphere(paints.orange):cart(paints.orange),
    target:cradle?fork():oblique?sphere(paints.blue):wall?movingBarrier():cart(paints.blue),
    sensor:sensor()};
  const sockets={},guides={};
  let dragOffset;
  function socketMark(name,x,y,z){
    const marker=groupAt(x,y,z);
    for(const a of [-1,1])for(const b of [-1,1]){
      box(marker,gripMaterial[name],[.16,.035,.043],a*.22,0,b*.247);
      box(marker,gripMaterial[name],[.047,.035,.13],a*.30,0,b*.181);
    }
    return marker;
  }
  for(const [name,part] of Object.entries(parts)){
    const [x,y,z]=mounts[name];
    const bump=cradle&&name==='input'?{s:[2.8,.59,.58],y:y+.99}: {s:[.64,.50,.63],y};
    const socket=box(group,token,bump.s,x,bump.y,z);
    sockets[name]=socket;
    guides[name]=socketMark(name,x,cradle&&name==='input'?2.524:oblique?.30:.621,z);
    register(socket,{id:'impact-'+name+'-slot'});
    register(part,{id:'impact-'+name,
      plane:()=>new THREE.Plane(new THREE.Vector3(0,0,1),-socket.position.z),
      down(point){
        if(busy()||getState().fitted[name])return false;
        dragOffset=part.position.clone().sub(point);
        return true;
      },
      move(point){part.position.copy(point).add(dragOffset);},
      up(point,event){
        const seated=!event.moved||event.targetId==='impact-'+name+'-slot'||point.distanceTo(socket.position)<.54;
        paint(getState());
        dispatch({type:seated?'fit':'wrong',key:name});
      },
      cancel(){paint(getState());},
    });
    tag?.(part,()=>getState().fitted[name]?'':t(practice.parts[name]),{priority:0});
  }

  function button(name,x,copy,finish){
    const p=groupAt(x,.28,1.60);
    box(p,paints.ink,[1.17,.18,.64],0,0,0);
    const key=box(p,finish,[1.07,.13,.56],0,.154,0);
    label(p,0,.223,.015,1.04,.24,{ink:'#193745',size:.70})(t(copy));
    register(p,{id:'impact-'+name,up(_point,event){if(!event.moved)dispatch({type:name});}});
    tag?.(key,()=>name==='arm'&&getState().armed?'':t(copy),{priority:name==='start'?3:2});
  }
  button('arm',2.11,practice.arm,paints.teal);
  button('start',3.39,practice.go,paints.orange);
  const meter=groupAt(3.24,.26,-1.57);
  box(meter,paints.ink,[1.55,.25,.90],0,0,0);
  box(meter,paints.silver,[1.45,.23,.80],0,.18,0);
  label(meter,0,.304,-.24,1.35,.17,{ink:'#152f41',size:.65})(t(metric.label));
  const screen=label(meter,0,.309,.10,1.35,.34,{ink:'#a8ffe0',background:'#103642',size:.65});
  const indicator=cylinder(meter,paints.teal,.048,.027,.60,.314,-.267);
  let screenValue='—'+(metric.unit?' '+metric.unit:'');
  tag?.(meter,()=>t(metric.label)+' · '+screenValue,{anchor:[0,.45,0],priority:5});

  const range=groupAt(2.62,.26,.58);
  box(range,paints.ink,[2.46,.18,.54],0,0,0);
  box(range,paints.silver,[2.04,.027,.065],0,.10,.077);
  box(range,paints.teal,[.022,.035,.104],0,.109,.077);
  const knob=box(range,paints.orange,[.255,.19,.25],0,.18,.077);
  const legend=label(range,0,.095,-.118,1.69,.156,{size:.69});
  const end=box(group,token,[.024,.022,.024],range.position.x+1.0,.44,.657);
  end.visible=false;
  register(end,{id:'impact-setting-max'});
  let proposed,dragX;
  const knobX=value=>-1+2*(value-min)/(max-min);
  function pointerValue(point){
    const fraction=Math.max(0,Math.min(1,(point.x-dragX-range.position.x+1)/2));
    return Number((min+Math.round(fraction*(max-min)/step)*step).toFixed(6));
  }
  register(knob,{id:'impact-setting',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.657),
    down(point){
      if(busy())return false;
      dragX=point.x-range.position.x-knob.position.x;
      return true;
    },
    move(point){proposed=pointerValue(point);paint(getState());},
    up(point,event){
      proposed=undefined;
      if(event.moved)dispatch({type:'set',key,value:pointerValue(point)});
      paint(getState());
    },
    cancel(){proposed=undefined;paint(getState());},
  });
  const primary=practice.fields.find(f=>f.key===key);
  tag?.(knob,()=>t(primary.label)+' · '+displayValue(proposed??getState().params[key],unit,fieldFormat),
    {anchor:[0,-.06,.10],priority:4});

  let springMesh;
  if(spring)springMesh=place(new THREE.BufferGeometry(),paints.blue,group,0,0,0);
  let springStart=-100;
  function coil(start){
    if(!springMesh||Math.abs(start-springStart)<.005)return;
    springStart=start;
    const points=Array.from({length:74},(_,i)=>{
      const f=i/73,phase=f*2*Math.PI*10;
      return new THREE.Vector3(start+(2.18-start)*f,.670+.127*Math.sin(phase),-.72+.127*Math.cos(phase));
    });
    springMesh.geometry.dispose();
    springMesh.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),73,.030,7,false);
  }
  function draw(s,pose){
    if(cradle){
      swings.forEach((pivot,i)=>{pivot.rotation.z=(s.fitted.input?pose.angles[i]:0);});
    }else if(oblique){
      if(s.fitted.input)parts.input.position.set(pose.input[0],.547,-.64+pose.input[1]);
      if(s.fitted.target)parts.target.position.set(pose.target[0],.547,-.64+pose.target[1]);
    }else{
      if(s.fitted.input)parts.input.position.x=pose.input;
      if(s.fitted.target)parts.target.position.x=pose.target;
      if(springMesh){
        springMesh.visible=s.fitted.target;
        if(springMesh.visible)coil(pose.target+.32);
      }
    }
  }
  function paint(s){
    for(const [name,part] of Object.entries(parts)){
      part.position.set(...(s.fitted[name]?mounts[name]:origins[name]));
      sockets[name].visible=!s.fitted[name];
      guides[name].visible=!s.fitted[name];
    }
    const pose=inTrial(s)?apparatus.pose():impactPose(id,s.params,0,s.armed);
    if(oblique){
      sockets.target.position.set(pose.target[0],.55,-.64+pose.target[1]);
      guides.target.position.set(pose.target[0],.301,-.64+pose.target[1]);
    }
    knob.position.x=knobX(proposed??s.params[key]);
    legend(displayValue(proposed??s.params[key],unit,fieldFormat));
    const row=practice.measure(s);
    screenValue=row?displayValue(row[metric.key],metric.unit,meterFormat):'—'+(metric.unit?' '+metric.unit:'');
    screen(screenValue);
    indicator.visible=s.armed;
    draw(s,pose);
  }
  return {paint,view:{target:[0,cradle?1.05:.55,-.13],position:cradle?[1.74,5.65,10.09]:[1.39,7.12,10.52]},frame(){
    if(!busy())return false;
    draw(getState(),apparatus.pose());
    return true;
  }};
}
export const mountObliqueImpact3D=api=>mountImpact(api,collision_2dPractice);
export const mountNewtonCradle3D=api=>mountImpact(api,newton_cradlePractice);
export const mountMovingWall3D=api=>mountImpact(api,moving_wallPractice);
export const mountCollisionSpring3D=api=>mountImpact(api,collision_springPractice);