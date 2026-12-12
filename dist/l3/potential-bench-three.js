import {workshop} from './electrical-instruments-three.js?v=104';
import {potentialBenches,potential_pointPractice,potential_pairPractice,equipotential_mapPractice,
  three_charge_energyPractice,electric_work_pathsPractice} from './potential-bench-practice.js?v=117';

const models={potential_point:potential_pointPractice,potential_pair:potential_pairPractice,equipotential_map:equipotential_mapPractice,
  three_charge_energy:three_charge_energyPractice,electric_work_paths:electric_work_pathsPractice};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

function mountPotential(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,label,meter,rack}=workshop(api);
  const def=potentialBenches[id], model=models[id], map=Boolean(def.map), paths=Boolean(def.path);
  const triangle=id==='three_charge_energy',pair=id==='potential_pair';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const dial=def.columns[1], fitted=new Map();
  const movingPlane=new THREE.Plane(vector(0,1,0),-.44);
  const railZ=-.72, mapBase=-1.53;
  rack();
  const read=meter('potential-read',2.84,1.94,dial.label,()=>dispatch({type:'read'}));
  const sourceX=-3.01, xMin=-2.58, xMax=2.68;
  function xFor(n){
    if(pair)return Math.sign(n)*Math.sqrt(Math.abs(n)/240)*xMax;
    const [min,max]=def.probe??[0,150];
    return xMin+(xMax-xMin)*(n-min)/(max-min);
  }
  function nFor(x){
    if(pair)return Math.round(Math.sign(x)*(clamp(Math.abs(x)/xMax,0,1)**2)*240);
    const [min,max]=def.probe;
    return Math.round(min+(max-min)*clamp((x-xMin)/(xMax-xMin),0,1));
  }
  function zFor(y){return mapBase+(y-10)/190*2.40;}
  function target(part,s){
    const half=triangle?.75+s.side*.012:0;
    if(part==='one')return [-half,.08];
    if(part==='two')return [half,.08];
    if(part==='third')return [0,.08-Math.sqrt(3)*half];
    if(part==='positive')return [map?xFor(-60):xFor(s.half),map?mapBase-.25:railZ];
    if(part==='negative')return [map?xFor(60):xFor(-s.half),map?mapBase-.25:railZ];
    return [sourceX,railZ];
  }
  const shelves=triangle?[[-3.44,-1.8],[3.40,-1.8],[-3.48,.29]]:
    pair||map?[[-3.30,.28],[3.21,-1.83]]:[[-3.36,-1.79]];
  const particleGeometry=new THREE.SphereGeometry(.25,32,24);
  const chargeColors={zero:paints.silver,negative:paints.blue,positive:paints.orange};
  const polarity=(s,part)=>{
    const q=part==='negative'?-1:triangle&&part==='third'?s.third:part==='source'&&!paths?s.charge:1;
    return q<0?'negative':q===0?'zero':'positive';
  };
  const symbols={positive:'+',negative:'−',zero:'0'};
  for(const [i,part] of def.parts.entries()){
    const slot=groupAt(0,.18,0), module=groupAt(0,.20,0);
    const marker=cylinder(slot,paints.terminal,.40,.054,0,.065,0);
    cylinder(slot,paints.ink,.30,.063,0,.079,0);
    const slotSign=label(slot,0,.119,0,.48,.32,{ink:'#a9f7df'});
    register(marker,{id:'potential-slot-'+part});
    cylinder(module,paints.ink,.33,.14,0,.078,0);
    cylinder(module,paints.silver,.10,.25,0,.237,0);
    const bead=place(particleGeometry,paints.orange,module,0,.49,0);
    const grip=box(module,paints.orange,[.43,.17,.29],0,.24,.28);
    const sign=label(module,0,.332,.285,.37,.22,{ink:'#122e42'});
    function restore(s){
      const anchor=target(part,s), mounted=s.fitted[part], at=mounted?anchor:shelves[i];
      slot.position.set(anchor[0],.19,anchor[1]);
      slot.visible=!mounted;
      module.position.set(at[0],.20,at[1]);
      const kind=polarity(s,part);
      bead.material=chargeColors[kind];
      grip.material=mounted?paints.terminal:paints.orange;
      sign(symbols[kind]);slotSign(symbols[kind]);
    }
    fitted.set(part,restore);
    register(grip,{id:'potential-part-'+part,plane:movingPlane,move(p){
      module.position.set(p.x,.20,p.z-.28);
      requestRender();
    },cancel(){restore(getState());},up(p,{moved}){
      const s=getState(),[x,z]=target(part,s),[sx,sz]=shelves[i];
      if(moved){
        if(!s.fitted[part]&&Math.hypot(p.x-x,p.z-.28-z)<.75)dispatch({type:'fit',part,value:true});
        else if(s.fitted[part]&&Math.hypot(p.x-sx,p.z-.28-sz)<.87)dispatch({type:'fit',part,value:false});
        else dispatch({type:'miss'});
      }
      restore(getState());
    }});
  }
  function line(parent,material,x1,z1,x2,z2,y,width=.065){
    const bar=box(parent,material,[Math.hypot(x2-x1,z2-z1),.033,width],(x1+x2)/2,y,(z1+z2)/2);
    bar.rotation.y=-Math.atan2(z2-z1,x2-x1);
    return bar;
  }
  let refreshProbe=()=>{},refreshRoutes=()=>{},refreshWires=()=>{},refreshMap=()=>{};
  if(def.probe){
    const [min,max,initial]=def.probe;
    if(map){
      const panel=groupAt(0,.175,0);
      box(panel,paints.ink,[xMax-xMin+.28,.065,2.65],(xMax+xMin)/2,.02,mapBase+1.20);
      const canvas=document.createElement('canvas');
      canvas.width=100;canvas.height=60;
      const ctx=canvas.getContext('2d');
      const texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=THREE.SRGBColorSpace;
      const color=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
      const surface=place(new THREE.PlaneGeometry(xMax-xMin,2.4),color,panel,(xMax+xMin)/2,.048,mapBase+1.2);
      surface.rotation.x=-Math.PI/2;
      surface.castShadow=surface.receiveShadow=false;
      let previous;
      refreshMap=s=>{
        surface.visible=s.fitted.positive&&s.fitted.negative;
        if(!surface.visible||previous===s.charge)return;
        previous=s.charge;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        for(let row=0;row<canvas.height;row++)for(let col=0;col<canvas.width;col++){
          const x=-200+400*(col+.5)/canvas.width,y=10+190*(row+.5)/canvas.height;
          const value=model.observe({...s,x,y}).potential;
          const opacity=.12+.13*Math.min(5,Math.floor(Math.abs(value)/10));
          ctx.fillStyle=value<0?`rgba(65,164,243,${opacity})`:`rgba(255,164,62,${opacity})`;
          ctx.fillRect(col,row,1,1);
        }
        texture.needsUpdate=true;
      };
      for(let i=-8;i<=8;i++)line(panel,i===0?paints.terminal:paints.deck,xFor(i*25),zFor(10),xFor(i*25),zFor(200),.06,.039);
      for(let k=0;k<=10;k++)line(panel,paints.deck,xFor(min),zFor(10+19*k),xFor(max),zFor(10+19*k),.06,.039);
    }else{
      line(group,paints.silver,xFor(min),railZ,xFor(max),railZ,.231,.23);
      for(let i=0;i<=10;i++){
        const x=xFor(min+(max-min)*i/10);
        line(group,paints.ink,x,railZ-.075,x,railZ+.075,.254,.029);
      }
    }
    const zAt=y=>map?zFor(y):railZ;
    for(const [name,coordinate,y] of [['first',initial,map?60:null],['limit',max,map?200:null],...(min<=0?[['center',0,map?60:null]]:[])]){
      const sample=box(group,paints.terminal,[.15,.063,.16],xFor(coordinate),.282,zAt(y));
      register(sample,{id:'potential-probe-'+name});
    }
    const tip=groupAt(3.10,.22,.51);
    box(tip,paints.terminal,[.37,.18,.40],0,.08,0);
    box(tip,paints.shell,[.106,.49,.102],0,.36,0);
    place(new THREE.SphereGeometry(.132,24,18),paints.purple,tip,0,.66,-.08);
    const handle=box(tip,paints.orange,[.30,.22,.38],0,.22,.10);
    const arrow=groupAt(0,.75,0);
    box(arrow,paints.teal,[.41,.055,.09],.25,0,0);
    place(new THREE.ConeGeometry(.13,.25,20),paints.teal,arrow,.53,0,0).rotation.z=-Math.PI/2;
    refreshProbe=s=>{
      tip.position.set(s.x===null?3.1:xFor(s.x),.22,s.x===null?.51:zAt(s.y));
      const measured=map&&s.x!==null&&s.fitted.positive&&s.fitted.negative?model.observe(s):null;
      arrow.visible=Boolean(measured);
      if(measured){
        arrow.position.set(tip.position.x,.76,tip.position.z-.085);
        arrow.rotation.y=-Math.atan2(measured.ey,measured.ex);
        arrow.scale.x=.58+.45*Math.tanh(Math.hypot(measured.ex,measured.ey)/40);
      }
    };
    register(handle,{id:'potential-probe',plane:movingPlane,move(p){
      tip.position.set(p.x,.22,p.z-.10);
      requestRender();
    },cancel(){refreshProbe(getState());},up(p,{moved}){
      if(moved){
        const z=p.z-.10,x=p.x;
        const onBoard=x>=xFor(min)-.26&&x<=xFor(max)+.26&&(map?z>=mapBase-.33&&z<=zFor(200)+.32:Math.abs(z-railZ)<.62);
        const y=map?Math.round(10+190*clamp((z-mapBase)/2.4,0,1)):null;
        dispatch({type:'probe',x:onBoard?nFor(x):null,y:onBoard?y:null});
      }
      refreshProbe(getState());
    }});
    tag?.(tip,()=>t(['Đầu dò','Probe'])+(getState().x===null?'':' · '+fmt.format(getState().x/100)+' m'),
      {priority:2,anchor:[0,.90,0]});
  }
  if(triangle){
    const [first,second,third]=def.parts, bars=[first,second,third].map(()=>box(group,paints.terminal,[1,.033,.078],0,.25,0));
    refreshWires=s=>{
      const p=[target(first,s),target(second,s),target(third,s)];
      for(const [i,bar] of bars.entries()){
        const a=p[i],b=p[(i+1)%3];
        bar.position.set((a[0]+b[0])/2,.243,(a[1]+b[1])/2);
        bar.scale.x=Math.hypot(a[0]-b[0],a[1]-b[1]);
        bar.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      }
    };
  }
  if(paths){
    const flag=(key,copy)=>{
      const marker=groupAt(0,.2,0), mesh=cylinder(marker,paints.terminal,.23,.13,0,.23,0);
      label(marker,0,.302,0,.39,.25,{ink:'#18374b'})(copy);
      register(mesh,{id:key});
      return marker;
    };
    const entrance=flag('potential-a','A'), exit=flag('potential-b','B'), kink=flag('potential-turn','↗');
    const trackZ=-.42, trackX=n=>xMin+(xMax-xMin)*(n/150);
    const guides=[box(group,paints.silver,[1,.046,.079],0,.235,0),
      box(group,paints.purple,[1,.045,.097],0,.237,0),box(group,paints.purple,[1,.045,.097],0,.237,0)];
    const charge=groupAt(0,.195,0);
    box(charge,paints.teal,[.42,.17,.35],0,.093,0);
    const grip=place(new THREE.SphereGeometry(.18,22,16),paints.orange,charge,0,.24,0);
    const points=s=>[[trackX(s.start),trackZ],[(trackX(s.start)+trackX(s.end))/2,trackZ-1.75*s.detour/100],[trackX(s.end),trackZ]];
    function guide(bar,a,b,material){
      bar.material=material;
      bar.position.set((a[0]+b[0])/2,.238,(a[1]+b[1])/2);
      bar.scale.x=Math.hypot(a[0]-b[0],a[1]-b[1]);
      bar.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
    }
    refreshRoutes=s=>{
      const [a,turn,b]=points(s);
      for(const [part,pos] of [[entrance,a],[kink,turn],[exit,b]])part.position.set(pos[0],.21,pos[1]);
      charge.position.set(a[0],.195,a[1]);
      guide(guides[0],a,b,s.straight?paints.teal:paints.silver);
      guide(guides[1],a,turn,s.detourDone?paints.teal:paints.purple);
      guide(guides[2],turn,b,s.detourDone?paints.teal:paints.purple);
    };
    let metTurn=false, leftStraight=false;
    function track(p,s){
      const [,turn]=points(s);
      const threshold=Math.min(.43,Math.max(.12,1.3*s.detour/100));
      if(Math.hypot(p.x-turn[0],p.z-turn[1])<threshold)metTurn=true;
      if(Math.abs(p.z-trackZ)>threshold)leftStraight=true;
    }
    register(grip,{id:'potential-path-charge',plane:movingPlane,down(){metTurn=leftStraight=false;},move(p){
      charge.position.set(p.x,.195,p.z);
      track(p,getState());
      requestRender();
    },cancel(){refreshRoutes(getState());},up(p,{moved}){
      const s=getState(),[,,end]=points(s);
      if(moved){
        track(p,s);
        const reached=Math.hypot(p.x-end[0],p.z-end[1])<.60;
        dispatch({type:'path',route:reached?(metTurn?'detourDone':leftStraight?null:'straight'):null});
      }
      refreshRoutes(getState());
    }});
  }
  const control=def.fields[0], slide=groupAt(-.46,.22,1.93), half=1.0;
  box(slide,paints.ink,[2.25,.12,.50],0,.08,0);
  box(slide,paints.silver,[2.07,.05,.095],0,.157,0);
  const knob=box(slide,paints.teal,[.31,.23,.36],0,.22,0);
  const note=label(slide,0,.147,-.34,2.12,.23,{ink:'#edfaff'});
  const ratio=v=>(v-control.min)/(control.max-control.min);
  const knobX=s=>-half+2*half*ratio(s[control.key]);
  const slideValue=p=>Math.round(control.min+(control.max-control.min)*clamp((p.x-slide.position.x+half)/(2*half),0,1));
  register(knob,{id:'potential-adjust',plane:movingPlane,move(p){
    knob.position.x=-half+2*half*ratio(slideValue(p));requestRender();
  },cancel(){knob.position.x=knobX(getState());},up(p,{moved}){
    if(moved)dispatch({type:'adjust',key:control.key,value:slideValue(p)});
    knob.position.x=knobX(getState());
  }});
  function paint(s){
    for(const restore of fitted.values())restore(s);
    refreshWires(s);refreshProbe(s);refreshRoutes(s);refreshMap(s);
    knob.position.x=knobX(s);
    note(fmt.format(s[control.key]/control.divisor)+' '+control.unit);
    const row=model.measure(s);
    read(row?fmt.format(row[dial.key])+' '+dial.unit:'—');
  }
  return {paint,view:{position:[.94,7.83,10.53],target:[0,.51,-.05]}};
}

export const mountPointPotential3D=api=>mountPotential(api,'potential_point');
export const mountDipolePotential3D=api=>mountPotential(api,'potential_pair');
export const mountEquipotentialMap3D=api=>mountPotential(api,'equipotential_map');
export const mountChargeAssembly3D=api=>mountPotential(api,'three_charge_energy');
export const mountElectricWorkPaths3D=api=>mountPotential(api,'electric_work_paths');
