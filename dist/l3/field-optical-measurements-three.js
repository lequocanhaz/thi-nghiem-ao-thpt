import {opticsWorkshop} from './wave-optics-three.js?v=122';
import {filmTransmission,planeSample,energySample} from './field-optical-measurements-practice.js?v=115';

const radians=Math.PI/180;
const axis=1.27;
const amber=0xfabb71, teal=0x69e3d7, violet=0xb6a4fc, pale=0x9eb6bd;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const format=(t,digits)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:digits});

function buttons(a,items,z) {
  return items.map(([id,vi,en,type],i)=>a.button(id,[vi,en],(i-(items.length-1)/2)*1.35,z,()=>({type})));
}

function source(a,name,x,z) {
  const body=a.unit(name);
  body.position.set(x,0,z);
  return {body,led:a.housing(body,a.gold,1)};
}

function dragAlong(a,api,{mesh,id,key,near,far,low,high,step=1,y,z,targets},paint) {
  a.drag(mesh,id,new a.THREE.Plane(a.vec(0,1,0),-y),point=>{
    const fraction=clamp((point.x-near)/(far-near),0,1);
    return low+Math.round((high-low)*fraction/step)*step;
  },()=>api.getState()[key],key,value=>paint({...api.getState(),[key]:value}));
  const xOf=(value)=>near+(far-near)*(value-low)/(high-low);
  for(const value of targets) a.anchor(id+'-'+value,xOf(value),y,z);
  return xOf;
}

function arrow(a,color,radius=.023) {
  const {THREE,vec,group,mesh}=a;
  const ink=new THREE.MeshBasicMaterial({color,toneMapped:false});
  const head=mesh(group,new THREE.ConeGeometry(radius*2.65,.154,14),ink);
  const shadow=a.ray(radius);
  const up=vec(0,1,0);
  return (from,to,enabled)=>{
    const direction=to.clone().sub(from);
    head.visible=enabled&&direction.length()>.025;
    if(!head.visible) {shadow(from,to,0,color);return;}
    direction.normalize();
    head.quaternion.setFromUnitVectors(up,direction);
    head.position.copy(to).addScaledVector(direction,-.042);
    shadow(from,to,.94,color);
  };
}

export function mountPhotoelasticity3D(api) {
  const {THREE,getState,t,tag}=api;
  const a=opticsWorkshop(api,8.7,5.25);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,gold,cyan}=a;
  const z=-.35, sx=-3.32, mx=2.93, ox=.64, fx=-1.24;
  const meter=source(a,'photometer',mx,z);
  const lamp=source(a,'linearly polarized lamp',sx,z);
  const output=a.label(meter.body,1.02,.42,0,1.57,.02);
  const lampSkin=a.metal(0x6e9bb0);
  box(lamp.body,lampSkin,.08,.34,.035,.53,axis,0);
  a.rail(-3.85,3.73,z);
  a.slot('film grip holder',fx,z);
  a.slot('analyser dovetail',ox,z);
  const fixture=unit('compression frame');
  fixture.position.set(fx,0,z);
  box(fixture,dark,.83,.13,1.32,0,.35,0);
  for(const side of [-1,1]) cylinder(fixture,silver,.056,1.67,0,1.18,side*.51);
  const lower=box(fixture,cyan,.58,.143,1.06,0,.87,0);
  const upper=box(fixture,cyan,.58,.143,1.06,0,1.83,0);
  cylinder(fixture,silver,.095,.49,0,2.15,0);
  const specimen=unit('photoelastic film',fixture);
  const pane=new THREE.MeshStandardMaterial({color:0x87d2ce,transparent:true,opacity:.57,roughness:.25,depthWrite:false});
  const glass=box(specimen,pane,.104,.83,.80,0,axis,0);
  box(specimen,silver,.096,.58,.021,-.059,axis,0).rotateX(Math.PI/4);

  const analyser=unit('analyser wheel');
  analyser.position.set(ox,0,z);
  a.opticalStand(analyser);
  mesh(analyser,new THREE.TorusGeometry(.51,.058,12,50),dark,0,axis,0).rotateY(Math.PI/2);
  cylinder(analyser,a.metal(0x6dc4c8,{transparent:true,opacity:.58,depthWrite:false}),.46,.062,0,axis,0).rotateZ(Math.PI/2);
  const turn=unit('analyser axis',analyser);
  turn.position.y=axis;
  box(turn,silver,.080,.91,.028,.068,0,0);
  const angleGrip=unit('rotation lever',turn);
  angleGrip.position.set(.13,.715,0);
  mesh(angleGrip,new THREE.SphereGeometry(.154,20,14),gold);
  box(turn,silver,.059,.24,.073,.13,.55,0);
  a.drag(angleGrip,'photo-angle',new THREE.Plane(vec(1,0,0),-(ox+.13)),p=>{
    const degrees=Math.atan2(p.z-z,p.y-axis)/radians;
    return clamp(Math.round(degrees < -90?180:degrees),0,180);
  },()=>getState().analyserDeg,'analyserDeg',value=>paint({...getState(),analyserDeg:value,read:false}));
  for(const degrees of [0,40,90,180]) a.anchor('photo-angle-'+degrees,ox+.13,axis+.715*Math.cos(degrees*radians),z+.715*Math.sin(degrees*radians));

  const load=unit('loading screw control');
  const loadZ=1.01, loadY=.52;
  box(load,gold,.42,.20,.40,0,loadY,loadZ);
  a.rail(-3.36,.02,loadZ);
  const loadX=dragAlong(a,api,{mesh:load,id:'photo-stress',key:'stressMPa',near:-3.01,far:-.38,low:0,high:30,
    y:loadY,z:loadZ,targets:[0,10,20,30]},paint);
  const loadLabel=a.label(group,.79,.35,-1.52,.306,loadZ+.54);
  const knobs=buttons(a,[['photo-analyser','Kính chéo','Analyser','analyser'],['photo-sample','Mẫu','Specimen','specimen'],['photo-clamp','Ngàm','Clamp','clamp'],
    ['photo-light','Nguồn','Light','power'],['photo-zero','Mốc tối','Dark zero','zero'],['photo-read','Đọc số','Read','read']],2.15);
  const beam1=a.ray(.023),beam2=a.ray(.024),beam3=a.ray(.026);
  const f=format(t,5);
  tag?.(analyser,()=>getState().analyserDeg+'°',{priority:3,anchor:[0,2.13,0]});
  tag?.(load,()=>getState().stressMPa+' MPa',{priority:3,anchor:[0,.81,loadZ]});
  tag?.(meter.body,()=>getState().lit?f.format(filmTransmission(getState())*100)+'%':t(['Quang kế','Photometer']),{priority:2,anchor:[0,1.76,0]});

  function paint(s) {
    knobs.forEach((button,i)=>button([s.analyser,s.specimen,s.clamped,s.lit,s.zeroed,s.read][i]));
    analyser.visible=s.analyser;
    specimen.visible=s.specimen;
    load.visible=s.clamped;
    load.position.x=loadX(s.stressMPa);
    loadLabel(s.clamped?s.stressMPa+' MPa':'—');
    turn.rotation.x=s.analyserDeg*radians;
    upper.position.y=s.clamped?1.745-s.stressMPa/30*.045:1.92;
    lower.position.y=.83;
    glass.scale.x=.07+s.thicknessHalfMm/20*.10;
    pane.color.setHex(s.clamped&&s.stressMPa>0?0x78d9b4:0x87bdcd);
    const signal=filmTransmission(s);
    lamp.led(s.lit?amber:pale);
    meter.led(signal>.005?amber:pale);
    output(s.lit?f.format(signal*100)+'%':'—');
    beam1(vec(sx+.566,axis,z),vec(fx,axis,z),s.lit?.87:0,amber);
    beam2(vec(fx,axis,z),vec(ox,axis,z),s.lit?.85:0,amber);
    beam3(vec(ox,axis,z),vec(mx-.57,axis,z),s.lit?signal*.96:0,amber);
  }
  return {view:{target:[0,.74,.10],position:[-3.4,5.7,9.3]},paint};
}

function trace(a,color,count=193) {
  const {THREE,group}=a;
  const geo=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(count*3),3);
  geo.setAttribute('position',positions);
  const item=new THREE.Line(geo,new THREE.LineBasicMaterial({color}));
  item.frustumCulled=false;
  group.add(item);
  return (visible,points)=>{
    item.visible=visible;
    if(!visible) return;
    for(let i=0;i<count;i++) positions.setXYZ(i,...points(i/(count-1)));
    positions.needsUpdate=true;
  };
}

export function mountEMPlaneWave3D(api) {
  const {getState,t,tag,register,dispatch,THREE}=api;
  const a=opticsWorkshop(api,8.70,5.31);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold}=a;
  const left=-2.80,right=3.17,z=-.21,y=1.37;
  const rf=source(a,'RF source',left-.46,z);
  const sourceLabel=a.label(rf.body,1.00,.34,0,axis+.285,.035);
  a.rail(left,right,.96);
  a.rail(left,right,-.50);
  const bases=[0,.5,1,1.5,2,2.5,3];
  for(const metres of bases) {
    const x=left+(right-left)*metres/3;
    a.label(group,.49,.28,x,.302,.66)(metres+' m');
  }
  const carriage=unit('field sampling carriage');
  box(carriage,dark,.48,.11,1.65,0,.43,.30);
  const hand=unit('carriage handle',carriage);
  box(hand,cyan,.48,.18,.44,0,.535,1.00);
  const mounts=[
    {key:'electric',orientation:'electricOnY',id:'em-orient-E',finish:gold,color:amber,z:.34},
    {key:'magnetic',orientation:'magneticOnZ',id:'em-orient-B',finish:cyan,color:teal,z:-.73}
  ];
  for(const probe of mounts) {
    const body=unit(probe.id,carriage);
    body.position.set(0,0,probe.z);
    cylinder(body,silver,.056,.69,0,.80,0);
    const grip=unit('directional pickup',body);
    grip.position.y=y;
    mesh(grip,new THREE.TorusGeometry(.171,.031,11,32),probe.finish).rotateY(Math.PI/2);
    box(grip,dark,.075,.15,.15,.034,0,0);
    box(grip,probe.finish,.079,.34,.045,.079,0,0);
    register(grip,{id:probe.id,up:(_,{moved})=>{if(!moved) dispatch({type:probe.orientation});}});
    probe.body=body;
    probe.grip=grip;
    probe.readout=a.label(body,.66,.27,0,y+.255,0);
    tag?.(body,()=>{
      const s=getState(), name=probe.key==='electric'?'E':'B';
      return name+' '+t(s[probe.orientation]?(probe.key==='electric'?['theo y','along y']:['theo z','along z']):['lệch trục','off axis']);
    },{priority:2,anchor:[0,y+.39,0]});
  }
  const carrX=dragAlong(a,api,{mesh:hand,id:'em-position',key:'position20',near:left,far:right,low:0,high:60,
    y:.535,z:1.00,targets:[0,10,20,30,60]},paint);
  const opts=buttons(a,[['em-fit-E','Gắn E','Fit E','electric'],['em-fit-B','Gắn B','Fit B','magnetic'],['em-E-y','Căn E','Align E','electricOnY'],
    ['em-B-z','Căn B','Align B','magneticOnZ'],['em-power','Nguồn','Power','power'],['em-read','Chốt số','Capture','read']],2.15);
  const center=trace(a,0x91aebd,2), E=trace(a,amber),B=trace(a,teal);
  const arrowE=arrow(a,amber),arrowB=arrow(a,teal);
  const guide=arrow(a,0xb0cadd,.018);
  const f=format(t,5);
  a.label(group,.38,.27,3.60,.307,z)('+x');
  a.label(group,.48,.29,left+.24,.305,-1.40)('Bz');
  a.label(group,.48,.29,left+.24,.305,1.20)('Ey');
  tag?.(hand,()=>f.format(getState().position20/20)+' m',{priority:3,anchor:[0,.83,1.00]});
  function paint(s) {
    opts.forEach((button,i)=>button([s.electric,s.magnetic,s.electricOnY,s.magneticOnZ,s.lit,s.read][i]));
    rf.led(s.lit?amber:pale);
    sourceLabel(s.frequencyMHz+' MHz');
    carriage.visible=s.electric||s.magnetic;
    carriage.position.x=carrX(s.position20);
    const values=planeSample(s);
    const amp=s.amplitudeVm/100;
    const at=p=>Math.cos(2*Math.PI*p*3/values.wavelength);
    center(true,p=>[left+(right-left)*p,y,z]);
    E(s.lit,p=>[left+(right-left)*p,y+at(p)*amp*.94,z]);
    B(s.lit,p=>[left+(right-left)*p,y,z+at(p)*amp*1.08]);
    guide(vec(right+.10,y,z),vec(right+.53,y,z),s.lit);
    const mark=vec(carriage.position.x,y,z);
    arrowE(mark,vec(mark.x,y+values.electric/100*.95,z),s.lit&&s.electric);
    arrowB(mark,vec(mark.x,y,z+values.magnetic*299792458/1e11*1.09),s.lit&&s.magnetic);
    for(const probe of mounts) {
      probe.body.visible=s[probe.key];
      probe.grip.rotation.x=s[probe.orientation]?(probe.key==='electric'?0:Math.PI/2):(probe.key==='electric'?Math.PI/2:0);
      const reading=probe.key==='electric'?values.electric:values.magnetic;
      probe.readout(s.lit&&s[probe.orientation]?f.format(reading):'—');
    }
  }
  return {view:{target:[0,.74,.11],position:[-1.65,5.22,9.7]},paint};
}

export function mountPoyntingEnergy3D(api) {
  const {THREE,getState,apparatus,t,tag,register,dispatch}=api;
  const a=opticsWorkshop(api,8.8,5.46);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold}=a;
  const gen=source(a,'wave generator',-3.29,-.76);
  const genText=a.label(gen.body,1.02,.34,0,axis+.28,.02);
  const receiver=unit('crossed vector pickup');
  receiver.position.set(-.42,0,-.76);
  box(receiver,dark,.61,.132,.69,0,.346,0);
  cylinder(receiver,silver,.103,.83,0,.78,0);
  const crossed=unit('pivoting crossed pickup',receiver);
  crossed.position.y=axis;
  box(crossed,dark,.23,.35,.31);
  box(crossed,gold,.075,.79,.062,.133,0,0);
  box(crossed,cyan,.075,.067,.81,.133,0,0);
  register(crossed,{id:'energy-orient',up:(_,{moved})=>{if(!moved)dispatch({type:'align'});}});

  const meter=unit('period integration oscilloscope');
  meter.position.set(2.62,0,-.35);
  box(meter,dark,2.03,.14,1.24,0,.316,.11);
  box(meter,dark,1.92,1.32,.45,0,1.02,.04);
  const scope=a.graphic(meter,1.73,1.09,[0,1.08,.275],[0,0,0]);
  const heading=a.label(meter,1.70,.40,0,1.69,.059);
  const phaseRailZ=1.03;
  const knob=unit('phase gate carriage');
  box(knob,gold,.48,.18,.40,0,.534,phaseRailZ);
  a.rail(-3.45,.38,phaseRailZ);
  const phaseX=dragAlong(a,api,{mesh:knob,id:'energy-phase',key:'phaseDeg',near:-3.18,far:.18,low:0,high:360,step:5,
    y:.534,z:phaseRailZ,targets:[0,90,180,270,360]},paint);
  for(const angle of [0,90,180,270,360]) a.label(group,.38,.26,phaseX(angle),.299,phaseRailZ+.47)(angle+'°');
  const controls=buttons(a,[['energy-fit','Bộ thu','Receiver','receiver'],['energy-align','Căn trục','Align','align'],['energy-power','Nguồn','Power','power'],
    ['energy-read','Chốt pha','Capture','read'],['energy-scan','Quét chu kì','Scan cycle','scan'],['energy-stop','Dừng','Stop','stop']],2.17);
  const wave=a.ray(.018), electric=arrow(a,amber,.021), magnetic=arrow(a,teal,.021), flow=arrow(a,violet,.036);
  const f=format(t,5);
  tag?.(knob,()=>getState().phaseDeg+'°',{priority:3,anchor:[0,.84,phaseRailZ]});
  tag?.(meter,()=>{
    const s=getState();
    return s.scan==='done'?f.format(energySample(s).average)+' W/m²':t(s.scan==='running'?['Đang quét','Scanning']:['Bộ tích phân','Integrator']);
  },{priority:2,anchor:[0,1.92,0]});
  let previous;

  function trend(s,phase,fraction) {
    const {ctx,canvas,refresh}=scope, w=canvas.width,h=canvas.height;
    const key=[s.lit,s.receiver,s.aligned,s.amplitudeVm,s.scan,phase].join('/');
    if(key===previous) return;
    previous=key;
    ctx.fillStyle='#152d39';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#416570';
    ctx.lineWidth=2;
    for(let i=1;i<=8;i++) {
      ctx.beginPath();ctx.moveTo(i*w/9,0);ctx.lineTo(i*w/9,h);ctx.stroke();
    }
    if(s.receiver&&s.lit&&s.aligned) {
      ctx.strokeStyle='#83f6cb';ctx.lineWidth=8;
      ctx.beginPath();
      for(let p=0;p<=360;p+=3) {
        const x=w*p/360, y=h*(.88-.74*Math.cos(p*radians)**2);
        if(p===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
      ctx.strokeStyle=s.scan==='running'?'#eda66a':'#a6cff4';ctx.lineWidth=6;
      const x=w*(s.scan==='running'?fraction:phase/360);
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();
    }
    refresh();
  }

  function display(s) {
    const busy=s.scan==='running';
    const fraction=busy?(apparatus?.scanFraction?.()??0):0;
    const phase=busy?Math.floor(fraction*72)*5:s.phaseDeg;
    const local=Math.cos(phase*radians), amp=s.amplitudeVm/1000;
    const place=vec(-.42,axis,-.76);
    electric(place,vec(place.x,axis+1.2*local*amp,place.z),s.lit&&s.receiver);
    magnetic(place,vec(place.x,axis,place.z+1.15*local*amp),s.lit&&s.receiver);
    const length=2.00*local*local;
    flow(vec(place.x+.20,axis+.22,place.z),vec(place.x+.20+length,axis+.22,place.z),s.lit&&s.receiver&&s.aligned);
    trend(s,phase,fraction);
    if(s.scan==='done') heading(f.format(energySample(s).average)+' W/m²');
    else if(s.captured) heading(f.format(energySample(s).instant)+' W/m²');
    else heading(busy?Math.round(fraction*100)+'%':'—');
    return busy;
  }

  function paint(s) {
    controls.forEach((button,i)=>button([s.receiver,s.aligned,s.lit,s.captured,s.scan==='running',false][i]));
    gen.led(s.lit?amber:pale);
    genText(s.amplitudeVm+' V/m');
    receiver.visible=s.receiver;
    crossed.rotation.x=s.aligned?0:Math.PI/4;
    knob.position.x=phaseX(s.phaseDeg);
    wave(vec(-2.71,axis,-.76),vec(1.20,axis,-.76),s.lit?.44:0,amber);
    display(s);
  }
  return {view:{target:[0,.72,0],position:[-1.6,5.75,9.65]},paint,frame:()=>display(getState())};
}
