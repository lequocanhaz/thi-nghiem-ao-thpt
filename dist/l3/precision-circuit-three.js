import {workshop} from './electrical-instruments-three.js?v=104';
import {circuits,captions,emf_compensationPractice,kelvin_four_wirePractice,star_deltaPractice} from './precision-circuit-practice.js?v=115';

function chassis(api,lab,startPosts,origins){
  const {getState,dispatch,tag}=api;
  const tools=workshop(api);
  const {groupAt,t,paints,switchBlock,meter,probes}=tools,config=circuits[lab.id];
  tools.rack();
  const posts=Object.fromEntries(Object.entries(startPosts).map(([key,[x,z]])=>{
    const caption=t(config.ports[key]);
    const anchor=groupAt(x,.29,z);
    tag?.(anchor,()=>getState().power?'':caption,{priority:4});
    return [key,{x,z,tag:caption}];
  }));
  const paintLeads=probes({
    clips:config.leads.map((id,index)=>{
      const red=id.toLowerCase().endsWith('red');
      const cColor=id.startsWith('sense')?(red?'orange':'teal'):(red?'red':'blue');
      return {id,cColor,alt:red,xOrigin:origins[index][0],zOrigin:origins[index][1]};
    }),
    positions:posts,clipState:getState,
    connect(key,value){dispatch({type:'lead',key,value});},
  });
  const power=switchBlock('precision-power',-.57,1.92,[['Đóng nguồn','Power on'],['Ngắt nguồn','Power off']],
    ()=>dispatch({type:'power'}),paints.orange);
  const names={emf_compensation:['Điện kế','Galvanometer'],kelvin_four_wire:['Vôn kế','Voltmeter'],star_delta:['Ôm kế','Ohmmeter']};
  const read=meter('precision-read',3.00,1.92,names[lab.id],()=>dispatch({type:'read'}));
  const unplug=switchBlock('precision-unplug',-2.57,1.92,[['Rút dây','Unplug']],()=>dispatch({type:'unplug'}),paints.shell);
  const paintMeter=state=>read(lab.readout(state,t));
  return {...tools,paintMeter,paintBase(state){
    paintLeads(state);
    power(state.power);
    unplug(false);
    paintMeter(state);
  }};
}

function moduleShape({groupAt,box,cylinder,paints,label,register},id,key,x,z,caption,width=1.51){
  const slot=groupAt(x,.16,z);
  const recess=box(slot,paints.ink,[width,.15,.90],0,.09,0);
  const part=groupAt(x,.24,z);
  box(part,paints.shell,[width-.14,.27,.71],0,.20,0);
  const top=box(part,paints.teal,[width-.27,.05,.59],0,.37,0);
  for(const [side,color] of [[-.43,paints.blue],[.43,paints.red]])cylinder(part,color,.085,.097,side,.401,-.19);
  const display=label(part,0,.402,.05,width-.26,.28,{ink:'#142e41'});
  register(part,{id:'precision-part-'+id,up:key});
  return {part,slot,paint(fitted){
    part.position.y=fitted?.23:.36;
    part.rotation.y=fitted?0:-.08;
    top.material=fitted?paints.teal:paints.silver;
    recess.material=fitted?paints.teal:paints.ink;
    display(caption());
  }};
}

function resistor({cylinder,paints},parent,x,y,z,length=1.04){
  cylinder(parent,paints.orange,.129,length,x,y,z).rotation.z=Math.PI/2;
  for(const [distance,paint] of [[-.28,paints.shell],[-.13,paints.ink],[.21,paints.copper]]){
    cylinder(parent,paint,.14,.038,x+distance,y,z).rotation.z=Math.PI/2;
  }
}

function traces(tools,length){
  const {group,vector,paints,cylinder}=tools;
  const up=vector(0,1,0);
  const links=Array.from({length},()=>cylinder(group,paints.copper,.038,1,0,.19,0));
  return function paint(paths){
    const segments=paths.flatMap(nodes=>nodes.slice(1).map((next,index)=>[nodes[index],next]));
    for(const [i,line] of links.entries()){
      const segment=segments[i];
      line.visible=Boolean(segment);
      if(!segment)continue;
      const [start,end]=segment.map(([x,z])=>vector(x,.195,z));
      const delta=end.clone().sub(start);
      line.position.copy(start).lerp(end,.5);
      line.scale.y=delta.length();
      line.quaternion.setFromUnitVectors(up,delta.normalize());
    }
  };
}

function mountCompensation(api){
  const {getState,dispatch,tag}=api,lab=emf_compensationPractice;
  const tools=chassis(api,lab,{G:[-2.92,.45],COM:[-.25,.45],X:[2.30,.45]},[[-3.69,1.10],[1.52,1.22]]);
  const {THREE,t,box,groupAt,vector,label,paints,register,continuous,switchBlock,paintBase,paintMeter}=tools;
  const referenceV=t(['1,018 V','1.018 V']);
  const act=part=>()=>dispatch({type:'part',key:part});
  const track=groupAt(0,.20,-1.82);
  box(track,paints.ink,[7.65,.19,1.05],0,.11,0);
  const rail=box(track,paints.copper,[6.37,.128,.16],0,.25,0);
  register(rail,{id:'precision-part-rail',up:act('rail')});
  const zero=box(track,paints.silver,[.12,.082,.58],-3.13,.24,.10);
  const end=box(track,paints.silver,[.12,.082,.58],3.13,.24,.10);
  register(zero,{id:'precision-rail-zero',up:()=>dispatch({type:'contact',value:0})});
  register(end,{id:'precision-rail-end',up:()=>dispatch({type:'contact',value:100})});
  for(let i=0;i<=20;i++){
    const x=3.13*(i/10-1);
    box(track,paints.silver,[.023,.029,i%5?.082:.17],x,.21,.24);
    if(i%5===0)label(track,x,.219,.43,.63,.25)(String(i*5));
  }
  const slider=box(track,paints.orange,[.38,.28,.42],-3.13,.42,0);
  const caption=groupAt(0,.16,-2.1);
  let previewContact=null;
  tag?.(caption,()=>getState().power?(previewContact??getState().contact)+' cm':'',{priority:2,anchor:[0,.35,0]});
  const location=value=>3.13*(value/50-1);
  const snap=x=>Math.max(0,Math.min(100,Math.round((x+3.13)/.1252)*2));
  const restore=()=>{
    previewContact=null;
    const state=getState();
    slider.position.x=location(state.contact);
    paintMeter(state);
  };
  continuous('precision-wiper',slider,{
    plane:new THREE.Plane(vector(0,1,0),-.45),
    preview(point){
      previewContact=snap(point.x);
      slider.position.x=location(previewContact);
      paintMeter({...getState(),contact:previewContact,sampled:false});
    },
    commit(point){dispatch({type:'contact',value:snap(point.x)});},
    restore,
  });
  const ref=moduleShape(tools,'reference',act('reference'),-1.68,-.58,()=>referenceV);
  const unknown=moduleShape(tools,'test',act('test'),.68,-.58,()=> 'Eₓ');
  const source=switchBlock('precision-model',2.82,-.55,[captions.reference,captions.test],
    ()=>dispatch({type:'model'}),paints.teal);
  tag?.(ref.part,()=>getState().power&&getState().source==='reference'?referenceV:'',{priority:2,anchor:[0,.51,0]});
  tag?.(unknown.part,()=>getState().power&&getState().source==='test'?'Eₓ':'',{priority:2,anchor:[0,.47,0]});
  const write=traces(tools,14);
  function paint(state){
    rail.material=lab.fitted(state,'rail')?paints.copper:paints.silver;
    ref.paint(lab.fitted(state,'reference'));
    unknown.paint(lab.fitted(state,'test'));
    restore();
    source(state.source==='test');
    const cell=state.source==='test'?.68:-1.68;
    write([[[location(state.contact),-1.70],[location(state.contact),-1.28],[cell,-1.28],[cell,-.92]],
      [[cell,-.21],[cell,.14],[-.25,.14],[-.25,.45]],[[-3.13,-1.82],[-3.13,-.50],[-2.92,-.50],[-2.92,.45]]]);
    paintBase(state);
  }
  return {paint,view:{position:[.48,8.2,10.9],target:[0,.48,0]}};
}

function mountKelvin(api){
  const {getState,dispatch,tag}=api,lab=kelvin_four_wirePractice;
  const tools=chassis(api,lab,{FP:[-3.11,.39],SP:[-1.08,.39],SN:[.95,.39],FN:[2.97,.39]},
    [[-3.70,.98],[3.64,-.51],[-1.96,1.08],[1.54,1.15]]);
  const {groupAt,box,paints,label,register,paintBase,t}=tools;
  const f=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const supply=moduleShape(tools,'supply',()=>dispatch({type:'part',key:'supply'}),-1.95,-1.69,
    ()=>f.format(getState().current/10)+' A',2.01);
  const specimen=groupAt(1.16,.22,-1.61);
  box(specimen,paints.ink,[2.72,.18,1.19],0,.09,0);
  const deck=box(specimen,paints.blue,[2.47,.1,1.0],0,.21,0);
  resistor(tools,specimen,0,.40,-.11,1.92);
  const value=label(specimen,0,.27,.34,2.18,.29);
  register(specimen,{id:'precision-part-specimen',up:()=>dispatch({type:'part',key:'specimen'})});
  tag?.(specimen,()=>getState().power?'Rₓ '+f.format(getState().sample/100)+' Ω':'',{priority:2,anchor:[0,.51,0]});
  tag?.(supply.part,()=>getState().power?f.format(getState().current/10)+' A':'',{priority:2,anchor:[0,.47,0]});
  const write=traces(tools,16);
  function paint(state){
    supply.paint(lab.fitted(state,'supply'));
    const fitted=lab.fitted(state,'specimen');
    specimen.position.y=fitted?.23:.38;
    deck.material=fitted?paints.teal:paints.blue;
    value('Rₓ '+f.format(state.sample/100)+' Ω');
    write([[[-3.11,.39],[-3.11,-.41],[.19,-.41],[.19,-1.72]],[[2.97,.39],[2.97,-.82],[2.14,-.82],[2.14,-1.72]],
      [[-1.08,.39],[-1.08,-.85],[.43,-.85],[.43,-1.72]],[[.95,.39],[.95,-.68],[1.90,-.68],[1.90,-1.72]]]);
    paintBase(state);
  }
  return {paint,view:{position:[.48,8.2,10.9],target:[0,.48,0]}};
}

function mountStar(api){
  const {getState,dispatch,tag}=api,lab=star_deltaPractice;
  const posts={A:[-2.76,.39],B:[.12,.39],C:[2.62,.39]};
  const tools=chassis(api,lab,posts,[[-3.69,1.10],[1.51,1.18]]);
  const {t,groupAt,box,label,paints,register,switchBlock,paintBase}=tools;
  const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const layouts={
    star:[[-1.51,-.77,.36],[.02,-.74,-.42],[1.16,-1.71,0]],
    delta:[[-1.51,-1.65,0],[1.48,-1.49,-.54],[.15,-.48,0]],
  };
  const partRenders=layouts.star.map((_,i)=>{
    const key='R'+(i+1),cartridge=groupAt(0,.23,0);
    const body=box(cartridge,paints.shell,[1.49,.20,.7],0,.16,0);
    resistor(tools,cartridge,0,.34,-.12);
    const display=label(cartridge,0,.27,.21,1.42,.22,{ink:'#132b3a'});
    register(cartridge,{id:'precision-part-'+key,up:()=>dispatch({type:'part',key})});
    tag?.(cartridge,()=>getState().power?format.format(lab.partValues(getState())[i])+' Ω':'',
      {priority:1,anchor:[0,.34,0]});
    return (state,value)=>{
      const [x,z,angle]=layouts[state.model][i],fitted=lab.fitted(state,key);
      cartridge.position.set(x,fitted?.23:.34,z);
      cartridge.rotation.y=angle;
      display(format.format(value)+' Ω');
      body.material=fitted?paints.teal:paints.shell;
    };
  });
  const choose=switchBlock('precision-model',-3.08,-1.72,[captions.star,captions.delta],
    ()=>dispatch({type:'model'}),paints.teal);
  const board=groupAt(0,.18,-1.91);
  const writeName=label(board,0,.02,0,1.23,.41);
  tag?.(board,()=>getState().power?t(captions[getState().model]):'',{priority:2,anchor:[0,.35,0]});
  const write=traces(tools,18);
  function paint(state){
    lab.partValues(state).forEach((value,i)=>partRenders[i](state,value));
    if(state.model==='star'){
      write([[[-2.76,.39],[-2.76,-.34],[-1.51,-.77],[-.72,-1.11]],
        [[.12,.39],[.12,-.22],[.02,-.74],[-.72,-1.11]],
        [[2.62,.39],[2.62,-1.70],[1.16,-1.70],[-.72,-1.11]]]);
    }else{
      write([[[-2.76,.39],[-2.76,-1.65],[-1.51,-1.65],[.12,-1.65],[.12,.39]],
        [[.12,-1.65],[1.48,-1.49],[2.62,-1.14],[2.62,.39]],
        [[2.62,-.47],[.15,-.47],[-2.76,-.47]]]);
    }
    writeName(t(captions[state.model]));
    choose(state.model==='delta');
    paintBase(state);
  }
  return {paint,view:{position:[.48,8.2,10.9],target:[0,.48,0]}};
}

export const mountEmfCompensation3D=mountCompensation;
export const mountKelvinFourWire3D=mountKelvin;
export const mountStarDelta3D=mountStar;
