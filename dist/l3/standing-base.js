// One datum for all three machines. In rig coordinates the bottom of each
// rubber foot is 52. The datum stays at world y=0 when the column is resized.
export function addBase(T,desk,rig,plot,compact){
  const width=compact?670:1304, depth=compact?874:430;
  const x=compact?202:502,z=depth/2-174;
  const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const steel=material(0xccdaeb,.42,.42),pvc=material(0xf0f4f8,.08,.6);
  const trim=material(0x16449c,.2,.38);
  function plate(y,h,r,m,inset){
    const shape=new T.Shape();
    const u=width/2-r-inset,v=depth/2-r-inset;
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      shape.absarc(i===1||i===2?-u:u,i<2?v:-v,r,a,a+Math.PI/2);
    }
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:h-2,bevelThickness:1,bevelSize:1,
      bevelSegments:2,curveSegments:8});
    const slab=new T.Mesh(g,m);
    slab.rotation.x=-Math.PI/2;
    slab.position.set(x,y+1,z);
    slab.castShadow=slab.receiveShadow=true;
    desk.add(slab);
    return slab;
  }
  const foot=plate(34,8,20,trim,3);
  foot.name='Standing bench foot';
  plate(42,5,21,steel,0);
  const top=plate(47,5,20,pvc,1);
  top.name='Standing bench surface';
  const bolts=new T.InstancedMesh(new T.CylinderGeometry(6,7,1.4,18),steel,4);
  let index=0;
  for(const i of [-1,1])for(const j of [-1,1]){
    bolts.setMatrixAt(index++,new T.Matrix4().makeTranslation(x+i*(width/2-22),52.65,z+j*(depth/2-22)));
  }
  desk.add(bolts);
  // Small ambient contact patches stay pinned to their actual feet even at
  // grazing angles, when a directional shadow is long or disabled in Eco.
  const c=document.createElement('canvas');c.width=c.height=96;
  const g=c.getContext('2d'),grad=g.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,'rgba(0,0,0,.62)');
  grad.addColorStop(.38,'rgba(0,0,0,.38)');
  grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad;g.fillRect(0,0,96,96);
  const mat=new T.MeshBasicMaterial({color:0x112545,map:new T.CanvasTexture(c),transparent:true,
    depthWrite:false,toneMapped:false});
  const patch=new T.PlaneGeometry();
  function shade(parent,x,y,z,w,d){
    const o=new T.Mesh(patch,mat);
    o.position.set(x,y+.38,z);
    o.scale.set(w,d,1);
    o.rotation.x=-Math.PI/2;
    parent.add(o);
  }
  shade(rig,37,52,98,374,239);
  for(const i of [-1,1])for(const j of [-1,1]){
    shade(rig,37+i*80*1.38,52,98+j*51*1.38,68,68);
    shade(plot,i*232,0,j*71,51,51);
  }
  shade(plot,0,0,0,620,222);
  for(const [a,b] of [[285,82],[489,82],[387,-128]])shade(rig,a,52,b,57,57);
  shade(rig,387,52,0,298,253);
  return foot;
}
