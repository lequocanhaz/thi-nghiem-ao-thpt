import {workshop} from './electrical-instruments-three.js?v=123';
import {coilPractices,coilResponses,partsText,modes} from './coil-response-practice.js?v=117';

const bounds=(n,min,max)=>Math.max(min,Math.min(max,n));
const postLabels={COM:['COM','COM'],X:['Nguồn','Supply']};
const meterLabels={rl_response:['Dòng I','Current I'],lc_oscillator:['W điện','Electric W'],
  rlc_free:['Điện áp tụ','Capacitor voltage'],inductor_energy:['W từ','Magnetic W']};

function fitCoilBench(api,id){
  const {getState,dispatch,tag}=api;
  const {THREE,t,group,register,paints,vector,box,cylinder,place,groupAt,label,rack,meter,switchBlock,probes}=workshop(api);
  const practice=coilPractices[id],config=coilResponses[id],steady=practice.steady;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const readLabel=config.columns[1],voltageSupply=id==='rlc_free'?6:null;
  rack();
  const parts=new Map();
  const locations={
    source:[-3.27,-1.63],
    capacitor:[-1.67,-1.63],
    coil:[-.02,-1.66],
    resistor:id==='rl_response'?[-1.66,-1.64]:[-1.63,-.49],
    scope:[2.50,-1.37],
    flux:[2.48,-1.33],
  };
  const params=()=>practice.fields(getState());
  let sourceLED,scopeScreen,scopeUpdate,fluxScreen,fieldRings;
  for(const key of config.parts){
    const [x,z]=locations[key],large=key==='scope'||key==='flux';
    const slot=groupAt(x,.16,z);
    const recess=box(slot,paints.ink,[large?2.55:1.53,.15,large?1.08:.98],0,.09,0);
    const part=groupAt(x,.25,z);
    if(large){
      box(part,paints.ink,[2.46,.84,1.01],0,.44,0);
      box(part,paints.shell,[2.30,.85,.075],0,.44,.52);
      if(key==='scope'){
        const screen=makeScreen(part);
        scopeScreen=screen;
        scopeUpdate=screen.paint;
      }else{
        box(part,paints.ink,[2.18,.50,.03],0,.48,.568);
        fluxScreen=label(part,0,.48,.59,2.08,.40,{tilt:0,ink:'#a9f8e4',background:'#12334a'});
        label(part,0,.084,.577,1.8,.14,{tilt:0,ink:'#173447'})(t(partsText.flux));
      }
      for(const [i,p] of [paints.teal,paints.orange].entries())cylinder(part,p,.056,.11,.78+i*.23,.79,.47);
    }else if(key==='source'){
      box(part,paints.shell,[1.42,.54,.82],0,.32,0);
      box(part,paints.ink,[1.35,.27,.058],0,.43,.428);
      for(const x of [-.54,.54])cylinder(part,x<0?paints.blue:paints.red,.070,.14,x,.30,0);
      sourceLED=cylinder(part,paints.silver,.059,.10,.50,.63,.245);
    }else if(key==='capacitor'){
      box(part,paints.frame,[1.42,.16,.84],0,.18,0);
      for(const [i,xPlate] of [-.24,.24].entries()){
        box(part,i?paints.blue:paints.copper,[.09,.51,.61],xPlate,.46,-.08);
        cylinder(part,paints.silver,.061,.28,Math.sign(xPlate)*.48,.293,.10);
      }
      box(part,paints.shell,[.35,.47,.47],0,.44,-.08);
    }else if(key==='coil'){
      box(part,paints.frame,[1.41,.16,.86],0,.17,0);
      cylinder(part,paints.ink,.142,.94,0,.39,-.10).rotation.z=Math.PI/2;
      for(let i=0;i<11;i++){
        const winding=place(new THREE.TorusGeometry(.181,.029,8,30),paints.copper,part,-.40+i*.08,.40,-.10);
        winding.rotation.y=Math.PI/2;
      }
      fieldRings=steady?[.29,.38,.48].map((radius,i)=>{
        const ring=place(new THREE.TorusGeometry(radius,.016,8,36),paints.teal,part,0,.39,-.08);
        ring.rotation.y=(i-1)*.68+Math.PI/2;
        return ring;
      }):[];
    }else{
      box(part,paints.frame,[1.36,.16,.82],0,.18,0);
      cylinder(part,paints.orange,.109,.95,0,.36,-.11).rotation.z=Math.PI/2;
      for(const keyX of [-.31,-.16,.15,.31])cylinder(part,paints.ink,.12,.032,keyX,.36,-.11).rotation.z=Math.PI/2;
    }
    const value=()=>partValue(key);
    const display=key==='source'?label(part,0,.43,.472,1.16,.22,{tilt:0,ink:'#c8f9e2'}):
      large?null:label(part,0,.278,.32,1.42,.26,{ink:'#e3fcff'});
    if(['source','coil','capacitor'].includes(key)&&!(key==='coil'&&practice.charger)){
      tag?.(part,()=>getState().phase==='setup'?'':value(),{priority:1,anchor:[0,.53,-.22]});
    }
    register(part,{id:'coil-part-'+key,up:()=>dispatch({type:'part',key})});
    parts.set(key,{part,recess,display,value,z});
  }

  function partValue(key){
    const values=params();
    if(key==='source')return steady?fmt.format(values.current)+' A':fmt.format(voltageSupply??values.voltage)+' V';
    if(key==='coil')return 'L '+fmt.format(values.inductance)+(steady?' mH':' H');
    if(key==='capacitor')return 'C '+fmt.format(values.capacity)+' µF';
    if(key==='resistor')return 'R '+fmt.format(values.resistance)+' Ω';
    return t(partsText[key]);
  }
  function makeScreen(part){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=178;
    const g=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const mesh=place(new THREE.PlaneGeometry(2.17,.71),new THREE.MeshBasicMaterial({map,toneMapped:false}),part,0,.465,.584);
    mesh.castShadow=mesh.receiveShadow=false;
    let old='';
    function paint(state,fraction){
      const signature=JSON.stringify([state.phase,state.cursor,state.parts,practice.fields(state),fraction]);
      if(old===signature)return;
      old=signature;
      g.fillStyle='#133447';g.fillRect(0,0,512,178);
      g.strokeStyle='#3c6070';g.lineWidth=1.2;
      g.beginPath();
      for(let i=1;i<10;i++){g.moveTo(i*51.2,5);g.lineTo(i*51.2,167);}
      for(let i=1;i<6;i++){g.moveTo(6,i*28);g.lineTo(506,i*28);}
      g.stroke();
      if(state.phase==='active'){
        const data=practice.fields(state);
        const points=Array.from({length:129},(_,i)=>practice.normalized(state,i/128,data));
        for(const [channel,color] of ['#ffd091','#7ff3df'].entries()){
          g.beginPath();g.strokeStyle=color;g.lineWidth=3.25;
          points.forEach((sample,i)=>g[i?'lineTo':'moveTo'](8+i*496/128,81-64*sample[channel]));
          g.stroke();
          g.fillStyle=color;g.font='600 19px "Be Vietnam Pro",system-ui,sans-serif';
          g.fillText(config.channels[channel],17+118*channel,162);
        }
        g.strokeStyle='#f2ffff';g.lineWidth=2;g.beginPath();
        const x=8+496*fraction;
        g.moveTo(x,9);g.lineTo(x,147);g.stroke();
      }else if(state.phase==='charged'){
        g.fillStyle='#9ff3d4';g.font='600 25px "Be Vietnam Pro",system-ui,sans-serif';
        g.fillText(t(['Tụ đã nạp','Capacitor charged']),18,90);
      }
      map.needsUpdate=true;
    }
    return {paint};
  }

  const sense=steady?-2.91:-2.66;
  const posts={sense:{x:sense,z:.53,tag:t(config.sense)},X:{x:.12,z:-.19,tag:t(postLabels.X)},
    COM:{x:1.49,z:.79,tag:t(postLabels.COM)}};
  for(const {x,z,tag:caption} of Object.values(posts)){
    const anchor=groupAt(x,.31,z);
    tag?.(anchor,()=>getState().phase==='setup'?caption:'',{priority:4});
  }
  const connected=probes({clips:[{id:'red',cColor:'red',alt:true,xOrigin:-3.69,zOrigin:1.02},
    {id:'blue',cColor:'blue',xOrigin:1.55,zOrigin:1.35}],positions:posts,clipState:getState,
    connect(key,value){dispatch({type:'lead',key,value});}});
  const makeSwitch=(id,x,caption,type,paint)=>switchBlock(id,x,1.93,[caption],
    ()=>dispatch({type}),paint);
  const charge=practice.charger?makeSwitch('coil-charge',-3.00,modes.charge,'charge',paints.teal):null;
  const trigger=makeSwitch('coil-trigger',practice.charger?-1.16:-2.91,practice.triggerLabel,'trigger',paints.orange);
  const reset=makeSwitch('coil-reset',practice.charger?.66:-.86,modes.reset,'reset',paints.shell);
  const read=meter('coil-read',3.01,1.92,meterLabels[id],()=>dispatch({type:'read'}));
  let setCursor=()=>{};
  let fractionPreview=null;
  {
    const min=-.99,max=.77,z=1.08;
    box(group,paints.ink,[2.02,.17,.22],(min+max)/2,.245,z);
    const handle=box(group,paints.teal,[.29,.23,.34],min,.44,z);
    const readingFraction=s=>steady?s.current/50:s.cursor/100;
    tag?.(handle,()=>{
      const s=getState(),fraction=fractionPreview??readingFraction(s);
      if(s.phase!=='active')return '';
      return steady?fmt.format(fraction*5)+' A':fmt.format(practice.observed(s,fraction).time)+' s';
    },{priority:2});
    const plane=new THREE.Plane(vector(0,1,0),-.44);
    let offset=0;
    function fraction(point){return bounds((point.x-offset-min)/(max-min),0,1);}
    setCursor=state=>{handle.position.x=min+(max-min)*(fractionPreview??readingFraction(state));};
    function restore(){
      fractionPreview=null;
      const state=getState();
      setCursor(state);
      scopeUpdate?.(state,readingFraction(state));
      if(steady)paintFlux(state);
    }
    register(handle,{id:steady?'coil-current':'coil-cursor',plane,down(point){offset=point.x-handle.position.x;},move(point){
      const state=getState();
      fractionPreview=fraction(point);setCursor(state);
      scopeUpdate?.(state,fractionPreview);
      if(steady)paintFlux({...state,current:Math.round(50*fractionPreview)});
    },cancel:restore,up(point,{moved}){
      if(moved)dispatch(steady?{type:'field',key:'current',value:Math.round(50*fraction(point))}:
        {type:'cursor',value:Math.round(100*fraction(point))});
      restore();
    }});
  }

  const traceParts=Array.from({length:29},()=>cylinder(group,paints.copper,.037,1,0,.20,0));
  const Y=vector(0,1,0);
  function wireBoard(state){
    const fitted=key=>config.parts.includes(key)&&practice.fitted(state,key);
    const traces=[];
    const cable=(...points)=>traces.push(...points.slice(1).map((point,i)=>[points[i],point]));
    const source=fitted('source'),coil=fitted('coil'),resistor=fitted('resistor'),capacitor=fitted('capacitor');
    const SL=[-3.82,-1.63],SR=[-2.72,-1.63],LL=[-.55,-1.66],LR=[.53,-1.66];
    const common=[1.49,.79],probe=[sense,.53];
    if(practice.charger){
      const CL=[-2.20,-1.63],CR=[-1.13,-1.63],RL=[-2.13,-.49],RR=[-1.10,-.49];
      if(capacitor){
        cable(CR,[-1.02,-1.48],[-1.02,-.29],[sense,-.29],probe);
        cable(CL,[-2.31,-1.61],[-2.31,.18],[1.49,.18],common);
      }
      if(capacitor&&coil&&state.phase==='active'){
        cable(CR,[-.83,-1.63],LL);
        if(resistor){
          cable(LR,[.72,-1.66],[.72,-.49],RR);
          cable(RL,[-2.31,-.49]);
        }else{
          cable(LR,[.72,-1.66],[.72,.18]);
        }
      }
      if(source&&capacitor&&state.phase!=='active'){
        cable(SR,[-2.58,-2.14],[-1.13,-2.14],CR);
        cable(SL,[-3.82,.18],[-2.31,.18]);
      }
    }else if(steady){
      if(source&&coil){
        cable(SR,[-2.72,-2.14],[-.55,-2.14],LL);
        cable(LR,[.93,-1.66],[.93,.15],[-3.82,.15],SL);
      }
      if(fitted('flux')&&coil){
        cable([-.02,-1.25],[-.02,-.58],[sense,-.58],probe);
        cable([2.42,-.82],[1.49,-.82],common);
      }
    }else{
      const RL=[-2.18,-1.64],RR=[-1.14,-1.64];
      if(source&&coil)cable(SR,[-2.72,-2.20],[-.55,-2.20],LL);
      if(resistor){
        cable(RR,[-.97,-1.38],[-.97,-.35],[sense,-.35],probe);
        cable(RL,[-2.31,-1.60],[-2.31,.13],[1.49,.13],common);
        if(coil)cable(LR,[.74,-1.66],[.74,-.35],[-.97,-.35]);
        if(source)cable(SL,[-3.82,.13],[-2.31,.13]);
      }
    }
    if(source)cable([-3.30,-1.21],[-3.30,-.93],[.12,-.93],[.12,-.19]);
    for(const [i,line] of traceParts.entries()){
      const ends=traces[i];
      line.visible=Boolean(ends);
      if(!ends)continue;
      const [p,q]=ends.map(([x,z])=>vector(x,.199,z));
      const direction=q.clone().sub(p);
      line.position.copy(p).lerp(q,.5);
      line.scale.y=direction.length();
      line.quaternion.setFromUnitVectors(Y,direction.normalize());
    }
  }
  function paint(state){
    const active=state.phase==='active';
    for(const [key,{part,recess,display,value,z}] of parts){
      const fitted=practice.fitted(state,key);
      part.position.y=fitted?.235:.35;
      part.position.z=z+(fitted?.04:-.12);
      part.rotation.y=fitted?0:-.04;
      recess.material=fitted?paints.teal:paints.ink;
      display?.(value());
    }
    sourceLED.material=state.phase==='charged'||active&&!practice.charger?paints.teal:paints.silver;
    connected(state);wireBoard(state);
    setCursor(state);scopeScreen?.paint(state,fractionPreview??state.cursor/100);
    charge?.(state.phase==='charged');trigger(active);reset(false);
    const row=practice.measure(state);
    read(row?fmt.format(row[readLabel.key])+' '+readLabel.unit:'—');
    if(steady)paintFlux(state);
  }
  function paintFlux(state){
    const q=state.phase==='active'?practice.observed(state):null;
    for(const [i,ring] of fieldRings.entries()){
      ring.visible=Boolean(q&&q.current>i*.65);
    }
    fluxScreen(q?fmt.format(q.fluxLink)+' mWb':'—');
  }
  return {paint,view:{position:[.49,8.2,10.1],target:[0,.55,0]}};
}

export const mountRlResponse3D=api=>fitCoilBench(api,'rl_response');
export const mountLcOscillator3D=api=>fitCoilBench(api,'lc_oscillator');
export const mountRlcFree3D=api=>fitCoilBench(api,'rlc_free');
export const mountInductorEnergy3D=api=>fitCoilBench(api,'inductor_energy');
