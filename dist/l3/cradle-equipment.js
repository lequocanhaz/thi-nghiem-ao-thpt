import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI,rad=pi/180,V=T.Vector3;
const L=7.2,R=.7,P=9.4,Z=2.38,socketY=1.078;
const sides=[-1,1];

// Batch repeated details within a single rigid assembly. The five pendulums
// remain separate ray targets and never require re-tessellating a string.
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

// A clear-finished oak plank. The fine lines follow longer growth rings.
function oak(){
  const c=document.createElement('canvas');c.width=2048;c.height=704;
  const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,c.width,c.height);
  for(const [t,colour] of [[0,'#efbc78'],[.39,'#ffe0a4'],[.64,'#f6c47f'],[1,'#e7ae66']])wash.addColorStop(t,colour);
  g.fillStyle=wash;g.fillRect(0,0,c.width,c.height);
  let seed=481;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<1280;i++){
    const y=random()*782-36,phase=y*.011,x0=random()*2600-700;
    g.strokeStyle=random()>.52?'#914409':'#fff5cf';
    g.globalAlpha=.036+random()*.18;g.lineWidth=.5+random()*2;
    g.beginPath();
    const length=240+random()*1170;
    for(let u=0;u<length;u+=18){
      const x=x0+u;
      g.lineTo(x,y+9*Math.sin(phase+.003*x)+3*Math.sin(.014*x+phase)+random());
    }
    g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function equipment(renderer,scene,en=false){
  const k=labKit(renderer,en);
  const {paint,flat,mesh,box,cyl,ring,panel,label,bolt,shadow,group,navy,dark,gold}=k;
  const cobalt=paint(0x055bd1,.38,.24),ocean=paint(0x0e91e4,.37,.25);
  const satin=paint(0xd4e2ee,.67,.27),chrome=paint(0xf5faff,.87,.17);
  const steel=paint(0xf8fbff,.90,.112,{envMapIntensity:1.28});
  const copper=paint(0xe29845,.68,.27),rubber=paint(0x1c2a3c,.04,.65);
  const fibre=paint(0x143a57,.17,.43);
  const amber=flat(0xff5818),led=flat(0x11ffd1);
  const list=[],balls=[],pivots=[],suspensions=[],needles=[],pads=[];
  function add(o,home,slot,grip,lift,homeRot){
    o.position.fromArray(home);
    if(homeRot)o.rotation.set(...homeRot);
    list.push({o,home,slot,grip,lift,homeRot});
  }
  function seat(p,x,y,z,w,d){
    const a=shadow(p,x,z,w,d);a.position.y=y;return a;
  }
  function hex(p,x,y,z,r){
    cyl(p,satin,x,y,z,r,.047);
    cyl(p,dark,x,y+.024,z,r*.46,.008);
    box(p,chrome,x,y+.031,z,r*1.31,.007,r*.19).rotation.y=.43;
  }
  // Rubber isolators, anodised aluminium carrier, laminated edge and oak top.
  const base=group(scene);
  base.name='Oak base';
  add(base,[0,0,-5.24],[0,0,0],[-4.65,1.14,.75],1.64);
  seat(base,0,.009,0,27.430,8.61);
  for(const x of [-10.1,10.1])for(const z of [-Z,Z]){
    for(const [mat,y,r,h] of [[rubber,.063,.415,.126],[chrome,.146,.381,.063],[navy,.218,.36,.115]])
      cyl(base,mat,x,y,z,r,h);
    seat(base,x,.01,z,1.39,1.37);
    cyl(base,satin,x,.982,z,.405,.068);
    cyl(base,cobalt,x,1.047,z,.362,.062);
    cyl(base,navy,x,1.077,z,.242,.008);
    ring(base,gold,x,1.073,z,.305,.016);
    for(const side of sides)hex(base,x+side*.57,.99,z,.087);
  }
  box(base,navy,0,.336,0,22.430,.233,5.67,.11);
  box(base,cobalt,0,.492,0,22.660,.299,5.68,.089);
  box(base,ocean,0,.408,0,22.664,.041,5.692,.016);
  box(base,satin,0,.629,0,22.550,.067,5.637,.026);
  box(base,paint(0xbe793f,.07,.32),0,.803,0,22.450,.32,5.605,.062);
  for(let i=0;i<3;i++)box(base,paint(0xe2aa6c,.03,.49),0,.684+i*.096,0,22.456,.046,5.613,.014);
  mesh(base,new T.PlaneGeometry(22.32,5.48).rotateX(-pi/2),paint(0xfff5dc,.04,.39,{map:oak()}),0,.965,0,false);
  for(const s of sides){
    box(base,copper,0,.97,2.024*s,22.010,.014,.038);
    box(base,copper,s*10.99,.97,0,.04,.014,4.061);
  }
  // The centre marks remain under the resting balls after impact.
  for(let i=0;i<5;i++){
    const x=(i-2)*1.4;
    ring(base,copper,x,.976,0,.462,.016);
    for(const z of [-1.43,1.43])box(base,navy,x,.975,z,.045,.017,.39);
    pads.push(seat(base,x,.984,0,1.96,1.66));
  }
  for(const s of sides){
    const end=group(base,0,.5,2.857*s);
    if(s<0)end.rotation.y=pi;
    label(end,0,0,0,2.89,.225,'QUANH LAB','#0754b1','white',.83);
    for(const x of [-10.66,-9.71,9.71,10.66])bolt(end,x,0,0);
  }
  batch(base);

  // Rear quarter scales are actual annular sectors. Each red index follows
  // its outer ball, so the angle also reads correctly from an oblique view.
  function scale(frame,side,bar){
    const axis=group(frame,side*2.8,P-socketY,.05);
    const r0=2.993,r1=3.969;
    const begin=side<0?-153*rad:-93*rad;
    const trim=new T.RingGeometry(r0,r1,96,1,begin,66*rad);
    trim.computeBoundingBox();
    const {min,max}=trim.boundingBox,spanX=max.x-min.x,spanY=max.y-min.y;
    const pos=trim.attributes.position,uv=trim.attributes.uv;
    for(let j=0;j<pos.count;j++)uv.setXY(j,(pos.getX(j)-min.x)/spanX,(pos.getY(j)-min.y)/spanY);
    const c=document.createElement('canvas'),res=350;
    c.width=Math.ceil(res*spanX);c.height=Math.ceil(res*spanY);
    const g=c.getContext('2d');
    g.fillStyle='#f5fcff';g.fillRect(0,0,c.width,c.height);
    g.scale(c.width/spanX,c.height/spanY);g.translate(-min.x,max.y);
    function point(angle,r){return [side*r*Math.sin(rad*angle),r*Math.cos(rad*angle)]}
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.round(.278*res)+'px Arial';
    for(let a=0;a<=60;a++){
      const major=a%15===0,mid=a%5===0;
      g.strokeStyle=major?'#085fb1':'#123c65';g.lineWidth=major?.041:mid?.026:.016;
      g.beginPath();g.moveTo(...point(a,r0+.024));
      g.lineTo(...point(a,r0+(major?.416:mid?.286:.146)));g.stroke();
      if(major){
        const [x,y]=point(a,r0+.683);
        g.save();g.resetTransform();g.fillStyle='#133559';
        g.fillText(a+'°',(x-min.x)*res,(y+max.y)*res,.472*res);g.restore();
      }
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    mesh(axis,trim,flat(0xffffff,{map,side:T.DoubleSide}),0,0,0,false);
    for(const r of [r0,r1]){
      const rim=mesh(axis,new T.TorusGeometry(r,.033,10,92,66*rad),cobalt,0,0,0);
      rim.rotation.z=begin;
    }
    for(const a of [0,60]){
      const [x,y]=point(a,r0+.361),h=y+bar-(P-socketY);
      box(axis,satin,x,-y+h/2,-.158,.125,h,.098);
      cyl(axis,chrome,x,-y,-.053,.087,.135,'z');
      box(axis,cobalt,x,bar-(P-socketY),-.073,.236,.357,.273);
    }
    const needle=group(axis);
    const tip=mesh(needle,new T.ConeGeometry(.125,.31,18),amber,0,-r0+.069,.119);
    tip.rotation.z=pi;
    cyl(needle,navy,0,-r0+.223,.119,.108,.091,'z');
    cyl(needle,amber,0,-r0+.223,.169,.078,.026,'z');
    needle.visible=false;needles.push(needle);
  }

  // Both folded arches stand on the same ferrules that locate in the four
  // sockets. Their central eyelets at y=9.4 are the real upper cord ends.
  for(const side of sides){
    const frame=group(scene),bar=P-socketY+.292,elbow=.708;
    frame.name=side<0?'Rear arch':'Front arch';
    add(frame,[side*11.36,0,-3.38],[0,socketY,side*Z],[0,bar,.04],2.42,[0,side*1.47,0]);
    cyl(frame,chrome,0,bar,0,.156,20.2-2*elbow,'x');
    for(const s of sides){
      const x=s*10.1;
      cyl(frame,chrome,x,(bar-elbow)/2,0,.156,bar-elbow);
      const bend=mesh(frame,new T.TorusGeometry(elbow,.156,24,28,pi/2),chrome,x-s*elbow,bar-elbow,0);
      if(s<0)bend.rotation.y=pi;
      for(const [mat,y,r,h] of [
        [navy,.063,.348,.126],[cobalt,.192,.353,.167],[satin,.304,.316,.07],
        [ocean,.541,.267,.426],[navy,.751,.26,.066],[gold,.821,.213,.098],
        [satin,.913,.191,.092],[cobalt,bar-1.12,.195,.294],[copper,bar-.926,.196,.066]
      ])cyl(frame,mat,x,y,0,r,h);
      for(let j=0;j<16;j++){
        const a=j*pi/8;
        cyl(frame,chrome,x+.265*Math.cos(a),.536,.265*Math.sin(a),.014,.256);
      }
      cyl(frame,navy,x,.529,.302,.136,.159,'z');
      cyl(frame,copper,x,.529,.402,.119,.097,'z');
      bolt(frame,x,.529,.451);
      cyl(frame,cobalt,x-s*.966,bar,0,.198,.376,'x');
      for(const d of sides)cyl(frame,chrome,x-s*.966+d*.19,bar,0,.205,.044,'x');
    }
    for(let i=0;i<5;i++){
      const x=(i-2)*1.4;
      cyl(frame,cobalt,x,bar,0,.232,.596,'x');
      for(const s of sides)cyl(frame,copper,x+.297*s,bar,0,.238,.047,'x');
      box(frame,satin,x,bar-.209,0,.206,.204,.169,.031);
      cyl(frame,gold,x,bar-.268,0,.088,.24,'z');
      ring(frame,navy,x,bar-.274,.116,.065,.016,true);
      const plate=group(frame,x,bar,side*.188);
      if(side<0)plate.rotation.y=pi;
      cyl(plate,chrome,0,.036,0,.345,.096,'z');
      cyl(plate,cobalt,0,.036,.052,.309,.066,'z');
      label(plate,0,.045,.091,.403,.464,String(i+1),'#065bcb','#ffffff',.96);
    }
    if(side<0)for(const s of sides)scale(frame,s,bar);
    batch(frame,needles);
  }

  // The screen is mounted low on a sloping console, clear of the path of
  // the five balls. Its feet and the tray stay put during disassembly.
  const consoleBase=group(scene,0,0,4.104);
  seat(consoleBase,0,.01,0,18.41,3.62);
  for(const s of sides){
    for(const z of [-.97,.97])cyl(consoleBase,rubber,s*6.52,.061,z,.228,.122);
    box(consoleBase,satin,s*6.487,.568,-.841,.242,1.12,.649);
    box(consoleBase,navy,s*6.487,.48,-.932,.428,.853,.414);
  }
  box(consoleBase,navy,0,.189,0,14.211,.213,2.617,.102);
  box(consoleBase,ocean,0,.287,0,14.15,.093,2.55,.042);
  const bezel=group(consoleBase,0,.96,0);bezel.rotation.x=-pi/3;
  box(bezel,satin,0,0,0,14.422,2.779,.419,.17);
  box(bezel,cobalt,0,0,.148,14.398,2.766,.232,.104);
  box(bezel,dark,0,0,.248,13.462,2.542,.129,.062);
  const screen=panel(bezel,0,0,.317,13.2,2.35,2560,456);
  for(const s of sides){
    for(const y of [-1.078,1.078])bolt(bezel,s*6.956,y,.273);
    for(let i=-2;i<=2;i++)box(bezel,navy,s*6.943,i*.136,.266,.21,.054,.023,.01);
    cyl(bezel,led,s*6.947,.698,.266,.071,.027,'z');
  }
  batch(consoleBase);
  const tray=group(scene,0,0,6.564);
  seat(tray,0,.011,0,18.1,3.071);
  box(tray,navy,0,.129,0,13.98,.231,1.879,.105);
  box(tray,cobalt,0,.232,0,14.017,.156,1.895,.076);
  box(tray,satin,0,.312,0,13.834,.068,1.727,.025);
  for(const x of [-6.617,6.617])for(const z of [-.632,.632])hex(tray,x,.363,z,.088);
  label(tray,0,.165,.957,2.024,.167,'QUANH LAB','#064f9f','#ffffff',.87);
  for(let i=0;i<5;i++){
    const x=(i-2)*2.54;
    cyl(tray,dark,x,.35,0,.799,.052);
    ring(tray,cobalt,x,.383,0,.756,.043);
    ring(tray,rubber,x,.419,0,.411,.093);
    const tag=label(tray,x,.385,0,.338,.389,String(i+1),'#172635','#d4ecff',.95);
    tag.rotation.x=-pi/2;
    for(const s of sides)box(tray,cobalt,x+1.053*s,.352,0,.046,.021,1.24);
  }
  batch(tray);

  const sphere=new T.SphereGeometry(R,64,44),neck=.828,wireSpan=L-neck;
  const length=Math.hypot(wireSpan,Z),slope=Math.atan2(Z,wireSpan);
  const strand=new T.CylinderGeometry(.024,.024,length,12);
  for(let i=0;i<5;i++){
    const x=(i-2)*1.4,root=group(scene);
    root.name='Suspension '+(i+1);
    add(root,[(i-2)*2.54,1.098,6.564],[x,P-L,0],[0,.564,.503],3.395);
    pivots.push(new V(x,P,0));
    const ball=mesh(root,sphere,steel);
    ball.name='Ball '+(i+1);balls.push(ball);
    cyl(root,chrome,0,.69,0,.138,.093);
    cyl(root,copper,0,.746,0,.098,.062);
    ring(root,chrome,0,neck-.017,0,.064,.024,true);
    const cords=group(root,0,neck,0);
    cords.visible=false;suspensions.push(cords);
    for(const s of sides){
      const d=group(cords);d.rotation.x=s*slope;
      mesh(d,strand,fibre,0,length/2,0,false);
      for(const sign of sides){
        const y=sign<0?.133:length-.133;
        cyl(d,copper,0,y,0,.043,.211);
        cyl(d,navy,0,y-sign*.075,0,.048,.047);
      }
    }
    batch(cords);
  }
  function setHang(i,progress){
    const part=list[i+3].o,cord=suspensions[i];
    part.rotation.z=0;
    const u=T.MathUtils.smoothstep(progress,.47,1);
    cord.visible=u>0;
    // The two wires open as the ball clears the console. Their top ends
    // reach the hooks only after the centre has settled on the cradle.
    cord.scale.set(1,u*(P-part.position.y-neck)/wireSpan,u);
    if(i===0||i===4){
      const tick=needles[i/4];tick.visible=progress>=1;tick.rotation.z=0;
    }
    pads[i].visible=progress>=1;
    pads[i].position.x=pivots[i].x;
    pads[i].scale.set(1.96,1.66,1);
  }
  function setAngles(angles){
    for(let i=0;i<5;i++){
      const o=list[i+3].o,a=angles[i],cord=suspensions[i];
      const x=pivots[i].x+L*Math.sin(a),y=P-L*Math.cos(a);
      o.position.set(x,y,0);o.rotation.z=a;
      cord.visible=true;cord.scale.set(1,1,1);
      const contact=pads[i],s=Math.max(0,1-(y-(P-L))*.246);
      contact.visible=s>0&&Math.abs(x)<10.66;
      contact.position.x=x;contact.scale.set(s*1.96,s*1.66,1);
    }
    needles[0].visible=needles[1].visible=true;
    needles[0].rotation.z=angles[0];needles[1].rotation.z=angles[4];
  }
  for(let i=0;i<5;i++)setHang(i,0);
  // In a fixed front view the front arch occludes the string eyelets.
  const foreground=[...list.slice(2).map(p=>p.o),...pads,...needles,screen.face];
  return {list,balls,pivots,screen,setHang,setAngles,foreground};
}
