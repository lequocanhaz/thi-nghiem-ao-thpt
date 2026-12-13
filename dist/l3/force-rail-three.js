import {workshop} from './electrical-instruments-three.js?v=122';
import {workPractice,impulsePractice,table_hangingPractice,contact_cartsPractice,
  forceRailPose,forceRailValues} from './force-rail-practice.js?v=118';

function mountRail(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,work=id==='work',pulse=id==='impulse',hoist=id==='table_hanging',pair=id==='contact_carts';
  const {key,min,max,step,unit}=practice.fields.find(f=>f.key===practice.primary);
  const out=practice.columns.find(c=>c.key===practice.metric).unit;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const readFmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:3,maximumFractionDigits:3});
  const value=(n,unit,format)=>format.format(n)+(unit?' '+unit:'');
  const setting=work?['Góc lực','Force angle']:hoist?['Tải treo','Hanging load']:['Lực đặt','Applied force'];
  const deck=material(0xcce7e8),railMetal=material(0x547b93,{metalness:.42}),copper=material(0xae693b);
  const token=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const paintKey={cart:paints.orange,drive:paints.blue,sensor:paints.teal};
  const busy=()=>getState().phase==='running';
  const z=-.65,cartY=hoist?1.01:.635,railY=cartY-.187;
  const origin=pulse?-.62:hoist?-2.54:-2.71;
  const pullX=2.28,pulleyY=1.15,pulleyRadius=.19;
  const tray={cart:[-2.94,.45,1.23],drive:[-1.82,.42,1.34],sensor:[-.61,.47,1.32]};
  const fit={cart:[origin,cartY,z],drive:work?[origin,cartY+.34,z]:pulse?[-2.85,.44,-1.55]:
    hoist?[pullX+pulleyRadius,.871,z]:[origin+1.13,cartY,z],
    sensor:pair?[origin+.48,cartY+.10,z]:hoist?[origin+.68,pulleyY+pulleyRadius,z]:[-.18,.43,-1.41]};
  box(group,paints.ink,[8.20,.24,4.50],0,0,0);
  box(group,deck,[8.02,.069,4.33],0,.15,0);
  for(const x of [-3.87,3.87])for(const depth of [-2.06,2.06])cylinder(group,paints.silver,.059,.032,x,.201,depth);
  const railLength=hoist?5.52:6.14,railCenter=hoist?-.65:-.25;
  box(group,paints.frame,[railLength,.235,.77],railCenter,railY-.10,z);
  box(group,paints.silver,[railLength-.14,.063,.66],railCenter,railY+.041,z);
  box(group,paints.ink,[railLength-.14,.071,.027],railCenter,railY-.106,z+.385);
  box(group,paints.shell,[railLength-.12,.082,.155],railCenter,railY+.038,z+.414);
  for(const side of [-.265,.265])box(group,railMetal,[railLength-.08,.050,.063],railCenter,railY+.092,z+side);
  for(let i=0;i<20;i++)box(group,i%5===0?paints.orange:paints.frame,[.021,.015,i%5===0?.15:.091],
    railCenter-railLength/2+.22+i*(railLength-.45)/19,railY+.088,z+.415);
  for(const x of hoist?[-3.07,1.83]:[-2.96,2.43]){
    box(group,paints.frame,[.28,railY-.30,.68],x,(railY+.26)/2,z);
    box(group,paints.ink,[.52,.105,.72],x,.246,z);
    cylinder(group,paints.silver,.069,.045,x,railY-.107,z+.407).rotation.x=Math.PI/2;
  }
  if(hoist){
    box(group,paints.ink,[.21,.92,.16],pullX,.63,z-.27);
    box(group,paints.silver,[.34,.12,.49],pullX,1.11,z-.054);
    const roller=cylinder(group,paints.blue,pulleyRadius,.165,pullX,pulleyY,z);
    roller.rotation.x=Math.PI/2;
    const hub=cylinder(group,paints.silver,.072,.217,pullX,pulleyY,z);
    hub.rotation.x=Math.PI/2;
    for(const side of [-.076,.076])cylinder(group,paints.ink,.212,.029,pullX,pulleyY,z+side).rotation.x=Math.PI/2;
  }
  const detail=part=>{part.raycast=()=>{};return part;};
  function cart(ink){
    const obj=groupAt(0,0,0);
    box(obj,ink,[.63,.227,.48],0,.026,0);
    box(obj,paints.shell,[.42,.043,.42],0,.164,0);
    box(obj,paints.ink,[.09,.14,.175],.354,.028,0);
    box(obj,paints.ink,[.082,.13,.17],-.349,.024,0);
    detail(box(obj,paints.black,[.658,.042,.498],0,-.060,0));
    detail(box(obj,railMetal,[.28,.018,.271],0,.191,0));
    for(const x of [-.218,.218])detail(cylinder(obj,paints.silver,.031,.535,x,-.079,0)).rotation.x=Math.PI/2;
    for(const x of [-.218,.218])for(const side of [-.247,.247]){
      cylinder(obj,paints.black,.082,.067,x,-.079,side).rotation.x=Math.PI/2;
      cylinder(obj,paints.silver,.054,.073,x,-.079,side).rotation.x=Math.PI/2;
      detail(cylinder(obj,paints.ink,.021,.082,x,-.079,side)).rotation.x=Math.PI/2;
    }
    return obj;
  }
  let driveRotor;
  function actuator(){
    const obj=groupAt(0,0,0);
    if(work){
      cylinder(obj,paints.ink,.166,.122,0,0,0);
      cylinder(obj,paints.blue,.136,.069,0,.085,0);
      driveRotor=new THREE.Group();
      obj.add(driveRotor);
      box(driveRotor,paints.blue,[.71,.089,.089],.338,.115,0);
      const tip=place(new THREE.ConeGeometry(.105,.194,26),paints.orange,driveRotor,.753,.115,0);
      tip.rotation.z=-Math.PI/2;
      cylinder(driveRotor,paints.shell,.056,.048,.38,.173,0);
    }else if(pulse){
      box(obj,paints.ink,[.69,.21,.57],0,.01,0);
      box(obj,paints.blue,[.62,.30,.50],0,.24,0);
      detail(box(obj,paints.ink,[.48,.127,.021],0,.23,.25));
      for(const x of [-.13,0,.13])detail(box(obj,paints.silver,[.042,.085,.017],x,.23,.26));
      for(const x of [-.22,0,.22])box(obj,paints.silver,[.112,.097,.179],x,.42,0);
      cylinder(obj,paints.orange,.098,.035,.16,.422,.14);
    }else if(hoist){
      cylinder(obj,paints.ink,.177,.247,0,.013,0);
      for(const y of [-.09,.027,.129])cylinder(obj,paints.blue,.183,.048,0,y,0);
      const loop=place(new THREE.TorusGeometry(.067,.021,12,28),paints.silver,obj,0,.208,0);
      loop.rotation.y=Math.PI/2;
    }else return cart(paints.blue);
    return obj;
  }
  const lamp=material(0x71ffe5,{emissive:0x1fd0ad,emissiveIntensity:.8});
  let statusLight;
  function sensor(){
    const obj=groupAt(0,0,0);
    if(pair||hoist){
      const sizes=pair?[.17,.224,.28]:[.41,.213,.227];
      box(obj,paints.ink,sizes,0,.023,0);
      box(obj,paints.teal,[sizes[0]*.79,.076,sizes[2]*.80],0,.161,0);
      statusLight=cylinder(obj,lamp,.038,.023,0,.214,0);
    }else{
      box(obj,paints.frame,[.58,.155,.49],0,-.041,0);
      box(obj,paints.teal,[.39,.30,.414],0,.161,0);
      for(const x of [-.164,.168])box(obj,paints.silver,[.094,.08,.15],x,.365,0);
      statusLight=cylinder(obj,lamp,.048,.024,0,.330,.138);
    }
    return obj;
  }

  const parts={cart:cart(paints.orange),drive:actuator(),sensor:sensor()};
  const mounts={},slots={};
  let preview,offset,grip,workDragX;
  const angleAnchor=work?box(group,token,[.025,.025,.025],0,0,0):null;
  if(angleAnchor){
    angleAnchor.visible=false;
    register(angleAnchor,{id:'forcerail-angle-max'});
  }
  const armAngle=point=>{
    const a=Math.atan2(fit.drive[2]-point.z,point.x-workDragX)*180/Math.PI;
    return Math.max(0,Math.min(120,Math.round(a)));
  };
  function marker(name,position){
    const obj=groupAt(...position);
    for(const j of [-1,1]){
      box(obj,paintKey[name],[.044,.06,.54],j*.29,0,0);
      for(const k of [-1,1])box(obj,paintKey[name],[.17,.061,.047],j*.20,0,k*.248);
    }
    return obj;
  }
  for(const [name,part] of Object.entries(parts)){
    const slot=box(group,token,[.64,.53,.60],...fit[name]);
    slots[name]=slot;
    mounts[name]=marker(name,fit[name]);
    register(slot,{id:'forcerail-'+name+'-slot'});
    const twist=()=>work&&name==='drive'&&getState().fitted.drive;
    register(part,{id:'forcerail-'+name,
      plane:()=>twist()?new THREE.Plane(new THREE.Vector3(0,1,0),-(fit.drive[1]+.14))
        :new THREE.Plane(new THREE.Vector3(0,0,1),-slot.position.z),
      down(point){
        if(busy()||getState().fitted[name]&&!twist())return false;
        if(twist())workDragX=part.position.x;
        grip=part.position.clone().sub(point);
        return true;
      },
      move(point){
        if(twist()){preview=armAngle(point);paint(getState());}
        else part.position.copy(point).add(grip);
      },
      up(point,event){
        if(twist()){
          preview=undefined;
          if(event.moved)dispatch({type:'set',key,value:armAngle(point)});
        }else{
          const good=!event.moved||event.targetId==='forcerail-'+name+'-slot'||point.distanceTo(slot.position)<.54;
          dispatch({type:good?'fit':'wrong',key:name});
        }
        paint(getState());
      },
      cancel(){preview=undefined;paint(getState());},
    });
    tag?.(part,()=>getState().fitted[name]?'':t(practice.parts[name]),{priority:1});
  }

  function control(action,x,copy,ink){
    const obj=groupAt(x,.276,1.59);
    box(obj,paints.ink,[1.20,.18,.66],0,0,0);
    const cap=box(obj,ink,[1.10,.13,.57],0,.144,0);
    label(obj,0,.212,0,1.04,.263,{ink:'#183846',size:.67})(t(copy));
    register(obj,{id:'forcerail-'+action,up(_point,event){if(!event.moved)dispatch({type:action});}});
    tag?.(cap,()=>action==='arm'&&getState().armed?'':t(copy),{priority:action==='start'?3:2});
  }
  control('arm',2.04,practice.align,paints.teal);
  control('start',3.35,practice.go,paints.orange);
  const console=groupAt(hoist?3.37:3.14,.287,hoist?-1.70:-1.51);
  const meterWidth=hoist?1.43:1.68;
  box(console,paints.ink,[meterWidth,.23,.90],0,0,0);
  box(console,paints.silver,[meterWidth-.11,.231,.82],0,.172,0);
  label(console,0,.294,-.239,meterWidth-.23,.173,{ink:'#163747',size:.67})(t(practice.meter));
  const screen=label(console,0,.297,.073,meterWidth-.25,.366,{ink:'#aaffdf',background:'#103642',size:.69});
  const lit=cylinder(console,lamp,.047,.025,meterWidth/2-.23,.306,-.246);
  let display='— '+out;
  tag?.(console,()=>t(practice.meter)+' · '+display,{priority:6,anchor:[0,.47,0]});
  const rail=groupAt(2.53,.278,.583);
  box(rail,paints.ink,[2.52,.18,.54],0,0,0);
  box(rail,paints.silver,[2.05,.031,.060],0,.101,.079);
  const knob=box(rail,paints.orange,[.244,.172,.231],0,.178,.077);
  detail(box(knob,paints.ink,[.13,.039,.80],0,.507,0));
  const line=label(rail,0,.096,-.117,1.74,.151,{ink:'#edfff9',size:.73});
  const far=box(group,token,[.027,.027,.027],rail.position.x+1.01,.456,.660);
  far.visible=false;
  register(far,{id:'forcerail-adjust-max'});
  const notch=n=>-1.01+2.02*(n-min)/(max-min);
  function at(point){
    const f=Math.min(1,Math.max(0,(point.x-offset-rail.position.x+1.01)/2.02));
    return Number((min+Math.round((max-min)*f/step)*step).toFixed(6));
  }
  register(knob,{id:'forcerail-adjust',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.660),
    down(point){if(busy())return false;offset=point.x-rail.position.x-knob.position.x;return true;},
    move(point){preview=at(point);paint(getState());},
    up(point,event){
      preview=undefined;
      if(event.moved)dispatch({type:'set',key,value:at(point)});
      paint(getState());
    },
    cancel(){preview=undefined;paint(getState());},
  });
  tag?.(knob,()=>t(setting)+' · '+value(preview??getState().params[key],unit,fmt),{priority:4,anchor:[0,-.050,.10]});

  const up=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
  function join(rod,a,b){
    delta.copy(b).sub(a);
    rod.position.copy(a).addScaledVector(delta,.5);
    rod.scale.y=delta.length();
    rod.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  const rope=hoist?[cylinder(group,copper,.023,1,0,0,0),cylinder(group,copper,.023,1,0,0,0)]:null;
  const wrapped=hoist?place(new THREE.TorusGeometry(pulleyRadius,.021,8,20,Math.PI/2),
    copper,group,pullX,pulleyY,z):null;
  const forceVisual=pulse||pair?new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),.70,0xeeac6b,.14,.11):null;
  const opposing=pair?new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(),.64,0x29baac,.14,.10):null;
  if(forceVisual)group.add(forceVisual);
  if(opposing)group.add(opposing);
  const direction=new THREE.Vector3();
  const science=s=>preview===undefined?s.params:{...s.params,[key]:preview};
  function scale(p,v){
    if(work)return Math.min(2.90/Math.max(p.distance,.02),5);
    if(hoist)return Math.min(.50/Math.max(v.x,.01),1.45);
    if(pair)return Math.min(2.15/Math.max(v.x,.01),3);
    const turn=p.force===0?0:-p.v0*p.m/p.force;
    const hole=turn>0&&turn<p.contact?Math.abs(p.v0*turn/2):0;
    return Math.min(2.10/Math.max(Math.abs(v.x),hole,.03),1.36);
  }
  function draw(s,p,pose){
    const sampling=forceRailValues(id,p),ratio=scale(p,sampling),shift=pose.x*ratio;
    const x=origin+shift;
    if(s.fitted.cart)parts.cart.position.x=x;
    if(work){
      const a=p.angle*Math.PI/180;
      if(s.fitted.drive){parts.drive.position.x=x;driveRotor.rotation.y=a;}
      else driveRotor.rotation.y=0;
      if(s.fitted.sensor)parts.sensor.position.x=x+.42;
      angleAnchor.position.set(x+.86*Math.cos(2*Math.PI/3),fit.drive[1]+.14,z-.86*Math.sin(2*Math.PI/3));
    }else if(hoist){
      const tied=s.armed&&s.fitted.drive&&s.fitted.cart;
      rope.forEach(rod=>{rod.visible=tied;});
      wrapped.visible=tied;
      if(s.fitted.drive)parts.drive.position.y=fit.drive[1]-shift;
      if(s.fitted.sensor)parts.sensor.position.x=x+.66;
      if(tied){
        join(rope[0],new THREE.Vector3(x+.24,pulleyY+pulleyRadius,z),new THREE.Vector3(pullX,pulleyY+pulleyRadius,z));
        join(rope[1],new THREE.Vector3(pullX+pulleyRadius,pulleyY,z),new THREE.Vector3(pullX+pulleyRadius,parts.drive.position.y+.21,z));
      }
    }else if(pair){
      const gap=s.armed?.82:1.13;
      if(s.fitted.drive)parts.drive.position.x=x+gap;
      if(s.fitted.sensor)parts.sensor.position.x=x+.417;
      forceVisual.visible=opposing.visible=s.fitted.cart&&s.fitted.drive&&s.phase!=='setup'&&p.force>0;
      forceVisual.position.set(x+.40,cartY+.34,z-.068);
      opposing.position.set(x+.42,cartY+.34,z-.33);
      const length=.34+sampling.contact/(sampling.contact+6)*.54;
      forceVisual.setLength(length,.13,.095);
      opposing.setLength(length,.13,.095);
    }else{
      forceVisual.visible=s.fitted.drive&&s.fitted.cart&&s.phase!=='latched'&&p.force!==0;
      forceVisual.position.set(x,cartY+.42,z);
      direction.set(p.force>=0?1:-1,0,0);
      forceVisual.setDirection(direction);
      forceVisual.setLength(.41+.47*Math.abs(p.force)/100,.13,.097);
    }
    statusLight.visible=s.fitted.sensor&&s.armed;
  }
  function paint(s){
    const p=science(s);
    for(const [name,part] of Object.entries(parts)){
      part.position.set(...(s.fitted[name]?fit[name]:tray[name]));
      slots[name].visible=mounts[name].visible=!s.fitted[name];
    }
    const row=practice.measure(s);
    display=row?value(row[practice.metric],out,readFmt):'— '+out;
    screen(display);
    lit.visible=s.armed;
    knob.position.x=notch(p[key]);
    line(value(p[key],unit,fmt));
    const pose=s.phase==='setup'||preview!==undefined&&!work?forceRailPose(id,p,0):apparatus.pose();
    draw(s,p,pose);
  }
  return {paint,view:{target:[0,.64,-.11],position:[1.68,7.28,10.47]},frame(){
    if(!busy())return false;
    draw(getState(),getState().params,apparatus.pose());
    return true;
  }};
}
export const mountWorkRail3D=api=>mountRail(api,workPractice);
export const mountImpulseRail3D=api=>mountRail(api,impulsePractice);
export const mountTableHanging3D=api=>mountRail(api,table_hangingPractice);
export const mountContactCarts3D=api=>mountRail(api,contact_cartsPractice);
