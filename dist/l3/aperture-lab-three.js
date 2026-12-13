import {opticsWorkshop} from './wave-optics-three.js?v=122';
import {slitHue} from './slit-optics-practice.js?v=103';
import {apertureLabs,apertureObservation,drawAperture,finite_double_slitPractice,resolving_powerPractice,
  fiber_acceptancePractice} from './aperture-lab-practice.js?v=113';

const words=(vi,en)=>[vi,en];
const bound=(x,min,max)=>Math.max(min,Math.min(max,x));
const rad=Math.PI/180;
const models={finite_double_slit:finite_double_slitPractice,resolving_power:resolving_powerPractice,fiber_acceptance:fiber_acceptancePractice};
const controlLabels={
  position:['Đầu dò','Detector','mm'],width:['Rộng khe','Slit width','mm'],separation:['Cách khe','Slit spacing','mm'],
  spacing:['Góc tách','Separation','µrad'],diameter:['Khẩu','Aperture','mm'],wavelength:['Bước sóng','Wavelength','nm'],
  incidence:['Góc tới','Incidence','°'],core:['Lõi','Core index',''],cladding:['Vỏ','Cladding index',''],
};

function mountAperture(api,id){
  const {getState,dispatch,t,register,tag}=api;
  const a=opticsWorkshop(api,9.5,4.76);
  const {THREE,group,vec,box,cylinder,unit,dark,silver,cyan,gold}=a;
  const graphite=a.metal(0x465963);
  const def=apertureLabs[id],practice=models[id],fiber=id==='fiber_acceptance',finite=id==='finite_double_slit';
  const primary=fiber?'incidence':finite?'position':'spacing';
  const fmt=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:7});
  const beamAxis=-.52,y=1.27;
  const tint=new THREE.Color();
  a.rail(-4.3,2.89,beamAxis);
  function dock(part,key){
    register(part,{id:'apt-fit-'+key,up:(_,motion)=>{if(!motion.moved)dispatch({type:'fit',part:key});}});
  }
  const source=unit('light source');
  const light=a.housing(source,gold,.79);
  dock(source,'source');
  const secondDot=!finite&&!fiber?cylinder(source,silver,.10,.09,.47,1.27,-.18):null;
  if(secondDot)secondDot.rotation.z=Math.PI/2;
  const firstDot=!finite&&!fiber?cylinder(source,silver,.10,.09,.47,1.27,.18):null;
  if(firstDot)firstDot.rotation.z=Math.PI/2;
  const optic=unit(def.optic[1]);
  a.opticalStand(optic);
  const pane=a.metal(0x7cc9d6,{transparent:true,opacity:.36,depthWrite:false});
  const core=a.metal(0x79e1ce,{transparent:true,opacity:.56,depthWrite:false});
  let slitPair,iris;
  const entrance=-1.35,outlet=1.69;
  if(fiber){
    cylinder(optic,dark,.23,.18,-1.45,y,0).rotation.z=Math.PI/2;
    cylinder(optic,silver,.26,.16,1.45,y,0).rotation.z=Math.PI/2;
    cylinder(optic,pane,.27,3.0,0,y,0).rotation.z=Math.PI/2;
    cylinder(optic,core,.15,3.0,0,y,0).rotation.z=Math.PI/2;
  }else if(finite){
    box(optic,graphite,.19,.99,.94,0,y,0);
    slitPair=[-.10,.10].map(z=>box(optic,gold,.04,.62,.035,.113,y,z));
  }else{
    box(optic,graphite,.17,.97,.87,0,y,0);
    cylinder(optic,silver,.337,.10,.128,y,0).rotation.z=Math.PI/2;
    iris=cylinder(optic,dark,.18,.12,.163,y,0);
    iris.rotation.z=Math.PI/2;
  }
  dock(optic,'optic');
  const detector=unit('detector and pattern meter');
  const panel=box(detector,dark,2.37,1.58,.25,0,1.22,0);
  box(detector,cyan,2.28,1.43,.08,0,1.23,.145);
  box(detector,silver,.75,.13,.52,0,.34,.04);
  cylinder(detector,silver,.102,.63,0,.66,0);
  const chart=a.graphic(detector,2.09,1.22,[0,1.26,.202],[0,0,0]);
  dock(detector,'detector');
  const probe=unit(fiber?'fiber output detector':finite?'screen probe':'image-plane detector');
  box(probe,dark,.42,.14,.50,0,.35,0);
  cylinder(probe,silver,.072,.60,0,.69,0);
  const head=cylinder(probe,gold,.16,.18,0,y,0);
  head.rotation.z=Math.PI/2;
  tag?.(detector,()=>{
    const row=practice.measure(getState());
    if(!row)return t(words('Đầu dò','Detector'));
    if(fiber)return t(row.coupled?words('Tia được dẫn','Guided'):words('Tia thất thoát','Leaking'));
    return finite?t(words('Cường độ','Intensity'))+' · '+fmt.format(row.intensity):
      t(words('Ngưỡng Rayleigh','Rayleigh limit'))+' · '+fmt.format(row.thresholdURad)+' µrad';
  },{priority:4,anchor:[0,2.08,.15]});
  if(fiber)tag?.(probe,()=>getState().read?'NA · '+fmt.format(practice.measure(getState()).aperture):'',
    {priority:2,anchor:[0,1.49,0]});
  const controls=[];
  let preview=null,last='';
  function slider(key,left,right,lane){
    const f=def.fields[key], [vi,en,units]=controlLabels[key];
    const center=(left+right)/2;
    box(group,dark,right-left+.27,.124,.36,center,.337,lane);
    for(let i=0;i<=10;i++)box(group,silver,.021,.020,i%5===0?.19:.10,left+(right-left)*i/10,.409,lane);
    const print=a.label(group,Math.min(2.45,right-left+.23),.24,center,.326,lane+.37);
    const knob=unit('slider '+key);
    box(knob,dark,.43,.20,.40,0,0,0);
    box(knob,gold,.36,.095,.32,0,.120,0);
    const x=n=>left+(right-left)*(n-f.min)/(f.max-f.min);
    let offset=0;
    const convert=point=>bound(Math.round(f.min+(point.x-offset-left)*(f.max-f.min)/(right-left)),f.min,f.max);
    const plane=new THREE.Plane(vec(0,1,0),-.56);
    const clear=()=>{preview=null;paint(getState());};
    register(knob,{id:'apt-'+key,plane,down(point){offset=point.x-knob.position.x;},
      move(point){preview={key,value:convert(point)};paint(getState());},cancel:clear,
      up(point,{moved}){if(moved)dispatch({type:'setting',key,value:convert(point)});clear();}});
    const tests={position:[0,340],spacing:[0,350],incidence:[0,500]};
    for(const mark of new Set([f.min,f.max,...(tests[key]??[])]))a.anchor('apt-'+key+'-'+mark,x(mark),.56,lane);
    tag?.(knob,()=>t([vi,en])+' · '+fmt.format((preview?.key===key?preview.value:getState()[key])/f.scale)+(units?' '+units:''),
      {priority:key===primary?3:1,anchor:[0,.65,0]});
    controls.push(s=>{
      knob.position.set(x(s[key]),.56,lane);
      print(t([vi,en])+' '+fmt.format(s[key]/f.scale)+(units?' '+units:''));
    });
  }
  slider(primary,-3.83,-1.47,.85);
  Object.keys(def.fields).filter(key=>key!==primary).forEach((key,i)=>slider(key,i?1.71:-.91,i?3.90:1.10,.85));
  function button(action,copy,x){
    const key=unit(action);
    key.position.set(x,0,1.94);
    box(key,dark,1.70,.16,.70,0,.27,0);
    const cap=a.metal(0x428a9d);
    box(key,cap,1.61,.15,.62,0,.415,0);
    a.label(key,1.53,.51,0,.495,0)(t(copy));
    register(key,{id:'apt-'+action,up:(_,motion)=>{if(!motion.moved)dispatch({type:action});}});
    return active=>cap.color.setHex(active?0x299781:0x428a9d);
  }
  const align=button('align',words('Căn trục','Align'),-3.11);
  const power=button('power',words('Nguồn','Power'),-.41);
  const read=button('read',words('Đọc số','Read'),2.64);
  const rays=Array.from({length:13},(_,i)=>a.ray(i===0?.025:.018));
  function paint(state){
    const s=preview?{...state,[preview.key]:preview.value,read:false}:state;
    const row=apertureObservation(id,s);
    const supported=s.lit&&s.aligned&&s.optic&&s.detector;
    const wave=s.wavelength??(fiber?635:550);
    tint.setHSL(slitHue(wave)/360,.96,.61,THREE.SRGBColorSpace);
    const angle=fiber?s.incidence/10*rad:0;
    source.position.set(s.source?fiber?entrance-1.60*Math.cos(angle):-3.37:-3.65,0,
      s.source?fiber?beamAxis-1.60*Math.sin(angle):beamAxis:-1.43);
    source.rotation.y=fiber&&s.source?-angle:0;
    light(s.lit?tint:0x8baeb8);
    optic.position.set(s.optic?fiber?.17:-.44:-.45,0,s.optic?beamAxis:-1.53);
    optic.rotation.y=s.optic&&!s.aligned?.18:0;
    detector.position.set(s.detector?3.04:3.06,0,s.detector?-.72:.08);
    detector.rotation.y=s.detector?0:-.11;
    panel.material=s.read?graphite:dark;
    probe.position.set(fiber?2.0:2.03,0,finite?beamAxis+s.position/600*.62:beamAxis);
    probe.visible=s.detector;
    if(slitPair){
      const spread=.096+s.separation*.00018;
      for(let i=0;i<2;i++){slitPair[i].position.z=(i?1:-1)*spread;slitPair[i].scale.z=.024+s.width*.0003;}
    }
    if(iris){iris.scale.x=iris.scale.z=.07+.223*(s.diameter-1)/99;}
    if(firstDot){
      const separation=.073+s.spacing/1500*.20;
      firstDot.position.z=-separation;
      secondDot.position.z=separation;
    }
    controls.forEach(update=>update(s));
    align(s.aligned);power(s.lit);read(s.read);
    const signature=JSON.stringify(s);
    if(signature!==last){
      last=signature;
      drawAperture(id,s,chart.ctx,chart.canvas.width,chart.canvas.height);
      chart.refresh();
    }
    const aim=vec(fiber?entrance:optic.position.x,y,beamAxis);
    const start=vec(source.position.x+.44*Math.cos(angle),y,source.position.z+.44*Math.sin(angle));
    rays[0](start,aim,s.lit&&s.optic?.74:0,tint);
    if(fiber){
      const positions=[aim];
      const slope=Math.tan(row.internalDeg*rad),radius=.15;
      let x=entrance,z=beamAxis,sign=1;
      for(let i=0;i<11&&x<outlet-1e-7;i++){
        const zAt=beamAxis+radius*sign;
        const next=slope<1e-8?outlet:Math.min(outlet,x+Math.abs(zAt-z)/slope);
        const newZ=z+(next-x)*sign*slope;
        positions.push(vec(next,y,newZ));
        x=next;z=newZ;
        if(!row.coupled&&x<outlet-1e-7){positions.push(vec(x+.66,y,z+.35));break;}
        sign=-sign;
      }
      for(let i=1;i<rays.length;i++)rays[i](positions[i-1],positions[i],supported&&i<positions.length?.67:0,tint);
    }else{
      const center=probe.position.z;
      rays[1](aim,vec(probe.position.x,y,center),supported?.47:0,tint);
      for(let i=2;i<rays.length;i++){
        const deviation=(i-7)*.07;
        rays[i](vec(aim.x,y,aim.z+deviation*.43),vec(probe.position.x,y,beamAxis+deviation),supported?.12:0,tint);
      }
    }
  }
  return {paint,view:{target:[0,.87,0],position:[1.08,6.3,10.2]}};
}

export const mountFiniteDoubleSlit3D=api=>mountAperture(api,'finite_double_slit');
export const mountResolvingPower3D=api=>mountAperture(api,'resolving_power');
export const mountFiberAcceptance3D=api=>mountAperture(api,'fiber_acceptance');
