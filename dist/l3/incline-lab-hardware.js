import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

export function accessories(renderer,scene,rig,en){
  const {list}=rig;
  const {group,box,cyl,bolt,paint,panel,label,navy,chrome,dark,orange}=labKit(renderer,en);
  const blue=paint(0x026cd0,.36,.2),shell=paint(0xe3edf5,.32,.30);
  const black=paint(0x0d1d31,.18,.5);
  const timer=group(scene);
  timer.name='Wireless photogate timer';
  list.push({o:timer,home:[3,0,6.1],grip:[0,.91,.77]});
  for(const x of [-2.12,2.12])for(const z of [-.62,.62])cyl(timer,black,x,.094,z,.175,.188);
  box(timer,blue,0,.696,0,5.18,1.15,1.62,.17);
  const face=group(timer,0,.86,.17);
  face.rotation.x=-.398;
  box(face,shell,0,0,0,5.27,1.362,1.41,.144);
  box(face,navy,-.60,.037,.712,3.62,1.02,.10,.065);
  const lcd=panel(face,-.60,.037,.775,3.47,.891,940,242);
  for(const x of [-2.456,2.456])for(const y of [-.526,.526])bolt(face,x,y,.717);
  for(let i=0;i<2;i++){
    const x=1.57+i*.554;
    cyl(face,chrome,x,.11,.731,.21,.117,'z');
    cyl(face,i?blue:orange,x,.11,.821,.181,.1,'z');
    label(face,x,-.272,.716,.51,.176,i?'SYNC':'IR','#114478','#ffffff',.84);
  }
  label(face,1.84,.465,.716,1.06,.16,'QUANH LAB','#08599c','white',.89);
  const vectorSet=group(scene);
  // Each arrow is based at the centre of the block, in front of the rail.
  // Lengths use one common scale and the forces are expressed in newtons.
  const arrows=[
    ['P','#c63112'],['N','#0058cc'],[en?'f':'Fms','#006e58']
  ].map(([name,color])=>{
    const o=group(vectorSet);
    const mat=new T.MeshBasicMaterial({color,toneMapped:false});
    const body=cyl(o,mat,0,0,0,.052,1);
    const tip=new T.Mesh(new T.ConeGeometry(.15,.32,24),mat);
    o.add(tip);
    const tag=label(o,0,0,0,name.length>1?1.2:.68,.61,name,color,'white',.82);
    return {o,body,tip,tag};
  });
  const dot=new T.Mesh(new T.SphereGeometry(.093,20,16),new T.MeshBasicMaterial({color:0xffffff}));
  vectorSet.add(dot);
  function vectors(s,p,visible){
    vectorSet.visible=visible;
    if(!visible)return;
    vectorSet.position.copy(rig.block);
    vectorSet.position.z=1.67;
    const a=s.angle*Math.PI/180;
    // Centre the diagram at the mass post. Allow space for the 500 g
    // block at the low stop so all masses use the same scale per incline.
    vectorSet.position.x+=.55*Math.sin(a);
    vectorSet.position.y+=.55*Math.cos(a);
    const lowY=1.55+2.25*Math.sin(a)+Math.cos(a);
    const scale=Math.min(.69,(lowY-.62)/4.905);
    for(const [i,force] of [p.weight,p.normal,p.friction].entries()){
      const {o,body,tip,tag}=arrows[i];
      const length=force*scale;
      o.visible=length>.001;
      if(!o.visible)continue;
      o.rotation.z=[Math.PI,-a,Math.PI/2-a][i];
      const head=Math.min(.325,length*.55);
      body.scale.y=length-head;body.position.y=body.scale.y/2;
      tip.scale.setScalar(head/.32);tip.position.y=length-head/2;
      tag.position.y=length+(i===2?1.12:.415);
      if(i===2)tag.position.x=.47;
      tag.rotation.z=-o.rotation.z;
    }
  }
  return {vectorSet,vectors,lcd};
}
