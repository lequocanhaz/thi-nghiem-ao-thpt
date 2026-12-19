import {mountClassroom} from '../standing-room.js?v=136';
import {createFlights} from '../assembly-flight.js?v=166';
import {weightGrams,observeSpring} from '../hooke-practice.js?v=192';
import {hardware,X,Z,TOP,ZERO,MM,tip} from './hardware.js?v=192';
import {displays} from './display.js?v=192';

export function mountHooke3D(api){
  const {THREE:T,renderer,group,stage,apparatus,dispatch,getState,register,t,
    requestRender,focus,fit,controls,camera,folded,labTime}=api;
  const canvas=renderer.domElement;
  const en=t(['vi','en'])==='en';
  const rig=hardware(T,renderer,group,en,weightGrams);
  const {stand,spring,dock,hanger,ruler,zero,tray,masses,stretch,k}=rig;
  const display=displays(T,renderer,group,rig,en);
  const {clamp}=T.MathUtils;
  const mount=new T.Vector3(X,TOP,Z);
  const hidden=new T.MeshBasicMaterial({visible:false});
  const shape=new T.BoxGeometry();
  function hit(parent,x,y,z,w,h,d){
    const volume=k.mesh(parent,shape,hidden,x,y,z,false);
    volume.scale.set(w,h,d);
    return volume;
  }
  const anchor=hit(stand,X,TOP,Z,.89,.82,.79);
  const zeroTarget=hit(stand,-.643,ZERO,.495,.59,.083,.092);
  const hangerTarget=hit(hanger,0,-.779,.01,.89,1.44,.717);
  const springTarget=hit(spring,0,-1.29,0,.585,2.63,.58);
  const dockTarget=hit(stand,-5.275,.73,.24,.85,.35,.87);
  const marker=k.ring(stand,k.flat(0xf57a10),X,TOP-.07,Z+.31,.335,.047,true);
  const dialTarget=hit(stand,-4.55,5.88,.49,1.99,1.99,.444);
  const card=display.screen.face;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const flights=createFlights(reduced);
  const change=new T.Object3D();
  const end=new T.Vector3(1,0,0),start=new T.Vector3();
  const delta=new T.Vector3();
  let held=null,last=null,room,active=false,dirty=true,rows=[],settleTimer=0;
  let shownY=ZERO,shownForce=0;
  function setBusy(){
    const busy=!!held||flights.active;
    canvas.dataset.hookeBusy=String(busy);
    if(busy===active)return;
    active=busy;
    apparatus.setBusy(busy);
    dirty=true;
  }
  // A hidden tab or a slow software WebGL path can defer requestAnimationFrame
  // for several seconds. Keep the interaction state from getting stuck while
  // preserving the normal eased flight whenever frames are available.
  function armSettleGuard(){
    clearTimeout(settleTimer);
    if(!flights.active)return;
    settleTimer=setTimeout(()=>{
      settleTimer=0;
      if(flights.active){flights.finish();setBusy();refresh();requestRender();}
    },1600);
  }
  function refresh(){
    if(!dirty)return;
    const s=getState(),chart=apparatus.graph();
    rows=apparatus.getReadings();
    display.paint(s,observeSpring(s),rows,chart.chart,chart.wide,active);
    canvas.dataset.hookeCount=String(rows.length);
    dirty=false;
  }
  apparatus.connectPanel(()=>{dirty=true;requestRender();});
  function paint(s){
    const obs=observeSpring(s),y=tip(obs.travelMm);
    const destination=s.springInstalled?mount:dock;
    const instant=last===null||reduced.matches||labTime.paused;
    const fromY=shownY,fromForce=shownForce;
    flights.clear();
    held=null;
    if(spring.position.distanceToSquared(destination)>1e-6){
      const z0=spring.position.z;
      flights.move(spring,{to:destination,duration:instant?0:630,lift:.55,
        onUpdate(u){spring.position.z=z0+(destination.z-z0)*u+3.6*u*(1-u);}});
    }
    ruler.position.y=tip(s.zeroMm);
    marker.visible=!s.springInstalled;
    hangerTarget.visible=s.springInstalled;
    springTarget.visible=!s.springInstalled;
    const paths=masses.map(({obj,value,home})=>{
      const index=s.weights.indexOf(value);
      const slot=index<0?home:new T.Vector3(X,y-1.0815+index*.237,Z);
      const arrive=index>=0&&!last?.weights.includes(value);
      const depart=index<0&&last?.weights.includes(value);
      return {obj,slot,index,arrive,depart,from:obj.position.clone()};
    });
    const attaching=paths.some(p=>p.arrive);
    const move=paths.some(p=>p.from.distanceToSquared(p.slot)>1e-7)||Math.abs(fromY-y)>.00001;
    // The approach is in front of the rail. After the slot slides onto the stem,
    // all loaded discs follow the pointer. The gauge tracks the same transition.
    flights.move(change,{from:start,to:end,lift:0,duration:instant||!move?0:570,onUpdate(u){
      const v=attaching?T.MathUtils.smootherstep(u,.54,1):T.MathUtils.smoothstep(u,0,.78);
      shownY=fromY+(y-fromY)*v;
      shownForce=fromForce+(obs.forceN-fromForce)*v;
      display.point(shownForce);
      stretch(shownY);
      for(const {obj,from,slot,index,arrive,depart} of paths){
        if(arrive){
          const q=T.MathUtils.smoothstep(u,0,.64);
          obj.position.lerpVectors(from,slot,q);
          obj.position.y+=(shownY-y)*q+1.95*q*(1-q);
          obj.position.z+=2.2*q*(1-q);
        }else if(depart){
          obj.position.lerpVectors(from,slot,u);
          obj.position.y+=2.4*u*(1-u);
          obj.position.z+=3.2*u*(1-u);
        }else{
          obj.position.lerpVectors(from,slot,v);
        }
      }
    }});
    last=s;
    dirty=true;
    setBusy();
    armSettleGuard();
    refresh();
    requestRender();
  }
  function frame(){
    if(labTime.paused)flights.finish();
    const changed=flights.tick();
    if(changed&&!flights.active)renderer.shadowMap.needsUpdate=true;
    setBusy();refresh();
    return flights.active;
  }
  function release(action){
    held=null;
    if(!action||!dispatch(action))paint(getState());
  }
  const cancel=()=>release(null);
  const plane=point=>new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),point);
  function drag(obj){
    return {
      plane,staticShadow:true,
      down(point){
        if(active)return false;
        held=obj;
        delta.copy(obj.position).sub(point);
        setBusy();requestRender();
        return true;
      },
      move(point){
        if(held!==obj)return;
        obj.position.copy(point).add(delta);
        const p=obj.position;
        p.x=clamp(p.x,-6.1,6.3);
        p.z=clamp(p.z,-.18,3.59);
        p.y=clamp(p.y,obj===spring?dock.y:.7165,TOP+.4);
      },cancel
    };
  }
  register(anchor,{id:'hooke-install',up:(_,{moved})=>{
    if(!moved&&!getState().springInstalled)dispatch({type:'spring'});
  }});
  register(dockTarget,{id:'hooke-dock',up:(_,{moved})=>{if(!moved)dispatch({type:'spring'});}});
  register(springTarget,{id:'hooke-spring',...drag(spring),
    up:(_,{moved,targetId})=>release(!moved||targetId==='hooke-install'||spring.position.distanceTo(mount)<1.35?{type:'spring'}:null)});
  register(hangerTarget,{id:'hooke-hanger'});
  register(tray,{id:'hooke-tray'});
  register(zeroTarget,{id:'hooke-zero-true'});
  const tune=point=>clamp(Math.round((ZERO-point.y-delta.y)/MM),-20,30);
  register(zero,{id:'hooke-zero',plane,staticShadow:true,
    down(point){
      if(active||!getState().springInstalled||getState().weights.length)return false;
      held=ruler;delta.y=ruler.position.y-point.y;setBusy();return true;
    },
    move(point){ruler.position.y=tip(tune(point));},
    up(point,{moved,targetId}){
      const mm=tune(point);
      release({type:'zero',zeroMm:!moved||targetId==='hooke-zero-true'||Math.abs(mm)<=2?0:mm});
    },cancel});
  for(const {obj,value} of masses){
    register(obj,{id:'hooke-weight-'+value,...drag(obj),
      up(_,{moved,targetId}){
        if(held!==obj)return;
        const attached=getState().weights.includes(value);
        const near=targetId==='hooke-hanger'||(targetId?.startsWith('hooke-weight-')&&getState().weights.includes(+targetId.split('-').pop()));
        const onTray=targetId==='hooke-tray'||(targetId?.startsWith('hooke-weight-')&&!near);
        const valid=!moved||(attached?onTray:near);
        release({type:valid?(attached?'return':'hang'):'invalid-drop',grams:value});
      }
    });
  }
  const views={gauge:display.gauge,scale:ruler,monitor:card,load:hanger};
  register(dialTarget,{id:'hooke-dial',focusObject:display.gauge});
  register(card,{id:'hooke-monitor',up:(_,{moved})=>{if(!moved)focus(card);}});
  const events=new AbortController();
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
  const toolbar=stage.closest('.practice-view').querySelector('.practice-view-toolbar');
  const shortcuts=document.createElement('div');
  shortcuts.className='hooke-views';
  for(const [key,title] of [['scale',['Thước','Scale']],['gauge',['Đồng hồ','Dial']],['monitor',['Màn hình','Display']]]){
    const button=document.createElement('button');
    button.type='button';button.dataset.hookeView=key;button.textContent=t(title);
    on(button,'click',()=>focus(views[key]));
    shortcuts.append(button);
  }
  toolbar.prepend(shortcuts);
  on(canvas,'keydown',event=>{
    if(active||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented)return;
    const s=getState(),grams=weightGrams[Number(event.key)-1];
    if(event.code==='Space'||event.key==='Enter'){
      event.preventDefault();
      if(!s.springInstalled)dispatch({type:'spring'});
      else if(!s.weights.length)dispatch({type:'zero',zeroMm:0});
    }else if(grams){
      event.preventDefault();
      dispatch({type:s.weights.includes(grams)?'return':'hang',grams});
    }
  });
  controls.zoomToCursor=true;
  return {
    support:stand,ownDisplay:true,views,paint,frame,staticShadow:true,
    view:{target:[0,3.77,.05],position:[.95,5.99,16.6],padding:folded?1.02:.921,daylight:true,fov:30,minZoomRatio:.135},
    mountRoom(scene,scenery){
      room=mountClassroom(T,scene,scenery,false,en,{theme:'mechanics',scale:1.12,x:0,z:0,
        frontBench:false,sideX:13.7,table:{width:24,depth:11,z:0,pad:false}});
    },
    beforeRender(camera){room?.beforeRender(camera);},
    destroy(){
      events.abort();shortcuts.remove();clearTimeout(settleTimer);settleTimer=0;flights.clear();
      apparatus.connectPanel(null);apparatus.setBusy(false);
      room?.dispose();
    }
  };
}
