import {opticsWorkshop} from './wave-optics-three.js?v=104';
import {standingAt,standingMotion,packetSignal,referenceM,machValues,edgeReached} from './wave-phenomena-practice.js?v=118';

const rad=Math.PI/180;
const gold=0xf6b46a,mint=0x80ebd1,blue=0x7fccff;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const fmt=t=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});

function bar(a,items,z) {
  return items.map(([id,vi,en,type],i)=>a.button(id,[vi,en],(i-(items.length-1)/2)*1.38,z,()=>({type})));
}

function drag(a,api,{target,id,key,plane,setting,restart=false},paint) {
  api.register(target,{id,plane,down:()=>api.getState().phase!=='running',
    move:p=>{const s=api.getState();paint({...s,[key]:setting(p,s),phase:restart?'setup':s.phase,read:false});},
    cancel:()=>paint(api.getState()),
    up:(p,{moved})=>{
      const s=api.getState();
      if(moved){const value=setting(p,s);if(value!==s[key])api.dispatch({type:key,value});}
      paint(api.getState());
    }});
}

function trace(a,color,count=173) {
  const {THREE,group}=a;
  const buffer=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const geometry=new THREE.BufferGeometry().setAttribute('position',buffer);
  const drawable=new THREE.Line(geometry,new THREE.LineBasicMaterial({color}));
  drawable.frustumCulled=false;
  group.add(drawable);
  return (visible,getPoint)=>{
    drawable.visible=visible;
    if(!visible)return;
    for(let i=0;i<count;i++)buffer.setXYZ(i,...getPoint(i/(count-1)));
    buffer.needsUpdate=true;
  };
}

function osc(a,x,z,color,width=1.2) {
  const {unit,box,dark,silver}=a;
  const body=unit('source instrument');
  body.position.set(x,0,z);
  box(body,dark,width+.12,.14,.77,0,.34,0);
  box(body,color,width,.49,.69,0,.63,0);
  box(body,silver,width*.85,.034,.60,0,.89,0);
  const text=a.label(body,width-.12,.36,0,.913,.035);
  return {body,text};
}

function detection(a,x,z) {
  const {unit,box,cylinder,dark,silver,cyan}=a;
  const body=unit('optical probe carriage');
  body.position.set(x,0,z);
  box(body,dark,.48,.11,.65,0,.393,.39);
  cylinder(body,silver,.058,.68,0,.79,.27);
  box(body,cyan,.28,.30,.41,0,1.18,-.03);
  const handle=unit('probe slider',body);
  box(handle,cyan,.43,.177,.46,0,.52,.51);
  return {body,handle,text:a.label(body,.62,.31,0,1.348,-.045)};
}

export function mountStandingPhase3D(api) {
  const {THREE,getState,apparatus,t,tag}=api;
  const a=opticsWorkshop(api,8.7,5.18);
  const {group,vec,box,unit,silver,gold:brass,cyan}=a;
  const start=-3.193,end=3.193,y=1.11,z=-.55,x=m=>start+(end-start)*m/2;
  a.rail(start-.20,end+.20,z+.52);
  const L=osc(a,start-.20,z,brass,.84),R=osc(a,end+.20,z,cyan,.84);
  const scope=osc(a,.10,-1.82,cyan,1.34);
  for(const q of [0,.5,1,1.5,2]) a.label(group,.43,.25,x(q),.306,z+.80)(q+' m');
  const probe=detection(a,0,z+.06);
  const yPlane=.52;
  drag(a,api,{target:probe.handle,id:'standing-phase-probe',key:'position50',plane:new THREE.Plane(vec(0,1,0),-yPlane),
    setting:p=>clamp(Math.round((p.x-start)/(end-start)*100),0,100)},paint);
  for(const n of [0,25,50,75,100])a.anchor('standing-phase-probe-'+n,x(n/50),yPlane,z+.57);
  const phaseGuide=unit('right-generator phase slide');
  const pz=1.16;
  const controlX=d=>.04+d/360*3.10;
  box(phaseGuide,brass,.45,.18,.42,0,.52,pz);
  a.rail(-.15,3.39,pz);
  for(const deg of [0,90,180,270,360]) {
    a.anchor('standing-phase-setting-'+deg,controlX(deg),.52,pz);
    a.label(group,.35,.22,controlX(deg),.304,pz+.48)(deg+'°');
  }
  drag(a,api,{target:phaseGuide,id:'standing-phase-shifter',key:'sourcePhase',restart:true,plane:new THREE.Plane(vec(0,1,0),-.52),
    setting:p=>clamp(Math.round((p.x-.04)/3.10*72)*5,0,360)},paint);
  const controls=bar(a,[['standing-fit-left','Nguồn trái','Left driver','left'],['standing-fit-right','Nguồn phải','Right driver','right'],
    ['standing-fit-probe','Đầu dò','Probe','probe'],['standing-launch','Phát sóng','Launch','launch'],['standing-read','Đọc số','Read','read'],['standing-stop','Dừng','Stop','stop']],2.18);
  const string=trace(a,gold), traceUpper=trace(a,0x5cb9ac),traceLower=trace(a,0x5cb9ac);
  const f=fmt(t);
  tag?.(probe.body,()=>f.format(getState().position50/50)+' m',{priority:3,anchor:[0,1.56,.35]});
  tag?.(phaseGuide,()=>getState().sourcePhase+'°',{priority:2,anchor:[0,.80,pz]});
  tag?.(scope.body,()=>getState().phase==='ready'?f.format(standingAt(getState()).envelope)+' cm':t(['Biên độ','Amplitude']),{priority:2,anchor:[0,1.27,0]});

  function animate(s){
    const fraction=s.phase==='running'?(apparatus?.fraction?.()??0):1;
    string(true,p=>[x(2*p),y+.29*standingMotion(s,2*p,fraction),z]);
    const ready=s.phase==='ready';
    const envelope=p=>.29*2*Math.abs(Math.cos(2*Math.PI*p+s.sourcePhase*rad/2));
    traceUpper(ready,p=>[x(2*p),y+envelope(p),z-.09]);
    traceLower(ready,p=>[x(2*p),y-envelope(p),z-.09]);
    return s.phase==='running';
  }
  function paint(s){
    L.body.visible=s.left;R.body.visible=s.right;probe.body.visible=s.probe;phaseGuide.visible=s.right;
    probe.body.position.x=x(s.position50/50);phaseGuide.position.x=controlX(s.sourcePhase);
    L.text('A · 0°');R.text('B · '+s.sourcePhase+'°');
    const sample=standingAt(s);
    probe.text(s.phase==='ready'?f.format(sample.signal)+' cm':'—');
    scope.text(s.phase==='ready'?f.format(sample.envelope)+' cm':'—');
    const light=[s.left,s.right,s.probe,s.phase==='running',s.read,false]; controls.forEach((fn,i)=>fn(light[i]));
    animate(s);
  }
  return {view:{target:[0,.69,.04],position:[-1.55,5.80,9.5]},paint,frame:()=>getState().phase==='running'&&animate(getState())};
}

export function mountWavePacket3D(api) {
  const {THREE,getState,apparatus,t,tag}=api;
  const a=opticsWorkshop(api,8.7,5.40);
  const {group,vec,box,unit,silver,gold:brass,cyan}=a;
  const left=-3.15,right=3.23,z=-.45,y=1.05,x=m=>left+(right-left)*(m+3)/6;
  const G1=osc(a,-3.53,-1.58,brass,.86),G2=osc(a,-3.53,.52,cyan,.86);
  a.rail(left,right,.01);
  for(const value of [-3,-2,-1,0,1,2,3])a.label(group,.39,.26,x(value),.306,.49)(value+' m');
  const eye=detection(a,0,.27);
  drag(a,api,{target:eye.handle,id:'packet-x',key:'position10',restart:true,plane:new THREE.Plane(vec(0,1,0),-.52),
    setting:p=>clamp(Math.round((p.x-left)/(right-left)*60-30),-30,30)},paint);
  for(const p of [-30,-15,0,15,30])a.anchor('packet-x-'+p,x(p/10),.52,.78);
  const tuning=unit('wavenumber separation control'), knobZ=1.41;
  const slider=n=>-3.16+(n-2)/18*3.29;
  a.rail(-3.36,.30,knobZ);
  box(tuning,brass,.44,.18,.40,0,.52,knobZ);
  drag(a,api,{target:tuning,id:'packet-delta',key:'separation10',restart:true,plane:new THREE.Plane(vec(0,1,0),-.52),
    setting:p=>clamp(Math.round((p.x+3.16)/3.29*18+2),2,20)},paint);
  for(const p of [2,5,10,20])a.anchor('packet-delta-'+p,slider(p),.52,knobZ);
  const timer=osc(a,2.53,1.17,cyan,1.21);
  const origin=box(group,silver,.03,.018,.91,x(-3),.33,-.43);
  const controls=bar(a,[['packet-fit-a','Bộ phát A','Generator A','first'],['packet-fit-b','Bộ phát B','Generator B','second'],
    ['packet-fit-eye','Đầu dò','Detector','probe'],['packet-run','Phát bó','Launch','launch'],['packet-observe','Đọc số','Read','read'],['packet-halt','Dừng','Stop','stop']],2.28);
  const wave=trace(a,gold), hullA=trace(a,mint),hullB=trace(a,mint);
  const guide=trace(a,0x5e879c,2);
  const f=fmt(t);
  tag?.(eye.body,()=>f.format(getState().position10/10)+' m',{priority:3,anchor:[0,1.54,.36]});
  tag?.(tuning,()=>f.format(getState().separation10/10)+' rad/m',{priority:1,anchor:[0,.83,knobZ]});
  tag?.(timer.body,()=>getState().phase==='ready'?f.format(getState().position10/10-referenceM)+' s':'',{priority:3,anchor:[.12,1.23,0]});

  function animate(s) {
    const time=s.phase==='running'?6.8*(apparatus?.fraction?.()??0):s.strobe10/10;
    const active=s.phase!=='setup';
    const separation=s.separation10/10;
    const phase=p=>6*p-3-referenceM-time;
    const envelope=p=>2*Math.abs(Math.cos(separation*phase(p)/2));
    wave(active,p=>[x(6*p-3),y+.24*2*Math.cos(separation*phase(p)/2)*Math.cos(4*phase(p)),z]);
    hullA(active,p=>[x(6*p-3),y+.26*envelope(p),z-.11]);
    hullB(active,p=>[x(6*p-3),y-.26*envelope(p),z-.11]);
    guide(true,p=>[x(6*p-3),y,z]);
    if(s.phase==='running')timer.text(f.format(time)+' s');
    else timer.text(s.phase==='ready'?f.format(s.position10/10-referenceM)+' s':'—');
    return s.phase==='running';
  }
  function paint(s) {
    G1.body.visible=s.first;G2.body.visible=s.second;eye.body.visible=s.probe;tuning.visible=s.second;
    eye.body.position.x=x(s.position10/10);tuning.position.x=slider(s.separation10);
    origin.visible=s.first||s.second;
    G1.text('k₁ '+f.format(4-s.separation10/20));G2.text('k₂ '+f.format(4+s.separation10/20));
    eye.text(s.phase==='ready'?f.format(packetSignal(s).envelope):'—');
    const lights=[s.first,s.second,s.probe,s.phase==='running',s.read,false]; controls.forEach((fn,i)=>fn(lights[i]));
    animate(s);
  }
  return {view:{target:[0,.68,.02],position:[-1.9,5.62,9.45]},paint,frame:()=>getState().phase==='running'&&animate(getState())};
}

export function mountMachCone3D(api) {
  const {THREE,getState,apparatus,t,tag,dispatch}=api;
  const a=opticsWorkshop(api,8.77,6.55);
  const {group,vec,unit,mesh,box,cylinder,silver,dark,cyan,gold:brass}=a;
  const railY=1.12,z=-.25,x0=-3.54,x1=2.59,armR=1.66;
  const point=(tip,theta,r,y=railY)=>vec(tip-r*Math.cos(theta*rad),y,z-r*Math.sin(theta*rad));
  a.rail(x0-.2,x1+.34,z);
  const cart=unit('supersonic source trolley');
  box(cart,dark,.67,.44,.77,0,.69,z);
  box(cart,brass,.61,.096,.72,0,.966,z);
  const emitter=new THREE.MeshBasicMaterial({color:0x75cce7,toneMapped:false});
  mesh(cart,new THREE.SphereGeometry(.126,20,15),emitter,0,railY,z);
  const release=unit('source launch console');
  release.position.set(-3.32,0,1.55);
  box(release,dark,.68,.35,.63,0,.53,0);
  cylinder(release,brass,.154,.103,0,.76,0);
  api.register(release,{id:'mach-trigger',up:(_,{moved})=>{if(!moved)dispatch({type:'launch'});}});
  const cone=mesh(group,new THREE.ConeGeometry(1,1,62,1,true),a.metal(0x68c4df,{transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),0,railY,z);
  cone.rotation.z=-Math.PI/2;
  const slice=new THREE.TorusGeometry(1,.014,8,36);
  const rings=Array.from({length:9},()=>{
    const ring=mesh(group,slice,new THREE.MeshBasicMaterial({color:0x7fcbe5,transparent:true,opacity:.42,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;
    return ring;
  });
  const walls=[a.ray(.019),a.ray(.019)];
  const arc=unit('angular receiver protractor');
  const path=new THREE.CatmullRomCurve3(Array.from({length:46},(_,i)=>point(0,i*2,armR,.399)));
  mesh(arc,new THREE.TubeGeometry(path,42,.028,9,false),silver);
  for(let d=0;d<=90;d+=10) {
    const p=point(0,d,armR+.06,.421);
    box(arc,silver,.082,.014,.035,p.x,p.y,p.z).rotation.y=-d*rad;
    if(d%30===0)a.label(arc,.33,.23,p.x,.334,p.z-.145)(d+'°');
  }
  const arm=unit('rotating receiver arm',arc);
  arm.position.z=z;
  box(arm,cyan,armR,.052,.063,-armR/2,.50,0);
  const knob=unit('rotating microphone',arm);
  box(knob,cyan,.39,.169,.43,-armR,.57,0);
  cylinder(knob,silver,.064,.53,-armR,.89,0);
  const ears=mesh(knob,new THREE.SphereGeometry(.108,20,14),new THREE.MeshBasicMaterial({color:0xa5c5cc,toneMapped:false}),-armR,railY+.035,0);
  const rotary=new THREE.Plane(vec(0,1,0),-.89);
  drag(a,api,{target:knob,id:'mach-angle',key:'bearing10',plane:rotary,setting:p=>clamp(Math.round(Math.atan2(z-p.z,x1-p.x)/rad*10),0,900)},paint);
  for(const d of [0,20,42,65,90]) {
    const p=point(x1,d,armR,.89);
    a.anchor('mach-angle-'+d,p.x,p.y,p.z);
  }
  const format=fmt(t);
  const head=a.label(cart,.59,.31,0,.999,z+.01);
  const sight=a.label(knob,.61,.29,-armR,1.29,0);
  const controls=bar(a,[['mach-fit-source','Nguồn chạy','Moving source','source'],['mach-fit-receiver','Cần dò','Probe arm','receiver'],
    ['mach-launch','Chạy','Run','launch'],['mach-read','Đọc góc','Read','read'],['mach-stop','Dừng','Stop','stop']],2.46);
  tag?.(cart,()=>getState().mach10/10+' M',{priority:2,anchor:[.0,1.46,z]});
  tag?.(knob,()=>format.format(getState().bearing10/10)+'°',{priority:3,anchor:[-armR,1.50,0]});

  function animate(s) {
    const fraction=s.phase==='running'?(apparatus?.fraction?.()??0):s.phase==='ready'?1:0;
    const at=x0+(x1-x0)*fraction;
    cart.position.x=at;arc.position.x=x1;
    const stable=s.phase==='ready';
    const angle=machValues(s).angle;
    const tangent=Math.tan(angle*rad);
    const depth=Math.min((x1-x0)*fraction,1.64/tangent,3.82);
    cone.visible=s.phase!=='setup'&&depth>.01;
    cone.position.x=at-depth/2;
    cone.scale.set(depth*tangent,depth,depth*tangent);
    if(s.phase!=='setup') {
      for(let i=0;i<rings.length;i++) {
        const distance=(i+1)/rings.length*Math.min((x1-x0)*fraction,2.55*s.mach10/10,3.2);
        const ring=rings[i];ring.visible=distance>.02;
        ring.position.set(at-distance,railY-.04,z);
        ring.scale.setScalar(distance*10/s.mach10);
        ring.material.opacity=.21+i*.021;
      }
    } else for(const ring of rings)ring.visible=false;
    const length=depth/Math.cos(angle*rad);
    for(const [i,draw] of walls.entries())draw(vec(at,railY,z),point(at,i?angle:-angle,length),cone.visible?.59:0,blue);
    const contact=stable&&s.receiver&&edgeReached(s);
    ears.material.color.setHex(contact?mint:0xa5c5cc);
    emitter.color.setHex(s.phase==='setup'?0x78909b:blue);
    return s.phase==='running';
  }
  function paint(s){
    cart.visible=s.source;arc.visible=s.receiver;
    arm.rotation.y=-s.bearing10/10*rad;
    head(s.mach10/10+' M');sight(format.format(s.bearing10/10)+'°');
    const lamps=[s.source,s.receiver,s.phase==='running',s.read,false];controls.forEach((fn,i)=>fn(lamps[i]));
    animate(s);
  }
  return {view:{target:[0,.72,-.15],position:[-1.22,6.28,9.52]},paint,frame:()=>getState().phase==='running'&&animate(getState())};
}
