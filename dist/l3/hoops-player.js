// Metres in the shooter frame. The origin is on the court directly under
// the release point. Only the caller advances the ball after release.
export function createPlayer(T,scene) {
  const V=T.Vector3, pi=Math.PI, sides=[-1,1];
  const player=new T.Group();
  player.name='Chiikawa';
  scene.add(player);
  const ivory=0xfff8ef, cream=0xf1e6d8, thread=0x371c19;
  const blue=0x1354cc, navy=0x122e78, flame=0xff641d, white=0xffffff;
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  const rubber=new T.MeshStandardMaterial({vertexColors:true,roughness:.55});
  const dot=new T.SphereGeometry(1,12,8), sphere=new T.SphereGeometry(1,28,20);
  const ring=new T.CylinderGeometry(1,1,1,28);
  const transform=new T.Object3D(), normal=new T.Matrix3(), colour=new T.Color(), v=new V();

  // Batch each moving part once. Small seams, trim and embroidery don't
  // incur separate draws, even when the camera is close to the player.
  function part(parent,name,build,material=cloth) {
    const positions=[],normals=[],colors=[],index=[],uv=[];
    function add(g,tint,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
      transform.position.set(x,y,z);
      transform.scale.set(w,h,d);
      transform.rotation.set(rx,ry,rz);
      transform.updateMatrix();
      normal.getNormalMatrix(transform.matrix);
      colour.setHex(tint);
      const offset=positions.length/3, a=g.attributes;
      for(let i=0;i<a.position.count;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(transform.matrix);
        positions.push(v.x,v.y,v.z);
        if(material.map)uv.push(v.x*2.7+v.z*1.7,v.y*2.7+v.z*.4);
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);
        normals.push(v.x,v.y,v.z);
        const shade=.85+.15*v.y;
        colors.push(colour.r*shade,colour.g*shade,colour.b*shade);
      }
      for(let i=0;i<g.index.count;i++)index.push(offset+g.index.getX(i));
    }
    function trim(tint,r,points,closed=false) {
      const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)),closed);
      add(new T.TubeGeometry(path,Math.max(10,points.length*2),r,7,closed),tint);
    }
    build(add,trim);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name=name;
    parent.add(mesh);
    return mesh;
  }

  // Rounded cotton shell with small ears and a soft, flatter chin, based
  // on the supplied plush reference. The embroidery follows the same shell.
  const head=new T.Group();
  player.add(head);
  const fabric=cottonNap(T);
  const plush=new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:fabric,bumpMap:fabric,bumpScale:.0009});
  function section(y) {
    const q=y/.514, exponent=q>0?2.13:2.73;
    const curve=Math.pow(Math.max(0,1-Math.abs(q)**exponent),1/exponent);
    return [.652*curve*(1-.065*q),.516*curve];
  }
  function face(x,y) {
    const [w,d]=section(y);
    return d*Math.sqrt(Math.max(0,1-(x/w)**2));
  }
  part(head,'Plush and ears',(add,trim)=>{
    const shell=new T.SphereGeometry(1,88,50),p=shell.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)*.514,a=Math.atan2(p.getX(i),p.getZ(i));
      const [w,d]=section(y);
      const dart=1-.012*Math.exp(-(((Math.abs(a)-pi/3)/.048)**2));
      p.setXYZ(i,w*Math.sin(a)*dart,y,d*Math.cos(a)*dart);
    }
    shell.computeVertexNormals();
    add(shell,ivory);
    for(const s of sides){
      add(sphere,ivory,s*.377,.445,-.026,.1,.103,.094);
      add(sphere,cream,s*.377,.446,.031,.066,.069,.04);
      const seam=[];
      for(let i=0;i<=33;i++){
        const y=-.5+i*.029,[w,d]=section(y);
        seam.push([s*w*.86,y,d*.5]);
      }
      trim(0xe8dacf,.0028,seam);
    }
  },plush);
  function expression(happy){
    return part(head,happy?'Happy eyes':'Embroidered face',(add,trim)=>{
      function patch(col,x,y,w,h,pad,tilt=0){
        const disc=new T.CircleGeometry(1,40),p=disc.attributes.position;
        for(let i=0;i<p.count;i++){
          const dx=p.getX(i)*w,dy=p.getY(i)*h+dx*tilt;
          p.setXYZ(i,x+dx,y+dy,face(x+dx,y+dy)+pad);
        }
        disc.computeVertexNormals();
        add(disc,col);
      }
      function stitch(col,r,xy,pad=.008){
        const path=xy.map(([x,y])=>[x,y,face(x,y)+pad]);
        trim(col,r,path);
        for(const end of [path[0],path.at(-1)])add(dot,col,...end,r,r,r);
      }
      for(const s of sides) {
        const ex=s*.179;
        if(happy){
          stitch(thread,.016,[[ex-.068,.048],[ex-.037,.089],[ex,.103],[ex+.037,.089],[ex+.068,.048]]);
        }else{
          patch(thread,ex,.075,.074,.073,.007,-s*.09);
          patch(white,ex-s*.007,.092,.038,.026,.014,-s*.38);
          stitch(white,.006,[[ex-.031,.04],[ex,.029],[ex+.03,.04]],.017);
        }
        stitch(thread,.009,[[s*.131,.265],[s*.184,.255],[s*.23,.237]]);
        const cheek=s*.31;
        patch(0xe9818d,cheek,-.073,.101,.08,.01,-s*.13);
        patch(happy?0xff839d:0xffadba,cheek,-.073,.093,.072,.013,-s*.13);
        for(let i=0;i<4;i++) {
          const dx=.036*(i-1.5),y=-.073-.13*s*dx;
          stitch(0x773234,.006,[[cheek+dx-.01,y-.021],[cheek+dx+.01,y+.021]],.019);
        }
        stitch(thread,.012,[[0,-.056],[s*.012,-.079],[s*.033,-.085],[s*.057,-.079],[s*.073,-.058]]);
      }
      stitch(thread,.011,[[0,-.031],[0,-.055]]);
      if(happy){
        patch(thread,0,-.133,.063,.051,.008);
        patch(0xff9390,0,-.152,.039,.021,.014);
      }else stitch(thread,.008,[[-.023,-.15],[0,-.154],[.022,-.15]]);
    });
  }
  const calm=expression(false), smile=expression(true);

  const back=-.74;
  const jersey=part(player,'Royal blue jersey',(add,trim)=>{
    // Tailor a sleeveless jersey and stitch the number over the rounded front.
    const radius=y=>.46-.095*(y-.55)-.038*Math.cos((y-.49)*pi*2.9);
    const shirt=new T.CylinderGeometry(1,1,1,52,18),p=shirt.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=.786+.575*p.getY(i), r=radius(y);
      p.setXYZ(i,p.getX(i)*r,y,p.getZ(i)*r*.83);
    }
    shirt.computeVertexNormals();
    add(shirt,blue);
    for(const [y,col] of [[.5,navy],[.516,flame],[.532,white],[.993,white],[1.015,flame]]){
      const r=radius(y)+.005;
      add(ring,col,0,y,0,r,.017,.83*r);
    }
    for(const s of sides){
      add(sphere,navy,s*.176,.444,0,.254,.158,.302);
      add(ring,flame,s*.181,.358,0,.229,.027,.262);
      add(ring,white,s*.181,.379,0,.241,.018,.275);
      for(const [z,col,w] of [[0,navy,.04],[.053,flame,.013],[-.053,white,.011]]){
        const pts=[];
        for(let i=0;i<12;i++){
          const y=.54+i*.045;
          pts.push([s*(radius(y)-.004),y,z]);
        }
        trim(col,w,pts);
      }
      const collar=[];
      for(let i=0;i<=16;i++){
        const x=s*i*.018,y=.899+.13*(i/16)**1.1;
        collar.push([x,y,Math.sqrt(radius(y)**2-x*x)*.83]);
      }
      trim(white,.016,collar);
      const digits=[
        [[0,.12],[0,.16],[.10,.16],[.10,.085],[0,.085],[0,0],[.10,0],[.10,.026]],
        [[0,.155],[.10,.155],[.10,0],[.013,0],[0,.011]],
        [[0,.155],[0,.084],[.10,.084]]
      ];
      for(const [i,points] of digits.entries()){
        const coords=points.map(([u,v])=>{
          const x=(i===0?-.13:.03)+u,y=.633+v;
          return [x*s,y,s*(Math.sqrt(radius(y)**2-x*x)*.83+.007)];
        });
        trim(flame,.023,coords);
        trim(white,.016,coords.map(([x,y,z])=>[x,y,z+s*.016]));
      }
    }
  });
  jersey.rotation.y=.45;
  const shoes=sides.map(s=>{
    const shoe=part(player,'High top',(add,trim)=>{
      add(sphere,navy,.021,.044,0,.236,.044,.133);
      add(sphere,white,.021,.064,0,.238,.047,.135);
      add(sphere,blue,.016,.102,0,.222,.059,.129);
      add(sphere,white,.105,.13,0,.136,.054,.115);
      add(sphere,blue,-.055,.157,0,.151,.103,.128);
      add(ring,flame,-.042,.215,0,.124,.032,.115);
      add(sphere,white,-.045,.302,0,.117,.153,.109);
      for(const q of sides){
        trim(flame,.017,[[-.146,.115,q*.104],[-.049,.124,q*.126],[.032,.171,q*.106]]);
        trim(white,.012,[[-.153,.156,q*.1],[-.049,.161,q*.127],[.032,.195,q*.104]]);
      }
      for(let i=0;i<3;i++){
        const x=.032+i*.033,y=.23-i*.023;
        trim(white,.01,[[x,y-.031,.077],[x+.008,y,0],[x,y-.031,-.077]]);
      }
    },rubber);
    shoe.position.set(back-s*.115,0,s*.18);
    shoe.rotation.y=-s*.29-.37;
    return shoe;
  });
  // The plush has two short, single-piece paws. They pivot at the seam
  // of the jersey. There is no elbow or scaling to reach a target point.
  const paws=sides.map(s=>part(player,'Plush paw',add=>{
    add(sphere,ivory,0,0,0,.17,.121,.123);
  },plush));
  const ball=makeBasketball(T);
  scene.add(ball);
  const center=new V();
  // Hold a sphere tangent to the ellipsoid along the outward normal.
  function grip(a){
    const theta=1.07-a, nx=Math.cos(theta),ny=Math.sin(theta);
    const k=Math.hypot(.17*nx,.121*ny);
    const x=.17**2*nx/k+.138*nx, y=.121**2*ny/k+.138*ny;
    return {x:Math.cos(a)*x-Math.sin(a)*y,y:Math.sin(a)*x+Math.cos(a)*y};
  }
  const releaseAngle=.18, hand=grip(releaseAngle);
  const seamX=-hand.x-.128*Math.cos(releaseAngle), seamY=.86;
  const releaseLift=2-(seamY+.128*Math.sin(releaseAngle)+hand.y);
  const ascent=.36, vJump=releaseLift/ascent+4.905*ascent;
  function ramp(x,from,to) {
    const f=Math.min(1,Math.max(0,(x-from)/(to-from)));
    return f*f*(3-2*f);
  }

  let celebration=null;
  function pose(windup=0,t=0,scored=false,scoreTime=null) {
    const w=Math.min(1,Math.max(0,windup)), flight=Math.max(0,t);
    if(!scored)celebration=null;
    else if(Number.isFinite(scoreTime))celebration=scoreTime;
    else if(celebration===null||celebration>flight)celebration=flight;
    const happy=celebration===null?0:flight-celebration;
    const cheer=ramp(happy,0,.16);
    smile.visible=happy>.036;
    calm.visible=!smile.visible;
    const bouncing=cheer*(1-ramp(happy,.43,.65));
    const hop=bouncing*Math.sin(happy*12)**2;
    const dip=ramp(w,0,.21)*(1-ramp(w,.21,.35));
    const jumpTime=flight+Math.min(0,w-1)*(.36/.65);
    const jumping=Math.max(0,jumpTime+ascent);
    const jump=Math.max(0,jumping*(vJump-4.905*jumping));
    const land=2*vJump/9.81-ascent;
    const landing=.062*ramp(flight,land,land+.06)*(1-ramp(flight,land+.06,land+.2));
    const raise=jump+hop*.103, lift=raise-dip*.102-landing;
    const relax=ramp(flight,.04,.31);
    const turn=bouncing*Math.sin(happy*11);
    const sway=.025*dip-.017*relax+.025*turn;
    for(const shoe of shoes)shoe.position.y=raise;
    jersey.position.set(back+sway,lift,0);
    jersey.rotation.y=.295+.06*dip-.1*relax-.09*cheer;
    head.position.set(back+sway-.008,1.56+lift-.026*dip,.008);
    head.rotation.set(-.125+.115*dip-.05*ramp(w,.35,1),.31-.12*cheer,.035+.04*turn,'YXZ');
    const a=releaseAngle-.58*(1-ramp(w,.33,1))-.22*dip-.91*relax+.87*cheer+.22*turn;
    const left=.68+.14*dip+.17*jump-1.08*cheer+.24*turn;
    const [shooting,free]=paws;
    shooting.rotation.z=a;
    shooting.position.set(seamX+sway+.128*Math.cos(a),seamY+lift+.128*Math.sin(a),0);
    free.rotation.z=left;
    free.position.set(back+sway-.348-.136*Math.cos(left),.918+lift-.136*Math.sin(left),.149);
    const offset=grip(a);
    center.set(shooting.position.x+offset.x,shooting.position.y+offset.y,0);
    return center;
  }
  ball.position.copy(pose());
  return {player,ball,pose};
}

function cottonNap(T) {
  const n=128,data=new Uint8Array(n*n*4);
  let seed=4107;
  for(let i=0;i<n*n;i++){
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const l=201+(seed%55);
    data.set([l,l,l,255],i*4);
  }
  const texture=new T.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Evaluate the rubber channels on the unit sphere so they stay aligned
// over the UV seam. A pebbled albedo doubles as a shallow height map.
function makeBasketball(T) {
  const w=1024,h=w/2,pixels=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++){
    const theta=Math.PI*(1-(j+.5)/h),radius=Math.sin(theta),y=Math.cos(theta);
    const cols=Math.round(327*radius);
    const row=j/3.2, dy=(row%1)-.5;
    for(let i=0;i<w;i++){
      const u=(i+.5)/w,x=Math.abs(Math.cos(2*Math.PI*u)*radius);
      const seam=Math.min(x,Math.abs(y),Math.abs(x-.436-.472*y*y));
      const dx=(u*cols+Math.floor(row)*.5)%1-.5;
      const grain=1-.15*Math.min(1,(dx*dx+dy*dy)*4);
      const t=Math.max(0,Math.min(1,(seam-.027)*130));
      const k=4*(j*w+i);
      pixels[k]=30+t*(255*grain-30);
      pixels[k+1]=16+t*(106*grain-16);
      pixels[k+2]=7+t*(21*grain-7);
      pixels[k+3]=255;
    }
  }
  const map=new T.DataTexture(pixels,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  const material=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0013,roughness:.64});
  const geometry=new T.SphereGeometry(.138,72,52);
  geometry.rotateZ(.23);
  geometry.rotateY(.17);
  const ball=new T.Mesh(geometry,material);
  ball.name='Basketball';
  ball.castShadow=ball.receiveShadow=true;
  return ball;
}
