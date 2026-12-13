import {observeAdiabatic} from './adiabatic-practice.js?v=105';
import {thermalTools,clamp} from './thermal-three-tools.js?v=122';

export function mountAdiabatic3D(context) {
  const {group,getState,dispatch,register,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,piece,label,digits,plate,probe,dial,text}=b;
  const act=(type,value)=>dispatch(value===undefined?{type}:{type,value});
  const locale=t(['vi-VN','en-US']);
  const format=(value,decimals)=>value.toLocaleString(locale,{
    minimumFractionDigits:decimals,maximumFractionDigits:decimals
  });
  const left=-1.76,full=3.63,cy=1.33,cz=-.15;
  const edge=ratioTenths=>left+full*10/ratioTenths;
  const mountPiston=[2.42,.87,.60],parkJacket=[-1.53,.58,1.22],parkProbe=[-2.85,2.06,.07];
  const jacketFit=[-.80,cy,cz],probeFit=[-.65,2.11,cz];

  tube(group,p.glass,.47,full,left+full/2,cy,cz,true).rotation.z=Math.PI/2;
  tube(group,p.aluminum,.49,.12,left-.02,cy,cz).rotation.z=Math.PI/2;
  for(const x of [left,edge(10)])ring(group,p.aluminum,.485,x,cy,cz).rotation.set(0,Math.PI/2,0);
  for(const x of [left+.22,edge(10)-.18]){
    box(group,p.frame,.16,.68,.44,x,.59,cz);
    box(group,p.aluminum,.46,.09,.72,x,.255,cz);
  }
  const gasMaterial=p.water.clone();
  const gas=tube(group,gasMaterial,.407,full,left+full/2,cy,cz);
  gas.rotation.z=Math.PI/2;
  const rulerY=.87,rulerZ=.46;
  box(group,p.frame,full+.23,.23,.095,left+full/2,rulerY,rulerZ);
  for(let quarter=3;quarter<=12;quarter++){
    const volume=quarter/4,x=left+full*volume/3;
    const marked=quarter%4===0||quarter===3;
    const graduation=box(group,p.aluminum,.018,marked?.088:.047,.012,x,rulerY+.051,rulerZ+.056);
    if(quarter===3)register(graduation,{id:'adiabatic:limit'});
    if(marked)label(group,String(volume)+' L',x,rulerY-.052,rulerZ+.057,.30,.083,true);
  }
  const piston=piece(...mountPiston);
  tube(piston,p.aluminum,.407,.12,0,0,0).rotation.z=Math.PI/2;
  rod(piston,p.aluminum,.048,[.05,0,0],[.61,0,0]);
  rod(piston,p.frame,.095,[.66,-.22,0],[.66,.22,0]);
  rod(piston,p.brass,.078,[.66,0,-.29],[.66,0,.29]);
  box(group,p.frame,.39,.20,.55,2.54,.36,.57);
  box(group,p.aluminum,.22,.26,.42,2.46,.53,.57);

  const jacket=piece(...parkJacket);
  const jacketMat=b.transparent(0xffaa4c,.51);
  tube(jacket,jacketMat,.54,1.48,0,0,0,true).rotation.z=Math.PI/2;
  for(const x of [-.75,.75])ring(jacket,p.brass,.55,x,0,0).rotation.set(0,Math.PI/2,0);
  for(const x of [-.43,-.18,.07,.32,.57]){
    const rib=ring(jacket,p.amber,.552,x,0,0);
    rib.rotation.set(0,Math.PI/2,0);
    rib.scale.z*=.6;
  }
  label(jacket,text('Áo cách nhiệt','Insulation'),0,0,.558,1.29,.16,true);

  const sensor=probe(null,'p · T',...parkProbe);
  ring(group,p.brass,.071,probeFit[0],1.81,cz);
  rod(group,p.copper,.045,[probeFit[0],1.72,cz],[probeFit[0],1.89,cz]);
  rod(group,p.copper,.044,[left-.08,cy,cz],[-2.56,cy,cz]);
  rod(group,p.copper,.044,[-2.56,cy,cz],[-2.56,.78,.52]);
  const valve=dial('adiabatic:valve',text('Van khí','Gas valve'),-2.49,1.42,.14,()=>act('seal'),p.copper);
  const supply=piece(-2.82,.65,1.09);
  tube(supply,p.blue,.27,.56,0,0,0);
  tube(supply,p.aluminum,.11,.17,0,.33,0);
  rod(supply,p.frame,.048,[0,.38,.03],[.26,.36,.06]);
  label(supply,text('Bình khí','Gas supply'),0,0,.275,.76,.16,true);
  b.tap(supply,'adiabatic:charge',()=>act('charge'));

  for(const x of [-1.35,1.35]){
    box(group,p.aluminum,.48,.13,.58,x,.29,-.82);
    box(group,p.frame,.105,2.38,.15,x,1.52,-.82);
  }
  box(group,p.frame,4.83,.16,.16,0,2.65,-.41);
  const indicators=[
    {name:'T',x:-1.72,key:'finalK',decimals:1,unit:' K'},
    {name:'p',x:-.02,key:'pressureKPa',decimals:2,unit:' kPa'},
    {name:'V',x:1.68,key:'finalVolumeL',decimals:3,unit:' L'}
  ].map(({name,x,key,decimals,unit})=>{
    box(group,p.frame,.19,.15,.74,x,2.65,-.05);
    box(group,p.frame,1.57,.47,.17,x,2.72,.48);
    label(group,name,x,2.83,.573,1.37,.116,true);
    const draw=digits(group,x,2.658,.577,1.39,.195,true,name);
    return {key,decimals,unit,draw};
  });
  const read=plate('adiabatic:read',2.65,.42,1.79,'Đọc số đo','Read gauges',()=>act('sample'),1.43,p.teal);
  plate('adiabatic:reset',.08,.42,1.79,'Đặt lại','Reset',()=>act('reset'),1.08,p.blue);

  let movingRatio;
  const setupComplete=state=>state.charged&&state.sealed&&state.jacket;
  function compressionFrom(delta,start) {
    const position=clamp(start.x+delta.x,edge(40),edge(10));
    return Math.round(10*full/(position-left));
  }
  function finishDrag() {
    movingRatio=undefined;
    paint(getState());
  }
  b.move(piston,'adiabatic:piston',{
    tap(){if(!getState().piston)act('piston');},
    preview(delta,start){
      const state=getState();
      if(!state.piston) {
        piston.position.copy(start).add(delta);
      } else if(setupComplete(state)) {
        movingRatio=compressionFrom(delta,start);
        paint(state);
      }
    },
    release(delta,start){
      const state=getState();
      if(state.piston) {
        act('ratio',compressionFrom(delta,start));
      } else if(Math.hypot(start.x+delta.x-edge(10),start.y+delta.y-cy)<.72) {
        act('piston');
      } else {
        act('placement');
      }
    },
    paint:finishDrag
  });
  b.install(jacket,'adiabatic:jacket',()=>getState().jacket?parkJacket:jacketFit,
    ()=>act('jacket'),()=>paint(getState()),()=>act('placement'),.74);
  b.install(sensor.node,'adiabatic:probe',()=>getState().probe?parkProbe:probeFit,
    ()=>act('probe'),()=>paint(getState()),()=>act('placement'),.64);
  tag?.(piston,()=>getState().piston
    ?text('Pít-tông','Piston')+' · '+format((movingRatio??getState().ratioTenths)/10,1)+'×'
    :text('Pít-tông rời','Piston'),{priority:1,anchor:[.52,.26,0]});

  function paint(state) {
    const ratioTenths=movingRatio??state.ratioTenths;
    const values=observeAdiabatic({...state,ratioTenths});
    piston.position.set(...(state.piston?[edge(ratioTenths),cy,cz]:mountPiston));
    jacket.position.set(...(state.jacket?jacketFit:parkJacket));
    sensor.node.position.set(...(state.probe?probeFit:parkProbe));
    gas.visible=state.charged;
    gas.position.x=(left+edge(ratioTenths))/2;
    gas.scale.y=edge(ratioTenths)-left;
    gasMaterial.color.copy(p.blue.color).lerp(p.red.color,(ratioTenths-10)/30*.77);
    valve.knob.rotation.z=state.sealed?Math.PI/2:0;
    read.material=state.sampled?p.green:p.teal;
    for(const {key,decimals,unit,draw} of indicators){
      draw(state.probe&&state.charged?format(values[key],decimals)+unit:'—');
    }
  }
  return {paint,view:{position:[.53,5.1,11.1],target:[0,1.39,.21]}};
}
