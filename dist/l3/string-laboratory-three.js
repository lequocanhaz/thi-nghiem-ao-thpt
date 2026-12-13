import {workshop} from './electrical-instruments-three.js?v=123';
import {stringFamilies,string_speedPractice,string_resonancePractice,string_boundaryPractice,bead_scatteringPractice,
  string_powerPractice} from './string-laboratory-practice.js?v=123';

const practices={string_speed:string_speedPractice,string_resonance:string_resonancePractice,
  string_boundary:string_boundaryPractice,bead_scattering:bead_scatteringPractice,string_power:string_powerPractice};
const bounded=(value,min,max)=>Math.max(min,Math.min(max,value));
const bell=(x,center,width)=>Math.exp(-(((x-center)/width)**2));

function mountString(api,id){
  const {getState,dispatch,tag,apparatus}=api;
  const {THREE,group,t,register,paints,box,cylinder,vector,groupAt,place,rack,meter,switchBlock}=workshop(api);
  const practice=practices[id], definition=stringFamilies[id], kind=definition.kind;
  const junction=kind==='junction'||kind==='bead', standing=kind==='standing';
  const left=-3.05,right=2.48,length=right-left,z=-.42,height=1.14;
  const view={position:[1.10,6.55,10.2],target:[0,.66,0]};
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  rack();
  for(const railZ of [.23,.62])box(group,paints.silver,[6.15,.09,.078],-.27,.22,railZ);
  for(let index=0;index<=10;index++)box(group,paints.blue,[.026,.058,index%5===0?.27:.15],left+length*index/10,.169,.72);
  const driver=groupAt(-3.44,.26,z);
  box(driver,paints.ink,[.92,.18,.86],0,.03,0);
  box(driver,paints.orange,[.81,.68,.76],0,.46,0);
  const axle=cylinder(driver,paints.silver,.11,.29,.43,.88,0);
  axle.rotation.z=Math.PI/2;
  cylinder(driver,paints.teal,.083,.10,-.2,.827,.11);
  register(driver,{id:'string-driver',up:()=>dispatch({type:'fit',part:'driver'})});
  tag?.(driver,()=>t(['Bộ rung','Vibrator']),{anchor:[0,.65,0]});
  const spool=groupAt(-3.18,.32,1.35);
  cylinder(spool,paints.ink,.32,.17,0,0,0);
  cylinder(spool,paints.orange,.24,.32,0,.19,0);
  cylinder(spool,paints.silver,.33,.096,0,.34,0);
  const wound=place(new THREE.TorusGeometry(.236,.037,8,28),paints.teal,spool,0,.32,0);
  wound.rotation.x=Math.PI/2;
  register(spool,{id:'string-strand',up:()=>dispatch({type:'fit',part:'strand'})});
  tag?.(spool,()=>getState().strand?'':t(['Cuộn dây','String spool']));
  const end=groupAt(3.35,.27,-1.6);
  box(end,paints.ink,[.71,.17,.69],0,.02,0);
  cylinder(end,paints.silver,.070,.65,0,.33,0);
  if(kind==='bead'){
    place(new THREE.SphereGeometry(.21,24,15),paints.purple,end,0,.87,0);
  }else if(kind==='junction'){
    box(end,paints.orange,[.38,.27,.32],0,.86,0);
    cylinder(end,paints.teal,.086,.42,0,.86,0).rotation.z=Math.PI/2;
  }else if(standing){
    box(end,paints.frame,[.48,.39,.46],0,.80,0);
    box(end,paints.orange,[.35,.12,.54],0,.98,0);
  }else{
    box(end,paints.terminal,[.53,.47,.50],0,.80,0);
    for(const x of [-.12,0,.12])box(end,paints.ink,[.033,.30,.024],x,.79,.26);
  }
  register(end,{id:'string-terminal',up:()=>dispatch({type:'fit',part:'terminal'})});
  tag?.(end,()=>t(kind==='bead'?['Hạt nặng','Bead']:kind==='junction'?['Mối nối','Junction']:
    standing?['Kẹp cố định','Fixed clamp']:['Đầu hấp thụ','Absorber']),{anchor:[0,.59,0]});
  const probe=groupAt(-1.60,.20,1.34);
  box(probe,paints.ink,[.52,.20,.54],0,.05,0);
  box(probe,paints.blue,[.45,.24,.46],0,.24,0);
  cylinder(probe,paints.silver,.05,.61,0,.51,0);
  const sensor=box(probe,paints.teal,[.31,.24,.45],0,.84,-.084);
  const beam=box(probe,paints.red,[.022,.021,.65],0,.80,-.43);
  const grip=box(probe,paints.teal,[.40,.26,.29],0,.35,.35);
  const anchor=groupAt((left+right)/2,.40,.42);
  box(anchor,paints.silver,[.034,.05,.27],0,-.19,0);
  register(anchor,{id:'string-midmark',up:()=>dispatch({type:'probe',value:50})});
  const plane=new THREE.Plane(vector(0,1,0),-.67);
  let preview=null,offset=0;
  const track=x=>bounded(Math.round(100*(x-left-offset)/length),0,100);
  const reset=()=>{preview=null;paint(getState());};
  const slide={plane,down(point){offset=point.x-probe.position.x;},
    move(point){
      const s=getState();
      if(s.detector&&s.phase!=='running'){preview=track(point.x);paint(s);}
    },
    cancel:reset,
    up(point,{moved}){
      if(!getState().detector)dispatch({type:'fit',part:'detector'});
      else if(moved)dispatch({type:'probe',value:track(point.x)});
      reset();
    },
  };
  register(grip,{id:'string-detector',...slide});
  register(sensor,{id:'string-probe-head',...slide});
  tag?.(probe,()=>t(['Đầu dò','Detector'])+(getState().detector?' · '+(preview??getState().probe)+' %':''),
    {priority:2,anchor:[0,.52,0]});
  const launch=switchBlock('string-launch',.28,1.85,[['Phát sóng','Send wave'],['Đang truyền','Sending']],
    ()=>dispatch({type:'launch'}),paints.terminal);
  const output=definition.columns[1];
  const display=meter('string-read',2.81,1.71,output.label,()=>dispatch({type:'read'}));
  const waveCount=66, waveGeometry=new THREE.CylinderGeometry(.023,.023,1,8);
  const wire=Array.from({length:waveCount},(_,index)=>place(waveGeometry,
    junction&&index>=waveCount/2?paints.teal:paints.orange,group,0,height,z));
  const up=vector(0,1,0), segmentAxis=vector(0,1,0);
  function sampleDisplacement(s,fraction,progress,data){
    if(s.phase==='ready')return 0;
    if(standing)return .21*Math.sin(s.mode*Math.PI*fraction)*Math.cos(12*progress);
    if(kind==='travel'){
      const center=progress*s.probe/100;
      return .23*bell(fraction,center,.05);
    }
    if(kind==='power'){
      const front=Math.min(1,1.25*progress);
      return fraction<front ? .024*data.amplitude*Math.sin(8*Math.PI*(fraction-front)/data.wavelength) : 0;
    }
    const before=progress<=.43, middle=.5;
    if(before){
      const center=.55*progress/.43-.05;
      const carrier=kind==='bead'?Math.cos(2*Math.PI*(fraction-center)/.091):1;
      return fraction<=middle?.23*carrier*bell(fraction,center,.041):0;
    }
    const portion=(progress-.43)/.57;
    const reflectedCenter=middle-portion*.42;
    const reflected=kind==='bead'?Math.sqrt(data.reflectedPower)*
      Math.cos(2*Math.PI*(fraction-reflectedCenter)/.091+data.phase*Math.PI/180):data.reflection;
    if(fraction<=middle)return .23*reflected*bell(fraction,reflectedCenter,.047);
    const delay=kind==='junction'?bounded(data.speed2/data.speed1,.35,2):1;
    return .23*data.amplitudeT*bell(fraction,middle+portion*.41*delay,.047*delay);
  }
  function paint(s){
    const haveSignal=s.phase==='arrived'||s.phase==='sampled';
    const progress=haveSignal?1:s.phase==='running'?apparatus?.progress?.()??0:0;
    const data=practice.observe(s);
    driver.position.set(s.driver?left-.39:-3.46,.26,s.driver?z:-1.69);
    spool.position.z=s.strand?-1.83:1.35;
    end.position.set(s.terminal?(junction?(left+right)/2:right):3.35,.27,s.terminal?z:-1.56);
    const p=preview??s.probe;
    probe.position.set(s.detector?left+length*p/100:-1.58,s.detector?.27:.20,s.detector?.42:1.31);
    beam.visible=s.detector&&s.phase!=='ready';
    sensor.material=haveSignal?paints.teal:paints.blue;
    let y0=height+sampleDisplacement(s,0,progress,data);
    const dx=length/waveCount;
    for(const [index,part] of wire.entries()){
      const y1=height+sampleDisplacement(s,(index+1)/waveCount,progress,data);
      part.visible=s.strand&&(!junction||index<waveCount/2||s.terminal);
      part.position.set(left+(index+.50)*dx,(y0+y1)/2,z);
      part.scale.y=Math.hypot(dx,y1-y0);
      part.quaternion.setFromUnitVectors(up,segmentAxis.set(dx,y1-y0,0).normalize());
      y0=y1;
    }
    launch(s.phase==='running');
    const row=practice.measure(s);
    display(row?number.format(row[output.key])+(output.unit?' '+output.unit:''):'—');
  }
  return {paint,view,frame(){const s=getState();if(s.phase!=='running')return false;paint(s);return true;}};
}

export const mountStringSpeed3D=api=>mountString(api,'string_speed');
export const mountStringResonance3D=api=>mountString(api,'string_resonance');
export const mountStringBoundary3D=api=>mountString(api,'string_boundary');
export const mountBeadScattering3D=api=>mountString(api,'bead_scattering');
export const mountStringPower3D=api=>mountString(api,'string_power');
