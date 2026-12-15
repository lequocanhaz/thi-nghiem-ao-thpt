import * as T from '../vendor/three.module.min.js';
import {parts,displacement,model,times} from './travel-model.js?v=153';
import {mediumView,scope,backdrop,xAt,scale,level,colors} from './travel-display.js?v=153';

export function makeBench(root,k,en){
  const {group,mesh,box,cyl,ring,wire,paint,flat,label,screen,shadow,foot,panel,text,
    navy,blue,dark,white,silver,chrome,gold,orange,red,bolt,plug,fmt}=k;
  const pi=Math.PI, graphite=paint(0x243949,.5,.48);
  const rail=group(root),driver=group(root),absorber=group(root),medium=group(root),cable=group(root);
  const hardware={rail,driver,absorber,medium,cable};
  const trace=scope(root,k),grid=backdrop(root,k,en),wave=mediumView(medium,k);
  const word=(v,e)=>en?e:v;
  const anchors={
    rail:[0,.58,1.24],driver:[-6.23,2.4,.52],absorber:[6.23,2.4,.52],
    medium:[0,level,0],cable:[-6.748,1.218,1.657],
    a:[xAt(50),1.52,.91],b:[xAt(200),1.52,.91],
    play:[6.19,.645,1.37],frequency:[-4.47,.632,1.428]
  };
  // Installed coordinates are the neutral pose. Loose modules occupy
  // individual spaces on the worktop, with the ruler facing the student.
  const loose={rail:[0,0,1.05],driver:[-1.39,-1.065,1.1],absorber:[1.39,-1.065,1.1],
    medium:[0,-2.28,3.18],cable:[.08,-1.13,2.44],a:[1.34,-1.049,4.07],b:[.46,-1.049,4.07]};
  shadow(rail,0,0,17.26,4.61);
  for(const x of [-6.17,0,6.17])for(const z of [-.65,.8])foot(rail,x,z);
  box(rail,navy,0,.22,.06,13.52,.21,2.21,.077);
  box(rail,silver,0,.63,.05,13.46,.82,2.18,.086);
  box(rail,blue,0,.56,1.094,13.53,.79,.218,.083);
  box(rail,navy,0,.596,1.205,12.98,.687,.084,.053);
  box(rail,silver,0,1.026,0,13.42,.087,2.21);
  for(const x of [-6.61,6.61]){
    box(rail,blue,x,.627,.02,.314,1.01,2.354,.097);
    for(const y of [.369,.832])bolt(rail,x,y,1.242);
  }
  for(const z of [.32,.71])cyl(rail,chrome,0,1.233,z,.055,11.68,'x');
  box(rail,white,0,1.201,1.044,11.48,.446,.139);
  const rule=panel(rail,0,1.2,1.119,11.45,.43,3584);
  rule.update((g,W,H)=>{
    g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
    for(let i=0;i<=300;i++){
      const pin=W*(.5+xAt(i)/11.45);
      g.fillStyle='#1d3d60';g.fillRect(pin,0,i%5?2:4,H*(i%5?.162:i%25?.268:.39));
      if(i%25===0)text(g,''+i,pin,H*.698,H*.493,'#112c52',W*.025);
    }
  });
  label(rail,5.954,1.232,1.122,.486,.235,'cm','#0459a2','#ffffff',.86);
  // Separate the signal generator, the three timers and the trigger key.
  const frequency=screen(rail,-5.571,.631,1.264,1.221,.405,'#90ffea','#073c6e');
  const knob=group(rail,-4.47,.632,1.264);
  for(let i=-5;i<=5;i++){
    const angle=i*.45;
    box(rail,white,-4.47+Math.sin(angle)*.355,.612+Math.cos(angle)*.31,1.251,.019,.047,.01).rotation.z=-angle;
  }
  cyl(knob,chrome,0,0,.072,.253,.112,'z');
  cyl(knob,dark,0,0,.145,.223,.114,'z');
  box(knob,orange,0,.145,.211,.047,.126,.021);
  const displays=[[-2.847,'AB','m','#d2f8ff'],[-.418,'Δt','s','#88ffdc'],[2.018,'v','m/s','#ffdc65'],[4.464,'λ','m','#fbfdff']]
    .map(([x,s,u,color])=>{
      label(rail,x-.894,.624,1.25,.422,.318,s,null,'#ffffff',.824);
      label(rail,x+.929,.608,1.25,.456,.266,u,null,'#ffffff',.844);
      return screen(rail,x,.622,1.268,1.283,.412,color,'#062f5f');
    });
  const keyLight=paint(0x00bf70,.15,.24,{emissive:0x00704a});
  cyl(rail,silver,6.158,.633,1.268,.294,.123,'z');
  cyl(rail,keyLight,6.158,.633,1.366,.254,.138,'z');
  const key=panel(rail,6.158,.633,1.439,.395,.395,192,192,true);
  let trigger;
  function playIcon(active){
    if(active===trigger)return;
    trigger=active;
    key.update(g=>{
      g.fillStyle='#ffffff';
      if(active){g.fillRect(46,42,33,110);g.fillRect(113,42,33,110)}
      else{g.beginPath();g.moveTo(53,31);g.lineTo(167,95);g.lineTo(53,162);g.fill()}
    });
  }

  // Electrodynamic driver and an ideal matched damper. Both eyelets
  // follow the end particles, including longitudinal motion on the guide.
  const ends=[driver,absorber].map((p,j)=>{
    const sign=j?1:-1, x=6.195*sign;
    box(p,navy,x,1.188,.025,1.161,.239,1.649,.066);
    box(p,blue,x,2.419,-.08,1.106,2.367,1.231,.113);
    box(p,silver,x,2.457,.55,1.07,2.276,.105,.052);
    box(p,white,x,2.457,.615,1.008,2.17,.08,.04);
    box(p,navy,x,3.557,-.057,1.118,.183,1.349);
    label(p,x,3.292,.659,.912,.213,j?word('HẤP THỤ','DAMPER'):word('NGUỒN','DRIVER'),'#005baf','white',.694);
    for(let i=-1;i<=1;i++)box(p,graphite,x+i*.219,3.65,-.037,.086,.015,.806);
    for(const h of [1.516,3.479])for(const dx of [-.377,.377])bolt(p,x+dx,h,.656);
    for(let i=0;i<6;i++)box(p,dark,x+sign*.553,1.856+i*.128,-.11,.015,.049,.74);
    box(p,navy,x,level,.69,.769,1.143,.088);
    for(let i=-2;i<=2;i++)box(p,silver,x+.317,level+i*.169,.743,.104,.017,.015);
    const slider=group(p,0,level,0);
    cyl(slider,chrome,x-sign*.356,0,0,.067,.649,'x');
    cyl(slider,gold,x-sign*.593,0,0,.103,.156,'x');
    cyl(slider,chrome,x,0,.733,.146,.115,'z');
    cyl(slider,j?navy:orange,x,0,.802,.097,.042,'z');
    ring(slider,gold,x-sign*.639,0,0,.096,.028,true);
    slider.traverse(o=>{o.castShadow=false});
    if(j){
      label(p,x,1.757,.678,.819,.241,fmt(3,2)+' m',null,'#163d65',.806);
    }
    return slider;
  });
  // The unplugged lead lies flat with both connectors side by side.
  const connected=group(cable),looseLead=group(cable,...anchors.cable);
  wire(looseLead,red,[[.46,0,-.244],[.13,0,-.527],[-.44,0,-.604],
    [-.866,0,-.198],[-.788,0,.278],[-.276,0,.504],[.43,0,.196]],.049);
  for(const z of [-.244,.196]){
    cyl(looseLead,red,.573,0,z,.089,.401,'x');
    cyl(looseLead,gold,.862,0,z,.043,.185,'x');
    for(let i=0;i<3;i++)ring(looseLead,red,.435+i*.052,0,z,.089,.012).rotation.z=pi/2;
  }
  const socket=(p,x,y,z)=>{
    cyl(p,chrome,x,y,z,.181,.114,'z');
    cyl(p,dark,x,y,z+.079,.139,.076,'z');
    cyl(p,gold,x,y,z+.121,.067,.011,'z');
    plug(connected,red,x,y,z+.107);
  };
  socket(driver,-6.189,1.817,.705);
  socket(rail,-5.93,1.219,1.044);
  wire(connected,red,[[-6.189,1.817,1.077],[-6.26,1.642,1.494],[-6.748,1.218,1.657],
    [-6.554,.957,1.752],[-5.976,1.102,1.616],[-5.93,1.219,1.416]],.049);
  // Probe shoes straddle the rail. The coloured bead is an optical
  // marker, the rigid carriage always indicates the rest coordinate.
  const probes=['a','b'].map((id,i)=>{
    const x=anchors[id][0],frame=hardware[id]=group(root),p=group(frame,x,0,0);
    const color=paint(colors[i],.13,.27,{emissive:colors[i],emissiveIntensity:.2});
    box(p,navy,0,1.212,.541,.478,.324,.774,.075);
    box(p,color,0,1.473,.50,.575,.214,.557,.074);
    cyl(p,silver,0,1.595,.781,.303,.177,'z');
    cyl(p,color,0,1.595,.899,.279,.101,'z');
    label(p,0,1.595,.953,.396,.384,id.toUpperCase(),null,'white',.93);
    cyl(p,dark,0,1.637,.243,.177,.176);
    ring(p,chrome,0,1.731,.243,.151,.027);
    cyl(p,color,0,1.736,.243,.148,.015);
    const laser=flat(i?0xff9654:0x66ffee,{transparent:true,opacity:.83,depthWrite:false});
    const beam=cyl(p,laser,0,2.17,.18,.014,.83);
    const indicator=mesh(p,new T.ConeGeometry(.078,.139,12),color,0,1.354,1.179);
    indicator.rotation.z=pi;
    return (s,t)=>{
      const cm=s[id];
      p.position.x=xAt(cm);anchors[id][0]=p.position.x;
      const spring=s.mode==='spring',u=scale*displacement(s,cm/100,t);
      const dx=spring?u:0,dy=level+(spring?0:6*u)-1.754,dz=(spring?.30:.04)-.243;
      beam.visible=s.step>5+i;
      beam.position.set(dx/2,1.754+dy/2,.243+dz/2);
      beam.scale.y=Math.hypot(dx,dy,dz);
      beam.rotation.set(Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz)));
    };
  });
  // Link the metal assembly to its scale without casting frozen shadows
  // from the moving parts; shaft and optical markers are dynamic.
  const flash=flat(0xffac05,{depthTest:false,transparent:true});
  const target=ring(root,flash,0,0,0,.287,.045,true);
  target.renderOrder=11;target.visible=false;
  const clamp=T.MathUtils.clamp;
  function change(s,t,paused){
    const final=s.phase==='captured',tm=times(s);
    t=final?tm.end:clamp(t||0,0,tm.end);
    connected.visible=s.step>=5;
    looseLead.visible=!connected.visible;
    trace(s,t);grid(s);wave(s,t);
    probes.forEach(fn=>fn(s,t));
    ends.forEach((slider,i)=>{
      const d=scale*displacement(s,i*3,t);
      const spring=s.mode==='spring';
      slider.position.set(spring?d:0,level+(spring?0:d*6),0);
    });
    playIcon(s.phase==='running'&&!paused);
    knob.rotation.z=2.25-(s.frequency-1.5)*1.8;
    frequency(fmt(s.frequency,1)+' Hz');
    const values=t>=tm.firstB?model.measure({...s,phase:'captured'}):null;
    displays[0](s.step===parts.length?fmt((s.b-s.a)/100,2):'—');
    displays[1](values?fmt(values.travelTimeS,3):t>=tm.firstA?fmt(Math.min(t,tm.firstB)-tm.firstA,3):'—');
    displays[2](values?fmt(values.speedMPerS,3):'—');
    displays[3](values&&t>=tm.secondB?fmt(values.wavelengthM,3):'—');
  }
  return {hardware,anchors,loose,change,target};
}
