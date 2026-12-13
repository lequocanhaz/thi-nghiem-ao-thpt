import {workshop} from './electrical-instruments-three.js?v=122';

export function buildStation(api,model,build){
  const {dispatch,getState,tag}=api;
  const tools=workshop(api);
  const {THREE,group,t,register,paints:p,box,place,vector,groupAt,rack,switchBlock,meter,label,probes}=tools;
  const {rail,metric}=model;
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:5});
  const fmt=x=>Math.abs(x)>1e6||x!==0&&Math.abs(x)<.0001?x.toExponential(3):number.format(x);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const plane=new THREE.Plane(vector(0,1,0),-.45);
  const ball=(root,mat,r,x,y,z)=>place(new THREE.SphereGeometry(r,28,18),mat,root,x,y,z);
  const ring=(root,mat,r,d,x,y,z)=>place(new THREE.TorusGeometry(r,d,10,56),mat,root,x,y,z);
  rack();
  const start=switchBlock('start',-3.22,1.92,[model.action,['Dừng','Stop']],()=>dispatch({type:'start'}),p.teal);
  const read=meter('read',2.94,1.82,metric.label,()=>dispatch({type:'read'}));
  const plate=groupAt(0,.19,-1.02);
  box(plate,p.ink,[5.06,.1,2.53],0,.026,0);
  const fixtures={},mounts=[];
  for(const [i,key] of ['left','right'].entries()){
    const side=i?1:-1,mark=i?'B':'A';
    const slot=groupAt(1.63*side,.27,-.98);
    const pad=box(slot,p.terminal,[1.12,.12,1.18],0,.06,0);
    label(slot,0,.13,0,.85,.55,{ink:'#103449'})(mark);
    register(pad,{id:'slot-'+key});
    const item=fixtures[key]=groupAt(0,0,0);
    box(item,p.frame,[1.16,.2,1.17],0,.10,0);
    const grip=box(item,p.orange,[.92,.18,.36],0,.19,.57);
    label(item,0,.287,.58,.67,.32,{ink:'#102c46'})(mark);
    const park=s=>{
      item.position.set(side*(s[key]?1.63:3.52),s[key] ? .28 : .16,s[key]?-.98:-1.36);
      slot.visible=!s[key];
      grip.material=s[key]?p.terminal:p.orange;
    };
    mounts.push(park);
    register(item,{id:'part-'+key,plane,move(point){item.position.set(point.x,.36,point.z);},
      cancel(){park(getState());},up(point,{targetId,moved}){
        const s=getState();
        const near=Math.hypot(point.x-slot.position.x,point.z-slot.position.z)<.78;
        const remove=s[key]&&point.x*side>2.65;
        const fit=!moved||remove||!s[key]&&(near||targetId==='slot-'+key);
        dispatch(fit?{type:'fit',part:key}:{type:'miss'});
        park(getState());
      }});
  }
  const paintWires=model.leads?probes({
    clips:[{id:'red',cColor:'red',alt:true,xOrigin:-3.51,zOrigin:.38},{id:'black',cColor:'black',xOrigin:3.51,zOrigin:.38}],
    positions:{A:{x:-1.65,z:.51,tag:'A'},B:{x:1.65,z:.51,tag:'B'}},
    clipState:getState,connect:(lead,post)=>dispatch({type:'wire',lead,post}),
  }):()=>{};
  const bar=groupAt(-.31,.19,1.91);
  box(bar,p.ink,[3.04,.14,.66],0,.1,0);
  box(bar,p.silver,[2.68,.06,.12],0,.2,0);
  for(let i=-5;i<=5;i++)box(bar,p.terminal,[.026,.04,.1],i*.26,.18,.19);
  const cursor=box(bar,p.orange,[.36,.26,.49],0,.28,0);
  const valueLabel=label(bar,0,.29,-.44,2.8,.29);
  const position=value=>{cursor.position.x=2.6*((value-rail.min)/(rail.max-rail.min)-.5);};
  const valueAt=point=>Number((rail.min+rail.step*Math.round(clamp((point.x-bar.position.x)/2.6+.5)*(rail.max-rail.min)/rail.step)).toPrecision(10));
  register(cursor,{id:'adjust',plane,move(point){position(valueAt(point));},
    cancel(){position(getState().settings[rail.key]);},up(point,{moved}){
      if(moved)dispatch({type:'adjust',key:rail.key,value:valueAt(point)});
      position(getState().settings[rail.key]);
    }});
  tag(cursor,()=>t(rail.label)+' · '+fmt(getState().settings[rail.key])+' '+(rail.unit||''),{priority:1});
  const draw=build({...tools,...fixtures,p,ball,ring,plate,model});
  let started=0;
  function render(s,progress){
    const active=s.mode!=='idle';
    const time=s.settings.t;
    const q=model.observe(s,active&&time!==undefined?{t:time*progress}:{});
    draw(s.settings,q,progress,active,s);
  }
  function paint(s){
    for(const park of mounts)park(s);
    paintWires(s);
    position(s.settings[rail.key]);
    valueLabel(fmt(s.settings[rail.key])+' '+(rail.unit||''));
    const row=model.measure(s);
    read(row?fmt(row[metric.key])+' '+(metric.unit||''):'—');
    start(s.mode==='running');
    started=s.mode==='running'?performance.now():0;
    render(s,s.mode==='complete'?1:0);
  }
  function frame(){
    if(!started)return false;
    render(getState(),clamp((performance.now()-started)/model.duration));
    return true;
  }
  return {paint,frame,view:{position:[.65,10.8,9.8],target:[0,.61,-.04]}};
}
