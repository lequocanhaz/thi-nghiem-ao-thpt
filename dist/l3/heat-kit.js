import * as T from '../vendor/three.module.min.js';

const pi=Math.PI;
export function labKit(renderer,en){
  const paint=(color,metalness=.18,roughness=.34,extra={})=>
    new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const flat=(color,opts={})=>new T.MeshBasicMaterial({color,toneMapped:false,...opts});
  const navy=paint(0x102f57),blue=paint(0x0661bc,.33,.25),dark=paint(0x172635,.15,.55),
    silver=paint(0xb2c6dc,.73,.29),chrome=paint(0xf4faff,.91,.18),gold=paint(0xf7b842,.69,.26),
    white=paint(0xf5f9ff),red=paint(0xe32b25,.16,.28),teal=paint(0x008d95),orange=paint(0xfd7106),
    mint=flat(0x46ffd6),ink=flat(0x103259);
  const fluid=paint(0x008eea,.05,.23,{transparent:true,opacity:.54,depthWrite:false}),
    glass=paint(0xb9ecff,.09,.14,{transparent:true,opacity:.145,depthWrite:false,side:T.DoubleSide}),
    rim=paint(0x94d7ee,.23,.14,{transparent:true,opacity:.84,depthWrite:false}),
    frost=paint(0xc1eaff,.14,.18,{transparent:true,opacity:.89,depthWrite:false});
  const square=new T.PlaneGeometry(),circle=new T.CylinderGeometry(1,1,1,48);
  const cache=new Map();
  function group(parent,x=0,y=0,z=0) {
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  }
  function mesh(p,geometry,mat,x=0,y=0,z=0,shadow=!mat.transparent){
    const o=new T.Mesh(geometry,mat);
    o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=shadow;p.add(o);return o;
  }
  // Round the perimeters without subdividing large flat faces.
  function box(p,m,x,y,z,w,h,d,r=.045){
    r=Math.min(r,w*.475,h*.475,d*.475);
    const key=[w,h,d,r].join('/');
    if(!cache.has(key)){
      const g=new T.BoxGeometry(w,h,d,5,5,5),{position:a,normal:n}=g.attributes;
      const point=new T.Vector3(),core=new T.Vector3(),b=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=b.clone().negate();
      for(let j=0;j<a.count;j++){
        point.fromBufferAttribute(a,j);
        for(const axis of ['x','y','z']){
          const u=point[axis]/(b[axis]+r);
          point[axis]=Math.sign(u)*(b[axis]+r*(5*Math.abs(u)-1)/4);
        }
        core.copy(point).clamp(lo,b);point.sub(core).normalize();core.addScaledVector(point,r);
        a.setXYZ(j,core.x,core.y,core.z);n.setXYZ(j,point.x,point.y,point.z);
      }
      cache.set(key,g);
    }
    return mesh(p,cache.get(key),m,x,y,z);
  }
  function cyl(p,m,x,y,z,r,h,axis='y'){
    const o=mesh(p,circle,m,x,y,z);o.scale.set(r,h,r);
    if(axis==='z')o.rotation.x=pi/2;
    if(axis==='x')o.rotation.z=pi/2;
    return o;
  }
  function ring(p,m,x,y,z,r,t,front=false){
    const key='ring'+r+'/'+t;
    if(!cache.has(key))cache.set(key,new T.TorusGeometry(r,t,8,56));
    const o=mesh(p,cache.get(key),m,x,y,z,false);
    if(!front)o.rotation.x=pi/2;
    return o;
  }
  function shell(p,m,x,y,z,r,R,h){
    const o=mesh(p,new T.CylinderGeometry(r,R,h,56,1,true),m,x,y,z);
    o.renderOrder=3;return o;
  }
  function wire(p,m,pts,r=.034,segments=40){
    const curve=new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)));
    return mesh(p,new T.TubeGeometry(curve,segments,r,10,false),m);
  }
  function panel(p,x,y,z,w,h,W=768,H=Math.round(W*h/w),transparent=false){
    const tex=document.createElement('canvas');tex.width=W;tex.height=H;
    const ctx=tex.getContext('2d'),map=new T.CanvasTexture(tex);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const face=mesh(p,square,flat(0xffffff,{map,transparent,depthWrite:!transparent}),x,y,z,false);
    face.scale.set(w,h,1);face.renderOrder=5;
    const update=fn=>{ctx.clearRect(0,0,W,H);ctx.save();fn(ctx,W,H);ctx.restore();map.needsUpdate=true};
    return {face,update};
  }
  function text(g,s,x,y,h,fill,w){
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=fill;
    g.font='bold '+h+'px "Be Vietnam Pro",Arial,sans-serif';g.fillText(s,x,y,w);
  }
  function label(p,x,y,z,w,h,s,bg='#0b3772',color='white',size=.71){
    const a=panel(p,x,y,z,w,h,512,undefined,!bg);
    a.update((g,W,H)=>{
      if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}
      text(g,s,W/2,H*.52,H*size,color,W*.94);
    });
    return a.face;
  }
  function screen(p,x,y,z,w,h,fg='#063458',bg='#d4f5dc'){
    box(p,dark,x,y,z,w+.105,h+.102,.078,.04);
    const a=panel(p,x,y,z+.043,w,h,512);
    let last;
    return s=>{
      if(s===last)return;last=s;
      a.update((g,W,H)=>{
        const c=g.createLinearGradient(0,0,0,H);
        c.addColorStop(0,bg);c.addColorStop(1,bg+'ed');
        g.fillStyle=c;g.fillRect(0,0,W,H);
        text(g,s,W/2,H*.53,H*.79,fg,W*.94);
      });
    };
  }
  function bolt(p,x,y,z){
    cyl(p,chrome,x,y,z,.052,.035,'z');
    box(p,dark,x,y,z+.022,.056,.011,.008).rotation.z=.74;
  }
  function socket(p,x,y,z,plus){
    const base=group(p,x,y,z),color=plus?red:dark;
    cyl(base,silver,0,0,.019,.159,.05,'z');
    cyl(base,color,0,0,.105,.143,.168,'z');
    ring(base,color,0,0,.18,.112,.029,true);
    cyl(base,gold,0,0,.186,.083,.021,'z');
    cyl(base,dark,0,0,.20,.060,.015,'z');
    return base;
  }
  function plug(p,m,x,y,z){
    cyl(p,m,x,y,z+.075,.090,.22,'z');
    for(let i=0;i<3;i++)ring(p,m,x,y,z+.103+.035*i,.089,.011,true);
    cyl(p,m,x,y,z+.215,.065,.11,'z');
  }
  function foot(p,x,z){
    cyl(p,dark,x,.082,z,.149,.164);cyl(p,silver,x,.145,z,.164,.05);
  }
  const shadeMap=document.createElement('canvas');shadeMap.width=shadeMap.height=128;
  const g=shadeMap.getContext('2d'),ao=g.createRadialGradient(64,64,1,64,64,63);
  ao.addColorStop(0,'#092449bb');ao.addColorStop(.53,'#12254272');ao.addColorStop(1,'#0f265100');
  g.fillStyle=ao;g.fillRect(0,0,128,128);
  const shade=flat(0xffffff,{map:new T.CanvasTexture(shadeMap),transparent:true,depthWrite:false,opacity:.68});
  function shadow(p,x,z,w,d){
    const o=mesh(p,square,shade,x,.009,z,false);o.rotation.x=-pi/2;o.scale.set(w,d,1);return o;
  }
  function supply(root){
    const p=group(root,-5,0,-.42);
    shadow(p,0,0,4.9,3.95);
    for(const x of [-1.17,1.17])for(const z of [-.82,.82])foot(p,x,z);
    box(p,blue,0,1.52,0,3.14,2.76,2.53,.175);
    box(p,silver,0,1.52,1.23,3.07,2.68,.22,.105);
    box(p,white,0,1.52,1.326,2.988,2.61,.1,.079);
    for(const x of [-1.37,1.37]){
      for(const y of [.355,2.67])bolt(p,x,y,1.39);
      for(let i=0;i<10;i++)box(p,navy,Math.sign(x)*1.57,1.83,.67-i*.159,.01,1.165,.062);
    }
    label(p,0,2.58,1.386,2.46,.22,en?'QUANH  /  DC SUPPLY':'QUANH  /  NGUỒN ĐIỆN',null,'#073674');
    const volts=screen(p,-.39,2.09,1.4,1.64,.49,'#85ffbb','#04162a');
    const knob=group(p,.795,1.872,1.42);
    cyl(knob,navy,0,0,.122,.365,.233,'z');
    cyl(knob,silver,0,0,.262,.336,.09,'z');
    cyl(knob,chrome,0,0,.319,.29,.035,'z');
    const mark=group(knob,0,0,.342);
    box(mark,blue,0,.185,0,.042,.209,.012);
    for(let j=-8;j<=8;j++){
      const a=j*.294;
      box(knob,ink,Math.sin(a)*.445,Math.cos(a)*.445,-.022,.019,j%4===0?.115:.065,.015).rotation.z=-a;
    }
    const sw=group(p,-.862,.955,1.41);
    box(sw,navy,0,0,0,.615,.804,.14,.072);
    box(sw,red,0,0,.079,.475,.682,.145,.069);
    label(sw,0,.047,.155,.325,.369,'I / O',null,'white');
    const led=cyl(sw,teal,0,-.196,.162,.059,.018,'z');
    label(p,.53,1.24,1.39,1.115,.19,en?'OUTPUT':'NGÕ RA',null,'#153b5c');
    const pos=socket(p,.146,.899,1.396,true),neg=socket(p,.941,.899,1.396,false);
    label(p,.146,.551,1.39,.293,.263,'+',null,'#ce2e27',.94);
    label(p,.941,.551,1.39,.293,.263,'−',null,'#101c35',.94);
    for(let i=-1;i<=1;i++)box(p,silver,i*.37,2.896,-.08,.22,.024,1.05);
    wire(p,navy,[[-1,2.83,-.08],[-.91,3.198,-.08],[-.65,3.253,-.08],[.65,3.253,-.08],[.91,3.198,-.08],[1,2.83,-.08]],.083);
    return {p,pos,neg,sw,update(s,on){
      led.material=on?mint:dark;
      volts(on?(Math.sqrt(s.power*6)).toFixed(1).replace('.',en?'.':',')+' V':'OFF');
      mark.rotation.z=2.36-(s.power-12)*4.72/48;
    }};
  }
  function meter(root){
    const p=group(root,-1.76,0,.62);
    shadow(p,0,.07,4.06,3.45);
    for(const x of [-.978,.978])for(const z of [-.65,.65])foot(p,x,z);
    box(p,navy,0,1.227,0,2.88,2.224,1.837,.143);
    box(p,blue,0,1.234,.896,2.83,2.208,.22,.095);
    box(p,white,0,1.24,1.011,2.68,2.084,.075,.05);
    label(p,0,2.078,1.065,2.26,.219,en?'WATTMETER  /  TIMER':'OÁT KẾ  /  ĐỒNG HỒ',null,'#073674');
    const display=panel(p,0,1.53,1.07,2.36,.807,672,236);
    for(const x of [-1.233,1.233])for(const y of [.345,2.137])bolt(p,x,y,1.062);
    const sockets=[-.948,-.454,.454,.948].map((x,i)=>socket(p,x,.599,1.066,i%2===0));
    for(const i of [-1,1]){
      label(p,i*.711,.937,1.059,.94,.197,i<0?'+  IN  −':'+ OUT −',null,'#0d3753');
      for(let j=0;j<5;j++)box(p,blue,i*1.44,1.35,.46-.232*j,.015,.814,.091);
    }
    let last;
    function update(power,t,energy){
      const key=[power,Math.round(t*10),energy].join('/');
      if(last===key)return;last=key;
      display.update((g,W,H)=>{
        g.fillStyle='#051b30';g.fillRect(0,0,W,H);
        text(g,power+' W',W*.234,H*.34,H*.49,'#66ffe0',W*.437);
        text(g,fmt(Math.round(t*10)/10)+' s',W*.728,H*.34,H*.442,'#fff5be',W*.494);
        g.fillStyle='#316274';g.fillRect(25,H*.632,W-50,2);
        text(g,fmt(energy)+' J',W*.5,H*.821,H*.303,'#f8fcff',W*.84);
      });
    }
    return {p,sockets,update};
  }

  const fmt=(value,n=1)=>value.toFixed(n).replace('.',en?'.':',');
  function balance(root,x,id){
    const p=group(root,x,0,0);
    shadow(p,0,.12,4.45,4.77);
    for(const i of [-1,1])for(const j of [-1,1])foot(p,i*1.25,j*1.34);
    box(p,navy,0,.286,0,3.25,.29,3.61,.123);
    box(p,white,0,.505,0,3.25,.468,3.61,.156);
    cyl(p,navy,0,.74,-.12,1.393,.094);
    cyl(p,silver,0,.83,-.12,1.331,.116);
    ring(p,chrome,0,.883,-.12,1.30,.023);
    const face=group(p,0,.535,1.76);
    face.rotation.x=-.355;
    box(face,blue,0,0,0,3.098,.655,.258,.107);
    const mass=screen(face,-.195,0,.134,1.586,.406);
    const tare=group(face,1.08,0,.14);
    box(tare,orange,0,0,.035,.653,.381,.119,.058);
    label(tare,0,0,.099,.599,.231,en?'TARE':'TRỪ BÌ',null,'#3a1a04');
    const ident=label(face,-1.248,0,.134,.36,.289,id,'#114c87','white',.93);
    return {p,tare,ident,weigh(g){mass(fmt(g)+' g')}};
  }
  function graduated(p,r,height,count,step,base=0){
    const ink=flat(0x134976);
    for(let i=1;i<=count;i++){
      const major=i%5===0,y=base+i*height/count;
      box(p,ink,.25,y,r+.013,major?.315:.152,.018,.015);
      if(major)label(p,.579,y,r-.07,.295,.152,String(step*i),null,'#113d6a',.97).rotation.y=.49;
    }
  }
  function crystals(p,r,y,ng){
    const chunk=group(p,0,y,0);
    for(let j=0;j<ng;j++){
      const a=j*2.399,t=Math.sqrt((j+.5)/ng),d=r*(.268+.061*Math.sin(3*j));
      const b=box(chunk,frost,r*t*Math.sin(a),.11+.16*Math.cos(j*5.5),r*t*Math.cos(a),1.31*d,d,d,.049);
      b.rotation.set(.36*Math.cos(a),a,.48*Math.sin(a));
    }
    return chunk;
  }
  function jug(root){
    const p=group(root,5.48,0,1.25);
    shadow(p,0,0,3.15,2.85);
    cyl(p,rim,0,.068,0,.847,.122);
    shell(p,glass,0,1.105,0,.875,.847,2.112);
    ring(p,rim,0,2.161,0,.887,.039);
    wire(p,rim,[[.834,1.84,0],[1.347,1.806,0],[1.465,1.314,0],[1.295,.583,0],[.832,.503,0]],.071);
    wire(p,rim,[[-.73,2.161,.486],[-1.132,2.191,0],[-.73,2.161,-.486]],.043);
    const liquid=cyl(p,fluid,0,1,0,.825,1.673);
    const stream=cyl(root,fluid,0,0,0,.075,1);
    stream.visible=false;
    graduated(p,.863,1.68,20,20,.132);
    label(p,-.336,1.853,.823,.548,.259,'mL',null,'#103764').rotation.y=-.376;
    return {p,liquid,stream};
  }
  function bath(root){
    const p=group(root,0,.89,0);
    cyl(p,navy,0,.079,0,1.219,.158);
    cyl(p,blue,0,.226,0,1.204,.168);
    cyl(p,silver,0,.334,0,1.157,.092);
    shell(p,glass,0,1.372,0,1.128,1.128,2.027);
    shell(p,glass,0,1.372,0,1.032,1.032,2.027);
    for(const x of [-1,1]){
      cyl(p,silver,1.121*x,1.371,0,.068,2.029);
      box(p,blue,x*1.211,1.643,0,.196,.358,.508);
    }
    ring(p,chrome,0,2.36,0,1.125,.077);
    const lid=group(p);
    cyl(lid,blue,0,2.468,0,1.233,.176);
    cyl(lid,navy,0,2.583,0,1.17,.064);
    cyl(lid,silver,0,2.641,0,1.048,.071);
    for(const [x,z] of [[-.464,0],[.38,.227],[.763,-.37]]){
      cyl(lid,dark,x,2.683,z,.157,.069);
      ring(lid,chrome,x,2.704,z,.158,.025);
    }
    label(lid,0,2.47,1.234,1.208,.155,'QUANH  /  CAL',null);
    const liquid=cyl(p,fluid,0,1.182,0,.991,1.592);
    const ice=crystals(p,.79,1.48,25);
    graduated(p,1.129,1.704,15,20,.39);
    return {p,liquid,ice,lid};
  }

  // Open, foam-jacketed calorimeter. The cutaway exposes the heater,
  // thermometer tip and liquid level while the rim remains continuous.
  function boiler(root){
    const p=group(root,0,.89,0),lid=group(p);
    const yellow=paint(0xffbd18,.095,.4),rubber=paint(0x283859,.11,.65);
    cyl(p,rubber,0,.07,0,1.229,.14);
    cyl(p,yellow,0,.235,0,1.249,.202);
    cyl(p,silver,0,.343,0,1.116,.102);
    const foam=yellow.clone();
    foam.side=T.DoubleSide;
    const wedge=(m,r,h,y)=>mesh(p,new T.CylinderGeometry(r,r,h,72,1,true,1.014,2*pi-2.028),m,0,y,0);
    wedge(foam,1.225,2.09,1.342);
    wedge(paint(0xffe9b2,.1,.5,{side:T.DoubleSide}),1.059,2.09,1.342);
    for(const sign of [-1,1]){
      const side=group(p);
      side.rotation.y=sign*1.014;
      box(side,yellow,0,1.34,1.145,.067,2.089,.203,.028);
      box(side,white,0,1.34,1.049,.034,2.05,.035);
      box(p,navy,sign*1.19,1.68,0,.167,.579,.454,.071);
      for(const y of [1.485,1.855])bolt(p,sign*1.19,y,.246);
    }
    for(let i=0;i<25;i++){
      const a=1.13+(2*pi-2.26)*i/24;
      cyl(p,yellow,Math.sin(a)*1.226,1.335,Math.cos(a)*1.226,.015,1.89);
    }
    const window=shell(p,glass,0,1.334,0,1.037,1.037,1.95);
    window.renderOrder=2;
    for(const y of [.327,2.291])ring(p,white,0,y,0,1.19,.049);
    ring(p,yellow,0,2.361,0,1.161,.096);
    ring(p,chrome,0,2.411,0,1.033,.048);
    label(p,0,.215,1.248,1.126,.147,'QUANH LAB','#ffcc39','#0e2f54',.87);
    // The crossbar sits across the back, never sealing the vessel.
    box(lid,navy,0,2.517,-.471,2.287,.107,.245,.041);
    for(const x of [-1.023,1.023]){
      box(lid,silver,x,2.461,-.471,.211,.186,.297,.032);
      bolt(lid,x,2.473,-.31);
    }
    box(lid,navy,-.464,2.56,-.186,.896,.16,.62,.055);
    box(lid,teal,.495,2.562,-.089,.297,.147,.996,.052);
    cyl(lid,chrome,.495,2.629,.227,.153,.15);
    const liquid=cyl(p,fluid,0,1,0,.989,1);
    graduated(p,1.037,1.704,15,20,.39);
    const surface=ring(p,rim,0,1,0,.965,.022);
    const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,9,7),
      paint(0xe1faff,.17,.12,{transparent:true,opacity:.84,depthWrite:false}),66);
    bubbles.frustumCulled=false;bubbles.renderOrder=1;
    bubbles.instanceMatrix.setUsage(T.DynamicDrawUsage);p.add(bubbles);
    const pose=new T.Object3D();
    const mist=group(p);
    const tex=document.createElement('canvas');tex.width=tex.height=128;
    const ctx=tex.getContext('2d');
    const gradient=ctx.createRadialGradient(64,64,0,64,64,62);
    gradient.addColorStop(0,'#ffffffea');gradient.addColorStop(.54,'#e3f9ff69');gradient.addColorStop(1,'#bfe2ff00');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
    for(let i=0;i<36;i++){
      const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
      sprite.renderOrder=4;mist.add(sprite);
    }
    function boiling(h,seconds,power){
      surface.visible=h>0;surface.position.y=.39+h;
      bubbles.visible=mist.visible=seconds!=null&&h>0;
      if(!mist.visible)return;
      const intensity=power/60;
      bubbles.count=Math.floor(20+46*intensity);
      for(let i=0;i<bubbles.count;i++){
        const u=(i*.618034+seconds*(.67+.05*(i%7)))%1;
        const a=i*2.46+.35*Math.sin(seconds+i);
        const radial=(.124+.038*(i%10))*(1+u*.61);
        pose.position.set(-.403+.351*u+Math.cos(a)*radial,.452+(h-.115)*u,Math.sin(a)*radial);
        pose.scale.setScalar((.012+.005*(i%6))*(.74+.66*u));
        pose.updateMatrix();bubbles.setMatrixAt(i,pose.matrix);
      }
      bubbles.instanceMatrix.needsUpdate=true;
      mist.children.forEach((s,i)=>{
        const u=(i*.618034+seconds*(.36+.024*(i%5)))%1;
        const a=i*.877+u*3.58;
        const x=-.065-1.34*u+Math.sin(a)*(.255+.205*u);
        s.position.set(x,2.233+2.603*u,.135+.346*Math.cos(a));
        s.scale.set(.316+.864*u,.502+.938*u,1);
        s.material.opacity=(.194+.222*intensity)*Math.sin(pi*u)*(1-u*.4);
      });
    }
    return {p,lid,liquid,boiling};
  }
  // A tabletop monitor shows calculated balance readings only up to the
  // current clock time. It is independent of the manually recorded notebook.
  function massMonitor(root){
    const p=group(root,5.233,0,-1.641);
    box(p,navy,0,.137,0,2.68,.218,1.311,.104);shadow(p,0,0,3.76,2.39);
    cyl(p,chrome,0,1.738,0,.142,3.042);
    cyl(p,teal,0,.39,0,.202,.314);
    const head=group(p,0,3.483,0);
    head.rotation.y=-.125;
    box(head,navy,0,0,0,3.645,2.646,.269,.126);
    box(head,silver,0,0,.094,3.531,2.524,.122,.055);
    const screen=panel(head,0,0,.165,3.39,2.386,1017,716);
    let last;
    function update(s,r){
      const key=[s.mass,s.duration,s.power,r.remaining,Math.floor(r.dt),r.t>=r.boil].join('/');
      if(key===last)return;last=key;
      screen.update((g,W,H)=>{
        const navy='#092c56',teal='#007c84';
        g.fillStyle='#f8fcff';g.fillRect(0,0,W,H);
        g.fillStyle=navy;g.fillRect(0,0,W,141);
        text(g,en?'WATER MASS':'KHỐI LƯỢNG NƯỚC',W/2,74,68,'#ffffff',W-94);
        const x=216,y=243,w=721,h=330;
        const range=Math.ceil(s.power*s.duration/2260/2)*2;
        for(let i=0;i<=2;i++){
          g.strokeStyle='#bfd6e4';g.lineWidth=4;
          g.beginPath();g.moveTo(x,y+i*h/2);g.lineTo(x+w,y+i*h/2);g.stroke();
          g.beginPath();g.moveTo(x+i*w/2,y);g.lineTo(x+i*w/2,y+h);g.stroke();
          text(g,fmt(s.mass-i*range/2,0),108,y+i*h/2,60,navy,174);
          text(g,String(s.duration*i/2),x+i*w/2,y+h+63,54,navy,141);
        }
        text(g,'m (g)',104,180,48,teal,183);
        text(g,'t (s)',779,644,51,teal,138);
        if(r.t<r.boil)return;
        g.strokeStyle=teal;g.lineWidth=10;g.lineJoin='round';g.beginPath();
        // Draw the measured 0.1 g steps; do not extrapolate future values.
        const px=x+w*r.dt/s.duration,py=y+h*r.loss/range;
        g.moveTo(x,y);
        for(let i=1;i<=Math.round(10*r.loss);i++){
          const tx=Math.min(px,x+w*((i-.5)*226)/s.power/s.duration);
          g.lineTo(tx,y+h*(i-1)/(range*10));g.lineTo(tx,y+h*i/(range*10));
        }
        g.lineTo(px,py);g.stroke();
        g.fillStyle='#ff630c';g.beginPath();g.arc(px,py,21,0,pi*2);g.fill();
      });
    }
    return {p,update};
  }

  function tools(root,vapor=false){
    const probe=group(root);
    cyl(probe,silver,0,-1.091,0,.05,2.974);
    cyl(probe,dark,0,-2.549,0,.063,.164);
    cyl(probe,teal,0,.133,0,.124,.482);
    box(probe,teal,0,.663,0,1.872,.943,.427,.186);
    box(probe,white,0,.663,.178,1.776,.829,.15,.069);
    const temp=screen(probe,0,.731,.257,1.536,.459,'#012c41','#ddffdd');
    label(probe,0,.362,.258,1.34,.144,'PT100   •   0.01 °C',null,'#003959');
    const stir=group(root);
    cyl(stir,chrome,0,-1.032,0,.048,2.48);
    cyl(stir,orange,0,.123,0,.139,.413);
    cyl(stir,navy,0,.343,0,.157,.088);
    box(stir,white,0,-2.247,0,.646,.196,.09);
    box(stir,teal,0,-2.092,0,.091,.158,.625);
    box(stir,orange,.191,.355,0,.489,.115,.123);
    const heater=group(root);
    const rest=group(root,-1.645,0,-1.671);
    cyl(rest,blue,0,.113,0,.691,.226);
    for(const x of [-.419,.419])cyl(rest,chrome,x,1.327,0,.059,2.234);
    box(rest,blue,0,2.401,0,1.182,.161,.531);
    const coil=group(heater);
    const helix=[[-.304,0,0],[-.304,-1.085,0]];
    for(let j=0;j<=96;j++){
      const a=pi*j/(vapor?16:12);
      helix.push([-.255*Math.cos(a),vapor?-1.525-.195*j/96:-1.419-.32*j/96,.255*Math.sin(a)]);
    }
    helix.push([-.012,-1.768,.01],[.074,-1.692,0],[.076,-.94,0],[.304,-.81,0],[.304,0,0]);
    wire(coil,paint(0xe76b29,.66,.248),helix,vapor?.029:.048,134);
    box(heater,navy,0,.079,0,1.042,.285,.572,.081);
    const pos=socket(heater,-.265,.113,.291,true),neg=socket(heater,.265,.113,.291,false);
    return {probe,stir,heater,coil,pos,neg,temp,rest};
  }
  function funnel(root,x,id){
    const p=group(root,x,0,0),m=id==='A'?blue:teal;
    const stand=group(p,1.315,0,-2.03);
    cyl(stand,navy,0,.085,0,.455,.17);
    cyl(stand,chrome,0,2.958,0,.073,5.678);
    cyl(stand,m,0,5.815,0,.118,.17);
    const clamp=group(stand,0,4.116,0);
    cyl(clamp,silver,-.196,0,0,.068,.604,'x');
    cyl(p,navy,0,.125,-2.558,.656,.236);
    ring(p,blue,0,.242,-2.558,.623,.055);
    box(clamp,m,0,0,0,.334,.448,.388);
    cyl(clamp,dark,.232,0,0,.113,.213,'x');
    const stem=cyl(p,silver,.857,4.116,-1.24,.057,1.8,'z');
    const glassware=group(p,0,0,-.12);
    cyl(glassware,rim,0,.051,0,.868,.092);
    shell(glassware,glass,0,.746,0,.915,.863,1.426);
    ring(glassware,rim,0,1.457,0,.92,.041);
    graduated(glassware,.909,1.28,20,10,.103);
    const liquid=cyl(glassware,fluid,0,.137,0,.839,.02);
    const cone=group(p,0,4.116,0);
    ring(cone,chrome,0,0,0,.863,.048);
    box(cone,m,.852,0,0,.186,.209,.216);
    shell(cone,glass,0,-.414,0,1.099,.118,1.908);
    ring(cone,rim,0,.539,0,1.099,.051);
    shell(cone,glass,0,-1.449,0,.109,.099,.212);
    ring(cone,rim,0,-1.555,0,.111,.024);
    for(let i=0;i<5;i++)ring(cone,white,0,-.887-.048*i,0,.366-i*.024,.022);
    const ice=crystals(cone,.785,.389,29);
    const core=mesh(cone,new T.CylinderGeometry(.887,.267,1.27,24),frost,0,-.299,0);
    label(cone,0,.108,1.063,1.686,.353,id==='A'?(en?'A   /   HEATED':'A   /   GIA NHIỆT'):(en?'B   /   CONTROL':'B   /   ĐỐI CHỨNG'),id==='A'?'#074eac':'#006c69');
    const drop=mesh(cone,new T.SphereGeometry(.064,14,10),paint(0x008ee4),0,-1.7,0);
    drop.scale.y=1.38;
    return {p,cone,glassware,liquid,ice,core,stem,drop};
  }
  function tray(root){
    const p=group(root,4.956,0,-1.69);
    box(p,blue,0,.143,0,2.735,.286,1.236,.087);
    box(p,white,0,.295,0,2.642,.064,1.145);
    for(const x of [-.883,0,.883])cyl(p,navy,x,.381,0,.209,.106);
    for(const x of [-1.232,1.232])cyl(p,chrome,x,1.597,0,.05,2.564);
    box(p,blue,0,2.725,0,2.548,.123,.439);
    return p;
  }
  // Shared bench hardware, labels and displays for the gas-law apparatus.
  return {paint,flat,mesh,box,cyl,shell,panel,text,label,screen,bolt,foot,shadow,
    navy,blue,silver,chrome,gold,white,teal,glass,group,ring,wire,plug,red,dark,orange,supply,meter,balance,bath,boiler,massMonitor,jug,tools,funnel,tray,fmt};
}
