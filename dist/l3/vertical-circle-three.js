import {workshop} from './electrical-instruments-three.js?v=123';
import {practice,ranges,verticalSetup} from './vertical-circle-practice.js?v=123';

export function mountVerticalCircle3D(api){
  const {THREE,group,getState,dispatch,register,apparatus,tag}=api;
  const {t,paints,material,place,groupAt,box,cylinder,label}=workshop(api);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});
  const show=(value,unit)=>fmt.format(value)+' '+unit;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const pivot=new THREE.Vector3(-1.12,1.98,-.40);
  const axisUp=new THREE.Vector3(0,1,0);
  const radiusAt=state=>.18+1.35*state.radius/(100*state.span);
  const sky=material(0x51b4c7,{roughness:.47}), amber=material(0xd8883c,{metalness:.3,roughness:.37});
  const steel=material(0x87a0a9,{metalness:.3,roughness:.41});
  const cordPaint=material(0xfea14d), slackPaint=material(0xf36a44);
  const clear=new THREE.MeshBasicMaterial({opacity:0,transparent:true,depthWrite:false});
  const ballShape=new THREE.SphereGeometry(.205,30,20);
  box(group,paints.ink,[6.41,.20,4.42],0,0,0);
  box(group,paints.shell,[6.26,.070,4.29],0,.117,0);
  for(const x of [-3,3])for(const z of [-1.96,1.96])cylinder(group,paints.silver,.052,.021,x,.162,z);
  for(const side of [-1,1]){
    const x=pivot.x+side*1.73;
    box(group,paints.frame,[.185,3.33,.26],x,1.79,pivot.z-.21);
    box(group,paints.deck,[.63,.083,1],x,.179,pivot.z-.13);
  }
  box(group,paints.frame,[3.53,.182,.28],pivot.x,3.46,pivot.z-.21);
  box(group,paints.frame,[3.53,.139,.22],pivot.x,pivot.y,pivot.z-.28);
  const hub=cylinder(group,steel,.23,.25,pivot.x,pivot.y,pivot.z-.06);
  hub.rotation.x=Math.PI/2;
  const dot=cylinder(group,paints.orange,.092,.05,pivot.x,pivot.y,pivot.z+.08);
  dot.rotation.x=Math.PI/2;
  const points=Array.from({length:80},(_,i)=>{
    const theta=i*Math.PI/40;
    return new THREE.Vector3(Math.sin(theta),Math.cos(theta),0);
  });
  const orbit=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({color:0x6397a8}));
  orbit.position.copy(pivot);
  group.add(orbit);

  const topX=pivot.x,topRailZ=pivot.z-.20;
  box(group,steel,[.048,1.52,.053],topX,2.78,topRailZ);
  for(let i=0;i<9;i++)box(group,paints.silver,[i%2?.076:.122,.018,.047],topX-.08,2.11+i*.161,topRailZ);
  const clampTop=groupAt(topX,3.0,topRailZ);
  box(clampTop,paints.ink,[.39,.24,.22],0,.125,0);
  const radiusSlide=box(clampTop,sky,[.283,.218,.21],-.23,.125,.03);
  box(clampTop,paints.orange,[.32,.098,.54],0,.260,.21);
  const testTop=box(clampTop,clear,[.37,.34,.44],0,0,.20);
  register(testTop,{id:'vertical-load-slot'});
  const topMax=box(group,clear,[.02,.02,.02],topX-.23,pivot.y+1.53+.125,topRailZ+.03);
  topMax.visible=false;
  register(topMax,{id:'vertical-radius-max'});

  function target(id,x,y,z,w,h,d){
    const object=box(group,clear,[w,h,d],x,y,z);
    register(object,{id});
    return object;
  }
  const cordKit=groupAt(-2.57,.30,1.24);
  const kitRoll=cylinder(cordKit,paints.orange,.185,.293,0,0,0);
  kitRoll.rotation.z=Math.PI/2;
  for(const x of [-.159,.16])cylinder(cordKit,paints.frame,.204,.058,x,0,0).rotation.z=Math.PI/2;
  box(group,paints.deck,[.58,.045,.66],-2.57,.167,1.24);
  const kitMount=target('vertical-cord-slot',pivot.x,pivot.y,pivot.z+.095,.51,.44,.36);
  const ball=place(ballShape,amber,group,-1.79,.37,1.34);
  box(group,paints.deck,[.55,.042,.61],-1.79,.167,1.34);
  const probe=groupAt(-.96,.42,1.3);
  box(probe,paints.ink,[.402,.28,.35],0,0,0);
  box(probe,sky,[.38,.17,.34],0,.165,0);
  cylinder(probe,paints.orange,.074,.051,0,.26,0);
  box(group,paints.deck,[.63,.043,.64],-.96,.166,1.3);
  const probeMount=target('vertical-probe-slot',pivot.x+.48,pivot.y,pivot.z-.05,.46,.35,.39);
  const cordSegments=Array.from({length:14},()=>cylinder(group,cordPaint,.021,1,0,0,0));

  function button(id,x,z,text,paint,action){
    const body=groupAt(x,.23,z);
    box(body,paints.ink,[.82,.16,.65],0,0,0);
    const cap=box(body,paint,[.72,.125,.59],0,.13,0);
    label(body,0,.199,0,.66,.27,{ink:'#193244',size:.66})(t(text));
    register(body,{id,up:(_point,event)=>{if(!event.moved)action();}});
    return cap;
  }
  const zero=button('vertical-zero',-.05,1.37,['ZERO','ZERO'],paints.orange,()=>dispatch({type:'zero'}));
  const start=button('vertical-start',2.53,1.40,['NHẢ','RELEASE'],paints.red,()=>dispatch({type:'start'}));
  const range=button('vertical-range',1.64,1.40,['THANG','RANGE'],paints.blue,()=>dispatch({type:'range',value:(getState().range+1)%ranges.length}));
  tag?.(zero,t(['Chỉnh điểm không','Zero sensor']),{priority:1});
  tag?.(start,t(['Nhả vật ở đỉnh','Release at top']),{priority:4});
  tag?.(range,()=>t(['Thang lực','Force range'])+' · '+show(ranges[getState().range],'N'),{priority:2});

  const monitor=groupAt(1.70,.28,-.92);
  box(monitor,paints.ink,[1.49,.31,1.38],0,0,0);
  box(monitor,paints.silver,[1.35,.29,1.20],0,.20,0);
  const display=label(monitor,0,.354,.04,1.23,.44,{ink:'#a2ffdd',background:'#142e43',size:.65,
    mobile:t(['Lực căng','Tension']),priority:5});
  const displayCaption=label(monitor,0,.357,-.41,1.16,.23,{ink:'#132c42',size:.62});
  const measureLamp=cylinder(monitor,paints.teal,.055,.025,.48,.358,.44);
  const speedBed=groupAt(1.15,.228,.41);
  box(speedBed,paints.ink,[2.42,.15,.65],0,0,0);
  box(speedBed,paints.silver,[1.96,.02,.07],0,.08,.04);
  const knob=box(speedBed,paints.orange,[.251,.18,.267],0,.169,.04);
  const fastest=box(group,clear,[.015,.015,.015],2.13,.4,.45);
  fastest.visible=false;
  register(fastest,{id:'vertical-speed-max'});
  const showSpeed=label(speedBed,0,.084,-.19,1.16,.18,{ink:'#d6fff0',size:.65,mobile:t(['Tốc độ','Speed']),priority:3});

  const busy=()=>getState().phase==='running';
  let radiusPreview,speedPreview;
  function run(state){
    const {radius}=verticalSetup(state), visual=radiusAt(state);
    const actual=apparatus.pose();
    const pose=radiusPreview===undefined?actual:{x:0,y:radius,slack:0};
    const scale=visual/radius, setPoint=pivot.clone().add(new THREE.Vector3(pose.x*scale,pose.y*scale,0));
    const middle=pivot.clone().lerp(setPoint,.5);
    middle.x+=.75*Math.sqrt(pose.slack/radius)*visual;
    const curve=new THREE.QuadraticBezierCurve3(pivot,middle,setPoint);
    for(const [i,part] of cordSegments.entries()){
      const a=curve.getPoint(i/cordSegments.length),b=curve.getPoint((i+1)/cordSegments.length);
      const direction=b.clone().sub(a);
      part.visible=state.cord;
      part.position.copy(a).addScaledVector(direction,.5);
      part.scale.y=direction.length();
      if(direction.lengthSq())part.quaternion.setFromUnitVectors(axisUp,direction.normalize());
      part.material=pose.slack>1e-9?slackPaint:cordPaint;
    }
    if(state.load)ball.position.copy(setPoint);
    else ball.position.set(-1.79,.37,1.34);
  }
  function paint(state){
    const preview=radiusPreview===undefined?state:{...state,radius:radiusPreview};
    const radius=radiusAt(preview), speed=(speedPreview??state.speed)/50, reading=practice.measure(state);
    clampTop.position.y=pivot.y+radius;
    orbit.scale.setScalar(radius);
    testTop.visible=!state.load;
    kitMount.visible=!state.cord;
    probeMount.visible=!state.probe;
    cordKit.visible=!state.cord;
    probe.position.set(state.probe?pivot.x+.48:-.96,state.probe?pivot.y:.42,state.probe?pivot.z-.05:1.3);
    measureLamp.visible=state.zero;
    knob.position.x=-.98+1.96*speed/60;
    showSpeed(show(speed,'m/s'));
    display(reading?show(reading.tensionN,'N'):'— N');
    displayCaption(t(reading?reading.cordMode<0?['Dây chùng','Slack cord']:reading.cordMode===0?['Ngưỡng','Threshold']:['Dây căng','Taut cord']:['Cảm biến lực','Tension sensor']));
    run(preview);
  }

  let offset;
  function install(object,name,part){
    register(object,{id:name,
      down(point){
        if(busy()||getState()[part])return false;
        offset=object.position.clone().sub(point);
        return true;
      },
      move(point){object.position.copy(point).add(offset);},
      up(_point,event){
        paint(getState());
        dispatch({type:!event.moved||event.targetId===name+'-slot'?'install':'drop',part});
      },
      cancel:()=>paint(getState()),
    });
  }
  install(cordKit,'vertical-cord','cord');
  install(ball,'vertical-load','load');
  install(probe,'vertical-probe','probe');
  tag?.(radiusSlide,()=>t(['Bán kính vòng','Loop radius'])+' · '+show((radiusPreview??getState().radius)/100,'m'),{priority:3});
  tag?.(ball,()=>t(['Quả nặng','Mass'])+' · '+show(getState().mass/100,'kg'),{priority:1});
  let yGrab=0,xGrab=0;
  const verticalPlane=new THREE.Plane(new THREE.Vector3(0,0,1),-(topRailZ+.03));
  const newRadius=point=>clamp(Math.round((point.y-yGrab-pivot.y-.18)*getState().span*100/1.35),3,getState().span*100);
  register(radiusSlide,{id:'vertical-radius',plane:verticalPlane,
    down(point){
      if(busy())return false;
      yGrab=point.y-clampTop.position.y;
      return true;
    },
    move(point){radiusPreview=newRadius(point);paint(getState());},
    up(point,event){radiusPreview=undefined;if(event.moved)dispatch({type:'setting',key:'radius',value:newRadius(point)});paint(getState());},
    cancel(){radiusPreview=undefined;paint(getState());},
  });
  const speedPlane=new THREE.Plane(new THREE.Vector3(0,0,1),-.45);
  const newSpeed=point=>clamp(Math.round((point.x-xGrab-speedBed.position.x+.98)*3000/1.96),0,3000);
  register(knob,{id:'vertical-speed',plane:speedPlane,
    down(point){if(busy())return false;xGrab=point.x-(speedBed.position.x+knob.position.x);return true;},
    move(point){speedPreview=newSpeed(point);paint(getState());},
    up(point,event){speedPreview=undefined;if(event.moved)dispatch({type:'setting',key:'speed',value:newSpeed(point)});paint(getState());},
    cancel(){speedPreview=undefined;paint(getState());},
  });
  return {view:{target:[-.28,1.48,0],position:[2.1,5.45,9.4]},paint,
    frame(){if(!busy())return false;run(getState());return true;},
  };
}
