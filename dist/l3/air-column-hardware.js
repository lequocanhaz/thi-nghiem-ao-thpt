import * as T from '../vendor/three.module.min.js';
import {parts,amplitude,atPeak,measure} from './air-column-model.js?v=156';

export const mm=.0096,zero=1.20;
export function makeBench(root,k,en){
  const {group,mesh,paint,flat,cyl,box,shell,ring,wire,plug,bolt,label,panel,text,screen,foot,shadow,
    blue,navy,white,dark,chrome,silver,red,orange,glass,gold,teal,fmt}=k;
  const hardware=Object.fromEntries(parts.map(name=>[name,group(root)]));
  const {stand,tube,piston,pulley,speaker,generator}=hardware;
  const target=mesh(root,new T.TorusGeometry(.357,.041,10,64),flat(0xffbd20,{depthTest:false}),0,0,0,false);
  target.renderOrder=11;
  const anchors={stand:[-1.12,2.02,-.45],tube:[0,4.4,0],piston:[0,1.69,0],
    pulley:[.42,8.05,0],speaker:[0,.6,.42],generator:[-4.65,1.88,1.7],
    red:[-.207,.425,.762],black:[.207,.425,.762],
    redOut:[-3.874,.739,1.829],blackOut:[-3.194,.739,1.829],
    redIn:[-.207,.425,.762],blackIn:[.207,.425,.762],power:[-6.08,.81,1.93],
    frequency:[-3.49,2.01,1.99],grip:[.84,7,0]};
  const loose={stand:[-1.48,0,-1.33],tube:[1.42,-.98,-1.5],piston:[1.41,-zero-40*mm,1.6],
    pulley:[1.681,-7.587,1.85],speaker:[-.85,0,1.32],generator:[-.57,0,-.84],red:[-1.613,-.324,2.888],black:[-1.967,-.324,3.528]};
  const pi=Math.PI,sky=paint(0x30cdfa,.22,.18),cord=paint(0x173558,.1,.63);
  const ink='#103663',mint='#008476',cobalt='#005acc',amber='#cc4805';

  // Levelling feet, steel column, two split clamps with knurled screws.
  const post=group(stand,-1.12,0,-.45);
  for(const angle of [-1.03,pi,.63]){
    const leg=group(post);leg.rotation.y=angle;
    foot(leg,0,1.16);
    box(leg,blue,0,.252,.64,.31,.214,1.44,.085);
    box(leg,navy,0,.36,.73,.071,.012,1.06);
    cyl(leg,chrome,0,.39,1.16,.091,.084);
    shadow(leg,0,1.1,1,.96);
  }
  cyl(post,blue,0,.32,0,.385,.405);cyl(post,navy,0,.54,0,.28,.072);
  cyl(post,chrome,0,4.48,0,.089,8);cyl(post,navy,0,8.49,0,.10,.08);
  for(const y of [1.46,7.31]){
    box(post,navy,0,y,0,.35,.35,.37);
    cyl(post,chrome,.64,y,0,.068,1.02,'x');
    cyl(post,blue,-.235,y,0,.127,.19,'x');
    cyl(post,silver,0,y,.195,.079,.098,'z');
    box(post,orange,0,y,.252,.32,.092,.081).rotation.z=.45;
    box(post,navy,1.12,y,.112,.33,.19,.24);
    ring(post,silver,1.12,y,.45,.234,.026);
  }
  // A slotted rubber rest keeps the loose tube off the worktop.
  const rest=group(root,1.26,0,-1.5);
  box(rest,navy,0,.095,0,1.25,.19,.97);
  box(rest,white,0,.193,0,1.173,.021,.875);
  ring(rest,blue,.16,.209,0,.262,.05);
  // Open bore. The red line coincides with the flat face of the piston.
  const top=zero+670*mm;
  shell(tube,glass,0,(top+zero)/2,0,.214,.214,top-zero);
  for(const y of [zero,top])ring(tube,sky,0,y,0,.208,.021);
  for(const x of [-.195,.195]){
    cyl(tube,sky,x,(top+zero)/2,.08,.009,top-zero);
    cyl(tube,white,x*.76,(top+zero)/2,.148,.008,top-zero);
  }
  const scale=group(tube,-.544,zero+335*mm,.17);
  box(scale,silver,0,0,0,.604,6.69,.086);
  const ruler=panel(scale,0,0,.048,.588,6.65,384,4096);
  ruler.update((g,W,H)=>{
    g.fillStyle='#fffde9';g.fillRect(0,0,W,H);
    for(let i=0;i<=670;i++){
      const y=H*(.5+(335-i)*mm/6.65);
      g.fillStyle=i%50?ink:'#b02f06';
      const w=i%5?44:i%10?68:i%50?107:152;
      g.fillRect(W-w,y,w,i%10?1.9:3.5);
      if(i%50===0)text(g,i,118,y,95,ink,212);
    }
    text(g,'mm',108,51,77,cobalt,193);
  });
  const base=group(piston);
  cyl(base,orange,0,.124,0,.187,.247);
  for(const y of [.063,.19])ring(base,dark,0,y,0,.179,.015);
  cyl(base,red,0,.013,0,.197,.029);
  ring(base,chrome,0,.29,0,.064,.021,true);
  const index=box(root,red,-.192,0,.253,.454,.024,.026);
  const load=group(pulley,.42,8.05,0);
  cyl(load,red,0,0,0,.415,.144,'z');
  for(const z of [-.083,.083]){
    ring(load,red,0,0,z,.409,.043,true);
    ring(load,orange,0,0,z,.31,.018,true);
    cyl(load,gold,0,0,z*1.45,.13,.109,'z');
  }
  const wheel=group(load,0,0,.085);
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    cyl(wheel,navy,.235*Math.sin(a),.235*Math.cos(a),0,.05,.018,'z');
  }
  const rig=group(stand,.42,8.05,0);
  cyl(rig,chrome,-.75,0,-.45,.067,1.72,'x');
  box(rig,blue,-1.54,0,-.45,.334,.273,.36);
  bolt(rig,-1.54,0,-.259);
  cyl(rig,chrome,0,0,-.128,.071,.73,'z');
  const lift=group(root);
  wire(lift,cord,Array.from({length:17},(_,i)=>[.42-.42*Math.cos(i*pi/16),8.05+.42*Math.sin(i*pi/16),0]),.017);
  const inside=cyl(lift,cord,0,0,0,.018,1),outside=cyl(lift,cord,.84,0,0,.018,1);
  const handle=group(lift,.84);
  cyl(handle,gold,0,0,0,.123,.52);
  cyl(handle,orange,0,0,0,.153,.37);
  for(let i=-2;i<=2;i++)ring(handle,orange,0,i*.057,0,.155,.014);
  for(const y of [-.211,.211])ring(handle,navy,0,y,0,.124,.018);
  const glow=flat(0x28d8ff,{transparent:true,opacity:.35,depthWrite:false});
  const air=cyl(root,glow,0,0,0,.181,1);
  const tags=[1,2].map(n=>{
    const g=group(root);
    box(g,n===1?teal:orange,-1.089,0,.24,.513,.025,.032);
    box(g,n===1?teal:orange,-.298,0,.24,.29,.022,.026);
    label(g,-1.60,0,.28,.67,.38,n===1?'L₁':'L₂',n===1?mint:amber);
    return g;
  });

  // Loudspeaker points up. The cone does not seal the lower mouth.
  shadow(speaker,0,0,2,1.56);
  cyl(speaker,dark,0,.088,0,.55,.17);
  cyl(speaker,blue,0,.42,0,.546,.584);
  cyl(speaker,silver,0,.75,0,.51,.12);
  shell(speaker,navy,0,.879,0,.588,.48,.151);
  cyl(speaker,dark,0,.949,0,.57,.067);
  ring(speaker,chrome,0,.991,0,.54,.038);
  ring(speaker,navy,0,1,0,.409,.044);
  for(let i=-5;i<=5;i++)box(speaker,silver,0,1.01,i*.079,Math.sqrt(.94-4*(i*.079)**2),.019,.021);
  box(speaker,white,0,.413,.491,.85,.419,.193);
  label(speaker,0,.709,.56,.73,.19,en?'SPEAKER':'LOA');
  // Audio generator with a calibrated mechanical dial.
  const deck=group(generator,-4.65,0,.32);
  for(let i=0;i<16;i++)box(deck,navy,(i-7.5)*.197,3.176,-.364,.086,.013,.873);
  for(const side of [-1,1])box(deck,navy,side*2.167,1.66,-.988,.215,3.086,.229,.109);
  shadow(deck,0,0,6.12,4.79);
  for(const x of [-1.82,1.82])for(const z of [-1.01,1.04])foot(deck,x,z);
  box(deck,blue,0,1.66,0,4.52,3.03,2.52,.192);
  box(deck,silver,0,1.66,1.207,4.41,2.94,.21,.14);
  box(deck,white,0,1.66,1.3,4.32,2.83,.091);
  for(const x of [-2,2]){
    for(const y of [.445,2.885])bolt(deck,x,y,1.355);
    for(let i=-5;i<=5;i++)box(deck,navy,Math.sign(x)*2.26,2.13,i*.153,.014,1.21,.062);
  }
  label(deck,-.17,2.833,1.354,3.54,.26,en?'QUANH   /   SINE GENERATOR':'QUANH   /   MÁY PHÁT ÂM TẦN',null,ink);
  const wave=panel(deck,0,1.96,-1.264,1.78,.36);
  wave.face.rotation.y=pi;
  wave.update((g,w,h)=>{
    g.fillStyle='#003d91';g.fillRect(0,0,w,h);
    g.strokeStyle='#8aeeff';g.lineWidth=7;g.beginPath();
    for(let i=0;i<w;i++)g.lineTo(i,h*(.5+.35*Math.sin(i*4*pi/w)));
    g.stroke();
  });
  label(deck,0,1.365,-1.265,2.24,.324,'QUANH LAB   /   AF–1200').rotation.y=pi;
  const hz=screen(deck,-.813,2.069,1.398,2.16,.847,'#68f8ff','#042144');
  label(deck,-.813,1.385,1.36,2.1,.241,'400 – 1200 Hz   •   1 Hz',null,ink);
  const dial=group(deck,1.16,2.016,1.368);
  for(let i=-10;i<=10;i++){
    const tick=group(dial);tick.rotation.z=i*.239;
    box(tick,navy,0,.612,0,i%5?.016:.031,i%5?.061:.117,.014);
  }
  cyl(dial,silver,0,0,.129,.493,.231,'z');
  cyl(dial,navy,0,0,.27,.428,.267,'z');
  const knob=group(dial,0,0,.404);
  cyl(knob,blue,0,0,0,.362,.01,'z');box(knob,white,0,.291,.022,.056,.221,.034);
  label(deck,1.16,1.262,1.352,1.29,.21,en?'FREQUENCY':'TẦN SỐ',null,ink);
  cyl(deck,navy,-1.43,.81,1.439,.314,.17,'z');
  const lamp=flat(0xf35619);
  cyl(deck,lamp,-1.43,.81,1.555,.248,.08,'z');
  ring(deck,white,-1.43,.81,1.601,.128,.021,true);
  box(deck,white,-1.43,.94,1.609,.039,.126,.028);
  label(deck,-.43,.788,1.35,1.24,.32,'AC   ~',null,ink);
  for(const [i,key] of ['red','black'].entries()){
    const m=i?dark:red,g=hardware[key],x=-3.874+i*.68,b=-.207+i*.414;
    for(const [p,X,Y,Z] of [[generator,x,.739,1.658],[speaker,b,.425,.588]]){
      cyl(p,silver,X,Y,Z,.164,.071,'z');cyl(p,m,X,Y,Z+.098,.136,.149,'z');
      cyl(p,dark,X,Y,Z+.18,.072,.039,'z');
    }
    const lead=group(g);
    plug(lead,m,x,.739,1.829);plug(lead,m,b,.425,.762);
    wire(lead,m,[[x,.739,2.08],[x,.641,2.324],[x-.048,.087,2.607+i*.41],
      [x+.14,.05,2.68+i*.41],[-1.962,.056,2.55+i*.45],[b-.32,.068,2.017+i*.31],[b,.221,1.34],[b,.425,1.007]],.043);
    const spare=group(g,b,.324,.762);
    for(const X of [-1.15,1.15]){
      const end=group(spare,X,.101,.037);end.rotation.y=Math.sign(X)*pi/2;
      plug(end,m,0,0,-.23);cyl(end,gold,0,0,.129,.035,.25,'z');
    }
    wire(spare,m,[[-.93,.105,.037],[-.66,.047,.102],[.21,.048,-.14],[.93,.101,.037]],.042);
    g.userData={lead,spare};
  }

  for(const i of [0,1]){
    label(deck,.775+i*.68,.459,1.355,.451,.162,i?'COM':'OUT',null,i?ink:'#b21f1b');
  }
  // Live response on a physical display. Draw the curve once per f/T,
  // then reveal the interval up to L with UVs, moving only the cursor.
  const meter=group(root,4.25,0,-.34);
  shadow(meter,0,0,5.88,3.83);
  for(const x of [-1.64,1.64])for(const z of [-.86,.86])foot(meter,x,z);
  box(meter,blue,0,.299,0,3.957,.291,2.25,.119);
  box(meter,silver,0,1.35,-.21,.778,1.985,.47);
  box(meter,navy,0,1.17,.034,.657,1.425,.037);
  box(meter,navy,0,4.026,0,5.447,4.303,.433,.18);
  box(meter,blue,0,4.026,.204,5.368,4.227,.162,.123);
  box(meter,white,0,4.026,.286,5.218,4.079,.084);
  label(meter,0,5.723,.332,4.796,.47,en?'RESONANCE   /   LEVEL (%)':'CỘNG HƯỞNG   /   ĐỘ LỚN (%)','#074eac');
  label(meter,0,4.63,-.221,3.37,.531,'QUANH LAB   •   RA–670').rotation.y=pi;
  for(const x of [-1.53,1.53]){
    for(let i=0;i<8;i++)box(meter,dark,x,3.23+i*.094,-.22,1.007,.039,.014);
  }
  const grid=panel(meter,0,4.166,.334,4.83,2.51,1440,750);
  const ox=134,oy=612,dx=1155,dy=544;
  grid.update((g,W,H)=>{
    g.fillStyle='#effaff';g.fillRect(0,0,W,H);
    g.fillStyle='#b8cfe0';
    for(let i=0;i<=6;i++){
      const x=ox+dx*i/6.6;
      g.fillRect(x,oy-dy,3,dy);
      text(g,i*100,x,oy+71,55,ink,136);
    }
    for(let i=0;i<=4;i++){
      const y=oy-i*dy/4;
      g.fillRect(ox,y,dx,3);
      if(!(i%2))text(g,i*25,61,y,51,ink,111);
    }
    text(g,'L (mm)',1329,oy+71,49,cobalt,186);
  });
  const X=n=>4.83*((ox+dx*n/660)/1440-.5);
  const Y=a=>4.166+2.51*(.5-(oy-a*dy)/750);
  const graph=panel(meter,0,0,.345,1,Y(1)-Y(0)+.094,1320,574,true);
  const cursor=group(meter);
  box(cursor,orange,0,(Y(1)+Y(0))/2,.354,.022,Y(1)-Y(0),.012);
  const dot=cyl(cursor,orange,0,0,.378,.079,.025,'z');
  ring(dot,white,0,.66,0,.93,.12);
  const ticks=tags.map((_,i)=>box(meter,i?orange:teal,0,(Y(1)+Y(0))/2,.352,.026,Y(1)-Y(0),.009));
  const length=screen(meter,-1.301,2.53,.394,2.168,.509,'#76f3ff','#05274a');
  const level=screen(meter,1.248,2.53,.394,2.213,.509,'#8cffc4','#05274a');
  for(const x of [-2.468,2.468])for(const y of [2.18,5.879])bolt(meter,x,y,.329);
  box(meter,white,0,.928,.662,3.484,.967,.782,.112);
  label(meter,0,1.219,1.058,3.188,.25,en?'AIR   /   SPEED':'KHÔNG KHÍ   /   TỐC ĐỘ',null,ink);
  const temp=screen(meter,-.929,.806,1.072,1.24,.402);
  const result=screen(meter,.692,.806,1.072,1.677,.402,'#ffe685','#05274a');
  let last='';
  function change(s){
    rest.visible=s.step<2;
    const y=zero+s.length*mm,a=amplitude(s);
    base.position.y=y;index.position.y=y;
    index.visible=s.step>=3;lift.visible=s.step>=4;
    wheel.rotation.z=-s.length*mm/.42;
    inside.position.y=(8.05+y+.34)/2;inside.scale.y=8.05-y-.34;
    handle.position.y=7.35-s.length*mm;
    outside.position.y=(8.05+handle.position.y)/2;
    outside.scale.y=8.05-handle.position.y;
    anchors.grip[1]=handle.position.y;anchors.piston[1]=y+.126;
    air.visible=s.powered&&s.length>0;air.position.y=(zero+y)/2;air.scale.y=y-zero;
    glow.color.setHex(atPeak(s)?0x09ef88:0x00c8ff);glow.opacity=.21+.45*a;
    for(const [i,key] of ['red','black'].entries()){
      const {lead,spare}=hardware[key].userData;
      lead.visible=s.step>6+i;spare.visible=!lead.visible;
    }
    knob.rotation.z=2.39*(800-s.frequency)/400;
    lamp.color.setHex(s.powered?0x00bb77:0xe84819);
    hz(s.powered?s.frequency+' Hz':'– – – Hz');
    const key=s.frequency+'/'+s.temp;
    graph.face.visible=cursor.visible=s.powered;
    if(s.powered&&key!==last){
      last=key;
      graph.update((g,W,H)=>{
        g.lineWidth=14;g.lineJoin='round';g.strokeStyle='#007ab1';
        g.beginPath();
        for(let i=0;i<=660;i++)g.lineTo(2*i,H-14-amplitude(s,i)*(H-28));
        g.stroke();
      });
    }
    graph.face.scale.x=Math.max(.0001,X(s.length)-X(0));
    graph.face.material.map.repeat.x=s.length/660;
    graph.face.position.set((X(0)+X(s.length))/2,(Y(0)+Y(1))/2,.345);
    cursor.position.x=X(s.length);dot.position.y=Y(a);
    length('L  '+s.length+' mm');level(s.powered?fmt(100*a,1)+' %':'— %');
    temp(fmt(s.temp,0)+' °C');
    const reading=measure(s);
    result(reading?fmt(reading.speedMps,1)+' m/s':'— m/s');
    for(const [i,tag] of tags.entries()){
      const readings=s.marks.slice(i*s.repeat,(i+1)*s.repeat);
      tag.visible=ticks[i].visible=readings.length>0;
      if(!tag.visible)continue;
      const pos=readings.reduce((sum,n)=>sum+n,0)/readings.length;
      tag.position.y=zero+mm*pos;ticks[i].position.x=X(pos);
    }
  }
  return {hardware,anchors,loose,change,target};
}
