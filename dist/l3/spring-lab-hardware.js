import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const PI=Math.PI,centre=-4.55;
// Build a tube around an analytic helix. Pitch changes with the end points,
// while the wire diameter and the circular cross section stay constant.
function winding(rod,material,turns,radius,wire){
  const count=turns*32,sides=12,n=(count+1)*sides;
  const body=new T.BufferGeometry();
  const buffer=()=>new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage);
  const pos=buffer(),normal=buffer();
  body.setAttribute('position',pos);body.setAttribute('normal',normal);
  const indices=[],theta=2*PI*turns;
  const ring=Array.from({length:sides},(_,i)=>[Math.cos(2*PI*i/sides),Math.sin(2*PI*i/sides)]);
  const orbit=Array.from({length:count+1},(_,i)=>[Math.cos(theta*i/count),Math.sin(theta*i/count)]);
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides;
    indices.push(a,a+sides,b,b,a+sides,b+sides);
  }
  body.setIndex(indices);
  const mesh=new T.Mesh(body,material);
  body.boundingSphere=new T.Sphere(new T.Vector3(),6.4);
  mesh.castShadow=true;
  rod.add(mesh);
  const tips=[];
  for(const sign of [-1,1]){
    const path=[[-.45,radius],[-.39,radius],[-.30,.04],[-.22,0],[-.16,.11],[-.05,.117],[.04,.04],[.01,-.073],[-.102,-.11]];
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(sign*x,y,0)));
    const tip=new T.Mesh(new T.TubeGeometry(curve,36,wire*.87,10,false),material);
    rod.add(tip);tips.push(tip);
  }
  let previous;
  return length=>{
    if(length===previous)return;
    previous=length;
    const span=length-.9,p=span/theta,d=Math.hypot(radius,p),r=radius/d,h=p/d;
    tips[0].position.x=-length/2;tips[1].position.x=length/2;
    let k=0;
    for(let i=0;i<=count;i++){
      const [c,s]=orbit[i],x=span*(i/count-.5);
      for(let j=0;j<sides;j++){
        const [u,v]=ring[j];
        const nx=v*r,ny=c*u+s*v*h,nz=s*u-c*v*h;
        normal.setXYZ(k,nx,ny,nz);
        pos.setXYZ(k++,x+wire*nx,radius*c+wire*ny,radius*s+wire*nz);
      }
    }
    normal.needsUpdate=pos.needsUpdate=true;
  };
}

export function accessories(renderer,scene,rig,en){
  const {list}=rig;
  const {group,box,cyl,bolt,paint,panel,label,navy,chrome,dark,orange}=labKit(renderer,en);
  const blue=paint(0x026cd0,.36,.2),shell=paint(0xe3edf5,.32,.30);
  const spring=paint(0x6594b7,.84,.216,{envMapIntensity:1.32});
  const black=paint(0x0d1d31,.18,.5);
  const lengths=[];
  for(let i=0;i<3;i++){
    const o=group(scene),hanging=i===2;
    const home=hanging?[-5.36,.485,2.9]:[-5.34,.40,2.54+1.55*i];
    o.name=['Left spring','Right spring','Hanging spring'][i];
    lengths.push(winding(o,spring,hanging?20:16,hanging?.407:.328,hanging?.059:.055));
    list.push({o,home,grip:[0,0,.39]});
  }
  const timer=group(scene);
  timer.name='Wireless photogate timer';
  list.push({o:timer,home:[3.18,0,3.46],grip:[0,.91,.77]});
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
  const arrows=[0x1362de,0xd13a10].map((color,i)=>{
    const o=group(vectorSet);
    const mat=new T.MeshBasicMaterial({color});
    const body=cyl(o,mat,0,0,0,.058,1);
    const head=new T.Mesh(new T.ConeGeometry(.16,.36,28),mat);o.add(head);
    const tag=label(o,0,0,0,.73,.61,i?'F':'v',i?'#c53b17':'#1051c1','#ffffff',.82);
    return {o,body,head,tag};
  });
  const eq=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,-2.1,0),new T.Vector3(0,2.1,0)]),
    new T.LineDashedMaterial({color:0x007558,dashSize:.163,gapSize:.1}));
  eq.computeLineDistances();vectorSet.add(eq);
  function position(id,u,s,f){
    const vertical=id===9;
    if(id===10){list[10].o.position.set(centre,0,4.3);return}
    if(id<7)return;
    const o=list[id].o,dx=f.x*15,sign=id===7?1:-1;
    const len=vertical?15*(.30+.00981*s.massG/s.k+f.x):6.75+sign*dx;
    lengths[id-7](4.5+(len-4.5)*u);
    o.rotation.z=vertical?-PI*u/2:0;
    if(vertical)o.position.set(centre,13.15-len/2,0);
    else o.position.set(centre-sign*(8.38+1.63)/2+dx/2,2.42,0);
  }
  function vectors(s,p,f,visible){
    vectorSet.visible=visible;
    if(!visible)return;
    const v=s.mode==='vertical',y=13.15-15*(.30+p.extension)-.91;
    eq.position.set(centre,v?y:2.42,v?.86:1.62);eq.rotation.z=v?PI/2:0;
    const A=Math.abs(s.pull)/100;
    for(let i=0;i<arrows.length;i++){
      const {o,body,head,tag}=arrows[i];
      const value=i?f.force:f.v,peak=A*(i?s.k:p.omega);
      const scale=v?Math.min(3.2,i?y+15*A-.9:Math.sqrt((y-.9)**2-(15*A)**2)):3.2;
      const length=peak?scale*Math.abs(value)/peak:0;
      o.visible=length>.10;
      if(!o.visible)continue;
      const sign=Math.sign(value);
      const tip=Math.min(length*.4,.41),stem=length-tip;
      o.rotation.z=v?(sign>0?PI:0):-sign*PI/2;
      if(v)o.position.set(centre-2.23-i*1.19,y-15*f.x,.36);
      else o.position.set(centre+15*f.x,5.47+i*1.12,.16);
      body.scale.y=stem;body.position.y=stem/2;
      head.scale.setScalar(tip/.36);head.position.y=length-tip/2;
      tag.position.y=length+.498;tag.rotation.z=-o.rotation.z;
    }
  }
  return {position,vectors,lcd,vectorSet};
}
