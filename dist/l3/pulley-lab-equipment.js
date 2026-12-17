import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI,V=T.Vector3;
const xLoad=-7.1,radius=1.4,cm=.1,datum=.6;
const sides=[-1,1];

// Batch repeated metalwork only within a single rigid moving body.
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

// Reuse the same tube as the coil opens, the sheave moves and the rope
// passes over its groove. 42 intervals for each straight leg and for the arc.
function braid(parent,mesh,paint){
  const count=126,sides=12,width=.083;
  const positions=new Float32Array((count+1)*(sides+1)*3);
  const normals=new Float32Array(positions.length),colors=new Float32Array(positions.length);
  const geo=new T.BufferGeometry(),indices=[],points=Array.from({length:count+1},()=>new V());
  const gold=new T.Color(0xffb10c),red=new T.Color(0xea5405);
  for(let i=0;i<=count;i++)for(let j=0;j<=sides;j++){
    const k=i*(sides+1)+j;
    if(i<count&&j<sides)indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
    ((j+i)%6<2?red:gold).toArray(colors,3*k);
  }
  geo.setIndex(indices);
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  mesh(parent,geo,paint(0xffffff,.06,.46,{vertexColors:true}),0,0,0);
  const cross=new V(),up=new V(),tangent=new V(),n=new V();
  const cos=[],sin=[];
  for(let j=0;j<=sides;j++){cos.push(Math.cos(2*pi*j/sides));sin.push(Math.sin(2*pi*j/sides))}
  function refresh(k,sign,cy,left,right){
    for(let i=0;i<=count;i++){
      const a=6*pi*i/count,p=points[i];
      p.set(.89*Math.cos(a),.89+.89*Math.sin(a),.49-.98*i/count);
      const u=i/42;
      let x,y;
      if(u<1){x=-radius;y=left+(cy-left)*u}
      else if(u<=2){x=-radius*Math.cos(pi*(u-1));y=cy+sign*radius*Math.sin(pi*(u-1))}
      else{x=radius;y=cy+(right-cy)*(u-2)}
      p.x+=(x-p.x)*k;p.y+=(y-p.y)*k;p.z*=1-k;
    }
    for(let i=0;i<=count;i++){
      tangent.subVectors(points[Math.min(count,i+1)],points[Math.max(0,i-1)]).normalize();
      cross.set(tangent.y,-tangent.x,0).normalize();
      up.crossVectors(tangent,cross);
      const p=points[i];
      for(let j=0;j<=sides;j++){
        const offset=3*(i*(sides+1)+j);
        n.copy(cross).multiplyScalar(cos[j]).addScaledVector(up,sin[j]);
        n.toArray(normals,offset);
        positions[offset]=p.x+n.x*width;
        positions[offset+1]=p.y+n.y*width;
        positions[offset+2]=p.z+n.z*width;
      }
    }
    geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true;
    geo.computeBoundingSphere();
    if(geo.boundingBox)geo.computeBoundingBox();
  }
  return refresh;
}

export function equipment(renderer,scene,en=false){
  const {paint,flat,group,box,mesh,cyl,ring,chrome,gold,panel,screen,label,bolt,shadow,
    white,navy,dark}=labKit(renderer,en);
  const blue=paint(0x0757cf,.26,.27),azure=paint(0x00a3e8,.28,.23);
  const teal=paint(0x008a82,.2,.23),orange=paint(0xff5b13,.15,.26);
  const silver=paint(0xe2f2ff,.71,.23),brushed=paint(0x96b0cc,.68,.32);
  const brass=paint(0xffb021,.69,.25),grip=paint(0x123354,.08,.52);
  const red=flat(0xf03714),led=flat(0x34ffcc);
  const list=[],handle=new V(),load=new V(),spots=Array.from({length:6},()=>new V());
  function part(name,home,grip){
    const o=group(scene,...home);o.name=name;
    list.push({o,home,grip});
    return o;
  }
  function screw(p,x,y,z){
    cyl(p,chrome,x,y,z,.072,.032);
    cyl(p,navy,x,y+.019,z,.034,.01);
  }
  function eye(p,y,side=false){
    const o=ring(p,silver,0,y,0,.152,.04,true);
    if(side)o.rotation.y=pi/2;
  }
  function knob(p,x,y,z){
    cyl(p,chrome,x,y,z,.24,.16,'z');
    cyl(p,navy,x,y,z+.117,.221,.13,'z');
    cyl(p,blue,x,y,z+.251,.221,.153,'z');
    for(let j=0;j<14;j++){
      const a=j*pi/7;
      cyl(p,azure,x+.224*Math.cos(a),y+.224*Math.sin(a),z+.23,.021,.155,'z');
    }
    ring(p,silver,x,y,z+.329,.144,.018,true);
    bolt(p,x,y,z+.33);
  }

  // Bench frame, levelling feet and quick clamps.
  const base=part('Twin post frame',[-8.75,0,-4.91],[-5.95,7.06,-.18]);
  shadow(base,0,0,15.55,5.36);
  box(base,blue,0,.335,0,13.83,.406,4.014,.151);
  box(base,silver,0,.546,0,13.63,.087,3.89);
  box(base,azure,0,.188,2.01,13.48,.078,.021);
  for(const s of sides){
    const x=5.95*s,z=-.52;
    for(const dir of sides){
      const f=1.56*dir;
      cyl(base,grip,x,.074,f,.39,.148);
      cyl(base,chrome,x,.158,f,.294,.07);
      cyl(base,silver,x,.6,f,.182,.075);
      cyl(base,navy,x,.67,f,.214,.096);
      screw(base,x,.729,f);
      shadow(base,x,f,1.4,1.28);
    }
    box(base,blue,x,.72,z,1.04,.302,1.33,.103);
    for(const dx of [-.37,.37])for(const dz of [-.52,.52])screw(base,x+dx,.876,z+dz);
    cyl(base,brushed,x,1.087,z,.417,.446);
    cyl(base,azure,x,1.325,z,.378,.14);
    cyl(base,chrome,x,9.451,z,.21,16.34);
    cyl(base,silver,x,9.453,z,.198,16.37);
    for(const y of [1.51,16.26,17.46]){
      cyl(base,navy,x,y,z,.286,.213);
      ring(base,chrome,x,y+.071,z,.287,.022);
    }
    cyl(base,blue,x,17.66,z,.254,.15);
    box(base,blue,x,16.9,z,.965,1.02,1.25,.146);
    knob(base,x,16.9,.159);
    knob(base,x,1.113,-.086);
  }
  box(base,blue,0,16.9,-.441,13.94,.686,.764,.093);
  for(const dir of sides){
    box(base,silver,0,16.9+.348*dir,-.44,13.9,.052,.743);
    box(base,azure,0,16.9+.239*dir,-.054,13.9,.058,.027);
    box(base,navy,6.985*dir,16.9,-.44,.131,.695,.785,.056);
    box(base,brushed,0,.596,1.156*dir,10.18,.029,.07);
    for(const x of [-6.48,6.48])bolt(base,x,.367,dir*2.015);
  }
  label(base,3.69,16.905,-.045,2.777,.383,'QUANH LAB','#0756ac','#ffffff',.85);
  const socket=group(base);
  box(socket,teal,0,16.9,-.141,1.06,.953,.924,.09);
  knob(socket,0,16.9,.372);
  cyl(socket,chrome,0,16.407,0,.114,.269);
  eye(socket,16.242);
  const strut=group(base);
  // The rear slide catches the movable block until the student fits its cord.
  cyl(strut,chrome,0,4.874,-1.276,.098,8.492);
  cyl(strut,blue,0,.762,-1.276,.245,.347);
  cyl(strut,blue,0,9.06,-1.276,.15,.194);
  cyl(strut,brass,0,4.976,-1.276,.181,.113);
  const modePlate=screen(base,0,.355,2.018,4.65,.286,'#ffffff','#104682');
  batch(base,[socket,strut]);

  // Datum follows the index on the mass carrier, independent of stack size.
  const ruler=part('Height scale',[-12.54,0,5.62],[0,3.24,.229]);
  box(ruler,blue,0,.136,0,1.66,.272,1.147,.081);
  for(const x of [-.65,.65])for(const z of [-.454,.454])screw(ruler,x,.283,z);
  box(ruler,silver,0,2.439,0,1.412,4.42,.314,.072);
  box(ruler,blue,0,4.433,0,1.48,.54,.377,.084);
  label(ruler,0,4.442,.198,1.273,.418,'h (cm)','#064fa5','#ffffff',.85);
  const rulerFace=panel(ruler,0,2.156,.159,1.355,3.75,542,1500);
  rulerFace.update((g,w,h)=>{
    g.fillStyle='#fffffd';g.fillRect(0,0,w,h);
    g.textAlign='right';g.textBaseline='middle';
    for(let i=0;i<=30;i++){
      const y=h-(i/10+.279)*400;
      const tall=i%5===0;
      g.fillStyle=i===0?'#c73708':tall?'#093667':'#4d6483';
      g.fillRect(w-(tall?218:103),y-(tall?5:2.5),tall?218:103,tall?10:5);
      if(tall){g.font='bold 158px Arial';g.fillText(String(i),272,y,231)}
    }
  });
  batch(ruler);

  // The rim profile leaves a groove that seats the rope at the pitch radius.
  const axle=part('Single sheave',[-8.17,1.421,5.35],[0,0,.596]);
  const wheel=group(axle),fork=group(axle),slider=group(axle);
  const profile=[
    [1.085,-.179],[1.104,-.209],[1.334,-.209],[1.403,-.161],
    [1.421,-.113],[1.389,-.077],[1.334,-.048],[1.317,0],
    [1.334,.048],[1.389,.077],[1.421,.113],[1.403,.161],
    [1.334,.209],[1.104,.209],[1.085,.179],[1.085,-.179]
  ].map(pair=>new T.Vector2(...pair));
  mesh(wheel,new T.LatheGeometry(profile,104),blue,0,0,0).rotation.x=pi/2;
  cyl(wheel,azure,0,0,0,.442,.449,'z');
  for(let j=0;j<8;j++){
    const a=j*pi/4;
    const spoke=group(wheel);
    spoke.rotation.z=a;
    box(spoke,j===1?orange:azure,0,.75,0,.207,.815,.281,.084);
    for(const sign of sides){
      box(spoke,silver,0,.765,.148*sign,.052,.492,.018);
      cyl(spoke,j===1?orange:silver,0,1.219,.211*sign,j===1?.094:.041,.039,'z');
    }
  }
  for(const side of sides){
    ring(wheel,silver,0,0,.209*side,1.327,.027,true);
    ring(wheel,azure,0,0,.207*side,1.105,.026,true);
    ring(wheel,silver,0,0,.205*side,.424,.023,true);
    box(fork,silver,0,.755,.31*side,.303,1.617,.116,.056);
    box(fork,blue,0,.889,.375*side,.14,.978,.025);
    cyl(fork,brushed,0,0,.313*side,.369,.163,'z');
    cyl(fork,navy,0,0,.408*side,.316,.092,'z');
    cyl(fork,gold,0,0,.471*side,.23,.095,'z');
    cyl(fork,chrome,0,0,.534*side,.121,.067,'z');
    box(fork,dark,0,0,.573*side,.148,.035,.009).rotation.z=.63;
    bolt(fork,0,1.539,.373*side);
  }
  box(fork,brushed,0,1.584,0,.342,.146,.748,.066);
  cyl(fork,chrome,0,1.743,0,.078,.198);
  cyl(fork,brass,0,1.853,0,.146,.193);
  const hanger=group(fork);
  eye(hanger,2.07,true);
  const extender=cyl(fork,chrome,0,2.058,0,.073,.353);
  const sleeve=cyl(fork,blue,0,2.06,0,.102,.212);
  cyl(slider,brushed,0,0,-.9,.091,.7,'z');
  cyl(slider,teal,0,0,-1.276,.187,.431);
  for(const side of sides)ring(slider,silver,0,.164*side,-1.276,.19,.022);
  batch(wheel);
  batch(fork,[hanger,extender,sleeve]);

  const cord=part('Braided line',[-4.16,.092,5.664],[0,.89,.55]);
  const line=braid(cord,mesh,paint);
  const clips=sides.map(()=>{
    const tip=group(cord);
    eye(tip,0,true);
    cyl(tip,chrome,0,.213,0,.114,.213);
    cyl(tip,orange,0,.364,0,.114,.121);
    for(const y of [.182,.246])ring(tip,dark,0,y,0,.117,.012);
    return tip;
  });

  const weights=part('Slotted mass carrier',[-.487,0,5.46],[0,.407,1.086]);
  cyl(weights,grip,0,.061,0,1.033,.122);
  cyl(weights,orange,0,.402,0,1.014,.564);
  ring(weights,silver,0,.159,0,1.013,.038);
  ring(weights,brass,0,.68,0,1.016,.034);
  cyl(weights,chrome,0,1.442,0,.091,1.561);
  cyl(weights,brass,0,2.17,0,.153,.223);
  eye(weights,2.398);
  const weighText=screen(weights,0,.411,1.015,1.542,.451,'#ffffff','#103457');
  for(const x of [-.707,.707])cyl(weights,silver,x,.412,.861,.076,.344,'z');
  const plates=[];
  for(let i=0;i<9;i++){
    const plate=group(weights);
    cyl(plate,i%2?brass:gold,0,0,0,.939,.129);
    ring(plate,chrome,0,.045,0,.936,.015);
    ring(plate,brushed,0,.059,0,.252,.017);
    plates.push(plate);
  }
  box(weights,silver,-1.126,.56,0,.326,.107,.142);
  box(weights,red,-1.251,.56,.086,.311,.063,.051);
  mesh(weights,new T.ConeGeometry(.117,.306,24),red,-1.453,.56,0).rotation.z=pi/2;
  batch(weights,plates);

  // Symmetric eye and rubber hand grip swap ends. The display stays upright.
  const sensor=part('Digital force gauge',[3.734,1.187,5.471],[0,0,.441]);
  const gripEnd=group(sensor),connector=group(sensor);
  box(sensor,blue,0,0,0,2.32,1.545,.687,.19);
  box(sensor,white,0,0,.225,2.164,1.397,.308,.148);
  box(sensor,navy,0,.061,.373,2.07,.811,.09,.073);
  for(const side of sides){
    box(sensor,azure,1.138*side,0,0,.071,.983,.435,.033);
    for(let i=0;i<4;i++)box(sensor,navy,1.175*side,.343-i*.205,0,.023,.059,.362);
    for(const y of [-.517,.557])bolt(sensor,.936*side,y,.379);
    cyl(sensor,silver,0,.79*side,0,.246,.142);
  }
  label(sensor,0,.563,.391,1.627,.183,'QUANH   /   10 N',null,'#0054ae',.89);
  label(sensor,-.156,-.51,.391,1.008,.19,en?'0.0001 N':'0,0001 N',null,'#083368',.93);
  cyl(sensor,led,-.74,-.51,.399,.065,.037,'z');
  for(const i of [0,1])cyl(sensor,i?orange:teal,.445+i*.259,-.51,.407,.101,.065,'z');
  const lcd=screen(sensor,0,.061,.386,1.962,.683,'#68ffdd','#052735');
  eye(connector,1.48);
  cyl(connector,chrome,0,1.094,0,.103,.543);
  cyl(connector,brushed,0,.947,0,.187,.201);
  ring(connector,azure,0,1.016,0,.184,.023);
  cyl(gripEnd,chrome,0,1.145,0,.11,.645);
  cyl(gripEnd,azure,0,.96,0,.202,.178);
  cyl(gripEnd,orange,0,1.424,0,.212,1.879,'x');
  for(const side of sides){
    cyl(gripEnd,grip,.932*side,1.424,0,.227,.108,'x');
    for(let j=0;j<5;j++)ring(gripEnd,brass,(.316+j*.115)*side,1.424,0,.21,.012).rotation.z=pi/2;
  }
  batch(sensor,[connector,gripEnd]);
  batch(gripEnd);

  let fixed=true,cy=0,left=0,right=0,lastK=-1;
  function assemble(id,k){
    if(id===2&&!fixed){
      // Rest the wheel on its tread and swing the hanger below it after pickup.
      fork.rotation.z=pi*T.MathUtils.smoothstep(k,.18,.83);
      slider.visible=k>.97;
    }
    if(id===3){
      if(k!==lastK){line(k,fixed?1:-1,cy,left,right);lastK=k}
      list[3].grip[1]=.89+(cy+(fixed?radius:-radius)-.89)*k;
      list[3].grip[2]=.55-.441*k;
      for(const tip of clips)tip.visible=k>.988;
    }
    if(id===5)sensor.rotation.z=(1-k)*pi/2;
  }
  function update(s,p){
    fixed=s.mode==='fixed';
    const sign=fixed?1:-1,h=p.liftCm*cm;
    const xWheel=fixed?xLoad+radius:xLoad,yWheel=fixed?13.65:5.25+h;
    const xGauge=xWheel+radius,yGauge=(fixed?10.25:7.5)-sign*s.ropeCm*cm;
    base.position.set(-6.5,0,0);
    socket.position.x=xWheel-(fixed?0:radius)-base.position.x;
    strut.position.x=xLoad-base.position.x;strut.visible=!fixed;
    modePlate(en?(fixed?'FIXED PULLEY':'MOVABLE PULLEY'):(fixed?'RÒNG RỌC CỐ ĐỊNH':'RÒNG RỌC ĐỘNG'));
    ruler.position.set(-9.62,datum,0);
    axle.position.set(xWheel,yWheel,0);
    // No slip. The left branch rises in fixed mode, and is stationary
    // in moving mode, so the moving axle turns in the opposite sense.
    wheel.rotation.z=-sign*h/radius;
    fork.rotation.z=fixed?0:pi;
    slider.visible=!fixed;
    sleeve.visible=extender.visible=fixed;
    hanger.position.y=fixed?.31:0;

    const cordY=fixed?3.18+h:yWheel-radius;
    cord.position.set(xWheel,cordY,0);
    const nextCy=yWheel-cordY,nextLeft=fixed?0:16.03-cordY;
    const nextRight=yGauge+sign*1.687-cordY;
    if(nextCy!==cy||nextLeft!==left||nextRight!==right)lastK=-1;
    cy=nextCy;left=nextLeft;right=nextRight;
    clips[0].position.set(-radius,left,0);clips[1].position.set(radius,right,0);
    for(const tip of clips)tip.rotation.z=fixed?0:pi;
    assemble(3,1);

    weights.position.set(xLoad,datum+h,0);
    weighText(s.massG+' g');
    for(let i=0;i<plates.length;i++){
      const u=T.MathUtils.clamp(s.massG/100-1-i,0,1);
      plates[i].visible=u>0;
      plates[i].position.y=.715+.146*(i+u/2);
      plates[i].scale.y=u;
    }
    sensor.position.set(xGauge,yGauge,0);sensor.rotation.z=0;
    connector.rotation.z=fixed?0:pi;gripEnd.rotation.z=fixed?pi:0;
    lcd(s.step===6?p.force.toFixed(4).replace('.',en?'.':',')+' N':'— N');
    handle.set(xGauge,yGauge,.43);
    load.set(xLoad,datum+h+.411,1.058);
    spots[0].set(-.55,7.06,-.21);
    spots[1].set(-9.62,datum+2.41,.226);
    spots[2].set(xWheel,yWheel,.572);
    spots[3].set(xWheel-radius,yWheel+sign*.42,.174);
    spots[4].set(xLoad,3.1+h,0);
    spots[5].set(xGauge,yGauge+sign*1.566,0);
  }
  return {list,handle,load,assemble,update,drop:id=>spots[id]};
}
