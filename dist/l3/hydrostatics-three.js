import {practice as pressurePractice} from './pressure-practice.js?v=103';
import {practice as buoyancyPractice,buoyancyForces,indicatedBuoyancyN} from './buoyancy-practice.js?v=103';
import {practice as pressPractice,observeHydraulicPress} from './hydraulic-press-practice.js?v=103';
import {practice as vesselsPractice,predictedHeights} from './communicating-vessels-practice.js?v=103';

const shades = {
  frame:0x1d3c97, light:0xf0ece1, aluminum:0xc6d2da, water:0x018fc3, brine:0x207e87,
  glass:0x99e0f6, copper:0xd79147, brass:0xf9ba4e, amber:0xe59428, blue:0x2d88c6,
  white:0xfffbef, dark:0x1d3546, green:0x11836a, red:0xc65341, teal:0x36c6c0,
  oil:0xd99e2f, charcoal:0x50606a
};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const makeGroup=(THREE,parent,x=0,y=0,z=0)=>{
  const item=new THREE.Group();
  item.position.set(x,y,z);
  parent.add(item);
  return item;
};

export function makeBench({THREE,group,t,tag}) {
  const materials = Object.fromEntries(Object.entries(shades).map(([key,color])=>[key,
    new THREE.MeshStandardMaterial({color,roughness:key==='aluminum'?.38:.57,metalness:key==='aluminum'?.32:.06})]));
  const transparent=(color,opacity)=>new THREE.MeshStandardMaterial({
    color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,roughness:.27
  });
  materials.glass=transparent(0xa3dfef,.21);
  materials.glass.roughness=.12;
  materials.glass.flatShading=false;
  for(const key of ['brass','copper','aluminum']){
    materials[key].metalness=.8;
    materials[key].roughness=.28;
  }
  const rect=new THREE.BoxGeometry(1,1,1);
  const cylinder=new THREE.CylinderGeometry(1,1,1,56);
  const shell=new THREE.CylinderGeometry(1,1,1,72,1,true);
  const wheelGeometry=new THREE.TorusGeometry(1,.065,12,64);
  const ballGeometry=new THREE.SphereGeometry(1,24,12);
  function mesh(parent,geo,mat,x,y,z) {
    const object=new THREE.Mesh(geo,mat);
    object.position.set(x,y,z);
    object.castShadow=!mat.transparent;
    object.receiveShadow=!mat.transparent;
    parent.add(object);
    return object;
  }
  function box(parent,mat,w,h,d,x,y,z) {
    const object=mesh(parent,rect,mat,x,y,z);
    object.scale.set(w,h,d);
    return object;
  }
  function tube(parent,mat,r,h,x,y,z,open=false) {
    const object=mesh(parent,open?shell:cylinder,mat,x,y,z);
    object.scale.set(r,h,r);
    return object;
  }
  function ring(parent,mat,r,x,y,z) {
    const object=mesh(parent,wheelGeometry,mat,x,y,z);
    object.scale.setScalar(r);
    object.rotation.x=Math.PI/2;
    return object;
  }
  function ball(parent,mat,r,x,y,z) {
    const object=mesh(parent,ballGeometry,mat,x,y,z);
    object.scale.setScalar(r);
    return object;
  }
  function rod(parent,mat,r,start,end,object=null) {
    const piece=object??tube(parent,mat,r,1,0,0,0);
    const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end);
    const direction=b.clone().sub(a);
    const length=direction.length();
    piece.position.copy(a).addScaledVector(direction,.5);
    piece.scale.y=Math.max(length,.001);
    if(length>.001) piece.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    return piece;
  }
  function digits(parent,x,y,z,w,h,dark=true,mobile=null) {
    const canvas=document.createElement('canvas');
    canvas.width=w>1?768:512;
    canvas.height=Math.max(96,Math.ceil(canvas.width*h/w));
    const ctx=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
    const panel=mesh(parent,new THREE.PlaneGeometry(w,h),material,x,y,z);
    panel.castShadow=panel.receiveShadow=false;
    let text;
    if(mobile)tag?.(panel,()=>text&&mobile+' · '+text,{priority:2});
    return value=>{
      if(value===text)return;
      text=value;
      ctx.fillStyle=dark?'#0c2141':'#f8f5eb';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle=dark?'#abffe5':'#122448';
      ctx.textAlign='center';
      ctx.textBaseline='alphabetic';
      const content=String(value).normalize('NFC');
      const font=px=>'700 '+Math.round(px)+'px "Be Vietnam Pro",system-ui,sans-serif';
      ctx.font=font(canvas.height*.7);
      const ratio=Math.min(1,canvas.width*.95/ctx.measureText(content).width);
      ctx.font=font(canvas.height*.7*ratio);
      const metrics=ctx.measureText(content);
      ctx.fillText(content,canvas.width/2,(canvas.height+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
      texture.needsUpdate=true;
    };
  }
  function label(parent,text,x,y,z,w,h= .20,dark=false) {
    digits(parent,x,y,z,w,h,dark)(text);
  }
  function button(parent,mat,x,y,z,w=.52) {
    box(parent,materials.dark,w+.12,.31,.13,x,y,z-.08);
    return box(parent,mat,w,.23,.21,x,y,z);
  }
  function shellTank(parent,w,d,low,high,centerZ=0) {
    const y=(high+low)/2, height=high-low;
    box(parent,materials.frame,w+.09,.15,d+.10,0,low-.075,centerZ);
    for(const side of [-1,1]){
      box(parent,materials.glass,w,height,.032,0,y,centerZ+side*d/2);
      box(parent,materials.glass,.033,height,d,side*w/2,y,centerZ);
      box(parent,materials.aluminum,w+.02,.042,.047,0,high,centerZ+side*d/2);
      box(parent,materials.aluminum,.048,.045,d+.04,side*w/2,high,centerZ);
    }
    for(const x of [-w/2,w/2]){
      for(const z of [centerZ-d/2,centerZ+d/2])box(parent,materials.aluminum,.039,height,.040,x,y,z);
    }
  }
  box(group,materials.frame,7.76,.18,4.42,0,.02,0);
  box(group,materials.light,7.62,.105,4.26,0,.164,0);
  for(const x of [-3.59,3.59])for(const z of [-1.92,1.92]){
    tube(group,materials.dark,.14,.08,x,-.104,z);
    tube(group,materials.aluminum,.061,.026,x,.229,z);
    box(group,materials.charcoal,.085,.004,.014,x,.244,z).rotation.y=Math.sign(z*x)*.6;
  }
  const output=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  return {p:materials,box,tube,ball,ring,label,button,rod,digits,shellTank,transparent,fmt:number=>output.format(number)};
}

function click(register,object,id,action=()=>{}) {
  register(object,{id,up(_,{moved}){if(!moved)action();}});
}
function slide(context,object,{id,type,field,key='value',min,max,scale,paint,setPreview}) {
  const {THREE,register,getState,dispatch}=context;
  let drag;
  register(object,{
    id,
    plane:point=>new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,0,1),point),
    down(point){drag={start:point.y,from:getState()[field],value:getState()[field]};},
    move(point){
      drag.value=clamp(Math.round(drag.from+(point.y-drag.start)/scale),min,max);
      setPreview(drag.value);
      paint(getState());
    },
    up(_,{moved}){
      const value=drag?.value;
      drag=null;
      setPreview(null);
      if(moved&&value!==undefined&&value!==getState()[field])dispatch({type,[key]:value});
      paint(getState());
    },
    cancel(){drag=null;setPreview(null);paint(getState());}
  });
}

export function mountPressure3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender}=context;
  const {p,box,tube,ball,label,button,digits,shellTank,transparent,fmt}=makeBench(context);
  const bottom=.54, surface=2.74, scale=.040;
  const tank=makeGroup(THREE,group,-.72,0,.03);
  box(group,p.dark,4.45,.14,2.60,-.72,.34,.03);
  shellTank(tank,4.14,2.38,bottom,3.04);
  const water=box(tank,transparent(shades.water,.31),4.06,surface-bottom,2.29,0,(surface+bottom)/2,0);
  const surfaceStrip=box(tank,p.teal,4.10,.027,.042,0,surface,1.198);
  const tankGrip=box(tank,p.amber,.59,.17,.23,-1.87,3.00,1.23);
  click(register,tankGrip,'pressure:tank',()=>dispatch({type:'vessel'}));
  label(tank,t(['Bể','Tank']),-1.85,2.84,1.258,.43);

  const bottle=makeGroup(THREE,group,-3.17,0,.94);
  tube(bottle,p.blue,.24,.68,0,.68,0);
  tube(bottle,p.aluminum,.113,.19,0,1.11,0);
  const cap=tube(bottle,p.amber,.135,.15,0,1.269,0);
  label(bottle,t(['Rót','Pour']),0,.71,.25,.34,.20);
  click(register,cap,'pressure:pour',()=>dispatch({type:'fill'}));

  const probeX=.23, probeZ=.67;
  const probe=makeGroup(THREE,group,probeX,0,probeZ);
  box(group,p.frame,.90,.14,.76,1.59,.30,.90);
  tube(group,p.aluminum,.055,3.55,1.64,2.17,.88);
  box(group,p.frame,1.57,.11,.16,.87,3.84,.88);
  box(group,p.aluminum,.092,3.26,probeZ,2.06,.82);
  for(let tick=-10;tick<=50;tick+=5) {
    box(group,tick%10===0?p.frame:p.aluminum,tick%10===0?.22:.12,.020,.043,
      .65,surface+.33-scale*tick,.87);
  }
  const dock=box(group,p.amber,.43,.20,.24,probeX,3.79,probeZ);
  click(register,dock,'pressure:probe:fit',()=>dispatch({type:'probe'}));
  const sensor=tube(probe,p.aluminum,.087,.43,0,.22,0);
  ball(probe,p.teal,.10,0,0,0);
  const grip=box(probe,p.copper,.38,.23,.29,0,.34,.12);
  const datum=box(group,p.teal,.22,.050,.10,.67,surface+.34,probeZ+.125);
  click(register,datum,'pressure:surface',()=>dispatch({type:'depthTicks',value:0}));
  label(group,'0 m',.95,surface+.34,.857,.34,.16);
  const limit=box(group,p.frame,.23,.050,.10,.67,surface+.34-scale*50,probeZ+.125);
  click(register,limit,'pressure:bottom',()=>dispatch({type:'depthTicks',value:50}));
  label(group,'5 m',.95,surface+.34-scale*50,.857,.34,.16);

  const panel=makeGroup(THREE,group,2.56,0,-.32);
  box(panel,p.frame,1.75,2.22,.62,0,1.48,0);
  box(panel,p.light,1.62,2.07,.070,0,1.48,.34);
  label(panel,t(['Áp kế','Pressure gauge']),0,2.37,.381,1.31);
  const depth=digits(panel,0,2.04,.381,1.32,.25);
  const gauge=digits(panel,0,1.65,.381,1.32,.25,true,t(['Áp kế','Gauge']));
  const absolute=digits(panel,0,1.27,.381,1.32,.25);
  const zero=button(panel,p.amber,-.40,.77,.45,.48);
  const read=button(panel,p.green,.41,.77,.45,.5);
  label(panel,'0',-.40,1.00,.382,.34,.15);
  label(panel,t(['Đọc','Read']),.41,1.00,.382,.42,.15);
  click(register,zero,'pressure:zero',()=>dispatch({type:'zero'}));
  click(register,read,'pressure:read',()=>dispatch({type:'read'}));
  let preview=null;
  slide(context,grip,{id:'pressure:probe',type:'depthTicks',field:'depthTicks',min:-10,max:50,scale:-scale,
    paint,setPreview:value=>{preview=value;}});
  function paint(state) {
    tank.position.z=state.vessel?.03:.63;
    tank.position.y=state.vessel?0:.13;
    tank.rotation.y=state.vessel?0:-.08;
    tankGrip.material=state.vessel?p.aluminum:p.amber;
    dock.material=state.probe?p.aluminum:p.amber;
    water.visible=surfaceStrip.visible=state.filled;
    probe.visible=state.probe;
    probe.position.y=surface-scale*(preview??state.depthTicks);
    sensor.material=state.filled&&(preview??state.depthTicks)>=0?p.teal:p.aluminum;
    const row=pressurePractice.measure(state);
    depth(state.probe?fmt((preview??state.depthTicks)/10)+' m':'— m');
    gauge(row&&preview===null?'Δp '+fmt(row.gaugeKPa)+' kPa':'Δp — kPa');
    absolute(row&&preview===null?'p '+fmt(row.pressureKPa)+' kPa':'p — kPa');
    zero.material=state.tared?p.green:p.amber;
    requestRender();
  }
  return {paint,view:{position:[.83,4.8,10.4],target:[0,1.53,.18]}};
}

export function mountBuoyancy3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender}=context;
  const {p,box,tube,ring,label,button,rod,digits,transparent,fmt}=makeBench(context);
  const bx=-.63,bz=.39,bottom=.42,baseSurface=1.76,scale=.0112,height=1.12;
  const beaker=makeGroup(THREE,group,bx,0,bz);
  tube(beaker,p.frame,1.29,.19,0,.34,0);
  tube(beaker,p.glass,1.19,1.93,0,1.39,0,true);
  ring(beaker,p.aluminum,1.19,0,2.355,0);
  ring(beaker,p.aluminum,1.190,0,.435,0);
  const water=tube(beaker,transparent(shades.water,.29),1.15,1.5,0,1.13,0);
  const surface=tube(beaker,transparent(0x38b8d6,.55),1.153,.017,0,baseSurface,0);
  for(let tick=0;tick<8;tick++)box(beaker,p.aluminum,tick%2===0?.26:.14,.014,.037,.64,.62+tick*.209,.95);
  const stand=makeGroup(THREE,group,-1.97,0,-.98);
  box(stand,p.frame,1.10,.15,.94,0,.29,0);
  tube(stand,p.aluminum,.074,4.16,0,2.43,0);
  box(stand,p.frame,1.56,.14,.19,.76,4.43,0);
  box(group,p.frame,.15,.15,1.37,bx,4.43,-.30);
  const railZ=.71;
  tube(group,p.aluminum,.062,2.90,bx+.81,2.88,railZ);
  box(group,p.frame,.87,.094,.14,bx+.40,4.35,railZ);

  const gauge=makeGroup(THREE,group,bx,0,-.87);
  box(gauge,p.frame,1.71,1.41,.52,0,3.46,0);
  box(gauge,p.light,1.55,1.26,.063,0,3.46,.28);
  const badge=button(gauge,p.amber,0,4.07,.40,.73);
  click(register,badge,'buoyancy:gauge',()=>dispatch({type:'mount-scale'}));
  label(gauge,t(['Lực kế','Force gauge']),0,3.85,.319,1.17,.18);
  const force=digits(gauge,0,3.48,.32,1.24,.31,true,t(['Lực kế','Force gauge']));
  const zero=button(gauge,p.amber,-.41,3.02,.39,.43);
  const ref=button(gauge,p.green,.42,3.02,.39,.46);
  label(gauge,'0',-.41,3.24,.320,.25,.145);
  label(gauge,t(['Mốc','Reference']),.42,3.24,.320,.64,.145);
  click(register,zero,'buoyancy:zero',()=>dispatch({type:'zero-scale'}));
  click(register,ref,'buoyancy:reference',()=>dispatch({type:'air-reference'}));

  const sample=makeGroup(THREE,group,bx,0,bz);
  const weightRadius=1.15*Math.sqrt(.2);
  const weight=tube(sample,p.brass,weightRadius,height,0,height/2,0);
  tube(sample,p.aluminum,.17,.12,0,height+.035,0);
  const tag=digits(sample,0,height*.57,weightRadius+.006,.42,.22);
  const hook=makeGroup(THREE,group,bx,0,bz);
  box(hook,p.aluminum,.83,.067,.12,.40,0,railZ-bz);
  const grip=box(hook,p.copper,.44,.23,.29,.81,0,railZ-bz);
  ring(hook,p.frame,.11,0,-.12,0);
  const cableA=tube(group,p.dark,.023,1,bx,3.25,bz);
  const cableB=tube(group,p.dark,.023,1,bx,3.25,bz);

  const pickRack=makeGroup(THREE,group,2.36,0,.43);
  box(pickRack,p.frame,2.14,.17,1.72,0,.34,0);
  const heavy=tube(pickRack,p.copper,.29,.70,-.54,.78,.1);
  const light=tube(pickRack,p.brass,.29,.70,.55,.78,.1);
  tube(pickRack,p.aluminum,.145,.11,-.54,1.174,.1);
  tube(pickRack,p.aluminum,.145,.11,.55,1.174,.1);
  label(pickRack,'180 g',-.54,.81,.397,.43,.19);
  label(pickRack,'95 g',.55,.81,.397,.43,.19);
  click(register,heavy,'buoyancy:sample:dense',()=>dispatch({type:'hang-sample',sample:'dense'}));
  click(register,light,'buoyancy:sample:light',()=>dispatch({type:'hang-sample',sample:'light'}));
  const remove=button(pickRack,p.red,.01,.51,.93,.70);
  label(pickRack,t(['Tháo','Unhook']),.01,.765,.907,.57,.15);
  click(register,remove,'buoyancy:sample:remove',()=>dispatch({type:'unhook-sample'}));
  for(const [liquid,x,material,copy] of [['water',-3.03,p.blue,['Nước','Water']],['brine',3.05,p.brine,['Muối','Brine']]]) {
    const flask=makeGroup(THREE,group,x,0,1.45);
    tube(flask,material,.24,.57,0,.58,0);
    const cap=tube(flask,p.amber,.138,.18,0,.92,0);
    label(flask,t(copy),0,.61,.247,.40,.16);
    click(register,cap,'buoyancy:bath:'+liquid,()=>dispatch({type:'fill-bath',liquid}));
  }
  const hookY=position=>baseSurface+height+.41-position*scale;
  const halfMarker=box(group,p.teal,.24,.042,.086,bx+1.11,hookY(40),railZ+.01);
  click(register,halfMarker,'buoyancy:half');
  const stopMarker=box(group,p.red,.24,.042,.086,bx+1.11,hookY(105),railZ+.01);
  click(register,stopMarker,'buoyancy:stop');
  let preview=null;
  slide(context,grip,{id:'buoyancy:hook',type:'move-hook',field:'positionMm',key:'positionMm',min:-45,max:105,
    scale:-scale,paint,setPreview:value=>{preview=value;}});
  function paint(state) {
    const shown=preview===null?state:buoyancyPractice.apply(state,{type:'move-hook',positionMm:preview}).state??state;
    const forces=buoyancyForces(shown);
    const level=baseSurface+(forces?.displacedCm3??0)*.00224;
    water.position.y=(level+bottom)/2;
    water.scale.y=level-bottom;
    water.material.color.setHex(state.liquid==='brine'?shades.brine:shades.water);
    surface.position.y=level;
    water.visible=surface.visible=state.liquid!==null;
    const attached=state.sample!==null;
    sample.visible=hook.visible=cableA.visible=cableB.visible=attached;
    sample.position.y=baseSurface-scale*(forces?.samplePositionMm??-45);
    hook.position.y=hookY(shown.positionMm);
    const start=[bx,hook.position.y-.12,bz];
    const end=[bx,sample.position.y+height+.09,bz];
    const middle=[bx+(forces?.slack?.24:0),(start[1]+end[1])/2,bz];
    rod(group,p.dark,.023,start,middle,cableA);
    rod(group,p.dark,.023,middle,end,cableB);
    if(attached)tag(state.sample==='dense'?'180 g':'95 g');
    weight.material=state.sample==='dense'?p.copper:p.brass;
    heavy.material=state.sample==='dense'?p.aluminum:p.copper;
    light.material=state.sample==='light'?p.aluminum:p.brass;
    gauge.position.x=state.scaleMounted?bx:bx-.47;
    gauge.position.z=state.scaleMounted?-.87:-.61;
    badge.material=state.scaleMounted?p.aluminum:p.amber;
    zero.material=state.zeroed?p.green:p.amber;
    ref.material=state.airN===null?p.frame:p.green;
    force(state.scaleMounted?fmt(indicatedBuoyancyN(shown,forces))+' N':'— N');
    requestRender();
  }
  return {paint,view:{position:[.75,5.62,11.5],target:[0,2.04,.12]}};
}

export function mountHydraulicPress3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender}=context;
  const {p,box,tube,ring,label,button,digits,rod,transparent,fmt}=makeBench(context);
  const inputX=-2.16,outputX=1.44,z=.53,strokeScale=.0186;
  const cylinderBase=.48;
  const inputCylinder=makeGroup(THREE,group,inputX,0,z);
  const outputCylinder=makeGroup(THREE,group,outputX,0,z);
  box(group,p.frame,5.58,.19,2.05,-.32,.36,z);
  box(group,p.frame,.46,.13,.62,3.17,.35,.05);
  tube(group,p.aluminum,.068,4.28,3.17,2.56,.05);
  box(group,p.frame,.92,.095,.12,2.78,4.66,.05);
  const inputFoot=tube(inputCylinder,p.frame,.57,.16,0,.52,0);
  const outputFoot=tube(outputCylinder,p.frame,1.07,.16,0,.52,0);
  const inputGlass=tube(inputCylinder,p.glass,.48,2.11,0,1.57,0,true);
  const outputGlass=tube(outputCylinder,p.glass,.83,3.42,0,2.22,0,true);
  const inputRim=ring(inputCylinder,p.aluminum,.48,0,2.62,0);
  const outputRim=ring(outputCylinder,p.aluminum,.83,0,3.93,0);
  const inputOil=tube(inputCylinder,transparent(shades.oil,.62),.42,1.68,0,1.4,0);
  const outputOil=tube(outputCylinder,transparent(shades.oil,.62),.73,1.58,0,1.44,0);
  const piston=makeGroup(THREE,inputCylinder);
  const pIn=tube(piston,p.copper,.42,.15,0,0,0);
  tube(piston,p.aluminum,.094,.65,0,.39,0);
  const grip=box(piston,p.brass,.78,.20,.58,0,.80,.04);
  const output=makeGroup(THREE,outputCylinder);
  const pOut=tube(output,p.aluminum,.72,.16,0,0,0);
  tube(output,p.aluminum,.15,.33,0,.216,0);
  const liftPlate=tube(output,p.copper,.78,.16,0,.43,0);
  box(output,p.frame,.78,.50,.59,0,.75,0);
  label(output,t(['Tải','Load']),0,.73,.299,.49,.21);
  const inputLatch=button(inputCylinder,p.amber,-.75,2.13,.36,.53);
  const outputLatch=button(outputCylinder,p.amber,1.15,2.84,.48,.57);
  click(register,inputLatch,'press:input',()=>dispatch({type:'input'}));
  click(register,outputLatch,'press:output',()=>dispatch({type:'output'}));
  label(inputCylinder,t(['Lắp','Fit']),-.75,2.39,.31,.48,.17);
  label(outputCylinder,t(['Lắp','Fit']),1.15,3.12,.41,.48,.17);

  const pipeZ=1.06;
  rod(group,p.aluminum,.137,[inputX,.69,z],[inputX,.69,pipeZ]);
  rod(group,p.aluminum,.137,[outputX,.69,z],[outputX,.69,pipeZ]);
  rod(group,p.aluminum,.135,[inputX,.69,pipeZ],[outputX,.69,pipeZ]);
  const oilWindow=rod(group,p.oil,.079,[inputX,.715,pipeZ+.113],[outputX,.715,pipeZ+.113]);
  const valve=tube(group,p.red,.19,.26,-.33,.88,pipeZ);
  const gate=box(group,p.red,.56,.105,.17,-.33,1.08,pipeZ);
  click(register,gate,'press:valve',()=>dispatch({type:'valve'}));
  click(register,valve,'press:valve:body',()=>dispatch({type:'valve'}));
  label(group,t(['Van','Valve']),-.33,.77,pipeZ+.228,.47,.16);
  const bottle=makeGroup(THREE,group,-3.20,0,1.47);
  tube(bottle,p.oil,.218,.56,0,.53,0);
  tube(bottle,p.aluminum,.095,.17,0,.86,0);
  const cap=tube(bottle,p.amber,.143,.15,0,1.001,0);
  label(bottle,t(['Dầu','Oil']),0,.53,.226,.37,.16);
  click(register,cap,'press:fill',()=>dispatch({type:'fill'}));

  const panel=makeGroup(THREE,group,-.78,0,-1.20);
  box(panel,p.frame,1.69,1.96,.65,0,1.63,0);
  box(panel,p.light,1.57,1.81,.06,0,1.63,.35);
  label(panel,t(['Đồng hồ','Instruments']),0,2.36,.385,1.31,.18);
  const pressure=digits(panel,0,2.05,.385,1.31,.26,true,t(['Áp suất','Pressure']));
  const force=digits(panel,0,1.70,.385,1.31,.26,true,t(['Lực ép','Force']));
  const travel=digits(panel,0,1.35,.385,1.31,.24);
  const fitGauge=button(panel,p.amber,-.45,1.02,.46,.41);
  const read=button(panel,p.green,.45,1.02,.46,.41);
  label(panel,t(['Gắn','Fit']),-.45,.81,.39,.40,.14);
  label(panel,t(['Đọc','Read']),.45,.81,.39,.43,.14);
  click(register,fitGauge,'press:gauge',()=>dispatch({type:'gauge'}));
  click(register,read,'press:read',()=>dispatch({type:'read'}));
  const release=button(group,p.blue,2.92,.52,1.45,.58);
  label(group,'0 mm',2.92,.78,1.42,.54,.15);
  click(register,release,'press:release',()=>{
    if(getState().stroke)dispatch({type:'stroke',value:0});
  });

  const handleHome=3.02;
  const halfway=box(group,p.teal,.23,.040,.052,inputX+.56,handleHome-45*strokeScale,z+.055);
  const stop=box(group,p.red,.23,.040,.052,inputX+.56,handleHome-90*strokeScale,z+.055);
  click(register,halfway,'press:half');
  click(register,stop,'press:stop');
  let preview=null;
  slide(context,grip,{id:'press:handle',type:'stroke',field:'stroke',min:0,max:90,scale:-strokeScale,
    paint,setPreview:value=>{preview=value;}});
  function paint(state) {
    const simulated=preview===null?state:pressPractice.apply(state,{type:'stroke',value:preview}).state??state;
    const observed=observeHydraulicPress(simulated);
    const inputRadius=.48*(observed.smallAreaCm2/2)**.27;
    const outputRadius=.83*(observed.largeAreaCm2/30)**.20;
    inputFoot.scale.x=inputFoot.scale.z=inputRadius+.09;
    outputFoot.scale.x=outputFoot.scale.z=outputRadius+.09;
    inputGlass.scale.x=inputGlass.scale.z=inputRim.scale.x=inputRim.scale.y=inputRim.scale.z=inputRadius;
    outputGlass.scale.x=outputGlass.scale.z=outputRim.scale.x=outputRim.scale.y=outputRim.scale.z=outputRadius;
    pIn.scale.x=pIn.scale.z=inputRadius*.88;
    pOut.scale.x=pOut.scale.z=outputRadius*.87;
    liftPlate.scale.x=liftPlate.scale.z=outputRadius*.95;
    inputOil.scale.x=inputOil.scale.z=inputRadius*.86;
    outputOil.scale.x=outputOil.scale.z=outputRadius*.85;
    piston.visible=state.input;
    output.visible=state.output;
    piston.position.y=handleHome-.80-observed.inputStrokeMm*strokeScale;
    output.position.y=1.95+observed.outputStrokeMm*strokeScale;
    for(const [oil,top] of [[inputOil,piston.position.y-.075],[outputOil,output.position.y-.08]]) {
      oil.visible=state.filled;
      oil.scale.y=Math.max(.01,top-cylinderBase);
      oil.position.y=cylinderBase+oil.scale.y/2;
    }
    oilWindow.visible=state.filled;
    inputLatch.material=state.input?p.aluminum:p.amber;
    outputLatch.material=state.output?p.aluminum:p.amber;
    gate.material=valve.material=state.open?p.green:p.red;
    gate.rotation.y=state.open?0:Math.PI/2;
    fitGauge.material=state.gauge?p.aluminum:p.amber;
    const gaugeReady=state.gauge&&state.filled&&state.open;
    pressure(gaugeReady?fmt(simulated.stroke?observed.pressureKPa:0)+' kPa':'— kPa');
    force(gaugeReady?fmt(simulated.stroke?observed.outputForceN:0)+' N':'— N');
    travel(state.input?fmt(observed.inputStrokeMm)+' mm':'— mm');
    requestRender();
  }
  return {paint,view:{position:[.82,5.22,11.75],target:[0,1.85,.18]}};
}

export function mountCommunicating3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender}=context;
  const {p,box,tube,ring,label,button,digits,rod,transparent,fmt}=makeBench(context);
  const baseY=.71,unit=.048;
  const U=makeGroup(THREE,group,-.56,0,.21);
  box(group,p.frame,4.57,.14,1.62,-.56,.30,.21);
  const glassBottom=rod(U,p.glass,.195,[-1.68,baseY,0],[1.68,baseY,0]);
  glassBottom.castShadow=false;
  const liquidLeft=rod(U,transparent(shades.water,.55),.127,[-1.68,baseY,0],[0,baseY,0]);
  const liquidRight=rod(U,transparent(shades.brine,.58),.127,[1.68,baseY,0],[0,baseY,0]);
  const separator=box(U,p.copper,.063,.385,.39,0,baseY,0);
  const arms=[];
  for(const [index,x] of [-1.68,1.68].entries()){
    tube(U,p.glass,.244,2.87,x,2.08,0,true);
    ring(U,p.aluminum,.245,x,3.519,0);
    ring(U,p.aluminum,.246,x,.675,0);
    const material=index===0?transparent(shades.water,.55):transparent(shades.brine,.57);
    const fluid=tube(U,material,.209,1.0,x,1.23,0);
    const surface=tube(U,index===0?p.teal:p.blue,.208,.021,x,1.74,0);
    for(let tick=0;tick<9;tick++)box(U,p.aluminum,tick%2===0?.20:.12,.016,.034,x+.14,baseY+tick*.331,.231);
    label(U,index===0?t(['Trái','Left']):t(['Phải','Right']),x,.455,.33,.61,.17);
    arms.push({fluid,surface});
  }
  const install=button(U,p.amber,0,.469,.66,.67);
  label(U,t(['Bình chữ U','U-tube']),0,1.12,.407,1.16,.18);
  click(register,install,'vessels:fit',()=>dispatch({type:'fit'}));
  const valve=tube(U,p.aluminum,.15,.29,0,baseY+.2,.08);
  const lever=box(U,p.red,.52,.103,.165,0,baseY+.36,.08);
  click(register,valve,'vessels:valve:body',()=>dispatch({type:'valve'}));
  click(register,lever,'vessels:valve',()=>dispatch({type:'valve'}));
  for(const [side,x,mat,copy] of [
    ['left',-3.05,p.blue,['Rót trái','Pour left']],['right',1.41,p.brine,['Rót phải','Pour right']]
  ]){
    const bottle=makeGroup(THREE,group,x,0,1.50);
    tube(bottle,mat,.227,.60,0,.58,0);
    tube(bottle,p.aluminum,.095,.15,0,.938,0);
    const grip=tube(bottle,p.amber,.139,.15,0,1.08,0);
    label(bottle,t(copy),0,.58,.237,.65,.16);
    click(register,grip,'vessels:pour:'+side,()=>dispatch({type:side}));
  }
  const ruler=makeGroup(THREE,group,.26,0,.73);
  box(ruler,p.frame,.38,2.90,.23,0,2.08,0);
  box(ruler,p.light,.28,2.82,.040,0,2.08,.135);
  const mark=makeGroup(THREE,ruler);
  const thumb=box(mark,p.brass,.44,.16,.162,0,0,.18);
  label(mark,'0',0,0,.268,.21,.133,true);
  const zeroGuide=box(group,p.teal,.21,.033,.06,.60,baseY,.90);
  click(register,zeroGuide,'vessels:datum');
  const tickMarks=[];
  for(let tick=0;tick<=13;tick++) {
    const node=box(ruler,tick%2===0?p.frame:p.aluminum,tick%2===0?.185:.109,.018,.024,
      -.024,baseY+tick*.208,.168);
    tickMarks.push(node);
  }
  const rulerDock=button(group,p.amber,.28,2.78,1.05,.46);
  click(register,rulerDock,'vessels:ruler:fit',()=>dispatch({type:'ruler'}));
  label(group,t(['Thước','Ruler']),.28,3.03,1.03,.54,.17);
  const panel=makeGroup(THREE,group,2.59,0,-.33);
  box(panel,p.frame,1.78,2.16,.61,0,1.50,0);
  box(panel,p.light,1.65,1.99,.064,0,1.50,.335);
  label(panel,t(['Hai cột','Both columns']),0,2.36,.372,1.35,.18);
  const lineA=digits(panel,0,2.03,.372,1.30,.24,true,t(['Cột trái','Left column']));
  const lineB=digits(panel,0,1.71,.372,1.30,.24,true,t(['Cột phải','Right column']));
  const lineP=digits(panel,0,1.39,.372,1.30,.24);
  const reset=button(panel,p.red,-.43,.84,.43,.47);
  const read=button(panel,p.green,.43,.84,.43,.47);
  label(panel,t(['Xả','Drain']),-.43,1.064,.378,.41,.14);
  label(panel,t(['Đọc','Read']),.43,1.064,.378,.41,.14);
  click(register,reset,'vessels:reset',()=>dispatch({type:'reset'}));
  click(register,read,'vessels:read',()=>dispatch({type:'read'}));

  let preview=null;
  slide(context,thumb,{id:'vessels:ruler',type:'zero',field:'zeroCm',min:-10,max:10,scale:unit,
    paint,setPreview:value=>{preview=value;}});
  function paint(state) {
    const visuallySettled=state.settled?state:{...state,open:false};
    const [leftHeight,rightHeight]=predictedHeights(visuallySettled);
    const sumHeight=Math.max(.05,(state.leftHeight+state.rightHeight)/500);
    for(const [index,level] of [leftHeight,rightHeight].entries()){
      const column=arms[index];
      const height=2.65*level/sumHeight;
      column.fluid.visible=column.surface.visible=state.fitted&&level>0;
      column.fluid.scale.y=Math.max(.002,height);
      column.fluid.position.y=baseY+height/2;
      column.surface.position.y=baseY+height;
    }
    const membrane=clamp((state.leftHeight/500-leftHeight)/sumHeight*1.68,-1.23,1.23);
    separator.position.x=state.open?membrane:0;
    liquidLeft.visible=state.fitted&&state.leftFilled;
    liquidRight.visible=state.fitted&&state.rightFilled;
    rod(U,p.water,.127,[-1.68,baseY,0],[separator.position.x,baseY,0],liquidLeft);
    rod(U,p.brine,.127,[1.68,baseY,0],[separator.position.x,baseY,0],liquidRight);
    U.position.z=state.fitted?.21:.53;
    U.rotation.y=state.fitted?0:-.08;
    install.material=state.fitted?p.aluminum:p.amber;
    lever.material=state.open?p.green:p.red;
    lever.rotation.y=state.open?0:Math.PI/2;
    ruler.visible=state.ruler;
    rulerDock.material=state.ruler?p.aluminum:p.amber;
    zeroGuide.visible=state.ruler;
    const zero=preview??state.zeroCm;
    mark.position.y=baseY+zero*unit;
    for(const [index,tick] of tickMarks.entries()) {
      tick.position.y=baseY+index*.208+zero*unit;
      tick.visible=tick.position.y<=3.51;
    }
    const row=vesselsPractice.measure(state);
    lineA(row&&preview===null?'A · '+fmt(row.leftHeightM)+' m':'A · — m');
    lineB(row&&preview===null?'B · '+fmt(row.rightHeightM)+' m':'B · — m');
    lineP(row&&preview===null?fmt(row.gaugeLeftKPa)+' kPa':'— kPa');
    requestRender();
  }
  return {paint,view:{position:[.91,5.10,11.20],target:[0,1.65,.13]}};
}
