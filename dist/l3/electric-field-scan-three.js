import {workshop} from './electrical-instruments-three.js?v=123';
import {fieldSources,charged_ringPractice,charged_rodPractice,charged_diskPractice,charged_solid_spherePractice,charged_planePractice}
  from './electric-field-scan-practice.js?v=115';

const models={charged_ring:charged_ringPractice,charged_rod:charged_rodPractice,charged_disk:charged_diskPractice,
  charged_solid_sphere:charged_solid_spherePractice,charged_plane:charged_planePractice};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

function mountScan(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock}=workshop(api);
  const def=fieldSources[id], model=models[id], shape=def.shape, {min,max}=def.scan;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const xMin=min<0?-2.73:shape==='sphere'?-1.8:-2.27;
  const xMax=2.73, benchZ=-.56, specimenZ=-.82;
  const xFor=n=>xMin+(n-min)/(max-min)*(xMax-xMin);
  const coordinate=x=>Math.round(min+clamp((x-xMin)/(xMax-xMin),0,1)*(max-min));
  const sourceX=xFor(0);
  rack();

  const reading=meter('scan-read',2.96,1.96,['Điện trường','Electric field'],()=>dispatch({type:'read'}));
  const charge=switchBlock('scan-charge',-3.10,1.92,[['Nạp điện','Charge'],['Điện đã nạp','Charged']],
    ()=>dispatch({type:'charge'}),paints.orange);
  const zero=switchBlock('scan-zero',-3.10,.87,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],
    ()=>dispatch({type:'zero'}),paints.teal);

  const rail=groupAt(0,.20,benchZ);
  box(rail,paints.silver,[xMax-xMin+.18,.075,.23],(xMax+xMin)/2,0,0);
  for(let i=0;i<=10;i++)box(rail,paints.ink,[.029,.032,i%5===0?.19:.10],xMin+(xMax-xMin)*i/10,.051,0);
  function railMark(name,offset,caption){
    const x=xFor(offset);
    const mark=box(rail,paints.teal,[.11,.065,.17],x,.083,0);
    register(mark,{id:name});
    label(rail,x,.07,.25,.61,.19,{ink:'#fff'})((offset/100).toLocaleString(t(['vi-VN','en-US']))+' m');
  }
  railMark('scan-start',def.scan.value);
  railMark('scan-end',max);
  if(min<=0)railMark('scan-zero-coordinate',0);

  const mount=groupAt(sourceX,.185,specimenZ);
  box(mount,paints.teal,[1.03,.09,.84],0,.018,0);
  const slot=box(mount,paints.ink,[.71,.07,.57],0,.069,0);
  register(slot,{id:'scan-slot'});
  label(mount,0,.110,0,.52,.29,{ink:'#b8ffee'})('⊕');

  const storage=[-2.90,-1.88], specimen=groupAt(storage[0],.21,storage[1]);
  const mountBase=box(specimen,paints.frame,[1.04,.19,.69],0,.085,0);
  const grip=box(specimen,paints.orange,[.62,.18,.28],0,.21,.38);
  label(specimen,0,.309,.38,.50,.24,{ink:'#182d3e'})('⊕');
  const collection=new THREE.Group();
  specimen.add(collection);
  collection.position.y=.84;
  const charges=new THREE.Group();
  collection.add(charges);
  const units3D=new THREE.SphereGeometry(.047,11,10);
  function particle(x,y,z){place(units3D,paints.orange,charges,x,y,z);}
  let surface;
  if(shape==='sphere'){
    const dielectric=new THREE.MeshStandardMaterial({color:0x4bc0da,transparent:true,opacity:.21,
      depthWrite:false,roughness:.35,metalness:.04});
    surface=place(new THREE.SphereGeometry(1,48,26),dielectric,collection,0,0,0);
    for(let i=0;i<49;i++){
      const y=(i+.5)/49*2-1,flat=Math.sqrt(1-y*y),az=i*2.39996;
      particle(.84*flat*Math.cos(az),.84*y,.84*flat*Math.sin(az));
    }
  }else if(shape==='ring'){
    surface=place(new THREE.TorusGeometry(1,.073,12,64),paints.copper,collection,0,0,0);
    surface.rotation.y=Math.PI/2;
    for(let i=0;i<20;i++){
      const a=2*Math.PI*i/20;
      particle(.05,Math.cos(a),Math.sin(a));
    }
  }else if(shape==='rod'){
    surface=cylinder(collection,paints.copper,.098,2,0,0,0);
    surface.rotation.x=Math.PI/2;
    for(let i=0;i<13;i++)particle(.09,0,i/6-1);
  }else if(shape==='disk'){
    surface=cylinder(collection,paints.copper,1,.075,0,0,0);
    surface.rotation.z=Math.PI/2;
    for(const radius of [.31,.64,.92])for(let i=0;i<13;i++){
      const a=i*2*Math.PI/13+radius;
      particle(.057,radius*Math.cos(a),radius*Math.sin(a));
    }
  }else{
    surface=box(collection,paints.purple,[.09,1.58,1.86],0,0,0);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)particle(.06,i*.30,j*.34);
  }
  function restoreSpecimen(s){
    const [x,z]=s.mounted?[sourceX,specimenZ]:storage;
    mount.visible=!s.mounted;
    specimen.position.set(x,.21,z);
    mountBase.material=s.mounted?paints.teal:paints.frame;
    grip.material=s.mounted?paints.terminal:paints.orange;
    if(shape==='sphere'){
      const size=s.mounted?(xFor(s.radius)-sourceX):.82;
      collection.scale.set(size,size*.49,size*.58);
    }else if(shape==='disk'||shape==='ring'){
      const size=s.mounted?.52+.0078*s.radius:.68;
      collection.scale.set(.82,size,size);
    }else if(shape==='rod')collection.scale.z=s.mounted?.47+s.length*.0039:.73;
    charges.visible=s.energized&&s[def.controls[0].key]!==0;
    const sign=s[def.controls[0].key]<0?paints.blue:paints.orange;
    for(const dot of charges.children)dot.material=sign;
  }
  const specimenPlane=new THREE.Plane(vector(0,1,0),-.42);
  register(grip,{id:'scan-specimen',plane:specimenPlane,move(p){
    specimen.position.set(p.x,.21,p.z-.38);
    requestRender();
  },cancel(){restoreSpecimen(getState());},up(p,{moved}){
    const s=getState();
    if(moved){
      const z=p.z-.38,nearHolder=Math.hypot(p.x-sourceX,z-specimenZ)<.98;
      const nearShelf=Math.hypot(p.x-storage[0],z-storage[1])<.95;
      if(s.mounted&&nearShelf&&!nearHolder)dispatch({type:'mount',value:false});
      else if(!s.mounted&&nearHolder)dispatch({type:'mount',value:true});
      else dispatch({type:'misplace'});
    }
    restoreSpecimen(getState());
  }});

  const probe=groupAt(3.36,.21,.22);
  box(probe,paints.teal,[.33,.13,.34],0,.07,0);
  box(probe,paints.silver,[.093,.60,.095],0,.43,0);
  place(new THREE.SphereGeometry(.118,24,14),paints.red,probe,0,.78,-.08);
  const handle=box(probe,paints.orange,[.35,.21,.36],0,.23,.10);
  const pointer=groupAt(0,1.02,benchZ+.14);
  box(pointer,paints.teal,[.49,.066,.062],.24,0,0);
  const head=place(new THREE.ConeGeometry(.12,.24,18),paints.teal,pointer,.58,0,0);
  head.rotation.z=-Math.PI/2;
  function restoreProbe(s){
    probe.position.set(s.position===null?3.36:xFor(s.position),.21,s.position===null?.22:benchZ);
    const observed=s.energized?model.observe(s):null;
    pointer.visible=Boolean(observed?.field);
    if(pointer.visible){
      pointer.position.x=probe.position.x;
      pointer.rotation.y=observed.field<0?Math.PI:0;
      pointer.scale.x=.54+.40*Math.tanh(Math.abs(observed.field)/260);
    }
  }
  const probePlane=new THREE.Plane(vector(0,1,0),-.44);
  register(handle,{id:'scan-probe',plane:probePlane,move(p){
    probe.position.set(p.x,.21,p.z-.10);
    requestRender();
  },cancel(){restoreProbe(getState());},up(p,{moved}){
    if(moved){
      const onRail=Math.abs(p.z-.10-benchZ)<.70&&p.x>=xMin-.25&&p.x<=xMax+.25;
      dispatch({type:'place',value:onRail?coordinate(p.x):null});
    }
    restoreProbe(getState());
  }});
  tag?.(probe,()=>t(['Đầu dò','Probe'])+(getState().position===null?'':' · '+fmt.format(getState().position/100)+' m'),
    {priority:2,anchor:[0,1.10,0]});

  const paintAdjustments=def.controls.map((f,index)=>{
    const x=-.62+index*1.65, part=groupAt(x,.18,1.94), half=.60, range=f.max-f.min;
    box(part,paints.ink,[1.46,.14,.51],0,.11,0);
    box(part,paints.silver,[1.23,.07,.10],0,.18,0);
    const knob=box(part,paints.teal,[.28,.24,.36],0,.26,0);
    const caption=label(part,0,.22,-.33,1.45,.25,{ink:'#f4fbff'});
    const slide=(p)=>clamp((p.x-x+half)/(2*half),0,1);
    const refresh=s=>{
      knob.position.x=-half+2*half*(s[f.key]-f.min)/range;
      caption(fmt.format(s[f.key]/f.divisor)+' '+f.unit);
    };
    register(knob,{id:'scan-adjust-'+f.key,plane:probePlane,move(p){knob.position.x=-half+2*half*slide(p);requestRender();},
      cancel(){refresh(getState());},up(p,{moved}){
        if(moved)dispatch({type:'adjust',key:f.key,value:Math.round(f.min+range*slide(p))});
        refresh(getState());
      }});
    return refresh;
  });
  function paint(s){
    restoreSpecimen(s);
    restoreProbe(s);
    paintAdjustments.forEach(refresh=>refresh(s));
    charge(s.energized);
    zero(s.zeroed);
    const row=model.measure(s);
    reading(row?fmt.format(row.field)+' N/C':'—');
  }
  return {paint,view:{position:[.90,7.40,10.0],target:[0,.57,-.05]}};
}

export const mountChargedRing3D=api=>mountScan(api,'charged_ring');
export const mountChargedRod3D=api=>mountScan(api,'charged_rod');
export const mountChargedDisk3D=api=>mountScan(api,'charged_disk');
export const mountChargedSolidSphere3D=api=>mountScan(api,'charged_solid_sphere');
export const mountChargedPlane3D=api=>mountScan(api,'charged_plane');
