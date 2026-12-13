import {workshop} from './electrical-instruments-three.js?v=123';
import {waveFieldLabs,waveFieldProfile,water_refractionPractice,interferencePractice,standingPractice} from './wave-field-practice.js?v=123';

const words=(vi,en)=>[vi,en];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const radians=Math.PI/180;
const practices={water_refraction:water_refractionPractice,interference:interferencePractice,standing:standingPractice};
const short={
  angle:words('Góc tới','Incident'),depth1:words('Sâu A','Depth A'),depth2:words('Sâu B','Depth B'),
  x:words('Đầu dò x','Probe x'),z:words('Đầu dò z','Probe z'),phase:words('Pha B','Phase B'),
  probeX:words('Đầu dò','Probe'),length:words('Dài dây','Length'),mode:words('Bậc','Mode'),
};

function mountWaveField(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const a=workshop(api);
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,material,label,rack,switchBlock,meter}=a;
  const def=waveFieldLabs[id],practice=practices[id];
  const standing=id==='standing',water=id==='water_refraction';
  const view={position:[.97,7.0,10.5],target:[0,.73,0]};
  const number=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:6});
  const output=water?words('Góc truyền','Transmitted'):words('Biên độ','Amplitude');
  const deckTop=.15,deckWater=.56,wireZ=-.39,wireY=1.07;
  const probeSurface=new THREE.Plane(vector(0,1,0),-.73);
  const signal=new THREE.Color();
  let preview=null,time=0,lastFrame=0;
  rack();
  function fit(part,key){
    register(part,{id:'fw-fit-'+key,up:(_,gesture)=>{if(!gesture.moved)dispatch({type:'fit',part:key});}});
  }
  function marker(key,x,z,y=.73){
    const mark=box(group,paints.ink,[.001,.001,.001],x,y,z);
    mark.visible=false;
    register(mark,{id:'fw-'+key});
    return mark;
  }
  function tagSetting(part,key,options){
    const f=def.fields[key];
    tag?.(part,()=>t(short[key])+' · '+number.format((preview?.[key]??getState()[key])/f.scale)+(f.unit?' '+f.unit:''),options);
  }
  function clear(){preview=null;paint(getState());requestRender();}
  const driver=groupAt(0,0,0),part=groupAt(0,0,0),probe=groupAt(0,0,0);
  const driverFinish=material(0xf19a46),partFinish=material(0x31a6a5);
  const stem=material(0xd9e9ed,{metalness:.45});
  const gold=material(0xf8c56f);
  const mint=material(0xa7eee0);
  function base(item,body,width=.69){
    box(item,paints.ink,[width+.12,.16,.57],0,.18,0);
    box(item,body,[width,.35,.43],0,.399,0);
  }
  let displayFrame;
  const beam=box(probe,paints.orange,[.021,.024,.63],0,.72,-.35);
  beam.visible=false;
  const probeGrip=box(probe,paints.ink,[.49,.19,.57],0,.31,0);
  const probeHandle=box(probe,paints.teal,[.43,.20,.50],0,.50,0);
  cylinder(probe,stem,.054,.37,0,.70,0);
  cylinder(probe,mint,.121,.10,0,.83,0);
  if(water)fit(probe,'probe');
  else{
    const primary=def.primary;
    let offsetX,offsetZ;
    function destination(point){
      if(standing){
        const width=wireWidth(getState()),left=-width/2;
        return {probeX:clamp(Math.round((point.x-offsetX-left)*1000/width),0,1000)};
      }
      return {x:clamp(Math.round((point.x-offsetX)/.96*100),-250,250),
        z:clamp(Math.round((point.z-offsetZ+1.735)/.88*100),35,285)};
    }
    const gesture={plane:probeSurface,down(p){offsetX=p.x-probe.position.x;offsetZ=p.z-probe.position.z;},
      move(p){if(getState().probe){preview=destination(p);paint(getState());requestRender();}},cancel:clear,
      up(p,{moved}){
        if(!getState().probe){if(!moved)dispatch({type:'fit',part:'probe'});}
        else if(moved){
          const destinationValues=destination(p),s=getState();
          for(const [key,value] of Object.entries(destinationValues)){if(s[key]!==value)dispatch({type:'setting',key,value});}
        }else dispatch({type:'fit',part:'probe'});
        clear();
      }};
    register(probeGrip,{id:'fw-fit-probe',...gesture});
    register(probeHandle,{id:'fw-probe-motion',...gesture});
    tagSetting(probe,primary,{priority:3,anchor:[0,1.02,0]});
  }
  const power=switchBlock('fw-power',-3.10,1.96,[words('Bật sóng','Power'),words('Tắt sóng','Stop')],
    ()=>dispatch({type:'power'}),paints.orange);
  const read=meter('fw-read',2.81,1.93,output,()=>dispatch({type:'read'}));
  function rail(key,left,right,z){
    const f=def.fields[key],unit=f.unit;
    box(group,paints.ink,[right-left+.3,.095,.37],(right+left)/2,.335,z);
    for(let i=0;i<=10;i++)box(group,stem,[.026,.030,i%5===0?.23:.10],left+(right-left)*i/10,.39,z);
    const knob=groupAt(0,.52,z);
    box(knob,paints.ink,[.39,.22,.47],0,0,0);
    box(knob,paints.orange,[.34,.11,.41],0,.121,0);
    const put=value=>left+(right-left)*(value-f.min)/(f.max-f.min);
    const imprint=label(group,(left+right)/2,.355,z+.34,right-left+.08,.24,{background:'#182e40'});
    let offset=0;
    const plane=new THREE.Plane(vector(0,1,0),-.52);
    const convert=p=>clamp(Math.round(f.min+(f.max-f.min)*(p.x-offset-left)/(right-left)),f.min,f.max);
    register(knob,{id:'fw-'+key,plane,down(p){offset=p.x-knob.position.x;},
      move(p){preview={[key]:convert(p)};paint(getState());requestRender();},cancel:clear,
      up(p,{moved}){if(moved)dispatch({type:'setting',key,value:convert(p)});clear();}});
    for(const value of new Set([f.min,f.max,...(key==='angle'?[560]:[])]))marker(key+'-'+value,put(value),z,.52);
    tagSetting(knob,key,{priority:key===def.primary?3:1,anchor:[0,.59,0]});
    return s=>{
      knob.position.x=put(s[key]);
      imprint(t(short[key])+' '+number.format(s[key]/f.scale)+(unit?' '+unit:''));
    };
  }
  const keys=water?['angle','depth1','depth2']:standing?['length','mode']:['phase'];
  const lanes=water?[[-3.85,-1.77],[-1.0,.86],[1.59,3.82]]:standing?[[-3.21,-.86],[.04,2.37]]:[[-3.10,.40]];
  const sliders=keys.map((key,i)=>rail(key,...lanes[i],1.04));

  function wireWidth(s){return 3.4+2.97*(s.length-50)/150;}
  if(standing){
    base(driver,driverFinish);base(part,partFinish);
    cylinder(driver,stem,.11,.34,.42,.79,0).rotation.z=Math.PI/2;
    box(part,stem,[.30,.42,.42],0,.75,0);
    box(part,gold,[.33,.12,.55],0,.99,0);
    fit(driver,'driver');fit(part,'part');
    tag?.(driver,()=>t(def.parts.driver),{anchor:[0,.83,0],priority:1});
    for(const z of [-.10,.15])box(group,stem,[6.45,.065,.097],0,.27,z);
    const ticks=Array.from({length:21},(_,i)=>box(group,paints.blue,[.020,.04,i%5===0?.17:.081],0,.317,.24));
    const lineCount=94,geometry=new THREE.CylinderGeometry(.030,.030,1,7);
    const wire=Array.from({length:lineCount},()=>place(geometry,gold,group,0,wireY,wireZ));
    const up=vector(0,1,0),difference=vector(0,1,0);
    const mark=marker('probe-680',0,.38);
    displayFrame=(s,now)=>{
      const width=wireWidth(s),left=-width/2,dx=width/lineCount;
      driver.position.set(s.driver?left-.35:-3.53,deckTop,s.driver?wireZ:-1.86);
      part.position.set(s.part?width/2+.06:3.5,deckTop,s.part?wireZ:-1.86);
      probe.position.set(s.probe?left+width*s.probeX/1000:-1.43,deckTop,s.probe?.38:-1.66);
      mark.position.x=left+width*.68;
      beam.visible=s.probe&&s.running;
      ticks.forEach((tick,i)=>{tick.position.x=left+width*i/20;});
      const displacement=s.running?waveFieldProfile(id,s,now):()=>0;
      let y0=.245*displacement(0);
      for(const [i,segment] of wire.entries()){
        const y1=.245*displacement((i+1)/lineCount);
        segment.visible=s.driver&&s.part;
        segment.position.set(left+(i+.5)*dx,wireY+(y0+y1)/2,wireZ);
        segment.scale.y=Math.hypot(dx,y1-y0);
        segment.quaternion.setFromUnitVectors(up,difference.set(dx,y1-y0,0).normalize());
        y0=y1;
      }
    };
  }else{
    const glass=material(0x81cfdb,{transparent:true,opacity:.38,depthWrite:false});
    const step=material(0x448e98,{transparent:true,opacity:.69,depthWrite:false});
    const waterMaterial=material(0xffffff,{vertexColors:true,roughness:.28,metalness:.12,side:THREE.DoubleSide});
    const width=7.28,depth=3.36,centre=-.44;
    box(group,paints.ink,[width+.20,.11,depth+.21],0,.225,centre);
    box(group,paints.silver,[width+.10,.08,depth+.13],0,.299,centre);
    for(const z of [centre-depth*.5,centre+depth*.5])box(group,glass,[width,.39,.072],0,.454,z);
    for(const x of [-width*.5,width*.5])box(group,glass,[.072,.39,depth],x,.454,centre);
    const surfaceGeometry=new THREE.PlaneGeometry(width-.056,depth-.056,72,42);
    surfaceGeometry.rotateX(-Math.PI/2);
    const positions=surfaceGeometry.getAttribute('position');
    const colors=new THREE.BufferAttribute(new Float32Array(positions.count*3),3);
    positions.setUsage(THREE.DynamicDrawUsage);colors.setUsage(THREE.DynamicDrawUsage);
    surfaceGeometry.setAttribute('color',colors);
    const surface=place(surfaceGeometry,waterMaterial,group,0,deckWater,centre);
    surface.castShadow=false;
    base(driver,driverFinish);
    fit(driver,'driver');fit(part,'part');
    let paddle,shelf,separator,gauge;
    const plungers=[];
    if(water){
      paddle=box(driver,stem,[.19,.45,1.41],.42,.48,0);
      box(driver,paints.teal,[.52,.093,.27],0,.62,0);
      shelf=box(part,step,[1.55,.08,1.05],0,0,0);
      for(const x of [-.48,-.23,.02,.27,.52])box(part,mint,[.023,.018,.85],x,.051,0);
      separator=box(group,gold,[.034,.02,depth-.06],0,deckWater+.13,centre);
      gauge=place(new THREE.TorusGeometry(.45,.026,8,48,Math.PI),gold,probe,0,.67,-.15);
      gauge.rotation.x=-Math.PI/2;
      for(let i=0;i<=6;i++){
        const angle=i*Math.PI/6;
        const tick=box(probe,stem,[.022,.022,.094],.45*Math.cos(angle),.681,-.15-.45*Math.sin(angle));
        tick.rotation.y=angle-Math.PI/2;
      }
      tag?.(part,()=>getState().part?'':t(def.parts.part),{priority:1,anchor:[0,.27,0]});
    }else{
      base(part,partFinish);
      for(const [item,paint] of [[driver,gold],[part,mint]]){
        cylinder(item,stem,.052,.39,0,.72,.25);
        plungers.push(cylinder(item,paint,.14,.15,0,.84,.25));
      }
      marker('probe-88',.88*.96,-1.735+1.20*.88);
      tag?.(driver,()=>t(def.parts.driver),{priority:1,anchor:[0,.91,0]});
      tag?.(part,()=>t(def.parts.part),{priority:1,anchor:[0,.91,0]});
    }
    displayFrame=(s,now)=>{
      if(water){
        driver.position.set(s.driver?-2.9:-2.70,deckTop,s.driver?-.73:-2.19);
        driver.rotation.y=s.driver?-s.angle*radians/10:0;
        paddle.position.y=s.running?.40+.026*Math.cos(2*Math.PI*.35*now):.40;
        part.position.set(s.part?1.84:.43,s.part?.398:.436,s.part?centre:-1.81);
        shelf.scale.set(s.part?3.54:1.55,.08,s.part?3.11:1.05);
        separator.visible=s.part;
        probe.position.set(s.probe?1.30:3.01,deckTop,s.probe?.18:-1.59);
        gauge.rotation.z=s.angle*radians/10;
      }else{
        driver.position.set(s.driver?-.576:-2.88,deckTop,s.driver?-1.985:-1.81);
        part.position.set(s.part?.576:.92,deckTop,s.part?-1.985:-2.23);
        probe.position.set(s.probe?.96*s.x/100:2.52,deckTop,s.probe?-1.735+.88*s.z/100:-1.36);
        for(const [i,head] of plungers.entries())head.position.y=.81+(s.running?.065*Math.cos(2*Math.PI*1.25*now+i*s.phase*radians):0);
      }
      const profile=s.running?waveFieldProfile(id,s,now):()=>0;
      for(let i=0;i<positions.count;i++){
        const sceneX=positions.getX(i),sceneZ=positions.getZ(i)+centre;
        const x=water?sceneX*1.14:sceneX/.96;
        const z=water?(sceneZ-centre)*1.48:(sceneZ+1.735)/.88;
        const h=profile(x,z);
        positions.setY(i,h*.090);
        signal.setHSL(.524-Math.min(.035,Math.max(-.035,h*.019)),.54,clamp(.50+h*.112,.25,.72),THREE.SRGBColorSpace);
        colors.setXYZ(i,signal.r,signal.g,signal.b);
      }
      positions.needsUpdate=colors.needsUpdate=true;
      surfaceGeometry.computeVertexNormals();
    };
  }
  function paint(state){
    const s=preview?{...state,...preview,read:false}:state;
    if(!s.running)time=0;
    sliders.forEach(update=>update(s));
    power(s.running);
    displayFrame(s,time);
    const row=practice.measure(s),column=def.columns[1];
    read(row?number.format(row[column.key])+' '+column.unit:'—');
  }
  return {paint,view,frame(){
    const s=getState();
    if(!s.running){lastFrame=0;return false;}
    const now=(api.labTime?.performance??performance).now();
    if(lastFrame&&now-lastFrame<33)return true;
    if(lastFrame)time+=Math.min(.1,(now-lastFrame)/1000);
    lastFrame=now;
    displayFrame(preview?{...s,...preview}:s,time);
    return true;
  }};
}

export const mountWaterRefraction3D=api=>mountWaveField(api,'water_refraction');
export const mountInterferenceTank3D=api=>mountWaveField(api,'interference');
export const mountFixedStanding3D=api=>mountWaveField(api,'standing');
