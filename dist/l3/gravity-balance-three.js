import {workshop} from './electrical-instruments-three.js?v=123';
import {distanceFraction,fractionDistance,forceRanges,geometry,practice} from './gravity-balance-practice.js?v=187';

export function mountGravityBalance3D(api){
  const {THREE,group,getState,dispatch,register,apparatus,tag}=api;
  const {t,paints,material,place,groupAt,box,cylinder,label}=workshop(api);
  const show=(value,unit)=>fmt.format(value)+' '+unit;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:9});
  const xPivot=-1.35,zPivot=-.54,yArm=.89,railZ=.31,railStart=-.78,railEnd=2.47,railY=.32;
  const parkX=.34,parkZ=1.47;
  const rangeX=2.38,rangeZ=1.62;
  const xAt=r=>railStart+(railEnd-railStart)*distanceFraction(r);
  const rAt=x=>fractionDistance((x-railStart)/(railEnd-railStart));
  const matte=material(0x7e9caa,{roughness:.4});
  const tungsten=material(0xda9942,{metalness:.36,roughness:.37});
  const turquoise=material(0x24a29d,{metalness:.22,roughness:.35});
  const glow=new THREE.MeshBasicMaterial({color:0x65ffe2,toneMapped:false});
  const clear=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  const sphereGeometry=new THREE.SphereGeometry(1,30,20);
  box(group,paints.ink,[6.6,.20,4.65],0,0,0);
  box(group,paints.shell,[6.48,.066,4.53],0,.119,0);
  for(const x of [-3.1,3.1]) for(const z of [-2.102,2.102]) cylinder(group,paints.silver,.053,.024,x,.16,z);

  box(group,paints.frame,[1.51,.134,2.58],-1.67,.219,-.43);
  box(group,paints.frame,[.15,1.98,.15],-2.30,1.2,-1.33);
  box(group,paints.frame,[1.11,.139,.15],-1.79,2.19,-1.33);
  box(group,paints.frame,[.147,.15,.86],xPivot,2.19,-.95);
  cylinder(group,paints.silver,.129,.11,xPivot,2.1,zPivot);
  cylinder(group,paints.copper,.011,1.21,xPivot,1.49,zPivot);
  const arm=groupAt(xPivot,yArm,zPivot);
  box(arm,matte,[.12,.078,1.99],0,0,0);
  cylinder(arm,paints.frame,.16,.074,0,0,-.84);
  cylinder(arm,paints.silver,.087,.049,0,.04,.85);
  box(arm,paints.blue,[.23,.23,.034],0,.115,0);

  const roadCentre=(railStart+railEnd)/2;
  box(group,paints.ink,[railEnd-railStart+.41,.103,.89],roadCentre,.217,railZ);
  box(group,matte,[railEnd-railStart+.38,.033,.68],roadCentre,.28,railZ);
  for(const side of [-1,1]){
    box(group,paints.silver,[railEnd-railStart+.39,.035,.052],roadCentre,.31,railZ+side*.30);
  }
  const ticks=[.02,.05,.1,.2,.5,1,2,5,10,15];
  for(const r of ticks){
    const x=xAt(r);
    box(group,paints.ink,[.015,.012,.106],x,.281,railZ+.411);
    if(r===.02||r===.2||r===1||r===5||r===15)
      label(group,x,.159,railZ+.63,.39,.15,{background:'#263e51',ink:'#f1fffb',size:.66})(show(r,'m'));
    const target=box(group,clear,[.02,.02,.02],x,.50,railZ+.35);
    target.visible=false;
    register(target,{id:`gravity-distance-${r}`});
  }
  box(group,paints.deck,[.91,.047,.84],parkX,.17,parkZ);
  const carriage=groupAt(parkX,railY,parkZ);
  box(carriage,paints.blue,[.71,.26,.61],0,.072,0);
  box(carriage,paints.ink,[.66,.045,.56],0,.211,0);
  cylinder(carriage,paints.silver,.18,.35,0,.40,0);
  const handle=box(carriage,paints.orange,[.343,.251,.218],0,.188,.35);
  box(carriage,paints.ink,[.201,.054,.20],0,.183,.275);

  const test=place(sphereGeometry,tungsten,group,-2.39,.40,1.525);
  const source=place(sphereGeometry,turquoise,group,2.78,.44,-1.0);
  box(group,paints.frame,[.72,.061,.70],-2.39,.185,1.525);
  box(group,paints.frame,[.74,.061,.70],2.78,.185,-1.0);
  const testMount=box(group,clear,[.43,.39,.43],xPivot,yArm+.20,railZ);
  const sourceMount=box(carriage,clear,[.48,.46,.51],0,.765,0);
  register(testMount,{id:'gravity-test-slot'});
  register(sourceMount,{id:'gravity-source-slot'});
  const stray=groupAt(-.87,.265,-1.67);
  box(stray,paints.red,[.51,.21,.47],0,0,0);
  box(stray,paints.ink,[.29,.115,.106],0,.16,0);
  register(stray,{id:'gravity-stray',up:(_point,move)=>{if(!move.moved)dispatch({type:'disturbance'});}});
  tag?.(stray,()=>getState().disturbance?t(['Vật lạ gần cân','Stray mass nearby']):t(['Vật lạ','Stray mass']),{priority:1});

  function button(id,x,z,text,paint,action){
    const item=groupAt(x,.227,z);
    box(item,paints.ink,[.75,.15,.64],0,0,0);
    const top=box(item,paint,[.69,.13,.58],0,.126,0);
    label(item,0,.195,0,.65,.27,{ink:'#102a3a',size:.66})(t(text));
    register(item,{id,up:(_point,move)=>{if(!move.moved)action();}});
    return top;
  }
  const tare=button('gravity-zero',-1.48,1.61,['ZERO','ZERO'],paints.orange,()=>dispatch({type:'zero'}));
  const engage=button('gravity-engage',-.50,1.61,['XE','CART'],paints.blue,()=>dispatch({type:'move'}));
  tag?.(tare,t(['Chỉnh điểm không','Zero the balance']),{priority:2});
  tag?.(engage,()=>t(getState().engaged?['Đưa xe ra khỏi ray','Park carriage']:['Đưa xe vào ray','Engage carriage']),{priority:1});
  const dial=groupAt(rangeX,.227,rangeZ);
  box(dial,paints.ink,[.85,.15,.84],0,0,0);
  const knob=cylinder(dial,paints.orange,.211,.19,0,.195,0);
  let sliderOffset=0;
  register(knob,{id:'gravity-range',up:(_point,move)=>{
    if(!move.moved)dispatch({type:'range',value:(getState().range+1)%forceRanges.length});
  }});
  tag?.(knob,()=>t(['Thang lực','Force range'])+' · '+show(forceRanges[getState().range],'µN'),{priority:2});
  const meter=groupAt(1.64,.22,-1.30);
  box(meter,paints.ink,[1.38,.173,.78],0,0,0);
  box(meter,paints.silver,[1.29,.235,.72],0,.147,0);
  const display=label(meter,0,.27,.059,1.13,.35,{background:'#153144',ink:'#aefee7',size:.57,
    mobile:t(['Quang kế','Optical readout']),priority:5});
  const light=cylinder(meter,glow,.04,.03,.49,.276,-.239);
  register(meter,{id:'gravity-sample',up:(_point,move)=>{if(!move.moved)dispatch({type:'sample'});}});
  box(meter,paints.ink,[.83,.018,.085],0,.272,-.226);
  const indicator=box(meter,glow,[.038,.018,.106],0,.287,-.226);

  const active=()=>getState().phase==='settling';
  const run=state=>{
    const {theta,normalized}=apparatus.pose();
    arm.rotation.y=theta;
    indicator.position.x=-.394+.788*Math.min(1,Math.max(0,normalized));
    const tMass=geometry(state).m2;
    test.scale.setScalar(.149+.031*Math.log10(1+tMass));
    if(state.test){
      test.position.set(xPivot+.85*Math.sin(theta),yArm+.195,zPivot+.85*Math.cos(theta));
    }else test.position.set(-2.39,.415,1.525);
  };
  function paint(state){
    const {m1,distance}=geometry(state);
    carriage.position.set(state.engaged?xAt(distance):parkX,railY,state.engaged?railZ:parkZ);
    source.scale.setScalar(.165+.032*Math.log10(1+m1));
    source.position.set(state.source?carriage.position.x:2.78,state.source?yArm+.195:.453,state.source?carriage.position.z:-1);
    sourceMount.visible=!state.source;
    testMount.visible=!state.test;
    stray.position.set(state.disturbance?-1.81:-.87,.265,state.disturbance?.77:-1.67);
    light.material.color.setHex(state.disturbance?0xff7278:0x65ffe2);
    light.visible=state.zero||state.disturbance;
    const reading=practice.measure(state);
    display(reading?show(reading.forceUN,'µN'):active()?t(['Đang đo','Measuring']):'— µN');
    run(state);
  }

  let liftOffset;
  const handlePlane=new THREE.Plane(new THREE.Vector3(0,0,1),-(railZ+.35));
  function install(object,part){
    register(object,{id:`gravity-${part}`,
      down(point){
        if(active()||getState()[part])return false;
        liftOffset=object.position.clone().sub(point);
        return true;
      },
      move(point){object.position.copy(point).add(liftOffset);},
      up(_point,move){
        paint(getState());
        dispatch({type:!move.moved||move.targetId===`gravity-${part}-slot`?'install':'drop',part});
      },
      cancel:()=>paint(getState()),
    });
  }
  install(test,'test');
  install(source,'source');
  let previewDistance;
  tag?.(test,()=>t(['Cầu thử','Test sphere'])+' · '+show(geometry(getState()).m2,'kg'),{priority:1});
  tag?.(source,()=>t(['Cầu nguồn','Source sphere'])+' · '+show(geometry(getState()).m1,'kg'),{priority:1});
  tag?.(handle,()=>t(['Khoảng cách tâm','Center separation'])+' · '+show(previewDistance??geometry(getState()).distance,'m'),{priority:4});
  const moveCarriage=point=>Math.round(rAt(point.x-sliderOffset)*200);
  register(handle,{id:'gravity-distance',plane:handlePlane,
    down(point){
      if(active())return false;
      sliderOffset=point.x-carriage.position.x;
      return true;
    },
    move(point){
      const state=getState();
      if(!state.engaged)return;
      previewDistance=moveCarriage(point)/200;
      carriage.position.x=xAt(previewDistance);
      source.position.x=carriage.position.x;
    },
    up(point,move){
      previewDistance=undefined;
      const state=getState();
      if(move.moved&&state.engaged)dispatch({type:'setting',key:'distance',value:moveCarriage(point)});
      else if(!move.moved)dispatch({type:'move'});
      paint(getState());
    },
    cancel(){previewDistance=undefined;paint(getState());},
  });
  return {view:{target:[0,.66,0],position:[2.25,6.28,9]},paint,
    frame(){if(!active())return false;run(getState());return true;},
  };
}
