import {workshop} from './electrical-instruments-three.js?v=104';
import {elliptic_orbitPractice,binary_orbitPractice,hohmannPractice,tidal_gradientPractice,
  orbitalSurveyValues,orbitalSurveyPose} from './orbital-survey-practice.js?v=117';

function mountSurvey(api,practice){
  const {THREE,group,register,tag,getState,dispatch,apparatus}=api;
  const {t,paints,material,box,cylinder,groupAt,place,label}=workshop(api);
  const id=practice.id,ellipse=id==='elliptic_orbit',binary=id==='binary_orbit',transfer=id==='hohmann',tidal=id==='tidal_gradient';
  const primary=practice.fields.find(f=>f.key===practice.primary),metric=practice.columns.find(c=>c.key===practice.metric);
  const {key,min,max,step,unit}=primary;
  const locale=t(['vi-VN','en-US']);
  const adjustFormat=new Intl.NumberFormat(locale,{maximumFractionDigits:3});
  const meterFormat=new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
  const value=(n,unit,format)=>format.format(n)+(unit?' '+unit:'');
  const captions=ellipse?{metric:['Tốc độ','Speed'],adjust:['Góc cổng','Gate angle']}
    :binary?{metric:['Chu kì','Period'],adjust:['Tỉ số M₂/M₁','Ratio M₂/M₁']}
    :transfer?{metric:['Giờ chuyển','Transfer time'],adjust:['Bán kính đích','Destination radius']}
    :{metric:['Đầu gần','Near probe'],adjust:['Khoảng cách','Distance']};
  const deck=material(0x25495c),shaft=material(0x5c8899,{metalness:.34});
  const lit=material(0x94ffe9,{emissive:0x14957b,emissiveIntensity:.6});
  const globeMat=material(0x488cba,{roughness:.66,emissive:0x102f49,emissiveIntensity:.18});
  const moonMat=material(0xb7ccd2,{roughness:.88});
  const brass=material(0xca8740,{roughness:.56,metalness:.21});
  const token=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  const color={host:paints.blue,body:paints.orange,probe:paints.teal};
  const focus=new THREE.Vector3(binary?-1.02:-.92,.98,-.54);
  const origins={host:[-2.95,.50,1.36],body:[-1.86,.55,1.52],probe:[-.59,.41,1.53]};
  const seated={host:[focus.x,focus.y,focus.z],body:[focus.x+.88,focus.y,focus.z],probe:[focus.x-.94,focus.y,focus.z]};
  const busy=()=>getState().phase==='running';
  const fraction=2*Math.PI;
  box(group,paints.ink,[8.22,.255,4.49],0,0,0);
  box(group,deck,[8.05,.070,4.32],0,.153,0);
  for(const x of [-3.88,3.88])for(const z of [-2.05,2.05])cylinder(group,paints.silver,.057,.031,x,.203,z);
  if(!tidal){
    box(group,paints.frame,[5.30,.11,3.64],-.91,.241,-.49);
    for(const x of [-3.34,1.52])for(const z of [-2.07,1.08])cylinder(group,shaft,.065,.031,x,.312,z);
    cylinder(group,paints.ink,.335,.125,focus.x,.337,focus.z);
    cylinder(group,paints.teal,.094,.090,focus.x,.432,focus.z);
  }else{
    box(group,paints.frame,[5.26,.16,.79],-.87,.287,-.60);
    box(group,paints.silver,[5.17,.061,.64],-.87,.400,-.60);
    for(let i=0;i<19;i++)box(group,i%3===0?paints.orange:shaft,[.023,.012,i%3===0?.17:.092],
      -3.30+i*.270,.440,-.203);
  }

  function globe(){
    const part=groupAt(0,0,0);
    const ink=tidal?moonMat:globeMat;
    const outer=place(new THREE.SphereGeometry(1,38,26),ink,part,0,0,0);
    const lines=new THREE.LineBasicMaterial({color:tidal?0x667d88:0x84ccdd,transparent:true,opacity:.72});
    for(const latitude of [-60,-30,0,30,60]){
      const phi=latitude*Math.PI/180,d=Math.cos(phi)*1.009;
      const points=Array.from({length:72},(_,i)=>{
        const angle=fraction*i/72;
        return new THREE.Vector3(d*Math.cos(angle),1.009*Math.sin(phi),d*Math.sin(angle));
      });
      part.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),lines));
    }
    outer.rotation.y=.53;
    return part;
  }
  let probeTips=[];
  function vehicle(){
    const part=groupAt(0,0,0);
    if(binary){
      place(new THREE.SphereGeometry(1,36,24),brass,part,0,0,0);
      const line=new THREE.LineBasicMaterial({color:0xffe6aa,transparent:true,opacity:.6});
      for(const theta of [-.66,0,.66]){
        const points=Array.from({length:60},(_,i)=>new THREE.Vector3(
          1.008*Math.cos(theta)*Math.cos(fraction*i/60),1.008*Math.sin(theta),1.008*Math.cos(theta)*Math.sin(fraction*i/60)));
        part.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),line));
      }
    }else if(tidal){
      box(part,paints.silver,[1.64,.115,.28],0,0,0);
      box(part,paints.frame,[.25,.13,.37],0,-.04,0);
      probeTips=[-1,0,1].map(sign=>{
        const tip=new THREE.Group();
        part.add(tip);
        box(tip,paints.teal,[.14,.27,.21],0,.14,0);
        cylinder(tip,sign===0?paints.shell:paints.orange,.068,.08,0,.28,0);
        return tip;
      });
    }else{
      box(part,paints.orange,[.28,.232,.26],0,0,0);
      box(part,paints.silver,[.12,.14,.10],-.18,0,0);
      for(const z of [-.29,.29]){
        box(part,paints.blue,[.29,.036,.25],0,0,z);
        for(const x of [-.08,0,.08])box(part,paints.silver,[.012,.011,.205],x,.029,z);
      }
      const dish=cylinder(part,paints.silver,.076,.061,.04,.151,-.033);
      dish.rotation.z=.23;
    }
    return part;
  }
  let glow;
  function meterHead(){
    const part=groupAt(0,0,0);
    box(part,paints.frame,[.54,.13,.43],0,-.065,0);
    if(binary){
      cylinder(part,paints.silver,.12,.36,0,.117,0);
      cylinder(part,paints.teal,.20,.11,0,.332,0);
      glow=cylinder(part,lit,.079,.03,0,.404,0);
    }else if(tidal){
      box(part,paints.teal,[.57,.28,.46],0,.137,0);
      for(const x of [-.16,0,.16])cylinder(part,paints.shell,.046,.023,x,.287,.062);
      glow=cylinder(part,lit,.052,.025,0,.285,-.092);
    }else{
      for(const z of [-.225,.225])box(part,paints.teal,[.101,.42,.105],0,.14,z);
      box(part,paints.silver,[.19,.081,.56],0,.355,0);
      glow=cylinder(part,lit,.053,.032,0,.411,0);
    }
    return part;
  }
  const parts={host:globe(),body:vehicle(),probe:meterHead()};
  const slots={},mounts={};
  function cross(role,pos){
    const marker=groupAt(...pos);
    for(const sign of [-1,1]){
      box(marker,color[role],[.16,.038,.044],sign*.26,0,-.265);
      box(marker,color[role],[.16,.038,.044],sign*.26,0,.265);
      box(marker,color[role],[.042,.042,.17],sign*.32,0,-.204);
      box(marker,color[role],[.042,.042,.17],sign*.32,0,.204);
    }
    return marker;
  }
  let preview,grab,dx;
  const phiAt=point=>{
    const phi=Math.atan2(point.z-focus.z,point.x-focus.x)*180/Math.PI;
    return Math.round((phi<0?360+phi:phi)/step)*step;
  };
  for(const [name,part] of Object.entries(parts)){
    const mount=cross(name,seated[name]);
    const slot=box(group,token,[.69,.56,.63],...seated[name]);
    mounts[name]=mount;slots[name]=slot;
    register(slot,{id:'survey-'+name+'-slot'});
    const trace=()=>ellipse&&name==='probe'&&getState().fitted.probe;
    register(part,{id:'survey-'+name,
      plane:()=>trace()?new THREE.Plane(new THREE.Vector3(0,1,0),-focus.y)
        :new THREE.Plane(new THREE.Vector3(0,0,1),-slot.position.z),
      down(point){
        if(busy()||getState().fitted[name]&&!trace())return false;
        grab=part.position.clone().sub(point);
        return true;
      },
      move(point){
        if(trace()){preview=phiAt(point);paint(getState());}
        else part.position.copy(point).add(grab);
      },
      up(point,event){
        if(trace()){
          preview=undefined;
          if(event.moved)dispatch({type:'set',key,value:phiAt(point)});
          paint(getState());
          return;
        }
        const fitted=!event.moved||event.targetId==='survey-'+name+'-slot'||point.distanceTo(slot.position)<.60;
        paint(getState());
        dispatch({type:fitted?'fit':'wrong',key:name});
      },
      cancel(){preview=undefined;paint(getState());},
    });
    tag?.(part,()=>getState().fitted[name]?'':t(practice.parts[name]),{priority:1});
  }

  function control(action,x,words,ink){
    const p=groupAt(x,.28,1.57);
    const width=transfer?1.03:1.20;
    box(p,paints.ink,[width,.17,.66],0,0,0);
    const face=box(p,ink,[width-.085,.13,.57],0,.144,0);
    label(p,0,.212,.003,width-.11,.251,{size:.65,ink:'#183349'})(t(words));
    register(p,{id:'survey-'+action,up(_point,event){if(!event.moved)dispatch({type:action});}});
    tag?.(face,()=>{
      const s=getState();
      return action==='arm'&&s.armed?'':t(words);
    },{priority:action==='second'?4:action==='start'?3:2});
  }
  control('arm',transfer?1.15:2.06,practice.align,paints.teal);
  control('start',transfer?2.25:3.37,practice.go,paints.orange);
  if(transfer)control('second',3.36,practice.burnTwo,paints.silver);
  const console=groupAt(3.13,.30,-1.53);
  box(console,paints.ink,[1.70,.23,.90],0,0,0);
  box(console,paints.silver,[1.58,.24,.81],0,.17,0);
  label(console,0,.296,-.237,1.49,.17,{size:.64,ink:'#16303f'})(t(captions.metric));
  const screen=label(console,0,.302,.076,1.46,.37,{size:.66,ink:'#bbffe9',background:'#103646'});
  const diode=cylinder(console,lit,.046,.025,.62,.306,-.260);
  let display='— '+metric.unit;
  tag?.(console,()=>t(captions.metric)+' · '+display,{anchor:[0,.48,0],priority:6});

  const rail=groupAt(2.55,.29,.58);
  box(rail,paints.ink,[2.52,.17,.54],0,0,0);
  box(rail,paints.silver,[2.06,.028,.061],0,.092,.077);
  const knob=box(rail,paints.orange,[.246,.18,.237],0,.173,.075);
  const legend=label(rail,0,.089,-.115,1.76,.15,{size:.70,ink:'#ebfff9'});
  const far=box(group,token,[.02,.02,.02],rail.position.x+1.01,.463,.655);
  far.visible=false;
  register(far,{id:'survey-adjust-max'});
  const notch=n=>-1.01+2.02*(n-min)/(max-min);
  const selection=point=>{
    const f=Math.max(0,Math.min(1,(point.x-dx-rail.position.x+1.01)/2.02));
    return Number((min+Math.round(f*(max-min)/step)*step).toFixed(6));
  };
  register(knob,{id:'survey-adjust',plane:new THREE.Plane(new THREE.Vector3(0,0,1),-.655),
    down(point){
      if(busy())return false;
      dx=point.x-rail.position.x-knob.position.x;
      return true;
    },
    move(point){preview=selection(point);paint(getState());},
    up(point,event){
      preview=undefined;
      if(event.moved)dispatch({type:'set',key,value:selection(point)});
      paint(getState());
    },
    cancel(){preview=undefined;paint(getState());},
  });
  tag?.(knob,()=>t(captions.adjust)+' · '+value(preview??getState().params[key],unit,adjustFormat),{priority:4,anchor:[0,-.06,.1]});
  const opposite=ellipse?box(group,token,[.02,.02,.02],0,0,0):null;
  if(opposite){
    opposite.visible=false;
    register(opposite,{id:'survey-angle-apogee'});
  }

  function series(color){
    const points=new Float32Array(3*129),geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color}));
    line.frustumCulled=false;
    group.add(line);
    return line;
  }
  const orbit1=tidal?null:series(0x58a9b9);
  const orbit2=binary||transfer?series(0x9ce1c0):null;
  const orbit3=transfer?series(0xe0a451):null;
  const newLength=binary?new THREE.Mesh(new THREE.BoxGeometry(1,.078,.079),shaft):null;
  if(newLength)group.add(newLength);
  const aHead=tidal?new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),.9,0xffc566,.17,.12):null;
  const aTail=tidal?new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(),.9,0x77e5d4,.17,.12):null;
  if(tidal)group.add(aHead,aTail);
  const vector=new THREE.Vector3();
  const baseHeight=.79;
  const science=s=>preview===undefined?s.params:{...s.params,[key]:preview};
  const data=p=>orbitalSurveyValues(id,p);
  const scaling=(p,v)=>ellipse?1.76/(p.axis*(1+p.eccentricity)):transfer?1.76/p.target
    :(1.05+.63*Math.sqrt((p.separation-.5)/4.5))/Math.max(v.r1,v.r2);
  function position(mesh,coordinates,scale,y=focus.y){
    mesh.position.set(focus.x+coordinates[0]*scale,y,focus.z+coordinates[1]*scale);
  }
  function trackLine(line,scale,a,e=0,maxPhase=fraction){
    const points=line.geometry.attributes.position;
    for(let i=0;i<points.count;i++){
      const E=i/(points.count-1)*maxPhase;
      points.setXYZ(i,focus.x+scale*a*(Math.cos(E)-e),baseHeight,
        focus.z+scale*a*Math.sqrt(1-e*e)*Math.sin(E));
    }
    points.needsUpdate=true;
  }
  let shape='',v;
  function atRest(p){return orbitalSurveyPose(id,p,0,'setup',data(p));}
  function drawn(s,p,pose){
    const current=data(p);
    if(tidal){
      const center=-1.95,arms=.42+.061*p.halfSize,source=-.14+.189*(p.distance-2);
      if(s.fitted.host)parts.host.position.set(source,.78,-.61);
      if(s.fitted.body)parts.body.position.set(center,.65,-.61);
      if(s.fitted.probe)parts.probe.position.set(-.81,.42,.21);
      probeTips.forEach((tip,i)=>{tip.position.x=(i-1)*arms;});
      const arrows=s.phase==='latched'||pose.signal>.28;
      aHead.visible=aTail.visible=s.fitted.body&&arrows;
      aHead.position.set(center+arms,.97,-.59);
      aTail.position.set(center-arms,.97,-.59);
      aHead.setLength(.50,.15,.11);
      aTail.setLength(.50*Math.abs(current.far/current.near),.15,.11);
      glow.visible=s.fitted.probe&&arrows;
      return;
    }
    const scale=scaling(p,current);
    if(s.fitted.host)position(parts.host,binary?pose.host:[0,0],scale);
    if(s.fitted.body)position(parts.body,pose.body,scale);
    if(s.fitted.probe){
      const point=ellipse?pose.probe:binary?[0,0]:[-p.target,0];
      position(parts.probe,point,scale,binary?.54:focus.y);
    }
    if(ellipse){
      if(opposite)position(opposite,[-p.axis*(1+p.eccentricity),0],scale);
      if(s.fitted.body)parts.body.rotation.y=-Math.atan2(pose.body[1],pose.body[0])-.5;
    }else if(transfer){
      if(s.fitted.body)parts.body.rotation.y=-Math.atan2(pose.body[1],pose.body[0])-.5;
      orbit2.material.color.setHex(pose.circular?0xa6ffe8:0x9ce1c0);
    }else if(newLength){
      newLength.visible=s.fitted.host&&s.fitted.body;
      vector.copy(parts.body.position).sub(parts.host.position);
      newLength.position.copy(parts.host.position).addScaledVector(vector,.5);
      newLength.scale.x=vector.length();
      newLength.rotation.y=-Math.atan2(vector.z,vector.x);
    }
    glow.visible=s.fitted.probe&&(s.phase==='latched'||s.phase==='arrival');
  }
  function paint(s){
    const p=science(s),setup=atRest(p);
    v=data(p);
    const scale=tidal?0:scaling(p,v);
    const stateKey=practice.fields.map(f=>p[f.key]).join('|');
    if(stateKey!==shape){
      shape=stateKey;
      if(ellipse){
        trackLine(orbit1,scale,p.axis,p.eccentricity);
        orbit1.material.color.setHex(v.domainValid?0x7be1e2:0xff7362);
      }else if(binary){
        trackLine(orbit1,scale,v.r1);
        trackLine(orbit2,scale,v.r2);
      }else if(transfer){
        trackLine(orbit1,scale,p.start);
        trackLine(orbit2,scale,p.target);
        trackLine(orbit3,scale,(p.start+p.target)/2,(p.target-p.start)/(p.target+p.start),Math.PI);
      }
    }
    if(tidal){
      seated.host=[-.14+.189*(p.distance-2),.78,-.61];
      seated.body=[-1.95,.65,-.61];
      seated.probe=[-.81,.42,.21];
    }else{
      const targetHost=binary?setup.host:[0,0],targetBody=setup.body;
      const targetProbe=ellipse?setup.probe:binary?[0,0]:[-p.target,0];
      seated.host=[focus.x+targetHost[0]*scale,focus.y,focus.z+targetHost[1]*scale];
      seated.body=[focus.x+targetBody[0]*scale,focus.y,focus.z+targetBody[1]*scale];
      seated.probe=[focus.x+targetProbe[0]*scale,binary?.54:focus.y,focus.z+targetProbe[1]*scale];
    }
    for(const [name,part] of Object.entries(parts)){
      part.position.set(...(s.fitted[name]?seated[name]:origins[name]));
      part.rotation.set(0,0,0);
      slots[name].position.set(...seated[name]);
      slots[name].visible=mounts[name].visible=!s.fitted[name];
      mounts[name].position.set(seated[name][0],tidal?.475:baseHeight+.023,seated[name][2]);
    }
    parts.host.scale.setScalar(s.fitted.host?(tidal?.43:binary?.30:6371*scale):.28);
    if(binary)parts.body.scale.setScalar(s.fitted.body?.23+.09*Math.cbrt(p.massRatio):.27);
    knob.position.x=notch(p[key]);
    legend(value(p[key],unit,adjustFormat));
    const row=practice.measure(s);
    display=row?value(row[metric.key],metric.unit,meterFormat):'— '+metric.unit;
    screen(display);
    diode.visible=s.armed;
    drawn(s,p,s.phase==='setup'||preview!==undefined?setup:apparatus.pose());
  }
  return {paint,view:{target:[0,.68,-.18],position:[1.65,7.42,10.63]},frame(){
    if(!busy())return false;
    drawn(getState(),getState().params,apparatus.pose());
    return true;
  }};
}
export const mountEllipticOrbit3D=api=>mountSurvey(api,elliptic_orbitPractice);
export const mountBinaryOrbit3D=api=>mountSurvey(api,binary_orbitPractice);
export const mountHohmann3D=api=>mountSurvey(api,hohmannPractice);
export const mountTidalGradient3D=api=>mountSurvey(api,tidal_gradientPractice);