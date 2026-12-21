import {mountClassroom} from './standing-room.js?v=138';
import {createFlights} from './assembly-flight.js?v=166';
import {instruments} from './precision-hardware.js?v=193';
import {msg} from './precision-panel.js?v=193';
import {monitor,plotPanel} from './precision-display.js?v=193';

// One indexed tube per cable; moving a plug only updates its position/normal
// attributes. No geometry disposal or curve tessellation on pointer events.
export function flexibleLead(T,root,material,r=.046){
  const rings=40,sides=10,total=(rings+1)*sides;
  const shape=new T.BufferGeometry();
  const data=()=>new T.BufferAttribute(new Float32Array(total*3),3).setUsage(T.DynamicDrawUsage);
  const positions=data(),normals=data(),indices=[];
  for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
    const p=j*sides+i,q=j*sides+(i+1)%sides;
    indices.push(p,q,p+sides,q,q+sides,p+sides);
  }
  shape.setIndex(indices);shape.setAttribute('position',positions);shape.setAttribute('normal',normals);
  const cable=new T.Mesh(shape,material);cable.frustumCulled=false;cable.castShadow=true;
  root.add(cable);
  const p=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),tan=new T.Vector3(),out=new T.Vector3();
  const path=new T.CatmullRomCurve3([]);
  const cs=Array.from({length:sides},(_,i)=>[Math.cos(2*Math.PI*i/sides),Math.sin(2*Math.PI*i/sides)]);
  return points=>{
    path.points=points;
    u.set(1,0,0);
    for(let i=0;i<=rings;i++){
      path.getPoint(i/rings,p);path.getTangent(i/rings,tan);
      if(Math.abs(u.dot(tan))>.994)u.set(0,1,0);
      v.crossVectors(tan,u).normalize();u.crossVectors(v,tan).normalize();
      for(let j=0;j<sides;j++){
        const idx=i*sides+j;
        out.copy(u).multiplyScalar(cs[j][0]).addScaledVector(v,cs[j][1]);
        normals.setXYZ(idx,out.x,out.y,out.z);
        positions.setXYZ(idx,p.x+out.x*r,Math.max(r,p.y+out.y*r),p.z+out.z*r);
      }
    }
    positions.needsUpdate=normals.needsUpdate=true;
    // Camera fitting includes cable extents even though picking excludes them.
    shape.boundingBox=null;shape.boundingSphere=null;
  };
}

export function laboratory(api,create){
  const {THREE:T,group:root,renderer,apparatus:panel,getState,requestRender,project,register,camera,
    controls,focus,labTime,folded}=api;
  const en=api.t(['vi','en'])==='en';
  const {fmt,str,spec,model,send}=panel;
  const k=instruments(T,renderer,en);
  const canvas=renderer.domElement;
  const V=(...xyz)=>new T.Vector3(...xyz),vec=p=>p.isVector3?p:V(...p);
  const parts=[],cords=[],views={},postMap=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const flights=createFlights(reduced);
  const controller=new AbortController();
  const {clamp}=T.MathUtils;
  let room=null,previous=null,held=null,active=false,dirty=true,timer=0,preview=null,rows=[],lost=false;
  const plane=p=>new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()),p);
  const current=()=>preview??getState();
  function busy(){
    const next=!!held||flights.active;
    if(active!==next||!canvas.hasAttribute('data-bench-busy'))canvas.dataset.benchBusy=String(next);
    if(active!==next){active=next;panel.setBusy(next);dirty=true;}
  }
  function refresh(){
    if(!dirty||lost)return;
    dirty=false;
    rows=panel.getReadings();
    canvas.dataset.benchCount=String(rows.length);
    bench.paint(current(),rows,active,flights.active);
  }
  function redraw(){dirty=true;requestRender();}
  function moveCords(){for(const cord of cords)cord();}
  function settle(){
    clearTimeout(timer);
    if(flights.active)timer=setTimeout(()=>{
      if(lost)return;
      flights.finish();moveCords();busy();refresh();renderer.shadowMap.needsUpdate=true;requestRender();
    },1700);
  }
  function paint(s){
    preview=null;
    const instant=!previous||reduced.matches||labTime.paused;
    for(const {obj,home,dock,is,rotation,lift,mark,mount,delay,follow,route} of parts){
      const fitted=is(s);
      const value=fitted?dock:home;
      const to=vec(typeof value==='function'?value(s):value);
      if(mark)mark.visible=!fitted;
      if(mount)mount.visible=!fitted; // An empty socket must never cover an installed dial.
      const rot=rotation?.(s,!!fitted);
      const change=rot&&(Math.abs(rot.x-obj.rotation.x)+Math.abs(rot.y-obj.rotation.y)+Math.abs(rot.z-obj.rotation.z))>.0001;
      if(held===obj)continue;
      const same=previous&&is(previous)===fitted;
      if(same&&flights.has(obj))continue;
      const dist=obj.position.distanceTo(to);
      if(dist>.0001||change){
        const slide=same&&follow;
        // Some pieces must enter along a bore rather than crossing its wall.
        // The returned callback also handles removal in the opposite direction.
        const onUpdate=!instant&&!same&&route?route(obj.position.clone(),to,!!fitted):undefined;
        flights.move(obj,{to,toRotation:rot,lift:slide?0:lift,duration:instant||slide?0:delay,onUpdate});
      }else flights.cancel(obj);
    }
    previous=s;
    dirty=true;busy();settle();refresh();moveCords();requestRender();
  }
  function frame(){
    if(labTime.paused)flights.finish();
    if(flights.tick()||active&&!held){
      moveCords();
      if(!flights.active)renderer.shadowMap.needsUpdate=true;
    }
    busy();refresh();
    return !!bench.tick?.(current(),rows,flights.active)||flights.active;
  }
  function restore(){
    held=null;preview=null;panel.preview(null,true);
    paint(getState());
  }
  function drop(action,message){
    held=null;preview=null;panel.preview(null,true);busy();
    if(!action||!send(action))paint(getState());
    if(message)panel.warn(message);
    busy();
  }
  function button(object,id,act,focusObject=object){
    register(object,{id,focusObject,up:(_,hit)=>{
      if(hit.moved)return;
      const action=act(getState());
      if(action)send(action);
    }});
  }
  function inspector(object,id,view=object){
    register(object,{id,focusObject:view,up:(_,{moved})=>{if(!moved)focus(view);}});
  }
  // Read a mark in screen space too, for oblique cameras and small hands.
  function near(hit,targets){
    let closest=null,radius=hit.pointerType==='touch'?32:25;
    for(const target of targets){
      const p=project(target);if(!p)continue;
      const r=Math.hypot(p.x-hit.clientX,p.y-hit.clientY);
      if(r<radius){closest=target;radius=r;}
    }
    return closest;
  }
  function draggable(obj,minY,can=()=>true){
    const offset=V();
    return {plane,staticShadow:true,
      down(point){
        if(!can(getState())||flights.has(obj))return false;
        offset.copy(obj.position).sub(point);
        held=obj;busy();return true;
      },
      move(point){
        if(held!==obj)return;
        obj.position.copy(point).add(offset);
        const p=obj.position;
        p.x=clamp(p.x,-7.8,7.8);p.y=clamp(p.y,minY,7.6);p.z=clamp(p.z,-3.16,4.72);
        moveCords();
      },
      cancel:restore
    };
  }
  function part(id,obj,home,dock,options={}){
    const def=spec.parts.find(d=>d.id===id),idx=spec.parts.indexOf(def);
    const {target=obj,mark,lift=1.1,delay=535,rotation,minY=home[1],follow=false}=options;
    const pos=vec(typeof dock==='function'?dock(getState()):dock);
    const mount=options.mount??k.hit(root,pos.x,pos.y+.16,pos.z,1.16,.67,.88);
    const dest='dock-'+id;
    const action=s=>def.act(s);
    button(mount,dest,s=>def.is(s)?null:action(s));
    if(mark&&options.badge!==false)k.top(mark,0,.01,0,.421,.386,String(idx+1),'#ef8411','white',.84);
    parts.push({obj,home,dock,is:def.is,mark,mount,lift,delay,rotation,follow,route:options.route});
    obj.position.copy(vec(home));
    register(target,{id:'part-'+id,focusObject:obj,...draggable(obj,minY,options.can),
      up(_,hit){
        const s=getState();
        if(held!==obj)return;
        if(!hit.moved&&def.is(s)&&options.tap){held=null;busy();options.tap(s);return;}
        const placed=hit.targetId===dest||near(hit,[dest]);
        const right=!hit.moved||(!def.is(s)&&placed)||(def.is(s)&&obj.position.distanceTo(vec(home))<1.55);
        drop(right?action(s):null,right?null:msg.miss);
      }
    });
  }
  function post(id,object,action){
    postMap.set(id,object);
    button(object,'post-'+id,s=>{
      if(action)return action(s);
      const def=spec.ports.find(p=>p.to===id&&s[p.id]!==id);
      return def?.act(id,s);
    });
  }
  function lead(id,source,home,{probe=false,route,rotation,mat,sockets,extra=.024}={}){
    const def=spec.ports.find(p=>p.id===id);
    const plug=k.plug(root,mat,probe),selected=s=>s[id]??'';
    const posts=sockets??def.options;
    const origin=V(),end=V(),axis=V(),start=V(),endControl=V(),mid=V();
    const plugLength=probe?.864:.416;
    const target=k.hit(plug,0,0,plugLength*.54,.377,.377,plugLength+.092);
    const point=s=>{
      const p=postMap.get(s[id]);
      p.updateWorldMatrix(true,false);
      const location=p.localToWorld(V(0,0,.202));
      const shares=spec.ports.filter(v=>v.id!==id&&s[v.id]===s[id]);
      if(shares.length)location.x+=mat===k.red?-.113:.113;
      return location;
    };
    const orient=(s,fitted)=>rotation?.(s,fitted)??new T.Euler(fitted?-.38:-Math.PI/2,0,0);
    parts.push({obj:plug,home,dock:point,lift:.73,delay:452,is:selected,rotation:orient});
    plug.position.copy(vec(home));
    const cord=flexibleLead(T,root,mat,.042+extra*.1);
    k.plug(source,mat).position.z=.106;
    source.updateWorldMatrix(true,false);
    source.localToWorld(origin.set(0,0,.538));
    source.localToWorld(start.set(0,0,.85));
    cords.push(()=>{
      axis.set(0,0,1).applyQuaternion(plug.quaternion);
      end.copy(plug.position).addScaledVector(axis,plugLength);
      endControl.copy(end).addScaledVector(axis,.346);
      mid.lerpVectors(start,endControl,.535);mid.y=Math.max(.154,mid.y-.63);mid.z+=.59;
      cord([origin,start,...(route?route(start,endControl):[mid]),endControl,end]);
    });
    register(target,{id:'lead-'+id,...draggable(plug,.118),focusObject:plug,
      up(_,hit){
        const s=getState(),targets=posts.map(key=>'post-'+key);
        const to=targets.includes(hit.targetId)?hit.targetId:near(hit,targets);
        if(hit.moved&&!to)return drop(null,['Đưa đầu dây tới đúng cọc trên bảng.','Move the plug to a matching post.']);
        drop(def.act(hit.moved?to.slice(5):s[id]?null:def.to,s));
      }
    });
    return plug;
  }
  // Adjustments project the pointer onto the part's actual plane. Simulation
  // and readouts use one transient state until pointer-up commits one action.
  function adjust(obj,id,{action,tap,can=()=>true,surface=plane,start,focusObject=obj,onMove}){
    let initial,origin,latest;
    const update=p=>{
      const a=action(p,initial,origin);
      const test=a&&model.apply(initial,a);
      if(!test?.state||JSON.stringify(latest)===JSON.stringify(a))return;
      latest=a;preview=test.state;
      onMove?.(preview);
      panel.preview(preview,true);dirty=true;refresh();
    };
    register(obj,{id,plane:surface,focusObject,staticShadow:true,
      down(p){
        if(active||!can(getState()))return false;
        held=obj;initial=getState();origin=p.clone();latest=null;
        start?.(p,initial);busy();return true;
      },
      move:update,up(p,{moved}){
        if(moved)update(p);
        const a=moved?latest:tap?.(initial);
        drop(a);
      },cancel:restore
    });
  }
  function screen(params){
    const display=monitor(k,root,params);
    views.monitor=display.face;
    inspector(display.face,'monitor');
    return {display,plot:plotPanel(display,panel)};
  }
  const bench=create({...api,k,T,V,root,part,post,lead,button,adjust,inspector,views,screen,en,str,fmt,send,clamp,redraw,plane,heldPart:()=>held});
  panel.connect({
    focus(id){
      const bounds=canvas.getBoundingClientRect();
      if(bounds.top<0||bounds.bottom>window.innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
      focus(views[id]);
    },
    redraw,reset:restore,
    preview(s){preview=s;dirty=true;refresh();requestRender();}
  });
  controls.zoomToCursor=true;
  canvas.addEventListener('keydown',e=>{
    if(active||canvas.dataset.inspect==='true'||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.repeat)return;
    if(e.code==='Space'||e.key==='Enter'){e.preventDefault();panel.next();}
    else if(/^[1-4]$/.test(e.key)){
      const def=spec.parts[Number(e.key)-1];
      if(def){e.preventDefault();send(def.act(getState()));}
    }
  },{signal:controller.signal});
  return {
    paint,frame,views,
    focusDirection(obj){
      if(obj===views.monitor)return obj.getWorldDirection(V());
      return bench.focusDirection?.(obj)??V(.045,.19,1);
    },
    support:bench.support,view:{daylight:true,fov:31,padding:folded?.962:.939,minZoomRatio:.113,...bench.view},
    ownDisplay:true,staticShadow:true,fitBounds:bench.fitBounds,
    mountRoom(scene,scenery){
      room=mountClassroom(T,scene,scenery,false,en,{theme:bench.theme??'electric',scale:1.09,
        frontBench:false,sideX:13.8,table:{width:26,depth:12.4,z:0,pad:false}});
    },
    beforeRender(camera){room?.beforeRender(camera);},
    destroy(){
      lost=true;controller.abort();clearTimeout(timer);flights.clear();
      panel.connect(null);panel.setBusy(false);bench.destroy?.();room?.dispose();
    }
  };
}
