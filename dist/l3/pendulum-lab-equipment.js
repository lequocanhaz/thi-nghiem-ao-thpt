import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI,rad=pi/180,V=T.Vector3;
const P=11.8,X=-4;
const sides=[-1,1];

// Group families of screws, ribs and collars on each rigid assembly.
function batch(root,skip=[]){
  const groups=new Map();
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4();
  function walk(parent){
    for(const o of parent.children){
      if(skip.includes(o))continue;
      if(o.isGroup){walk(o);continue}
      if(!o.isMesh||o.material.transparent||o.isInstancedMesh)continue;
      const key=[o.material.id,o.geometry.id,o.castShadow,o.receiveShadow].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(o);
    }
  }
  walk(root);
  for(const parts of groups.values()){
    if(parts.length<3)continue;
    const first=parts[0],many=new T.InstancedMesh(first.geometry,first.material,parts.length);
    many.castShadow=first.castShadow;many.receiveShadow=first.receiveShadow;
    parts.forEach((o,i)=>{
      many.setMatrixAt(i,m.multiplyMatrices(inv,o.matrixWorld));
      o.removeFromParent();
    });
    root.add(many);
  }
}


// Zero is straight down. Positive angles are to the observer's right.
function graduation(en){
  const c=document.createElement('canvas');c.width=c.height=1536;
  const g=c.getContext('2d');
  g.fillStyle='#f8fcff';g.fillRect(0,0,1536,1536);
  g.translate(768,768);
  function arc(r,col,w,a=0,b=pi*2){
    g.strokeStyle=col;g.lineWidth=w;
    g.beginPath();g.arc(0,0,r,a,b);g.stroke();
  }
  arc(738,'#064eae',28);arc(442,'#90accc',6);
  arc(394,'#f56916',26,pi/2,pi);arc(394,'#0073d7',26,0,pi/2);
  for(let a=-179;a<=180;a++){
    const major=a%30===0,mid=a%5===0;
    g.save();g.rotate(-a*rad);
    g.fillStyle=major?'#063a77':'#204262';
    const w=major?15:mid?8:3;
    g.fillRect(-w/2,721,w,major?-113:mid?-78:-39);
    g.restore();
    if(!major)continue;
    g.font='bold 81px Arial';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=a<0?'#bf4b08':'#0054b8';
    g.fillText((a<0?'−':'')+Math.abs(a)+'°',532*Math.sin(a*rad),532*Math.cos(a*rad),223);
  }
  g.fillStyle='#164a7a';g.font='bold 73px Arial';g.fillText('QUANH LAB',0,-253,459);
  g.fillStyle='#0f5fb4';g.font='bold 68px Arial';g.fillText(en?'ANGLE':'GÓC',0,259);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function equipment(renderer,scene,en=false){
  const {paint,flat,group,mesh,box,cyl,ring,panel,label,bolt,shadow,navy,white,dark,chrome,gold}=labKit(renderer,en);
  const cobalt=paint(0x0759ca,.33,.23),silver=paint(0xc4d9eb,.64,.28);
  const satin=paint(0xeaf3fe,.7,.24),azure=paint(0x0e93ed,.28,.27),onyx=paint(0x142536,.08,.53);
  const copper=paint(0xff811c,.68,.21),aqua=paint(0x01d7c4,.55,.20),red=flat(0xff2518);
  const led=flat(0x22ffd0),orange=paint(0xf8650b,.24,.22),black=paint(0x192332,.03,.59);
  const list=[],balls=[],gatePoint=new V();
  function add(name,home,grip){
    const o=group(scene,...home);o.name=name;
    list.push({o,home,grip});return o;
  }
  function screw(p,x,y,z){
    cyl(p,chrome,x,y,z,.087,.034);
    cyl(p,navy,x,y+.019,z,.044,.007);
    box(p,silver,x,y+.024,z,.097,.009,.017).rotation.y=.63;
  }
  function levelFoot(p,x,z){
    cyl(p,black,x,.07,z,.41,.14);
    cyl(p,chrome,x,.151,z,.395,.065);
    cyl(p,navy,x,.208,z,.308,.061);
    cyl(p,satin,x,.274,z,.151,.135);
    shadow(p,x,z,1.82,1.57);
    cyl(p,cobalt,x,.785,z,.302,.146);
    for(let i=0;i<18;i++){
      const a=i*pi/9;cyl(p,satin,x+.30*Math.cos(a),.789,z+.30*Math.sin(a),.019,.109);
    }
    cyl(p,silver,x,.873,z,.238,.056);screw(p,x,.909,z);
  }
  function knurl(p,x,y,z,mat,r){
    const a=group(p,x,y,z);
    cyl(a,navy,0,0,0,r,.223,'z');
    cyl(a,mat,0,0,.113,r*.92,.106,'z');
    for(let j=0;j<18;j++){
      const k=j*pi/9;cyl(a,silver,r*Math.cos(k),r*Math.sin(k),.032,.014,.153,'z');
    }
    bolt(a,0,0,.17);return a;
  }
  const base=add('Levelled base',[X,0,-3.95],[-3.474,.784,1.134]);
  shadow(base,0,0,15.18,7.25);
  for(const s of sides)for(const d of sides)levelFoot(base,5.844*s,2.424*d);
  box(base,navy,0,.37,0,12.84,.174,5.788,.084);
  box(base,cobalt,0,.548,0,12.96,.294,5.857,.12);
  box(base,azure,0,.56,0,12.965,.06,5.864,.016);
  box(base,silver,0,.7,0,12.736,.069,5.68,.03);
  box(base,white,0,.736,0,12.32,.028,5.48,.012);
  for(const x of [-5.701,5.701])for(const z of [-1.819,1.819])screw(base,x,.78,z);
  label(base,0,.503,2.94,3.808,.297,'QUANH LAB','#064eab','#ffffff',.82);
  for(const x of [-6.022,-4,4,6.022])bolt(base,x,.491,2.932);
  for(const z of [-1.388,1.388]){
    box(base,navy,0,.781,z,11.13,.062,.456);
    box(base,chrome,0,.84,z,11.19,.069,.232);
    for(const s of sides)box(base,dark,5.43*s,.919,z,.151,.187,.442);
  }
  const ruler=panel(base,0,.763,2.034,10.76,.744,3072,211);
  ruler.face.rotation.x=-pi/2;
  ruler.update((g,w,h)=>{
    g.fillStyle='#f1fbff';g.fillRect(0,0,w,h);
    for(let i=-52;i<=52;i++){
      const major=i%10===0,x=w*(.5+i/107.6);
      g.fillStyle=major?'#102e5f':'#506681';
      g.fillRect(x-2,0,major?9:4,major?86:i%5?27:50);
      if(major){
        g.fillStyle='#0e4483';g.font='bold 86px Arial';g.textAlign='center';
        g.fillText(String(i).replace('-','−'),x,180);
      }
    }
  });
  const vial=group(base,4.278,.855,-2.226);
  box(vial,navy,0,0,0,1.701,.193,.402);
  cyl(vial,flat(0xbce740),0,.114,0,.118,1.188,'x');
  for(const x of [-.173,.173])cyl(vial,navy,x,.114,0,.122,.029,'x');
  mesh(vial,new T.SphereGeometry(.112,24,16),white,0,.153,0).scale.x=1.27;
  cyl(base,cobalt,0,.831,-2.249,.563,.159);
  cyl(base,silver,0,.942,-2.249,.489,.063);
  cyl(base,navy,0,.975,-2.249,.332,.023);
  ring(base,gold,0,.991,-2.249,.345,.029);
  batch(base);

  // Cantilevered crosshead. The round plate sits behind the moving arm.
  const support=add('Bearing stand',[-12.519,0,-1.724],[0,7.125,.113]);
  const pivotY=P-.978;
  for(const [m,y,r,h] of [
    [navy,.085,.525,.17],[cobalt,.328,.483,.321],[silver,.54,.446,.097],
    [azure,.79,.353,.395],[chrome,5.806,.245,10.32],
    [cobalt,1.063,.307,.153],[gold,1.235,.275,.073],
    [cobalt,pivotY-1.055,.298,.223],[gold,pivotY-.88,.285,.055],
    [satin,pivotY+.426,.246,.376],[navy,pivotY+.668,.324,.163]
  ])cyl(support,m,0,y,0,r,h);
  knurl(support,0,.364,.493,orange,.208);
  box(support,cobalt,0,pivotY,0,.858,1.018,.812,.137);
  knurl(support,0,pivotY,-.467,chrome,.228).rotation.y=pi;
  cyl(support,chrome,0,pivotY,.845,.222,1.193,'z');
  cyl(support,navy,0,pivotY,1.174,.496,.267,'z');
  cyl(support,cobalt,0,pivotY,1.392,2.208,.212,'z');
  cyl(support,silver,0,pivotY,1.498,2.164,.067,'z');
  const dial=mesh(support,new T.CircleGeometry(2.124,144),flat(0xffffff,{map:graduation(en)}),0,pivotY,1.541,false);
  ring(support,chrome,0,pivotY,1.544,2.128,.045,true);
  cyl(support,navy,0,pivotY,1.617,.349,.141,'z');
  cyl(support,gold,0,pivotY,1.745,.237,.11,'z');
  cyl(support,chrome,0,pivotY,2.022,.105,.614,'z');
  const plate=group(support,0,pivotY,1.61);
  box(plate,red,0,-1.159,0,.052,1.714,.036);
  const arrow=mesh(plate,new T.ConeGeometry(.096,.27,18),red,0,-1.883,0,false);
  arrow.rotation.z=pi;
  batch(support,[plate,dial]);

  const sphere=new T.SphereGeometry(.527,60,42);
  function bob(name,x,z,mat){
    const o=add(name,[x,.533,z],[0,.214,.432]);
    const b=mesh(o,sphere,mat);
    balls.push(b);
    ring(o,satin,0,0,0,.528,.018);
    for(const y of [-.064,.064])ring(o,mat,0,y,0,.524,.014);
    cyl(o,navy,0,0,.472,.247,.105,'z');
    cyl(o,chrome,0,0,.533,.22,.028,'z');
    cyl(o,navy,0,0,.552,.195,.024,'z');
    const mass=panel(o,0,0,.567,.314,.247,300,236,true);
    let old;
    function show(m){
      if(old===m)return;
      old=m;
      mass.update((g,w,h)=>{
        g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';g.font='bold 141px Arial';
        g.fillText(m,w/2,96,280);g.font='bold 79px Arial';g.fillStyle='#9efaff';g.fillText('g',w/2,181);
      });
    }
    return {o,show};
  }
  const single=bob('Brass bob and cord',-7.554,4.14,copper);
  cyl(single.o,chrome,0,.505,0,.154,.115);
  cyl(single.o,gold,0,.578,0,.115,.064);
  ring(single.o,navy,0,.657,0,.073,.024,true);
  const cord=cyl(single.o,dark,0,0,0,.027,1);
  const tip=group(single.o);
  cyl(tip,silver,0,-.175,0,.059,.225);
  ring(tip,copper,0,0,0,.139,.039,true);
  const spool=group(single.o,0,.806,0);
  for(let i=0;i<5;i++)ring(spool,dark,0,i*.043,0,.245,.019);
  let length=8,hang=0;
  function setHang(u){
    hang=u;
    const q=T.MathUtils.smoothstep(u,.48,1);
    const span=(length-.83)*q;
    cord.visible=tip.visible=q>.001;spool.visible=q<.91;
    spool.scale.y=1-q;
    cord.position.y=.698+span/2;cord.scale.y=span;tip.position.y=.83+span;
  }

  // Sliding photogate. The moving bob crosses only the light beam.
  const gate=add('Sliding photogate',[1.089,0,3.519],[0,.374,1.626]);
  const beam=group(gate);
  const columns=[],sensor=flat(0x376581);
  for(const side of sides){
    const z=side*1.388;
    box(gate,cobalt,0,.135,z,1.315,.269,.666,.064);
    box(gate,silver,0,.289,z,1.156,.043,.583,.019);
    for(const x of [-.429,.429])screw(gate,x,.308,z);
    cyl(gate,navy,0,.437,z,.22,.25);
    const post=cyl(gate,chrome,0,1,z,.117,1);
    columns.push(post);
    box(beam,cobalt,0,-.236,z,.512,.682,.678,.096);
    box(beam,navy,0,.091,z,.52,.094,.69,.043);
    cyl(beam,silver,0,0,z-side*.372,.153,.162,'z');
    cyl(beam,onyx,0,0,z-side*.501,.118,.124,'z');
    cyl(beam,red,0,0,z-side*.57,.086,.038,'z');
    cyl(beam,sensor,0,.147,z,.097,.039);
    cyl(beam,sensor,0,.09,z+side*.35,.081,.028,'z');
    for(const x of [-.147,.147])bolt(beam,x,-.444,z+.348);
  }
  box(gate,navy,0,.077,0,.611,.134,2.777);
  knurl(gate,0,.164,1.749,orange,.147);
  label(beam,0,-.169,1.739,.451,.244,'IR','#0753c8','#f6fcff',.93);
  cyl(beam,red,0,0,0,.018,1.662,'z').castShadow=false;
  const glow=flat(0xff2600,{transparent:true,opacity:.148,depthWrite:false});
  cyl(beam,glow,0,0,0,.067,1.643,'z');

  // Separate depth planes keep the two rods apart during a full turn.
  function arm(name,x,z,material,dz){
    const {o,show}=bob(name,x,z,material);
    const frame=group(o,0,0,dz);
    const tube=group(frame);
    box(tube,satin,0,.50,0,.204,1,.122,.032);
    box(tube,navy,0,.50,.065,.061,1,.015);
    box(tube,chrome,.118,.50,0,.035,1,.126);
    const head=group(frame);
    cyl(head,cobalt,0,0,0,.263,.23,'z');
    cyl(head,silver,0,0,.124,.216,.068,'z');
    cyl(head,gold,0,0,.161,.161,.063,'z');
    cyl(head,dark,0,0,.204,.092,.05,'z');
    box(head,cobalt,0,-.327,0,.292,.31,.189);
    box(head,chrome,0,-.507,0,.297,.067,.206);
    for(const s of sides)bolt(head,s*.085,-.322,.097);
    const collar=group(frame);
    box(collar,cobalt,0,0,0,.31,.413,.207);
    for(const s of sides)box(collar,chrome,0,.17*s,0,.316,.052,.221);
    bolt(collar,0,0,.114);
    function update(cm,m){
      const l=cm/10;
      if(tube.scale.y!==l){
        tube.scale.y=l;head.position.y=l;collar.position.y=l*.54;
      }
      show(m);
    }
    return {o,update};
  }
  const upper=arm('Brass pendulum arm',-7.554,4.14,copper,-.331);
  const lower=arm('Turquoise pendulum arm',-4.826,4.14,aqua,-.311);
  cyl(upper.o,chrome,0,0,.856,.086,.81,'z');
  cyl(upper.o,gold,0,0,.759,.127,.244,'z');
  const encoder=add('Rotary encoder',[3.946,.542,4.761],[0,.124,.296]);
  cyl(encoder,cobalt,0,0,0,.526,.327,'z');
  cyl(encoder,satin,0,0,.152,.466,.132,'z');
  cyl(encoder,navy,0,0,.224,.382,.052,'z');
  ring(encoder,gold,0,0,.252,.31,.028,true);
  for(let i=0;i<36;i++){
    const a=i*pi/18,r=.434;
    cyl(encoder,i%3?navy:chrome,r*Math.cos(a),r*Math.sin(a),.223,.019,i%3?.053:.091,'z');
  }
  label(encoder,0,.037,.269,.527,.268,'θ','#102f57','#ffffff',.91);
  cyl(encoder,led,0,-.182,.265,.048,.028,'z');
  batch(encoder);

  const baseY=.878;
  function update(s,f,triggered=false){
    sensor.color.setHex(triggered?0x07ff99:0x376581);
    base.position.set(X,0,0);
    support.position.set(X,.978,-2.249);
    encoder.position.set(X,P,.342);
    length=.1*s.L1;
    setHang(hang);
    plate.rotation.z=f.a1;
    single.show(s.m1);
    upper.update(s.L1,s.m1);
    lower.update(s.L2??30,s.m2??s.m1);
    single.o.position.set(X+10*f.x1,P+10*f.y1,0);
    upper.o.position.copy(single.o.position);
    lower.o.position.set(X+10*(f.x2??0),P+10*(f.y2??0),1.44);
    single.o.rotation.z=upper.o.rotation.z=f.a1;lower.o.rotation.z=f.a2??0;
    const a=rad*(s.gate??0);
    gatePoint.set(X+length*Math.sin(a),P-length*Math.cos(a),0);
    gate.position.set(gatePoint.x,baseY,0);
    const h=gatePoint.y-baseY;
    beam.position.y=h;
    for(const post of columns){
      post.position.y=(.32+h-.235)/2;post.scale.y=h-.555;
    }
  }
  return {list,balls,gatePoint,setHang,update,pointer:plate};
}
