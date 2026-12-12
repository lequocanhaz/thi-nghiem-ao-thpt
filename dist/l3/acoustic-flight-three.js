import {workshop} from './electrical-instruments-three.js?v=104';
import {acousticFlightLayouts,room_reverberationPractice,sound_tdoaPractice} from './acoustic-flight-practice.js?v=110';

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

function mountFlight(api,id){
  const room=id==='room_reverberation';
  const practice=room?room_reverberationPractice:sound_tdoaPractice;
  const def=acousticFlightLayouts[id];
  const {getState,dispatch,tag,apparatus}=api;
  const {THREE,group,t,register,paints,material,box,cylinder,groupAt,place,vector,rack,meter,switchBlock,label}=workshop(api);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const view={position:[1.25,6.24,10.1],target:[0,.71,-.21]};
  const micLine=.44,scale=.095,depthScale=.047;
  const output=def.columns[1];
  rack();
  if(!room){
    for(const z of [.10,.52])box(group,paints.silver,[5.71,.078,.091],0,.218,z);
    for(const x of [-2,-1,0,1,2])box(group,paints.frame,[.026,.032,.21],x*.95,.19,micLine+.21);
    for(const z of [-1.6,-1.16,-.72,-.28])box(group,paints.frame,[6.30,.018,.026],0,.16,z);
  }
  const speaker=groupAt(2.92,.18,-1.67);
  box(speaker,paints.ink,[.94,.86,.71],0,.48,0);
  box(speaker,paints.orange,[.86,.77,.09],0,.51,.38);
  place(new THREE.CircleGeometry(.275,32),paints.ink,speaker,0,.56,.438);
  place(new THREE.TorusGeometry(.26,.032,8,36),paints.silver,speaker,0,.56,.463);
  place(new THREE.SphereGeometry(.13,18,14).scale(1,1,.31),paints.teal,speaker,0,.56,.479);
  const plane=new THREE.Plane(vector(0,1,0),-.64);
  let movement=null,offset=null;
  const sourcePoint=point=>({
    x:clamp(Math.round((point.x-offset.x)/scale),-30,30),
    y:clamp(Math.round((micLine-(point.z-offset.z))/depthScale),5,40),
  });
  function clear(){movement=null;paint(getState());}
  register(speaker,{id:'flight-source',plane,
    down(point){offset=point.clone().sub(speaker.position);},
    move(point){const s=getState();if(!room&&s.source&&s.phase!=='running'){movement=sourcePoint(point);paint(s);}},
    cancel:clear,
    up(point,{moved}){
      if(!room&&getState().source&&moved)dispatch({type:'source-position',...sourcePoint(point)});
      else if(!moved)dispatch({type:'fit',part:'source'});
      clear();
    },
  });
  tag?.(speaker,()=>{
    const s=getState(), p=movement??s;
    return t(['Loa','Speaker'])+(!room&&s.source?' · '+fmt.format(p.x/10)+' m':'');
  },{anchor:[0,.65,0]});
  const shutterPaint=material(0x4f8fa6);
  let paintPanel=()=>{};
  if(room){
    const enclosure=groupAt(0,.13,-.33);
    const walls=material(0x719bad,{transparent:true,opacity:.37,depthWrite:false});
    box(enclosure,walls,[5.18,1.56,.13],0,.76,-1.66);
    for(const side of [-1,1])box(enclosure,walls,[.12,1.52,2.83],side*2.6,.74,-.25);
    const absorber=groupAt(-.86,.84,-1.88);
    box(absorber,paints.ink,[2.40,1.12,.15],0,0,0);
    const strips=Array.from({length:8},(_,i)=>box(absorber,shutterPaint,[.215,.86,.10],-.98+i*.28,0,.14));
    register(absorber,{id:'flight-second',up:()=>dispatch({type:'fit',part:'second'})});
    const slide=groupAt(-1.20,.37,.88);
    const xAt=value=>-1.26+(value-5)*2.07/75;
    const indexAt=x=>clamp(Math.round(5+(x+1.26)*75/2.07),5,80);
    box(group,paints.frame,[2.38,.16,.46],-.20,.243,.88);
    box(slide,paints.teal,[.36,.31,.51],0,.09,0);
    register(slide,{id:'flight-absorption',plane:new THREE.Plane(vector(0,1,0),-.42),
      up(point,{moved}){if(moved)dispatch({type:'field',key:'absorption',value:indexAt(point.x)});}});
    tag?.(slide,()=>t(['Hấp thụ','Absorption'])+' · '+getState().absorption+' %',{priority:1});
    tag?.(absorber,()=>t(['Tấm hấp thụ','Absorber']),{anchor:[0,.44,.25]});
    const sizeScreen=label(group,-.1,.169,.43,2.26,.22,{ink:'#b2eafb'});
    paintPanel=s=>{
      slide.position.x=xAt(s.absorption);
      absorber.position.set(s.second?-.12:-2.68,s.second?1.03:.67,s.second?-1.75:-1.14);
      absorber.scale.setScalar(s.second?1:.68);
      shutterPaint.color.setHSL(.52,.40,.48-.24*s.absorption/80);
      strips.forEach((strip,i)=>strip.rotation.y=((i%2)*2-1)*.4*s.absorption/80);
      enclosure.scale.y=.72+.39*(s.volume-20)/280;
      sizeScreen(fmt.format(s.volume)+' m³ · '+fmt.format(s.surface)+' m²');
    };
  }
  let slideOffset=0;
  function microphone(part,sign){
    const node=groupAt(0,.22,micLine);
    box(node,paints.frame,[.48,.22,.54],0,.10,0);
    cylinder(node,paints.silver,.062,.50,0,.43,-.06);
    cylinder(node,paints.blue,.156,.37,0,.70,-.072).rotation.z=Math.PI/2;
    const light=box(node,paints.terminal,[.11,.056,.05],0,.30,.29);
    const grip=box(node,paints.teal,[.32,.24,.34],0,.20,.37);
    const dragPlane=new THREE.Plane(vector(0,1,0),-.54);
    register(grip,{id:'flight-'+part,plane:dragPlane,down(point){slideOffset=point.x-node.position.x;},
      up(point,{moved}){
        const state=getState();
        if(!room&&state[part]&&moved){
          dispatch({type:'field',key:'baseline',value:clamp(Math.round(2*sign*(point.x-slideOffset)/scale),5,40)});
        }else if(!moved)dispatch({type:'fit',part});
      },
    });
    tag?.(node,()=>{
      const s=getState();
      if(!s[part])return t(def.parts[part]);
      const d=practice.measure(s);
      const value=d?.[part==='first'?'leftMS':'rightMS'];
      return t(def.parts[part])+(value===undefined?'':' · '+fmt.format(value)+' ms');
    },{priority:2,anchor:[0,.71,.15]});
    return (s,detected)=>{
      node.position.set(s[part]?room?1.56:sign*scale*s.baseline/2:sign*1.80,.26,s[part]?micLine:.17);
      light.visible=Boolean(s[part]&&detected);
    };
  }
  const first= microphone('first',-1), second=room?null:microphone('second',1);
  const zero=switchBlock('flight-zero',-2.86,2.01,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],()=>dispatch({type:'zero'}),paints.shell);
  const emit=switchBlock('flight-pulse',-.96,2.01,[['Phát xung','Send pulse'],['Đang thu','Receiving']],()=>dispatch({type:'pulse'}),paints.terminal);
  const monitor=meter('flight-read',2.71,1.90,output.label,()=>dispatch({type:'read'}));
  const pulseMaterials=Array.from({length:4},()=>material(0x80dbe6,{transparent:true,opacity:.3,depthWrite:false,emissive:0x255e6b}));
  const pulseGeometry=new THREE.TorusGeometry(1,.015,8,54);
  const rings=pulseMaterials.map(paint=>{
    const ring=place(pulseGeometry,paint,group,0,.40,0);
    ring.rotation.x=-Math.PI/2;
    return ring;
  });
  function paint(s){
    const observable=practice.observe(s), p=s.phase==='ready'?0:s.phase==='running'?apparatus?.progress?.()??0:1;
    const xy=movement??s;
    speaker.position.set(s.source?room?-1.68:xy.x*scale:2.92,.20,s.source?room?-.80:micLine-xy.y*depthScale:-1.67);
    speaker.rotation.y=room?.66:0;
    paintPanel(s);
    const reach=room?0:Math.max(observable.leftDistance,observable.rightDistance);
    first(s,s.phase!=='ready'&&(room?p>.05:p*reach>=observable.leftDistance-.0001));
    second?.(s,s.phase!=='ready'&&p*reach>=observable.rightDistance-.0001);
    zero(s.zero);
    emit(s.phase==='running');
    const reading=practice.measure(s);
    monitor(reading?fmt.format(reading[output.key])+' '+output.unit:'— '+output.unit);
    for(const [index,ring] of rings.entries()){
      const travel=room?p-index*.16:index===0?p:-1;
      ring.visible=s.phase==='running'&&travel>0;
      const radius=room ? .30+travel*2.3 : travel*reach;
      ring.scale.set(radius*.95,radius*.47,1);
      ring.position.set(room?Math.min(.76,speaker.position.x+index*.67):speaker.position.x,.57,
        room?speaker.position.z+index*.18:speaker.position.z);
      ring.material.opacity=room?.72*(1-p):.66;
    }
  }
  return {paint,view,frame(){const s=getState();if(s.phase!=='running')return false;paint(s);return true;}};
}

export const mountSoundTdoa3D=api=>mountFlight(api,'sound_tdoa');
export const mountReverberation3D=api=>mountFlight(api,'room_reverberation');
