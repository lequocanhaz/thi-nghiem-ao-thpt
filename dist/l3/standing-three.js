import * as T from '../vendor/three.module.min.js';
import {addGenerator} from './standing-generator.js?v=126';
import {addStand} from './standing-stand.js?v=126';
import {makeStandingPlot} from './standing-plot.js?v=126';
import {screenW,screenH,axis,angle,coilShift} from './standing-draw.js?v=126';


// Reuse one tube per medium. Each ring follows its own material coordinate.
function vibratingTube(spring){
  const count=spring?46*40:240,sides=spring?12:16,points=[];
  for(let i=0;i<=count;i++){
    const f=i/count,phi=f*46*2*Math.PI;
    const r=spring?23*Math.min(1,140*f,140*(1-f)):0;
    points.push(new T.Vector3(axis+r*Math.sin(phi),682-480*f,r*Math.cos(phi)));
  }
  const path=new T.CatmullRomCurve3(points,false,'catmullrom');
  const geo=new T.TubeGeometry(path,count,spring?1.85:4.9,sides,false);
  const material=spring?new T.MeshStandardMaterial({color:0x98b0c8,roughness:.26,metalness:.82}):
    new T.MeshBasicMaterial({color:0xffd20b,toneMapped:false});
  const tube=new T.Mesh(geo,material),pos=geo.attributes.position;
  const rest=pos.array.slice(),coordinate=spring?1:0;
  pos.setUsage(T.DynamicDrawUsage);
  tube.frustumCulled=false;
  if(!spring){
    const border=geo.clone();
    const bp=border.attributes.position;
    for(let i=0;i<bp.count;i++){
      bp.setX(i,axis+1.43*(bp.getX(i)-axis));
      bp.setZ(i,1.43*bp.getZ(i));
    }
    tube.userData.edge=bp.array.slice();
    const rim=new T.Mesh(border,new T.MeshBasicMaterial({color:0x7d5003,side:T.BackSide,toneMapped:false}));
    rim.frustumCulled=false;tube.add(rim);
  }
  return {tube,update(s,a){
    const gain=spring?coilShift(s):38;
    for(let i=0;i<=count;i++){
      const d=gain*a.u(i/count);
      for(let j=0;j<=sides;j++){
        const k=3*(i*(sides+1)+j)+coordinate;
        pos.array[k]=rest[k]-d;
        if(!spring)tube.children[0].geometry.attributes.position.array[k]=tube.userData.edge[k]-d;
      }
    }
    pos.needsUpdate=true;
    if(!spring)tube.children[0].geometry.attributes.position.needsUpdate=true;
  }};
}

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const vector=(x,y,z)=>new T.Vector3(x,y,z);
function hitPlane(object){
  return new T.Plane().setFromNormalAndCoplanarPoint(
    vector(0,0,1).transformDirection(object.matrixWorld),object.localToWorld(vector(0,0,0)));
}

// Use the same perspective camera, room and OrbitControls as the Ohm bench.
// Positions here are in the assembly's local millimetre-like drawing units.
export function mountBench3D({group,apparatus,stage,register,getState,requestRender}){
  const rig=new T.Group();
  rig.scale.setScalar(.011);rig.position.set(-5.5,-.572,0);group.add(rig);
  const generator=addGenerator(T,rig);
  const media=[false,true].map(spring=>{
    const stand=addStand(T,rig,spring),vibrator=vibratingTube(spring);
    rig.add(vibrator.tube);
    return {stand,...vibrator};
  });
  const plot=makeStandingPlot(T,rig,apparatus.graph);
  const compact=stage.clientWidth<600;
  if(compact){plot.group.position.set(194,52,558);plot.group.scale.setScalar(.91);}
  const map=new T.CanvasTexture(apparatus.guide);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const guide=new T.Mesh(new T.PlaneGeometry(screenW,screenH/Math.cos(angle)),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  guide.position.set(screenW/2,screenH/2,.3);rig.add(guide);
  // Invisible picking regions are independent of the thickness of the string.
  const handle=new T.Mesh(new T.PlaneGeometry(183,500),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  handle.position.set(283,442,0);rig.add(handle);
  const ring=new T.Mesh(new T.TorusGeometry(12,2.9,12,44),
    new T.MeshStandardMaterial({color:0xff7d0a,roughness:.31,metalness:.15}));
  // Pick the centre as well as the rim, ahead of the ruler behind the coil.
  ring.add(new T.Mesh(new T.CircleGeometry(14,32),handle.material));
  rig.add(ring);
  const nodeGeometry=new T.SphereGeometry(8,20,12);
  const blue=new T.MeshBasicMaterial({color:0x0757dd,toneMapped:false});
  const nodes=Array.from({length:7},()=>{
    const node=new T.Mesh(nodeGeometry,blue);
    rig.add(node);return node;
  });
  const ruler=new T.Mesh(new T.BoxGeometry(48,512,6),
    new T.MeshStandardMaterial({color:0xe9f3ff,roughness:.3,metalness:.42}));
  ruler.position.set(344,442,-3.6);rig.add(ruler);
  const brackets=new T.InstancedMesh(new T.BoxGeometry(48,6,6),ruler.material,2);
  [208,681].forEach((h,i)=>brackets.setMatrixAt(i,new T.Matrix4().makeTranslation(365,h,-6)));
  rig.add(brackets);
  // A station change keeps the camera, while switching the active medium.
  function update(s,a,show,pending){
    const spring=s.medium==='spring',selected=Number(spring);
    for(const [i,m] of media.entries()){
      m.stand.visible=i===selected;
      m.tube.visible=i===selected&&s.part;
    }
    if(s.part)media[selected].update(s,a);
    generator(a.frequency,spring?36:s.medium?300:7.2);
    generator.lamp.material.color.setHex(s.running?0x2af4b0:0x455668);
    generator.power.rotation.x=s.running ? .22 : -.22;
    for(const color of ['red','black'])generator.leads[color].visible=s[color]!==false;
    selection.visible=!!pending;
    if(pending)selection.position.copy(socketPosition(pending));
    ring.visible=s.probe&&s.part;
    for(const [i,node] of nodes.entries()){
      node.visible=apparatus.labels.checked&&!spring&&s.part&&i<=s.mode;
      if(node.visible)node.position.set(axis,682-480*i/s.mode,0);
    }
    const f=s.probeX/1000,u=a.u(f);
    ring.position.set(axis-(spring?0:u*38),682-480*f-(spring?coilShift(s)*u:0),spring?25:5);
    plot.group.visible=show;map.needsUpdate=true;
    if(show)plot.refresh();
    requestRender();
  }
  const selection=new T.Mesh(new T.SphereGeometry(22,24,12),
    new T.MeshBasicMaterial({color:0xffb300,transparent:true,opacity:.5,depthWrite:false}));
  selection.visible=false;rig.add(selection);
  const socketPosition=id=>rig.worldToLocal(generator.sockets[id].getWorldPosition(vector(0,0,0)));
  const dragWire=new T.Mesh(new T.CylinderGeometry(3,3,1,12),
    new T.MeshStandardMaterial({roughness:.4}));
  dragWire.visible=false;rig.add(dragWire);
  for(const [id,socket] of Object.entries(generator.sockets)){
    register(socket,{id,
      move(p){
        const a=socketPosition(id),b=toLocal(p),d=b.clone().sub(a);
        dragWire.material.color.copy(socket.material.color);
        dragWire.visible=true;
        dragWire.position.lerpVectors(a,b,.5);
        dragWire.scale.y=d.length();
        dragWire.quaternion.setFromUnitVectors(vector(0,1,0),d.normalize());
      },
      up(p,{moved,targetId}){
        dragWire.visible=false;
        if(moved&&!Object.hasOwn(generator.sockets,targetId))return apparatus.drop();
        apparatus.jack(id,moved?targetId:null);
      },
      cancel(){dragWire.visible=false;apparatus.drop();}
    });
  }
  register(generator.power,{id:'sw-power',focusObject:generator.body,up:()=>apparatus.togglePower()});
  let dial;
  const toLocal=p=>rig.worldToLocal(p.clone());
  const fromDial=p=>{
    const q=toLocal(p);
    return clamp(dial.mode+Math.round((q.x-dial.x+q.y-dial.y)/34),1,6);
  };
  register(generator.knob,{id:'sw-knob',focusObject:generator.body,
    down(p){const q=toLocal(p);dial={x:q.x,y:q.y,mode:getState().mode};},
    move(p){apparatus.preview('mode',fromDial(p));},
    up(p,{moved}){apparatus.change('mode',moved?fromDial(p):dial.mode%6+1);apparatus.cancel();},
    cancel:apparatus.cancel});
  const position=p=>clamp((682-toLocal(p).y)/480,0,1);
  const alongPlot=p=>clamp(((plot.screen.worldToLocal(p.clone()).x+270)/1.125-56)/396,0,1);
  function probe(target,id,fraction){
    // Dragging a point on the moving spring preserves its grab offset.
    let offset=0;
    function value(p){
      const f=clamp(fraction(p)+offset,0,1),n=getState().mode;
      const closest=Math.round(f*2*n)/(2*n);
      return Math.round(1000*(Math.abs(f-closest)<.013?closest:f));
    }
    register(target,{id,plane:()=>hitPlane(target),
      down(p){offset=target===ring?getState().probeX/1000-fraction(p):0;},
      move(p){apparatus.preview('probeX',value(p));},
      up(p,{moved}){
        if(moved||target!==ring)apparatus.change('probeX',value(p));
        apparatus.cancel();
      },
      cancel:apparatus.cancel});
  }
  probe(ring,'sw-probe',position);
  probe(handle,'sw-ruler',position);
  probe(plot.screen,'sw-plot',alongPlot);
  apparatus.attach(update);
  const target=compact?[-3.26,2.92,2.55]:[-.08,3.35,0];
  return {
    view:{target,position:compact?[-3.38,10.65,15]:[-2.5,8.4,15],padding:compact ? .83 : .88,fov:30,daylight:true},
    paint(){},destroy(){apparatus.attach(null);}
  };
}
