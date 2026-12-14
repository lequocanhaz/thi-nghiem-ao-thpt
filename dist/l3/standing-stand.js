// Static fittings of the two optical-bench style retort stands.
// Coordinates in the same orthographic world as the animated media.
export function addStand(T, scene, spring) {
  const P=Math.PI, V=(...a)=>new T.Vector3(...a);
  const metal=(color,roughness,metalness)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const enamel=color=>new T.MeshPhysicalMaterial({color,roughness:.28,metalness:.24,clearcoat:.46,clearcoatRoughness:.18});
  const rod=metal(0xe2e8ee,.187,.91), satin=metal(0xcad5e0,.31,.73), dark=metal(0x54697e,.27,.77);
  const white=metal(0xf6f7f4,.31,.16), black=metal(0x172536,.59,.08), brass=metal(0xf5bb62,.25,.68);
  const blue=enamel(0x124ad2), royal=enamel(0x1266e9), red=enamel(0xeb291d), jade=enamel(0x05b098);
  const cord=metal(0x374c6a,.54,.06), scarlet=metal(0xe32218,.45,.12);
  const pieces=[];
  // Sections of the telescoping retort stand. Housings and pulleys translate
  // rigidly. Only the bare post and straight return cord change length.
  let section='foot';
  const groups={};
  function assembly(key){
    section=key;
    if(!groups[key])groups[key]=new T.Group();
  }
  assembly('foot');
  function put(g,m,x,y,z){
    const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z);
    mesh.userData.section=section;pieces.push(mesh); return mesh;
  }
  // Rounded boxes with the bevel samples concentrated on the edges.
  function box(x,y,z,w,h,d,m,r=0){
    if(!r)return put(new T.BoxGeometry(w,h,d),m,x,y,z);
    r=Math.min(r,.485*Math.min(w,h,d));
    const geo=new T.BoxGeometry(w,h,d,5,5,5);
    const p=geo.attributes.position,n=geo.attributes.normal;
    const half=V(w/2,h/2,d/2),inner=half.clone().addScalar(-r),low=inner.clone().negate();
    const v=V(),c=V();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      for(const k of ['x','y','z']){
        const s=Math.round(2.5*(Math.abs(v[k])/half[k]-.2));
        v[k]=Math.sign(v[k])*(inner[k]+s*r/2);
      }
      c.copy(v).clamp(low,inner);
      v.sub(c).normalize(); n.setXYZ(i,v.x,v.y,v.z);
      c.addScaledVector(v,r); p.setXYZ(i,c.x,c.y,c.z);
    }
    return put(geo,m,x,y,z);
  }
  function cyl(x,y,z,r,h,m,axis='y',sides=36,r2=r){
    const o=put(new T.CylinderGeometry(r,r2,h,sides),m,x,y,z);
    if(axis==='x')o.rotation.z=-P/2;
    if(axis==='z')o.rotation.x=P/2;
    return o;
  }
  function ring(x,y,z,r,t,m,axis='z'){
    const o=put(new T.TorusGeometry(r,t,10,48),m,x,y,z);
    if(axis==='x')o.rotation.y=P/2;
    if(axis==='y')o.rotation.x=P/2;
    return o;
  }
  function wire(a,b,r,m){
    const A=V(...a), B=V(...b), mid=A.clone().lerp(B,.5);
    const o=cyl(mid.x,mid.y,mid.z,r,A.distanceTo(B),m,'y',12);
    o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());
  }
  function screw(x,y,z,r=3){
    cyl(x,y,z,r,.95,dark,'z',20);
    cyl(x,y,z+.62,.82*r,1,rod,'z',20);
    cyl(x,y,z+1.16,.43*r,.23,black,'z',6);
  }
  function knob(x,y,z,r=13){
    cyl(x,y,z-10,5,18,dark,'z');
    cyl(x,y,z-4,r-.5,8,blue,'z');
    const knurl=cyl(x,y,z+1,r,9,royal,'z',84);
    const v=knurl.geometry.attributes.position;
    for(let i=0;i<v.count;i++){
      const a=v.getX(i), b=v.getZ(i), f=Math.round(Math.atan2(a,b)*84/(2*P))%2?.918:1;
      v.setXYZ(i,f*a,v.getY(i),f*b);
    }
    knurl.geometry.computeVertexNormals();
    cyl(x,y,z+6,r*.94,2,blue,'z',48,r);
    ring(x,y,z+7,r*.71,.58,royal);
    screw(x,y,z+7,3.5);
  }
  function base(x){
    for (const [dx,dz] of [[-102,82],[102,82],[0,-128]]){
      const D=Math.hypot(dx,dz), X=x+dx;
      const arm=box(x+dx*.5,77,dz*.5,D+2,18,31,blue,4.6);
      arm.rotation.order='YXZ';
      arm.rotation.y=-Math.atan2(dz,dx); arm.rotation.z=-.081;
      cyl(X,57,dz,12,10,black,'y',40,14);
      cyl(X,63,dz,11,6,dark);
      cyl(X,71,dz,15.7,15,blue);
      ring(X,77,dz,14,1.75,blue,'y');
      cyl(X,79,dz,10,2.5,rod);
      cyl(X,81,dz,7.6,3.5,satin,'y',6);
      cyl(X,83,dz,3.9,1.5,dark,'y',6);
    }
    cyl(x,77,0,31,25,blue,'y',56,35);
    ring(x,67,0,33.6,1.8,blue,'y');
    ring(x,88,0,29,2.8,blue,'y');
    cyl(x,93,0,21,9,dark);
    cyl(x,96,0,20,7,satin,'y',8);
    cyl(x,100,0,14,4,rod);
    assembly('post');
    cyl(x,419,0,9,640,rod,'y',72);
    assembly('head');
    cyl(x,739,0,9.4,3,satin);
    cyl(x,741.5,0,8.9,2.8,blue,'y',40,9.4);
    assembly('foot');
    screw(x,76,33.5,4);
  }
  function clamp(x,y){
    cyl(x,y,0,15,35,satin);
    for(const h of [-17,17]){
      cyl(x,y+h,0,15.25,3.6,blue);
      cyl(x,y+h*1.14,0,11.5,1.85,dark);
    }
    box(x,y,5,34,24,28,satin,4);
    for(const d of [-18,18])cyl(x+d,y,0,9,4,dark,'x');
    knob(x,y,27);
  }
  function driver(x,pole){
    cyl((x+pole+34)/2,168,0,6.2,pole-x-34,rod,'x');
    cyl(x+36,168,0,10,12,satin,'x');
    cyl(x+43,168,0,9.8,3,blue,'x');
    clamp(pole,168);
    box(x,168,-2,65,51,50,satin,5.5);
    box(x,168,22,64,50,5.5,dark,4);
    box(x,168,25,64,50,5.2,white,4);
    for(const a of [-25,25])for(const b of [-18,18])screw(x+a,168+b,27.6,2.35);
    for(let i=-3;i<=3;i++)box(x+i*5.2,168,27.6,2.5,13,1,dark,.46);
    cyl(x,193,0,11,3,dark);
    cyl(x,195,0,9,3,brass);
    cyl(x,198,0,5,6,rod);
    cyl(x,201,0,5.4,2,black);
    for(const [y,m] of [[176,red],[158,black]]){
      cyl(x-32,y,0,6,3,satin,'x');
      cyl(x-36,y,0,5,7,m,'x');
      cyl(x-40,y,0,3.6,3,dark,'x');
    }
  }
  function sheave(x,y,R,m){
    cyl(x,y,-8,R+2,5,m,'z',56);
    cyl(x,y,0,R,13,satin,'z',56);
    cyl(x,y,8,R+2,5,m,'z',56);
    ring(x,y,10.7,R-1.5,1.45,m);
    cyl(x,y,11,R*.59,2.2,m,'z');
    cyl(x,y,13,6.25,4,rod,'z');
    screw(x,y,15,4.5);
  }
  function arm(x,pole,end){
    cyl((x-4+end)/2,707,0,6.1,end-x+4,rod,'x');
    cyl(x-4,707,0,7.1,3,dark,'x');
    cyl(end,707,0,7.1,3,dark,'x');
    clamp(pole,707);
    cyl(x,704,0,7.25,18,satin);
    cyl(x,696,0,6,5,brass);
    ring(x,687.5,0,4.9,1.35,rod);
  }
  base(387);driver(266,387);
  assembly('head');arm(266,387,spring?440:468);
  if(!spring){
    sheave(468,707,20,red);
    wire([266,711,0],[266,727,0],1,cord);
    wire([266,727,0],[468,727,0],1,cord);
    assembly('upper');wire([488,707,0],[488,506,0],1.15,cord);
    assembly('balance');
    // Spring balance on the return strand.
    for(const h of [499,355])ring(488,h,0,6.3,1.55,rod);
    cyl(488,438,0,1.8,112,rod);
    cyl(488,440,0,9.5,90,satin);
    cyl(488,441,0,9.8,79,white);
    for(const h of [400,484])cyl(488,h,0,11,11,blue);
    box(488,441,10,13,73,1.25,white);
    for(let i=0;i<19;i++)box(486,409+i*3.5,10.8,i%3?5:9,.95,.55,dark);
    box(488,442,11.5,15,3,2,red,.7);
    cyl(488,377,0,2.5,34,rod);
    cyl(488,372,0,6,7,brass);
    assembly('lower');wire([488,348,0],[488,123,0],1.5,scarlet);
    assembly('foot');
    cyl(377,123,-9,4.4,184,rod,'x');
    cyl(387,123,0,13,19,satin);
    screw(387,123,13,4.4);
    for(const a of [280,474])sheave(a,123,14,jade);
    wire([280,109,0],[474,109,0],1.5,scarlet);
    wire([266,123,0],[266,143,0],1.45,scarlet);
  }

  // Bake the stationary parts into one indexed draw call per finish.
  const supports=new T.Group();
  supports.name='Laboratory retort stands';
  const batches=new Map();
  for(const o of pieces){
    const key=o.userData.section+'-'+o.material.id;
    if(!batches.has(key))batches.set(key,{parent:groups[o.userData.section],material:o.material,parts:[]});
    o.updateMatrix();
    o.geometry.applyMatrix4(o.matrix);
    batches.get(key).parts.push(o.geometry);
  }
  for(const {parent,material,parts} of batches.values()){
    const verts=[], normals=[], indices=[];
    for(const g of parts){
      const start=verts.length/3;
      for(const i of g.index.array)indices.push(i+start);
      verts.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      g.dispose();
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setIndex(indices);
    const m=new T.Mesh(geometry,material);
    m.castShadow=m.receiveShadow=true;
    parent.add(m);
  }
  supports.add(...Object.values(groups));
  scene.add(supports);
  function stretch(part,base,height,delta){
    part.scale.y=1+delta/height;
    part.position.y=base*(1-part.scale.y);
  }
  return {supports,resize(delta){
    groups.head.position.y=delta;
    stretch(groups.post,99,640,delta);
    if(!spring){
      groups.balance.position.y=delta/2;
      stretch(groups.lower,123,225,delta/2);
      stretch(groups.upper,506,201,delta/2);
      groups.upper.position.y+=delta/2;
    }
  }};
}
