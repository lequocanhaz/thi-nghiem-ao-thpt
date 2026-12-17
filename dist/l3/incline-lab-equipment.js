import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI,V=T.Vector3;
const pivotX=3,pivotY=1.55,step=.15;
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

export function equipment(renderer,scene,en=false){
  const {group,paint,flat,box,cyl,ring,mesh,shadow,bolt,panel,label,screen,chrome,gold,dark,navy,white}=labKit(renderer,en);
  const blue=paint(0x065acb,.32,.24),cyan=paint(0x109fee,.26,.25);
  const orange=paint(0xff5e0a,.2,.26),teal=paint(0x008571,.19,.32);
  const metal=paint(0xdceafa,.68,.24),matt=paint(0x9eafc3,.59,.27);
  const rubber=paint(0x192439,.06,.63),wood=paint(0xf7be69,.04,.51);
  const red=flat(0xf53319),mint=flat(0x31ffc9),litLED=flat(0xffef46);
  const list=[],handle=new V(),gateA=new V(),gateB=new V(),block=new V();
  function part(name,home,grip){
    const o=group(scene,...home);
    o.name=name;
    list.push({o,home,grip});
    return o;
  }
  function screw(parent,x,y,z){
    cyl(parent,chrome,x,y,z,.073,.043);
    box(parent,dark,x,y+.022,z,.097,.011,.018).rotation.y=.41;
  }
  function knob(p,x,y,z,r,color){
    cyl(p,chrome,x,y,z,r+.035,.12,'z');
    cyl(p,navy,x,y,z+.095,r,.11,'z');
    cyl(p,color,x,y,z+.245,r,.225,'z');
    for(let j=0;j<18;j++){
      const a=pi*j/9;
      cyl(p,color,x+r*Math.sin(a),y+r*Math.cos(a),z+.222,.026,.22,'z');
    }
    ring(p,chrome,x,y,z+.358,r*.54,.017,true);
    bolt(p,x,y,z+.36);
  }
  function plate(p,x,y,z,w,h,text,bg='#0b3d80',fg='white'){
    return label(p,x,y,z,w,h,text,bg,fg,.81);
  }
  // A wide, level datum. The two shallow channels leave room for the folding brace.
  const base=part('Levelling base',[-6,0,-4.72],[-4.6,.55,1.08]);
  shadow(base,0,0,21.8,4.9);
  for(const x of [-8.16,8.94]){
    box(base,blue,x,.358,0,1.38,.252,3.99,.097);
    for(const s of sides){
      const z=1.61*s;
      shadow(base,x,z,1.72,1.41);
      cyl(base,rubber,x,.077,z,.354,.154);
      cyl(base,chrome,x,.178,z,.264,.059);
      cyl(base,matt,x,.251,z,.128,.137);
      cyl(base,metal,x,.523,z,.211,.078);
      cyl(base,blue,x,.593,z,.244,.113);
      for(let j=0;j<18;j++){
        const a=pi*j/9;
        cyl(base,cyan,x+.241*Math.cos(a),.599,z+.241*Math.sin(a),.015,.088);
      }
      screw(base,x,.658,z);
    }
  }
  box(base,metal,.384,.274,0,18.87,.125,2.319,.036);
  for(const s of sides){
    const z=s*.968;
    box(base,blue,.384,.475,z,18.934,.337,.425,.043);
    box(base,cyan,.384,.343,s*1.184,18.742,.049,.013);
    box(base,chrome,.384,.644,z,18.923,.037,.389);
    for(const x of [-8.606,-7.61,4.57,8.074,9.4])screw(base,x,.67,z);
    cyl(base,chrome,-.8,.48,.561*s,.071,15.95,'x');
    box(base,blue,9,1.116,s*1.299,1.078,1.25,.263,.116);
    cyl(base,metal,9,1.55,s*1.29,.38,.296,'z');
  }
  plate(base,-5.532,.492,1.187,2.847,.269,'QUANH LAB');
  plate(base,-2.145,.492,1.187,2.899,.262,en?'INCLINE    120 cm':'MẶT NGHIÊNG    120 cm');
  for(const x of [-8.54,-7.31,6.29,9.58])bolt(base,x,.471,1.191);
  const level=group(base,4.612,.546,1.444);
  box(level,navy,0,0,0,1.472,.223,.408,.065);
  cyl(level,flat(0xd4fb44),0,.105,.164,.104,1.156,'x');
  for(const s of sides)cyl(level,navy,.188*s,.105,.164,.114,.024,'x');
  mesh(level,new T.SphereGeometry(.082,18,14),white,0,.125,.218).scale.x=1.44;
  box(base,matt,4.612,.417,1.302,1.31,.155,.35);

  const shoe=group(base),brace=group(base);
  box(shoe,blue,0,.051,0,.934,.31,1.353,.068);
  for(const s of sides){
    cyl(shoe,matt,0,.047,s*.57,.145,.855,'x');
    box(shoe,cyan,0,.204,s*.431,.421,.273,.132,.057);
  }
  cyl(shoe,chrome,0,.201,0,.095,1.216,'z');
  const barLength=13.1;
  const upper=group(base);
  cyl(upper,matt,0,0,0,.095,1.253,'z');
  for(const s of sides){
    box(upper,blue,0,.039,s*.44,.398,.287,.174,.042);
    cyl(upper,chrome,0,0,s*.578,.132,.069,'z');
  }
  box(brace,metal,barLength/2,0,0,barLength,.219,.509,.06);
  box(brace,navy,barLength/2,0,.257,barLength-.632,.084,.01);
  for(const x of [0,barLength]){
    cyl(brace,blue,x,0,0,.18,.565,'z');
    cyl(brace,chrome,x,0,0,.098,.61,'z');
  }
  function support(degrees){
    const a=degrees*pi/180,c=Math.cos(a),s=Math.sin(a);
    const x=9-16.73*c-.887*s,y=pivotY+16.73*s-.887*c;
    const endY=.651,dx=Math.sqrt(Math.max(0,barLength**2-(y-endY)**2));
    upper.position.set(x,y,0);
    upper.rotation.z=-a;
    brace.position.set(x,y,0);
    brace.rotation.z=Math.atan2(endY-y,dx);
    shoe.position.set(x+dx,endY-.201,0);
  }
  // The engraved sector and pointer share exactly the same axis as the ramp.
  // Keep the sector behind the rear gate clamp even at the 95 cm stop.
  const scale=group(base,9,pivotY,-1.857);
  cyl(base,chrome,9,pivotY,-1.611,.136,.4,'z');
  const shape=new T.Shape();
  const radius=3.426,low=-.062,high=.885;
  shape.moveTo(0,0);
  shape.lineTo(-radius*Math.cos(low),radius*Math.sin(low));
  shape.absarc(0,0,radius,pi-low,pi-high,true);
  shape.lineTo(0,0);
  const sector=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false,curveSegments:70});
  mesh(scale,sector,matt,0,0,0);
  const arc=panel(scale,-1.749,1.239,.079,3.60,3.13,1250,1088,true);
  arc.update((g,w,h)=>{
    g.translate(3.549*w/3.60,(1.239+3.13/2)*h/3.13);
    g.scale(w/3.60,h/3.13);
    g.beginPath();g.moveTo(0,0);g.arc(0,0,radius-.042,pi+low,pi+high);
    g.closePath();g.fillStyle='#fffbe6';g.fill();
    g.lineWidth=.021;g.strokeStyle='#335285';g.stroke();
    for(let i=0;i<=45;i++){
      const a=i*pi/180,major=i%5===0;
      g.save();g.rotate(a);
      g.fillStyle=i%15===0?'#c9350c':'#123b70';
      g.fillRect(-radius+.064,-(major?.021:.012),major?.235:.117,major?.042:.024);
      if(major){
        g.textAlign='center';g.textBaseline='middle';g.scale(.001,.001);g.font='bold 174px Arial';
        g.fillText(String(i),-2985,0,303);
      }
      g.restore();
    }
  });
  const needle=group(scale,0,0,.1);
  box(needle,red,-1.667,0,0,3.334,.046,.022);
  cyl(needle,gold,0,0,.044,.182,.116,'z');
  knob(base,9,1.55,1.507,.259,blue);
  box(base,navy,7.665,.625,1.372,1.428,.692,.451,.079);
  const angleText=screen(base,7.665,.625,1.596,1.226,.521,'#adf6ff','#0d3157');
  batch(base,[shoe,brace,upper,needle]);

  // Coordinates along the upper face are measured from the high end.
  const rail=part('Inclined rail',[3,.781,3.267],[-10.47,-.31,1.031]);
  box(rail,blue,-9,-.473,0,18,.617,2.046,.074);
  box(rail,metal,-9,-.106,0,18,.171,2.081,.038);
  box(rail,matt,-9,-.026,0,18,.052,1.86,.019);
  for(const z of [-.953,.953]){
    box(rail,chrome,-9,.013,z,17.976,.102,.108);
    box(rail,navy,-9,-.669,1.082*z,17.871,.075,.015);
    box(rail,cyan,-9,-.758,1.076*z,17.862,.021,.016);
  }
  const strip=panel(rail,-9,-.334,1.048,18,.553,4096,130);
  strip.update((g,w,h)=>{
    g.fillStyle='#fffce9';g.fillRect(0,0,w,h);
    g.font='bold 65px Arial';g.textBaseline='middle';g.textAlign='center';
    for(let i=0;i<=240;i++){
      const major=i%10===0,x=i*w/240;
      g.fillStyle=i%20===0?'#004092':'#1c2c49';
      g.fillRect(x-1.5,0,major?4:3,major?49:i%2?17:30);
      if(major)g.fillText(String(i/2),Math.max(28,Math.min(w-59,x)),88,130);
    }
    g.fillStyle='#e54f09';g.fillRect(.1*w-3,0,6,67);
    g.fillText('cm',.1*w,91,67);
  });
  for(const x of [-17.73,-.216]){
    box(rail,blue,x,.264,0,.285,.703,2.01,.056);
    for(const z of sides)screw(rail,x,.629,z*.75);
  }
  // The 14 cm block contacts the bumper when its centre reaches 105 cm.
  box(rail,navy,-.923,.26,0,.298,.535,1.757,.055);
  box(rail,rubber,-1.136,.283,0,.128,.466,1.743,.041);
  for(const z of sides)screw(rail,-.911,.529,z*.571);
  for(const z of sides){
    cyl(rail,metal,-17.76,.59,.871*z,.264,.458,'z');
    box(rail,blue,-17.76,.373,.983*z,.449,.51,.147,.07);
  }
  cyl(rail,chrome,-17.76,.59,0,.146,2.321,'z');
  knob(rail,-17.76,.59,1.183,.319,orange);
  cyl(rail,orange,-17.76,.59,-1.181,.234,.187,'z');
  batch(rail);

  // Each wireless gate is a cantilever clamped to the back edge.
  // The beam clears even the heaviest load. Only the thin flag crosses it.
  const lamps=[];
  function makeGate(i){
    const color=i?teal:blue,letter=i?'B':'A';
    const p=part('Photogate '+letter,[-9.15+i*3.58,.698,6.013],[0,2.13,1.44]);
    box(p,matt,0,-.405,-1.253,.91,.586,.454,.074);
    box(p,color,0,-.345,-1.283,.725,.475,.481,.083);
    cyl(p,navy,0,.832,-1.269,.154,1.954);
    cyl(p,chrome,0,1.038,-1.269,.104,2.211);
    box(p,color,0,2.122,-1.214,.725,.846,.627,.094);
    box(p,color,0,2.782,0,.531,.306,2.827,.078);
    box(p,metal,0,2.913,0,.411,.091,2.821,.043);
    for(const z of [-1.188,1.188]){
      box(p,color,0,2.526,z,.532,.453,.41,.05);
      screw(p,0,2.979,z);
      const sign=Math.sign(z);
      cyl(p,metal,0,2.13,.873*sign,.147,.211,'z');
      cyl(p,dark,0,2.13,.767*sign,.115,.107,'z');
      cyl(p,red,0,2.13,.71*sign,.062,.022,'z');
    }
    box(p,color,0,2.125,1.145,1.064,.896,.549,.147);
    box(p,navy,0,2.13,1.411,.859,.763,.066,.054);
    plate(p,-.079,2.13,1.451,.595,.723,letter,i?'#007360':'#004faf');
    cyl(p,chrome,.332,2.13,1.445,.094,.02,'z');
    lamps.push(cyl(p,mint,.332,2.13,1.459,.066,.012,'z'));
    cyl(p,flat(0xff1b1b,{opacity:.49,transparent:true,depthWrite:false}),0,2.13,0,.016,1.404,'z').castShadow=false;
    for(const x of [-.29,.29])bolt(p,x,2.392,-.891);
    box(p,color,0,.116,-1.144,.428,.23,.517,.036);
    batch(p,[lamps[i]]);
    return p;
  }
  const a=makeGate(0),b=makeGate(1);
  const load=part('Sliding friction block',[-13.17,0,5.87],[0,.45,.751]);
  box(load,rubber,0,.051,0,2.10,.102,1.421,.025);
  box(load,wood,0,.438,0,2.1,.683,1.48,.049);
  // Deliberately deterministic beech growth lines on all four vertical faces.
  const grain=panel(load,0,.436,.744,2.033,.634,1024,319);
  grain.update((g,w,h)=>{
    g.fillStyle='#edaa58';g.fillRect(0,0,w,h);
    for(let j=0;j<95;j++){
      g.strokeStyle=j%3?'#a358242b':'#ffe9b153';
      g.lineWidth=1.5+Math.sin(j*2.77);
      g.beginPath();
      for(let x=0;x<=w;x+=5){
        const y=(j-2)*3.63+Math.sin(x*.011+j*.08)*5+Math.sin(j*10+x*.005)*3;
        g.lineTo(x,y);
      }
      g.stroke();
    }
  });
  const back=grain.face.clone();back.position.z=-.744;back.rotation.y=pi;load.add(back);
  for(const d of sides){
    const side=grain.face.clone();
    side.position.set(d*1.051,.436,0);side.rotation.y=d*pi/2;side.scale.x=1.404;load.add(side);
  }
  box(load,orange,0,.774,0,2.076,.104,1.451,.043);
  box(load,matt,0,.832,0,1.731,.068,1.17);
  const massText=screen(load,0,.45,.748,1.115,.409,'#ffffff','#103458');
  for(const x of [-.858,.858])bolt(load,x,.46,.746);
  for(const d of sides)screw(load,.717*d,.879,.212);
  const plates=[];
  for(let i=0;i<4;i++){
    const p=group(load,0,.95+i*.181,.075);
    cyl(p,i%2?metal:gold,0,0,0,.497,.171);
    ring(p,chrome,0,.048,0,.491,.012);
    plates.push(p);
  }
  cyl(load,chrome,0,1.232,.075,.073,.748);
  cyl(load,navy,0,1.612,.075,.121,.073);
  box(load,matt,0,1.204,-.585,.105,.881,.091);
  box(load,dark,0,2.026,-.397,.048,.737,.464,.012);
  box(load,orange,0,2.417,-.397,.065,.048,.479);
  batch(load,plates);

  let mass=null,lastAngle=null;
  function update(s,f,lit=[]){
    const aRad=s.angle*pi/180,cs=Math.cos(aRad),sn=Math.sin(aRad);
    base.position.set(-6,0,0);
    support(s.angle);
    needle.rotation.z=-aRad;
    if(s.angle!==lastAngle){
      angleText(s.angle+'°');
      lastAngle=s.angle;
    }
    function onRay(o,cm,marker,local){
      const v=(cm-120)*step;
      o.position.set(pivotX+v*cs,pivotY-v*sn,0);
      o.rotation.z=-aRad;
      const [x,y,z]=local;
      marker.set(o.position.x+x*cs+y*sn,o.position.y-x*sn+y*cs,z);
    }
    onRay(rail,120,handle,[-17.76,.59,1.56]);
    onRay(a,s.gateA,gateA,list[2].grip);
    onRay(b,s.gateB,gateB,list[3].grip);
    // Unclip B before two gate housings could occupy the same slot.
    const lift=3.89*(1-T.MathUtils.smoothstep(Math.abs(s.gateB-s.gateA),7,10));
    for(const v of [b.position,gateB]){v.x+=lift*sn;v.y+=lift*cs}
    onRay(load,f.x*100,block,list[4].grip);
    for(let i=0;i<2;i++)lamps[i].material=lit[i]?litLED:mint;
    if(s.massG!==mass){
      mass=s.massG;
      massText(mass+' g');
      plates.forEach((p,i)=>{
        const fraction=T.MathUtils.clamp(mass/100-1-i,0,1);
        p.visible=fraction>0;p.scale.y=fraction;p.position.y=.866+(i+.5*fraction)*.181;
      });
    }
  }
  return {list,update,handle,gateA,gateB,block,support};
}
