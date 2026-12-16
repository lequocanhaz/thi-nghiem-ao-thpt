// Dimensions in bench units. Local y=0 is the worktop, +z faces the observer.
export function addGenerator(T, scene) {
  const pi = Math.PI, turn = 2 * pi;
  const material = (color, roughness, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const porcelain = material(0xfaf8ed,.35,.08), face = material(0xe8edf3,.37,.26);
  const aluminium = material(0xbccadb,.25,.77), chrome = material(0xd4e4f6,.16,.89);
  const black = material(0x1a2434,.41,.07), dark = material(0x343d50,.32,.16);
  const blue = material(0x0b50ca,.29,.37), navy = material(0x0d306c,.32,.32);
  const red = material(0xe62228,.31), rubber = material(0x181c28,.37);
  const green = new T.MeshBasicMaterial({color:0x2af4b0,toneMapped:false});
  const cache = new Map();
  function newMesh(parent, geometry, m, x,y,z) {
    const o = new T.Mesh(geometry,m);
    o.position.set(x,y,z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  function block(parent,m,x,y,z,w,h,d,r=0) {
    const key=[w,h,d,r].join('/');
    let geom=cache.get(key);
    if (!geom) {
      const n=r?7:1;
      geom=new T.BoxGeometry(w,h,d,n,n,n);
      if (r) {
        const p=geom.attributes.position, norm=geom.attributes.normal;
        const v=new T.Vector3(), q=new T.Vector3(), bounds={x:w*.5,y:h*.5,z:d*.5};
        for(let i=0;i<p.count;i++) {
          v.fromBufferAttribute(p,i);
          for(const axis of ['x','y','z']) {
            const size=bounds[axis], sign=Math.sign(v[axis]);
            const t=Math.round((1-Math.abs(v[axis])/size)*n/2);
            q[axis]=sign*(size-r);
            v[axis]=q[axis]+sign*r*(1-t/3);
          }
          v.sub(q).normalize();
          norm.setXYZ(i,v.x,v.y,v.z);
          v.multiplyScalar(r).add(q);
          p.setXYZ(i,v.x,v.y,v.z);
        }
      }
      cache.set(key,geom);
    }
    return newMesh(parent,geom,m,x,y,z);
  }
  function drum(parent,m,x,y,z,r,h,axis='z') {
    const key='c/'+r+'/'+h;
    if (!cache.has(key)) cache.set(key,new T.CylinderGeometry(r,r,h,r>=12?80:32));
    const o=newMesh(parent,cache.get(key),m,x,y,z);
    if(axis==='z')o.rotation.x=pi/2;
    if(axis==='x')o.rotation.z=pi/2;
    return o;
  }
  function decal(parent,x,y,z,w,h,draw){
    const c=document.createElement('canvas');
    c.width=Math.round(w*7);c.height=Math.round(h*7);
    const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    const m=new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false});
    const plane=newMesh(parent,new T.PlaneGeometry(w,h),m,x,y,z);
    plane.castShadow=plane.receiveShadow=false;
    ctx.scale(c.width/w,c.height/h);
    const paint=(arg)=>{
      ctx.clearRect(0,0,w,h);
      ctx.save();draw(ctx,w,h,arg);ctx.restore();map.needsUpdate=true;
    };
    return paint;
  }
  function readout(g,w,h,value) {
    const back=g.createLinearGradient(0,0,0,h);
    back.addColorStop(0,'#0a111b');back.addColorStop(1,'#280f13');
    g.fillStyle=back;g.fillRect(0,0,w,h);
    if(value===null)return;
    // Drop the trailing decimal at the four-digit limit to keep Hz visible.
    const s=value.toFixed(1).replace(/^1000\.0$/, '1000');
    const scale=s==='1000'?.88:s.length>4?.81:1;
    const symbols=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
    function bar(x,y,vertical,lit){
      g.save();g.translate(x,y);
      if(vertical)g.rotate(pi/2);
      g.fillStyle=lit?'#ff5744':'#492426';
      g.shadowColor='#ff1200';g.shadowBlur=lit?16:0;
      g.beginPath();g.moveTo(-5.3,0);g.lineTo(-4,-1.23);g.lineTo(4,-1.23);
      g.lineTo(5.3,0);g.lineTo(4,1.23);g.lineTo(-4,1.23);g.closePath();
      g.fill();if(lit)g.fill();g.restore();
    }
    g.save();g.translate(61,16.5);g.scale(scale,1);g.transform(1,0,-.071,1,0,0);
    let x=-8;
    for(const char of [...s].reverse()){
      if(char==='.'){
        x+=5;g.fillStyle='#ff5744';g.beginPath();g.arc(x,10,1.7,0,turn);g.fill();x-=10;
        continue;
      }
      const bits=symbols[Number(char)];
      bar(x,-11,0,bits&1);bar(x+5.6,-5.5,1,bits&2);bar(x+5.6,5.5,1,bits&4);
      bar(x,11,0,bits&8);bar(x-5.6,5.5,1,bits&16);bar(x-5.6,-5.5,1,bits&32);bar(x,0,0,bits&64);
      x-=16.5;
    }
    g.restore();
    g.font='700 13px "Be Vietnam Pro", sans-serif';g.fillStyle='#ffbbb0';g.fillText('Hz',65,26);
    g.fillStyle='rgba(207,230,255,.075)';g.beginPath();g.moveTo(0,0);g.lineTo(54,0);
    g.lineTo(23,h);g.lineTo(0,h);g.fill();
  }
  function machine() {
    const body=new T.Group();
    body.name='Standing generator';
    body.position.set(37,52,98);
    body.scale.setScalar(1.38);
    scene.add(body);
    for(const x of [-80,80])for(const z of [-51,51]) {
      drum(body,rubber,x,4,z,11.8,8,'y');
      drum(body,dark,x,8,z,12.3,3,'y');
    }
    block(body,porcelain,0,55,-3,216,94,140,9);
    block(body,navy,0,55,64,215,93,5,2.3);
    block(body,aluminium,0,55,68,214,92,8,3.9);
    block(body,face,0,55,71.4,208,86,4.5,2.2);
    for(let i=0;i<13;i++) {
      const x=-84+8*i;
      block(body,aluminium,x,102,-8,4.8,1.0,45,.48);
      block(body,dark,x,102.55,-8,3.0,.7,43,.3);
    }
    for(const x of [-97,97]) for(const y of [21,89]) {
      drum(body,dark,x,y,73.85,3.75,.7);
      drum(body,chrome,x,y,74.45,3.3,1.1);
      for(const a of [.48,.48+pi/2])block(body,black,x,y,75.05,4.5,.76,.25).rotation.z=a;
    }
    block(body,aluminium,-39,66,74.6,99,44,6,2.9);
    block(body,black,-39,66,76.7,96,41,6,2.9);
    const update=decal(body,-39,66,79.85,88,33,readout);
    block(body,black,-78,29,75.5,18,24,5.2,2.4);
    const power=block(body,dark,-78,29,79,13,19,4,1.7);
    power.rotation.x=-.21;
    const lamp=block(body,green,-78,33,80.4,7,1.65,1.1,.45);
    decal(body,-26,29,73.95,70,16,(g)=>{
      g.fillStyle='#0e3679';g.font='700 10.8px "Be Vietnam Pro", sans-serif';g.fillText('Quanh Lab',5,12);
    })();
    decal(body,53,55,74.1,78,80,(g)=>{
      g.translate(39,40);g.strokeStyle='#223653';
      for(let i=0;i<=50;i++){
        g.save();g.rotate((i/50-.5)*1.5*pi);g.lineWidth=i%5===0?1.42:.73;
        g.beginPath();g.moveTo(0,-29);g.lineTo(0,i%5===0?-37:-33);g.stroke();g.restore();
      }
      g.fillStyle='#193453';g.font='700 9px "Be Vietnam Pro", sans-serif';g.textAlign='center';g.fillText('Hz',0,38);
    })();
    drum(body,aluminium,53,55,75,27.5,2);
    drum(body,black,53,55,77,25.7,3.5);
    drum(body,navy,53,55,87,22.7,17);
    const grip=new T.Group();body.add(grip);grip.position.set(53,55,87);
    const ribs=new T.InstancedMesh(new T.BoxGeometry(1.35,1.8,15),blue,60);
    const mat=new T.Matrix4();
    for(let i=0;i<60;i++){
      const a=i*turn/60;
      mat.makeRotationZ(a).setPosition(-22.8*Math.sin(a),22.8*Math.cos(a),0);
      ribs.setMatrixAt(i,mat);
    }
    ribs.castShadow=ribs.receiveShadow=true;grip.add(ribs);
    drum(grip,blue,0,0,8.4,22.8,2.3);
    drum(grip,chrome,0,0,9.8,20.9,1.2);
    drum(grip,blue,0,0,10.9,19.7,1.7);
    block(grip,porcelain,0,16.1,12,2.7,9.6,1.1,.5);
    // The four sockets are independent pick targets in rig coordinates. Only
    // the two plugs and cable belong to the switchable group for each lead.
    const sockets={},leads={};
    const brass=material(0xe3ac54,.27,.69);
    const bore=material(0x080e18,.65);
    // Insulated extension block attached to both outputs on the vibrator.
    block(scene,aluminium,209,173,0,32,100,25,5);
    block(scene,porcelain,209,173,12,30,98,7,3);
    for(const y of [176,158])drum(scene,chrome,225,y,0,5.2,8,'x');
    function jack(key,m,x,y,z){
      drum(scene,aluminium,x,y,z,16,4);
      const socket=drum(scene,m,x,y,z+7,14.5,11);
      drum(scene,brass,x,y,z+12.6,8.8,1.8);
      drum(scene,bore,x,y,z+13.6,6.8,.8);
      socket.name=key;
      sockets[key]=socket;
      return socket;
    }
    function lead(color,m,x,y,points){
      const cable=new T.Group();
      cable.name='lead-'+color;
      cable.visible=false;
      leads[color]=cable;
      scene.add(cable);
      block(scene,aluminium,x,195,48,38,5,37,2);
      block(scene,porcelain,x,213,48,32,36,32,4);
      const source=jack('source-'+color,m,x,215,65);
      const driver=jack('driver-'+color,m,209,y,16);
      function plug(socket){
        const {x,y,z}=socket.position;
        drum(cable,chrome,x,y,z+7,5.6,7);
        drum(cable,m,x,y,z+15,10,14);
        drum(cable,m,x,y,z+23,7.7,5);
        drum(cable,m,x,y,z+28,5.4,6);
        return new T.Vector3(x,y,z+30);
      }
      const curve=new T.CatmullRomCurve3([plug(source),...points.map(v=>new T.Vector3(...v)),plug(driver)]);
      const tip=cable.children.slice(4).map(mesh=>[mesh,mesh.position.clone()]);
      const tube=newMesh(cable,new T.TubeGeometry(curve,90,3.5,14,false),m,0,0,0);
      const end=curve.getPointAt(1),offset=new T.Vector3();
      cable.reveal=u=>{
        const n=Math.round(90*u);
        tube.geometry.setDrawRange(0,n*14*6);
        curve.getPointAt(n/90,offset).sub(end);
        for(const [mesh,origin] of tip)mesh.position.copy(origin).add(offset);
      };
    }
    lead('red',red,74,206,[[74,216,118],[79,248,137],[112,282,127],
      [164,292,105],[202,263,87],[209,219,78],[209,206,67]]);
    lead('black',rubber,135,140,[[135,215,118],[146,223,139],[171,232,138],
      [190,213,123],[197,171,103],[206,144,83],[209,140,67]]);
    let previous;
    function setFrequency(freq,full,powered){
      grip.rotation.z=(.5-Math.max(0,Math.min(1,freq/full)))*1.5*pi;
      if(!powered)freq=null;
      if(freq===previous)return;
      previous=freq;
      update(freq);
    }
    setFrequency.knob=grip;
    setFrequency.power=power;
    setFrequency.lamp=lamp;
    setFrequency.body=body;
    setFrequency.sockets=sockets;
    setFrequency.leads=leads;
    return setFrequency;
  }
  return machine();
}
