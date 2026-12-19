import {laboratory} from './precision-bench.js?v=193';
import {bobbin} from './precision-coil.js?v=193';
import {duration,limitMs,peak,signalAt} from './precision-induction.js?v=193';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,induction);}
function induction({T,k,V,root,part,button,lead,post,adjust,screen,views,send,clamp,fmt,str,apparatus,folded,heldPart}){
  const {group,cyl,ring,label,top,box,hit,panel,screw,chassis,knurl,wire,red,cream,rubber,signal,edge,
    satin,chrome,blueSteel,brass,enamel,jade}=k;
  const x=folded?-2.463:-2.465,z=folded?-.933:-.365,y=2.942,unit=.156;
  const height=h=>y+unit*h;
  const deck=chassis(root,x-.366,z,folded?4.267:5.347,3.308,str('CẢM ỨNG   •   FARADAY','INDUCTION   •   FARADAY'));
  const tower=group(root,x,0,z);
  const sx=-1.984;
  k.turn(tower,satin,sx,.46,0,[[0,0],[.478,0],[.482,.089],[.376,.141],[.245,.149],[.218,.332],[.195,.369],[0,.369]]);
  ring(tower,chrome,sx,.576,0,.395,.026);
  cyl(tower,chrome,sx,4.73,0,.118,8.019);
  cyl(tower,edge,sx,8.713,0,.161,.144);
  for(const side of [-1,1])screw(tower,sx+side*.289,.61,0,true);
  box(tower,edge,sx,y+2.012,.118,.673,5.437,.164,.06);
  const scale=panel(tower,sx,y+2.32,.209,.595,5.218,226,2048);
  scale.update((g,W,H)=>{
    g.fillStyle='#fbfcff';g.fillRect(0,0,W,H);
    for(let i=0;i<=30;i++){
      const row=H*(.5-(i*unit-2.32)/5.218);
      const big=i%5===0;
      g.fillStyle=big?'#0f3563':'#5a7188';
      g.fillRect(big?W*.616:W*.758,row,big?W*.384:W*.242,big?8:4);
      if(big)k.text(g,String(i),W*.306,row,80,'#123768',W*.531);
    }
  });
  label(tower,sx,8.107,.208,.623,.274,'cm','#144989','white',.907);
  const upperPivot=group(tower,sx,8.401,0);
  for(const level of [.983,y-.724,8.401]){
    const clampBar=level===8.401?group(upperPivot,-sx,0,0):group(tower,0,level,0);
    box(clampBar,edge,-1.049,0,-.538,2.303,.199,.283,.061);
    box(clampBar,satin,sx,0,-.229,.395,.412,.684,.068);
    cyl(clampBar,brass,sx,0,-.516,.114,.618,'x');
    knurl(clampBar,sx-.265,0,-.429,.158,satin).rotation.y=-pi/2;
    box(clampBar,enamel,0,0,-.494,.538,.327,.364,.062);
    ring(clampBar,blueSteel,0,0,0,.433,.056);
    if(level===y-.724)ring(clampBar,satin,0,0,0,.734,.072);
    for(const side of [-1,1])screw(clampBar,side*.497,0,-.386,false,.695);
  }
  cyl(tower,edge,0,.561,0,.698,.197);
  ring(tower,brass,0,.663,0,.581,.046);
  cyl(tower,rubber,0,.733,0,.524,.156);
  const tube=group(root);
  const glass=k.shell(tube,k.glass,0,0,0,.37,.37,7.682);
  glass.renderOrder=6;
  glass.material=k.glass.clone();glass.material.opacity=.222;
  for(let i=-1;i<=1;i+=2){
    cyl(tube,k.blueSteel,i*.356,0,-.062,.012,7.57);
    k.turn(tube,edge,0,i*3.741,0,[[.335,-.047],[.383,-.047],[.383,.047],[.335,.047],[.335,-.047]]);
  }
  box(tube,edge,0,3.242,.366,.67,.61,.054,.024);
  label(tube,0,3.253,.398,.519,.451,'1',null,'white',.81);
  for(const d of [-1,1])ring(tube,k.chrome,0,d*3.82,0,.37,.023);
  for(const d of [-1,1])cyl(tube,k.flat(0xe3f8ff,{transparent:true,opacity:.63,depthWrite:false}),d*.329,0,.164,.019,7.591);
  const tubeMark=group(tower,0,1.129,0);
  ring(tubeMark,signal,0,0,0,.39,.049);
  const trayX=folded?.154:-6.642,trayZ=folded?2.747:1.335;
  const tray=chassis(root,trayX,trayZ,folded?8.946:2.027,folded?2.647:4.345,str('BỘ CẢM ỨNG','INDUCTION KIT'));
  const tubeX=folded?.154:-6.634,tubeZ=folded?3.564:-.034;
  for(const i of (folded?[-1,1]:[1])){
    cyl(tray,blueSteel,folded?i*3.56:0,.54,folded?.817:-1.361,.438,.152);
    ring(tray,rubber,folded?i*3.56:0,.609,folded?.817:-1.361,.386,.04);
  }
  part('tube',tube,[tubeX,folded?1.029:4.449,tubeZ],[x,4.692,z],
    {mark:tubeMark,rotation:(_,fit)=>new T.Euler(0,0,!fit&&folded?pi/2:0),
      target:hit(tube,0,0,0,.831,7.657,.814),mount:hit(tower,0,4.718,0,.844,7.434,.814),
      lift:folded?1.512:.645,minY:folded?.937:4.345});
  const winding=bobbin(T,k,root,{length:.987,radius:.79,capacity:40,axis:'y',window:true});
  const coil=winding.housing;views.coil=coil;
  const number=k.dataLabel(coil,0,-.519,.979,1.038,.22,'#134c99','white');
  box(coil,edge,0,-.52,.944,1.091,.232,.054,.022);
  for(const i of [-1,1])ring(coil,brass,0,.417*i,0,.829,.014);
  const coilTarget=group(tower,0,y-.587,0);
  ring(coilTarget,signal,0,0,0,.699,.056);
  // The magnet and the spool are threaded onto the guide from above.
  // For removal follow the same arc in reverse. No per-frame curve creation.
  const overGuide=obj=>(from,to,fit)=>{
    const off=fit?from:to,clip=fit?to:from,entry=V(x,9.233,z);
    const a=V(x,9.698,Math.max(z+2.636,off.z));
    const b=V(off.x,Math.max(8.632,off.y+1.32),a.z);
    const path=new T.CubicBezierCurve3(off,b,a,entry);
    return u=>{
      const f=fit?u:1-u;
      if(obj===coil)upperPivot.rotation.y=1.16*Math.min(1,Math.max(0,(1-f)*6));
      if(f<.605)path.getPoint(f/.605,obj.position);
      else obj.position.lerpVectors(entry,clip,(f-.605)/.395);
    };
  };
  const coilHome=[folded?-2.734:-6.624,1.092,folded?2.204:2.479];
  part('coil',coil,coilHome,[x,y,z],{mark:coilTarget,target:hit(coil,0,0,0,1.915,1.194,1.915),
    mount:hit(tower,0,y,0,1.938,1.325,1.931),delay:1020,route:overGuide(coil)});
  const magnet=group(root),body=group(magnet);
  views.magnet=magnet;
  for(const i of [-1,1]){
    cyl(body,i<0?red:enamel,0,i*.286,0,.241,.571);
    ring(body,chrome,0,i*.553,0,.219,.018);
    label(body,0,i*.279,.248,.326,.362,i<0?'N':'S',null,'white',.91);
  }
  cyl(body,cream,0,0,0,.249,.061);
  const mx=folded?-.686:-6.118,mz=folded?2.045:1.066;
  cyl(tray,edge,mx-trayX,.562,mz-trayZ,.354,.205);
  ring(tray,satin,mx-trayX,.683,mz-trayZ,.306,.038);
  const latch=group(tower,0,0,0);
  const recess=group(latch,0,.019,0);
  ring(recess,signal,0,0,0,.373,.057);
  box(latch,enamel,-1.102,0,-.04,1.438,.228,.252,.069);
  box(latch,red,-1.522,.005,.212,.369,.056,.064,.019);
  const knob=knurl(latch,-1.135,0,.144,.213,brass);
  const mark=k.dataLabel(latch,-.804,.389,.001,1.193,.364,'#1757aa','white');
  for(const side of [-1,1])box(latch,blueSteel,.367*side,0,0,.102,.369,.568,.032);
  const release=group(latch,.772,.002,.033);
  box(release,edge,0,0,0,.855,.693,.317,.12);
  cyl(release,signal,0,0,.217,.272,.178,'z');
  ring(release,brass,0,0,.312,.237,.017,true);
  label(release,0,.023,.313,.427,.302,'↓',null,'#183661',.965);
  const drop=s=>({type:s.phase==='running'?'stop':'start'});
  button(release,'release',drop);
  adjust(knob,'height',{
    can:s=>s.phase!=='running',
    action:(p,s,o)=>({type:'heightCm',value:clamp(s.heightCm+Math.round((p.y-o.y)/unit),8,30)}),
    tap:s=>({type:'heightCm',value:s.heightCm<30?s.heightCm+1:8}),
    focusObject:latch
  });
  part('magnet',magnet,[mx,1.247,mz],s=>[x,height(s.heightCm),z],{
    mark:recess,badge:false,follow:true,target:hit(magnet,0,0,0,.568,1.174,.589),
    mount:hit(latch,0,0,0,.651,1.41,.611),tap:s=>send(drop(s)),minY:.964,
    can:s=>s.phase!=='running',delay:932,
    route:overGuide(magnet)
  });
  const jacks=group(tower,1.374,1.42,.024);
  const windingLeads=group(jacks);
  box(jacks,edge,0,0,0,.689,1.876,.615,.102);
  box(jacks,cream,0,0,.302,.63,1.781,.071,.032);
  for(let i=0;i<2;i++){
    const id=i?'B':'A';
    const jack=k.post(jacks,0,.344-.801*i,.345,i?rubber:red,id);
    post(id,jack);
    wire(windingLeads,k.copper,[[0,.345-.801*i,-.144],[.151,1.044,-.253],[-.292,1.503-.403*i,-.192],[-.675,1.593-.388*i,-.196]],.034);
  }
  const displayX=folded?2.291:3.416;
  const {plot,display}=screen({x:displayX,y:folded?5.093:5.547,z:folded?-1.171:-1.323,
    w:folded?4.529:6.149,h:folded?3.179:3.857,yaw:folded?-.019:-.119,caption:'Φ   •   FARADAY'});
  const meter=group(root,displayX,0,folded?.112:.589);
  const meterScale=folded?.752:1;
  meter.scale.setScalar(meterScale);
  chassis(meter,0,0,5.194,2.595,str('VÔN KẾ    •    GHI XUNG','VOLTMETER    •    PULSE'));
  box(meter,enamel,0,1.703,.009,4.993,2.538,2.255,.161);
  box(meter,satin,0,1.699,1.089,4.907,2.44,.182,.087);
  box(meter,cream,0,1.697,1.189,4.816,2.35,.077,.035);
  for(const i of [-1,1])for(const j of [-1,1])screw(meter,i*2.255,1.697+j*1.027,1.228);
  const dial=k.dial(meter,.961,1.692,1.259,1.021,'V',['−3','0','+3']);
  const volts=k.screen(meter,-1.076,2.028,1.252,2.108,.684,'#79ffdc','#0c2942');
  label(meter,-1.163,2.621,1.236,2.05,.22,'VOLT    /    1 ms',null,k.ink);
  const positive=k.post(meter,-1.736,1.033,1.236,red,'+');
  const negative=k.post(meter,-.887,1.033,1.236,rubber,'−');
  const light=k.led(meter,-.353,1.238,1.24,.085);
  button(hit(meter,0,1.916,1.347,4.66,1.555,.237),'read',()=>({type:'read'}),meter);
  const rack=folded?tray:chassis(root,-.128,2.987,1.995,1.504,'V');
  for(const i of [-1,1]){
    const offX=(folded?2.341:0)+i*(folded?.633:.404);
    const offZ=folded?-.446:0;
    cyl(rack,rubber,offX,.516,offZ,.176,.095);
    ring(rack,satin,offX,.562,offZ,.144,.016);
    top(rack,offX,.474,offZ+.373,.619,.267,i<0?'A':'B');
    lead(i<0?'red':'black',i<0?positive:negative,[rack.position.x+offX,.523,rack.position.z+offZ],
      {mat:i<0?red:rubber,rotation:(s,fit)=>new T.Euler(fit?-.167:-pi/2,0,0),
        route:(a,b)=>b.z>1.85?[V(a.x+.122,.739,b.z+.712)]:[V(a.x-.379,.6,a.z-.044),V(b.x+.326,b.y-.416,b.z+1.021)]});
  }
  const cursor=group(display.head);
  const width=display.face.scale.x,ht=display.face.scale.y;
  box(cursor,k.flat(0xe54428),0,.051,.228,.014,ht*.472,.007,.003);
  cyl(cursor,red,0,.051+ht*.235,.241,.091,.032,'z');
  adjust(hit(cursor,0,.051,.231,.226,ht*.514,.091),'trace',{
    can:s=>s.phase==='complete',focusObject:display.face,
    action:(p,s,o)=>({type:'cursor',value:clamp(s.sampleMs+Math.round((p.x-o.x)*limitMs(s)/(.827*width)),0,limitMs(s))})
  });
  let lastFrame=-1,prevState=null,entry=0,exit=0;
  function place(s,t,rows,busy,force=false){
    const now=performance.now();
    const q=signalAt(s,t),visible=s.magnet&&s.coil&&s.red&&s.black&&s.red!==s.black;
    if(!busy&&heldPart()!==magnet&&s.magnet)magnet.position.y=y-q.x*unit*100;
    const mx=limitMs(s);
    cursor.visible=s.phase==='complete';
    cursor.position.x=width*((196+1191*s.sampleMs/mx)/1440-.5);
    dial.point(visible?q.emf/3:0);
    if(!force&&now-lastFrame<52)return;
    lastFrame=now;
    light(visible);
    volts(visible?fmt(q.emf,3)+' V':'—');
    if(s.phase==='running')apparatus.updateStrip({...s,time:t});
    if(prevState!==s){
      entry=peak(s,false);exit=peak(s,true);prevState=s;
    }
    const final=s.phase==='complete',running=s.phase==='running',data=rows.filter(r=>
      r.heightCm===s.heightCm&&s.turns===r.turns&&s.pole===r.polarity&&r.leads===(s.red==='A'?1:-1));
    const bottom=[['t',fmt(t*1000,0)+' ms'],['e',visible?fmt(q.emf,3)+' V':'—']];
    plot({title:str('CẢM ỨNG ĐIỆN TỪ','INDUCTION'),status:running?str('Đang rơi','Falling'):final?str('Xem lại','Review'):str('Chờ thả','Standby'),
      domain:[0,mx],range:[-3,3],xLabel:'t (ms)',yLabel:'e (V)',signal:final?'t₁ = '+entry+'   ·   t₂ = '+exit+' ms':'N = '+s.turns,
      curve:running||final?ms=>!final&&ms>t*1000?null:signalAt(s,ms/1000).emf:null,
      marker:running||final?[1000*t,q.emf]:null,points:data.map(r=>[r.timeMs,r.emfV]),
      revision:[s.heightCm,s.turns,s.pole,s.red],bottom,
      top:[bottom[0],['Φ',visible?fmt(q.phi*1e6,2)+' µWb':'—'],bottom[1]]});
  }
  return {
    support:deck,
    fitBounds:folded?new T.Box3(V(-5.01,.104,-2.27),V(4.941,9.773,3.813)):new T.Box3(V(-7.803,.039,-1.969),V(6.881,9.627,3.818)),
    view:{target:folded?[-.047,4.61,.044]:[-.251,4.544,.126],position:folded?[1.07,10.699,22]:[.727,8.704,21],padding:folded?.958:.963},
    paint(s,rows,busy,assembling){
      if(!assembling)upperPivot.rotation.y=s.coil?0:1.16;
      windingLeads.visible=latch.visible=s.coil&&Math.abs(coil.position.y-y)<.015;
      winding.count({300:20,500:30,700:40}[s.turns]);
      number('N = '+s.turns);body.rotation.z=s.pole===1?0:pi;
      for(const child of body.children)if(child.material?.map?.isCanvasTexture)child.rotation.z=body.rotation.z;
      latch.position.y=height(s.heightCm);
      mark(s.heightCm+' cm');
      place(s,apparatus.elapsed(s),rows,assembling,true);
    },
    tick(s,rows,busy){
      if(s.phase!=='running')return false;
      const t=apparatus.elapsed(s);
      place(s,t,rows,busy);
      return t<duration(s);
    }
  };
}
