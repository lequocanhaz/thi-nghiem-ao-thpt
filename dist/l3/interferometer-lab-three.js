import {interferometerLabs,interferometerObservation,interferometerSignal,michelsonPractice,
  fabry_perotPractice,fringe_visibilityPractice} from './interferometer-lab-practice.js?v=112';
import {opticsWorkshop} from './wave-optics-three.js?v=122';
import {slitHue} from './slit-optics-practice.js?v=103';

const words=(vi,en)=>[vi,en];
const clip=(n,min,max)=>Math.max(min,Math.min(max,n));
const models={michelson:michelsonPractice,fabry_perot:fabry_perotPractice,fringe_visibility:fringe_visibilityPractice};
const shorthand={
  mirror:words('Gương','Mirror'),gap:words('Khe gương','Mirror spacing'),wavelength:words('Bước sóng','Wavelength'),
  path:words('Chênh quang lộ','Path difference'),coherence:words('Kết hợp','Coherence'),
  ratio:words('Tỉ số chùm','Beam ratio'),reflectivity:words('Phản xạ','Reflectivity'),
};
const units={mirror:'µm',gap:'µm',wavelength:'nm',path:'mm',coherence:'mm'};

function mountLab(api,id){
  const {getState,dispatch,t,register,tag,apparatus}=api;
  const a=opticsWorkshop(api,9.48,4.74);
  const {THREE,group,vec,box,cylinder,unit,mesh,dark,silver,cyan,gold}=a;
  const spec=interferometerLabs[id],practice=models[id];
  const cavity=id==='fabry_perot', visibility=id==='fringe_visibility', isMichelson=id==='michelson';
  const y=1.27,z=-.51,splitX=-1.20,sourceX=-3.62;
  const primary=isMichelson?'mirror':cavity?'gap':'path';
  const fmt=new Intl.NumberFormat(t(words('vi-VN','en-US')),{maximumSignificantDigits:7});
  const output=spec.columns[1];
  const clearance=a.metal(0xa1e4e8,{transparent:true,opacity:.51,depthWrite:false,side:THREE.DoubleSide});
  const mirrorGlass=a.metal(0x86b6cd,{transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide});
  const source=unit('light source');
  const led=a.housing(source,gold);
  const beamColor=new THREE.Color();
  const dock=(obj,id,part)=>register(obj,{id:'ilo-'+id,up:(_,move)=>{
    if(!move.moved)dispatch({type:'fit',part});
  }});
  dock(source,'source','source');
  let splitter;
  a.rail(-4.40,2.50,z);
  if(!cavity){
    splitter=unit('beam splitter');
    a.opticalStand(splitter);
    box(splitter,silver,.106,.86,.79,0,y,0).rotation.y=Math.PI/4;
    box(splitter,clearance,.112,.79,.73,.01,y,.01).rotation.y=Math.PI/4;
    dock(splitter,'splitter','splitter');
    box(group,dark,.47,.16,1.90,splitX,.323,-1.24);
  }
  const mirrorA=unit('fixed mirror'), mirrorB=unit('moving mirror');
  for(const mirror of [mirrorA,mirrorB]){
    a.opticalStand(mirror);
    box(mirror,dark,.16,1.01,.88,0,y,0);
    box(mirror,silver,.086,.93,.79,-.10,y,0);
    box(mirror,mirrorGlass,.047,.83,.73,-.155,y,0);
    box(mirror,mirror===mirrorA?cyan:gold,.10,.073,.39,-.17,y+.44,0);
  }
  dock(mirrorA,'armA','armA');
  dock(mirrorB,'armB','armB');
  tag?.(mirrorA,()=>getState().armA?'':t(cavity?words('Gương vào','Input mirror'):words('Gương chuẩn','Reference mirror')),
    {priority:2,anchor:[0,1.65,0]});
  tag?.(mirrorB,()=>getState().armB?'':t(cavity?words('Gương ra','Output mirror'):words('Gương di động','Moving mirror')),
    {priority:2,anchor:[0,1.65,0]});
  const screen=unit('receiver with oscilloscope');
  box(screen,dark,2.50,1.68,.26,0,1.28,0);
  box(screen,cyan,2.43,1.52,.12,0,1.27,.151);
  box(screen,silver,.78,.13,.56,0,.35,.07);
  cylinder(screen,silver,.10,.57,0,.67,0);
  const picture=a.graphic(screen,2.22,1.31,[0,1.30,.227],[0,0,0]);
  const gauge=a.label(screen,1.65,.25,0,.390,.63);
  dock(screen,'detector','detector');
  const sensor=unit('photodiode head');
  a.opticalStand(sensor);
  const head=cylinder(sensor,dark,.17,.24,0,y,0);
  const tip=cylinder(sensor,clearance,.12,.03,cavity?-.13:0,y,cavity?0:-.145);
  head.rotation.set(cavity?0:Math.PI/2,0,cavity?Math.PI/2:0);
  tip.rotation.copy(head.rotation);
  dock(sensor,'detector-head','detector');
  tag?.(screen,()=>{
    const data=practice.measure(getState());
    return data?t(output.label)+' · '+fmt.format(data[output.key]):t(words('Đầu dò','Detector'));
  },{priority:4,anchor:[0,2.15,.11]});
  if(!visibility)tag?.(source,()=>getState().wavelength+' nm',{priority:1,anchor:[0,1.62,.30]});

  let preview=null;
  const controls=[];
  const planeHeight=.55;
  function slide(key,left,right,lane,labelX){
    const dial=spec.fields[key], cap=shorthand[key], unitLabel=units[key]??'';
    const center=(left+right)/2;
    box(group,dark,right-left+.32,.146,.40,center,.342,lane);
    for(let i=0;i<=10;i++)box(group,silver,.021,.021,i%5===0?.21:.10,left+(right-left)*i/10,.428,lane);
    const read=a.label(group,Math.min(2.48,right-left+.22),.24,labelX??center,.344,lane+.45);
    const knob=unit('control '+key);
    box(knob,dark,.45,.22,.40,0,0,0);
    box(knob,gold,.40,.118,.33,0,.125,0);
    const xAt=value=>left+(right-left)*(value-dial.min)/(dial.max-dial.min);
    const plane=new THREE.Plane(vec(0,1,0),-planeHeight);
    let offset;
    const valueAt=point=>clip(Math.round(dial.min+(point.x-offset-left)*(dial.max-dial.min)/(right-left)),dial.min,dial.max);
    register(knob,{id:'ilo-'+key,plane,
      down(point){offset=point.x-knob.position.x;},
      move(point){if(getState().phase!=='scanning'){preview={key,value:valueAt(point)};paint(getState());}},
      cancel(){preview=null;paint(getState());},
      up(point,{moved}){
        preview=null;
        if(moved)dispatch({type:'setting',key,value:valueAt(point)});
        paint(getState());
      },
    });
    for(const mark of new Set([dial.min,dial.initial,dial.max,{mirror:25,gap:25,reflectivity:30,path:0,ratio:40,coherence:20}[key]])){
      if(mark!==undefined)a.anchor('ilo-'+key+'-'+mark,xAt(mark),planeHeight,lane);
    }
    tag?.(knob,()=>{
      const effective=preview?.key===key?preview.value:getState()[key];
      if(key==='wavelength')return '';
      return t(cap)+' · '+fmt.format(effective/dial.scale)+(unitLabel?' '+unitLabel:'');
    },{priority:key===primary?3:1,anchor:[0,.058,0]});
    controls.push(s=>{
      knob.position.set(xAt(s[key]),planeHeight,lane);
      read(t(cap)+' '+fmt.format(s[key]/dial.scale)+(unitLabel?' '+unitLabel:''));
    });
  }
  slide(primary,-3.72,-1.54,.75);
  Object.keys(spec.fields).filter(key=>key!==primary).forEach((key,index)=>{
    slide(key,index===0?-.95:1.84,index===0?.97:4.02,.75);
  });
  const activeKeys=[
    a.button('ilo-align',cavity?words('Căn gương','Align mirrors'):words('Căn nhánh','Align arms'),-3.17,1.88,()=>({type:'align'})),
    a.button('ilo-power',words('Nguồn','Power'),-1.07,1.88,()=>({type:'power'})),
    isMichelson?a.button('ilo-zero',words('Đặt mốc','Zero arms'),1.0,1.88,()=>({type:'zero'})):
      visibility?a.button('ilo-scan',words('Quét vân','Scan fringes'),1.0,1.88,()=>({type:'scan'})):null,
    a.button('ilo-read',words('Đọc số','Read'),3.14,1.88,()=>({type:'read'})),
  ];
  const rays=Array.from({length:cavity?7:6},(_,i)=>a.ray(i===0?.025:.017));
  let previous='';
  function screenPaint(s,progress,data){
    const {canvas,ctx,refresh}=picture,{width:w,height:h}=canvas;
    const signal=s.aligned&&s.lit,signature=JSON.stringify([s,Math.round(progress*28)]);
    if(signature===previous)return;
    previous=signature;
    ctx.fillStyle='#102a3b';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#335c70';ctx.lineWidth=1.7;ctx.beginPath();
    for(let i=1;i<10;i++){ctx.moveTo(w*i/10,h*.16);ctx.lineTo(w*i/10,h*.93);}
    for(let i=1;i<6;i++){ctx.moveTo(w*.04,h*(.17+i*.12));ctx.lineTo(w*.96,h*(.17+i*.12));}
    ctx.stroke();
    ctx.fillStyle='#e2f7ff';ctx.font='600 33px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';
    const title=cavity?words('Công suất truyền','Transmission'):visibility?words('Quét cực đại và cực tiểu','Sweep: maximum and minimum'):
      words('Cường độ và pha','Intensity and phase');
    ctx.fillText(t(title),26,41,w*.88);
    if(!signal){refresh();return;}
    const trace=visibility?s.phase==='scanning'?progress:s.phase==='ready'?0:1:1;
    const domain=visibility?2:1;
    const peak=id==='michelson'?.5+.5*Math.cos(2*Math.PI*data.fringes):cavity?data.transmission:data.maximum;
    const toY=val=>h*(.87-.63*val/domain);
    const toX=f=>w*(.055+.89*f);
    if(trace>0){
      ctx.strokeStyle='#96f3d7';ctx.lineWidth=4.2;ctx.beginPath();
      for(let i=0;i<=240*trace;i++){
        const f=i/240,val=interferometerSignal(id,s,f,data);
        if(i)ctx.lineTo(toX(f),toY(val));
        else ctx.moveTo(toX(f),toY(val));
      }
      ctx.stroke();
    }
    const pixel=cavity||isMichelson?0:trace;
    const value=visibility?interferometerSignal(id,s,pixel,data):peak;
    ctx.fillStyle='#ffd97a';ctx.beginPath();ctx.arc(toX(pixel),toY(value),10,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#e8f9ff';ctx.font='600 30px system-ui';ctx.textAlign='right';
    if(cavity){
      const finesse=data.finesse===null?t(words('Không có bề rộng nửa cực đại','No half-maximum width')):'ℱ '+fmt.format(data.finesse);
      ctx.fillText(finesse,w*.94,h*.93,w*.75);
    }else if(visibility&&s.phase!=='ready'){
      ctx.fillText(t(words('Một chu kì','One cycle')),w*.94,h*.93,w*.75);
    }
    refresh();
  }
  function paint(s){
    const shown=preview?{...s,[preview.key]:preview.value,phase:'ready'}:s;
    const current=interferometerObservation(id,shown);
    const progress=shown.phase==='scanning'?apparatus?.progress?.()??0:0;
    const spectral=beamColor.setHSL(slitHue(visibility?550:shown.wavelength)/360,.94,.63,THREE.SRGBColorSpace);
    const light=shown.source&&shown.lit;
    source.position.set(shown.source?sourceX:-3.59,0,shown.source?z:-1.50);
    led(light?spectral:0x8aa4b2);
    if(splitter){
      splitter.position.set(shown.splitter?splitX:-2.38,0,shown.splitter?z:.03);
      splitter.rotation.y=shown.aligned?0:-.28;
    }
    const movable=cavity?.70+shown.gap*.0044:1.01+shown[primary]*(isMichelson?.0048:.0144);
    mirrorA.position.set(shown.armA?cavity?-.80:splitX:-.78,0,shown.armA?cavity?z:-1.93:-1.17);
    mirrorA.rotation.y=shown.armA&&!cavity?-Math.PI/2+(shown.aligned?0:.29):shown.aligned?0:-.20;
    mirrorB.position.set(shown.armB?movable:.46,0,shown.armB?z:-1.16);
    mirrorB.rotation.y=shown.aligned?0:.27;
    mirrorGlass.opacity=cavity?.28+.68*shown.reflectivity/100:.85;
    screen.position.set(shown.detector?3.12:3.00,0,shown.detector?-.37:.13);
    screen.rotation.y=shown.detector?0:-.13;
    sensor.position.set(cavity?2.77:splitX,0,cavity?z:.46);
    sensor.visible=shown.detector;
    controls.forEach(set=>set(shown));
    activeKeys[0](shown.aligned);activeKeys[1](shown.lit);
    activeKeys[2]?.(isMichelson?shown.zero:shown.phase!=='ready');activeKeys[3](shown.phase==='sampled');
    const data=practice.measure(shown);
    gauge(data?fmt.format(data[output.key]):'—');
    screenPaint(shown,progress,current);
    const start=vec(source.position.x+.46,y,source.position.z);
    const split=vec(cavity?mirrorA.position.x-.17:splitX,y,z);
    const far=vec(movable-.16,y,z);
    const near=vec(splitX,y,-1.80);
    rays[0](start,split,light?.78:0,spectral);
    rays[1](split,far,light&&shown.armB&&(cavity?shown.armA:shown.splitter)?.59:0,spectral);
    if(cavity){
      for(let i=2;i<6;i++){
        const shift=(i-1)*.036;
        rays[i](vec(split.x,y+shift,z-.04),vec(far.x,y+shift,z+.04),light&&shown.aligned?.33/(i-1):0,spectral);
      }
      rays[6](far,vec(2.60,y,z),light&&shown.aligned&&shown.detector?Math.max(.025,.90*current.transmission):0,spectral);
    }else{
      const passed=light&&shown.splitter&&shown.armA;
      rays[2](split,near,passed?.61:0,spectral);
      rays[3](vec(near.x+.039,y+.043,near.z),vec(split.x+.039,y+.043,split.z),light&&shown.aligned?.57:0,spectral);
      rays[4](vec(far.x,y+.056,z+.052),vec(split.x,y+.056,z+.052),light&&shown.aligned?.46:0,spectral);
      const intensity=interferometerSignal(id,shown,progress,current);
      rays[5](split,vec(splitX,y,.38),light&&shown.aligned&&shown.detector?Math.max(.022,Math.min(.95,intensity*.65)):0,spectral);
    }
  }
  return {paint,view:{target:[0,.83,0],position:[1.07,6.03,10.10]},
    frame(){const s=getState();if(s.phase!=='scanning')return false;paint(s);return true;}};
}

export const mountMichelson3D=api=>mountLab(api,'michelson');
export const mountFabryPerot3D=api=>mountLab(api,'fabry_perot');
export const mountFringeVisibility3D=api=>mountLab(api,'fringe_visibility');
