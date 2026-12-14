// All positions are local to the tangent of the half-pipe. +X is the nose of
// the board, +Y is the track normal and +Z faces the main camera.
export function createSkater(THREE) {
  const group = new THREE.Group();
  group.name = 'Skater';
  const {Vector3, Vector2, MeshStandardMaterial} = THREE;
  const pi = Math.PI;
  const ivory=0xf0eee7, gold=0xc89962, red=0xb5441d, orange=0xe56e27;
  const ink=0x1c252e, blue=0x344960, indigo=0x293846, cyan=0x8296a5;
  const steel=0x99a5b0, skin=0xc58a62, hair=0x392822;
  const matte=new MeshStandardMaterial({vertexColors:true,roughness:.68});
  const satin=new MeshStandardMaterial({vertexColors:true,roughness:.34});
  const ball=new THREE.SphereGeometry(1,18,12);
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

  // Raglan shell, folded waistband and zip. Broad shoulders taper to the
  // hips. The cloth is shaped in rings so it still folds when crouching.
  const jacket=piece(board,'Windbreaker',(add,seam,shape)=>{
    add(ball,indigo,0,.006,-.016,.316,.179,.218);
    shape(orange,.67,[[.13,.015],[.29,.024],[.298,.076],[.327,.091],[.313,.124],
      [.335,.142],[.296,.25],[.304,.359],[.325,.468],[.352,.589],[.34,.654],
      [.282,.728],[.184,.776],[.112,.795]]);
    shape(ink,.71,[[.248,.007],[.3,.02],[.302,.066],[.297,.071]]);
    shape(red,.68,[[.349,.577],[.351,.619],[.342,.658],[.272,.737],[.153,.792]]);
    shape(ink,.8,[[.15,.741],[.182,.788],[.173,.85],[.105,.844]]);
    add(round,skin,0,.85,0,.107,.219,.102);
    seam(ink,.013,[[0,.033,.212],[0,.131,.223],[0,.252,.203],[0,.43,.211],[0,.6,.24],[0,.735,.19],[0,.84,.137]]);
    add(box,steel,0,.74,.19,.023,.063,.02);
    for(const s of sides) {
      seam(red,.012,[[s*.106,.128,.218],[s*.17,.226,.171],[s*.251,.298,.131]]);
      seam(ivory,.009,[[s*.141,.755,.146],[s*.219,.687,.171],[s*.298,.585,.126]]);
      seam(0xa94d20,.008,[[s*.294,.13,.078],[s*.252,.159,.131],[s*.116,.19,.2]]);
    }
    add(box,ivory,.142,.573,.218,.102,.021,.017,0,.31);
    add(ball,red,0,.693,-.159,.243,.124,.136);
  });

  // The face, helmet and glasses share the neck pivot. The head is one
  // seventh of the standing height. The rider looks along the running line.
  const head=piece(jacket,'Profile',(add,seam)=>{
    const skull=new THREE.SphereGeometry(1,28,23);
    const p=skull.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
      const jaw=1-.27*Math.max(0,-y);
      p.setXYZ(i,x*.157*jaw,y*.205,z*.177+Math.max(-y,0)*.093);
    }
    skull.computeVertexNormals();
    add(skull,skin);
    add(ball,hair,0,.032,-.073,.166,.174,.146);
    add(ball,skin,0,-.042,.174,.025,.045,.03,.34);
    add(ball,skin,0,-.071,.191,.029,.019,.024);
    add(ball,0x884438,0,-.118,.172,.046,.007,.009);
    for(const s of sides){
      add(ball,skin,s*.148,-.042,.002,.028,.05,.04);
      add(ball,0xb2654b,s*.168,-.044,.009,.009,.029,.021);
      add(ball,hair,s*.13,-.025,-.079,.03,.071,.056);
      seam(ink,.011,[[s*.166,.041,.048],[s*.16,-.062,.051],[s*.117,-.145,.039],[s*.055,-.173,.026],[0,-.176,.026]]);
      seam(ink,.009,[[s*.153,.038,-.131],[s*.163,-.065,-.049],[s*.121,-.138,.037]]);
      add(box,steel,s*.12,-.138,.048,.022,.027,.021,0,0,-s*.69);
      add(ball,0x102432,s*.078,-.008,.151,.09,.046,.032,0,s*.51,-.06*s);
      add(ball,0x34637a,s*.079,-.003,.156,.081,.038,.031,0,s*.51,-.06*s);
      seam(ink,.009,[[0,.005,.186],[s*.085,.027,.171],[s*.157,.015,.091],[s*.159,.009,0]]);
    }
  });
  piece(head,'Vented helmet',(add,seam)=>{
    const shell=new THREE.SphereGeometry(1,36,17,0,pi*2,0,pi/2+.145);
    add(shell,ink,0,.038,-.014,.211,.193,.228,-.19);
    add(shell,0x204766,0,.055,-.015,.219,.201,.235,-.19);
    add(ball,ink,0,.067,.17,.164,.014,.092,-.07);
    for(const s of sides){
      seam(0xe4ecee,.007,[[s*.063,.072,-.241],[s*.071,.177,-.192],[s*.08,.235,-.085],[s*.079,.246,.037],[s*.064,.204,.148],[s*.048,.122,.208]]);
      for(const z of [-.127,-.024,.092]){
        const y=.055+.201*Math.sqrt(1-(.116/.219)**2-((z+.015)/.235)**2)+.19*(z+.015);
        add(ball,0x111c27,s*.116,y-.006,z,.019,.009,.039,Math.asin((z+.015)/.235)-.17,0,-s*.49);
      }
      add(ball,orange,s*.206,.105,.006,.011,.022,.049,0,0,s*.31);
    }
  },satin);
  const limbs=sides.map(s=>{
    const foot=piece(board,'High top',(add,seam)=>{
      add(round,ivory,0,.027,.069,.14,.055,.267);
      add(round,0x9b8267,0,.061,.069,.133,.016,.257);
      add(ball,0x344656,0,.102,.061,.131,.083,.246);
      add(ball,ink,0,.163,-.038,.132,.116,.149);
      add(ball,ivory,0,.101,.22,.107,.053,.106);
      add(round,ivory,0,.237,-.037,.118,.047,.118);
      add(round,ink,0,.207,-.037,.129,.029,.129);
      for(let i=0;i<3;i++) {
        seam(ivory,.011,[[-.066,.186-i*.015,.069+i*.04],[0,.213-i*.016,.079+i*.04],[.066,.186-i*.015,.069+i*.04]]);
      }
    });
    foot.position.set(.536*s,.255,-.057);
    foot.rotation.y=s>0?.757:-.284;
    const ankle=new Vector3(foot.position.x,.447,-.078);
    const thigh=piece(board,'Thigh',(add,seam,shape)=>{
      shape(blue,.98,[[0,-.101],[.128,-.067],[.17,.023],[.163,.141],[.172,.193],[.157,.225],[.143,.393],[.15,.427],[.129,.47],[.122,.545],[.12,.638],[0,.67]]);
      add(round,ink,0,.514,0,.143,.08,.143);
    });
    const shin=piece(board,'Shin',(add,seam,shape)=>{
      shape(indigo,1,[[0,0],[.119,.024],[.122,.166],[.126,.225],[.101,.37],[.108,.415],[.098,.432],[.113,.451],[.104,.5],[.116,.514],[.093,.575],[0,.575]]);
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
      add(round,red,0,.187,0,.126,.06,.126);
      add(round,ivory,0,.224,0,.123,.012,.123);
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
    const metric=Math.sqrt(1+3*tuck), scale=group.scale.x;
    const halfChord=scale*axle/(5*metric);
    board.position.y=10*(1-Math.sqrt(1-halfChord**2))/(metric*scale);
    // Arc length of the fixed display ellipse, to its first two harmonics.
    const distance=7.710*theta-1.232*Math.sin(2*theta)-.051*Math.sin(4*theta);
    for(const wheel of wheels)wheel.rotation.z=-distance/(wheelRadius*group.scale.x);

    jacket.position.set(.075*slope-.067,1.52-.323*tuck,-.12-.174*tuck);
    jacket.rotation.set(.22+.365*tuck,.39,.269*balance-.122,'ZXY');
    head.position.set(0,1.01,.052);
    head.rotation.set(-.102-.4*tuck,.713-.218*drop,.154*balance+.04,'ZXY');

    for(const {s,ankle,thigh,shin,pad,sleeve,arm} of limbs) {
      thigh.position.copy(jacket.position);
      thigh.position.x+=s*.165;
      axis.subVectors(ankle,thigh.position);
      const half=axis.length()*.5;
      axis.normalize();
      bend.set(.714*s+.229,0,1);
      bend.addScaledVector(axis,-axis.dot(bend)).setLength(Math.sqrt(Math.max(0,.64**2-half**2)));
      shin.position.lerpVectors(thigh.position,ankle,.5).add(bend);
      pad.position.copy(shin.position);
      pad.rotation.y=Math.atan2(bend.x,bend.z);
      thigh.quaternion.setFromUnitVectors(up,v.subVectors(shin.position,thigh.position).normalize());
      shin.quaternion.setFromUnitVectors(up,v.subVectors(ankle,shin.position).normalize());

      sleeve.position.set(s*.328,.641,0).applyQuaternion(jacket.quaternion).add(jacket.position);
      pointAlong(sleeve,s*.86,-.47-.28*tuck+.29*s*slope,s*.22-.26);
      arm.position.set(0,.433,0).applyQuaternion(sleeve.quaternion).add(sleeve.position);
      pointAlong(arm,s*.75,-.22+.17*s+.41*s*slope+.276*tuck,.36+s*.26);
    }
  }
  pose(0);
  return {group,pose};
}
