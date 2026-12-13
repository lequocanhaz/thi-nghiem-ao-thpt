import {workshop} from './electrical-instruments-three.js?v=122';
import {inlineNetworks,kirchhoff_loopPractice,two_meshesPractice,thevenin_nortonPractice,resistor_ladderPractice,
  networkPartText,terminalModes,sourceModes} from './inline-network-practice.js?v=114';

const layouts={
  kirchhoff_loop:{E1:[-2.05,-1.64],E2:[1.50,-1.64],R:[-.25,-.47]},
  two_meshes:{E1:[-2.45,-1.80],E2:[2.30,-1.80],R1:[-2.52,-.49],RC:[-.05,-.98],R2:[2.43,-.49]},
  thevenin_norton:{E1:[-2.68,-1.72],E2:[.18,-1.72],R1:[-2.68,-.63],R2:[.18,-.63]},
  resistor_ladder:{E1:[-3.61,-.40],...Object.fromEntries(Array.from({length:6},(_,i)=>
    ['S'+(i+1),[-2.88+i*1.28,-1.61]]))},
};

function mountInlineNetwork(api,practice){
  const {getState,dispatch,tag}=api;
  const {t,group,register,paints,vector,box,cylinder,groupAt,label,rack,meter,switchBlock,probes}=workshop(api);
  const id=practice.id,demo=inlineNetworks[id];
  const mesh=id==='two_meshes',ladder=id==='resistor_ladder',equivalent=id==='thevenin_norton';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:4});
  const volts=v=>fmt.format(v)+' V',ohms=r=>fmt.format(r)+' Ω';
  const sourceKeys={E1:'source1',E2:'source2'},resistorKeys={R:'resistance',R1:'r1',R2:'r2',RC:'shared'};
  const outProps=Object.fromEntries(Object.entries(demo.poles).map(([key,value])=>[key,{
    x:({A:-2.64,B:-1.05,C:.34,X:-.62,COM:1.61})[key],z:.53,tag:t(value)
  }]));
  rack();
  const panel=groupAt(0,.162,0);
  const parts=new Map();
  for(const [key,[x,z]] of Object.entries(layouts[id])){
    const source=Boolean(sourceKeys[key]),stage=key.startsWith('S'),shared=key==='RC';
    const dock=groupAt(x,.16,z);
    const size=stage?[1.08,.13,1.34]:shared?[.9,.13,1.31]:[1.52,.13,.81];
    const socket=box(dock,paints.ink,size,0,.079,0);
    const part=groupAt(x,.24,z);
    let moduleBase;
    if(source){
      box(part,paints.shell,[1.36,.41,.71],0,.24,0);
      box(part,paints.teal,[1.24,.042,.64],0,.463,0);
      const reverse=id==='kirchhoff_loop'&&key==='E2';
      for(const [sx,p] of [[reverse?.59:-.59,paints.blue],[reverse?-.59:.59,paints.red]]){
        cylinder(part,p,.113,.16,sx,.38,.07);
      }
    }else if(stage){
      moduleBase=box(part,paints.blue,[1.01,.12,1.19],0,.14,0);
      resistorShape(part,-.08,-.32,.70,false,paints.orange);
      resistorShape(part,.26,.20,.65,true,paints.copper);
    }else{
      box(part,paints.frame,[shared?.78:1.34,.13,shared?1.14:.64],0,.15,0);
      resistorShape(part,0,0,.90,shared,shared?paints.teal:paints.orange);
    }
    const display=label(part,0,source?.495:.228,source?0:stage?.50:shared?.47:.39,
      stage?.96:shared?.86:1.44,.23,{ink:source?'#124052':'#e5fdff'});
    register(part,{id:'network-part-'+key,up:()=>dispatch({type:'part',key})});
    const value=(state)=>{
      const title=networkPartText(key,t);
      return stage?title:`${title} ${source?volts(state[sourceKeys[key]]??12):ohms(state[resistorKeys[key]])}`;
    };
    if(!stage&&(key==='E1'||key==='R'||key==='RC'||key==='R2')){
      tag?.(part,()=>part.visible&&value(getState()),{priority:key==='E1'?1:2,anchor:[0,source?.52:.34,0]});
    }
    parts.set(key,{dock,socket,part,moduleBase,display,value,z});
  }

  function resistorShape(part,x,z,width,vertical,paint){
    const body=cylinder(part,paint,.108,width,x,.29,z);
    body.rotation[vertical?'x':'z']=Math.PI/2;
    for(const [position,color] of [[-.26,paints.shell],[-.09,paints.ink],[.19,paints.copper]]){
      const band=cylinder(part,color,.116,.041,vertical?x:x+position,.29,vertical?z+position:z);
      band.rotation[vertical?'x':'z']=Math.PI/2;
    }
  }
  const substitute=equivalent?groupAt(-1.13,.19,-1.37):null;
  let writeSubstitute;
  if(substitute){
    box(substitute,paints.ink,[3.7,.16,1.26],0,.13,0);
    box(substitute,paints.shell,[1.12,.44,.79],-.88,.33,0);
    resistorShape(substitute,.74,0,1.02,false,paints.orange);
    writeSubstitute=label(substitute,-.88,.56,0,1.09,.30,{ink:'#114158'});
    label(substitute,.75,.223,.39,1.3,.23)('Rₜₕ');
    tag?.(substitute,()=>substitute.visible&&t(sourceModes[getState().model]),
      {priority:2,anchor:[0,.54,-.15]});
  }
  const setMode=equivalent?switchBlock('network-mode',3.00,-1.49,
    [['Chế độ đo','Output mode']],()=>dispatch({type:'mode'}),paints.teal):null;
  const chooseModel=equivalent?switchBlock('network-model',-2.62,1.91,
    [['Đổi bộ nguồn','Source model']],()=>dispatch({type:'model'}),paints.shell):null;
  const module=equivalent?groupAt(2.94,.17,-.40):null;
  let writeModule,loadCartridge,outputLink;
  if(module){
    box(module,paints.frame,[1.51,.16,.81],0,.09,0);
    const loadBody=groupAt(2.94,.18,-.40);
    resistorShape(loadBody,0,-.10,1.0,false,paints.orange);
    loadCartridge=loadBody;
    for(const x of [-.57,.57])cylinder(module,paints.terminal,.10,.18,x,.21,-.10);
    outputLink=box(module,paints.silver,[1.00,.071,.077],0,.28,-.10);
    writeModule=label(module,0,.191,.23,1.41,.28,{ink:'#bafeea'});
    tag?.(module,()=>{
      const state=getState();
      return state.mode==='load'?`Rₜ ${ohms(state.load)}`:t(terminalModes[state.mode]);
    },{priority:2,anchor:[0,.34,.04]});
  }

  const paintLeads=probes({clips:[{id:'red',cColor:'red',alt:true,xOrigin:-3.60,zOrigin:1.08},
    {id:'black',cColor:'blue',xOrigin:1.57,zOrigin:1.28}],
    positions:outProps,clipState:getState,connect(key,value){dispatch({type:'lead',key,value});}});
  for(const {x,z,tag:caption} of Object.values(outProps)){
    const anchor=groupAt(x,.24,z);
    tag?.(anchor,()=>getState().power?'':caption,{priority:4});
  }
  const activate=switchBlock('network-switch',-.63,1.89,
    [['Đóng nguồn','Power on'],['Ngắt nguồn','Power off']],()=>dispatch({type:'switch'}),paints.orange);
  const read=meter('network-read',2.96,1.94,['Số đo','Meter'],()=>dispatch({type:'read'}));
  const status=label(group,-2.54,.18,2.34,1.9,.21);
  const traceSegments=Array.from({length:36},()=>cylinder(panel,paints.copper,.029,1,0,0,0));
  const upright=vector(0,1,0);
  function paintTraces(state){
    const segments=[];
    function path(points){
      for(let i=1;i<points.length;i++)segments.push([points[i-1],points[i]]);
    }
    if(ladder){
      const n=practice.count(state);
      if(n){
        const end=-2.62+(n-1)*1.28;
        path([[-3.02,-.57],[-3.44,-.92],[-3.44,-1.93],[-3.31,-1.93]]);
        path([[-4.14,-.20],[-4.14,-.89],[end,-.89]]);
        for(let i=0;i<n;i++){
          const x=-2.88+i*1.28,tap=x+.26;
          path([[x+.27,-1.93],[tap,-1.70]]);
          path([[tap,-1.09],[tap,-.89]]);
          if(i<n-1)path([[x+.27,-1.93],[x+.85,-1.93]]);
        }
        path([[end,-1.93],[end,-.24],[-2.64,-.24],[-2.64,.53]]);
        path([[-3.44,-.85],[-.62,-.85],[-.62,.53]]);
      }
    }else if(mesh){
      path([[-3.65,-.45],[-3.65,-1.80],[3.60,-1.80],[3.60,-.45],[-3.65,-.45]]);
      path([[-.05,-1.8],[-.05,-.45]]);
      if(practice.fitted(state,'R1'))path([[-2.65,-.49],[-2.64,.53]]);
      if(practice.fitted(state,'RC'))path([[-.05,-.49],[-1.05,.53]]);
      if(practice.fitted(state,'R2'))path([[2.43,-.49],[.34,.53]]);
    }else if(equivalent){
      if(state.model==='original'){
        path([[-2.68,-1.72],[-2.68,-.40],[2.95,-.40]]);
        path([[.18,-1.72],[.18,-.40]]);
      }else{
        path([[-2.71,-1.37],[.59,-1.37],[2.96,-1.37],[2.96,-.40]]);
        if(state.model==='norton')path([[-2.71,-1.37],[-2.71,-.44],[2.96,-.44]]);
      }
      path([[2.96,-.40],[-2.64,-.20],[-2.64,.53]]);
    }else{
      path([[-3.49,-.47],[-3.49,-1.64],[3.39,-1.64],[3.39,-.47],[-3.49,-.47]]);
      if(practice.fitted(state,'R'))path([[-1.03,-.47],[-2.64,-.47],[-2.64,.53]]);
      if(practice.fitted(state,'E1'))path([[-.62,-1.64],[-.62,.53]]);
    }
    path([[3.55,-.35],[1.61,-.35],[1.61,.53]]);
    for(const [i,object] of traceSegments.entries()){
      const pair=segments[i];
      object.visible=Boolean(pair);
      if(!pair)continue;
      const [a,b]=pair.map(([x,z])=>vector(x,.065,z));
      const normal=b.clone().sub(a);
      object.position.copy(a).add(b).multiplyScalar(.5);
      object.scale.y=normal.length();
      object.quaternion.setFromUnitVectors(upright,normal.normalize());
    }
  }
  function paint(state){
    for(const [key,{dock,socket,part,moduleBase,display,value,z}] of parts){
      const fitted=practice.fitted(state,key);
      dock.visible=part.visible=!equivalent||state.model==='original';
      socket.material=fitted?paints.teal:paints.ink;
      if(moduleBase)moduleBase.material=fitted?paints.teal:paints.blue;
      part.position.y=fitted?.235:.36;
      part.position.z=z+(fitted?0:-.12);
      part.rotation.y=fitted?0:.05;
      display(value(state));
    }
    if(substitute){
      substitute.visible=state.model!=='original';
      writeSubstitute(state.model==='thevenin'?'Eₜₕ ±':'Iₙ ↑');
      writeModule(t(terminalModes[state.mode]));
      loadCartridge.visible=state.mode==='load';
      outputLink.visible=!loadCartridge.visible;
      outputLink.rotation.z=state.mode==='open'?.45:0;
      setMode(state.mode!=='load');
      chooseModel(state.model!=='original');
    }
    status(ladder?`${practice.count(state)} / 6`:t(['MẠCH DC','DC CIRCUIT']));
    paintTraces(state);
    paintLeads(state);
    activate(state.power);
    read(practice.readout(state,t));
  }
  return {paint,view:{position:[.55,8.0,10.5],target:[0,.48,0]}};
}
export const mountKirchhoffLoop3D=api=>mountInlineNetwork(api,kirchhoff_loopPractice);
export const mountTwoMeshes3D=api=>mountInlineNetwork(api,two_meshesPractice);
export const mountTheveninNorton3D=api=>mountInlineNetwork(api,thevenin_nortonPractice);
export const mountResistorLadder3D=api=>mountInlineNetwork(api,resistor_ladderPractice);
