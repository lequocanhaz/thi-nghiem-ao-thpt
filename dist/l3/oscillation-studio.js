import * as T from '../vendor/three.module.min.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {drawingSize, modes} from './laboratory-quality.js?v=123';
import {radianLabel} from './oscillation-phase.js?v=125';

const PI=Math.PI, tau=PI*2, cx=5.48, springX=1.15, px=.08;
export const unit=.188, graphWidth=9.05;
const graphHeight=5.45, graphZ=.266;
const leftAxis=.76, comparisonHeight=1.869, comparisonCycles=1.5;

// Keep two complete crests legible even at the limits of m and k.
// The bracket below the paper shows the actual time between the crests.
export function wavelength(period, comparing) {
  return comparing ? (graphWidth-leftAxis-.22)/comparisonCycles : Math.max(2.55, Math.min(3.83, 3.83*period/2));
}

export function createOscillationStudio({canvas,paper,t}) {
  const english=t(['vi','en'])==='en';
  const decimal=new Intl.NumberFormat(english?'en-US':'vi-VN',{maximumFractionDigits:3});
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const gl=renderer.getContext();
  const maxSide=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  let mobile=false,small=false,disposed=false,lastFrame,mode='auto';
  const paperCtx=paper.getContext('2d');
  const scene=new T.Scene(), cam=new T.OrthographicCamera(-10.3,10.3,3.925,-3.925,.1,100);
  const labels=[];
  let environment;
  try{
    return build();
  } catch(error){
    destroy();
    throw error;
  }

  function destroy() {
    if(disposed)return;
    disposed=true;
    const resources=new Set();
    scene.traverse(node=>{
      if(node.isInstancedMesh)resources.add(node);
      if(node.isLight)node.shadow?.dispose();
      if(node.geometry)resources.add(node.geometry);
      if(node.material){
        if(node.material.map)resources.add(node.material.map);
        resources.add(node.material);
      }
    });
    for(const resource of resources)resource.dispose();
    resources.clear();
    scene.clear();
    labels.length=0;
    environment?.dispose();
    renderer.dispose();
    if(!gl.isContextLost())renderer.forceContextLoss();
  }

  function build() {
    renderer.toneMapping=T.NeutralToneMapping;
    renderer.toneMappingExposure=1.016;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    cam.position.set(0,4.36,50);cam.lookAt(0,0,0);
    const pm=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
    try {
      environment=pm.fromScene(studio,.04,.1,100,{size:256});
      scene.environment=environment.texture;
      scene.environmentIntensity=.59;
    } finally {pm.dispose();studio.dispose()}
    const key=new T.DirectionalLight(0xfff6e9,1.85);
    key.position.set(-7,11,6);key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-13,right:13,top:10,bottom:-10,near:.2,far:42});
    key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.007;key.shadow.bias=-.00015;key.shadow.radius=4;
    const fill=new T.DirectionalLight(0xe7efff,.78);fill.position.set(9,5,9);
    const topLight=new T.DirectionalLight(0xfff6dc,1.12);topLight.position.set(2,8,-9);
    scene.add(key,fill,topLight,new T.HemisphereLight(0xe9f6ff,0xffe8dc,.42));
    const mat=(color,roughness=.38,metalness=.09)=>new T.MeshStandardMaterial({color,roughness,metalness});
    const silver=mat(0xc4d3e0,.23,.89),brushed=mat(0xb7c9d9,.36,.73),blue=new T.MeshPhysicalMaterial({color:0x1045bf,roughness:.32,metalness:.21,clearcoat:.31,clearcoatRoughness:.21}),sky=mat(0x408bec,.26,.17),ink=mat(0x102d61,.42,.18),white=mat(0xf2f4f7),mist=mat(0xe7eef6),black=mat(0x2b3852),gold=mat(0xf3a133,.25,.57),steel=mat(0x748aac,.26,.84);
    function group(x=0,y=0,z=0,parent=scene){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
    function mesh(geo,m,x,y,z,parent=scene){
      const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o;
    }
    const cache=new Map();
    function box(w,h,d,x,y,z,m,r=.04,parent=scene){
      const key=[w,h,d,r].join('/');
      if(!cache.has(key)){
        const geo=new T.BoxGeometry(w,h,d,r?6:1,r?6:1,r?6:1);
        if(r){
          r=Math.min(r,.49*Math.min(w,h,d));
          const p=geo.attributes.position,n=geo.attributes.normal;
          const v=new T.Vector3(),b=new T.Vector3(),dims=new T.Vector3(w,h,d).multiplyScalar(.5),hi=dims.clone().addScalar(-r),lo=hi.clone().negate();
          for(let i=0;i<p.count;i++){
            v.fromBufferAttribute(p,i);
            for(const a of ['x','y','z']){
              const t=Math.abs(v[a])/dims[a];
              v[a]=Math.sign(v[a])*(t>.95?dims[a]:t>.55?hi[a]+r*.55:t>.25?hi[a]:0);
            }
            b.copy(v).clamp(lo,hi);v.sub(b).normalize();n.setXYZ(i,v.x,v.y,v.z);
            b.addScaledVector(v,r);p.setXYZ(i,b.x,b.y,b.z);
          }
        }
        cache.set(key,geo);
      }
      return mesh(cache.get(key),m,x,y,z,parent);
    }
    function cyl(r,len,x,y,z,m,dir='z',parent=scene){
      const o=mesh(new T.CylinderGeometry(r,r,len,r>1?192:64),m,x,y,z,parent);
      if(dir==='z')o.rotation.x=PI/2;if(dir==='x')o.rotation.z=PI/2;return o;
    }
    function ring(r,t,x,y,z,m,parent=scene){return mesh(new T.TorusGeometry(r,t,24,240),m,x,y,z,parent)}
    function bolt(x,y,z,m=silver,p=scene,r=.072){
      cyl(r,.04,x,y,z,m,'z',p);
      cyl(.47*r,.015,x,y,z+.023,black,'z',p);
      box(r*.85,r*.14,.015,x,y,z+.034,brushed,0,p).rotation.z=PI/5;
    }
    function label(w,h,x,y,z,res,draw,parent=scene,transparent=true){
      const c=document.createElement('canvas');c.width=res;c.height=Math.round(res*h/w);
      const g=c.getContext('2d'),tex=new T.CanvasTexture(c);
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent,toneMapped:false}),x,y,z,parent);
      o.castShadow=o.receiveShadow=false;
      g.scale(c.width/w,c.height/h);
      let last;
      function update(arg){last=arg;g.clearRect(0,0,w,h);g.save();draw(g,w,h,arg);g.restore();tex.needsUpdate=true}
      labels.push(()=>update(last));
      update();
      return {paint:update,o,tex};
    }
    function text(g,str,x,y,size,color='#193761',align='center',weight=600, maxWidth){
      g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px "Be Vietnam Pro", system-ui, sans-serif';g.fillText(str,x,y,maxWidth??50)
    }
    function stroke(g,x,y,X,Y,c,w=.012,dash=[]){
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=c;g.setLineDash(dash);g.stroke();g.setLineDash([]);
    }
    function circle(g,x,y,r,c,width=.018,dashed=false){
      g.lineWidth=width;g.strokeStyle=c;g.beginPath();if(dashed)g.setLineDash([.08,.065]);g.arc(x,y,r,0,tau);g.stroke();g.setLineDash([]);
    }
    function decal(w,h,x,y,z,txt,size,colour,p=scene){
      return label(w,h,x,y,z,Math.min(1536,Math.round(w*304)),(g,w,h)=>text(g,txt,w/2,h/2,size,colour,'center',700),p);
    }
    label(49,22,0,2,-5,1700,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,w,h);a.addColorStop(0,'#c4d4eb');a.addColorStop(.38,'#ebf4ff');a.addColorStop(.62,'#dae8f8');a.addColorStop(1,'#afc3df');g.fillStyle=a;g.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,255,.34)';g.beginPath();g.moveTo(i*3.8,0);g.lineTo(i*3.8+2.8,0);g.lineTo(i*3.8-9,h);g.lineTo(i*3.8-11.8,h);g.fill()}
    },scene,false);
    box(55,.16,36,0,-3.68,1,mat(0xe3eaf4,.64),0);
    for(const x of [-8.8,8.8]){
      box(.87,.2,2.17,x,-3.5,.03,black,.075);
      box(1.2,.19,2.43,x,-3.36,.04,brushed,.075);
      box(1,.11,2.35,x,-3.2,.045,blue,.04);
    }
    box(19.55,.42,1.46,0,-3.10,0,blue,.12);
    box(19.45,.082,1.49,0,-2.89,0,brushed,.032);
    box(19.37,.39,.64,0,3.21,-.18,blue,.087);
    box(19.3,.065,.62,0,3.43,-.18,sky,.026);
    for(const x of [-9.41,9.41]){
      box(.44,6.08,.62,x,.07,-.19,white,.065);
      box(.118,6.08,.05,x-.102,.07,.127,brushed,.02);
      for(const y of [3.21,-3.08]){
        box(.57,.44,.12,x,y,y>0?.155:.694,blue,.045);bolt(x,y,y>0?.23:.777)
      }
    }
    for(const x of [-8.4,-1.45,3.24,7.8])bolt(x,3.205,.16,silver,scene,.058);
    for(const x of [-8.97,.16]){
      cyl(.17,5.64,x,0,.09,white,'y');
      for(const y of [-2.79,2.79]){
        cyl(.195,.19,x,y,.085,brushed,'y');cyl(.197,.065,x,y*.97,.085,blue,'y');
        cyl(.086,.23,x,y*1.063,.085,steel,'y');
      }
    }
    box(9.15,5.47,.26,-4.43,0,-.15,mist,.065);

    // Every scale, including the pen, is registered to the same plane in the
    // slightly elevated orthographic view. Cancel the small depth parallax.
    const alignZ=z=>(z-graphZ)*cam.position.y/cam.position.z;
    const graph=label(graphWidth,graphHeight,px-graphWidth/2,0,graphZ,2048,(g,w,h,s)=>{
      if(!s)return;
      const mid=h/2,multi=s.traceV||s.traceA,spacing=wavelength(s.T,multi),amp=multi?comparisonHeight:s.A*unit;
      const left=leftAxis,right=multi?w-.22:w,tx=mobile?.265:.218;
      const bg=g.createLinearGradient(0,0,w,0);
      for(const [u,c] of [[0,'#cedced'],[.024,'#f1f7ff'],[.1,'#fcfeff'],[.92,'#fffefd'],[1,'#eef6ff']])bg.addColorStop(u,c);
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      const delta=multi?spacing/28:spacing/20,offset=(s.p*spacing)%delta;
      for(let i=0;i<w/delta+1;i++){
        const x=right-i*delta-offset;
        stroke(g,x,.68,x,h-.55,'#d7e8f8',.009)
      }
      const grid=multi?amp/10:unit;
      for(let i=-10;i<=10;i++)stroke(g,0,mid+i*grid,w,mid+i*grid,i%(multi?5:4)?'#d9e8f7':'#c5daf0',i%4?.009:.014);
      for(let i=-1;i<=24;i++){
        const x=right-(s.p+i/4)*spacing;
        if(x>=left&&x<=right)stroke(g,x,.73,x,h-.6,i%4?'#bfd5ec':'#a8c2e2',i%4?.012:.018)
      }
      if(s.A>0)for(const dir of [-1,1]){
        const y=mid-dir*amp;
        stroke(g,left,y,right,y,'#6087b7',.019,[.1,.076]);
      }
      stroke(g,left,mid,w,mid,'#4a6d98',.027);
      stroke(g,left,h-.66,left,.708,'#4a6d98',.024);
      for(const i of [-1,1])stroke(g,left,.708,left+i*.058,.836,'#4a6d98',.024);
      for(const i of [-1,1])stroke(g,w-.055,mid,w-.19,mid+i*.064,'#59769a',.022);
      if(s.A<=0){
        text(g,'0',.631,mid,tx,'#244778','right',700);
        text(g,t(['Kéo vật để đặt biên độ','Drag the mass to set the amplitude']),w/2,mid-.55,tx+.032,'#174c8b');
        text(g,'x (cm)',.252,h-.32,tx,'#274a77','left',700);
        text(g,'t (s)',w-.16,h-.32,tx,'#294b73','right',700);
        return;
      }
      const scale=multi?1:Math.max(2,s.A);
      for(const d of [-1,0,1]){
        text(g,d===0?'0':(d>0?'+':'−')+decimal.format(scale),.654,mid-d*(multi?amp:scale*unit),tx+.012,'#244778','right',700,.54);
      }
      if(multi)stroke(g,right,.72,right,h-.635,'#8ca5c4',.021,[.048,.062]);
      g.save();g.beginPath();g.rect(left,.68,w-left,h-1.29);g.clip();
      const trace=(offset,color,weight,dash,fill,mark)=>{
        const y=x=>mid-amp*Math.sin(tau*(s.p+(x-right)/spacing+offset));
        g.beginPath();
        for(let i=0;i<=840;i++){
          const x=left+(right-left)*i/840;
          if(i)g.lineTo(x,y(x));else g.moveTo(x,y(x))
        }
        g.setLineDash(dash);g.lineWidth=weight;g.strokeStyle=color;g.lineJoin='round';g.lineCap='round';g.stroke();g.setLineDash([]);
        if(fill){
          g.lineTo(w,mid);g.lineTo(left,mid);g.closePath();
          const wash=g.createLinearGradient(0,mid-amp,0,mid+amp);
          wash.addColorStop(0,'#2e76d628');wash.addColorStop(.5,'#3485ee0b');wash.addColorStop(1,'#2e76d628');
          g.fillStyle=wash;g.fill();
        }
        if(mark){
          const x=right;
          g.fillStyle=color;g.strokeStyle='white';g.lineWidth=.024;
          g.beginPath();g.arc(x,y(right),.081,0,tau);g.fill();g.stroke()
        }
      };
      if(s.traceA)trace(.5,'#d35311',.058,[.014,.116],false,true);
      if(s.traceV)trace(.25,'#008578',.049,[.137,.1],false,true);
      trace(0,'#165dda',.055,[],!multi,multi);
      g.restore();
      const first=w-((s.p-.25+1)%1)*spacing,peak=first-spacing;
      if(!multi){
        for(const x of [peak,first]){
          g.beginPath();g.fillStyle='#155bd1';g.arc(x,mid-amp,.069,0,tau);g.fill();
          stroke(g,x,mid-amp+.1,x,h-.342,'#73a0dd',.014,[.064,.075]);
        }
        const y=h-.324,c=(first+peak)/2;
        stroke(g,peak,y,first,y,'#1666cf',.025);
        for(const x of [peak,first])stroke(g,x,y-.085,x,y+.085,'#1666cf',.026);
        g.fillStyle='#f8fbff';g.fillRect(c-.89,y-.16,1.78,.32);
        text(g,'T = '+decimal.format(s.T)+' s',c,y,tx,'#164ea9','center',700,1.74)
        text(g,'x (cm)',.252,h-.32,tx,'#274a77','left',700);
      }else{
        let x=.29;
        for(const [str,col] of [[t(['Chuẩn hóa','Normalized']),'#29476e'],['x/A','#165dda'],...(s.traceV?[['v/(ωA)','#00776b']]:[]),...(s.traceA?[['a/(ω²A)','#b7460b']]:[])]){
          text(g,str,x,h-.32,tx,col,'left',700);x+=g.measureText(str).width+.26;
        }
      }
      if(multi)text(g,decimal.format(1.5)+' T = '+decimal.format(1.5*s.T)+' s',w-.16,h-.32,tx,'#294b73','right',700);
      else if(first<w-1.02)text(g,'t (s)',w-.16,h-.32,tx,'#294b73','right',700);
      else text(g,'t (s)',1.83,h-.32,tx,'#294b73','left',700);
    },scene,false);
    graph.tex.generateMipmaps=false;graph.tex.minFilter=T.LinearFilter;
    // Vertical guide with collar, load, writing arm and pen at the paper edge.
    box(1.43,5.92,.35,springX,.04,-.31,white,.07);
    for(const x of [.61,1.7]){
      cyl(.043,5.96,x,.04,.11,silver,'y');
      for(const d of [-1,1])cyl(.084,.18,x,d*2.91,.11,blue,'y')
    }
    box(1.25,.225,.57,springX,2.98,.19,brushed,.05);
    box(.66,.17,.54,springX,2.86,.23,blue,.038);
    const topY=2.81;
    const load=group(springX,0,.45);
    box(1.23,.185,.28,-.42,0,.055,brushed,.05,load);
    box(.96,.61,.64,0,0,0,blue,.082,load);
    box(.93,.085,.55,0,.336,0,silver,.03,load);
    box(.93,.085,.55,0,-.336,0,brushed,.03,load);
    cyl(.11,.14,0,.422,0,gold,'y',load);
    for(const d of [-1,1]){
      cyl(.099,.53,d*.54,0,-.34,brushed,'y',load);
      cyl(.106,.075,d*.54,.194,-.34,ink,'y',load);
      cyl(.106,.075,d*.54,-.194,-.34,ink,'y',load);
    }
    const massLabel=label(.88,.32,0,0,.322,320,(g,w,h,grams=0)=>{
      text(g,grams+' g',w/2,h/2,.215,'#ffffff','center',700,w-.024)
    },load);
    cyl(.11,.5,-.8,0,.094,ink,'x',load);cyl(.136,.16,-.944,0,.094,sky,'x',load);
    cyl(.095,.25,-1.07,0,.064,blue,'z',load);
    cyl(.061,.28,-1.07,0,.065,white,'z',load);
    const turns=8,segments=448,radial=16;
    const coil=mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(0,0,0),new T.Vector3(0,1,0)),segments,.04,radial),mat(0xa6bcd2,.21,.83),springX,0,.45);
    coil.frustumCulled=false;
    function bend(end){
      const {position,normal}=coil.geometry.attributes;
      const l=topY-end,tube=Math.min(.03,l/(turns*2.25));
      for(let i=0;i<=segments;i++){
        const u=i/segments,a=u*tau*turns,cs=Math.cos(a),sn=Math.sin(a);
        const r=.265*Math.min(1,u*35,(1-u)*35),pitch=l/(tau*turns*.265);
        for(let k=0;k<=radial;k++){
          const theta=k*tau/radial,c=Math.cos(theta),s=Math.sin(theta),j=i*(radial+1)+k;
          const nx=c*cs+s*sn*pitch,ny=-s,nz=c*sn-s*cs*pitch;
          position.setXYZ(j,r*cs+tube*nx,topY-u*l+tube*ny,r*sn+tube*nz);normal.setXYZ(j,nx,ny,nz);
        }
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
    // The physical bezel is fixed. The blue orbit and the ruler have the same
    // scale as the plotted displacement, even after the amplitude changes.
    box(7.30,5.83,.33,5.53,.025,-.41,white,.11);
    for(const x of [2.2,8.87])bolt(x,-2.51,-.22,brushed);
    cyl(2.821,.21,cx,alignZ(0),-.105,blue);
    ring(2.73,.095,cx,alignZ(.003),.003,brushed);
    ring(2.65,.023,cx,alignZ(.041),.041,ink);
    ring(2.775,.014,cx,alignZ(.09),.09,silver);
    cyl(2.641,.065,cx,alignZ(.023),.023,white);
    const numeralBounds=[];
    const dial=label(5.26,5.26,cx,alignZ(.067),.067,1792,(g,w,h,A=8)=>{
      const R=A*unit;g.translate(w/2,h/2);
      const face=g.createRadialGradient(.14,-.3,0,0,0,2.616);
      face.addColorStop(0,'#ffffff');face.addColorStop(.83,'#f8fbff');face.addColorStop(.965,'#eff6ff');face.addColorStop(1,'#c8dbed');
      g.beginPath();g.fillStyle=face;g.arc(0,0,2.625,0,tau);g.fill();
      const inner=g.createLinearGradient(0,-R,0,R||1);
      inner.addColorStop(0,'#eaf5ff');inner.addColorStop(1,'#cfe5ff');
      g.beginPath();g.fillStyle=inner;g.arc(0,0,R,0,tau);g.fill();
      for(let step=0;step<144;step++){
        const a=step*tau/144,s=Math.sin(a),c=Math.cos(a),major=step%12===0,mid=step%6===0;
        const r=major?2.42:mid?2.475:2.524;
        stroke(g,2.58*c,-2.58*s,r*c,-r*s,major?'#164694':mid?'#32588b':'#708aae',major?.042:mid?.024:.014)
      }
      numeralBounds.length=0;
      for(let step=0;step<24;step++){
        if(step%2 && (small||step%3))continue;
        const phase=step/24,a=phase*tau,major=step%6===0;
        const radius=major?2.254:2.232;
        const x=radius*Math.cos(a),y=-radius*Math.sin(a);
        const size=small?(major?.235:.218):major?.21:.175;
        const str=radianLabel(phase,english);
        const maxWidth=small?.75:.488;
        text(g,str,x,y,size,major?'#104898':'#324f75','center',major?700:600,maxWidth);
        numeralBounds.push({x:cx+x,y:-y,w:Math.min(maxWidth,g.measureText(str).width)/2+.076,h:size*.64+.028});
      }
      if(!R)return;
      // The horizontal diameter runs exactly from (-A,0) to (+A,0).
      // Only the moving projection P is read vertically for x=A sin(phi).
      stroke(g,0,-R,0,R,'#6284a7',.018,[.076,.065]);
      circle(g,0,0,R,'#155cca',.037);
      stroke(g,-R,0,R,0,'#0b489e',.052);
      for(const d of [-1,1]){
        const x=d*R;
        g.beginPath();g.fillStyle='#0b489e';g.arc(x,0,.064,0,tau);g.fill();
        if(R>.58)for(const sign of [-1,1])stroke(g,x-.035*d,0,x-d*.17,sign*.078,'#0b489e',.038)
      }
    });
    const ends=[-1,1].map(dir=>label(.61,.35,0,0,.105,216,(g,w,h)=>{
      g.fillStyle='#f1f8ff';g.beginPath();g.roundRect(.006,.01,w-.012,h-.02,.08);g.fill();
      text(g,dir<0?'−A':'+A',w/2,h/2,.255,'#08479e','center',700);
    }).o);
    const arm=group(cx,alignZ(.18),.18),radiusBar=box(1,.147,.147,.5,0,0,brushed,.054,arm);
    const inset=box(1,.043,.02,.5,0,.086,blue,.018,arm);
    // Hairline pointer on the outer graduated ring, independent of orbit size.
    const pointer=group(cx,alignZ(.14),.14);
    const pointerPaint=new T.MeshBasicMaterial({color:0xec5b05,toneMapped:false});
    mesh(new T.ConeGeometry(.085,.18,3),pointerPaint,2.521,0,0,pointer).rotation.z=PI/2;
    box(.082,.035,.021,2.595,0,.015,pointerPaint,.008,pointer);
    // Starting phase of this stopwatch interval, attached to the fixed rim.
    const startMark=group(cx,alignZ(.137),.137);
    const markPaint=new T.MeshBasicMaterial({color:0xf07000,toneMapped:false});
    box(.235,.046,.015,2.525,0,0,markPaint,.005,startMark);
    cyl(.047,.026,2.632,0,0,markPaint,'z',startMark);
    const hubY=alignZ(.22);
    cyl(.213,.22,cx,hubY,.18,ink);cyl(.179,.25,cx,hubY,.19,silver);cyl(.153,.275,cx,hubY,.21,ink);
    decal(.27,.27,cx,alignZ(.36),.36,'O',.215,'#ffffff');
    const ball=group(cx,0,.45);
    cyl(.27,.085,0,0,-.108,white,'z',ball);
    const enamel=new T.MeshPhysicalMaterial({color:0xfc5f0b,metalness:.04,roughness:.3,clearcoat:.5,clearcoatRoughness:.19});
    mesh(new T.SphereGeometry(.235,64,40),enamel,0,0,.047,ball);
    ring(.263,.023,0,0,-.051,gold,ball);
    decal(.34,.33,0,.018,.3,'M',.245,'#ffffff',ball);
    const guide=group(0,0,.82);
    const dots=new T.InstancedMesh(new T.BoxGeometry(.089,.038,.027),new T.MeshBasicMaterial({color:0xde5a12,toneMapped:false}),64);
    dots.frustumCulled=false;guide.add(dots);
    const P=group(cx,0,.86);
    cyl(.115,.05,0,0,0,white,'z',P);cyl(.086,.081,0,0,0,blue,'z',P);
    const pLabel=decal(.38,.36,0,0,.061,'P',.235,'#1149ad',P).o;
    const arc=label(1.82,1.82,cx,alignZ(.079),.079,496,(g,w,h,s={p:0,A:8})=>{
      g.translate(w/2,h/2);
      const r=Math.min(.745,s.A*unit*.68),end=-s.p*tau;
      g.beginPath();g.moveTo(0,0);g.arc(0,0,r,0,end,true);g.closePath();g.fillStyle='#ffbb434d';g.fill();
      g.beginPath();g.arc(0,0,r,0,end,true);g.strokeStyle='#d47109';g.lineWidth=.039;g.stroke();
      if(r>.4&&s.p>.09){
        const t=end+.154;
        g.save();g.translate(r*Math.cos(t),r*Math.sin(t));g.rotate(t);
        g.fillStyle='#c05a02';g.beginPath();g.moveTo(0,-.07);g.lineTo(-.067,.09);g.lineTo(.065,.09);g.fill();g.restore()
      }
    });
    decal(4,.33,-4.43,3.207,.165,t(['BĂNG GIẤY GHI DAO ĐỘNG','OSCILLATION TRACE']),.196,'#ffffff');
    decal(2.5,.33,springX,3.207,.165,t(['LÒ XO','SPRING']),.196,'#ffffff');
    decal(3.65,.33,cx,3.207,.165,t(['VÒNG TRÒN PHA','PHASE CIRCLE']),.196,'#ffffff');
    decal(2.5,.32,-7.68,-3.107,.738,'Quanh Lab',.229,'#ffffff');
    const formula=decal(4,.32,-.15,-3.107,.738,'x = A sin φ',.224,'#ffffff').o;
    decal(2.1,.3,8,-3.107,.738,'QL   /   002',.18,'#ddedff');
    for(const x of [-6.12,6.7])box(.04,.222,.02,x,-3.096,.736,gold,.008);
    for(const x of [-2.8,3.3])bolt(x,-3.11,.749,silver,scene,.05);
    cyl(.062,.035,-8.78,-3.105,.747,new T.MeshBasicMaterial({color:0x4df6d0,toneMapped:false}));
    let previousScale='',previousMass;
    const dotTransform=new T.Matrix4();

    function drawMobilePaper(s) {
      if(paper.width!==1440||paper.height!==735){paper.width=1440;paper.height=735}
      const img=graph.tex.image,top=Math.round(img.height*.122);
      paperCtx.clearRect(1424,0,16,735);
      paperCtx.drawImage(img,0,top,img.width,img.height-top,0,0,1424,735);
      if(!s.A||s.traceV||s.traceA)return;
      const y=735*((.5-s.pos*unit/graphHeight)*img.height-top)/(img.height-top);
      paperCtx.beginPath();paperCtx.arc(1424,y,14,0,tau);
      paperCtx.fillStyle='#1855d7';paperCtx.fill();
      paperCtx.lineWidth=5;paperCtx.strokeStyle='#fff';paperCtx.stroke();
    }

    function paint(s) {
      if(disposed||!s)return;
      lastFrame=s;
      const y=s.pos*unit,x=cx+s.A*unit*Math.cos(s.p*tau);
      const scale=s.A+'-'+small;
      if(scale!==previousScale){
        previousScale=scale;dial.paint(s.A);
      }
      if(previousMass!==s.massKg){
        previousMass=s.massKg;
        massLabel.paint(decimal.format(s.massKg*1000));
      }
      startMark.visible=s.A>0&&Number.isFinite(s.startP);
      if(startMark.visible)startMark.rotation.z=s.startP*tau;
      load.position.y=y+alignZ(.55);bend(load.position.y+.44);
      graph.o.visible=!mobile;
      arm.visible=ball.visible=pointer.visible=guide.visible=arc.o.visible=s.A>0;
      ball.position.set(x,y+alignZ(.497),.45);arm.rotation.z=pointer.rotation.z=s.p*tau;
      ball.scale.setScalar(Math.min(1,Math.max(.5,s.A*.37)));
      radiusBar.position.x=inset.position.x=unit*s.A/2;radiusBar.scale.x=inset.scale.x=unit*s.A;
      const R=s.A*unit;
      for(let i=0;i<2;i++){
        const d=i*2-1;
        ends[i].visible=R>0;
        ends[i].position.set(cx+d*Math.max(.36,R),alignZ(.105)-.388,.105);
      }
      guide.position.y=y+alignZ(.82);P.position.y=y+alignZ(.86);
      let n=0;
      for(let u=1.86;u<Math.max(x,cx)-.108;u+=.157){
        if(Math.abs(u-x)<.308||Math.abs(u-cx)<.21)continue;
        if(Math.abs(y)<.069&&Math.abs(u-cx)<R+.07)continue;
        if(Math.abs(y+.388)<.19&&Math.abs(Math.abs(u-cx)-R)<.34)continue;
        if(numeralBounds.some(label=>Math.abs(label.y-y)<label.h&&Math.abs(label.x-u)<label.w))continue;
        dots.setMatrixAt(n++,dotTransform.makeTranslation(u,0,0));
      }
      dots.count=n;dots.instanceMatrix.needsUpdate=true;
      P.visible=Math.abs(x-cx)>.35&&Math.abs(y)>.236;
      pLabel.visible=Math.abs(y)>.50&&Math.abs(x-cx)>.39;
      pLabel.position.set(x>cx?-.193:.193,-Math.sign(y)*.22,.061);
      formula.position.x=mobile?4.93:-.15;
      arc.paint(s);graph.paint(s);
      if(mobile)drawMobilePaper(s);
      renderer.render(scene,cam);
    }

    function resize(quality=mode) {
      if(disposed)return;
      mode=Object.hasOwn(modes,quality)?quality:'auto';
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height)return;
      mobile=paper.clientWidth>0;
      small=mobile||width<1010;
      const target=mode==='auto' && width>=2400 ? '4k' : mode;
      const [w,h]=drawingSize(width,height,target,window.devicePixelRatio||1,false,maxSide);
      if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
      canvas.dataset.quality=mode;
      canvas.dataset.buffer=gl.drawingBufferWidth+'×'+gl.drawingBufferHeight;
      cam.left=mobile?10.3-20.6/1.98:-10.3;
      cam.top=(cam.right-cam.left)*height/(2*width);
      cam.bottom=-cam.top;
      cam.updateProjectionMatrix();
      paint(lastFrame);
    }

    // A material with canvas text must be redrawn after the font becomes available.
    if(document.fonts){
      Promise.all([600,700].map(weight=>document.fonts.load(weight+' 16px "Be Vietnam Pro"'))).then(()=>{
        if(disposed)return;
        for(const draw of labels)draw();
        paint(lastFrame);
      },()=>{ /* The system typeface is already in use. */ });
    }
    resize();
    return {paint,destroy,resize};
  }
}
