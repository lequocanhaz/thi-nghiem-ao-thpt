// All dimensions are in bench coordinates. The ruler and pointer use one datum.
import {labKit} from '../heat-kit.js?v=151';

export const X=-2.52, Z=.12, TOP=7.14, ZERO=4.82, MM=.0155;
export const tip=mm=>ZERO-mm*MM;
const pi=Math.PI;
export function hardware(T,renderer,root,en,grams){
  const k=labKit(renderer,en);
  const {group,box,cyl,mesh,wire,ring,label,shadow,paint,flat,chrome,silver,dark,white,gold,orange,red,navy,panel}=k;
  const blue=paint(0x155bd5,.28,.225), blueEdge=paint(0x183a95,.36,.25);
  const brass=paint(0xffbf54,.86,.18), satin=paint(0xd9e3eb,.8,.25);
  // The spring and the turned rims catch narrow window reflections. Satin
  // metal, rubber and enamel retain a wider highlight under the same lights.
  const wireMetal=paint(0xffc254,.91,.146);
  chrome.roughness=.135;
  const ivory=paint(0xfffdf3,.09,.34), ink='#112f55';
  let seed=729;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24);
  function grain(brushed){
    const size=512;
    const data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++){
      const stroke=brushed?random()>>2:0;
      for(let x=0;x<size;x++){
        const l=(brushed?167:197)+stroke+(random()>>(brushed?4:3));
        data.set([l,l,l,255],4*(size*y+x));
      }
    }
    const map=new T.DataTexture(data,size,size);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(brushed?1:5,5);
    map.generateMipmaps=map.needsUpdate=true;
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    return map;
  }
  const brushed=grain(true),finish=grain(false);
  for(const m of [satin,brass,silver]){
    m.roughnessMap=brushed;
    m.bumpMap=brushed;
    m.bumpScale=m===brass?.006:.012;
    m.envMapIntensity=m===satin?1.32:1.18;
  }
  const enamel=new T.MeshPhysicalMaterial({color:0x135ad3,metalness:.25,roughness:.27,
    clearcoat:.82,clearcoatRoughness:.09,roughnessMap:finish,envMapIntensity:1.28});
  const graphite=paint(0x344054,.52,.27);
  for(const m of [blue,ivory,blueEdge]){
    m.roughnessMap=m.bumpMap=finish;m.bumpScale=.004;
    m.envMapIntensity=1.12;
  }
  blue.roughness=.21;blue.envMapIntensity=1.22;
  blueEdge.roughness=.23;blueEdge.envMapIntensity=1.18;
  wireMetal.envMapIntensity=1.35;
  function turn(p,m,x,y,z,profile,n=80){
    return mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n),m,x,y,z);
  }
  function thread(p,m,x,y,z,r,height,turns=8){
    const points=[];
    const steps=Math.max(24,turns*18);
    for(let i=0;i<=steps;i++){
      const u=i/steps, a=pi*2*turns*u;
      points.push(new T.Vector3(x+r*Math.cos(a),y-height/2+height*u,z+r*Math.sin(a)));
    }
    const curve=new T.CatmullRomCurve3(points);
    return mesh(p,new T.TubeGeometry(curve,steps,.012,7,false),m);
  }
  const hex=new T.CylinderGeometry(.038,.038,.013,6);
  function screw(p,x,y,z,up=false){
    const a=up?'y':'z';
    cyl(p,graphite,x,y,z,.102,.022,a);
    const head=turn(p,satin,x,y,z,[[.039,.01],[.083,.01],[.084,.022],[.074,.032],[.044,.032],[.038,.025],[.038,.013]],28);
    if(!up)head.rotation.x=pi/2;
    const h=mesh(p,hex,dark,x,y+(up?.009:0),z+(up?0:.009),false);
    if(!up)h.rotation.x=pi/2;
  }
  function knob(p,x,y,z,r=.21){
    cyl(p,chrome,x,y,z,r*.71,.22,'z');
    cyl(p,dark,x,y,z+.105,r,.085,'z');
    cyl(p,gold,x,y,z+.21,r,.18,'z');
    const ridges=new T.InstancedMesh(new T.CylinderGeometry(.018,.018,.153,8),brass,32);
    const m=new T.Matrix4().makeRotationX(pi/2);
    for(let i=0;i<32;i++){
      const a=i*pi/16;
      ridges.setMatrixAt(i,m.setPosition(x+r*Math.sin(a),y+r*Math.cos(a),z+.21));
    }
    p.add(ridges);
    ring(p,brass,x,y,z+.3,r*.91,.017,true);
    cyl(p,blueEdge,x,y,z+.305,r*.67,.025,'z');
    screw(p,x,y,z+.318);
  }
  function plinth(p,x,z,w,d){
    shadow(p,x,z,w*1.32,d*1.68);
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=x+i*(w/2-.41),b=z+j*(d/2-.36);
      cyl(p,dark,a,.085,b,.201,.17);
      cyl(p,silver,a,.146,b,.207,.063);
      screw(p,a,.577,b,true);
      shadow(p,a,b,.92,.82);
    }
    box(p,blueEdge,x,.207,z,w-.09,.16,d-.09,.076);
    box(p,enamel,x,.36,z,w,.32,d,.147);
    box(p,chrome,x,.484,z,w-.08,.076,d-.08,.035);
    box(p,ivory,x,.54,z,w-.18,.074,d-.18,.036);
    for(const side of [-1,1])screw(p,x+side*(w/2-.31),.337,z+d/2);
  }

  const stand=group(root);
  plinth(stand,-3.02,0,6.18,3.1);
  label(stand,-3.02,.34,1.556,3.62,.275,en?'QUANH LAB   /   HOOKE’S LAW':'QUANH LAB   /   ĐỊNH LUẬT HOOKE',null,'white',.82);
  for(const side of [-1,1])for(let i=0;i<5;i++)
    box(stand,navy,-3.02+side*(1.996+i*.132),.34,1.547,.059,.151,.019,.009);
  const post=-4.085;
  function socket(x,z){
    turn(stand,satin,x,.575,z,[[0,0],[.43,0],[.43,.07],[.39,.107],[.28,.107],[.254,.14],[.254,.31],[.224,.346],[0,.346]]);
    ring(stand,chrome,x,.665,z,.35,.019);
    cyl(stand,blueEdge,x,.924,z,.248,.088);
    ring(stand,chrome,x,.976,z,.207,.024);
    for(const d of [-1,1])screw(stand,x+.329*d,.681,z,true);
  }
  socket(post,Z);
  cyl(stand,chrome,post,4.26,Z,.156,6.65);
  for(const y of [1.02,5.53,6.23,7.135]){
    turn(stand,satin,post,y,Z,[[.15,-.079],[.187,-.06],[.187,.06],[.15,.079]],48);
    ring(stand,graphite,post,y,Z,.187,.01);
  }
  cyl(stand,navy,post,7.57,Z,.173,.12);
  cyl(stand,silver,post,7.65,Z,.155,.05);
  box(stand,chrome,-2.75,7.415,Z,3.67,.245,.317,.055);
  box(stand,blueEdge,-2.65,7.415,Z+.161,2.79,.10,.013,.006);
  for(const x of [post,X,-1.16]){
    box(stand,blue,x,7.415,Z,.558,.455,.537,.096);
    box(stand,satin,x,7.415,Z+.267,.415,.34,.057,.028);
    if(x===post)knob(stand,x,7.415,Z+.331);
    else screw(stand,x,7.415,Z+.294);
  }
  // Compression nut, washer and threaded shank above the hanging eye.
  cyl(stand,brass,X,7.18,Z,.129,.187);
  cyl(stand,chrome,X,7.668,Z,.215,.05);
  thread(stand,satin,X,7.43,Z,.224,.49,9);
  mesh(stand,new T.CylinderGeometry(.167,.17,.095,6),brass,X,7.741,Z);
  cyl(stand,satin,X,7.819,Z,.092,.09);
  for(let i=0;i<3;i++)ring(stand,chrome,X,7.8+.026*i,Z,.093,.009);
  ring(stand,chrome,X,TOP,Z,.124,.037,true);
  // Brushed rail with the stop fixed to the frame. The printed strip moves
  // with the zero screw. Moving the strip cannot move the mechanical stop.
  const rx=-1.16;
  socket(rx,-.12);
  box(stand,silver,rx,4.03,-.098,.434,6.25,.32,.052);
  box(stand,blueEdge,rx,3.44,.015,.841,5.47,.134,.06);
  for(const d of [-1,1]){
    box(stand,chrome,rx+.391*d,3.44,.118,.074,5.41,.116,.03);
    box(stand,blue,rx,3.44+d*2.698,.114,.91,.149,.265,.062);
    screw(stand,rx,3.44+d*2.698,.251);
  }
  label(stand,rx,5.941,.194,.598,.221,'cm',null,'#ffffff',.96);
  const ruler=group(root,rx,ZERO,.15);
  const height=235*MM,cy=-85*MM;
  box(ruler,ivory,0,cy,0,.722,height,.086,.022);
  panel(ruler,0,cy,.045,.709,height,736,3840).update((g,w,h)=>{
    g.fillStyle='#fffcf4';g.fillRect(0,0,w,h);
    for(let m=-30;m<=190;m++){
      const y=(m+32.5)*h/235,major=m%10===0,half=m%5===0;
      const col=m===0?'#c1361c':ink;
      g.fillStyle=col;
      g.fillRect(0,y-(major?4:2),major?271:half?180:95,major?8:half?6:4);
      if(major)k.text(g,String(m/10).replace('-','−'),483,y,138,col,320);
    }
  });
  const zero=group(ruler,.517,0,.044);
  box(zero,blue,0,0,0,.338,.447,.242,.048);
  knob(zero,0,0,.137,.179);
  box(zero,red,-.222,0,.044,.233,.029,.055,.012);
  box(stand,orange,-1.653,tip(170)-.061,.164,.262,.113,.252,.029);
  screw(stand,-1.647,tip(170)-.059,.304);
  // Removable spring cartridge. Both eyes and the coil travel together.
  const spring=group(root,X,TOP,Z);
  const hanger=group(spring,0,ZERO-TOP,0);
  ring(spring,brass,0,-.198,0,.132,.033,true).rotation.y=pi/2;
  for(const [p,a,sign] of [[spring,-.373,-1],[hanger,.177,1]]){
    cyl(p,chrome,0,a,0,.081,.158);
    cyl(p,brass,0,a+.059*sign,0,.249,.081);
    ring(p,brass,0,a+.098*sign,0,.201,.035);
    ring(p,chrome,0,a+.025*sign,0,.218,.012);
  }
  const extend=helix(T,k,spring,wireMetal);
  cyl(hanger,blueEdge,0,0,0,.201,.205);
  cyl(hanger,chrome,0,-.11,0,.205,.048);
  cyl(hanger,brass,0,.11,0,.206,.041);
  box(hanger,red,.48,0,.13,.79,.046,.071,.021);
  const arrow=new T.Shape();
  arrow.moveTo(.78,.084);arrow.lineTo(1.15,0);arrow.lineTo(.78,-.084);arrow.closePath();
  mesh(hanger,new T.ExtrudeGeometry(arrow,{depth:.046,bevelSize:.006,bevelThickness:.006,bevelSegments:3}),red,0,0,.101);
  screw(hanger,0,0,.202);
  cyl(hanger,chrome,0,-.672,0,.042,1.126);
  turn(hanger,satin,0,-1.227,0,[[0,-.067],[.32,-.067],[.383,-.039],[.383,.008],[.362,.027],[0,.027]]);
  cyl(hanger,brass,0,-1.318,0,.112,.075);
  ring(hanger,chrome,0,-1.389,0,.087,.022,true);
  const seat=group(stand,-5.275,.581,.24);
  cyl(seat,blue,0,.052,0,.444,.104);
  ring(seat,chrome,0,.119,0,.408,.031);
  cyl(seat,dark,0,.12,0,.364,.031);
  label(stand,-5.28,.32,1.558,.865,.181,en?'SPRING':'LÒ XO',null,'white',.88);
  const dock=new T.Vector3(-5.275,.715+TOP-ZERO+1.498,.24);
  // Bed the lower eye inside the socket when the cartridge is stowed.
  cyl(seat,graphite,0,.179,0,.206,.123);
  ring(seat,satin,0,.238,0,.205,.023);
  const tray=group(root,3.3,0,1.406);
  plinth(tray,0,0,5.94,1.533);
  const masses=grams.map((value,i)=>{
    const x=(i-1.5)*1.248,r=.365+i*.051;
    const tint=[blue,paint(0x00af9d),orange,red][i];
    cyl(tray,dark,x,.58,0,r+.062,.036);
    ring(tray,silver,x,.61,0,r+.062,.024);
    ring(tray,tint,x,.607,0,r-.025,.012);
    label(tray,x,.334,.771,.92,.278,value+' g',null,'white',.902);
    const obj=group(root);
    // Slot at the rear lets the weight slide over the hanger stem.
    const shape=new T.Shape(),a=Math.asin(.067/r);
    shape.absarc(0,0,r,pi/2+a,pi*2.5-a,false);
    shape.lineTo(.067,0);shape.absarc(0,0,.067,0,-pi,true);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.213,curveSegments:56,bevelSegments:4,bevelSize:.012,bevelThickness:.012});
    geo.translate(0,0,-.1065);geo.rotateX(-pi/2);
    mesh(obj,geo,i===3?satin:brass);
    for(const d of [-1,1]){
      const trim=mesh(obj,new T.TorusGeometry(r+.008,.012,10,90,2*pi-2*a),chrome,0,d*.083,0);
      trim.rotation.set(-pi/2,0,pi/2+a);
    }
    const stripe=mesh(obj,new T.CylinderGeometry(r+.013,r+.013,.114,88,1,true,-pi+a,2*pi-2*a),tint);
    stripe.receiveShadow=false;
    // Lathe marks follow the slot and never bridge the cut-out.
    for(const r0 of [r-.042,r-.063]){
      const groove=mesh(obj,new T.RingGeometry(r0-.005,r0,80,1,pi/2+Math.asin(.07/r0),2*pi-2*Math.asin(.07/r0)),
        i===3?chrome:gold,0,.1195,0,false);
      groove.rotation.x=-pi/2;
    }
    const stamp=label(obj,0,.121,.163,.425,.127,value+' g',null,ink,.89);
    stamp.rotation.x=-pi/2;
    const id=label(obj,0,0,r+.017,.368,.108,value+' g',null,'white',.96);
    id.geometry=new T.CylinderGeometry(1,1,1,28,1,true,-.184/r,.368/r);
    id.scale.set(r+.017,.108,r+.017);id.position.z=0;
    return {obj,value,home:new T.Vector3(x+tray.position.x,.7165,tray.position.z)};
  });
  return {k,stand,spring,dock,hanger,ruler,zero,tray,masses,knob,screw,blue,brass,ivory,turn,
    polished:[chrome,brass,satin,wireMetal,enamel],
    stretch(y){hanger.position.y=y-TOP;extend(TOP-y-.746);}};
}

// The two end sections change pitch together. Store the endpoint profiles
// in one morph target so dragging never creates a new tube or stretches wire.
function helix(T,k,parent,material){
  const turns=16,steps=turns*56,sides=14;
  function profile(length){
    const pts=[];
    for(let i=0;i<=steps;i++){
      const u=i/steps,a=2*pi*turns*u;
      pts.push(new T.Vector3(.2*Math.cos(a),-.471-length*u,.2*Math.sin(a)));
    }
    const curve=new T.CatmullRomCurve3(pts);
    curve.arcLengthDivisions=steps*2;
    return new T.TubeGeometry(curve,steps,.038,sides,false);
  }
  const rest=TOP-ZERO-.746;
  const g=profile(rest),extended=profile(rest+MM*170);
  for(const attr of ['position','normal'])g.morphAttributes[attr]=[extended.attributes[attr]];
  const coil=k.mesh(parent,g,material);
  return length=>{coil.morphTargetInfluences[0]=(length-rest)/(MM*170);};
}
