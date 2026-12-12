import {workshop} from './electrical-instruments-three.js?v=104';
import {oscillatorProtocols,dampedPractice,resonancePractice,spring_periodPractice,oscillator_energyPractice,
  phase_differencePractice,resonance_powerPractice} from './oscillator-station-practice.js?v=116';

const models={damped:dampedPractice,resonance:resonancePractice,spring_period:spring_periodPractice,
  oscillator_energy:oscillator_energyPractice,phase_difference:phase_differencePractice,resonance_power:resonance_powerPractice};
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));

function mountStation(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,label,meter,rack,switchBlock}=workshop(api);
  const model=models[id],def=oscillatorProtocols[id],release=def.mode==='release',dual=id==='phase_difference';
  const clock=id==='spring_period',scrub=Object.hasOwn(def,'duration')&&!clock;
  const yPlane=new THREE.Plane(vector(0,1,0),-.51), center=.60, rear=-.81;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const meters=def.columns[1], components=new Map();
  const sourcePositions={spring:[-2.49,rear],mass:[center,rear],second:[center,.29],damper:[-1.75,.24],
    driver:[-3.15,rear],sensor:[2.55,-.93],gate:[center,-.15],power:[2.60,-.84]};
  const shelves={spring:[-3.11,-1.97],mass:[2.77,-1.91],second:[3.04,.25],damper:[-3.55,.18],
    driver:[-1.15,-1.99],sensor:[3.17,-1.97],gate:[3.17,-1.91],power:[3.03,-1.92]};
  const marks={spring:'k',mass:'m',second:'m₂',damper:'b',driver:'~',sensor:'x',gate:'T',power:'F · v'};
  rack();
  const start=switchBlock('station-start',-3.15,1.94,release?[['Thả xe','Release'],['Đang chạy','Running']]:
    [['Chạy','Start'],['Đang chạy','Running']],()=>dispatch({type:'start'}),paints.teal);
  const meterLabel=id==='resonance'?['Biên độ','Amplitude']:id==='resonance_power'?['Công suất','Power']:meters.label;
  const input=meter('station-read',2.87,1.96,meterLabel,()=>dispatch({type:'read'}));
  for(const z of dual?[rear,.29]:[rear]){
    box(group,paints.ink,[6.17,.10,.86],-.25,.19,z);
    for(const side of [-1,1])box(group,paints.silver,[6.02,.075,.083],-.25,.265,z+side*.27);
    for(let i=0;i<=16;i++)box(group,paints.terminal,[.025,.024,i%4?.08:.16],-3+i*.30,.28,z+.40);
  }
  const tubeGeometry=new THREE.CylinderGeometry(.031,.031,1,10);
  const segments=[];
  for(let i=0;i<84;i++){
    const segment=new THREE.Mesh(tubeGeometry,paints.copper);
    group.add(segment);
    segments.push(segment);
  }
  const axis=vector(0,1,0),step=vector(0,0,0);
  function wire(fitted,x){
    const left=-2.55,right=x-.49,width=right-left;
    for(let i=0;i<segments.length;i++){
      const segment=segments[i];
      segment.visible=fitted;
      if(!fitted)continue;
      const u=i/segments.length,v=(i+1)/segments.length;
      const a=vector(left+width*u,.50+.14*Math.cos(48*Math.PI*u/2),rear+.14*Math.sin(48*Math.PI*u/2));
      const b=vector(left+width*v,.50+.14*Math.cos(48*Math.PI*v/2),rear+.14*Math.sin(48*Math.PI*v/2));
      step.subVectors(b,a);
      segment.position.copy(a).addScaledVector(step,.5);
      segment.scale.y=step.length()*1.05;
      segment.quaternion.setFromUnitVectors(axis,step.normalize());
    }
  }
  function buildHardware(part,assembly){
    if(part==='mass'||part==='second'){
      box(assembly,part==='mass'?paints.teal:paints.purple,[.90,.32,.63],0,.18,0);
      for(const x of [-.29,.29])for(const z of [-.29,.29]){
        const wheel=cylinder(assembly,paints.ink,.13,.092,x,.091,z);
        wheel.rotation.x=Math.PI/2;
      }
      cylinder(assembly,paints.copper,.24,.16,0,.43,0);
    }else if(part==='gate'){
      for(const x of [-.26,.26])box(assembly,paints.purple,[.15,.65,.19],x,.36,.11);
      box(assembly,paints.purple,[.65,.14,.19],0,.70,.11);
    }else if(part==='damper'){
      cylinder(assembly,paints.ink,.17,.72,-.10,.32,.09).rotation.z=Math.PI/2;
      cylinder(assembly,paints.silver,.08,.64,.42,.32,.09).rotation.z=Math.PI/2;
    }else if(part==='spring'){
      box(assembly,paints.shell,[.42,.52,.59],-.19,.29,0);
      for(let i=0;i<6;i++)cylinder(assembly,paints.copper,.13,.042,.05+i*.056,.44,0).rotation.z=Math.PI/2;
    }else{
      box(assembly,paints.ink,[.86,.54,.70],0,.30,0);
      box(assembly,part==='driver'?paints.teal:paints.purple,[.68,.36,.12],0,.32,.37);
      for(const x of [-.20,.20])cylinder(assembly,paints.silver,.065,.07,x,.605,0);
    }
  }
  let started=0;
  function ghost(part,s){
    const [x,z]=sourcePositions[part];
    return [part==='gate'&&!s.gate?x+.76:x,z];
  }
  function placeInstrument(part,s,xOverride){
    const {assembly,grip,slot}=components.get(part);
    const [x,z]=s.fitted[part]?ghost(part,s):shelves[part];
    assembly.position.set(xOverride??x,.23,z);
    slot.position.set(ghost(part,s)[0],.181,ghost(part,s)[1]);
    slot.visible=!s.fitted[part];
    grip.material=s.fitted[part]?paints.terminal:paints.orange;
  }
  for(const part of def.parts){
    const slot=groupAt(0,.18,0);
    const guide=box(slot,paints.teal,[.83,.077,.46],0,.086,.025);
    label(slot,0,.135,.06,.64,.25,{ink:'#173649'})(marks[part]);
    register(guide,{id:'station-slot-'+part});
    const assembly=groupAt(0,.23,0);
    buildHardware(part,assembly);
    const grip=box(assembly,paints.orange,[.52,.16,.21],0,.28,.36);
    label(assembly,0,.365,.368,.43,.16,{ink:'#153244'})(marks[part]);
    components.set(part,{assembly,grip,slot});
    register(grip,{id:'station-part-'+part,plane:yPlane,move(p){
      assembly.position.set(p.x,.23,p.z-.36);
      requestRender();
    },cancel(){paint(getState());},up(p,{moved}){
      const s=getState(), [x,z]=ghost(part,s);
      if(!moved&&part==='gate'&&s.fitted.gate)dispatch({type:'gate'});
      if(moved){
        if(part==='mass'&&s.fitted.mass&&release){
          const [min,max]=def.range;
          dispatch({type:'pull',value:Math.round(min+(max-min)*clamp((p.x-center)/1.31,0,1))});
        }else{
          const mounted=Math.hypot(p.x-x,p.z-.36-z)<.92;
          const stored=Math.hypot(p.x-shelves[part][0],p.z-.36-shelves[part][1])<1;
          if(mounted&&!s.fitted[part])dispatch({type:'fit',part,value:true});
          else if(stored&&s.fitted[part])dispatch({type:'fit',part,value:false});
          else dispatch({type:'miss'});
        }
      }
      paint(getState());
    }});
  }
  const setting=scrub?null:def.controls[0], handle=groupAt(-.06,.28,1.90), railX=.07, half=1.11;
  box(group,paints.ink,[2.41,.115,.51],railX,.26,1.90);
  box(group,paints.silver,[2.17,.047,.091],railX,.317,1.90);
  box(handle,paints.orange,[.38,.23,.37],0,.23,0);
  const knobPlane=new THREE.Plane(vector(0,1,0),-.51);
  const key=scrub?'cursor':setting.key;
  const low=scrub?0:setting.min,high=scrub?100:setting.max;
  const dial=n=>railX-half+2*half*(n-low)/(high-low);
  const knobLabel=label(group,railX,.229,1.47,2.45,.30,{ink:'#fff'});
  const knobDuration=(s,n)=>scrub?fmt.format(model.span(s)*n/100)+' s':fmt.format(n/setting.divisor)+' '+setting.unit;
  register(handle,{id:'station-dial',plane:knobPlane,move(p){
    handle.position.x=clamp(p.x,railX-half,railX+half);
    requestRender();
  },cancel(){paint(getState());},up(p,{moved}){
    const ratio=clamp((p.x-railX+half)/(2*half),0,1);
    if(moved)dispatch({type:scrub?'cursor':'setting',key,value:Math.round(low+ratio*(high-low))});
    paint(getState());
  }});
  tag?.(handle,()=>t(scrub?['Thời điểm','Time']:setting.label)+' · '+knobDuration(getState(),getState()[key]),
    {priority:1,anchor:[0,.43,0]});

  const meterBars=id==='oscillator_energy'?[0,1].map((i)=>{
    const base=groupAt(1.04+i*.51,.18,.84);
    box(base,paints.ink,[.39,.15,1.13],0,.12,0);
    return box(base,i?paints.orange:paints.teal,[.27,.04,.91],0,.211,0);
  }):[];
  function movement(s,progress){
    const q=model.observe(s,progress);
    const a=release?(Math.max(.001,s.pull)/(def.range[3])):.20;
    let motion=0,second=0;
    if(id==='spring_period'){
      motion=.83*Math.cos(2*Math.PI*q.t/q.period)*Math.min(1,s.pull/90);
    }else if(id==='resonance_power'){
      const frequency=s.frequency/100, lag=Math.atan2(s.damping/10*2*Math.PI*frequency,40-(2*Math.PI*frequency)**2);
      motion=Math.min(.95,q.amplitude*8)*Math.cos(2*Math.PI*frequency*q.t-lag);
    }else if(dual){
      motion=q.x1*1.15;
      second=q.x2*1.15;
    }else motion=release?.86*q.x/a:clamp(q.x*6,-1.08,1.08);
    if(s.mode==='idle'){
      motion=release?clamp(s.pull/def.range[1],0,1)*1.03:0;
      second=0;
    }
    if(s.fitted.mass)placeInstrument('mass',s,center+clamp(motion,-1.15,1.15));
    if(dual&&s.fitted.second)placeInstrument('second',s,center+clamp(second,-1.15,1.15));
    wire(Boolean(s.fitted.spring),s.fitted.mass?center+clamp(motion,-1.15,1.15):center);
    if(meterBars.length){
      const total=s.mode==='idle'?1:Math.max(1e-12,q.total);
      for(const [i,rate] of [q.kinetic/total,q.potential/total].entries()){
        meterBars[i].scale.z=.91*clamp(rate,0,1);
        meterBars[i].position.z=.45-meterBars[i].scale.z/2;
      }
    }
  }
  function paint(s){
    if(s.mode==='running'&&!started)started=performance.now();
    if(s.mode!=='running')started=0;
    for(const part of def.parts)placeInstrument(part,s);
    movement(s,s.cursor/100);
    handle.position.x=dial(s[key]);
    knobLabel(knobDuration(s,s[key]));
    start(s.mode==='running');
    const result=model.measure(s);
    input(result?fmt.format(result[meters.key])+' '+meters.unit:'—');
  }
  function frame(){
    const s=getState();
    if(s.mode!=='running')return false;
    movement(s,clamp((performance.now()-started)/1800,0,1));
    return true;
  }
  return {paint,frame,view:{position:[1.1,7.9,10.1],target:[0,.43,-.02]}};
}

export const mountDampedCart3D=api=>mountStation(api,'damped');
export const mountForcedResonance3D=api=>mountStation(api,'resonance');
export const mountSpringPeriod3D=api=>mountStation(api,'spring_period');
export const mountOscillationEnergy3D=api=>mountStation(api,'oscillator_energy');
export const mountPhaseDifference3D=api=>mountStation(api,'phase_difference');
export const mountResonancePower3D=api=>mountStation(api,'resonance_power');
