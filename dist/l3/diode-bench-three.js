import {workshop} from './electrical-instruments-three.js?v=122';
import {diodeBenches,diodePractices,names,ports} from './diode-bench-practice.js?v=118';

const bridgeNodes={A:[-2.52,-1.63],B:[.49,-1.63],P:[-1.03,-2.28],N:[-1.03,-.82]};
const edges={D1:['A','P'],D2:['B','P'],D3:['N','B'],D4:['N','A']};
const clamp=x=>Math.max(0,Math.min(1,x));
const digits={half_rectifier:['U tải','Load V'],bridge_rectifier:['U tải','Load V'],
  rectifier_filter:['Độ gợn','Ripple'],zener_regulator:['U tải','Load V']};

function mountDiodeBench(api,id){
  const {getState,dispatch,tag}=api;
  const tools=workshop(api);
  const {THREE,t,group,register,paints,vector,box,cylinder,place,groupAt,label,rack,meter,switchBlock,probes}=tools;
  const model=diodePractices[id],def=diodeBenches[id];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const positions={
    source:[-3.38,-1.65],D1:[-1.70,-1.63],load:model.bridge?[.37,-.76]:[-.31,-.51],
    capacitor:[-.30,-1.60],scope:[2.65,-1.37],bridge:[-1.69,-1.64],
    series:[-1.72,-1.66],zener:[-.30,-1.60],meter:[2.60,-1.40],
  };
  rack();
  const modules=new Map();
  let showSignal,sourceLamp,dcScreen;
  const light=new THREE.MeshStandardMaterial({color:0x38dcd0,emissive:0x14776f,emissiveIntensity:.65});
  const alert=new THREE.MeshStandardMaterial({color:0xff6657,emissive:0x9d3520,emissiveIntensity:.65});

  function configure(key){
    const axis=edges[key]&&model.bridge?edges[key].map(point=>bridgeNodes[point]):null;
    if(axis){
      const [a,b]=axis;
      return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(a[1]-b[1],b[0]-a[0]),1.02];
    }
    const [x,z]=positions[key];
    return [x,z,0,1.35];
  }
  for(const key of def.parts){
    const [x,z,angle,width]=configure(key);
    const casing=key==='scope'||key==='meter';
    const diode=key.startsWith('D')||key==='zener',polar=def.polar.includes(key);
    const socket=groupAt(x,.17,z);
    socket.rotation.y=angle;
    const dock=box(socket,paints.ink,[casing?2.58:width+.10,.15,casing?1.02:.69],0,.083,0);
    if(polar){
      const side=key==='capacitor'?-1:1;
      box(socket,paints.terminal,[.063,.03,.59],side*(width/2-.041),.168,0);
    }
    const module=groupAt(x,.24,z);
    const part=new THREE.Group();module.add(part);
    let band,turn=null,gauge;
    if(diode){
      const can=cylinder(part,key==='zener'?paints.purple:paints.ink,.115,width*.66,0,.37,-.03);
      can.rotation.z=Math.PI/2;
      for(const side of [-1,1])cylinder(part,paints.silver,.037,width*.26,side*width*.42,.37,-.03).rotation.z=Math.PI/2;
      band=cylinder(part,paints.shell,.123,.063,width*.22,.37,-.03);
      band.rotation.z=Math.PI/2;
    }else if(key==='capacitor'){
      cylinder(part,paints.blue,.233,.53,0,.36,-.04);
      cylinder(part,paints.shell,.197,.04,0,.646,-.04);
      box(part,paints.shell,[.066,.036,.32],.12,.675,-.04);
      for(const [i,dx] of [-.24,.24].entries())cylinder(part,i?paints.blue:paints.red,.057,.14,dx,.26,-.08);
    }else if(casing){
      box(part,paints.ink,[2.39,.98,1.06],0,.53,0);
      box(part,paints.shell,[2.29,.92,.06],0,.53,.548);
      if(key==='scope')showSignal=makeMonitor(part);
      else{
        box(part,paints.ink,[2.18,.50,.04],0,.54,.589);
        dcScreen=label(part,0,.54,.62,2.10,.43,{tilt:0,ink:'#b6ffe8',background:'#15394c'});
        label(part,0,.22,.59,1.85,.17,{tilt:0,ink:'#123449'})(t(names.meter));
      }
    }else if(key==='source'){
      box(part,paints.shell,[1.35,.63,.92],0,.38,0);
      box(part,paints.teal,[1.28,.042,.82],0,.715,0);
      box(part,paints.ink,[1.19,.24,.038],0,.48,.477);
      gauge=label(part,0,.481,.501,1.14,.20,{tilt:0,ink:'#b8ffe6'});
      for(const [i,x] of [-.48,.48].entries())cylinder(part,i?paints.red:paints.blue,.069,.12,x,.34,.48);
      sourceLamp=cylinder(part,paints.silver,.07,.07,.46,.75,.18);
    }else if(key==='bridge'){
      box(part,paints.teal,[1.09,.22,.85],0,.30,0);
      for(const x of [-.46,.46])for(const z of [-.33,.33])cylinder(part,paints.silver,.064,.20,x,.415,z);
      label(part,0,.43,0,.83,.37,{ink:'#14384b'})('~   +   −');
    }else{
      box(part,paints.frame,[1.25,.13,.63],0,.19,0);
      cylinder(part,paints.orange,.105,.79,0,.34,-.05).rotation.z=Math.PI/2;
      for(const offset of [-.24,-.08,.18,.27]){
        cylinder(part,paints.ink,.114,.038,offset,.34,-.05).rotation.z=Math.PI/2;
      }
    }
    const caption=casing?null:label(module,0,.270,diode?.26:.38,width,.21);
    if(polar){
      const index=def.polar.indexOf(key);
      turn=groupAt(model.bridge?-2.25+.72*index:x+.70,.18,model.bridge?.12:z+.60);
      box(turn,paints.shell,[.35,.17,.30],0,.17,0);
      label(turn,0,.266,0,.31,.24,{ink:'#173447'})(model.bridge?'↻'+(index+1):'↻');
      register(turn,{id:'diode-flip-'+key,up:()=>dispatch({type:'flip',key})});
    }
    register(module,{id:'diode-part-'+key,up:()=>dispatch({type:'part',key})});
    if(['source','capacitor','load','zener'].includes(key)){
      tag?.(module,()=>getState().powered?partValue(getState(),key):'',{priority:key==='source'?1:2,anchor:[0,.62,-.22]});
    }
    modules.set(key,{module,part,dock,caption,gauge,turn,band,z,angle});
  }

  function partValue(state,key){
    const v=model.values(state);
    if(key==='source')return fmt.format(model.dc?v.input:model.filter?12:v.peak)+(model.dc?' V':' V AC');
    if(key==='load')return 'R '+fmt.format(v.resistance??v.load)+' Ω';
    if(key==='capacitor')return model.fitted(state,key)?'C '+fmt.format(v.capacity)+' µF':'';
    if(key==='series')return fmt.format(v.series)+' Ω';
    if(key==='zener')return '5.1 V';
    return key.startsWith('D')?key:t(names[key]);
  }
  function makeMonitor(part){
    const canvas=document.createElement('canvas');canvas.width=544;canvas.height=208;
    const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const screen=place(new THREE.PlaneGeometry(2.14,.76),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),
      part,0,.54,.59);
    screen.castShadow=screen.receiveShadow=false;
    let previous='';
    return (state,u)=>{
      const signature=JSON.stringify([state.powered,state.fitted,model.values(state),u]);
      if(previous===signature)return;
      previous=signature;
      ctx.fillStyle='#14384c';ctx.fillRect(0,0,544,208);
      ctx.strokeStyle='#486d7d';ctx.lineWidth=1.2;ctx.beginPath();
      for(let i=1;i<12;i++){ctx.moveTo(i*45.3,9);ctx.lineTo(i*45.3,195);}
      for(let i=1;i<8;i++){ctx.moveTo(7,i*25);ctx.lineTo(537,i*25);}
      ctx.stroke();
      if(state.powered){
        const signals=Array.from({length:145},(_,i)=>model.traces(state,i/144));
        for(const [channel,color] of ['#ffd293','#85ffdf'].entries()){
          ctx.strokeStyle=color;ctx.lineWidth=3.4;ctx.beginPath();
          signals.forEach((y,i)=>ctx[i?'lineTo':'moveTo'](9+i*526/144,99-80*y[channel]));
          ctx.stroke();
        }
        ctx.strokeStyle='#efffff';ctx.lineWidth=2.1;ctx.beginPath();
        ctx.moveTo(9+526*u,11);ctx.lineTo(9+526*u,182);ctx.stroke();
        ctx.fillStyle='#e2fff7';ctx.font='600 22px "Be Vietnam Pro",system-ui,sans-serif';ctx.textAlign='right';
        ctx.fillText(fmt.format(1000/model.values(state).frequency)+' ms',531,195);
      }
      texture.needsUpdate=true;
    };
  }
  const positionPosts={
    output:{x:-2.84,z:.48,tag:t(ports.output)},COM:{x:1.48,z:.75,tag:t(ports.COM)},
    input:{x:.77,z:.14,tag:t(ports.input)},
  };
  for(const {x,z,tag:caption} of Object.values(positionPosts)){
    const anchor=groupAt(x,.29,z);
    tag?.(anchor,()=>getState().powered?'':caption,{priority:4});
  }
  const placeProbes=probes({clips:[{id:'red',cColor:'red',alt:true,xOrigin:-3.67,zOrigin:1.03},
    {id:'blue',cColor:'blue',xOrigin:1.54,zOrigin:1.32}],positions:positionPosts,clipState:getState,
    connect(key,value){dispatch({type:'lead',key,value});}});
  const power=switchBlock('diode-power',-2.72,1.92,[['Bật nguồn','Switch on'],['Ngắt nguồn','Switch off']],
    ()=>dispatch({type:'power'}),paints.orange);
  const read=meter('diode-read',3.02,1.92,digits[id],()=>dispatch({type:'read'}));
  const left=-1.19,right=.69,z=1.14;
  box(group,paints.ink,[2.13,.16,.24],(left+right)/2,.24,z);
  const slide=box(group,paints.teal,[.29,.23,.34],left,.45,z);
  const minY=new THREE.Plane(vector(0,1,0),-.45);
  const position=s=>model.dc?(s.input-10)/30:s.cursor/360;
  let preview=null,offset=0;
  const sliderFraction=point=>clamp((point.x-offset-left)/(right-left));
  function setSlide(state){slide.position.x=left+(right-left)*(preview??position(state));}
  function restore(){
    preview=null;
    const state=getState();setSlide(state);
    showSignal?.(state,position(state));
    if(model.dc)setMeter(state);
  }
  register(slide,{id:'diode-adjust',plane:minY,down(point){offset=point.x-slide.position.x;},move(point){
    const s=getState();
    preview=sliderFraction(point);setSlide(s);
    showSignal?.(s,preview);
    if(model.dc)setMeter({...s,input:10+Math.round(30*preview)});
  },cancel:restore,up(point,{moved}){
    if(moved){
      const u=sliderFraction(point);
      dispatch(model.dc?{type:'field',key:'input',value:10+Math.round(30*u)}:{type:'cursor',value:5*Math.round(72*u)});
    }
    restore();
  }});
  tag?.(slide,()=>{
    const s=getState(),u=preview??position(s);
    return s.powered?model.dc?fmt.format((10+Math.round(30*u))/2)+' V':Math.round(360*u)+'°':'';
  },{priority:2});

  const wireMeshes=Array.from({length:35},()=>cylinder(group,paints.copper,.031,1,0,.224,0));
  const up=vector(0,1,0);
  function applyTraces(state){
    const routes=[];
    const path=(...points)=>routes.push(...points.slice(1).map((p,i)=>[points[i],p]));
    if(model.bridge){
      for(const [key,[start,end]] of Object.entries(edges)){
        const [a,b]=[bridgeNodes[start],bridgeNodes[end]];
        path(a,[a[0]+.22*(b[0]-a[0]),a[1]+.22*(b[1]-a[1])]);
        path(b,[b[0]+.22*(a[0]-b[0]),b[1]+.22*(a[1]-b[1])]);
      }
      path([-2.91,-1.64],bridgeNodes.A);path([-3.87,-1.60],[-3.87,-2.44],[.49,-2.44],bridgeNodes.B);
      path(bridgeNodes.P,[-1.03,-2.44],[.99,-2.44],[.99,-.76],[.82,-.76]);
      path(bridgeNodes.N,[-1.03,-.76],[-.08,-.76],[1.48,-.39],[1.48,.75]);
      path([.99,-.76],[.99,-.04],[-2.84,-.04],[-2.84,.48]);
    }else{
      const [leftSource,rightSource]=[[-3.85,-1.65],[-2.93,-1.65]];
      path(leftSource,[-3.85,.30],[1.48,.30],[1.48,.75]);
      path(rightSource,[-2.43,-1.65],[-2.23,-1.65]);
      if(model.dc){
        path([-1.18,-1.66],[-.30,-1.12],[-.30,-.64]);
        path([.26,-1.60],[.50,-1.60],[.50,-1.13],[-.30,-1.12]);
        path([-.86,-1.60],[-1.11,-1.60],[-1.11,.30]);
      }else if(model.filter){
        path([-1.19,-1.65],[-.99,-1.37],[-.99,-.54],[-.78,-.54]);
        if(model.fitted(state,'capacitor')){
          path([-.54,-1.65],[-.55,-.94],[-.99,-.94]);
          path([-.06,-1.65],[.50,-1.65],[.50,.30]);
        }
      }else{
        path([-1.18,-1.65],[-.96,-1.62],[-.96,-.54],[-.77,-.54]);
      }
      path([-.78,-.54],[-1.06,-.34],[-2.84,-.34],[-2.84,.48]);
      path([.25,-.54],[.50,-.54],[.50,.30]);
    }
    path([-3.36,-1.17],[-3.36,-1.05],[.77,-1.05],[.77,.14]);
    for(const [index,mesh] of wireMeshes.entries()){
      const segment=routes[index];
      mesh.visible=Boolean(segment);
      if(!segment)continue;
      const [a,b]=segment.map(([x,z])=>vector(x,.221,z));
      const direction=b.clone().sub(a);
      mesh.position.copy(a).lerp(b,.5);
      mesh.scale.y=direction.length();
      mesh.quaternion.setFromUnitVectors(up,direction.normalize());
    }
  }
  function setMeter(state){
    const q=state.powered?model.observe(state):null;
    dcScreen(q?q.output===null?t(['Vượt 0,5 W','Over 0.5 W']):fmt.format(q.output)+' V':'—');
    sourceLamp.material=q?.output===null?alert:state.powered?light:paints.silver;
  }
  function paint(state){
    const operating=state.powered?model.observe(state):null;
    for(const [key,{module,part,dock,caption,gauge,turn,band,z,angle}] of modules){
      const fitted=model.fitted(state,key),wrong=model.reversed(state,key);
      module.position.y=fitted?.24:.35;
      module.position.z=z+(fitted?0:-.06);
      module.rotation.y=angle;
      part.rotation.y=wrong?Math.PI:0;
      dock.material=fitted?wrong?paints.red:paints.teal:paints.ink;
      if(turn)turn.rotation.y=wrong?-.14:.02;
      if(band){
        const active=operating?.output>0&&(model.bridge?
          (operating.path===1?['D1','D3']:['D2','D4']).includes(key):key==='D1')||
          key==='zener'&&operating?.regulated===1;
        band.material=active?light:paints.shell;
      }
      caption?.(partValue(state,key));
      gauge?.(partValue(state,key));
    }
    if(model.dc)setMeter(state);
    else sourceLamp.material=state.powered?light:paints.silver;
    placeProbes(state);applyTraces(state);power(state.powered);setSlide(state);
    showSignal?.(state,preview??position(state));
    const result=model.measure(state),column=def.columns[1];
    read(result?fmt.format(result[column.key])+' V':'—');
  }
  return {paint,view:{position:[.48,8.50,10.5],target:[0,.54,0]}};
}

export const mountHalfRectifier3D=api=>mountDiodeBench(api,'half_rectifier');
export const mountBridgeRectifier3D=api=>mountDiodeBench(api,'bridge_rectifier');
export const mountRectifierFilter3D=api=>mountDiodeBench(api,'rectifier_filter');
export const mountZenerRegulator3D=api=>mountDiodeBench(api,'zener_regulator');
