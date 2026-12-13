import {workshop} from './electrical-instruments-three.js?v=122';
import {specs,instruments,partsNames,circuitMeters,terminals} from './electric-measurement-practice.js?v=119';

const layouts={
  flyback_diode:{source:[-3.35,-1.60],coil:[-1.54,-1.64],diode:[-.90,-.53],scope:[2.55,-1.37]},
  diode_model:{source:[-3.38,-1.63],diode:[-1.68,-1.63],resistor:[.03,-1.63],meter:[2.58,-1.37]},
  diode_clipper:{source:[-3.35,-1.63],resistor:[-1.62,-1.62],up:[.01,-1.60],down:[.01,-.52],scope:[2.54,-1.37]},
  power_factor:{source:[-3.34,-1.65],load:[-1.65,-1.64],capacitor:[.06,-1.65],clamp:[-1.25,-.59],meter:[2.54,-1.37]},
};
const limiter=n=>Math.max(0,Math.min(1,n));
const powerName=[['Bật nguồn','Power on'],['Ngắt nguồn','Power off']];
const capName=[['Đóng nguồn','Close supply'],['Đặt lại','Reset']];

function mountMeasurement(api,id){
  const {getState,dispatch,tag}=api;
  // Keep the reading below the apparatus on narrow screens so it never covers the cursor.
  const {THREE,t,group,register,paints,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock,probes}=
    workshop({...api,tag:(mesh,text,options)=>tag?.(mesh,text,options.priority===3?{...options,anchor:[0,-1.15,-1.58]}:options)});
  const lab=instruments[id],config=specs[id],layout=layouts[id];
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const coilLight=new THREE.MeshStandardMaterial({color:0x6aeadd,emissive:0x288679,emissiveIntensity:.6});
  const diodeLight=new THREE.MeshStandardMaterial({color:0xffc377,emissive:0xad6831,emissiveIntensity:.51});
  rack();
  const renderParts=[];
  let drawDisplay,indicator;
  let fieldRings=[];
  for(const key of config.parts){
    const [x,z]=layout[key],big=key==='scope'||key==='meter';
    const base=groupAt(x,.17,z);
    const dock=box(base,paints.ink,[big?2.42:1.43,.15,big?1.01:.78],0,.086,0);
    const item=groupAt(x,.23,z);
    const inner=new THREE.Group();item.add(inner);
    let screen,band;
    const polar=config.polar.includes(key);
    if(polar){
      const expected=key==='down'?Math.PI:0;
      box(base,paints.terminal,[.063,.03,.61],expected?-.54:.54,.167,0);
      inner.rotation.y=expected;
      cylinder(inner,paints.black,.118,.77,0,.37,-.065).rotation.z=Math.PI/2;
      band=cylinder(inner,paints.shell,.128,.059,.25,.348,-.065);
      band.rotation.z=Math.PI/2;
      for(const dx of [-.50,.50])cylinder(inner,paints.silver,.039,.24,dx,.368,-.065).rotation.z=Math.PI/2;
      const flipLocations={diode:[x+.65,z+.55],up:[x+.94,z],down:[x+.94,z-.07]};
      const [flipX,flipZ]=flipLocations[key],flip=groupAt(flipX,.22,flipZ);
      box(flip,paints.shell,[.38,.15,.31],0,.18,0);
      label(flip,0,.269,0,.34,.24,{ink:'#193d53'})(key==='up'?'↻ +':key==='down'?'↻ −':'↻');
      register(flip,{id:'em-flip-'+key,up:()=>dispatch({type:'flip',key})});
    }else if(key==='source'){
      box(inner,paints.shell,[1.36,.67,.87],0,.37,0);
      box(inner,paints.teal,[1.27,.037,.78],0,.72,0);
      box(inner,paints.ink,[1.22,.30,.033],0,.44,.452);
      screen=label(inner,0,.445,.481,1.20,.26,{tilt:0,ink:'#adfbe1'});
      for(const [i,dx] of [-.48,.48].entries())cylinder(inner,i?paints.red:paints.blue,.074,.13,dx,.32,.45);
      indicator=cylinder(inner,paints.silver,.071,.064,.43,.76,.19);
    }else if(big){
      box(inner,paints.ink,[2.37,.96,1.05],0,.54,0);
      box(inner,paints.shell,[2.28,.89,.07],0,.54,.55);
      drawDisplay=monitor(inner);
    }else if(key==='coil'||key==='load'){
      box(inner,paints.frame,[1.32,.13,.64],0,.19,0);
      cylinder(inner,paints.ink,.155,.94,0,.37,-.09).rotation.z=Math.PI/2;
      for(let i=0;i<12;i++){
        const ring=place(new THREE.TorusGeometry(.18,.021,7,24),paints.copper,inner,-.43+i*.078,.37,-.09);
        ring.rotation.y=Math.PI/2;
      }
      if(lab.flyback){
        fieldRings=[.31,.39,.45].map((radius,i)=>{
          const ring=place(new THREE.TorusGeometry(radius,.014,7,34),coilLight,inner,0,.36,.02);
          ring.rotation.y=Math.PI*.5+i*.38;
          return ring;
        });
      }
    }else if(key==='capacitor'){
      for(const [i,dx] of [-.27,.27].entries()){
        box(inner,i?paints.teal:paints.blue,[.29,.54,.49],dx,.46,-.08);
        cylinder(inner,paints.silver,.069,.17,dx,.29,.18);
      }
      box(inner,paints.silver,[.22,.35,.34],0,.45,-.08);
    }else if(key==='clamp'){
      const clip=place(new THREE.TorusGeometry(.227,.061,8,38),paints.teal,inner,0,.345,-.04);
      clip.rotation.y=Math.PI/2;
      const tongue=box(inner,paints.orange,[.26,.047,.34],0,.58,-.10);
      tongue.rotation.x=.2;
      box(inner,paints.shell,[.36,.22,.53],0,.30,.32);
    }else{
      box(inner,paints.frame,[1.27,.15,.65],0,.19,0);
      cylinder(inner,paints.orange,.111,.88,0,.34,-.055).rotation.z=Math.PI/2;
      for(const dx of [-.29,-.12,.16,.30])cylinder(inner,paints.ink,.121,.034,dx,.34,-.055).rotation.z=Math.PI/2;
    }

    const printed=big?null:label(item,0,.276,.34,1.42,.24);
    if(['source','coil','resistor','load'].includes(key)&&!(key==='source'&&lab.dc)){
      tag?.(item,()=>getState().phase==='setup'?'':partText(getState(),key),
        {priority:1,anchor:[0,.55,-.18]});
    }
    register(item,{id:'em-part-'+key,up:()=>dispatch({type:'part',key})});
    renderParts.push((s,q)=>{
      const fitted=lab.fitted(s,key),wrong=lab.reversed(s,key);
      dock.material=fitted?wrong?paints.red:paints.teal:paints.ink;
      item.position.y=fitted?.238:key==='clamp'?.48:.34;
      item.position.z=z+(fitted?0:-.087);
      inner.rotation.y=(key==='down'?Math.PI:0)+(wrong?Math.PI:0);
      if(band){
        const active=Boolean(q&&(key==='up'?q.current>0:key==='down'?q.current<0:q.current>0));
        band.material=active?diodeLight:paints.shell;
      }
      const value=partText(s,key);
      printed?.(value);screen?.(value);
    });
  }

  function partText(s,key){
    const p=lab.params(s);
    if(key==='source'){
      if(lab.pf)return '230 V RMS';
      if(lab.flyback)return 'I₀ '+fmt.format(p.initial)+' A';
      return lab.dc?fmt.format(p.voltage)+' V':fmt.format(p.peak)+' V AC';
    }
    if(key==='coil')return 'L '+fmt.format(p.inductance)+' H';
    if(key==='capacitor')return lab.fitted(s,key)?'C '+fmt.format(p.capacity)+' µF':'';
    if(key==='resistor')return fmt.format(p.resistance)+' Ω';
    if(key==='load')return fmt.format(p.reactiveLoad)+' var';
    if(key==='up'||key==='down')return (key==='up'?'+':'−')+fmt.format(.7)+' V';
    if(key==='diode')return fmt.format(lab.dc?p.threshold:.7)+' V';
    return t(partsNames[key]);
  }

  function monitor(parent){
    const canvas=document.createElement('canvas');canvas.width=518;canvas.height=194;
    const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const image=place(new THREE.PlaneGeometry(2.12,.75),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),
      parent,0,.55,.592);
    image.castShadow=image.receiveShadow=false;
    let old='';
    return (s,fraction)=>{
      const signature=JSON.stringify([s.phase,s.mounted,lab.params(s),fraction]);
      if(old===signature)return;
      old=signature;
      ctx.fillStyle='#183b50';ctx.fillRect(0,0,518,194);
      ctx.strokeStyle='#4d7684';ctx.lineWidth=1.1;ctx.beginPath();
      for(let i=1;i<11;i++){ctx.moveTo(i*47,7);ctx.lineTo(i*47,182);}
      for(let i=1;i<8;i++){ctx.moveTo(8,i*23.25);ctx.lineTo(510,i*23.25);}
      ctx.stroke();
      if(lab.active(s)){
        const points=Array.from({length:129},(_,i)=>lab.traces(s,i/128));
        for(const [channel,color] of ['#ffd18f','#86f7df'].entries()){
          ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();
          points.forEach((point,i)=>ctx[i?'lineTo':'moveTo'](9+i*500/128,92-70*point[channel]));
          ctx.stroke();
        }
        if(!lab.pf){
          const x=9+500*fraction;
          ctx.strokeStyle='#efffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,7);ctx.lineTo(x,170);ctx.stroke();
        }
        if(lab.pf){
          const angle=lab.observe(s).angle;
          ctx.fillStyle='#eafff4';ctx.font='600 23px "Be Vietnam Pro",system-ui,sans-serif';
          ctx.fillText('φ '+fmt.format(angle)+'°',14,182);
        }
      }else if(s.phase==='charged'){
        ctx.fillStyle='#e2fff7';ctx.font='600 26px "Be Vietnam Pro",system-ui,sans-serif';
        ctx.fillText(t(['Đang có dòng','Coil energized']),17,91);
      }
      texture.needsUpdate=true;
    };
  }
  const postMap={sense:{x:-2.75,z:.53,tag:t(config.sense)},COM:{x:1.50,z:.76,tag:t(terminals.COM)},
    power:{x:.78,z:.15,tag:t(terminals.power)}};
  for(const {x,z,tag:caption} of Object.values(postMap)){
    const anchor=groupAt(x,.29,z);
    tag?.(anchor,()=>getState().phase==='setup'?caption:'',{priority:4});
  }
  const connected=probes({clips:[
    {id:'red',cColor:'red',alt:true,xOrigin:2.47,zOrigin:.15},{id:'blue',cColor:'blue',xOrigin:3.57,zOrigin:.15}],
  positions:postMap,clipState:getState,connect(key,value){dispatch({type:'lead',key,value});}});
  for(const [x,color] of [[2.47,paints.red],[3.57,paints.blue]]){
    const socket=groupAt(x,.29,.52);
    cylinder(socket,paints.ink,.135,.26,0,0,0);
    cylinder(socket,color,.092,.04,0,.133,0);
  }
  const power=switchBlock('em-power',-2.79,1.92,lab.flyback?capName:powerName,()=>dispatch({type:'power'}),paints.orange);
  const release=lab.flyback?switchBlock('em-interrupt',-.93,1.93,[['Ngắt cuộn dây','Open coil switch']],()=>dispatch({type:'interrupt'}),paints.shell):null;
  const read=meter('em-read',3.02,1.92,circuitMeters[id],()=>dispatch({type:'read'}));
  const low=-1.39,high=.65,zSlider=1.12;
  box(group,paints.ink,[2.22,.15,.24],(high+low)/2,.24,zSlider);
  const handle=box(group,paints.teal,[.29,.23,.33],0,.44,zSlider);
  const plane=new THREE.Plane(vector(0,1,0),-.44);
  let runningPreview=null,offset=0;
  const dial=s=>lab.dc?(s.voltage+50)/100:lab.pf?s.capacity/150:s.cursor/lab.max;
  function sliderPosition(s){handle.position.x=low+(high-low)*(runningPreview??dial(s));}
  function restore(){
    runningPreview=null;
    const state=getState();
    sliderPosition(state);drawDisplay(state,dial(state));
  }
  const raw=point=>limiter((point.x-offset-low)/(high-low));
  function sliderAction(fraction){
    if(lab.dc)return {type:'field',key:'voltage',value:Math.round(100*fraction)-50};
    if(lab.pf)return {type:'field',key:'capacity',value:5*Math.round(30*fraction)};
    return {type:'cursor',value:lab.clipper?5*Math.round(72*fraction):Math.round(100*fraction)};
  }
  register(handle,{id:'em-dial',plane,down(point){offset=point.x-handle.position.x;},move(point){
    const s=getState(),q=raw(point);
    runningPreview=q;sliderPosition(s);drawDisplay(s,q);
  },cancel:restore,up(point,{moved}){
    if(moved)dispatch(sliderAction(raw(point)));
    restore();
  }});
  tag?.(group,()=>{
    const s=getState(),f=runningPreview??dial(s);
    if(s.phase==='setup')return '';
    if(lab.dc)return fmt.format((Math.round(100*f)-50)/10)+' V';
    if(lab.pf)return lab.fitted(s,'capacitor')?fmt.format(s.capacity)+' µF':'';
    return lab.clipper?Math.round(f*360)+'°':fmt.format(lab.observe(s,f).time)+' s';
  },{priority:2,anchor:[-2.15,-1.25,3.25]});

  const traceMeshes=Array.from({length:31},()=>cylinder(group,paints.copper,.035,1,0,.216,0));
  const up=vector(0,1,0);
  if(lab.pf){
    const inputLink=new THREE.CatmullRomCurve3([
      vector(-1.95,.220,-.63),vector(-1.73,.581,-.63),vector(-.90,.581,-.63),vector(-.70,.220,-.63),
    ]);
    place(new THREE.TubeGeometry(inputLink,32,.037,8,false),paints.copper,group,0,0,0);
  }
  function paintTraces(state){
    const routes=[];
    function path(...points){
      routes.push(...points.slice(1).map((point,i)=>[points[i],point]));
    }
    const supplyLow=[-3.82,-1.62],supplyHigh=[-2.85,-1.62],com=[1.50,.76],sense=[-2.75,.53];
    if(lab.flyback){
      const low=[-2.05,-1.64],high=[-1.04,-1.64];
      path(low,[-2.17,-1.64],[-2.17,-.53],[-1.39,-.53]);
      path(high,[-.74,-1.64],[-.74,-.53],[-.40,-.53]);
      path([-.74,-.53],[-.74,-.11],[-2.75,-.11],sense);
      path([-2.17,-.53],[-2.17,.31],[1.50,.31],com);
      if(!lab.active(state)){
        path(supplyHigh,[-2.85,-2.20],[-1.04,-2.20],high);
        path(supplyLow,[-3.82,-.53],[-2.17,-.53]);
      }
    }else if(lab.pf){
      path(supplyHigh,[-2.66,-.63],[-1.95,-.63]);
      path([-.70,-.63],[-.68,-1.63],[-1.07,-1.63]);
      path(supplyLow,[-3.82,.31],[1.50,.31],com);
      path([-2.19,-1.64],[-2.39,-1.64],[-2.39,.31]);
      path([-2.66,-.63],[-2.75,-.63],sense);
      if(lab.fitted(state,'capacitor')){
        path([-.25,-1.63],[-.48,-1.63],[-.48,-.63],[-.68,-.63]);
        path([.34,-1.63],[.56,-1.33],[.56,.31]);
      }
    }else{
      path(supplyHigh,[-2.18,-1.61]);path([-1.13,-1.62],[-.49,-1.62]);
      path(supplyLow,[-3.82,.27],[1.50,.27],com);
      if(lab.dc){
        path([.53,-1.63],[.64,-1.23],[.64,.27]);
        path([-.56,-1.61],[-.65,-.17],[-2.75,-.17],sense);
      }else{
        path([-.49,-1.62],[-.53,-.52],[-.53,-.22],[-2.75,-.22],sense);
        path([.51,-1.60],[.60,-.52],[.60,.27]);
      }
    }
    path([-3.38,-1.18],[-3.38,-.94],[.78,-.94],[.78,.15]);
    for(const [i,line] of traceMeshes.entries()){
      const segment=routes[i];
      line.visible=Boolean(segment);
      if(!segment)continue;
      const [a,b]=segment.map(([x,z])=>vector(x,.22,z)),direction=b.clone().sub(a);
      line.position.copy(a).lerp(b,.5);line.scale.y=direction.length();
      line.quaternion.setFromUnitVectors(up,direction.normalize());
    }
  }
  function paint(state){
    const active=lab.active(state),q=active?lab.observe(state):null;
    for(const draw of renderParts)draw(state,q);
    if(lab.flyback){
      const amount=q?.current??(state.phase==='charged'?lab.params(state).initial:0);
      fieldRings.forEach((ring,i)=>{ring.visible=amount>.18+i*.28;});
    }
    indicator.material=lab.flyback?state.phase==='charged'?coilLight:paints.silver:active?coilLight:paints.silver;
    connected(state);paintTraces(state);power(state.phase!=='setup');release?.(active);
    sliderPosition(state);drawDisplay(state,runningPreview??dial(state));
    const row=lab.measure(state),column=config.columns[1];
    read(row?fmt.format(row[column.key])+(column.unit?' '+column.unit:''):'—');
  }
  return {paint,view:{position:[.54,8.38,10.6],target:[0,.55,0]}};
}

export const mountFlybackDiode3D=api=>mountMeasurement(api,'flyback_diode');
export const mountDiodeModel3D=api=>mountMeasurement(api,'diode_model');
export const mountDiodeClipper3D=api=>mountMeasurement(api,'diode_clipper');
export const mountPowerFactor3D=api=>mountMeasurement(api,'power_factor');
