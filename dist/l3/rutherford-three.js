import {laboratory} from './precision-bench.js?v=193';
import {drawText,line} from './precision-display.js?v=193';
import {switchKey,mountPad,refreshEvery} from './measurement-three.js?v=194';
import {countAt,rate} from './rutherford-practice.js?v=194';
import {running,complete,go} from './measurement-practice.js?v=194';

const pi=Math.PI,rad=pi/180;
export function mountBench3D(api){return laboratory(api,scattering);}

// The normal to the foil is +x. Angles, particle trajectories, the encoder
// and the movable detector all use the same origin on the target.
function scattering({T,V,k,root,views,part,button,adjust,screen,str,fmt,clamp,
  folded,apparatus,heldPart,labTime,renderer}){
  const {group,box,cyl,ring,wire,label,hit,chassis,knurl,panel,screw,repeat,turn,
    enamel,chrome,cream,satin,brass,blueSteel,signal,jade,red,rubber,flat}=k;
  const scale=folded?.735:1,w=folded?11.18:15.3;
  const x=folded?-2.705:-3.698,y=.46+4.02*scale,z=-1.56;
  const cx=folded?2.816:3.819,unit=folded?.795:1;
  const bench=chassis(root,x,z+.335,7.61*scale,4.67,
    str('BUỒNG TÁN XẠ   /   GÓC ĐẦU DÒ','SCATTERING CHAMBER   /   DETECTOR ANGLE'));
  const cell=group(root,x,y,z);
  cell.scale.setScalar(scale);
  // A U-shaped cradle, feet and trunnions carry the weight of the chamber.
  for(const side of [-1,1]){
    const post=group(bench,3.546*scale*side,.462,-.477);
    post.scale.setScalar(scale);
    box(post,blueSteel,0,.144,0,.448,.286,1.802,.116);
    for(const a of [-1,1])screw(post,0,.296,a*.661,true,.87);
    box(post,enamel,0,2.111,0,.324,3.931,.598,.115);
    box(post,satin,0,2.117,.309,.178,3.487,.044,.021);
    cyl(post,blueSteel,0,4.02,0,.344,.452,'x');
    cyl(post,brass,.201*side,4.02,0,.239,.181,'x');
    cyl(post,satin,.308*side,4.02,0,.154,.078,'x');
    box(post,rubber,-1.45*side,.241,0,.613,.478,1.33,.073);
  }
  box(cell,enamel,0,-3.729,-.204,4.541,.563,1.37,.139);
  box(cell,satin,0,-3.476,-.172,3.199,.276,1.214,.058);
  box(cell,blueSteel,0,-3.285,-.14,2.28,.385,.966,.068);
  cyl(cell,blueSteel,0,0,-.22,3.452,.464,'z');
  cyl(cell,enamel,0,0,-.113,3.51,.171,'z');
  ring(cell,chrome,0,0,-.374,3.408,.068,true);
  ring(cell,satin,0,0,-.007,3.384,.126,true);
  ring(cell,rubber,0,0,.027,3.262,.046,true);
  cyl(cell,cream,0,0,.041,3.258,.076,'z');
  const graduations=panel(cell,0,0,.082,6.473,6.473,2048,2048,true);
  const scaleRing=panel(cell,0,0,.873,6.473,6.473,2048,2048,true);
  views.dial=graduations.face;
  graduations.update((g,N)=>{
    const r=N/2;
    g.translate(r,r);
    function point(deg,r){return [r*Math.cos(deg*rad),-r*Math.sin(deg*rad)];}
    g.fillStyle='#f6fafb';g.beginPath();g.arc(0,0,r,0,pi*2);g.fill();
    for(let i=0;i<=180;i+=30)line(g,...point(i,116),...point(i,860),'#cadddf',4);
    for(const r of [313,612,853]){
      g.beginPath();g.arc(0,0,r,-pi,0);g.strokeStyle='#cbdee9';g.lineWidth=4;g.stroke();
    }
    g.setLineDash([18,14]);line(g,-849,0,856,0,'#47758c',5);g.setLineDash([]);
    drawText(g,'RUTHERFORD',0,743,88,'#126185','center',954,800);
    drawText(g,str('TÁN XẠ HẠT α','ALPHA SCATTERING'),0,838,56,'#297575','center',964);
    drawText(g,'20°   —   150°',0,919,45,'#365875','center',718);
  });
  // Put the tick marks at the tip of the pointer to avoid parallax.
  scaleRing.update((g,N)=>{
    g.translate(N/2,N/2);
    const point=(deg,r)=>[r*Math.cos(deg*rad),-r*Math.sin(deg*rad)];
    g.beginPath();g.arc(0,0,994,-150*rad,-20*rad);
    g.lineWidth=18;g.strokeStyle='#09a398';g.stroke();
    for(let i=10;i<=170;i++){
      const major=i%10===0;
      line(g,...point(i,866),...point(i,major?916:i%5===0?901:886),major?'#123859':'#466c82',major?6:3);
      if(i%15===0)drawText(g,i+'°',...point(i,950),47,k.ink,'center',110);
    }
  });
  // Stationary vacuum flange, gasket, glass cylinder and side feedthroughs.
  const glass=k.glass.clone();
  glass.opacity=.146;glass.forceSinglePass=true;
  const wall=k.shell(cell,glass,0,0,.731,3.331,3.331,1.288);
  wall.rotation.x=pi/2;
  for(const depth of [.146,1.293]){
    ring(cell,chrome,0,0,depth,3.357,.053,true);
    ring(cell,jade,0,0,depth-.065,3.345,.029,true);
  }
  for(let i=0;i<12;i++){
    const angle=(i+.5)*pi/6,dx=Math.cos(angle)*3.418,dy=Math.sin(angle)*3.418;
    const stud=group(cell,dx,dy,.067);
    cyl(stud,satin,0,0,.62,.043,1.244,'z');
    cyl(stud,blueSteel,0,0,1.224,.085,.138,'z');
    screw(stud,0,0,1.301,false,.84);
  }
  const collar=group(cell,2.586,-2.281,.635);
  collar.rotation.z=-.71;
  cyl(collar,satin,0,0,0,.253,.42,'x');
  cyl(collar,brass,.304,0,0,.187,.383,'x');
  for(let i=0;i<4;i++)cyl(collar,blueSteel,.425+i*.076,0,0,.178,.041,'x');
  const port=V(.593,0,0).applyQuaternion(collar.quaternion).add(collar.position).multiplyScalar(scale).add(cell.position);
  wire(root,k.paint(0x1689a5,.16,.27),[port.toArray(),[port.x+.32,port.y-.241,port.z],
    [port.x+.715,.597,port.z-.08],[cx-2.877*unit,.375,-1.473],[cx-1.186*unit,1.082,-1.924]],.088);
  // A clear access door hinges outward on the left. Only its handle and the
  // remote latch are controls, so it never intercepts the detector gesture.
  const hinge=group(cell,-3.392,0,1.413);
  const door=group(hinge,3.392,0,0);
  const safety=k.glass.clone();safety.opacity=.082;safety.forceSinglePass=true;
  cyl(door,safety,0,0,0,3.326,.088,'z').renderOrder=7;
  ring(door,satin,0,0,0,3.354,.066,true);
  ring(door,k.ice,0,0,.032,3.298,.018,true);
  for(const sign of [-1,1]){
    const joint=group(cell,-3.392,sign*.593,1.411);
    box(joint,blueSteel,.076,0,-.158,.284,.532,.338,.056);
    cyl(joint,brass,0,0,0,.109,.611);
    ring(joint,satin,0,.26,0,.112,.017);
  }
  const latch=group(door,3.136,0,.064);
  for(const side of [-1,1])cyl(latch,chrome,0,.506*side,.123,.088,.249,'z');
  box(latch,signal,0,0,.297,.239,1.223,.22,.102);
  for(let j=0;j<6;j++)box(latch,brass,.015,-.266+j*.105,.408,.144,.021,.017,.006);
  button(hit(latch,0,0,.226,.589,1.417,.504),'lid',()=>({type:'lid'}),latch);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let opened=null,from=0,to=0,since=0;
  function doorPose(s){
    const target=s.lid?0:-1.347;
    if(opened===null||reduced.matches||labTime.paused){opened=target;from=to=target;}
    if(to!==target){from=opened;to=target;since=labTime.performance.now();}
    const u=clamp((labTime.performance.now()-since)/475,0,1);
    opened=u>=1?to:from+(to-from)*u*u*(3-2*u);
    hinge.rotation.y=opened;
    if(opened===to&&from!==to){from=to;renderer.shadowMap.needsUpdate=true;}
    return opened!==to;
  }
  const trayZ=3.257;
  const tray=chassis(root,0,trayZ,w,2.527,'',jade);
  const slots=[-.31*w,0,.316*w];
  for(const [i,a] of slots.entries()){
    const name=[str('Nguồn α','Emitter'),str('Lá kim loại','Foil'),str('Đầu dò','Detector')][i];
    mountPad(k,tray,a,.532,0,i===1?2.095:2.786,1.527).visible=false;
    label(tray,a,.261,1.27,folded?2.298:2.936,.21,(i+1)+'   '+name,'#097782','white',.932);
    for(const sign of [-1,1]){
      const saddle=group(tray,a+(i===1?.46:.62)*sign,.546,0);
      box(saddle,blueSteel,0,.129,0,.212,.255,1.041,.051);
      for(const end of [-1,1])box(saddle,rubber,0,.307,.354*end,.217,.217,.155,.042).rotation.x=end*.371;
    }
  }
  const R=2.105,planeZ=.791,theta=s=>s.angleDeg*rad;
  const place=(dx,dy)=>[x+dx*scale,y+dy*scale,z+planeZ*scale];
  const dock=s=>place(R*Math.cos(theta(s)),R*Math.sin(theta(s)));
  const idle=s=>!s.lid&&!running(s);
  function target(dx,dy,index){
    const o=group(cell,dx,dy,planeZ);
    cyl(o,signal,0,0,-.321,.371,.07,'z');
    ring(o,brass,0,0,-.282,.34,.029,true);
    label(o,0,0,-.277,.56,.519,String(index),null,'#5a3710',.921);
    return o;
  }
  const source=group(root);source.scale.setScalar(scale);views.source=source;
  box(cell,blueSteel,-2.061,0,.225,1.138,.827,.268,.134);
  for(const sign of [-1,1])box(cell,satin,-2.112,sign*.429,.35,1.014,.09,.159,.044);
  box(source,enamel,-.164,0,0,.958,.803,.851,.153);
  box(source,satin,-.208,0,.403,.774,.646,.101,.05);
  box(source,cream,-.208,0,.453,.722,.586,.042,.019);
  label(source,-.2,.012,.477,.564,.46,'α',null,'#0c65c5',.899);
  cyl(source,blueSteel,-.642,0,0,.329,.13,'x');
  cyl(source,brass,.338,0,0,.31,.224,'x');
  turn(source,satin,.374,0,0,[[.273,0],[.269,.1],[.187,.226],[.187,.42],[.052,.42],[.052,0]],'x');
  for(let i=0;i<3;i++)cyl(source,blueSteel,.658+i*.065,0,0,.197,.027,'x');
  cyl(source,rubber,.805,0,0,.137,.035,'x');
  cyl(source,red,.829,0,0,.063,.023,'x');
  const sourceMark=target(-2.076,0,1);
  part('source',source,[slots[0],.807+.382*scale,trayZ],place(-2.076,0),{
    target:hit(source,0,0,0,1.631,.989,1.023),mark:sourceMark,badge:false,
    mount:hit(sourceMark,0,0,0,1.495,1.1,.916),delay:717,lift:1.182,can:idle});

  // Thin foil on a removable cassette. Its gold/silver face changes with Z.
  const foil=group(root);views.foil=foil;foil.scale.setScalar(scale);
  const foilMat=k.metal(0xf6bc3d,.742,.19);
  box(foil,foilMat,0,0,0,.051,.927,.724,.011);
  for(const sign of [-1,1]){
    box(foil,blueSteel,0,sign*.505,0,.298,.097,.892,.029);
    box(foil,brass,0,0,sign*.394,.129,1.033,.062,.025);
    screw(foil,0,sign*.499,.45,false,.616);
  }
  box(foil,satin,0,-.681,.338,.342,.276,.202,.05);
  box(foil,foilMat,0,-.898,.378,.906,.455,.121,.058);
  const symbol=k.dataLabel(foil,0,-.898,.444,.768,.38,null,'#162e4b');
  const foilMark=target(0,0,2);
  part('foil',foil,[slots[1],1.16,trayZ],place(0,0),{
    target:hit(foil,0,-.257,0,.996,1.75,1.059),mark:foilMark,badge:false,can:idle,
    mount:hit(foilMark,0,0,0,.981,1.39,.922),delay:762,lift:1.196,minY:.633,
    rotation:(_,fit)=>new T.Euler(0,fit?0:-.481,fit?0:pi/2)});

  const arm=group(cell,0,0,.234);
  box(arm,blueSteel,1.197,0,0,2.298,.205,.125,.052);
  box(arm,satin,1.16,0,.069,2.052,.076,.024,.009);
  cyl(arm,chrome,0,0,0,.261,.273,'z');
  box(arm,jade,R,0,.079,1.051,.653,.195,.096);
  box(arm,red,2.694,0,.543,.079,.074,.264,.022);
  const tip=k.mesh(arm,new T.ConeGeometry(.072,.147,3),red,2.703,0,.691);
  tip.rotation.z=-pi/2;
  const detector=group(root);views.detector=detector;detector.scale.setScalar(scale);
  box(detector,jade,.122,0,0,.894,.753,.736,.128);
  box(detector,satin,.137,0,.356,.795,.597,.083,.039);
  box(detector,cream,.137,0,.409,.714,.508,.058,.023);
  label(detector,.125,0,.441,.596,.375,'Si',null,'#02696d',.937);
  cyl(detector,blueSteel,-.42,0,0,.329,.243,'x');
  for(let i=0;i<5;i++)cyl(detector,i%2?blueSteel:chrome,-.323-.057*i,0,0,.337,.056,'x');
  cyl(detector,brass,-.626,0,0,.265,.121,'x');
  cyl(detector,rubber,-.695,0,0,.219,.031,'x');
  cyl(detector,k.coat(0x2199cc),-.716,0,0,.162,.017,'x');
  cyl(detector,blueSteel,.621,0,0,.222,.119,'x');
  const pulseLED=k.led(detector,.39,.27,.396,.053);
  const mark=target(0,0,3);
  const firstHit=hit(detector,0,0,0,1.612,.994,.964);
  const turnHit=hit(detector,0,0,0,1.554,1.032,1.007);
  part('detector',detector,[slots[2],.803+.359*scale,trayZ],dock,{
    target:firstHit,mark,badge:false,mount:hit(mark,0,0,0,1.25,1.14,.9),can:idle,
    rotation:(s,fit)=>new T.Euler(0,0,fit?theta(s):0),delay:818,lift:1.469,follow:true});
  // Measure a relative angular displacement in the actual plane of the dial,
  // preserving the grab offset even after orbiting or zooming the camera.
  const plane=p=>new T.Plane().setFromNormalAndCoplanarPoint(V(0,0,1),p);
  const polar=p=>Math.atan2(p.y-y,p.x-x);
  const angleStep=s=>({type:'angleDeg',value:s.angleDeg>=150?20:Math.min(150,s.angleDeg+10)});
  adjust(turnHit,'angle',{focusObject:detector,can:s=>s.detector&&!running(s),surface:plane,
    action:(p,s,o)=>{
      const delta=polar(p)-polar(o);
      const diff=Math.atan2(Math.sin(delta),Math.cos(delta))/rad;
      return {type:'angleDeg',value:clamp(Math.round(s.angleDeg+diff),20,150)};
    },tap:angleStep});
  const plate=group(cell,0,-1.802,.2);
  box(plate,blueSteel,0,0,0,3.594,.676,.132,.065);
  const badge=k.dataLabel(plate,0,0,.073,3.479,.598,'#e1f4f3','#056575');
  for(const sign of [-1,1])screw(plate,sign*1.931,0,-.107,false,.899);
  const beam=group(cell,0,0,planeZ),scattered=group(beam);
  const bright=flat(0xf75e14),glow=flat(0xffb339,{transparent:true,opacity:.231,depthWrite:false});
  const incident=2.076-.828,outgoing=R-.719;
  for(const [holder,d] of [[beam,-incident],[scattered,outgoing]]){
    cyl(holder,bright,d/2,0,0,.023,Math.abs(d),'x');
    cyl(holder,glow,d/2,0,0,.069,Math.abs(d),'x');
  }
  const sector=group(cell,0,0,planeZ+.116);
  const guide=flat(0x137fb1);
  repeat(sector,k.unitBox,guide,12,(o,i)=>{o.position.set(.403+.166*i,0,0);o.scale.set(.095,.029,.019);});
  const sectorInk=flat(0x02867b);
  const arc=k.mesh(sector,new T.RingGeometry(.793,.84,180,1,0,pi),sectorInk,0,0,0,false);
  const dots=repeat(beam,new T.SphereGeometry(.055,14,10),flat(0xffea74),5,()=>{});
  dots.frustumCulled=false;
  const pos=new T.Object3D();

  const counterFoot=chassis(root,cx,-.499,6.242*unit,3.301,
    str('BỘ ĐẾM XUNG   •   ĐẦU DÒ SILIC','PULSE COUNTER   •   SILICON DETECTOR'));
  const control=group(counterFoot,0,.466,0);
  views.control=control;
  control.scale.setScalar(unit);
  box(control,enamel,0,1.32,0,5.796,2.624,2.611,.189);
  box(control,satin,0,1.32,1.264,5.66,2.472,.186,.084);
  box(control,cream,0,1.317,1.351,5.581,2.381,.086,.041);
  for(const a of [-1,1]){
    for(const b of [-1,1])screw(control,2.58*a,1.312+1.019*b,1.4,false,.871);
    k.vents(control,2.896*a,1.69,-.811,14);
  }
  label(control,-.781,2.196,1.401,3.453,.288,str('BỘ ĐẾM HẠT α    /    MCA','ALPHA COUNTER    /    MCA'),null,k.ink,.839);
  const pulseCount=k.screen(control,-.777,1.667,1.422,3.021,.616,'#0a4352','#b9ffea');
  const seconds=k.dataLabel(control,-.803,1.131,1.41,2.505,.298,null,'#076b86');
  const angleDial=knurl(control,1.61,1.799,1.399,.375,brass);
  k.graduations(control,1.61,1.799,1.401,.531);
  const displayAngle=k.dataLabel(control,1.616,1.069,1.403,1.422,.359,'#08788b','white');
  adjust(hit(control,1.607,1.808,1.666,1.103,1.145,.526),'encoder',{focusObject:control,can:s=>!running(s),
    action:(p,s,o)=>({type:'angleDeg',value:clamp(Math.round(s.angleDeg+37*(p.x-o.x)),20,150)}),
    tap:angleStep});
  const locked=k.led(control,-2.244,1.134,1.411);
  const lidKey=switchKey(k,control,-1.674,.551,1.409,1.331,.45,str('NẮP','LID'),jade);
  const countKey=switchKey(k,control,-.029,.551,1.409,1.594,.45,str('ĐẾM','COUNT'),signal);
  const readKey=switchKey(k,control,1.607,.551,1.409,1.328,.45,str('ĐỌC','READ'),enamel);
  button(lidKey,'lid-switch',()=>({type:'lid'}),control);
  button(countKey,'count',go,control);
  button(readKey,'read',()=>({type:'read'}),control);
  const {plot}=screen({x:cx-.167,y:folded?4.93:5.86,z:-3.316,
    w:folded?5.306:7.017,h:folded?3.445:4.246,tilt:-.113,yaw:-.058,caption:'RUTHERFORD   /   Si'});
  const refresh=refreshEvery(88);
  let points=[];
  function paintCount(s,force){
    const active=running(s),done=complete(s),p=apparatus.progress(s);
    const n=countAt(s,p),t=p*s.countTime;
    dots.visible=active&&!reduced.matches&&n>0;
    if(dots.visible){
      const a=theta(s);
      dots.count=Math.min(5,n);
      for(let j=0;j<dots.count;j++){
        const d=((p*3+j/dots.count)%1)*(incident+outgoing)-incident;
        pos.position.set(d<0?d:d*Math.cos(a),d<0?0:d*Math.sin(a),0);
        pos.updateMatrix();dots.setMatrixAt(j,pos.matrix);
      }
      dots.instanceMatrix.needsUpdate=true;
    }
    if(!refresh(force))return;
    if(active)apparatus.updateStrip({...s,liveCount:n,seconds:t});
    pulseLED(n>0&&(active||done));
    pulseCount('N   '+(active||done?n:'—'));
    seconds(fmt(t,1)+' / '+s.countTime+' s');
    const values=[['θ',s.angleDeg+'°'],['N',active||done?String(n):'—'],
      ['R',s.read?fmt(n/s.countTime,2)+' s⁻¹':'—']];
    const status=active?str('Đang đếm','Counting'):done?str('Đã đếm','Counted'):s.lid?
      str('Đã đóng nắp','Sealed'):str('Mở nắp','Open');
    // The expected rate varies by several orders of magnitude. Mark zero
    // in its own band below the log scale rather than taking log(0).
    plot({title:str('TÁN XẠ RUTHERFORD','RUTHERFORD SCATTERING'),status,header:'#106e85',
      revision:[s.material,s.energyMeV,s.read],points,top:values,bottom:values,
      custom(g){
        const broad=apparatus.graph().wide;
        // Include small nonzero observations, even one count over 60 s.
        const positive=points.map(([,v])=>v).filter(v=>v>0);
        if(s.read&&n>0)positive.push(n/s.countTime);
        const low=broad?-3:Math.floor(Math.log10(Math.min(rate(s,150)*.5,...positive)));
        const high=broad?4:Math.ceil(Math.log10(rate(s,20)*1.1));
        const X=a=>183+(a-20)*9,Y=v=>v>0?553-(Math.log10(v)-low)*323/(high-low):553;
        const signal=(s.material===79?'Au':'Al')+'   ·   '+fmt(s.energyMeV,1)+' MeV';
        drawText(g,str('Tốc độ đếm R (s⁻¹)   ·   thang log','Count rate R (s⁻¹)   ·   log scale'),40,174,47,k.ink,'left',887);
        drawText(g,signal,1371,174,46,'#076855','right',435);
        for(let i=low;i<=high;i++){
          const value=10**i,y=Y(value);
          line(g,X(20),y,X(150),y,'#c7dce3',3);
          drawText(g,fmt(value,Math.max(0,-i)),160,y,38,k.ink,'right',137);
        }
        g.fillStyle='#e0edf2';g.fillRect(X(20),Y(0)-19,X(150)-X(20),38);
        drawText(g,'N = 0',160,Y(0),36,'#365a70','right',144);
        for(const a of [20,40,60,90,120,150]){
          const x=X(a);
          line(g,x,230,x,553,'#c7dce3',3);
          drawText(g,a+'°',x,653,42,k.ink);
        }
        line(g,X(20),230,X(20),553,k.ink,5);
        line(g,X(20),553,X(150),553,k.ink,4);
        drawText(g,str('Góc tán xạ  θ','Scattering angle  θ'),768,724,46);
        if(!done&&!points.length)return;
        g.beginPath();
        for(let a=20;a<=150;a++)g.lineTo(X(a),Y(rate(s,a)));
        g.lineWidth=9;g.strokeStyle='#176fd0';g.stroke();
        const dot=(a,v,color,r)=>{
          g.fillStyle=color;g.beginPath();g.arc(X(a),Y(v),r,0,2*pi);g.fill();
          g.strokeStyle='#fff';g.lineWidth=4;g.stroke();
        };
        for(const [a,r] of points)dot(a,r,'#018664',15);
        if(s.read){
          const a=s.angleDeg,v=n/s.countTime;
          if(v>0){g.setLineDash([13,8]);line(g,X(a),553,X(a),Y(v),'#c84c1e',5);g.setLineDash([]);}
          dot(a,v,'#e84e1c',19);
        }
        drawText(g,str('Kì vọng','Expected'),1113,268,41,'#145faf','right',366);
        line(g,1148,268,1312,268,'#176fd0',9);
      }});
  }
  return {
    support:bench,theme:'nuclear',
    fitBounds:new T.Box3(V(-w/2-.18,0,-4.4),V(w/2+.145,folded?7.03:8.34,4.617)),
    view:{target:[-.079,folded?3.384:3.933,.23],position:[folded?1.253:2.716,folded?8.708:9.8,22],padding:1.01},
    focusDirection:obj=>obj===foil?V(.707,.212,1):V(.042,.119,1),
    paint(s,rows,busy,assembling){
      const a=theta(s);
      doorPose(s);
      // Only a change in assembly state is a flight. Dragging and slider
      // previews keep the detector centred on the pivot at constant radius.
      mark.position.set(R*Math.cos(a),R*Math.sin(a),planeZ);
      firstHit.visible=!s.detector;
      turnHit.visible=s.detector&&!assembling;
      if(s.detector&&!assembling&&heldPart()!==detector){
        detector.position.set(...dock(s));detector.rotation.z=a;
      }
      arm.rotation.z=scattered.rotation.z=a;
      arc.geometry.setDrawRange(0,s.angleDeg*6);
      sector.visible=s.detector;
      beam.visible=running(s)||complete(s);
      const gold=s.material===79;
      foilMat.color.setHex(gold?0xffbc2a:0xced9e5);
      symbol(gold?'Au':'Al');
      badge((gold?'Au':'Al')+'   ·   '+fmt(s.energyMeV,1)+' MeV');
      displayAngle('θ   '+s.angleDeg+'°');
      angleDial.rotation.z=(85-s.angleDeg)*2.35/65;
      locked(s.lid);
      points=rows.filter(r=>r.material===s.material&&r.energyMeV===s.energyMeV).map(r=>[r.angleDeg,r.rate]);
      paintCount(s,true);
    },
    tick(s){
      const moving=doorPose(s);
      if(running(s))paintCount(s,false);
      return moving||running(s);
    }
  };
}
