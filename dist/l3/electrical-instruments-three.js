import {cableShape} from './flexible-cable.js?v=122';
import {evaluate} from '../models.js?v=74';

const colors = {
  frame:0x2344bc, deck:0x243962, shell:0xedece4, silver:0xc1ccd5,
  ink:0x162749, teal:0x29bcae, orange:0xf6b54c, copper:0xd48658,
  red:0xef5156, blue:0x489de5, black:0x202333, terminal:0x8bdad9, purple:0xa085d9
};
const view = {position:[2,7.2,10],target:[0,.58,0]};
const round = (value,places=8) => Number(value.toPrecision(places));
const clamp = (value,min,max)=>Math.min(max,Math.max(min,value));
const localized = (t,max=3) => new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:max});

export function workshop({THREE,group,t,register,tag,requestRender}) {
  const shared = new THREE.BoxGeometry(1,1,1), vector=(x,y,z)=>new THREE.Vector3(x,y,z);
  const material=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.54,...options});
  const finishes={
    frame:{roughness:.39},deck:{roughness:.68},shell:{roughness:.48},
    silver:{metalness:.93,roughness:.29},copper:{metalness:.89,roughness:.34},
    orange:{roughness:.41},teal:{roughness:.42},black:{roughness:.69},
    terminal:{roughness:.37}
  };
  const paints=Object.fromEntries(Object.entries(colors).map(([key,color])=>[key,material(color,finishes[key])]));
  const cobalt=material(0x203eac,{roughness:.4});
  const bezel=material(0x132245,{roughness:.54});
  const place=(geometry,paint,parent,x,y,z)=>{
    const object=new THREE.Mesh(geometry,paint);
    object.position.set(x,y,z);
    object.castShadow=object.receiveShadow=!paint.transparent;
    parent.add(object);
    return object;
  };
  const box=(parent,paint,sizes,x,y,z)=>{
    const object=place(shared,paint,parent,x,y,z);
    object.scale.set(...sizes);
    return object;
  };
  // Share round parts within this apparatus, never between independent renderers.
  const cylinders=new Map();
  const cylinder=(parent,paint,r,h,x,y,z,bottom=r,open=false)=>{
    const key=[r,bottom,h,open].join('/');
    if(!cylinders.has(key))cylinders.set(key,new THREE.CylinderGeometry(r,bottom,h,r>.45?64:32,1,open));
    return place(cylinders.get(key),paint,parent,x,y,z);
  };
  function hardware(parent,geometry,paint,transforms) {
    const parts=new THREE.InstancedMesh(geometry,paint,transforms.length);
    const transform=new THREE.Matrix4();
    transforms.forEach(([x,y,z,angle=0],i)=>{
      parts.setMatrixAt(i,transform.makeRotationY(angle).setPosition(x,y,z));
    });
    parts.receiveShadow=true;
    parent.add(parts);
    geometry.addEventListener('dispose',()=>parts.dispose());
  }
  const lathe=profile=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),36);
  const groupAt=(x,y,z)=>{
    const part=new THREE.Group();
    part.position.set(x,y,z);
    group.add(part);
    return part;
  };
  function label(parent,x,y,z,width,depth,{background='',ink='#effbff',tilt=-Math.PI/2,size=.65,mobile,priority=0}={}) {
    const canvas=document.createElement('canvas');
    // Respect the physical aspect of the inscription. Forcing a minimum
    // pixel height alone would flatten the Vietnamese accents on thin strips.
    const ratio=width/depth;
    canvas.width=Math.max(1,Math.round(Math.min(1152,1024*ratio,
      Math.max(width<.95?384:width<1.8?640:832,88*ratio))));
    canvas.height=Math.max(1,Math.round(canvas.width/ratio));
    const context=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const paint=new THREE.MeshBasicMaterial({map:texture,transparent:!background,depthWrite:Boolean(background),toneMapped:false});
    const mesh=place(new THREE.PlaneGeometry(width,depth),paint,parent,x,y,z);
    mesh.rotation.x=tilt;
    mesh.castShadow=mesh.receiveShadow=false;
    let old;
    if(mobile)tag?.(mesh,()=>old&&(mobile===true?old:mobile+' · '+old),{priority});
    const {width:w,height:h}=canvas;
    const glass=background && context.createLinearGradient(0,0,w*.45,h);
    if (glass) {
      glass.addColorStop(0,'#304454');
      glass.addColorStop(.53,background);
      glass.addColorStop(1,'#081a2b');
    }
    const brightInk=new THREE.Color(ink).getHSL({}).l>.55;
    const outline=brightInk?'#0f2557':'#fffef5c9';
    const update=value=>{
      if(old===value)return;
      old=value;
      context.clearRect(0,0,w,h);
      if(glass){
        context.fillStyle=glass;
        context.fillRect(0,0,w,h);
        context.fillStyle='#ffffff14';
        context.beginPath();
        context.moveTo(0,0);context.lineTo(.23*w,0);context.lineTo(.12*w,h);context.lineTo(0,h);
        context.fill();
        context.strokeStyle='#071525';
        context.lineWidth=Math.max(1,h*.035);
        context.strokeRect(0,0,w,h);
      }
      // Keep white engravings legible on both the ivory worktop and a blue tray.
      if(!glass && brightInk && value){
        context.fillStyle='#193573';
        if(context.roundRect){
          context.beginPath();
          context.roundRect(0,0,w,h,Math.min(w,h)*.16);
          context.fill();
        }else context.fillRect(0,0,w,h);
      }
      context.fillStyle=ink;
      const text=String(value).normalize('NFC');
      const font=px=>'700 '+Math.round(px)+'px "Be Vietnam Pro",system-ui,sans-serif';
      const nominal=h*size;
      context.font=font(nominal);
      const metrics=context.measureText(text);
      context.font=font(nominal*Math.min(1,w*.95/metrics.width,
        h*.90/(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent)));
      const {actualBoundingBoxAscent:top,actualBoundingBoxDescent:bottom}=context.measureText(text);
      context.textAlign='center';
      context.textBaseline='alphabetic';
      const baseline=(h+top-bottom)/2;
      if (!glass) {
        context.lineJoin='round';
        context.strokeStyle=outline;
        context.lineWidth=Math.max(1,(top+bottom)*(brightInk?.16:.065));
        context.strokeText(text,w/2,baseline);
      }
      context.fillText(text,w/2,baseline);
      texture.needsUpdate=true;
    };
    update.plate=mesh;
    return update;
  }
  function rack(){
    box(group,cobalt,[8.9,.23,5.25],0,-.02,0);
    // A separate ivory face leaves the dark grid lines and docking trays intact.
    box(group,paints.shell,[8.75,.06,5.12],0,.12,0);
    const corners=[-4.24,4.24].flatMap(x=>[-2.38,2.38].map(z=>[x,z]));
    hardware(group,new THREE.CylinderGeometry(.057,.069,.023,24),paints.silver,
      corners.map(([x,z])=>[x,.162,z]));
    hardware(group,new THREE.BoxGeometry(.09,.005,.016),bezel,
      corners.map(([x,z])=>[x,.174,z,x*.6]));
    hardware(group,new THREE.CylinderGeometry(.17,.151,.068,24),paints.black,
      corners.map(([x,z])=>[x,-.149,z]));
    hardware(group,new THREE.BoxGeometry(8.08,.005,.019),paints.silver,[[0,.153,-2.47],[0,.153,2.47]]);
  }
  function switchBlock(id,x,z,captions,on,paint){
    const part=groupAt(x,.18,z);
    box(part,cobalt,[1.6,.20,.85],0,.09,0);
    const key=box(part,paint,[1.45,.17,.73],0,.22,0);
    key.rotation.x=.06;
    const caption=label(part,0,.323,.01,1.4,.43,{ink:'#10223e',size:.76});
    caption(t(captions[0]));
    caption.plate.rotation.x+=key.rotation.x;
    register(part,{id,up:()=>on()});
    return active=>{
      key.rotation.x=active?-.09:.06;
      caption.plate.rotation.x=-Math.PI/2+key.rotation.x;
      caption(t(captions[active?1:0]??captions[0]));
    };
  }
  function meter(id,x,z,name,on){
    const part=groupAt(x,.18,z);
    box(part,cobalt,[2.48,.21,1.25],0,.105,0);
    box(part,paints.shell,[2.28,.43,1.08],0,.37,0);
    box(part,bezel,[2.03,.069,.579],0,.609,.08);
    const rivets=[[-1.039,.591,-.39],[1.039,.591,-.39]];
    hardware(part,new THREE.CylinderGeometry(.044,.048,.015,20),paints.silver,rivets);
    hardware(part,new THREE.BoxGeometry(.056,.004,.012),bezel,rivets.map(([x,y,z])=>[x,y+.009,z,x*.47]));
    // Slotted vents in the front panel, drawn together as a single detail.
    hardware(part,new THREE.BoxGeometry(.038,.132,.012),bezel,
      Array.from({length:10},(_,i)=>[(i-4.5)*.091,.365,.541]));
    label(part,0,.661,-.36,1.98,.19,{ink:'#11215b',size:.84})(t(name));
    const read=label(part,0,.653,.08,1.85,.47,{ink:'#a6ffe2',background:'#102735',size:.78,mobile:t(name).split(' · ')[0],priority:3});
    register(part,{id,up:on});
    return read;
  }
  function continuous(id,object,{plane,preview,commit,restore}){
    register(object,{id,plane,move(point){preview(point);requestRender();},cancel:restore,up(point,{moved}){
      if(moved)commit(point);
      restore();
    }});
  }
  function probes({clips,positions,clipState,connect,sourceZ=1.63}){
    let chosen=null,dragging=null;
    const terminals=new Map();
    // Stepped profiles add a machined rim and a hollow contact without
    // moving the terminal, changing its diameter or enlarging its hit area.
    const collar=lathe([[0,-.085],[.201,-.085],[.23,-.061],[.23,-.038],[.194,-.025],
      [.194,.029],[.225,.042],[.225,.065],[.21,.085],[0,.085]]);
    const socket=lathe([[.115,-.04],[.115,.026],[.098,.04],[.064,.04],[.057,.026],[.057,-.03]]);
    const brass=material(0xe2aa4e,{roughness:.31,metalness:.88});
    for(const [id,spec] of Object.entries(positions)){
      const {x,z,tag}=spec;
      const terminal=groupAt(x,.16,z);
      box(terminal,paints.ink,[.66,.15,.67],0,.06,0);
      place(collar,paints.terminal,terminal,0,.19,0);
      place(socket,brass,terminal,0,.29,0);
      cylinder(terminal,bezel,.058,.01,0,.276,0);
      label(terminal,0,.162,.49,.9,.27,{size:.79})(tag);
      terminals.set(id,terminal);
      register(terminal,{id:'terminal-'+id,up:()=>{
        if(chosen) set(chosen,id);
      }});
    }
    function set(clip,terminal){
      connect(clip,terminal);
      chosen=null;
    }
    const pin=lathe([[0,-.19],[.07,-.19],[.07,-.102],[.055,-.082],
      [.055,.143],[.035,.19],[0,.19]]).rotateX(-Math.PI/2);
    const strainRelief=lathe([[.13,0],[.13,.029],[.112,.061],[.093,.07],
      [.093,.14],[.074,.16],[.074,.202],[.043,.25],[0,.25]]);
    const movable = clips.map(({id,cColor,alt,xOrigin,zOrigin})=>{
      const origin=vector(xOrigin??(alt?-1.78:1.78),.32,zOrigin??sourceZ);
      const point=groupAt(...origin.toArray());
      const paint=paints[cColor];
      const handle=box(point,paint,[.45,.22,.64],0,.08,.06);
      place(pin,paints.silver,point,0,.08,-.38).scale.y=.125/.14;
      const grip=box(point,paints.shell,[.31,.024,.052],0,.21,.16);
      hardware(point,new THREE.BoxGeometry(.31,.012,.024),bezel,
        [-.101,-.034,.033].map(z=>[0,.192,z]));
      const cableStart=origin.clone().add(vector(0,.08,.37));
      const connector=place(strainRelief,paints.black,group,cableStart.x,.15,cableStart.z);
      const shape=cableShape(THREE,40,10,.042);
      const cable=place(shape.geometry,paint,group,0,0,0);
      cable.visible=false;
      const cablePoints=p=>[
        cableStart,
        cableStart.clone().add(vector(alt?-.37:.37,.16,.26)),
        cableStart.clone().lerp(p,.63).add(vector(alt?-.28:.28,.19,.19)),
        p.clone().add(vector(0,.12,.22))
      ];
      let tail=null;
      function arrange(positionAt){
        point.position.copy(positionAt);
        if(tail?.distanceToSquared(positionAt)<1e-7)return;
        tail=positionAt.clone();
        shape.update(cablePoints(positionAt));
        connector.visible=cable.visible=positionAt.distanceToSquared(origin)>.02;
      }
      register(point,{id:'lead-'+id,plane:new THREE.Plane(vector(0,1,0),-.36),
        down:()=>{chosen=id;},
        move:p=>{dragging=id;arrange(vector(p.x,.38,p.z));},
        cancel:()=>{dragging=null;chosen=null;paintLeads(clipState());},
        up:(p,{targetId,moved})=>{
          dragging=null;
          // A seated clip can cover its terminal when a second clip is placed there.
          const terminal=targetId?.startsWith('lead-')?clipState()[targetId.slice(5)]:targetId?.replace(/^terminal-/,'');
          if(moved&&terminals.has(terminal)) set(id,terminal);
          paintLeads(clipState());
        }
      });
      return {id,origin,point,arrange,handle,grip};
    });
    function paintLeads(state){
      for(const {id,origin,arrange,handle,grip} of movable){
        handle.scale.y=chosen===id ? .30 : .22;
        grip.visible=chosen===id;
        if(dragging===id)continue;
        const slot=terminals.get(state[id]);
        const occupied=slot&&movable.filter(item=>state[item.id]===state[id]);
        const offset=occupied?.length>1?(occupied.findIndex(item=>item.id===id)-(occupied.length-1)/2)*.28:0;
        arrange(slot?vector(slot.position.x+offset,.45,slot.position.z-.065):origin);
      }
    }
    return paintLeads;
  }
  return {THREE,group,t,register,requestRender,paints,vector,box,cylinder,groupAt,place,material,label,rack,switchBlock,meter,continuous,probes};
}

function voltageBench(ctx,kind) {
  const {getState,dispatch}=ctx;
  const {THREE,t,register,paints,vector,box,cylinder,groupAt,label,rack,switchBlock,meter,continuous,probes}=workshop(ctx);
  const potentiometer=kind==='potentiometer', real=kind==='internalresistance';
  const number=localized(t,3);
  rack();
  const power=switchBlock(real?'switch':'power',3.25,1.72,
    real?[['Đóng tải','Close load'],['Mở tải','Open load']]:[['Bật nguồn','Switch on'],['Tắt nguồn','Switch off']],
    ()=>dispatch({type:real?'switch':'power'}),paints.teal);
  const source=switchBlock('supply',-3.25,1.72,[['Lắp nguồn','Fit supply'],['Tháo nguồn','Remove supply']],
    ()=>dispatch({type:real?'source':'supply'}),paints.shell);
  const plug=switchBlock(real?'load':'panel',-3.18,-1.72,
    real?[['Lắp tải','Fit load'],['Tháo tải','Remove load']]:[['Lắp mạch','Fit circuit'],['Tháo mạch','Remove circuit']],
    ()=>dispatch({type:real?'load':'panel'}),paints.orange);
  const branch=potentiometer||real?null:switchBlock('load',3.18,-1.72,[['Nối tải','Connect load'],['Tháo tải','Remove load']],
    ()=>dispatch({type:'load'}),paints.orange);
  const display=meter('read',0,-1.61,['Vôn kế · Đọc số','Voltmeter · Read'],()=>dispatch({type:'read'}));
  const sourcePack=groupAt(-3.12,.18,-.22);
  box(sourcePack,paints.shell,[1.25,.5,1.03],0,.25,0);
  box(sourcePack,paints.blue,[1.13,.05,.88],0,.523,0);
  const batteryTag=label(sourcePack,0,.56,0,1.04,.42,{ink:'#081e30'});
  register(sourcePack,{id:'supply-device',up:()=>dispatch({type:real?'source':'supply'})});
  const board=groupAt(0,.15,-.08);
  box(board,paints.ink,[4.55,.14,.81],0,.08,0);
  const marks=paints.silver;
  if(potentiometer) {
    box(board,paints.copper,[3.89,.18,.24],0,.26,0);
    for(let i=0;i<=10;i++)box(board,marks,[.025,.022,i%5?.08:.16],-1.95+i*.39,.19,.28);
  }else{
    for(const x of [-1.25,1.25]){
      const r=cylinder(board,paints.orange,.155,.81,x,.28,0);
      r.rotation.z=Math.PI/2;
      for(const d of [-.22,.07,.21])cylinder(board,d===.07?paints.copper:paints.ink,.163,.037,x+d,.28,0).rotation.z=Math.PI/2;
    }
    box(board,marks,[3.8,.051,.05],0,.275,0);
  }
  if(real)label(board,0,.183,.29,2.2,.29)(t(['Điện trở trong · Tải','Internal resistance · Load']));
  register(board,{id:'divider-device',up:()=>dispatch({type:real?'load':'panel'})});
  const slide=potentiometer?groupAt(0,.15,-.08):null;
  if(slide){
    box(slide,paints.teal,[.29,.35,.4],0,.31,0);
    box(slide,paints.shell,[.16,.043,.32],0,.51,.02);
  }
  function voltage(s) {
    if(real){
      if(!s.source||!s.positive||!s.negative||s.positive===s.negative||s.positive==='r1'||s.negative==='r1')return '—';
      const e=s.centiEmf/100,r=s.centiInternal/100,l=s.centiLoad/100;
      const observed=s.closed?evaluate('internalresistance',{emf:e,internalR:r,load:l}).terminal:e;
      return number.format((s.positive==='pos'?1:-1)*observed)+' V';
    }
    if(!s.powered||!s.red||!s.black||s.red===s.black||s.red==='source'||s.black==='source')return '—';
    const voltage=s.supplyTicks/20;
    const computed=potentiometer?voltage*s.wiper/50:
      evaluate('voltage_divider',{r1:s.r1,r2:s.r2,load:s.load,voltage})[s.attached?'output':'unloaded'];
    return number.format((s.red==='tap'?1:-1)*computed)+' V';
  }
  const postSpec=(x,tag)=>({x,z:.55,tag});
  const paintProbes=probes({
    clips:real?[{id:'positive',cColor:'red',alt:true},{id:'negative',cColor:'black'}]:[{id:'red',cColor:'red',alt:true},{id:'black',cColor:'black'}],
    positions:real?{pos:postSpec(-2.04,'+'),neg:postSpec(.0,'−'),r1:postSpec(2.04,t(['Tải','Load']))}:
      {source:postSpec(potentiometer?2.04:-2.04,'+'),tap:postSpec(0,t(['Ra','Out'])),return:postSpec(potentiometer?-2.04:2.04,'−')},
    clipState:getState,
    connect(clip,post){dispatch({type:real?'probe':'lead',clip,post:getState()[clip]===post?null:post});}
  });
  function paint(s){
    const hasSource=real?s.source:s.supply;
    const hasBoard=real?s.load:s.panel;
    sourcePack.position.z=hasSource?-.22:-.42;
    sourcePack.rotation.y=hasSource?0:-.13;
    batteryTag(number.format(real?s.centiEmf/100:s.supplyTicks/20)+' V');
    board.position.z=hasBoard?-.08:-.40;
    board.rotation.y=hasBoard?0:.06;
    power(real?s.closed:s.powered);
    source(real?s.source:s.supply);
    plug(real?s.load:s.panel);
    branch?.(s.attached);
    paintProbes(s);
    display(voltage(s));
    if(slide){
      slide.visible=s.panel;
      slide.position.x=-1.95+3.9*s.wiper/50;
    }
  }
  if(slide){
    const xToWiper=x=>clamp(Math.round((x+1.95)*50/3.9),0,50);
    continuous('wiper',slide,{plane:new THREE.Plane(vector(0,1,0),-.62),
      preview:point=>{slide.position.x=-1.95+3.9*xToWiper(point.x)/50;},
      commit:point=>dispatch({type:'wiper',value:xToWiper(point.x)}),restore:()=>paint(getState())});
  }
  return {paint,view};
}

export function mountDivider3D(ctx){return voltageBench(ctx,'voltage_divider');}
export function mountPotentiometer3D(ctx){return voltageBench(ctx,'potentiometer');}
export function mountRealSource3D(ctx){return voltageBench(ctx,'internalresistance');}

export function mountJoule3D(ctx){
  const {getState,dispatch}=ctx;
  const {THREE,t,register,paints,vector,box,cylinder,groupAt,rack,switchBlock,meter,probes,material,place}=workshop(ctx);
  rack();
  const liquid=material(0x36adc8,{transparent:true,opacity:.58,depthWrite:false,roughness:.19});
  const glass=material(0xbde8f4,{transparent:true,opacity:.23,depthWrite:false,roughness:.26});
  const yellow=material(0xffbb64,{roughness:.38,emissive:0x773411,emissiveIntensity:.28});
  const cup=groupAt(-.65,.17,-.64);
  const cupBase=cylinder(cup,paints.ink,.91,.16,0,.08,0);
  cylinder(cup,glass,.84,1.65,0,.92,0,.77,true);
  place(new THREE.TorusGeometry(.84,.035,10,45),paints.silver,cup,0,1.746,0).rotation.x=Math.PI/2;
  const water=cylinder(cup,liquid,.765,1,0,.16,0);
  const coil=groupAt(-.65,.17,-.64);
  const points=Array.from({length:64},(_,i)=>{
    const phase=i/63;
    return vector(-.54+phase*.98,.24+Math.sin(phase*14*Math.PI)*.071,Math.cos(phase*14*Math.PI)*.073);
  });
  place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),65,.023,7,false),yellow,coil,0,0,0);
  box(coil,paints.shell,[.07,.71,.07],-.54,.56,0);
  box(coil,paints.shell,[.07,.71,.07],.44,.56,0);
  register(cupBase,{id:'vessel',up:()=>dispatch({type:'water'})});
  register(coil,{id:'heater-device',up:()=>dispatch({type:'heater'})});
  const probe=groupAt(-.25,.40,-.47);
  cylinder(probe,paints.silver,.035,.42,0,.21,0);
  cylinder(probe,paints.orange,.09,.22,0,.48,0);
  const base= .34, span=1.76;
  const probeY=mm=>base+span*mm/120;
  const readout=meter('read',2.46,-1.55,['Nhiệt kế · Đọc số','Thermometer · Read'],()=>dispatch({type:'read'}));
  const source=switchBlock('power',3.0,1.71,[['Bật nguồn','Switch on'],['Tắt nguồn','Switch off']],()=>dispatch({type:'power'}),paints.orange);
  const wet=switchBlock('water',-3.22,-1.55,[['Rót nước','Fill vessel'],['Đổ nước ra','Empty vessel']],()=>dispatch({type:'water'}),paints.shell);
  const heater=switchBlock('heater',-3.01,1.71,[['Lắp dây nung','Fit heater'],['Tháo dây nung','Remove heater']],()=>dispatch({type:'heater'}),paints.teal);
  const time=switchBlock('heat',2.75,-.04,[['+10 s','+10 s']],()=>dispatch({type:'duration',seconds:10}),paints.teal);
  const paintProbes=probes({
    clips:[{id:'plus',cColor:'red',alt:true},{id:'minus',cColor:'black'}],
    positions:{A:{x:-1.06,z:.73,tag:'A'},B:{x:.44,z:.73,tag:'B'}},sourceZ:1.81,
    clipState:getState,connect(clip,post){dispatch({type:'wire',clip,post:getState()[clip]===post?null:post});}
  });
  const number=localized(t,4);
  let dragging=false;
  function paint(s){
    const depth=s.water?s.massGram/5:0;
    const height=span*depth/120;
    water.visible=s.water;
    water.scale.y=Math.max(height,.001);
    water.position.y=.17+height/2;
    coil.position.x=s.heater?-.65:-2.81;
    coil.position.z=s.heater?-.64:.05;
    yellow.emissiveIntensity=s.live ? .88 : .19;
    if(!dragging)probe.position.y=probeY(s.probeMm);
    source(s.live);
    wet(s.water);
    heater(s.heater);
    time(s.live);
    paintProbes(s);
    const wetProbe=s.water&&s.probeMm>=2&&s.probeMm<=depth-1;
    const C=wetProbe?evaluate('joule',{u:s.voltageHalf/2,r:s.ohms,m:s.massGram/1000,t:s.seconds}).temp:null;
    readout(C===null?'—':number.format(round(C))+' °C');
  }
  let initialPointY=0,initialProbeY=0;
  const toMm=y=>clamp(Math.round((y-base)*120/span),0,120);
  register(probe,{id:'probe',plane:()=>new THREE.Plane(vector(0,0,1),.47),
    down(point){initialPointY=point.y;initialProbeY=probe.position.y;dragging=true;},
    move(point){probe.position.y=probeY(toMm(initialProbeY+point.y-initialPointY));},
    up(point,{moved}){
      dragging=false;
      if(moved)dispatch({type:'probe',value:toMm(initialProbeY+point.y-initialPointY)});
      paint(getState());
    },
    cancel(){dragging=false;paint(getState());}
  });
  return {paint,view:{position:[2.65,7.55,10.4],target:[0,.95,0]}};
}
