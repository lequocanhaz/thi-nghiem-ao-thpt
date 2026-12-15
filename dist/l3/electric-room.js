import {mountClassroom} from './standing-room.js?v=136';

// Instruments and posters are scenery. Keep them out of the TV's pick list
// and fit bounds, even when the pupil is orbiting the camera.
export function electricRoom(T,scene,scenery,width,english) {
  const roomScale=.55,tableWidth=Math.max(width+5.24,11.85);
  const lab=mountClassroom(T,scene,scenery,false,english,{
    theme:'electric',scale:roomScale,frontBench:false,sign:false,teacherBoard:false,
    table:{width:tableWidth/roomScale,depth:9,pad:false}
  });
  const back=lab.room.getObjectByName('Teaching wall');
  const steel=0x9eacbc, navy=0x183a60, black=0x162638, blue=0x1d65a9, red=0xb62814;
  const brass=0xb87829, white=0xf3f6f5;
  const paint=new T.MeshStandardMaterial({roughness:.52,metalness:.19});
  const metal=new T.MeshStandardMaterial({roughness:.25,metalness:.78});
  const glass=new T.MeshStandardMaterial({roughness:.16,metalness:.08,transparent:true,depthWrite:false,opacity:.39});
  const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,32);
  const sphere=new T.SphereGeometry(.5,36,24);
  const parts=new Map();
  const dummy=new T.Object3D();
  function put(group,shape,color,x,y,z,w,h,d,finish=paint,rx=0,ry=0,rz=0){
    const id=[group.id,shape.id,finish.id].join(':');
    if(!parts.has(id))parts.set(id,{group,shape,finish,objects:[]});
    dummy.position.set(x,y,z);
    dummy.rotation.set(rx,ry,rz);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    parts.get(id).objects.push({matrix:dummy.matrix.clone(),color});
  }
  function plate(group,x,y,z,w,h,color=steel){
    put(group,box,color,x,y,z,w,h,.11,metal);
    put(group,box,white,x,y,z+.061,w-.12,h-.12,.022);
  }
  function print(group,x,y,z,w,h,draw,rx=0){
    const sheet=document.createElement('canvas');
    sheet.width=w>h?1024:640;
    sheet.height=Math.round(sheet.width*h/w);
    const ctx=sheet.getContext('2d');
    draw(ctx,sheet.width,sheet.height);
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map,toneMapped:false});
    const face=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    face.position.set(x,y,z);
    face.rotation.x=rx;
    group.add(face);
  }
  function lettering(ctx,w,h){
    ctx.fillStyle='#14508a';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff';
    ctx.font='700 131px "Be Vietnam Pro", Arial';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('QUANH LAB',w/2,h*.51);
  }
  function chart(ctx,w,h){
    ctx.fillStyle='#eff7fe';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#164879';
    ctx.fillRect(0,0,w,h*.125);
    ctx.fillStyle='#fff';
    ctx.font='700 51px "Be Vietnam Pro", Arial';
    ctx.textAlign='center';
    ctx.fillText(english?'ELECTRIC FIELD':'ĐIỆN TRƯỜNG',w/2,h*.086);
    for(const [i,positive] of [true,false].entries()){
      ctx.save();
      ctx.translate(w*.5,h*(i ? .757 : .355));
      ctx.strokeStyle=ctx.fillStyle='#264873';ctx.lineWidth=5;
      for(let j=0;j<12;j++){
        ctx.rotate(Math.PI/6);
        ctx.beginPath();
        ctx.moveTo(0,0);ctx.lineTo(170,0);ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(positive?132:88,0);
        ctx.lineTo(positive?95:125,-14);
        ctx.lineTo(positive?95:125,14);
        ctx.fill();
      }
      ctx.fillStyle=positive?'#ce4331':'#1461ae';
      ctx.beginPath();ctx.arc(0,0,61,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='bold 94px Arial';ctx.fillText(positive?'+':'−',0,31);
      ctx.restore();
    }
  }
  plate(back,-9.08,10.54,.21,10.58,2.04);
  print(back,-9.08,10.54,.285,10.32,1.79,lettering);
  for(const x of [-5,9.4]){
    plate(back,x,3.7,.21,3.61,5.6);
    print(back,x,3.7,.285,3.42,5.42,chart);
  }

  // The pedestal, feet, cables and cover all have coordinates measured
  // from the same worktop as the TV. No camera-facing sprites.
  const desk=new T.Group();
  desk.position.y=scenery.position.y;
  scene.add(desk);
  function assembly(name,x,z,angle){
    const group=new T.Group();
    group.name=name;
    group.position.set(x,0,z);
    group.rotation.y=angle;
    desk.add(group);
    return group;
  }
  const diffuse=document.createElement('canvas');
  diffuse.width=diffuse.height=128;
  const pen=diffuse.getContext('2d');
  pen.filter='blur(11px)';
  pen.fillStyle='rgba(21,37,61,.37)';
  pen.fillRect(22,22,84,84);
  const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(diffuse),transparent:true,depthWrite:false,toneMapped:false});
  function contact(parent,w,d){
    const shade=new T.Mesh(new T.PlaneGeometry(w,d),shadow);
    shade.rotation.x=-Math.PI/2;
    shade.position.y=.005;
    parent.add(shade);
  }
  function lead(parent,color,points,radius=.017){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const cable=new T.Mesh(new T.TubeGeometry(curve,32,radius,7,false),
      new T.MeshStandardMaterial({color,roughness:.45}));
    cable.castShadow=true;
    parent.add(cable);
  }
  const side=width/2;
  const generator=assembly('Electrostatic generator',-side-1.45,-.20,.31);
  contact(generator,2.5,1.53);
  const gen=(shape,...args)=>put(generator,shape,...args);
  gen(box,navy,0,.055,0,1.54,.11,.84);
  gen(box,blue,0,.20,0,1.5,.22,.80);
  gen(box,steel,0,.32,0,1.57,.055,.84,metal);
  gen(box,black,-.46,.18,.41,.19,.13,.05);
  gen(box,red,-.46,.19,.443,.12,.095,.036);
  for(const x of [.31,.56]){
    gen(cylinder,black,x,.18,.439,.135,.10,.135,metal,Math.PI/2);
    gen(cylinder,brass,x,.18,.51,.065,.058,.065,metal,Math.PI/2);
  }
  const axis=.27;
  gen(cylinder,0x72ccee,axis,1.18,0,.51,1.56,.51,glass);
  gen(box,0xd1bd8b,axis,1.18,.075,.18,1.46,.056);
  for(const side of [-1,1])gen(cylinder,steel,axis+.184*side,1.18,0,.029,1.5,.029,metal);
  for(const y of [.416,1.95]){
    gen(cylinder,steel,axis,y,0,.65,.136,.65,metal);
    gen(cylinder,black,axis,y+.075,0,.57,.03,.57);
  }
  gen(sphere,0xd6dcea,axis,2.38,0,1.23,1.17,1.23,metal);
  gen(cylinder,steel,axis,2.38,0,1.236,.022,1.236,metal);
  gen(cylinder,navy,-.56,.44,0,.215,.19,.215);
  gen(cylinder,steel,-.56,1.17,0,.042,1.50,.042,metal);
  gen(sphere,brass,-.56,1.94,0,.28,.28,.28,metal);
  lead(generator,black,[[.56,.18,.545],[.56,.18,.70],[.34,.026,.95],[-.27,.023,1],[-.89,.026,.69],[-.85,.097,.15],[-.56,.43,.04]]);
  const meter=assembly('Electrometer',side+1.12,-.24,-.15);
  const gauge=(...args)=>put(meter,...args);
  contact(meter,2.55,1.52);
  gauge(box,black,0,.06,0,1.64,.12,.93);
  gauge(box,navy,0,.70,0,1.54,1.2,.84);
  gauge(box,0x327cbb,0,.724,.125,1.57,1.19,.62);
  gauge(box,0xeae6d9,0,.74,.46,1.46,1.09,.072);
  gauge(box,black,0,.934,.504,1.27,.57,.028);
  print(meter,0,.934,.522,1.21,.514,(g,w,h)=>{
    g.fillStyle='#faf8eb';g.fillRect(0,0,w,h);g.strokeStyle=g.fillStyle='#1f2f45';
    g.translate(.5*w,1.09*h);
    g.font='bold 88px Arial';g.textAlign='center';g.fillText('V',0,-130);
    g.lineWidth=6;g.beginPath();g.arc(0,0,360,-2.62,-.52);g.stroke();
    for(let i=-16;i<=16;i++){
      g.save();g.rotate(i*.065);
      g.beginPath();g.moveTo(0,-360);g.lineTo(0,i%4?-341:-309);g.stroke();
      g.restore();
    }
    g.rotate(-.85);g.lineWidth=10;g.strokeStyle='#aa361d';g.beginPath();g.moveTo(0,0);g.lineTo(0,-358);g.stroke();
  });
  for(const side of [-1,1]){
    const c=side===1?red:black;
    gauge(cylinder,c,side*.48,.405,.554,.181,.125,.181,paint,Math.PI/2);
    gauge(cylinder,brass,side*.48,.405,.627,.085,.027,.085,metal,Math.PI/2);
    lead(meter,c,[[side*.48,.405,.64],[side*.48,.39,.79],[side*.64,.033,1.04],[side*.91,.025,.78],[side*.92,.026,-.16],[side*.57,.026,-.60],[side*.24,.025,-.61]],.023);
  }
  gauge(cylinder,black,0,.42,.55,.293,.099,.293,paint,Math.PI/2);
  gauge(cylinder,steel,0,.42,.607,.207,.036,.207,metal,Math.PI/2);
  gauge(box,navy,0,.472,.63,.02,.088,.012);
  const note=assembly('Graph notebook',-side*.89,1.04,-.24);
  contact(note,2.7,1.68);
  const page=(...args)=>put(note,...args);
  page(box,blue,0,.035,0,1.71,.062,1.10);
  page(box,white,0,.092,0,1.66,.068,1.05);
  print(note,0,.128,0,1.64,1.04,(g,w,h)=>{
    g.fillStyle='#fffff7';g.fillRect(0,0,w,h);
    g.strokeStyle='#bad4e4';g.lineWidth=2;g.beginPath();
    for(let y=0;y<=h;y+=32){g.moveTo(0,y);g.lineTo(w,y)}
    for(let x=0;x<=w;x+=32){g.moveTo(x,0);g.lineTo(x,h)}
    g.stroke();
    g.strokeStyle='#dad5ce';g.lineWidth=10;g.beginPath();g.moveTo(w*.5,0);g.lineTo(w*.5,h);g.stroke();
    g.font='italic 47px serif';g.fillStyle='#21426d';g.fillText('E = k |Q| / r²',88,180);
  },-Math.PI/2);
  page(cylinder,navy,.52,.161,0,.074,.89,.074,paint,1.57,.40,0);
  for(const {group,shape,finish,objects} of parts.values()){
    const batch=new T.InstancedMesh(shape,finish,objects.length);
    objects.forEach(({matrix,color},i)=>{
      batch.setMatrixAt(i,matrix);batch.setColorAt(i,new T.Color(color));
    });
    batch.castShadow=finish!==glass;
    group.add(batch);
  }
  return lab;
}
