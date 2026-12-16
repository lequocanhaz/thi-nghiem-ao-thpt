import * as T from '../vendor/three.module.min.js';
import {model,circuit,wiring,dischargePath,forwardV,built,parts,modes,leads} from './capacitor-model.js?v=159';
import {buildIndicator,displays} from './capacitor-optics.js?v=159';

const pi=Math.PI;
const sockets={anode:[-1.672,.945,4.41],cathode:[1.672,.945,4.41],
  drain:[-4.05,.945,4.37],returnPost:[4.05,.945,4.37],common:[-3.59,.945,2.73],input:[-1.30,.945,2.73],output:[1.30,.945,2.73],
  positive:[3.13,.945,2.73],ground:[4.55,.945,2.73]};
const ink='#073764',aqua='#008674',blueInk='#004fb8';
export function makeBench(root,k,en){
  const {box,cyl,wire,bolt,label,foot,group,ring,shadow,paint,flat,mesh,panel,text,fmt,
    white,silver,chrome,blue,navy,red,orange,dark,gold}=k;
  const screen=displays(k);
  const yellow=paint(0xffb411,.15,.31),purple=paint(0x8a35e9,.16,.3),cream=paint(0xf9ead4);
  const faceLabel=(p,x,y,z,w,h,s,bg,col,size)=>{
    const a=label(p,x,y,z,w,h,s,bg,col,size);a.rotation.x=-pi/2;return a;
  };
  const hardware=Object.fromEntries(parts.map(name=>[name,group(root)]));
  const {selector,resistor,capacitor,meter}=hardware;
  const anchors={led:[0,1.469,4.392],selector:[-3.59,1.18,1.03],resistor:[0,1.32,1.04],capacitor:[3.84,1.75,1.08],
    meter:[5.32,2.57,-1.42],...sockets,knob:[-5.855,1.477,-.423],scope:[0,3.41,-1.45],
    charge:[-4.52,.728,1.94],off:[-3.59,.728,1.94],discharge:[-2.66,.728,1.94]};
  const loose={selector:[-3.48,-.55,1.20],resistor:[-.236,-.55,3.353],
    capacitor:[3.02,-.55,1.56],meter:[.96,0,.36]};
  const target=mesh(root,new T.TorusGeometry(.343,.042,10,60),flat(0xffbd10,{depthTest:false}),0,0,0,false);
  target.renderOrder=12;
  // Powder-coated board, four rubber feet, silk-screened common return.
  const deck=group(root);
  shadow(deck,0,1.42,15,6.6);
  for(const x of [-4.82,4.82])for(const z of [-.36,3.1])foot(deck,x,z);
  box(deck,navy,0,.255,1.36,10.94,.272,4.68,.142);
  box(deck,blue,0,.399,1.36,10.948,.234,4.685,.104);
  box(deck,silver,0,.521,1.36,10.796,.061,4.58);
  box(deck,white,0,.557,1.36,10.678,.049,4.451);
  for(const x of [-5.08,5.08]){
    for(const z of [-.592,3.309]){
      cyl(deck,silver,x,.588,z,.087,.021);box(deck,dark,x,.603,z,.113,.011,.022).rotation.y=.64;
    }
    bolt(deck,x,.335,3.718);
  }
  const seats=parts.slice(0,3).map((key,i)=>{
    const x=anchors[key][0],w=[3.12,3.65,2.51][i];
    box(deck,navy,x,.593,1.09,w,.026,2.36);
    const slot=group(deck,x,.615,1.09);
    box(slot,white,0,0,0,w-.065,.016,2.28);
    faceLabel(slot,0,.02,0,1.07,.926,['K','R','C'][i],null,'#6495c9');
    for(const sx of [-.36,.36])cyl(slot,gold,sx*w,.04,.043,.09,.069);
    return slot;
  });
  // Snap-on discharge panel at the front, with an isolated pair of LED pins.
  const board=group(root);
  shadow(board,0,4.51,11.32,2.44);
  for(const x of [-4.53,4.53])foot(board,x,4.98);
  box(board,navy,0,.255,4.52,10.936,.267,1.90,.111);
  box(board,blue,0,.407,4.52,10.948,.22,1.90,.084);
  box(board,silver,0,.521,4.52,10.796,.06,1.802);
  box(board,white,0,.557,4.52,10.678,.049,1.712);
  box(board,navy,0,.592,4.523,4.893,.021,1.591);
  box(board,white,0,.605,4.523,4.80,.018,1.505);
  for(const side of [-1,1]){
    cyl(board,chrome,side*5.013,.598,4.53,.104,.04);
    box(board,dark,side*5.013,.621,4.53,.146,.012,.024).rotation.y=.67;
    const colour=side<0?red:dark;
    box(board,colour,side*.92,.62,4.392,1.24,.014,.051);
    box(board,colour,side*4.05,.594,3.962,.048,.012,.64);
    box(board,colour,side*4.05,.594,3.531,.048,.012,.131);
  }
  faceLabel(board,0,.618,5.011,.79,.365,'LED',null,ink,.9);
  const light=buildIndicator(k,board);
  const bundle=group(root);
  for(const [key,p] of Object.entries(sockets)){
    const [x,,z]=p;
    const base=z>4?board:deck;
    const hue={anode:red,cathode:dark,drain:red,returnPost:dark,common:orange,input:orange,output:blue,positive:red,ground:dark}[key];
    const o=group(base,x,.58,z);
    mesh(o,new T.CylinderGeometry(.287,.287,.099,6),silver,0,.055,0);
    ring(o,chrome,0,.111,0,.244,.014);cyl(o,hue,0,.176,0,.223,.218);
    for(const y of [.144,.19,.236])ring(o,hue,0,y,0,.224,.009);
    ring(o,hue,0,.278,0,.201,.037);cyl(o,gold,0,.293,0,.137,.031);
    cyl(o,dark,0,.315,0,.094,.023);
    const tag={drain:'D',returnPost:'C −',anode:'LED +',cathode:'LED −',common:'K',input:'R₁',output:'R₂',positive:'C +',ground:'C −'}[key];
    if(base===board)faceLabel(board,x,.623,5.007,1.18,.466,tag,hue===red?'#ba1c27':ink,'white',.84);
    else{
      const offset={input:.25,output:-.25,common:.157,positive:-.065,ground:.143}[key];
      faceLabel(deck,x+offset,.592,3.315,.971,.469,tag,null,key==='positive'?'#bc251c':ink,.9);
      box(deck,navy,x,.59,2.294,.048,.009,.63);
    }
  }
  // The discharge throw runs to D. The centre detent is open.
  const sw=group(selector,-3.59,.61,1.09);
  box(sw,silver,0,.091,0,3.084,.191,2.306,.105);
  box(sw,white,0,.191,0,2.995,.07,2.202);
  box(sw,navy,0,.274,-.22,2.464,.131,.78);
  for(const x of [-1.05,1.05]){
    cyl(sw,gold,x,.369,-.22,.135,.112);
    ring(sw,chrome,x,.43,-.22,.08,.021);
  }
  cyl(sw,chrome,0,.418,-.22,.276,.374,'z');
  const arm=group(sw,0,.416,-.22);
  cyl(arm,chrome,0,.455,0,.089,.92);
  cyl(arm,red,0,1.024,0,.201,.552);
  for(const y of [.809,1.22])ring(arm,red,0,y,0,.196,.027);
  mesh(arm,new T.SphereGeometry(.203,24,16),red,0,1.284,0);
  const switches=Object.keys(modes);
  const lamps=switches.map((key,i)=>{
    const x=(i-1)*.93;
    faceLabel(sw,x,.232,.798,.882,.462,modes[key][+en],['#006e62',ink,'#c34a09'][i]);
    cyl(sw,silver,x,.253,.368,.104,.046);
    const m=flat(0xffffff);cyl(sw,m,x,.287,.368,.076,.02);return m;
  });
  // Ceramic power resistor, with signed series current sensed in the R module.
  const r=group(resistor,0,.611,1.09);
  box(r,blue,0,.096,0,3.618,.196,2.30,.094);
  box(r,white,0,.189,0,3.522,.081,2.21);
  for(const x of [-1.36,1.36]){
    cyl(r,chrome,x,.483,-.254,.062,.531);
    cyl(r,gold,x,.312,-.254,.201,.171);
    box(r,navy,x,.234,.297,.054,.012,1.068);
  }
  cyl(r,chrome,0,.724,-.254,.058,2.78,'x');
  cyl(r,cream,0,.724,-.254,.352,2.23,'x');
  for(const x of [-1.092,1.092])cyl(r,silver,x,.724,-.254,.365,.129,'x');
  for(const x of [-.878,.878])cyl(r,gold,x,.724,-.254,.357,.056,'x');
  // Thermally stable ceramic sleeve with print wrapped onto its surface.
  const rPlate=panel(r,0,.724,-.254,1,1,1024,297,true);
  rPlate.face.geometry=new T.CylinderGeometry(.355,.355,1.629,72,1,true,-1.23,1.34);
  rPlate.face.geometry.rotateZ(-pi/2);
  const texCoord=rPlate.face.geometry.getAttribute('uv');
  for(let i=0;i<texCoord.count;i++)texCoord.setXY(i,texCoord.getY(i),1-texCoord.getX(i));
  for(const x of [-1.36,1.36]){
    const nut=mesh(r,new T.CylinderGeometry(.141,.141,.061,6),silver,x,.416,-.254);
    nut.rotation.y=pi/6;
    ring(r,chrome,x,.461,-.254,.075,.013);
  }
  const currentBlock=group(r,0,.458,.656);currentBlock.rotation.x=-.47;
  box(currentBlock,navy,0,0,0,2.44,.67,.503,.079);
  const current=screen(currentBlock,0,0,.272,2.226,.499,'#fcce60','#031d39');
  // Aluminium electrolytic with embossed safety vent, polarity band and leads.
  const cap=group(capacitor,3.84,.611,1.09);
  box(cap,blue,0,.093,0,2.477,.186,2.308,.09);
  box(cap,white,0,.201,0,2.405,.097,2.234);
  for(const side of [-1,1]){
    const x=side*.71;
    cyl(cap,side<0?red:dark,x,.282,.678,.162,.076);
    wire(cap,chrome,[[x,.321,.678],[x,.462,.635],[side*.335,.475,.21],[side*.335,.574,.068]],.049);
  }
  const can=group(cap,0,0,-.072);
  cyl(can,navy,0,1.439,0,.792,1.92);
  cyl(can,dark,0,.532,0,.806,.135);
  for(const y of [.653,2.302])ring(can,blue,0,y,0,.778,.043);
  for(const y of [.69,2.263])ring(can,chrome,0,y,0,.789,.012);
  cyl(can,silver,0,2.419,0,.751,.073);ring(can,navy,0,2.431,0,.74,.051);
  ring(can,chrome,0,2.456,0,.591,.014);
  for(let i=0;i<3;i++){
    const a=group(can,0,2.458,0);a.rotation.y=i*2*pi/3;
    box(a,dark,0,0,.236,.023,.008,.478);
    box(a,white,.017,0,.234,.01,.007,.469);
  }
  const wrap=mesh(can,new T.CylinderGeometry(.797,.797,1.52,128,1,true,-pi,2*pi),flat(0xffffff),0,1.472,0,false);
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=512;
  const g=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=12;wrap.material.map=map;
  function printCan(n){
    const grad=g.createLinearGradient(0,0,1536,0);
    ['#052970','#034787','#0e59bd','#0265d4','#063f91','#052866','#0b5cbc'].forEach((c,i)=>grad.addColorStop(i/6,c));
    g.fillStyle=grad;g.fillRect(0,0,1536,512);
    g.fillStyle='#cfefff';g.fillRect(977,0,102,512);
    g.fillStyle='#caedff';g.fillRect(0,31,1536,4);g.fillRect(0,496,1536,4);
    for(let i=0;i<4;i++)text(g,'−',1028,66+121*i,102,ink,85);
    for(const x of [768,152]){
      text(g,'QUANH',x,99,64,'#9ee7ff',351);
      text(g,n+' µF',x,236,107,'white',390);
      text(g,'25 V',x,355,81,'#fff198',325);
      text(g,'105 °C',x,452,50,'#a3d5ff',247);
    }
    map.needsUpdate=true;
  }
  // DC supply with calibrated knob, side vents and banana terminals.
  const src=group(root,-5.39,0,-2.26);
  shadow(src,0,0,5.14,4.38);
  for(const x of [-1.36,1.36])for(const z of [-.92,.92])foot(src,x,z);
  box(src,blue,0,2.087,0,3.632,3.877,2.37,.174);
  box(src,silver,0,2.087,1.129,3.55,3.783,.224,.119);
  box(src,white,0,2.087,1.255,3.445,3.672,.116);
  for(const side of [-1,1]){
    for(const y of [.463,3.711])bolt(src,1.536*side,y,1.32);
    for(let i=-4;i<=4;i++)box(src,navy,1.817*side,2.517,i*.171,.016,1.192,.065);
  }
  for(let i=-6;i<=6;i++)box(src,navy,i*.203,4.032,-.21,.092,.016,.985);
  label(src,0,3.555,1.317,2.831,.351,en?'QUANH  /  DC SUPPLY':'QUANH  /  NGUỒN DC',null,ink);
  const volts=screen(src,0,2.848,1.358,2.831,.804,'#69faff','#052446');
  const dial=group(src,-.465,1.477,1.342);
  for(let i=-11;i<=11;i++){
    const a=group(dial);a.rotation.z=.212*i;
    box(a,navy,0,.713,0,.032,i%2?.066:.102,.023);
  }
  cyl(dial,silver,0,0,.125,.569,.276,'z');
  cyl(dial,navy,0,0,.32,.487,.29,'z');
  const knob=group(dial,0,0,.47);
  cyl(knob,blue,0,0,0,.422,.018,'z');
  box(knob,white,0,.323,.026,.057,.231,.016);
  label(src,-.462,.635,1.32,1.485,.281,'1 – 12 V',null,ink);
  for(const [y,m,sign] of [[1.727,red,'+'],[.868,dark,'−']]){
    cyl(src,silver,.937,y,1.358,.232,.141,'z');cyl(src,m,.937,y,1.552,.199,.301,'z');
    label(src,1.335,y,1.321,.263,.294,sign,null,ink,.98);
  }
  wire(bundle,red,[[-4.453,1.727,-.583],[-4.454,1.71,-.203],[-4.494,1.11,-.39],[-4.648,.687,.17]],.056);
  wire(bundle,dark,[[-4.453,.868,-.583],[-3.895,.863,-.112],[-2.762,.68,-.29],[-2.538,.632,.16]],.056);
  // Meter, its COM lead, and the negative rail are fixed connections.
  const dmm=group(meter,5.32,0,-1.935);
  shadow(dmm,0,0,4.023,3.527);
  box(dmm,dark,0,.124,0,2.671,.248,1.65,.099);
  box(dmm,yellow,0,2.297,0,3.012,4.412,1.375,.21);
  box(dmm,dark,0,2.313,.626,2.781,4.158,.313,.154);
  box(dmm,navy,0,2.32,.799,2.60,3.983,.091);
  for(const side of [-1,1]){
    for(let i=0;i<10;i++)box(dmm,orange,side*1.50,1.439+.167*i,0,.045,.092,.902);
    for(const y of [.584,4.109])bolt(dmm,side*1.116,y,.857);
  }
  label(dmm,0,4.036,.858,1.961,.267,'QUANH   •   V DC',null,'white');
  const uc=screen(dmm,0,3.361,.902,2.337,.768,'#072737','#b3ffdf');
  cyl(dmm,silver,0,1.991,.908,.6,.134,'z');cyl(dmm,dark,0,1.991,1.052,.506,.239,'z');
  box(dmm,white,0,2.198,1.176,.066,.317,.028);
  for(let i=-5;i<=5;i++){
    const t=group(dmm,0,1.991,.875);t.rotation.z=i*.449;
    box(t,white,0,.686,0,.028,.077,.018);
  }
  for(const [x,m,name] of [[-.718,purple,'V'],[.718,dark,'COM']]){
    label(dmm,x,1.24,.861,.65,.204,name,null,'white');
    cyl(dmm,m,x,.862,.986,.176,.246,'z');
  }
  const com=wire(root,dark,[[6.038,.862,-.852],[6.14,.704,-.478],[5.71,.405,.527],
    [5.58,.36,1.327],[5.182,.684,1.759],[4.576,.766,1.941]],.049);
  faceLabel(deck,-3.671,.595,-.514,2.395,.369,'RC   /   QUANH LAB',blueInk);
  faceLabel(deck,3.991,.594,-.484,1.895,.36,'＋    C    −',null,ink,.85);

  // Reuse the same cable meshes while wiring. Each endpoint can be dragged
  // in the plane of the sockets. Keep separate plugs on the same node.
  const wires={},colors={orange,blue,probe:purple,red,black:dark};
  const origins={red:sockets.drain,black:sockets.returnPost,orange:sockets.input,blue:sockets.output,probe:[4.602,.862,-.852]};
  const free={orange:[-2.454,.717,3.073],blue:[2.316,.717,3.073],probe:[5.843,.162,2.16],
    red:[-2.76,.717,4.715],black:[2.76,.717,4.715]};
  const marker=flat(0xfffd9d);
  for(const key of Object.keys(leads)){
    const p=group(root),m=colors[key],tip=group(p);
    const plug=group(p,...origins[key]);
    if(key==='probe')plug.rotation.x=pi/2;
    cyl(plug,chrome,0,.018,0,.118,.059);
    cyl(plug,m,0,.101,0,.109,.367);
    for(let i=0;i<3;i++)ring(plug,m,0,.143+i*.046,0,.11,.015);
    cyl(tip,gold,0,-.051,0,.065,.157);
    cyl(tip,m,0,.172,0,.123,.342);
    cyl(tip,m,0,.377,0,.085,.112);
    for(let i=0;i<4;i++)ring(tip,m,0,.055+i*.043,0,.123,.013);
    ring(tip,dark,0,.261,0,.121,.008);
    const pipe=mesh(p,new T.BufferGeometry(),m,0,0,0,false);
    const beads=key==='probe'?[]:Array.from({length:4},()=>mesh(p,new T.SphereGeometry(.071,10,8),marker,0,0,0,false));
    wires[key]={p,pipe,tip,beads};
  }
  function bend(key,end,connected){
    const {pipe,tip}=wires[key],sensor=key==='probe';
    const [x,y,z]=end,[X,Y,Z]=origins[key];
    tip.position.set(x,y,z);anchors[key]=[x,y+.184,z];
    const start=sensor?[X,Y,Z+.248]:[X,Y+.274,Z];
    const jumper=key==='red'&&end[0]===sockets.ground[0]&&connected;
    const crossing=X*x<0&&(key==='black'||key==='red');
    const back=key==='red'?3.74:3.57;
    const height=key==='red'?1.16:.922;
    const path=jumper?[start,[X,1.471,4.87],[-2.93,1.036,5.762],[0,.711,5.966],
      [4.564,1.127,5.776],[4.923,1.438,3.291],[x,1.492,z+.115]]:
      crossing?[start,[X,1.435,Z],[(X+x)*.5,height,back],[0,height,back],
        [x*.65,height,back],[x,1.413,z-.187]]:
      key==='red'||key==='black'?[start,[X,1.403,Z+.21],[X+(x-X)*.535,1.092,4.778],
        [x,connected?1.438:1.24,z+.2]]:
      sensor?[start,[4.757,1.057,-.205],[5.41,1.061,.204],[5.448,1.188,2.419],
      [Math.max(x+.353,4.7),connected?1.385:.904,Math.max(3.27,z-.364)]]:
      [start,[X,1.507,Z+.257],[X+(x-X)*.391,1.378,3.765],[x,connected?1.486:1.129,z+.324]];
    path.push([x,y+.395,z]);
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
    pipe.geometry.dispose();
    pipe.geometry=new T.TubeGeometry(curve,44,.052,10,false);
    wires[key].curve=curve;
  }
  function place(key,links){
    const dest=wiring(links)[key],end=dest?[...sockets[dest]]:[...free[key]];
    if(dest&&(key==='red'||key==='black')&&links.red===links.black)end[0]+=key==='red'?-.166:.166;
    if(dest&&key==='probe'&&(dest===links.orange||dest===links.blue||dest==='input'||dest==='output')){
      end[0]+=.169;end[2]+=.039;end[1]+=.073;
    }
    if(dest==='ground'&&key==='probe'&&wiring(links).red==='ground')end[0]+=.169;
    if(dest&&key==='blue'&&links.orange===dest)end[0]-=.166;
    if(dest&&(dest==='input'||dest==='output')&&key!=='probe')end[0]+=.173;
    bend(key,end,!!dest);
  }
  const scope=group(root,0,0,-2.034);
  shadow(scope,0,0,7.712,3.39);
  box(scope,navy,0,.151,0,4.533,.289,1.892,.126);
  box(scope,silver,0,.872,0,1.28,1.462,.52);
  box(scope,blue,0,3.343,0,6.338,4.436,.624,.21);
  box(scope,navy,0,3.351,.297,6.193,4.31,.232,.108);
  box(scope,white,0,3.351,.413,6.007,4.109,.034);
  for(const x of [-3.028,3.028])for(const y of [1.313,5.342])bolt(scope,x,y,.414);
  const title=panel(scope,0,5.027,.436,5.869,.585,2048);
  const chart=panel(scope,0,3.356,.436,5.882,2.732,2304,1071);
  const graph=panel(scope,0,0,.45,1,1,1536,646,true);
  const cursor=group(scope),track=flat(0xff612d);
  box(cursor,track,0,3.498,.456,.017,2.148,.018);
  const dot=cyl(cursor,track,0,0,.475,.078,.038,'z');
  const seconds=screen(scope,-1.467,1.721,.478,2.62,.449,'#75f5ff','#06233b');
  const tau=screen(scope,1.46,1.721,.478,2.62,.449,'#fdde70','#06233b');
  const left=199,dx=1240,top=45,dy=562;
  const xx=u=>5.882*((left+dx*u)/1536-.5),yy=u=>3.356+2.732*(.5-(top+dy*(1-u))/714);
  const atTau=cyl(scope,flat(0x008674),0,0,.469,.063,.029,'z');
  let lastPlot,ordinate,span;
  function plot(s,read,valid,amps){
    const active=s.switchMode!=='off'&&(valid||amps);
    const lamp=s.switchMode==='discharge'&&dischargePath(s.links)==='led';
    const key=[valid,active,amps,lamp,s.switchMode,s.resistanceOhm,s.capacitanceUf,s.startV,s.supplyV,s.quarters>20].join('/');
    if(lastPlot!==key){
      lastPlot=key;
      const hi=amps?Math.max(1,Math.ceil(1000*Math.max(s.supplyV,s.startV)/s.resistanceOhm)):Math.max(s.supplyV,s.startV);
      span=s.quarters>20?10:5;
      ordinate=p=>amps?.5+500*p.current/hi:p.uc/hi;
      const col=amps?'#9c410a':blueInk;
      title.update((g,w,h)=>{
        g.fillStyle=col;g.fillRect(0,0,w,h);
        const quantity=amps?'I (mA)':'Uc (V)';
        const phase=active?modes[s.switchMode][+en]+(lamp?' · LED':''):(en?'RC circuit':'Mạch RC');
        text(g,quantity+'    /    '+phase+'    •    t (s)',w/2,h*.54,h*.667,'#fff',w*.936);
      });
      chart.update((g,w,h)=>{
        g.scale(1.5,1.5);w/=1.5;h/=1.5;
        g.fillStyle='#f0faff';g.fillRect(0,0,w,h);
        for(let i=0;i<=5;i++){
          const x=left+dx*i/5;
          g.fillStyle='#c4d8e6';g.fillRect(x,top,3,dy);
          text(g,fmt(i*read.tau*span/5,2).replace(/[.,]?0+$/,'')||'0',x,665,65,ink,184);
        }
        for(let i=0;i<=4;i++){
          const y=top+dy*i/4;
          g.fillStyle=amps&&i===2?'#50708c':'#bfdae8';g.fillRect(left,y,dx,3);
          if(i%2===0)text(g,fmt(hi*(1-i/(amps?2:4)),amps?0:1),92,y,64,ink,169);
        }
        if(active&&lamp&&!amps&&hi>forwardV){
          const y=top+dy*(1-forwardV/hi);
          g.save();g.setLineDash([18,14]);g.lineWidth=4;g.strokeStyle='#c6362c';
          g.beginPath();g.moveTo(left,y);g.lineTo(left+dx,y);g.stroke();g.restore();
          text(g,'Vf ≈ '+fmt(forwardV,1)+' V',left+.805*dx,y+(y<top+dy*.51?44:-39),52,'#ad3021',318);
        }
        if(active){
          const x=left+dx/span;
          g.setLineDash([15,12]);g.strokeStyle=aqua;g.lineWidth=5;
          g.beginPath();g.moveTo(x,top);g.lineTo(x,top+dy);g.stroke();
          text(g,'τ',x+43,top+34,78,aqua,92);
        }else text(g,!valid?(en?'Connect the probe':'Cắm que đo'):(en?'Switch open':'Công tắc mở'),w*.55,h*.401,89,blueInk,w*.73);
      });
      if(active)atTau.position.set(xx(1/span),yy(ordinate(model({...s,quarters:4}))),.469);
      if(active)graph.update((g,w,h)=>{
        g.lineWidth=13;g.strokeStyle=col;g.lineJoin='round';g.beginPath();
        for(let j=0;j<=400;j++){
          const v=ordinate(model({...s,quarters:j/400*span*4}));
          g.lineTo(w*j/400,h-9-v*(h-18));
        }
        g.stroke();
      });
    }
    atTau.visible=active&&s.quarters>=4;
    graph.face.visible=active&&s.quarters>0;cursor.visible=active;
    if(active){
      const u=s.quarters/(4*span);
      graph.face.scale.set(Math.max(.0001,xx(u)-xx(0)),(yy(1)-yy(0))*646/628,1);
      graph.face.material.map.repeat.x=u;
      graph.face.position.set((xx(0)+xx(u))/2,yy(.5),.45);
      cursor.position.x=xx(u);dot.position.y=yy(ordinate(read));
    }
    seconds('t  '+fmt(read.time,2)+' s');tau('τ  '+fmt(read.tau,2)+' s');
  }
  let lastC,lastR,lastWiring,previousUc=0,phase=0;
  function change(s,amps){
    const read=model(s),{probeValid}=circuit(s.links),installed=built(s);
    seats.forEach((o,i)=>o.visible=i>=installed);
    bundle.visible=installed>=1;com.visible=installed===4;
    board.visible=installed===4;
    light.update(read.ledA);
    const choice=switches.indexOf(s.switchMode);
    arm.rotation.z=(1-choice)*.817;
    anchors.lever=[-3.59-1.109*Math.sin(arm.rotation.z),1.026+1.109*Math.cos(arm.rotation.z),.87];
    lamps.forEach((m,i)=>m.color.setHex(i===choice?[0x00e090,0xfaaa21,0xff6107][i]:0x39566c));
    volts(fmt(s.supplyV,1)+' V');knob.rotation.z=(6.5-s.supplyV)/5.5*2.332;
    if(lastC!==s.capacitanceUf){lastC=s.capacitanceUf;printCan(lastC)}
    if(lastR!==s.resistanceOhm){
      lastR=s.resistanceOhm;rPlate.update((g,w,h)=>{
        text(g,fmt(lastR/1000,1)+' kΩ',w/2,h*.53,h*.708,ink,.96*w);
      });
    }
    uc(probeValid?(read.uc>0&&read.uc<.001?'<'+fmt(.001,3):fmt(read.uc,3))+' V':'— V');
    const ma=read.current*1000;
    current('I  '+(ma>.0005?'+':'')+fmt(Math.abs(ma)<.0005?0:ma,3)+' mA');
    plot(s,read,probeValid,amps);
    const id=Object.values(s.links).join('/')+'/'+installed;
    // Four evenly spaced dots appear to reverse if a frame advances
    // over 1/8 turn. Limit only their visual travel, never the RC timing.
    const travel=(read.uc-previousUc)*s.capacitanceUf*.00092;
    phase=(phase+T.MathUtils.clamp(travel,-.09,.09))%1;
    previousUc=read.uc;
    for(const [key,o] of Object.entries(wires)){
      o.p.visible=installed===4;
      if(id!==lastWiring)place(key,s.links);
      const lampLead=key==='red'||key==='black';
      const sign=lampLead?(key==='red'?-1:1):(s.links.orange==='common'?1:-1)*(key==='orange'?-1:1);
      o.beads.forEach((bead,i)=>{
        bead.visible=Math.abs(ma)>=.001&&(!lampLead||
          (s.switchMode==='discharge'&&(key==='red'||read.ledA>0)));
        if(bead.visible){
          const turns=sign*phase;
          o.curve.getPoint((i*.25+turns%1+1)%1,bead.position);
        }
      });
    }
    lastWiring=id;
  }
  root.traverse(o=>{
    if(o.material?.map&&o.material.isMeshBasicMaterial)o.material.fog=false;
  });
  return {dome:light.dome,hardware,anchors,loose,change,target,bend,place};
}
