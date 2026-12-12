import {airy_patternPractice,newton_ringsPractice,ringExperiments,ringObservation,ringSample,thin_filmPractice}
  from './interference-ring-practice.js?v=110';
import {slitHue} from './slit-optics-practice.js?v=103';
import {opticsWorkshop} from './wave-optics-three.js?v=104';

const words=(vi,en)=>[vi,en];
const clamp=(num,min,max)=>Math.min(max,Math.max(min,num));
const models={thin_film:thin_filmPractice,newton_rings:newton_ringsPractice,airy_pattern:airy_patternPractice};

function mountRings(api,id){
  const {getState,dispatch,t,register,tag}=api;
  const a=opticsWorkshop(api,9.25,4.78);
  const def=ringExperiments[id],practice=models[id];
  const film=id==='thin_film', newton=id==='newton_rings';
  const {THREE,group,vec,box,cylinder,unit,mesh,dark,gold,cyan,silver}=a;
  const y=1.27,z=-.62,xSource=-3.55,xSample=film?.31:newton?-.32:-1.2;
  const displayX=2.28;
  const format=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumFractionDigits:7});
  const glass=a.metal(0x78cdd5,{transparent:true,opacity:.56,depthWrite:false,side:THREE.DoubleSide});
  const lensGlass=a.metal(0xa6e2ea,{transparent:true,opacity:.53,depthWrite:false,side:THREE.DoubleSide});
  const ink=new THREE.MeshBasicMaterial({color:0x152531,toneMapped:false});
  const tint=new THREE.MeshBasicMaterial({color:0xb9d8d9,toneMapped:false});
  a.rail(-4.25,4.25,z);
  const source=unit('monochromatic source');
  source.position.set(xSource,0,z);
  const led=a.housing(source,gold);
  tag?.(source,()=>format.format(getState().wavelength)+' nm',{priority:2,anchor:[0,1.66,.19]});
  a.slot('optical sample mount',xSample,z);
  const sample=unit('optical sample');
  const divisor=unit('beam-splitter');
  const splitterX=film?-1.70:xSample;
  let adjustSample;
  if(film){
    a.opticalStand(sample);
    box(sample,dark,.14,1.01,.85,0,y,0);
    const filmLayer=box(sample,glass,.16,.86,.73,-.035,y,0);
    box(sample,ink,.036,.90,.76,.13,y,0);
    divisor.position.set(splitterX,0,z);
    a.opticalStand(divisor);
    const plate=box(divisor,glass,.07,.75,.69,0,y,0);
    plate.rotation.y=Math.PI/4;
    adjustSample=s=>{
      sample.position.set(xSample,0,z);
      sample.rotation.y=s.aligned?0:.44;
      filmLayer.scale.x=.045+.145*s.thickness/1000;
    };
  }else if(newton){
    box(sample,dark,.99,.22,.91,0,.45,0);
    const plate=box(sample,lensGlass,1.08,.07,.94,0,.59,0);
    const profile=Array.from({length:29},(_,i)=>{
      const radius=.46*i/28;
      return new THREE.Vector2(radius,.18*(radius/.46)**2);
    });
    profile.push(new THREE.Vector2(.46,.245),new THREE.Vector2(0,.245));
    const convex=mesh(sample,new THREE.LatheGeometry(profile,60),glass,0,.65,0);
    const rim=mesh(sample,new THREE.TorusGeometry(.46,.038,8,38),gold,0,.878,0);
    rim.rotation.x=Math.PI/2;
    for(const x of [-.56,.56])cylinder(sample,silver,.031,.50,x,.806,0);
    divisor.position.set(splitterX,0,z);
    const part=box(divisor,glass,.74,.058,.68,0,y,0);
    part.rotation.z=Math.PI/4;
    adjustSample=s=>{
      sample.position.set(xSample,0,z);
      const gap=s.aligned?0:.14;
      convex.position.y=.625+gap;
      convex.scale.y=1.23-.39*(s.curvature-2)/18;
      rim.position.y=convex.position.y+.245*convex.scale.y;
      plate.material.opacity=s.aligned?.75:.45;
    };
  }else{
    a.opticalStand(sample);
    const aperturePieces=[];
    for(let i=0;i<16;i++){
      const part=unit('aperture jaw',sample);
      part.position.y=y;
      part.rotation.x=i*Math.PI/8;
      const jaw=box(part,dark,.15,.26,.23,0,.32,0);
      aperturePieces.push(jaw);
    }
    mesh(sample,new THREE.TorusGeometry(.564,.047,9,52),gold,0,y,0).rotateY(Math.PI/2);
    adjustSample=s=>{
      sample.position.set(xSample,0,z);
      sample.rotation.y=s.aligned?0:.30;
      const hole=.13+.28*(s.diameter-5)/25;
      for(const jaw of aperturePieces){
        jaw.scale.y=.53-hole;
        jaw.position.y=(.56+hole)/2;
      }
    };
  }
  const receiver=unit('detector electronics');
  receiver.position.set(displayX,0,z+.18);
  box(receiver,dark,2.90,1.72,.26,0,1.26,0);
  box(receiver,cyan,2.64,1.55,.12,0,1.27,.155);
  box(receiver,silver,.76,.13,.57,0,.33,.04);
  cylinder(receiver,silver,.10,.58,0,.66,0);
  const graphic=a.graphic(receiver,2.37,1.34,[0,1.29,.224],[0,0,0]);
  const label=a.label(receiver,1.52,.23,0,.373,.64);
  let cache='', bitmap=null;
  function draw(s){
    const {canvas,ctx,refresh}=graphic;
    const {width:w,height:h}=canvas;
    const active=s.source&&s.sample&&s.receiver&&s.aligned&&s.lit;
    const optics={...s,read:false};
    const probeKey=newton?'radius':'radial';
    if(!film)delete optics[probeKey];
    const key=JSON.stringify(optics);
    if(cache!==key||!bitmap){
      cache=key;
      ctx.fillStyle='#102737';ctx.fillRect(0,0,w,h);
      const centerX=w/2,centerY=h*.51,maxR=h*.435;
      if(active&&film){
        const result=ringObservation(id,s).intensity;
        const grad=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,maxR);
        const hue=slitHue(s.wavelength);
        grad.addColorStop(0,`hsla(${hue},91%,69%,${result})`);
        grad.addColorStop(1,`hsla(${hue},91%,69%,0)`);
        ctx.fillStyle=grad;ctx.fillRect(centerX-maxR,centerY-maxR,2*maxR,2*maxR);
      }
      if(active&&!film){
        const hue=slitHue(s.wavelength);
        for(let step=128;step>=1;step--){
          const relative=step/128,I=ringSample(id,s,relative);
          ctx.fillStyle=`hsl(${hue},88%,${3+65*I}%)`;
          ctx.beginPath();ctx.arc(centerX,centerY,maxR*relative,0,2*Math.PI);ctx.fill();
        }
        ctx.fillStyle=newton?'#0c0c0c':'#e8fff3';
        ctx.beginPath();ctx.arc(centerX,centerY,2.5,0,2*Math.PI);ctx.fill();
      }
      bitmap=ctx.getImageData(0,0,w,h);
    }
    ctx.putImageData(bitmap,0,0);
    const heading=t(film?words('Tín hiệu phản xạ','Reflected signal'):newton?words('Vân phản xạ','Reflected fringes'):words('Màn cách 1 m','Screen at 1 m'));
    ctx.font='650 30px system-ui';ctx.fillStyle='#e7faff';ctx.textBaseline='top';ctx.textAlign='left';
    ctx.fillText(heading,31,21,w*.44);
    if(active&&!film){
      const x=w/2+h*.435*s[probeKey]/def.fields[probeKey].max, centerY=h*.51;
      ctx.strokeStyle='#ffdb86';ctx.lineWidth=5;
      ctx.beginPath();ctx.moveTo(x-23,centerY);ctx.lineTo(x+23,centerY);
      ctx.moveTo(x,centerY-23);ctx.lineTo(x,centerY+23);ctx.stroke();
    }
    refresh();
  }
  tag?.(receiver,()=>{
    const s=getState();
    const value=practice.measure(s);
    if(value)return 'I / I₀ · '+format.format(value.intensity);
    return t(words('Đầu dò','Detector'));
  },{priority:4,anchor:[0,2.13,.15]});
  const support=unit('optical detector at beam');support.position.set(film?splitterX:newton?xSample:3.79,0,film?.55:z);
  a.opticalStand(support);
  let screen;
  if(!film&&!newton){
    screen=unit('Airy measurement plane');
    screen.position.set(3.95,0,z);
    const frosted=a.metal(0xa4e4e8,{transparent:true,opacity:.50,depthWrite:false,side:THREE.DoubleSide});
    box(screen,frosted,.055,1.08,1.14,0,y,0);
    for(const dl of [-.58,.58])box(screen,silver,.078,1.15,.045,0,y,dl);
    for(const dy of [-.565,.565])box(screen,silver,.078,.036,1.21,0,y+dy,0);
    box(screen,cyan,.065,.026,.39,-.039,y+.36,0);
  }
  if(newton){
    const head=cylinder(support,dark,.158,.28,0,1.85,0);
    cylinder(support,tint,.087,.043,0,1.69,0);
    head.position.y=1.90;
  }else{
    const port=cylinder(support,dark,.176,.22,0,y,0);
    const lens=cylinder(support,tint,.116,.040,film?0:-.13,y,film?-.12:0);
    if(film){port.rotation.x=Math.PI/2;lens.rotation.x=Math.PI/2;}
    else{port.rotation.z=Math.PI/2;lens.rotation.z=Math.PI/2;}
  }
  let preview=null;
  const settings=Object.entries(def.fields);
  const shortNames={
    thickness:words('Bề dày','Thickness'),index:words('Chiết suất','Index'),wavelength:words('Bước sóng','Wavelength'),
    radius:words('Đầu dò','Detector'),radial:words('Đầu dò','Detector'),curvature:words('Bán kính cong','Curvature radius'),
    diameter:words('Khẩu độ','Aperture'),
  };
  const unitBySetting={thickness:'nm',wavelength:'nm',radius:'mm',radial:'mm',curvature:'m',diameter:'mm'};
  const controls=settings.map(([key,range],i)=>{
    const x=[-2.96,-.06,2.90][i],lane=.87,left=x-1.02,right=x+1.02,gripY=.52;
    const xAt=value=>left+(right-left)*(value-range.min)/(range.max-range.min);
    box(group,dark,2.38,.15,.40,x,.31,lane);
    const scale=a.label(group,1.84,.21,x,.330,lane+.39);
    const grip=unit('adjust '+key);
    box(grip,dark,.41,.19,.38,0,0,0);
    box(grip,gold,.36,.10,.32,0,.12,0);
    const horizontal=new THREE.Plane(vec(0,1,0),-gripY);
    let offset=0;
    function at(point){
      return clamp(Math.round(range.min+(point.x-offset-left)/(right-left)*(range.max-range.min)),range.min,range.max);
    }
    register(grip,{id:'rings-'+key,plane:horizontal,
      down(point){offset=point.x-grip.position.x;},
      move(point){preview={key,value:at(point)};paint(getState());},
      cancel(){preview=null;paint(getState());},
      up(point,{moved}){
        preview=null;
        if(moved)dispatch({type:'setting',key,value:at(point)});
        paint(getState());
      },
    });
    const marks=new Set([range.min,range.max,range.initial,{thickness:100,radius:74,radial:0,diameter:20}[key]]);
    for(const mark of marks)if(mark!==undefined)a.anchor('rings-'+key+'-'+mark,xAt(mark),gripY,lane);
    if(key!=='wavelength')tag?.(grip,()=>{
      const s=getState(),value=preview?.key===key?preview.value:s[key];
      return t(shortNames[key])+' · '+format.format(value/range.scale)+(unitBySetting[key]?' '+unitBySetting[key]:'');
    },{priority:key==='radius'||key==='radial'||key==='thickness'?3:1});
    return s=>{
      grip.position.set(xAt(s[key]),gripY,lane);
      scale(t(shortNames[key])+' '+format.format(s[key]/range.scale)+(unitBySetting[key]?' '+unitBySetting[key]:''));
    };
  });
  const split=[a.ray(.023),a.ray(.028),a.ray(.021),a.ray(.014)];
  const button=(key,name,x,command)=>a.button('rings-'+key,name,x,1.86,()=>command);
  const keys={
    source:button('source',words('Lắp nguồn','Fit source'),-3.72,{type:'fit',part:'source'}),
    sample:button('sample',words('Lắp mẫu','Fit sample'),-2.24,{type:'fit',part:'sample'}),
    receiver:button('receiver',words('Gắn đầu dò','Fit detector'),-.76,{type:'fit',part:'receiver'}),
    aligned:button('align',newton?words('Hạ kính','Seat lens'):words('Căn quang','Align'),.73,{type:'align'}),
    lit:button('power',words('Nguồn','Power'),2.22,{type:'power'}),
    read:button('read',words('Đọc số','Read'),3.70,{type:'read'}),
  };
  const beamColor=new THREE.Color();
  function paint(s){
    const shown=preview?{...s,[preview.key]:preview.value,read:false}:s;
    const hue=beamColor.setHSL(slitHue(shown.wavelength)/360,.91,.62,THREE.SRGBColorSpace);
    const light=shown.source&&shown.lit;
    const aligned=shown.sample&&shown.aligned;
    const result=ringObservation(id,shown);
    source.visible=shown.source;
    sample.visible=shown.sample;
    divisor.visible=shown.sample&&(film||newton);
    support.visible=shown.receiver;
    if(newton) support.position.x=xSample+.40*shown.radius/200;
    if(screen){
      screen.visible=shown.receiver;
      support.position.z=z+.52*shown.radial/300;
    }
    receiver.visible=shown.receiver;
    led(light?hue:0x829aab);
    tint.color.set(light&&aligned?hue:0xadcad0);
    adjustSample(shown);
    controls.forEach(control=>control(shown));
    const data=practice.measure(shown);
    label(data?'I / I₀ '+format.format(data.intensity):'—');
    for(const [key,paintKey] of Object.entries(keys))paintKey(shown[key]);
    draw(shown);
    const from=vec(xSource+.44,y,z), at=vec(film||newton?splitterX:xSample,y,z);
    split[0](from,at,light?.86:0,hue);
    if(film){
      const samplePoint=vec(xSample-.14,y,z);
      split[1](at,samplePoint,light&&shown.sample?.61:0,hue);
      split[2](samplePoint,vec(splitterX,y+.055,z+.04),light&&aligned?.55:0,hue);
      split[3](at,vec(splitterX,y,.48),light&&aligned?Math.max(.009,result.intensity)*.85:0,hue);
    }else if(newton){
      split[1](at,vec(xSample,.65,z),light&&shown.sample?.61:0,hue);
      split[2](vec(xSample,.66,z+.07),vec(xSample,1.75,z+.07),light&&aligned?.54:0,hue);
      split[3](vec(xSample,.66,z-.07),vec(xSample,1.75,z-.07),light&&aligned?.49:0,hue);
    }else{
      split[1](at,vec(3.68,y,z),light&&aligned?.78:0,hue);
      split[2](at,vec(3.68,y+.42,z+.28),light&&aligned?.30:0,hue);
      split[3](at,vec(3.68,y-.42,z-.28),light&&aligned?.30:0,hue);
    }
  }
  return {paint,view:{target:[0,.83,0],position:[1.45,6.06,10.30]}};
}

export const mountThinFilm3D=api=>mountRings(api,'thin_film');
export const mountNewtonRings3D=api=>mountRings(api,'newton_rings');
export const mountAiryPattern3D=api=>mountRings(api,'airy_pattern');
