// Front view, +x opens the outside jaws. The contacts, the etched scale
// and the readout all use the same length conversion.
export function makeCaliper(T,english,diameterMm=32){
  const unitsPerMm=.105, datum=-6.4, radius=diameterMm*unitsPerMm/2;
  const group=new T.Group(), fixed=new T.Group(), sliding=new T.Group();
  group.name=english?'Digital caliper':'Thước kẹp điện tử';
  fixed.name=english?'Fixed jaw':'Mỏ cố định';
  sliding.name=english?'Sliding jaw':'Mỏ di động';
  group.add(fixed,sliding);
  fixed.position.x=datum;
  const pi=Math.PI;
  function paint(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  function gradient(g,h,stops){
    const ramp=g.createLinearGradient(0,0,0,h);
    for(const [s,color] of stops)ramp.addColorStop(s,color);
    return ramp;
  }
  // Matching window reflections on the rolling ball and ground steel.
  const env=paint(1024,512,(g,w,h)=>{
    g.fillStyle=gradient(g,h,[[0,'#ffffff'],[.17,'#e6efff'],[.31,'#85a5c5'],[.45,'#f6fdff'],
      [.47,'#2a4867'],[.51,'#172438'],[.57,'#8798a7'],[.69,'#fff8df'],[.85,'#909ca7'],[1,'#495562']]);
    g.fillRect(0,0,w,h);
    for(const x of [64,129,194,490,831,900]){
      g.fillStyle='white';g.fillRect(x,99,55,135);
      g.fillStyle='#344359';g.fillRect(x+55,95,6,138);
    }
  });
  env.mapping=T.EquirectangularReflectionMapping;
  const metal=(color,roughness=.29,metalness=.79)=>new T.MeshStandardMaterial({
    color,roughness,metalness,envMap:env,envMapIntensity:1.3
  });
  const silver=metal(0xd7e0e9),satin=metal(0x9caec2,.4),edge=metal(0xf3f7fa,.17);
  const dark=metal(0x24384f,.45,.36),navy=metal(0x15355a,.39,.18),blue=metal(0x1365c6,.36,.1);
  const black=metal(0x141d2b,.55,.17);
  const plain=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  function part(parent,geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);
    o.position.set(x,y,z);
    parent.add(o);
    o.castShadow=o.receiveShadow=!mat.isMeshBasicMaterial;
    return o;
  }
  const cube=new T.BoxGeometry();
  function block(parent,mat,x,y,z,w,h,d){
    const o=part(parent,cube,mat,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  function label(parent,map,x,y,z,width,height,transparent=false){
    return part(parent,new T.PlaneGeometry(width,height),
      new T.MeshBasicMaterial({map,toneMapped:false,transparent,depthWrite:!transparent}),x,y,z);
  }
  function plate(parent,mat,x,y,front,w,h,d,r=.12,b=.04){
    const shape=new T.Shape();
    for(let i=0;i<4;i++){
      shape.absarc((i===0||i===3?1:-1)*(w/2-r),(i<2?1:-1)*(h/2-r),r-b,i*pi/2,(i+1)*pi/2);
    }
    shape.closePath();
    return part(parent,new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelThickness:b,
      bevelSize:b,bevelSegments:3,curveSegments:6}),mat,x,y,front-d+b);
  }
  function drum(parent,mat,x,y,z,r,len,axis='z',n=32){
    const o=part(parent,new T.CylinderGeometry(r,r,len,n),mat,x,y,z);
    if(axis==='z')o.rotation.x=pi/2;
    if(axis==='x')o.rotation.z=pi/2;
    return o;
  }
  function screw(parent,x,y,z){
    drum(parent,dark,x,y,z,.105,.024);
    drum(parent,edge,x,y,z+.014,.084,.016);
    drum(parent,black,x,y,z+.025,.046,.014,'z',6);
  }

  // Machine both jaws from a mirrored profile. The bevel reaches the
  // exact contact plane x=0 on both sides of the sphere.
  function profile(parent,sign,points,mat,depth,b){
    const shape=new T.Shape();
    for(const [i,[x,y]] of points.entries())shape[i?'lineTo':'moveTo'](sign*(x+b),y);
    shape.closePath();
    return part(parent,new T.ExtrudeGeometry(shape,{depth:depth-2*b,bevelThickness:b,
      bevelSize:b,bevelSegments:3}),mat,0,0,-depth/2+b);
  }
  const ground=metal(0xf7fbff,.27,.61);
  ground.map=paint(64,1024,(g,w,h)=>{
    g.fillStyle=gradient(g,h,[[0,'#e3edf9'],[.19,'#97a8be'],[.32,'#f8fbff'],
      [.47,'#c1d5e5'],[.63,'#f6faff'],[.89,'#95a7ba'],[1,'#e3ebef']]);
    g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=2){
      g.fillStyle='rgba(80,100,120,'+(.03+.12*Math.sin(y*123)**2)+')';
      g.fillRect(0,y,w,1);
    }
  });
  ground.map.offset.y=.5;
  ground.map.repeat.y=.15;
  const lower=[[0,1.51],[1.38,1.51],[1.38,-.27],[1.27,-.52],[.56,-1.53],
    [.33,-2.88],[.21,-3.13],[.025,-3.13],[0,-3.08]];
  const upper=[[0,1.48],[.87,1.48],[.77,2.19],[.14,3.16],[0,3.16]];
  for(const [parent,side] of [[fixed,-1],[sliding,1]]){
    profile(parent,side,lower,ground,.56,.038);
    profile(parent,-side,upper,ground,.39,.026);
    // Lapped contact faces, ground tips and a chamfer line.
    block(parent,edge,.061*side,-1.51,.283,.122,3.00,.008);
    block(parent,satin,.137*side,-1.51,.283,.024,3.00,.009);
    block(parent,edge,-side*.066,2.4,.198,.104,1.45,.012);
    const bevel=block(parent,satin,side*.359,-2.18,.285,.061,1.32,.009);
    bevel.rotation.z=-side*.169;
  }

  // A 130 mm graduated beam. Texture coordinates are measured from the
  // fixed jaw rather than the end of the steel bar.
  const beamStart=-7.95,beamEnd=8;
  plate(group,silver,(beamStart+beamEnd)/2,1.01,.315,beamEnd-beamStart,1.43,.62,.089,.032);
  const width=beamEnd-beamStart-.1;
  const scale=paint(4096,336,(g,w,h)=>{
    g.fillStyle=gradient(g,h,[[0,'#b6c8da'],[.15,'#f7f9fb'],[.44,'#dde7ef'],[1,'#a2b8ce']]);
    g.fillRect(0,0,w,h);
    for(let i=0;i<h;i+=2){
      g.fillStyle='rgba(255,255,255,'+(.05+.09*Math.sin(i*31)**2)+')';g.fillRect(0,i,w,1);
    }
    const x=mm=>(datum+mm*unitsPerMm-beamStart-.05)*w/width;
    g.fillStyle='#162c48';g.textAlign='center';g.font='bold 86px Arial';
    for(let i=0;i<=130;i++){
      const height=i%10===0?158:i%5===0?115:67;
      const weight=i%5===0?7:4;
      g.fillRect(x(i)-weight/2,h-height,weight,height);
      if(i%10===0)g.fillText(String(i),x(i),135);
    }
    g.fillStyle='#415978';g.fillRect(0,16,w,4);
  });
  label(group,scale,(beamStart+beamEnd)/2,1.01,.319,width,1.31);
  block(fixed,satin,-.80,.992,.351,1.28,1.28,.048);
  screw(fixed,-1.10,1.294,.382);screw(fixed,-.39,.71,.382);
  const engraving=paint(352,140,g=>{
    g.font='bold 98px Arial';g.fillStyle='#223b55';g.textAlign='center';g.fillText('mm',176,106);
  });
  label(fixed,engraving,-.723,1.002,.396,.91,.362,true);

  // LCD carriage, lock screw and knurled fine feed. All slide together.
  plate(sliding,satin,2.77,1.015,.53,5.54,2.12,1.02,.107,.045);
  plate(sliding,navy,2.81,.975,.691,5.46,2.63,.53,.212,.068);
  plate(sliding,blue,2.81,.975,.749,5.36,2.51,.17,.175,.035);
  plate(sliding,navy,2.81,.955,.802,5.25,2.369,.106,.133,.028);
  plate(sliding,black,2.81,.96,.853,4.967,1.669,.145,.113,.026);
  const face=paint(1536,704,g=>{
    g.font='bold 89px Arial';g.fillStyle='#e5f4ff';g.textAlign='left';
    g.fillText('QUANH LAB',137,91);
    g.textAlign='right';g.fillText(english?'0.1 mm':'0,1 mm',1377,91);
    g.textAlign='center';g.font='bold 75px Arial';
    g.fillText(english?'SLIDE':'KÉO',768,686);
    g.fillStyle='#69d4ff';
    for(const s of [-1,1])for(const offset of [0,89]){
      const x=768+s*(266+offset);
      g.beginPath();g.moveTo(x,617);g.lineTo(x+s*48,650);g.lineTo(x,683);
      g.lineTo(x-s*32,683);g.lineTo(x+s*12,650);g.lineTo(x-s*32,617);g.fill();
    }
  });
  label(sliding,face,2.81,.975,.814,5.2,2.335,true);
  const lamp=plain(0xffab30);
  drum(sliding,lamp,2.92,2.014,.839,.092,.047);
  for(const x of [.562,5.054])screw(sliding,x,-.003,.814);
  drum(sliding,satin,4.37,2.412,-.11,.195,.31,'y');
  drum(sliding,silver,4.37,2.67,-.11,.357,.374,'y');
  for(let i=0;i<24;i++){
    const a=2*pi*i/24;
    const ridge=block(sliding,satin,4.37+.359*Math.sin(a),2.67,-.11+.359*Math.cos(a),.032,.323,.022);
    ridge.rotation.y=a;
  }
  block(sliding,dark,4.33,-.367,.148,1.707,.396,.46);
  drum(sliding,silver,4.33,-.57,.207,.283,1.24,'x');
  for(let j=-7;j<=7;j++)drum(sliding,satin,4.33+.083*j,-.57,.207,.296,.033,'x',24);

  // A single texture allocation. Upload only when the indicated tenth
  // changes, including the last snap against the ball.
  const lcd=paint(1024,320,()=>{});
  const g=lcd.image.getContext('2d');
  const glass=gradient(g,320,[[0,'#8ba59e'],[.13,'#d4e9d8'],[.76,'#c0d9c9'],[1,'#a3c0b5']]);
  label(sliding,lcd,2.81,.96,.857,4.76,1.488);
  const ball=part(group,new T.SphereGeometry(radius,88,60),metal(0xe6ecf2,.095,.98),
    datum+radius,-1.54,0);
  ball.name=english?'Steel ball':'Viên bi thép';
  // The stripe is paint, so it must not increase the measured diameter.
  const enamel=metal(0xff7c20,.37,.08);
  enamel.polygonOffset=true;
  enamel.polygonOffsetFactor=-1;
  enamel.polygonOffsetUnits=-2;
  const band=new T.SphereGeometry(radius,96,8,0,2*pi,pi/2-.035,.07);
  band.rotateX(pi/2);
  band.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(.25,1.9,.48)));
  part(ball,band,enamel,0,0,0);
  let last;
  function set(gapMm){
    if(!Number.isFinite(gapMm))return;
    const opening=Math.max(diameterMm,Math.min(52,gapMm));
    sliding.position.x=datum+opening*unitsPerMm;
    lamp.color.setHex(opening===diameterMm?0x5af1ab:0xffb94a);
    const shown=opening.toFixed(1);
    if(shown===last)return;
    last=shown;
    g.fillStyle=glass;g.fillRect(0,0,1024,320);
    g.fillStyle='#142722';g.textAlign='right';g.textBaseline='middle';
    g.font='bold 285px Arial';
    g.fillText(english?shown:shown.replace('.',','),721,181,692);
    g.font='bold 145px Arial';g.fillText('mm',991,215,247);
    lcd.needsUpdate=true;
  }
  set(52);
  return {group,sliding,unitsPerMm,set};
}