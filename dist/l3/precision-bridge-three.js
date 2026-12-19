import {laboratory} from './precision-bench.js?v=193';
import {potential,balanced} from './precision-bridge.js?v=193';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,bridge);}
function bridge({k,T,V,root,part,post,lead,button,adjust,inspector,views,screen,str,fmt,clamp,folded}){
  const {group,box,cyl,ring,wire,label,top,chassis,knurl,screw,hit,brass,satin,chrome,cream,enamel,signal,
    edge,rubber,red,jade,dataLabel,ink}=k;
  const bx=folded?-2.106:0,bz=folded?-2.55:0,trayZ=folded?4.065:2.393;
  const sx=folded?-2.891:-4.985,sz=folded?.693:-.574;
  const mx=folded?2.703:5.029,mz=folded?.649:-.284;
  const base=chassis(root,bx,bz-.64,5.8,2.45,str('CẦU WHEATSTONE','WHEATSTONE BRIDGE'));
  const board=group(root,bx,3.3,bz-.81);
  board.rotation.x=-.14;
  views.board=board;
  box(board,edge,0,0,-.13,5.61,5.384,.324,.153);
  box(board,chrome,0,0,.008,5.53,5.275,.115,.056);
  box(board,cream,0,0,.052,5.392,5.156,.123,.059);
  for(const i of [-1,1]){
    for(const j of [-1,1])screw(board,i*2.489,j*2.375,.115);
    cyl(base,satin,i*2.22,.608,.23,.198,.297);
    wire(base,chrome,[[2.24*i,.52,-.93],[2.24*i,.65,-.79],[2.24*i,1.467,-.27]],.091);
    box(board,enamel,i*2.732,-1.91,-.05,.179,1.684,.48,.081);
    for(const y of [-1.41,-2.38])screw(board,i*2.725,y,.194,false,.764);
  }
  label(board,0,2.319,.127,3.701,.326,'QUANH LAB   •   WB-04','#1355b2','white',.77);
  for(const [x,y,txt] of [[0,1.763,'P'],[0,-1.779,'N'],[-2.085,0,'A'],[2.085,0,'B']]){
    const plus=txt==='P'||txt==='A';
    const node=k.post(board,x,y,.124,plus?red:rubber);
    post(txt,node);
    const mid=txt==='A'||txt==='B';
    label(board,mid?x*.735:x+.45,mid?y:y+.001,.129,.415,.351,txt==='P'?'+':txt==='N'?'−':txt,null,plus?'#c12127':ink,.966);
    ring(board,satin,x,y,.136,.242,.023,true);
  }
  label(board,0,.44,.135,1.625,.286,'UAB',null,ink,.9);
  const balance=k.screen(board,0,.008,.184,1.77,.47,'#0a3c4a','#d7f7eb');
  label(board,0,-.437,.127,1.54,.23,'R₁ R₄ = R₂ R₃',null,ink,.87);
  label(board,0,-2.292,.129,3.79,.246,str('ĐIỆN TRỞ MẪU   •   Ω','RESISTANCE   •   Ω'),null,'#476585',.84);
  const tray=chassis(root,0,trayZ,6.336,1.963,str('MÔ ĐUN ĐIỆN TRỞ','RESISTANCE MODULES'));
  const resistors=[],numbers=['R₁','R₂','R₃','R₄'];
  const pos=[[-1.034,.895],[ -1.034,-.895],[1.034,.895],[1.034,-.895]];
  const inks=[enamel,jade,edge,signal];
  let bigKnob;
  for(const [i,[x,y]] of pos.entries()){
    const id='r'+(i+1),name=numbers[i],homeX=(i-1.5)*1.403;
    const angle=Math.sign(x)*-Math.sign(y)*.712;
    const socket=group(board,x,y,.133);
    socket.rotation.z=angle;
    box(socket,k.blueSteel,0,0,0,1.628,.762,.108,.054);
    box(socket,k.dark,0,0,.054,1.546,.659,.046,.022);
    for(const side of [-1,1]){
      box(socket,brass,side*1.059,0,-.006,.643,.101,.033,.014);
      cyl(socket,brass,side*.632,0,.093,.112,.08,'z');
      cyl(socket,rubber,side*.632,0,.14,.069,.021,'z');
    }
    const mark=group(socket,0,0,.102);
    label(mark,0,0,.016,.752,.405,name,'#e48808','white',.777);
    const mount=hit(socket,0,0,.098,1.776,.874,.189);
    const obj=group(root);
    box(obj,inks[i],0,0,.13,1.614,.804,.245,.081);
    box(obj,satin,0,0,.224,1.542,.715,.1,.047);
    box(obj,cream,0,0,.272,1.471,.664,.052,.022);
    for(const side of [-1,1]){
      cyl(obj,brass,.634*side,0,-.081,.053,.188,'z');
      screw(obj,.664*side,.184,.298,false,.631);
    }
    const text=dataLabel(obj,i===3?-.332:0,-.128,.308,i===3?.67:1.25,.269,null);
    if(i===3)label(obj,-.357,.151,.31,.5,.254,name,'#ba4807','white',.845);
    if(i===3){
      bigKnob=knurl(obj,.313,0,.317,.212,brass);
      k.graduations(obj,.313,0,.314,.294,16,2.45);
      views.dial=obj;
    }else{
      // The two end ferrules identify the replaceable wirewound cartridge.
      for(const side of [-1,1]){
        cyl(obj,brass,.554*side,.125,.35,.079,.124,'x');
        cyl(obj,satin,.46*side,.125,.35,.095,.057,'x');
      }
      cyl(obj,inks[i],0,.125,.35,.091,.89,'x');
      for(const x of [-.37,-.32,.32,.37]){
        const band=ring(obj,brass,x,.125,.35,.093,.012,true);
        band.rotation.y=pi/2;
      }
      label(obj,0,.125,.451,.508,.225,name,null,'white',.827);
    }
    const recess=group(tray,homeX,.464,-.05);
    box(recess,edge,0,.015,-.073,1.233,.04,1.359,.016);
    box(recess,k.blueSteel,0,.047,-.073,1.139,.033,1.257,.016);
    for(const side of [-1,1]){
      box(recess,k.rubber,side*.388,.133,-.104,.115,.148,.795,.043);
    }
    top(recess,0,.022,.806,.86,.279,name,null,ink,.84);
    const dest=socket.localToWorld(V(0,0,.135));
    const orient=new T.Euler().setFromQuaternion(socket.getWorldQuaternion(new T.Quaternion()));
    const flat=new T.Euler(-1.05,0,0);
    const home=[homeX,.86,trayZ-.126];
    // The cartridge body also serves as a handle after insertion.
    const cap=hit(obj,0,0,.176,1.56,.806,.356);
    part(id,obj,home,dest,{target:cap,mount,mark,badge:false,lift:1.33,minY:.546,
      rotation:(_,fitted)=>fitted?orient:flat});
    resistors.push({obj,text});
  }
  const source=k.supply(root,sx,sz,'V');
  button(source.sw,'power',()=>({type:'power'}));
  adjust(source.knob,'voltage',{
    action:(p,s,o)=>({type:'setting',key:'sourceV',value:Math.round(clamp(s.sourceV+5*(p.x-o.x),.1,60)*20)/20}),
    tap:s=>({type:'setting',key:'sourceV',value:s.sourceV<60?Math.min(60,s.sourceV+1):.1})
  });
  adjust(bigKnob,'adjust-r4',{
    can:()=>true,
    action:(p,s,o)=>({type:'setting',key:'r4',value:Math.round(clamp(s.r4+15*(p.x-o.x),.5,500)*2)/2}),
    tap:s=>s.slots[3]?{type:'setting',key:'r4',value:s.r4<500?s.r4+.5:.5}:{type:'fit',key:'r4'},focusObject:views.dial
  });
  const dest=chassis(root,mx,mz,4.058,2.482,str('VÔN KẾ VI SAI','DIFFERENTIAL VOLTMETER'));
  const unit=group(dest,0,.47,0);
  box(unit,enamel,0,1.188,-.048,3.705,2.38,1.987,.173);
  box(unit,satin,0,1.191,.875,3.607,2.283,.191,.081);
  box(unit,cream,0,1.191,.966,3.51,2.181,.092,.045);
  for(const i of [-1,1])for(const j of [-1,1])screw(unit,1.579*i,1.193+j*.91,1.014);
  const dial=k.dial(unit,-.67,1.214,1.073,.863,'V',['−','0','+']);
  const digits=k.screen(unit,.892,1.62,1.036,1.29,.454,'#a3ffdf','#112d3b');
  label(unit,.88,2.041,1.021,1.347,.211,'ΔU   •   1 mV',null,ink,.846);
  const posProbe=k.post(unit,.55,.653,1.021,red,'+'),negProbe=k.post(unit,1.214,.653,1.021,rubber,'−');
  views.meter=unit;
  button(hit(unit,0,1.376,1.093,3.373,1.631,.26),'read',()=>({type:'read'}),unit);
  const {plot}=screen({x:folded?3.052:5.238,y:folded?4.3:4.725,z:folded?-3.731:-.893,w:4.067,h:2.59,tilt:-.132,yaw:-.159,caption:'WB  •  V'});
  const left=chassis(root,folded?-4.066:-4.956,folded?4.044:2.351,folded?1.567:3.085,1.891,str('DÂY NGUỒN','SUPPLY LEADS'));
  const right=chassis(root,folded?4.066:5.004,folded?4.044:2.421,folded?1.567:3.558,1.877,str('QUE ĐO','TEST PROBES'));
  for(const d of [-1,1]){
    const x=d*(folded?.355:.567);
    for(const p of [left,right]){
      cyl(p,rubber,x,.507,-.144,.197,.106);
      ring(p,brass,x,.562,-.144,.151,.021);
    }
    const positive=d<0;
    top(left,x,.473,.513,.618,.355,positive?'+':'−',null,positive?'#bd181c':ink,.897);
    top(right,x,.474,.531,.534,.349,positive?'A':'B',null,positive?'#bd181c':ink,.925);
    const mat=positive?red:rubber;
    const rotation=(s,fitted)=>new T.Euler(fitted?-.167:-pi/2,0,0);
    lead(positive?'positive':'negative',positive?source.positive:source.negative,
      [left.position.x+x,.529,left.position.z-.144],{mat,rotation,route:(a,b)=>
        b.z>2?[V(a.x-.316,.873,b.z-.267)]:folded?
          positive?[V(-4.745,.869,2.177),V(-5.036,1.524,-1.573),V(-4.928,b.y+.36,b.z+.423),V(-3.387,b.y+.32,b.z+.254)]:
            [V(-.812,.836,2.406),V(-.558,.739,-.776),V(b.x+.637,b.y-.13,b.z+.563)]:
          [V(-3.247,.867,1.067),V(-2.902,positive?4.927:1.466,1.069),V(-1.414,b.y+.219,b.z+.468)]});
    lead(positive?'red':'black',positive?posProbe:negProbe,[right.position.x+x,.531,right.position.z-.144],
      {probe:true,mat,rotation,route:(a,b)=>b.z>2?[V(a.x+.278,1.148,b.z-.449)]:folded?
        positive?[V(.264,.985,2.37),V(.154,.618,-.802),V(-3.89,.64,-1.138),V(b.x,1.389,-1.629)]:
          [V(.47,.591,2.72),V(.22,1.061,-.413),V(b.x+.196,2.332,-1.642)]:
        positive?[V(3.311,.748,1.176),V(.343,.64,.993),V(-2.34,1.168,1.265),V(b.x-.194,b.y-.51,b.z+.322)]:
        [V(3.567,.845,1.473),V(2.819,1.895,1.386),V(b.x+.416,b.y-.157,b.z+.408)]});
  }
  return {
    support:base,
    focusDirection:obj=>obj===views.dial?obj.getWorldDirection(V()):V(.04,.16,1),
    fitBounds:folded?new T.Box3(V(-5.1,0,-4.2),V(5.2,6.12,5.21)):new T.Box3(V(-7.399,.16,-1.94),V(7.399,6.296,3.327)),
    view:folded?{target:[0,2.75,.52],position:[.05,16.56,19.1],padding:.842}:{target:[0,3.064,.477],position:[1.04,8.61,19.3],padding:.934},
    paint(s,rows){
      const q=potential(s),ok=s.powered&&s.red==='A'&&s.black==='B';
      const reading=q.volts==null?'—':fmt(q.volts,3)+' V';
      digits(reading);balance(ok?reading:'—');
      source.update(s.sourceV,s.powered,60,fmt);
      dial.point((q.volts??0)/s.sourceV);
      for(const [i,r] of resistors.entries()){
        r.text(fmt(s['r'+(i+1)],s['r'+(i+1)]%1?1:0)+' Ω');
        if(!s.slots[i])r.obj.scale.setScalar(.797);else r.obj.scale.setScalar(1);
      }
      bigKnob.rotation.z=(.5-s.r4/500)*4.9;
      const data=rows.filter(v=>['sourceV','r1','r2','r3'].every(key=>s[key]===v[key]));
      const stop=Math.max(120,Math.min(500,Math.ceil(Math.max(s.r4,...data.map(v=>v.r4))*1.22/10)*10));
      const curve=x=>potential({...s,r4:x}).delta,range=Math.max(.1,Math.ceil(Math.max(Math.abs(curve(0)),Math.abs(curve(stop)))*10)/10);
      const bottom=[['R₄',fmt(s.r4)+' Ω'],['UAB',ok?reading:'—']];
      plot({title:str('CẦU WHEATSTONE','WHEATSTONE'),status:ok?balanced(s)?str('Cân bằng','Balanced'):Math.abs(q.delta)<.0005?str('< 0,5 mV','< 0.5 mV'):str('Lệch','Unbalanced'):str('Chờ đo','Standby'),
        xLabel:'R₄ (Ω)',yLabel:'UAB (V)',domain:[0,stop],range:[-range,range],curve:ok?curve:null,
        marker:ok?[s.r4,q.delta]:null,points:data.map(v=>[v.r4,v.differenceV]),bottom,top:[['VA',ok?fmt(q.a,3)+' V':'—'],['VB',ok?fmt(q.b,3)+' V':'—'],bottom[1]],
        signal:ok?'±'+fmt(s.sourceV,2)+' V':'',revision:[s.r1,s.r2,s.r3,s.sourceV]});
    }
  };
}
