import {observeCarnot} from './carnot-practice.js?v=105';
import {thermalTools,clamp} from './thermal-three-tools.js?v=122';

export function mountCarnot3D(context) {
  const {group,getState,dispatch,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,label,plate,piece,vessel,liquid,probe,display,text}=b;
  const act=(type,data)=>dispatch({type,...data});
  const fixed=(value,digits)=>value.toLocaleString(t(['vi-VN','en-US']),{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  });
  const gasY=1.42,gasZ=-.17,left=-1.67,railEnd=1.42;
  const sleeve=piece(-.22,gasY,gasZ);
  const sleeveMat=p.glass.clone();
  sleeveMat.opacity=.48;
  tube(sleeve,sleeveMat,.53,1.25,0,0,0,true).rotation.z=Math.PI/2;
  for(const x of [-.66,.66]){
    const rim=ring(sleeve,p.aluminum,.55,x,0,0);
    rim.rotation.set(0,Math.PI/2,0);
  }
  label(sleeve,text('Áo trao đổi nhiệt','Thermal jacket'),0,-.36,.515,1.31,.15,true);
  const bore=piece();
  rod(bore,p.frame,.33,[left-.084,gasY,gasZ],[left,gasY,gasZ]);
  const glass=tube(bore,p.glass,.416,3.46,left+1.73,gasY,gasZ,true);
  glass.rotation.z=Math.PI/2;
  const shade=p.water.clone();
  const gas=tube(bore,shade,.373,1.0,left+.17,gasY,gasZ);
  gas.rotation.z=Math.PI/2;
  for(const x of [-1.36,1.12]){
    box(group,p.frame,.16,.8,.55,x,.67,gasZ);
    box(group,p.aluminum,.42,.11,.73,x,.29,gasZ);
    ring(group,p.aluminum,.44,x,gasY,gasZ).rotation.set(0,Math.PI/2,0);
  }
  const railOrigin=-1.54;
  box(group,p.frame,3.60,.047,.17,.07,.94,.30);
  for(let index=0;index<=12;index++){
    const x=railOrigin+index*.25;
    box(group,p.aluminum,.018,index%3===0?.10:.052,.024,x,.992,.39);
  }
  const piston=piece(2.13,.66,.05);
  const pistonHead=tube(piston,p.aluminum,.345,.115,0,0,0);
  pistonHead.rotation.z=Math.PI/2;
  rod(piston,p.aluminum,.048,[.05,0,0],[.68,0,0]);
  rod(piston,p.frame,.095,[.69,-.25,0],[.69,.25,0]);
  rod(piston,p.brass,.075,[.69,0,-.29],[.69,0,.29]);
  const heads=probe(null,'p · V',-2.56,2.16,.01);
  const ports=piece(-1.04,2.22,gasZ);
  rod(ports,p.copper,.032,[0,-.38,0],[0,.06,0]);
  ring(ports,p.brass,.112,0,-.04,0);
  const stations=[
    {key:'hot',x:-2.72,color:p.red,label:text('Nguồn nóng','Hot reservoir'),field:'hotK'},
    {key:'cold',x:2.72,color:p.blue,label:text('Nguồn lạnh','Cold reservoir'),field:'coldK'}
  ].map(({x,key,color,label:caption,field})=>{
    const station=piece(x,.34,-.35);
    vessel(station,.53,0,.91,{lip:color});
    liquid(station,.49,color)(.06,.67);
    box(station,p.frame,1.13,.23,.19,0,.74,.52);
    label(station,caption,0,.74,.632,1.07,.17,true);
    rod(station,p.aluminum,.036,[.05,.09,.37],[.37,.61,.42]);
    const link=rod(group,color,.046,[x,.47,-.07],[key==='hot'?-.86:.49,1.05,-.09]);
    const reading=display(key==='hot'?'Tₕ':'T꜀',x,1.84,.61,station,1.17,2);
    const attach=()=>act('link',{link:getState().link===key?'open':key});
    b.install(station,'carnot:'+key,()=>[-.18,1.36],attach,
      ()=>station.position.set(x,.34,-.35),()=>act('placement'),.91);
    return {key,field,link,reading};
  });
  const mat=piece(-.5,.49,1.35);
  box(mat,p.frame,1.16,.35,.37,0,0,0);
  for(let index=0;index<4;index++)box(mat,p.brass,.052,.38,.40,-.40+index*.27,0,0);
  label(mat,text('Cách nhiệt','Insulation'),0,.01,.204,1.11,.146,true);
  b.install(mat,'carnot:insulation',()=>[-.18,1.36],()=>act('link',{
    link:getState().link==='insulated'?'open':'insulated'
  }),()=>mat.position.set(-.5,.49,1.35),()=>act('placement'),.92);
  const read=plate('carnot:read',2.65,.58,1.37,'Chốt số đo','Read cycle',()=>act('sample'),1.40);
  plate('carnot:reset',-2.65,.58,1.38,'Chu trình mới','New cycle',()=>act('cycle-reset'),1.40,p.blue);
  const temp=display('T',-.82,3.02,.58,null,1.13);
  const volume=display('V',.52,3.02,.58,null,1.24);
  const pressure=display('p',1.91,3.02,.58,null,1.37);
  const step=display(text('Hành trình','Stroke'),.54,2.37,.77,piston,1.43,3);
  const energy=display('W · η',1.93,2.37,.76,null,1.30);
  let movedTo=null;
  b.install(heads.node,'carnot:gauges',()=>getState().gauges?[-2.56,2.16]:[-1.04,2.44],
    ()=>act('fit',{part:'gauges'}),()=>paint(getState()),()=>act('placement',{part:'gauges'}),.65);
  b.move(piston,'carnot:piston',{
    tap(){if(!getState().piston)act('fit',{part:'piston'});},
    preview(delta,start) {
      if(!getState().piston){
        piston.position.copy(start).add(delta);
      }else{
        movedTo=clamp(start.x+delta.x,left+.16,railEnd);
        paint(getState());
      }
    },
    release(delta,start) {
      movedTo=null;
      if(!getState().piston){
        if(Math.abs(start.y+delta.y-gasY)<.68 && start.x+delta.x<1.04)act('fit',{part:'piston'});
        else act('placement',{part:'piston'});
      }else if(Math.abs(delta.x)>.14){
        act('stroke',{direction:delta.x>0?'expand':'compress'});
      }
    },
    paint(){movedTo=null;paint(getState());}
  });
  tag?.(mat,text('Cách nhiệt','Insulation'),{priority:3,anchor:[0,.27,0]});
  function paint(state) {
    const observed=observeCarnot(state);
    const {current,corners,workJ,efficiencyPercent}=observed;
    const position=left+.42+(railEnd-left-.42)*Math.log(current.volumeL)/Math.log(corners[2].volumeL);
    piston.position.set(...(state.piston?[movedTo??position,gasY,gasZ]:[1.96,.82,.45]));
    heads.node.position.set(...(state.gauges?[-1.04,2.44,gasZ]:[-2.56,2.16,.01]));
    gas.visible=state.piston;
    if(state.piston){
      const edge=(movedTo??position)-.055;
      gas.position.x=(left+edge)/2;
      gas.scale.y=edge-left;
    }
    shade.color.copy(p.blue.color).lerp(p.red.color,clamp((current.temperatureK-state.coldK)/(state.hotK-state.coldK),0,1)*.70);
    sleeve.visible=state.link!=='open';
    sleeveMat.color.copy(state.link==='hot'?p.red.color:state.link==='cold'?p.blue.color:p.amber.color);
    for(const {key,field,link,reading} of stations){
      link.visible=state.link===key;
      reading(state[field]+' K');
    }
    temp(state.piston&&state.gauges?fixed(current.temperatureK,0)+' K':'—');
    pressure(state.piston&&state.gauges?fixed(current.pressureKPa,2)+' kPa':'—');
    volume(state.piston&&state.gauges?fixed(current.volumeL,3)+' L':'—');
    step(state.step+'/4');
    energy(state.step===4?fixed(workJ,2)+' J · '+fixed(efficiencyPercent,2)+'%':'—');
    read.material=state.step===4?p.green:p.teal;
  }
  return {paint,view:{position:[.55,5.30,11.20],target:[0,1.62,.15]}};
}
