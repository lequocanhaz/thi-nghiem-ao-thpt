import {capillaryRiseGeometry} from './capillary-rise-practice.js?v=123';
import {cupLimits,outletPosition,poiseuillePractice,venturiPractice} from './pipe-flow-practice.js?v=196';

const colors = {
  frame:0x2d54ba, enamel:0xf5f2e3, metal:0xc1ccd5, scale:0x456176,
  water:0x0c98bd, glass:0x9edced, green:0x19a582, red:0xd74a35,
  blue:0x2579cd, amber:0xe49b28, white:0xfff8de, display:0x102c42
};
const portX = {inlet:-2.75,throat:0,outlet:2.75};
const pipeX = position => -3.86+7.72*position/100;
const waterY = 1.90;
const tickUnit = .026;
const rulerY = ticks => waterY+tickUnit*ticks;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

function build({THREE,group,t,tag}) {
  const mat = (color,overrides = {}) => new THREE.MeshStandardMaterial({color,roughness:.54,...overrides});
  const palette = Object.fromEntries(Object.entries(colors).map(([name,color]) => [name,mat(color)]));
  palette.glass = mat(colors.glass,{transparent:true,opacity:.29,depthWrite:false,roughness:.22,side:THREE.DoubleSide});
  palette.water = mat(colors.water,{roughness:.34,metalness:.12});
  palette.metal = mat(colors.metal,{metalness:.33,roughness:.43});
  const boxGeo = new THREE.BoxGeometry(1,1,1);
  const tubeGeo = new THREE.CylinderGeometry(1,1,1,24,1,true);
  const cylinderGeo = new THREE.CylinderGeometry(1,1,1,24);
  function mesh(parent,geometry,material,x,y,z) {
    const item = new THREE.Mesh(geometry,material);
    item.position.set(x,y,z);
    item.castShadow = !material.transparent;
    item.receiveShadow = !material.transparent;
    parent.add(item);
    return item;
  }
  function box(parent,material,w,h,d,x,y,z) {
    const item=mesh(parent,boxGeo,material,x,y,z);
    item.scale.set(w,h,d);
    return item;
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
    canvas.width=512;
    canvas.height=Math.max(64,Math.round(512*h/w));
    const ctx=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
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
      ctx.font='700 '+Math.round(canvas.height*.62)+'px "Be Vietnam Pro",system-ui,sans-serif';
      ctx.fillText(words,canvas.width/2,canvas.height*.51,canvas.width*.92);
      texture.needsUpdate=true;
    };
  }
  box(group,palette.frame,8.1,.19,4.15,0,.015,0);
  box(group,palette.enamel,7.95,.105,4.01,0,.157,0);
  for (const x of [-3.75,3.75]) {
    for (const z of [-1.79,1.79]) tube(group,palette.metal,.052,.027,x,.221,z);
  }
  const locale=t(['vi-VN','en-US']);
  const formats=new Map();
  function format(decimals) {
    if (!formats.has(decimals)) formats.set(decimals,new Intl.NumberFormat(locale,{maximumFractionDigits:decimals}));
    return formats.get(decimals);
  }
  return {palette,box,tube,axisTube,label,format,mesh,mat};
}

function momentary(register,object,id,action) {
  register(object,{id,up(_,{moved}) { if (!moved) action(); }});
}

export function mountVenturi3D(context) {
  const {THREE,group,t,getState,dispatch,apparatus,register,requestRender} = context;
  const {palette:p,box,tube,axisTube,label,format,mesh} = build(context);
  const vector = (x,y,z) => new THREE.Vector3(x,y,z);
  const pipe=new THREE.Group();
  group.add(pipe);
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
  }
  for (const x of [-2.02,0,2.02]) axisTube(pipe,p.metal,.335,.045,x,axisY,axisZ);
  const flowArrows = [-2.78,-1.15,.72,2.46].map((x,index)=>{
    const arrow=mesh(pipe,new THREE.ConeGeometry(.11,.34,16),p.amber,x,axisY+.04,axisZ-.36);
    arrow.rotation.z=-Math.PI/2; arrow.userData.index=index; return arrow;
  });
  label(pipe,-2.62,1.20,.48,.76,.20,'#173146','')(t(['ĐOẠN RỘNG','WIDE']));
  label(pipe,0,1.20,.48,.72,.20,'#173146','')(t(['CỔ HẸP','THROAT']));
  label(pipe,2.62,1.20,.48,.76,.20,'#173146','')(t(['ĐOẠN RỘNG','WIDE']));
  const tubeHandle=axisTube(pipe,p.amber,.37,.18,-3.61,axisY,axisZ);
  momentary(register,tubeHandle,'tube:fit',()=>dispatch({type:'fit'}));
  const shellParts=[],fluidParts=[];
  for (const [start,end] of [...ends,[-.79,.79]]) {
    shellParts.push(axisTube(pipe,p.glass,1,end-start,(start+end)/2,axisY,axisZ,true));
    fluidParts.push(axisTube(pipe,p.water,1,end-start,(start+end)/2,axisY,axisZ));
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
      if(!cached){cached={shell:new THREE.CylinderGeometry(top,bottom,1,28,1,true),water:new THREE.CylinderGeometry(top*.81,bottom*.81,1,24)};geometryCache.set(key,cached);}
      shell.geometry=cached.shell; water.geometry=cached.water;
    }
    lastRatio=ratio;
  }

  const bank = new THREE.Group();
  bank.position.set(0,0,-1.28);
  group.add(bank);
  box(group,p.frame,3.92,.98,.10,0,2.53,-.92);
  const graphCanvas=document.createElement('canvas');graphCanvas.width=960;graphCanvas.height=260;
  const graphTexture=new THREE.CanvasTexture(graphCanvas);graphTexture.colorSpace=THREE.SRGBColorSpace;
  mesh(group,new THREE.PlaneGeometry(3.70,.78),new THREE.MeshBasicMaterial({map:graphTexture,toneMapped:false}),0,2.53,-.855);
  let graphKey='';
  function drawGraph(s){
    const key=JSON.stringify([s.ratio,s.speed,s.powered,s.sampled,s.high,s.low]);if(key===graphKey)return;graphKey=key;
    const g=graphCanvas.getContext('2d'),W=graphCanvas.width,H=graphCanvas.height;g.fillStyle='#f7fbff';g.fillRect(0,0,W,H);
    g.fillStyle='#123768';g.font='700 30px "Be Vietnam Pro",system-ui,sans-serif';g.fillText(t(['Bernoulli · Δp theo tỉ số','Bernoulli · Δp vs area ratio']),28,37);
    const x0=76,x1=W-38,y0=60,y1=H-42;g.strokeStyle='#c7d9eb';g.lineWidth=2;
    for(let i=0;i<=4;i++){const x=x0+(x1-x0)*i/4,y=y1-(y1-y0)*i/4;g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();}
    g.strokeStyle='#173f70';g.lineWidth=4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y1);g.lineTo(x1,y1);g.stroke();
    const max=28,sign=s.high==='throat'?-1:1;g.strokeStyle='#e67e22';g.lineWidth=6;g.beginPath();
    for(let i=0;i<=80;i++){const ratio=1+i*3/80,val=sign*.5*(s.speed/100)**2*(ratio*ratio-1),x=x0+(x1-x0)*i/80,y=y1-(val/max)*(y1-y0);if(i)g.lineTo(x,y);else g.moveTo(x,y);}g.stroke();
    if(s.sampled){const ratio=s.ratio/10,val=sign*.5*(s.speed/100)**2*(ratio*ratio-1),x=x0+(x1-x0)*(ratio-1)/3,y=y1-(val/max)*(y1-y0);g.fillStyle='#0b9b83';g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill();}
    g.fillStyle='#123768';g.font='600 24px "Be Vietnam Pro",system-ui,sans-serif';g.fillText('S₁/S₂',W/2-32,H-10);g.save();g.translate(23,H/2+25);g.rotate(-Math.PI/2);g.fillText('Δp (kPa)',0,0);g.restore();graphTexture.needsUpdate=true;
  }
  box(bank,p.frame,3.90,1.68,.46,0,1.09,0);
  box(bank,p.enamel,3.74,1.53,.06,0,1.09,.265);
  label(bank,0,1.71,.312,2.9,.22,'#173146','')(t(['Áp kế vi sai','Differential manometer']));
  const readDigits=label(bank,0,1.34,.312,2.5,.38,undefined,undefined,t(['Áp kế','Manometer']));
  for (const x of [-1.61,1.61]) {
    tube(bank,p.glass,.091,1.04,x,.96,.37,true);
    for (let i=0; i<7; i++) box(bank,p.scale,i%3===0?.2:.12,.014,.029,x+.06,.47+i*.148,.307);
  }
  const columns = [-1.61,1.61].map((x,index) =>
    tube(bank,index===0?p.red:p.blue,.064,.43,x,.66,.375));
  const powerSwitch=box(bank,p.green,.57,.24,.18,.79,.59,.41);
  momentary(register,powerSwitch,'pump',()=>dispatch({type:'power'}));
  label(bank,.77,.79,.312,.86,.20,'#173146','')(t(['Bơm','Pump']));
  const zeroButton=box(bank,p.amber,.47,.24,.18,-.77,.59,.41);
  momentary(register,zeroButton,'zero',()=>dispatch({type:'zero'}));
  label(bank,-.76,.79,.312,.52,.20,'#173146','')('0');
  const primer=box(bank,p.blue,.49,.22,.15,0,.59,.40);
  momentary(register,primer,'prime',()=>dispatch({type:'prime'}));
  label(bank,0,.79,.312,.65,.20,'#173146','')(t(['Mồi','Prime']));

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
  }
  for (const [index,hose] of ['high','low'].entries()) {
    const direction=index===0?-1:1;
    const color=index===0?p.red:p.blue;
    const plug=new THREE.Group();
    group.add(plug);
    tube(plug,color,.17,.27,0,0,0);
    tube(plug,p.enamel,.094,.063,0,.155,0);
    label(plug,0,.006,.183,.25,.19)(index===0?'+':'−');
    const curve=mesh(group,new THREE.BufferGeometry(),color,0,0,0);
    curve.castShadow=false;
    const home=vector(direction*.89,.43,1.50);
    entries[hose]={plug,curve,home,key:''};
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
    pipe.position.set(0,s.installed?0:.11,s.installed?0:.48);
    sizePipe(s.ratio/10);
    for (const water of fluidParts) water.visible=s.primed;
    for (const arrow of flowArrows) arrow.visible=Boolean(s.primed&&s.powered);
    for (const tap of Object.values(taps)) tap.visible=s.installed;
    tubeHandle.material=s.installed?p.metal:p.amber;
    primer.material=s.primed?p.water:p.blue;
    powerSwitch.material=s.powered?p.green:p.frame;
    for (const [index,hose] of ['high','low'].entries()) {
      const {plug,curve,home}=entries[hose];
      const sign=index===0?-1:1;
      const tap=s[hose] ? taps[s[hose]].position : null;
      if (dragging?.hose===hose&&dragging.point) plug.position.copy(dragging.point);
      else if (tap) plug.position.copy(tap).add(vector(sign*.23,-.05,.55));
      else plug.position.copy(home);
      plug.scale.setScalar(selected()===hose?1.15:1);
      const tip=plug.position.clone();
      const code=tip.toArray().map(v=>v.toFixed(3)).join(',');
      if (code!==entries[hose].key) {
        entries[hose].key=code;
        const base=vector(sign*.7,.85,-.98);
        const lead=new THREE.CubicBezierCurve3(base,vector(base.x,.84,-.28),
          vector(tip.x,.40,tip.z+.18),tip);
        curve.geometry.dispose();
        curve.geometry=new THREE.TubeGeometry(lead,28,.039,8,false);
      }
    }
    const row=venturiPractice.measure(s);
    drawGraph(s);
    const signed = row?.pressureDropKPa;
    readDigits(signed===undefined ? '— kPa' : format(3).format(signed)+' kPa');
    const displacement = signed===undefined ? 0 : Math.sign(signed)*.32*Math.min(1,Math.log1p(Math.abs(signed))/3);
    columns.forEach((column,index) => {
      const length=.43+(index===0?displacement:-displacement);
      column.scale.y=length;
      column.position.y=.445+length/2;
    });
    requestRender();
  }
  return {paint,view:{position:[2.3,6.0,10.4],target:[0,.88,.0]}};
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
