import {workshop} from './electrical-instruments-three.js?v=123';
import {capacitor_platePractice,capacitor_forcePractice,dielectricPractice,isolated_dielectricPractice,layered_dielectricPractice,
  plateCells,partLabels} from './plate-cell-practice.js?v=112';

const practices={capacitor_plate:capacitor_platePractice,capacitor_force:capacitor_forcePractice,
  dielectric:dielectricPractice,isolated_dielectric:isolated_dielectricPractice,layered_dielectric:layered_dielectricPractice};
const bound=(v,min,max)=>Math.max(min,Math.min(max,v));

function mountPlateCell(api,id){
  const {getState,dispatch,tag}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,material,rack,meter,switchBlock,label}=workshop(api);
  const {kind,fields,columns}=plateCells[id], practice=practices[id];
  const force=kind==='force',isolated=kind==='isolated',layers=kind==='layers',hasSheet=kind==='insert'||isolated||layers;
  const position={position:[2.6,6.9,10.3],target:[0,.76,.03]};
  const result=columns[1],num=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const left=-2.02,depth=-.51,height=1.39;
  const gapPlace=ticks=>left+.97+ticks*.055;
  const gapValue=s=>s.gap??29;
  const part=id=>({type:'part',key:id});
  rack();
  for(const rail of [depth-.48,depth+.48])box(group,paints.silver,[5.50,.10,.097],-.57,.248,rail);
  for(let i=1;i<=10;i++)box(group,paints.frame,[.027,.029,i%5===0?.27:.16],gapPlace(i*5),.166,.36);
  function plate(first){
    const id=first?'first':'second';
    const node=groupAt(first?-3.14:1.75,.24,depth);
    box(node,paints.ink,[.74,.22,.86],0,.08,0);
    cylinder(node,paints.silver,.068,.83,0,.59,0);
    const panel=box(node,first?paints.orange:paints.silver,[.14,1.54,1.18],0,1.05,0);
    const style=first?paints.red:paints.blue;
    const status=cylinder(node,style,.078,.069,0,.24,.35);
    const grip=box(node,first?paints.orange:paints.teal,[.52,.20,.29],0,.26,.57);
    let preview=null,dragShift=0;
    const plane=new THREE.Plane(vector(0,1,0),-.50);
    const fromPoint=point=>bound(Math.round((point.x-dragShift-left-.97)/.055),fields.gap.min,fields.gap.max);
    function clear(){preview=null;paint(getState());}
    register(grip,{id:'plate-'+id,plane,down(point){dragShift=point.x-node.position.x;},
      move(point){
        if(!first&&fields.gap&&getState()[id]){
          preview=fromPoint(point);
          paint({...getState(),gap:preview,sampled:false});
        }
      },
      cancel:clear,
      up(point,{moved}){
        if(moved&&!first&&fields.gap&&getState()[id])dispatch({type:'field',key:'gap',value:fromPoint(point)});
        else if(!moved)dispatch(part(id));
        clear();
      },
    });
    tag?.(node,()=>{
      const s=getState();
      if(first)return fields.area?t(['Diện tích','Plate area'])+' · '+num.format(s.area)+' cm²':t(partLabels[id]);
      return fields.gap?t(['Khe','Gap'])+' · '+num.format((preview??s.gap)/10)+' mm':t(partLabels[id]);
    },{priority:1,anchor:[0,.83,.38]});
    return (state,lit)=>{
      const ratio=Math.sqrt((state.area??100)/100);
      node.position.set(state[id]?first?left:gapPlace(gapValue(state)):first?-3.12:1.63,.24,state[id]?depth:-1.57);
      panel.scale.set(.14,1.37+.20*ratio,1.04+.26*ratio);
      panel.position.y=1.06;
      status.visible=state[id]&&lit;
    };
  }
  const plates=[plate(true),plate(false)];
  const detector=groupAt(2.97,.21,-1.57);
  box(detector,paints.ink,[1.02,.55,.87],0,.31,0);
  box(detector,paints.teal,[.87,.44,.14],0,.34,.409);
  const nose=cylinder(detector,paints.silver,.069,.55,-.65,.48,0);
  nose.rotation.z=Math.PI/2;
  register(detector,{id:'plate-sensor',up:()=>dispatch(part('sensor'))});
  tag?.(detector,()=>t(force?['Cảm biến lực','Load cell']:['Bộ đo','Instrument']),{anchor:[0,.52,.32]});
  function sheet(key,first){
    const foil=groupAt(first?.79:2.23,.24,-1.84);
    const color=material(first?0x4cbad1:0x9e83d4,{opacity:.63,transparent:true,depthWrite:false});
    const slab=box(foil,color,[.24,1.50,1.10],0,.94,0);
    box(foil,first?paints.teal:paints.purple,[.46,.25,.47],0,.24,.55);
    register(foil,{id:'plate-'+key,up:()=>dispatch(part(key))});
    tag?.(foil,()=>{
      const s=getState();
      if(!s[key])return t(partLabels[key]);
      const k=layers&&first?2:s.dielectric/10;
      return 'κ · '+num.format(k);
    },{priority:1,anchor:[0,1.08,.35]});
    return s=>{
      if(!s[key]){
        foil.position.set(first?.79:2.21,.24,-1.84);slab.scale.x=.24;return;
      }
      const fraction=layers?s.fraction/100:1;
      const start=left+.12,end=gapPlace(gapValue(s))-.12,base=end-start;
      const offset=first?0:base*fraction,span=base*(first?fraction:1-fraction);
      foil.position.set(start+offset+span/2,.27,depth);
      slab.scale.x=span*.97;
    };
  }
  const sheets=hasSheet?[sheet('sheet',true),...(layers?[sheet('extra',false)]:[])]:[];
  const power=switchBlock('plate-power',-3.04,1.88,isolated?
    [['Nạp trước','Charge'],['Đang nối','Supply on']]:[['Nguồn','Power'],['Đã bật','Power on']],
    ()=>dispatch({type:isolated?'charge':'power'}),paints.teal);
  const secondary=isolated?switchBlock('plate-isolate',-1.24,1.88,[['Cô lập','Isolate'],['Đã cô lập','Isolated']],
    ()=>dispatch({type:'isolate'}),paints.shell):
    force?switchBlock('plate-zero',-1.24,1.88,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],
      ()=>dispatch({type:'zero'}),paints.shell):null;
  if(isolated)switchBlock('plate-reset',.47,1.88,[['Lượt mới','New trial']],()=>dispatch({type:'reset'}),paints.shell);
  const read=meter('plate-read',2.81,1.74,result.label,()=>dispatch({type:'read'}));
  const settingRead=label(group,-.02,.17,.88,2.16,.26,{ink:'#d2ecf8'});
  const rods=Array.from({length:6},(_,i)=>box(group,i%2?paints.teal:paints.blue,[1,.033,.038],0,.82+(i%3)*.34,(i<3?-.23:.18)+depth));
  function paint(s){
    const lit=s.phase!=='off';
    plates.forEach(plate=>plate(s,lit));
    sheets.forEach(sheet=>sheet(s));
    detector.position.set(s.sensor?3.04:2.75,.21,s.sensor?-.55:-1.55);
    power(s.phase==='charged'||s.phase==='live');
    secondary?.(isolated?s.phase==='isolated':s.zero);
    settingRead(isolated?num.format(s.charge/10)+' nC':num.format(s.voltage/2)+' V');
    const right=gapPlace(gapValue(s));
    for(const rod of rods){
      rod.visible=lit&&s.first&&s.second;
      rod.position.x=(left+right)/2;
      rod.scale.x=right-left-.2;
    }
    const row=practice.measure(s);
    read(row?num.format(row[result.key])+' '+result.unit:'— '+result.unit);
  }
  return {paint,view:position};
}

export const mountCapacitorPlate3D=api=>mountPlateCell(api,'capacitor_plate');
export const mountCapacitorForce3D=api=>mountPlateCell(api,'capacitor_force');
export const mountDielectric3D=api=>mountPlateCell(api,'dielectric');
export const mountIsolatedDielectric3D=api=>mountPlateCell(api,'isolated_dielectric');
export const mountLayeredDielectric3D=api=>mountPlateCell(api,'layered_dielectric');
