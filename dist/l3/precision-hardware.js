import {labKit} from './heat-kit.js?v=156';

const pi=Math.PI;
export function instruments(T,renderer,en){
  const k=labKit(renderer,en);
  const {group,mesh,paint,flat,box,cyl,ring,label,panel,chrome,dark,white,shadow,wire,glass}=k;
  // A reproducible brushed finish. All parts in a scene share the same map.
  const n=128,pixels=new Uint8Array(n*n*4);
  let seed=89;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24);
  for(let j=0;j<n;j++){
    const shade=172+(rnd()>>2);
    for(let i=0;i<n;i++){
      const v=shade+(rnd()>>4);
      pixels.set([v,v,v,255],4*(j*n+i));
    }
  }
  const metalMap=new T.DataTexture(pixels,n,n);
  metalMap.wrapS=metalMap.wrapT=T.RepeatWrapping;
  metalMap.repeat.set(2,6);metalMap.magFilter=T.LinearFilter;
  metalMap.minFilter=T.LinearMipmapLinearFilter;
  metalMap.generateMipmaps=metalMap.needsUpdate=true;
  const metal=(color,m,r)=>paint(color,m,r,{roughnessMap:metalMap,bumpMap:metalMap,bumpScale:.009,envMapIntensity:1.25});
  const coat=(color,clearcoat=.65,roughness=.265)=>new T.MeshPhysicalMaterial({
    color,metalness:.21,roughness,clearcoat,clearcoatRoughness:.13,envMapIntensity:1.26});
  const satin=metal(0xd0deeb,.81,.29), brass=metal(0xe6a335,.76,.252),copper=metal(0xf08036,.68,.26);
  const enamel=coat(0x176dd9), edge=coat(0x184994,.5), cream=paint(0xf5f7f6,.115,.27);
  const signal=coat(0xffb118), red=coat(0xe12e36), jade=coat(0x09a4a4);
  const rubber=paint(0x1d2c40,.1,.53), blueSteel=metal(0x587591,.54,.32);
  const greenLed=flat(0x45ffd1), ice=flat(0x88dcff);
  const ink='#123768',royal='#1058ba';
  const hex=new T.CylinderGeometry(.034,.034,.012,6);
  const head=new T.LatheGeometry([[.033,.003],[.076,.002],[.078,.019],[.066,.031],[.041,.031],[.034,.023],[.034,.004]]
    .map(v=>new T.Vector2(...v)),28);
  const shape=new T.BoxGeometry(),hidden=new T.MeshBasicMaterial({visible:false});
  const turn=(p,m,x,y,z,profile,axis='y',steps=64)=>{
    const o=mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),steps),m,x,y,z);
    if(axis==='z')o.rotation.x=pi/2;
    if(axis==='x')o.rotation.z=-pi/2;
    return o;
  };
  function hit(p,x,y,z,w,h,d){
    const o=mesh(p,shape,hidden,x,y,z,false);o.scale.set(w,h,d);
    return o;
  }
  function screw(p,x,y,z,up=false,size=1){
    const base=group(p,x,y,z);
    base.scale.setScalar(size);
    if(!up)base.rotation.x=pi/2;
    cyl(base,rubber,0,0,0,.084,.008);
    mesh(base,head,satin,0,0,0,false);
    mesh(base,hex,dark,0,.013,0,false);
    return base;
  }
  function repeat(p,geo,mat,count,place){
    const batch=new T.InstancedMesh(geo,mat,count),temp=new T.Object3D();
    for(let j=0;j<count;j++){place(temp,j);temp.updateMatrix();batch.setMatrixAt(j,temp.matrix);}
    batch.receiveShadow=true;
    p.add(batch);
    return batch;
  }
  function top(p,x,y,z,w,h,txt,bg=null,color=ink,size=.76){
    const o=label(p,x,y,z,w,h,txt,bg,color,size);o.rotation.x=-pi/2;return o;
  }
  function chassis(p,x,z,w,d,name,mat=enamel){
    const a=group(p,x,0,z);
    shadow(a,0,0,w*1.31,d*1.55);
    for(const i of [-1,1])for(const j of [-1,1]){
      const sx=i*(w*.5-.29),sz=j*(d*.5-.27);
      cyl(a,rubber,sx,.068,sz,.159,.136);
      cyl(a,satin,sx,.112,sz,.174,.055);
      shadow(a,sx,sz,.87,.86);
      screw(a,sx,.46,sz,true,.91);
    }
    box(a,edge,0,.155,0,w-.067,.099,d-.056,.045);
    box(a,mat,0,.272,0,w,.255,d,.119);
    box(a,chrome,0,.373,0,w-.072,.068,d-.072,.03);
    box(a,cream,0,.424,0,w-.123,.073,d-.123,.035);
    if(name)label(a,0,.266,d/2+.006,w-.94,.213,name,null,'white',.78);
    for(const i of [-1,1])screw(a,i*(w/2-.234),.26,d/2,false,.84);
    return a;
  }
  function knurl(p,x,y,z,r=.26,mat=satin,up=false){
    const a=group(p,x,y,z);
    if(up)a.rotation.x=-pi/2;
    cyl(a,rubber,0,0,.038,r*1.03,.076,'z');
    cyl(a,mat,0,0,r*.553+.06,r,.99*r,'z');
    const ridges=new T.CylinderGeometry(r*.052,r*.052,r*.815,7);
    repeat(a,ridges,mat,44,(o,i)=>{
      const angle=pi*i/22;
      o.rotation.x=pi/2;
      o.position.set(r*.992*Math.sin(angle),r*.992*Math.cos(angle),r*.55+.06);
    });
    ring(a,chrome,0,0,r*1.01+.06,r*.938,r*.048,true);
    cyl(a,cream,0,0,r*1.044+.06,r*.87,.056*r,'z');
    cyl(a,edge,0,0,r*1.077+.06,r*.70,.05*r,'z');
    box(a,white,0,r*.58,r*1.12+.06,r*.106,r*.54,.021,.007);
    return a;
  }
  function graduations(p,x,y,z,r,n=20,extent=.77*pi,up=false){
    const a=group(p,x,y,z);if(up)a.rotation.x=-pi/2;
    repeat(a,shape,edge,n+1,(o,i)=>{
      const theta=extent*(i*2/n-1);
      o.rotation.z=-theta;o.position.set(r*Math.sin(theta),r*Math.cos(theta),0);
      o.scale.set(i%5?.014:.024,i%5?.066:.125,.012);
    });
    return a;
  }
  function post(p,x,y,z,mat,txt='',up=false){
    const a=group(p,x,y,z);if(up)a.rotation.x=-pi/2;
    cyl(a,blueSteel,0,0,.021,.175,.042,'z');
    cyl(a,mat,0,0,.112,.154,.158,'z');
    ring(a,mat,0,0,.19,.122,.03,true);
    cyl(a,brass,0,0,.192,.094,.018,'z');
    cyl(a,rubber,0,0,.204,.061,.015,'z');
    if(txt)label(a,0,.29,.012,.445,.225,txt,null,mat===red?'#b21f1c':ink,.92);
    return a;
  }
  function plug(p,mat,probe=false){
    const a=group(p);
    cyl(a,brass,0,0,.056,.047,.111,'z');
    cyl(a,mat,0,0,.213,.112,.243,'z');
    ring(a,mat,0,0,.241,.124,.026,true);
    for(let i=0;i<3;i++)ring(a,mat,0,0,.124+i*.033,.112,.008,true);
    if(probe){
      cyl(a,mat,0,0,.541,.097,.54,'z');
      cyl(a,white,0,0,.742,.1,.064,'z');
      cyl(a,rubber,0,0,.823,.072,.11,'z');
    }else cyl(a,mat,0,0,.383,.074,.145,'z');
    return a;
  }
  function dataLabel(p,x,y,z,w,h,bg,color=ink,up=false){
    const a=panel(p,x,y,z,w,h,w>=1.8?1024:512,undefined,!bg);
    if(up)a.face.rotation.x=-pi/2;
    let last;
    return s=>{
      if(s===last)return;
      last=s;
      a.update((g,W,H)=>{
        if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H);}
        k.text(g,s,W/2,H*.516,H*.761,color,W*.946);
      });
    };
  }
  function led(p,x,y,z,r=.065){
    cyl(p,satin,x,y,z,r*1.26,.043,'z');
    const lamp=cyl(p,rubber,x,y,z+.033,r,.026,'z');
    return on=>{lamp.material=on?greenLed:rubber;};
  }
  function dial(p,x,y,z,r,name,limits=['−','0','+']){
    const a=group(p,x,y,z);
    cyl(a,edge,0,0,0,r,.28,'z');
    ring(a,satin,0,0,.141,.924*r,.074*r,true);
    cyl(a,cream,0,0,.152,r*.89,.042,'z');
    const face=panel(a,0,0,.18,r*1.76,r*1.76,768,768,true);
    face.update((g,W,H)=>{
      g.translate(W/2,H/2);
      const point=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
      for(let sign of [-1,1]){
        g.beginPath();g.arc(0,0,348,-pi/2+(sign<0?-1.35:0),-pi/2+(sign<0?0:1.35));
        g.strokeStyle=sign<0?'#1675c8':'#dc4223';g.lineWidth=13;g.stroke();
      }
      for(let i=-20;i<=20;i++){
        const angle=i*1.35/20;
        g.strokeStyle=ink;g.beginPath();g.moveTo(...point(angle,330));
        g.lineTo(...point(angle,i%5?305:276));g.lineWidth=i%5?4:8;g.stroke();
      }
      for(const i of [-1,0,1])k.text(g,limits[i+1],...point(i*1.31,217),64,ink,168);
      k.text(g,name,0,133,82,ink,460);
      k.text(g,'QUANH  LAB',0,234,37,'#526782',330);
    });
    const needle=group(a,0,0,.207);
    box(needle,red,0,.315*r,0,.036*r,.891*r,.019,.009);
    cyl(needle,blueSteel,0,0,.015,.136*r,.047,'z');
    cyl(needle,brass,0,0,.045,.07*r,.023,'z');
    cyl(a,glass,0,0,.294,.853*r,.014,'z').renderOrder=7;
    ring(a,chrome,0,0,.269,.864*r,.026*r,true);
    return {a,point:f=>{needle.rotation.z=-1.35*T.MathUtils.clamp(f,-1,1);}};
  }
  function vents(p,x,y,z,n=8){
    repeat(p,shape,rubber,n,(o,i)=>{
      o.position.set(x,y,z+i*.116);
      o.scale.set(.012,.72,.045);
    });
  }
  function supply(root,x,z,unit){
    const a=group(root,x,0,z),w=3.1;
    shadow(a,0,0,4.86,4.27);
    for(const i of [-1,1])for(const j of [-1,1])k.foot(a,i*1.22,j*.807);
    box(a,enamel,0,1.534,0,w,2.794,2.326,.168);
    box(a,satin,0,1.534,1.125,3.042,2.712,.205,.098);
    box(a,cream,0,1.534,1.205,2.982,2.66,.126,.056);
    for(const i of [-1,1]){
      for(const y of [.395,2.665])screw(a,i*1.32,y,1.269);
      vents(a,i*w/2,1.81,-.649,11);
      box(a,blueSteel,i*.899,2.947,-.035,.35,.118,.35,.059);
    }
    wire(a,edge,[[-.9,2.955,0],[-.815,3.216,0],[-.626,3.252,0],[.626,3.252,0],[.815,3.216,0],[.9,2.955,0]],.081);
    label(a,0,2.612,1.279,2.36,.247,en?'DC POWER SUPPLY':'NGUỒN MỘT CHIỀU',null,ink,.76);
    const display=k.screen(a,-.503,1.97,1.285,1.603,.628,'#87ffd2','#0b2438');
    const knob=knurl(a,.822,1.965,1.284,.341);
    graduations(a,.822,1.965,1.282,.457);
    label(a,.802,1.371,1.282,1.162,.195,unit==='A'?'CURRENT':'VOLTAGE',null,ink,.75);
    const sw=group(a,-.971,.914,1.31);
    box(sw,rubber,0,0,0,.599,.826,.154,.068);
    const toggle=group(sw,0,0,.109);
    box(toggle,red,0,0,0,.471,.682,.159,.079);
    label(toggle,0,.071,.088,.289,.23,'I / O',null,'white',.84);
    const light=led(toggle,0,-.167,.084);
    label(a,.377,.477,1.277,1.68,.151,'QUANH LAB   •   DC',null,'#427197',.85);
    const positive=post(a,-.036,.883,1.273,red,'+'),negative=post(a,.837,.883,1.273,rubber,'−');
    return {a,positive,negative,sw,knob,update(value,powered,max,fmt){
      toggle.rotation.x=powered?-.166:.166;
      light(powered);display(powered?fmt(value,unit==='A'?1:2)+' '+unit:'OFF');
      knob.rotation.z=(.5-value/max)*1.54*pi;
    }};
  }
  return {...k,unitBox:shape,turn,hit,repeat,screw,top,chassis,knurl,graduations,post,plug,led,dial,vents,supply,dataLabel,
    ink,royal,satin,brass,copper,enamel,edge,cream,signal,red,jade,rubber,blueSteel,greenLed,ice,coat,metal};
}
