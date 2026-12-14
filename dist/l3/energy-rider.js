// All positions are local to the tangent of the half-pipe. +X is the nose of
// the board, +Y is the track normal and +Z faces the main camera.
export function createSkater(THREE) {
  const group = new THREE.Group();
  group.name = 'Skater';
  const {Vector3, MeshStandardMaterial} = THREE;
  const pi = Math.PI;
  const ivory=0xf0eee7, gold=0xc89962;
  const ink=0x1c252e, blue=0x344960, cyan=0x8296a5;
  const steel=0x99a5b0;
  const matte=new MeshStandardMaterial({vertexColors:true,roughness:.68});
  const satin=new MeshStandardMaterial({vertexColors:true,roughness:.34});
  const ball=new THREE.SphereGeometry(1,32,24);
  const knot=new THREE.SphereGeometry(1,8,6);
  const round=new THREE.CylinderGeometry(1,1,1,20);
  const box=new THREE.BoxGeometry();
  const transform=new THREE.Object3D(), normal=new THREE.Matrix3();
  const v=new Vector3(), tint=new THREE.Color();

  // Merge the geometry once per moving piece. The texture coordinates
  // are continuous across the shell seam and stay fixed as the toy leans.
  function piece(parent,name,build,material=matte) {
    const xyz=[], normals=[], colors=[], uv=[], indices=[];
    function add(geometry,color,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0) {
      transform.position.set(x,y,z);
      transform.scale.set(w,h,d);
      transform.rotation.set(rx,ry,rz);
      transform.updateMatrix();
      normal.getNormalMatrix(transform.matrix);
      tint.setHex(color);
      const start=xyz.length/3;
      const attrs=geometry.attributes;
      for(let i=0;i<attrs.position.count;i++) {
        v.fromBufferAttribute(attrs.position,i).applyMatrix4(transform.matrix);
        xyz.push(v.x,v.y,v.z);
        if(material.map){
          uv.push(1.85*(v.x+.54*v.z),1.85*(v.y-.36*v.z));
        }
        v.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal);
        normals.push(v.x,v.y,v.z);
        const occlusion=geometry.userData.ambient?.(attrs.position.getY(i))??1;
        colors.push(tint.r*occlusion,tint.g*occlusion,tint.b*occlusion);
      }
      const index=geometry.index;
      for(let i=0,n=index?.count??attrs.position.count;i<n;i++)indices.push(start+(index?index.getX(i):i));
    }
    function seam(color,width,points) {
      const path=new THREE.CatmullRomCurve3(points.map(p=>new Vector3(...p)));
      add(new THREE.TubeGeometry(path,points.length*3,width,6),color);
    }
    build(add,seam);
    const g=new THREE.BufferGeometry();
    for(const [key,values] of [['position',xyz],['normal',normals],['color',colors]]) {
      g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
    }
    if(uv.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    const mesh=new THREE.Mesh(g,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const sides=[-1,1], wheelRadius=.092, axle=.715;
  const board=piece(group,'Maple deck',(add)=>{
    // The shoulders of the deck roll up into rounded kicktails.
    const layer=new THREE.BoxGeometry(2.36,.026,.7,44,1,4);
    layer.translate(0,.013,0);
    const p=layer.attributes.position;
    for(let i=0;i<p.count;i++) {
      const u=p.getX(i)/1.18;
      const tail=pi/2*Math.max(0,Math.abs(u)*2-1);
      const x=.83*Math.min(1,Math.abs(u)*2)+.35*Math.sin(tail);
      const z=p.getZ(i)*Math.cos(tail), lift=Math.max(0,x-.79);
      p.setXYZ(i,Math.sign(u)*x,p.getY(i)+lift*lift*.78+z*z*.077,z);
    }
    layer.computeVertexNormals();
    add(layer,blue,0,.174);
    add(layer,gold,0,.2);
    add(layer,ink,0,.226);
    add(box,cyan,0,.17,0,.48,.014,.64);
    for(const side of sides) {
      add(box,steel,side*axle,.161,0,.27,.045,.25);
      add(round,steel,side*axle,.1,0,.042,.58,.042,pi/2);
      add(round,ink,side*axle,.139,0,.068,.071,.068);
      add(box,cyan,side*.73,.259,0,.046,.01,.666);
      for(const z of [-.095,.095]) {
        for(const x of [-.074,.074])add(round,steel,side*axle+x,.255,z,.019,.008,.019);
      }
    }
  });
  const wheels=sides.map(side=>{
    const truck=piece(board,'Wheels',(add)=>{
      for(const s of sides) {
        add(round,ivory,0,0,s*.301,wheelRadius,.108,wheelRadius,pi/2);
        add(round,0x938d79,0,0,s*.357,.061,.01,.061,pi/2);
        add(round,ink,0,0,s*.365,.041,.013,.041,pi/2);
        add(round,steel,0,0,s*.372,.022,.015,.022,pi/2);
        add(round,ink,.052,0,s*.364,.008,.005,.008,pi/2);
        add(new THREE.TorusGeometry(.074,.008,6,24),ivory,0,0,s*.351);
        add(new THREE.CylinderGeometry(.02,.02,.015,6),steel,0,0,s*.381,1,1,1,pi/2);
      }
    },satin);
    truck.position.set(side*axle,wheelRadius,0);
    return truck;
  });

  // The paws stay sewn to the feet of the toy. Only the torso and the
  // head settle into a turn. The deck and wheel coordinates are unchanged.
  const cotton=0xf6f1e9, shade=0xe1d3c7, thread=0x442321;
  const plush=new MeshStandardMaterial({vertexColors:true,roughness:.98});
  const stitches=new MeshStandardMaterial({vertexColors:true,roughness:.83});

  // A small, mipmapped nap pattern in the toy's local space. The weave
  // fades to its average at classroom scale instead of shimmering.
  function nap(){
    const n=256, data=new Uint8Array(n*n*4);
    let seed=7747;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<n*n;i++){
      const l=Math.floor(164+rand()*91);
      data.set([l,l,l,255],i*4);
    }
    for(let i=0;i<n*n;i++){
      const j=i*4,k=((i+n)%(n*n))*4;
      data[j]=data[j+1]=data[j+2]=Math.round(.6*data[j]+.4*data[k]);
    }
    const tex=new THREE.DataTexture(data,n,n);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.generateMipmaps=true;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.magFilter=THREE.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  plush.map=stitches.map=nap();
  plush.bumpMap=plush.map;
  plush.bumpScale=.002;
  plush.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Soft, short fibres brighten grazing angles.
      float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight=outgoingLight*.86+diffuseColor.rgb*(.074+.24*edge*edge);
      #include <opaque_fragment>
    `);
  };

  const torso=new THREE.Group();
  board.add(torso);
  torso.position.y=.363;
  piece(board,'Paws',add=>{
    for(const s of sides)add(ball,shade,s*.181,.355,.02,.158,.105,.19,0,s*.23,0);
  },plush);
  // Diffuse occlusion from the chin and the grip tape stays attached to
  // the fabric even when live shadow maps are disabled on smaller devices.
  const belly=ball.clone();
  belly.userData.ambient=y=>1-.4*Math.max(0,y+.14)**1.35-.17*Math.max(0,-y)**3;
  piece(torso,'Stuffed body',add=>{
    add(belly,cotton,0,.451,0,.637,.493,.526);
    add(ball,shade,0,.313,-.501,.125,.125,.12);
  },plush);
  const arms=sides.map(s=>{
    const part=piece(torso,'Flipper',add=>add(ball,0xf1eae2,0,-.136,0,.124,.222,.147),plush);
    part.position.set(s*.554,.605,.028);
    return part;
  });

  // A rounded, slightly pear-shaped head with a flatter chin. The face
  // embroidery uses the same cross sections as the padded shell.
  const head=new THREE.Group();
  torso.add(head);
  head.position.y=1.387;
  const halfHeight=.777;
  function section(y){
    const q=y/halfHeight, power=y>0?2.13:2.76;
    const r=Math.pow(Math.max(0,1-Math.pow(Math.abs(q),power)),1/power);
    return [r*(1-.066*q),r*.821];
  }
  function surface(x,y){
    const [w,d]=section(y);
    return d*Math.sqrt(Math.max(0,1-(x/w)**2));
  }
  const shell=new THREE.SphereGeometry(1,96,64);
  const attr=shell.attributes.position;
  for(let i=0;i<attr.count;i++){
    const y=attr.getY(i)*halfHeight,a=Math.atan2(attr.getX(i),attr.getZ(i));
    const [w,d]=section(y);
    // A shallow dart on each side where two panels of fabric meet.
    const seam=Math.exp(-(((Math.abs(a)-1.047)/.037)**2))*.008;
    attr.setXYZ(i,w*Math.sin(a)*(1-seam),y,d*Math.cos(a)*(1-seam));
  }
  shell.computeVertexNormals();
  shell.userData.ambient=y=>1-.17*Math.max(0,-y/halfHeight)**5;
  piece(head,'Cotton shell',(add,sew)=>{
    add(shell,cotton);
    for(const s of sides){
      add(ball,shade,s*.578,.668,-.037,.152,.152,.129,0,0,-s*.48);
      add(ball,cotton,s*.578,.673,-.03,.143,.151,.127);
      const line=[];
      for(let j=0;j<=24;j++){
        const y=-.757+j*.058,[w,d]=section(y);
        line.push([s*w*.861,y,d*.497]);
      }
      sew(0xe4d9d0,.0036,line);
    }
  },plush);

  // Densely stitched patches hug the curved fabric rather than sitting
  // on a flat transparent card. All face details share a single draw.
  piece(head,'Embroidered expression',(add,sew)=>{
    function patch(color,cx,cy,w,h,depth,slant=0){
      const geometry=new THREE.CircleGeometry(1,48,0,2*pi);
      const p=geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=cx+p.getX(i)*w;
        const y=cy+p.getY(i)*h+(x-cx)*slant;
        p.setXYZ(i,x,y,surface(x,y)+depth+(i===0?.004:0));
      }
      geometry.computeVertexNormals();
      add(geometry,color);
    }
    function line(color,radius,points,depth=.011){
      const pts=points.map(([x,y])=>[x,y,surface(x,y)+depth]);
      sew(color,radius,pts);
      for(const pt of [pts[0],pts.at(-1)])add(knot,color,...pt,radius,radius,radius);
    }
    for(const s of sides){
      const x=s*.274;
      patch(thread,x,.103,.108,.104,.012,-s*.12);
      patch(0xfffcfa,x-s*.007,.129,.058,.039,.022,-s*.39);
      line(0xfff2eb,.009,[[x-s*.051,.05],[x,.034],[x+s*.052,.051]],.024);
      line(thread,.011,[[s*.203,.403],[s*.267,.388],[s*.342,.363]]);
      const cheek=s*.477;
      patch(0xe58e96,cheek,-.117,.15,.122,.009,-s*.12);
      patch(0xffb3bc,cheek,-.117,.141,.112,.014,-s*.12);
      for(let j=0;j<4;j++){
        const dx=(j-1.5)*.055,y=-.117-s*.12*dx;
        line(thread,.009,[[cheek+dx-.016,y-.031],[cheek+dx+.016,y+.031]],.022);
      }
      line(thread,.016,[[0,-.09],[s*.012,-.116],[s*.05,-.132],[s*.084,-.12],[s*.105,-.093]]);
    }
    line(thread,.015,[[0,-.047],[0,-.091]]);
    line(thread,.012,[[-.035,-.231],[0,-.238],[.035,-.231]]);
  },stitches);

  function pose(progress,leg=0){
    const theta=pi*progress, drop=Math.sin(theta), slope=Math.cos(theta);
    const metric=Math.sqrt(1+3*drop*drop), scale=group.scale.x;
    const halfChord=scale*axle/(5*metric);
    // Project the midpoint of the two contact points at theta ± delta
    // onto both local axes. On an ellipse it also shifts along the tangent.
    const inset=(1-Math.sqrt(1-halfChord**2))/(metric*scale);
    board.position.set(15*drop*slope*inset,10*inset,0);
    const distance=7.710*theta-1.232*Math.sin(2*theta)-.051*Math.sin(4*theta);
    for(const wheel of wheels)wheel.rotation.z=-distance/(wheelRadius*scale);

    // Speed, including its sign, passes through zero at either lip.
    const speed=(leg%2?-1:1)*Math.sqrt(Math.max(0,drop));
    const bank=Math.atan2(slope,2*drop);
    torso.rotation.z=.104*bank-.04*speed;
    torso.scale.y=1-.048*drop*drop;
    head.rotation.set(-.23*drop,.21*speed-.2*slope,.105*bank,'ZXY');
    for(let i=0;i<2;i++)arms[i].rotation.z=sides[i]*(.68+.52*drop)+.22*speed;
  }
  pose(0);
  return {group,pose};
}
