export const beamLight={off:0x263746,ready:0xfcd576,blocked:0xff3300,clear:0x24eaaf};

// Desk timer, dimensions in bench units. The top sockets and reset cap
// are exposed to the same picking / cable system as the optical gates.
export function makeTimer(T, english, instant=false) {
  const group=new T.Group();
  group.name='Đồng hồ đo thời gian';
  const body=(color,roughness=.43,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ink=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const shell=body(0xfffcf2), trim=body(0xe2ebf6), pale=body(0xd2d3ce);
  const black=body(0x16202a), silver=body(0xcfd8de,.31,.62), blue=body(0x087ef5,.32);
  const display=ink(0x190f19);
  const tau=2*Math.PI;
  function part(geometry,material,x,y,z){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial;
    group.add(mesh);
    return mesh;
  }
  function box(w,h,d,m,x,y,z){return part(new T.BoxGeometry(w,h,d),m,x,y,z);}
  function plate(w,h,depth,r,b,m,x,y,front){
    const s=new T.Shape(),right=w/2-r,top=h/2-r;
    for(let i=0;i<4;i++){
      s.absarc(i===1||i===2?-right:right,i<2?top:-top,r-b,i*tau/4,(i+1)*tau/4);
    }
    s.closePath();
    return part(new T.ExtrudeGeometry(s,{depth:depth-2*b,curveSegments:6,
      bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3}),m,x,y,front-depth+b);
  }
  function cyl(r,h,m,x,y,z,front=false,n=32){
    const mesh=part(new T.CylinderGeometry(r,r,h,n),m,x,y,z);
    if(front)mesh.rotation.x=Math.PI/2;
    return mesh;
  }
  function art(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;draw(c.getContext('2d'));
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,depthWrite:false});
  }
  function print(text,color,width,height,x,y,z,up=false){
    const m=art(768,160,g=>{
      g.fillStyle=color;g.textBaseline='middle';g.textAlign='center';
      g.font='bold 112px Arial, sans-serif';g.fillText(text,384,86,752);
    });
    const label=part(new T.PlaneGeometry(width,height),m,x,y,z);
    if(up)label.rotation.x=-Math.PI/2;
    return label;
  }

  // Feet, shell seam, slightly recessed panel and cobalt decal.
  for(const side of [-1,1])for(const z of [-.62,.59]){
    cyl(.143,.071,black,side*1.83,.0355,z);
    cyl(.125,.105,silver,side*1.83,.108,z);
  }
  plate(4.37,1.32,1.48,.145,.057,shell,0,.815,.555);
  plate(4.34,1.29,.042,.13,.009,pale,0,.815,.587);
  plate(4.4,1.34,.233,.149,.047,trim,0,.815,.814);
  plate(4.235,1.194,.033,.101,.012,pale,0,.815,.836);
  plate(4.19,1.152,.027,.087,.009,shell,0,.815,.853);
  plate(3.174,.895,.041,.092,.015,blue,-.451,.784,.882);
  plate(3.116,.842,.039,.072,.014,black,-.451,.784,.901);
  plate(3.043,.773,.018,.057,.006,display,-.451,.784,.914);
  const label=(caption,color)=>print(caption,color,2.72,.223,-.465,1.306,.857);
  const gates=instant?[
    label(english?'GATE A':'CỔNG A','#0955bc'),
    label(english?'GATE B':'CỔNG B','#be3519')
  ]:[];
  if(!instant)label(english?'TIME  A → B':'THỜI GIAN  A → B','#173a68');
  box(3.02,.029,.01,blue,-.456,.284,.858);
  print(instant?'τ':'Δt','#184990',2.13,.278,1.592,1.259,.858);
  for(const sign of [-1,1]){
    cyl(.039,.011,silver,sign*1.989,1.287,.86,true);
    box(.046,.009,.006,black,sign*1.989,1.287,.867).rotation.z=sign*.5;
  }
  cyl(.292,.042,pale,1.59,.773,.872,true);
  cyl(.262,.061,black,1.59,.773,.896,true);
  const reset=cyl(.229,.102,blue,1.59,.773,.953,true,48);
  reset.name=english?'RESET':'ĐẶT LẠI';
  print(reset.name,'#144792',1.31,.236,1.59,.368,.858);
  // Raised return arrow follows the button, never masking the pick mesh.
  const icon=new T.Mesh(new T.PlaneGeometry(.311,.311),art(192,192,g=>{
    g.strokeStyle=g.fillStyle='#f4fbff';g.lineWidth=16;g.lineCap='round';
    g.beginPath();g.arc(96,96,57,-.23*tau,.60*tau);g.stroke();
    g.beginPath();g.moveTo(56,25);g.lineTo(83,75);g.lineTo(22,73);g.fill();
  }));
  icon.rotation.x=-Math.PI/2;icon.position.y=.052;reset.add(icon);

  // Gold-lined banana jacks, with lettering visible from above.
  const sockets=[],lamps=[],moving=[...gates];
  const brass=body(0xeabe66,.26,.53);
  for(const side of [-1,1]){
    const x=side*1.38,z=-.44,color=side<0?0x1568dc:0xe34b26;
    const resin=body(color,.29);
    cyl(.256,.028,silver,x,1.485,z);
    cyl(.228,.067,black,x,1.511,z,false,6);
    cyl(.204,.149,resin,x,1.599,z);
    cyl(.207,.036,resin,x,1.676,z);
    cyl(.114,.008,brass,x,1.696,z);
    cyl(.087,.007,black,x,1.701,z);
    sockets.push(new T.Vector3(x,1.70,z));
    print(side<0?'A':'B',side<0?'#0955bc':'#be3519',1.59,.441,x,1.482,.144,true);
    const light=ink(0x253039);
    cyl(.053,.03,black,1.59+side*.37,1.235,.868,true);
    moving.push(cyl(.039,.032,light,1.59+side*.37,1.235,.88,true));
    lamps.push(light);
  }
  for(let j=0;j<7;j++)box(.026,.006,.64,pale,(j-3)*.113,1.476,-.25);

  // Bake the segments and their bloom only once. All five glyphs share
  // one opaque atlas and one draw call, only UV offsets change in motion.
  const masks=[0x3f,6,0x5b,0x4f,0x66,0x6d,0x7d,7,0x7f,0x6f,0];
  const atlas=art(1408,192,g=>{
    g.fillStyle='#190f19';g.fillRect(0,0,1408,192);
    function segment(x,y,angle,on){
      g.save();g.translate(x,y);g.rotate(angle);
      g.beginPath();g.moveTo(-35,0);g.lineTo(-28,-8);g.lineTo(28,-8);
      g.lineTo(35,0);g.lineTo(28,8);g.lineTo(-28,8);g.closePath();
      g.fillStyle=on?'#ff5339':'#371a22';
      if(on){g.shadowBlur=14;g.shadowColor='#ff2008';g.fill();}
      g.fill();g.restore();
    }
    for(let i=0;i<masks.length;i++){
      g.save();g.translate(i*128+64,96);g.transform(1,0,-.055,1,0,0);
      const parts=[[0,-75],[38,-37],[38,37],[0,75],[-38,37],[-38,-37],[0,0]];
      parts.forEach(([x,y],k)=>segment(x,y,x?tau/4:0,masks[i]&(1<<k)));
      g.restore();
    }
  });
  atlas.transparent=false;atlas.depthWrite=true;
  const geo=new T.BufferGeometry(),xyz=[],indices=[];
  for(let i=0;i<5;i++){
    const l=-1.943+i*.494+(i>1?.13:0);
    xyz.push(l,.424,.917,l+.487,.424,.917,l+.487,1.144,.917,l,1.144,.917);
    const j=4*i;indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const uv=new T.BufferAttribute(new Float32Array(40),2);
  uv.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',uv);
  geo.setIndex(indices);
  moving.push(part(geo,atlas,0,0,0));
  const dot=ink(0xff5136);
  moving.push(cyl(.049,.004,dot,-.9,.513,.918,true));
  print(instant?'ms':'s','#ffb39f',1.89,.409,.847,.673,.922);
  let previous=-1;
  function update({value,gate,a,b}){
    const off=value===null;
    if(instant){
      gates[0].visible=gate==='A';
      gates[1].visible=gate==='B';
    }
    lamps[0].color.setHex(beamLight[a]);
    lamps[1].color.setHex(beamLight[b]);
    const tick=off?-1:Math.max(0,Math.min(99999,Math.round(value*1000)));
    if(tick===previous)return;
    dot.color.setHex(off?0x552022:0xff5136);
    const digits=String(tick).padStart(5,'0');
    for(let i=0;i<5;i++){
      const n=off||(!i&&tick<10000)?10:+digits[i];
      const a=(n+.01)/11,b=(n+.99)/11;
      uv.setXY(i*4,a,0);uv.setXY(i*4+1,b,0);
      uv.setXY(i*4+2,b,1);uv.setXY(i*4+3,a,1);
    }
    uv.needsUpdate=true;
    previous=tick;
  }
  update({value:0,gate:'A',a:'ready',b:'ready'});
  return {group,sockets,reset,update,moving};
}
