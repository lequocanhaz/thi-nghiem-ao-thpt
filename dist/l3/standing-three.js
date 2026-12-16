import {createFlights} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {mountClassroom} from './standing-room.js?v=136';
import {addGenerator} from './standing-generator.js?v=164';
import {addStand} from './standing-stand.js?v=127';
import {makeStandingPlot} from './standing-plot.js?v=129';
import {standingBackdrop} from './standing-backdrop.js?v=132';
import {addBase} from './standing-base.js?v=127';
import {addGuides} from './standing-guides.js?v=130';
import {maxFrequency,standingSample,probeValue} from './standing-model.js?v=129';
import {axis,coilShift,stringShift} from './standing-draw.js?v=130';


// Reuse one tube per medium. Each ring follows its own material coordinate.
function vibratingTube(spring){
  const count=spring?46*112:960, points=[];
  for(let i=0;i<=count;i++){
    const f=i/count,phi=f*46*2*Math.PI;
    const r=spring?23*Math.min(1,130*f,130*(1-f)):0;
    points.push(new T.Vector3(axis+r*Math.sin(phi),682-480*f,r*Math.cos(phi)));
  }
  const path=new T.CatmullRomCurve3(points,false,'catmullrom');
  const geo=new T.TubeGeometry(path,count,spring?2.08:1.65,spring?10:16,false);
  const material=new T.MeshStandardMaterial(spring
    ? {color:0xa2bbd2,roughness:.24,metalness:.78}
    : {transparent:true,color:0xffbd03,roughness:.44,metalness:.12,emissive:0xf29900,emissiveIntensity:.16});
  const tube=new T.Mesh(geo,material), wave=new T.Vector3();
  // The rest mesh stays resident. The profile and its slope deform each point
  // and normal together, so reflections follow bends and the spring's pitch.
  material.customProgramCacheKey=()=>spring?'longitudinal':'transverse';
  material.onBeforeCompile=shader=>{
    shader.uniforms.wave={value:wave};
    shader.vertexShader='uniform vec3 wave;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float phase=wave.x*uv.x;
        float offset=wave.y*sin(phase);
        float slope=wave.y*wave.x*cos(phase)/480.;
        ${spring?'objectNormal.y/=1.+slope;':'objectNormal.y-=slope*normal.x;'}
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        ${spring?'':'transformed.x=266.+(transformed.x-266.)*wave.z;transformed.z*=wave.z;'}
        transformed.${spring?'y':'x'}-=offset;
      `);
    if(!spring)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=smoothstep(0.10,0.62,abs(dot(normal,normalize(vViewPosition))));
      outgoingLight=mix(vec3(.22,.073,.003),vec3(1.,.66,.002)+outgoingLight*.10,edge);
      #include <opaque_fragment>
    `);
  };
  tube.frustumCulled=false;
  if(!spring)tube.renderOrder=2;
  return {tube,update(s,a,exposure){
    if(!spring) material.opacity=1-.52*exposure;
    wave.set(Math.PI*a.halfWaves,(spring?coilShift(s,a):stringShift(s,a))*a.peak*a.cos,
      Math.min(1,22*s.length/(100*a.halfWaves)));
  }};
}

// The eye integrates many phases of a fast string. Use a single translucent
// surface in its plane, with longer dwell near the two turning points.
function stringTrace(){
  const envelope=new T.Vector4();
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    uniforms:{envelope:{value:envelope}},
    vertexShader:`
      varying vec2 point;
      void main(){
        point=vec2(position.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 point;
      uniform vec4 envelope;
      void main(){
        float amp=envelope.y*sin(envelope.x*point.y);
        float radius=abs(amp);
        float aa=max(0.8,0.62*fwidth(point.x));
        float edge=radius-abs(point.x);
        float inside=smoothstep(-aa,aa,edge)*smoothstep(0.0,2.4,radius);
        float dwell=inversesqrt(max(.065,1.-pow(min(1.,abs(point.x)/max(.01,radius)),2.)));
        float delta=point.x+amp*envelope.z;
        float trail=exp(-delta*delta/(5.+.09*amp*amp));
        float opacity=(.09+.105*dwell+.24*trail)*inside*envelope.w;
        gl_FragColor=vec4(.95,.59,.015,opacity);
      }`
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(new T.PlaneGeometry(48,480),material);
  mesh.name='String exposure';
  mesh.position.set(axis,442,-.5);mesh.visible=false;
  mesh.renderOrder=1;
  return {mesh,envelope};
}

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const vector=(x,y,z)=>new T.Vector3(x,y,z);
function hitPlane(object){
  return new T.Plane().setFromNormalAndCoplanarPoint(
    vector(0,0,1).transformDirection(object.matrixWorld),object.localToWorld(vector(0,0,0)));
}

// Use the same perspective camera, room and OrbitControls as the Ohm bench.
// Positions here are in the assembly's local millimetre-like drawing units.
export function mountBench3D({group,apparatus,stage,register,getState,requestRender,folded}){
  const rig=new T.Group();
  rig.scale.setScalar(.011);rig.position.set(-5.5,-.572,0);group.add(rig);
  // The active length uses a fixed 4.8 drawing units per centimetre. Keep
  // the origin at the vibrator, including when zooming out for a long column.
  const column=new T.Group();
  rig.add(column);
  const desk=new T.Group();
  desk.position.copy(rig.position);desk.scale.copy(rig.scale);group.add(desk);
  const reference=new T.Mesh(new T.BoxGeometry(610,692,280));
  reference.visible=false;reference.position.set(185,398,12);desk.add(reference);
  const generator=addGenerator(T,rig);
  const media=[false,true].map(spring=>{
    const stand=addStand(T,rig,spring),vibrator=vibratingTube(spring);
    column.add(vibrator.tube);
    return {stand,...vibrator};
  });
  const trace=stringTrace();
  column.add(trace.mesh);
  const plot=makeStandingPlot(T,desk,apparatus.graph,apparatus.en);
  const compact=folded??(stage.clientWidth<600);
  if(compact){plot.group.position.set(194,52,558);plot.group.scale.setScalar(.91);}
  const support=addBase(T,desk,rig,plot.group,compact);
  const guides=addGuides(T,column,apparatus.en);
  // Invisible picking regions are independent of the thickness of the string.
  const handle=new T.Mesh(new T.PlaneGeometry(183,500),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  handle.position.set(283,442,0);column.add(handle);
  const ring=new T.Mesh(new T.TorusGeometry(12,2.9,12,44),
    new T.MeshStandardMaterial({color:0xff7d0a,roughness:.31,metalness:.15}));
  // Pick the centre as well as the rim, ahead of the ruler behind the coil.
  ring.add(new T.Mesh(new T.CircleGeometry(14,32),handle.material));
  column.add(ring);
  const ruler=new T.Mesh(new T.BoxGeometry(48,512,6),
    new T.MeshStandardMaterial({color:0xe9f3ff,roughness:.3,metalness:.42}));
  ruler.position.set(344,442,-3.6);column.add(ruler);
  const brackets=new T.InstancedMesh(new T.BoxGeometry(48,6,6),ruler.material,2);
  [208,681].forEach((h,i)=>brackets.setMatrixAt(i,new T.Matrix4().makeTranslation(365,h,-6)));
  column.add(brackets);
  // Away from resonance the driving end is free to move on its coupler.
  const coupler=new T.Mesh(new T.BoxGeometry(1,1,7),new T.MeshStandardMaterial({
    color:0x6c82a1,metalness:.62,roughness:.32}));
  coupler.position.set(axis,202,0);
  column.add(coupler);
  const backdrop=standingBackdrop(T,column,plot.screen,apparatus);
  const flights=createFlights();
  let initialized=false;
  let lastLength,version=0,lastFrequency,lastShow,lastSelection;
  function resizeColumn(length){
    if(lastLength===length)return;
    lastLength=length;version++;
    const ratio=length/100,delta=480*(ratio-1);
    const zoom=Math.min(1,690/(690+delta));
    rig.scale.setScalar(.011*zoom);
    rig.position.set(-5.5+.011*(1-zoom)*(compact?218:145),-.572*zoom,0);
    column.position.y=202*(1-ratio);
    column.scale.y=ratio;
    ring.scale.set(1/zoom,1/(ratio*zoom),1/zoom);
    for(const m of media)m.stand.resize(delta);
  }
  // A station change keeps the camera, while switching the active medium.
  function update(s,a,show,pending,wide,components,exposure=0){
    const spring=s.medium==='spring',selected=Number(spring);
    resizeColumn(s.length);
    if(lastFrequency!==a.frequency||lastShow!==show||lastSelection!==pending){
      lastFrequency=a.frequency;lastShow=show;lastSelection=pending;version++;
    }
    for(const [i,m] of media.entries()){
      m.stand.supports.visible=i===selected;
      m.tube.visible=i===selected&&s.part;
    }
    trace.mesh.visible=!spring&&s.part&&s.running&&exposure>0;
    if(trace.mesh.visible)trace.envelope.set(Math.PI*a.halfWaves,stringShift(s,a)*a.peak,a.cos,exposure);
    if(s.part)media[selected].update(s,a,exposure);
    generator(a.frequency,s.medium?maxFrequency:7.2,s.running);
    const factor=spring?coilShift(s,a):stringShift(s,a);
    coupler.visible=s.running&&s.part&&!Number.isInteger(a.halfWaves);
    if(coupler.visible){
      const d=factor*a.u(1);
      coupler.position.set(axis-(spring?0:d/2),202-(spring?d/2:0),0);
      coupler.scale.set(spring?7:Math.abs(d)+5,spring?Math.abs(d)+3:4,1);
    }
    generator.lamp.material.color.setHex(s.running?0x2af4b0:0x455668);
    generator.power.rotation.x=s.running ? .22 : -.22;
    for(const color of ['red','black']){
      const lead=generator.leads[color],connected=s[color]!==false;
      if(connected!==lead.visible){
        flights.cancel(lead);
        lead.visible=connected;
        if(connected&&initialized)flights.move(lead,{lift:0,duration:430,onUpdate:lead.reveal});
        else lead.reveal(1);
      }
    }
    initialized=true;
    selection.visible=!!pending;
    if(pending)selection.position.copy(socketPosition(pending));
    ring.visible=s.probe&&s.part;
    const f=a.fraction,u=a.u(f);
    ring.position.set(axis-(spring?0:u*factor),682-480*f-(spring?factor*u:0),spring?25:5);
    guides(s,a,apparatus.labels.checked,ring);
    plot.group.visible=show;
    if(show)plot.refresh(s,a,wide,components);
    requestRender();
  }
  const selection=new T.Mesh(new T.SphereGeometry(22,24,12),
    new T.MeshBasicMaterial({color:0xffb300,transparent:true,opacity:.5,depthWrite:false}));
  selection.position.y=180;selection.visible=false;rig.add(selection);
  const socketPosition=id=>rig.worldToLocal(generator.sockets[id].getWorldPosition(vector(0,0,0)));
  const dragWire=new T.Mesh(new T.CylinderGeometry(3,3,1,12),
    new T.MeshStandardMaterial({roughness:.4}));
  dragWire.position.y=180;dragWire.visible=false;rig.add(dragWire);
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
    const travel=q.x-dial.x+q.y-dial.y;
    return dial.key==='frequency'?clamp(dial.value+Math.round(travel*4),1,maxFrequency):
      clamp(dial.value+Math.round(travel/34),1,6);
  };
  register(generator.knob,{id:'sw-knob',focusObject:generator.body,
    down(p){
      const q=toLocal(p), s=getState();
      dial={x:q.x,y:q.y,key:s.medium?'frequency':'mode',
        value:s.medium?Math.round(standingSample(s).frequency):s.mode};
    },
    move(p){apparatus.preview(dial.key,fromDial(p));},
    up(p,{moved}){
      const click=dial.key==='frequency'?Math.min(dial.value+1,maxFrequency):dial.value%6+1;
      apparatus.change(dial.key,moved?fromDial(p):click);
      apparatus.cancel();
    },
    cancel:apparatus.cancel});
  const position=p=>clamp((682-column.worldToLocal(p.clone()).y)/480,0,1);
  const alongPlot=p=>clamp(((plot.screen.worldToLocal(p.clone()).x+270)/1.125-56)/396,0,1);
  function probe(target,id,fraction){
    // Dragging a point on the moving spring preserves its grab offset.
    let offset=0,scale=1;
    const value=p=>probeValue(getState(),fraction(p)*scale+offset);
    register(target,{id,staticShadow:true,plane:()=>hitPlane(target),
      down(p){
        const a=standingSample(getState());
        scale=target===plot.screen?a.plotSpan:1;
        offset=target===plot.screen?a.plotStart:target===ring?a.fraction-fraction(p):0;
      },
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
  const target=compact?[-3.26,2.92,2.55]:[.05,3.40,.45];
  let room;
  return {
    support,
    view:{target,position:compact?[-3.38,9.10,15]:[.05,7.65,16],padding:compact ? .84 : 1.055,fov:compact?54:34,daylight:true},
    mountRoom(scene,scenery){
      room=mountClassroom(T,scene,scenery,compact,apparatus.en);
    },
    paint(){version++;},
    frame(){
      if(flights.tick()){
        version++;
        if(flights.active)requestRender();
      }
    },
    renderScene(renderer,scene,camera,fitted,drag){
      room?.beforeRender(camera);
      backdrop.draw(renderer,scene,camera,fitted,drag,version);
    },
    invalidateFrame:backdrop.invalidate,
    destroy(){flights.clear();apparatus.attach(null);room?.dispose();backdrop.dispose();}
  };
}
