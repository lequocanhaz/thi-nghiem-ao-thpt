import {createFlights} from './assembly-flight.js?v=164';
import {sourcePair} from './wave-field-practice.js?v=137';
import {makeRippleKit} from './ripple-kit.js?v=137';
import {mountClassroom} from './standing-room.js?v=136';

// The two circular waves travel outwards. The positions, phase sign and units
// agree with waveFieldObservation; only the height is magnified (6x).
function rippleSurface(T){
  const uniforms={
    a:{value:new T.Vector2()},b:{value:new T.Vector2()},drive:{value:0},
    phaseB:{value:0},on:{value:0},guides:{value:0},probe:{value:new T.Vector2()}
  };
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform vec2 a,b;
      uniform float drive,phaseB,on;
      varying vec2 xy;
      varying vec3 surface;
      varying vec2 grad;
      varying float curvature;
      varying float phaseDiff;
      void main(){
        xy=position.xz;
        vec2 ra=xy-a,rb=xy-b;
        float da=length(ra),db=length(rb);
        float k=10.471975512;
        float alpha=drive-k*da;
        float beta=drive-k*db+phaseB;
        float h=on*.03*(cos(alpha)+cos(beta));
        grad=on*.03*k*(ra/max(.008,da)*sin(alpha)+rb/max(.008,db)*sin(beta));
        curvature=h/.06;
        phaseDiff=phaseB-k*(db-da);
        surface=vec3(xy.x,h,xy.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(surface,1.);
      }`,
    fragmentShader:`
      uniform float on,guides;
      uniform vec2 a,b,probe;
      varying vec2 xy,grad;
      varying vec3 surface;
      varying float curvature,phaseDiff;
      float stripes(vec2 p){
        vec2 d=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));
        return 1.-smoothstep(.32,1.3,min(d.x,d.y));
      }
      float ridge(float f){
        return 1.-smoothstep(.006,.018+fwidth(f),abs(fract(f+.5)-.5));
      }
      void main(){
        vec3 V=normalize(cameraPosition-surface);
        vec3 N=normalize(vec3(-grad.x,1.,-grad.y));
        vec3 R=reflect(-V,N);
        vec2 bottom=xy-.13*grad;
        vec2 edge=vec2(3.,1.88)-abs(xy-vec2(0.,1.60));
        float rim=min(edge.x,edge.y);
        float sun=dot(N,normalize(vec3(-.7,1.5,-.5)));
        float focus=pow(max(0.,.55+.45*curvature),3.);
        vec3 water=mix(vec3(.005,.075,.15),vec3(.49,.85,.93),
          clamp(.30+.40*curvature+.31*sun-.11*xy.y/3.5,.025,1.));
        water*=1.-.095*stripes(bottom*2.);
        // A refracted caustic gathers on the rising side of a crest.
        float caustic=1.-smoothstep(.0,.16,abs(curvature-.48+.13*grad.y));
        water+=vec3(.53,.56,.59)*(focus+.60*caustic)*on;
        water*=1.-.48*smoothstep(.3,.95,-curvature);
        water*=.68+.32*smoothstep(0.,.22,rim);
        water*=1.-.30*exp(-8.*min(distance(xy,a),distance(xy,b)));
        water*=1.-.26*exp(-14.*distance(probe,xy));
        // Reflected daylight strips and glancing highlights on the wave slopes.
        float spec=pow(max(0.,dot(R,normalize(vec3(-.48,.84,-.43)))),16.);
        float slot=1.-smoothstep(.009,.08,abs(R.z+.68+.13*R.x));
        float windowLight=smoothstep(.25,.86,-R.x)*(.2+.8*smoothstep(.12,.21,abs(fract(R.z*3.)-.5)));
        water+=vec3(.88,.97,1.)*(.74*spec+.5*slot+.37*windowLight);
        water+=vec3(.07,.12,.15)*pow(1.-max(0.,dot(V,N)),2.);
        if(guides>.5&&on>.5){
          float n=phaseDiff/6.283185307;
          water=mix(water,vec3(1.,.48,.018),.91*ridge(n));
          float dash=smoothstep(.22,.35,fract((distance(xy,a)+distance(xy,b)+xy.y*.17)*4.));
          water=mix(water,vec3(.14,.015,.44),.96*ridge(n-.5)*(.25+.75*dash));
        }
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const plane=new T.PlaneGeometry(6,3.76,216,136);
  plane.rotateX(-Math.PI/2);plane.translate(0,0,1.6);
  const mesh=new T.Mesh(plane,material);
  mesh.name='Wave surface';
  return {mesh,uniforms};
}

const limit=(n,min,max)=>Math.min(max,Math.max(min,Math.round(100*n)));
export function mountInterferenceTank3D({THREE:T,group,t,getState,dispatch,register,apparatus,requestRender,labTime}){
  const english=t([false,true]);
  const kit=makeRippleKit(T,group,english);
  const {mesh,uniforms:u}=rippleSurface(T);
  group.add(mesh);
  const plane=new T.Plane(new T.Vector3(0,1,0),0);
  const flights=createFlights();
  let room,pair,state,preview;
  function at(p){return {x:limit(p.x,-250,250),z:limit(p.z,35,285)}}
  function place(point){
    flights.cancel(kit.probe);
    preview=at(point);
    kit.setProbe(preview.x/100,preview.z/100);
    apparatus.previewProbe(preview);
    requestRender();
  }
  function paint(s){
    const fitting=[];
    if(state)for(const id of ['driver','part','probe']){
      const item=kit[id];
      if(!s[id]||id==='probe'&&(s.x!==state.x||s.z!==state.z))flights.cancel(item);
      if(s[id]&&!state[id]&&!preview)fitting.push([item,item.position.clone()]);
    }
    preview=null;
    state=s;pair=sourcePair(s);
    u.a.value.set(pair.ax,pair.az);
    u.b.value.set(pair.bx,pair.bz);
    u.phaseB.value=s.phase*Math.PI/180;
    u.on.value=Number(s.running);
    kit.paint(s,pair);
    for(const [item,from] of fitting)flights.move(item,{from,lift:.225,duration:420});
  }
  function cancel(){paint(getState());apparatus.previewProbe(null);requestRender()}
  function finish(point){
    const next=at(point);
    if(!state.probe)dispatch({type:'fit',part:'probe'});
    if(!dispatch({type:'probe',...next}))cancel();
  }
  for(const id of ['driver','part']){
    register(kit[id],{id:'fw-fit-'+id,up:(_,e)=>{if(!e.moved)dispatch({type:'fit',part:id})}});
  }
  register(kit.power,{id:'fw-power',up:(_,e)=>{if(!e.moved)dispatch({type:'power'})}});
  register(kit.read,{id:'fw-read',up:(_,e)=>{if(!e.moved)dispatch({type:'read'})}});
  register(kit.probe,{id:'fw-fit-probe',plane,move:place,cancel,up:(p,e)=>{
    if(e.moved)finish(p);
    else if(!state.probe)dispatch({type:'fit',part:'probe'});
    else if(state.running)dispatch({type:'read'});
  }});
  // One four-vertex plane handles picking instead of raycasting the entire
  // animated mesh on every mouse move. Buttons and the probe have priority.
  const hit=new T.Mesh(new T.PlaneGeometry(6,3.76).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  hit.position.z=1.60;
  group.add(hit);
  register(hit,{id:'fw-water',preview:true,plane,move:place,cancel,up:finish});
  const anchor=(x,z,id,parent)=>{
    const pin=new T.Mesh(new T.BoxGeometry(.02,.02,.02),hit.material);
    pin.position.set(x,.045,z);
    pin.raycast=()=>{};
    parent.add(pin);register(pin,{id,preview:true});
  };
  anchor(0,0,'fw-probe-motion',kit.probe);
  anchor(.88,1.2,'fw-probe-88',group);

  function frame(){
    const now=labTime.performance.now()/1000;
    const angle=2*Math.PI*1.25*(now%0.8);
    const pos=preview||state,x=pos.x/100,z=pos.z/100;
    u.drive.value=angle;
    u.probe.value.set(x,z);
    u.guides.value=Number(apparatus.lines());
    const k=2*Math.PI/.60;
    const h=state.running?.5*(Math.cos(angle-k*Math.hypot(x-pair.ax,z-pair.az))+
      Math.cos(angle-k*Math.hypot(x-pair.bx,z-pair.bz)+u.phaseB.value)):0;
    kit.move(now,h);
    if(flights.tick()&&flights.active)requestRender();
    return state.running;
  }
  return {paint,frame,staticShadow:true,support:kit.base,
    view:{target:[0,0,1.98],position:[0,9.35,8.2],padding:1.02,fov:32,daylight:true,plotWidth:5.4},
    mountRoom(scene,scenery){
      room=mountClassroom(T,scene,scenery,false,english,{scale:.40,z:1.85,frontBench:false,
        table:{width:25,depth:16,pad:false}});
    },
    beforeRender(camera){room.beforeRender(camera)},
    destroy(){flights.clear();room?.dispose()}
  };
}
