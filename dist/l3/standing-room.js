import {boardPrint} from './standing-boards.js?v=131';
import {decorateClassroom} from './lab-decor.js?v=136';

const floorY=-8.605, ceiling=14.6;
const blue=0x346a9b, navy=0x2e4862, sky=0x83aaca, ash=0xb5b8bb, snow=0xd7dbda;
const graphite=0x414b58, chrome=0x929ea8, oak=0xb7804e, plaster=0xd6d3c9;

// Keep the room out of the physics, picking and camera-fit bounds. Each
// wall has its own local coordinates, with positive z pointing inwards.
// Origins and scale describe the room in world coordinates. The local
// worktop always meets y=0, regardless of the apparatus or room scale.
export function mountClassroom(T,scene,scenery,compact,english,options={}){
  const room=new T.Group();
  room.name='Quanh Lab · classroom';
  const {x=0,z=0,scale=1,table={},theme='mechanics'}=options;
  room.position.set(x,scenery.position.y,z);
  room.scale.setScalar(scale);
  scene.add(room);
  scenery.visible=false;
  if(table!==false)worktable(T,room,compact,table);
  const shapes={
    block:new T.BoxGeometry(),
    rod:new T.CylinderGeometry(.5,.5,1,16),
    ball:new T.SphereGeometry(.5,16,10),
    ring:new T.TorusGeometry(.45,.05,6,28),
    print:new T.PlaneGeometry()
  };
  const painted=new T.MeshStandardMaterial({roughness:.64,metalness:.09});
  const metal=new T.MeshStandardMaterial({roughness:.33,metalness:.61});
  const daylight=new T.MeshBasicMaterial({toneMapped:false});
  const glass=new T.MeshStandardMaterial({color:0x86b4d2,roughness:.25,metalness:.38,
    transparent:true,depthWrite:false,opacity:.26});
  // Soft window light falls off across the room. Shade the recessed
  // shelves, skirting and corners in world coordinates without scheduling
  // additional shadow passes when the string vibrates.
  for(const finish of [painted,metal,glass]){
    finish.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 roomPosition;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
        roomPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 roomPosition;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        vec3 p=roomPosition;
        float side=19.5-abs(p.x);
        float end=29.-abs(p.z-1.);
        float floorLight=smoothstep(-9.,-.5,p.y);
        float edge=smoothstep(.05,3.7,max(side,end))*.13+.87;
        float pool=1.-smoothstep(.52,1.,abs(fract((p.z-.38*p.x+.22*p.y)/13.5)-.5)*2.);
        float window=(1.-smoothstep(-18.,11.,p.x))*(.46+.54*pool);
        float light=.76+.32*window+.14*floorLight;
        light*=edge*(.76+.24*smoothstep(0.,1.5,min(side,end)+.38));
        light*=.73+.27*floorLight;
        outgoingLight*=vec3(.98,1.,1.04)*light;
        outgoingLight+=vec3(.085,.11,.145)*window*window;
        outgoingLight=mix(outgoingLight,vec3(.63,.71,.79),.09*smoothstep(13.,40.,length(vViewPosition)));
        #include <opaque_fragment>`);
    };
  }
  const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,opacity:0,visible:false});
  const patch=document.createElement('canvas');
  patch.width=patch.height=128;
  const pen=patch.getContext('2d');
  pen.filter='blur(9px)';pen.fillStyle='rgba(17,31,44,.46)';pen.fillRect(19,19,90,90);
  shadow.map=new T.CanvasTexture(patch);
  const surfaces=new Map();
  function ink(kind){
    if(surfaces.has(kind))return surfaces.get(kind);
    let sheet;
    if(kind==='sign'){
      sheet=document.createElement('canvas');sheet.width=1024;sheet.height=192;
      const c=sheet.getContext('2d');
      c.fillStyle='#eeeeeb';c.fillRect(0,0,1024,192);
      c.strokeStyle=c.fillStyle='#173e70';c.lineWidth=5;
      c.strokeRect(12,12,1000,168);c.font='bold 121px Arial';c.textAlign='center';
      c.fillText('QUANH LAB',512,138);
    }else sheet=boardPrint(kind,english);
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const material=new T.MeshBasicMaterial({map,toneMapped:false,color:0xe7e8e9});
    surfaces.set(kind,material);
    return material;
  }
  const sections=[];
  function section(name,x,z,angle,clearance,build){
    const group=new T.Group(),batches=new Map();
    group.name=name;
    group.position.set(x,0,z);group.rotation.y=angle;
    room.add(group);
    const normal=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
    sections.push({group,normal,clearance});
    const dummy=new T.Object3D();
    function put(type,color,x,y,z,w,h,d,material=painted,rx=0,ry=0,rz=0){
      const key=type+material.id;
      if(!batches.has(key))batches.set(key,{type,material,parts:[]});
      dummy.position.set(x,y,z);
      dummy.scale.set(w,h,d);
      dummy.rotation.set(rx,ry,rz);
      dummy.updateMatrix();
      batches.get(key).parts.push({matrix:dummy.matrix.clone(),color});
    }
    const slab=(...args)=>put('block',...args);
    const rod=(x,y,z,d,h,color=chrome,rz=0,rx=0)=>put('rod',color,x,y,z,d,h,d,metal,rx,0,rz);
    const ball=(x,y,z,d,color=ash)=>put('ball',color,x,y,z,d,d,d,metal);
    const ring=(x,y,z,d,angle=0)=>put('ring',graphite,x,y,z,d,d,d,metal,0,angle);
    const shade=(x,y,z,w,h,flat=true)=>put('print',0xffffff,x,y,z,w,h,1,shadow,flat?-Math.PI/2:0);
    const print=(kind,x,y,z,w,h)=>put('print',0xffffff,x,y,z,w,h,1,ink(kind));
    const surface=(x,y,z,w,h)=>put('print',0xffffff,x,y,z,w,h,1,glass);
    build({slab,rod,ball,ring,shade,print,surface,daylight,metal});
    // Batch by primitive and finish, not by each screw or pane of glass.
    for(const {type,material,parts} of batches.values()){
      const batch=new T.InstancedMesh(shapes[type],material,parts.length);
      batch.name=name+' · '+type;
      parts.forEach(({matrix,color},i)=>{
        batch.setMatrixAt(i,matrix);
        batch.setColorAt(i,new T.Color(color));
      });
      group.add(batch);
    }
    return group;
  }
  section('Tile floor',0,0,0,0,({slab})=>{
    slab(0xa29d95,0,floorY-.09,1,40,.14,61);
    for(let i=-3;i<=3;i++)for(let j=-5;j<=5;j++)
      slab((i+j)%2?0xb5b2aa:0xbab7b0,i*5.6,floorY-.02,j*5.6+1,5.56,.04,5.56);
  });
  const roof=section('Ceiling',0,0,0,0,({slab,daylight})=>{
    slab(0xa1a4a3,0,ceiling+.2,1,40,.25,61);
    for(let i=-3;i<=3;i++)for(let j=-5;j<=5;j++){
      const light=Math.abs(i)===1 && j%2===0;
      slab(light?0xfffdf7:snow,i*5.6,ceiling,j*5.6+1,5.53,.18,5.53,light?daylight:painted);
    }
  });
  section('Teaching wall',0,-28,0,4.7,p=>{
    wall(p,39);
    if(options.sign!==false)panel(p,'sign',0,8.21,7.75,1.45);
    if(options.teacherBoard!==false){
      panel(p,'board',0,3.64,15.65,6.2);
      p.slab(chrome,0,.45,.42,15.91,.1,.72,p.metal);
      p.slab(blue,-4,.58,.53,.84,.18,.29);
      panel(p,'light',9.5,4.1,3,4.5);
    }
    if(!options.cabinetX){
      cabinet(p,14.05);
      cabinet(p,-12.85);
    }
  });
  // A close-up of the teaching board can move its flanking cabinets
  // independently when the instrument folds into portrait mode.
  if(options.cabinetX){
    section('Left cabinet',-options.cabinetX,-28,0,4.7,p=>cabinet(p,0,1));
    section('Right cabinet',options.cabinetX,-28,0,4.7,p=>cabinet(p,0,-1));
  }
  section('Window wall',-19.5,1,Math.PI/2,4.5,p=>{
    for(const x of [-27,-13.5,0,13.5,27])windowBay(p,x);
    counter(p,0,56);
    optics(p,15);
    optics(p,-10);
  });
  section('Entry wall',19.5,1,-Math.PI/2,4.5,p=>{
    wall(p,59);
    door(p,-19);
    door(p,20);
    counter(p,0,28);
    for(const x of [-10,0,10])panel(p,x?'motion':'light',x,4.8,4.9,7.35);
    cradle(p,-7,2);
    optics(p,6);
  });
  section('Storage wall',0,30,Math.PI,4.7,p=>{
    wall(p,39);
    for(const x of [-15,-8.8,8.8,15])cabinet(p,x);
    panel(p,'motion',-2.9,4.75,4.1,6.15);
    panel(p,'light',2.9,4.75,4.1,6.15);
    counter(p,0,10.8);
    cradle(p,0,2);
  });
  if(options.frontBench!==false)section('Demonstration table',0,-17,0,4.6,p=>{
    bench(p);
    cradle(p,5.9,-.4);
    carts(p,-.32,.55);
    springStand(p,-6.68,-1.16);
  });
  section('Student table',0,19,Math.PI,4.6,p=>{
    bench(p);
    optics(p,-4,-.18);
    carts(p,4,1);
  });
  // A close-up of the teaching board has no space for a second row of
  // benches. Its display pieces follow the two movable cabinets instead.
  const sideX=options.sideX??10.7;
  const display=options.cabinetX?room:section('Side worktops',0,-10.6,0,2.75,({slab,shade})=>{
    for(const side of [-1,1]){
      const x=side*sideX;
      shade(x,floorY+.02,0,8.8,5.7);
      slab(graphite,x,-4.35,0,5.65,8.51,2.82);
      slab(0xc4c6c6,x,-.095,0,5.95,.19,3.1);
      for(const sign of [-1,1]){
        slab(sign===side?blue:sky,x+sign*1.39,-4.24,1.46,2.73,7.7,.12);
        slab(chrome,x+sign*.38,-2.15,1.56,.1,1.22,.1);
      }
      shade(x-1.3,.012,.07,3.8,2.8);
      shade(x+1.28,.014,.07,3.8,2.8);
    }
  });
  decorateClassroom(T,display,theme,{sideX});
  const offset=new T.Vector3(),eye=new T.Vector3();
  return {
    room,
    beforeRender(camera){
      // OrbitControls allows zooming beyond the room. Cut away only
      // architecture between the viewer and the equipment in that case.
      eye.subVectors(camera.position,room.position).divideScalar(scale);
      for(const {group,normal,clearance} of sections){
        if(!clearance)continue;
        const side=offset.subVectors(eye,group.position).dot(normal);
        group.visible=side>clearance || (eye.y>ceiling+1 && side>0);
      }
      roof.visible=eye.y<ceiling-.1;
    },
    dispose(){scenery.visible=true;}
  };
}

function wall({slab},width){
  slab(plaster,0,3,0,width,23.5,.2);
  slab(0x82817f,0,floorY+.3,.16,width,.6,.15);
}

function panel({slab,shade,print},kind,x,y,w,h){
  shade(x+.16,y-.16,.12,w*1.43,h*1.56,false);
  slab(chrome,x,y,.2,w+.2,h+.2,.18);
  slab(snow,x,y,.28,w+.06,h+.06,.11);
  print(kind,x,y,.34,w,h);
}

function cabinet({slab,rod,ball,ring,shade,surface,metal},x,displaySide=0){
  const top=6.97;
  shade(x+.25,-.8,.13,8.5,21,false);
  shade(x,floorY+.02,2.25,8.2,6.5);
  slab(0x2a425f,x,-.93,1.51,5.32,15.15,2.5);
  slab(graphite,x,-8.26,1.8,5,.69,3.3);
  slab(ash,x,top,1.97,5.8,.24,3.62,metal);
  slab(sky,x,6.7,1.97,5.71,.35,3.48);
  for(const side of [-1,1]){
    const a=x+1.34*side;
    slab(blue,x+side*2.725,-.63,1.97,.19,15.25,3.48);
    slab(blue,a,-5.34,3.56,2.65,5.29,.23);
    for(const offset of [-1.2,1.2])slab(0x608fb9,a+offset,1.92,3.59,.25,9.3,.24);
    for(const y of [-2.6,6.42])slab(sky,a,y,3.59,2.66,.36,.24);
    for(const y of [-4.05,1.39]){
      rod(x+side*.32,y,3.87,.11,1.21);
      for(const k of [-1,1])rod(x+side*.32,y+k*.55,3.77,.1,.23,chrome,0,Math.PI/2);
    }
    surface(a,1.92,3.62,2.2,8.72);
    for(let j=0;j<3;j++){
      const y=j*3-2.36;
      slab(0x8797a2,a,y,3.1,2.42,.13,.85);
      if(j===1&&side===displaySide)continue;
      if(j===(x<0?0:2)){
        for(let i=-2;i<=2;i++)slab([oak,ash,blue,navy,ash][i+2],a+i*.36,y+.84,3.04,.32,1.55,.48);
      }else if(j===1){
        slab(graphite,a,y+.16,3,.98,.2,.48);
        rod(a,y+.57,3,.08,.9);
        ring(a,y+1.53,3,1.22);
        ball(a+.7,y+.39,3,.64);
      }else{
        slab(0xbdb7a9,a,y+.74,3,1.71,1.31,.56);
        slab(navy,a,y+.96,3.29,1.31,.5,.035);
        for(const k of [-1,1])ball(a+k*.43,y+.34,3.29,.22,graphite);
      }
    }
  }
}

function windowBay({slab,daylight},x){
  slab(plaster,x,-4,0,13.5,9.4,.2);
  slab(plaster,x,13.44,0,13.5,2.6,.2);
  slab(plaster,x-6.1,6.35,.18,1.32,12.15,.6);
  for(const y of [.7,9.66,12.03])slab(snow,x, y,.19,13.5,.24,.47);
  slab(0xd0d2d1,x,.68,.3,13.5,.2,1.2);
  for(let i=0;i<3;i++){
    const a=x-5.39+4.01*i;
    slab(0xaeb7be,a,6.39,.18,.19,11.6,.42);
    slab(0xf8fdff,a+2,6.39,-.12,4.01,11.58,.06,daylight);
    slab(0xd4e5ee,a+2,1.93,-.075,4.01,2.35,.02,daylight);
    slab(chrome,a+.22,5.22,.44,.1,1.1,.17);
  }
}

function door({slab,rod,metal},x){
  slab(0x828e96,x,.51,.28,8.1,18.24,.38,metal);
  slab(ash,x,.38,.5,7.4,17.89,.23);
  slab(0x7f9ca8,x,4.48,.64,6.76,8.3,.14,metal);
  slab(0xc3d1db,x,6.9,.72,6.36,2.77,.07);
  rod(x+2.5,-.15,.93,.17,1.3,chrome,Math.PI/2);
}

function counter({slab,rod,shade},x,w){
  shade(x,floorY+.02,2.6,w*1.36,7);
  slab(graphite,x,-4.5,2,w,8.21,3.86);
  slab(graphite,x,-.28,2.07,w+.1,.3,4.16);
  slab(ash,x,-.07,2.09,w+.1,.14,4.2);
  const n=Math.round(w/3.4),d=w/n;
  for(let i=0;i<n;i++){
    const a=x-w*.5+(i+.5)*d;
    slab(i%4<2?blue:0xb9bdc1,a,-4.24,3.97,d-.055,7.56,.16);
    const handle=a+(i%2?-1:1)*(d/2-.36);
    rod(handle,-2.41,4.16,.11,1.25);
    for(const k of [-1,1])rod(handle,-2.41+k*.56,4.11,.1,.15,chrome,0,Math.PI/2);
  }
}

function bench({slab,rod,shade}){
  shade(0,floorY+.015,0,22.5,9.8);
  slab(0xc6c5c2,0,-.09,0,16.7,.18,5.8);
  slab(graphite,0,-.26,0,16.73,.19,5.83);
  slab(ash,0,-2.65,0,15.37,.15,4.97);
  slab(0x8b959c,0,-4.68,0,15.3,4.55,.3);
  for(const s of [-1,1]){
    slab(blue,0,-.71,s*2.58,16.24,.78,.46);
    for(const k of [-1,1])slab(blue,k*7.9,-4.47,s*2.58,.47,8.26,.47);
    const x=s*4.75;
    rod(x,-3.38,3.45,2.65,.29,blue);
    rod(x,-3.58,3.45,2.68,.16);
    for(const u of [-1,1])for(const v of [-1,1])
      rod(x+u*.88,-6.11,3.45+v*.88,.16,5);
    shade(x,floorY+.02,3.45,4,4);
  }
  slab(snow,0,.48,-1.84,2.45,.97,.7);
  for(const x of [-.57,.57]){
    rod(x,.51,-1.45,.72,.1,ash,0,Math.PI/2);
    for(const dx of [-.13,.13])rod(x+dx,.51,-1.37,.08,.06,graphite,0,Math.PI/2);
  }
}

function cradle({slab,shade,rod,ball},x,z){
  shade(x,.017,z,5.32,2.41);
  slab(oak,x,.12,z,3.95,.24,1.77);
  for(const s of [-1,1]){
    const a=z+s*.67;
    for(const end of [-1,1])rod(x+end*1.68,1.62,a,.085,2.8);
    rod(x,3.02,a,.085,3.44,chrome,Math.PI/2);
    for(let i=-2;i<=2;i++)rod(x+i*.49,2.02,z+s*.33,.023,2.09,graphite,0,s*.318);
  }
  for(let i=-2;i<=2;i++)ball(x+i*.49,1.01,z,.49);
}

function springStand({slab,shade,rod,ball},x,z){
  shade(x,.015,z,3,2);
  slab(blue,x,.13,z,2.18,.26,1.34);
  rod(x,.25+2.22,z,.11,4.44);
  rod(x-.36,4.29,z,.1,2.16,chrome,Math.PI/2);
  ball(x,4.29,z,.28,graphite);
  rod(x-1.17,3.13,z,.1,2.35);
  for(let i=0;i<18;i++)rod(x-1.17,4.11-i*.114,z,.22,.063,graphite);
  ball(x-1.17,1.79,z,.47,oak);
}

function carts({slab,rod,shade},x,z){
  shade(x,.011,z,10.4,1.9);
  for(const side of [-1,1]){
    slab(chrome,x,.25,z+.44*side,8.28,.18,.15);
    slab(graphite,x+4.13*side,.62,z,.22,1.24,1.19);
    const a=x+1.12*side;
    slab(side<0?ash:blue,a,.91,z,2,.57,1.12);
    for(const k of [-1,1])rod(a+.66*k,.57,z,.46,1.32,graphite,0,Math.PI/2);
  }
}

function optics({slab,ring,rod,shade},x,z=2.44){
  shade(x,.014,z,9,1.88);
  slab(graphite,x,.13,z,7.4,.26,1.35);
  for(const i of [-1,0,1]){
    const a=x+i*2.67;
    rod(a,.89,z,.14,1.3);
    ring(a,2.02,z,1.37,.94);
  }
}

function worktable(T,room,compact,table){
  const cube=new T.BoxGeometry();
  function box(name,material,x,y,z,w,h,d){
    const part=new T.Mesh(cube,material);
    part.name=name;
    part.scale.set(w,h,d);
    part.position.set(x,y,z);
    room.add(part);
    return part;
  }
  const satin=(color,roughness=.6,metalness=.1)=>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const top=satin(0xb5b6b9,.74,.18), edging=satin(0x303945,.48,.34);
  const blue=satin(0x125e9e,.42,.3), trim=satin(0x8992a1), white=satin(0xdbe0e6);
  const {x=compact?-3.28:0,z=compact?1.95:-.95,
    width:w=compact?15:26.5,depth=compact?14:8.7}=table;
  const surface=box('Worktop',top,x,-.065,z,w,.13,depth);
  surface.receiveShadow=true;
  const cloth=document.createElement('canvas');
  cloth.width=512;cloth.height=128;
  const ctx=cloth.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,512,64);
  for(const [p,c] of [[0,'#fffdf6'],[.19,'#fffef9'],[.49,'#f5f4f2'],[1,'#e3e4e7']])
    wash.addColorStop(p,c);
  ctx.fillStyle=wash;ctx.fillRect(0,0,512,128);
  top.map=new T.CanvasTexture(cloth);
  top.map.colorSpace=T.SRGBColorSpace;

  // Soft contact occlusion remains on the tabletop with shadows disabled.
  // Precision classroom benches use physical feet and light shadows. The
  // broad shader pad is kept in the helper for older scenes but is disabled
  // here to avoid a black plane behind transparent WebGL surfaces.
  box('Worktop edge',edging,x,-.21,z,w+.02,.18,depth+.02);
  for(const side of [-1,1]){
    box('Steel rail',blue,x,-.56,z+side*(depth/2-.52),w-.88,.54,.48);
    box('Steel rail',blue,x+side*(w/2-.71),-.56,z,.5,.54,depth-1);
    for(const end of [-1,1]){
      const px=x+side*(w/2-.71),pz=z+end*(depth/2-.54);
      box('Table leg',blue,px,-4.39,pz,.52,8.2,.52);
      box('Foot',edging,px,-8.48,pz,.54,.25,.54);
    }
  }
  box('Shelf',trim,x,-2.35,z,w-1.5,.18,depth-1.1);
  box('Fascia',white,x,-4.34,z,w-1.65,4.1,.32);
}

function standingPad(T,room,compact){
  const pad=new T.PlaneGeometry(1,1);
  const span=new T.Vector2(compact?7.90:14.95,compact?10.18:5.31);
  const padMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,uniforms:{span:{value:span}},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec2 span;
      varying vec2 v;
      void main(){
        vec2 p=(abs(v-.5)-.5)*span;
        float d=length(max(p+vec2(.47),0.));
        gl_FragColor=vec4(.08,.12,.18,.35*(1.-smoothstep(.04,.47,d)));
      }`
  });
  const occlusion=new T.Mesh(pad,padMat);
  // A large screen-space shader plane can turn opaque on WebGL fallback
  // renderers. Real chassis shadows remain enabled, so omit this helper.
  occlusion.visible=false;
  occlusion.rotation.x=-Math.PI/2;
  occlusion.position.set(compact?-3.28:.022,.008,compact?2.91:.47);
  occlusion.scale.set(span.x,span.y,1);
  room.add(occlusion);
}
