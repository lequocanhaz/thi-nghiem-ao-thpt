import * as T from '../vendor/three.module.min.js';
import {speed,displacement,times} from './travel-model.js?v=153';

const tau=2*Math.PI;
// A material point never travels with a crest. The reference coordinate x
// is fixed for each vertex ring. Only the transverse display is magnified.
export const scale=3.7, origin=-1.5*scale, level=2.57;
export const xAt=cm=>origin+scale*cm/100;
export const colors=['#008778','#e24805'];

export function mediumView(p,k){
  const {mesh,paint,group,cyl}=k;
  const line=paint(0xffb600,.14,.27,{emissive:0xffae00,emissiveIntensity:.39,toneMapped:false});
  const coil=paint(0xffb502,.35,.32,{emissive:0xffb502,emissiveIntensity:.39,toneMapped:false});
  const wire=paint(0xc1deef,.42,.25);
  // Both tube meshes are persistent. Precompute the cross-section and
  // coil angles so that frames update only positions and string normals.
  function tube(spring){
    const turns=76, count=spring?turns*24:360, sides=spring?8:12;
    const size=(count+1)*sides*3, pos=new Float32Array(size), normal=new Float32Array(size);
    const indices=[],sn=[],cs=[],sines=[],cosines=[];
    const g=new T.BufferGeometry();
    for(let j=0;j<sides;j++){
      sn.push(Math.sin(tau*j/sides));cs.push(Math.cos(tau*j/sides));
    }
    for(let i=0;i<=count;i++){
      sines.push(Math.sin(tau*turns*i/count));cosines.push(Math.cos(tau*turns*i/count));
      if(i===count)break;
      for(let j=0;j<sides;j++){
        const a=i*sides+j,b=i*sides+(j+1)%sides;
        indices.push(a,b,a+sides,a+sides,b,b+sides);
      }
    }
    g.setIndex(indices);
    const xyz=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
    const normals=new T.BufferAttribute(normal,3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',xyz);g.setAttribute('normal',normals);
    g.boundingSphere=new T.Sphere(new T.Vector3(0,level,0),6);
    const shape=mesh(p,g,spring?coil:line,0,0,0,false);
    function deform(s,t){
      const f=tau*s.frequency,v=speed(s),amplitude=s.amplitude*(spring?.001:.006);
      const r=spring?.022:.056, radius=.262;
      let cursor=0;
      for(let i=0;i<=count;i++){
        const x=3*i/count,phase=f*(t-x/v);
        const d=phase>0?scale*amplitude*Math.sin(phase):0;
        const slope=phase>0?-amplitude*f/v*Math.cos(phase):0;
        const X=origin+scale*x+(spring?d:0);
        const Y=level+(spring?radius*cosines[i]:d), Z=spring?radius*sines[i]:0;
        const length=spring?1:Math.sqrt(1+slope*slope);
        for(let j=0;j<sides;j++){
          // Helical tangent points almost around x. Use its radial and
          // axial normal basis. The string uses its instantaneous tangent.
          const nx=spring?-sn[j]:-cs[j]*slope/length;
          const ny=spring?cs[j]*cosines[i]:cs[j]/length;
          const nz=spring?cs[j]*sines[i]:sn[j];
          normal[cursor]=nx;pos[cursor++]=X+r*nx;
          normal[cursor]=ny;pos[cursor++]=Y+r*ny;
          normal[cursor]=nz;pos[cursor++]=Z+r*nz;
        }
      }
      xyz.needsUpdate=true;
      if(!spring||normals.version===0)normals.needsUpdate=true;
    }
    return {shape,deform};
  }
  const string=tube(false),spring=tube(true),guide=group(p);
  cyl(guide,wire,0,level,0,.012,3*scale,'x').castShadow=false;
  const plates=[-1,1].map(sign=>{
    const cap=cyl(guide,wire,sign*5.55,level,0,.274,.055,'x');
    cap.castShadow=false;
    return cap;
  });
  // Optical markers are fixed to the two selected particles.
  const markers=colors.map(color=>{
    const m=group(p);
    mesh(m,new T.SphereGeometry(.127,28,16),paint(color,.11,.23,{emissive:color,emissiveIntensity:.21}),0,0,0,false);
    mesh(m,new T.TorusGeometry(.143,.019,8,36),k.flat(0xffffff),0,0,.01,false);
    return m;
  });
  return (s,t)=>{
    const longitudinal=s.mode==='spring';
    string.shape.visible=!longitudinal;
    spring.shape.visible=guide.visible=longitudinal;
    (longitudinal?spring:string).deform(s,t);
    if(longitudinal)plates.forEach((plate,i)=>{
      plate.position.x=origin+scale*(3*i+displacement(s,3*i,t));
    });
    for(const [i,m] of markers.entries()){
      const x=(i?s.b:s.a)*.01,d=scale*displacement(s,x,t);
      m.visible=s.step>5+i;
      m.position.set(origin+scale*x+(longitudinal?d:0),level+(longitudinal?0:d*6),longitudinal?.30:.04);
    }
  };
}

// The scope has two synchronized traces. Rasterise only on a changed
// setup, then uncover the existing curves by editing four UVs per frame.
export function scope(parent,k){
  const {box,panel,text,cyl,bolt,group,silver,chrome,navy,blue,flat,fmt}=k;
  const p=group(parent,0,5.23,-.85);
  const W=2048,H=504,w=9.3,h=w*H/W;
  for(const x of [-3.92,3.92]){
    cyl(p,chrome,x,-2.91,-.19,.079,4.42);
    cyl(p,silver,x,-4.81,-.19,.154,.86);
    box(p,navy,x,-5.16,-.15,1.154,.14,1.30,.06);
    box(p,blue,x,-1.27,-.19,.36,.38,.48);
    box(p,silver,x,0,-.275,.45,2.05,.17);
  }
  box(p,navy,0,0,-.014,w+.48,h+.37,.37,.14);
  box(p,silver,0,0,.159,w+.392,h+.271,.084,.065);
  box(p,navy,0,0,.201,w+.146,h+.108,.045);
  for(const x of [-1,1])for(const y of [-1,1])bolt(p,x*(w/2+.13),y*(h/2+.047),.205);
  const back=panel(p,0,0,.227,w,h,W,H);
  const trace=panel(p,0,0,.233,w,h,W,H,true);
  trace.face.geometry=trace.face.geometry.clone();
  const uv=trace.face.geometry.attributes.uv;
  const line=box(p,flat(0x284f77),0,-.02,.237,.013,h*.74,.006);
  line.castShadow=false;
  const left=180,right=W-78,mid=[155,342];
  let profile='',extent=1;
  function prepare(s){
    const {end,firstA,firstB,secondB}=times(s);
    extent=Math.ceil(end*2)/2;
    const x=t=>left+(right-left)*t/extent;
    back.update(g=>{
      g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
      text(g,'u (mm)',86,46,38,'#183c60',156);
      text(g,'t (s)',W-63,H-42,37,'#183c60',104);
      const tick=extent>3?.5:.25;
      for(let i=0;i<=extent*2;i++){
        const px=x(i*.5);
        if(i<extent*2)text(g,fmt(i*.5,i%2),px,H-33,32,'#204463',110);
      }
      g.lineWidth=2;g.strokeStyle='#badbef';g.beginPath();
      for(let i=0;i<=extent/tick;i++){
        const px=x(tick*i);g.moveTo(px,60);g.lineTo(px,431);
      }
      for(const y of mid)for(const sign of [-1,1]){
        g.moveTo(left,y+70*sign);g.lineTo(right,y+70*sign);
      }
      g.stroke();
      mid.forEach((y,j)=>{
        g.fillStyle=colors[j];g.beginPath();g.arc(53,y,41,0,tau);g.fill();
        text(g,j?'B':'A',53,y+2,51,'white',64);
        text(g,'+'+s.amplitude,134,y-69,30,'#375674',77);
        text(g,'−'+s.amplitude,134,y+70,30,'#375674',77);
        g.fillStyle='#87a7c2';g.fillRect(left,y-1,right-left,3);
      });
      g.fillStyle='#375674';g.fillRect(left-2,60,4,371);
    });
    trace.update(g=>{
      g.lineJoin='round';g.lineCap='round';
      mid.forEach((y,j)=>{
        const pos=(j?s.b:s.a)/100;
        g.strokeStyle=colors[j];g.lineWidth=8;g.beginPath();
        for(let i=0;i<=1000;i++){
          const t=i*extent/1000;
          g.lineTo(x(t),y-70*1000*displacement(s,pos,t)/s.amplitude);
        }
        g.stroke();
        const mark=x(j?firstB:firstA);
        g.lineWidth=3;g.setLineDash([9,8]);g.beginPath();g.moveTo(mark,46);g.lineTo(mark,y-70);g.stroke();g.setLineDash([]);
        g.fillStyle=colors[j];g.beginPath();g.arc(mark,y-70,12,0,tau);g.fill();
      });
      const a=x(firstA),b=x(firstB);
      g.strokeStyle='#254262';g.lineWidth=4;g.beginPath();g.moveTo(a,31);g.lineTo(b,31);g.stroke();
      for(const px of [a,b])g.fillRect(px-2,19,4,25);
      text(g,'Δt',b+44,31,38,'#254262',70);
      // T is the interval between successive positive maxima at B.
      const c=x(secondB);
      g.strokeStyle=colors[1];g.fillStyle=colors[1];g.lineWidth=3;
      g.beginPath();g.moveTo(b,245);g.lineTo(c,245);g.stroke();
      for(const px of [b,c])g.fillRect(px-2,237,4,19);
      g.beginPath();g.arc(c,mid[1]-70,10,0,tau);g.fill();
      text(g,'T',c+27,245,34,colors[1],42);
    });
  }
  return (s,t)=>{
    const key=[s.a,s.b,s.mode,s.amplitude,s.setting,s.frequency].join('/');
    if(key!==profile){prepare(s);profile=key}
    const alpha=(left+(right-left)*Math.min(t/extent,1))/W;
    trace.face.visible=line.visible=t>0;
    trace.face.scale.x=w*alpha;
    trace.face.position.x=w*(alpha-1)/2;
    uv.setX(1,alpha);uv.setX(3,alpha);uv.needsUpdate=true;
    line.position.x=w*(alpha-.5);
  };
}

// The one-sided grid disappears from behind so the full orbit still
// exposes the vibrating string. Its graduations use equilibrium positions.
export function backdrop(parent,k,en){
  const {panel,text,group,box,flat,label,navy}=k;
  const width=11.35,grid=panel(parent,0,level,-.47,width,2.42,2560);
  const caption=panel(parent,0,level+.923,-.457,10.97,.403,2048,undefined,true);
  grid.update((g,W,H)=>{
    const gradient=g.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,'#075bc1');gradient.addColorStop(.62,'#087fc4');gradient.addColorStop(1,'#0062ba');
    g.fillStyle=gradient;g.fillRect(0,0,W,H);
    const unit=W/width;
    for(let cm=0;cm<=300;cm+=5){
      const x=W*.5+xAt(cm)*unit;
      g.fillStyle=cm%25?'#ffffff1e':'#ffffff55';g.fillRect(x,0,cm%25?1.25:2,H);
    }
    for(let j=-6;j<=6;j++){
      const y=H/2+j*unit*.185;
      g.fillStyle='#ffffff32';g.fillRect(0,y,W,1.5);
    }
    g.setLineDash([21,14]);g.lineWidth=3;g.strokeStyle='#cff2ff';
    g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke();
  });
  for(const y of [level+1.22,level-1.22])box(parent,navy,0,y,-.48,width,.069,.107);
  const dim=group(parent);
  const sky=flat(0xffffff);
  const span=box(dim,sky,0,0,0,1,.027,.018);
  const tips=[-1,1].map(sign=>{
    const g=group(dim);
    for(const slope of [-1,1])box(g,sky,-sign*.063,slope*.036,0,.149,.023,.017).rotation.z=-sign*slope*.525;
    for(let i=1;i<6;i++)box(g,sky,0,-i*.086,0,.016,.045,.013);
    return g;
  });
  label(dim,0,.17,.007,.395,.338,'λ','#0761aa','#ffffff',.94);
  dim.traverse(o=>{o.castShadow=false});
  let previous;
  return s=>{
    const spring=s.mode==='spring',captured=s.phase==='captured';
    const key=s.mode+'/'+captured;
    if(key!==previous){
      previous=key;
      caption.update((g,W,H)=>{
        const mode=spring?(en?'LONGITUDINAL':'SÓNG DỌC'):(en?'TRANSVERSE':'SÓNG NGANG');
        text(g,mode,W*.116,H*.53,H*.66,'#ffffff',W*.216);
        if(!captured){
          text(g,spring?'u ↔':'u ↕   ×6',W*.5,H*.53,H*.64,'#ffe469',W*.24);
        }
        if(!captured)text(g,en?'Propagation':'Truyền sóng',W*.828,H*.53,H*.64,'#ffffff',W*.19);
        g.fillStyle='#e3fffa';g.fillRect(W*.928,H*.48,W*.052,H*.078);
        g.beginPath();g.moveTo(W*.973,H*.33);g.lineTo(W*.993,H*.52);g.lineTo(W*.973,H*.72);g.fill();
      });
    }
    dim.visible=captured;
    if(captured){
      // At freeze a crest / compression is λ/4 from the absorber.
      // Select the pair nearest the centre of the apparatus.
      const length=scale*speed(s)/s.frequency;
      const centre=5.55-length*(.75+Math.max(0,Math.round(5.55/length-.75)));
      const height=spring?.743:.349+scale*s.amplitude*.006;
      dim.position.set(centre,level+height,.053);
      span.scale.x=length;
      tips[0].position.x=-length/2;tips[1].position.x=length/2;
    }
  };
}
