import {imagingCoordinates,imagingRail,imagingRays,railOptics} from './imaging-rail-practice.js?v=108';
import {opticsWorkshop} from './wave-optics-three.js?v=104';

const axis=1.25,z=-.23,railOffset=-.73,handleY=.47,handleZ=.60;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const beamAmber=0xffb864,beamBlue=0xa5f0ff;
const copy=(vi,en)=>[vi,en];

function mountImaging(api,id){
  const {getState,dispatch,t,tag}=api;
  const a=opticsWorkshop(api,9.5,4.52);
  const {THREE,group,vec,unit,box,cylinder,mesh,dark,silver,cyan,gold}=a;
  const model=imagingRail[id],pinhole=id==='pinhole',separated=id==='separated_lenses';
  const format=new Intl.NumberFormat(t(copy('vi-VN','en-US')),{maximumFractionDigits:id==='microscope'?4:3});
  const measure=(value,suffix)=>format.format(value)+' '+suffix;
  const world=x=>x+railOffset;
  a.rail(-4.54,4.53,z);
  for(let i=0;i<=35;i++){
    const x=-4.34+i*.245;
    box(group,silver,.017,.015,i%5===0?.22:.105,x,.302,.28);
  }
  a.slot('fixed optical seat',world(0),z);
  const rayMaterial=new THREE.LineDashedMaterial({color:0xecba8e,dashSize:.078,gapSize:.059,transparent:true,opacity:.81});
  const component=(name,x)=>{
    const obj=unit(name);obj.position.set(world(x),0,z);return obj;
  };
  function makeLens(name,accent){
    const obj=component(name,0);
    a.opticalStand(obj);
    mesh(obj,new THREE.TorusGeometry(.46,.049,10,38),dark,0,axis,0).rotateY(Math.PI/2);
    mesh(obj,new THREE.TorusGeometry(.461,.022,10,36),accent,.056,axis,0).rotateY(Math.PI/2);
    const profile=[];
    for(const sign of [-1,1])for(let n=0;n<=12;n++){
      const fraction=(sign===-1?n:12-n)/12;
      profile.push(new THREE.Vector2(fraction*.424,sign*(.016+.081*(1-fraction*fraction))));
    }
    const paint=a.metal(name==='eyepiece'?0xbda4ed:0x7ee8ec,{transparent:true,opacity:.63,depthWrite:false});
    mesh(obj,new THREE.LatheGeometry(profile,42),paint,0,axis,0).rotateZ(Math.PI/2);
    return obj;
  }
  function reticle(parent,color,x,y,zAt){
    const grip=unit('slide handle',parent);
    grip.position.set(x,y,zAt);
    box(grip,dark,.46,.22,.38,0,.015,0);
    box(grip,color,.40,.151,.33,0,.115,0);
    return grip;
  }
  const target=component('source',-2);
  const microscope=id==='microscope',telescope=id==='telescope';
  let light;
  let arrowBody,arrowTip;
  if(telescope)light=a.housing(target,gold,1.0);
  else {
    a.opticalStand(target);
    box(target,dark,.12,.91,.77,0,1.41,0);
    box(target,a.metal(0x534d33),.06,.82,.65,.076,1.41,0);
    const luminous=new THREE.MeshBasicMaterial({color:beamAmber,toneMapped:false});
    arrowBody=cylinder(target,luminous,.022,.33,.119,axis+.18,0);
    arrowTip=mesh(target,new THREE.ConeGeometry(.068,.11,12),luminous,.119,axis+.40,0);
    if(!pinhole)for(let i=0;i<7;i++)box(target,silver,.032,.008,.10,.12,axis+.02+i*.084,-.225);
    if(microscope){
      // A silver stage and brass clips hold the illuminated specimen.
      box(target,silver,.45,.075,.83,.06,axis-.33,0);
      for(const side of [-1,1])box(target,gold,.33,.075,.09,.13,axis-.28,side*.31);
    }
  }
  const first=pinhole?component('pinhole wall',0):makeLens('objective',cyan);
  if(pinhole){
    // The four leaves meet around the central open aperture.
    const paint=a.metal(0x556e88);
    for(const v of [-1,1]){
      box(first,paint,.16,.64,1.10,0,axis+.36*v,0);
      box(first,paint,.16,.080,.51,0,axis,.289*v);
    }
    a.opticalStand(first);
    mesh(first,new THREE.TorusGeometry(.055,.012,8,24),gold,-.09,axis,0).rotateY(Math.PI/2);
  }
  const second=model.second?makeLens('eyepiece',a.metal(0xbcaceb)):null;
  const detector=component('detector carriage',1.7);
  a.opticalStand(detector);
  const screen=unit('projection screen',detector);
  const scope=unit('viewing scope',detector);
  const probe=unit('parallax probe',detector);
  if(pinhole||separated){
    box(screen,cyan,.120,1.39,1.03,.05,axis,0);
    box(screen,a.metal(0xecefdf),.047,1.28,.89,-.019,axis,0);
    for(let i=-5;i<=5;i++)box(screen,silver,.022,.013,i%5===0?.21:.11,-.049,axis+i*.10,.335);
  }
  const emphasis=new THREE.MeshBasicMaterial({color:0xb14a27,toneMapped:false});
  const imageStem=pinhole?cylinder(screen,emphasis,.027,1,-.067,axis,0):null;
  const imageTip=pinhole?mesh(screen,new THREE.ConeGeometry(.055,.088,12),emphasis,-.067,axis,0).rotateX(Math.PI):null;
  if(separated){
    cylinder(probe,silver,.058,.65,0,axis-.34,0);
    mesh(probe,new THREE.ConeGeometry(.09,.18,12),gold,0,axis-.09,0);
  }
  if(!pinhole){
    cylinder(scope,cyan,.29,.76,0,axis,0).rotateZ(Math.PI/2);
    for(const side of [-1,1]){
      cylinder(scope,dark,.307,.084,.39*side,axis,0).rotateZ(Math.PI/2);
      cylinder(scope,silver,.19,.026,.45*side,axis,0).rotateZ(Math.PI/2);
    }
  }
  const readLabel=a.label(detector,1.03,.39,.04,axis+.755,0);
  const lensLabel=a.label(first,.78,.32,0,axis+.59,0);
  const ocularLabel=second?a.label(second,.78,.32,0,axis+.59,0):null;
  const xPlane=new THREE.Plane(vec(0,1,0),-handleY);
  const stateFields=Object.fromEntries(model.fields.map(f=>[f.key,f]));
  let draft=null;
  function keep(key,value){
    const {min,max}=stateFields[key];
    return clamp(Math.round(value),min,max);
  }
  function slide(name,obj,key,map,color,lane=handleZ){
    const grip=reticle(obj,color,0,handleY,lane-z);
    const valueAt=p=>keep(key,map(p.x-railOffset,getState()));
    api.register(grip,{id:name,plane:xPlane,
      move(p){draft={[key]:valueAt(p)};paint(getState());},
      cancel(){draft=null;paint(getState());},
      up(p,{moved}){
        draft=null;
        if(moved)dispatch({type:key,value:valueAt(p)});
        paint(getState());
      }
    });
    return grip;
  }
  const objectScale=separated?.028:id==='magnifier'?.245:microscope?.94:.68;
  const objectGrip=stateFields.object?slide('imaging-object',target,'object',x=>-x/objectScale*stateFields.object.scale,gold):null;
  const fine=microscope?reticle(group,gold,-2.93,handleY,1.015):null;
  if(fine){
    a.label(group,.90,.27,-2.93,.308,1.34)(t(copy('Vi chỉnh','Fine focus')));
    a.anchor('imaging-fine-focus-right',-1.93,handleY,1.015);
    let start;
    const precise=point=>keep('object',start.value+(point.x-start.x)*60);
    api.register(fine,{id:'imaging-fine-focus',plane:xPlane,
      down(point){start={x:point.x,value:getState().object};},
      move(point){if(start){draft={object:precise(point)};paint(getState());}},
      cancel(){start=null;draft=null;paint(getState());},
      up(point,{moved}){
        draft=null;
        if(moved&&start)dispatch({type:'object',value:precise(point)});
        start=null;paint(getState());
      },
    });
  }
  const secondScale=separated?.055:microscope?.148:.04;
  const ocularLane=separated?.025:handleZ;
  const ocularGrip=second?slide('imaging-gap',second,'gap',x=>x/secondScale*10,cyan,ocularLane):null;
  const endGrip=stateFields.screen?slide('imaging-screen',detector,'screen',(x,s)=>{
    if(pinhole)return x/3.28*100;
    const delta=x-(s.gap/10)*secondScale;
    return delta/(delta<0?.0018:.00105);
  },cyan):null;
  if(pinhole){
    const pointer=unit('screen pointer',detector);
    box(pointer,cyan,.22,.18,.31,-.095,0,.55);
    box(pointer,dark,.063,.023,.58,-.072,0,.22);
    pointer.position.y=axis;
    function pointerValue(p){return keep('marker',clamp((axis-p.y)/.56,0,1)*getState().ruler*10);}
    api.register(pointer,{id:'imaging-pointer',
      plane:()=>new THREE.Plane(vec(1,0,0),-(detector.position.x-.095)),
      move(p){draft={marker:pointerValue(p)};paint(getState());},
      cancel(){draft=null;paint(getState());},
      up(p,{moved}){
        draft=null;
        if(moved)dispatch({type:'marker',value:pointerValue(p)});
        paint(getState());
      }
    });
    for(const cm of [0,8,15,20,30,40]){
      a.anchor('imaging-pointer-'+cm,-.095,axis-cm/40*.56,.55,detector);
    }
    detector.userData.pointer=pointer;
  }
  if(objectGrip)for(const position of microscope?[1,1.062,1.1,2]:pinhole?[.5,1,2,3]:separated?[15,20,30,40,80]:[2,5,10,15]){
    a.anchor('imaging-object-'+position,world(-position*objectScale),handleY,handleZ);
  }
  if(ocularGrip)for(const position of separated?[20,25,30,35,45,60]:microscope?[17,20,22,25,30]:[22,60,65,66,70,110]){
    a.anchor('imaging-gap-'+position,world(position*secondScale),handleY,ocularLane);
  }
  if(endGrip){
    if(pinhole)for(const position of [.1,.2,.3,.4,.6,1])a.anchor('imaging-screen-'+position,world(position*3.28),handleY,handleZ);
    else for(const position of [-30,-15,10,20,30,40,60]){
      a.anchor('imaging-screen-'+position,position<0?position*.018:position*.0105,handleY,handleZ-z,second);
    }
  }
  const switches=[
    ['source',copy('Nguồn','Source'),s=>s.source],['first',pinhole?copy('Vách','Pinhole'):copy('Kính 1','Lens 1'),s=>s.first],
    ...(second?[['second',copy('Kính 2','Lens 2'),s=>s.second]]:[]),
    ['detector',pinhole?copy('Màn','Screen'):copy('Đầu dò','Detector'),s=>s.detector],
    ...(separated?[['probe',copy('Kiểu đo','Mode'),s=>s.probe!==0]]:[]),
    ['power',copy('Đèn','Light'),s=>s.lit],['read',copy('Đọc','Read'),s=>s.read],
  ];
  const buttons=switches.map(([key,label,test],i)=>{
    const action=a.button('imaging-'+key,label,(i-(switches.length-1)/2)*1.21,1.80,
      ()=>key==='probe'?{type:key,value:(getState().probe+1)%3}:{type:key});
    return s=>action(Boolean(test(s)));
  });
  const beamExtent=.72;
  function linePoint([x,y]){return vec(world(x),axis+clamp(y,-beamExtent,beamExtent),z);}
  function segment(draw,points,color){
    if(!points){draw(vec(),vec(1),0);return;}
    const [from,to]=points;
    if(Math.abs(from[1])>beamExtent&&Math.abs(to[1])>beamExtent&&Math.sign(from[1])===Math.sign(to[1])){
      draw(vec(),vec(1),0);return;
    }
    const clip=(near,far)=>{
      const y=clamp(near[1],-beamExtent,beamExtent);
      if(y===near[1])return near;
      return [near[0]+(far[0]-near[0])*(y-near[1])/(far[1]-near[1]),y];
    };
    draw(linePoint(clip(from,to)),linePoint(clip(to,from)),.90,color);
  }
  const lights=Array.from({length:2},()=>{
    const dashed=new THREE.Line(new THREE.BufferGeometry().setFromPoints([vec(),vec(1)]),rayMaterial);
    dashed.frustumCulled=false;group.add(dashed);
    return {rays:[a.ray(.022),a.ray(.021),a.ray(.019)],dashed};
  });
  function updateRays(rays){
    for(const [i,{rays:draw,dashed}] of lights.entries()){
      const ray=rays[i],out=ray?.out;
      segment(draw[0],ray?.incident,beamAmber);
      segment(draw[1],out?.length>=2?[out[0],out[1]]:null,beamBlue);
      segment(draw[2],out?.length>=3?[out[1],out[2]]:null,beamBlue);
      dashed.visible=Boolean(ray?.extension);
      if(dashed.visible){
        const p=dashed.geometry.attributes.position;
        for(const [index,value] of ray.extension.entries()){
          const v=linePoint(value);p.setXYZ(index,v.x,v.y,v.z);
        }
        p.needsUpdate=true;dashed.computeLineDistances();
      }
    }
  }
  tag?.(first,()=>{
    if(pinhole)return t(copy('Lỗ nhỏ','Pinhole'));
    const m=railOptics(id,getState());
    return t(copy('Kính 1','Lens 1'))+' · '+measure(m.f1,'cm');
  },{priority:2,anchor:[-.24,1.80,.08]});
  if(ocularGrip)tag?.(ocularGrip,()=>t(copy('Hai kính','Lens gap'))+' · '+measure((draft?.gap??getState().gap)/10,'cm'),
    {priority:2,anchor:[.18,.18,.22]});
  if(objectGrip)tag?.(target,()=>t(microscope?copy('Tiêu bản','Specimen'):copy('Vật','Object'))+' · '+measure(
    (draft?.object??getState().object)/stateFields.object.scale,pinhole?'m':'cm'),
  {priority:2,anchor:[0,1.85,.08]});
  tag?.(detector,()=>{
    const s={...getState(),...draft};
    if(pinhole)return t(copy('Kim','Pointer'))+' · '+measure(s.marker/10,'cm');
    if(separated)return t(copy('Đầu dò','Detector'))+' · '+measure(s.screen/10,'cm');
    return s.read?'× '+format.format(railOptics(id,s).angular):t(copy('Ống ngắm','Scope'));
  },{priority:3,anchor:[0,1.81,.04]});
  function paint(s){
    const current={...s,...draft};
    const m=railOptics(id,current),x=imagingCoordinates(id,current,m);
    target.visible=s.source;first.visible=s.first;detector.visible=s.detector;
    if(fine)fine.visible=s.source;
    target.position.x=world(x.start);detector.position.x=world(x.end);
    if(second){second.visible=s.second;second.position.x=world(x.second);}
    if(light)light(s.lit?beamAmber:0x83a5b1);
    if(arrowBody){
      const half=pinhole?(.21+.48*m.height/2)*.5:microscope?.075:.18;
      arrowBody.scale.y=half/.165;
      arrowBody.position.y=axis+half;
      arrowTip.position.y=axis+half*2;
      arrowBody.visible=arrowTip.visible=s.lit;
    }
    if(pinhole){
      const arrow=clamp(-m.image/current.ruler*.56,0,.56);
      imageStem.scale.y=arrow;
      imageStem.position.y=axis-arrow*.5;
      imageTip.position.y=axis-arrow;
      imageStem.visible=imageTip.visible=s.first&&s.lit&&Math.abs(m.image)<=current.ruler;
      detector.userData.pointer.position.y=axis-current.marker/current.ruler/10*.56;
    }
    screen.visible=pinhole||separated&&s.probe===0;
    scope.visible=!pinhole&&(!separated||s.probe===2);
    probe.visible=separated&&s.probe===1;
    lensLabel(pinhole?t(copy('Lỗ nhỏ','Pinhole')):measure(m.f1,'cm'));
    if(ocularLabel)ocularLabel(measure(m.f2,'cm'));
    readLabel(pinhole?measure(current.marker/10,'cm'):separated?measure(current.screen/10,'cm'):
      s.read?'× '+format.format(m.angular):'—');
    for(const button of buttons)button(s);
    updateRays(imagingRays(id,current,m,x));
  }
  return {view:{target:[0,.65,.1],position:[-3.4,6.6,9.2]},paint};
}

export const mountSeparatedLenses3D=api=>mountImaging(api,'separated_lenses');
export const mountMagnifier3D=api=>mountImaging(api,'magnifier');
export const mountTelescope3D=api=>mountImaging(api,'telescope');
export const mountMicroscope3D=api=>mountImaging(api,'microscope');
export const mountPinhole3D=api=>mountImaging(api,'pinhole');
