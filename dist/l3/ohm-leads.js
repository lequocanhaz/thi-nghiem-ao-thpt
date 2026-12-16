import {createFlights,arcHeight} from './assembly-flight.js?v=164';
import {cableShape} from './flexible-cable.js?v=122';
import {circuitLeads} from './ohm-practice.js?v=123';

// Free ends are parked on the two sides of the board. The two extra sense jacks
// on its front edge share the same copper rails as the load terminals.
const docks = {
  source: [4.70, .42, 'U+'],
  ammeter: [4.70, 1.42, 'A−'],
  return: [4.70, 2.32, 'T2'],
  voltageP: [-4.70, 1.44, 'V+'],
  voltageN: [-4.70, .42, 'V−']
};
const sense = {senseP: 'resistorP', senseN: 'resistorN'};
const terminal = id => sense[id] || id;

// Guide points for the normal test circuit route the leads around, rather
// than through, the dials. Other topologies are routed via the free cable span.
const paths = {
  'source:ammeterP': [[1.24,1.98,-1.29],[1.96,1.95,-1.18],[2.43,1.77,-1.15]],
  'return:sourceN': [[1.70,1.55,-.35],[.60,1.2,-.48],[-.66,1.79,-.85]],
  'ammeter:resistorP': [[4.59,1.49,-.3],[3.28,1.29,-.05],[1.29,1.72,.03],[-.45,1.61,-.18],[-1.77,1.52,-.15]],
  'voltageP:senseP': [[-5.01,1.34,-.56],[-5.18,.67,.91],[-4.12,.51,1.79],[-3.18,1.19,1.44]],
  'voltageN:senseN': [[-2.99,1.14,-.32],[-2.17,.88,-.23],[.28,.74,-.26],[2.64,1.05,-.17],[3.12,1.15,.67]],
  'source:park': [[1.22,1.84,-1.04],[1.89,1.21,-.41],[2.96,.77,-.09],[4.11,.91,.04]],
  'return:park': [[2.07,1.5,.68],[3.29,1.29,1.74],[3.85,.85,2.49]],
  'ammeter:park': [[4.95,1.61,-.58],[5.24,.92,.57],[5.12,1.03,1.22]],
  'voltageP:park': [[-4.95,1.61,-.58],[-5.24,.92,.57],[-5.12,1.03,1.22]],
  'voltageN:park': [[-2.89,1.53,-.14],[-3.66,.98,.05],[-4.32,.94,.12]]
};

export function buildLeads({THREE:T,bench,deck,ports,register,requestRender,apparatus,getState,dispatch,project,mat,group,cyl,ring,label,mesh,box,brass,ink}) {
  const flights=createFlights();
  const leads = new Map(), sockets = new Map();
  const vector=(...xyz)=>new T.Vector3(...xyz);
  let selected = apparatus.selectedLead(), drag = null;
  const bend = vector(), midpoint = vector();
  // The visible plug centre stays beneath the pointer, independently of camera angle.
  bench.updateWorldMatrix(true,true);
  const dragHeight=1.69;
  const plane = new T.Plane(vector(0,1,0),-bench.localToWorld(vector(0,dragHeight,0)).y);
  function select(id) {
    apparatus.selectLead(id);
  }
  function attach(lead,port) {
    if (dispatch({type:'connect',lead,terminal:terminal(port)})) select(null);
    paint(getState());
  }
  function endpoint(object,height) {
    return bench.worldToLocal(object.localToWorld(vector(0,0,height)));
  }
  function sleeve(parent,coat) {
    cyl(parent,coat,.128,.208,0,0,.097);
    for (let j=0;j<3;j++) cyl(parent,coat,.14,.025,0,0,.052+j*.053);
    cyl(parent,coat,.079,.119,0,0,.228);
  }
  for (const [id,jack] of Object.entries(ports)) {
    const halo=ring(jack,mat(0x008772),.222,.026,0,0,.167);
    halo.visible=false;
    const point=endpoint(jack,.222);
    const axis=endpoint(jack,1.222).sub(point).normalize();
    sockets.set(id,{halo,point,axis});
    register(jack,{
      id:'socket:'+id,
      up(_point,{moved}) {
        if(moved)return;
        if(selected)return attach(selected,id);
        // A learner may start at the fixed end on the meter or source
        // instead of looking for its free plug in the side tray.
        const lead=Object.keys(circuitLeads).find(key=>circuitLeads[key].anchor===id);
        if(lead)select(lead);
      }
    });
  }
  function light() {
    const state=getState();
    for (const [id,{halo}] of sockets) {
      halo.visible=Boolean(!state.closed && selected && circuitLeads[selected].anchor!==terminal(id));
      halo.material.color.setHex(id===drag?.near?0xffc248:0x008772);
      halo.scale.setScalar(id===drag?.near?1.4:1);
    }
    for (const [id,{coat,dockRing}] of leads) {
      coat.emissiveIntensity=selected===id?.32:0;
      dockRing.material.color.setHex(selected===id?0xffbd47:0x8396af);
    }
    requestRender();
  }
  // Keep voltage probes on the second pair of equipotential jacks so two
  // hands can reach them independently when the branch is already wired.
  function jackFor(id,state) {
    const destination=state.connections[id];
    if (id==='voltageP' || id==='voltageN') {
      if(destination==='resistorP') return 'senseP';
      if(destination==='resistorN') return 'senseN';
    }
    return destination;
  }
  function draw(id,state) {
    const data=leads.get(id);
    const {plug,start,exit,park,shape}=data;
    const moving=drag?.id===id;
    const port=moving?null:jackFor(id,state);
    const socket=sockets.get(port);
    const end=socket?socket.point:park;
    let shift=0;
    if (socket) {
      const peers=Object.keys(docks).filter(k=>jackFor(k,state)===port);
      const occupied=Object.values(circuitLeads).some(lead=>lead.anchor===port);
      shift=occupied ? (Math.floor(peers.indexOf(id)/2)+1)*.22*(peers.indexOf(id)%2===0?1:-1)
        : (peers.indexOf(id)-(peers.length-1)*.5)*.24;
    }
    const pose=(port||'park')+'/'+shift;
    if (!moving && pose===data.pose) return;
    const animate=!moving&&data.pose!==undefined;
    const from=animate&&plug.position.clone(),rotation=animate&&plug.quaternion.clone();
    flights.cancel(plug);
    data.pose=moving?null:pose;
    if (moving) plug.position.copy(drag.position);
    else plug.position.copy(end).addScaledVector(data.right,shift);
    plug.quaternion.setFromUnitVectors(data.forward,socket?.axis||data.up);
    const tip=endpoint(plug,.271), neck=endpoint(plug,.428);
    const guide=moving?null:paths[id+':'+(port||'park')];
    let path;
    if (guide) {
      path=[start,exit,...guide.map(p=>vector(...p)),neck,tip];
    } else {
      const rise=Math.min(1.15,.26+exit.distanceTo(neck)*.12);
      bend.lerpVectors(exit,neck,.32);
      midpoint.lerpVectors(exit,neck,.78);
      bend.y+=rise;
      midpoint.y+=rise*.72;
      path=[start,exit,bend,midpoint,neck,tip];
    }
    if(!animate){
      shape.update(path);
      // bend and midpoint are reused by all five cables.
      data.path=path.map(p=>p.clone());
      return;
    }
    // Blend the cable routes while keeping the fixed end in its jack and
    // the free end on the plug, even if the student switches sockets mid-air.
    const goal=plug.quaternion.clone();
    const target=path.map(p=>p.clone());
    const route=points=>new T.CatmullRomCurve3(points.slice(1,-1)).getPoints(12);
    const a=route(data.path),b=route(target);
    const current=[start,...a.map(p=>p.clone()),tip];
    flights.move(plug,{from,lift:.72,duration:425,onUpdate(u){
      plug.quaternion.slerpQuaternions(rotation,goal,u);
      if(u===1){data.path=target;shape.update(target);return}
      for(let i=1;i<12;i++){
        const point=current[i+1].lerpVectors(a[i],b[i],u);
        point.y+=.72*arcHeight(u)*i/12;
      }
      current[13].set(0,0,.428).applyQuaternion(plug.quaternion).add(plug.position);
      tip.set(0,0,.271).applyQuaternion(plug.quaternion).add(plug.position);
      data.path=current;
      shape.update(current);
    }});
  }
  function paint(state) {
    for (const id of leads.keys()) draw(id,state);
    light();
  }
  function projected(id,info) {
    if (!project || !Number.isFinite(info?.clientX)) return Infinity;
    const p=project(id);
    return p ? Math.hypot(p.x-info.clientX,p.y-info.clientY) : Infinity;
  }
  function near(info) {
    if (!info) return null;
    let best=null, dist=info.pointerType==='touch'?30:22;
    for (const id of sockets.keys()) {
      const d=projected('socket:'+id,info);
      if (d<dist) {dist=d;best=id;}
    }
    return best;
  }
  for (const [id,[x,z,mark]] of Object.entries(docks)) {
    const {anchor,color}=circuitLeads[id];
    const fixed=group(ports[anchor],0,0,.221);
    const coat=mat(color,.47);
    coat.emissive.setHex(color);
    sleeve(fixed,coat);
    const plug=group(bench,0,0,0);
    sleeve(plug,coat);
    cyl(plug,brass,.056,.135,0,0,-.061);
    const rack=group(deck,x,-z,0);
    const side=Math.sign(x);
    const tray=mat(0x11215b,.44);
    box(rack,tray,1.465,.587,.114,-side*.263,0,.062,.046);
    label(rack,mark,.643,.31,-side*.565,0,.124,'#ffffff');
    cyl(rack,ink,.198,.083,0,0,.122);
    const dockRing=ring(rack,mat(0x8396af),.205,.025,0,0,.163);
    const shape=cableShape(T);
    const cable=mesh(bench,shape.geometry,coat,0,0,0);
    leads.set(id,{plug,coat,dockRing,shape,start:endpoint(fixed,.271),exit:endpoint(fixed,.428),park:endpoint(rack,.16),
      forward:vector(0,0,1),up:vector(0,1,0),right:vector(1,0,0)});
    const lifted=[plug,cable,...Array.from(sockets.values(),socket=>socket.halo)];
    const handle={
      plane,staticShadow:true,
      down() {
        if (getState().closed) {select(id);return false;}
        drag={id,position:plug.position.clone(),old:selected,near:null,lifted};
      },
      move(point,info) {
        if (!drag || drag.id!==id || !point || getState().closed) return;
        const local=bench.worldToLocal(point.clone());
        drag.position.set(T.MathUtils.clamp(local.x,-5.5,5.5),dragHeight-.1,T.MathUtils.clamp(local.z,-3.8,3.9));
        const closest=near(info);
        if (drag.near!==closest || selected!==id) {
          drag.near=closest;
          if (selected!==id) select(id);
          light();
        }
        drag.moving=drag.dirty=true;
        requestRender();
      },
      up(_point,info) {
        if (!drag || drag.id!==id) return;
        const {targetId,moved}=info;
        const {old}=drag;
        drag=null;
        const state=getState();
        if (moved) {
          if (state.connections[id] && (targetId==='dock:'+id || projected('dock:'+id,info)<14)) {
            if (dispatch({type:'disconnect',lead:id})) select(null);
          } else {
            const port=near(info) || (targetId?.startsWith('socket:')?targetId.slice(7):null);
            if (port) return attach(id,port);
            select(id);
          }
        } else if (old && old!==id && state.connections[id]) {
          return attach(old,state.connections[id]);
        } else {
          select(old===id?null:id);
        }
        paint(getState());
      },
      cancel() {
        if (!drag) return;
        const {old}=drag;
        drag=null;
        select(old);
        paint(getState());
      }
    };
    register(plug,{...handle,id:'lead:'+id});
    register(rack,{...handle,id:'dock:'+id});
  }
  const cue=apparatus.mountCue?.(project,requestRender,id=>docks[id][2]);
  const unsubscribe=apparatus.onSelection(id=>{selected=id;light();});
  return {
    paint,
    get lifted(){return drag?.moving?drag.lifted:null;},
    frame(){
      if (drag?.dirty) {draw(drag.id,getState());drag.dirty=false;}
      if(flights.tick()&&flights.active)requestRender();
      cue?.update();
    },
    clearSelection() {
      if (!selected) return false;
      select(null);
      return true;
    },
    destroy(){flights.clear();unsubscribe();cue?.destroy();}
  };
}
