import * as T from '../vendor/three.module.min.js';
import {motion,parts} from './doppler-lab-model.js?v=155';
import {cableShape} from './flexible-cable.js?v=123';
import {frequencyBoard,wavefronts} from './doppler-lab-display.js?v=155';

export function makeBench(root,k,en,source){
  const {group,mesh,box,cyl,ring,wire,paint,flat,label,screen,shadow,foot,panel,text,
    navy,blue,dark,white,silver,chrome,gold,orange,red,bolt,plug,fmt}=k;
  const pi=Math.PI,unit=7.4,y=2.86,lift=1.04;
  const track=group(root,0,lift,0);
  const cyan=paint(0x009ca9,.27,.27),yellow=paint(0xffa400,.26,.25);
  const black=paint(0x0e1e2c,.15,.46),green=flat(0x00efac),led=flat(0xff4e21);
  const word=(vi,english)=>en?english:vi;
  const hardware=Object.fromEntries(parts.map((key,i)=>[key,group(i<5?track:root)]));
  const {rail,cart,speaker,mic,gate}=hardware;
  const fixed=source?.84*unit:-.84*unit,home=source?-.60*unit:.60*unit;
  const lx=source?home:fixed,rx=source?fixed:home;
  const anchors={
    rail:[0,.46,.61],cart:[home,1.24,.39],speaker:[lx,y,0],mic:[rx,y,0],
    gate:[0,1.55,1.31],red:[-3.15,.55,3.64],teal:[3.07,.55,3.64],signal:[4.11,.55,3.64],
    play:[0,.66,3.73],frequency:[-3.18,1.27,3.7],speed:[1.18,.71,3.75]
  };
  for(const key of parts.slice(0,5))anchors[key][1]+=lift;
  const loose={
    rail:[0,0,-1.53],cart:[-3.16-home,-.922-lift,4.61],
    speaker:[-7.48-lx,(source?-1.606:-.983)-lift,2.75],mic:[7.48-rx,(source?-.983:-1.606)-lift,2.75],
    gate:[3.02,-.66-lift,3.43],red:[1.67,-.46,1.12],teal:[-3.07,-.46,1.16],signal:[-2.69,-.46,1.16]
  };
  const board=frequencyBoard(root,k,en),fronts=wavefronts(track,k);
  const post=(p,x,base,top,m)=>{
    cyl(p,dark,x,base+.04,0,.255,.08);
    cyl(p,m,x,base+.164,0,.196,.235);
    cyl(p,chrome,x,(base+top)/2,0,.083,top-base);
    cyl(p,silver,x,base+.312,0,.204,.063);
    cyl(p,black,x,base+.182,.216,.074,.155,'z');
  };
  // Anodised aluminium rail and two raised wheel guides.
  shadow(rail,0,0,17.3,3.14).position.y-=lift;
  for(const x of [-6.43,0,6.43]){
    for(const z of [-.54,.54]){
      cyl(rail,dark,x,.079-lift,z,.181,.158);
      cyl(rail,chrome,x,-.375,z,.134,1.05);
      cyl(rail,blue,x,-.112,z,.214,.511);
    }
    box(rail,navy,x,.023,0,.469,.254,1.642);
  }
  box(rail,navy,0,-.275,0,13.32,.411,.78);
  box(rail,blue,0,-.253,.329,12.79,.196,.13);
  box(rail,navy,0,.27,0,14.16,.245,1.63,.074);
  box(rail,silver,0,.553,0,14.15,.383,1.58,.04);
  box(rail,blue,0,.35,.807,14.16,.17,.05);
  for(const z of [-.41,.41]){
    box(rail,black,0,.752,z,13.94,.065,.23);
    box(rail,chrome,0,.852,z,13.89,.14,.16,.026);
  }
  for(const x of [-6.96,6.96]){
    box(rail,blue,x,.648,0,.32,.995,1.748,.094);
    box(rail,dark,x-Math.sign(x)*.188,1.019,0,.144,.252,1.16);
    for(const h of [.295,.937])bolt(rail,x,h,.884);
  }
  const ruler=panel(rail,0,.577,.799,13.33,.31,3584);
  ruler.update((g,w,h)=>{
    g.fillStyle='#fffef6';g.fillRect(0,0,w,h);
    g.strokeStyle='#172d49';g.lineWidth=3;g.beginPath();
    for(let i=0;i<=180;i++){
      const x=w*i/180;
      g.moveTo(x,0);g.lineTo(x,h*(i%10===0?.42:i%5===0?.32:.18));
      if(i>0&&i<180&&i%10===0)text(g,i===90?'0':String(i-90),x,h*.70,h*.59,'#112945',160);
    }
    g.stroke();
  });
  label(rail,-6.29,.336,.837,.64,.157,'cm',null,'white',.94);
  // The carrier, flag and instrument translate together. The support for
  // the other instrument is clamped directly to the rail.
  const car=group(cart,home,0,0),wheels=[];
  box(rail,navy,fixed,.829,0,1.06,.18,1.23,.07);
  box(rail,white,fixed,.94,0,1.01,.081,1.17);
  const shoe=group(car,0,1.329,0);
  box(shoe,navy,0,-.09,0,1.57,.28,1.13,.09);
  box(shoe,orange,0,.079,0,1.59,.287,1.19,.085);
  box(shoe,silver,0,.241,0,1.48,.083,1.075);
  for(const dx of [-.54,.54])for(const dz of [-.46,.46]){
    const w=group(car,dx,1.133,dz);
    wheels.push(w);
    cyl(w,black,0,0,0,.211,.17,'z');
    cyl(w,chrome,0,0,Math.sign(dz)*.093,.145,.031,'z');
    cyl(w,navy,0,0,Math.sign(dz)*.111,.076,.014,'z');
    cyl(w,chrome,0,0,Math.sign(dz)*.129,.044,.02,'z');
    ring(w,black,0,0,Math.sign(dz)*.09,.174,.012,true);
    box(w,white,0,.068,Math.sign(dz)*.122,.026,.121,.015);
  }
  for(const dx of [-.6,.6])bolt(shoe,dx,.093,.61);
  box(shoe,silver,0,.026,.824,.125,.10,.539);
  box(car,black,0,1.562,1.068,.05*unit,.501,.049,.009);
  for(const dir of [-1,1]){
    box(car,yellow,dir*.16,1.56,1.095,.015,.443,.006,.002);
    bolt(shoe,dir*.42,.093,.61);
  }
  label(car,0,1.646,1.094,.294,.103,'50 mm',null,'white',.91);
  const movingShadow=shadow(car,0,0,2.75,1.56);movingShadow.position.y=.749;
  // Fork straddles the optical flag, outside the cart's wheel path.
  box(gate,blue,0,.827,1.075,.611,.207,.86);
  for(const z of [.813,1.325]){
    box(gate,yellow,0,1.238,z,.427,.747,.239,.057);
    box(gate,navy,0,1.518,z,.444,.229,.256);
    cyl(gate,black,0,1.503,z+(z<1?.139:-.139),.059,.054,'z');
  }
  const beam=cyl(gate,led,0,1.516,1.069,.019,.225,'z');
  const glow=flat(0xff2800,{transparent:true,opacity:.32,depthWrite:false});
  const halo=cyl(gate,glow,0,1.516,1.069,.04,.221,'z');
  const blockedBeam=cyl(gate,led,0,1.516,.99,.019,.091,'z');
  for(const u of [-1,1]){
    bolt(gate,.134*u,1.275,1.453);
    for(const z of [.81,1.33])cyl(gate,chrome,.13*u,1.63,z,.034,.037);
  }
  label(gate,0,1.159,1.447,.377,.106,'GATE',null,'#0b3358',.95);
  for(const z of [.966,1.172])ring(gate,chrome,0,1.503,z,.065,.011,true);
  const sensor=cyl(gate,green,0,1.505,1.46,.075,.039,'z');
  const arrow=group(car,0,.260,.906);
  box(arrow,orange,-.06,0,0,.614,.083,.05);
  mesh(arrow,new T.ConeGeometry(.14,.236,3),orange,.332,0,0).rotation.z=-pi/2;
  const emitter=group(speaker,lx,0,0),receiver=group(mic,rx,0,0);
  post(emitter,0,source?1.606:.983,2.508,orange);
  post(receiver,0,source?.983:1.606,2.76,cyan);
  // Concentric metal grille, horn, suspension and rear heat sink.
  const ax=(p,m,x,r,h)=>cyl(p,m,x,y,0,r,h,'x');
  const hoop=(p,m,x,r,t)=>{const o=ring(p,m,x,y,0,r,t,true);o.rotation.y=pi/2;return o};
  ax(emitter,orange,-.124,.56,.737);
  ax(emitter,navy,-.492,.514,.137);
  ax(emitter,silver,-.592,.368,.096);
  for(let i=0;i<4;i++)hoop(emitter,chrome,-.43+.071*i,.557,.014);
  ax(emitter,white,.268,.595,.149);
  ax(emitter,black,.342,.538,.04);
  hoop(emitter,chrome,.348,.533,.03);
  for(const r of [.162,.27,.375,.471])hoop(emitter,silver,.386,r,.017);
  for(let i=0;i<3;i++)box(emitter,silver,.402,y,0,.031,1.053,.035).rotation.x=i*pi/3;
  ax(emitter,blue,.429,.136,.038);
  label(emitter,.009,y,.561,.409,.233,'S',null,'white',.92);
  ax(receiver,cyan,.114,.217,.961);
  ax(receiver,navy,.556,.239,.124);
  ax(receiver,chrome,-.323,.245,.302);
  ax(receiver,black,-.495,.257,.241);
  for(let i=0;i<7;i++)hoop(receiver,silver,-.61+.032*i,.254,.010);
  ax(receiver,dark,-.624,.238,.036);
  for(let i=0;i<9;i++){
    const z=.043*(i-4);
    box(receiver,silver,-.646,y,z,.013,2*Math.sqrt(.225**2-z*z),.013);
  }
  hoop(receiver,chrome,-.65,.236,.019);
  hoop(receiver,navy,0,.225,.052);
  label(receiver,.263,y,.22,.259,.214,'M',null,'white',.96);
  // Dynamic parts use contact shadows. Re-render the room's shadow map only
  // while installing components or changing the stationary setup.
  for(const parent of [car,source?emitter:receiver])parent.traverse(o=>{o.castShadow=false});
  const flash=flat(0xffac05,{depthTest:false,transparent:true});
  const target=ring(root,flash,0,0,0,.30,.046,true);
  target.renderOrder=11;target.visible=false;
  box(gate,silver,0,.712,.812,.605,.11,.518);
  function unitCase(x,width,color,title){
    const p=group(root,x,0,2.51);
    shadow(p,0,0,width*1.37,3.18);
    for(const dx of [-1,1])for(const z of [-.627,.627])foot(p,(width/2-.358)*dx,z);
    box(p,color,0,.973,0,width,1.655,1.84,.158);
    box(p,silver,0,.985,.854,width-.085,1.573,.224,.109);
    box(p,white,0,.983,.971,width-.203,1.477,.064);
    for(const dx of [-1,1])for(const h of [.363,1.596])bolt(p,dx*(width/2-.229),h,1.014);
    for(let i=0;i<14;i++)box(p,navy,-.991+i*.147,1.804,-.18,.059,.014,.817);
    label(p,0,1.601,1.012,width-.917,.184,title,null,'#164477',.93);
    return p;
  }
  const gen=unitCase(-4.62,4.298,blue,word('MÁY PHÁT ÂM','SIGNAL GENERATOR'));
  const count=unitCase(4.62,4.298,cyan,word('BỘ ĐẾM TẦN SỐ','FREQUENCY COUNTER'));
  const frequency=screen(gen,-.48,1.131,1.04,2.32,.556,'#074484','#c1f1ff');
  const received=screen(count,0,1.131,1.04,3.367,.556,'#00674f','#b8ffdf');
  label(gen,.934,1.09,1.022,.394,.27,'Hz',null,'#164477');
  label(gen,-1.011,.552,1.025,1.56,.249,'QUANH LAB',null,'#005aac',.91);
  for(const [i,color] of [blue,blue,orange].entries()){
    box(gen,color,.017+i*.334,.554,1.059,.249,.183,.141);
    label(gen,.017+i*.334,.554,1.133,.227,.166,['∿','∧','□'][i],null,'white',.88);
  }
  function knob(parent,x,h,z,r,color){
    const tickR=r*1.42;
    const ticks=panel(parent,x,h,z-.022,tickR*2,tickR*2,384,384,true);
    ticks.update(g=>{
      g.translate(192,192);g.rotate(-2.33);
      for(let i=0;i<=24;i++){
        g.beginPath();g.moveTo(0,-146);g.lineTo(0,i%4?-163:-178);
        g.lineWidth=i%4?4:7;
        g.strokeStyle=i===24?'#f2560a':'#163f61';g.stroke();
        g.rotate(4.66/24);
      }
    });
    const p=group(parent,x,h,z);
    cyl(p,dark,0,0,0,r,.173,'z');
    cyl(p,chrome,0,0,.115,r*.939,.119,'z');
    ring(p,color,0,0,.162,r*.851,r*.077,true);
    cyl(p,color,0,0,.179,r*.751,.099,'z');
    const ridges=new T.InstancedMesh(new T.BoxGeometry(.018,.015,.118),silver,36);
    const pose=new T.Object3D();
    for(let j=0;j<36;j++){
      const u=j*pi/18;
      pose.position.set(.943*r*Math.cos(u),.943*r*Math.sin(u),.11);
      pose.rotation.z=u;pose.updateMatrix();ridges.setMatrixAt(j,pose.matrix);
    }
    p.add(ridges);
    box(p,white,0,r*.478,.233,.039,r*.507,.016);
    return p;
  }
  const dial=knob(gen,1.47,1.219,1.058,.294,blue);
  const motor=group(root,0,0,2.817);
  shadow(motor,0,0,5.73,2.73);
  box(motor,navy,0,.576,0,3.999,1.008,1.481,.125);
  box(motor,blue,0,.992,0,4.01,.36,1.49,.12);
  box(motor,silver,0,.585,.727,3.945,1.009,.165,.08);
  box(motor,white,0,.59,.819,3.836,.911,.043);
  for(const x of [-1.59,1.59])for(const z of [-.47,.47])foot(motor,x,z);
  const speed=screen(motor,-1.158,.643,.879,1.152,.433,'#073466','#deefff');
  const time=screen(count,.865,.546,1.041,1.581,.343,'#462909','#ffecb7');
  label(motor,-1.16,.268,.861,.88,.162,'cm/s',null,'#14426a',.95);
  label(count,-.125,.53,1.018,.302,.215,'ms',null,'#14426a',.96);
  label(count,-1.19,.565,1.023,.253,.163,'IN',null,'#00796a',.98);
  label(count,-.842,.565,1.024,.412,.155,'GATE',null,'#885113',.92);
  const run=cyl(motor,cyan,0,.633,.94,.303,.176,'z');
  ring(motor,dark,0,.633,.975,.322,.034,true);
  const icon=panel(motor,0,.633,1.037,.399,.399,192,192,true);
  const drive=knob(motor,1.169,.644,.891,.341,orange);
  let active;
  function button(go){
    if(active===go)return;
    active=go;
    run.material=go?orange:cyan;
    icon.update(g=>{
      g.fillStyle='white';
      if(go){g.fillRect(31,24,45,145);g.fillRect(114,24,45,145)}
      else{g.beginPath();g.moveTo(46,17);g.lineTo(176,96);g.lineTo(46,175);g.fill()}
    });
  }
  function jack(p,x,h,z,m){
    cyl(p,silver,x,h,z,.148,.05,'z');
    cyl(p,m,x,h,z+.068,.131,.135,'z');
    cyl(p,black,x,h,z+.141,.082,.019,'z');
  }
  jack(root,-3.15,.55,3.523,red);
  jack(root,3.07,.55,3.523,cyan);
  jack(root,4.11,.55,3.523,yellow);
  jack(emitter,-.541,2.666,.399,red);
  jack(receiver,.505,2.743,.178,cyan);
  jack(gate,0,.937,1.441,yellow);
  // Animated leads reuse one geometry and a set of control points each.
  // The service loop runs behind the rail, clear of the wheels and gate.
  const leads=['red','teal','signal'].map((key,index)=>{
    const side=index?1:-1,material=[red,cyan,yellow][index],p=hardware[key];
    const [x,h,z]=anchors[key];
    const coil=group(p,x,h,z);
    for(let i=0;i<2;i++)ring(coil,material,0,i*.076,0,.419+i*.081,.042);
    for(let i=0;i<2;i++){
      const o=group(coil,(i?1:-1)*.45,.02,.396);
      plug(o,material,0,0,0);
      cyl(o,gold,0,0,.319,.041,.119,'z');
    }
    const joined=group(p),cable=cableShape(T,66,9,.041);
    const tube=mesh(joined,cable.geometry,material,0,0,0,false);
    tube.frustumCulled=false;
    plug(joined,material,x,h,z);
    const end=group(joined);plug(end,material,0,0,0);
    for(const o of [group(joined,x,h,z),end]){
      ring(o,black,0,0,.057,.093,.009,true);
      ring(o,chrome,0,0,.076,.093,.009,true);
      for(let i=0;i<4;i++)ring(o,material,0,0,.205+i*.019,.064,.006,true);
    }
    let last;
    const pts=Array.from({length:index===2?7:12},()=>new T.Vector3());
    return (s,m)=>{
      const ready=s.step>5+index;
      joined.visible=ready;coil.visible=!ready;
      if(!ready)return;
      const pos=index===2?0:unit*(index?m.micX:m.speakerX);
      if(pos===last)return;last=pos;
      const xx=index===2?0:pos+(index?.505:-.541);
      const yy=lift+[2.666,2.743,.937][index],zz=[.542,.321,1.584][index];
      end.position.set(xx,yy,zz);
      pts[0].set(x,h,z+.24);
      pts[1].set(x,.338,z+.514);
      if(index===2){
        pts[2].set(2.44,.064,4.16);
        pts[3].set(2.234,.063,2.84);
        pts[4].set(1.873,.093,1.962);
        pts[5].set(.36,.502,1.82);
        pts[6].set(0,yy,zz+.238);
      }else{
        pts[2].set(side*6.31,.069,4.441);
        pts[3].set(side*7.436,.062,3.505);
        pts[4].set(side*7.76,.079,.254);
        pts[5].set(side*7.106,.08,-1.347);
        pts[6].set(xx+side*.88,.29,-1.535);
        pts[7].set(xx+side*.62,1.88+lift,-1.19);
        pts[8].set(xx+side*.42,2.169+lift,.064);
        pts[9].set(xx+side*.329,2.291+lift,zz+.261);
        pts[10].set(xx+side*.105,yy-.082,zz+.404);
        pts[11].set(xx,yy,zz+.24);
      }
      cable.update(pts);
    };
  });
  function change(s,t,paused){
    const m=motion(s,t),moving=s.phase==='running',seen=s.phase==='captured'||moving&&t>=.2;
    car.position.x=m.x*unit;
    arrow.visible=s.step>=2;
    arrow.rotation.y=m.vx>0?0:pi;
    emitter.position.x=m.speakerX*unit;
    receiver.position.x=m.micX*unit;
    for(const wheel of wheels)wheel.rotation.z=-m.x*unit/.211;
    beam.visible=halo.visible=!m.blocked;
    blockedBeam.visible=m.blocked;
    sensor.material=m.blocked?led:green;
    leads.forEach(fn=>fn(s,m));
    board(s,seen,m);fronts(s,t,m);button(moving&&!paused);
    dial.rotation.z=2.33-(s.frequency-500)/9500*4.66;
    drive.rotation.z=2.33-(s.speed-6)/54*4.66;
    frequency(String(s.frequency));speed(String(s.speed));
    received(seen?fmt(m.received,2)+' Hz':'— Hz');
    time(t>=m.exit?fmt(m.gateMs,2):m.blocked?fmt(1000*(t-m.enter),2):'—');
  }
  return {hardware,anchors,loose,change,target};
}
