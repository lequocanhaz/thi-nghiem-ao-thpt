import {createFlights,hitsPart,tapSlop} from './assembly-flight.js?v=164';
import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {mountClassroom} from './standing-room.js?v=136';
import {parts,read,minTicks,maxTicks} from './charles-model.js?v=152';
import {labKit} from './heat-kit.js?v=151';
export function build({canvas,handlers,en}){
  const lifetime=new AbortController();
  const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{signal:lifetime.signal,capture});
  let visible=true,lost=false;
  const V=T.Vector3,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  // Reject occluded fragments early at 3840 × 2160. Keep the full metal
  // shaders on the instruments and use diffuse paint on the worktop.
  renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.material.id-b.material.id);
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.975;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  const reflections=pm.fromScene(env,.013);
  scene.environment=reflections.texture;pm.dispose();env.dispose();
  scene.environmentIntensity=.585;
  scene.background=new T.Color(0xe0edfa);
  scene.fog=new T.FogExp2(0xe4eff9,.013);
  const camera=new T.PerspectiveCamera(24,16/9,.06,150);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{enablePan:true,minDistance:3,maxDistance:42,minPolarAngle:.16,maxPolarAngle:1.62,zoomSpeed:.6,rotateSpeed:.70});
  const room=mountClassroom(T,scene,new T.Group(),false,en,
    {scale:1,theme:'thermal',table:{x:0,z:0,width:16.8,depth:8.6,pad:false},frontBench:false,sideX:11.8});
  const sun=new T.DirectionalLight(0xfff4df,2.56);sun.position.set(-8,14,6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-9,near:.1,far:38});
  sun.shadow.radius=3;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00012;
  const rim=new T.DirectionalLight(0xe2eeff,1.24);rim.position.set(2,8,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xecf6ff,0xf3ddc0,.62));

  const k=labKit(renderer,en);
  const {paint,flat,mesh,box,cyl,shell,panel,text,label,screen,bolt,foot,shadow,
    navy,blue,silver,chrome,gold,white,teal,glass,group,ring,wire,red,dark,orange,fmt}=k;
  const pi=Math.PI, root=group(scene),base=group(root),bath=group(root),meter=group(root),
    cylinder=group(root),drive=group(root),hose=group(root),probe=group(root);
  const edge=paint(0x85cfe4,.43,.26);
  const cx=-.848, low=1.219, at=ml=>low+ml*.062, m=-4.32;
  const tr=(vi,english)=>en?english:vi;
  const post=(p,x,z,h)=>{
    cyl(p,chrome,x,1+h/2,z,.066,h);
    for(const cy of [1.116,h+.953]){
      cyl(p,silver,x,cy,z,.126,.188);
      ring(p,gold,x,cy-.054,z,.128,.012);
    }
  };
  // Rubber isolation, stainless top and angled three-channel repeater.
  shadow(base,0,0,15,5.51);
  for(const x of [-5.43,5.43]){
    for(const z of [-1.391,1.391])foot(base,x,z);
    box(base,blue,x,.59,0,.741,.885,3.795,.149);
    for(const y of [.392,.797])bolt(base,x,y,1.902);
    for(let i=-3;i<=3;i++)box(base,navy,x+Math.sign(x)*.369,.58,i*.221,.012,.329,.09);
  }
  box(base,navy,0,.251,0,10.84,.175,3.66,.072);
  box(base,white,0,.624,0,10.437,.714,3.514,.092);
  box(base,silver,0,.977,0,10.22,.052,3.297);
  const front=group(base,0,.622,1.755);front.rotation.x=-.212;
  box(front,navy,0,0,0,10.079,.781,.156,.061);
  label(front,-3.949,.092,.082,1.976,.313,'QUANH LAB',null,'white',.848);
  label(front,-3.949,-.186,.082,1.736,.172,'C H A R L E S',null,'#80dbff',.87);
  const displays=[[-1.69,'V','mL','#69eeff'],[1.126,'T','K','#ffd161'],[3.638,'t','°C','#a4ffce']]
    .map(([x,q,u,color],i)=>{
      const w=i===2?1.264:1.654;
      label(front,x-w/2-.241,0,.094,.287,.367,q,null,color,.762);
      label(front,x+w/2+.302,-.04,.094,.463,.263,u,null,'white',.857);
      return screen(front,x,0,.104,w,.444,color,'#051e38');
    });
  // Clear cylindrical water jacket. Four tie rods carry the spindle bridge.
  cyl(base,navy,cx,1.072,0,1.61,.133);
  cyl(base,blue,cx,1.149,0,1.495,.111);
  for(const x of [-1.277,1.277])for(const z of [-.865,.865]){
    post(base,cx+x,z,4.095);
    cyl(base,navy,cx+x,1.144,z,.152,.212);
    cyl(base,silver,cx+x,5.067,z,.152,.123);
    mesh(base,new T.CylinderGeometry(.124,.124,.108,6),chrome,cx+x,5.197,z);
  }
  for(const z of [-.865,.865])box(base,silver,cx,5.086,z,2.914,.117,.306);
  box(base,blue,cx,5.106,0,.701,.157,2.128);
  for(const x of [-1.287,1.287])box(base,chrome,cx+x,5.086,0,.188,.113,1.788);
  cyl(base,gold,cx,5.178,0,.266,.274);
  const clear=paint(0xbbeeff,.08,.161,{opacity:.093,transparent:true,depthWrite:false,side:T.DoubleSide});
  shell(bath,clear,cx,3.063,0,1.387,1.387,3.721);
  for(const y of [1.232,4.894]){
    ring(bath,edge,cx,y,0,1.387,.05);
    ring(bath,chrome,cx,y+.047,0,1.397,.015);
  }
  cyl(bath,glass,cx,1.239,0,1.382,.062);
  const aqua=paint(0x00aee5,.084,.175,{transparent:true,opacity:.31,depthWrite:false});
  const water=cyl(bath,aqua,cx,2.94,0,1.368,3.377);
  const waterTop=mesh(bath,new T.RingGeometry(.633,1.364,84),
    paint(0x29ccff,.12,.143,{transparent:true,opacity:.47,side:T.DoubleSide,depthWrite:false}),cx,0,0,false);
  waterTop.rotation.x=-pi/2;
  const surface=ring(bath,flat(0x4ac8fb,{transparent:true,opacity:.798,depthWrite:false}),cx,4.632,0,1.341,.018);
  for(const a of [-1.061,-.985,.859]){
    cyl(bath,flat(0xf7ffff,{transparent:true,opacity:.56,depthWrite:false}),
      cx+1.389*Math.sin(a),3.073,1.389*Math.cos(a),a===-.985?.01:.024,3.467);
  }
  // The moving lower seal is read against the fixed mL graduations.
  cyl(cylinder,gold,cx,low,0,.651,.127);
  shell(cylinder,glass,cx,3.076,0,.619,.619,3.717);
  for(const h of [low+.053,4.908])ring(cylinder,silver,cx,h,0,.624,.039);
  const air=cyl(cylinder,paint(0x67ddef,.12,.31,{transparent:true,opacity:.31,depthWrite:false}),cx,2.66,0,.58,2.7);
  const scale=panel(cylinder,cx-.346,at(29),.626,.511,3.544,360,2464);
  scale.update((g,w,h)=>{
    g.fillStyle='#f2fbff';g.fillRect(0,0,w,h);
    for(let i=2;i<=56;i++){
      const y=h*(.5-(i-29)*.062/3.544),size=i%5===0?126:73;
      g.fillStyle='#0b385d';g.fillRect(w-size,y-3,size,i%5?6:11);
      if(!(i%5))text(g,i,116,y,102,'#0b2949',168);
    }
    text(g,'mL',111,67,89,'#007277',176);
  });
  label(cylinder,cx+.266,1.612,.622,.428,.222,'mL','#116590').rotation.y=.366;
  const seal=group(drive);
  for(const [dy,r,h,mat] of [[.032,.583,.064,orange],[.131,.576,.135,dark],[.238,.59,.08,chrome],[.327,.298,.104,gold]]){
    cyl(seal,mat,0,dy,0,r,h);
  }
  for(const dy of [.078,.155])ring(seal,navy,0,dy,0,.573,.023);
  box(seal,flat(0xeb3721),.181,0,.671,.653,.033,.032);
  const thread=group(drive,cx,0,0);
  cyl(thread,chrome,0,.5,0,.117,1);
  wire(thread,silver,Array.from({length:257},(_,i)=>[.121*Math.cos(i*pi/4),i/256,.121*Math.sin(i*pi/4)]),.013,256);
  // Sixteen divisions per revolution. One complete turn shifts 0.825 mL.
  const handle=group(drive,cx,5.48,0);
  cyl(handle,navy,0,0,0,.923,.187);
  cyl(handle,blue,0,.104,0,.889,.07);
  ring(handle,chrome,0,.109,0,.902,.04);
  for(let i=0;i<16;i++){
    const tick=group(handle);tick.rotation.y=i*pi/8;
    box(tick,i?white:orange,0,.012,.923,i?.036:.113,.139,.011);
    box(tick,i?white:orange,0,.142,.774,.041,.012,.193);
  }
  cyl(handle,chrome,0,.224,0,.194,.222);
  cyl(handle,chrome,0,.343,0,.083,2.15,'x');
  for(const sign of [-1,1]){
    cyl(handle,sign>0?orange:blue,sign*.989,.351,0,.143,.43,'x');
    cyl(handle,chrome,sign*1.198,.351,0,.092,.045,'x');
  }
  box(base,red,cx,5.238,.966,.071,.238,.085);
  label(base,cx,5.072,1.085,1.514,.233,en?'0.825 mL / rev':'0,825 mL / vòng','#064988');
  const tip=group(probe,cx+.901,0,.423);
  cyl(tip,chrome,0,3.454,0,.053,3.184);
  cyl(tip,red,0,1.993,0,.073,.329);
  cyl(tip,teal,0,5.117,0,.121,.439);
  box(tip,navy,.324,5.346,0,1.185,.56,.337,.077);
  const thermometer=screen(tip,.324,5.346,.178,1.012,.391,'#102e50','#bdffec');
  // Connect the gas outlet, the shutoff valve and the pressure sensor.
  const vx=-3.192,vy=1.389;
  cyl(base,gold,vx,vy,.946,.164,1.222,'z');
  cyl(base,silver,vx,vy,1.516,.216,.174,'z');
  const valve=group(base,vx,vy,1.642);
  box(valve,red,0,0,0,.972,.205,.163,.071);
  cyl(valve,red,0,0,.039,.178,.146,'z');
  bolt(valve,0,0,.128);
  cyl(base,chrome,vx,1.153,.99,.148,.301);
  const shutter=panel(base,vx,1.912,1.592,.832,.228,384);
  box(base,navy,vx,1.912,1.548,.913,.281,.081);
  cyl(base,silver,vx,1.615,1.548,.031,.392);
  const pipe=paint(0x0196b5,.25,.24);
  wire(hose,pipe,[[-4.092,1.678,1.134],[-3.873,1.387,1.179],[-3.234,vy,.68],[-2.622,1.339,.14],[-1.505,1.339,.14]],.088);
  for(const x of [-1.713,-1.944]){
    cyl(hose,gold,x,1.339,.14,.137,.192,'x');
    cyl(hose,chrome,x+.094,1.339,.14,.152,.04,'x');
  }
  cyl(hose,gold,-4.092,1.678,1.041,.164,.332,'z');
  label(hose,-2.653,1.562,.467,.632,.257,'3 mL','#047471');
  box(hose,teal,-2.65,1.546,.419,.643,.314,.086);
  // Electronic pressure transducer. A large dial resolves the direction
  // of the error and a separate LCD reads to 0.01 kPa.
  box(meter,navy,m,1.125,0,2.549,.234,2.063,.128);
  for(const x of [-.971,.971])for(const y of [1.487,4.347])cyl(meter,silver,m+x,y,-1.014,.071,.039,'z');
  label(meter,m,2.744,-1.016,1.866,.358,'QUANH LAB',null,'#eeffff').rotation.y=pi;
  box(meter,blue,m,2.987,-.108,2.605,3.476,1.777,.212);
  box(meter,white,m,2.98,.806,2.469,3.396,.241,.117);
  for(const x of [-1.078,1.078])for(const y of [1.506,4.452])bolt(meter,m+x,y,.931);
  for(const side of [-1,1])for(let j=-3;j<=3;j++){
    box(meter,navy,m+side*1.299,3.388,j*.144,.017,.722,.077);
  }
  const my=3.449;
  cyl(meter,chrome,m,my,.944,1.127,.175,'z');
  ring(meter,navy,m,my,1.037,1.047,.048,true);
  const gauge=panel(meter,m,my,1.049,2.02,2.02,1100,1100,true);
  const angle=p=>(p-100)/50*2.315;
  gauge.update((g,w,h)=>{
    g.translate(w/2,h/2);
    g.fillStyle='#f6fbff';g.beginPath();g.arc(0,0,546,0,2*pi);g.fill();
    for(let i=50;i<=150;i+=2){
      const a=angle(i);
      g.save();g.rotate(a);
      g.fillStyle=i===100?'#038460':i<100?'#1560ac':'#c54419';
      g.fillRect(i===100?-10:-4,-512,i===100?20:8,i%10?41:86);g.restore();
      if(i%10===0)text(g,i,349*Math.sin(a),-349*Math.cos(a),68,'#0c2f54',120);
    }
    text(g,'kPa',0,159,86,'#073567',255);
    text(g,tr('ÁP SUẤT','PRESSURE'),0,336,64,'#025793',473);
    text(g,tr('TUYỆT ĐỐI','ABSOLUTE'),0,408,51,'#0a6b83',427);
  });
  const needle=group(meter,m,my,1.112);
  mesh(needle,new T.ConeGeometry(.036,.9,10),flat(0xe63225),0,.442,0,false);
  cyl(needle,navy,0,0,.032,.109,.093,'z');
  cyl(needle,chrome,0,0,.088,.059,.031,'z');
  const pressure=screen(meter,m-.125,2.044,.981,1.892,.461,'#7dfedf','#051b30');
  const indicator=flat(0xff8c32);
  cyl(meter,navy,m+.991,2.039,1,.118,.109,'z');
  cyl(meter,indicator,m+.991,2.039,1.065,.082,.05,'z');
  label(meter,m-.469,1.579,.936,1.04,.191,'QUANH LAB',null,'#1453ab',.86);
  // Thermostat and marked hot/cold stations, selectable directly in 3D.
  const bx=3.309;
  box(base,navy,bx,1.363,.355,4.636,.682,2.446,.139);
  box(base,blue,bx,1.736,.338,4.561,.242,2.365,.094);
  label(base,bx-1.439,1.392,1.594,1.461,.265,tr('BỂ NƯỚC','WATER BATH'),null,'#ecfaff',.768);
  const setpoint=screen(base,bx+.155,1.395,1.599,1.329,.372,'#ffce45','#091b2a');
  const bathKnob=group(base,bx+1.542,1.393,1.677);
  cyl(bathKnob,silver,0,0,0,.307,.304,'z');
  cyl(bathKnob,blue,0,0,.146,.262,.106,'z');
  box(bathKnob,white,0,.167,.209,.032,.131,.017);
  const pads=[];
  for(const [i,temperature] of [0,27,45,65,90].entries()){
    const x=bx+(i-2)*.807;
    const pad=group(base,x,1.947,.652);
    pad.rotation.x=-.441;
    box(pad,navy,0,0,0,.748,.497,.378,.076);
    box(pad,white,0,.015,.111,.721,.467,.217,.077);
    label(pad,0,.016,.224,.657,.368,temperature+'°',
      ['#0062c1','#007c87','#946000','#c74b09','#b72419'][i],'white',.83);
    pads.push({x,temperature,pad});
  }
  const board=group(base,bx,3.766,-.517);
  for(const x of [-1.841,1.841]){
    cyl(board,chrome,x,-1.799,0,.074,.969);
    cyl(board,blue,x,-1.939,0,.142,.244);
  }
  box(board,navy,0,0,0,4.867,2.971,.286,.136);
  box(board,blue,0,0,.129,4.737,2.848,.091,.069);
  for(const x of [-2.274,2.274])for(const y of [-1.315,1.315])cyl(board,silver,x,y,-.16,.059,.035,'z');
  for(let i=0;i<18;i++)box(board,dark,(i-8.5)*.122,-.457,-.147,.069,.284,.023);
  label(board,0,.191,-.151,2.413,.37,'QUANH LAB',null,'#d3efff').rotation.y=pi;
  const plot=panel(board,0,0,.181,4.574,2.694,1372,808);
  const dot=group(board);
  cyl(dot,flat(0xffffff),0,0,.193,.088,.02,'z');
  cyl(dot,flat(0xf65a0d),0,0,.214,.062,.02,'z');
  const X=T=>184+(T-270)*10.53,Y=v=>665-(v-36)*28.45;
  function samples(rows){
    plot.update((g,w,h)=>{
      g.fillStyle='#f4fbff';g.fillRect(0,0,w,h);
      const line=(x,y,u,v,c='#b8d6e8',thickness=3)=>{
        g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=thickness;g.stroke();
      };
      const ink='#0a355b';
      text(g,'V (mL)',146,57,55,ink,242);
      text(g,'p = 100 kPa',823,55,61,'#006d79',454);
      text(g,'T (K)',1242,764,51,ink,184);
      for(let v=36;v<=54;v+=3){
        line(X(270),Y(v),X(370),Y(v),v===36?ink:undefined);
        text(g,v,115,Y(v),45,ink,111);
      }
      for(let T=270;T<=370;T+=20){
        line(X(T),Y(36),X(T),Y(54),T===270?ink:undefined);
        text(g,T,X(T),705,45,ink,124);
      }
      line(X(270),Y(43*270/300.15),X(370),Y(43*370/300.15),'#0865bd',9);
      for(const row of rows){
        g.beginPath();g.arc(X(row.kelvin),Y(row.volumeMl),21,0,2*pi);
        g.fillStyle='#fff';g.fill();g.strokeStyle='#038656';g.lineWidth=10;g.stroke();
      }
    });
  }
  const jug=k.jug(root);
  const jugShadow=jug.p.children.find(o=>o.geometry?.type==='PlaneGeometry'&&o.rotation.x===-pi/2);
  const hardware={base,bath,cylinder,piston:drive,meter,hose,probe,water:jug.p};
  // Parking poses and grip positions are in world units. Keep the wet end of
  // the probe horizontal when parked, then align it with the cap on drop.
  const loose={
    base:[0,0,-.28],bath:[-3.108,-1.184,2.681],cylinder:[-.835,-1.154,2.673],
    piston:[1.204,-at(40),2.807],meter:[-1.509,-1.002,-.564],
    hose:[-3.528,-1.178,2.239],probe:[8.002,.697,2.334,pi/2],
    water:[6.501,0,1.137]
  };
  const anchors={base:[.25,.622,1.853],bath:[cx,2.976,1.13],cylinder:[cx,2.841,.484],
    piston:[cx,5.463,0],meter:[m,my,1.112],hose:[-3.128,1.459,.686],probe:[cx+1.227,5.346,.607],
    water:[0,1.255,0],valve:[vx,vy,1.764]};
  const pourAt=[cx+.882,4.598,.512];
  let state,manual=false,aspect=0,lostFocus=true,frame=0,drag=null,drop=null,zoom=null,pouring=null;
  const points={},pickVec=new V(),pending=createFlights(),seat=new V(),level=new T.Euler();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const target=ring(root,flat(0xffb000,{depthTest:false}),0,0,0,.283,.045,true);
  target.renderOrder=11;target.visible=false;
  const project=([x,y,z],part)=>{
    pickVec.set(x,y,z);
    if(part)part.localToWorld(pickVec);
    pickVec.project(camera);
    return [(1+pickVec.x)*canvas.clientWidth/2,(1-pickVec.y)*canvas.clientHeight/2];
  };
  function mark(){
    const key=parts[state.step];
    for(const [name,p] of Object.entries(anchors))points[name]=project(p,hardware[name]||base);
    points.crank=project([0,.337,0],handle);
    points.grip=project([1,.337,0],handle);
    points.seal=project([0,.114,camera.position.z>0?.61:-.61],seal);
    points.knob=project([0,0,.214],bathKnob);
    for(const {temperature,pad} of pads)points['bath'+temperature]=project([0,0,.238],pad);
    drop=key?project(key==='water'?pourAt:anchors[key]):null;
    canvas.dataset.points=JSON.stringify(points);
    canvas.dataset.drop=JSON.stringify(drop);
    handlers.mark(points);lostFocus=false;
  }
  const fill=value=>{
    const h=3.386*value;
    water.visible=waterTop.visible=surface.visible=h>.006;
    water.position.y=1.25+h/2;water.scale.y=h;
    waterTop.position.y=surface.position.y=1.25+h;
  };
  function arrange(s){
    shutter.update((g,w,h)=>text(g,s.step===9?tr('ĐÓNG','CLOSED'):tr('MỞ','OPEN'),w/2,h*.5,h*.823,'white',w*.928));
    if(!manual&&(!state||((s.step>=8)!==(state.step>=8)))){
      zoom=state&&!reduced.matches?{start:performance.now(),pos:camera.position.clone(),aim:orbit.target.clone()}:null;
      if(!zoom)fit(s.step);
    }
    for(const [name,part] of Object.entries(hardware)){
      const i=parts.indexOf(name),[x,y,z,a=0]=loose[name];
      if(name==='water'){
        if(s.step===8&&state?.step===7&&!reduced.matches){
          pouring={start:performance.now(),pos:part.position.clone()};
        }else{
          pouring=null;jug.stream.visible=false;part.rotation.z=0;
          part.position.set(x,y,z);part.visible=s.step<8;
          fill(s.step>=8?1:0);
        }
        if(jugShadow)jugShadow.visible=!pouring;
        jug.liquid.scale.y=1.673;jug.liquid.position.y=1;
      }else if(state?.step===i&&s.step>i&&!reduced.matches){
        const span=part.position.length();
        pending.move(part,{to:seat,toRotation:level,lift:Math.min(1.26,.27*span),duration:Math.min(560,270+80*span)});
      }else if(s.step<=i||!pending.has(part)){
        pending.cancel(part);
        part.position.set(0,0,0);part.rotation.z=0;
        if(s.step<=i){part.position.set(x,y,z);part.rotation.z=a}
      }
    }
  }
  const lip=new V();
  function pour(now){
    const t=Math.min(1,(now-pouring.start)/1220);
    const travel=T.MathUtils.smoothstep(t,0,.39),amount=Math.max(0,Math.min(1,(t-.39)/.51));
    const angle=1.028*travel;
    jug.p.rotation.z=angle;
    jug.p.position.set(.06+1.132*Math.cos(angle)+2.191*Math.sin(angle),
      5.308+1.132*Math.sin(angle)-2.191*Math.cos(angle),.541).lerp(pouring.pos,1-travel);
    jug.p.localToWorld(lip.set(-1.132,2.191,0));
    fill(amount);
    jug.liquid.scale.y=1.673*(1-amount);
    jug.liquid.position.y=.171+jug.liquid.scale.y/2;
    const end=surface.position.y;
    jug.stream.visible=amount>0&&amount<1;
    jug.stream.position.set(lip.x,(lip.y+end)/2,lip.z);jug.stream.scale.y=lip.y-end;
    if(t>=1){jug.p.visible=false;pouring=null}
    else request();
    renderer.shadowMap.needsUpdate=true;
  }
  function show(s,fraction=1){
    const r=read(s,fraction);
    if(s.step!==state?.step){
      if(drag)finish(null,true);
      arrange(s);
    }
    if(s.step!==state?.step||s.ticks!==state?.ticks||s.bath!==state?.bath){
      renderer.shadowMap.needsUpdate=true;lostFocus=true;
    }
    state=s;
    const h=at(40+s.ticks*.825/16);
    seal.position.set(cx,h,0);
    air.visible=s.step>=4;air.scale.y=h-low;air.position.y=(h+low)/2;
    thread.position.y=h+.343;thread.scale.y=5.501-thread.position.y;
    handle.rotation.y=-s.ticks*pi/8;
    valve.rotation.z=s.step===9?0:pi/2;
    needle.rotation.z=-angle(r.pressure);
    indicator.color.setHex(s.step===9&&r.balanced&&!s.delta?0x00c785:0xff7b20);
    pressure(s.step>=6?fmt(r.pressure,2):'—');
    thermometer(s.step>=7?fmt(r.temp,1)+' °C':'—');
    displays[0](s.step>=6?fmt(r.volume,3):'—');
    displays[1](s.step>=7?fmt(r.kelvin,2):'—');
    displays[2](s.step>=7?fmt(r.temp,1):'—');
    setpoint(s.step>=8?s.bath+' °C':'—');
    bathKnob.rotation.z=2.42-4.84*s.bath/95;
    for(const {temperature,pad} of pads)pad.position.y=temperature===s.bath&&s.step>=9?1.871:1.947;
    dot.visible=s.step>=9;
    dot.position.set((X(r.kelvin)-686)/300,(404-Y(r.volume))/300,0);
    request();
  }
  let shadowAt=-Infinity;
  function draw(){
    frame=0;
    if(!visible||lost||!state||document.hidden||!canvas.clientWidth)return;
    if(zoom){
      const t=Math.min(1,(performance.now()-zoom.start)/420);
      fit(state.step,1-t*t*(3-2*t));
      if(t<1)request();else zoom=null;
    }
    camera.updateMatrixWorld();room.beforeRender(camera);
    const now=performance.now();
    if(pending.tick(now)){
      if(!pending.active||now-shadowAt>=33){
        shadowAt=now;renderer.shadowMap.needsUpdate=true;
      }
      lostFocus=true;
    }
    if(pending.active)request();
    if(lostFocus)mark();
    if(target.visible)target.quaternion.copy(camera.quaternion);
    if(pouring)pour(performance.now());
    renderer.render(scene,camera);
  }
  function request(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function reset(){
    zoom=null;fit(state?.step||0);
  }
  function fit(step,blend=0){
    const loose=step<8;
    const scale=Math.max(1,1.695/camera.aspect)*(loose?1.245:1);
    orbit.target.set(loose?-.251:0,loose?2.42:2.967,0);
    camera.position.set(1.609,4.585,18.346).multiplyScalar(scale).add(orbit.target);
    if(zoom){
      camera.position.lerp(zoom.pos,blend);orbit.target.lerp(zoom.aim,blend);
    }
    orbit.maxDistance=Math.max(42,scale*30);
    orbit.update();manual=false;lostFocus=true;request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=w/h,quality=handlers.quality();
    camera.aspect=ratio;camera.updateProjectionMatrix();
    const px=quality==='4k'?3840:quality==='fhd'?1920:Math.min(2304,Math.max(840,Math.round(w*Math.max(1.34,devicePixelRatio))));
    const width=Math.min(px,renderer.capabilities.maxTextureSize);
    renderer.setSize(width,Math.min(4096,Math.round(width/(Math.abs(ratio-16/9)<.004?16/9:ratio))),false);
    if(!manual&&Math.abs(aspect-ratio)>.04)reset();
    aspect=ratio;lostFocus=true;request();
  }
  orbit.addEventListener('start',()=>{manual=true;zoom=null});
  orbit.addEventListener('change',()=>{lostFocus=true;request()});
  const local=e=>{
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  };
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const snap=()=>Math.max(22,canvas.clientWidth*.034);
  const picker=new T.Raycaster();
  function touches(part,pt){
    const xy=new T.Vector2(2*pt[0]/canvas.clientWidth-1,1-2*pt[1]/canvas.clientHeight);
    picker.setFromCamera(xy,camera);
    return hitsPart(picker,part);
  }
  function hit(pt,precise=false){
    if(!points.base||!state)return;
    const next=parts[state.step],r=snap();
    if(next&&dist(pt,points[next])<=r*(next==='meter'?2.35:1.25))return next;
    if(next&&next!=='valve'&&precise&&touches(hardware[next],pt))return next;
    if(state.step<9)return;
    // The 90 °C key sits directly above the knob on phones. Prefer the
    // actual button geometry to the larger touch area of the knob.
    if(precise)for(const {pad,temperature} of pads)if(touches(pad,pt))return 'bath'+temperature;
    for(const key of ['crank','grip','seal','knob']){
      if(dist(pt,points[key])<r*(key==='crank'?1.52:1))return key;
    }
    if(precise&&touches(drive,pt))return 'seal';
  }
  const adjust=type=>['crank','grip','seal','knob'].includes(type);
  function move(pt){
    const {start,type,initial,origin}=drag;
    if(adjust(type)){
      const dx=pt[0]-start[0],dy=start[1]-pt[1];
      const change=Math.abs(dx)>Math.abs(dy)?dx:dy;
      const bathControl=type==='knob';
      const next=bathControl?T.MathUtils.clamp(initial+Math.round(change*95/Math.max(155,canvas.clientWidth*.34)),0,95):
        T.MathUtils.clamp(initial+Math.round(change*320/Math.max(247,canvas.clientWidth*.57)),minTicks,maxTicks);
      if(next!==drag.value){drag.value=next;handlers.preview(next,bathControl?'bath':'ticks')}
    }else if(hardware[type]&&dist(start,pt)>drag.slop){
      drag.moved=true;target.visible=true;
      const part=hardware[type],goal=type==='water'?pourAt:anchors[type];
      const [x,y,z,a=0]=loose[type];
      target.position.set(...goal);
      const shift=[origin[0]+pt[0]-start[0],origin[1]+pt[1]-start[1]];
      const left=Math.min(1,dist(shift,drop)/Math.max(1,dist(origin,drop)));
      part.rotation.z=a*left;
      part.position.set(x*left,y*left,z*left);
      const anchor=part.localToWorld(new V(...anchors[type]));
      const depth=anchor.clone().project(camera).z;
      pickVec.set(2*shift[0]/canvas.clientWidth-1,1-2*shift[1]/canvas.clientHeight,depth).unproject(camera);
      part.position.add(pickVec.sub(anchor));
      part.position.y=Math.max(type==='probe'?-.006:y,part.position.y);
      drag.aligned=Math.min(dist(shift,drop),dist(pt,drop))<snap()*1.51;
      target.material.color.setHex(drag.aligned?0x05a572:0xffaf00);
      renderer.shadowMap.needsUpdate=true;request();
    }
  }
  function finish(e,cancel=false){
    if(!drag||e&&drag.id!==e.pointerId)return;
    e?.stopImmediatePropagation();
    if(!cancel&&e)move(local(e));
    const {type,id,moved,value,aligned,start:dragStart}=drag;
    drag=null;target.visible=false;canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    if(moved&&(cancel||!aligned)){
      const [x,y,z,a=0]=loose[type],part=hardware[type];
      part.position.set(x,y,z);part.rotation.z=a;
      renderer.shadowMap.needsUpdate=true;lostFocus=true;
    }
    if(cancel)handlers.preview(null);
    else if(value!=null)(type==='knob'?handlers.bath:handlers.ticks)(value);
    else if(type.startsWith('bath')&&type!=='bath'){
      if(dist(dragStart,local(e))<snap())handlers.bath(Number(type.slice(4)));
    }
    else if(type==='valve'){
      if(dist(dragStart,local(e))<snap())handlers.part('valve');
    }
    else handlers.part(!moved||aligned?type:'');
    request();
  }
  on(canvas,'pointerdown',e=>{
    if(drag||!e.isPrimary){if(drag)e.stopImmediatePropagation();return}
    if(e.button!==0)return;
    if(lostFocus&&state){camera.updateMatrixWorld();mark()}
    const start=local(e),type=hit(start,true);
    if(!type)return;
    e.preventDefault();e.stopImmediatePropagation();
    canvas.setPointerCapture(e.pointerId);
    zoom=null;
    drag={id:e.pointerId,slop:tapSlop(e),start,type,origin:points[type],initial:type==='knob'?state.bath:state.ticks};
    canvas.style.cursor='grabbing';
  },true);
  on(canvas,'pointermove',e=>{
    if(!drag){canvas.style.cursor=hit(local(e),e.pointerType==='mouse')?'pointer':'grab';return}
    if(e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();move(local(e));
  },true);
  on(canvas,'pointerup',e=>finish(e),true);
  for(const name of ['pointercancel','lostpointercapture'])on(canvas,name,e=>finish(e,true),true);
  on(window,'blur',()=>finish(null,true));
  on(document,'visibilitychange',request);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true});
  on(canvas,'webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;resize()});
  const observer=new ResizeObserver(resize);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()});
  observer.observe(canvas);visibility.observe(canvas);resize();
  function destroy(){
    pending.clear();
    lifetime.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame);
    orbit.dispose();room.dispose();sun.shadow.dispose();reflections.dispose();
    const resources=new Set([k.dark]);
    scene.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.isInstancedMesh)resources.add(o);
      for(const material of [].concat(o.material||[])){
        resources.add(material);
        for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
      }
    });
    for(const item of resources)item.dispose();
    renderer.dispose();
  }
  return {spatial:true,reset,resize,destroy,show,samples};
}
