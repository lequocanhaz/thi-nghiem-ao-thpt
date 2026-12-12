import {opticsWorkshop} from './wave-optics-three.js?v=104';
import {pointSourceDefinitions} from './point-source-practice.js?v=104';
import {stringLengthM,detectorLimitsMm,clampDetector,detectorTimes,stringDisplacementM} from './wave-practice.js?v=104';

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const number=(t,places)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:places});

function pad(a,id,copy,x,z,type) {
  return a.button(id,copy,x,z,()=>({type}));
}

function sourceBench(api,id) {
  const {getState,t,tag,dispatch,register}=api;
  const a=opticsWorkshop(api,8.44,4.62);
  const {THREE,group,vec,box,cylinder,unit,mesh,dark,silver,cyan,gold}=a;
  const light=id==='inverse_square_light';
  const def=pointSourceDefinitions[id];
  const sourceX=-3.33, near=-2.59, far=3.65, gripY=.57;
  const min=def.minTicks;
  const pos=(tick,s)=>near+(far-near)*(tick-min)/(def.scaleLimits[s.scale]-min);
  const format=number(t,2), sig=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:5});
  a.rail(-3.68,3.79);
  const emitter=unit('point emitter');
  emitter.position.x=sourceX;
  a.opticalStand(emitter);
  const shell=a.metal(light?0x274456:0x31526b);
  box(emitter,shell,.65,.69,.70,0,1.165,0);
  const cone=cylinder(emitter,silver,.262,.13,.34,1.18,0);
  cone.rotateZ(Math.PI/2);
  const emitting=new THREE.MeshBasicMaterial({color:0xa2b6c2,toneMapped:false});
  cylinder(emitter,emitting,.202,.029,.423,1.18,0).rotateZ(Math.PI/2);
  if(!light) {
    for (let i=1;i<=3;i++) mesh(emitter,new THREE.TorusGeometry(.052*i,.013,8,32),dark,.445,1.18,0).rotateY(Math.PI/2);
    box(emitter,gold,.23,.100,.115,0,1.53,.18);
  }
  const arm=unit('receiver carriage');
  box(arm,dark,.64,.13,.72,0,.41,0);
  cylinder(arm,silver,.099,.66,0,.77,0);
  const display=a.label(arm,.82,.41,0,1.49,.13);
  const grip=unit('receiver slide',arm);
  box(grip,cyan,.56,.20,.42,0,gripY,.46);
  const head=unit(light?'photometer swivel':'microphone shutter',arm);
  head.position.set(0,1.18,0);
  box(head,cyan,.55,.51,.55);
  const aperture=new THREE.MeshBasicMaterial({color:0x7a9aa5,toneMapped:false});
  cylinder(head,aperture,.156,.039,-.30,0,0).rotateZ(Math.PI/2);
  const shield=box(head,dark,.054,.44,.48,-.315,0,0);
  register(head,{id:'receiver-latch',up:(_,drag)=>{if(!drag.moved) dispatch({type:'receiver'});}});
  const reference=a.anchor('source-far',far,gripY,.46);
  a.anchor('source-near',near,gripY,.46);
  const mid=a.anchor('source-middle',(near+far)/2,gripY,.46);
  for(const ref of [reference,mid]) box(group,silver,.018,.015,.21,ref.position.x,.315,.46);
  a.drag(grip,'source-distance',new THREE.Plane(vec(0,1,0),-gripY),p=>{
    const max=def.scaleLimits[getState().scale];
    const fraction=clamp((p.x-near)/(far-near),0,1);
    return Math.round(min+(max-min)*fraction);
  },()=>getState().distanceTicks,'distanceTicks',distanceTicks=>paint({...getState(),distanceTicks,sampled:false}));
  const fitted=pad(a,'source-fit',light?['Lắp đèn','Fit light']:['Lắp loa','Fit speaker'],-3.43,1.90,'source');
  const sensor=pad(a,'source-fit-detector',light?['Lắp quang kế','Fit meter']:['Lắp mic','Fit mic'],-2.05,1.90,'detector');
  const power=pad(a,'source-power',['Nguồn','Power'],-.67,1.90,'power');
  const zero=pad(a,'source-zero',['Đặt mốc','Zero'],.70,1.90,'zero');
  const latch=pad(a,'source-receiver',light?['Xoay mặt đo','Turn face']:['Nắp mic','Shield'],2.06,1.90,'receiver');
  pad(a,'source-read',['Đọc số','Sample'],3.44,1.90,'read');
  const tint=light?0xffc064:0x7dc8ff;
  const shells=[];
  for(let i=0;i<5;i++) {
    const mat=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.3,depthWrite:false,toneMapped:false});
    const ring=mesh(group,new THREE.TorusGeometry(1,.014,8,56),mat,sourceX+.45+i*.33,1.18,0);
    ring.rotation.y=Math.PI/2;
    shells.push(ring);
  }
  const beam=light?a.ray(.021):null;
  tag?.(arm,()=>{
    const s=getState();
    if(s.sampled) {
      const row=def.observations(s);
      return sig.format(light?row.illuminanceLx:row.levelDb)+(light?' lx':' dB');
    }
    return format.format(s.distanceTicks/def.ticksPerM)+' m';
  },{priority:3,anchor:[0,1.78,0]});
  tag?.(head,()=>{
    const s=getState();
    return t(light?(s.receiverReady?['Hướng đúng','Facing light']:['Xoay quang kế','Turn meter']):(s.receiverReady?['Nắp mở','Shield open']:['Nắp đóng','Shield shut']));
  },{priority:2,anchor:[-.38,.02,0]});
  function paint(s) {
    emitter.visible=s.source;
    arm.visible=s.detector;
    arm.position.x=pos(s.distanceTicks,s);
    head.rotation.y=light&&!s.receiverReady?Math.PI/2:0;
    shield.visible=!light&&!s.receiverReady;
    fitted(s.source); sensor(s.detector); power(s.powerOn); zero(s.zero); latch(s.receiverReady);
    emitting.color.setHex(s.powerOn?tint:0x829da8);
    aperture.color.setHex(s.sampled?tint:0x829da8);
    const row=s.sampled?def.observations(s):null;
    display(row?(sig.format(light?row.illuminanceLx:row.levelDb)+(light?' lx':' dB')):'—');
    for(const [i,ring] of shells.entries()) {
      const radius=.22+i*.125;
      ring.scale.setScalar(radius);
      ring.visible=s.powerOn;
      ring.material.opacity=.62-i*.078;
    }
    beam?.(vec(sourceX+.45,1.18,0),vec(s.detector?arm.position.x-.33:3.64,1.18,0),s.powerOn?.35:0,tint);
  }
  return {view:{target:[0,.59,.04],position:[-1.70,4.9,9]},paint};
}

export const mountLight3D=api=>sourceBench(api,'inverse_square_light');
export const mountSound3D=api=>sourceBench(api,'intensity_distance');

export function mountWave3D(api) {
  const {getState,dispatch,register,t,tag,apparatus}=api;
  const a=opticsWorkshop(api,8.45,4.32);
  const {THREE,group,vec,mesh,cylinder,unit,box,dark,silver,gold,cyan}=a;
  const start=-3.26,end=3.51,base=1.02, gripY=.50;
  const x=m=>start+(end-start)*m/stringLengthM;
  const mm=p=>clampDetector((p.x-start)*stringLengthM*1000/(end-start));
  a.rail(start,end,.49);
  const driver=unit('wave driver');
  driver.position.x=start-.18;
  box(driver,dark,.61,.15,.80,0,.32,0);
  cylinder(driver,silver,.122,.55,0,.61,0);
  box(driver,a.metal(0x556b90),.58,.48,.68,0,base,0);
  cylinder(driver,silver,.107,.17,.33,base,0).rotateZ(Math.PI/2);
  const lever=unit('wave trigger lever',driver);
  lever.position.set(-.105,1.28,.14);
  const bar=box(lever,silver,.063,.35,.062,0,.151,0);
  mesh(lever,new THREE.SphereGeometry(.122,20,14),gold,0,.35,0);
  bar.rotation.z=-.07;
  register(lever,{id:'wave-emit',up:(_,drag)=>{if(!drag.moved) dispatch({type:'emit'});}});
  const rope=a.metal(0xe7b162,{emissive:0x6c490b,emissiveIntensity:.38});
  const sampleCount=132;
  const slots=Array.from({length:sampleCount+1},(_,i)=>({x:x(i/sampleCount*stringLengthM),y:base}));
  const ropeSections=Array.from({length:sampleCount},()=>cylinder(group,rope,.020,1,0,base,0));
  const up=vec(0,1,0), vector=vec();
  const pulley=unit('string and tensioner');
  pulley.position.x=end;
  box(pulley,dark,.56,.113,.78,0,.39,0);
  cylinder(pulley,silver,.079,.58,0,.69,0);
  const wheel=cylinder(pulley,cyan,.186,.112,0,base,0);
  wheel.rotateX(Math.PI/2);
  const tensionBlock=box(pulley,gold,.34,.23,.39,0,.62,.46);
  const tensionText=a.label(pulley,.54,.281,0,.351,.92);

  const detector=unit('wave envelope sensor');
  const detectorSled=unit('sensor grip',detector);
  const probeHead=box(detector,cyan,.31,.318,.47,0,1.30,0);
  box(detector,dark,.392,.10,.639,0,.379,0);
  cylinder(detector,silver,.063,.86,0,.80,.18);
  box(detectorSled,cyan,.50,.15,.51,0,gripY,0);
  const laser=cylinder(detector,new THREE.MeshBasicMaterial({color:0x79ffe0,transparent:true,opacity:.55,toneMapped:false}),.021,.30,0,1.12,0);
  const board=a.label(detector,.57,.30,0,1.464,0);
  const tray=a.slot('detector tray',-2.97,1.65);
  box(tray,silver,.70,.027,.74,0,.33,0);
  for(const m of [.30,1.05,1.50,2.10,2.80]) a.anchor('wave-position-'+m,x(m),base,0);
  const plane=new THREE.Plane(vec(0,1,0),-base);
  const onRail=p=>p.x>=x(.225)&&p.x<=x(2.87)&&Math.abs(p.z)<.52;
  register(detectorSled,{id:'wave-detector',plane,down:()=>getState().phase!=='running',
    move:p=>locate(onRail(p)?mm(p):null),cancel:()=>locate(getState().detectorMm),up:(p,drag)=>{
      if(drag.moved) {
        if(!dispatch({type:'attach-detector',detectorMm:onRail(p)?mm(p):null})) locate(getState().detectorMm);
      } else if(getState().detectorMm===null) dispatch({type:'attach-detector',detectorMm:detectorLimitsMm.initial});
    }});
  pad(a,'wave-detach',['Tháo đầu dò','Detach detector'],-.65,1.74,'detach-detector');
  pad(a,'wave-stop',['Dừng','Stop'],.73,1.74,'stop');
  const trigger=pad(a,'wave-launch',['Phát sóng','Launch'],2.14,1.74,'emit');
  const clock=a.label(group,1.49,.51,2.10,.298,-1.45);
  const t3=number(t,3), t2=number(t,2);
  tag?.(detector,()=>{
    const s=getState();
    return s.detectorMm===null?t(['Đầu dò trong khay','Detector in tray']):t2.format(s.detectorMm/1000)+' m';
  },{priority:3,anchor:[0,1.72,0]});
  tag?.(driver,t(['Cần phát','Source lever']),{priority:2,anchor:[0,1.72,0]});

  function locate(value) {
    detector.position.set(value===null?-2.97:x(value),0,value===null?1.65:0);
    laser.visible=value!==null;
  }
  function draw(s) {
    const active=s.phase!=='setup';
    const seconds=active?(apparatus?.elapsedSeconds?.()??0):0;
    const times=active?detectorTimes(s):null;
    const count=times?Number(seconds>=times.firstAtDetectorS)+Number(seconds>=times.secondAtDetectorS):0;
    for (let i=0;i<=sampleCount;i++) slots[i].y=base+(active?stringDisplacementM(s,i/sampleCount*stringLengthM,seconds)*37:0);
    for (let i=0;i<sampleCount;i++) {
      const [p,q]=[slots[i],slots[i+1]];
      vector.set(q.x-p.x,q.y-p.y,0);
      const cylinder=ropeSections[i];
      cylinder.position.set((p.x+q.x)/2,(p.y+q.y)/2,0);
      cylinder.scale.y=vector.length()+.007;
      cylinder.quaternion.setFromUnitVectors(up,vector.normalize());
    }
    clock(t3.format(seconds)+' s');
    board(count+' / 2');
    probeHead.material.emissive.setHex(count?0x108d77:0);
    return s.phase==='running';
  }
  function paint(s) {
    locate(s.detectorMm);
    tensionText(t2.format(s.tensionMilliN/1000)+' N');
    tensionBlock.position.y=.72-.84*(s.tensionMilliN/1000);
    lever.rotation.z=s.phase==='running'?-Math.PI/5:0;
    trigger(s.phase==='running');
    draw(s);
  }
  return {view:{target:[0,.61,.07],position:[-1.52,5.20,8.8]},paint,frame:()=>draw(getState())};
}
