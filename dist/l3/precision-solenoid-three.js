import {laboratory} from './precision-bench.js?v=193';
import {bobbin,railScale} from './precision-coil.js?v=193';
import {central,fieldReading} from './precision-solenoid.js?v=193';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,solenoid);}
function solenoid({T,V,k,root,part,post,lead,button,adjust,views,screen,send,str,fmt,clamp,folded,heldPart}){
  const {group,box,cyl,ring,wire,label,top,hit,screw,chassis,enamel,edge,brass,chrome,satin,cream,red,
    jade,ink,rubber,blueSteel,signal,knurl}=k;
  const scale=.119,L=50*scale,z=folded?-2.282:-.58,axis=2.385;
  const platform=chassis(root,0,z,8.496,3.311,str('ỐNG DÂY LÕI KHÔNG KHÍ     •     L = 0,50 m','AIR CORE SOLENOID     •     L = 0.50 m'));
  const cradle=group(root,0,0,z);
  box(cradle,blueSteel,0,.536,.113,7.97,.137,1.139,.055);
  box(cradle,cream,0,.616,.113,7.812,.051,.989,.023);
  for(const side of [-1,1]){
    const shoe=group(cradle,side*(L/2+.034),.622,0);
    box(shoe,enamel,0,.11,0,.76,.218,1.97,.086);
    for(const d of [-1,1])screw(shoe,0,.22,d*.737,true);
    const arc=k.mesh(shoe,new T.TorusGeometry(.974,.153,12,60,pi*.786),blueSteel,0,1.775,0);
    arc.rotation.order='YXZ';arc.rotation.y=pi/2;arc.rotation.z=-pi*.893;
    box(shoe,satin,0,.433,0,.396,.713,.639,.068);
    box(shoe,edge,0,.759,0,.484,.382,.929,.069);
    for(const d of [-1,1])cyl(shoe,brass,0,1.433,d*.911,.139,.389,'x');
  }
  const mark=group(cradle,0,.731,0);
  box(mark,signal,0,0,0,1.12,.08,.718,.032);
  const coil=bobbin(T,k,root,{length:L,radius:.817,window:true,capacity:112});
  const carrier=coil.housing;
  views.coil=carrier;
  const identity=k.dataLabel(carrier,0,.841,.423,2.052,.259,'#1650a4','white');
  const tray=chassis(root,0,folded?4.19:2.729,8.093,folded?2.714:2.928,
    str('CUỘN DÂY    /    CẢM BIẾN HALL','WINDING    /    HALL SENSOR'));
  const homeZ=tray.position.z-.309;
  for(const side of [-1,1]){
    const support=group(tray,side*2.446,.484,-.298);
    box(support,blueSteel,0,.184,0,.349,.332,1.887,.072);
    box(support,rubber,0,.347,0,.369,.071,1.561,.034);
    for(const i of [-1,1])screw(support,0,.356,i*.821,true,.724);
  }
  part('coil',carrier,[0,1.642,homeZ],[0,axis,z],{lift:1.41,mark,
    target:hit(carrier,0,0,0,L+.239,1.724,1.649),
    mount:hit(cradle,0,1.898,0,L,1.927,1.76),minY:1.462});
  top(tray,-2.942,.47,1.118,.762,.319,'1  •  N',null,ink,.819);
  const rail=group(cradle,0,folded?1.096:.958,1.335);
  box(rail,satin,0,0,0,8.104,.626,.227,.066);
  box(rail,edge,0,-.012,.116,7.778,.514,.064,.031);
  railScale(k,group(rail,0,.004,.152),{length:scale*60/.948,w:.442,highlight:12});
  cyl(rail,chrome,0,.353,0,.053,7.82,'x');
  for(const side of [-1,1]){
    const x=3.949*side;
    box(rail,edge,x,-.056,0,.267,.774,.37,.072);
    screw(rail,x,-.02,.19,false,.85);
    box(rail,jade,side*scale*12,.301,.132,.053,.196,.071);
  }
  label(rail,0,-.378,.137,2.464,.194,str('VÙNG ĐO   ±12 cm','RANGE   ±12 cm'),'#00746f','white',.838);
  const probe=group(root),hall=group(probe);
  cyl(hall,rubber,0,0,0,.177,.536,'x');
  cyl(hall,jade,-.247,0,0,.211,.068,'x');
  cyl(hall,chrome,.219,0,0,.21,.087,'x');
  cyl(hall,signal,-.307,0,0,.127,.061,'x');
  const arrow=group(hall);
  box(arrow,cream,0,0,.181,.298,.047,.012);
  for(const d of [-1,1])box(arrow,cream,.101,d*.037,.18,.126,.034,.017).rotation.z=-d*.658;
  const stick=cyl(probe,satin,.817,0,0,.076,1.173,'x');
  const grip=group(probe,1.491,0,0);
  cyl(grip,jade,0,0,0,.143,.599,'x');
  for(let i=-2;i<=2;i++)cyl(grip,rubber,.111*i,0,0,.148,.041,'x');
  const holder=group(tray,1.35,.542,1.004);
  box(holder,blueSteel,0,.024,0,2.875,.11,.492,.045);
  for(const side of [-1,1])box(holder,rubber,side*.919,.112,0,.105,.148,.373,.046);
  top(tray,-.724,.471,1.089,1.134,.306,'2  •  HALL',null,ink,.81);
  const socket=group(cradle,3.883,axis,0);
  cyl(socket,chrome,0,-.862,0,.103,1.687);
  cyl(socket,edge,0,-1.615,0,.24,.311);
  cyl(socket,edge,0,0,0,.265,.337,'x');
  cyl(socket,jade,.17,0,0,.215,.065,'x');
  cyl(socket,satin,.22,0,0,.128,.062,'x');
  const probeMark=group(socket,0,.31,0);
  const extend=length=>{stick.scale.y=length;stick.position.x=.156+length*.5;};
  part('hall',probe,[.55,.854,tray.position.z+1.004],s=>[scale*s.positionCm,axis,z],{
    follow:true,lift:2.526,mark:probeMark,mount:hit(socket,0,0,0,.89,1.01,1.253),minY:.769,
    target:hit(probe,.559,0,0,1.768,.494,.499),
    tap:s=>send(rotate(s)),delay:872,
    route:(from,to,fit)=>{
      const off=fit?from:to,inside=fit?to:from;
      const port=V(3.503,axis,z);
      const offset=V(3.503,axis+2.6,off.z);
      const path=new T.CubicBezierCurve3(off,offset,V(port.x,axis+1.85,z),port);
      return u=>{
        const f=fit?u:1-u;
        if(f<.563)path.getPoint(f/.563,probe.position);
        else probe.position.lerpVectors(port,inside,(f-.563)/.437);
        grip.visible=f<.444;
        extend(f<.563?1.183-.808*Math.min(1,f/.498):Math.max(.342,3.878-probe.position.x));
      };
    }
  });
  const slider=group(rail,0,.351,0);
  box(slider,signal,0,0,.012,.465,.256,.459,.072);
  cyl(slider,brass,0,0,.262,.125,.124,'z');
  screw(slider,0,0,.322,false,.75);
  box(slider,red,0,-.236,.178,.046,.296,.031);
  const gripMark=hit(slider,0,-.093,.142,.673,.647,.569);
  const dial=knurl(socket,0,.027,.259,.164,brass);
  const readAngle=k.dataLabel(socket,0,.436,0,.768,.269,'#005e8c','white');
  views.probe=rail;
  function rotate(s){return {type:'turn-probe',value:(s.orientation+90)%270};}
  button(dial,'turn-hall',s=>s.hall?rotate(s):{type:'fit',part:'hall'});
  adjust(gripMark,'probe-slider',{
    onMove:s=>{probe.position.x=s.positionCm*scale;},
    can:s=>s.hall,focusObject:rail,
    action:(p,s,o)=>({type:'move-probe',value:clamp(s.positionCm+Math.round((p.x-o.x)/scale),-30,30)}),
    tap:rotate
  });
  const terminals=group(cradle,0,1.573,1.142);
  for(const i of [-1,1]){
    const x=3.536*i;
    const label=i<0?'A':'B';
    box(terminals,cream,x,-.119,0,.527,1.119,.31,.076);
    const port=k.post(terminals,x,-.022,.157,i<0?red:rubber,label);
    post(label,port);
    wire(terminals,k.copper,[[x,0,0],[x,.321,-.291],[i*3.215,.138,-.86],[i*2.974,.179,-1.034]],.038);
  }
  const supply=k.supply(root,folded?-2.515:-6.031,folded?1.602:-.474,'A');
  if(folded)supply.a.scale.set(.742,.665,.701);
  button(supply.sw,'power',()=>({type:'toggle-current'}));
  adjust(supply.knob,'current-dial',{
    action:(p,s,o)=>({type:'select-current',value:clamp(s.currentA+Math.round((p.x-o.x)*2),0,5)}),
    tap:s=>({type:'select-current',value:(s.currentA+1)%6})
  });
  const rackX=folded?-.033:-6.063,rackZ=folded?1.348:2.376;
  const rack=chassis(root,rackX,rackZ,folded?1.821:2.957,1.867,'DC');
  for(const i of [-1,1]){
    const x=i*(folded?.366:.548);
    ring(rack,satin,x,.484,0,.158,.023);
    cyl(rack,rubber,x,.487,0,.134,.057);
    top(rack,x,.477,.511,.353,.276,i<0?'+':'−',null,i<0?'#c02227':ink);
    const sign=i<0;
    lead(sign?'positive':'negative',sign?supply.positive:supply.negative,[rackX+x,.508,rackZ],
      {mat:sign?red:rubber,rotation:(s,fitted)=>new T.Euler(fitted?-.215:-pi/2,0,0),
        route:(a,b)=>b.z>rackZ-.1?[V(a.x-.183,.785,rackZ+.478)]:folded?
          [V(-1.112,.914,2.784),V(-1.056,.809,.284),V(b.x,.672,.049)]:
          sign?[V(-4.395,.686,1.596),V(b.x,.659,1.811)]:[V(-4.56,.743,1.432),V(-2.412,.912,1.696),V(b.x,.923,1.768)]});
  }
  const mx=folded?2.606:6.135;
  const {plot}=screen({x:folded?.293:mx,y:folded?5.768:4.235,z:folded?-4.201:-1.647,
    w:folded?5.483:3.977,h:folded?2.992:2.656,yaw:folded?0:-.164,caption:'B   •   HALL'});
  const meter=group(root,mx,0,folded?1.602:.119);
  if(folded)meter.scale.set(.733,.694,.694);
  const meterBase=chassis(meter,0,0,3.491,2.367,str('CẢM BIẾN TỪ','MAGNETIC SENSOR'));
  box(meterBase,enamel,0,1.491,0,3.28,2.064,2.091,.145);
  box(meterBase,satin,0,1.499,1.002,3.174,1.956,.181,.082);
  box(meterBase,cream,0,1.491,1.076,3.101,1.861,.099,.048);
  for(const i of [-1,1])for(const j of [-1,1])screw(meterBase,i*1.426,1.5+j*.774,1.126,false,.77);
  label(meterBase,0,2.201,1.134,2.501,.246,'QUANH    •    TESLAMETER',null,ink,.816);
  const reading=k.screen(meterBase,0,1.704,1.161,2.51,.621,'#84ffde','#0b223d');
  box(meterBase,jade,.599,.971,1.186,1.183,.461,.189,.075);
  label(meterBase,.599,.971,1.286,1.037,.244,str('ĐỌC B','READ B'),null,'white',.917);
  cyl(meterBase,edge,-.881,.964,1.213,.236,.159,'z');
  cyl(meterBase,satin,-.881,.964,1.316,.152,.114,'z');
  button(hit(meterBase,0,1.491,1.17,3.06,1.789,.289),'read',()=>({type:'read-probe'}),meterBase);
  const cableStart=meterBase.localToWorld(V(-.881,.964,1.352));
  const cableStop=socket.localToWorld(V(.254,0,0));
  wire(root,rubber,[cableStart.toArray(),[cableStart.x+.023,cableStart.y-.375,cableStart.z+.465],
    [folded?4.345:4.636,.423,folded?1.587:1.015],[4.312,cableStop.y-.53,z+.167],cableStop.toArray()],.043);
  const line=group(cradle,0,3.647,0);
  const arrows=k.repeat(line,new T.ConeGeometry(.094,.263,20),jade,7,(o,i)=>{o.position.set(.699*(i-3),0,0);o.rotation.z=-pi/2;});
  cyl(line,jade,0,0,0,.021,4.728,'x');
  const caption=k.dataLabel(line,0,.349,.022,2.901,.352,'#007c7e','white');
  const holderDial=k.dataLabel(cradle,0,1.613,.919,2.82,.215,'#0e5090','white');
  const sense=hit(hall,0,0,0,.665,.519,.518);
  button(sense,'hall-angle',s=>s.hall?rotate(s):{type:'fit',part:'hall'});
  return {
    support:platform,
    fitBounds:folded?new T.Box3(V(-4.51,0,-4.21),V(4.48,7.826,5.749)):new T.Box3(V(-7.842,.136,-1.905),V(8.294,5.822,4.226)),
    view:folded?{target:[0,2.69,.221],position:[.763,17.426,19.41],padding:.883}:
      {target:[.267,2.577,.785],position:[1.331,8.184,19.983],padding:.936},
    focusDirection:obj=>obj===rail?V(.011,folded?.905:.438,1):V(.233,.191,1),
    paint(s,rows,busy){
      const current=s.closed?(s.positive==='A'?1:-1)*s.currentA:0;
      const b=fieldReading(s);
      coil.count({300:48,500:80,700:112}[s.turns]);
      identity(s.turns+str(' vòng',' turns'));
      if(!busy||heldPart()!==probe&&Math.abs(probe.position.z-z)<.001){
        extend(s.hall?Math.max(.342,3.878-probe.position.x):1.183);
        grip.visible=!s.hall;
      }
      hall.rotation.z=-s.orientation*pi/180;
      if(s.hall&&(!busy||heldPart()===gripMark)){
        probe.position.x=scale*s.positionCm;
        extend(Math.max(.342,3.878-probe.position.x));
      }
      slider.visible=s.hall;slider.position.x=s.positionCm*scale;
      dial.rotation.z=-s.orientation*pi/180;
      readAngle(s.hall?s.orientation+'°':'—');
      line.visible=s.closed&&s.currentA>0;
      arrows.scale.x=current<0?-1:1;
      caption((current<0?'←  ':'')+'B   '+fmt(Math.abs(current)*s.turns*8e-4*pi,3)+' mT'+(current>0?'  →':''));
      holderDial(s.hall?'x = '+s.positionCm+' cm   •   α = '+s.orientation+'°':'HALL    /    ±12 cm');
      reading(b==null?'—':fmt(b)+' µT');
      supply.update(s.currentA,s.closed,5,fmt);
      const m=s.turns*4e-7*pi/.5*1000*(s.orientation===90?0:s.orientation===0?1:-1);
      const max=Math.ceil(s.turns*4e-7*pi/.5*5000);
      const data=rows.filter(r=>s.turns===r.turns&&s.orientation===r.orientation);
      plot({title:str('TỪ TRƯỜNG','SOLENOID'),status:'N = '+s.turns,
        domain:[-5,5],range:[-max,max],xLabel:'I (A)',yLabel:'B (mT)',signal:'α = '+s.orientation+'°',
        revision:[s.turns,s.orientation,s.coil],curve:s.coil?x=>x*m:null,
        marker:b==null?null:[current,b/1000],points:data.map(r=>[r.currentA,r.fieldMicroT/1000]),
        bottom:[['I',s.closed?current+' A':'—'],['B',b==null?'—':fmt(b/1000,4)+' mT']],
        top:[['N',s.turns],['I',s.closed?current+' A':'—'],['B',b==null?'—':fmt(b)+' µT']]});
    }
  };
}
