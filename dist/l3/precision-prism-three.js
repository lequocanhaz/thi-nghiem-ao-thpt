import {monitor} from './precision-display.js?v=193';
import {laboratory} from './precision-bench.js?v=193';
import {prismTrace} from './image-optics-practice.js?v=104';
import {rad,index,symmetry,aligned,symmetric} from './precision-prism.js?v=193';
import {lensBarrel,beam} from './precision-optics.js?v=193';

const pi=Math.PI,sideLength=2.516;
const palette=[0xf22025,0xf66a04,0xfdb915,0x1bc249,0x06a4f3,0x394be2,0x802afc];
export function mountBench3D(api){return laboratory(api,prism);}

// The point of incidence stays on the first face. For the most oblique
// settings the mount translates slightly, keeping both intersections inside
// the polished faces of the finite prism. Angles use the x,z horizontal plane.
export function tracePrism(s,portion,entryDistance){
  const i=s.incidenceTenth*rad/10,A=s.apexDeg*rad;
  const n=index(s,portion);
  const r1=Math.asin(Math.sin(i)/n),r2=A-r1,exitSine=n*Math.sin(r2);
  const length=entryDistance*Math.sin(A)/Math.cos(r2);
  const delta=exitSine>1+1e-12?null:i+Math.asin(Math.min(1,exitSine))-A;
  return {r1,r2,length,delta,internal:i-r1,reflected:2*(i-A)+pi-(i-r1)};
}

// Distance from the reflection on the second face to the next glass
// boundary, expressed in the optical plane with the entry at the origin.
// Stop tracing there: the scope measures only the first transmitted ray.
export function reflectedLength(i,A,d,q){
  const x=q.length*Math.cos(q.internal),z=q.length*Math.sin(q.internal);
  const u=Math.cos(q.reflected),v=Math.sin(q.reflected);
  const tip=[d*Math.sin(i),-d*Math.cos(i)];
  const base=a=>[tip[0]-sideLength*Math.sin(a),tip[1]+sideLength*Math.cos(a)];
  const left=base(i),right=base(i-A);
  function hit(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],det=u*dz-v*dx;
    if(Math.abs(det)<1e-10)return Infinity;
    const t=((a[0]-x)*dz-(a[1]-z)*dx)/det;
    const k=((a[0]-x)*v-(a[1]-z)*u)/det;
    return t>0&&k>=-1e-9&&k<=1+1e-9?t:Infinity;
  }
  const h=Math.min(hit(tip,left),hit(left,right));
  return Number.isFinite(h)?h:0;
}

export function angleLimit(s){
  // Include grazing incidence and the critical-angle endpoint. They are
  // related by optical reversibility, so the higher endpoint sets the range.
  const upper=prismTrace(s,'violet',900).delta;
  return Math.max(20,Math.ceil((upper+1)/10)*10);
}

function prism({T,k,V,root,button,part,adjust,inspector,screen,views,fmt,str,clamp,folded,send}){
  const {group,cyl,ring,box,label,top,hit,knurl,wire,panel,chassis,screw,turn,mesh,edge,brass,satin,chrome,
    blueSteel,rubber,signal,enamel,jade,cream,red,ink}=k;
  const X=folded?-.182:-.327,Z=folded?-.503:-.093,axis=2.961;
  const startX=X-.607;
  const table=group(root,X,0,Z);
  const base=chassis(root,X,Z,6.668,5.885,str('MÁY QUANG PHỔ LĂNG KÍNH','PRISM SPECTROMETER'));
  const disc=group(table);views.disc=disc;
  turn(disc,enamel,0,.455,0,[[.01,0],[2.724,0],[2.837,.091],[2.837,.21],[2.632,.318],[2.57,.697],[2.507,.786],[.01,.786]],'y',112);
  ring(disc,chrome,0,.712,0,2.718,.055);
  ring(disc,brass,0,.978,0,2.613,.044);
  cyl(disc,blueSteel,0,1.158,0,2.771,.184);
  cyl(disc,chrome,0,1.281,0,2.844,.113);
  cyl(disc,cream,0,1.349,0,2.779,.032);
  const ticks=panel(disc,0,1.372,0,5.548,5.548,2048,2048,true);
  ticks.face.rotation.x=-pi/2;
  ticks.update((g,W,H)=>{
    g.translate(W/2,H/2);
    for(let i=0;i<360;i++){
      const a=i*rad;
      g.save();g.rotate(a);
      g.fillStyle=i%30===0?'#c83e1e':ink;
      g.fillRect(i%10===0?872:i%5===0?912:947,i%10?-1.7:-3,i%10===0?128:i%5===0?88:53,i%10?3.4:6);
      if(i%10===0){
        g.translate(808,0);
        g.rotate(-pi/2);
        k.text(g,String(i)+'°',0,0,41,i%30===0?'#bb2913':ink,128);
      }
      g.restore();
    }
  });
  cyl(disc,edge,0,1.52,0,1.989,.301);
  cyl(disc,chrome,0,1.684,0,1.88,.123);
  cyl(disc,blueSteel,0,1.755,0,1.829,.075);
  cyl(disc,k.paint(0xd4ecf5,.52,.208),0,1.799,0,1.646,.052);
  ring(disc,brass,0,1.79,0,1.756,.031);
  const stageRing=group(disc);
  for(let i=0;i<3;i++){
    const a=i*2*pi/3;
    screw(stageRing,1.744*Math.cos(a),1.799,1.744*Math.sin(a),true);
    cyl(stageRing,rubber,1.652*Math.cos(a),1.852,1.652*Math.sin(a),.095,.052);
  }
  const vernier=group(disc,0,1.415,0);
  box(vernier,red,2.411,0,0,.816,.052,.032);
  box(vernier,brass,2.843,-.049,0,.108,.168,.092);
  const clutch=knurl(disc,-1.325,.894,2.33,.246,brass);
  clutch.rotation.y=-.36;
  box(disc,edge,.086,.891,2.755,1.787,.496,.109,.049);
  const indicator=k.dataLabel(disc,.086,.891,2.82,1.731,.377,'#11468c','white');
  const glassBody=group(root);
  const glassMat=new T.MeshPhysicalMaterial({color:0xa3eaff,metalness:.083,roughness:.095,envMapIntensity:1.46,
    transparent:true,opacity:.368,depthWrite:false,side:T.DoubleSide,clearcoat:.96,clearcoatRoughness:.073});
  const facet=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(24*3),3);
  facet.setAttribute('position',positions);
  const block=mesh(glassBody,facet,glassMat,0,0,0,false);
  block.renderOrder=6;
  const polished=k.paint(0x83d7ec,.52,.135);
  const rims=Array.from({length:9},()=>cyl(glassBody,polished,0,0,0,.016,1));
  const verts=Array.from({length:6},()=>V());
  const edges=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]];
  let prev='';
  function geometry(i,A,d){
    const key=[i,A,d].join('/');
    if(prev===key)return;
    prev=key;
    const u=Math.sin(i),v=Math.cos(i),L=sideLength;
    const tipX=startX-X+d*u,tipZ=-d*v;
    for(let j=0;j<2;j++){
      const y=j?1.924:0;
      verts[j*3].set(tipX,y,tipZ);
      verts[j*3+1].set(tipX-L*u,y,tipZ+L*v);
      verts[j*3+2].set(tipX-L*Math.sin(i-A),y,tipZ+L*Math.cos(i-A));
    }
    const faceIds=[0,2,1,3,4,5,0,1,4,4,3,0,1,2,5,5,4,1,2,0,3,3,5,2];
    faceIds.forEach((idx,j)=>positions.setXYZ(j,...verts[idx].toArray()));
    positions.needsUpdate=true;
    facet.computeVertexNormals();facet.computeBoundingSphere();facet.computeBoundingBox();
    edges.forEach(([a,b],i)=>{
      const edge=rims[i],diff=verts[b].clone().sub(verts[a]);
      edge.position.lerpVectors(verts[a],verts[b],.5);
      edge.scale.y=diff.length();
      edge.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize());
    });
  }

  const trayZ=folded?4.367:4.174;
  const drawer=chassis(root,0,trayZ,folded?10.977:13.14,2.427,str('ĐÈN   /   LĂNG KÍNH   /   ỐNG NGẮM','COLLIMATOR   /   PRISM   /   TELESCOPE'));
  const sourceX=folded?-4.446:-5.274;
  const sx=folded?-3.565:-4.214,ox=folded?.04:0,dx=folded?3.684:4.181;
  for(const [j,pos] of [sx,ox,dx].entries()){
    const w=j===1?(folded?3.738:4.213):2.994;
    box(drawer,edge,pos,.476,0,w,.056,1.655,.023);
    box(drawer,blueSteel,pos,.511,0,w-.089,.042,1.563,.019);
    top(drawer,pos,.49,.976,w-.02,.234,[(str('1   ĐÈN','1   LAMP')),'2   Δ',str('3   ỐNG NGẮM','3   TELESCOPE')][j],null,ink,.91);
    if(j!==1)for(const u of [-1,1])box(drawer,rubber,pos+u*.748,.676,0,.152,.287,1.273,.077);
    else {
      ring(drawer,satin,pos,.539,0,.716,.014);
      for(const d of [-1,1])for(const side of [-1,1])screw(drawer,pos+d*(w/2-.248),.532,side*.57,true,.78);
      top(drawer,pos,.543,0,.973,.531,'Δ',null,'#bddde8',.9);
    }
  }
  // The vernier readout shows a magnified ±5° field centred on the sight.
  // Each sample uses its own refractive index at the current incidence.
  // Keep the ocular out of the rotating arm's path at all 0–110° settings.
  const spectrum=monitor(k,root,{x:folded?-4.028:-3.67,y:folded?5.656:5.078,z:-3.827,
    w:folded?3.20:4.789,h:folded?1.362:1.851,yaw:.19,tilt:-.386,caption:'SP   •   ±5°',texture:[1600,472]});
  inspector(spectrum.face,'spectrum');
  let lastSpectrum='';
  function drawSpectrum(s,on){
    const key=[s.incidenceTenth,s.detectorTenth,s.indexPct,s.dispersionMils,s.apexDeg,s.color,on].join('/');
    if(lastSpectrum===key)return;
    lastSpectrum=key;
    spectrum.update((g,W,H)=>{
      const theta=s.detectorTenth/10;
      const at=v=>W/2+v*(W-126)/10;
      g.fillStyle='#0d203b';g.fillRect(0,0,W,H);
      if(!on){
        k.text(g,str('KÍNH QUANG PHỔ','SPECTROSCOPE'),W/2,H*.38,78,'#a9c2dd',W*.85);
        k.text(g,'± 5°',W/2,H*.68,83,'#94aaca',W*.39);
        return;
      }
      g.fillStyle='#061428';g.fillRect(56,125,W-112,218);
      let first=null;
      for(let j=0;j<=250;j++){
        const u=j/250;
        const {delta}=tracePrism(s,u,1);
        if(delta===null)continue;
        const v=delta/rad-theta;
        if(Math.abs(v)>5)continue;
        const x=at(v);
        if(first===null)first=x;
        g.fillStyle=s.dispersionMils===0?'white':'hsl('+u*276+' 98% 58%)';
        g.fillRect(x-6,128,12,209);
      }
      if(first===null)k.text(g,str('Ngoài vùng ngắm','Outside the field of view'),W/2,233,71,'#b6dfef',W*.875);
      g.fillStyle='white';
      for(let j=-5;j<=5;j++){
        const x=at(j);
        g.fillRect(x-2,339,4,20);
        if(j%2===0)k.text(g,(j>0?'+':'')+j+'°',x,414,64,'#e0edf9',168);
      }
      g.lineWidth=4;g.strokeStyle='white';g.beginPath();
      if(first!==null){g.moveTo(W/2,107);g.lineTo(W/2,334);
      g.moveTo(W/2-60,226);g.lineTo(W/2+60,226);g.stroke();}
      const selected=s.color==='red'?str('ĐỎ','RED'):str('TÍM','VIOLET');
      k.text(g,selected+'   •   δ = '+fmt(theta)+'°',W/2,63,79,'#d4f8ff',W*.87);
    });
  }
  const post=group(root,sourceX,0,Z);
  chassis(post,0,0,folded?1.917:2.876,2.188,'QUANH LAB');
  cyl(post,blueSteel,0,.624,0,.571,.303);
  cyl(post,satin,0,1.492,0,.155,1.552);
  for(const yy of [.838,2.149])cyl(post,enamel,0,yy,0,.295,.246);
  knurl(post,0,2.172,.254,.193,brass);
  box(post,edge,0,2.383,0,1.611,.27,.845,.098);
  const source=group(root);
  const barrel=lensBarrel(T,k,source,{l:1.819,r:.439,paint:k.coat(0x1c80bf)});
  barrel.rotation.y=pi/2;
  box(source,enamel,-1.018,0,0,1.174,1.229,1.227,.144);
  box(source,satin,-1.029,0,.584,1.102,1.138,.124,.055);
  label(source,-1.034,.302,.661,.902,.225,str('ĐÈN','LAMP'),null,ink,.865);
  const sw=group(source,-1.052,-.117,.684);
  box(sw,edge,0,0,0,.549,.403,.09,.045);
  box(sw,red,0,0,.064,.445,.306,.082,.039);
  label(sw,0,.002,.11,.331,.174,'I/O',null,'white');
  const light=k.led(source,-.219,.044,.451,.071);
  for(let j=0;j<6;j++)box(source,rubber,-1.382+j*.147,.619,0,.067,.012,.766,.005);
  const lightMark=group(post,0,2.546,0);
  part('source',source,[sx,1.275,trayZ],[sourceX,axis,Z],{
    mark:lightMark,target:hit(source,-.189,0,0,2.768,1.201,1.24),
    mount:hit(post,0,2.368,0,1.803,.619,.935),lift:1.377,minY:1.111,
    tap:()=>send({type:'power'})
  });
  button(sw,'power',s=>s.source?{type:'power'}:{type:'fit',part:'source'});
  const opticMark=group(disc,0,1.869,0);
  ring(opticMark,signal,0,0,0,1.199,.056);
  const opticHit=hit(glassBody,0,.986,0,2.466,1.989,1.931);
  part('optic',glassBody,[ox,.582,trayZ],[X,1.832,Z],{
    mark:opticMark,mount:hit(disc,0,1.92,0,3.153,.606,3.104),target:opticHit,lift:2.066,minY:.541
  });
  const arm=group(root),sight=group(root);
  views.telescope=spectrum.face;
  const telescope=lensBarrel(T,k,sight,{l:2.106,r:.413,ocular:true,paint:edge});
  telescope.rotation.y=-pi/2;
  label(sight,0,.049,.432,1.077,.265,'QL  •  SP-1','#154587','white');
  const violet=k.paint(0x802afc,.16,.163);
  const filter=cyl(sight,red,-1.239,0,0,.266,.028,'x');
  const track=4.054;
  box(arm,blueSteel,3.448,1.145,0,1.411,.177,.413,.069);
  box(arm,satin,track,1.257,0,.771,.168,1.176,.06);
  // Sliding carriage follows the finite exit point, even at large deviations.
  const extension=group(arm,track,1.273,0);
  box(extension,blueSteel,0,0,0,.581,.116,1);
  for(const d of [-1,1])cyl(extension,chrome,.205*d,.052,0,.038,1,'z');
  const handle=group(arm,track-3.425,-.012,0);
  box(handle,satin,3.411,1.404,0,1.322,.179,.723,.056);
  cyl(handle,chrome,3.425,1.932,0,.14,.855);
  cyl(handle,edge,3.425,2.254,0,.247,.336);
  box(handle,jade,3.425,2.465,0,1.573,.224,.849,.073);
  const wheel=knurl(handle,3.425,2.149,.172,.194,brass);
  const sightMark=group(handle,3.421,2.658,0);
  const place=s=>{
    const i=s.incidenceTenth*rad/10,A=s.apexDeg*rad;
    const d=Math.min(1.266,2.423*Math.cos(A-Math.asin(Math.sin(i)/index(s,1)))/Math.cos(Math.asin(Math.sin(i)/index(s,1))));
    const q=tracePrism(s,s.color==='red'?0:1,d);
    const e=V(startX+q.length*Math.cos(q.internal),axis,Z+q.length*Math.sin(q.internal));
    const theta=s.detectorTenth*rad/10;
    const ax=Math.cos(theta),az=Math.sin(theta);
    // The arm rotates about the centre of the graduated scale. Lateral
    // translation of the optical tube follows the finite prism's exit point.
    const lateral=-(e.x-X)*az+(e.z-Z)*ax;
    const travel=track-((e.x-X)*ax+(e.z-Z)*az);
    return {i,A,d,e,theta,lateral,travel,center:e.clone().add(V(ax,0,az).multiplyScalar(travel))};
  };
  const sightHit=hit(sight,0,.02,0,3.009,.931,1.028);
  part('detector',sight,[dx,1.235,trayZ],s=>place(s).center,{
    mark:sightMark,mount:hit(handle,3.425,2.479,0,1.484,.72,1.086),target:sightHit,follow:true,lift:1.678,minY:1.093,
    rotation:(s,fit)=>new T.Euler(0,fit?-place(s).theta:0,0)
  });
  const adjustDisc={
    can:s=>s.optic,focusObject:disc,
    action:(p,s,o)=>{
      const raw=clamp(s.incidenceTenth+Math.round((p.x-o.x)*99),0,895),goal=symmetry(s);
      return {type:'incidenceTenth',value:Math.abs(raw-goal)<=6?goal:raw};
    },tap:()=>({type:'symmetry'})
  };
  adjust(clutch,'prism-dial',adjustDisc);
  const dragOptic=hit(glassBody,0,.962,0,2.563,1.939,1.821);
  adjust(dragOptic,'prism-glass',adjustDisc);
  const adjustScope={
    can:s=>s.detector,focusObject:sight,
    surface:p=>new T.Plane().setFromNormalAndCoplanarPoint(V(0,1,0),p),
    action:(p,s,o)=>{
      const {e}=place(s);
      const a=Math.atan2(p.z-e.z,p.x-e.x)-Math.atan2(o.z-e.z,o.x-e.x);
      const angle=s.detectorTenth+Math.round(Math.atan2(Math.sin(a),Math.cos(a))*10/rad);
      const value=clamp(angle,0,1100),goal=prismTrace(s).delta;
      return {type:'detectorTenth',value:goal!=null&&Math.abs(value-goal*10)<=6?Math.round(goal*10):value};
    },tap:()=>({type:'aim'})
  };
  adjust(hit(wheel,0,0,.173,.452,.436,.336),'aim-dial',adjustScope);
  const scopeTarget=hit(sight,-.178,0,0,2.111,.922,.909);
  adjust(scopeTarget,'telescope',adjustScope);
  const eye=hit(sight,1.403,0,0,.588,.849,.848);
  button(eye,'read',()=>({type:'read'}),sight);
  const direction=a=>V(Math.cos(a),0,Math.sin(a));
  const sourceBeam=beam(T,k,root,.047);
  const paths=palette.map(()=>[beam(T,k,root,.018),beam(T,k,root,.019)]);
  const {plot}=screen({x:folded?.636:2.133,y:folded?5.61:5.098,z:-3.917,w:folded?5.353:5.679,h:3.238,tilt:-.321,yaw:-.103,caption:'δ   •   OPTICS'});
  const head=V(sourceX+1.119,axis,Z),entry=V(startX,axis,Z);
  return {
    theme:'optics',support:base,
    fitBounds:folded?new T.Box3(V(-5.919,.12,-4.158),V(5.456,7.557,5.77)):
      new T.Box3(V(-6.846,.171,-4.162),V(6.701,7.011,5.556)),
    view:folded?{target:[-.339,2.952,.516],position:[3.853,16.819,20.112],padding:.938}:
      {target:[-.077,2.691,.531],position:[2.356,14.283,21.512],padding:1.006},
    focusDirection:obj=>obj===disc?V(.077,1,.51):obj===spectrum.face?obj.getWorldDirection(V()):obj===sight?V(.864,.378,1):V(0,.173,1),
    paint(s,rows,busy,assembling){
      const {i,A,d,theta,center,lateral,travel}=place(s);
      const trace=prismTrace(s);
      geometry(i,A,d);
      stageRing.rotation.y=-i;
      vernier.rotation.y=-theta;
      clutch.rotation.z=-i*2;
      arm.position.set(X,0,Z);arm.rotation.y=-theta;handle.position.z=lateral;
      extension.position.z=lateral/2;extension.scale.z=Math.abs(lateral)+.331;
      if(s.detector&&(!busy||Math.abs(sight.position.y-axis)<.001)){
        sight.position.copy(center);sight.rotation.y=-theta;
      }
      dragOptic.visible=s.optic;opticHit.visible=!s.optic;
      eye.visible=scopeTarget.visible=s.detector;sightHit.visible=!s.detector;
      const on=s.lit&&s.source&&!assembling,lit=on&&s.optic;
      drawSpectrum(s,lit&&s.detector);
      light(on);
      indicator('δ = '+fmt(s.detectorTenth/10)+'°');
      filter.material=s.color==='red'?red:violet;
      sourceBeam(on?head:null,s.optic?entry:V(X+2.59,axis,Z),0xffbd27);
      for(let j=0;j<paths.length;j++){
        const layer=j/(palette.length-1),q=tracePrism(s,layer,d);
        const exit=entry.clone().addScaledVector(direction(q.internal),q.length);
        const chosen=(j===0&&s.color==='red')||(j===paths.length-1&&s.color==='violet');
        paths[j][0](lit?entry:null,exit,palette[j]);
        const out=exit.clone().addScaledVector(direction(q.delta??q.reflected),q.delta===null?reflectedLength(i,A,d,q):s.detector&&chosen&&aligned(s,trace)?travel-1.217:Math.max(2.169,travel-1.119));
        paths[j][1](lit?exit:null,out,palette[j]);
      }
      const ref=color=>s[color]?fmt(prismTrace(s,color,s[color].incidenceTenth).delta)+'°':'—';
      const bottom=[[str('Đỏ','Red'),ref('red'),'#c42d2a'],[str('Tím','Violet'),ref('violet'),'#6235be']];
      const curve=color=>i=>prismTrace(s,color,i*10).delta;
      const limit=angleLimit(s);
      const status=lit?trace.delta===null?str('PXTP','TIR'):aligned(s,trace)&&symmetric(trace)?str('Đã căn','Aligned'):str('Đang căn','Aligning'):str('Chờ đo','Standby');
      plot({title:str('GÓC LỆCH','DEVIATION'),status,domain:[0,90],range:[0,limit],xLabel:'i (°)',yLabel:'δ (°)',
        curve:lit?curve('red'):null,other:lit?curve('violet'):null,accent:'#d42324',
        signal:lit&&trace.delta!=null?'δ = '+fmt(trace.delta)+'°':'',
        marker:lit&&trace.delta!=null?[i/rad,trace.delta]:null,revision:[s.apexDeg,s.indexPct,s.dispersionMils,s.color,lit],
        bottom,top:[['i',fmt(i/rad)+'°'],...bottom]});
    }
  };
}
