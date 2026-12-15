// A miniature, raked stand on the back edge of the model. The open side is
// left clear for taking measurements along the direction of the shot.
export function buildStands(T,scene){
  const group=new T.Group();
  scene.add(group);
  const box=new T.BoxGeometry(), dummy=new T.Object3D(), color=new T.Color();
  const rows=6, cols=32, blocks=[];
  const add=(x,y,z,w,h,d,tint,tilt=0)=>blocks.push({x,y,z,w,h,d,tint,tilt});
  add(-4.85,-.11,-9.1,16.5,.22,2.2,0x142f62);
  for(let row=0;row<rows;row++){
    const h=.12+row*.218, z=-8.22-row*.426;
    add(-4.85,h/2,z,16.45,h,.428,0x505e74);
    for(let i=0;i<cols;i++){
      const x=-12.6+.5*i;
      if(i%8===0){
        for(let j=0;j<2;j++)add(x,h-.04-j*.09,z+.15+j*.16,.5,.1,.16,0x94a6be);
        continue;
      }
      const tint=[0x165ca6,0x356ec3,0x0c427e,0x244775,0x184881][(i+row*3)%5];
      add(x,h+.07,z,.36,.15,.22,0x233655);
      add(x,h+.17,z,.415,.07,.28,tint);
      add(x,h+.31,z-.153,.41,.32,.063,tint,-.16);
      add(x,h+.47,z-.18,.41,.032,.074,0x5c99d3);
      add(x+.22,h+.266,z,.036,.04,.29,0x142a45);
    }
  }
  add(-4.85,1.64,-10.75,16.5,1.08,.16,0x16356b);
  add(-4.85,2.19,-10.75,16.5,.06,.17,0xff9530);
  for(const x of [-12.6,-8.6,-4.6,-.6]){
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)add(x+.212*side,.53+.44*i,-8.23-.85*i,.027,.53,.027,0xbacde0);
      add(x+.212*side,1.23,-9.10,.038,.04,2.16,0x96b4d0,.48);
    }
  }
  add(-4.85,.239,-7.946,16.5,.46,.105,0x153972);
  const mesh=new T.InstancedMesh(box,new T.MeshStandardMaterial({roughness:.54}),blocks.length);
  blocks.forEach(({x,y,z,w,h,d,tint,tilt},i)=>{
    dummy.position.set(x,y,z);dummy.rotation.x=tilt;
    dummy.scale.set(w,h,d);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setHex(tint));
  });
  group.add(mesh);
  const c=document.createElement('canvas');c.width=4096;c.height=112;
  const g=c.getContext('2d');
  g.fillStyle='#0b3272';g.fillRect(0,0,4096,112);
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<7;i++){
    g.fillStyle=i%2?'#ffad45':'#ffffff';
    g.font='italic 900 '+(i%2?56:70)+'px Arial';
    g.fillText(i%2?'BASKETBALL':'QUANH LAB',293+585*i,60);
    g.fillStyle='#47d1ff';g.fillRect(585*i,18,7,76);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const panel=new T.Mesh(new T.PlaneGeometry(16.44,.423),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.position.set(-4.85,.24,-7.888);group.add(panel);
  const back=new T.Mesh(new T.PlaneGeometry(16.42,.45),panel.material);
  back.position.set(-4.85,1.895,-10.661);group.add(back);
  // Spectators occupy individual seats. Use a single instanced draw for
  // the concentric tiers, with a restrained home palette behind the ball.
  const parts=[];
  function oval(x,y,z,w,h,d,col){parts.push([x,y,z,w,h,d,col])}
  let seed=2931;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const choice=arr=>arr[Math.floor(random()*arr.length)];
  for(let row=0;row<rows;row++)for(let i=0;i<cols;i++){
    if(i%8===0||random()<.15)continue;
    const x=-12.6+.5*i+(random()-.5)*.05, y=.32+row*.218,z=-8.15-row*.426;
    const shirt=choice([0x183773,0x245eaf,0x38455e,0x1f3c5a,0x4e86bf,0x007da3,0xe67c49,0xf1f3ed]);
    const hair=choice([0x302326,0x20212a,0x765038,0x161d31,0x352a25]);
    const skin=choice([0x995c43,0xf1b489,0xad7150,0xf6ceac,0xc88a61]);
    const head=y+.42+random()*.09;
    oval(x,y+.204,z,.174,.236,.112,shirt);
    for(const s of [-1,1]){
      oval(x+.148*s,y+.16,z+.025,.056,.135,.064,shirt);
      oval(x+.096*s,y+.064,z+.124,.077,.065,.107,0x102452);
    }
    oval(x,head,z,.098,.119,.101,skin);
    oval(x,head+.051,z-.026,.114,.102,.107,hair);
    for(const side of [-1,1])oval(x+.041*side,head+.006,z+.095,.011,.014,.01,0x2a1911);
    if(random()<.21){
      oval(x,head+.084,z,.12,.088,.12,shirt);
      oval(x,head+.072,z+.064,.123,.017,.116,shirt);
    }
  }
  const crowd=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:1}),parts.length);
  parts.forEach(([x,y,z,w,h,d,col],i)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    crowd.setMatrixAt(i,dummy.matrix);crowd.setColorAt(i,color.setHex(col));
  });
  group.add(crowd);
  group.position.z=-.425;
  const sideline=buildSideline(T,scene);
  const opposite=group.clone();opposite.position.x=-16.4;scene.add(opposite);
  // Matching padded arena fascia behind the glass backboard.
  const bench=new T.Group();scene.add(bench);
  const face=new T.Mesh(new T.BoxGeometry(.11,.56,14.98),new T.MeshStandardMaterial({color:0x0b306a}));
  face.position.set(3.32,.28,0);bench.add(face);
  const led=panel.clone();led.rotation.y=-Math.PI/2;led.position.set(3.25,.28,0);led.scale.x=.91;bench.add(led);
  const far=bench.clone();far.rotation.y=Math.PI;far.position.x=-25.46;scene.add(far);
  const scoreboard=new T.Group();scene.add(scoreboard);
  const screen=document.createElement('canvas');screen.width=1024;screen.height=392;
  const ctx=screen.getContext('2d');
  const texture=new T.CanvasTexture(screen);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const boxMat=new T.MeshStandardMaterial({color:0x0a1d42});
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const sign=new T.Mesh(new T.PlaneGeometry(4.18,1.6),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    sign.rotation.y=a;sign.position.set(2.124*Math.sin(a),0,2.124*Math.cos(a));scoreboard.add(sign);
  }
  for(const [y,w,h,col] of [[0,4.24,1.7,0x081e42],[.875,4.32,.065,0xff9f21],[-.875,4.32,.065,0x24beff],[-.98,3.95,.15,0x0c2a55]]){
    const band=new T.Mesh(new T.BoxGeometry(w,h,w),new T.MeshBasicMaterial({color:col}));band.position.y=y;scoreboard.add(band);
  }
  const lid=new T.Mesh(new T.BoxGeometry(4.18,.115,4.18),boxMat);
  lid.position.y=.955;scoreboard.add(lid);
  for(const u of [-1,1])for(const v of [-1,1]){
    const cable=new T.Mesh(new T.CylinderGeometry(.023,.023,15,8),boxMat);
    cable.position.set(u*1.58,8.35,v*1.58);scoreboard.add(cable);
  }
  scoreboard.position.set(-12.73,8.65,0);
  let score='';
  function update(baskets,attempts,en){
    const next=baskets+' / '+attempts;
    if(score===next)return;
    score=next;
    ctx.fillStyle='#092351';ctx.fillRect(0,0,1024,392);
    ctx.textAlign='center';ctx.fillStyle='#ffb43b';ctx.font='900 65px Arial';
    ctx.fillText('Q U A N H   L A B',512,83);
    ctx.fillStyle='#ecf8ff';ctx.font='900 146px Arial';ctx.fillText(score,512,254);
    ctx.fillStyle='#85dfff';ctx.font='bold 46px Arial';ctx.fillText(en?'BASKETS   /   SHOTS':'VÀO RỔ   /   SỐ LẦN NÉM',512,345);
    texture.needsUpdate=true;
  }
  return {update,view(camera,wide){
    sideline.visible=opposite.visible=group.visible=camera.position.z>-7.6;
    scoreboard.visible=wide;
    bench.visible=camera.position.x<3.3;
  }};
}
// The scorer and the two benches sit on the apron, outside the 7.62 m sideline.
// All props share three instanced draws, including both teams' folding chairs.
function buildSideline(T,scene){
  const group=new T.Group();scene.add(group);
  const ink=0x0c2250, steel=0xb0c6d8, white=0xf8fbff, orange=0xff6a16, blue=0x105ad3;
  const boxes=[],round=[],ovals=[];
  const box=(...args)=>boxes.push(args),can=(...args)=>round.push(args);
  const cx=-12.73;
  box(cx,-.11,-8.17,32.26,.22,.4,ink);
  box(cx,.007,-8.024,32.26,.014,.75,0x113367);
  box(cx,.017,-7.671,32.26,.008,.026,orange);
  // Scorer's table with monitors, microphones and water bottles.
  box(cx,.312,-7.932,4.65,.59,.468,ink);
  box(cx,.632,-7.932,4.7,.052,.48,steel);
  box(cx,.571,-7.687,4.61,.021,.02,orange);
  box(cx,.067,-7.687,4.61,.024,.02,0x12b8e3);
  for(const x of [cx-1.54,cx,cx+1.54]){
    box(x,.68,-7.91,.29,.04,.18,ink);
    box(x,.757,-7.91,.067,.14,.057,steel);
    box(x,.89,-7.93,.481,.283,.042,ink,.14);
    box(x,.88,-7.899,.13,.025,.013,steel);
    box(x-.375,.67,-7.845,.108,.024,.08,ink);
    can(x-.375,.77,-7.862,.009,.208,.009,steel,-.22);
    ovals.push([x-.375,.87,-7.886,.023,.03,.028,ink]);
    can(x+.396,.752,-7.874,.041,.19,.041,white);
    can(x+.396,.75,-7.874,.042,.065,.042,blue);
    can(x+.396,.858,-7.874,.026,.032,.026,orange);
  }
  const label=document.createElement('canvas');label.width=1536;label.height=144;
  const g=label.getContext('2d');
  g.fillStyle='#041634';g.fillRect(0,0,1536,144);
  g.textAlign='center';g.fillStyle='#fbfcff';g.font='italic 900 98px Arial';
  g.fillText('QUANH LAB',768,110);
  for(const side of [-1,1]){
    g.fillStyle='#ffad36';g.fillText('29',768+side*542,110);
    g.fillStyle='#4dd9fc';
    for(let i=0;i<3;i++)g.fillRect(762+side*(674+21*i),24,12,96);
  }
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const logo=new T.Mesh(new T.PlaneGeometry(4.59,.43),new T.MeshBasicMaterial({map,toneMapped:false}));
  logo.position.set(cx,.315,-7.695);group.add(logo);

  for(const side of [-1,1]){
    const team=side>0?blue:0xd93432;
    for(let i=0;i<8;i++){
      const x=cx+side*(5.14+i*.631);
      for(const edge of [-1,1]){
        for(const lean of [-1,1])box(x+edge*.203,.218,-7.946,.026,.49,.027,steel,lean*.58);
        box(x+edge*.203,.574,-8.124,.025,.422,.027,steel,-.154);
        box(x+edge*.203,.038,-7.805,.04,.046,.049,ink);
      }
      box(x,.439,-7.958,.491,.084,.402,team);
      box(x,.687,-8.137,.482,.247,.076,team,-.154);
      box(x,.755,-8.108,.45,.02,.03,white,-.154);
      box(x,.209,-7.945,.45,.029,.03,steel);
      if(i===1||i===5){
        box(x,.822,-8.155,.226,.028,.132,white);
        box(x,.671,-8.073,.226,.316,.035,white,-.154);
        box(x,.556,-8.036,.224,.028,.019,team);
      }
    }
    // Drinks cooler on a small rolling cart, plus a two-tier practice rack.
    const cart=cx+side*10.62;
    box(cart,.17,-7.96,.6,.291,.423,ink);
    can(cart,.542,-7.96,.213,.472,.213,orange);
    can(cart,.55,-7.96,.216,.06,.216,white);
    can(cart,.785,-7.96,.236,.067,.236,white);
    box(cart,.384,-7.725,.046,.063,.084,white);
    const rack=cx+side*11.91;
    for(const edge of [-1,1]){
      for(const row of [-1,1]){
        const x=rack+edge*.563, z=-7.96+row*.087;
        box(x,.415,z,.023,.713,.023,steel);
        ovals.push([x,.062,z,.044,.044,.034,ink]);
        box(rack,.35+edge*.171,z,1.147,.027,.025,steel);
      }
      for(let k=-1;k<=1;k++){
        const x=rack+k*.332, y=.35+edge*.171+.119;
        ovals.push([x,y,-7.96,.138,.138,.138,0xf6671c]);
        can(x,y,-7.96,.139,.011,.139,ink,k*.29);
        can(x,y,-7.96,.139,.009,.139,ink,0,1.57+k*.2);
      }
    }
  }
  const mat=new T.MeshStandardMaterial({roughness:.52});
  const dummy=new T.Object3D(),color=new T.Color();
  for(const [rows,geometry] of [[boxes,new T.BoxGeometry()],[round,new T.CylinderGeometry(1,1,1,16)],[ovals,new T.SphereGeometry(1,20,14)]]){
    const inst=new T.InstancedMesh(geometry,mat,rows.length);
    rows.forEach(([x,y,z,w,h,d,col,rx=0,rz=0],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
      inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,color.setHex(col));
    });
    group.add(inst);
  }
  return group;
}
