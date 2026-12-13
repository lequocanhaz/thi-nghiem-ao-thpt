import {workshop} from './electrical-instruments-three.js?v=123';
import {rcScopes,rc_lowpassPractice,rc_highpassPractice,rc_squarePractice,two_stage_rcPractice,rc_meter_loadingPractice}
  from './rc-scope-practice.js?v=113';

const models={rc_lowpass:rc_lowpassPractice,rc_highpass:rc_highpassPractice,rc_square:rc_squarePractice,
  two_stage_rc:two_stage_rcPractice,rc_meter_loading:rc_meter_loadingPractice};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

function mountScope(api,id){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock,probes}=workshop(api);
  const model=models[id], def=rcScopes[id], sine=def.kind==='sine', cascade=def.kind==='step';
  const result=def.columns[1],fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  rack();
  const source=groupAt(-3.18,.20,-1.59);
  box(source,paints.ink,[1.45,.75,1.05],0,.40,0);
  box(source,paints.orange,[1.25,.59,.11],0,.43,.537);
  for(const x of [-.43,.44])cylinder(source,paints.silver,.087,.18,x,.83,.17);
  const sourceName=label(source,0,.529,.599,1.04,.21,{tilt:0,ink:'#1f394c'});
  sourceName(def.kind==='square'?'0–12 V':sine?'AC':'12 V');
  register(source,{id:'rc-scope-source',up:()=>dispatch({type:'fit',part:'source'})});
  tag?.(source,()=>t(['Nguồn','Source'])+(sine?' · '+fmt.format(getState().frequency)+' Hz':''),{anchor:[0,.71,.45]});
  const circuit=groupAt(-1.53,.23,-1.58);
  box(circuit,paints.frame,[1.72,.18,1.23],0,.046,0);
  box(circuit,paints.terminal,[1.55,.07,1.06],0,.151,0);
  for(const x of [-.54,-.16,.21,.54])cylinder(circuit,paints.silver,.058,.31,x,.318,.19);
  const resistorFirst=id!=='rc_highpass';
  const resistor=cylinder(circuit,paints.orange,.109,.61,resistorFirst?-.32:.42,.43,-.22);
  resistor.rotation.z=Math.PI/2;
  for(const x of resistorFirst?[.19,.53]:[-.56,-.20])cylinder(circuit,paints.blue,.14,.33,x,.35,-.25);
  if(cascade)cylinder(circuit,paints.orange,.094,.51,.32,.40,-.42).rotation.z=Math.PI/2;
  if(def.kind==='meter'){
    box(circuit,paints.purple,[.43,.19,.33],.49,.29,.08);
    label(circuit,.49,.397,.08,.38,.24,{ink:'#eef4ff'})('Rₘ');
  }
  label(circuit,0,.20,.57,.99,.143,{ink:'#123548'})(cascade?'RC₁ / RC₂':resistorFirst?'R → C':'C → R');
  register(circuit,{id:'rc-scope-filter',up:()=>dispatch({type:'fit',part:'filter'})});
  const buffer=groupAt(-.26,.22,-2.02);
  if(cascade){
    box(buffer,paints.ink,[.58,.24,.68],0,.15,0);
    for(const x of [-.30,.30])for(const z of [-.16,0,.16])box(buffer,paints.silver,[.17,.066,.045],x,.11,z);
    label(buffer,0,.30,0,.45,.25,{ink:'#cff5fc'})('1×');
    register(buffer,{id:'rc-scope-buffer',up:()=>dispatch({type:'fit',part:'buffer'})});
    tag?.(buffer,()=>t(['Bộ đệm','Buffer']));
  }
  const scope=groupAt(1.77,1.0,-1.54);
  box(scope,paints.ink,[2.77,1.49,.81],0,0,0);
  box(scope,paints.silver,[2.61,1.35,.10],0,0,.42);
  box(scope,paints.frame,[2.46,1.11,.09],0,.025,.49);
  const ch1=box(scope,paints.orange,[.12,.067,.042],1.00,-.59,.498);
  const ch2=box(scope,paints.teal,[.12,.067,.042],1.24,-.59,.498);
  const img=document.createElement('canvas');
  img.width=584;
  img.height=238;
  const ctx=img.getContext('2d');
  const map=new THREE.CanvasTexture(img);
  map.colorSpace=THREE.SRGBColorSpace;
  const monitor=place(new THREE.PlaneGeometry(2.40,1.05),
    new THREE.MeshBasicMaterial({map,toneMapped:false}),scope,0,.052,.553);
  monitor.castShadow=monitor.receiveShadow=false;
  register(scope,{id:'rc-scope-scope',up:()=>dispatch({type:'fit',part:'scope'})});
  const fixed={in:{x:-3.14,z:.55,tag:'IN'},gnd:{x:1.48,z:.91,tag:'0 V'}};
  const branch=cascade?{first:{x:-1.42,z:.55,tag:'RC₁'},second:{x:-.25,z:.55,tag:'RC₂'}}:
    {cap:{x:-1.42,z:.55,tag:'C'},res:{x:-.25,z:.55,tag:'R'}};
  const updateWires=probes({
    clips:[{id:'sense',cColor:'orange',xOrigin:.40,zOrigin:-.23},{id:'return',cColor:'blue',xOrigin:2.18,zOrigin:-.20}],
    positions:{...fixed,...branch},clipState:()=>getState(),
    connect(lead,port){dispatch({type:'wire',lead,port});},
  });
  const zero=switchBlock('rc-scope-zero',-1.25,1.93,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],
    ()=>dispatch({type:'zero'}),paints.shell);
  const on=switchBlock('rc-scope-power',-3.02,1.93,[['Nguồn','Power'],['Đang bật','Power on']],
    ()=>dispatch({type:'power'}),paints.teal);
  const read=meter('rc-scope-read',2.97,1.91,result.label,()=>dispatch({type:'read'}));
  const slider=groupAt(-.09,.24,1.32);
  const center=.18,half=.84,scaleOf=s=>sine?Math.log(s.frequency/10)/Math.log(1000):s.cursor/100;
  box(group,paints.frame,[2.02,.14,.24],center,.229,1.25);
  box(slider,paints.teal,[.32,.23,.33],0,.10,0);
  const plane=new THREE.Plane(vector(0,1,0),-.40);
  let offset=0,preview=null;
  const until=point=>clamp((point.x-offset-center+half)/(half*2),0,1);
  function position(s){slider.position.x=center-half+(preview??scaleOf(s))*half*2;}
  register(slider,{id:'rc-scope-adjust',plane,down(point){offset=point.x-slider.position.x;},
    move(point){preview=until(point);position(getState());},
    cancel(){preview=null;position(getState());},
    up(point,{moved}){
      const q=until(point);
      preview=null;
      if(moved)dispatch(sine?{type:'field',key:'frequency',value:Math.round(10*1000**q)}:{type:'cursor',value:Math.round(q*100)});
      position(getState());
    }});
  tag?.(slider,()=>{
    const s=getState(),data=model.observe(s);
    if(sine)return t(['Tần số','Frequency'])+' · '+fmt.format(preview===null?s.frequency:Math.round(10*1000**preview))+' Hz';
    return t(['Con trỏ','Cursor'])+' · '+fmt.format(preview===null?data.t:model.observe(s,preview).t)+' s';
  },{priority:2});
  let previous='';
  function trace(s){
    const key=JSON.stringify(s);
    if(key===previous)return;
    previous=key;
    const {width,height}=img;
    ctx.fillStyle='#113045';
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#365c70';
    ctx.lineWidth=1.2;
    ctx.beginPath();
    for(let i=1;i<12;i++){const x=i*width/12;ctx.moveTo(x,0);ctx.lineTo(x,height);}
    for(let i=1;i<8;i++){const y=i*height/8;ctx.moveTo(0,y);ctx.lineTo(width,y);}
    ctx.stroke();
    if(s.powered){
      const samples=Array.from({length:257},(_,i)=>model.traces(s,i/256));
      for(const [channel,color] of ['#ffce8b','#91eddc'].entries()){
        ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();
        samples.forEach((values,i)=>{
          const x=9+(width-18)*i/256,y=(sine?height*.51:height*.85)-values[channel]*height*(sine?.38:.64);
          if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
        });
        ctx.stroke();
      }
      if(!sine){
        const x=9+(width-18)*s.cursor/100;
        ctx.strokeStyle='#e2f3f7';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,8);ctx.lineTo(x,height-8);ctx.stroke();
      }
      ctx.fillStyle='#e2f3f7';ctx.font='600 22px "Be Vietnam Pro",system-ui,sans-serif';ctx.textAlign='right';
      ctx.fillText(sine?fmt.format(2000/s.frequency)+' ms':fmt.format(model.observe(s,1).t)+' s',width-14,height-9);
    }
    map.needsUpdate=true;
  }
  function paint(s){
    source.position.set(s.source?-3.23:-3.16,.20,s.source?-1.31:-1.83);
    circuit.position.set(s.filter?-1.49:-1.59,.23,s.filter?-1.14:-1.87);
    buffer.position.set(s.buffer?-.35:-.45,.23,s.buffer?-1.04:-2.14);
    scope.position.set(s.scope?1.70:1.90,s.scope?1.14:.98,s.scope?-1.23:-1.59);
    ch1.visible=ch2.visible=s.powered;
    updateWires(s);
    position(s);
    on(s.powered);
    zero(s.zero);
    const row=model.measure(s);
    read(row?fmt.format(row[result.key])+(result.unit?' '+result.unit:''):'—');
    trace(s);
  }
  return {paint,view:{position:[1.62,6.35,10.1],target:[0,.70,-.05]}};
}

export const mountRcLowpass3D=api=>mountScope(api,'rc_lowpass');
export const mountRcHighpass3D=api=>mountScope(api,'rc_highpass');
export const mountRcSquare3D=api=>mountScope(api,'rc_square');
export const mountTwoStageRc3D=api=>mountScope(api,'two_stage_rc');
export const mountRcMeterLoading3D=api=>mountScope(api,'rc_meter_loading');
