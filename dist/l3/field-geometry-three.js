import {workshop} from './electrical-instruments-three.js?v=122';
import {fieldGeometry,loop_axisPractice,helmholtz_coilsPractice,finite_solenoidPractice,toroidPractice,compass_coilPractice}
  from './field-geometry-practice.js?v=114';

const models={loop_axis:loop_axisPractice,helmholtz_coils:helmholtz_coilsPractice,finite_solenoid:finite_solenoidPractice,
  toroid:toroidPractice,compass_coil:compass_coilPractice};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

function mountField(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock}=workshop(api);
  const def=fieldGeometry[id], model=models[id], compass=!def.probe,toroid=id==='toroid';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const sockets=new Map(), equipment=new Map();
  const tilted=new THREE.Plane(vector(0,1,0),-.27);
  rack();
  const mountLine=-.82;
  const probeLine=toroid?-.82:mountLine;
  const here=def.results[0];
  const read=meter('field-read',2.94,1.94,here.label,()=>dispatch({type:'read'}));
  const power=switchBlock('field-power',-3.20,1.91,[['Nguồn','Power'],['Đang bật','Power on']],
    ()=>dispatch({type:'power'}),paints.teal);
  const rotate=switchBlock('field-align',-3.19,.85,compass?[['Mốc Bắc','Align North'],['Bắc ✓','North ✓']]:
    [['Xoay dò','Rotate probe'],['Đã xoay','Probe aligned']],()=>dispatch({type:'align'}),paints.orange);
  const partNames={
    loop:'100',left:'L',right:'R',solenoid:'300',toroid:'N',compassCoil:'20',compass:'N / S',
  };
  const coil=(p,r,n,spacing)=>{
    const ring=new THREE.TorusGeometry(r,.064,12,60);
    for(let i=0;i<n;i++)place(ring,paints.copper,p,(i-(n-1)/2)*spacing,.91,0).rotation.y=Math.PI/2;
    for(const x of [-(n-1)*spacing/2,(n-1)*spacing/2]){
      box(p,paints.shell,[.13,.19,.59],x,.35,0);
      box(p,paints.ink,[.16,.49,.13],x,.52,-r*.9);
    }
  };
  function makeToroid(p){
    const body=place(new THREE.TorusGeometry(.81,.38,18,70),paints.purple,p,0,.53,0);
    body.rotation.x=Math.PI/2;
    const ring=new THREE.TorusGeometry(.39,.052,10,40);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      const turn=place(ring,paints.copper,p,.81*Math.cos(a),.53,.81*Math.sin(a));
      turn.rotation.y=Math.PI/2-a;
    }
  }
  let needle;
  function makeCompass(p){
    cylinder(p,paints.ink,.48,.18,0,.40,0);
    cylinder(p,paints.shell,.42,.025,0,.502,0);
    label(p,0,.523,-.28,.23,.19,{ink:'#12374c'})('N');
    needle=new THREE.Group();
    needle.position.set(0,.53,0);
    p.add(needle);
    box(needle,paints.red,[.071,.051,.38],0,0,-.150);
    box(needle,paints.blue,[.071,.05,.34],0,0,.15);
    cylinder(p,paints.silver,.066,.052,0,.57,0);
  }
  const mounts={
    loop:[0,mountLine],left:[-1,mountLine],right:[1,mountLine],solenoid:[0,mountLine],
    toroid:[-1.12,probeLine],compassCoil:[.53,mountLine],compass:[.53,-.81],
  };
  const shelf={loop:[-3.00,-1.78],left:[-3.32,-1.94],right:[3.13,-1.94],solenoid:[-2.66,-1.43],
    toroid:[-2.96,-1.21],compassCoil:[-2.76,-1.63],compass:[2.92,-1.68]};
  function target(part,s){
    const [x,z]=mounts[part];
    return [id==='helmholtz_coils'?x*(.59+s.radius*.022):x,z];
  }
  for(const part of def.parts){
    const socket=groupAt(0,.19,0);
    const socketWidth=compass&&part==='compass'?.64:1.17;
    box(socket,paints.terminal,[socketWidth,.065,.74],0,0,0);
    const socketVisible=box(socket,paints.ink,[socketWidth*.82,.038,.59],0,.035,0);
    register(socketVisible,{id:'field-mount-'+part});
    label(socket,0,.059,.09,.52,.32,{ink:'#e1fbff'})(partNames[part]);
    sockets.set(part,socket);
    const partModel=groupAt(0,.22,0);
    const handleZ=part==='compass'?.0:.40;
    const foot=box(partModel,paints.frame,[part==='solenoid'?1.76:1.06,.16,.71],0,.06,0);
    const action=box(partModel,paints.orange,[.62,.19,.27],0,.18,handleZ);
    const outline=label(partModel,0,.280,handleZ,.49,.21,{ink:'#142d41'});
    outline(partNames[part]);
    const winding=new THREE.Group();
    partModel.add(winding);
    if(part==='toroid')makeToroid(winding);
    else if(part==='compass')makeCompass(winding);
    else coil(winding,part==='solenoid'?.51:part==='compassCoil'?.76:.70,part==='solenoid'?28:4,
      part==='solenoid'?.059:.062);
    register(action,{id:'field-part-'+part,plane:tilted,move(point){
      partModel.position.set(point.x,.22,point.z-handleZ);
      requestRender();
    },cancel(){placePart(part,getState());},up(point,{moved}){
      const s=getState(),[x,z]=target(part,s);
      if(!moved){
        placePart(part,s);
        return;
      }
      const aim=[point.x,point.z-handleZ];
      const shelfError=Math.hypot(aim[0]-shelf[part][0],aim[1]-shelf[part][1]);
      const mountError=Math.hypot(aim[0]-x,aim[1]-z);
      if(mountError<.80)dispatch({type:'fit',part,value:true});
      else if(s.fitted[part]&&shelfError<.84)dispatch({type:'fit',part,value:false});
      else dispatch({type:'miss'});
      placePart(part,getState());
    }});
    equipment.set(part,{partModel,foot,action,winding});
  }
  function placePart(part,s){
    const {partModel,foot,action,winding}=equipment.get(part);
    const [x,z]=s.fitted[part]?target(part,s):shelf[part];
    partModel.position.set(x,.22,z);
    const [socketX,socketZ]=target(part,s);
    sockets.get(part).position.set(socketX,.183,socketZ);
    sockets.get(part).visible=!s.fitted[part];
    foot.material=s.fitted[part]?paints.teal:paints.frame;
    action.material=s.fitted[part]?paints.terminal:paints.orange;
    if(part==='solenoid'){
      const a=.55+s.length*.009,b=.76+s.radius*.035;
      winding.scale.set(a,b,b);
    }else if(['left','right','loop'].includes(part)){
      const scale=.76+s.radius*.023;
      winding.scale.set(1,scale,scale);
    }
  }
  let updateProbe=()=>{};
  if(!compass){
    const [min,max]=def.probe, x0=toroid?-1.12+min*.04:-2.77,x1=toroid?-1.12+max*.04:2.77;
    const xFrom=n=>x0+(x1-x0)*(n-min)/(max-min);
    const probeZ=probeLine+.35;
    const rail=groupAt(0,.16,probeZ);
    box(rail,paints.terminal,[x1-x0+.16,.09,.25],(x0+x1)/2,.03,0);
    for(let i=0;i<=10;i++)box(rail,paints.ink,[.029,.029,i===5?.21:.115],x0+(x1-x0)*i/10,.09,0);
    const middle=box(rail,paints.ink,[.099,.075,.16],xFrom(def.probe[2]),.09,0);
    register(middle,{id:'field-probe-mark'});
    const outside=box(rail,paints.ink,[.099,.075,.16],x1,.09,0);
    register(outside,{id:'field-probe-limit'});
    const probe=groupAt(0,.21,0);
    box(probe,paints.teal,[.39,.16,.38],0,.06,0);
    box(probe,paints.shell,[.117,.72,.107],0,.48,0);
    const head=box(probe,paints.red,[.53,.18,.22],0,.86,0);
    const grip=box(probe,paints.orange,[.35,.22,.38],0,.23,.09);
    const probePlane=new THREE.Plane(vector(0,1,0),-.44);
    const released=s=>s.distance===null?[3.38,.17]:[xFrom(s.distance),probeZ];
    updateProbe=s=>{
      const [x,z]=released(s);
      probe.position.set(x,.21,z);
      head.rotation.y=(s.aligned===toroid)?Math.PI/2:0;
    };
    register(grip,{id:'field-probe',plane:probePlane,move(point){
      probe.position.set(point.x,.21,point.z-.09);
      requestRender();
    },cancel(){updateProbe(getState());},up(point,{moved}){
      if(moved){
        if(Math.abs(point.z-.09-probeZ)<.68&&point.x>=x0-.30&&point.x<=x1+.30){
          dispatch({type:'place',value:Math.round(min+(max-min)*clamp((point.x-x0)/(x1-x0),0,1))});
        }else{
          dispatch({type:'place',value:null});
        }
      }else dispatch({type:'align'});
      updateProbe(getState());
    }});
    tag?.(head,()=>getState().distance===null?t(['Đầu dò','Probe']):
      t(['Vị trí','Position'])+' · '+fmt.format(getState().distance/100)+' m',{priority:2,anchor:[0,.17,0]});
  }
  const renderFields=def.fields.map((f,i)=>{
    const x=-.54+i*1.63,z=1.87,dx=.59;
    const base=groupAt(x,.18,z);
    box(base,paints.ink,[1.44,.13,.45],0,.09,0);
    box(base,paints.silver,[1.22,.045,.10],0,.165,0);
    const grip=box(base,paints.teal,[.28,.25,.37],0,.26,0);
    const width=f.max-f.min;
    const display=label(base,0,.191,-.29,1.43,.26,{ink:'#effbff'});
    const plane=new THREE.Plane(vector(0,1,0),-.44);
    const position=s=>{grip.position.x=-dx+2*dx*(s[f.key]-f.min)/width;};
    const pointValue=p=>clamp((p.x-x+dx)/(2*dx),0,1);
    register(grip,{id:'field-adjust-'+f.key,plane,move(p){
      grip.position.x=-dx+2*dx*pointValue(p);
      requestRender();
    },cancel(){position(getState());},up(p,{moved}){
      if(moved)dispatch({type:'field',key:f.key,value:Math.round(f.min+pointValue(p)*width)});
      position(getState());
    }});
    return s=>{
      position(s);
      display(fmt.format(s[f.key]/f.scale)+(f.unit?' '+f.unit:''));
    };
  });
  function paint(s){
    for(const part of def.parts)placePart(part,s);
    updateProbe(s);
    renderFields.forEach(render=>render(s));
    power(s.powered);
    rotate(s.aligned);
    if(needle)needle.rotation.y=s.powered?-model.observe(s).angle*Math.PI/180:s.aligned?0:Math.PI/7;
    const row=model.measure(s);
    read(row?fmt.format(row[here.key])+' '+here.unit:'—');
  }
  return {paint,view:{position:[1.35,7.4,10.35],target:[0,.53,-.10]}};
}

export const mountLoopAxis3D=api=>mountField(api,'loop_axis');
export const mountHelmholtzCoils3D=api=>mountField(api,'helmholtz_coils');
export const mountFiniteSolenoid3D=api=>mountField(api,'finite_solenoid');
export const mountToroid3D=api=>mountField(api,'toroid');
export const mountCompassCoil3D=api=>mountField(api,'compass_coil');
