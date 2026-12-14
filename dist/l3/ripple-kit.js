import {waveFieldObservation} from './wave-field-practice.js?v=137';

const pi=Math.PI;
const navy=0x173354,blue=0x1756b6,orange=0xe75b1c,black=0x202931;
const chrome=0xb5cad9,light=0xe9edec,gold=0xe4a039,brass=0xb27b28;

// Combine the small machined parts that never move relative to one another.
// Each assembly can still move, fade or be picked as a unit.
function assembly(T,parent,options={},shadow=false){
  const positions=[],normals=[],colors=[],indices=[];
  const color=new T.Color();
  function part(g,c,x,y,z){
    const offset=positions.length/3;
    g.translate(x,y,z);
    const {position,normal}=g.attributes;
    positions.push(...position.array);
    normals.push(...normal.array);
    color.set(c);
    for(let i=0;i<position.count;i++)colors.push(color.r,color.g,color.b);
    if(g.index)for(const i of g.index.array)indices.push(i+offset);
    else for(let i=0;i<position.count;i++)indices.push(i+offset);
    g.dispose();
  }
  const box=(c,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),c,x,y,z);
  function plate(c,x,y,z,w,h,d,r){
    const a=w*.5-r,b=d*.5-r,p=new T.Shape();
    p.moveTo(a+r,b);
    p.absarc(a,b,r,0,pi/2);
    p.absarc(-a,b,r,pi/2,pi);
    p.absarc(-a,-b,r,pi,pi*1.5);
    p.absarc(a,-b,r,pi*1.5,2*pi);
    const bevel=Math.min(.012,h*.22);
    const g=new T.ExtrudeGeometry(p,{depth:h-2*bevel,bevelSize:bevel,
      bevelThickness:bevel,bevelSegments:2,curveSegments:4});
    part(g.rotateX(-pi/2),c,x,y-h*.5+bevel,z);
  }
  function drum(c,x,y,z,r,h,top=r,n=24){
    part(new T.CylinderGeometry(top,r,h,n),c,x,y,z);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.36,...options});
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=mesh.receiveShadow=shadow;
    parent.add(mesh);
    return mesh;
  }
  return {part,plate,box,drum,finish};
}

function legend(T,parent,x,y,z,width,depth,w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const material=new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),material);
  mesh.rotation.x=-pi/2;
  mesh.position.set(x,y,z);
  parent.add(mesh);
  let last;
  return (key,draw)=>{
    if(last===key)return;
    last=key;
    ctx.clearRect(0,0,w,h);
    ctx.textAlign='center';ctx.textBaseline='middle';
    draw(ctx,w,h);
    map.needsUpdate=true;
  };
}

function tank(T,base){
  const frame=assembly(T,base,{},true);
  const {plate,box,drum}=frame;
  // Four rubber feet are the support datum, y = -0.53.
  for(const x of [-3.07,3.07])for(const z of [-.37,4.05]){
    drum(black,x,-.473,z,.17,.114,.184);
    drum(chrome,x,-.432,z,.184,.025);
  }
  plate(navy,0,-.395,1.85,6.68,.082,4.98,.18);
  plate(blue,0,-.272,1.85,6.73,.204,5.04,.18);
  plate(chrome,0,-.172,1.85,6.67,.047,4.985,.17);
  plate(0x99cee2,0,-.147,1.60,6.04,.027,3.82,.055);
  const glass=assembly(T,base,{transparent:true,depthWrite:false,
    roughness:.13,metalness:.08,opacity:.31});
  for(const s of [-1,1]){
    // Glass face, polished lip and a milled slide with an inset T-slot.
    const z=1.60+1.91*s;
    glass.box(0x81d8ea,s*3.029,-.009,1.60,.054,.283,3.82);
    glass.box(0x81d8ea,0,-.009,z,6,.283,.054);
    box(0xb7ecf5,s*3.029,.132,1.6,.055,.017,3.86);
    box(0xb7ecf5,0,.132,z,6,.017,.055);
    box(chrome,s*3.184,-.029,1.60,.249,.24,3.84);
    box(navy,s*3.184,.093,1.60,.065,.009,3.76);
    box(light,s*3.09,.095,1.60,.035,.008,3.76);
    box(chrome,0,-.029,z+s*.14,6.27,.24,.226);
    if(s<0)box(navy,0,.093,z-.14,6.20,.009,.065);
    for(const v of [-1,1]){
      const x=v*3.159,k=z+s*.076;
      box(navy,x,.007,k,.34,.32,.306);
      box(blue,x,.175,k,.342,.033,.31);
      for(const a of [-1,1]){
        drum(chrome,x+.105*a,.198,k,.04,.018,.038,12);
        drum(black,x+.105*a,.208,k,.018,.004,.018,6);
      }
    }
  }
  // All graduation marks are in the same coordinates as the water shader.
  box(light,0,.093,3.657,6.17,.034,.253);
  legend(T,base,0,.113,3.657,6.16,.246,4096,164)('ruler',(c,w,h)=>{
    c.fillStyle='#183d62';c.font='bold 76px Arial';
    for(let i=-59;i<=59;i++){
      const x=w*(.5+i*.05/6.16);
      const major=i%10===0;
      c.fillRect(x-2,0,major?6:4,major?66:i%5===0?49:30);
      if(major)c.fillText(i===0?'0 m':String(i/20).replace('-','−'),x,h*.70);
    }
  });
  for(const x of [-3.12,3.12])for(let i=0;i<=34;i++){
    box(navy,x,.102,i*.1,i%5===0?.099:.046,.009,.012);
  }
  // Recessed faceplate sits below the tank rim, even with a key depressed.
  plate(navy,0,-.075,4.067,6.49,.16,.605,.125);
  plate(light,0,.014,4.067,6.416,.037,.568,.106);
  plate(navy,0,.063,4.067,2.619,.084,.499,.054);
  for(const x of [-3.086,3.086]){
    drum(chrome,x,.044,4.067,.065,.028);
    box(black,x,.059,4.067,.081,.005,.014);
  }
  frame.finish();
  glass.finish();
}

function ghost(mesh,fitted){
  const m=mesh.material;
  if(m.transparent===fitted){
    m.transparent=!fitted;
    m.depthWrite=fitted;
    m.opacity=fitted?1:.46;
    m.needsUpdate=true;
  }
}

// The cross-arm points toward negative Z on the back rail. For opposed
// sources only this bracket rotates; the nameplate still faces the reader.
function exciter(T,root,letter,color,side){
  const head=assembly(T,root);
  const {drum,box}=head;
  drum(black,0,.613,0,.145,.467);
  drum(0x3a454e,0,.835,0,.148,.079,.126);
  drum(brass,0,.353,0,.077,.098,.115);
  drum(gold,0,.412,0,.149,.044);
  drum(chrome,0,.449,0,.148,.028);
  for(let i=0;i<4;i++)drum(0x384955,0,.509+i*.042,0,.149,.016);
  drum(color,0,.741,0,.147,.075);
  drum(navy,0,.866,0,.185,.051);
  drum(color,0,.898,0,.175,.019);
  box(chrome,0,.482,-.281,.114,.059,.38);
  box(black,0,.485,-.171,.145,.114,.127);
  // Clamping shoe, knurled screw and insulated lead with strain relief.
  head.plate(black,0,.15,-.49,.495,.102,.248,.042);
  box(color,0,.205,-.492,.466,.022,.221);
  for(const x of [-.18,.18]){
    drum(chrome,x,.223,-.49,.038,.026);
    drum(navy,x,.237,-.49,.016,.005,.016,6);
  }
  drum(chrome,0,.381,-.49,.052,.353);
  drum(black,0,.529,-.49,.097,.186);
  drum(chrome,0,.628,-.49,.091,.017);
  drum(brass,0,.654,-.49,.041,.044,.041,6);
  drum(black,.172*side,.279,-.492,.044,.13);
  const path=new T.CatmullRomCurve3([
    [0,.799,-.123],[.035*side,.817,-.253],[.14*side,.801,-.46],
    [.206*side,.583,-.553],[.172*side,.316,-.492]
  ].map(p=>new T.Vector3(...p)));
  head.part(new T.TubeGeometry(path,16,.019,8),black,0,0,0);
  const body=head.finish();
  const needle=assembly(T,root,{metalness:.56});
  needle.drum(chrome,0,.145,0,.019,.392);
  needle.drum(gold,0,.263,0,.051,.077,.044,12);
  needle.drum(black,0,-.026,0,.025,.045);
  const pin=needle.finish();
  legend(T,root,0,.912,0,.299,.299,256,256)(letter,c=>{
    c.font='900 213px Arial';c.fillStyle='#ffffff';c.fillText(letter,128,139);
  });
  return {
    pin,
    place(x,z,layout,fitted){
      root.position.set(x,fitted?0:.2,z);
      body.rotation.y=layout?-side*pi/2:0;
      ghost(body,fitted);
      ghost(pin,fitted);
    }
  };
}

function control(T,key,tint,english,isPower){
  key.position.set(isPower?-2.22:2.22,0,4.067);
  const cap=assembly(T,key,{metalness:.1});
  cap.plate(navy,0,.055,0,1.354,.046,.466,.11);
  cap.plate(tint,0,.106,0,1.287,.085,.405,.094);
  cap.drum(black,-.448,.148,0,.085,.014);
  cap.finish();
  const lamp=new T.Mesh(new T.CylinderGeometry(.061,.065,.012,16),
    new T.MeshBasicMaterial({color:0xebdfac,toneMapped:false}));
  lamp.position.set(-.448,.159,0);
  key.add(lamp);
  const print=legend(T,key,.098,.156,0,.932,.345,512,190);
  return active=>{
    lamp.material.color.setHex(active?0x71ff9a:0xd7dedc);
    key.position.y=active?-.018:0;
    print(active,c=>{
      c.fillStyle='#ffffff';c.font='bold 133px Arial';
      const label=isPower?(active?(english?'STOP':'TẮT'):(english?'START':'BẬT')):(english?'READ':'ĐỌC');
      c.fillText(label,256,105,476);
    });
  };
}

export function makeRippleKit(T,group,english){
  function item(name){
    const object=new T.Group();
    object.name=name;group.add(object);
    return object;
  }
  const base=item('Ripple tank'),driver=item('Source A'),part=item('Source B');
  const probe=item('Probe M'),power=item('Wave drive'),read=item('Read amplitude');
  tank(T,base);
  const a=exciter(T,driver,'A',blue,-1),b=exciter(T,part,'B',orange,1);
  const buoy=assembly(T,probe,{metalness:.23});
  buoy.drum(black,0,.024,0,.087,.075,.124);
  buoy.drum(gold,0,.083,0,.129,.066,.119);
  buoy.drum(navy,0,.122,0,.108,.014);
  buoy.drum(0xffcd3b,0,.14,0,.111,.025,.094);
  const floating=buoy.finish();
  legend(T,probe,0,.155,0,.178,.178,192,192)('M',c=>{
    c.fillStyle='#332705';c.font='900 151px Arial';c.fillText('M',96,104);
  });
  const setPower=control(T,power,blue,english,true);
  const setRead=control(T,read,0xc64b10,english,false);
  const display=legend(T,base,0,.11,4.067,2.51,.455,1024,186);
  let running=false,fitted=false,phase=0;
  function setProbe(x,z){
    probe.position.x=x;
    probe.position.z=z;
  }
  function paint(s,pair){
    running=!!s.running;
    fitted=!!s.probe;
    phase=s.phase*pi/180;
    a.place(pair.ax,pair.az,s.layout,!!s.driver);
    b.place(pair.bx,pair.bz,s.layout,!!s.part);
    ghost(floating,fitted);
    setProbe(s.x/100,s.z/100);
    if(!running)move(0,0);
    setPower(running);
    setRead(!!s.read);
    const amplitude=running?waveFieldObservation('interference',s).amplitude.toFixed(3):'—';
    display(amplitude+!!s.read,(c,w,h)=>{
      c.fillStyle='#092438';c.fillRect(0,0,w,h);
      c.fillStyle='#bce2fa';c.font='bold 111px Arial';
      c.fillText('A =',135,101);c.fillText('cm',888,101);
      c.fillStyle=s.read?'#83ffae':'#8afffa';
      c.font='bold 153px monospace';
      c.fillText(english?amplitude:amplitude.replace('.',','),520,97);
    });
  }
  // Only three translations change per animation frame. No textures, buffers
  // or other resources are rebuilt as the tips follow the driving phase.
  function move(t,u){
    const angle=2*pi*1.25*t;
    a.pin.position.y=running?.03*Math.cos(angle):0;
    b.pin.position.y=running?.03*Math.cos(angle+phase):0;
    probe.position.y=fitted?(running?.06*u:0):.17;
  }
  return {driver,part,probe,power,read,base,paint,move,setProbe};
}
