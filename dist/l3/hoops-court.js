// Half court in metres, the origin on the floor under the rim. +X points
// towards the backboard. One continuous wood grain runs under the markings.
function paintFloor(T) {
  const canvas=document.createElement('canvas');
  const size=(globalThis.navigator?.deviceMemory<=4 || globalThis.matchMedia?.('(max-width:640px)').matches)?2048:4096;
  canvas.width=canvas.height=size;
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(size/16.5,size/16);
  g.translate(13.1,8);
  const pi=Math.PI, turn=pi*2, ft=.3048;
  const navy='#0a2856', amber='#ff8325', white='#fffdf6';
  const base=1.6, free=-4.191, lane=8*ft, circle=6*ft;
  const arc=7.239, side=22*ft, join=-Math.sqrt(arc*arc-side*side);
  const theta=Math.acos(join/arc);
  function rect(color,x,z,w,h) {g.fillStyle=color;g.fillRect(x,z,w,h)}
  function line(color,width,...coords) {
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    g.stroke();
  }
  function ring(color,width,x,z,r,from=0,to=turn){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,z,r,from,to);g.stroke();
  }
  function word(title,x,z,w,h,color,rotation=0) {
    g.save();g.translate(x,z);g.rotate(rotation);
    g.font='900 160px "Arial Black",Arial,sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.scale(w/g.measureText(title).width,h/117);
    g.fillStyle=color;g.fillText(title,0,8);g.restore();
  }
  // The seeded grain prevents texture changes on reset or reload.
  let seed=2157;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  rect(navy,-13.1,-8,16.5,16);
  g.save();g.beginPath();g.rect(-12.73,-7.62,14.33,15.24);g.clip();
  rect('#e8bf88',-12.73,-7.62,14.33,15.24);
  const pitch=15.24/168;
  const maple=['#efc891','#f5d8a6','#ecc180','#dcaa6e','#f4d49a','#edc897','#ecbe77','#e4b784'];
  for(let row=0;row<168;row++){
    const z=-7.62+row*pitch;
    for(let x=-12.73-rand()*2;x<base;){
      const w=.67+rand()*1.92;
      rect(maple[Math.floor(rand()*maple.length)],x,z,w,pitch);
      rect('#80441d66',x,z,w,.0055);
      rect('#fdf0d188',x,z+.006,w,.004);
      rect('#7f44196d',x,z,.008,pitch);
      for(let k=0;k<7;k++) {
        const u=x+rand()*.55*w,v=z+.014+rand()*(pitch-.028),d=w*(.18+.26*rand());
        g.fillStyle=k%2?'#9950212a':'#fff8e96d';
        g.beginPath();g.moveTo(u,v);
        g.bezierCurveTo(u+d*.34,v-.008,u+d*.53,v+.004,u+d,v-.003);
        g.quadraticCurveTo(u+d*.46,v+.008,u,v);g.fill();
      }
      x+=w;
    }
  }
  g.beginPath();g.moveTo(base,side);g.lineTo(join,side);
  g.arc(0,0,arc,theta,turn-theta);g.lineTo(base,-side);
  g.fillStyle='#fff5cf31';g.fill();
  // Perimeter, three-point arc and painted lane.
  const stripe=ft/6;
  rect('#073f96fc',free,-lane,base-free,lane*2);
  rect('#0b3875a6',free,-lane,base-free,.61);
  rect('#0b3875a6',free,lane-.61,base-free,.61);
  line(white,stripe,base,-lane,free,-lane,free,lane,base,lane);
  for(const sign of [-1,1]){
    const z=sign*lane;
    line('#ffffffb0',.026,free,z-sign*.61,base,z-sign*.61);
    line(navy,stripe,base,sign*side,join,sign*side);
    for(const d of [3,7,10,13]){
      const x=base-d*ft;
      line(navy,stripe,x,z,x,z+sign*.16);
    }
    line(navy,stripe,base-28*ft,sign*7.62,base-28*ft,sign*(7.62-3*ft));
    line(white,stripe,0,sign*4*ft,.381,sign*4*ft);
  }
  ring(navy,stripe,0,0,arc,theta,turn-theta);
  ring(white,stripe,0,0,4*ft,pi*.5,pi*1.5);
  ring(navy,stripe,free,0,circle,pi*.5,pi*1.5);
  g.setLineDash([pi*circle/15,pi*circle/15]);
  ring(white,stripe,free,0,circle,-pi*.5,pi*.5);
  g.setLineDash([]);
  // Centre-court crest: a basketball in orbit.
  g.save();g.translate(-12.73,0);
  g.fillStyle=navy;g.beginPath();g.arc(0,0,circle,0,turn);g.fill();
  ring(white,.045,0,0,circle-.12);
  g.rotate(-.36);g.fillStyle=amber;g.beginPath();g.arc(0,0,1.1,0,turn);g.fill();
  ring(white,.05,0,0,1.1);
  line(navy,.066,0,-1.09,0,1.09);line(navy,.066,-1.09,0,1.09,0);
  ring(navy,.066,1.49,0,1.05,pi-.84,pi+.84);
  g.beginPath();g.ellipse(0,0,1.58,.42,-.21,0,turn);
  g.strokeStyle=white;g.lineWidth=.065;g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle=white;g.lineWidth=stripe;g.strokeRect(-12.73,-7.62,14.33,15.24);
  for(const sign of [-1,1]){
    line(amber,.05,-13.1,7.94*sign,3.33,7.94*sign,3.33,0);
    word('QUANH LAB',2.4,sign*4.65,4.25,.61,white,pi/2);
    line(amber,.047,2.95,sign*2.52,2.95,sign*6.78);
    for(let i=0;i<3;i++){
      const x=-6.45+i*.16;
      line(amber,.092,x,sign*7.72,x+.08,sign*7.87);
    }
  }
  // Clear sideline tick marks and a small court identity at the wings.
  for(const sign of [-1,1]){
    word('Q U A N H   L A B',-8.9,sign*7.1,3,.244,navy,sign>0?0:pi);
    for(let i=0;i<3;i++){
      const z=sign*(7.12+.07*i);
      line(amber,.033,-10.68,z,-11.46+i*.12,z);
    }
    for(let i=1;i<=4;i++){
      const x=base-(i*3+1)*ft;
      line(white,.044,x,lane*sign,x,(lane-.19)*sign);
    }
    for(let j=0;j<3;j++){
      const x=-1.6+j*.16;
      line(white,.055,x,sign*7.73,x+.097,sign*7.847);
    }
  }
  // Broad, low-contrast window bands in the varnish also read on devices
  // where screen-space reflections are unavailable.
  g.save();g.rotate(.24);
  for(const x of [-9.4,-3.65,.48]){
    const gloss=g.createLinearGradient(x,0,x+2.4,0);
    for(const [t,c] of [[0,'#ffffff00'],[.35,'#fffbf726'],[.58,'#fffffa1c'],[1,'#ffffff00']])gloss.addColorStop(t,c);
    rect(gloss,x,-13,2.4,27);
  }
  g.restore();
  // Contact darkening under the padded stanchion.
  g.save();g.translate(2.54,0);g.scale(1,1.1);
  const shadow=g.createRadialGradient(0,0,.56,0,0,.96);
  shadow.addColorStop(0,'#001028bf');shadow.addColorStop(1,'#00102800');
  rect(shadow,-1,-1,2,2);g.restore();
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

export function buildCourt(T,scene) {
  const pi=Math.PI;
  const navy=0x092857,blue=0x114eaa,edge=0x3179d5,ivory=0xfffdf7;
  const steel=0xb7cadb,alloy=0x677e94,rubber=0x172a40,orange=0xff5a09;
  const group=new T.Group();group.name='Court';scene.add(group);
  function mesh(geometry,material,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);group.add(m);return m;
  }
  // Meet the opposite half exactly at midcourt; share its GPU buffers.
  const floorGeometry=new T.PlaneGeometry(16.13,16);
  const uv=floorGeometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(.37+16.13*uv.getX(i))/16.5);
  const surface=mesh(floorGeometry,new T.MeshStandardMaterial({
    map:paintFloor(T),roughness:.48,metalness:.04,envMapIntensity:.3,color:0xefd8c4
  }),-4.665,0,0);
  surface.rotation.x=-pi/2;surface.receiveShadow=true;

  // Batch fixed parts by surface type. Stamp a unit primitive into the
  // corresponding vertex buffer instead of drawing each bolt individually.
  const painted=[],trim=[],metal=[],cord=[];
  const unit=new T.BoxGeometry(),bevel=new T.BoxGeometry(2,2,2,5,5,5);
  const rod=new T.CylinderGeometry(1,1,1,10),v=new T.Vector3(),q=new T.Quaternion();
  const yAxis=new T.Vector3(0,1,0),tint=new T.Color();
  function stamp(bucket,geo,color,x,y,z,w=1,h=1,d=1,rot=null,r=0) {
    const {position,normal}=geo.attributes;
    tint.setHex(color);
    for(let i=0;i<geo.index.count;i++){
      const k=geo.index.getX(i);
      v.fromBufferAttribute(position,k);
      if(r){
        const a=Math.sign(v.x),b=Math.sign(v.y),c=Math.sign(v.z);
        v.set(a*Math.max(0,Math.abs(v.x)-.201),b*Math.max(0,Math.abs(v.y)-.201),c*Math.max(0,Math.abs(v.z)-.201)).normalize();
        const nx=v.x,ny=v.y,nz=v.z;
        v.set(a*(w/2-r)+nx*r,b*(h/2-r)+ny*r,c*(d/2-r)+nz*r);
        if(rot)v.applyQuaternion(rot);
        bucket.push(v.x+x,v.y+y,v.z+z);
        v.set(nx,ny,nz);
      }else{
        v.set(v.x*w,v.y*h,v.z*d);
        if(rot)v.applyQuaternion(rot);
        bucket.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(normal,k);
      }
      if(rot)v.applyQuaternion(rot);
      bucket.push(v.x,v.y,v.z,tint.r,tint.g,tint.b);
    }
  }
  const box=(color,x,y,z,w,h,d,r=0,bucket=painted)=>
    stamp(bucket,r?bevel:unit,color,x,y,z,w,h,d,null,r);
  function bar(bucket,color,x1,y1,z1,x2,y2,z2,width,depth=width,round=false){
    const axis=new T.Vector3(x2-x1,y2-y1,z2-z1),len=axis.length();
    q.setFromUnitVectors(yAxis,axis.normalize());
    stamp(bucket,round?rod:unit,color,(x1+x2)*.5,(y1+y2)*.5,(z1+z2)*.5,width,len,depth,q);
  }
  function flush(bucket,material) {
    const buffer=new T.InterleavedBuffer(new Float32Array(bucket),9);
    const geo=new T.BufferGeometry();
    for(const [i,k] of ['position','normal','color'].entries())
      geo.setAttribute(k,new T.InterleavedBufferAttribute(buffer,3,3*i));
    bucket.length=0;
    return mesh(geo,material);
  }
  box(navy,-4.665,-.111,0,16.13,.218,16);
  box(edge,-4.665,-.085,0,16.13,.032,16.004);

  // A mobile support with a padded upright and a double truss arm.
  box(rubber,2.56,.06,0,1.44,.12,1.39,.034);
  box(navy,2.56,.263,0,1.39,.335,1.34,.065);
  box(blue,2.56,.456,0,1.41,.11,1.37,.032);
  box(blue,2.13,1.085,0,.51,1.35,1.13,.065);
  box(edge,2.13,.62,0,.516,.075,1.135);
  box(orange,2.13,.707,0,.516,.042,1.135);
  box(navy,2.13,1.66,0,.515,.068,1.135);
  for(const s of [-1,1]){
    const z=s*.355;
    bar(metal,steel,3.05,.51,z,1.45,3.11,z,.104);
    bar(metal,alloy,2.17,1.54,z,1.45,3.12,z,.135);
    bar(metal,alloy,2.92,.52,z,2.12,1.61,z,.039,.039,true);
    bar(metal,steel,2.14,1.51,z,2.14,3.07,z,.075);
    bar(metal,alloy,1.45,3.11,z,2.16,3.11,z,.09);
    bar(metal,steel,1.4,3.08,z,.443,3.85,.78*s,.042);
    bar(metal,alloy,1.4,3.08,z,.443,2.99,.78*s,.04);
    bar(metal,steel,1.97,1.64,z,1.1,3.09,z,.09);
    bar(metal,rubber,2.1,1.74,z,2.1,1.74,z+s*.105,.112,.112,true);
    bar(metal,steel,2.1,1.74,z+s*.10,2.1,1.74,z+s*.124,.07,.07,true);
  }
  box(blue,1.24,3.09,0,1.55,.267,.55,.038);
  box(navy,1.24,2.944,0,1.53,.052,.52,.02);
  box(edge,1.24,3.219,0,1.53,.04,.54);
  box(steel,.47,3.136,0,.057,.386,.427,.018,metal);

  // Glass, padded corners and regulation aiming square.
  const face=.381,cy=3.429;
  const glass=mesh(new T.BoxGeometry(.025,1.0668,1.8288),new T.MeshStandardMaterial({
    color:0x96dbf7,metalness:.15,roughness:.16,transparent:true,opacity:.28,depthWrite:false
  }),face+.0125,cy,0);
  glass.renderOrder=1;
  for(const s of [-1,1]){
    box(steel,.418,cy+s*.535,0,.068,.044,1.87,.01,metal);
    box(steel,.418,cy,s*.914,.068,1.075,.044,.01,metal);
    box(ivory,.377,cy+s*.5,0,.009,.042,1.795,0,trim);
    box(ivory,.377,cy,s*.879,.009,1.025,.042,0,trim);
    box(ivory,.374,3.2766+s*.2032,0,.01,.0508,.6096,0,trim);
    box(ivory,.374,3.2766,s*.2794,.01,.4572,.0508,0,trim);
    box(blue,.397,3.006,s*.92,.118,.286,.087,.022);
    for(const h of [3.013,3.838])
      bar(metal,alloy,.366,h,.776*s,.462,h,.776*s,.023,.023,true);
  }
  box(navy,.4,2.898,0,.12,.128,1.925,.033);
  box(blue,.39,2.892,0,.13,.091,1.936,.022);
  // Classroom enlargement: the ball and hoop diameters are both 115%.
  const scale=1.15,centerY=3.048-.01*scale;
  box(orange,.35,3.024,0,.071,.15,.20,.015);
  box(orange,.289,3.035,0,.123,.038,.138,.008);
  for(const s of [-1,1]){
    bar(painted,orange,.348,2.957,s*.059,.244,3.03,s*.118,.012,.012,true);
    for(const h of [2.976,3.072])bar(metal,steel,.30,h,s*.074,.34,h,s*.074,.011,.011,true);
  }
  q.setFromAxisAngle(new T.Vector3(1,0,0),pi/2);
  const rim=new T.TorusGeometry(.2386,.01,12,88);
  stamp(trim,rim,orange,0,centerY,0,scale,scale,scale,q);
  rim.dispose();

  // Twelve attachments, alternating knots. Each thread shares its crossings
  // with its neighbours. The net stretches from the top seam on a make.
  for(let i=0;i<12;i++){
    const angle=i*pi/6;
    bar(painted,orange,.236*scale*Math.cos(angle),3.03,.236*scale*Math.sin(angle),
        .232*scale*Math.cos(angle),3.01,.232*scale*Math.sin(angle),.007,.007,true);
    for(const s of [-1,1]){
      let previous;
      for(const [j,radius] of [.232,.202,.178,.158,.146,.14,.138].entries()){
        const a=angle+j*s*pi/12;
        const here=[radius*Math.cos(a),-.02-j*.073,radius*Math.sin(a)];
        if(j)bar(cord,ivory,...previous,...here,.006,.006,true);
        previous=here;
      }
    }
  }
  const net=flush(cord,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  net.name='Net';net.matrixAutoUpdate=false;
  function netPulse(amount){
    const k=T.MathUtils.clamp(amount,0,1);
    net.matrix.set(scale,-.16*k,0,0, 0,scale*(1+.28*k),0,centerY, 0,0,scale,0, 0,0,0,1);
    net.matrixWorldNeedsUpdate=true;
  }
  netPulse(0);

  // Four-sided shot clock. Reset to 24 and count from release.
  box(alloy,.506,4.044,0,.072,.22,.078,0,metal);
  box(rubber,.51,4.36,0,.55,.454,.55,.021);
  const plate=document.createElement('canvas');plate.width=512;plate.height=384;
  const g=plate.getContext('2d');
  const readout=new T.CanvasTexture(plate);readout.colorSpace=T.SRGBColorSpace;
  let last=-1;
  function shotClock(t,scored){
    const n=scored?24:24-Math.floor(t);
    if(last===n)return;
    last=n;readout.needsUpdate=true;
    g.shadowBlur=0;
    g.fillStyle='#04122a';g.fillRect(0,0,512,384);
    g.fillStyle='#ff8b1e';g.fillRect(8,8,496,10);
    g.fillStyle='#ffffff';g.textAlign='center';g.font='bold 46px Arial';g.fillText('QUANH LAB',256,74);
    g.lineCap='square';g.lineWidth=22;g.strokeStyle='#ffba47';
    g.shadowColor='#ff591b';g.shadowBlur=17;
    const segments=[[0,0,1,0],[1,0,1,1],[1,1,1,2],[0,2,1,2],[0,1,0,2],[0,0,0,1],[0,1,1,1]];
    const glyphs=['012345','12','01643','01623','5612','05623','056234','012','0123456','012356'];
    for(const [x,pieces] of [[106,glyphs[Math.floor(n/10)]],[282,glyphs[n%10]]]){
      for(const i of pieces){
        const [a,b,c,d]=segments[i];
        g.beginPath();g.moveTo(x+a*120+(c-a)*18,119+b*109+(d-b)*18);
        g.lineTo(x+c*120-(c-a)*18,119+d*109-(d-b)*18);g.stroke();
      }
    }
  }
  shotClock(0,false);
  const display=new T.MeshBasicMaterial({map:readout,toneMapped:false});
  const panel=new T.PlaneGeometry(.52,.41);
  for(let i=0;i<4;i++){
    const a=i*pi/2;
    mesh(panel,display,.51+.276*Math.sin(a),4.36,.276*Math.cos(a)).rotation.y=a;
  }
  const branding=document.createElement('canvas');branding.width=768;branding.height=128;
  const brand=branding.getContext('2d');
  brand.font='900 94px "Arial Black",Arial,sans-serif';brand.textAlign='center';
  brand.fillStyle='#ffffff';brand.fillText('QUANH LAB',384,98);
  const decal=new T.CanvasTexture(branding);decal.colorSpace=T.SRGBColorSpace;decal.anisotropy=4;
  const letters=new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false,toneMapped:false});
  const flag=new T.PlaneGeometry(1.26,.207);
  for(const s of [-1,1])mesh(flag,letters,1.24,3.09,s*.276).rotation.y=s<0?pi:0;
  mesh(new T.PlaneGeometry(.956,.177),letters,1.874,1.13,0).rotation.y=-pi/2;

  const support=flush(painted,new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.08}));
  support.castShadow=true;
  flush(metal,new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.39})).castShadow=true;
  flush(trim,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  unit.dispose();bevel.dispose();rod.dispose();
  const other=group.clone();
  other.rotation.y=Math.PI;
  other.position.x=-25.46;
  scene.add(other);
  return {netPulse,shotClock};
}
