// All display pieces are static. Bake their shapes and linear vertex colours
// once per side so petals, graduations and book spines cost no extra draws.
const brass=0xcb903f, gold=0xf1bf59, steel=0x96aabd, ink=0x23384f;
const ivory=0xf6f0db, teal=0x167e80, blue=0x2864b0, red=0xce4932;
const glass=0xb5e9fb, water=0x54b2ce;
const themes={
  mechanics:{accent:teal,build:balance,ceramic:0x217c91,petals:[0xffbd32,ivory,0xffa627,0xf36c43]},
  optics:{accent:0x5056af,build:telescope,ceramic:0x2841a9,petals:[0xb099fa,ivory,0xff9cb9,0x8163eb]},
  thermal:{accent:0xd36030,build:calorimeter,ceramic:0xb64e35,petals:[0xf49c84,0xffc145,ivory,0xe75335]},
  electric:{accent:blue,build:electromagnet,ceramic:0x215e9e,petals:[0xffca3f,ivory,0xff8f3b,0xffc54a]}
};

export function decorateClassroom(T,room,theme='mechanics',{sill=false,sideX=10.7}={}){
  const {accent,build,ceramic,petals}=Object.hasOwn(themes,theme)?themes[theme]:themes.mechanics;
  const opaque=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.16});
  const clear=new T.MeshStandardMaterial({vertexColors:true,roughness:.17,metalness:.15,
    transparent:true,opacity:.4,depthWrite:false});
  for(const side of [-1,1]){
    const cabinet=!sill&&room.getObjectByName(side<0?'Left cabinet':'Right cabinet');
    const display=new T.Group();
    display.name=side<0?'Flowers and books':'Water and instruments';
    if(sill){
      display.position.set(theme==='optics'?(side<0?-4.15:6.45):side*5.4,2.646,.115);
      display.scale.setScalar(.46);
    }else if(cabinet){
      // The inside shelf is 2.42 wide and .85 deep. Keep the glass doors clear.
      display.position.set(-side*1.34,.705,3.08);
      display.scale.setScalar(.36);
    }else display.position.x=side*sideX;
    (cabinet||room).add(display);
    const parts=workshop(T);
    if(side<0){
      flowers(parts,1.12,ceramic,petals);
      books(parts,-1.37,accent);
    }else{
      waterSet(parts,1.31);
      build(parts,-1.08);
    }
    parts.finish(display,opaque,clear);
  }
}

function workshop(T){
  const batch=()=>({positions:[],normals:[],colors:[],indices:[]});
  const solid=batch(),translucent=batch();
  const up=new T.Vector3(0,1,0);
  const rotation=new T.Quaternion(),axis=new T.Vector3(),color=new T.Color();
  function place(geometry,tint,x,y,z){
    const {positions,normals,colors,indices}=tint===glass?translucent:solid;
    const offset=positions.length/3;
    geometry.translate(x,y,z);
    const {position,normal}=geometry.attributes;
    positions.push(...position.array);
    normals.push(...normal.array);
    color.set(tint);
    for(let i=0;i<position.count;i++)colors.push(color.r,color.g,color.b);
    for(const i of geometry.index.array)indices.push(i+offset);
    geometry.dispose();
  }
  const box=(c,x,y,z,w,h,d)=>place(new T.BoxGeometry(w,h,d),c,x,y,z);
  function spindle(c,x,z,profile){
    const points=profile.map(([r,h])=>new T.Vector2(r,h));
    place(new T.LatheGeometry(points,20),c,x,0,z);
  }
  // Position either a round bar or a tapered oval along a 3D segment.
  function segment(c,r,x,y,z,a,b,d,oval=false){
    axis.set(a-x,b-y,d-z);
    const h=axis.length();
    const g=oval?new T.SphereGeometry(1,8,4).scale(r,h*.5,r*.61)
      :new T.CylinderGeometry(r,r,h,8,1,true);
    g.applyQuaternion(rotation.setFromUnitVectors(up,axis.normalize()));
    place(g,c,(a+x)*.5,(b+y)*.5,(d+z)*.5);
  }
  const leaf=(...args)=>segment(...args,true);
  function finish(parent,opaque,clear){
    for(const batch of [solid,translucent]){
      if(!batch.indices.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(batch.normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(batch.colors,3));
      g.setIndex(batch.indices);
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,batch===solid?opaque:clear);
      mesh.name=parent.name+(batch===solid?' · objects':' · glass');
      mesh.matrixAutoUpdate=false;
      mesh.raycast=()=>{};
      parent.add(mesh);
    }
  }
  return {box,spindle,bar:segment,leaf,finish};
}

function flowers({spindle,bar,leaf},x,ceramic,petals){
  // Glazed porcelain, a turned foot and a narrow, gilt-edged mouth.
  spindle(ceramic,x,0,[[.5,0],[.51,.12],[.44,.21],[.64,.54],[.7,.9],
    [.68,1.21],[.52,1.55],[.32,1.74],[.29,1.95],[.37,2.08],[.29,2.08],[.24,1.88]]);
  spindle(gold,x,0,[[.37,2.02],[.38,2.1],[.28,2.1]]);
  spindle(ivory,x,0,[[.7,.84],[.711,.92],[.704,1.07]]);
  spindle(brass,x,0,[[.52,.08],[.52,.13]]);
  const heads=[
    [-1.25,3.29,-.14,petals[0]],[-.81,4.06,.11,petals[1]],[-.12,4.52,-.21,petals[2]],
    [.7,4.14,.06,petals[3]],[1.15,3.37,-.14,petals[1]],[.23,3.53,.36,petals[0]],
    [-.46,3.01,.51,petals[3]]
  ];
  heads.forEach(([dx,y,z,c],i)=>{
    const a=x+dx,sign=i%2?1:-1;
    const stemX=x+dx*.23,stemY=2.54+i*.047;
    bar(0x477749,.034,x,1.81,0,stemX,stemY,z*.44);
    bar(0x377555,.029,stemX,stemY,z*.44,a,y,z);
    leaf(i%2?0x48864d:0x226651,.18,stemX,stemY-.12,z*.44,
      x+sign*(1.03+.12*i),stemY+.23+.2*(i%3),z+.15);
    leaf(0x5f9748,.15,stemX,stemY,z*.44,x+dx*.65,stemY+.7,z-.32);
    for(let j=0;j<9;j++){
      const t=j*Math.PI*2/9+i,s=Math.sin(t),u=Math.cos(t);
      leaf(c,.122,a+.055*u,y+.055*s,z,a+.452*u,y+.408*s,z+.12*s-.09*u);
    }
    leaf(i%2?0xe8a02a:0x9e4f20,.151,a,y-.15,z+.072,a,y+.15,z+.072);
  });
}

function books({box},x,accent){
  const colors=[ink,ivory,accent,0xa2452d,brass];
  for(let i=0;i<5;i++){
    const a=x+(i-2)*.48,h=[1.84,2.12,2.27,1.68,1.94][i],z=i%2?.08:-.02;
    const c=colors[i],band=i===1?ink:ivory;
    box(0xe4d5af,a,h*.5,z,.396,h-.08,1.43);
    for(const sign of [-1,1])box(c,a+sign*.21,h*.5,z,.037,h,1.51);
    box(c,a,h*.5,z+.753,.45,h,.055);
    for(const y of [.22,.31,h-.24])box(band,a,y,z+.785,.43,.038,.02);
    box(band,a,h-.59,z+.785,.28,.29,.02);
  }
}

function waterSet({spindle,bar,leaf},x){
  const z=-.33;
  spindle(glass,x,z,[[.59,0],[.65,.11],[.66,1.55],[.61,1.86],[.36,2.24],
    [.34,2.6],[.42,2.7],[.31,2.7]]);
  spindle(water,x,z,[[.56,.03],[.625,.15],[.628,1.41],[.59,1.45],[0,1.45]]);
  spindle(0xa2d6dd,x,z,[[.633,1.37],[.633,1.44],[.597,1.455]]);
  spindle(0xc79156,x,z,[[.31,2.56],[.34,2.72],[.42,2.73],[.42,2.94],[.37,2.99],[0,2.99]]);
  const grip=[[.39,2.27],[.91,2.22],[1.12,2.00],[1.12,1.06],[.95,.81],[.62,.75]];
  for(let i=1;i<grip.length;i++){
    const [a,b]=grip[i-1],[c,d]=grip[i];
    bar(0x92c4d4,.081,x+a,b,z,x+c,d,z);
  }
  leaf(0xe5fcff,.059,x-.42,.25,z+.5,x-.42,1.64,z+.51);
  const a=x+.88,b=.65;
  spindle(glass,a,b,[[.31,0],[.36,.11],[.36,1.29],[.32,1.43],[.17,1.6],[.17,1.8]]);
  spindle(0x3189b2,a,b,[[.31,.03],[.33,.15],[.33,1.17],[0,1.17]]);
  spindle(blue,a,b,[[.195,1.69],[.21,1.71],[.21,1.91],[.19,1.93],[0,1.93]]);
  spindle(ivory,a,b,[[.365,.43],[.365,.87]]);
  spindle(teal,a,b,[[.37,.47],[.37,.54]]);
}

// Each miniature occupies the same three-unit footprint to the left of the jug.
function balance({box,spindle,bar},x){
  box(ink,x,.13,0,2.85,.26,1.36);
  spindle(brass,x,0,[[.39,.26],[.38,.37],[.12,.48],[.091,2.43],[.17,2.53],[0,2.68]]);
  bar(brass,.07,x-1.11,2.34,0,x+1.11,2.34,0);
  bar(ink,.036,x,2.39,.13,x,1.82,.13);
  for(const sign of [-1,1]){
    const a=x+sign*1.09;
    spindle(gold,a,0,[[0,.82],[.29,.87],[.5,.99],[.5,1.04],[.3,.95],[0,.88]]);
    for(let i=0;i<3;i++){
      const t=i*2*Math.PI/3;
      bar(ink,.018,a,2.34,0,a+.47*Math.cos(t),1.02,.47*Math.sin(t));
    }
  }
}

function telescope({bar,leaf,box},x){
  for(const [dx,z] of [[-1,.65],[1,.65],[0,-.89]]){
    bar(brass,.078,x,1.92,0,x+dx,.08,z);
    box(ink,x+dx,.083,z,.23,.166,.23);
  }
  box(steel,x,1.88,0,.38,.4,.38);
  const tube=(c,r,a,b)=>bar(c,r,x+a,2.19-a*.46,-.29*a,x+b,2.19-b*.46,-.29*b);
  tube(ink,.18,.69,1.3);
  tube(steel,.24,1.21,1.34);
  tube(blue,.36,-1.22,.83);
  for(const m of [-.97,.57])tube(gold,.38,m,m+.105);
  tube(ink,.47,-1.38,-1.14);
  leaf(water,.41,x-1.37,2.41,.4,x-1.37,3.23,.4);
}

function calorimeter({box,spindle,bar,leaf},x){
  box(ink,x,.105,0,2.8,.21,1.53);
  spindle(0xb96a3b,x,0,[[.68,.21],[.82,.33],[.82,1.55],[.88,1.61],[.86,1.71],[0,1.71]]);
  spindle(ink,x,0,[[.89,1.62],[.91,1.78],[.73,1.84],[0,1.84]]);
  spindle(brass,x,0,[[.84,.4],[.84,.49]]);
  const a=x-.33;
  spindle(ivory,a,0,[[.105,1.81],[.105,3.5],[0,3.55]]);
  bar(red,.032,a,1.81,.102,a,3.02,.102);
  for(let i=0;i<9;i++)box(ink,a+.085,2.05+i*.16,.085,i%2?.062:.11,.019,.02);
  bar(steel,.045,x+.33,1.81,0,x+.33,2.55,0);
  leaf(brass,.165,x+.33,2.36,0,x+.33,2.61,0);
  for(const sign of [-1,1])box(ink,x+sign*.92,1.35,0,.51,.16,.35);
}

function electromagnet({box,spindle,bar},x){
  box(ink,x,.11,0,2.98,.22,1.51);
  box(steel,x,.48,-.18,2.25,.52,.55);
  for(const sign of [-1,1]){
    const a=x+sign*.84;
    box(steel,a,1.55,-.18,.56,1.96,.55);
    box(sign<0?red:blue,a,2.27,-.18,.58,.45,.57);
    spindle(ink,a,-.18,[[.64,.68],[.64,.84],[.41,.84],[.41,1.86],[.64,1.86],[.64,2],[0,2]]);
    for(let i=0;i<9;i++){
      const y=.85+i*.112;
      spindle(0xc4682c,a,-.18,[[.51,y],[.55,y+.053],[.51,y+.105]]);
    }
    spindle(sign<0?red:ink,a,.51,[[.13,.22],[.13,.46],[.09,.5],[0,.5]]);
    bar(brass,.028,a,.45,.51,a,.98,.32);
  }
}
