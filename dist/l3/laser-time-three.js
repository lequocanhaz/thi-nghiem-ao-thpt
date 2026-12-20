import {laboratory} from './precision-bench.js?v=193';
import {line,drawText} from './precision-display.js?v=193';
import {mountPad,socket,switchKey,stand,refreshEvery} from './measurement-three.js?v=194';
import {go,complete,running} from './measurement-practice.js?v=194';
import {ticks,result} from './laser-time-practice.js?v=194';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,laser);}
function laser({T,k,V,root,part,post,lead,button,adjust,views,screen,str,fmt,clamp,send,folded,apparatus,heldPart}){
  const {group,box,cyl,ring,label,top,panel,hit,wire,screw,knurl,chassis,
    blueSteel,satin,chrome,enamel,edge,jade,signal,cream,rubber,red,brass}=k;
  const width=folded?10.65:14.6,scale=folded?.8:1;
  const z=folded?.61:.37,y=.943,zero=-width/2+2.91*scale,unit=(width/2-zero-1.049*scale)/200;
  const at=d=>zero+d*unit;
  const rail=chassis(root,0,z,width,1.89,str('THỜI GIAN BAY     •     RAY QUANG HỌC','TIME OF FLIGHT     •     OPTICAL BENCH'));
  box(rail,blueSteel,0,.626,0,width-.52,.332,1.19,.053);
  for(const i of [-1,1]){
    box(rail,rubber,0,.783,.375*i,width-.684,.081,.133,.029);
    cyl(rail,chrome,0,.872,.375*i,.068,width-.671,'x');
    box(rail,enamel,i*(width/2-.286),.712,0,.148,.501,1.365,.064);
    screw(rail,i*(width/2-.286),.967,0,true,.7);
  }
  const scaleWidth=200*unit+.373;
  const rule=panel(rail,zero+100*unit,.629,.624,scaleWidth,.369,4096,152);
  rule.update((g,W,H)=>{
    g.fillStyle='#fcfefd';g.fillRect(0,0,W,H);
    for(let i=0;i<=200;i++){
      const x=(.1865+i*unit)*W/scaleWidth,big=i%10===0;
      g.fillStyle=i%50===0?'#b8361b':'#154371';
      g.fillRect(x,0,big?6:3,big?54:i%5===0?37:21);
      if(big)k.text(g,''+i,x,101,81,g.fillStyle,134);
    }
  });
  label(rail,zero-.66,.651,.612,.665,.285,'cm','#0d678c','white',.81);
  const sourceX=zero-scale*1.153;
  const trayZ=folded?3.144:2.94;
  const tray=chassis(root,0,trayZ,width-.296,2.14,str('BỘ QUANG ĐIỆN    •    QUANH LAB','OPTOELECTRONICS    •    QUANH LAB'),jade);
  const centers=[-width*.353,-width*.129,width*.312];
  const trayNames=[str('Phát thu','Tx / Rx'),str('Gương','Reflector'),str('Dao động kí','Scope')];
  for(const [i,x] of centers.entries()){
    const size=[2.75,1.89,3.355][i]*scale;
    mountPad(k,tray,x,.523,0,size,1.383).visible=false;
    top(tray,x,.47,.844,size,.235,(i+1)+'    '+trayNames[i],null,k.ink,.915);
    k.repeat(tray,k.unitBox,blueSteel,2,(o,n)=>{
      o.scale.set(.053,.066,1.324);o.position.set(x+(n?1:-1)*(size*.5-.122),.562,0);
    });
  }
  const idle=s=>!running(s);
  const frame=group(root);
  const dock=(x,w)=>{
    const m=group(root,x,y,z);
    for(const sign of [-1,1])box(m,signal,w*.5*sign,0,0,.053,.052,1.104,.018);
    return {mark:m,mount:hit(root,x,y+.176,z,w,.365,1.123),can:idle,follow:true};
  };
  function carriage(a,w,color){
    box(a,satin,0,.079,0,w,.158,1.154,.037);
    box(a,color,0,.196,0,w+.049,.172,1.269,.052);
    for(const i of [-1,1])for(const j of [-1,1])screw(a,i*(w/2-.151),.284,j*.464,true,.74);
    for(const i of [-1,1])box(a,blueSteel,0,.022,i*.47,w,.061,.125,.023);
    stand(k,a,0,.279,0,.31);
    cyl(a,chrome,0,.666,0,.112,.451);
    ring(a,brass,0,.65,0,.117,.022);
  }
  // Two coaxial instrument ports at different heights. The corner cube
  // returns a parallel, displaced beam into the lower photodiode.
  const source=group(root);source.scale.setScalar(scale);views.source=source;
  carriage(source,1.743,enamel);
  box(source,edge,-.212,1.529,0,1.699,1.358,1.16,.136);
  box(source,enamel,-.212,1.553,0,1.75,1.256,1.221,.112);
  box(source,cream,-.221,1.551,.613,1.59,1.132,.044,.019);
  box(source,chrome,.667,1.546,0,.091,1.311,1.177,.04);
  for(const j of [-1,1]){
    const h=1.533+j*.324;
    cyl(source,rubber,.894,h,0,.283,.418,'x');
    for(let i=0;i<4;i++)cyl(source,satin,.766+i*.067,h,0,.299,.023,'x');
    cyl(source,j>0?red:jade,1.096,h,0,.29,.098,'x');
    cyl(source,blueSteel,1.144,h,0,.222,.022,'x');
    cyl(source,k.flat(j>0?0xff5252:0x61efdc),1.157,h,0,j>0?.083:.157,.011,'x');
    for(const i of [-1,1])screw(source,-.22+.67*i,1.55+j*.437,.642,false,.623);
  }
  k.repeat(source,k.unitBox,rubber,12,(o,i)=>{o.position.set(-.81+i*.108,2.21,0);o.scale.set(.046,.018,.627);});
  label(source,-.224,1.862,.642,1.035,.224,'LASER   •   650 nm',null,k.ink,.91);
  label(source,-.2,1.549,.644,1.239,.332,'Tx   /   Rx','#137f88','white',.82);
  const ok=k.led(source,.161,1.245,.639,.078);
  label(source,-.451,1.246,.645,.739,.198,'SYNC',null,k.ink,.89);
  const mountSource=dock(sourceX,1.694*scale);
  part('source',source,[centers[0],.567,trayZ],[sourceX,y,z],{
    ...mountSource,target:hit(source,-.105,1.298,0,2.064,2,1.259),lift:1.079,delay:670});
  const reflector=group(root);reflector.scale.setScalar(scale);views.mirror=reflector;
  carriage(reflector,1.057,jade);
  const slide=group(reflector);
  box(slide,blueSteel,.197,1.516,0,.476,1.492,1.351,.114);
  box(slide,cream,.163,1.538,0,.478,1.397,1.388,.074);
  cyl(slide,chrome,.083,1.533,0,.674,.259,'x');
  cyl(slide,edge,-.033,1.533,0,.609,.116,'x');
  const mirrorDisk=group(slide,-.103,1.533,0);mirrorDisk.rotation.y=-pi/2;
  const face=panel(mirrorDisk,0,0,.003,1.174,1.174,768,768,true);
  face.update((g,W)=>{
    g.translate(W/2,W/2);
    for(let i=0;i<6;i++){
      g.rotate(pi/3);g.beginPath();g.moveTo(0,0);g.arc(0,0,366,0,pi/3);g.closePath();
      const shade=g.createLinearGradient(48,0,256,235);
      shade.addColorStop(0,['#86d5f4','#d7eeff','#478cbd'][i%3]);shade.addColorStop(1,'#f9ffff');
      g.fillStyle=shade;g.fill();g.strokeStyle='#3975a5';g.lineWidth=5;g.stroke();
    }
  });
  ring(mirrorDisk,satin,0,0,.009,.596,.029,true);
  for(const n of [-1,1])cyl(mirrorDisk,k.flat(n>0?0xff2e1e:0xfc9934),0,n*.324,.013,.05,.011,'z');
  const alignKnob=knurl(slide,.138,1.38,.691,.218,brass);
  const offset=k.dataLabel(slide,.14,1.882,.705,.892,.238,'#0c7c88','white');
  const pos=k.dataLabel(reflector,0,.449,.67,1.356,.343,'#125a92','white');
  box(reflector,edge,0,.446,.622,1.426,.385,.08,.036);
  box(reflector,signal,-.103,-.016,.66,.055,.512,.033,.009);
  // Keep the ruler and its index legible together in the close-up.
  views.scale=hit(reflector,-.103,.093,.664,3.782,1.117,.38);
  const mirrorDock=dock(at(30),1.061*scale);
  const roller=hit(reflector,0,.436,.626,1.588,.941,.361);
  const setting=hit(slide,.166,1.427,.782,.812,.82,.521);
  part('mirror',reflector,[centers[1],.567,trayZ],s=>[at(s.distanceCm)+.103*scale,y,z],{
    ...mirrorDock,target:hit(reflector,.17,1.214,0,.83,2.264,1.34),delay:650,
    tap:s=>send({type:'distanceCm',value:s.distanceCm===150?30:150})});
  adjust(roller,'slider',{can:s=>idle(s)&&s.mirror,focusObject:reflector,
    action:(p,s,o)=>({type:'distanceCm',value:clamp(s.distanceCm+Math.round((p.x-o.x)/unit),30,200)}),
    tap:s=>({type:'distanceCm',value:s.distanceCm===150?30:150})});
  adjust(setting,'alignment',{can:s=>idle(s)&&s.mirror,focusObject:reflector,
    action:(p,s,o)=>({type:'offsetMm',value:clamp(s.offsetMm+Math.round((p.y-o.y)/.082),-10,10)}),
    tap:s=>({type:'offsetMm',value:s.offsetMm?0:1})});
  const refFlag=group(root,0,.926,z+.615);
  box(refFlag,signal,0,.071,0,.578,.269,.08,.029);
  label(refFlag,0,.073,.047,.514,.221,'d₀',null,'#513500',.94);
  const optical=group(frame,zero,y+1.533*scale,z);
  const beams=[],cores=[];
  for(const side of [1,-1]){
    const groupBeam=group(optical,0,side*.324*scale,0);
    const mat=k.flat(0xf93625,{transparent:true,opacity:.84,depthWrite:false});
    cyl(groupBeam,mat,.5,0,0,.017,1,'x');
    cyl(groupBeam,k.flat(0xff5631,{transparent:true,opacity:.14,depthWrite:false}),.5,0,0,.049,1,'x');
    const pulse=group(optical,0,side*.324*scale,0);
    k.mesh(pulse,new T.SphereGeometry(.102,20,12),k.flat(0xffef60),0,0,0,false).scale.x=2.12;
    k.mesh(pulse,new T.SphereGeometry(.162,20,12),k.flat(0xff481a,{transparent:true,opacity:.32,depthWrite:false}),0,0,0,false).scale.x=2.26;
    beams.push(groupBeam);cores.push(pulse);
  }
  // Controller and BNC patch bay. The removable channel cassette plugs
  // into the scope base. Its two input sockets move with the cassette.
  const sx=folded?1.829:2.376,sz=-2.51;
  const screenW=folded?5.751:7.134,screenH=folded?3.47:4.174;
  const {display,plot}=screen({x:sx,y:folded?6.621:7.385,z:sz-.256,w:screenW,h:screenH,yaw:-.03,tilt:-.116,
    caption:'QUANH LAB   /   DSO   •   2 CH'});
  const standX=folded?-3.354:-4.23;
  const ctrl=chassis(root,standX,sz+.063,folded?3.198:4.393,2.226,str('MÁY PHÁT XUNG','PULSE GENERATOR'));
  const level=folded?2.595:3.102;
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=i*1.536*scale,z=j*.641;
    stand(k,ctrl,x,.463,z,.257);
    cyl(ctrl,satin,x,(level+.583)/2,z,.102,level-.532);
    ring(ctrl,brass,x,level-.213,z,.119,.025);
  }
  box(ctrl,blueSteel,0,level-.062,0,4.109*scale,.121,2.052,.057);
  const faceplate=group(ctrl,0,level,0);
  faceplate.scale.setScalar(folded?.773:1);
  box(faceplate,enamel,0,1.361,0,4.056,2.717,1.97,.162);
  box(faceplate,satin,0,1.361,.972,3.959,2.618,.145,.065);
  box(faceplate,cream,0,1.36,1.047,3.85,2.504,.092,.038);
  for(const j of [-1,1]){
    k.vents(faceplate,j*2.027,1.648,-.67,12);
    for(const i of [-1,1])screw(faceplate,1.778*j,1.357+i*1.107,1.094,false,.84);
  }
  label(faceplate,0,2.373,1.103,3.255,.301,'PULSE    /    TOF - 02',null,k.ink,.824);
  const lcd=k.screen(faceplate,-.603,1.791,1.104,2.055,.723,'#80ffdb','#12394c');
  const whiteKnob=knurl(faceplate,1.153,1.783,1.109,.341);
  k.graduations(faceplate,1.153,1.78,1.119,.477);
  const markButton=switchKey(k,faceplate,.97,.548,1.103,1.141,.442,str('MỐC','REF'),jade);
  const sendButton=switchKey(k,faceplate,.97,1.082,1.104,1.141,.421,str('PHÁT','SEND'));
  button(markButton,'reference',()=>({type:'mark'}));
  button(sendButton,'pulse',go);
  adjust(whiteKnob,'range',{can:idle,focusObject:ctrl,
    action:(p,s,o)=>({type:'distanceCm',value:clamp(s.distanceCm+Math.round((p.x-o.x)*48),30,200)}),
    tap:s=>({type:'distanceCm',value:s.distanceCm>=150?30:150})});
  const controllerPosts=[socket(k,faceplate,-1.297,.674,1.105,red,'Tx'),socket(k,faceplate,-.355,.674,1.105,rubber,'Rx')];
  const bankHeight=folded?2.223:2.663;
  const bank=group(root,sx,bankHeight,sz+.894);
  for(const i of [-1,1]){
    const x=sx+i*2.337*scale;
    box(root,blueSteel,x,bankHeight*.5,sz+.894,.402,bankHeight,1.035,.051);
    box(root,satin,x,bankHeight*.5,sz+1.412,.246,bankHeight-.078,.026,.011);
    box(root,rubber,x,.087,sz+.894,.685,.163,1.293,.058);
  }
  bank.scale.setScalar(scale);
  box(bank,enamel,0,1.313,0,5.786,2.28,1.213,.136);
  box(bank,satin,0,1.31,.575,5.679,2.159,.144,.063);
  box(bank,cream,0,1.305,.657,5.591,2.071,.085,.036);
  for(const i of [-1,1]){
    box(bank,rubber,i*2.337,.094,0,.512,.187,.785,.069);
    screw(bank,i*2.565,.509,.701);
    screw(bank,i*2.565,2.117,.701);
  }
  const inlet=group(bank,-.724,1.352,.529);
  box(inlet,rubber,0,0,.178,3.425,1.738,.091,.044);
  const slot=group(inlet,0,0,.235);
  box(slot,signal,0,0,0,3.158,1.484,.063,.027);
  box(slot,cream,0,0,.032,3.029,1.344,.053,.022);
  label(slot,0,0,.066,2.35,.567,str('3   •   CẮM MÔ-ĐUN','3   •   INPUT MODULE'),null,k.ink,.77);
  const slotPos=[sx-.724*scale,bankHeight+1.352*scale,bank.position.z+.72*scale];
  const scope=group(root);
  scope.scale.setScalar(scale);
  box(scope,edge,0,0,0,3.201,1.549,.427,.109);
  box(scope,cream,0,0,.206,3.084,1.456,.117,.051);
  for(const i of [-1,1])for(const j of [-1,1])screw(scope,i*1.391,j*.582,.268,false,.779);
  for(let i=0;i<2;i++){
    const x=i?.77:-.77;
    const jack=socket(k,scope,x,-.217,.269,i?rubber:red,i?'B':'A');
    post(i?'B':'A',jack);
    label(scope,x,.412,.274,1.021,.269,i?'CH2   /   Rx':'CH1   /   Tx',i?'#176778':'#be3222','white',.86);
  }
  const slotHit=hit(inlet,0,0,.231,3.03,1.598,.532);
  const modulePick=hit(scope,0,0,0,3.24,1.56,.456);
  part('scope',scope,[centers[2],.56+.776*scale,trayZ],slotPos,{mark:slot,mount:slotHit,target:modulePick,
    badge:false,can:idle,delay:781,lift:2.922,minY:.78*scale, tap:()=>send({type:'read'})});
  const readButton=switchKey(k,bank,1.739,.681,.698,1.178,.429,str('ĐỌC','READ'),jade);
  const peakButton=switchKey(k,bank,1.739,1.225,.698,1.178,.428,str('ĐỈNH','PEAK'));
  button(readButton,'read',()=>({type:'read'}));
  button(peakButton,'peak',()=>({type:'peak'}));
  const dt=k.dataLabel(bank,1.737,1.912,.715,1.463,.549,'#154775','#94ffe4');
  for(let i=0;i<2;i++){
    const x=width*.056+(i?.446:-.446)*scale;
    cyl(tray,blueSteel,x,.544,0,.297,.168);
    ring(tray,chrome,x,.634,0,.228,.033);
    top(tray,x,.463,.722,.638,.284,i?'B':'A');
    lead(i?'black':'red',controllerPosts[i],[x,.611,trayZ],{mat:i?rubber:red,
      rotation:(_,fitted)=>new T.Euler(fitted?-.31:-pi/2,0,0),
      route:(a,b)=>b.z>1.65?[V(a.x+.069,1.609+i*.245,-.648),V(a.x+.291,1.205+i*.123,.261),V(a.x+.566,.759,1.644),V(b.x-.762,.732,2.383)]:
        [V(a.x+.058,bankHeight-.523,-.725),V(a.x+.549,.864+i*.215,-.72),V((a.x+b.x)/2,.697+i*.188,-.759),V(b.x-.282,1.176+i*.215,-.71),V(b.x-.088,bankHeight-.483,-.635)]});
  }
  const triggerCable=group(ctrl);
  wire(triggerCable,blueSteel,[[0,level+.248,-.658],[-1.788,.615,-.643],[-2.3,.143,.454],
    [sourceX-standX-.299,.117,1.427],[sourceX-standX,.742,2.17],[sourceX-standX,y+1.298*scale,z-sz-.61*scale-.063]],.043);

  const cursor=group(display.head);
  const tx=x=>screenW*((154+76*x)/1440-.5);
  const h=screenH*.506;
  box(cursor,k.flat(0xe25b14),0,.051,.235,.017,h,.012,.003);
  cyl(cursor,signal,0,h/2+.051,.242,.088,.039,'z');
  const cursorHit=hit(cursor,0,.051,.252,.371,h+.242,.112);
  adjust(cursorHit,'cursor',{can:complete,focusObject:display.face,
    action:(p,s,o)=>({type:'cursorNs',value:clamp(Math.round(100*(s.cursorNs+(p.x-o.x)/(tx(1)-tx(0))))/100,0,16)}),
    tap:()=>({type:'peak'})});
  const last=refreshEvery(68);
  function draw(s,progress,force){
    const light=s.source&&s.mirror,visible=light&&(running(s)||complete(s)||!!s.refCm);
    const received=Math.abs(s.offsetMm)<=2;
    const length=s.distanceCm*unit;
    for(let i=0;i<2;i++){
      beams[i].visible=visible&&(!i||received);
      beams[i].scale.x=length;
      cores[i].visible=running(s)&&(i===0?progress<=.5:progress>.5);
      cores[i].position.x=length*(i===0?progress*2:(1-progress)*2);
    }
    if(!last(force))return;
    const q=result(s);
    const ready=complete(s),hasTrace=!!s.refCm,ref=s.refCm?ticks(s.refCm)/100:0;
    const newTime=q?.timeNs,offset=ready?s.cursorNs-ref:null;
    const traceVoltage=1-.064*Math.abs(s.offsetMm);
    const status=running(s)?str('Đang phát','Pulse'):ready?str('Đã thu','Acquired'):
      !received?str('Lệch tâm','No return'):hasTrace?str('Đã lưu mốc','Ref stored'):str('Chờ mốc','Standby');
    lcd(s.read?fmt(q.speedKmS,0)+' km/s':!received?'—':s.refCm?'d₀ '+s.refCm+' cm':'—');
    dt(ready?fmt(offset,2)+' ns':'Δt   —');
    plot({
      title:str('DAO ĐỘNG KÍ','OSCILLOSCOPE'),status,header:'#136a94',
      top:[['d₀',s.refCm?s.refCm+' cm':'—'],['t₀',s.refCm?fmt(ref,2)+' ns':'—'],['t',ready?fmt(s.cursorNs,2)+' ns':'—']],
      bottom:[['t₀',hasTrace?fmt(ref,2)+' ns':'—'],['t',ready?fmt(s.cursorNs,2)+' ns':'—'],['Δt',ready?fmt(offset,2)+' ns':'—']],
      revision:[s.distanceCm,s.offsetMm,hasTrace,ready,running(s)?Math.round(progress*30):0],
      custom(g,W){
        const X=t=>154+t*76;
        drawText(g,str('Xung phát','Trigger'),45,177,41,'#ab3421','left',384);
        drawText(g,str('Mốc thu','Reference'),W/2,177,41,'#087e71');
        drawText(g,str('Xung thu','Return'),W-61,177,41,'#155dd2','right',372);
        for(let n=0;n<=16;n++){
          const x=X(n);
          line(g,x,218,x,619,n%2?'#e0eaf2':'#c4d9ec',3);
          if(!(n%2))drawText(g,''+n,x,659,46);
        }
        for(let y=219;y<=620;y+=50)line(g,X(0),y,X(16),y,'#ceddea',2);
        for(let i=0;i<2;i++){
          const y=368+215*i;
          drawText(g,'CH'+(1+i),76,y-48,41,i?'#1a56a2':'#ab3421');
          line(g,X(0),y,X(16),y,i?'#799fc3':'#cca399',4);
        }
        drawText(g,str('Thời gian  t  (ns)','Time  t  (ns)'),747,728,43);
        const impulse=(t,y,color,amp,dashed=false)=>{
          g.beginPath();
          for(let i=-70;i<=70;i++){
            const x=t+i/100;
            if(x>=0&&x<=16)g.lineTo(X(x),y-amp*Math.exp(-.5*((x-t)/.216)**2));
          }
          if(dashed)g.setLineDash([17,8]);
          g.lineWidth=10;g.strokeStyle=color;g.stroke();g.setLineDash([]);
        };
        if(hasTrace){
          impulse(0,368,'#d24224',132);
          impulse(ref,583,'#078170',153,true);
          if(ready)impulse(newTime,583,'#155dd2',153*traceVoltage);
          if(running(s))line(g,X(progress*16),217,X(progress*16),619,'#f7a41b',7);
        }
      }
    });
  }
  return {support:rail,theme:'optics',
    fitBounds:new T.Box3(V(-width/2-.065,0,-3.675),V(width/2+.065,9.971,trayZ+1.271)),
    view:{target:[-.04,4.376,.309],position:folded?[-1.468,10.7,22]:[-3.467,10.27,21],padding:.963},
    focusDirection(obj){return obj===reflector?V(-1,.32,.77):obj===source?V(.8,.25,1):V(.01,.107,1);},
    paint(s,rows,busy,assembling){
      const mounted=s.mirror&&!assembling;
      const dx=at(s.distanceCm)+.103*scale;
      if(mounted&&heldPart()!==reflector)reflector.position.x=dx;
      roller.visible=setting.visible=mounted;
      slide.position.y=.039*s.offsetMm;
      alignKnob.rotation.z=-s.offsetMm*.217;
      whiteKnob.rotation.z=(115-s.distanceCm)/85*2.28;
      offset(fmt(s.offsetMm,0)+' mm');pos(s.distanceCm+' cm');
      refFlag.visible=!!s.refCm&&Math.abs(s.distanceCm-s.refCm)>7;
      refFlag.position.x=at(s.refCm??30);
      mirrorDock.mark.position.x=mirrorDock.mount.position.x=dx;
      ok(s.red==='A'&&s.black==='B'&&s.mirror&&Math.abs(s.offsetMm)<=2);
      cursor.visible=complete(s)&&apparatus.graph().visible;
      cursor.position.x=tx(s.cursorNs);
      triggerCable.visible=s.source;
      draw(s,apparatus.progress(s),true);
    },
    tick(s){if(!running(s))return false;draw(s,apparatus.progress(s),false);return true;}
  };
}
