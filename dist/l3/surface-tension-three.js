import {laboratory} from './precision-bench.js?v=193';
import {drawText,line} from './precision-display.js?v=193';
import {switchKey,stand,glassWall,mountPad,refreshEvery} from './measurement-three.js?v=194';
import {go,complete,running} from './measurement-practice.js?v=194';
import {breakAt,trace,peakForce} from './surface-tension-practice.js?v=194';

const pi=Math.PI;
export function mountBench3D(api){return laboratory(api,tensiometer);}
function tensiometer({T,V,k,root,views,part,button,adjust,screen,str,fmt,clamp,send,apparatus,folded,labTime}){
  const {group,mesh,box,cyl,ring,label,top,panel,chassis,hit,wire,screw,turn,knurl,
    chrome,satin,brass,cream,enamel,jade,signal,blueSteel,rubber,red}=k;
  const W=folded?10.72:14.35,ax=folded?-2.631:-3.691,z=-.493,rx=folded?2.665:3.21;
  const trayZ=3.146,q=folded?.83:1;
  const standBase=chassis(root,ax,z,folded?5.153:6.341,3.977,str('LỰC KẾ    /    VÒNG DU NOÜY','TENSIOMETER    /    DU NOÜY RING'));
  const tray=chassis(root,0,trayZ,W,2.994,'',jade);
  const slots=[-W*.324,0,W*.326];
  for(const [i,x] of slots.entries()){
    mountPad(k,tray,x,.531,-.108,i===2?3.054:i===1?2.66:3.038,i===2?2.62:2.235).visible=false;
    label(tray,x,.269,1.512,2.458,.199,(i+1)+'   '+[str('Lực kế','Gauge'),str('Vòng đo','Ring'),str('Cốc mẫu','Sample dish')][i],
      '#047883','white',.904);
  }
  // A twin-column crosshead keeps the fine suspension on the vessel axis.
  for(const side of [-1,1]){
    const x=side*(folded?1.906:2.287);
    stand(k,standBase,x,.464,-.756,.362);
    cyl(standBase,chrome,x,4.274,-.756,.123,7.263);
    for(const y of [1.011,5.88,6.724,7.856]){
      cyl(standBase,satin,x,y,-.756,.174,.198);
      ring(standBase,brass,x,y+.072,-.756,.167,.021);
    }
    cyl(standBase,jade,x,8.016,-.756,.165,.153);
    box(standBase,enamel,x,6.264,-.756,.502,.801,.644,.088);
    knurl(standBase,x,6.25,-.427,.203,brass);
    box(standBase,blueSteel,side*1.157,7.644,-.686,.185,.36,.694,.046);
  }
  box(standBase,chrome,0,7.83,-.753,folded?4.02:4.77,.242,.41,.116);
  box(standBase,blueSteel,0,6.261,-.771,folded?3.842:4.57,.445,.358,.068);
  cyl(standBase,satin,0,6.261,-.433,.445,.742,'z');
  const gaugeMark=group(standBase,0,6.261,-.039);
  ring(gaugeMark,signal,0,0,0,.426,.07,true);
  label(gaugeMark,0,0,0,.666,.497,'1',null,k.ink,.92);
  // Dual analogue and peak-hold readout, 0–30 mN, graduation 1 mN.
  const gauge=group(root);
  views.gauge=gauge;
  turn(gauge,enamel,0,0,0,[[0,-.383],[1.198,-.383],[1.287,-.361],[1.372,-.24],[1.385,.226],[1.341,.348],[1.31,.371],[0,.371]],'z',96);
  ring(gauge,satin,0,0,.361,1.282,.099,true);
  ring(gauge,chrome,0,0,.437,1.228,.033,true);
  cyl(gauge,cream,0,0,.395,1.217,.059,'z');
  const dial=panel(gauge,0,0,.432,2.438,2.438,1536,1536,true);
  dial.update((g,S)=>{
    g.translate(S/2,S/2);
    const point=(a,r)=>[r*Math.sin(a),-r*Math.cos(a)];
    g.fillStyle='#fcfffe';g.beginPath();g.arc(0,0,764,0,2*pi);g.fill();
    for(let j=0;j<3;j++){
      g.beginPath();g.arc(0,0,721,-pi/2-2.16+j*1.44,-pi/2-.72+j*1.44);
      g.strokeStyle=['#008178','#1673bd','#df5b12'][j];g.lineWidth=25;g.stroke();
    }
    for(let i=0;i<=30;i++){
      const a=(i-15)*.144;
      line(g,...point(a,695),...point(a,i%5?635:588),'#123954',i%5?6:14);
      if(i%5===0)k.text(g,String(i),...point(i===0||i===30?a*.93:a,506),94,k.ink,152);
    }
    k.text(g,'mN',0,-264,120,k.ink,441);
    k.text(g,'QUANH  LAB',0,191,62,'#1f728a',516);
  });
  const needle=group(gauge,0,0,.46);
  box(needle,red,0,.424,0,.047,1.229,.024,.011);
  cyl(needle,blueSteel,0,0,.018,.118,.052,'z');
  cyl(needle,brass,0,0,.055,.071,.049,'z');
  cyl(gauge,k.glass,0,0,.536,1.206,.024,'z').renderOrder=7;
  const display=k.screen(gauge,0,-.736,.461,1.278,.347,'#073c62','#b8ffea');
  box(gauge,jade,0,-1.409,-.014,.954,.412,.676,.097);
  cyl(gauge,satin,0,-1.661,0,.198,.265);
  ring(gauge,brass,0,-1.765,0,.182,.031);
  const gaugeTarget=hit(gauge,0,0,0,2.792,2.75,1.07);
  part('gauge',gauge,[slots[0],2.357,trayZ-.12],[ax,6.261,z],{
    target:gaugeTarget,mark:gaugeMark,mount:hit(gaugeMark,0,0,0,2.4,2.46,.63),badge:false,minY:1.899,lift:1.27,delay:745,
    can:s=>!running(s),tap:s=>send({type:complete(s)?'read':'tare'})});
  // Hook and carriage remain separate from the assembly transform: an
  // instrument at rest must never fly back to its socket on each sample.
  const lift=group(root,ax,0,z);
  const plunger=cyl(lift,chrome,0,4.334,0,.081,1);
  const hook=group(lift);
  cyl(hook,brass,0,.173,0,.11,.159);
  wire(hook,satin,[[0,.145,0],[0,.023,0],[-.078,-.087,0],[0,-.16,0],[.083,-.084,0]],.034,24);
  const ringMount=group(root,ax,3.787,z);
  ring(ringMount,signal,0,0,0,.292,.043,true);
  label(ringMount,0,0,0,.452,.457,'2',null,k.ink,.821);
  const probe=group(root),drop=group(probe);
  views.ring=drop;
  const ringMetal=k.metal(0xf9ba42,.74,.205);
  const torus=mesh(drop,new T.TorusGeometry(1,.038,16,112),ringMetal);
  torus.rotation.x=pi/2;
  const struts=[];
  for(const sign of [-1,1]){
    const support=cyl(drop,satin,0,.385,0,.023,1);
    const joint=cyl(drop,brass,0,.016,0,.053,.088);
    struts.push({sign,support,joint});
  }
  cyl(drop,chrome,0,.808,0,.041,.161);
  ring(drop,brass,0,.912,0,.085,.025,true);
  const dry=3.322,bottom=2.162,level=bottom+(dry-bottom)*.16;
  part('ring',probe,[slots[1],.604,trayZ-.109],[ax,dry,z],{
    target:hit(drop,0,.239,0,2.064,.729,1.91),mark:ringMount,mount:hit(ringMount,0,-.181,0,1.613,.941,1.479),
    badge:false,can:s=>!running(s),delay:711,lift:1.498,tap:()=>send({type:'dip'})});
  const bed=group(standBase);
  cyl(bed,enamel,0,.641,0,1.672,.345);
  cyl(bed,satin,0,.832,0,1.63,.087);
  cyl(bed,jade,0,1.033,0,1.564,.339);
  for(let i=0;i<3;i++)ring(bed,chrome,0,.923+i*.089,0,1.568,.014);
  cyl(bed,chrome,0,1.257,0,1.602,.119);
  cyl(bed,rubber,0,1.333,0,1.485,.033);
  const dishMark=group(bed,0,1.366,0);
  ring(dishMark,signal,0,0,0,1.332,.049);
  top(dishMark,0,.01,0,.646,.619,'3','#e8770f','white',.91);
  const dish=group(root),vessel=1.348,waterTop=level-vessel;
  views.dish=dish;
  const rim=k.paint(0x99dfe9,.24,.16,{transparent:true,opacity:.79,depthWrite:false});
  glassWall(k,dish,0,.713,0,1.354,1.364,.172);
  cyl(dish,rim,0,.046,0,1.349,.074);
  ring(dish,rim,0,.106,0,1.311,.028);
  const water=k.paint(0x18c9ee,.065,.155,{transparent:true,opacity:.563,depthWrite:false});
  cyl(dish,water,0,(waterTop+.088)/2,0,1.316,waterTop-.088).renderOrder=2;
  ring(dish,k.ice,0,waterTop+.009,0,1.31,.017);
  const sample=k.dataLabel(dish,0,.461,1.357,1.716,.283,'#087b85','white');
  const cradled=hit(dish,0,.731,0,2.719,1.478,2.711);
  part('dish',dish,[slots[2],.563,trayZ-.093],[ax,vessel,z],{
    target:cradled,mount:hit(dishMark,0,.1,0,2.658,.575,2.646),mark:dishMark,badge:false,lift:1.27,delay:651,
    can:s=>!running(s),tap:()=>send({type:'dip'})});

  // Two menisci meet the wet ring at its inner and outer circumferences.
  // The annular profiles stretch vertically without retessellation.
  const film=group(root,ax,level,z);
  const sheen=k.paint(0x12bde0,.16,.115,{transparent:true,opacity:.51,depthWrite:false,side:T.DoubleSide});
  const filmLine=k.flat(0xd8ffff,{transparent:true,depthWrite:false,opacity:.89});
  for(const dir of [-1,1]){
    const profile=[[1+dir*.235,0],[1+dir*.133,.035],[1+dir*.048,.144],[1-dir*.017,.384],
      [1-dir*.041,.623],[1-dir*.022,.831],[1+dir*.019,.987],[1+dir*.028,1]];
    turn(film,sheen,0,0,0,profile).renderOrder=3;
    ring(film,filmLine,0,.014,0,1+dir*.184,.015);
    for(const j of [-1,1]){
      const a=j*(dir===1?1.17:.48);
      wire(film,filmLine,profile.map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]),.009,16);
    }
  }
  const wave=ring(root,rim,ax,level+.021,z,1,.023);
  const scaleX=folded?-1.542:-1.782;
  box(standBase,cream,scaleX,3.723,-.46,.442,2.529,.083,.032);
  const scale=panel(standBase,scaleX,3.725,-.415,.414,2.47,218,1300);
  scale.update((g,w,h)=>{
    g.fillStyle='#fcfefc';g.fillRect(0,0,w,h);
    for(let i=0;i<=40;i++){
      const major=i%10===0,y=h*.898-i*(.802*h/40);
      g.fillStyle=k.ink;g.fillRect(w-(major?88:50),y,major?88:50,major?9:5);
      if(major)k.text(g,String(i/10),56,y,89,k.ink,99);
    }
  });
  const base=chassis(root,rx,-.218,5.942*q,3.09,str('ĐIỀU KHIỂN    •    TRỪ BÌ VÀ KÉO','CONTROL    •    TARE & LIFT'));
  const panelBase=group(base,0,.47,0);
  panelBase.scale.setScalar(q);
  box(panelBase,enamel,0,1.233,0,5.398,2.446,2.365,.173);
  box(panelBase,satin,0,1.249,1.162,5.298,2.308,.169,.083);
  box(panelBase,cream,0,1.248,1.234,5.176,2.238,.104,.051);
  for(const j of [-1,1]){
    for(const i of [-1,1])screw(panelBase,i*2.439,1.25+.96*j,1.291,false,.81);
    k.vents(panelBase,j*2.701,1.593,-.877,14);
  }
  label(panelBase,-.85,2.033,1.29,2.884,.256,'DU  NOÜY   /   '+fmt(.01,2)+' mN',null,k.ink,.867);
  const digital=k.screen(panelBase,-.864,1.441,1.295,2.521,.722,'#063e55','#b3ffe4');
  const dialKnob=knurl(panelBase,1.462,1.737,1.295,.367,brass);
  k.graduations(panelBase,1.462,1.737,1.297,.515);
  const temperature=k.dataLabel(panelBase,1.463,1.017,1.296,1.354,.299,'#12728b','white');
  adjust(dialKnob,'bath-temperature',{focusObject:panelBase,can:s=>!s.dipped,
    action:(p,s,o)=>({type:'tempC',value:clamp(s.tempC+Math.round((p.x-o.x)*12),10,40)}),
    tap:s=>({type:'tempC',value:s.tempC===40?10:Math.min(s.tempC+5,40)})});
  for(const [i,key] of ['tare','dip','lift','read'].entries()){
    const name=[str('TRỪ BÌ','TARE'),str('NHÚNG','DIP'),str('KÉO','LIFT'),str('ĐỌC','READ')][i];
    const control=switchKey(k,panelBase,(i-1.5)*1.174,.537,1.295,1.021,.461,name,[jade,enamel,signal,jade][i]);
    button(control,key,i===2?go:()=>({type:key}),panelBase);
  }
  const sensorCable=group(standBase);
  wire(sensorCable,blueSteel,[[.055,6.26,-.402],[.96,6.562,-.938],[1.713,5.598,-1.156],[1.893,1.428,-1.332],
    [2.729,.593,-1.308],[rx-ax-2,.538,-1.39],[rx-ax-.81,1.321,-.936]],.046);
  const {plot}=screen({x:rx,y:folded?5.371:5.71,z:-2.687,w:folded?5.134:7.003,h:folded?3.651:4.336,
    tilt:-.131,yaw:-.054,caption:'DU  NOÜY   /   30 mN'});
  views.control=panelBase;
  const throttle=refreshEvery(76);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lastDrop=null,origin=1,to=1,began=0;
  function position(s,u){
    const y=bottom+(dry-bottom)*u;
    drop.position.y=s.ring?y-dry:0;
    hook.position.y=y+1.025;
    const end=hook.position.y+.23;
    plunger.scale.y=Math.max(.01,4.566-end);
    plunger.position.y=(4.566+end)/2;
    film.visible=running(s)&&u>.16&&u<=breakAt;
    film.scale.y=Math.max(.001,y-level);
    wave.visible=running(s)&&u>breakAt;
    if(wave.visible)wave.scale.setScalar(.73*(s.diameterMm/40)+(1.264-.73*s.diameterMm/40)*(u-breakAt)/(1-breakAt));
    lastDrop=u;
  }
  function update(s,force){
    const doing=running(s),done=complete(s),progress=apparatus.progress(s);
    const t=clamp((labTime.performance.now()-began)/288,0,1);
    const pos=doing?progress:origin+(to-origin)*t*t*(3-2*t);
    position(s,pos);
    const reading=doing?trace(s,progress):done?s.peakMn:0;
    needle.rotation.z=(15-(s.tare?reading:0))*.144;
    if(!throttle(force))return;
    if(doing)apparatus.updateStrip({...s,liveMn:reading});
    const num=s.tare?fmt(reading,2)+' mN':'—';
    display(num);
    const held=done||doing&&progress>=breakAt;
    digital(!s.tare?str('TRỪ BÌ','TARE'):held?'MAX '+fmt(peakForce(s),2):num);
    const result=s.read?fmt(s.peakMn/(2*pi*s.diameterMm/1000),2)+' mN/m':'—';
    const status=done?str('Giữ đỉnh','Peak hold'):doing?str('Đang kéo','Lifting'):s.dipped?str('Đã nhúng','Immersed'):
      !s.gauge?str('Chờ lắp','Setup'):s.tare?str('Đã trừ bì','Tared'):str('Vòng khô','Dry ring');
    const data=[['D',s.diameterMm+' mm'],[held?'Fₘₐₓ':'F',held?fmt(peakForce(s),2)+' mN':num],['γ',result]];
    plot({title:str('LỰC KÉO MÀNG','FILM PULL FORCE'),status,header:'#126d87',top:data,bottom:data,
      revision:[s.liquid,s.tempC,Math.round(progress*120)],custom(g){
        const X=t=>155+1194*t,Y=f=>611-f/30*374;
        drawText(g,str('Lực sau trừ bì  F  (mN)','Tared force  F  (mN)'),49,177,47,k.ink,'left',763);
        drawText(g,(s.liquid===1?str('Nước','Water'):str('Etanol','Ethanol'))+'  ·  '+s.tempC+' °C',1370,177,45,'#087561','right',533);
        for(let j=0;j<=6;j++){
          const y=Y(j*5);
          line(g,X(0),y,X(1),y,'#d2e1ea',4);drawText(g,String(j*5),122,y,42,k.ink,'right');
        }
        for(let j=0;j<=4;j++){
          const x=X(j/4);
          line(g,x,Y(0),x,Y(30),'#d2e1ea',4);drawText(g,String(j*25),x,659,43);
        }
        line(g,X(0),Y(30),X(0),Y(0),k.ink,5);line(g,X(0),Y(0),X(1),Y(0),k.ink,5);
        drawText(g,str('Hành trình nâng vòng  (%)','Ring lift  (%)'),735,726,46);
        if(!doing&&!done)return;
        g.strokeStyle='#0c70c6';g.lineWidth=10;g.lineJoin='round';g.beginPath();
        for(let i=0;i<=200;i++){
          const v=Math.min(i/200,progress,breakAt);
          g.lineTo(X(v),Y(trace(s,v)));if(v===progress||v===breakAt)break;
        }
        if(held){g.lineTo(X(breakAt),Y(0));g.lineTo(X(progress),Y(0));}
        g.stroke();
        const f=held?peakForce(s):reading,x=X(held?breakAt:progress),y=Y(f);
        if(held){
          g.setLineDash([12,9]);line(g,X(0),y,x,y,'#da6714',5);g.setLineDash([]);
          drawText(g,fmt(f,2)+' mN',x-23,Math.max(241,y-44),51,'#af430f','right',403);
        }
        g.fillStyle='#e85417';g.beginPath();g.arc(x,y,16,0,2*pi);g.fill();
      }});
  }
  return {support:standBase,theme:'thermal',fitBounds:new T.Box3(V(-W/2-.127,.03,-3.61),V(W/2+.127,8.37,4.791)),
    view:{target:[0,3.953,.612],position:[folded?.98:2.51,10.63,22],padding:.966},
    focusDirection:obj=>obj===drop||obj===dish?V(.275,.416,1):V(0,.083,1),
    paint(s,rows,busy,assembling){
      const r=.73*s.diameterMm/40;
      torus.scale.set(r,r,1);film.scale.x=film.scale.z=r;
      for(const {sign,support,joint} of struts){
        support.scale.y=Math.hypot(.74,r);
        support.rotation.z=sign*Math.atan2(r,.74);
        support.position.x=sign*r/2;joint.position.x=sign*r;
      }
      water.color.setHex(s.liquid===1?0x18c9ee:0xe7bb69);
      sheen.color.setHex(s.liquid===1?0x12bde0:0xeab550);
      sample((s.liquid===1?'H₂O':'C₂H₅OH')+' · '+s.tempC+' °C');
      dialKnob.rotation.z=(25-s.tempC)*.148;temperature(s.tempC+' °C');
      lift.visible=sensorCable.visible=s.gauge&&!assembling;
      const next=s.dipped?0:1;
      if(!running(s)&&(to!==next||complete(s)||lastDrop===null)){
        origin=lastDrop===null||reduced.matches||labTime.paused||complete(s)?next:lastDrop;
        to=next;began=labTime.performance.now();
      }
      update(s,true);
    },
    tick(s){
      if(!running(s)&&lastDrop===to)return false;
      update(s,false);return running(s)||lastDrop!==to;
    }
  };
}
