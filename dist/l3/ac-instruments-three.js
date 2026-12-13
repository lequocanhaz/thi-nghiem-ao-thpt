import {workshop} from './electrical-instruments-three.js?v=123';
import {instruments,legends,partNames,scopeData,terminals} from './ac-instruments-practice.js?v=120';

const layouts={
  ac:{resistance:[-1.46,-1.45],sense:[.15,-1.45]},
  rlc_resonance:{inductance:[-1.58,-1.69],capacity:[.12,-1.69],resistance:[-.03,-.50],sense:[-1.58,-.50]},
  rlc_bandwidth:{inductance:[-1.58,-1.69],capacity:[.12,-1.69],resistance:[-.03,-.50]},
  ac_capacitance_bridge:{r1:[-1.58,-1.69],r2:[-1.58,-.50],reference:[.12,-1.69],sample:[.12,-.50]},
  transformer:{n1:[-1.58,-1.63],n2:[.06,-1.63],core:[-1.58,-.44],load:[.06,-.44]},
  meter_loading:{r1:[-1.58,-1.51],r2:[.12,-1.51]},
};
const isMeter=key=>['analyzer','scope','meter','null'].includes(key);
const powerText=[['Bật nguồn','Power on'],['Ngắt nguồn','Power off']];

function mount(api,id){
  const {getState,dispatch,tag}=api;
  const {THREE,t,register,group,paints,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock,probes}=
    workshop({...api,tag:(mesh,text,options)=>tag?.(mesh,text,options.priority===3?{...options,anchor:[0,-1.15,-1.58]}:options)});
  const lab=instruments[id],layout=layouts[id],dial=lab.dial;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const action=(type,key,value)=>dispatch({type,key:key??null,value:value??null});
  const location=key=>key==='source'?[-3.35,-1.55]:isMeter(key)?[2.57,-1.45]:layout[key];
  const bridge=id==='ac_capacitance_bridge',transformer=id==='transformer',loading=id==='meter_loading';
  const hasCursor=['ac','rlc_resonance','rlc_bandwidth'].includes(id);
  const words=(s,key)=>{
    const p=lab.params(s);
    if(key==='source'){
      if(transformer)return fmt.format(p.u1)+' V';
      if(loading)return fmt.format(p.voltage)+' V';
      if(id==='ac')return fmt.format(p.f)+' Hz';
      return '12 V RMS';
    }
    if(key==='sample')return 'Cₓ #'+s.sample;
    if(key==='n1'||key==='n2')return (key==='n1'?'N₁ ':'N₂ ')+s[key];
    if(key in lab.fields)return fmt.format(p[key])+' '+lab.fields[key].unit;
    return t(partNames[key]);
  };
  rack();

  // A visible copper track links the two terminals of each neighbouring socket.
  function path(...points){
    for(let i=1;i<points.length;i++){
      const [a,b]=points.slice(i-1,i+1).map(([x,z])=>vector(x,.185,z));
      const length=b.distanceTo(a),midpoint=a.clone().lerp(b,.5);
      const line=cylinder(group,paints.copper,.035,length,...midpoint.toArray());
      line.quaternion.setFromUnitVectors(vector(0,1,0),b.sub(a).normalize());
    }
  }
  const hi=[-2.84,-1.55],lo=[-3.85,-1.55],red=[-2.85,.53],blue=[1.49,.70];
  const ground=transformer?[.76,-.44]:lo;
  if(!bridge)path(ground,[ground[0],.34],[1.49,.34],blue);
  path(hi,[-2.84,-2.25],[.91,-2.25],[.91,.10]);
  if(bridge){
    path(hi,[-2.43,-1.69],[-2.43,-.50],[-2.07,-.50]);
    for(const z of [-1.69,-.50]){
      path([-2.43,z],[-2.12,z]);path([-1.05,z],[-.41,z]);
      path([.62,z],[.79,z],[.79,-.06]);
    }
    path([.79,-.06],[-3.85,-.06],lo);
    path([-.74,-1.69],[-.74,-1.15],[-2.85,-1.15],red);
    path([-.74,-.50],[-.74,.30],[1.49,.30],blue);
  }else if(transformer){
    path(hi,[-2.12,-1.63]);path([-1.04,-1.63],[-1.04,-2.06],[-3.85,-2.06],lo);
    path([-.47,-1.63],[-.66,-1.63],[-.66,-.44],[-.48,-.44]);
    path([.59,-1.63],[.76,-1.63],ground,[.59,-.44]);
    path([-.66,-.44],[-.66,-.05],[-2.85,-.05],red);
  }else if(id==='ac'||loading){
    const z=loading?-1.51:-1.45;
    path(hi,[-2.04,z]);path([-1.04,z],[-.39,z]);path([.64,z],[.77,z],[.77,.34]);
    const tap=loading?[-.74,z]:[-2.35,z];
    path(tap,[tap[0],-.27],[-2.85,-.27],red);
  }else{
    path(hi,[-2.11,-1.69]);path([-1.05,-1.69],[-.4,-1.69]);path([.62,-1.69],[.72,-1.69],[.72,-.50],[.50,-.50]);
    if(id==='rlc_resonance'){
      path([-.56,-.50],[-1.06,-.50]);path([-2.11,-.50],[-2.23,-.50],[-2.23,.34]);
      path([-1.58,-.50],[-1.58,-.07],[-2.85,-.07],red);
    }else{
      path([-.56,-.50],[-.70,-.50],[-.70,.34]);
      path([.72,-.50],[.72,-.07],[-2.85,-.07],red);
    }
  }
  if(transformer){
    box(group,paints.black,[2.06,.18,.75],-.76,.31,-1.63);
    for(const x of [-1.58,.06])box(group,paints.silver,[.28,.82,.31],x,.66,-1.63);
  }
  const paintsForParts=[];
  const meterLabel=lab.label;
  let repaintScreen;
  function addPart(key){
    const [x,z]=location(key),big=isMeter(key);
    const mount=groupAt(x,.15,z),part=groupAt(x,.25,z);
    const deck=box(mount,paints.ink,[big?2.48:1.46,.11,big?1.05:.82],0,.076,0);
    let status,turns=[],yoke;
    if(key==='source'){
      box(part,paints.shell,[1.32,.72,.83],0,.37,0);
      box(part,paints.teal,[1.28,.045,.79],0,.74,0);
      box(part,paints.ink,[1.21,.34,.05],0,.48,.425);
      for(const i of [-1,1])cylinder(part,i===1?paints.red:paints.blue,.075,.12,i*.48,.21,.44);
      status=cylinder(part,paints.silver,.065,.055,.39,.78,.12);
    }else if(big){
      box(part,paints.ink,[2.38,1.03,1.07],0,.57,0);
      box(part,paints.shell,[2.30,.96,.07],0,.56,.55);
      repaintScreen=screen(part);
    }else if(['capacity','sample','reference'].includes(key)){
      for(const i of [-1,1]){
        box(part,i===1?paints.teal:paints.blue,[.22,.52,.48],i*.14,.34,-.06);
        cylinder(part,paints.silver,.034,.38,i*.40,.27,-.06).rotation.z=Math.PI/2;
      }
    }else if(['n1','n2','inductance'].includes(key)){
      const vertical=key!=='inductance';
      if(!vertical)cylinder(part,paints.ink,.18,.98,0,.38,-.07).rotation.z=Math.PI/2;
      for(let i=0;i<14;i++){
        const ring=place(new THREE.TorusGeometry(vertical?.29:.22,.024,7,28),key==='n2'?paints.teal:paints.copper,
          part,vertical?0:-.47+i*.072,vertical?.19+.042*i:.38,vertical?0:-.07);
        if(vertical)ring.rotation.x=Math.PI/2;
        else ring.rotation.y=Math.PI/2;
        turns.push(ring);
      }
    }else if(key==='core'){
      box(part,paints.frame,[1.32,.22,.62],0,.19,0);
      box(part,paints.orange,[.82,.09,.39],0,.34,-.08);
      yoke=box(group,paints.silver,[2.02,.17,.45],-.76,1.16,-1.63);
    }else if(key==='sense'){
      cylinder(part,paints.copper,.044,1.18,0,.35,-.1).rotation.z=Math.PI/2;
      place(new THREE.TorusGeometry(.227,.062,8,30),paints.teal,part,0,.35,-.1).rotation.y=Math.PI/2;
      box(part,paints.shell,[.30,.10,.30],0,.56,-.08);
    }else{
      cylinder(part,paints.silver,.031,1.18,0,.30,-.07).rotation.z=Math.PI/2;
      cylinder(part,paints.orange,.138,.83,0,.30,-.07).rotation.z=Math.PI/2;
      for(const x of [-.28,-.15,.05,.29])cylinder(part,paints.ink,.145,.046,x,.30,-.07).rotation.z=Math.PI/2;
    }
    const text=big?null:key==='source'?label(part,0,.482,.46,1.14,.31,{tilt:0,ink:'#a6ffdd'}):
      label(part,0,.20,.35,1.34,.23,{background:'#173e51'});
    if(!big&&z<-1&&key!=='source'&&key!==dial){
      tag?.(group,()=>getState().powered?words(getState(),key):'',
        {priority:1,anchor:[x<0?-2.10:1.50,1.95,-1.85]});
    }
    register(part,{id:'ai-part-'+key,up:()=>action('part',key)});
    paintsForParts.push(s=>{
      const seated=lab.installed(s,key);
      deck.material=seated?paints.teal:paints.ink;
      part.position.y=seated?.26:.45;
      part.rotation.y=seated?0:-.11;
      text?.(words(s,key));
      if(status)status.material=s.powered?paints.orange:paints.silver;
      if(yoke)yoke.visible=seated;
      if(transformer)turns.forEach((mesh,i)=>{mesh.visible=i<3+Math.round(11*s[key]/500);});
    });
  }

  function screen(parent){
    const canvas=document.createElement('canvas');canvas.width=560;canvas.height=210;
    const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=place(new THREE.PlaneGeometry(2.17,.84),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),parent,0,.55,.595);
    mesh.castShadow=mesh.receiveShadow=false;
    let previous='';
    return s=>{
      const signature=JSON.stringify(s);
      if(signature===previous)return;
      previous=signature;
      ctx.fillStyle='#12314b';ctx.fillRect(0,0,560,210);
      ctx.fillStyle='#effcff';ctx.font='bold 27px "Be Vietnam Pro",system-ui,sans-serif';ctx.fillText(t(legends[id]),12,32);
      ctx.lineWidth=1.4;ctx.strokeStyle='#446778';ctx.beginPath();
      for(let i=0;i<=10;i++){ctx.moveTo(10+i*54,42);ctx.lineTo(10+i*54,201);}
      for(let i=0;i<=6;i++){ctx.moveTo(10,42+i*26);ctx.lineTo(550,42+i*26);}
      ctx.stroke();
      const pts=scopeData(lab,s);
      if(pts.length){
        for(const [k,col] of ['#ffd481','#72ffdc'].entries()){
          ctx.strokeStyle=col;ctx.lineWidth=4;ctx.beginPath();
          pts.forEach((pair,i)=>ctx[i?'lineTo':'moveTo'](10+540*i/(pts.length-1),120-75*pair[k]));
          ctx.stroke();
        }
        if(hasCursor){
          const x=10+540*lab.position(s);
          ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,41);ctx.lineTo(x,200);ctx.stroke();
        }
        if(bridge){
          const q=lab.observe(s);
          ctx.beginPath();ctx.moveTo(280,193);ctx.lineTo(280+169*q.direction*Math.tanh(q.imbalance/50),62);
          ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.stroke();
        }
      }
      texture.needsUpdate=true;
    };
  }
  lab.parts.forEach(addPart);
  const posts={sense:{x:red[0],z:red[1],tag:t(lab.sense)},COM:{x:blue[0],z:blue[1],tag:t(lab.negative??terminals.COM)},
    power:{x:.91,z:.10,tag:t(terminals.power)}};
  for(const {x,z,tag:caption} of Object.values(posts)){
    tag?.(groupAt(x,.3,z),()=>getState().powered?'':caption,{priority:4});
  }
  const wire=probes({clips:[{id:'red',cColor:'red',alt:true,xOrigin:2.47,zOrigin:.15},
    {id:'blue',cColor:'blue',xOrigin:3.57,zOrigin:.15}],positions:posts,clipState:getState,
    connect:(key,port)=>action('lead',key,port)});
  for(const [x,color] of [[2.47,paints.red],[3.57,paints.blue]]){
    cylinder(group,paints.ink,.135,.26,x,.29,.52);
    cylinder(group,color,.092,.04,x,.423,.52);
  }
  const source=switchBlock('ai-power',-2.84,1.97,powerText,()=>action('power'),paints.orange);
  const acquire=lab.action?switchBlock('ai-acquire',-.93,1.97,[lab.action],()=>action('acquire'),paints.shell):null;
  const read=meter('ai-read',3.02,1.92,meterLabel,()=>action('read'));
  const track=box(group,paints.ink,[2.28,.16,.29],-.50,.25,1.08);
  const handle=box(group,paints.teal,[.31,.25,.37],-.5,.43,1.08);
  for(let i=0;i<=10;i++)box(group,paints.silver,[.016,.02,i%5?.065:.11],-1.5+i*.201,.34,1.15);
  let offset=0,preview=null;
  const value=p=>lab.tick((p.x-offset+1.50)/2.01);
  const restore=()=>{preview=null;paint(getState());};
  register(handle,{id:'ai-dial',plane:new THREE.Plane(vector(0,1,0),-.43),
    down:p=>{offset=p.x-handle.position.x;},
    move:p=>{
      if(!lab.canAdjust(getState(),dial))return;
      preview=value(p);paint({...getState(),[dial]:preview,sampled:false});
    },
    up:(p,{moved})=>{if(moved)action('field',dial,value(p));restore();},cancel:restore});
  tag?.(group,()=>{
    const s=getState(),prop=lab.fields[dial];
    if(!s.powered&&preview===null&&!transformer)return '';
    return (transformer?'N₂ ':'')+fmt.format((preview??s[dial])/prop.scale)+(prop.unit?' '+prop.unit:'');
  },{priority:2,anchor:[-2.25,-1.25,3.25]});
  function paint(s){
    for(const fn of paintsForParts)fn(s);
    wire(s);source(s.powered);acquire?.(s.acquired);
    read(lab.display(s,t,fmt));
    handle.position.x=-1.5+lab.position(s)*2.01;
    track.material=lab.canAdjust(s,dial)?paints.ink:paints.frame;
    repaintScreen(s);
  }
  return {paint,view:{position:[.42,9.2,10.4],target:[0,.55,0]}};
}

export const mountAc3D=api=>mount(api,'ac');
export const mountRlcResonance3D=api=>mount(api,'rlc_resonance');
export const mountRlcBandwidth3D=api=>mount(api,'rlc_bandwidth');
export const mountAcCapacitanceBridge3D=api=>mount(api,'ac_capacitance_bridge');
export const mountTransformer3D=api=>mount(api,'transformer');
export const mountMeterLoading3D=api=>mount(api,'meter_loading');
