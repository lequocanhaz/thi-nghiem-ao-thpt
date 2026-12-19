import {laboratory} from './precision-bench.js?v=193';
import {pattern,nearest} from './precision-young.js?v=193';
import {beam,lensBarrel,sliderBase,wavelengthRGB} from './precision-optics.js?v=193';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,young);}
function young({T,V,k,root,part,button,adjust,screen,views,send,clamp,fmt,str,folded}){
  const {group,box,cyl,ring,label,top,hit,panel,shadow,wire,knurl,screw,chassis,
    edge,brass,satin,chrome,cream,rubber,red,enamel,signal,blueSteel,jade,ink}=k;
  const width=folded?10.631:13.514,railZ=folded?-1.207:-.632;
  const sourceX=folded?-3.993:-5.248,slitsX=folded?-1.423:-2.234,ratio=folded?.021:.0273;
  const at=cm=>slitsX+cm*ratio;
  const cradle=.86,h=2.293,axis=cradle+h;
  const bench=chassis(root,0,railZ,width,2.042,str('RAY QUANG HỌC     •     GIAO THOA YOUNG','OPTICAL BENCH     •     YOUNG'));
  const rail=group(root,0,0,railZ);
  box(rail,edge,0,.593,0,width-.379,.244,1.604,.069);
  for(const d of [-1,1]){
    box(rail,satin,0,.76,.525*d,width-.704,.208,.286,.055);
    box(rail,rubber,0,.858,.523*d,width-.734,.012,.086,.005);
    box(rail,enamel,d*(width/2-.267),.707,0,.295,.479,1.793,.069);
    for(const j of [-1,1])screw(rail,d*(width/2-.246),.945,j*.576,true,.844);
    screw(rail,d*(width/2-.246),.704,.897);
  }
  const ruleWidth=ratio*300+.419;
  const rule=panel(rail,at(150),.661,.823,ruleWidth,.327,2048,118);
  rule.update((g,W,H)=>{
    g.fillStyle='white';g.fillRect(0,0,W,H);
    for(let cm=0;cm<=300;cm+=5){
      const major=cm%50===0,x=(.2095+cm*ratio)/ruleWidth*W;
      g.fillStyle=ink;g.fillRect(x-2,0,major?6:4,major?44:24);
      if(major)k.text(g,String(cm),x,79,52,ink,89);
    }
  });
  label(rail,sourceX,.644,.819,1.829,.224,'D   /   cm','#1457a8','white');
  const trayZ=folded?2.763:2.369;
  const tray=chassis(root,0,trayZ,folded?10.032:11.862,folded?2.435:2.503,str('LASER     /     KHE ĐÔI     /     MÀN ĐO','LASER     /     DOUBLE SLIT     /     SCREEN'));
  const homes=[folded?-3.17:-4.256,folded?-.727:-.599,folded?2.615:3.791];
  const names=[str('LASER','LASER'),str('KHE ĐÔI','DOUBLE SLIT'),str('MÀN','SCREEN')];
  for(const [i,x] of homes.entries()){
    box(tray,blueSteel,x,.475,0,1.665,.036,1.47,.017);
    box(tray,rubber,x,.497,0,1.475,.018,1.289,.008);
    top(tray,x,.477,.953,1.683,.254,(i+1)+'   '+names[i],null,ink,.87);
    for(const d of [-1,1])screw(tray,x+d*.959,.468,.025,true,.785);
  }
  const dock=x=>{
    const mark=group(rail,x,.894,0);
    box(mark,signal,0,0,0,.942,.061,.732,.025);
    return {mark,mount:hit(rail,x,.999,0,1.261,.527,1.259)};
  };

  const laser=group(root);
  sliderBase(k,laser);
  box(laser,red,0,1.619,0,1.535,.337,.834,.111);
  const instrument=group(laser,0,h,0);
  const laserTube=lensBarrel(T,k,instrument,{r:.431,l:1.795,paint:red});laserTube.rotation.y=pi/2;
  for(const side of [-1,1]){
    const brace=group(instrument,side*.606,0,0);
    ring(brace,brass,0,0,0,.45,.048,true).rotation.y=pi/2;
    box(brace,satin,0,-.442,0,.144,.268,.713,.043);
    screw(brace,0,-.445,.361,false,.736);
  }
  label(instrument,0,.118,.431,1.001,.21,'LASER   •   2','#f3d047','#3a2602',.86);
  const lambda=k.dataLabel(instrument,0,-.131,.431,1.141,.227,'#b9161d','white');
  const lamp=group(instrument,-.279,.464,0);
  cyl(lamp,rubber,0,.012,0,.195,.115);
  cyl(lamp,jade,0,.096,0,.148,.118);
  const dot=cyl(lamp,red,0,.158,0,.078,.015);
  const buttonPower=hit(lamp,0,.091,0,.537,.441,.519);
  const laserTarget=hit(laser,0,1.447,0,2.106,2.569,.938);
  button(buttonPower,'power',s=>s.laser?{type:'lamp'}:{type:'fit',part:'laser'});
  part('laser',laser,[homes[0],.511,trayZ],[sourceX,cradle,railZ],{...dock(sourceX),
    target:laserTarget,lift:1.496,tap:()=>send({type:'lamp'})});

  const plate=group(root);
  sliderBase(k,plate,.963,1.186);
  const frame=group(plate,0,h,0);
  views.plate=frame;
  const plateWidth=1.652;
  box(frame,enamel,0,.013,0,plateWidth+.082,1.739,.172,.068);
  box(frame,satin,0,0,.083,plateWidth,1.635,.078,.039);
  const slitSurface=panel(frame,0,0,.127,1.493,1.506,768,768);
  const slitBack=panel(frame,0,0,-.093,1.56,1.573,768,768);
  slitBack.face.rotation.y=pi;
  let lastSep=-1;
  function aperture(um){
    if(um===lastSep)return;
    lastSep=um;
    for(const side of [slitSurface,slitBack])side.update((g,W,H)=>{
      g.fillStyle='#10223a';g.fillRect(0,0,W,H);
      g.fillStyle='#0c1929';g.fillRect(73,131,W-146,H-269);
      g.fillStyle='#e1efff';
      for(const d of [-1,1])g.fillRect(W/2+d*(24+.139*um)-7,H*.255,14,H*.498);
      k.text(g,str('HAI KHE','TWO SLITS'),W/2,76,71,'white',W-48);
      k.text(g,'a = '+fmt(um/1000,2)+' mm',W/2,693,74,'#88e4ff',W-48);
    });
  }
  for(const i of [-1,1])for(const d of [-1,1])screw(frame,i*.763,d*.747,.126,false,.682);
  const plateTarget=hit(plate,0,1.792,0,1.702,2.712,.251);
  part('plate',plate,[homes[1],.508,trayZ],[slitsX,cradle,railZ],{...dock(slitsX),target:plateTarget,
    rotation:(_,fit)=>new T.Euler(0,fit?-pi/2:0,0),lift:1.27});

  const sensor=group(root),card=group(sensor,0,h,0);
  sliderBase(k,sensor,1.21,1.427);
  box(sensor,enamel,0,1.01,0,1.129,.143,.257,.046);
  const screenWidth=folded?3.439:3.993,scale=screenWidth/24000;
  box(card,edge,0,0,0,screenWidth+.353,2.571,.224,.107);
  box(card,chrome,0,0,.089,screenWidth+.297,2.496,.079,.039);
  box(card,cream,0,0,.129,screenWidth+.237,2.434,.079,.039);
  for(const i of [-1,1])for(const d of [-1,1])screw(card,i*(screenWidth*.5+.036),d*1.104,.17,false,.777);
  const white=panel(card,0,.074,.187,screenWidth,1.32,2048,606);
  views.fringes=card;
  const ticks=panel(card,0,-.822,.181,screenWidth,.411,2048,209);
  ticks.update((g,W,H)=>{
    g.fillStyle='#e9f0fa';g.fillRect(0,0,W,H);
    for(let i=-60;i<=60;i++){
      const x=(i+60)/120*W,big=i%10===0;
      g.fillStyle=ink;g.fillRect(x-2,0,big?6:3,big?83:42);
      if(big)k.text(g,String(-i/5),Math.min(W-50,Math.max(50,x)),139,74,ink,99);
    }
  });
  const displayDistance=k.dataLabel(card,0,.997,.183,screenWidth-.14,.359,'#154f9a','white');
  // Frosted screen: read from the rear without the slit holder or laser
  // obstructing the close-up. Positive x points to the right when viewed from the rear.
  const back=group(card,0,0,-.136);
  back.rotation.y=pi;
  box(back,cream,0,0,0,screenWidth+.24,2.439,.069,.03);
  const diffusion=white.face.clone();
  diffusion.position.z=.046;
  back.add(diffusion);
  const backScale=panel(back,0,-.822,.053,screenWidth,.411,2048,209);
  backScale.update((g,W,H)=>{
    g.fillStyle='#e9f0fa';g.fillRect(0,0,W,H);
    for(let i=-60;i<=60;i++){
      const x=(i+60)/120*W,big=i%10===0;
      g.fillStyle=ink;g.fillRect(x-2,0,big?6:3,big?83:42);
      if(big)k.text(g,String(i/5),Math.min(W-50,Math.max(50,x)),139,74,ink,99);
    }
  });
  const rearLabel=k.dataLabel(back,0,.997,.048,screenWidth-.14,.359,'#1454a1','white');
  const pointer=group(card);
  box(pointer,rubber,0,-.016,.206,.035,1.545,.026);
  box(pointer,signal,0,-.016,.228,.022,1.545,.013);
  box(pointer,signal,0,-1.176,.23,.329,.219,.179,.054);
  screw(pointer,0,-1.175,.325,false,.841);
  const marks=[-1,1].map(d=>{
    const m=group(card,0,0,.212);
    box(m,k.flat(d<0?0x33ddff:0xff8760),0,.063,0,.017,1.327,.012);
    label(m,0,.673,.026,.203,.235,d<0?'1':'2',d<0?'#0652a7':'#ba3411','white');
    return m;
  });
  const rearMarks=marks.map((m)=>{const twin=m.clone();back.add(twin);twin.position.z=.076;return twin;});
  const rearPointer=group(back);
  box(rearPointer,rubber,0,-.016,.063,.038,1.545,.023);
  box(rearPointer,signal,0,-.016,.084,.024,1.545,.011);
  box(rearPointer,signal,0,-1.176,.105,.329,.219,.179,.054);
  screw(rearPointer,0,-1.175,.204,false,.828);
  const moveBase=group(sensor,.873,.064,0);moveBase.rotation.y=pi/2;
  box(moveBase,signal,0,-.042,0,.302,.414,.114,.037);
  box(moveBase,red,.038,-.201,0,.067,.224,.04);
  const dHead=k.dataLabel(moveBase,0,.26,.067,1.36,.261,'#1659a9','white');
  const manual=hit(sensor,0,1.794,0,screenWidth+.164,3.446,.276);
  const dockScreen=dock(at(150));
  part('screen',sensor,[homes[2],.509,trayZ],s=>[at(s.distanceCm),cradle,railZ],{
    ...dockScreen,target:manual,follow:true,rotation:(_,fit)=>new T.Euler(0,fit?-pi/2:0,0),lift:1.839
  });
  const normal=V(-1,0,0);
  const projectScreen=p=>new T.Plane().setFromNormalAndCoplanarPoint(normal,p);
  const probePoint=p=>Math.round((railZ-p.z)/scale);
  const selectProbe=(p,s)=>({type:'probe',value:nearest(s,probePoint(p))});
  let tapped=0;
  for(const [surface,id] of [[white.face,'fringe-screen'],[diffusion,'frosted-screen']])adjust(surface,id,{
    can:s=>!!s.distanceCm,surface:projectScreen,focusObject:card,
    start:p=>{tapped=probePoint(p);},action:selectProbe,tap:s=>({type:'probe',value:nearest(s,tapped)})
  });
  for(const [object,id,d] of [[pointer,'probe',.239],[rearPointer,'rear-probe',.115]])adjust(hit(object,0,-.102,d,.172,1.992,.153),id,{
    can:s=>!!s.distanceCm,surface:projectScreen,focusObject:card,
    action:(p,s,o)=>({type:'probe',value:nearest(s,s.probeUm-(p.z-o.z)/scale)}),
    tap:()=>({type:'mark'})
  });
  const baseHandle=hit(sensor,0,.269,0,1.634,.729,1.549);
  adjust(baseHandle,'screen-distance',{
    can:s=>!!s.distanceCm,focusObject:sensor,
    action:(p,s,o)=>({type:'distance',value:clamp(s.distanceCm+10*Math.round((p.x-o.x)/(10*ratio)),50,300)}),
    tap:s=>s.lamp?{type:'mark'}:{type:'screen'}
  });
  const beams=Array.from({length:3},(_,i)=>beam(T,k,root,i?.015:.024));
  const {plot}=screen({x:folded?.154:-1.131,y:folded?6.574:6.658,z:folded?-4.809:-4.628,
    w:folded?6.507:6.162,h:3.588,yaw:-.29,tilt:-.213,caption:'I   •   YOUNG'});
  let previousKey='';
  function patternImage(s,q,rgb,lit){
    const key=[s.apertureUm,s.distanceCm,s.wavelengthNm,lit].join('/');
    if(key===previousKey)return;
    previousKey=key;
    white.update((g,W,H)=>{
      g.fillStyle='#f8faff';g.fillRect(0,0,W,H);
      if(!lit){
        k.text(g,str('MÀN QUAN SÁT','SCREEN'),W/2,H*.494,H*.179,'#5a7395',W*.87);
        return;
      }
      const a=g.createImageData(W,1);
      for(let j=0;j<W;j++){
        const I=q.along((j+.5-W/2)*24000/W);
        const value=.92*I**.72;
        a.data.set([6+rgb[0]*value,12+rgb[1]*value,23+rgb[2]*value,255],4*j);
      }
      g.putImageData(a,0,0);g.imageSmoothingEnabled=false;
      g.drawImage(g.canvas,0,0,W,1,0,0,W,H);
    });
  }
  return {
    theme:'optics',support:bench,
    fitBounds:new T.Box3(V(-width/2,0,-3.135),V(width/2,8.312,3.742)),
    view:folded?{target:[-.073,3.487,.375],position:[-8.392,14.3,20],padding:.937}:
      {target:[-.213,3.669,.036],position:[-10.743,9.013,18.698],padding:.969},
    focusDirection:obj=>obj===card&&manual.visible===false?V(1,.032,.012):
      obj===frame&&plate.rotation.y<-1?V(-.61,.231,.89):V(-.132,.167,1),
    paint(s,rows,busy,assembling){
      const q=pattern(s),lit=!!(q&&s.laser&&s.lamp),rgb=wavelengthRGB(s.wavelengthNm);
      const color=new T.Color();
      color.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,T.SRGBColorSpace);
      manual.visible=!s.distanceCm;
      diffusion.raycast=white.face.raycast=s.distanceCm?T.Mesh.prototype.raycast:noHit;
      back.visible=!!s.distanceCm;
      const distance=s.distanceCm??150;
      if(s.distanceCm&&(!busy||Math.abs(sensor.position.z-railZ)<.001))sensor.position.x=at(distance);
      pointer.visible=!!s.distanceCm;
      pointer.position.x=-s.probeUm*scale;rearPointer.position.x=-pointer.position.x;
      rearLabel('D = '+fmt(distance/100,2)+' m   •   x (mm) →');
      dot.material=s.lamp?k.greenLed:red;
      displayDistance(s.distanceCm?'D = '+fmt(distance/100,2)+' m    •    ← x (mm)':'−12   …   +12 mm');
      dHead(distance+' cm');
      moveBase.visible=!!s.distanceCm;
      lambda(s.wavelengthNm+' nm');
      aperture(s.apertureUm??400);
      patternImage(s,q,rgb,lit);
      for(const [i,m] of marks.entries()){
        const value=i?s.secondUm:s.firstUm;
        m.visible=lit&&value!=null;m.position.x=-(value??0)*scale;
        rearMarks[i].visible=m.visible;rearMarks[i].position.x=-m.position.x;
      }
      const gap=1.56*(24+.139*(s.apertureUm??400))/768;
      const show=s.lamp&&!assembling&&s.laser;
      beams[0](show?V(sourceX+1.121,axis,railZ):null,V(s.apertureUm?slitsX-.116:at(distance)-.194,axis,railZ),color);
      for(const [i,d] of [-1,1].entries())beams[i+1](lit&&!assembling?V(slitsX+.105,axis,railZ+gap*d):null,
        V(at(distance)-.203,axis,railZ-s.probeUm*scale),color);
      const x=s.probeUm/1000;
      const sample=s.secondUm===null?'—':fmt(Math.abs(s.firstUm-s.secondUm)/1000,2)+' mm';
      const span=q?clamp(Math.ceil(q.scaleUm*.003)*2,2,12):12;
      const center=clamp(x,-12+span,12-span);
      const bottom=[['x',fmt(x,2)+' mm'],['i',sample]];
      plot({title:str('GIAO THOA YOUNG','DOUBLE SLIT'),status:s.wavelengthNm+' nm',
        xLabel:'x (mm)',yLabel:'I / I₀',domain:[center-span,center+span],range:[0,1],
        curve:lit?u=>q.along(u*1000):null,marker:lit?[x,q.intensity]:null,
        points:lit?[s.firstUm,s.secondUm].filter(v=>v!=null).map(v=>[v/1000,q.along(v)]):[],
        revision:[s.distanceCm,s.apertureUm,lit],signal:lit?str('Cường độ ','Intensity ')+fmt(q.intensity*100)+'%':'',
        bottom,top:[['λ',s.wavelengthNm+' nm'],['a',s.apertureUm?s.apertureUm+' µm':'—'],['D',s.distanceCm?distance+' cm':'—'],bottom[1]]});
    }
  };
}
function noHit(){}
