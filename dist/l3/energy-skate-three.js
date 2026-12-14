import {landing,locate} from './energy-sample.js?v=124';
import {createSkater} from './energy-rider.js?v=124';
import {skateHall} from './energy-skate-hall.js?v=124';

const pi=Math.PI;
// Sealed maple strips laid across the deck with a white boundary and blue edge tape.
function maple(T){
  const c=document.createElement('canvas');
  c.width=3072;c.height=512;
  const g=c.getContext('2d');
  let seed=577;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let x=0;x<c.width;x+=48){
    g.fillStyle=['#edb673','#f4c484','#f5c98d','#f2be75','#f6cf99'][Math.floor(rand()*5)];
    g.fillRect(x,0,48,512);
    g.fillStyle='#ad6d3d';g.fillRect(x,0,1,512);
    g.fillStyle='#fff1cb';g.fillRect(x+1,0,1,512);
    for(let i=0;i<50;i++){
      const a=x+rand()*46,y=rand()*600-150;
      g.strokeStyle=i%2?'#85552d21':'#ffffdf48';g.lineWidth=.35+rand();
      g.beginPath();g.moveTo(a,y);g.bezierCurveTo(a+5,y+95,a-6,y+110,a+rand()*3,y+220);g.stroke();
    }
  }
  for(let edge of [0,1]){
    const y=edge?512:0,sign=edge?-1:1;
    for(const [inset,size,color] of [[0,55,'#fffaf0'],[0,45,'#1b55cc'],[54,9,'#ff8125']]){
      g.fillStyle=color;g.fillRect(0,y+sign*inset,3072,size*sign);
    }
    for(let i=0;i<64;i++){
      g.fillStyle='#b0c9f9';g.beginPath();g.arc(i*48+24,y+sign*24,3.2,0,pi*2);g.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.45});
}

export function mountEnergy3D({THREE:T,group,stage,apparatus,getState,register,project,requestRender,t}){
  group.parent.add(skateHall(T));
  const vector=(...args)=>new T.Vector3(...args);
  const finish=(color,roughness=.4,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ivory=finish(0xf9f7ec),marine=finish(0x1644bc),blue=finish(0x1768e3),ice=finish(0x86c7f4);
  const metal=finish(0xc0d9ee,.27,.72),orange=finish(0xff7614),teal=finish(0x00aab0);
  function mesh(geometry,material,x=0,y=0,z=0){
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);
    part.castShadow=part.receiveShadow=true;
    group.add(part);
    return part;
  }
  function box(w,h,d,x,y,z,material){return mesh(new T.BoxGeometry(w,h,d),material,x,y,z);}
  function tube(a,b,r,material) {
    const delta=b.clone().sub(a);
    const part=mesh(new T.CylinderGeometry(r,r,delta.length(),20),material);
    part.position.lerpVectors(a,b,.5);
    part.quaternion.setFromUnitVectors(vector(0,1,0),delta.normalize());
    return part;
  }
  // All deck surfaces use the same ellipse, including the visible end grain
  // and the sheet underneath. A separate highlight follows the contact point.
  function ribbon(d1,z1,d2,z2,material){
    const points=[],uv=[],indices=[];
    for(let i=0;i<=256;i++){
      const p=i/256,[x,y,angle]=landing(p);
      for(const [d,z] of [[d1,z1],[d2,z2]]){
        points.push(x+Math.sin(angle)*d,y-Math.cos(angle)*d,z);
        uv.push(p,z===z1?0:1);
      }
      const k=i*2;
      if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    material.side=T.DoubleSide;
    return mesh(geo,material);
  }
  box(22.6,.38,4.35,0,-.71,0,marine);
  box(22.44,.13,4.2,0,-.46,0,ivory);
  for(const s of [-1,1]){
    box(1.28,5.34,3.52,s*10.6,2.28,0,ivory);
    box(1.36,.22,3.67,s*10.6,4.99,0,blue);
    box(1.36,.15,3.68,s*10.6,4.78,0,orange);
    box(.94,4.56,.09,s*10.64,2.22,1.77,marine);
    for(let j=0;j<5;j++)box(.57,.058,.03,s*10.64,.02+.16*j,1.83,ice);
    for(const z of [-1.45,1.45]){
      tube(vector(s*11,5.1,z),vector(s*11,5.76,z),.054,metal);
      tube(vector(s*7.76,-.36,z),vector(s*10,3.68,z),.13,blue);
      tube(vector(s*9.82,-.36,z),vector(s*8.35,1.72,z),.085,metal);
      tube(vector(s*5.5,-.36,z),vector(s*7.75,1.35,z),.09,teal);
    }
    tube(vector(s*11,5.76,-1.47),vector(s*11,5.76,1.47),.069,metal);
    tube(vector(s*10,5,-1.68),vector(s*10,5,1.68),.074,metal);
    for(const n of [5.5,7.75,9.7]){
      const top=5*(1-Math.sqrt(1-n*n/100))-.28;
      box(.25,top+.41,2.96,s*n,(top-.41)/2,0,ivory);
      box(.5,.18,3.09,s*n,-.3,0,blue);
    }
  }
  const deck=ribbon(0,-1.6,0,1.6,maple(T));
  ribbon(.37,1.6,.37,-1.6,marine);
  for(const z of [-1.6,1.6]){
    ribbon(0,z,.075,z,ivory);
    ribbon(.075,z,.28,z,blue);
    ribbon(.28,z,.37,z,marine);
  }
  const indicator=box(.075,.038,3.46,0,0,0,orange);
  const pin=mesh(new T.SphereGeometry(.11,22,14),orange);
  const rider=createSkater(T);
  group.add(rider.group);

  // The numbered targets are actual buttons. Project their anchor bolts so
  // they remain sharp and operable by keyboard at every device pixel ratio.
  const buttons=apparatus.markers;
  buttons.forEach((button,i)=>{
    const [x,y,a]=landing(i/4);
    const anchor=mesh(new T.CylinderGeometry(.29,.29,.12,32),marine,
      x+.37*Math.sin(a),y-.37*Math.cos(a),1.72);
    anchor.rotation.x=pi/2;
    register(anchor,{id:'energy:'+(i+1),up:()=>apparatus.commit(i/4)});
    stage.append(button);
  });
  const hitPlane=new T.Plane(vector(0,0,1),0);
  const drag={
    plane:hitPlane,
    move(point){apparatus.inspect(locate(point));requestRender();},
    cancel(){apparatus.cancel();},
    up(point,{moved,targetId}){
      if(!moved && this.id==='energy:rider'){apparatus.toggle();return;}
      const snap=/^energy:([1-5])$/.exec(targetId);
      apparatus.commit(snap?(Number(snap[1])-1)/4:locate(point));
    }
  };
  register(rider.group,{...drag,id:'energy:rider'});
  register(deck,{...drag,id:'energy:deck'});
  let lastProgress, projectionKey='';
  function place(){
    const p=apparatus.skateSample().progress;
    const scale=stage.clientWidth<460?1.5:stage.clientWidth<680?1.34:1.17;
    if(p===lastProgress && scale===rider.group.scale.x)return;
    rider.group.scale.setScalar(scale);
    lastProgress=p;
    const [x,y,angle]=landing(p);
    rider.group.position.set(x,y,0);
    rider.group.rotation.z=angle;
    rider.pose(p);
    indicator.position.set(x,y+.014,0);
    indicator.rotation.z=angle;
    pin.position.set(x,y,1.685);
    group.updateMatrixWorld(true);
  }
  function arrange(){
    const first=project('energy:1'),rect=stage.getBoundingClientRect();
    const key=[first.x-rect.left,first.y-rect.top,rect.width,rect.height].join('/');
    if(key===projectionKey)return;
    projectionKey=key;
    const positions=[];
    buttons.forEach((mark,i)=>{
      const pos=project('energy:'+(i+1));
      const offset=rect.width<500 ? (i===0||i===4?-31:i===2?13:10) : 0;
      const x=pos.x-rect.left,y=pos.y-rect.top+offset;
      mark.hidden=x<0||x>rect.width||y<0||y>rect.height||positions.some(([a,b])=>Math.hypot(a-x,b-y)<31);
      mark.style.left=Math.min(rect.width-20,Math.max(18,x))+'px';
      mark.style.top=Math.min(rect.height-20,Math.max(18,y))+'px';
      if(!mark.hidden)positions.push([x,y]);
    });
  }
  return {
    view:{position:[0,13.5,39],target:[0,2.42,0],padding:1.045,daylight:true,fov:25,
      plotDirection:[0,.37,1],plotTarget:[0,1.96,1.8],plotWidth:16.9},
    paint:place,
    frame(){place();arrange();return getState().phase==='running';},
    destroy(){apparatus.flatMarkers();}
  };
}
