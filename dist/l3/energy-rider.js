// All positions are local to the tangent of the half-pipe. +X is the nose of
// the board, +Y is the track normal and +Z faces the main camera.
export function createSkater(THREE) {
  const group = new THREE.Group();
  group.name = 'Skater';
  const {Vector3, Vector2, MeshStandardMaterial} = THREE;
  const pi = Math.PI;
  const ivory=0xfff5d7, gold=0xffbb30, red=0xf03817, orange=0xff6612;
  const ink=0x122140, blue=0x1754cf, indigo=0x10389c, cyan=0x22dddc;
  const steel=0x93acca, skin=0xda8148, hair=0x311918;
  const matte=new MeshStandardMaterial({vertexColors:true,roughness:.68});
  const satin=new MeshStandardMaterial({vertexColors:true,roughness:.34});
  const ball=new THREE.SphereGeometry(1,16,10);
  const round=new THREE.CylinderGeometry(1,1,1,20);
  const box=new THREE.BoxGeometry();
  const transform=new THREE.Object3D(), normal=new THREE.Matrix3();
  const v=new Vector3(), tint=new THREE.Color();

  // Bake coloured primitives once per articulated piece. Laces, eyes, straps
  // and trim can share a draw call with the part to which they are attached.
  function piece(parent,name,build,material=matte) {
    const xyz=[], normals=[], colors=[], indices=[];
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
        v.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal);
        normals.push(v.x,v.y,v.z);
        colors.push(tint.r,tint.g,tint.b);
      }
      const index=geometry.index;
      for(let i=0,n=index?.count??attrs.position.count;i<n;i++)indices.push(start+(index?index.getX(i):i));
    }
    function seam(color,width,points) {
      const path=new THREE.CatmullRomCurve3(points.map(p=>new Vector3(...p)));
      add(new THREE.TubeGeometry(path,points.length*3,width,6),color);
    }
    function shape(color,depth,profile) {
      const lathe=new THREE.LatheGeometry(profile.map(p=>new Vector2(...p)),20);
      add(lathe,color,0,0,0,1,1,depth);
    }
    build(add,seam,shape);
    const g=new THREE.BufferGeometry();
    for(const [key,values] of [['position',xyz],['normal',normals],['color',colors]]) {
      g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
    }
    g.setIndex(indices);
    const mesh=new THREE.Mesh(g,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const sides=[-1,1], wheelRadius=.1, axle=.72;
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
        add(round,red,0,0,s*.357,.068,.01,.068,pi/2);
        add(round,ink,0,0,s*.365,.041,.013,.041,pi/2);
        add(round,steel,0,0,s*.372,.022,.015,.022,pi/2);
        add(round,gold,.055,0,s*.364,.011,.005,.011,pi/2);
      }
    },satin);
    truck.position.set(side*axle,wheelRadius,0);
    return truck;
  });

  const jacket=piece(board,'Jacket',(add,seam,shape)=>{
    add(ball,indigo,0,.008,0,.335,.168,.23);
    shape(orange,.73,[[0,.035],[.27,.045],[.331,.095],[.34,.165],[.308,.34],[.353,.59],[.337,.694],[.28,.75],[.138,.795],[0,.8]]);
    shape(red,.74,[[.277,.015],[.314,.025],[.324,.091],[.316,.1]]);
    shape(ink,.79,[[.12,.733],[.21,.763],[.195,.835],[.14,.82]]);
    add(round,skin,0,.857,0,.124,.224,.124);
    seam(ink,.017,[[0,.056,.241],[0,.21,.244],[0,.34,.226],[0,.59,.256],[0,.72,.228],[0,.793,.155]]);
    add(box,ivory,0,.696,.25,.033,.071,.02);
    for(const s of sides) {
      seam(red,.012,[[s*.116,.178,.229],[s*.176,.242,.2],[s*.231,.304,.16]]);
      seam(gold,.026,[[s*.023,.507,.251],[s*.215,.559,.195],[s*.303,.596,.123]]);
    }
    add(round,ivory,.164,.645,.222,.058,.027,.058,pi/2,0,-.47);
    add(round,blue,.171,.645,.236,.034,.024,.034,pi/2,0,-.47);
    seam(gold,.025,[[-.3,.6,-.132],[-.16,.54,-.218],[0,.516,-.246],[.16,.54,-.218],[.3,.6,-.132]]);
    add(ball,red,0,.717,-.133,.262,.122,.137);
  });

  const head=piece(jacket,'Face',(add,seam)=>{
    add(new THREE.SphereGeometry(1,32,22),skin,0,0,.011,.308,.347,.303);
    add(ball,hair,0,.024,-.121,.318,.301,.246);
    add(ball,skin,0,-.075,.307,.043,.042,.038);
    seam(0x642818,.011,[[-.065,-.147,.271],[-.014,-.168,.276],[.04,-.161,.276],[.077,-.135,.271]]);
    for(const s of sides) {
      add(ball,skin,s*.298,-.065,-.023,.057,.082,.061);
      add(ball,0xad502c,s*.327,-.063,.008,.023,.045,.032);
      add(ball,hair,s*.267,.015,.094,.041,.114,.055);
      add(ball,hair,s*.229,-.089,-.187,.085,.117,.126);
      add(ball,0x251516,s*.12,-.018,.286,.032,.046,.02,0,s*.35);
      add(ball,ivory,s*.121+.008,-.004,.305,.009,.012,.008);
      seam(hair,.014,[[s*.074,.059,.303],[s*.118,.07,.285],[s*.159,.063,.26]]);
      seam(ink,.018,[[s*.29,.105,.133],[s*.287,-.044,.124],[s*.21,-.218,.102],[s*.085,-.316,.11],[0,-.325,.112]]);
      seam(ink,.015,[[s*.292,.063,-.164],[s*.285,-.139,-.085],[s*.228,-.198,.084]]);
      add(box,steel,s*.222,-.211,.088,.047,.046,.042,0,0,-s*.67);
    }
  });
  piece(head,'Helmet',(add,seam)=>{
    const shell=new THREE.SphereGeometry(1,32,16,0,pi*2,0,pi/2+.125);
    add(shell,ink,0,.121,-.017,.37,.312,.38,-.1);
    add(shell,red,0,.151,-.016,.383,.323,.395,-.1);
    add(ball,red,0,.157,.26,.294,.04,.202,-.04);
    seam(ivory,.021,[[0,.157,-.401],[0,.32,-.347],[0,.465,-.111],[0,.455,.117],[0,.361,.289],[0,.173,.379]]);
    for(const s of sides){
      for(const z of [-.145,.045,.207]){
        const y=.151+.323*Math.sqrt(1-(.176/.383)**2-((z+.016)/.395)**2)+.1*(z+.016);
        add(ball,ink,s*.176,y-.009,z,.03,.014,.053,Math.asin((z+.016)/.395),0,-s*.42);
      }
      add(ball,ivory,s*.351,.257,.017,.018,.058,.079,0,0,s*.44);
      add(ball,blue,s*.364,.265,.018,.016,.033,.046,0,0,s*.44);
    }
  },satin);
  const limbs=sides.map(s=>{
    const foot=piece(board,'High top',(add,seam)=>{
      add(round,ivory,0,.027,.069,.14,.055,.267);
      add(round,red,0,.061,.069,.133,.016,.257);
      add(ball,blue,0,.102,.061,.131,.083,.246);
      add(ball,ink,0,.163,-.038,.132,.116,.149);
      add(ball,ivory,0,.101,.22,.107,.053,.106);
      add(round,ivory,0,.237,-.037,.118,.047,.118);
      add(round,red,0,.207,-.037,.129,.029,.129);
      for(let i=0;i<3;i++) {
        seam(ivory,.011,[[-.066,.186-i*.015,.069+i*.04],[0,.213-i*.016,.079+i*.04],[.066,.186-i*.015,.069+i*.04]]);
      }
    });
    foot.position.set(.536*s,.255,-.057);
    foot.rotation.y=s>0?.757:-.284;
    const ankle=new Vector3(foot.position.x,.447,-.078);
    const thigh=piece(board,'Thigh',(add,seam,shape)=>{
      shape(blue,.98,[[0,-.101],[.128,-.067],[.17,.023],[.164,.201],[.128,.52],[.124,.638],[0,.67]]);
      add(round,ink,0,.514,0,.143,.08,.143);
    });
    const shin=piece(board,'Shin',(add,seam,shape)=>{
      shape(indigo,1,[[0,0],[.13,.024],[.13,.216],[.107,.47],[.118,.514],[.109,.55],[.092,.575],[0,.575]]);
      add(round,ink,0,.148,0,.142,.074,.142);
      add(round,ivory,0,.449,0,.113,.053,.113);
      add(round,blue,0,.535,0,.12,.083,.12);
      add(ball,ivory,0,.582,0,.103,.084,.103);
    });
    const pad=piece(board,'Knee pad',(add)=>{
      add(ball,ink,0,0,0,.16,.175,.16);
      add(ball,steel,0,0,.102,.127,.14,.079);
      add(ball,ink,0,0,.138,.115,.104,.052);
      add(box,cyan,0,0,.187,.102,.029,.011);
    },satin);
    const sleeve=piece(board,'Upper arm',(add,seam,shape)=>{
      add(ball,orange,0,0,0,.14,.138,.14);
      shape(orange,1,[[.13,0],[.141,.109],[.109,.367],[.114,.438],[0,.44]]);
      add(round,gold,0,.187,0,.141,.088,.141);
      add(round,ivory,0,.245,0,.131,.031,.131);
      add(ball,ink,0,.433,0,.127,.124,.126);
    });
    const arm=piece(board,'Forearm',(add,seam,shape)=>{
      shape(orange,1,[[.105,.049],[.116,.14],[.096,.301],[.099,.354],[0,.369]]);
      add(round,red,0,.336,0,.104,.064,.104);
      add(round,ink,0,.395,0,.094,.07,.094);
      add(ball,ink,0,.464,0,.086,.1,.069);
      add(ball,skin,s*.074,.468,.037,.04,.066,.039);
      for(let i=0;i<4;i++)add(ball,skin,i*.037-.056,.552,0,.022,.052+(i===1?.011:0),.04);
    });
    return {s,ankle,thigh,shin,pad,sleeve,arm};
  });

  const up=new Vector3(0,1,0), axis=new Vector3(), bend=new Vector3();
  function pointAlong(mesh,x,y,z) {
    mesh.quaternion.setFromUnitVectors(up,v.set(x,y,z).normalize());
  }

  // Each knee is on the circle where two equal-length leg segments meet.
  // This keeps both sneakers planted as the torso compresses and banks.
  function pose(progress) {
    const theta=pi*progress, drop=Math.sin(theta), slope=Math.cos(theta);
    const tuck=drop*drop, balance=Math.atan2(slope,2*drop);
    // A rigid deck spans a chord. Offset it by the local sagitta so that
    // the two axles stay above the running surface, even on the steep ends.
    const curvature=.4/(1+3*tuck)**1.5;
    board.position.y=.5*curvature*axle*axle*group.scale.x;
    // Arc length of the fixed display ellipse, to its first two harmonics.
    const distance=7.710*theta-1.232*Math.sin(2*theta)-.051*Math.sin(4*theta);
    for(const wheel of wheels)wheel.rotation.z=-distance/(wheelRadius*group.scale.x);

    jacket.position.set(.056*slope-.055,1.49-.366*tuck,-.146-.185*tuck);
    jacket.rotation.set(.184+.353*tuck,.256,.322*balance-.085,'ZXY');
    head.position.set(0,1.123,.077);
    head.rotation.set(-.13-.36*tuck,.564-.226*drop,.203*balance+.043,'ZXY');

    for(const {s,ankle,thigh,shin,pad,sleeve,arm} of limbs) {
      thigh.position.copy(jacket.position);
      thigh.position.x+=s*.165;
      axis.subVectors(ankle,thigh.position);
      const half=axis.length()*.5;
      axis.normalize();
      bend.set(.714*s+.229,0,1);
      bend.addScaledVector(axis,-axis.dot(bend)).setLength(Math.sqrt(.64**2-half**2));
      shin.position.lerpVectors(thigh.position,ankle,.5).add(bend);
      pad.position.copy(shin.position);
      pad.rotation.y=Math.atan2(bend.x,bend.z);
      thigh.quaternion.setFromUnitVectors(up,v.subVectors(shin.position,thigh.position).normalize());
      shin.quaternion.setFromUnitVectors(up,v.subVectors(ankle,shin.position).normalize());

      sleeve.position.set(s*.328,.641,0).applyQuaternion(jacket.quaternion).add(jacket.position);
      pointAlong(sleeve,s*.86,-.44-.25*tuck+.34*s*slope,s*.22);
      arm.position.set(0,.433,0).applyQuaternion(sleeve.quaternion).add(sleeve.position);
      pointAlong(arm,s*.87,-.16+.25*s+.51*s*slope+.264*tuck,.263+s*.21);
    }
  }
  pose(0);
  return {group,pose};
}
