import {workshop} from './electrical-instruments-three.js?v=122';
import {observeElectricPractice} from './electric-practice.js?v=104';
import {wire_fieldPractice,solenoidPractice} from './magnetic-field-practice.js?v=104';
import {practice as capacitor} from './capacitor-practice.js?v=104';
import {practice as flux} from './flux-angle-practice.js?v=104';

const view={position:[1.2,7.8,10.5],target:[0,.55,0]};
const locale=t=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function mountElectricField3D(ctx) {
  const {getState,dispatch,tag}=ctx;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,material,label,rack,switchBlock}=workshop(ctx);
  const half=2.30, origin=-1.25, scale=23;
  const translate=(vi,en)=>t([vi,en]);
  const plane=new THREE.Plane(vector(0,1,0),-.22);
  const points={sourceA:[2.48,-1.15],sourceB:[3.38,-1.15],probe:[2.94,.44]};
  const names={sourceA:translate('Nguồn A','Source A'),sourceB:translate('Nguồn B','Source B'),probe:translate('Đầu dò P','Probe P')};
  let selected=null, held=null;
  rack();
  const grid=box(group,material(0xd9e7e3),[2*half,.08,2*half],origin,.18,0);
  const hair=material(0x86a7ae);
  for(let index=-10;index<=10;index++) {
    const position=index*.23;
    box(group,index?hair:paints.ink,[2*half,.013,index?.011:.028],origin,.227,position);
    box(group,index?hair:paints.ink,[index?.011:.028,.013,2*half],origin+position,.227,0);
  }
  label(group,origin+2.18,.25,.18,.22,.21,{ink:'#163043'})('x');
  label(group,origin+.17,.25,-2.19,.17,.21,{ink:'#163043'})('y');
  box(group,paints.frame,[2.06,.09,2.13],2.94,.17,-.43);
  const probeArrow = new THREE.ArrowHelper(vector(1,0,0),vector(),.83,0x8d3fa4,.21,.19);
  group.add(probeArrow);
  function coordinates(point){
    const snap=value=>Math.round(value*100)/100||0;
    if(Math.abs(point.x-origin)>half+.045||Math.abs(point.z)>half+.045)return null;
    return {xM:snap((point.x-origin)/scale),yM:snap(-point.z/scale)};
  }
  function placePiece(piece,point){
    const at=coordinates(point);
    if(!at&&point.x>1.6)dispatch({type:'return-piece',piece});
    else dispatch({type:'place-piece',piece,point:at});
    selected=null;
    paint(getState());
  }
  register(grid,{id:'field-grid',plane,up:point=>{if(selected)placePiece(selected,point);}});
  const pieces = Object.entries(points).map(([piece,[x,z]])=>{
    const item = groupAt(x,.24,z);
    const bodyPaint=material(0xf0af43);
    cylinder(item,paints.ink,.29,.14,0,.07,0);
    cylinder(item,bodyPaint,.25,.22,0,.235,0);
    const sign=label(item,0,.36,0,.33,.28,{ink:'#10273a'});
    const lamp=place(new THREE.TorusGeometry(.277,.035,8,24).rotateX(Math.PI/2),paints.shell,item,0,.345,0);
    let shown;
    tag?.(item,()=>shown,{priority:piece==='probe'?3:1});
    register(item,{id:'field-'+piece,plane,
      move(point){held=piece;item.position.set(clamp(point.x,-4.2,4.2),.29,clamp(point.z,-2.3,2.3));},
      up(point,{moved}){held=null;if(moved)placePiece(piece,point);else {selected=selected===piece?null:piece;paint(getState());}},
      cancel(){held=null;selected=null;paint(getState());}
    });
    return (state,reading)=>{
      if(held!==piece){
        const at=state[piece];
        item.position.set(at?origin+scale*at.xM:x,.23,at?-scale*at.yM:z);
      }
      lamp.visible=selected===piece;
      if(piece==='probe'){
        sign('P');
        shown=reading?`E · ${Math.round(reading.fieldNPerC)} N/C`:names[piece];
      }else{
        const positive=state[piece==='sourceA'?'aSign':'bSign']===1;
        sign(positive?'+':'−');
        bodyPaint.color.setHex(positive?0xec775d:0x54b8e8);
        shown=names[piece]+(positive?' +2 nC':' −2 nC');
      }
    };
  });
  switchBlock('field-read',2.93,1.59,[['Đọc đầu dò','Read probe']],()=>dispatch({type:'read-field'}),paints.teal);
  function paint(state){
    const reading=state.read&&observeElectricPractice(state);
    for(const change of pieces)change(state,reading);
    probeArrow.visible=Boolean(reading&&reading.fieldNPerC>.5);
    if(probeArrow.visible){
      probeArrow.position.set(origin+scale*state.probe.xM,.72,-scale*state.probe.yM);
      probeArrow.setDirection(vector(reading.exNPerC,0,-reading.eyNPerC).normalize());
    }
  }
  return {paint,view,clearSelection(){const had=Boolean(selected);selected=null;paint(getState());return had;}};
}

function magneticBench(ctx,coil) {
  const {getState,dispatch,tag}=ctx;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,material,label,rack,meter,switchBlock,probes}=workshop(ctx);
  const number=locale(t);
  const practice=coil?solenoidPractice:wire_fieldPractice;
  const start=coil?-30:0,end=coil?30:20;
  const toolX=value=>-.47+(value-(start+end)/2)*4.58/(end-start);
  const positionAt=x=>clamp(Math.round((x+.47)*(end-start)/4.58+(start+end)/2),start,end);
  rack();
  const sensor=groupAt(0,.57,-.29);
  box(sensor,paints.blue,[.45,.32,.58],0,0,0);
  box(sensor,paints.shell,[.16,.17,.42],0,0,-.36);
  const axis=new THREE.ArrowHelper(vector(0,0,-1),vector(0,.26,0),.56,0xc46b30,.17,.14);
  sensor.add(axis);
  let sensorText,dragging=false;
  tag?.(sensor,()=>sensorText,{priority:2});
  register(sensor,{id:'hall-probe',plane:new THREE.Plane(vector(0,1,0),-.57),
    move(point){dragging=true;sensor.position.x=toolX(positionAt(point.x));},
    cancel(){dragging=false;paint(getState());},
    up(point,{moved}){
      dragging=false;
      if(moved)dispatch({type:'move-probe',value:positionAt(point.x)});
      else dispatch({type:'turn-probe',value:(getState().orientation+90)%270});
      paint(getState());
    }
  });
  box(group,paints.silver,[4.78,.09,.31],-.47,.28,.17);
  for(let index=0;index<=10;index++)box(group,paints.ink,[.025,.017,index%5===0?.22:.13],-2.76+index*.458,.335,.17);
  let specimen;
  const fieldIndicators=new THREE.Group();
  group.add(fieldIndicators);
  if(coil){
    specimen=groupAt(-.47,.60,-.66);
    const sleeve=material(0x72c9cb,{transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide});
    place(new THREE.CylinderGeometry(.70,.70,3.35,36,1,true).rotateZ(Math.PI/2),sleeve,specimen,0,0,0);
    const path=Array.from({length:251},(_,i)=>vector(-1.64+3.28*i/250,.70*Math.sin(i/250*40*Math.PI),.70*Math.cos(i/250*40*Math.PI)));
    place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),210,.042,7,false),paints.copper,specimen,0,0,0);
    for(const x of [-1.72,1.72]) cylinder(specimen,paints.ink,.087,.52,x,-.12,.70);
  } else {
    specimen=groupAt(-2.76,.18,-.34);
    cylinder(specimen,paints.copper,.125,1.86,0,.97,0);
    cylinder(specimen,paints.ink,.36,.23,0,.11,0);
    for(const radius of [.58,1,1.53]) place(new THREE.TorusGeometry(radius,.019,7,52).rotateX(Math.PI/2),paints.teal,fieldIndicators,-2.76,.34,-.34);
  }
  const fieldArrow=new THREE.ArrowHelper(vector(1,0,0),vector(-.57,1.48,-.61),.94,0x099a95,.25,.19);
  fieldIndicators.add(fieldArrow);
  const wind=coil?switchBlock('coil-windings',-3.21,-1.61,[['Đổi cuộn','Change coil']],()=>{
    const values=[300,500,700];dispatch({type:'select-winding',value:values[(values.indexOf(getState().turns)+1)%values.length]});
  },paints.orange):null;
  if(wind)tag?.(specimen,()=>`${getState().turns} ${t(['vòng','turns'])}`,{priority:1});
  const power=switchBlock('magnetic-power',3.11,1.78,[['Đóng mạch','Switch on'],['Ngắt mạch','Switch off']],()=>dispatch({type:'toggle-current'}),paints.shell);
  switchBlock('magnetic-current',-3.11,1.78,[['Đổi dòng','Change current']],()=>dispatch({type:'select-current',value:(getState().currentA+1)%6}),paints.orange);
  const reading=meter('magnetic-read',3.09,-1.55,['Máy đo Hall','Hall meter'],()=>dispatch({type:'read-probe'}));
  const cables=probes({clips:[{id:'positive',alt:true,cColor:'red'},{id:'negative',cColor:'blue'}],
    positions:{A:{x:-.88,z:1.03,tag:'A'},B:{x:.63,z:1.03,tag:'B'}},sourceZ:1.82,
    clipState:getState,connect(lead,post){dispatch({type:getState()[lead]===post?'disconnect-lead':'connect-lead',lead,post});}});
  function paint(state){
    if(!dragging)sensor.position.x=toolX(state.positionCm);
    sensor.rotation.y=(coil?-Math.PI/2:0)-state.orientation*Math.PI/180;
    sensorText=`${t(['Đầu dò','Probe'])} · ${state.positionCm} cm`;
    fieldIndicators.visible=state.closed&&state.currentA>0;
    fieldArrow.setDirection(vector(state.positive==='A'?1:-1,0,0));
    power(state.closed);
    cables(state);
    const sample=practice.measure(state);
    reading(sample?number.format(sample.fieldMicroT)+' µT':'— µT  ·  '+state.currentA+' A');
  }
  return {paint,view};
}

export const mountWireField3D=ctx=>magneticBench(ctx,false);
export const mountSolenoid3D=ctx=>magneticBench(ctx,true);

export function mountFlux3D(ctx){
  const {getState,dispatch,tag}=ctx;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,material,label,rack,meter,switchBlock}=workshop(ctx);
  const number=locale(t);
  rack();
  const left=groupAt(-2.14,.20,-.47),right=groupAt(2.14,.20,-.47);
  const red=material(0xdd6769),blue=material(0x5097c1);
  const blockL=box(left,red,[1.65,1.58,1.57],0,.85,0);
  const blockR=box(right,blue,[1.65,1.58,1.57],0,.85,0);
  const markA=label(left,0,1.66,0,.57,.56,{ink:'#142d41'}),markB=label(right,0,1.66,0,.57,.56,{ink:'#142d41'});
  for(const [id,part] of [['flux-north',left],['flux-south',right]])register(part,{id,up:()=>dispatch({type:'toggle-poles'})});
  const field=new THREE.Group();
  group.add(field);
  const arrows=[];
  for(const y of [.64,1.08,1.49])for(const z of [-.78,-.15]){
    const arrow=new THREE.ArrowHelper(vector(1,0,0),vector(-1.47,y,z),2.93,0x42b6b2,.17,.11);
    field.add(arrow);arrows.push(arrow);
  }
  const loop=groupAt(0,1.02,-.45);
  const loopMesh=place(new THREE.TorusGeometry(.72,.068,10,64).rotateY(Math.PI/2),paints.copper,loop,0,0,0);
  const normal=new THREE.ArrowHelper(vector(1,0,0),vector(),.96,0xcd5449,.22,.16);
  loop.add(normal);
  cylinder(group,paints.silver,.077,.93,0,.61,-.45);
  cylinder(group,paints.ink,.49,.21,0,.20,-.45);
  register(loopMesh,{id:'flux-loop',up:()=>dispatch({type:'fit-loop',value:getState().loopAreaCm2===null?100:null})});
  const handle=groupAt(0,.47,1.38);
  box(handle,paints.orange,[.60,.21,.36],0,0,0);
  box(group,paints.silver,[3.49,.12,.33],0,.24,1.39);
  const toX=angle=>-1.60+angle*3.2/180;
  const angleAt=x=>clamp(Math.round((x+1.6)*180/3.2),0,180);
  let dragAngle=null;
  tag?.(handle,()=>`${t(['Góc','Angle'])} · ${dragAngle??getState().orientationDeg}°`,{priority:2});
  register(handle,{id:'flux-angle',plane:new THREE.Plane(vector(0,1,0),-.47),
    move(p){dragAngle=angleAt(p.x);paint(getState());},cancel(){dragAngle=null;paint(getState());},
    up(p,{moved}){dragAngle=null;if(moved)dispatch({type:'rotate',value:angleAt(p.x)});paint(getState());}
  });
  const value=meter('flux-read',3.05,1.63,['Từ thông','Magnetic flux'],()=>dispatch({type:'read-flux'}));
  switchBlock('flux-reverse',-3.17,1.68,[['Đảo cực','Reverse poles']],()=>dispatch({type:'reverse-field'}),paints.shell);
  function paint(state){
    field.visible=state.poles;
    left.position.x=state.poles?-2.14:-3.28;
    right.position.x=state.poles?2.14:3.28;
    blockL.material=state.polarity===1?red:blue;blockR.material=state.polarity===1?blue:red;
    markA(state.polarity===1?'N':'S');markB(state.polarity===1?'S':'N');
    for(const arrow of arrows){arrow.position.x=-1.47*state.polarity;arrow.setDirection(vector(state.polarity,0,0));}
    const fitted=state.loopAreaCm2!==null;
    const angle=dragAngle??state.orientationDeg;
    loop.position.set(0,fitted?1.02:.36,fitted?-.45:-1.61);
    loop.rotation.y=fitted?-angle*Math.PI/180:0;
    loop.scale.setScalar(fitted?Math.sqrt(state.loopAreaCm2/100):.71);
    normal.visible=fitted;
    handle.position.x=toX(angle);
    const sample=flux.measure(state);
    value(sample?number.format(sample.fluxMicroWb)+' µWb':'— µWb');
  }
  return {paint,view};
}

export function mountCapacitor3D(ctx){
  const {getState,dispatch,tag}=ctx;
  const {THREE,group,t,paints,vector,box,cylinder,groupAt,place,material,label,rack,meter,switchBlock,probes}=workshop(ctx);
  const number=locale(t);
  rack();
  const values=[['charge',-3.1,['Nạp','Charge']],['off',-1.53,['Mở','Open']],['discharge',.04,['Phóng','Discharge']]];
  const switches=values.map(([mode,x,text])=>[mode,switchBlock('rc-'+mode,x,-1.69,[text],()=>dispatch({type:'switch',mode}),paints.shell)]);
  const load=groupAt(-.68,.57,-.69);
  const shaft=cylinder(load,paints.copper,.067,1.61,0,0,0);
  shaft.rotation.z=Math.PI/2;
  const resistor=cylinder(load,material(0xefc997),.19,1.13,0,0,0);
  resistor.rotation.z=Math.PI/2;
  for(const x of [-.35,-.09,.19]){
    const ring=cylinder(load,paints.ink,.195,.09,x,0,0);ring.rotation.z=Math.PI/2;
  }
  const condenser=groupAt(1.48,.22,-.62);
  box(condenser,paints.ink,[1.22,.12,1.02],0,.08,0);
  for(const x of [-.23,.23])box(condenser,paints.silver,[.08,.77,.80],x,.57,0);
  const fills=[-.16,.16].map(x=>box(condenser,paints.teal,[.041,1,.67],x,.20,0));
  const read=meter('rc-sample',3.14,-1.37,['Điện áp tụ','Capacitor voltage'],()=>dispatch({type:'sample'}));
  switchBlock('rc-quarter',3.14,1.86,[['+¼τ','+¼τ']],()=>dispatch({type:'step',quarters:1}),paints.orange);
  switchBlock('rc-tau',-.02,1.86,[['+τ','+τ']],()=>dispatch({type:'step',quarters:4}),paints.teal);
  const cable=probes({clips:[{id:'orange',xOrigin:-3.44,cColor:'orange'},{id:'blue',xOrigin:-2.38,cColor:'blue'},
    {id:'probe',xOrigin:1.48,cColor:'purple'}],positions:{common:{x:-3.04,z:.36,tag:'S'},input:{x:-1.52,z:.36,tag:'R₁'},
    output:{x:.04,z:.30,tag:'R₂'},positive:{x:1.47,z:.34,tag:'C+'},ground:{x:2.93,z:.34,tag:'⏚'}},sourceZ:1.90,
    clipState:()=>getState().links,connect(lead,terminal){dispatch({type:'connect',lead,terminal:getState().links[lead]===terminal?null:terminal});}});
  tag?.(condenser,()=>`${getState().capacitanceUf} µF`,{priority:1});
  function paint(state){
    const sample=capacitor.preview(state);
    const level=Math.max(.025,sample.uc/12*.68);
    for(const indicator of fills){indicator.scale.y=level;indicator.position.y=.21+level/2;}
    read((sample.probeValid?number.format(sample.uc):'—')+' V');
    for(const [mode,set] of switches)set(mode===state.switchMode);
    cable(state.links);
  }
  return {paint,view};
}
