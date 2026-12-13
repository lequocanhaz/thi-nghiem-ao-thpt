import {slitOpticsSetup,slitPattern,slitLightColor,slitHue} from './slit-optics-practice.js?v=103';
import {mirrorRayHeading,polarizationSignal} from './optical-instruments-practice.js?v=103';

const rad = Math.PI/180;
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const plateSelected = ['Bản khe','Slit plate'];
const faceY = 1.27;

// A tray slot is paired with an existing fitting button. The other controls
// (power, calibration, scan, read...) never become shortcuts on the tray.
const fitParts = {
  'slit-plate':['slit cartridge'], 'slit-screen':['screen carriage'],
  'optics-source':['polarized light source','collimated ray source'],
  'optics-piece':['polarization analyser','rotating plane mirror'],
  'optics-receiver':['light meter','mirror detector'],
  'reflection-fit-mirror':['plane mirror and dial'], 'reflection-fit-detector':['detector carriage'],
  'snell-fit-source':['ray source'], 'snell-fit-detector':['refraction receiver'],
  'snell-fit-collector':['semicircular power receiver'],
  'image-source':['luminous target slide','spectral source'],
  'image-optic':['spherical mirror','prism mount'], 'image-detector':['image measurement slide','prism receiver'],
  'source-fit':['point emitter'], 'source-fit-detector':['receiver carriage'],
  'grating-fit':['narrow-line grating'], 'grating-fit-receiver':['spectrograph head'],
  'diffraction-fit':['transmission grating'], 'diffraction-detector':['rotating detector'],
  'wave-fit-plate':['retarder'], 'wave-fit-meter':['polarimeter'], 'wave-fit-quarter':['quarter-wave insert'],
  'focal-source':['parallel beam source'], 'focal-first':['lens 1'], 'focal-second':['lens 2'],
  'focal-clamped':['contact clamp'], 'focal-screen':['measurement screen'],
  'imaging-source':['source'], 'imaging-first':['objective','pinhole wall'],
  'imaging-second':['eyepiece'], 'imaging-detector':['detector carriage'],
  'focus-source':['source'], 'focus-optic':['optical assembly'], 'focus-detector':['detector'],
  'focus-extra':['iris jaws','measurement accessory'],
  'rings-source':['monochromatic source'], 'rings-sample':['optical sample'],
  'rings-receiver':['detector electronics'],
  'photo-analyser':['analyser wheel'], 'photo-sample':['photoelastic film'],
  'em-fit-E':['em-orient-E'], 'em-fit-B':['em-orient-B'], 'energy-fit':['crossed vector pickup'],
  'fixed-lock':['sliding fixed clamp'], 'fixed-probe':['optical displacement probe'],
  'line-load':['termination cartridge'], 'line-fit-coupler':['directional coupler'],
  'line-fit-load-probe':['termination voltage probe'],
  'standing-fit-left':['source instrument'], 'standing-fit-right':['source instrument'],
  'standing-fit-probe':['optical probe carriage'],
  'packet-fit-a':['packet-gate-a','source instrument'], 'packet-fit-b':['packet-gate-b','source instrument'],
  'packet-fit-eye':['optical probe carriage'],
  'mach-fit-source':['supersonic source trolley'], 'mach-fit-receiver':['angular receiver protractor']
};

export function opticsWorkshop({THREE,group,t,dispatch,register},width,depth) {
  const metal = (color,options={}) => new THREE.MeshStandardMaterial({color,roughness:.43,...options});
  const dark = metal(0x19294b);
  const graphite = metal(0x394d63);
  const silver = metal(0xd1dee7,{metalness:.48,roughness:.32});
  const cyan = metal(0x00a69d);
  const gold = metal(0xffb536,{metalness:.22,roughness:.33});
  const enamel = metal(0x2452bb);
  const fitButtons = [];
  const ink = new THREE.MeshBasicMaterial({color:0x0f1d23,toneMapped:false});
  const ruler = new THREE.MeshBasicMaterial({color:0x9ebac1,toneMapped:false});
  const square = new THREE.BoxGeometry(1,1,1);
  const tube = new THREE.CylinderGeometry(1,1,1,24);
  const vec = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const item = new THREE.Mesh(geometry,material);
    item.position.set(x,y,z);
    item.castShadow = !material.transparent && material.isMeshStandardMaterial;
    item.receiveShadow = item.castShadow;
    parent.add(item);
    return item;
  }
  function box(parent,material,w,h,d,x=0,y=0,z=0) {
    const item = mesh(parent,square,material,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function cylinder(parent,material,r,h,x=0,y=0,z=0) {
    const item = mesh(parent,tube,material,x,y,z);
    item.scale.set(r,h,r);
    return item;
  }
  function unit(name,parent=group) {
    const item = new THREE.Group();
    item.name = name;
    parent.add(item);
    return item;
  }
  function graphic(parent,width,height,position,rotation,resolution=1024) {
    const canvas = document.createElement('canvas');
    canvas.width = resolution;
    canvas.height = Math.max(96,Math.round(resolution*height/width));
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
    const surface = mesh(parent,new THREE.PlaneGeometry(width,height),mat,...position);
    surface.rotation.set(...rotation);
    return {canvas,ctx,refresh:()=>{texture.needsUpdate=true;}};
  }
  function label(parent,w,h,x,y,z) {
    const {canvas,ctx,refresh} = graphic(parent,w,h,[x,y,z],[-Math.PI/2,0,0],w>1.6?1024:512);
    let previous;
    return (text,color='#e7f9fa') => {
      const key = text+'|'+color;
      if (key===previous) return;
      previous = key;
      ctx.fillStyle = '#12274a';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.floor(canvas.height*.59)}px "Be Vietnam Pro",system-ui,sans-serif`;
      ctx.fillText(text,canvas.width*.5,canvas.height*.51,canvas.width*.92);
      refresh();
    };
  }
  function button(id,copy,x,z,command) {
    const key = unit(id);
    key.position.set(x,0,z);
    box(key,dark,1.14,.16,.59,0,.27,0);
    const finish = metal(0x315fc6);
    const cap=unit(id+' cap',key);
    box(cap,finish,1.04,.115,.50,0,.385,0);
    label(cap,.98,.37,0,.444,0)(t(copy));
    const light=new THREE.MeshBasicMaterial({color:0x94b3e9,toneMapped:false});
    box(cap,light,.46,.026,.025,0,.390,.251);
    if(fitParts[id])fitButtons.push({id,copy,command});
    register(key,{id,up:(_,drag)=>{if (!drag.moved) dispatch(command());}});
    return active => {
      finish.color.setHex(active?0x007e6a:0x315fc6);
      light.color.setHex(active?0x75ffe0:0x94b3e9);
      cap.position.y=active?-.028:0;
    };
  }
  function anchor(id,x,y,z,parent=group) {
    const ref = box(parent,ruler,.001,.001,.001,x,y,z);
    ref.name=id;
    ref.visible=false;
    register(ref,{id});
    return ref;
  }
  function ray(radius=.025) {
    const material = new THREE.MeshBasicMaterial({color:0xffae69,transparent:true,depthWrite:false,toneMapped:false});
    const item = mesh(group,tube,material);
    const up = vec(0,1,0);
    const direction = vec();
    return (start,end,signal=0,color=0xffae69) => {
      item.visible = signal>0.0001;
      if (!item.visible) return;
      direction.copy(end).sub(start);
      item.scale.set(radius,direction.length(),radius);
      item.position.copy(start).addScaledVector(direction,.5);
      item.quaternion.setFromUnitVectors(up,direction.normalize());
      material.opacity = signal;
      material.color.set(color);
    };
  }
  function drag(object,id,plane,valueFrom,stateValue,command,preview) {
    register(object,{id,plane,
      move:point=>preview(valueFrom(point)),
      cancel:()=>preview(stateValue()),
      up:(point,{moved})=>{
        const value=moved?valueFrom(point):stateValue();
        if (value!==stateValue()) dispatch(typeof command==='function'?command(value):{type:command,value});
        else preview(value);
      }});
  }
  function opticalStand(parent,z=0) {
    box(parent,dark,.53,.14,.69,0,.34,z);
    cylinder(parent,silver,.078,.65,0,.68,z);
    cylinder(parent,enamel,.14,.17,0,.50,z);
    cylinder(parent,silver,.142,.031,0,.593,z);
    cylinder(parent,gold,.063,.144,0,.52,z+.18).rotateX(Math.PI/2);
  }
  function rail(from,to,z=0) {
    const run=to-from, mid=(from+to)/2;
    box(group,graphite,run,.115,.51,mid,.347,z);
    box(group,ink,run-.05,.015,.17,mid,.407,z);
    for (const side of [-1,1]) {
      box(group,silver,run,.067,.10,mid,.435,z+side*.166);
      box(group,enamel,.115,.152,.53,mid+side*run*.5,.367,z);
      cylinder(group,silver,.037,.02,mid+side*run*.5,.45,z);
    }
    box(group,dark,run,.047,.21,mid,.412,z+.325);
    const ticks=new THREE.InstancedMesh(square,ruler,49);
    for (let i=0;i<=48;i++) {
      const major=i%8===0;
      ticks.setMatrixAt(i,new THREE.Matrix4().makeScale(major?.021:.012,.008,major?.144:.072)
        .setPosition(from+i*run/48,.439,z+(major?.321:.285)));
    }
    group.add(ticks);
  }
  function housing(parent,finish,width=.78) {
    opticalStand(parent);
    box(parent,enamel,width,.53,.65,0,faceY,0);
    box(parent,finish,width*.78,.546,.67,0,faceY,0);
    for (const y of [-.075,0,.075]) box(parent,graphite,width*.52,.028,.018,0,faceY+y,.336);
    for (const side of [-1,1]) {
      cylinder(parent,silver,.176,.09,side*(width/2+.032),faceY,0).rotateZ(rad*90);
      cylinder(parent,ink,.121,.10,side*(width/2+.049),faceY,0).rotateZ(rad*90);
    }
    const led = mesh(parent,new THREE.SphereGeometry(.061,16,12),new THREE.MeshBasicMaterial({color:0xa6bdc4,toneMapped:false}),0,faceY+.258,.26);
    return color=>led.material.color.set(color);
  }
  function slot(name,x,z) {
    const base=unit(name);
    base.position.set(x,0,z);
    box(base,dark,.56,.08,.66,0,.285,0);
    box(base,silver,.46,.025,.55,0,.333,0);
    return base;
  }
  // Take a material-independent miniature of each instrument once, after
  // paint() has selected its shape. Never copy a readout, trace or handler.
  function makeTray() {
    const slots=[],claimed=new Set(),coatings=new Map();
    const tray=unit('optical parts tray');
    const pitch=Math.min(1.88,(width-.54)/fitButtons.length);
    const span=pitch*fitButtons.length+.21;
    // The Snell source rotates past the back edge of the protractor.
    const clearance=fitButtons.some(b=>b.id==='snell-fit-source')?.72:.35;
    tray.position.set(0,.29,-depth*.5-clearance);
    box(tray,enamel,span,.26,1.03,0,-.13,0);
    box(tray,enamel,span-.06,.11,.085,0,.045,-.47);
    for(const side of [-1,1])box(tray,silver,.065,.135,1.02,side*(span-.075)/2,.04,0);
    for(const [i,{id,copy,command}] of fitButtons.entries()) {
      let part;
      for(const name of fitParts[id]){
        group.traverse(o=>{if(!part&&o.isGroup&&o.name===name&&!claimed.has(o))part=o;});
        if(part)break;
      }
      if(!part)continue;
      claimed.add(part);
      const dock=unit('dock '+id,tray);
      dock.position.x=(i-(fitButtons.length-1)/2)*pitch;
      const preview=unit('tray '+id,dock);
      const model=unit('miniature',preview);
      const copyShape=(node,parent)=>{
        if(node!==part&&!node.visible)return;
        let item;
        if(node.isGroup)item=new THREE.Group();
        else if(node.isMesh&&!node.material.map&&!node.isInstancedMesh&&
            !(node.material.isMeshBasicMaterial&&node.material.transparent)) {
          const mat=node.material;
          if(!coatings.has(mat)){
            const tint=(mat.color??silver.color).clone().lerp(new THREE.Color(0xbadaff),.16);
            coatings.set(mat,metal(tint,{transparent:true,opacity:.76,metalness:.12}));
          }
          item=new THREE.Mesh(node.geometry,coatings.get(mat));
        } else return;
        item.position.copy(node.position);
        item.quaternion.copy(node.quaternion);
        item.scale.copy(node.scale);
        parent.add(item);
        for(const child of node.children)copyShape(child,item);
      };
      copyShape(part,model);
      model.rotation.y=-.33;
      const bounds=new THREE.Box3().setFromObject(model);
      if(bounds.isEmpty()){dock.removeFromParent();continue;}
      // A wide screen stored edge-on would be reduced to a thin sliver.
      if(bounds.max.z-bounds.min.z>(bounds.max.x-bounds.min.x)*1.2){
        model.rotation.y=1.42;
        bounds.setFromObject(model);
      }
      const center=bounds.getCenter(vec()),size=bounds.getSize(vec());
      const scale=Math.min(1.07,(pitch-.18)/size.x,.99/size.y,.71/size.z);
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,.05-bounds.min.y*scale,-.056-center.z*scale);
      // The padded seat and caption are part of the touch target. A pupil
      // can tap a thin lens or prism without having to hit its exact outline.
      box(preview,graphite,pitch-.066,.044,.81,0,.02,-.03);
      const rim=unit('tray label',preview);
      rim.position.set(0,.109,.414);
      rim.rotation.x=.58;
      box(rim,enamel,pitch-.065,.058,.29);
      label(rim,pitch-.126,.245,0,.031,0)(t(copy));
      register(preview,{id:'tray-'+id,preview:true,up:(_,{moved})=>{
        if(!moved&&!part.visible)dispatch(command());
      }});
      slots.push({preview,part});
    }
    return slots;
  }
  let slots;
  group.userData.syncOptics=()=>{
    if(!fitButtons.length)return;
    slots??=makeTray();
    for(const {preview,part} of slots)preview.visible=!part.visible;
  };
  const floor = box(group,enamel,width,.24,depth,0,.08,0);
  floor.name='optical bench';
  box(group,metal(0xdde4e8),width-.13,.09,depth-.13,0,.245,0);
  for(const side of [-1,1]){
    box(group,silver,.034,.025,depth-.14,side*(width/2-.087),.289,0);
    for(const end of [-1,1])cylinder(group,silver,.055,.014,side*(width/2-.20),.295,end*(depth/2-.20));
  }
  return {THREE,group,metal,dark,silver,cyan,gold,ink,ruler,vec,unit,mesh,box,cylinder,graphic,label,button,anchor,ray,drag,opticalStand,rail,housing,slot};
}

function slitBench(api,id) {
  const {getState} = api;
  const a = opticsWorkshop(api,8.4,4.38);
  const {THREE,group,dark,silver,cyan,ruler,vec,unit,mesh,box,cylinder} = a;
  const setup = slitOpticsSetup[id];
  const rangeUm = setup.extent*1000;
  const halfPanel = 1.33;
  const rulerZ = 1.42;
  const laserX = -3.44;
  const plateX = -2.14;
  const xOf = cm => plateX+cm*.018;
  const zOf = um => um/rangeUm*halfPanel;
  a.rail(-3.82,3.68);
  a.slot('plate socket',plateX,0);
  const source = a.unit('laser source');
  source.position.x = laserX;
  const led = a.housing(source,a.gold);
  const plate = a.unit('slit cartridge');
  plate.position.x = plateX;
  a.opticalStand(plate);
  const gapCount = id==='young'?2:1;
  const holes = gapCount===2?[-.085,.085]:[0];
  for (const side of [-1,1]) box(plate,silver,.12,.23,.84,0,faceY+side*.36,0);
  let edge=-.42;
  for (const z of [...holes,.434]) {
    const end=z-.014;
    box(plate,dark,.112,.49,end-edge,0,faceY,(end+edge)/2);
    edge=z+.014;
  }
  a.label(plate,.63,.30,0,faceY+.479,0)(gapCount===2?'Ⅱ':'Ⅰ');

  const screen = unit('screen carriage');
  a.opticalStand(screen);
  box(screen,cyan,.50,.11,1.4,0,.425,0);
  box(screen,dark,.114,1.06,2.89,0,faceY,0);
  const surface=a.graphic(screen,2*halfPanel,.88,[-.06,faceY,0],[0,-Math.PI/2,0]);
  box(screen,ruler,.04,.05,2.86,-.075,faceY+.51,0);
  for (let tick=-5;tick<=5;tick++) box(screen,ruler,.04,tick%5===0?.076:.046,.015,-.085,faceY+.458,tick/5*halfPanel);
  const carriageGrip=unit('screen-distance',screen);
  carriageGrip.position.set(0,.51,rulerZ);
  box(screen,dark,.45,.095,1.1,0,.425,rulerZ*.66);
  box(carriageGrip,cyan,.52,.20,.36,0,.035,0);
  a.label(carriageGrip,.44,.26,0,.137,0)('↔');
  a.drag(carriageGrip,'screen-distance',new THREE.Plane(vec(0,1,0),-.545),
    p=>clamp(Math.round((p.x-plateX)/.18)*10,50,300),()=>getState().distanceCm,'distance',value=>{
      const state=getState();
      paint(value===state.distanceCm?state:{...state,distanceCm:value,firstUm:null,secondUm:null});
    });

  const probe=unit('screen-probe',screen);
  const gripY=faceY+.70;
  cylinder(probe,silver,.028,.60,-.125,faceY+.326,0);
  mesh(probe,new THREE.TorusGeometry(.073,.014,12,26),ruler,-.123,faceY,0).rotateY(-Math.PI/2);
  const probeHit=unit('screen probe bearing',probe);
  probeHit.position.set(-.13,gripY,0);
  box(probeHit,cyan,.19,.22,.23);
  api.tag?.(carriageGrip,()=> (api.getState().distanceCm/100)+' m',{priority:3,anchor:[0,.23,0]});
  api.tag?.(probeHit,()=> (api.getState().probeUm/1000)+' mm',{priority:2,anchor:[0,.23,0]});
  a.drag(probeHit,'screen-probe',new THREE.Plane(vec(0,1,0),-gripY),
    p=>clamp(Math.round(p.z/halfPanel*rangeUm/10)*10,-rangeUm,rangeUm),()=>getState().probeUm,'probe',
    value=>paint({...getState(),probeUm:value}));
  a.anchor('slit-probe-right',-.13,gripY,zOf(rangeUm/2),screen);
  a.anchor('slit-probe-left',-.13,gripY,zOf(-rangeUm/2),screen);
  for (const cm of [50,200,300]) {
    const x=xOf(cm);
    box(group,silver,.027,.014,.24,x,.30,rulerZ);
    a.anchor('slit-distance-'+cm,x,.545,rulerZ);
  }
  const first=box(screen,silver,.025,.81,.018,-.076,faceY,0);
  const second=box(screen,silver,.025,.81,.018,-.076,faceY,0);
  const lamp=a.button('slit-lamp',['Nguồn sáng','Light'], -3.35,1.80,()=>({type:'lamp'}));
  const mountPlate=a.button('slit-plate',plateSelected,-1.92,1.80,
    ()=>({type:'plate',value:getState().apertureUm===null?setup.normal:null}));
  const mountScreen=a.button('slit-screen',['Lắp màn','Fit screen'],-.48,1.80,()=>({type:'screen'}));
  a.button('slit-mark',['Đánh dấu','Mark'],.96,1.80,()=>({type:'mark'}));
  a.button('slit-clear',['Xóa mốc','Clear'],2.4,1.80,()=>({type:'clear'}));
  const incident=a.ray(.024);
  const fan=holes.flatMap(z=>[-1,1].map(side=>({z,side,draw:a.ray(.012)})));
  let previous;
  function paint(state) {
    const mounted=state.distanceCm!==null;
    const assembled=state.apertureUm!==null;
    const color=new THREE.Color().setHSL(slitHue(state.wavelengthNm)/360,.94,.67,THREE.SRGBColorSpace);
    led(state.lamp?color:0x97b1b9);
    lamp(state.lamp);
    mountPlate(assembled);
    mountScreen(mounted);
    plate.visible=assembled;
    screen.visible=mounted;
    if (mounted) screen.position.x=xOf(state.distanceCm);
    probe.position.z=zOf(state.probeUm);
    for (const [marker,value] of [[first,state.firstUm],[second,state.secondUm]]) {
      marker.visible=value!==null;
      marker.position.z=zOf(value??0);
    }
    const end=mounted?screen.position.x-.066:3.58;
    incident(vec(laserX+.45,faceY,0),vec(assembled?plateX-.062:end,faceY,0),state.lamp?.88:0,color);
    for (const ray of fan) ray.draw(vec(plateX+.065,faceY,ray.z),vec(end,faceY,ray.side*halfPanel),state.lamp&&assembled?.44:0,color);
    const key=[state.lamp,state.apertureUm,state.distanceCm,state.wavelengthNm].join('/');
    if (key===previous) return;
    previous=key;
    const {canvas,ctx,refresh}=surface;
    ctx.fillStyle='#111d28';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const optics=state.lamp?slitPattern(id,state):null;
    if (optics) {
      ctx.fillStyle=slitLightColor(state.wavelengthNm);
      for (let pixel=0;pixel<canvas.width;pixel++) {
        ctx.globalAlpha=optics.along((2*(pixel+.5)/canvas.width-1)*rangeUm);
        ctx.fillRect(pixel,0,1,canvas.height);
      }
      ctx.globalAlpha=1;
    }
    refresh();
  }
  return {view:{target:[0,.70,0],position:[-4.8,5.1,8.1]},paint};
}

export const mountYoung3D = api => slitBench(api,'young');
export const mountDiffraction3D = api => slitBench(api,'diffraction');

function fitButtons(a) {
  return [
    a.button('optics-source',['Nguồn sáng','Source'],-3.40,1.84,()=>({type:'fit',part:'source'})),
    a.button('optics-piece',['Bộ phận quang','Optic'],-2.05,1.84,()=>({type:'fit',part:'piece'})),
    a.button('optics-receiver',['Đầu dò','Detector'],-.70,1.84,()=>({type:'fit',part:'receiver'})),
    a.button('optics-power',['Bật / tắt','Power'],.65,1.84,()=>({type:'power'}))
  ];
}

export function mountPolarization3D(api) {
  const {getState,t} = api;
  const a = opticsWorkshop(api,8.2,4.42);
  const {THREE,dark,silver,cyan,ink,ruler,vec,unit,mesh,box,cylinder} = a;
  const scopeX=2.65, originX=-2.74, radius=.71;
  const view={target:[0,.83,0],position:[-4.5,4.7,7.7]};
  a.rail(-3.62,3.66);
  for (const x of [originX,0,scopeX]) a.slot('optical rail socket',x,0);
  const source=unit('polarized light source');
  source.position.x=originX;
  const sourceLed=a.housing(source,a.gold);
  const sourceReadout=a.label(source,.73,.33,0,faceY+.28,-.015);
  const meter=unit('light meter');
  meter.position.x=scopeX;
  const signalLed=a.housing(meter,cyan,1.0);
  const readout=a.label(meter,1.03,.37,0,faceY+.285,0);

  const analyzer=unit('polarization analyser');
  a.opticalStand(analyzer);
  mesh(analyzer,new THREE.TorusGeometry(radius,.044,14,56),silver,0,faceY,0).rotateY(Math.PI/2);
  const pane=a.metal(0x72cce0,{transparent:true,opacity:.33,depthWrite:false});
  cylinder(analyzer,pane,radius-.008,.055,0,faceY,0).rotateZ(Math.PI/2);
  const wheel=unit('analyser dial',analyzer);
  wheel.position.y=faceY;
  // Rotate the polarization axis in the plane normal to the incident beam.
  for (const i of [-2,-1,0,1,2]) {
    const y=i*.166;
    box(wheel,i===0?ink:ruler,.062,.028,1.72*Math.sqrt(radius*radius-y*y),-.031,y,0);
  }
  const grip=unit('polarization-angle',wheel);
  grip.position.set(-.03,0,radius+.105);
  const gripMaterial=a.metal(0x208475);
  mesh(grip,new THREE.SphereGeometry(.133,20,14),gripMaterial);
  a.drag(grip,'polarization-angle',new THREE.Plane(vec(1,0,0),.03),p=>{
    const theta=Math.atan2(p.y-faceY,p.z)/rad;
    return clamp(Math.round(theta < -90?180:theta),0,180);
  },()=>getState().angleDeg,'turn',value=>paint({...getState(),angleDeg:value}));
  for (const angle of [0,45,90,135,180]) {
    const y=faceY+(radius+.105)*Math.sin(angle*rad), z=(radius+.105)*Math.cos(angle*rad);
    a.anchor('polarization-angle-'+angle,-.03,y,z,analyzer);
    const mark=radius+.174;
    const ringTick=box(analyzer,dark,.068,.032,.096,-.055,faceY+mark*Math.sin(angle*rad),mark*Math.cos(angle*rad));
    ringTick.rotation.x=-angle*rad;
  }
  const labelAngle=a.label(analyzer,.55,.28,.05,.375,1.02);
  const [fitSource,fitOptic,fitMeter,power]=fitButtons(a);
  a.button('optics-read',['Đọc quang kế','Read meter'],2.15,1.84,()=>({type:'read'}));
  const incoming=a.ray(.030);
  const outgoing=a.ray(.028);
  const wavelength=0xffa447;
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  api.tag?.(analyzer,()=>getState().angleDeg+'°',{priority:2,anchor:[0,2.20,0]});
  api.tag?.(meter,()=>{
    const s=getState();
    return s.lit?format.format(s.piece?polarizationSignal(s):s.incidentWm2)+' W/m²':t(['Quang kế','Light meter']);
  },{priority:3,anchor:[0,1.68,0]});
  function paint(state) {
    source.visible=state.source;
    analyzer.visible=state.piece;
    meter.visible=state.receiver;
    fitSource(state.source);
    fitOptic(state.piece);
    fitMeter(state.receiver);
    power(state.lit);
    wheel.rotation.x=-state.angleDeg*rad;
    labelAngle(state.angleDeg+'°');
    sourceLed(state.lit?wavelength:0x97b1b9);
    sourceReadout('I₀ '+format.format(state.incidentWm2));
    const signal=state.lit?(state.piece?polarizationSignal(state):state.incidentWm2):0;
    signalLed(signal>0.001?wavelength:0x97b1b9);
    readout(state.lit?format.format(signal)+' W/m²':'—');
    incoming(vec(originX+.49,faceY,0),vec(state.piece?-.044:state.receiver?scopeX-.57:3.4,faceY,0),
      state.lit?(.28+.69*state.incidentWm2/100):0,wavelength);
    outgoing(vec(.052,faceY,0),vec(state.receiver?scopeX-.57:3.4,faceY,0),state.piece&&signal>.001?(.07+.89*signal/100):0,wavelength);
  }
  return {view,paint};
}

export function mountMirrorRotation3D(api) {
  const {getState} = api;
  const a = opticsWorkshop(api,8.3,5.45);
  const {THREE,group,dark,silver,cyan,gold,vec,unit,mesh,box,cylinder} = a;
  const view={target:[0,.53,-.080],position:[-2.1,5.8,8.7]};
  const pivotZ=.37, beamY=1.055, detectorRadius=2.43, detectorBase=30, mirrorHandleRadius=1.31, mirrorHandleOffset=38;
  const point=(radius,angle,y=beamY)=>vec(radius*Math.cos(angle*rad),y,pivotZ-radius*Math.sin(angle*rad));
  const sourceAnchor=point(2.77,150);
  const source=unit('collimated ray source');
  source.position.set(sourceAnchor.x,beamY-faceY,sourceAnchor.z);
  source.rotation.y=-30*rad;
  const lightLed=a.housing(source,gold);
  a.slot('lamp foot',sourceAnchor.x,sourceAnchor.z);
  a.slot('mirror pivot',0,pivotZ);
  const mirror=unit('rotating plane mirror');
  mirror.position.z=pivotZ;
  cylinder(mirror,dark,.42,.125,0,.37,0);
  cylinder(mirror,silver,.17,.66,0,.65,0);
  box(mirror,dark,1.19,.63,.093,0,beamY,0);
  const reflecting=a.metal(0xc9eff8,{roughness:.12,metalness:.68});
  box(mirror,reflecting,1.12,.55,.026,0,beamY,-.053);
  const mirrorHandle=unit('mirror angle handle',mirror);
  const gripY=.47;
  const gripLocal=point(mirrorHandleRadius,mirrorHandleOffset,gripY);
  mirrorHandle.position.set(gripLocal.x,gripY,gripLocal.z-pivotZ);
  const linkage=box(mirror,silver,mirrorHandleRadius,.05,.072,gripLocal.x/2,gripY-.035,(gripLocal.z-pivotZ)/2);
  linkage.rotation.y=mirrorHandleOffset*rad;
  mesh(mirrorHandle,new THREE.SphereGeometry(.153,20,14),a.cyan);
  const angleLine=a.label(group,.63,.34,-.07,.296,.97);
  const plane=y=>new THREE.Plane(vec(0,1,0),-y);
  const heading=p=>Math.atan2(pivotZ-p.z,p.x)/rad;
  a.drag(mirrorHandle,'mirror-angle',plane(gripY),p=>clamp(Math.round(heading(p)-mirrorHandleOffset),0,30),()=>getState().angleDeg,'turn',
    value=>paint({...getState(),angleDeg:value}));
  for (const angle of [0,15,30]) {
    const tick=point(mirrorHandleRadius,angle+mirrorHandleOffset,gripY);
    a.anchor('mirror-angle-'+angle,tick.x,tick.y,tick.z);
    const mark=point(mirrorHandleRadius+.16,angle+mirrorHandleOffset,.299);
    box(group,silver,.054,.012,.057,mark.x,mark.y,mark.z);
  }

  const arcMaterial=a.metal(0x4c8196);
  const arcGeometry=new THREE.TorusGeometry(detectorRadius,.046,9,64,(95-detectorBase)*rad);
  const arc=mesh(group,arcGeometry,arcMaterial,0,.317,pivotZ);
  arc.rotation.set(-Math.PI/2,0,0);
  arc.rotateZ(detectorBase*rad);
  for (let angle=detectorBase;angle<=95;angle+=5) {
    const tick=point(detectorRadius+.115,angle,.324);
    const mark=box(group,silver,angle%15===0?.22:.10,.019,.018,tick.x,tick.y,tick.z);
    mark.rotation.y=angle*rad;
  }
  const detector=unit('mirror detector');
  const detectorY=.44;
  const detectorGrip=unit('mirror detector slide',detector);
  box(detector,dark,.30,.125,.40,0,.366,0);
  cylinder(detector,silver,.071,.55,0,.66,0);
  box(detector,dark,.33,.36,.43,0,beamY,0);
  box(detector,cyan,.32,.27,.34,0,beamY+.009,0);
  box(detectorGrip,cyan,.42,.15,.52,0,detectorY,0);
  const eye=new THREE.MeshBasicMaterial({color:0x8ca9b2,toneMapped:false});
  box(detector,eye,.03,.124,.151,-.173,beamY,0);
  const detectorScale=a.label(detector,.47,.30,0,beamY+.186,0);
  api.tag?.(mirror,()=>getState().angleDeg+'°',{priority:2,anchor:[0,1.56,0]});
  api.tag?.(detector,()=>getState().detectorDeg+'°',{priority:3,anchor:[0,1.49,0]});
  a.drag(detectorGrip,'mirror-detector',plane(detectorY),p=>clamp(Math.round(heading(p)-detectorBase),0,65),
    ()=>getState().detectorDeg,'detector',value=>paint({...getState(),detectorDeg:value}));
  for (const angle of [0,30,60,65]) {
    const p=point(detectorRadius,angle+detectorBase,detectorY);
    a.anchor('mirror-detector-'+angle,p.x,p.y,p.z);
  }
  const [fitSource,fitOptic,fitDetector,power]=fitButtons(a);
  const zero=a.button('mirror-zero',['Đặt mốc 0°','Set zero'],2.0,1.84,()=>({type:'zero'}));
  a.button('optics-read',['Đọc đầu dò','Read detector'],3.35,1.84,()=>({type:'read'}));
  const incoming=a.ray(.024), reflected=a.ray(.027), reference=a.ray(.015);
  const warm=0xffb35b, cool=0x77f3dd, grey=0x86a5b6;
  function paint(state) {
    source.visible=state.source;
    mirror.visible=state.piece;
    detector.visible=state.receiver;
    fitSource(state.source);
    fitOptic(state.piece);
    fitDetector(state.receiver);
    power(state.lit);
    zero(state.zeroed);
    lightLed(state.lit?warm:0x97b1b9);
    mirror.rotation.y=state.angleDeg*rad;
    angleLine(state.piece?state.angleDeg+'°':'—');
    const to=detectorBase+state.detectorDeg;
    const spot=point(detectorRadius,to,0);
    detector.position.copy(spot);
    detector.rotation.y=to*rad;
    detectorScale(state.detectorDeg+'°');
    const actual=mirrorRayHeading(state.angleDeg);
    const hit=state.receiver&&state.lit&&state.piece&&Math.abs(actual-to)<=1+1e-8;
    eye.color.setHex(hit?cool:0x8ca9b2);
    const start=point(2.35,150);
    const center=point(0,0);
    incoming(start,state.piece?center:point(1.34,-30),state.lit?.86:0,warm);
    reflected(center,point(hit?detectorRadius-.186:detectorRadius+.12,actual),state.lit&&state.piece?.91:0,cool);
    reference(point(0,0,.338),point(detectorRadius,detectorBase,.338),state.zeroed?.74:0,grey);
  }
  return {view,paint};
}
