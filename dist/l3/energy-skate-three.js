import {landing,locate} from './energy-sample.js?v=134';
import {createSkater} from './energy-rider.js?v=134';
import {mountClassroom} from './standing-room.js?v=133';
import {makeChartDisplay} from './laboratory-display.js?v=133';
import {motionLayer} from './laboratory-frame.js?v=133';
import {bindSkateGraph} from './energy-skate-plot.js?v=133';

const pi=Math.PI;
// Clear-coated maple veneer with recessed screw heads and metal edge strips.
function maple(T){
  const c=document.createElement('canvas');
  c.width=3072;c.height=512;
  const g=c.getContext('2d');
  let seed=577;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Staggered maple veneer sheets, countersunk fixings and a thin steel
  // edge guard. Grain varies across each sheet, not across the UV seam.
  const W=c.width,H=c.height;
  for(let x=0;x<W;x+=384){
    g.fillStyle=['#c79465','#d3a06f','#d6a779','#ce9e70'][Math.floor(rand()*4)];
    g.fillRect(x,0,384,H);
    for(let j=0;j<630;j++){
      const a=x+rand()*384,y=rand()*H,f=rand()*7-3.5;
      g.lineWidth=.35+rand()*1.17;
      g.strokeStyle=j%2?'#7d45251d':'#fff3ce28';
      g.beginPath();g.moveTo(a,y);
      g.bezierCurveTo(a+f,y-107,a-f,y-181,a+rand()*2,y-284);g.stroke();
    }
    g.fillStyle='#633f2d99';g.fillRect(x,0,2,H);
    g.fillStyle='#fff4cb80';g.fillRect(x+2,0,2,H);
    for(const dx of [10,374])for(let j=26;j<H;j+=57){
      g.fillStyle='#8f7259';g.beginPath();g.arc(x+dx,j,2.4,0,2*pi);g.fill();
      g.fillStyle='#cfcdc5';g.beginPath();g.arc(x+dx-.4,j-.4,1.75,0,2*pi);g.fill();
    }
  }
  const oil=g.createLinearGradient(0,0,0,H);
  for(const [f,color] of [[0,'#713a1f36'],[.22,'#ffe4b520'],[.6,'#fff8d918'],[1,'#462e211f']])oil.addColorStop(f,color);
  g.fillStyle=oil;g.fillRect(0,0,W,H);
  for(const sign of [1,-1]){
    const y=sign>0?0:H;
    for(const [offset,size,color] of [[0,16,'#59616b'],[3,10,'#cbd0cf'],[17,14,'#243c54'],[32,3,'#ede0c5']]){
      g.fillStyle=color;g.fillRect(0,y+offset*sign,W,size*sign);
    }
    for(let x=12;x<W;x+=48){
      g.fillStyle='#55626c';g.beginPath();g.arc(x,y+sign*8,2.3,0,pi*2);g.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=T.MirroredRepeatWrapping;
  const wood=new T.MeshStandardMaterial({map,roughness:.48,roughnessMap:map,bumpMap:map,bumpScale:.006});
  return wood;
}

// Keep the costly maple finish in the cached room. A short translucent
// strip follows the deck, with depth testing against the wheels.
function contactShade(T,deck,contact){
  const material=new T.ShaderMaterial({
    uniforms:{contact:{value:contact}},side:T.DoubleSide,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform vec2 contact;
      void main(){
        vec2 uv=(coord-vec2(contact.x,.5))*vec2(contact.y,3.2);
        vec2 wheel=(abs(uv)-vec2(.715,.301))*vec2(8.,11.);
        vec2 body=uv*vec2(1.09,1.51);
        vec2 board=uv*vec2(.92,3.);
        float dark=.23*exp(-dot(body,body))+.3*exp(-dot(board,board))+.52*exp(-dot(wheel,wheel));
        gl_FragColor=vec4(.06,.035,.02,min(.8,dark));
      }`
  });
  material.forceSinglePass=true;
  return new T.Mesh(deck.geometry.clone(),material);
}

export function mountEnergy3D({THREE:T,group,stage,folded=stage.clientWidth<660,apparatus,getState,register,project,requestRender,t}){
  const vector=(...args)=>new T.Vector3(...args);
  const finish=(color,roughness=.4,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ivory=finish(0xe2e5e4,.49),marine=finish(0x233d54,.41,.38),blue=finish(0x35638a,.33,.32);
  const metal=finish(0xc6c9ce,.26,.84),steel=finish(0x7d8d9a,.34,.68),orange=finish(0xed6b28);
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
  // Continue the same curvature just beyond each mark. At rest the
  // contact reference is at the crest while the far axle is still higher.
  const sections=256,lip=20;
  function ribbon(d1,z1,d2,z2,material){
    const points=[],uv=[],indices=[];
    for(let i=0;i<=sections+2*lip;i++){
      const p=(i-lip)/sections,[x,y,angle]=landing(p);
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
  const support=box(22.6,.38,4.35,0,-.71,0,marine);
  support.name='Skate ramp base';
  box(22.44,.13,4.2,0,-.46,0,ivory);
  // Laminated side cut and steel backing follow the actual ellipse.
  // Bolt heads and sockets are instanced for inexpensive orbital views.
  const ply=finish(0xb89063,.62,.04),edge=finish(0x795436,.69,.06);
  const bolts=[],joints=[];
  for(const s of [-1,1]){
    box(1.13,5.34,3.52,s*10.69,2.28,0,ivory);
    box(1.19,.17,3.67,s*10.69,5.015,0,marine);
    box(1.17,.11,3.66,s*10.69,4.86,0,metal);
    for(const face of [-1,1]){
      const z=face*1.79;
      box(.98,4.8,.08,s*10.64,2.22,z,blue);
      box(.74,4.42,.026,s*10.64,2.24,z+face*.044,marine);
      for(const j of [0,1,2,3,4,5,6]){
        box(.54,.035,.04,s*10.64,.37+.107*j,z+face*.052,steel);
      }
      for(const v of [-1,1])for(const y of [-.054,2.04,4.5])
        bolts.push([s*10.64+v*.343,y,z+face*.073,face]);
    }
    for(const z of [-1.45,1.45]){
      tube(vector(s*11,5.1,z),vector(s*11,5.76,z),.044,metal);
      box(.26,.045,.28,s*11,5.11,z,steel);
      tube(vector(s*11,5.15,z),vector(s*11,5.28,z),.078,steel);
      for(const [a,h,b,k] of [[7.77,-.31,9.84,3.24],[9.78,-.31,8.35,1.79],[5.5,-.31,7.75,1.47]]){
        tube(vector(s*a,h,z),vector(s*b,k,z),.083,steel);
        joints.push([s*a,h,z],[s*b,k,z]);
      }
    }
    tube(vector(s*11,5.76,-1.49),vector(s*11,5.76,1.49),.051,metal);
    const [endX,endY]=landing(-lip/sections);
    tube(vector(s*endX,endY,-1.64),vector(s*endX,endY,1.64),.05,metal);
    for(const n of [4.1,6.32,7.75,9.7]){
      const high=5*(1-Math.sqrt(1-n*n/100))-.29;
      box(.22,high+.41,2.96,s*n,(high-.41)/2,0,steel);
      box(.51,.105,3.09,s*n,-.345,0,marine);
      box(.4,.081,3.09,s*n,-.259,0,metal);
    }
  }
  const contact=new T.Vector2();
  const deck=ribbon(0,-1.6,0,1.6,maple(T));
  ribbon(.37,1.6,.37,-1.6,marine);
  for(const face of [-1,1]){
    const z=face*1.6;
    ribbon(0,z,.056,z,metal);
    ribbon(.056,z,.206,z,ply);
    for(const d of [.09,.135,.18])ribbon(d,z+face*.003,d+.011,z+face*.003,edge);
    ribbon(.206,z,.345,z,blue);
    ribbon(.345,z,.37,z,steel);
    for(let i=0;i<33;i++){
      const [x,y,a]=landing(i/32);
      bolts.push([x+.274*Math.sin(a),y-.274*Math.cos(a),z+face*.006,face]);
    }
  }
  for(const [points,geometry,finish,offset] of [
    [joints,new T.CylinderGeometry(.138,.138,.21,28),metal,0],
    [bolts,new T.CylinderGeometry(.044,.044,.018,18),metal,.006],
    [bolts,new T.CylinderGeometry(.021,.021,.007,6),marine,.017]
  ]){
    const parts=new T.InstancedMesh(geometry,finish,points.length);
    points.forEach(([x,y,z,face=1],i)=>{
      parts.setMatrixAt(i,new T.Matrix4().makeRotationX(pi/2).setPosition(x,y,z+face*offset));
    });
    group.add(parts);
  }
  const indicator=box(.075,.038,3.46,0,0,0,orange);
  const pin=mesh(new T.SphereGeometry(.11,22,14),orange);
  const rider=createSkater(T);
  const shade=contactShade(T,deck,contact);
  const moving=new T.Group();
  moving.add(rider.group,shade,pin,indicator);
  deck.castShadow=false;
  moving.traverse(part=>{part.castShadow=false;});
  group.add(moving);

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
    plane:hitPlane,staticShadow:true,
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
  let lastProgress,lastLeg,viewportWidth=stage.clientWidth;
  const lastProjection=new T.Matrix4(),cameraProjection=new T.Matrix4();
  function place(){
    const {progress:p,leg}=apparatus.skateSample();
    const scale=viewportWidth<460?1.46:viewportWidth<680?1.31:1.13;
    if(p===lastProgress && leg===lastLeg && scale===rider.group.scale.x)return;
    rider.group.scale.setScalar(scale);
    lastProgress=p;
    lastLeg=leg;
    contact.set(p,5*pi*Math.hypot(Math.cos(pi*p),2*Math.sin(pi*p))/scale);
    const [x,y,angle]=landing(p);
    rider.group.position.set(x,y,0);
    rider.group.rotation.z=angle;
    rider.pose(p,leg);
    const start=Math.max(0,lip+Math.floor(sections*(p-2.4/contact.y)));
    const end=Math.min(sections+2*lip,lip+Math.ceil(sections*(p+2.4/contact.y)));
    shade.geometry.setDrawRange(start*6,(end-start)*6);
    indicator.position.set(x,y+.014,0);
    indicator.rotation.z=angle;
    pin.position.set(x,y,1.685);
  }
  function arrange(camera){
    camera.updateMatrixWorld();
    cameraProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(cameraProjection.equals(lastProjection))return;
    lastProjection.copy(cameraProjection);
    const rect=stage.getBoundingClientRect();
    const positions=[];
    buttons.forEach((mark,i)=>{
      const pos=project('energy:'+(i+1));
      const offset=rect.width<500 ? (i===0||i===4?-31:i===2?1:9) : 0;
      const x=pos.x-rect.left,y=pos.y-rect.top+offset;
      mark.hidden=x<0||x>rect.width||y<0||y>rect.height||positions.some(([a,b])=>Math.hypot(a-x,b-y)<31);
      mark.style.left=Math.min(rect.width-20,Math.max(18,x))+'px';
      mark.style.top=Math.min(rect.height-20,Math.max(18,y))+'px';
      if(!mark.hidden)positions.push([x,y]);
    });
  }
  let room,foreground,drawGraph;
  const backdrop=motionLayer(T);
  return {
    support,staticShadow:true,
    view:{position:[0,8.2,23],target:[0,2.7,0],padding:1.05,daylight:true,fov:folded?42:45,
      plotDirection:[0,folded?.42:.38,1],plotTarget:[0,1.81,2.35],plotWidth:folded?12.9:8.5},
    mountRoom(scene,scenery){
      room=mountClassroom(T,scene,scenery,false,t(['vi','en'])==='en',{
        scale:1.15,table:{x:0,z:folded?4.5:2.87,width:25,depth:folded?15.5:11.9,pad:false}
      });
    },
    placeDisplay(T,scene,graph,topY){
      return makeChartDisplay(T,scene,graph,{x:0,y:topY,z:folded?9.48:7.19,tilt:folded?1.26:1.21});
    },
    bindPlot(graph,livePlot){
      drawGraph=bindSkateGraph(T,graph,livePlot,t);
      foreground=[moving,graph];
    },
    beforeRender(camera){room?.beforeRender(camera);arrange(camera);},
    renderScene(renderer,scene,camera,fitted){
      drawGraph?.(apparatus.skateSample());
      backdrop.draw(renderer,scene,camera,fitted?foreground:null);
    },
    invalidateFrame(){
      viewportWidth=stage.clientWidth;
      lastProjection.identity();
      backdrop.invalidate();
    },
    paint:place,
    frame(){place();return getState().phase==='running';},
    destroy(){apparatus.flatMarkers();room?.dispose();backdrop?.dispose();}
  };
}
