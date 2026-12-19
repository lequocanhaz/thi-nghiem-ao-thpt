// The centre is hollow. A partial winding leaves the sensor visible on the
// long-solenoid model. Repeated turns share geometry and a single draw call.
export function bobbin(T,k,parent,{length:L,radius:R,capacity=112,window=false,axis='x'}){
  const {group,mesh,turn,ring,copper,brass,chrome,edge,enamel,satin,cream}=k;
  const housing=group(parent);
  const spool=group(housing);
  if(axis==='x')spool.rotation.z=-Math.PI/2;
  const bore=R*.79;
  const wall=mesh(spool,new T.CylinderGeometry(R*.949,R*.949,L,80,1,true),k.glass);
  wall.material=k.glass.clone();wall.material.opacity=.21;
  for(const side of [-1,1]){
    const y=L/2*side;
    const lip=group(spool,0,y,0);
    if(side<0)lip.rotation.x=Math.PI;
    turn(lip,enamel,0,0,0,[[bore,-.042],[R*1.194,-.042],[R*1.22,-.024],[R*1.22,.089],
      [R*1.191,.117],[bore+.034,.117],[bore,.083],[bore,-.042]]);
    turn(lip,satin,0,0,0,[[bore,.021],[bore,.117],[bore+.081,.15],[bore+.142,.15],[bore+.159,.118]]);
    ring(lip,chrome,0,.112,0,R*1.166,.023);
    ring(lip,brass,0,-.069,0,R,.042);
    ring(lip,edge,0,-.066,0,R*.935,.029);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      k.screw(lip,R*1.038*Math.sin(a),.118,R*1.038*Math.cos(a),true,.62);
    }
  }
  const offset=axis==='x'?.26:0;
  const arc=window?2*Math.PI-1.02:2*Math.PI;
  const geometry=new T.TorusGeometry(R,.041,9,56,arc);
  geometry.rotateX(Math.PI/2);
  // The centre of the exposed sector faces the viewer along +z.
  geometry.rotateY(window?-Math.PI/2-.51-offset:0);
  const turns=new T.InstancedMesh(geometry,copper,capacity);
  spool.add(turns);
  let prev=0;
  const pose=new T.Object3D();
  const edgeWires=window?[-1,1].map(d=>{
    const a=group(spool,R*Math.cos(Math.PI/2+offset+d*.51),0,R*Math.sin(Math.PI/2+offset+d*.51));
    k.cyl(a,brass,0,0,0,.035,L-.108);
    return a;
  }):[];
  function count(n){
    if(n===prev)return;
    prev=n;
    turns.count=Math.min(n,capacity);
    const step=(L-.15)/turns.count;
    pose.scale.y=step/.081;
    for(let i=0;i<turns.count;i++){
      pose.position.y=step*(i-(turns.count-1)/2);
      pose.updateMatrix();turns.setMatrixAt(i,pose.matrix);
    }
    turns.instanceMatrix.needsUpdate=true;turns.computeBoundingSphere();turns.computeBoundingBox();
  }
  count(capacity);
  return {housing,spool,count,edgeWires};
}

export function railScale(k,p,{length,w=.417,limit=30,step=1,major=5,highlight=0,color='#0d3d72'}){
  const a=k.panel(p,0,0,0,length,w,2048,Math.max(144,Math.round(2048*w/length)));
  a.update((g,W,H)=>{
    const at=x=>(x/limit+1)*W*.474+.5*W-.474*W;
    g.fillStyle='#fbfdff';g.fillRect(0,0,W,H);
    if(highlight){
      g.fillStyle='#beeee4';g.fillRect(at(-highlight),0,at(highlight)-at(-highlight),H);
      for(const side of [-1,1]){
        g.fillStyle='#008c7b';g.fillRect(at(side*highlight)-4,0,8,H);
      }
    }
    for(let i=-limit;i<=limit;i+=step){
      const x=at(i),big=i%major===0;
      g.fillStyle=color;g.fillRect(x-(big?3:2),0,big?6:4,H*(big?.395:.216));
      if(big)k.text(g,String(i),x,H*.697,H*.433,color,W*major/(limit*2)*.77);
    }
  });
  return a.face;
}
