import {thermalTools,benchView,clamp} from './thermal-three-tools.js?v=122';
import {evaluateIsochoricPractice} from './isochoric-practice.js?v=104';
import {evaluateIsobaricPractice} from './isobaric-practice.js?v=104';
import {evaluateFirstLawPractice} from './first-law-practice.js?v=104';

const baths=[278,293,313,333,353];
const bathColors=[0x28a6dd,0x45a7af,0xe6ae47,0xe5873d,0xd05647];
const fixed=(value,digits,t)=>value.toLocaleString(t(['vi-VN','en-US']),{
  minimumFractionDigits:digits,maximumFractionDigits:digits
});

export function mountIsochoric3D(context) {
  const {getState,dispatch,t,tag}=context;
  const b=thermalTools(context);
  const {p,tube,label,piece,plate,dial,display,probe,vessel,liquid,text}=b;
  const action=(type,extra)=>dispatch({type,...extra});
  const chamber=piece(0,0,-.06);
  tube(chamber,p.aluminum,.92,1.18,0,1.28,0);
  tube(chamber,p.frame,.98,.17,0,1.94,0);
  tube(chamber,p.frame,.98,.19,0,.68,0);
  label(chamber,text('Buồng cứng 4,00 L','Rigid chamber 4.00 L'),0,1.47,.925,1.62,.25);
  const waterTank=piece(0,.23,-.06);
  vessel(waterTank,1.23,.13,1.18);
  const waterColor=p.water.clone();
  const water=liquid(waterTank,1.18,waterColor);
  const closedLamp=tube(chamber,p.green,.09,.07,0,1.75,.929);
  closedLamp.rotation.x=Math.PI/2;
  const valve=dial('iso:valve',text('Van nạp','Charging valve'),0,1.18,1.015,()=>action('toggle-valve'));
  tag?.(valve.node,()=>getState().sealMK===null?text('Van mở','Valve open'):text('Van khóa','Valve closed'),{priority:2});
  const sensors=[
    {key:'thermometer',name:'T',rest:-2.48,port:-.57,unit:' K'},
    {key:'pressureGauge',name:'p',rest:2.39,port:.57,unit:' kPa'}
  ].map(({key,name,rest,port,unit})=>{
    const piece=probe(null,name,rest,1.19,.02);
    const position=()=>getState()[key]?[port,2.34]:[rest,1.19];
    const out=display(name,rest,1.81,.82,piece.node,1.37,3);
    b.install(piece.node,'iso:'+key,()=>getState()[key]?[rest,1.19]:[port,2.34],
      ()=>action('toggle-instrument',{instrument:key}),()=>paint(getState()),()=>action('wrong-drop'));
    return {key,node:piece.node,position,out,unit};
  });
  for(const [index,k] of baths.entries()){
    const x=(index-2)*1.15;
    const cup=piece(x,.29,1.64);
    vessel(cup,.35,.02,.46);
    const fillColor=p.water.clone();
    fillColor.color.setHex(bathColors[index]);
    liquid(cup,.31,fillColor)(.06,.34);
    label(cup,k+' K',0,.22,.365,.67,.18,true);
    b.install(cup,'iso:bath:'+k,()=>[0,.40],()=>action('insert-bath',{bathK:k}),
      ()=>cup.position.set(x,.29,1.64),()=>action('wrong-drop'),1.30);
  }
  plate('iso:seal',-2.67,2.37,.88,'Kiểm tra độ kín','Test seal',()=>action('verify-seal'),1.38,p.blue);
  plate('iso:sample',2.67,2.37,.88,'Đọc T và p','Read T and p',()=>action('sample'),1.38);
  function paint(state) {
    const observed=evaluateIsochoricPractice(state);
    waterTank.visible=state.bathK!==null;
    waterColor.color.setHex(bathColors[baths.indexOf(state.bathK)]??bathColors[1]);
    water(.18,1.08);
    closedLamp.visible=state.verified;
    valve.knob.material=state.sealMK===null?p.brass:p.green;
    for(const sensor of sensors){
      const [x,y]=sensor.position();
      sensor.node.position.set(x,y,.02);
      const value=sensor.key==='thermometer'?observed?.temperatureK:observed?.pressurePa/1000;
      sensor.out(state[sensor.key]&&Number.isFinite(value)?fixed(value,1,t)+sensor.unit:'—');
    }
  }
  return {paint,view:benchView};
}

function pistonCylinder(context,b) {
  const {group}=context;
  const {p,box,tube,ring,piece,liquid,vessel,ruler}=b;
  const cylinder=piece(0,0,-.04);
  const bottom=.45,top=2.65;
  vessel(cylinder,.79,bottom,top);
  box(group,p.frame,2.31,.18,1.69,0,.31,-.04);
  const shade=p.water.clone();
  const gas=liquid(cylinder,.75,shade);
  const piston=piece(0,2,.0);
  const cap=tube(piston,p.aluminum,.765,.15,0,0,0);
  tube(piston,p.frame,.14,.34,0,.22,0);
  tube(piston,p.brass,.43,.15,0,.41,0);
  ruler(.99,bottom+.15,.56,[0,5,10,15,20],.43,'L');
  const jacket=piece(0,.71,-.04);
  const jacketColor=p.glass.clone();
  tube(jacket,jacketColor,.87,.57,0,0,0,true);
  ring(jacket,p.aluminum,.89,0,.29,0);
  ring(jacket,p.aluminum,.89,0,-.29,0);
  function paint(state,observation) {
    const level=state.piston ? bottom+.15+clamp(observation?.volumeL??4,0,20)*.086 : bottom;
    piston.position.set(state.piston?0:2.53,state.piston?level:.64,.05);
    gas(bottom+.015,observation?level-.055:bottom);
    shade.color.setHex(observation?.temperatureK>315?0xefa450:0x56bbd9);
  }
  return {piston,cap,jacket,jacketColor,paint};
}

export function mountIsobaric3D(context) {
  const {group,getState,dispatch,apparatus,t}=context;
  const b=thermalTools(context);
  const {p,tube,piece,plate,tap,probe,dial,display,text}=b;
  const action=(type,extra)=>dispatch({type,...extra});
  const cylinder=pistonCylinder(context,b);
  b.install(cylinder.piston,'isobaric:piston',()=>getState().piston?[2.53,.64]:[0,.94],
    ()=>action('piston'),()=>paint(getState()),()=>action('wrong-drop'),1.15);
  const therm=probe(null,'T',-2.52,.84,.1);
  b.install(therm.node,'isobaric:thermometer',()=>getState().thermometer?[-2.52,.84]:[-.69,1.09],
    ()=>action('thermometer'),()=>paint(getState()),()=>action('wrong-drop'));
  dial('isobaric:charge',text('Nạp khí','Charge gas'),-2.65,.57,1.34,
    ()=>action('charge',{charge:apparatus.getCharge()}));
  const weight=piece(2.58,1.78,.25);
  tube(weight,p.frame,.27,.32,0,0,0);
  tube(weight,p.brass,.28,.065,0,.13,0);
  const weightLabel=display(text('Tải','Load'),2.54,2.49,.65,weight,1.40,2);
  const installedWeight=tube(group,p.frame,.40,.16,0,1,.03);
  b.install(weight,'isobaric:weight',()=>[0,cylinder.piston.position.y+.41],
    ()=>action('load',{step:apparatus.getWeight()}),()=>weight.position.set(2.58,1.78,.25),
    ()=>action('wrong-drop'),.78);
  tap(installedWeight,'isobaric:remove',()=>action('load',{step:-apparatus.getWeight()}));
  const latch=dial('isobaric:latch',text('Chốt','Latch'),1.48,.59,.76,()=>action('latch'));
  const heatDial=dial('isobaric:jacket',text('Áo nhiệt','Jacket'),-.16,.59,1.41,()=>{
    const temperature=apparatus.getSetpoint();
    if(getState().jacketK===temperature)action('disconnect');
    else action('jacket',{temperature});
  },p.red);
  const T=display('T',-2.38,2.00,.60,therm.node,1.37,3);
  const V=display('V',1.80,1.70,.65,cylinder.cap,1.20,3);
  const pressure=display('p',-1.85,2.54,.6,null,1.21);
  plate('isobaric:sample',2.55,.44,1.43,'Đọc T và V','Read T and V',()=>action('sample'),1.39);
  function paint(state) {
    const observed=evaluateIsobaricPractice(state);
    cylinder.paint(state,observed);
    therm.node.position.set(state.thermometer?-.68:-2.52,state.thermometer?1.16:.84,.10);
    cylinder.jacket.visible=state.jacketK!==null;
    cylinder.jacketColor.color.setHex(state.jacketK>300?0xf7ab58:0x79d6ef);
    heatDial.knob.material=state.jacketK===null?p.red:p.green;
    latch.knob.material=state.latch?p.red:p.brass;
    installedWeight.visible=state.piston&&state.load>0;
    installedWeight.position.y=cylinder.piston.position.y+.44+state.load/200;
    installedWeight.scale.y=.14+state.load/100;
    T(state.thermometer&&observed?fixed(observed.temperatureK,1,t)+' K':'—');
    V(observed?fixed(observed.volumeL,2,t)+' L':'—');
    pressure(observed?fixed(observed.pressureKPa,1,t)+' kPa':'—');
    weightLabel(state.load*50+' N');
  }
  return {paint,view:benchView};
}

export function mountFirstLaw3D(context) {
  const {getState,dispatch,apparatus,t}=context;
  const b=thermalTools(context);
  const {p,piece,box,plate,probe,dial,display,text}=b;
  const action=(type,extra)=>dispatch({type,...extra});
  const cylinder=pistonCylinder(context,b);
  const thermometer=probe(null,'T',-2.5,1.08,.12);
  b.install(thermometer.node,'firstlaw:probe',()=>getState().probe?[-2.5,1.08]:[-.69,1.09],
    ()=>action('probe'),()=>paint(getState()),()=>action('wrong-drop'));
  dial('firstlaw:charge',text('Nạp khí','Charge gas'),-2.66,.59,1.32,()=>action('charge',{amount:apparatus.getCharge()}));
  const latch=dial('firstlaw:latch',text('Chốt','Latch'),1.34,.62,.78,()=>action('latch'));
  const hot=plate('firstlaw:hot',-2.20,1.60,.68,'Áo nóng','Hot jacket',
    ()=>action('jacket',{mode:getState().jacket==='hot'?null:'hot'}),1.24,p.red);
  const cold=plate('firstlaw:cold',-2.20,2.06,.68,'Áo lạnh','Cold jacket',
    ()=>action('jacket',{mode:getState().jacket==='cold'?null:'cold'}),1.24,p.blue);
  plate('firstlaw:heat',-.51,.52,1.31,'Truyền Q','Transfer Q',()=>action('heat',{joules:apparatus.getPulse()}),1.26,p.amber);
  plate('firstlaw:sample',2.52,.50,1.31,'Đọc số đo','Read measurements',()=>action('sample'),1.50);
  const T=display('T',-1.71,2.57,.64,thermometer.node,1.26,3);
  const V=display('V',1.62,2.43,.64,cylinder.cap,1.17,2);
  const ledger=display('Q · A · ΔU',2.43,1.67,.81,hot,2.18,3);
  b.move(cylinder.piston,'firstlaw:piston',{
    preview(delta,start) {
      if(!getState().piston)cylinder.piston.position.copy(start).add(delta);
    },
    release(delta,start) {
      if(!getState().piston){
        if(Math.abs(start.x+delta.x)<.82)action('piston');
        else action('wrong-drop');
      } else if(Math.abs(delta.y)>.13){
        action('work',{joules:(delta.y<0?1:-1)*apparatus.getPulse()});
      }
    },
    tap(){if(!getState().piston)action('piston');},
    paint:()=>paint(getState())
  });
  const shelf=piece(2.57,.26,0);
  box(shelf,p.dark,1.11,.09,1.02,0,0,0);
  function paint(state) {
    const result=evaluateFirstLawPractice(state);
    cylinder.paint(state,result);
    thermometer.node.position.set(state.probe?-.68:-2.5,state.probe?1.15:1.08,.12);
    cylinder.jacket.visible=state.jacket!==null;
    cylinder.jacketColor.color.setHex(state.jacket==='hot'?0xf7ab58:0x79d6ef);
    hot.material=state.jacket==='hot'?p.green:p.red;
    cold.material=state.jacket==='cold'?p.green:p.blue;
    latch.knob.material=state.latch?p.red:p.brass;
    T(state.probe&&result?fixed(result.temperatureK,1,t)+' K':'—');
    V(result?fixed(result.volumeL,2,t)+' L':'—');
    ledger(result?[result.heatJ,result.workOnJ,result.deltaUJ].map(value=>fixed(value,0,t)).join(' · ')+' J':'—');
  }
  return {paint,view:benchView};
}
