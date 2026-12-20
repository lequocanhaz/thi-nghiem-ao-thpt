import {laboratory} from './precision-bench.js?v=193';
import {line,drawText} from './precision-display.js?v=193';
import {glassWall,stand,mountPad,switchKey,refreshEvery} from './measurement-three.js?v=194';
import {flow,regimeName,viscosity} from './reynolds-practice.js?v=194';
import {complete,running,go} from './measurement-practice.js?v=194';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,reynolds);}

// One indexed surface for the entire dye filament. The inlet stays centred.
// Unlike the measured collection, the eddies are illustrative, not CFD.
function filament(T,k,p){
  const strands=15,n=72,sides=6,rings=n+1,size=rings*strands*sides;
  const geometry=new T.BufferGeometry(),indices=[];
  const coords=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
  const cos=[],sin=[];
  for(let j=0;j<sides;j++){cos.push(Math.cos(2*pi*j/sides));sin.push(Math.sin(2*pi*j/sides));}
  for(let t=0;t<strands;t++)for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
    const a=(t*rings+i)*sides,b=a+j,c=a+(j+1)%sides;
    indices.push(b,c,b+sides,c,c+sides,b+sides);
  }
  geometry.setIndex(indices);geometry.setAttribute('position',coords);
  const ink=k.flat(0xc41854,{transparent:true,depthWrite:false,opacity:.8,side:T.DoubleSide});
  ink.forceSinglePass=true;
  const mesh=k.mesh(p,geometry,ink,0,0,0,false);
  mesh.renderOrder=4;mesh.frustumCulled=false;
  const cloud=k.flat(0xf75291,{transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide});
  cloud.forceSinglePass=true;
  const mixing=k.shell(p,cloud,0,-.115,0,.041,.323,3.76);
  const drops=k.repeat(p,new T.SphereGeometry(.037,10,7),k.flat(0xffd1cf),9,()=>{});
  drops.renderOrder=5;drops.frustumCulled=false;
  const marker=new T.Object3D();
  return (q,time)=>{
    const level=q.regime-1,total=level===0?1:level===1?4:strands;
    const speed=.66+Math.min(q.velocity,1)*2.2;
    geometry.setDrawRange(0,total*n*sides*6);
    ink.opacity=level===0?.95:level===1?.81:.58;
    mixing.visible=level===2;
    cloud.opacity=.245+Math.min(.19,Math.max(0,q.re-4000)/27500);
    const phase=speed*time;
    for(let j=0;j<total;j++)for(let i=0;i<rings;i++){
      const u=i/n,y=1.985-u*3.99;
      const spread=Math.min(1,Math.max(0,(u-.071)*(level===1?1.55:3.12)));
      const shift=18*u-4.6*phase,noise=Math.sin(shift*.41+u*5.76+1.88*j);
      const a=j*2.4+shift*.64+noise*.72;
      const amp=level===2?spread*(.031+.224*((j*7)%15)/14):level===1?spread*.094:0;
      const r=level===0?.037:level===1?(j?.014:.032):.014+.016*spread;
      const x=amp*(Math.sin(a)*.78+Math.sin(shift*2.34+j+noise)*.26)
         +(level===1?spread*.068*Math.sin(shift):0);
      const z=amp*(Math.cos(a)*.76+Math.cos(shift*1.88+j)*.24);
      const idx=(j*rings+i)*sides;
      for(let b=0;b<sides;b++)coords.setXYZ(idx+b,x+r*cos[b],y,z+r*sin[b]);
    }
    coords.needsUpdate=true;
    drops.visible=level!==2;
    if(drops.visible){
      for(let j=0;j<drops.count;j++){
        const u=(phase*.324+j/drops.count)%1;
        marker.position.set(level?Math.sin(u*18-4.6*phase)*.05*u:0,1.963-3.93*u,.022);
        marker.scale.set(.66,1.94,.66);marker.updateMatrix();drops.setMatrixAt(j,marker.matrix);
      }
      drops.instanceMatrix.needsUpdate=true;
    }
  };
}

function reynolds({T,V,k,root,views,part,button,adjust,screen,apparatus,str,fmt,clamp,send,folded,labTime}){
  const {group,box,cyl,ring,label,chassis,wire,hit,turn,screw,knurl,repeat,cream,
    enamel,chrome,satin,brass,blueSteel,signal,jade,red,rubber}=k;
  const W=folded?10.89:14.8,tx=folded?-3.772:-4.79,z=-.54,cx=folded?-.825:-1.142;
  const rx=folded?2.832:3.636,scale=folded?.8:1;
  const stage=chassis(root,(tx+cx)/2-.284,z,folded?6.027:7.15,3.53,
    str('BỂ ỔN ÁP   /   ỐNG THỬ   Ø 10 mm','CONSTANT HEAD   /   TEST PIPE   Ø 10 mm'),jade);
  const tower=group(root,tx,0,z);
  const trayZ=2.84,tray=chassis(root,0,trayZ,W,2.837,'',jade);
  const hPipe=folded?-2.84:-4.327,hDye=folded?.843:.672,hCyl=folded?3.517:4.829;
  for(const [i,x] of [hPipe,hDye,hCyl].entries()){
    label(tray,x,.275,1.427,folded?2.207:2.824,.211,(i+1)+'   '+
      [str('Ống thủy tinh','Glass pipe'),str('Bình màu','Dye bottle'),str('Ống đong','Cylinder')][i],
      '#057782','white',.88);
    mountPad(k,tray,x,.536,0,i===0?4.452:i===1?1.971:2.298,i===0?1.45:2.226).visible=false;
  }
  for(const side of [-1,1]){
    const x=side*1.244;
    stand(k,tower,x,.461,-.39,.246);
    cyl(tower,chrome,x,3.369,-.39,.088,5.456);
    for(const y of [.877,5.431,5.757]){
      cyl(tower,blueSteel,x,y,-.39,.137,.163);
      ring(tower,brass,x,y+.044,-.39,.14,.014);
    }
    box(tray,blueSteel,hPipe+side*1.57,.626,0,.313,.158,1.279,.041);
    for(const s of [-1,1])box(tray,satin,hPipe+side*1.57,.777,s*.43,.281,.347,.204,.035).rotation.x=s*.44;
  }
  // Light baffle behind the vertical 10 mm test section.
  box(tower,blueSteel,0,3.565,-.59,1.867,4.353,.134,.06);
  box(tower,cream,0,3.571,-.491,1.779,4.271,.067,.03);
  for(const side of [-1,1]){
    box(tower,jade,side*.848,3.513,-.439,.068,4.077,.084,.032);
    for(const y of [1.69,5.397])screw(tower,side*.691,y,-.45,false,.75);
  }
  repeat(tower,k.unitBox,blueSteel,29,(o,i)=>{
    const major=i%4===0;
    o.scale.set(major?.161:.074,major?.021:.012,.014);
    o.position.set(.714-o.scale.x*.5,5.298-3.566*i/28,-.445);
  });
  const pipeY=3.54,pipe=group(root),column=group(pipe);
  views.pipe=column;
  glassWall(k,column,0,0,0,.418,3.997,.132);
  const water=k.paint(0x46cfea,.02,.143,{transparent:true,opacity:.31,depthWrite:false});
  const full=cyl(column,water,0,0,0,.382,3.978);
  full.renderOrder=2;
  const streak=group(column);
  const colour=filament(T,k,streak);
  for(const side of [-1,1]){
    const y=side*1.949;
    cyl(column,satin,0,y,0,.47,.159);
    ring(column,brass,0,y-side*.047,0,.462,.021);
    cyl(tower,enamel,0,pipeY+side*2.081,0,.477,.131);
    ring(tower,chrome,0,pipeY+side*2.078,0,.475,.018);
  }
  const pipeDock=group(tower,0,pipeY,0);
  for(const side of [-1,1])ring(pipeDock,signal,0,side*1.942,0,.429,.048);
  box(pipeDock,signal,0,0,-.246,.661,.659,.092,.071);
  label(pipeDock,0,0,-.193,.566,.527,'1',null,k.ink,.964);
  const idle=s=>!s.water;
  part('pipe',pipe,[hPipe,1.124,trayZ],[tx,pipeY,z],{
    target:hit(pipe,0,0,0,1.113,4.102,1.08),mount:hit(pipeDock,0,0,0,1.426,3.647,1.146),
    mark:pipeDock,badge:false,minY:1.111,delay:736,lift:1.151,can:idle,
    rotation:(s,fit)=>new T.Euler(0,0,fit?0:pi/2),tap:()=>send({type:'water'})});

  // Header tank, stilling beads, bell mouth, overflow riser and supply hose.
  const head=group(tower,0,5.688,0);
  cyl(head,enamel,0,.052,0,1.387,.149);
  ring(head,chrome,0,.12,0,1.323,.041);
  glassWall(k,head,0,1.082,0,1.286,1.932,.131);
  cyl(head,water,0,.94,0,1.25,1.633);
  ring(head,k.ice,0,1.763,0,1.247,.026);
  const bead=k.paint(0x70d5c3,.154,.224);
  repeat(head,new T.SphereGeometry(.109,12,9),bead,162,(o,i)=>{
    const rad=.474+.705*((i%27)/27),a=2.399963*i;
    o.position.set(rad*Math.sin(a),.242+.164*Math.floor(i/81)+.057*Math.sin(i*6.32),rad*Math.cos(a));
  });
  turn(head,satin,0,.126,0,[[.301,0],[.327,.294],[.353,.445],[.454,.559],[.573,.622],[.554,.656],[.4,.582],[.292,.39],[.273,0]]);
  ring(head,brass,0,.771,0,.558,.025);
  wire(tower,blueSteel,[[1.17,7.423,0],[1.515,7.423,0],[1.618,7.22,0],[1.627,6.261,0],
    [1.629,1.166,0],[1.623,.79,-.26],[1.082,.655,-1.573],[.435,.283,-2.036]],.083);
  wire(tower,k.paint(0x269ccb,.2,.25),[[-.628,5.742,-.437],[-.685,5.428,-.479],[-.929,5.25,-.696],
    [-1.386,4.286,-.829],[-1.4,1.109,-1.144],[-1.013,.612,-1.655],[-.784,.495,-2.201]],.068);
  for(const x of [-1.244,1.244])cyl(head,satin,x,.114,-.39,.131,.237);
  cyl(head,jade,0,2.066,0,1.334,.132);
  ring(head,satin,0,2.139,0,1.278,.036);
  // Keep the full diacritics below the projecting top lip, even at an angle.
  box(head,cream,0,1.719,1.324,1.941,.346,.06,.026);
  label(head,0,1.719,1.359,1.863,.289,str('BỂ ỔN ÁP','CONSTANT HEAD'),null,k.ink,.78);
  button(hit(head,0,1,0,2.509,1.716,2.305),'water',()=>({type:'water'}),head);
  const needle=group(head);
  cyl(needle,chrome,0,1.534,0,.057,1.28);
  cyl(needle,brass,0,.911,0,.073,.163);
  const jet=cyl(needle,k.flat(0xde1a56),0,.452,0,.027,.821);
  const dye=group(root);
  views.dye=dye;
  const dyeMat=k.paint(0xe92763,.04,.197,{transparent:true,opacity:.931,depthWrite:false});
  cyl(dye,brass,0,.103,0,.191,.204);
  cyl(dye,chrome,0,.273,0,.405,.146);
  glassWall(k,dye,0,.853,0,.493,1.036,.198);
  cyl(dye,dyeMat,0,.751,0,.464,.829);
  ring(dye,red,0,1.167,0,.445,.018);
  cyl(dye,satin,0,1.404,0,.514,.106);
  cyl(dye,jade,0,1.491,0,.462,.126);
  ring(dye,chrome,0,1.541,0,.423,.018);
  label(dye,0,.814,.509,.773,.273,str('MÀU','DYE'),'#b8104f','white',.839);
  cyl(dye,brass,0,.247,.378,.104,.41,'z');
  const tap=group(dye,0,.261,.615);
  box(tap,red,0,0,0,.727,.153,.133,.063);
  screw(tap,0,0,.074,false,.82);
  const dyeMark=group(head,0,2.162,0);
  ring(dyeMark,signal,0,0,0,.434,.061);
  label(dyeMark,0,.422,0,.68,.59,'2','#ef8411','white',.878);
  const installed=hit(dye,0,.783,.077,1.265,1.631,1.318);
  part('dye',dye,[hDye,.561,trayZ],[tx,7.853,z],{target:installed,mark:dyeMark,badge:false,
    mount:hit(dyeMark,0,.476,0,1.431,1.094,1.359),delay:844,lift:1.822,minY:.544,
    can:idle,tap:()=>send({type:'inject'})});
  const dyeHit=hit(dye,0,.76,.627,1.233,1.638,.49);
  button(dyeHit,'inject',()=>({type:'inject'}),dye);

  // Water leaves through the regulating valve. The hose ends above a
  // diverter which only points at the cylinder during timed collection.
  const valve=group(tower,0,1.016,0);
  cyl(valve,brass,0,.235,0,.23,.493);
  cyl(valve,brass,0,0,.076,.277,.642,'z');
  cyl(valve,chrome,.266,0,0,.169,.641,'x');
  for(let i=0;i<3;i++)cyl(valve,jade,.41+i*.095,0,0,.19,.064,'x');
  const wheel=group(valve,0,0,.508);
  ring(wheel,red,0,0,0,.399,.089,true);
  for(let i=0;i<3;i++)box(wheel,red,0,0,0,.073,.776,.082,.034).rotation.z=pi*i/3;
  cyl(wheel,satin,0,0,.044,.111,.18,'z');screw(wheel,0,0,.142);
  cyl(wheel,signal,0,.393,.041,.064,.097,'z');
  const knobAction={
    can:s=>!running(s),
    action:(p,s,o)=>({type:'flowMlS',value:clamp(s.flowMlS+Math.round((p.x-o.x)*22),1,80)}),
    tap:s=>({type:'water'})
  };
  adjust(hit(valve,0,0,.543,1.211,1.17,.446),'valve',{...knobAction,focusObject:valve});

  const postX=cx-.87,postZ=z-.839;
  stand(k,root,postX,.463,postZ,.316);
  cyl(root,chrome,postX,2.694,postZ,.102,3.981);
  const columnClamp=group(root,postX,4.361,postZ);
  box(columnClamp,blueSteel,0,0,0,.399,.494,.436,.07);
  knurl(columnClamp,-.057,0,.249,.143,brass);
  const hose=k.paint(0x229cc4,.233,.28);
  wire(root,hose,[[tx+.564,1.016,z],[tx+1.155,1.016,z],[postX-.185,1.511,postZ-.209],
    [postX-.172,3.814,postZ-.197],[postX+.03,4.378,postZ],[cx,4.461,postZ],[cx,4.331,postZ+.168]],.094);
  cyl(root,satin,cx,4.323,postZ+.177,.174,.269);
  const spout=group(root,cx,4.33,postZ+.171);
  wire(spout,chrome,[[0,0,0],[0,.012,.248],[0,.005,.603],[0,-.045,.741],[0,-.316,.753]],.106);
  cyl(spout,brass,0,-.288,.753,.139,.197);
  ring(spout,chrome,0,-.369,.753,.143,.021);
  const trayMark=group(root,cx,.482,z+.085);
  ring(trayMark,signal,0,.009,0,.921,.053);
  k.top(trayMark,0,.013,0,.621,.643,'3','#ec8411','white',.94);
  const receiver=group(root),body=group(receiver);
  views.cylinder=body;
  // Hexagonal foot and moulded lip. The meniscus follows the calibrated
  // graduations. The collected volume, time and display share one clock.
  k.mesh(body,new T.CylinderGeometry(.948,.989,.116,6),jade,0,.058,0);
  cyl(body,satin,0,.136,0,.783,.071);
  cyl(body,cream,0,.193,0,.686,.072);
  glassWall(k,body,0,1.703,0,.702,3.027,.15);
  ring(body,k.ice,0,3.198,0,.72,.036);
  const h0=.236,span=2.671;
  const contents=k.paint(0x25afdf,.045,.176,{transparent:true,opacity:.613,depthWrite:false});
  const pool=cyl(body,contents,0,h0,0,.661,1);
  const meniscus=ring(body,k.ice,0,h0,0,.658,.024);
  const marks=k.panel(body,0,1.631,.714,.938,2.977,432,1390,true);
  marks.update((g,w,h)=>{
    const y0=(1.631+2.977/2-h0)*h/2.977;
    g.lineWidth=6;g.strokeStyle='#0a5170';
    for(let i=0;i<=50;i++){
      const y=y0-h/2.977*span*i/50,major=i%10===0;
      const x=major?211:i%5?328:263;
      line(g,x,y,418,y,k.ink,major?10:6);
      if(major)drawText(g,String(i*10),183,y,77,k.ink,'right',161);
    }
    drawText(g,'mL',119,42,68,k.ink,'center',123);
  });
  const tubeHit=hit(receiver,0,1.618,0,1.603,3.246,1.502);
  part('cylinder',receiver,[hCyl,.558,trayZ],[cx,.469,z+.085],{
    target:tubeHit,mark:trayMark,badge:false,mount:hit(trayMark,0,1.387,0,1.815,2.776,1.586),
    can:idle,delay:728,lift:.942,tap:s=>send(complete(s)?{type:'read'}:go(s))});
  const stream=cyl(root,k.flat(0x35c6f2,{transparent:true,opacity:.644,depthWrite:false}),cx,3.805,z+.085,1,1);
  const ripple=ring(root,k.ice,cx,1,z+.085,.37,.016);

  // The data logger sits below a pressure-independent flow-rate plot.
  const base=chassis(root,rx,-.15,5.694*scale,2.986,str('ĐỒNG HỒ HỨNG NƯỚC','COLLECTION TIMER'));
  const control=group(base,0,.469,0);
  control.scale.setScalar(scale);
  box(control,enamel,0,1.202,0,5.195,2.393,2.452,.176);
  box(control,satin,0,1.192,1.172,5.074,2.266,.178,.089);
  box(control,cream,0,1.193,1.241,4.975,2.179,.098,.047);
  for(const side of [-1,1]){
    k.vents(control,side*2.601,1.479,-.787,14);
    for(const j of [-1,1])screw(control,side*2.356,1.192+j*.936,1.29,false,.77);
  }
  label(control,-.821,2.028,1.303,2.714,.261,str('THỂ TÍCH    /    THỜI GIAN','VOLUME    /    TIME'),null,k.ink,.883);
  const digital=k.screen(control,-.821,1.503,1.302,2.67,.685,'#073c54','#b7ffe5');
  const qDial=knurl(control,1.395,1.647,1.305,.377,brass);
  k.graduations(control,1.395,1.647,1.301,.515);
  const readQ=k.dataLabel(control,1.398,.891,1.305,1.652,.313,'#096e87','white');
  adjust(hit(control,1.389,1.658,1.594,1.266,1.146,.634),'flowMlS',{...knobAction,focusObject:control,
    tap:s=>({type:'flowMlS',value:s.flowMlS<18?20:s.flowMlS<32?40:10})});
  const temp=k.dataLabel(control,-.858,.981,1.298,1.925,.235,null,k.ink);
  for(const [i,id] of ['water','inject','collect','read'].entries()){
    const name=[str('NƯỚC','FLOW'),str('MÀU','DYE'),str('HỨNG','RUN'),str('ĐỌC','READ')][i];
    const key=switchKey(k,control,(i-1.5)*1.111,.418,1.306,.97,.417,name,[jade,red,signal,enamel][i]);
    button(key,'key-'+id,id==='collect'?go:()=>({type:id}),control);
  }
  const live=k.led(control,-2.023,.963,1.31);
  const {plot}=screen({x:rx-.399,y:folded?5.379:5.89,z:-2.825,
    w:folded?5.395:7.163,h:folded?3.539:4.325,yaw:-.065,tilt:-.144,caption:'REYNOLDS    /    Re'});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tickGate=refreshEvery(86);
  let q,points=[];
  function redraw(s,force){
    const u=apparatus.progress(s),capturing=running(s);
    const t=labTime.performance.now()*.001;
    const sec=u*s.collectTime,volume=capturing?sec*s.flowMlS:s.volumeMl;
    const h=volume*span/500;
    pool.visible=meniscus.visible=h>0;
    pool.scale.y=Math.max(.001,h);
    pool.position.y=h0+h*.5;
    meniscus.position.y=h0+h;
    const surface=.469+h0+h;
    stream.visible=capturing;
    stream.position.y=(3.971+surface)*.5;
    const radius=.024+.039*Math.sqrt(s.flowMlS/20);
    stream.scale.set(radius,Math.max(0,3.971-surface),radius);
    ripple.visible=capturing&&h>.014;
    ripple.position.y=surface+.006;
    ripple.scale.setScalar(reduced.matches?1:.43+1.174*(t*2%1));
    if(s.inject&&(!reduced.matches||force))colour(q,reduced.matches?0:t);
    if(!tickGate(force))return;
    if(capturing)apparatus.updateStrip({...s,seconds:sec,liveMl:volume});
    digital(fmt(volume,0)+' mL   '+fmt(sec,1)+' s');
    const re=String(Math.round(q.re)),regime=regimeName(q.regime,str);
    const data=[['V',fmt(volume,0)+' mL'],['t',fmt(sec,1)+' s'],['Re',s.read?re:'—']];
    const status=s.read?regime:capturing?str('Đang hứng','Collecting'):complete(s)?str('Đã hứng','Held'):
      s.inject?str('Quan sát','Observe'):s.water?str('Mở nước','Flowing'):str('Chờ nước','No flow');
    plot({title:str('CHẾ ĐỘ DÒNG CHẢY','FLOW REGIMES'),status,header:'#136e87',top:data,bottom:data,
      revision:[s.flowMlS,s.tempC,s.read],points,
      custom(g){
        const max=apparatus.graph().wide?20000:Math.ceil(flow(s,80).re/4000)*4000;
        const X=v=>199+v*14.23,Y=r=>603-r*373/max;
        drawText(g,'Re',43,174,49,k.ink,'left');
        drawText(g,'ν = '+fmt(viscosity(s.tempC)*1e6,3)+' mm²/s',1361,174,45,'#047363','right',574);
        const names=[str('Tầng','Laminar'),str('Chuyển tiếp','Transition'),str('Rối','Turbulent')];
        const a=2300/flow(s,1).re,b=4000/flow(s,1).re;
        for(let i=0;i<3;i++){
          const l=X([0,a,b][i]),r=X([a,b,80][i]);
          g.fillStyle=['#d9f6eb','#fff1cb','#ffe1dd'][i];g.fillRect(l,Y(max),r-l,373);
          const tone=['#007960','#995305','#a93733'][i];
          g.fillStyle=tone;g.fillRect([153,393,784][i],161,24,24);
          drawText(g,names[i],[195,437,823][i],174,39,tone,'left',[185,315,171][i]);
        }
        for(let j=0;j<=4;j++){
          const y=Y(j*max/4),x=X(j*20);
          line(g,X(0),y,X(80),y,'#cbd8e0',3);line(g,x,Y(0),x,Y(max),'#d1dde2',3);
          drawText(g,String(j*max/4),170,y,41,k.ink,'right',146);
          drawText(g,String(j*20),x,652,43);
        }
        line(g,X(0),Y(max),X(0),Y(0),k.ink,5);line(g,X(0),Y(0),X(80),Y(0),k.ink,5);
        drawText(g,str('Lưu lượng  Q  (mL/s)','Flow rate  Q  (mL/s)'),771,717,45);
        if(!s.read&&!points.length)return;
        line(g,X(0),Y(0),X(80),Y(flow(s,80).re),'#116db5',9);
        for(const [v,r] of points){
          g.fillStyle='#047363';g.beginPath();g.arc(X(v),Y(r),16,0,2*pi);g.fill();
        }
        if(s.read){
          const x=X(s.flowMlS),y=Y(q.re);
          g.setLineDash([12,9]);line(g,x,Y(0),x,y,'#d74b1f',5);g.setLineDash([]);
          g.fillStyle='#ee5624';g.beginPath();g.arc(x,y,19,0,2*pi);g.fill();
          const left=s.flowMlS>51?x-350:x+32,cy=s.flowMlS>51?Math.min(570,y+72):y-83;
          g.fillStyle='#ffffffec';g.fillRect(left,cy-29,320,58);
          drawText(g,'Re = '+re,left+160,cy,45,'#973715','center',293);
        }
      }});
  }
  return {
    support:stage,theme:'thermal',
    fitBounds:new T.Box3(V(-W/2-.061,0,-3.532),V(W/2+.06,9.5,4.29)),
    view:{target:[-.036,4.246,.212],position:[folded?.646:1.57,9.849,22],padding:.968},
    focusDirection:obj=>obj===column||obj===body?V(.022,.074,1):V(.069,.208,1),
    paint(s,rows,busy,assembling){
      q=flow(s);
      points=rows.filter(r=>r.tempC===s.tempC).map(r=>[r.flowMlS,r.re]);
      full.visible=s.water;
      streak.visible=jet.visible=s.inject;
      needle.visible=dyeHit.visible=s.dye&&!assembling;
      tap.rotation.z=s.inject?pi/2:0;
      spout.rotation.y=running(s)?0:-1.161;
      qDial.rotation.z=2.345-(s.flowMlS-1)*4.69/79;
      wheel.rotation.z=s.water?qDial.rotation.z:0;
      readQ(s.flowMlS+' mL/s');
      temp(s.tempC+' °C    /    '+s.collectTime+' s');
      live(s.water);
      redraw(s,true);
    },
    tick(s){
      if(!running(s)&&(!s.inject||reduced.matches))return false;
      redraw(s,false);
      return true;
    }
  };
}
