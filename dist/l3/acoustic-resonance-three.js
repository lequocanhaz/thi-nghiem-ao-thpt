import {workshop} from './electrical-instruments-three.js?v=122';
import {bands,closed_pipePractice,helmholtzPractice,open_pipePractice,pressureShape} from './acoustic-resonance-practice.js?v=108';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const settings={
  open_pipe:open_pipePractice,closed_pipe:closed_pipePractice,helmholtz:helmholtzPractice,
};

function mountResonator(api,id){
  const bottle=id==='helmholtz', {measure}=settings[id];
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,material,box,cylinder,groupAt,place,rack,meter,switchBlock,label}=workshop(api);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const view={position:[1.3,6.3,10],target:[0,.87,0]};
  const z=-.83,left=-2.66,railHeight=.36,pipeY=1.06;
  const pipeSpan=centimetres=>1.65+(centimetres-20)/280*2.90;
  const atPosition=(state,percent)=>bottle?-2.64+5.28*percent/100:left+pipeSpan(state.length)*percent/100;
  const convert=(state,x)=>clamp(Math.round((x-atPosition(state,0))/(atPosition(state,100)-atPosition(state,0))*100),0,100);
  const acousticAcrylic=material(0x689ec3,{transparent:true,opacity:.38,depthWrite:false});
  const tealGlass=material(0x62bac1,{transparent:true,opacity:.30,depthWrite:false});
  const signalGlow=material(0xe9a452,{emissive:0xba6231,emissiveIntensity:.28});
  rack();
  box(group,paints.silver,[6.17,.09,.87],-.41,.215,.36);
  for(const depth of [.10,.65])box(group,paints.blue,[5.98,.07,.064],-.41,.295,depth);
  const probe=groupAt(0,0,0);
  box(probe,paints.ink,[.48,.28,.61],0,.14,0);
  box(probe,paints.blue,[.42,.33,.53],0,.24,0);
  cylinder(probe,paints.silver,.051,.49,0,.51,-.074);
  box(probe,paints.teal,[.26,.16,.35],0,.77,-.13);
  const micArm=cylinder(probe,paints.ink,.042,.58,0,.77,-.40);
  micArm.rotation.x=Math.PI/2;
  let preview=null,pickupOffset=0;
  const plane=new THREE.Plane(vector(0,1,0),-(railHeight+.48));
  function clear(){preview=null;paint(getState());}
  register(probe,{
    id:'resonance-probe',plane,
    down(point){pickupOffset=point.x-probe.position.x;},
    move(point){if(getState().microphone){preview=convert(getState(),point.x-pickupOffset);paint(getState());}},
    up(point,{moved}){
      const s=getState();
      if(!s.microphone)dispatch({type:'mount',part:'microphone'});
      else if(moved)dispatch({type:'pickup',value:convert(s,point.x-pickupOffset)});
      clear();
    },
    cancel:clear,
  });
  tag?.(probe,()=>{
    const s=getState();
    return t(['Đầu dò','Probe'])+(s.microphone?' · '+fmt.format(preview??s.pickup)+' %':'');
  },{priority:2,anchor:[0,.42,0]});
  const speaker=groupAt(2.98,.18,-.32);
  box(speaker,paints.ink,[1.00,.86,.77],0,.50,0);
  box(speaker,paints.orange,[.93,.77,.08],0,.5,.39);
  const driver=place(new THREE.CircleGeometry(.282,40),paints.ink,speaker,0,.51,.445);
  place(new THREE.TorusGeometry(.278,.033,9,36),paints.silver,speaker,0,.51,.455);
  place(new THREE.SphereGeometry(.13,18,12).scale(1,1,.27),signalGlow,speaker,0,.51,.466);
  register(speaker,{id:'resonance-speaker',up:()=>dispatch({type:'mount',part:'speaker'})});
  tag?.(speaker,()=>t(['Loa','Speaker']),{anchor:[0,.6,0]});
  const scan=meter('resonance-scan',2.45,1.72,['Tần số đỉnh','Peak frequency'],()=>dispatch({type:'scan'}));
  const rangeStart=-3.12,rangePositions=[0,1,2].map(i=>rangeStart+i*1.62);
  const rangeButtons=rangePositions.map((x,i)=>{
    const {min,max}=bands[i], band=min+'–'+max;
    return switchBlock('resonance-band-'+i,x,2.02,[[band,band]],()=>dispatch({type:'band',value:i}),paints.shell);
  });
  // The front-left buttons select the sweep band. The meter stays to their right.
  const rangeHigh=switchBlock('resonance-high',3.46,-1.65,[['2000–5500','2000–5500']],
    ()=>dispatch({type:'band',value:3}),paints.shell);
  const rangeRead=label(group,-.75,.211,1.33,2.5,.29,{ink:'#e4eff4'});
  const pulseSamples=Array.from({length:27},()=>box(group,signalGlow,[.062,.20,.062],0,1,0));
  const piece=groupAt(0,0,0);
  let updateBody;
  if(bottle){
    const chamber=groupAt(0,.46,z);
    const body=place(new THREE.SphereGeometry(1,36,24),tealGlass,chamber,0,.78,0);
    body.scale.set(1.22,.79,1.01);
    cylinder(chamber,paints.frame,1.05,.11,0,.067,0);
    cylinder(chamber,paints.ink,.49,.18,0,1.47,0);
    const mouth=cylinder(piece,acousticAcrylic,.274,.76,0,.35,0,.274,true);
    const rim=place(new THREE.TorusGeometry(.278,.05,10,28),paints.orange,piece,0,.733,0);
    rim.rotation.x=Math.PI/2;
    const collar=cylinder(piece,paints.silver,.37,.13,0,.025,0);
    const pickupPort=box(chamber,paints.teal,[.30,.18,.22],0,.78,.91);
    const portSlide=groupAt(0,.84,.35);
    box(portSlide,paints.teal,[.23,.12,.28],0,-.11,0);
    register(portSlide,{id:'resonance-port',up:()=>dispatch({type:'pickup',value:50})});
    register(piece,{id:'resonance-body',up:()=>dispatch({type:'mount',part:'body'})});
    tag?.(piece,()=>{
      const s=getState();
      return t(['Cổ bình','Neck'])+' · '+fmt.format(s.neck/10)+' cm';
    },{priority:1,anchor:[0,.35,0]});
    // Moving the back wall of a variable-volume teaching chamber leaves the neck unchanged.
    const volumeGrip=groupAt(0,.93,-1.5);
    box(volumeGrip,paints.orange,[.34,.48,.50],0,0,0);
    box(group,paints.silver,[2.54,.106,.21],-.25,.37,-1.94);
    const volumePosition=value=>-1.45+(value-2)*2.45/48;
    const volumeFrom=x=>clamp(Math.round(2+(x+1.45)*48/2.45),2,50);
    register(volumeGrip,{id:'resonance-length',plane:new THREE.Plane(vector(0,1,0),-.93),
      up(point,{moved}){if(moved)dispatch({type:'field',key:'volume',value:volumeFrom(point.x)});}});
    tag?.(volumeGrip,()=>t(['Thể tích','Volume'])+' · '+fmt.format(getState().volume/10)+' L');
    updateBody=(state,row)=>{
      const width=1.03+state.volume*.0064;
      body.scale.set(width,.75,.92);
      volumeGrip.position.x=volumePosition(state.volume);
      pickupPort.material=state.microphone&&Math.abs((preview??state.pickup)-50)<=12?paints.teal:paints.silver;
      piece.position.set(state.body?0:-2.76,state.body?2.01:.332,state.body?z:-1.23);
      const size=.78+state.radius*.023,h=.67+state.neck*.0045;
      mouth.scale.set(size,h,size);
      rim.scale.setScalar(size);
      collar.scale.set(size,1,size);
      rim.position.y=.72*h;
      for(const [index,dot] of pulseSamples.entries()){
        dot.visible=Boolean(row)&&index<16;
        const angle=index*Math.PI/8;
        dot.position.set(.66*Math.cos(angle),1.25,z+.55*Math.sin(angle));
        dot.scale.set(1,.85+.4*Math.sin(angle)**2,1);
      }
    };
  }else{
    const shell=cylinder(piece,acousticAcrylic,.34,1,0,0,0,.34,true);
    shell.rotation.z=Math.PI/2;
    const mouthGeometry=new THREE.TorusGeometry(.34,.062,8,36);
    const leftRing=place(mouthGeometry,paints.blue,piece,0,0,0);
    const rightRing=place(mouthGeometry,paints.blue,piece,0,0,0);
    leftRing.rotation.y=rightRing.rotation.y=Math.PI/2;
    for(const x of [left+.52,1.25]){
      cylinder(group,paints.frame,.071,.81,x,.55,z);
      box(group,paints.silver,[.55,.14,.66],x,.22,z);
    }
    register(piece,{id:'resonance-body',up:()=>dispatch({type:'mount',part:'body'})});
    const grip=groupAt(0,.64,-1.53);
    box(grip,paints.teal,[.48,.38,.50],0,0,0);
    const gripRail=new THREE.Plane(vector(0,1,0),-.64);
    const lengthFrom=x=>clamp(Math.round(20+280*(x-left-1.65)/2.90),20,300);
    register(grip,{id:'resonance-length',plane:gripRail,up(point,{moved}){
      if(moved)dispatch({type:'field',key:'length',value:lengthFrom(point.x)});
    }});
    tag?.(grip,()=>t(['Chiều dài','Length'])+' · '+fmt.format(getState().length/100)+' m',{priority:1});
    const cap=groupAt(0,0,0);
    const cover=cylinder(cap,paints.orange,.337,.15,0,0,0);
    cover.rotation.z=Math.PI/2;
    const capWheel=cylinder(cap,paints.silver,.15,.11,0,0,0);
    capWheel.rotation.z=Math.PI/2;
    capWheel.position.x=-.10;
    const cycle=['off','left','right'];
    register(cap,{id:'resonance-cap',up(){
      const current=cycle.indexOf(getState().cap);
      dispatch({type:'cap',value:cycle[(current+1)%cycle.length]});
    }});
    tag?.(cap,()=>{
      const choice=getState().cap;
      return t(choice==='off'?['Nắp rời','Cap off']:choice==='left'?['Nắp đầu trái','Left-end cap']:['Nắp đầu phải','Right-end cap']);
    });
    updateBody=(state,row)=>{
      const span=pipeSpan(state.length),end=left+span;
      piece.position.set(left+span/2,state.body?pipeY:.56,state.body?z:-1.85);
      shell.scale.y=span;
      leftRing.position.x=-span/2;
      rightRing.position.x=span/2;
      grip.position.x=end;
      const capZ=state.body?z:-1.85;
      cap.position.set(state.cap==='off'?-3.26:state.cap==='left'?left:end,state.cap==='off'?.62:piece.position.y,
        state.cap==='off'?1.02:capZ);
      for(const [index,dot] of pulseSamples.entries()){
        const fraction=index/(pulseSamples.length-1);
        dot.visible=Boolean(row);
        const amplitude=pressureShape(id,state.mode,fraction);
        dot.position.set(left+span*fraction,pipeY+.30*amplitude,z);
        dot.scale.set(1,.22+1.17*Math.abs(amplitude),1);
      }
    };
  }
  function paint(state){
    const reading=measure(state), x=atPosition(state,preview??state.pickup);
    probe.position.set(state.microphone?x:-2.48,state.microphone?railHeight:.17,state.microphone?.35:1.48);
    const end=bottle?1.78:atPosition(state,100);
    speaker.position.set(state.speaker?end+.57:3.25,state.speaker?.28:.16,state.speaker?z:.12);
    speaker.rotation.y=state.speaker?-.78:0;
    driver.material=state.speaker?paints.ink:paints.frame;
    signalGlow.emissiveIntensity=reading ? .8 : .12;
    rangeButtons.forEach((key,i)=>key(i===state.band));
    rangeHigh(state.band===3);
    const {min,max}=bands[state.band];
    rangeRead(t(['Dải','Band'])+' '+min+'–'+max+' Hz');
    scan(reading?fmt.format(reading.frequencyHz)+' Hz':'— Hz');
    updateBody(state,reading);
  }
  return {paint,view};
}

export const mountOpenPipe3D=api=>mountResonator(api,'open_pipe');
export const mountClosedPipe3D=api=>mountResonator(api,'closed_pipe');
export const mountHelmholtz3D=api=>mountResonator(api,'helmholtz');
