import {opticsWorkshop} from './wave-optics-three.js?v=104';
import {controlsFor,cursorField,dialValue,markerPoint,normalized,quantumBenches,quantumSignal,traceData} from './quantum-bench-practice.js?v=120';

const rad=Math.PI/180;
const clamp=x=>Math.max(0,Math.min(1,x));
const emission=nm=>nm<380?0xcb8eff:nm<450?0x957bff:nm<500?0x5ccfff:nm<570?0x6bffa7:nm<610?0xffdb6a:nm<760?0xff665b:0xff9966;
const captions={
  photoelectric:['Hãm','Brake'],debroglie:['Thước','Marker'],hydrogen_lines:['Khe','Slit'],franck_hertz:['Hãm','Brake'],
  compton_scattering:['Góc thu','Angle'],electron_bragg:['Góc thu','Angle'],quantum_box:['Vị trí','Position'],radiation_pressure:['Góc lệch','Tilt']
};
const readings={
  photoelectric:['Thế dừng','Stop'],debroglie:['Bước sóng','Wavelength'],hydrogen_lines:['Vạch H','H line'],franck_hertz:['K còn','Residual'],
  compton_scattering:['Độ dịch','Shift'],electron_bragg:['Góc lệch','Deflection'],quantum_box:['Mật độ','Density'],radiation_pressure:['Lực','Force']
};

function dragArm(api,a,object,location,fraction,preview){
  const {THREE,getState,apparatus:{id},dispatch,register}=api;
  const point=(s,p)=>{
    const f=cursorField(id,s);
    let at=clamp(fraction(p));
    // The fine vernier can be smaller than one screen pixel. The
    // instrument only locks onto a signal close to the pointer.
    if(s.power){
      const d=quantumSignal(id,s);
      const hit=id==='debroglie'?normalized(f,d.wavelength*1000):markerPoint(id,s,d);
      if(hit!==null&&Math.abs(at-hit)<.023)at=hit;
    }
    return {[f.key]:dialValue(f,at)};
  };
  register(object,{id:'quantum-cursor',plane:new THREE.Plane(a.vec(0,1,0),-location(0).y),
    move:p=>{const s=getState();preview({...s,...point(s,p),read:false});},
    cancel:()=>preview(getState()),
    up:(p,{moved})=>{
      const s=getState(),f=cursorField(id,s);
      if(moved)dispatch({type:f.key,value:point(s,p)[f.key]});
      preview(getState());
    }
  });
  for(const n of [0,10,25,50,75,90,100]){
    const p=location(n/100);a.anchor('quantum-stop-'+n,p.x,p.y,p.z);
  }
}

function goniometer(api,a,id,parts,paint) {
  const {THREE,unit,mesh,box,cylinder,vec,group,cyan,dark,gold,silver}=a;
  const {source,sample,receiver}=parts;
  const cx=.08,z=.52,y=1.27,R=2.07;
  const at=(f,r=R,h=y)=>vec(cx+r*Math.cos(f*Math.PI),h,z-r*Math.sin(f*Math.PI));
  source.position.set(-3.43,0,z);const lamp=a.housing(source,gold,.84);
  a.rail(-3.93,-2.85,z);a.slot('sample socket',cx,z);
  sample.position.set(cx,0,z);a.opticalStand(sample);
  const crystal=unit('crystal planes',sample);
  if(id==='electron_bragg'){
    for(let i=-2;i<=2;i++){
      const lattice=box(crystal,i===0?gold:silver,.05,.61,.61,.109*i,y,0);
      lattice.rotation.y=Math.PI/2;
    }
  }else{
    const atom=mesh(sample,new THREE.SphereGeometry(.22,32,18),cyan,0,y,0);
    mesh(sample,new THREE.TorusGeometry(.365,.024,8,44),silver,0,y,0).rotation.x=.8;
    atom.name='scattering centre';
  }
  const arc=new THREE.CatmullRomCurve3(Array.from({length:81},(_,i)=>at(i/80,R,.385)));
  mesh(group,new THREE.TubeGeometry(arc,96,.085,12,false),silver);
  for(let d=0;d<=180;d+=5){
    const p=at(d/180,R+.16,.344);
    box(group,d%30===0?gold:silver,d%30===0?.19:.09,.032,.024,p.x,p.y,p.z).rotation.y=d*rad;
    if(d%30===0){
      const q=at(d/180,R+.43,.31);a.label(group,.46,.28,q.x,q.y,q.z)(d+'°');
    }
  }
  const arm=unit('spectrometer pivot',receiver);arm.position.set(cx,0,z);
  box(arm,cyan,R,.07,.11,R/2,.52,0);
  const head=unit('angular detector',arm);head.position.set(R,0,0);
  a.opticalStand(head);box(head,gold,.55,.47,.62,0,y,0);
  cylinder(head,dark,.16,.16,-.31,y,0).rotation.z=Math.PI/2;
  const readout=a.label(head,.52,.31,0,1.51,0);
  const aim=a.ray(.028),incident=a.ray(.029),recoil=id==='compton_scattering'?a.ray(.018):null;
  dragArm(api,a,head,p=>at(p,R,.955),p=>Math.atan2(Math.max(0,z-p.z),p.x-cx)/Math.PI,paint);
  return {
    marking:head,anchor:[0,1.69,0],
    update(s,d){
      const hit=id==='compton_scattering'?s.angle/180:markerPoint(id,s,d);
      lamp(s.power?0x64fbf0:0x84969a);arm.rotation.y=s.angle*rad;
      if(id==='electron_bragg'){
        crystal.rotation.y=d.allowed?d.angle*rad:0;
        crystal.scale.x=.6+s.spacing*2;
      }
      readout(s.angle+'°');
      const origin=at(0,0);
      incident(vec(-3,y,z),origin,s.power?.98:0,0x88edff);
      aim(origin,at(hit??0,R-.30),s.power&&hit!==null?.96:0,0xffbd65);
      if(id==='compton_scattering'){
        const phi=s.angle*rad;
        const recoilDirection=Math.atan2(d.scattered*Math.sin(phi),d.recoil+d.scattered*(1-Math.cos(phi)));
        recoil(origin,vec(cx+.85*Math.cos(recoilDirection),y,z+.85*Math.sin(recoilDirection)),s.power&&d.recoil>0?.93:0,0xff7181);
      }
    }
  };
}

function linearBench(api,a,id,parts,paint) {
  const {THREE,unit,mesh,box,cylinder,vec,group,cyan,dark,gold,silver}=a;
  const {source,sample,receiver}=parts;
  const y=1.27,z=-.62;
  const glass=a.metal(0x91dbed,{transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
  const teal=new THREE.MeshBasicMaterial({color:0x4af6d6,toneMapped:false});
  const warm=new THREE.MeshBasicMaterial({color:0xffc975,toneMapped:false});
  const isTrace=id==='debroglie'||id==='quantum_box';
  const x=p=>-2.16+4.32*p;
  source.position.set(-3.38,0,z);
  const lamp=a.housing(source,gold,.94);
  const led=a.label(source,1.29,.39,0,.334,.81);
  a.rail(-3.94,3.94,z);
  const handle=unit('reading cursor',receiver);
  const trackZ=1.12;
  a.rail(x(0)-.21,x(1)+.21,trackZ);
  const at=p=>vec(x(p),.575,trackZ);
  box(handle,dark,.39,.13,.55,0,.494,trackZ);
  box(handle,gold,.45,.19,.48,0,.60,trackZ);
  const dial=a.label(handle,.89,.30,0,.724,trackZ);
  dragArm(api,a,handle,at,p=>(p.x-x(0))/(x(1)-x(0)),paint);
  const target=box(group,teal,.049,.075,.60,0,.45,trackZ);
  const startLabel=a.label(group,.86,.26,x(0),.314,trackZ+.52),endLabel=a.label(group,.86,.26,x(1),.314,trackZ+.52);
  const beam=a.ray(.034),exit=isTrace?null:a.ray(.027);
  const barrel=(parent,mat,r,len,xx)=>{const piece=cylinder(parent,mat,r,len,xx,y,z);piece.rotation.z=Math.PI/2;return piece;};
  const wire=(start,end)=>{
    const curve=new THREE.CatmullRomCurve3([start,vec(start.x,.42,-1.55),vec(end.x,.42,-1.55),end]);
    mesh(receiver,new THREE.TubeGeometry(curve,28,.033,9,false),cyan);
  };
  let updateSample;
  if(id==='photoelectric'||id==='franck_hertz'){
    barrel(sample,glass,.50,3.80,0);
    for(const side of [-1,1]){
      barrel(sample,silver,.52,.17,side*1.90);
      cylinder(sample,dark,.095,.53,side*1.90,.71,z);
    }
    barrel(sample,gold,.39,.085,-1.61);
    const plate=barrel(receiver,cyan,.396,.095,1.68);
    wire(vec(1.68,y,z),vec(3.24,.68,z));
    if(id==='franck_hertz'){
      for(let i=0;i<24;i++){
        const phase=i*2.4;
        mesh(sample,new THREE.SphereGeometry(.048,12,8),silver,-1.40+2.72*i/23,y+.32*Math.cos(phase),z+.32*Math.sin(phase));
      }
      for(let i=-2;i<=2;i++)cylinder(sample,silver,.012,.61,1.26,y,z+.12*i);
    }
    const dots=Array.from({length:11},(_,i)=>mesh(sample,new THREE.SphereGeometry(.074,16,10),teal,-1.42+i*.28,y,z));
    updateSample=(s,d)=>{
      const photo=id==='photoelectric',energy=photo?d.kinetic:d.remaining;
      const passes=energy>s.brake+.000001;
      const active=s.power&&(!photo||!!d.emitted);
      beam(vec(-2.86,y,z),vec(-1.64,y,z),s.power?1:0,photo?emission(s.wavelength):0x63fcdb);
      exit(vec(-1.56,y,z),vec(passes?1.65:1.19,y,z),active?.65:0,0x73ffe8);
      plate.material=active&&passes?teal:cyan;
      dots.forEach((dot,i)=>{
        dot.visible=active&&(photo?i<5:i<d.collisions);
        dot.position.x=photo?-1.39+i*(passes?.695:.573):-1.56+2.79*clamp((i+1)*s.excitation/Math.max(.001,s.voltage));
        dot.material=photo?teal:warm;
      });
    };
  }else if(id==='hydrogen_lines'){
    const tube=unit('hydrogen capillary',source);tube.position.z=-z; barrel(tube,glass,.20,1.53,1.53);
    barrel(tube,warm,.073,1.48,1.53);
    box(sample,silver,.14,.91,.81,-.30,y,z);
    for(let n=-4;n<=4;n++)box(sample,dark,.026,.87,.033,-.38,y,z+n*.081);
    cylinder(sample,silver,.058,.68,-.30,.7,z);
    const spectrum=unit('logarithmic optical spectrum',receiver);
    box(spectrum,dark,4.38,.47,.26,0,.76,.46);
    const slit=box(handle,gold,.037,.64,.30,0,.818,.46);
    const line=box(spectrum,warm,.044,.44,.038,0,.76,.60);
    updateSample=(s,d)=>{
      const peak=markerPoint(id,s,d),color=emission(d.wavelength??690);
      warm.color.setHex(s.power&&d.allowed?color:0x658798);
      line.visible=s.power&&!!d.allowed;line.position.x=x(peak??0);
      beam(vec(-2.83,y,z),vec(-.38,y,z),line.visible?.83:0,color);
      exit(vec(-.22,y,z),vec(line.position.x,.86,.41),line.visible?.92:0,color);
      slit.material=s.read?teal:gold;
    };
  }else if(isTrace){
    box(sample,dark,4.49,1.26,.15,0,1.172,z-.17);
    for(const side of [-1,1])box(sample,id==='quantum_box'?gold:silver,.10,1.38,.42,x(side>0?1:0),1.163,z);
    for(let i=0;i<=10;i++)box(sample,silver,.009,.064,.02,x(i/10),.647,z);
    box(handle,gold,.032,1.32,.037,0,1.189,z+.19);
    box(handle,cyan,.065,.06,1.55,0,.631,.38);
    const spot=mesh(handle,new THREE.SphereGeometry(.085,15,12),warm,0,0,z+.19);
    const dots=Array.from({length:145},(_,i)=>box(sample,teal,.024,.07,.057,x(i/144),1,z));
    updateSample=s=>{
      beam(vec(-2.82,y,z),vec(-2.16,y,z),s.power?.9:0);
      dots.forEach((dot,i)=>{
        dot.visible=s.power;
        const amplitude=traceData(id,s,i/144);
        dot.position.y=.74+amplitude*.925;
      });
      spot.visible=s.power;
      const k=cursorField(id,s);spot.position.y=.74+.925*traceData(id,s,normalized(k,s[k.key]));
    };
  }else{
    const mirror=unit('torsion paddle',sample);mirror.position.set(0,0,z);
    const surface=a.metal(0xe1ebef,{metalness:.46});
    const plate=box(mirror,surface,.11,1,1.23,0,y,0);
    cylinder(sample,silver,.046,1.12,0,.85,z);
    box(receiver,dark,1.53,.28,.82,0,.537,z);
    box(receiver,cyan,1.12,.07,.69,0,.707,z);
    wire(vec(.48,.63,z),vec(3.22,.58,z));
    updateSample=s=>{
      mirror.rotation.y=rad*s.tilt;
      plate.scale.y=.57+.625*Math.sqrt(s.area);plate.scale.z=.71+.715*Math.sqrt(s.area);
      surface.color.setHex(0x34484c).lerp(silver.color,s.reflectivity);
      const brightness=.36+.64*Math.sqrt(s.intensity/2000);
      beam(vec(-2.85,y,z),vec(0,y,z),s.power?brightness:0,0xffdb69);
      exit(vec(-.10,y+.04,z),vec(-.1-1.29*Math.cos(2*rad*s.tilt),y+.04,z+1.29*Math.sin(2*rad*s.tilt)),s.power?s.reflectivity*brightness:0,0xffbd69);
    };
  }
  return {
    marking:handle,anchor:[0,.89,trackZ],
    update(s,d){
      const k=cursorField(id,s),setting=quantumBenches[id].fields[0];
      lamp(s.power?0x67fdd8:0x84969a);
      led(s[setting.key]+' '+setting.unit);
      handle.position.x=x(normalized(k,s[k.key]));dial(s[k.key]+' '+k.unit);
      startLabel(k.min+' '+k.unit);endLabel(k.max+' '+k.unit);
      const peak=markerPoint(id,s,d);
      target.visible=s.power&&peak!==null;target.position.x=x(peak??0);
      updateSample(s,d);
    }
  };
}

export function mountBench3D(api){
  const {apparatus:{id},getState,t,tag}=api;
  const a=opticsWorkshop(api,8.52,5.68);
  const {unit,dark,cyan,box}=a;
  const def=quantumBenches[id],items=controlsFor(id);
  const angular=id==='electron_bragg'||id==='compton_scattering';
  const parts={source:unit('source'),sample:unit('specimen'),receiver:unit('measurement assembly')};
  const panel=unit('digital meter',parts.receiver);panel.position.set(3.28,0,angular?-.93:-.65);
  box(panel,dark,1.54,.24,1.15,0,.50,0);
  box(panel,cyan,1.46,.49,1.04,0,.827,0);
  const display=a.label(panel,1.32,.676,0,1.079,0);
  const buttons=items.map(([key,label],i)=>a.button('quantum-'+key,label,(i-(items.length-1)/2)*1.39,2.22,()=>({type:key})));
  const assembly=angular?goniometer(api,a,id,parts,paint):linearBench(api,a,id,parts,paint);
  // The resting positions are visible before assembly and can be tapped
  // directly. The actual parts only enter the optical path after fitting.
  const idle={...getState(),power:false,read:false};
  assembly.update(idle,quantumSignal(id,idle));
  const previews={};
  for(const [i,key] of ['source','sample','receiver'].entries()){
    const preview=previews[key]=parts[key].clone(true);
    const coating=a.metal([0xffc674,0xc3edff,0x58e5d6][i],{transparent:true,opacity:.52,depthWrite:false});
    preview.traverse(node=>{
      if(!node.isMesh)return;
      node.castShadow=false;
      if(node.material.map)node.visible=false;
      node.material=coating;
    });
    preview.position.y+=.16;
    a.group.add(preview);
    api.register(preview,{id:'quantum-fit-'+key,up:(_,{moved})=>{
      if(!moved&&!getState()[key])api.dispatch({type:key});
    }});
    const hint=t(['Lắp','Fit'])+' · '+t(def.parts[i]);
    tag(preview,hint,{anchor:[i===2?3.28:0,1.53,i===2?-.6:0],priority:2});
  }
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:5});
  const value=s=>s.read?format.format(Number(def.values(s,quantumSignal(id,s))[def.columns[1].key].toFixed(9)))+' '+def.columns[1].unit:'—';
  tag(panel,()=>t(readings[id])+' · '+value(getState()),{priority:4,anchor:[0,1.44,0]});
  tag(assembly.marking,()=>{
    const s=getState(),f=cursorField(id,s);
    return t(captions[id])+' · '+format.format(s[f.key])+' '+f.unit;
  },{priority:3,anchor:assembly.anchor});
  tag(parts.source,()=>{
    const s=getState(),f=def.fields[0];
    const copy={hydrogen_lines:['Mức đầu','Initial n'],quantum_box:['Mức','Level'],radiation_pressure:['Phản xạ','Reflectivity']};return t(copy[id]??def.parts[0])+' · '+format.format(s[f.key])+' '+f.unit;
  },{priority:1,anchor:[0,1.86,0]});
  function paint(s){
    for(const key of Object.keys(parts)){
      parts[key].visible=s[key];previews[key].visible=!s[key];
    }
    const d=quantumSignal(id,s);
    assembly.update(s,d);display(value(s),'#97ffe0');
    buttons.forEach((lamp,i)=>{const key=items[i][0];lamp(s[key==='tare'?'tared':key]);});
  }
  return {view:{target:[0,.72,0],position:[-.74,7.6,8.3]},paint};
}
