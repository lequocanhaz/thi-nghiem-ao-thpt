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
  let environment,backdrop;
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
    backdrop?.dispose();
    environment?.dispose();
    renderer.dispose();
    if(!gl.isContextLost())renderer.forceContextLoss();
  }

  function build() {
    renderer.toneMapping=T.NeutralToneMapping;
    renderer.toneMappingExposure=1.016;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.autoUpdate=false;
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
    // The camera is fixed. Bake the housing once at the selected resolution,
    // leaving the spring, the pen and the phase mechanism in the live scene.
    const housing=new T.Group(),moving=new T.Group();
    scene.add(housing,moving);
    let mount=housing;
    function group(x=0,y=0,z=0,parent=mount){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
    function mesh(geo,m,x,y,z,parent=mount){
      const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o;
    }
    const cache=new Map();
    function box(w,h,d,x,y,z,m,r=.04,parent=mount){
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
    function cyl(r,len,x,y,z,m,dir='z',parent=mount){
      const o=mesh(new T.CylinderGeometry(r,r,len,r>1?192:64),m,x,y,z,parent);
      if(dir==='z')o.rotation.x=PI/2;if(dir==='x')o.rotation.z=PI/2;return o;
    }
    function ring(r,t,x,y,z,m,parent=mount){return mesh(new T.TorusGeometry(r,t,24,240),m,x,y,z,parent)}
    function bolt(x,y,z,m=silver,p=mount,r=.072){
      cyl(r,.04,x,y,z,m,'z',p);
      cyl(.47*r,.015,x,y,z+.023,black,'z',p);
      box(r*.85,r*.14,.015,x,y,z+.034,brushed,0,p).rotation.z=PI/5;
    }
    function label(w,h,x,y,z,res,draw,parent=mount,transparent=true,rows=Math.round(res*h/w)){
      const c=document.createElement('canvas');c.width=res;c.height=rows;
      const g=c.getContext('2d'),tex=new T.CanvasTexture(c);
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent,depthWrite:!transparent,toneMapped:false}),x,y,z,parent);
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
    function decal(w,h,x,y,z,txt,size,colour,p=mount){
      return label(w,h,x,y,z,Math.min(1536,Math.round(w*304)),(g,w,h)=>text(g,txt,w/2,h/2,size,colour,'center',700),p);
    }
    label(49,22,0,2,-5,1700,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,w,h);a.addColorStop(0,'#c4d4eb');a.addColorStop(.38,'#ebf4ff');a.addColorStop(.62,'#dae8f8');a.addColorStop(1,'#afc3df');g.fillStyle=a;g.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,255,.34)';g.beginPath();g.moveTo(i*3.8,0);g.lineTo(i*3.8+2.8,0);g.lineTo(i*3.8-9,h);g.lineTo(i*3.8-11.8,h);g.fill()}
    },mount,false);
    // Stack the pads from the worktop up. The instrument rests on both
    // rubber soles; only the load is suspended from the top rail.
    const desk=-3.6,pad=.14,shoe=.10,railBottom=-3.1-.42/2,front=1.66;
    const mounting=railBottom-desk-pad-shoe;
    box(55,.38,11,0,desk-.22,front-5.5,mat(0xb9895d,.57,.03),0);
    box(55,.03,11,0,desk-.015,front-5.5,mat(0xf3e7cd,.61,.03),0);
    box(55,.025,.008,0,desk-.102,front,mat(0xe4c395,.55,.03),0);
    const underRail=label(21.6,4.1,0,desk+.001,-.50,1056,(g,w,h)=>{
      g.fillStyle='#25355328';g.shadowColor='#15315775';g.shadowBlur=37;
      g.beginPath();g.roundRect(1.4,.94,w-2.8,h-1.97,.54);g.fill();
    });
    underRail.o.rotation.x=-PI/2;
    for(const x of [-8.8,8.8]){
      // Contact occlusion is anchored to the same world plane as the sole.
      // The low viewing angle makes the shadow-map bias visible at the feet.
      const shadow=label(2.06,3.18,x,desk+.002,.03,320,(g,w,h)=>{
        g.translate(w/2,h/2);
        g.fillStyle='rgba(24,38,60,.50)';
        g.shadowColor='#151e32';g.shadowBlur=29;
        g.beginPath();g.roundRect(-.46,-1.10,.92,2.2,.10);g.fill();
      });
      shadow.o.rotation.x=-PI/2;
      box(.87,pad,2.17,x,desk+pad/2,.03,black,.062);
      box(1.2,shoe,2.43,x,desk+pad+shoe/2,.04,brushed,.05);
      box(1,mounting,2.35,x,desk+pad+shoe+mounting/2,.045,blue,.035);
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
    for(const x of [-8.4,-1.45,3.24,7.8])bolt(x,3.205,.16,silver,housing,.058);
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
    mount=moving;
    const graph=label(graphWidth,graphHeight,px-graphWidth/2,0,graphZ,2048,(g,w,h,s)=>{
      if(!s)return;
      const mid=h/2,multi=s.traceV||s.traceA,spacing=wavelength(s.T,multi),amp=multi?comparisonHeight:s.A*unit;
      const left=leftAxis,right=multi?w-.22:w,tx=mobile?.265:.218;
      const bg=g.createLinearGradient(0,0,w,0);
      for(const [u,c] of [[0,'#cedced'],[.024,'#f1f7ff'],[.1,'#fcfeff'],[.92,'#fffefd'],[1,'#eef6ff']])bg.addColorStop(u,c);
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      const grid=multi?amp/10:unit;
      for(let i=-10;i<=10;i++)stroke(g,0,mid+i*grid,w,mid+i*grid,i%(multi?5:4)?'#d9e8f7':'#c5daf0',i%4?.009:.014);
      if(multi)for(const dir of [-1,1]){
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
      // The fixed cm scale makes two different pulls directly comparable.
      for(const value of multi?[-1,0,1]:[-10,-5,0,5,10]){
        const number=value===0?'0':(value>0?'+':'−')+decimal.format(Math.abs(value));
        text(g,number,.654,mid-value*(multi?amp:unit),tx+.012,'#244778','right',700,.54);
      }
      if(multi)stroke(g,right,.72,right,h-.635,'#8ca5c4',.021,[.048,.062]);
      if(!multi){
        // This bracket always spans one physical period. Keep the scale fixed
        // as the paper scrolls so that the annotation never jumps on wrap.
        const peak=(right+left-spacing)/2,first=peak+spacing;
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
      else text(g,'t (s)',w-.16,h-.32,tx,'#294b73','right',700);
    },mount,false);
    graph.tex.generateMipmaps=false;graph.tex.minFilter=T.LinearFilter;
    // The comparison curves and mobile plot use a repeating strip.
    // Only its UV offset changes with phase during playback.
    const inkStrip=label(1,graphHeight,0,0,graphZ+.006,1216,(g,w,h,s)=>{
      if(!s||!s.A)return;
      const multi=s.traceV||s.traceA;
      const spacing=wavelength(s.T,multi),amp=multi?comparisonHeight:s.A*unit,mid=h/2;
      // Work in the same units as the stationary axes. One winding maps to
      // the full texture width, so the two edges have exactly the same phase.
      g.scale(1/spacing,1);
      const divisions=multi?28:20;
      for(let i=0;i<=divisions;i++){
        const x=spacing*i/divisions,major=i%(divisions/4)===0;
        stroke(g,x,.71,x,h-.61,major?'#bcd4ed':'#dfecf9',major?.013:.009);
      }
      const trace=(offset,color,weight,dashes,fill)=>{
        const points=384;
        g.beginPath();
        for(let i=-2;i<=points+2;i++){
          const x=spacing*i/points,y=mid-amp*Math.sin(tau*(i/points+offset));
          if(i===-2)g.moveTo(x,y);else g.lineTo(x,y);
        }
        g.lineJoin=g.lineCap='round';g.lineWidth=weight;
        g.setLineDash(dashes);g.strokeStyle=color;g.stroke();g.setLineDash([]);
        if(fill){
          g.lineTo(spacing,mid);g.lineTo(0,mid);g.closePath();
          const wash=g.createLinearGradient(0,mid-amp,0,mid+amp);
          wash.addColorStop(0,'#2e76d628');wash.addColorStop(.5,'#3485ee0b');wash.addColorStop(1,'#2e76d628');
          g.fillStyle=wash;g.fill();
        }
      };
      if(s.traceA)trace(.5,'#d35311',.058,[.014,.116],false);
      if(s.traceV)trace(.25,'#008578',.049,[.137,.1],false);
      trace(0,'#165dda',.055,[],!multi);
      if(!multi){
        for(const dir of [-1,1]){
          stroke(g,0,mid-dir*amp,spacing,mid-dir*amp,'#6087b7',.019,[.1,.076]);
        }
        g.beginPath();g.fillStyle='#155bd1';g.arc(spacing*.25,mid-amp,.069,0,tau);g.fill();
        stroke(g,spacing*.25,mid-amp+.1,spacing*.25,h-.61,'#73a0dd',.014,[.064,.075]);
      }
    },moving,true,1228);
    const inkImage=inkStrip.tex.image;
    inkStrip.tex.wrapS=T.RepeatWrapping;
    inkStrip.tex.generateMipmaps=false;inkStrip.tex.minFilter=T.LinearFilter;
    inkStrip.o.material.depthWrite=false;
    const tips=['#165dda','#008578','#d35311'].map(color=>{
      const tip=group(0,0,graphZ+.015);
      mesh(new T.CircleGeometry(.094,32),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),0,0,0,tip);
      mesh(new T.CircleGeometry(.069,32),new T.MeshBasicMaterial({color,toneMapped:false}),0,0,.002,tip);
      return {tip,color};
    });
    // On desktop a pull changes the physical amplitude continuously. Sample
    // x(t) analytically here so even dragging needs no new label or texture.
    const extent=graphWidth-leftAxis;
    const line=mesh(new T.PlaneGeometry(extent,4.10),new T.ShaderMaterial({
      uniforms:{wave:{value:new T.Vector3()}},
      vertexShader:`
        varying vec2 local;
        void main(){
          local=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 local;
        uniform vec3 wave;
        float ink(float distance,float halfWidth,float aa){
          return 1.-smoothstep(halfWidth-aa,halfWidth+aa,distance);
        }
        void main(){
          float x=local.x-${extent/2},y=local.y;
          float turn=wave.x+x/wave.y,amp=wave.z;
          float phase=6.28318530718*turn;
          float height=amp*sin(phase),slope=6.28318530718*amp*cos(phase)/wave.y;
          float aa=fwidth(y)*.55;
          float column=abs(fract(turn*20.+.5)-.5)*wave.y/20.;
          float dx=wave.y*(fract(turn+.25)-.5);
          float grid=ink(column,.005,aa)*.22;
          float guide=ink(abs(dx),.007,aa)*step(y,amp)*step(fract(y/.139),.46);
          float envelope=ink(abs(abs(y)-amp),.0095,aa)*step(fract(x/.176),.57);
          float area=y*y<y*height ? .035+.12*abs(y)/amp : 0.;
          float trace=ink(abs(y-height)*inversesqrt(1.+slope*slope),.0275,aa);
          trace=max(trace,ink(length(vec2(dx,y-amp)),.069,aa));
          float opacity=max(max(grid,area),max(.45*guide,.65*envelope));
          gl_FragColor=vec4(mix(vec3(.25,.49,.77),vec3(.086,.365,.855),trace),max(opacity,trace));
        }`,
      transparent:true,depthWrite:false,toneMapped:false
    }),px-extent/2,0,graphZ+.006);
    let scaleKey='',spacing=0,right=0,previousPull;

    function setPaper(s){
      const multi=s.traceV||s.traceA;
      const key=[s.A>0,s.T,s.traceV,s.traceA,mobile].join('/');
      if(key!==scaleKey){
        scaleKey=key;
        spacing=wavelength(s.T,multi);
        right=graphWidth-(multi?.22:0);
        graph.paint(s);
        if(multi||mobile)inkStrip.paint(s);
        graph.o.visible=!mobile;
        inkStrip.o.visible=!mobile&&multi;
        line.visible=!mobile&&!multi&&s.A>0;
        inkStrip.o.position.x=px-graphWidth+(leftAxis+right)/2;
        inkStrip.o.scale.x=right-leftAxis;
        inkStrip.tex.repeat.x=(right-leftAxis)/spacing;
      }else if(mobile&&!multi&&previousPull!==s.A)inkStrip.paint(s);
      previousPull=s.A;
      line.material.uniforms.wave.value.set(s.p,spacing,s.A*unit);
      inkStrip.tex.offset.x=s.p-inkStrip.tex.repeat.x;
      for(let i=0;i<tips.length;i++){
        const entry=tips[i];
        entry.enabled=!!(multi&&(i===0||i===1&&s.traceV||i===2&&s.traceA));
        entry.tip.visible=!mobile&&entry.enabled;
        if(entry.enabled)entry.tip.position.set(px-graphWidth+right,comparisonHeight*Math.sin(tau*(s.p+i*.25)),graphZ+.015);
      }
    }
    mount=housing;
    // Vertical guide with collar, load, writing arm and pen at the paper edge.
    box(1.43,5.92,.35,springX,.04,-.31,white,.07);
    for(const x of [.61,1.7]){
      cyl(.043,5.96,x,.04,.11,silver,'y');
      for(const d of [-1,1])cyl(.084,.18,x,d*2.91,.11,blue,'y')
    }
    box(1.25,.225,.57,springX,2.98,.19,brushed,.05);
    box(.66,.17,.54,springX,2.86,.23,blue,.038);
    const topY=2.81;
    mount=moving;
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
    const turns=8,segments=384,radial=12;
    // Only pitch and compression vary. Build three helix poses at setup and
    // interpolate between them on the GPU, including their surface normals.
    const helix=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(0,0,0),new T.Vector3(0,1,0)),segments,.04,radial);
    function springPose(length){
      const position=helix.attributes.position.clone(),normal=helix.attributes.normal.clone();
      const tube=Math.min(.03,length/(turns*2.25)),pitch=length/(tau*turns*.265);
      for(let i=0;i<=segments;i++){
        const u=i/segments,a=u*tau*turns,cs=Math.cos(a),sn=Math.sin(a);
        const r=.265*Math.min(1,u*35,(1-u)*35);
        for(let k=0;k<=radial;k++){
          const theta=k*tau/radial,c=Math.cos(theta),s=Math.sin(theta),j=i*(radial+1)+k;
          const nx=c*cs+s*sn*pitch,ny=-s,nz=c*sn-s*cs*pitch;
          position.setXYZ(j,r*cs+tube*nx,topY-u*length+tube*ny,r*sn+tube*nz);normal.setXYZ(j,nx,ny,nz);
        }
      }
      return {position,normal};
    }
    const base=.03*turns*2.25,short=.44,long=4.3;
    const midPose=springPose(base),shortPose=springPose(short),longPose=springPose(long);
    for(const key of ['position','normal']){
      helix.setAttribute(key,midPose[key]);
      helix.morphAttributes[key]=[shortPose[key],longPose[key]];
    }
    const coil=mesh(helix,mat(0xa6bcd2,.21,.83),springX,0,.45);
    coil.frustumCulled=false;
    function bend(end){
      const length=topY-end;
      coil.morphTargetInfluences[0]=Math.max(0,(base-length)/(base-short));
      coil.morphTargetInfluences[1]=Math.max(0,(length-base)/(long-base));
    }
    mount=housing;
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
    const dial=label(5.26,5.26,cx,alignZ(.067),.067,1792,(g,w,h)=>{
      g.translate(w/2,h/2);
      const face=g.createRadialGradient(.14,-.3,0,0,0,2.616);
      face.addColorStop(0,'#ffffff');face.addColorStop(.83,'#f8fbff');face.addColorStop(.965,'#eff6ff');face.addColorStop(1,'#c8dbed');
      g.beginPath();g.fillStyle=face;g.arc(0,0,2.625,0,tau);g.fill();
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
    });
    mount=moving;
    // The orbit grows with A, while the graduations of the bezel stay fixed.
    const orbit=label(3.92,3.92,cx,alignZ(.067),.067,1024,(g,w,h)=>{
      const R=10*unit;g.translate(w/2,h/2);
      const inner=g.createLinearGradient(0,-R,0,R);
      inner.addColorStop(0,'#eaf5ff');inner.addColorStop(1,'#cfe5ff');
      g.beginPath();g.fillStyle=inner;g.arc(0,0,R,0,tau);g.fill();
      stroke(g,0,-R,0,R,'#6284a7',.024,[.091,.081]);
      circle(g,0,0,R,'#155cca',.045);
      // The horizontal diameter runs exactly from (-A,0) to (+A,0).
      stroke(g,-R,0,R,0,'#0b489e',.061);
      for(const d of [-1,1]){
        const x=d*R;
        g.beginPath();g.fillStyle='#0b489e';g.arc(x,0,.074,0,tau);g.fill();
        for(const sign of [-1,1])stroke(g,x-.035*d,0,x-d*.213,sign*.093,'#0b489e',.043);
      }
    }).o;
    // These translucent layers are parallel to the board. Camera elevation
    // must not reorder the dial above the moving shadow at negative x.
    orbit.renderOrder=-5;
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
    // Sector and arrowhead share the exact phase of M. Reveal an indexed
    // arc instead of repainting and mipmapping a canvas at every angle.
    const arc=group(cx,alignZ(.079),.079),divisions=720;
    const sector=mesh(new T.CircleGeometry(1,divisions),new T.MeshBasicMaterial({
      color:0xffbb43,transparent:true,opacity:.30,depthWrite:false,toneMapped:false
    }),0,0,0,arc);
    sector.renderOrder=-4;
    const edge=mesh(new T.RingGeometry(.974,1.026,divisions),new T.MeshBasicMaterial({
      color:0xd47109,toneMapped:false
    }),0,0,.001,arc);
    const arrow=mesh(new T.ConeGeometry(.084,.161,3),new T.MeshBasicMaterial({
      color:0xc05a02,toneMapped:false
    }),0,0,.003,arc);
    function phaseSector(s){
      const radius=Math.min(.745,s.A*unit*.68);
      const n=Math.round(divisions*s.p);
      sector.scale.setScalar(radius);edge.scale.setScalar(radius);
      sector.geometry.setDrawRange(0,n*3);edge.geometry.setDrawRange(0,n*6);
      arrow.visible=radius>.4&&s.p>.09;
      if(arrow.visible){
        const theta=s.p*tau-.154;
        arrow.position.set(radius*Math.cos(theta),radius*Math.sin(theta),.003);
        arrow.rotation.z=theta;
      }
    }
    mount=housing;
    decal(4,.33,-4.43,3.207,.165,t(['BĂNG GIẤY GHI DAO ĐỘNG','OSCILLATION TRACE']),.196,'#ffffff');
    decal(2.5,.33,springX,3.207,.165,t(['LÒ XO','SPRING']),.196,'#ffffff');
    decal(3.65,.33,cx,3.207,.165,t(['VÒNG TRÒN PHA','PHASE CIRCLE']),.196,'#ffffff');
    decal(2.5,.32,-7.68,-3.107,.738,'Quanh Lab',.229,'#ffffff');
    const formula=decal(4,.32,-.15,-3.107,.738,'x = A sin φ',.224,'#ffffff').o;
    decal(2.1,.3,8,-3.107,.738,'QL   /   002',.18,'#ddedff');
    for(const x of [-6.12,6.7])box(.04,.222,.02,x,-3.096,.736,gold,.008);
    for(const x of [-2.8,3.3])bolt(x,-3.11,.749,silver,housing,.05);
    cyl(.062,.035,-8.78,-3.105,.747,new T.MeshBasicMaterial({color:0x4df6d0,toneMapped:false}));
    let previousMass;
    const dotTransform=new T.Matrix4();

    // Soft contact shadows travel with the two moving objects. The static
    // shadow map belongs to the fixed supports only.
    function contact(w,h,x,z){
      return label(w,h,x,0,z,180,(g,w,h)=>{
        g.translate(w/2,h/2);g.scale(w/2,h/2);
        const fade=g.createRadialGradient(0,0,.12,0,0,1);
        fade.addColorStop(0,'#0a264575');fade.addColorStop(1,'#0a264500');
        g.fillStyle=fade;g.fillRect(-1,-1,2,2);
      },moving).o;
    }
    const loadContact=contact(1.48,.94,springX+.07,.012);
    const ballContact=contact(.82,.64,0,.074);
    // The default framebuffer already contains display-encoded colour.
    // Copy to RGBA8 and blit at 1:1 without a second sRGB conversion.
    const panel=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{image:{value:null}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:'uniform sampler2D image;void main(){gl_FragColor=texelFetch(image,ivec2(gl_FragCoord.xy),0);}',
      depthWrite:false,depthTest:true,toneMapped:false
    }),0,0,0,moving);
    // The panel sits at the far clip plane. Let the opaque paper and
    // hardware fill depth first, before sampling the 4K background.
    panel.frustumCulled=false;panel.renderOrder=10;
    let backgroundDirty=true;
    function bake(){
      moving.visible=false;
      housing.visible=true;
      renderer.shadowMap.needsUpdate=true;
      renderer.render(scene,cam);
      if(!backdrop||backdrop.image.width!==canvas.width||backdrop.image.height!==canvas.height){
        backdrop?.dispose();
        backdrop=new T.FramebufferTexture(canvas.width,canvas.height);
        panel.material.uniforms.image.value=backdrop;
      }
      renderer.copyFramebufferToTexture(backdrop);
      housing.visible=false;
      moving.visible=true;
      backgroundDirty=false;
    }

    function drawMobilePaper(s) {
      // Crop away the desktop controls. The exact same phase and sampled
      // strip feed this small canvas. No WebGL readback or extra animation.
      const h=graphHeight,top=h*.122,w=graphWidth;
      const px=paper.width*1424/1440;
      const g=paperCtx;
      g.setTransform(px/w,0,0,paper.height/(h-top),0,-paper.height*top/(h-top));
      g.clearRect(w-.01,top,w*.02,h);
      g.drawImage(graph.tex.image,0,0,w,h);
      if(!s.A)return;
      g.save();
      g.beginPath();g.rect(leftAxis,top,right-leftAxis,h);g.clip();
      // One tiled image for each complete or partial cycle on the paper.
      for(let x=right-s.p*spacing;x>leftAxis-spacing;x-=spacing)g.drawImage(inkImage,x,0,spacing,h);
      g.restore();
      function point(y,r,color){
        g.beginPath();g.arc(right,h/2-y,r,0,tau);
        g.fillStyle=color;g.fill();g.lineWidth=.026;g.strokeStyle='#fff';g.stroke();
      }
      if(s.traceV||s.traceA){
        for(const {tip,color,enabled} of tips)if(enabled)point(tip.position.y,.084,color);
      }else point(s.pos*unit,.089,'#1855d7');
    }

    function paint(s) {
      if(disposed||!s)return;
      lastFrame=s;
      const y=s.pos*unit,x=cx+s.A*unit*Math.cos(s.p*tau);
      orbit.visible=s.A>0;
      orbit.scale.setScalar(s.A/10);
      if(previousMass!==s.massKg){
        previousMass=s.massKg;
        massLabel.paint(decimal.format(s.massKg*1000));
      }
      startMark.visible=s.A>0&&Number.isFinite(s.startP);
      if(startMark.visible)startMark.rotation.z=s.startP*tau;
      load.position.y=y+alignZ(.55);bend(load.position.y+.44);
      arm.visible=ball.visible=pointer.visible=guide.visible=arc.visible=ballContact.visible=s.A>0;
      loadContact.position.y=y-.12;
      ballContact.position.set(x+.081,y-.086,.074);
      ballContact.scale.setScalar(Math.min(1,Math.max(.5,s.A*.37)));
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
      phaseSector(s);setPaper(s);
      if(backgroundDirty)bake();
      if(mobile)drawMobilePaper(s);
      renderer.render(scene,cam);
    }

    function resize(quality=mode) {
      if(disposed)return;
      mode=Object.hasOwn(modes,quality)?quality:'auto';
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height)return;
      const paperWidth=paper.clientWidth;
      mobile=paperWidth>0;
      if(mobile){
        const pixels=Math.min(1440,Math.ceil(paperWidth*Math.max(2,window.devicePixelRatio||1)));
        if(pixels!==paper.width){
          paper.width=pixels;
          paper.height=Math.round(pixels*735/1440);
        }
      }
      const compact=mobile||width<1010;
      if(compact!==small){small=compact;dial.paint();}
      const target=mode==='auto' && width>=2400 ? '4k' : mode;
      const [w,h]=drawingSize(width,height,target,window.devicePixelRatio||1,false,maxSide);
      if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
      canvas.dataset.quality=mode;
      canvas.dataset.buffer=gl.drawingBufferWidth+'×'+gl.drawingBufferHeight;
      cam.left=mobile?10.3-20.6/1.98:-10.3;
      cam.top=(cam.right-cam.left)*height/(2*width);
      cam.bottom=-cam.top;
      cam.updateProjectionMatrix();
      backgroundDirty=true;
      paint(lastFrame);
    }

    // A material with canvas text must be redrawn after the font becomes available.
    if(document.fonts){
      Promise.all([600,700].map(weight=>document.fonts.load(weight+' 16px "Be Vietnam Pro"'))).then(()=>{
        if(disposed)return;
        for(const draw of labels)draw();
        backgroundDirty=true;
        paint(lastFrame);
      },()=>{ /* The system typeface is already in use. */ });
    }
    resize();
    return {paint,destroy,resize};
  }
}
