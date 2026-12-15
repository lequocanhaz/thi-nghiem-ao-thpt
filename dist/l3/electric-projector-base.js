// Chassis dimensions before the 2× scale, optical plane y=0. All detailing is generated locally.
export function makeProjector(T, scene) {
  const base = new T.Group();
  base.name = 'Quanh Lab • Bộ chiếu trường 3D';
  scene.add(base);
  const tau = 2 * Math.PI;
  const material = (color,metalness,roughness) => new T.MeshStandardMaterial({color,metalness,roughness});
  const aluminium = material(0xd4dfed,.68,.31), edge = material(0xadc4d8,.83,.22);
  const enamel = material(0x1073a4,.51,.29), rubber = material(0x101f2f,.11,.51);
  const cyan = new T.MeshBasicMaterial({color:0x76efff,toneMapped:false});
  const mirror = material(0x5d778c,.8,.28);
  const mesh = (geometry,finish,x=0,y=0,z=0) => {
    const m = new T.Mesh(geometry,finish);
    m.position.set(x,y,z);
    base.add(m);
    return m;
  };
  function repeat(geometry,finish,transforms) {
    const m = new T.InstancedMesh(geometry,finish,transforms.length);
    const dummy = new T.Object3D();
    transforms.forEach(([x,y,z,rx=0,ry=0,rz=0],i)=>{
      dummy.position.set(x,y,z);
      dummy.rotation.set(rx,ry,rz);
      dummy.updateMatrix();
      m.setMatrixAt(i,dummy.matrix);
    });
    base.add(m);
    return m;
  }
  function texture(w,h,paint) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy=8;
    return tex;
  }
  function print(map) {
    return new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false});
  }
  function line(ctx,x1,z1,x2,z2,ink,width) {
    ctx.strokeStyle=ink; ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(x1,z1); ctx.lineTo(x2,z2); ctx.stroke();
  }
  function circle(ctx,x,y,r,ink,width=0) {
    ctx.beginPath(); ctx.arc(x,y,r,0,tau);
    if(width){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
    else {ctx.fillStyle=ink;ctx.fill();}
  }
  // Rounded metal stamping with a continuous highlight across the fillet.
  function shell(w,d,r,bottom,top,b) {
    const pos=[],uv=[],norm=[],indices=[];
    const count=4*17;
    const ring=(level,inset,c,s)=>{
      const start=pos.length/3;
      for(let k=0;k<4;k++){
        const cx=(k===0||k===3?1:-1)*(w/2-r);
        const cz=(k<2?1:-1)*(d/2-r);
        for(let n=0;n<=16;n++){
          const a=(k+n/16)*tau/4,u=Math.cos(a),v=Math.sin(a);
          const x=cx+(r-inset)*u,z=cz+(r-inset)*v;
          pos.push(x,level,z); norm.push(c*u,s,c*v); uv.push(.5+x/w,.5-z/d);
        }
      }
      for(let i=0;i<count;i++){
        const p=start+i,q=start+(i+1)%count;
        if(start)indices.push(p-count,p,q-count,q-count,p,q);
      }
    };
    for(let k=0;k<=4;k++){
      const a=k*tau/16;
      ring(bottom+b*(1-Math.cos(a)),b*(1-Math.sin(a)),Math.sin(a),-Math.cos(a));
    }
    for(let k=0;k<=4;k++){
      const a=k*tau/16;
      ring(top-b*(1-Math.sin(a)),b*(1-Math.cos(a)),Math.cos(a),Math.sin(a));
    }
    const last=pos.length/3-count;
    for(let i=1;i<count-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i);
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    return g;
  }
  const stamp=(m,...args)=>mesh(shell(...args),m);
  const corners = (x,y,z)=>[[x,y,z],[x,y,-z],[-x,y,z],[-x,y,-z]];
  // Two scales of ambient occlusion and the four rubber pads under the chassis.
  const shade=texture(1024,768,(c,w,h)=>{
    for(const [blur,alpha,x,y] of [[43,.26,116,116],[19,.46,122,111],[9,.61,138,122]]) {
      c.fillStyle='rgba(12,33,51,'+alpha+')';
      c.filter='blur('+blur+'px)';
      c.beginPath(); c.roundRect(x,y,w-2*x,h-2*y,34); c.fill();
    }
    c.filter='blur(6px)';
    c.fillStyle='rgba(7,15,28,.94)';
    for(const [x,,z] of corners(17.21,0,9.28))circle(c,w/2+x*21.56,h/2+z*25.6,21,c.fillStyle);
  });
  mesh(new T.PlaneGeometry(47.5,30),print(shade),0,-2.486,0).rotation.x=-Math.PI/2;
  repeat(new T.CylinderGeometry(.87,.72,.37,40),rubber,corners(17.21,-2.315,9.28));
  repeat(new T.CylinderGeometry(.9,.85,.11,40),mirror,corners(17.21,-2.186,9.28));
  stamp(rubber,37.05,21.05,1.21,-2.18,-1.97,.095);
  stamp(aluminium,37.87,21.87,1.59,-2.03,-1.73,.132);
  stamp(edge,37.93,21.93,1.62,-1.77,-1.64,.051);
  stamp(enamel,37.89,21.89,1.6,-1.69,-.531,.112);
  stamp(rubber,37.81,21.81,1.56,-.57,-.364,.065);
  stamp(cyan,37.84,21.84,1.57,-.483,-.410,.019);
  stamp(aluminium,38,22,1.65,-.382,-.082,.132);
  stamp(edge,37.29,21.29,1.3,-.133,-.055,.032);
  stamp(rubber,37.14,21.14,1.245,-.103,-.039,.022);
  stamp(cyan,36.26,20.26,.81,-.074,-.018,.022);

  function paintBed(c,w,h,grid=true){
    c.save();
    c.translate(w/2,h/2); c.scale(w/36,h/20);
    const wash=c.createRadialGradient(-3,-2,1,0,0,18);
    wash.addColorStop(0,'#148da5');wash.addColorStop(.64,'#106694');wash.addColorStop(1,'#0b4378');
    c.fillStyle=wash;c.fillRect(-18,-10,36,20);
    const reflection=c.createLinearGradient(-15,-2,14,8);
    [[0,.1],[.16,.015],[.28,.12],[.48,0],[.73,.0],[.78,.055],[1,.01]].forEach(([fraction,a])=>{
      reflection.addColorStop(fraction,'rgba(170,233,255,'+a+')');
    });
    c.fillStyle=reflection;c.fillRect(-18,-10,36,20);
    if(grid){
    for(let k=-17.5;k<=17.5;k+=.5){
      const ink=k%5===0?'#bcffffa1':Number.isInteger(k)?'#a2faff64':'#8bfbff30';
      const size=k%5===0?.034:Number.isInteger(k)?.021:.013;
      line(c,k,-9.9,k,9.9,ink,size);
      if(Math.abs(k)<10)line(c,-17.9,k,17.9,k,ink,size);
    }
    for(let x=-17;x<=17;x+=1)for(let z=-9;z<=9;z+=1){
      if(x%5===0||z%5===0)circle(c,x,z,.05,'#b8f7ffa0');
    }
    for(const s of [-1,1]){
      for(let i=-64;i<=64;i++){
        const v=i%4===0?.26:.115,wd=i%4===0?.042:.028;
        line(c,i/4,9.77*s,i/4,(9.77-v)*s,'#aceeffc9',wd);
        if(Math.abs(i)<=31)line(c,17.77*s,i/4,(17.77-v)*s,i/4,'#aceeffc9',wd);
      }
      for(let i=-3;i<=3;i++){
        c.save();if(s<0)c.rotate(Math.PI);
        c.font='bold 0.46px Arial';c.textAlign='center';
        c.fillStyle='#e8ffff';c.fillText(String(i*10).replace('-','−'),i*5,9.295);
        c.restore();
      }
      for(const z of [-5,0,5]){
        c.save();c.translate(17.24*s,z);c.rotate(-s*Math.PI*.5);
        c.font='bold 0.40px Arial';c.fillStyle='#dbffff';c.textAlign='center';
        c.fillText(String(-z*2).replace('-','−'),0,.14);c.restore();
      }
    }
    }
    for(const [x,,z] of corners(17,0,9)){
      const glow=c.createRadialGradient(x,z,.12,x,z,2.09);
      glow.addColorStop(0,'#6cfeff');glow.addColorStop(.25,'#08faff92');glow.addColorStop(1,'#02e4ff00');
      circle(c,x,z,2.1,glow);
      circle(c,x,z,.721,'#95f6ff9f',.029);
      circle(c,x,z,.625,'#103044',.05);
    }
    const glow=c.createRadialGradient(0,0,0,0,0,5);
    glow.addColorStop(0,'#12ccff60');glow.addColorStop(1,'#02e4ff00');
    circle(c,0,0,5,glow);
    circle(c,0,0,.18,'#acfbff',.041);
    circle(c,0,0,.68,'#7df8ffb3',.045);
    circle(c,0,0,1.07,'#87ecffa3',.022);
    for(let i=0;i<48;i++){
      const a=tau*i/48,s=Math.sin(a),v=Math.cos(a),r=i%12===0?1.51:1.28;
      line(c,1.14*s,1.14*v,r*s,r*v,'#7af5ffc7',i%12===0?.046:.027);
    }
    c.strokeStyle='#82e8ffab'; c.lineWidth=.034;
    c.beginPath();c.roundRect(-17.92,-9.92,35.84,19.84,.67);c.stroke();
    c.restore();
  }
  const bed = texture(3456,1920,paintBed);
  let gridVisible = true;
  base.setGrid = visible => {
    if (gridVisible === visible) return;
    gridVisible = visible;
    const canvas = bed.image;
    paintBed(canvas.getContext('2d'),canvas.width,canvas.height,visible);
    bed.needsUpdate = true;
  };
  const glass = new T.MeshStandardMaterial({
    map:bed,emissiveMap:bed,emissive:0xffffff,emissiveIntensity:.57,
    roughness:.418,metalness:.22,envMapIntensity:.31,toneMapped:false
  });
  stamp(glass,36,20,.688,-.06,0,.025);
  // Low-profile optics, each a polished ferrule, cyan aperture and convex bright lens.
  const emit=(g,m,y,rot=0)=>repeat(g,m,corners(17,y,9).map(p=>[...p,rot]));
  emit(new T.CylinderGeometry(.54,.59,.022,64),mirror,.009);
  emit(new T.TorusGeometry(.514,.035,8,64),aluminium,.016,Math.PI/2);
  emit(new T.CylinderGeometry(.44,.45,.019,64),rubber,.021);
  emit(new T.TorusGeometry(.358,.029,8,64),cyan,.03,Math.PI/2);
  const lens = new T.SphereGeometry(.24,40,16).scale(1,.19,1);
  emit(lens,new T.MeshBasicMaterial({color:0xd8ffff,toneMapped:false}),.025);
  const printLogo = texture(1536,240,(c,w,h)=>{
    c.fillStyle='#f0fcff';
    c.font='bold 154px Arial';
    c.textAlign='center';c.textBaseline='middle';
    c.letterSpacing='13px'; c.fillText('QUANH LAB',w/2+117,h/2+8);
    c.lineWidth=10;c.lineCap='round';c.strokeStyle='#65eaff';
    for(let i=0;i<3;i++){
      c.beginPath(); c.ellipse(156,119,92,34,(i+.5)*Math.PI/3,0,tau); c.stroke();
    }
    circle(c,156,119,13,'#fff');
  });
  mesh(new T.PlaneGeometry(6.12,.95625),print(printLogo),0,-1.115,10.953);
  // Power key and three light-pipe indicators on the front.
  const push=(g,m,z)=>{mesh(g,m,15.63,-1.12,z).rotation.x=Math.PI/2;};
  push(new T.CylinderGeometry(.446,.495,.075,56),rubber,10.978);
  push(new T.TorusGeometry(.408,.031,8,56),edge,11.012);
  push(new T.CylinderGeometry(.365,.388,.096,56),mirror,11.026);
  const power=texture(180,180,c=>{
    c.strokeStyle='#baffff';c.lineWidth=17;c.lineCap='round';
    c.beginPath();c.arc(90,99,57,-.94,Math.PI+.94);c.stroke();
    line(c,90,21,90,91,'#baffff',17);
  });
  mesh(new T.PlaneGeometry(.612,.612),print(power),15.63,-1.12,11.079);
  repeat(new T.SphereGeometry(.075,20,12),cyan,[[14.44,-1.12,10.944],[14.05,-1.12,10.944],[13.66,-1.12,10.944]]);
  const slots=[];
  for(const s of [-1,1]){
    for(let i=0;i<27;i++)slots.push([18.95*s,-1.115,(i-13)*.36,0,s*Math.PI/2]);
    for(let i=0;i<23;i++)slots.push([(-15.9+i*.309)*s,-1.115,10.95*s,0,s>0?0:Math.PI]);
  }
  repeat(shell(.163,.027,.013,-.33,.33,.011),rubber,slots);
  return base;
}
