import {workshop} from './electrical-instruments-three.js?v=104';
import {molecularProtocols,kineticPractice,maxwell_distributionPractice,two_level_boltzmannPractice,brownian_motionPractice}
  from './molecular-cell-practice.js?v=119';

const models={kinetic:kineticPractice,maxwell_distribution:maxwell_distributionPractice,
  two_level_boltzmann:two_level_boltzmannPractice,brownian_motion:brownian_motionPractice};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const triangle=v=>1-Math.abs(((v%2)+2)%2-1);

function mountCell(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,label,meter,rack,switchBlock}=workshop(api);
  const model=models[id],def=molecularProtocols[id],brown=id==='brownian_motion',maxwell=id==='maxwell_distribution';
  const levels=id==='two_level_boltzmann';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const metric=def.columns[1],plane=new THREE.Plane(vector(0,1,0),-.47), parts=new Map();
  const short=levels?['Mức trên','Upper level']:brown?['Độ dời²','Displacement²']:maxwell?['Mật độ','Density']:['Động năng','Energy'];
  rack();
  const report=meter('molecule-read',2.93,1.96,short,()=>dispatch({type:'read'}));
  const start=switchBlock('molecule-start',-3.15,1.91,brown?[['Theo dõi','Track'],['Đang đo','Tracking']]:
    [['Gia nhiệt','Heat'],['Cân bằng…','Settling…']],()=>dispatch({type:'start'}),paints.teal);
  const focus=brown?switchBlock('molecule-focus',-3.13,.88,[['Đặt gốc','Origin'],['Đã đặt gốc','Origin set']],
    ()=>dispatch({type:'focus'}),paints.orange):()=>{};
  const destinations={gas:[-2.84,-.76],heater:[-2.54,.28],velocity:[2.65,-1.52],spectrum:[2.59,-1.52],
    cell:[-2.78,-.81],sample:[-.58,-1.10],microscope:[-2.48,-1.0],tracker:[2.70,-1.37]};
  const shelves={gas:[-3.16,-2.02],heater:[-3.41,-.44],velocity:[3.23,-.58],spectrum:[3.33,-.54],
    cell:[-3.26,-2],sample:[-1.78,-1.96],microscope:[-3.34,-1.90],tracker:[3.31,-.64]};
  const marks={gas:'G',heater:'T',velocity:'v',spectrum:'ƒ',cell:'ΔE',sample:'S',microscope:'M',tracker:'xy'};
  for(const part of def.parts){
    const target=destinations[part], placeBase=groupAt(target[0],.19,target[1]);
    const docking=box(placeBase,paints.terminal,[.79,.07,.58],0,.07,0);
    label(placeBase,0,.118,.07,.59,.27,{ink:'#254357'})(marks[part]);
    register(docking,{id:'molecule-slot-'+part});
    const item=groupAt(0,.19,0);
    if(['gas','cell'].includes(part)){
      cylinder(item,paints.ink,.23,.66,0,.39,0).rotation.x=Math.PI/2;
      cylinder(item,paints.copper,.24,.48,0,.39,0).rotation.x=Math.PI/2;
      cylinder(item,paints.terminal,.2,.12,0,.39,-.40).rotation.x=Math.PI/2;
    }else if(part==='microscope'){
      box(item,paints.ink,[.78,.13,.64],0,.09,0);
      box(item,paints.silver,[.18,.78,.22],-.24,.49,-.13);
      box(item,paints.silver,[.56,.12,.23],.01,.89,-.13);
      cylinder(item,paints.purple,.16,.46,.23,.64,.03);
      cylinder(item,paints.terminal,.12,.07,.23,.37,.03);
    }else if(part==='sample'){
      box(item,paints.silver,[.86,.11,.55],0,.12,0);
      box(item,paints.terminal,[.64,.07,.40],0,.214,0);
      cylinder(item,paints.purple,.13,.035,0,.258,0);
    }else{
      box(item,paints.ink,[.96,.46,.66],0,.28,0);
      box(item,part==='heater'?paints.copper:paints.purple,[.78,.31,.11],0,.33,.369);
      cylinder(item,paints.silver,.08,.12,-.19,.54,-.06);
      cylinder(item,paints.silver,.08,.12,.19,.54,-.06);
    }
    const grip=box(item,paints.orange,[.49,.17,.23],0,.28,.39);
    const badge=label(item,0,.372,.396,.42,.18,{ink:'#12354b'});
    badge(marks[part]);
    function park(s){
      const fitted=s.parts[part], position=fitted?target:shelves[part];
      item.position.set(position[0],.19,position[1]);
      placeBase.visible=!fitted;
      grip.material=fitted?paints.terminal:paints.orange;
    }
    parts.set(part,park);
    register(grip,{id:'molecule-part-'+part,plane,move(p){
      item.position.set(p.x,.19,p.z-.39);requestRender();
    },cancel(){park(getState());},up(p,{moved}){
      const s=getState(), [x,z]=s.parts[part]?shelves[part]:target;
      if(moved)dispatch(Math.hypot(p.x-x,p.z-.39-z)<.85?{type:'fit',part}:{type:'miss'});
      park(getState());
    }});
  }

  const field=def.fields.find(f=>f.key===(brown?'t':maxwell?'speed':id==='kinetic'?'temp':'temperature'));
  const base=groupAt(-.05,.22,1.92),railRange=1.02,range=field.max-field.min;
  box(base,paints.ink,[2.25,.13,.47],0,.09,0);
  box(base,paints.silver,[2.07,.065,.105],0,.158,0);
  const knob=box(base,paints.teal,[.34,.23,.38],0,.25,0);
  const knobValue=label(base,0,.16,-.32,2.20,.23,{ink:'#f6fbff'});
  const fraction=v=>(v-field.min)/range;
  const physical=p=>Math.round(field.min+range*clamp((p.x-base.position.x+railRange)/(2*railRange),0,1));
  const placeKnob=n=>{knob.position.x=-railRange+2*railRange*fraction(n);};
  register(knob,{id:'molecule-adjust',plane,move(p){placeKnob(physical(p));requestRender();},cancel(){placeKnob(getState()[field.key]);},
    up(p,{moved}){
      if(moved)dispatch({type:'adjust',key:field.key,value:physical(p)});
      placeKnob(getState()[field.key]);
    }});
  tag?.(knob,()=>t(field.label)+' · '+fmt.format(getState()[field.key]/field.divisor)+' '+field.unit,
    {priority:1,anchor:[0,.43,0]});

  const panel=groupAt(.10,.21,-.78);
  box(panel,paints.frame,[4.50,.20,2.46],0,.09,0);
  box(panel,paints.ink,[4.29,.09,2.26],0,.226,0);
  const water=new THREE.MeshStandardMaterial({color:brown?0x49c3d4:0x59abc9,roughness:.24,transparent:true,opacity:.22,depthWrite:false});
  if(brown||levels||maxwell)box(panel,water,[4.20,.035,2.11],0,.278,0);
  const panelLine=(color,length=72)=>{
    const geometry=new THREE.BufferGeometry();
    const attribute=new THREE.BufferAttribute(new Float32Array(length*3),3);
    geometry.setAttribute('position',attribute);
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,toneMapped:false}));
    line.frustumCulled=false;
    panel.add(line);
    return {geometry,attribute,line,length};
  };
  let renderPanel=()=>{}, updatePanel=()=>{};
  if(brown){
    const trace=panelLine(0x8ffae7);
    const tracer=place(new THREE.SphereGeometry(.106,22,16),paints.orange,panel,0,.354,0);
    let latest='';
    const point=(s,t)=>model.observe(s,{t});
    updatePanel=s=>{
      const signature=s.seed+':'+s.diffusion;
      if(latest===signature)return;
      latest=signature;
      for(let i=0;i<trace.length;i++){
        const p=point(s,10*i/(trace.length-1));
        trace.attribute.setXYZ(i,1.92*Math.tanh(p.x*.105),.314,.94*Math.tanh(p.y*.125));
      }
      trace.attribute.needsUpdate=true;
    };
    renderPanel=(s,q)=>{
      trace.line.visible=s.mode!=='idle';
      tracer.visible=s.parts.sample;
      const n=s.mode==='idle'?0:s.mode==='running'?q:s.t/100;
      const p=point(s,10*n);
      trace.geometry.setDrawRange(0,Math.ceil(1+n*(trace.length-1)));
      tracer.position.set(1.92*Math.tanh(p.x*.105),.385,.94*Math.tanh(p.y*.125));
    };
  }else if(maxwell){
    const curve=panelLine(0x8bf0d5,101);
    const sight=box(panel,paints.orange,[.055,.045,1.89],0,.334,0);
    let last='';
    updatePanel=s=>{
      const signature=s.temperature+':'+s.molarMass;
      if(last===signature)return;
      last=signature;
      const top=model.observe(s).mostProbable;
      const peak=model.observe(s,{speed:top}).density;
      for(let i=0;i<curve.length;i++){
        const f=model.observe(s,{speed:i*20}).density/peak;
        curve.attribute.setXYZ(i,-2+4*i/100,.328,.92-1.80*f);
      }
      curve.attribute.needsUpdate=true;
    };
    renderPanel=s=>{
      curve.line.visible=s.mode!=='idle';sight.visible=s.mode==='complete';
      sight.position.x=-2+4*s.speed/2000;
    };
  }else{
    const geometry=new THREE.SphereGeometry(.072,16,12);
    const count=levels?28:38;
    const particles=Array.from({length:count},(_,i)=>place(geometry,i%2?paints.orange:paints.terminal,panel,0,.39,0));
    if(levels){
      for(const z of [-.63,.64])box(panel,paints.silver,[4.08,.042,.077],0,.302,z);
      label(panel,-1.95,.313,-.89,.36,.19,{ink:'#dbeaf5'})('E₂');
      label(panel,-1.95,.316,.32,.36,.19,{ink:'#dbeaf5'})('E₁');
    }
    renderPanel=(s,p,elapsed)=>{
      const q=model.observe(s);
      const speed=levels?0:q.rms/560;
      const fraction=levels?q.upper*(s.mode==='running'?p:1):0;
      for(const [i,particle] of particles.entries()){
        particle.visible=s.parts[levels?'cell':'gas'];
        if(levels){
          const upper=i<count*fraction;
          particle.position.set(-1.84+3.68*(i%14)/13,.372+(i>=14?.106:0),upper?-.61:.67);
          particle.material=upper?paints.orange:paints.teal;
        }else{
          const step=elapsed*speed*(s.mode==='idle'?.21:1);
          particle.position.set(-2+4*triangle(i*.317+step*(.16+i%5*.022)),
            .42+.34*triangle(i*.535+step*(.05+i%7*.020)),-.96+1.92*triangle(i*.437+step*(.12+i%3*.029)));
        }
      }
    };
  }

  let runAt=0;
  function paint(s){
    if(s.mode==='running'&&!runAt)runAt=performance.now();
    if(s.mode!=='running')runAt=0;
    for(const mount of parts.values())mount(s);
    placeKnob(s[field.key]);
    knobValue(fmt.format(s[field.key]/field.divisor)+' '+field.unit);
    start(s.mode==='running');
    focus(s.focus);
    updatePanel(s);
    renderPanel(s,0,0);
    const row=model.measure(s);
    report(row?fmt.format(row[metric.key])+(metric.unit?' '+metric.unit:''):'—');
  }
  function frame(){
    const s=getState(),elapsed=performance.now()/1000,progress=s.mode==='running'?clamp((performance.now()-runAt)/1700,0,1):1;
    if(s.mode==='running'||id==='kinetic'&&s.parts.gas){
      renderPanel(s,progress,elapsed);
      return true;
    }
    return false;
  }
  return {paint,frame,view:{position:[1.07,7.68,10.52],target:[0,.53,-.09]}};
}

export const mountMolecularKinetic3D=api=>mountCell(api,'kinetic');
export const mountMaxwellDistribution3D=api=>mountCell(api,'maxwell_distribution');
export const mountBoltzmannLevels3D=api=>mountCell(api,'two_level_boltzmann');
export const mountBrownianTracker3D=api=>mountCell(api,'brownian_motion');
