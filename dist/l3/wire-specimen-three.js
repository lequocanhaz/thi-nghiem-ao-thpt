import {workshop} from './electrical-instruments-three.js?v=104';
import {wireProtocols,elastic_modulusPractice,resistivityPractice,wire_stretchPractice} from './wire-specimen-practice.js?v=118';

const models={elastic_modulus:elastic_modulusPractice,resistivity:resistivityPractice,wire_stretch:wire_stretchPractice};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

function mountWire(api,id){
  const {getState,dispatch,tag,requestRender}=api;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,label,meter,rack,switchBlock,probes}=workshop(api);
  const def=wireProtocols[id], model=models[id], load=def.mode==='load', power=def.mode==='powered', stretch=def.mode==='stretch';
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
  const field=def.fields.find(f=>f.key===(load?'force':power?'u':'factor'));
  const metric=def.columns[1];
  const activation=load?'zero':power?'power':'lock';
  const plane=new THREE.Plane(vector(0,1,0),-.45);
  const parts=[...def.keys,...def.tools], fixtures=new Map();
  rack();
  const report=meter('specimen-read',3.04,1.96,load?['Độ dãn','Extension']:['Điện trở','Resistance'],
    ()=>dispatch({type:'read'}));
  const activate=switchBlock('specimen-'+activation,-3.09,1.95,load?[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']]:
    power?[['Nguồn','Power'],['Nguồn bật','Power on']]:[['Khóa','Lock'],['Đã khóa','Locked']],
    ()=>dispatch({type:activation}),paints.teal);
  const targets={wire:[.05,-.84],frame:[-2.57,-.82],die:[.03,-1.90],source:[-2.51,.37],sensor:[2.55,-1.12]};
  const shelves={wire:[-1.13,-1.97],frame:[-3.44,-1.88],die:[-3.39,-1.92],source:[-3.42,.20],sensor:[3.30,-2.00]};
  const marks={wire:'↔',frame:'A',die:'◇',source:load?'F':power?'DC':'Ω',sensor:load?'ΔL':'U / I'};
  function apparatus(part,p){
    if(part==='frame'||part==='die'){
      box(p,paints.ink,[.96,.16,.59],0,.11,0);
      box(p,part==='die'?paints.purple:paints.silver,[.62,.59,.43],0,.32,0);
      cylinder(p,paints.ink,.17,.28,0,.62,0);
    }else if(part==='wire'){
      box(p,paints.ink,[.89,.17,.65],0,.13,0);
      cylinder(p,paints.terminal,.26,.17,0,.30,0);
      cylinder(p,paints.copper,.17,.30,0,.41,0);
      cylinder(p,paints.terminal,.23,.089,0,.55,0);
    }else if(part==='source'&&load){
      for(let j=0;j<3;j++)cylinder(p,j===0?paints.copper:paints.silver,.30-j*.04,.11,0,.14+j*.105,0);
      cylinder(p,paints.ink,.065,.19,0,.47,0);
    }else if(part==='sensor'&&load){
      cylinder(p,paints.ink,.32,.16,0,.37,0).rotation.x=Math.PI/2;
      box(p,paints.shell,[.35,.13,.16],.33,.37,0);
      cylinder(p,paints.silver,.055,.25,0,.64,0);
    }else{
      box(p,paints.frame,[1.05,.42,.62],0,.24,0);
      box(p,part==='source'?paints.orange:paints.purple,[.79,.29,.12],0,.28,.33);
      for(const x of [-.26,.26])cylinder(p,paints.silver,.07,.12,x,.49,-.09);
    }
  }
  for(const part of parts){
    const [x,z]=targets[part], base=groupAt(x,.19,z);
    const target=box(base,paints.terminal,[.81,.079,.57],0,.064,0);
    label(base,0,.113,.015,.68,.35,{ink:'#173747'})(marks[part]);
    register(target,{id:'specimen-slot-'+part});
    const body=groupAt(0,.19,0);
    apparatus(part,body);
    const grip=box(body,paints.orange,[.48,.17,.24],0,.26,.39);
    label(body,0,.353,.397,.45,.19,{ink:'#153445'})(marks[part]);
    const restore=s=>{
      const placed=s.parts[part], [a,b]=placed?targets[part]:shelves[part];
      body.position.set(a,.19,b);
      base.visible=!placed;
      grip.material=placed?paints.terminal:paints.orange;
    };
    fixtures.set(part,restore);
    register(grip,{id:'specimen-part-'+part,plane,move(p){
      body.position.set(p.x,.19,p.z-.39);
      requestRender();
    },cancel(){restore(getState());},up(p,{moved}){
      const s=getState(), bounds=s.parts[part]?shelves[part]:targets[part];
      if(moved)dispatch(Math.hypot(p.x-bounds[0],p.z-.39-bounds[1])<.87?{type:'mount',part}:{type:'miss'});
      restore(getState());
    }});
  }
  const rail=groupAt(0,.25,-.84), fixed=-1.87;
  box(rail,paints.ink,[4.68,.18,.46],.09,0,0);
  box(rail,paints.silver,[4.54,.041,.12],.10,.121,0);
  for(let i=0;i<=17;i++)box(rail,paints.terminal,[.023,.03,i%5?.10:.18],fixed+.246*i,.143,.13);
  const fixedClamp=box(rail,paints.purple,[.36,.51,.39],fixed,.36,0);
  const slider=box(rail,paints.purple,[.38,.51,.39],.7,.36,0);
  const shaft=cylinder(rail,paints.copper,.033,1,0,.43,0);
  shaft.rotation.z=Math.PI/2;
  const visibleSpan=s=>power?1.83+s.length*.008:stretch?1.31+s.factor*.083:
    3.02+.87*Math.tanh(model.observe(s).extension*.45);
  let showing=null;
  function paintWire(s){
    const span=showing??visibleSpan(s);
    slider.position.x=fixed+span;
    shaft.position.x=fixed+span/2;
    shaft.scale.y=span;
    const radius=stretch?Math.sqrt(10/s.factor):Math.sqrt((s.area??50)/50);
    shaft.scale.x=shaft.scale.z=radius;
    const fitted=s.parts.wire&&s.parts[stretch?'die':'frame'];
    shaft.visible=slider.visible=fixedClamp.visible=fitted;
  }
  const boardCenter=.09,half=1.09, dial=groupAt(boardCenter,.22,1.96);
  box(dial,paints.ink,[2.37,.13,.49],0,.083,0);
  box(dial,paints.silver,[2.2,.06,.10],0,.16,0);
  const knob=box(dial,paints.teal,[.32,.24,.36],0,.23,0);
  const dialText=label(dial,0,.16,-.32,2.12,.24,{ink:'#e5f7fd'});
  const span=field.max-field.min, ratio=n=>(n-field.min)/span;
  const pick=p=>Math.round(field.min+span*clamp((p.x-boardCenter+half)/(2*half),0,1));
  register(knob,{id:'specimen-dial',plane,move(p){
    const n=pick(p);
    knob.position.x=-half+2*half*ratio(n);
    if(stretch){showing=1.31+n*.083;paintWire(getState());}
    requestRender();
  },cancel(){showing=null;paint(getState());},up(p,{moved}){
    if(moved)dispatch({type:'adjust',key:field.key,value:pick(p)});
    showing=null;
    paint(getState());
  }});
  if(stretch){
    register(slider,{id:'specimen-draw-handle',plane:new THREE.Plane(vector(0,1,0),-.61),move(p){
      showing=clamp(p.x-fixed,2.14,4.63);
      paintWire(getState());requestRender();
    },cancel(){showing=null;paint(getState());},up(p,{moved}){
      if(moved)dispatch({type:'adjust',key:'factor',value:Math.round(clamp((p.x-fixed-1.31)/.083,10,40))});
      showing=null;
      paint(getState());
    }});
  }
  tag?.(knob,()=>t(field.label)+' · '+fmt.format(getState()[field.key]/field.divisor)+(field.unit?' '+field.unit:''),
    {priority:1,anchor:[0,.42,0]});
  const wireTogether=load?()=>{}:probes({
    clips:[{id:'lead1',cColor:'red',alt:true,xOrigin:-1.35,zOrigin:.93},{id:'lead2',cColor:'blue',xOrigin:1.38,zOrigin:.92}],
    positions:{A:{x:-1.36,z:-.07,tag:'A'},B:{x:1.39,z:-.08,tag:'B'}},
    clipState:getState,connect:(key,port)=>dispatch({type:'lead',key,port}),
  });
  function paint(s){
    for(const restore of fixtures.values())restore(s);
    paintWire(s);
    knob.position.x=-half+2*half*ratio(s[field.key]);
    dialText(fmt.format(s[field.key]/field.divisor)+(field.unit?' '+field.unit:''));
    activate(load?s.zero:power?s.live:s.locked);
    wireTogether(s);
    const row=model.measure(s);
    report(row?fmt.format(row[metric.key])+' '+metric.unit:'—');
  }
  return {paint,view:{position:[1.15,7.41,10.17],target:[0,.49,-.08]}};
}

export const mountWireExtension3D=api=>mountWire(api,'elastic_modulus');
export const mountWireResistivity3D=api=>mountWire(api,'resistivity');
export const mountWireDrawing3D=api=>mountWire(api,'wire_stretch');
