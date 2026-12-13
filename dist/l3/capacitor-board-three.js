import {workshop} from './electrical-instruments-three.js?v=123';
import {capacitor_seriesPractice,capacitor_parallelPractice,charge_sharingPractice,leads} from './capacitor-board-practice.js?v=111';

function mountCapacitors(api,id){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,material,vector,box,cylinder,groupAt,place,label,rack,meter,switchBlock,probes}=workshop(api);
  const sharing=id==='charge_sharing',series=id==='capacitor_series';
  const practice=sharing?charge_sharingPractice:series?capacitor_seriesPractice:capacitor_parallelPractice;
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
  const scale={position:[1.25,6.8,10],target:[0,.64,0]};
  const lamp=material(0x2ab386,{emissive:0x16a762,emissiveIntensity:.24});
  rack();
  function piece(key,index,x){
    const body=groupAt(x,.26,-1.42);
    box(body,paints.ink,[1.37,.16,1.10],0,.08,0);
    cylinder(body,index===1?paints.blue:paints.orange,.47,.83,0,.57,0);
    cylinder(body,paints.silver,.478,.075,0,1.024,0);
    for(const d of [-1,1])cylinder(body,d===-1?paints.red:paints.ink,.067,.12,d*.17,1.12,0);
    const led=place(new THREE.SphereGeometry(.083,16,11),lamp,body,.39,1.10,.08);
    const title=label(body,0,.425,.479,.87,.27,{tilt:0,ink:'#edf6fc',size:.66});
    register(body,{id:'cap-fit-'+key,up:()=>dispatch({type:'fit',part:key})});
    tag?.(body,()=>{
      const s=getState(), value=fmt.format(s['c'+index]);
      return (index===1?'C₁':'C₂')+' · '+value+' µF';
    },{priority:2,anchor:[0,.79,.38]});
    return state=>{
      body.position.z=state[key]?-1.30:-1.62;
      body.position.y=state[key]?.32:.21;
      led.visible=state[key]&&state.phase!=='off';
      title((index===1?'C₁':'C₂')+' '+fmt.format(state['c'+index])+' µF');
    };
  }
  const bodies=[piece('first',1,-1.55),piece('second',2,1.10)];
  const terminalPosition={P:{x:-2.73,z:.58,tag:'+'},N:{x:1.46,z:.90,tag:'−'},...(series?{M:{x:-.26,z:.58,tag:'M'}}:{})};
  const wireX=[-2.65,-1.31,.67,2.27],wireColors=['red','blue','orange','purple'];
  const paintLeads=probes({
    clips:leads.map((id,index)=>({id,cColor:wireColors[index],alt:index<2,xOrigin:wireX[index],zOrigin:-.22})),
    positions:terminalPosition,clipState:()=>getState().wiring,
    connect(lead,port){dispatch({type:'wire',lead,port});},
  });
  for(const [i,x] of wireX.entries()){
    label(group,x,.167,-.69,1.12,.19,{ink:'#c7eaf2'})(i<2?(i===0?'C₁ +':'C₁ −'):(i===2?'C₂ +':'C₂ −'));
  }
  const actions=sharing?[
    ['charge',-3.10,1.89,['Nạp riêng','Charge']],
    ['isolate',-1.40,1.89,['Ngắt nguồn','Isolate']],
    ['equalize',.30,1.89,['Cân bằng','Equalize']],
    ['reset',3.39,-1.51,['Lượt mới','New trial']],
  ]:[
    ['power',-3.06,1.89,['Nguồn','Power']],
    ['reset',-.96,1.89,['Lượt mới','New trial']],
  ];
  const keys=actions.map(([kind,x,z,name])=>switchBlock('cap-board-'+kind,x,z,[name],
    ()=>dispatch({type:kind}),kind==='power'||kind==='equalize'?paints.teal:paints.shell));
  const gauge=sharing?['Điện áp chung','Final voltage']:['Điện dung hệ','Capacitance'];
  const display=meter('cap-board-read',2.98,1.88,gauge,()=>dispatch({type:'read'}));
  const supplyLabel=label(group,3.06,.208,-.84,1.52,.32,{ink:'#e4f6ff'});
  if(!sharing){
    const cell=groupAt(3.27,.35,-.91);
    box(cell,paints.ink,[.85,.50,.89],0,0,0);
    const dial=cylinder(cell,paints.orange,.28,.20,0,.33,0);
    box(dial,paints.shell,[.025,.027,.34],0,.109,0);
    const plane=new THREE.Plane(vector(0,1,0),-.79);
    let start=0,old=0;
    register(dial,{id:'cap-board-voltage',plane,down(point){start=point.x;old=getState().voltage;},
      up(point,{moved}){
        if(moved){
          const change=Math.round((point.x-start)*20);
          dispatch({type:'field',key:'voltage',value:Math.max(0,Math.min(old+change,48))});
        }
      }});
    tag?.(dial,()=>t(['Nguồn','Supply'])+' · '+fmt.format(getState().voltage/2)+' V');
  }
  function paint(state){
    bodies.forEach(part=>part(state));
    paintLeads(state.wiring);
    keys.forEach((panel,index)=>{
      const action=actions[index][0], phases={power:'live',charge:'charged',isolate:'isolated',equalize:'equalized'};
      panel(state.phase===phases[action]);
    });
    supplyLabel(sharing?fmt.format(state.u1/2)+' V / '+fmt.format(state.u2/2)+' V':fmt.format(state.voltage/2)+' V');
    const row=practice.measure(state);
    display(row?fmt.format(sharing?row.finalV:row.capacityUF)+(sharing?' V':' µF'):'—');
  }
  return {paint,view:scale};
}

export const mountCapacitorSeries3D=api=>mountCapacitors(api,'capacitor_series');
export const mountCapacitorParallel3D=api=>mountCapacitors(api,'capacitor_parallel');
export const mountChargeSharing3D=api=>mountCapacitors(api,'charge_sharing');
