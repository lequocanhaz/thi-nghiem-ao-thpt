import {capillaryRiseGeometry} from './capillary-rise-practice.js?v=123';
import {cupLimits,outletPosition,poiseuillePractice,venturiPractice} from './pipe-flow-practice.js?v=197';
import {flexibleLead} from './precision-bench.js?v=194';
import {mountClassroom} from './standing-room.js?v=138';
import {makeChartDisplay} from './laboratory-display.js?v=133';

// Venturi uses the same bright precision-workbench palette as the newer
// measurement benches.  Keep the contrast high on a phone and reserve the
// dark blue for edges and screen bezels, never for the whole room.
const colors = {
  frame:0x1e3eaf, enamel:0xedece4, metal:0xc1ccd5, scale:0x315b7b,
  water:0x2d9ac1, glass:0x8bb7cc, green:0x18b184, red:0xbf322c,
  blue:0x2d73cf, amber:0xf6c05b, white:0xfffdf2, display:0x0b2e46,
  chrome:0xf5fbff, rubber:0x20354e, copper:0xef7e32, mint:0x4dffe0
};
const portX = {inlet:-2.75,throat:0,outlet:2.75};
const pipeX = position => -3.86+7.72*position/100;
const waterY = 1.90;
const tickUnit = .026;
const rulerY = ticks => waterY+tickUnit*ticks;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

function build({THREE,group,t,tag}) {
  const mat = (color,overrides = {}) => new THREE.MeshStandardMaterial({
    color,roughness:.42,metalness:.08,...overrides
  });
  const finish=(brushed)=>{
    const n=256,data=new Uint8Array(n*n*4);let seed=371;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;};
    for(let j=0;j<n;j++){
      const line=brushed?(random()>>2):0;
      for(let i=0;i<n;i++){
        const k=(j*n+i)*4,tone=brushed?171+line+(random()>>4):200+(random()>>3);
        data[k]=data[k+1]=data[k+2]=tone;data[k+3]=255;
      }
    }
    const texture=new THREE.DataTexture(data,n,n);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(brushed?1:4,4);texture.generateMipmaps=true;texture.magFilter=THREE.LinearFilter;
    texture.minFilter=THREE.LinearMipmapLinearFilter;texture.needsUpdate=true;return texture;
  };
  const palette = Object.fromEntries(Object.entries(colors).map(([name,color]) => [name,mat(color)]));
  const satin=finish(false), brushed=finish(true);
  for(const name of ['frame','enamel','blue','white']){
    palette[name].roughnessMap=satin;palette[name].bumpMap=satin;palette[name].bumpScale=.009;
  }
  // Give the acrylic a restrained clear coat so highlights describe the tube
  // wall at the same scale as the Ohm meter bezels.  Keeping depth writes off
  // preserves correct overlap between the shell, water and pressure limbs.
  palette.glass = new THREE.MeshPhysicalMaterial({color:0xa5d7e8,transparent:true,opacity:.72,depthWrite:false,roughness:.20,metalness:0,clearcoat:.62,clearcoatRoughness:.14,ior:1.45,transmission:0,side:THREE.DoubleSide});
  palette.water = new THREE.MeshPhysicalMaterial({color:0x158fc0,roughness:.21,metalness:.08,transparent:true,opacity:.98,depthWrite:true,clearcoat:.34,clearcoatRoughness:.18,ior:1.333});
  palette.metal = mat(colors.metal,{metalness:.72,roughness:.27,roughnessMap:brushed,bumpMap:brushed,bumpScale:.009});
  palette.chrome = mat(colors.chrome,{metalness:.9,roughness:.16,roughnessMap:brushed,bumpMap:brushed,bumpScale:.006});
  palette.rubber = mat(colors.rubber,{metalness:.02,roughness:.58});
  palette.copper = mat(colors.copper,{metalness:.58,roughness:.28,roughnessMap:brushed,bumpMap:brushed,bumpScale:.008});
  palette.mint = mat(colors.mint,{metalness:.05,roughness:.2,emissive:colors.mint,emissiveIntensity:.08});
  const rounded = new Map();
  function boxGeometry(w,h,d,r=.045){
    const key=[w,h,d,r].join('/');if(rounded.has(key))return rounded.get(key);
    const geometry=new THREE.BoxGeometry(w,h,d,5,5,5),p=geometry.attributes.position,n=geometry.attributes.normal;
    const ext=new THREE.Vector3(w/2,h/2,d/2),min=ext.clone().multiplyScalar(-1).addScalar(r),max=ext.clone().addScalar(-r);
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i);
      for(const axis of ['x','y','z']){const sign=Math.sign(a[axis]);const v=Math.abs(a[axis])/ext[axis];a[axis]=sign*(v<.3?v*max[axis]/.3:max[axis]+(v-.3)/.7*r);}
      b.copy(a).clamp(min,max);c.copy(a).sub(b).normalize();b.addScaledVector(c,r);p.setXYZ(i,b.x,b.y,b.z);n.setXYZ(i,c.x,c.y,c.z);
    }
    geometry.computeVertexNormals();rounded.set(key,geometry);return geometry;
  }
  const tubeGeo = new THREE.CylinderGeometry(1,1,1,48,1,true);
  const cylinderGeo = new THREE.CylinderGeometry(1,1,1,48);
  function mesh(parent,geometry,material,x,y,z) {
    const item = new THREE.Mesh(geometry,material);
    item.position.set(x,y,z);
    item.castShadow = !material.transparent;
    item.receiveShadow = !material.transparent;
    parent.add(item);
    return item;
  }
  function box(parent,material,w,h,d,x,y,z,r=.045) {
    return mesh(parent,boxGeometry(w,h,d,Math.min(r,w*.46,h*.46,d*.46)),material,x,y,z);
  }
  function tube(parent,material,r,h,x,y,z,open = false) {
    const item=mesh(parent,open?tubeGeo:cylinderGeo,material,x,y,z);
    item.scale.set(r,h,r);
    return item;
  }
  function axisTube(parent,material,r,length,x,y,z,open = false) {
    const item=tube(parent,material,r,length,x,y,z,open);
    item.rotation.z=Math.PI/2;
    return item;
  }
  function label(parent,x,y,z,w,h,ink = '#eefcff',paper = '#163447',mobile=null) {
    const canvas = document.createElement('canvas');
    // 2× label backing keeps Vietnamese diacritics readable when the learner
    // enters the inspection view or selects Ultra 4K.
    canvas.width=Math.min(1536,Math.max(768,Math.round(1536*Math.max(1,w/h))));
    canvas.height=Math.max(128,Math.round(1024*h/w));
    const ctx=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=8;
    const screen = mesh(parent,new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:texture,transparent:!paper,toneMapped:false}),x,y,z);
    screen.castShadow=false;
    screen.receiveShadow=false;
    let last;
    if(mobile)tag?.(screen,()=>last&&mobile+' · '+last,{priority:2});
    return words => {
      if (last===words) return;
      last=words;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if (paper) {
        ctx.fillStyle=paper;
        ctx.fillRect(0,0,canvas.width,canvas.height);
      }
      ctx.fillStyle=ink;
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.font='700 '+Math.round(canvas.height*.72)+'px "Be Vietnam Pro",system-ui,sans-serif';
      ctx.fillText(words,canvas.width/2,canvas.height*.51,canvas.width*.92);
      texture.needsUpdate=true;
    };
  }
  // The former blue perimeter frame belonged to the legacy 3D viewer. The
  // precision bench now sits directly on the laboratory worktop, with a thin
  // white instrument deck and separate rubber feet so it reads as hardware.
  // Use the same layered grey workbench as the Ohm precision bench. The
  // former small white plate made Venturi look like an isolated prop instead
  // of a real apparatus sitting on the laboratory table.
  box(group,palette.frame,11.10,.21,7.80,0,-.055,0);
  box(group,palette.frame,11.12,.13,7.82,0,.115,0);
  const deck=box(group,palette.enamel,10.94,.071,7.65,0,.215,0);
  box(group,palette.chrome,10.72,.025,7.43,0,.264,0);
  // A shallow aluminium rail and registration marks make the deck read as a
  // real optical-fluid bench instead of a floating blue frame. The marks stay
  // deliberately sparse so they do not compete with the apparatus labels.
  box(group,palette.metal,7.98,.018,.055,0,.112,-1.78);
  box(group,palette.metal,7.98,.018,.055,0,.112,1.78);
  for (let i=-7;i<=7;i++) {
    box(group,palette.scale,.012,.012,.04,i*.48,.112,-1.66);
    box(group,palette.scale,.012,.012,.04,i*.48,.112,1.66);
  }
  for (const x of [-3.72,3.72]) for (const z of [-1.74,1.74]) {
    tube(group,palette.rubber,.13,.065,x,.115,z);
    tube(group,palette.chrome,.058,.028,x,.20,z);
  }
  const locale=t(['vi-VN','en-US']);
  const formats=new Map();
  function format(decimals) {
    if (!formats.has(decimals)) formats.set(decimals,new Intl.NumberFormat(locale,{maximumFractionDigits:decimals}));
    return formats.get(decimals);
  }
  return {palette,box,tube,axisTube,label,format,mesh,mat,deck};
}

function momentary(register,object,id,action) {
  register(object,{id,up(_,{moved}) { if (!moved) action(); }});
}

export function mountVenturi3D(context) {
  const {THREE,group,t,getState,dispatch,apparatus,register,tag,requestRender} = context;
  const {palette:p,box,tube,axisTube,label,format,mesh,mat,deck} = build(context);
  const vector = (x,y,z) => new THREE.Vector3(x,y,z);
  const detail = [];
  const bolt = (parent,x,y,z,material=p.chrome,r=.048) => {
    const head=mesh(parent,new THREE.CylinderGeometry(r,r,.034,16),material,x,y,z);
    head.rotation.x=Math.PI/2;
    const slot=mesh(parent,new THREE.BoxGeometry(r*1.15,.012,.018),p.rubber,x,y+.021,z);
    slot.rotation.z=.72;
    return head;
  };
  const ring = (parent,x,y,z,r,thickness,material=p.chrome) => {
    const torus=mesh(parent,new THREE.TorusGeometry(r,thickness,12,48),material,x,y,z);
    torus.rotation.y=Math.PI/2;
    return torus;
  };
  const panelLabel = (parent,x,y,z,w,h,vi,en,paper='#eef8ff',ink='#153d67') => {
    const face=label(parent,x,y,z,w,h,ink,paper);
    face(t([vi,en]));
    return face;
  };
  const pipe=new THREE.Group();
  group.add(pipe);
  pipe.scale.set(1.30,1.42,1.30);
  // Machined mounting chassis, matching the layered Ohm instrument boards.
  // The transparent tube now has a real white face, blue edge and four feet
  // beneath it so the apparatus reads as a manufactured teaching kit.
  const pipeChassis=new THREE.Group(); group.add(pipeChassis);
  pipeChassis.position.set(-1.55,.18,.42);
  box(pipeChassis,p.rubber,8.94,.16,2.18,0,.28,0);
  box(pipeChassis,p.frame,9.02,.18,2.22,0,.39,0);
  box(pipeChassis,p.enamel,8.78,.09,2.00,0,.50,0);
  box(pipeChassis,p.chrome,8.42,.026,.055,0,.56,-.86);
  box(pipeChassis,p.chrome,8.42,.026,.055,0,.56,.86);
  box(pipeChassis,p.metal,8.10,.018,.06,0,.55,-.82);
  for(const x of [-4.1,4.1])for(const z of [-.78,.78]){
    tube(pipeChassis,p.rubber,.12,.07,x,.20,z);
    tube(pipeChassis,p.chrome,.052,.03,x,.28,z);
  }
  panelLabel(pipeChassis,0,.57,.93,1.86,.20,'ỐNG VENTURI','VENTURI TUBE','#eef8ff','#153d67');
  // Real teaching rigs use split couplers and a removable saddle. These
  // collars make the tube visibly detachable from the fixed manifold.
  for (const side of [-1,1]) {
    const x=side*3.58;
    ring(pipeChassis,x,.69,.12,.39,.052,p.chrome);
    ring(pipeChassis,x+side*.12,.69,.12,.33,.035,p.amber);
    box(pipeChassis,p.metal,.16,.48,.72,x,.80,.12,.035);
    for (const z of [-.27,.27]) {
      bolt(pipeChassis,x,.83,.12+z,p.chrome,.047);
      box(pipeChassis,p.rubber,.23,.07,.17,x,.68,z*.0-.42,.025);
    }
  }
  // A rear rail and quick-release pins give the assembly a clear mounting
  // reference when students remove and refit the tube.
  box(pipeChassis,p.metal,8.25,.09,.12,0,.72,.83,.025);
  for (const x of [-3.58,3.58]) {
    tube(pipeChassis,p.chrome,.075,.20,x,.77,.83);
    tube(pipeChassis,p.amber,.038,.24,x,.88,.83);
  }
  // Keep the acrylic assembly in the foreground. The manometer and graph
  // board sit behind it, like the Rutherford precision bench, so the pressure
  // taps remain visible instead of disappearing into the rear panel.
  const pipeDepth=.42;
  const axisY=.69, axisZ=.12;
  const ends=[[-3.45,-1.54],[-1.54,-.79],[.79,1.54],[1.54,3.45]];
  for (const x of [-2.58,2.58]) {
    box(group,p.frame,.52,.19,.79,x,.28,axisZ);
    box(group,p.metal,.25,.23,.54,x,.47,axisZ);
    axisTube(group,p.metal,.36,.13,x,.69,axisZ);
  }
  for (const side of [-1,1]) {
    axisTube(pipe,p.frame,.38,.20,side*3.44,axisY,axisZ);
    axisTube(pipe,p.metal,.342,.07,side*3.58,axisY,axisZ);
  }
  for (const x of [-2.58,2.58]) {
    box(group,p.metal,.10,1.02,.10,x,.93,axisZ-.02);
    box(group,p.frame,.64,.09,.72,x,.42,axisZ);
    axisTube(group,p.amber,.40,.055,x,axisY,axisZ);
    // Split-clamp hardware and stainless fasteners are visible at both
    // unions, so a student can identify where the acrylic tube is held.
    ring(group,x,axisY,axisZ,.405,.035,p.chrome);
    ring(group,x,axisY,axisZ,.456,.018,p.amber);
    for (const z of [-.31,.31]) bolt(group,x,.52,axisZ+z,p.chrome,.043);
  }
  for (const x of [-2.02,0,2.02]) {
    axisTube(pipe,p.metal,.335,.045,x,axisY,axisZ);
    ring(pipe,x,axisY,axisZ,.31,.018,p.chrome);
  }
  // A visible inlet valve and a translucent water reservoir make the flow
  // source explicit while preserving the student's original controls.
  const valve=new THREE.Group();
  group.add(valve);
  valve.position.set(-5.37,.70,axisZ+1.02);
  axisTube(valve,p.copper,.19,.30,0,0,0);
  tube(valve,p.metal,.22,.15,0,.20,0);
  box(valve,p.amber,1.0,.09,.13,0,.30,0);
  bolt(valve,-.38,.30,.10,p.chrome,.04); bolt(valve,.38,.30,.10,p.chrome,.04);
  panelLabel(valve,0,-.30,.17,1.12,.19,'VAN ĐIỀU TIẾT','FLOW VALVE');
  tube(valve,p.rubber,.105,.26,0,-.28,0);
  axisTube(valve,p.chrome,.10,.34,.22,-.02,0);
  const reservoir=new THREE.Group();
  group.add(reservoir);
  reservoir.position.set(-4.60,.52,-1.12);
  box(reservoir,p.frame,1.52,.82,1.00,0,.45,0);
  box(reservoir,p.glass,1.24,.54,.74,0,.48,.52);
  box(reservoir,p.water,1.09,.31,.05,0,.42,.91);
  panelLabel(reservoir,0,.88,.93,1.18,.19,'BÌNH MỒI NƯỚC','PRIMING TANK');
  for (const x of [-.56,.56]) bolt(reservoir,x,.85,.50,p.chrome,.035);
  // Graduated marks, a cap and a hose barb turn the priming box into a
  // recognizable removable reservoir instead of a featureless block.
  tube(reservoir,p.chrome,.18,.08,0,.92,.52);
  tube(reservoir,p.rubber,.11,.13,0,1.00,.52);
  axisTube(reservoir,p.chrome,.095,.26,.68,.55,.52);
  for (let i=0;i<5;i++) box(reservoir,p.scale,.20,.018,.025,-.67,.30+i*.12,.905,.008);
  detail.push(reservoir);
  const flowArrows = [-2.78,-1.15,.72,2.46].map((x,index)=>{
    const arrow=mesh(pipe,new THREE.ConeGeometry(.11,.34,16),p.amber,x,axisY+.04,axisZ-.36);
    arrow.rotation.z=-Math.PI/2; arrow.userData.index=index; return arrow;
  });
  label(pipe,-2.62,1.23,.48,.90,.24,'#102f57','#f3fbff')(t(['ĐOẠN RỘNG','WIDE SECTION']));
  label(pipe,0,1.23,.48,.86,.24,'#102f57','#fff3c9')(t(['CỔ HẸP','THROAT']));
  label(pipe,2.62,1.23,.48,.90,.24,'#102f57','#f3fbff')(t(['ĐOẠN RỘNG','WIDE SECTION']));
  const tubeHandle=axisTube(pipe,p.amber,.37,.18,-3.61,axisY,axisZ);
  // Keep the visible collar detailed, but give touch users a generous
  // invisible target around it. The old narrow cylinder was easy to miss on
  // a 390 px canvas even when the projected centre was tapped exactly.
  const tubeHit=mesh(pipe,new THREE.BoxGeometry(.92,.72,.92),
    new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),-3.61,axisY,axisZ);
  tubeHit.castShadow=false;tubeHit.receiveShadow=false;
  momentary(register,tubeHit,'tube:fit',()=>dispatch({type:'fit'}));
  tag?.(tubeHit,()=>t(['Lắp ống Venturi','Fit Venturi tube']),{priority:3});
  const shellParts=[],fluidParts=[];
  for (const [start,end] of [...ends,[-.79,.79]]) {
    shellParts.push(axisTube(pipe,p.glass,1,end-start,(start+end)/2,axisY,axisZ,true));
    fluidParts.push(axisTube(pipe,p.water,1,end-start,(start+end)/2,axisY,axisZ));
  }
  // Acrylic wall thickness and pressure-tap collars, separate from the
  // transparent fluid, remain crisp in close-up inspection.
  for (const x of [-2.58,0,2.58]) {
    ring(pipe,x,axisY,axisZ,.31,.026,p.chrome);
    ring(pipe,x,axisY,axisZ,.345,.015,p.glass);
  }
  let lastRatio;
  const geometryCache=new Map();
  function sizePipe(ratio) {
    if (lastRatio===ratio) return;
    const wide=.29, narrow=wide/Math.sqrt(ratio);
    const radii=[[wide,wide],[wide,narrow],[narrow,wide],[wide,wide],[narrow,narrow]];
    for (const [index,[top,bottom]] of radii.entries()) {
      const shell = shellParts[index], water = fluidParts[index];
      const key=ratio.toFixed(6)+'|'+index;
      let cached=geometryCache.get(key);
      if(!cached){cached={shell:new THREE.CylinderGeometry(top,bottom,1,64,1,true),water:new THREE.CylinderGeometry(top*.81,bottom*.81,1,56)};geometryCache.set(key,cached);}
      shell.geometry=cached.shell; water.geometry=cached.water;
    }
    lastRatio=ratio;
  }

  const bank = new THREE.Group();
  bank.position.set(-1.55,.38,-.96);
  bank.scale.setScalar(1.28);
  group.add(bank);
  // Ohm's graph sits on its own low tablet at the right edge of the bench.
  // Keep the Venturi graph in the same physical position instead of floating
  // a large monitor above the manometer.
  // Use the same angled, machined graph housing as the Ohm bench. The live
  // Bernoulli canvas remains local to this apparatus, while the housing,
  // rails and perspective are shared with the precision display pipeline.
  const graphCanvas=document.createElement('canvas');graphCanvas.width=1536;graphCanvas.height=480;
  const graphTexture=new THREE.CanvasTexture(graphCanvas);graphTexture.colorSpace=THREE.SRGBColorSpace;
  graphTexture.anisotropy=8;
  const graphFace=mesh(group,new THREE.PlaneGeometry(3.52,.96),
    new THREE.MeshBasicMaterial({map:graphTexture,toneMapped:false,side:THREE.DoubleSide}),0,0,0);
  const graphDisplay=makeChartDisplay(THREE,group,graphFace,{x:4.78,y:.30,z:1.10,tilt:.65});
  let graphKey='';
  function drawGraph(s){
    const key=JSON.stringify([s.ratio,s.speed,s.powered,s.sampled,s.high,s.low]);if(key===graphKey)return;graphKey=key;
    const g=graphCanvas.getContext('2d'),W=graphCanvas.width,H=graphCanvas.height;g.fillStyle='#f7fbff';g.fillRect(0,0,W,H);
    g.fillStyle='#123768';g.font='700 64px "Be Vietnam Pro",system-ui,sans-serif';g.fillText(t(['BERNOULLI · Δp THEO TỈ SỐ','BERNOULLI · Δp VS AREA RATIO']),34,52);
    const x0=94,x1=W-48,y0=78,y1=H-56;g.strokeStyle='#c7d9eb';g.lineWidth=3;
    for(let i=0;i<=4;i++){const x=x0+(x1-x0)*i/4,y=y1-(y1-y0)*i/4;g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();}
    g.strokeStyle='#173f70';g.lineWidth=4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y1);g.lineTo(x1,y1);g.stroke();
    const max=28,sign=s.high==='throat'?-1:1;g.strokeStyle='#e67e22';g.lineWidth=6;g.beginPath();
    for(let i=0;i<=80;i++){const ratio=1+i*3/80,val=sign*.5*(s.speed/100)**2*(ratio*ratio-1),x=x0+(x1-x0)*i/80,y=y1-(val/max)*(y1-y0);if(i)g.lineTo(x,y);else g.moveTo(x,y);}g.stroke();
    if(s.sampled){const ratio=s.ratio/10,val=sign*.5*(s.speed/100)**2*(ratio*ratio-1),x=x0+(x1-x0)*(ratio-1)/3,y=y1-(val/max)*(y1-y0);g.fillStyle='#0b9b83';g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill();}
    g.fillStyle='#123768';g.font='600 44px "Be Vietnam Pro",system-ui,sans-serif';g.fillText('S₁/S₂',W/2-38,H-14);g.save();g.translate(29,H/2+32);g.rotate(-Math.PI/2);g.fillText('Δp (kPa)',0,0);g.restore();graphTexture.needsUpdate=true;
  }
  box(bank,p.frame,4.42,2.04,.54,0,1.18,0,.08);
  box(bank,p.enamel,4.02,1.73,.075,0,1.18,.265,.04);
  // Teaching Bernoulli rigs use a manifold with several pressure limbs.
  // Add the passive reference tubes and a top rail so this bank reads like
  // the real Armfield/TecQuipment hardware used beside the Venturi section.
  box(bank,p.metal,3.42,.10,.14,0,1.68,.36);
  for (const x of [-1.61,-.805,0,.805,1.61]) {
    box(bank,p.chrome,.13,.08,.13,x,1.61,.35);
    tube(bank,p.glass,.076,.96,x,1.06,.37,true);
    tube(bank,p.water,.045,.24,x,.67,.375);
  }
  // Leave a clear physical gap below the raised monitor so the instrument
  // name remains readable instead of being hidden by the monitor's lower
  // bezel in the wide Rutherford camera.
  label(bank,0,1.86,.312,3.62,.24,'#102f57','#eef8ff')(t(['ÁP KẾ VI SAI  •  Δp','DIFFERENTIAL MANOMETER  •  Δp']));
  const readDigits=label(bank,0,1.55,.312,3.14,.42,'#102f57','#dff8ee',t(['Áp kế','Manometer']));
  for (const x of [-1.61,1.61]) {
    tube(bank,p.glass,.115,1.38,x,1.12,.45,true);
    for (let i=0; i<11; i++) {
      box(bank,p.scale,i%5===0?.24:.14,.014,.029,x+.09,.40+i*.145,.46);
      if(i%5===0) label(bank,x+.34,.40+i*.145,.47,.28,.12,String((i-5)*2), '#f4fbff','#315b7b');
    }
  }
  const columns = [-1.61,1.61].map((x,index) => {
    const column=tube(bank,index===0?p.red:p.blue,.074,.52,x,.66,.46);
    column.material=column.material.clone(); column.material.depthTest=false; column.material.depthWrite=false;
    column.renderOrder=14;
    return column;
  });
  // A real differential manometer is a single U-tube.  Keep the clear glass
  // return and a small connected water column visible below both graduated
  // limbs, so the pressure reading is grounded in the actual instrument.
  const uCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.61,.46,.375),new THREE.Vector3(-1.61,.28,.375),
    new THREE.Vector3(-1.28,.16,.375),new THREE.Vector3(-.82,.13,.375),
    new THREE.Vector3(0,.13,.375),new THREE.Vector3(.82,.13,.375),
    new THREE.Vector3(1.28,.16,.375),new THREE.Vector3(1.61,.28,.375),
    new THREE.Vector3(1.61,.46,.375)
  ],false,'centripetal',.2);
  const uGlassMaterial=p.glass.clone(); uGlassMaterial.depthTest=false; uGlassMaterial.depthWrite=false;
  const uGlass=mesh(bank,new THREE.TubeGeometry(uCurve,72,.091,18,false),uGlassMaterial,0,0,0);
  uGlass.renderOrder=12;
  const uWater=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.61,.47,.375),new THREE.Vector3(-1.61,.31,.375),
    new THREE.Vector3(-1.28,.20,.375),new THREE.Vector3(-.82,.17,.375),
    new THREE.Vector3(0,.17,.375),new THREE.Vector3(.82,.17,.375),
    new THREE.Vector3(1.28,.20,.375),new THREE.Vector3(1.61,.31,.375),
    new THREE.Vector3(1.61,.47,.375)
  ],false,'centripetal',.2);
  const uFluidMaterial=p.water.clone(); uFluidMaterial.depthTest=false; uFluidMaterial.depthWrite=false;
  const uFluid=mesh(bank,new THREE.TubeGeometry(uWater,72,.058,14,false),uFluidMaterial,0,0,0);
  uFluid.renderOrder=15;
  const powerSwitch=box(bank,p.green,.57,.24,.18,.79,.59,.41);
  momentary(register,powerSwitch,'pump',()=>dispatch({type:'power'}));
  label(bank,.77,.79,.312,.98,.20,'#102f57','#eef8ff')(t(['BƠM','PUMP']));
  const zeroButton=box(bank,p.amber,.47,.24,.18,-.77,.59,.41);
  momentary(register,zeroButton,'zero',()=>dispatch({type:'zero'}));
  label(bank,-.76,.79,.312,.62,.20,'#102f57','#fff3c9')('0  /  ZERO');
  const primer=box(bank,p.blue,.49,.22,.15,0,.59,.40);
  momentary(register,primer,'prime',()=>dispatch({type:'prime'}));
  label(bank,0,.79,.312,.72,.20,'#102f57','#eef8ff')(t(['MỒI','PRIME']));
  tag?.(powerSwitch,()=>t(['Bơm tuần hoàn','Flow pump']),{priority:3});
  tag?.(zeroButton,()=>t(['Đặt mốc 0','Zero']),{priority:3});
  tag?.(primer,()=>t(['Mồi đầy ống','Prime tube']),{priority:3});

  const taps={};
  const entries={};
  let localHose = null;
  let dragging = null;
  function selected() { return apparatus?.getHoseSelection ? apparatus.getHoseSelection() : localHose; }
  function select(hose) {
    localHose=hose;
    apparatus?.selectHose?.(hose);
  }
  function attach(hose,port) {
    dispatch({type:'connect',hose,port});
    localHose=null;
  }
  for (const [index,[port,x]] of Object.entries(portX).entries()) {
    const stop=new THREE.Group();
    stop.position.set(x,.98,.49);
    pipe.add(stop);
    tube(stop,p.metal,.06,.29,0,-.142,-.17);
    tube(stop,p.amber,.18,.15,0,0,0);
    label(stop,0,-.07,.27,.31,.21)(['A','B','C'][index]);
    taps[port]=stop;
    momentary(register,stop,'tap:'+port,()=>{const lead=selected();if (lead) attach(lead,port);});
    tag?.(stop,()=>t([`Cửa ${['A','B','C'][index]}`,`Tap ${['A','B','C'][index]}`]),{priority:2});
  }
  for (const [index,hose] of ['high','low'].entries()) {
    const direction=index===0?-1:1;
    const color=index===0?p.red:p.blue;
    const plug=new THREE.Group();
    group.add(plug);
    tube(plug,color,.17,.27,0,0,0);
    tube(plug,p.chrome,.19,.055,0,.255,0);
    tube(plug,p.enamel,.094,.063,0,.155,0);
    label(plug,0,.006,.183,.25,.19)(index===0?'+':'−');
    // Use the same indexed flexible lead as Ohm/Rutherford. It keeps its
    // circular profile while the plug is dragged, instead of replacing a
    // TubeGeometry on every pointer move.
    const route=flexibleLead(THREE,group,color,.039);
    const home=vector(direction*.89,.43,1.50);
    entries[hose]={plug,route,home,key:''};
    tag?.(plug,()=>t([hose==='high'?'Dây áp kế +':'Dây áp kế −',hose==='high'?'Manometer hose +':'Manometer hose −']),{priority:3});
    register(plug,{
      id:'hose:'+hose,
      plane:point=>new THREE.Plane().setFromNormalAndCoplanarPoint(vector(0,1,0),point),
      down() { dragging={hose,point:null}; },
      move(point) { dragging.point=point.clone(); paint(getState()); },
      up(_,{targetId,moved}) {
        dragging=null;
        if (targetId?.startsWith('tap:')) attach(hose,targetId.slice(4));
        else if (!moved) select(hose);
        paint(getState());
      },
      cancel() { dragging=null; paint(getState()); }
    });
  }
  function paint(s) {
  pipe.position.set(-1.55,s.installed?.18:.29,-.35+pipeDepth+(s.installed?0:.48));
    sizePipe(s.ratio/10);
    for (const water of fluidParts) water.visible=s.primed;
    uFluid.visible=s.primed;
    for (const arrow of flowArrows) arrow.visible=Boolean(s.primed&&s.powered);
    for (const tap of Object.values(taps)) tap.visible=s.installed;
    tubeHandle.material=s.installed?p.metal:p.amber;
    tubeHit.visible=true;
    primer.material=s.primed?p.water:p.blue;
    powerSwitch.material=s.powered?p.green:p.frame;
    for (const [index,hose] of ['high','low'].entries()) {
      const {plug,route,home}=entries[hose];
      const sign=index===0?-1:1;
      let tap=null;
      if (s[hose]) {
        tap=taps[s[hose]].getWorldPosition(vector(0,0,0));
        group.worldToLocal(tap);
      }
      if (dragging?.hose===hose&&dragging.point) plug.position.copy(dragging.point);
      else if (tap) plug.position.copy(tap).add(vector(sign*.23,-.05,.42));
      else plug.position.copy(home);
      plug.scale.setScalar(selected()===hose?1.15:1);
      const tip=plug.position.clone();
      // Route each hose from its manometer socket, over the bench edge and
      // into the selected pressure tap. The indexed lead remains smooth while
      // dragging and does not allocate new geometry on each pointer event.
      const base=vector(sign*.78,.74,.72);
      route([base,vector(base.x,1.02,.92),vector(tip.x,.82,tip.z+.26),tip]);
    }
    const row=venturiPractice.measure(s);
    drawGraph(s);
    const signed = row?.pressureDropKPa;
    readDigits(signed===undefined ? '— kPa' : format(3).format(signed)+' kPa');
    const displacement = signed===undefined ? 0 : Math.sign(signed)*.32*Math.min(1,Math.log1p(Math.abs(signed))/3);
    columns.forEach((column,index) => {
      const length=.43+(index===0?displacement:-displacement);
      column.scale.y=length;
      column.position.y=.42+length/2;
    });
    requestRender();
  }
  let room;
  return {paint,support:deck,ownDisplay:true,
    contactBounds:new THREE.Box3(new THREE.Vector3(-5.48,.248,-3.82),new THREE.Vector3(5.48,.286,3.82)),
    // Match the Ohm bench framing so the front apron, room and rear cabinets
    // remain visible while the Venturi hardware stays easy to manipulate.
    view:{position:[0,6.65,9.35],target:[0,1.52,.08],padding:.82,fov:49,daylight:true},
    mountRoom(scene,scenery){
      room=mountClassroom(THREE,scene,scenery,false,t(['vi','en'])==='en',{
        theme:'electric',scale:.69,x:3.35,
        table:{width:30,depth:14,z:0,pad:false}
      });
    },
    beforeRender(camera){room?.beforeRender(camera);},
    destroy(){room?.dispose();}
  };
}

export function mountPoiseuille3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender} = context;
  const {palette:p,box,tube,axisTube,label,format} = build(context);
  const reservoir = new THREE.Group();
  reservoir.position.set(-2.77,0,-.45);
  group.add(reservoir);
  box(reservoir,p.frame,1.56,2.03,1.21,0,1.26,0);
  box(reservoir,p.enamel,1.43,1.87,.10,0,1.26,.61);
  label(reservoir,0,2.0,.671,1.17,.21,'#18374d','')(t(['Nguồn áp','Pressure']));
  const digits=label(reservoir,0,1.66,.671,1.18,.30,undefined,undefined,t(['Áp suất','Pressure']));
  const primedTank=box(reservoir,p.water,.93,.56,.049,0,1.1,.688);
  const button=box(reservoir,p.green,.37,.24,.19,.30,.67,.71);
  momentary(register,button,'pump',()=>dispatch({type:'power'}));
  label(reservoir,.30,.39,.668,.55,.17,'#173146','')(t(['Bơm','Pump']));
  const primer=box(reservoir,p.blue,.37,.24,.19,-.30,.67,.71);
  momentary(register,primer,'prime',()=>dispatch({type:'prime'}));
  label(reservoir,-.30,.39,.668,.55,.17,'#173146','')(t(['Mồi','Prime']));

  const rootX=-2.03, axisY=1.58, axisZ=-.41;
  const glass=axisTube(group,p.glass,.16,1,0,axisY,axisZ,true);
  const fluid=axisTube(group,p.water,.105,1,0,axisY,axisZ);
  const fitting=axisTube(group,p.metal,.22,.19,rootX,axisY,axisZ);
  const nozzle=new THREE.Group();
  group.add(nozzle);
  box(nozzle,p.metal,.22,.23,1.44,0,axisY,.19);
  tube(nozzle,p.frame,.13,.29,0,axisY-.11,.79);
  const sleeve=tube(nozzle,p.amber,.17,.15,0,axisY+.052,.79);
  momentary(register,sleeve,'tube:fit',()=>dispatch({type:'fit'}));
  const stream=tube(nozzle,p.water,.038,.63,0,1.0,.79);
  const railZ=.79;
  box(group,p.frame,7.1,.13,1.15,0,.237,railZ);
  box(group,p.metal,7.05,.06,1.06,0,.312,railZ);
  for (let i=15; i<=85; i+=5) {
    box(group,p.scale,.027,.018,i%10===0?.17:.10,pipeX(i),.353,1.18);
  }
  const outline = tube(nozzle,p.amber,.37,.014,0,.355,railZ);
  momentary(register,outline,'outlet',()=>{});
  const outletMarker=label(group,1.95,.48,1.63,1.28,.19,'#173146','');
  outletMarker(t(['Cốc đo','Measuring cup']));
  const cup=new THREE.Group();
  group.add(cup);
  tube(cup,p.glass,.30,.63,0,.65,0,true);
  tube(cup,p.enamel,.309,.055,0,.36,0);
  tube(cup,p.amber,.317,.035,0,.971,0,true);
  const collected=tube(cup,p.water,.264,.22,0,.49,0);
  for (let n=0; n<4; n++) box(cup,p.scale,.10,.017,.016,.12,.50+n*.105,.27);
  const cupDigits=label(group,1.94,1.04,-.99,1.63,.29,undefined,undefined,t(['Cốc hứng','Cup']));
  box(group,p.frame,1.75,.40,.15,1.94,1.04,-1.08);
  box(group,p.metal,.16,.60,.16,1.94,.54,-1.12);
  box(group,p.frame,.66,.065,.48,1.94,.245,-1.12);
  let moving=null;
  function position(worldX) {
    return clamp(Math.round((worldX+3.86)*100/7.72),cupLimits.min,cupLimits.max);
  }
  register(cup,{
    id:'cup',
    plane:point=>new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,1,0),point),
    down(point) {
      if (getState().cup) moving={offset:cup.position.x-point.x};
    },
    move(point) {
      if (!moving) return;
      moving.value=position(point.x+moving.offset);
      paint(getState());
    },
    up(point,{moved}) {
      const value = moving && position(point.x+moving.offset);
      moving=null;
      if (!getState().cup) dispatch({type:'cup'});
      else if (moved && value!==null) dispatch({type:'position',value});
      paint(getState());
    },
    cancel() { moving=null; paint(getState()); }
  });
  function paint(s) {
    const end=pipeX(outletPosition(s));
    const radius=.077+s.radius*.00105;
    const length=end-rootX;
    glass.position.x=fluid.position.x=(rootX+end)/2;
    glass.scale.set(radius,length,radius);
    fluid.scale.set(radius*.79,length,radius*.79);
    const detachedOffset = s.installed ? 0 : .22;
    glass.position.z=axisZ+detachedOffset;
    nozzle.position.z=detachedOffset;
    fitting.visible=s.installed;
    fluid.visible=s.installed&&s.primed;
    nozzle.position.x=end;
    outline.visible=s.installed;
    sleeve.material=s.installed?p.metal:p.amber;
    primedTank.visible=s.primed;
    primer.material=s.primed?p.water:p.blue;
    button.material=s.powered?p.green:p.frame;
    digits(format(0).format(s.pressure)+' Pa');
    cup.position.set(s.cup?pipeX(moving?.value??s.position):3.12,0,s.cup?railZ:1.31);
    cup.rotation.z=s.cup?0:-.17;
    const row=poiseuillePractice.measure(s);
    cupDigits(row?format(4).format(row.collectedUl)+' µL':'— µL');
    const height = row ? .39*row.collectedUl/(.3+row.collectedUl) : s.collecting ? .09 : 0;
    collected.visible=height>0;
    collected.scale.y=Math.max(.002,height);
    collected.position.y=.397+height/2;
    stream.visible=s.powered;
    requestRender();
  }
  return {paint,view:{position:[2.15,6.04,10.45],target:[0,1.03,.04]}};
}

export function mountCapillary3D(context) {
  const {THREE,group,t,getState,dispatch,register,requestRender} = context;
  const {palette:p,box,tube,label,format,mesh,mat} = build(context);
  const basin=new THREE.Group();
  basin.position.set(-.85,0,0);
  group.add(basin);
  box(basin,p.frame,4.36,.20,2.07,0,.30,0);
  box(basin,p.glass,4.23,1.62,.086,0,1.11,-1.01);
  box(basin,p.glass,.084,1.62,2.03,-2.08,1.11,0);
  box(basin,p.glass,.084,1.62,2.03,2.08,1.11,0);
  box(basin,p.glass,4.23,1.62,.086,0,1.11,1.01);
  const bulkWater=box(basin,mat(0x379fbd,{transparent:true,opacity:.25,depthWrite:false}),
    4.11,waterY-.39,1.94,0,(waterY+.39)/2,0);
  const surface=box(basin,p.water,4.16,.022,.057,0,waterY,1.025);
  momentary(register,surface,'surface',()=>{});
  const bottle=tube(group,p.blue,.25,.63,2.87,.56,1.28);
  const bottleCap=tube(group,p.amber,.16,.17,2.87,.95,1.28);
  momentary(register,bottle,'fill:body',()=>dispatch({type:'fill'}));
  momentary(register,bottleCap,'fill',()=>dispatch({type:'fill'}));
  label(group,2.87,.58,1.54,.40,.18)(t(['Rót','Pour']));

  const standX=-2.70, tubeX=-1.24, tubeZ=.18;
  box(group,p.frame,.87,.13,1.5,standX,.29,-.60);
  tube(group,p.metal,.074,3.3,standX,1.93,-.61);
  box(group,p.frame,1.51,.116,.17,-1.97,2.93,-.61);
  box(group,p.frame,.22,.11,.87,tubeX,2.93,-.23);
  const assembly=new THREE.Group();
  assembly.position.set(tubeX,0,tubeZ);
  group.add(assembly);
  const glass=tube(assembly,p.glass,.16,2.89,0,1.95,0,true);
  const collar=tube(assembly,p.metal,.19,.11,0,2.91,0);
  const liquid=tube(assembly,p.water,.105,1.0,0,1.2,0);
  // The bowl profile makes the concave and convex surfaces visible in perspective.
  const profile = Array.from({length:14},(_,i)=>{
    const r=i/13;
    return new THREE.Vector2(r,.18*r*r);
  });
  const meniscus=mesh(assembly,new THREE.LatheGeometry(profile,28),
    mat(0x68d9f2,{side:THREE.DoubleSide,roughness:.35}),0,waterY,0);
  momentary(register,collar,'tube',()=>dispatch({type:getState().tube?'dip':'fit'}));
  momentary(register,meniscus,'meniscus',()=>{});

  const ruler=new THREE.Group();
  ruler.position.set(1.12,0,.19);
  group.add(ruler);
  box(ruler,p.frame,.43,2.89,.32,0,waterY,0);
  box(ruler,p.enamel,.32,2.81,.035,0,waterY,.18);
  const rulerCatch=box(ruler,p.amber,.43,.19,.075,0,.56,.218);
  momentary(register,rulerCatch,'ruler:fit',()=>dispatch({type:'ruler'}));
  const grad=new Map();
  for(let tick=-50; tick<=50; tick+=5) {
    const long=tick%10===0;
    grad.set(tick,box(ruler,tick===0?p.amber:p.scale,
      long?.22:.109,long?.021:.016,.033,long?0:-.053,rulerY(tick),.209));
  }
  const zero=new THREE.Group();
  const cursor=new THREE.Group();
  group.add(zero,cursor);
  const zeroGrip=box(zero,p.amber,.52,.124,.28,0,0,0);
  label(zero,0,0,.145,.20,.108,'#152738','')('0');
  const cursorGrip=box(cursor,p.green,.47,.17,.29,0,0,0);
  label(cursor,0,0,.154,.19,.125)('↕');
  box(zero,p.amber,1.25,.023,.039,-.85,0,-.055);
  box(cursor,p.green,2.95,.023,.042,-1.63,0,-.055);
  const band=label(group,2.72,1.86,.35,1.37,.35,undefined,undefined,t(['Mặt khum','Meniscus']));
  box(group,p.frame,1.56,.60,.20,2.72,1.96,.24);
  box(group,p.metal,.15,1.44,.15,2.72,.96,.24);
  box(group,p.frame,.64,.08,.43,2.72,.25,.24);
  label(group,2.72,2.12,.35,1.26,.17)(t(['Mặt khum','Meniscus']));
  let dragging=null;

  for(const [key,handle,limit] of [['zero',zeroGrip,10],['cursor',cursorGrip,50]]) {
    register(handle,{
      id:'ruler:'+key,
      plane:point=>new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,0,1),point),
      down(point) { dragging={key,start:point.y,ticks:getState()[key],value:getState()[key]}; },
      move(point) {
        dragging.value=clamp(Math.round(dragging.ticks+(point.y-dragging.start)/tickUnit),-limit,limit);
        paint(getState());
      },
      up(_,{moved}) {
        const value=dragging?.value;
        dragging=null;
        if(moved && value!==undefined) dispatch({type:key,value});
        paint(getState());
      },
      cancel() { dragging=null; paint(getState()); }
    });
  }
  function paint(s) {
    const points=capillaryRiseGeometry(s);
    const zeroTick=dragging?.key==='zero'?dragging.value:s.zero;
    const cursorTick=dragging?.key==='cursor'?dragging.value:s.cursor;
    const target = s.phase==='settling' ? points.heightTicks*.35 : points.heightTicks;
    const visibleLevel=rulerY(clamp(target,-58,55));
    const immersed=s.phase!=='dry';
    const r=.112+s.radius/1730;
    assembly.position.set(s.tube?tubeX:tubeX-.55,immersed?0:.80,s.tube?tubeZ:tubeZ+.55);
    assembly.rotation.z=s.tube?0:-.13;
    collar.material=s.tube?p.metal:p.amber;
    glass.scale.x=glass.scale.z=r;
    collar.scale.x=collar.scale.z=r+.024;
    liquid.visible=meniscus.visible=immersed;
    liquid.scale.set(r*.78,Math.max(.04,visibleLevel-.49),r*.78);
    liquid.position.y=.49+liquid.scale.y/2;
    meniscus.scale.set(r*.80,r*points.cosine,r*.80);
    meniscus.position.y=visibleLevel;
    bulkWater.visible=surface.visible=s.filled;
    ruler.position.z=s.ruler?.19:.62;
    ruler.rotation.z=s.ruler?0:-.13;
    rulerCatch.material=s.ruler?p.metal:p.amber;
    zero.visible=cursor.visible=s.ruler;
    for(const [tick,mark] of grad) {
      mark.position.y=rulerY(tick+zeroTick);
      mark.visible=Math.abs(tick+zeroTick)<=53;
    }
    zero.position.set(.87,rulerY(zeroTick),.57);
    cursor.position.set(1.83,rulerY(cursorTick),.57);
    band(s.ruler?format(0).format((cursorTick-zeroTick)*points.stepMm)+' mm':'— mm');
    requestRender();
  }
  return {paint,view:{position:[.76,4.50,10.9],target:[0,1.83,0]}};
}
