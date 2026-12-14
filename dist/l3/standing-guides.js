import {axis, rulerTexture} from './standing-draw.js?v=127';

// Keep the rule, probe and callouts at their actual depths. In particular,
// rotating the bench must not show a second, painted copy of the orange loop.
export function addGuides(T,rig,en){
  const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const copper=basic(0xec7505),navy=basic(0x0757dd),sea=basic(0x007c78);
  const plates=[];
  function sign(w,h,x,y,z){
    const canvas=document.createElement('canvas');
    canvas.width=w*4;canvas.height=h*4;
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map,alphaTest:.36,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
    mesh.position.set(x,y,z);
    rig.add(mesh);
    plates.push(mesh);
    return mesh;
  }
  const scale=sign(48,512,344,442,.4);
  const unit=sign(44,24,344,716,7);
  function caption(plate,txt,color){
    const {map}=plate.material;
    const {width:w,height:h}=map.image;
    const ctx=map.image.getContext('2d');
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='rgba(255,255,255,0.97)';
    ctx.beginPath();ctx.roundRect(0,0,w,h,22);ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.font='700 '+Math.round(.68*h)+'px "Be Vietnam Pro", sans-serif';
    ctx.fillText(txt,w/2,h/2,w-36);
    map.needsUpdate=true;
  }
  caption(unit,'cm','#193e66');
  const nodes=Array.from({length:7},()=>{
    const node=new T.Mesh(new T.SphereGeometry(8.7,16,10),navy);
    rig.add(node);return node;
  });
  const rod=new T.CylinderGeometry(1,1,1,8);
  const v=new T.Vector3(),up=new T.Vector3(0,1,0);
  function bar(m){
    const line=new T.Mesh(rod,m);
    line.position.y=442;
    rig.add(line);
    return line;
  }
  function join(line,x,y,z,X,Y,Z){
    v.set(X-x,Y-y,Z-z);
    line.scale.y=v.length();
    line.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
    line.quaternion.setFromUnitVectors(up,v.normalize());
  }
  function tag(vi,english,color,mat){
    const plate=sign(167,36,81,442,3);
    caption(plate,en?english:vi,color);
    const line=bar(mat);
    return (on,y,x)=>{
      plate.visible=line.visible=on;
      if(!on)return;
      plate.position.y=y;
      join(line,164,y,3,x,y,3);
    };
  }
  const nodeTag=tag('Nút sóng','Node','#0757c8',navy);
  const crestTag=tag('Bụng sóng','Antinode','#bc4b00',copper);
  const compressed=tag('Vùng nén','Compression','#00786a',sea);
  const stretched=tag('Vùng giãn','Stretch','#bc4b00',copper);
  const cursor=new T.Mesh(new T.ConeGeometry(7,14,12),copper);
  cursor.rotation.z=-Math.PI/2;
  cursor.position.y=442;
  rig.add(cursor);
  const connector=bar(copper);
  let length;
  return function update(s,a,show,ring){
    if(length!==s.length){
      length=s.length;
      const k=100/length;
      for(const plate of plates)if(plate!==scale){
        const size=plate===unit?1:ring.scale.x;
        plate.scale.set(size,k*size,1);
        if(plate!==unit)plate.position.x=164-83*size;
      }
      for(const node of nodes)node.scale.set(1,k,1);
      cursor.scale.x=100/length;
      const {map}=scale.material;
      rulerTexture(map.image,s);map.needsUpdate=true;
    }
    const spring=s.medium==='spring', n=s.mode, active=show&&s.running;
    for(let i=0;i<nodes.length;i++){
      nodes[i].visible=active&&!spring&&i<=n;
      if(nodes[i].visible)nodes[i].position.set(axis,682-480*i/n,0);
    }
    nodeTag(active&&!spring,682-480/n,axis);
    crestTag(active&&!spring,682-240/n,axis-a.u(.5/n)*38);
    // Longitudinal compression is negative strain, not maximum displacement.
    const visible=active&&spring&&Math.abs(a.cos)>.12;
    const odd=682-480*(n===1?.96:1/n),even=682-480*(n<3?.04:2/n);
    compressed(visible,a.cos>0?odd:even,axis-22);
    stretched(visible,a.cos>0?even:odd,axis-22);
    cursor.visible=connector.visible=ring.visible;
    if(ring.visible){
      const {x,y,z}=ring.position;
      const base=682-480*a.fraction;
      cursor.position.set(313,base,5);
      join(connector,x+10,y,z,310,base,5);
    }
  };
}
