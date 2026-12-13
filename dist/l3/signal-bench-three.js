import {workshop} from './electrical-instruments-three.js?v=122';
import {beatPractice,harmonic_timbrePractice,signalLayouts,soundPractice} from './signal-bench-practice.js?v=109';

const practices={sound:soundPractice,beat:beatPractice,harmonic_timbre:harmonic_timbrePractice};
const bounded=(v,min,max)=>Math.max(min,Math.min(max,v));
const settingLabels={
  f:['Tần số','Frequency','Hz'],a:['Áp suất','Pressure','Pa'],f1:['Tần số A','Frequency A','Hz'],
  difference:['Chênh lệch','Difference','Hz'],second:['Họa âm 2','Harmonic 2',''],
  third:['Họa âm 3','Harmonic 3',''],phase:['Con trỏ','Cursor','°'],
};

function mountSignal(api,id){
  const {getState,dispatch,t,register,tag,apparatus}=api;
  const {THREE,group,paints,material,box,cylinder,groupAt,place,vector,rack,meter,switchBlock,label}=workshop(api);
  const layout=signalLayouts[id], practice=practices[id], sound=id==='sound',timbre=id==='harmonic_timbre';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
  const view={position:[1.20,5.38,9.32],target:[0,.82,0]};
  rack();
  function source(key,hasBank){
    const part=groupAt(0,.17,-1.33);
    box(part,paints.ink,[1.10,1.05,.86],0,.58,0);
    box(part,hasBank?paints.purple:paints.orange,[1.026,.96,.12],0,.62,.438);
    if(hasBank){
      for(const [frequency,y] of [[2,.83],[3,.39]]){
        box(part,paints.silver,[.63,.23,.05],0,y,.513);
        label(part,0,y,.543,.54,.18,{tilt:0,ink:'#173b53'})(frequency+' f');
      }
    }else{
      place(new THREE.CircleGeometry(.307,32),paints.frame,part,0,.66,.512);
      place(new THREE.TorusGeometry(.30,.035,10,32),paints.silver,part,0,.66,.521);
      place(new THREE.SphereGeometry(.145,20,12).scale(1,1,.28),paints.teal,part,0,.66,.527);
    }
    const lamp=box(part,paints.terminal,[.09,.074,.026],.350,1.018,.511);
    register(part,{id:'signal-source-'+key,up:()=>dispatch({type:'fit',part:key})});
    tag?.(part,()=>t(hasBank?['Bộ họa âm','Harmonic bank']:key==='a'?['Nguồn A','Source A']:['Nguồn B','Source B']),
      {anchor:[0,.70,.40]});
    return s=>{
      part.position.set(key==='a'?s[key]?-3.23:-2.92:s[key]?-1.77:-1.36,s[key]?.34:.16,s[key]?-1.48:-.74);
      lamp.visible=Boolean(s.on&&s[key]);
    };
  }
  const sourceA=source('a',false), sourceB=sound?null:source('b',timbre);
  const scope=groupAt(1.72,.74,-1.24);
  box(scope,paints.ink,[3.33,1.64,.74],0,0,0);
  box(scope,paints.silver,[3.17,1.48,.09],0,0,.40);
  box(scope,paints.frame,[3.03,1.24,.11],0,.058,.451);
  const indicator=box(scope,paints.terminal,[.17,.075,.04],1.33,-.61,.49);
  label(scope,0,.77,.43,1.92,.138,{tilt:0,ink:'#edf8ff'})(t(['Máy hiện sóng','Oscilloscope']));
  const paper=document.createElement('canvas');
  paper.width=640;
  paper.height=228;
  const context=paper.getContext('2d'), surface=new THREE.CanvasTexture(paper);
  surface.colorSpace=THREE.SRGBColorSpace;
  const oscilloscopeGlass=new THREE.MeshBasicMaterial({map:surface,toneMapped:false});
  const pane=place(new THREE.PlaneGeometry(2.94,1.11),oscilloscopeGlass,scope,0,.052,.523);
  pane.castShadow=pane.receiveShadow=false;
  register(scope,{id:'signal-scope',up:()=>dispatch({type:'fit',part:'scope'})});
  const mic=groupAt(.03,.22,-.98);
  box(mic,paints.blue,[.53,.16,.51],0,.07,0);
  cylinder(mic,paints.silver,.058,.72,0,.4,0);
  cylinder(mic,paints.teal,.123,.32,0,.79,0).rotation.z=Math.PI/2;
  mic.visible=sound;
  const output=layout.columns[1];
  const read=meter('signal-read',2.82,1.82,output.label,()=>dispatch({type:'read'}));
  const power=switchBlock('signal-power',-2.99,1.86,[['Nguồn','Power'],['Đang bật','Power on']],()=>dispatch({type:'power'}),paints.terminal);
  const zero=switchBlock('signal-zero',-1.27,1.86,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],()=>dispatch({type:'zero'}),paints.shell);
  if(id!=='beat')switchBlock('signal-listen',.44,1.86,[['Nghe / dừng','Play / stop']],()=>apparatus?.listen?.(),paints.shell);
  const slides=Object.entries(layout.params).map(([key,settings],index)=>{
    const span=.76, x=Object.keys(layout.params).length===2?-1.99+index*3.45:-2.62+index*2.43;
    const fixedZ=.49,y=.44;
    box(group,paints.frame,[1.82,.24,.56],x,.26,fixedZ);
    box(group,paints.silver,[1.54,.042,.082],x,.392,fixedZ);
    const handle=groupAt(x,y,fixedZ);
    box(handle,paints.blue,[.35,.23,.48],0,.014,0);
    box(handle,paints.teal,[.33,.048,.32],0,.148,0);
    const [vi,en,unit]=settingLabels[key];
    label(group,x,.167,fixedZ+.46,1.48,.235,{ink:'#e1f3fb'})(t([vi,en]));
    const plane=new THREE.Plane(vector(0,1,0),-y);
    let preview=null,offset=0;
    const position=value=>x-span+(value-settings.min)/(settings.max-settings.min)*span*2;
    const fromPoint=point=>Math.round(settings.min+bounded((point.x-offset-x+span)/(span*2),0,1)*(settings.max-settings.min));
    const cancel=()=>{preview=null;paint(getState());};
    register(handle,{id:'signal-knob-'+key,plane,down(point){offset=point.x-handle.position.x;},
      move(point){
        preview=fromPoint(point);
        paint({...getState(),['adjust_'+key]:preview,read:false});
      },
      cancel,
      up(point,{moved}){
        preview=null;
        if(moved)dispatch({type:'field',key,value:fromPoint(point)});
        paint(getState());
      },
    });
    tag?.(handle,()=>t([vi,en])+' · '+fmt.format((preview??getState()['adjust_'+key])/settings.scale)+(unit?' '+unit:''));
    return s=>{handle.position.x=position(preview??s['adjust_'+key]);};
  });
  let trace='';
  function screen(s){
    const signature=JSON.stringify(s);
    if(trace===signature)return;
    trace=signature;
    const {width,height}=paper;
    context.fillStyle='#0e2c3d';context.fillRect(0,0,width,height);
    context.strokeStyle='#315769';context.lineWidth=1;
    context.beginPath();
    for(let i=1;i<12;i++){context.moveTo(width*i/12,0);context.lineTo(width*i/12,height);}
    for(let i=1;i<8;i++){context.moveTo(0,height*i/8);context.lineTo(width,height*i/8);}
    context.stroke();
    if(s.on){
      context.strokeStyle='#a3f6da';context.lineWidth=3;
      context.beginPath();
      for(let i=0;i<=640;i++){
        const f=i/640,x=12+(width-24)*f,y=height/2-99*practice.waveform(s,f);
        if(i)context.lineTo(x,y);else context.moveTo(x,y);
      }
      context.stroke();
      if(timbre){
        const x=12+(width-24)*s.adjust_phase/360;
        context.strokeStyle='#ffd583';
        context.beginPath();context.moveTo(x,12);context.lineTo(x,height-12);context.stroke();
      }
      const span=sound?'10 ms':timbre?'360°':fmt.format(200/s.adjust_difference)+' s';
      context.font='600 24px "Be Vietnam Pro",system-ui,sans-serif';
      context.fillStyle='#e4fcff';
      context.textAlign='right';
      context.fillText(span,width-14,height-12);
    }
    surface.needsUpdate=true;
  }
  function paint(s){
    sourceA(s);
    sourceB?.(s);
    slides.forEach(slide=>slide(s));
    scope.position.set(s.scope?1.65:1.88,s.scope?1.18:.91,s.scope?-1.29:-1.63);
    scope.rotation.y=s.scope?0:-.12;
    indicator.visible=s.on;
    mic.position.z=s.scope?-.92:-1.59;
    zero(s.zero);
    power(s.on);
    const row=practice.measure(s);
    read(row?fmt.format(row[output.key])+(output.unit?' '+output.unit:''):'—');
    screen(s);
  }
  return {paint,view};
}

export const mountSoundPitch3D=api=>mountSignal(api,'sound');
export const mountBeats3D=api=>mountSignal(api,'beat');
export const mountHarmonicTimbre3D=api=>mountSignal(api,'harmonic_timbre');
