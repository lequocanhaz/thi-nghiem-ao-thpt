import {focusLayout,focusLensX,focusObservation,focusOptics,focusRays} from './focus-optics-practice.js?v=109';
import {slitHue} from './slit-optics-practice.js?v=103';
import {opticsWorkshop} from './wave-optics-three.js?v=104';

const words=(vi,en)=>[vi,en];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const axisY=1.26,beamZ=-.25,lensX=focusLensX;
const gripY=.47,carriageLane=.61,leverLane=1.01;
const directAmber=0xffbd65,outgoingBlue=0xa1f3ff;

function mountFocus(api,id){
  const {getState,dispatch,t,tag}=api;
  const a=opticsWorkshop(api,9.24,4.60);
  const {THREE,group,vec,mesh,unit,box,cylinder,dark,silver,cyan,gold}=a;
  const camera=id==='camera_defocus',eye=id==='eye_correction',spherical=id==='spherical_aberration',chromatic=id==='chromatic_lens';
  const spec=focusOptics[id];
  const format=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumFractionDigits:4});
  const value=(n,suffix)=>format.format(n)+' '+suffix;
  const settings=Object.fromEntries(spec.fields.map(field=>[field.key,field]));
  const stand=(name,x)=>{const obj=unit(name);obj.position.set(x,0,beamZ);return obj;};
  function makeGrip(parent,x,y,z,material=cyan){
    const obj=unit('instrument grip',parent);
    obj.position.set(x,y,z);
    box(obj,dark,.49,.175,.34,0,0,0);
    box(obj,material,.41,.15,.28,0,.086,0);
    return obj;
  }
  a.rail(-4.45,4.4,beamZ);
  a.slot('optic seat',lensX,beamZ);
  for(let x=-4.28;x<=4.2;x+=.28)box(group,silver,.013,.01,.077,x,.303,.29);

  let draft=null;
  const horizontal=new THREE.Plane(vec(0,1,0),-gripY);
  function moveSetting(name,object,field,plane,map){
    function next(point){
      const {min,max}=settings[field];
      return clamp(Math.round(map(point)),min,max);
    }
    api.register(object,{id:name,plane,
      move(point){draft={[field]:next(point)};paint(getState());},
      cancel(){draft=null;paint(getState());},
      up(point,{moved}){
        draft=null;
        if(moved)dispatch({type:field,value:next(point)});
        paint(getState());
      },
    });
  }
  function slider(key,left,right,caption,z=leverLane){
    const stop=settings[key];
    box(group,dark,right-left+.26,.145,.32,(left+right)/2,.34,z);
    for(let i=0;i<=10;i++)box(group,silver,.025,.013,i%5===0?.17:.09,left+(right-left)*i/10,.418,z);
    a.label(group,.88,.24,left-.03,.304,z+.29)(t(caption));
    const grip=makeGrip(group,left,gripY,z,gold);
    moveSetting('focus-'+key,grip,key,horizontal,p=>stop.min+(p.x-left)/(right-left)*(stop.max-stop.min));
    const x=value=>left+(right-left)*(value-stop.min)/(stop.max-stop.min);
    const points=key==='fNumber'?[14,40,80,160]:key==='wavelength'?[400,550,700]:
      key==='glasses'?[-1500,-500,-100,0]:[0,100,200,800];
    for(const point of points)a.anchor('focus-'+key+'-'+point,x(point),gripY,z);
    return {grip,paint(s){grip.position.x=x(s[key]);grip.visible=s[stop.requires];}};
  }
  const selectors=[];
  if(camera)selectors.push(slider('fNumber',-3.11,1.70,words('Khẩu độ','Aperture')));
  if(chromatic)selectors.push(slider('wavelength',-3.11,1.70,words('Bước sóng','Wavelength')));
  if(eye){
    selectors.push(slider('accommodation',-3.48,-.96,words('Điều tiết','Accommodation')));
    selectors.push(slider('glasses',.26,3.38,words('Kính thử','Trial lens')));
  }

  const source=stand('source',-3.66);
  const sourceLED=a.housing(source,gold,.92);
  const directive=new THREE.MeshBasicMaterial({color:directAmber,toneMapped:false});
  let rayEmitters;
  if(spherical){
    const row=box(source,dark,.22,1.48,.27,.543,axisY,0);
    box(row,silver,.98,.97,.43,.03,0,0);
    rayEmitters=[-1,1].map(sign=>{
      const emitter=unit('beam carriage',source);
      box(emitter,gold,.31,.18,.28,.61,0,0);
      cylinder(emitter,directive,.048,.06,.783,0,0).rotateZ(Math.PI/2);
      emitter.position.y=axisY+sign*.30;
      return emitter;
    });
    const verticalPlane=new THREE.Plane(vec(1,0,0),-(-3.57+.67));
    moveSetting('focus-heightRatio',rayEmitters[1],'heightRatio',verticalPlane,p=>(p.y-axisY)/.76*100);
    for(const height of [5,20,40,60,80])a.anchor('focus-heightRatio-'+height,-3.57+.67,axisY+height*.0076,beamZ);
  }else if(camera||eye){
    const arrow=unit('luminous reference',source);
    box(arrow,dark,.092,.71,.70,.54,axisY+.13,0);
    cylinder(arrow,directive,.022,.31,.61,axisY+.14,0);
    mesh(arrow,new THREE.ConeGeometry(.059,.090,12),directive,.61,axisY+.30,0);
  }else{
    for(const shell of [-1,1])cylinder(source,directive,.062,.047,.512,axisY+shell*.34,0).rotateZ(Math.PI/2);
  }
  if(camera||eye){
    const scale=camera?-3:-3.08;
    const sourceGrip=makeGrip(source,0,gripY,carriageLane-beamZ,gold);
    moveSetting('focus-object',sourceGrip,'object',horizontal,p=>(scale-p.x)/.19*100);
    for(const position of [50,100,200,300,400,500])a.anchor('focus-object-'+position,scale-position*.0019,gripY,carriageLane);
  }

  const lens=stand('optical assembly',lensX);
  a.opticalStand(lens);
  const glass=a.metal(eye?0x8fb8f3:0x7fdae5,{transparent:true,opacity:.64,depthWrite:false,side:THREE.DoubleSide});
  let surface,iris,trial,filterTint;
  if(spherical){
    const profile=[];
    for(let i=0;i<=32;i++){
      const f=i/32;
      profile.push(new THREE.Vector2(f*.76,1-Math.sqrt(1-f*f)));
    }
    surface=mesh(lens,new THREE.LatheGeometry(profile,48),glass,0,axisY,0).rotateZ(-Math.PI/2);
    mesh(lens,new THREE.TorusGeometry(.766,.036,10,50),dark,.46,axisY,0).rotateY(Math.PI/2);
  }else{
    mesh(lens,new THREE.TorusGeometry(.50,.044,10,44),dark,0,axisY,0).rotateY(Math.PI/2);
    const profile=[];
    for(const sign of [-1,1])for(let i=0;i<=14;i++){
      const r=(sign===-1?i:14-i)/14;
      profile.push(new THREE.Vector2(r*.465,sign*(.025+.088*(1-r*r))));
    }
    surface=mesh(lens,new THREE.LatheGeometry(profile,48),glass,0,axisY,0).rotateZ(-Math.PI/2);
    if(camera){
      const finish=a.metal(0x263d4b,{side:THREE.DoubleSide});
      mesh(lens,new THREE.CylinderGeometry(.654,.654,.51,44,1,true),finish,.14,axisY,0).rotateZ(Math.PI/2);
      iris=unit('iris jaws',lens);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4,blade=unit('iris blade',iris);
        blade.position.set(-.20,axisY,0);blade.rotation.x=angle;
        box(blade,silver,.074,.33,.13,0,.372,0);
      }
    }
  }
  const accessory=stand('measurement accessory',lensX);
  if(eye){
    accessory.position.x=lensX-.62;
    a.opticalStand(accessory);
    mesh(accessory,new THREE.TorusGeometry(.385,.043,9,36),gold,0,axisY,0).rotateY(Math.PI/2);
    trial=cylinder(accessory,a.metal(0xbd9ce8,{transparent:true,opacity:.47,depthWrite:false}),.344,.045,0,axisY,0);
    trial.rotation.z=Math.PI/2;
    box(group,a.metal(0x557d8d,{transparent:true,opacity:.34,depthWrite:false}),2.33,.96,.81,-.20,axisY,-.76);
  }else if(spherical){
    const liquid=a.metal(0x5abae0,{transparent:true,opacity:.28,depthWrite:false});
    box(accessory,liquid,1.46,1.50,.68,.75,axisY,-.37);
    box(accessory,silver,1.62,.052,.74,.75,axisY-.744,-.37);
  }else if(chromatic){
    accessory.position.x=lensX-.82;
    a.opticalStand(accessory);
    box(accessory,dark,.105,.92,.76,0,axisY,0);
    filterTint=a.metal(0x8fbfec,{transparent:true,opacity:.59,depthWrite:false});
    box(accessory,filterTint,.12,.75,.59,0,axisY,0);
  }
  const opticLabel=a.label(lens,.85,.29,0,axisY+.706,0);

  const detector=stand('detector',.7);
  a.opticalStand(detector);
  const screenMaterial=a.metal(camera?0xd7deca:eye?0xe8bcad:0xe7ebdd);
  box(detector,cyan,.121,1.27,.99,.05,axisY,0);
  box(detector,screenMaterial,.055,1.13,.86,-.027,axisY,0);
  box(detector,dark,.018,.013,.80,-.058,axisY,0);
  const focusSpot=new THREE.MeshBasicMaterial({color:0xea5c38,toneMapped:false,transparent:true,opacity:.60});
  const blurDisk=mesh(detector,new THREE.CircleGeometry(1,36),focusSpot,-.071,axisY,0);
  blurDisk.rotation.y=-Math.PI/2;
  const spots=[-1,1].map(()=>mesh(detector,new THREE.SphereGeometry(.039,14,10),directive,-.075,axisY,0));
  const detectorLabel=a.label(detector,1.01,.41,0,axisY+.739,0);
  if(!eye){
    const screenGrip=makeGrip(detector,0,gripY,carriageLane-beamZ,cyan);
    if(camera){
      function toFocus(position){
        const sensorMm=(position-lensX)/.53+49;
        return sensorMm>50?5*sensorMm/(sensorMm-50):500;
      }
      moveSetting('focus-focus',screenGrip,'focus',horizontal,p=>toFocus(p.x));
      for(const focus of [50,100,200,300,400,500]){
        const pos=focusLayout(id,focusObservation(id,{...getState(),focus})).detector;
        a.anchor('focus-focus-'+focus,pos,gripY,carriageLane);
      }
    }else{
      const scale=spherical?.084:.128;
      moveSetting('focus-screen',screenGrip,'screen',horizontal,p=>(p.x-lensX)/scale*100);
      const candidates=spherical?[5,10,14.45,20,30,50,60]:[10,15,19.05,19.68,25,30,40];
      for(const point of candidates)a.anchor('focus-screen-'+point,lensX+point*scale,gripY,carriageLane);
    }
  }

  const captions=[
    ['source',words('Nguồn','Source'),s=>s.source],['optic',words('Quang cụ','Optic'),s=>s.optic],
    ['detector',words('Đầu đo','Detector'),s=>s.detector],
    ['extra',camera?words('Vòng khẩu','Iris'):eye?words('Kính thử','Trial lens'):spherical?words('Nạp chất','Fill cell'):words('Lọc màu','Filter'),s=>s.extra],
    ...(eye?[['infinity',words('Vô cực','Infinity'),s=>s.infinity]]:[]),
    ['power',words('Đèn','Light'),s=>s.lit],['read',words('Đọc','Read'),s=>s.read],
  ];
  const buttons=captions.map(([key,caption,selected],i)=>{
    const button=a.button('focus-'+key,caption,(i-(captions.length-1)/2)*1.20,1.83,()=>({type:key}));
    return s=>button(selected(s));
  });
  const lines=Array.from({length:2},()=>({incident:a.ray(.026),out:a.ray(.021)}));
  const showsBlur=s=>(camera||eye)&&s.source&&s.lit&&s.optic&&(!camera||s.extra);
  function paintRays(rays,color){
    for(const [index,line] of lines.entries()){
      const ray=rays[index],point=([x,y])=>vec(x,axisY+y,beamZ);
      for(const [key,draw] of Object.entries(line)){
        if(ray)draw(point(ray[key][0]),point(ray[key][1]),.91,key==='incident'?color:chromatic?color:outgoingBlue);
        else draw(vec(),vec(1),0);
      }
    }
  }
  tag?.(lens,()=>{
    const s={...getState(),...draft},m=focusObservation(id,s);
    if(camera)return t(words('Khẩu','Aperture'))+' · f/'+format.format(m.fNumber);
    if(eye)return t(words('Điều tiết','Accommodation'))+' · '+value(m.accommodation,'D');
    if(spherical)return t(words('Độ cao tia / bán kính','Ray height / radius'))+' · '+format.format(m.heightRatio);
    return t(words('Bước sóng','Wavelength'))+' · '+value(m.wavelength,'nm');
  },{priority:2,anchor:[-.34,1.74,.04]});
  tag?.(detector,()=>{
    const s={...getState(),...draft},m=focusObservation(id,s);
    if(camera||eye)return t(words('Vệt nhòe','Blur spot'))+' · '+(showsBlur(s)?value(m.blur,'mm'):'—');
    return t(words('Vị trí màn','Screen position'))+' · '+value(m.screen,'cm');
  },{priority:3,anchor:[0,1.98,.07]});
  if(eye)tag?.(accessory,()=>t(words('Kính thử','Trial lens'))+' · '+value(focusObservation(id,{...getState(),...draft}).correction,'D'),
    {priority:2,anchor:[-.39,1.61,.05]});
  function paint(incoming){
    const s={...incoming,...draft},m=focusObservation(id,s),layout=focusLayout(id,m),rays=focusRays(id,s,m,layout);
    const color=chromatic&&s.extra?new THREE.Color().setHSL(slitHue(m.wavelength)/360,.94,.62,THREE.SRGBColorSpace):directAmber;
    source.position.x=layout.source;detector.position.x=layout.detector;
    source.visible=s.source;lens.visible=s.optic;detector.visible=s.detector;accessory.visible=s.extra;
    sourceLED(s.lit?color:0x93a7ac);directive.color.set(s.lit?color:0x849ca5);
    if(filterTint)filterTint.color.set(color);
    if(spherical){
      surface.scale.y=m.radius*.084;
      rayEmitters.forEach((part,index)=>{part.position.y=axisY+(index?1:-1)*m.heightRatio*.76;});
    }
    if(iris){
      iris.visible=s.extra;
      iris.children.forEach(part=>{part.children[0].position.y=.246+m.aperture*.006;});
    }
    if(trial)trial.scale.y=1+Math.abs(m.correction)*.06;
    blurDisk.visible=showsBlur(s);
    if(blurDisk.visible)blurDisk.scale.setScalar(clamp(.027+m.blur*(camera?1.15:2.4),.027,.49));
    for(const [index,spot] of spots.entries()){
      spot.visible=Boolean(rays[index])&&s.optic&&!(camera||eye);
      if(spot.visible)spot.position.y=axisY+clamp(rays[index].out[1][1],-.57,.57);
    }
    opticLabel(camera?'f/'+format.format(m.fNumber):eye?value(m.accommodation,'D'):spherical?'n '+format.format(m.index):
      value(m.wavelength,'nm'));
    detectorLabel(camera||eye?(showsBlur(s)?'Ø '+value(m.blur,'mm'):'—'):value(m.screen,'cm'));
    for(const selector of selectors)selector.paint(s);
    for(const button of buttons)button(s);
    paintRays(rays,color);
  }
  return {view:{target:[0,.70,.09],position:[-3.1,6.43,9.1]},paint};
}

export const mountCameraDefocus3D=api=>mountFocus(api,'camera_defocus');
export const mountEyeCorrection3D=api=>mountFocus(api,'eye_correction');
export const mountSphericalAberration3D=api=>mountFocus(api,'spherical_aberration');
export const mountChromaticLens3D=api=>mountFocus(api,'chromatic_lens');
