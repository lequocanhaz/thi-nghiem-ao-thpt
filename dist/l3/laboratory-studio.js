import {decorateClassroom} from './lab-decor.js?v=136';
import * as T from '../vendor/three.module.min.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';

// All measurements and picking stay in the apparatus group. Only the studio
// follows the bench footprint, never the other way around.
export function laboratoryStudio(renderer, scene, compact) {
  const root = new T.Group();
  scene.add(root);
  const env = new RoomEnvironment(), baker = new T.PMREMGenerator(renderer);
  let lighting;
  try {
    lighting = baker.fromScene(env, .04, .1, 100, {size: compact ? 64 : 128});
    scene.environment = lighting.texture;
    scene.environmentIntensity = .63;
  } catch {
    // The basic lights also work on devices without half-float render targets.
  } finally {
    env.dispose();
    baker.dispose();
  }
  const key = new T.DirectionalLight(0xfff3de, 2.40);
  key.position.set(-5, 8, -3);
  key.castShadow = true;
  key.shadow.bias = -.00016;
  key.shadow.normalBias = .008;
  key.shadow.radius = 3.5;
  const sky = new T.HemisphereLight(0xf1f6ff, 0xf9e8d5, lighting ? .66 : 1.49);
  const fill = new T.DirectionalLight(0xecf3ff, 1.01);
  fill.position.set(4, 5, 5);
  scene.add(key, key.target, sky, fill);
  const paint = (color,roughness,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const enamel = paint(0x4365ba,.39), steel = paint(0xc1ccd5,.3,.87);
  // Powder-coated steel under diffuse ceiling strips. Keep the contrast of
  // the backsplash lower than the controls in front of it.
  const reflection=document.createElement('canvas');
  reflection.width=64;reflection.height=256;
  const surface=reflection.getContext('2d');
  const sheen=surface.createLinearGradient(0,0,0,256);
  for(const [at,color] of [[0,'#a4abd2'],[.05,'#e4e8ff'],[.46,'#bdc5de'],[1,'#8794bd']])sheen.addColorStop(at,color);
  surface.fillStyle=sheen;
  surface.fillRect(0,0,64,256);
  enamel.map=new T.CanvasTexture(reflection);
  const desk = paint(0xd8dad9,.77), trim = paint(0x11215b,.46), wall = paint(0xf1eff0,.84);
  // A fine, deterministic satin grain. It never affects mathematical plots.
  const pixels = new Uint8Array(128*128*4);
  let seed = 32;
  for (let i=0; i<pixels.length; i+=4) {
    seed = (1664525*seed+1013904223)>>>0;
    pixels.fill(238+(seed>>>28),i,i+3);
    pixels[i+3]=255;
  }
  const grain = new T.DataTexture(pixels,128,128);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(80,80);
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.needsUpdate = true;
  desk.roughnessMap=grain;
  // A satin worktop lit from the left. The far edge and narrow gaps
  // between the window panes are cooler than the patches of sunlight.
  const light=document.createElement('canvas');
  light.width=light.height=1024;
  const pool=light.getContext('2d');
  const falloff=pool.createRadialGradient(372,476,40,480,512,565);
  falloff.addColorStop(0,'#fffaf3');
  falloff.addColorStop(.5,'#dadde2');
  falloff.addColorStop(1,'#a1a9b5');
  pool.fillStyle=falloff;
  pool.fillRect(0,0,1024,1024);
  pool.save();
  pool.transform(1,-.34,.47,1,-250,220);
  pool.filter='blur(13px)';
  pool.fillStyle='rgba(255,250,232,.72)';
  for(let i=0;i<4;i++)pool.fillRect(i*136,148,115,470);
  pool.restore();
  const poolMap=new T.CanvasTexture(light);
  poolMap.colorSpace=T.SRGBColorSpace;
  poolMap.repeat.setScalar(200/25);
  poolMap.offset.setScalar((1-poolMap.repeat.x)/2);
  desk.map=poolMap;
  const floor = new T.Mesh(new T.PlaneGeometry(200,200),desk);
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  root.add(floor);
  const cabinet = new T.Group();
  root.add(cabinet);
  const cube = new T.BoxGeometry();
  function panel(material,w,h,d,y,z) {
    const m=new T.Mesh(cube,material);
    m.scale.set(w,h,d);
    m.position.set(0,y,z);
    cabinet.add(m);
  }
  panel(wall,100,32,.25,16,-.73);
  panel(trim,60,2.47,.52,1.24,-.38);
  panel(steel,60,.05,.6,.025,-.29);
  panel(steel,60,.10,.77,2.48,-.29);
  const oak=paint(0xb4885e,.58);
  const timber=document.createElement('canvas');
  timber.width=1024;timber.height=128;
  const wood=timber.getContext('2d');
  wood.fillStyle='#f3ede8';wood.fillRect(0,0,1024,128);
  for(let y=0;y<128;y++){
    seed=(1664525*seed+1013904223)>>>0;
    wood.strokeStyle='rgba(122,75,42,'+((seed>>>24)/860)+')';
    wood.beginPath();
    for(let x=0;x<=1024;x+=16)wood.lineTo(x,y+Math.sin(x*.02+y*.13)*1.6);
    wood.stroke();
  }
  oak.map=new T.CanvasTexture(timber);
  oak.map.wrapS=T.RepeatWrapping;
  oak.map.repeat.x=6;
  panel(oak,60,.132,1.34,2.58,-.04);
  panel(trim,60,.04,.15,2.37,-.04);
  // Recessed glazing, sill and mullions behind the instrument bank.
  const frosted=new T.MeshBasicMaterial({color:0xfffcf5,toneMapped:false});
  const frame=paint(0xcad0d3,.48,.32);
  panel(frosted,17,6.6,.055,6.03,-.56);
  panel(frame,17.3,.13,.50,2.72,-.39);
  panel(frame,17.3,.11,.19,7.12,-.43);
  const bars = new T.InstancedMesh(cube,frame,7);
  for(let i=0;i<7;i++)bars.setMatrixAt(i,new T.Matrix4().makeScale(.12,6.69,.18).setPosition((i-3)*2.83,6.04,-.45));
  cabinet.add(bars);
  const kick=new T.Mesh(new T.PlaneGeometry(60,.56),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,toneMapped:false
  }));
  const shadowStrip=document.createElement('canvas');
  shadowStrip.width=4;shadowStrip.height=128;
  const shade=shadowStrip.getContext('2d'), fade=shade.createLinearGradient(0,0,0,128);
  fade.addColorStop(0,'rgba(16,24,47,.50)');fade.addColorStop(.36,'rgba(16,24,47,.10)');
  fade.addColorStop(1,'rgba(16,24,47,0)');
  shade.fillStyle=fade;shade.fillRect(0,0,4,128);
  kick.material.map=new T.CanvasTexture(shadowStrip);
  kick.rotation.x=-Math.PI/2;
  kick.position.set(0,.004,.24);
  // The legacy kick shadow is a flat transparent quad. On high-resolution
  // SwiftShader it can composite as an opaque black plane in front of a
  // precision bench, so let the real lights and chassis shadows define the
  // worktop instead.
  kick.visible=false;
  cabinet.add(kick);
  const matrix=new T.Matrix4();
  for (const [material,w,h,d,y,z] of [[enamel,2.072,2.39,.08,1.245,-.08],
    [steel,.062,.625,.059,1.30,.059],[steel,.052,.04,.11,1.57,.01],[steel,.052,.04,.11,1.03,.01]]) {
    const row=new T.InstancedMesh(cube,material,28);
    for (let i=0;i<28;i++) {
      const x=(Math.floor(i/2)-6.5)*4.2+(i%2?1:-1)*(material===steel?.185:1.05);
      row.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    }
    cabinet.add(row);
  }
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d');
  ctx.filter='blur(5px)';
  ctx.fillStyle='rgba(15,25,53,.48)';
  ctx.fillRect(10,10,108,108);
  const contact=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shadowCanvas),transparent:true,opacity:.24,depthWrite:false,toneMapped:false
  }));
  contact.rotation.x=-Math.PI/2;
  // Contact shadows are already supplied by the machined precision chassis.
  // The broad studio overlay becomes a dark quadrilateral on transparent
  // SwiftShader canvases, especially for the Venturi bench, so keep it off.
  contact.visible=false;
  root.add(contact);
  return {
    decorate(topic){
      const theme={
        'Cơ học':'mechanics','Dao động':'mechanics','Sóng':'mechanics','Chất lưu':'mechanics',
        'Quang học':'optics','Vật lí nhiệt':'thermal','Khí lí tưởng':'thermal',
        'Dòng điện':'electric','Điện từ':'electric','Điện trường':'electric'
      }[topic];
      if(theme)decorateClassroom(T,cabinet,theme,{sill:true});
    },
    get floorY(){return root.position.y;},
    get scenery(){return root;},
    place(bounds,ohm,mount,contactY) {
      const c=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
      const radius=Math.max(3,size.length()*.53);
      const scale=Math.max(.75,Math.min(1.7,size.x/10));
      const base=ohm?-.16:mount?Math.max(mount.min.y-.09,Math.min(mount.min.y,bounds.min.y))-.006:Math.min(bounds.min.y,-.01)-.006;
      root.position.set(c.x,contactY??base,c.z);
      cabinet.scale.setScalar(scale);
      cabinet.position.z=-size.z*.5-1.75*scale;
      // Local contact shadows only under solid, broad mounting plates.
      const plate=mount??bounds;
      const footprint=plate.getSize(new T.Vector3());
      const center=plate.getCenter(new T.Vector3());
      contact.visible=false;
      contact.position.set(center.x-c.x,.002,center.z-c.z);
      contact.scale.set(footprint.x*1.29,footprint.z*1.33,1);
      key.target.position.copy(c);
      key.position.set(-5,8,-3).normalize().multiplyScalar(2*radius).add(c);
      const camera=key.shadow.camera;
      Object.assign(camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:radius*4});
      camera.updateProjectionMatrix();
    },
    beforeRender(camera) {
      // The back wall must never sit between the camera and the apparatus.
      cabinet.visible=camera.position.z>root.position.z+cabinet.position.z+.15;
    },
    theme(dark) {
      scene.background.setHex(dark?0x273450:0xf1eff0);
      desk.color.setHex(dark?0x9caebf:0xd1d0cd);
      frosted.color.setHex(dark?0x94aac5:0xfffcf5);
      wall.color.setHex(dark?0x34425d:0xf1eff0);
    },
    quality(mode) {
      const side=mode==='eco'?0:mode==='4k'||mode==='qhd'?2048:compact?768:1024;
      renderer.shadowMap.enabled=side!==0;
      if (side && key.shadow.mapSize.width!==side) {
        key.shadow.mapSize.set(side,side);
        key.shadow.map?.dispose();
        key.shadow.map=null;
        key.shadow.needsUpdate=true;
      }
    },
    dispose() {key.shadow.dispose(); lighting?.dispose(); scene.environment=null;}
  };
}

// Round only rigid, opaque rectangular housings. Keep machined scales, lenses,
// optical paths, moving graph meshes and interactive bounds unchanged.
function bevelGeometry(g,scale) {
  const {width,height,depth}=g.parameters;
  const extent=new T.Vector3(width,height,depth).multiply(scale).multiplyScalar(.5);
  const radius=Math.min(.055,extent.x*.43,extent.y*.43,extent.z*.43);
  const inner=extent.clone().addScalar(-radius), min=inner.clone().negate();
  const result=new T.BoxGeometry(2,2,2,5,5,5);
  const v=new T.Vector3(), closest=new T.Vector3();
  const {position,normal}=result.attributes;
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    for(const k of ['x','y','z']){
      v[k]=Math.sign(v[k])*(Math.abs(v[k])>.9?extent[k]:inner[k]+(Math.abs(v[k])>.4?radius*.5:0));
    }
    closest.copy(v).clamp(min,inner);
    v.sub(closest).normalize();
    closest.addScaledVector(v,radius).divide(scale);
    v.multiply(scale).normalize();
    position.setXYZ(i,closest.x,closest.y,closest.z);
    normal.setXYZ(i,v.x,v.y,v.z);
  }
  return result;
}

export function finishInstruments(group, renderer) {
  const cache=new Map(), materials=new Set(), old=new Set(), retained=new Set();
  group.traverse(part=>{
    const m=part.material, g=part.geometry;
    if(!part.isMesh||!m||!g) return;
    if(m.map?.isCanvasTexture){
      m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    }
    if(!m.isMeshStandardMaterial||m.map||m.transparent||m.wireframe||g.type!=='BoxGeometry'){
      retained.add(g);return;
    }
    const p=g.parameters, s=part.scale;
    const w=p.width*s.x,h=p.height*s.y,d=p.depth*s.z;
    if(Math.min(w,h,d)<.067 || Math.max(w,h,d)<.32 || p.widthSegments!==1 ||
       p.heightSegments!==1||p.depthSegments!==1||part.isInstancedMesh) {
      retained.add(g);return;
    }
    // A few stands are built by translating the *geometry* so their pivot
    // is at an end. Preserve those meshes and their interaction bounds.
    if(!g.boundingBox)g.computeBoundingBox();
    const bounds=g.boundingBox;
    if(bounds.getCenter(new T.Vector3()).lengthSq()>1e-10 ||
       bounds.getSize(new T.Vector3()).distanceToSquared(new T.Vector3(p.width,p.height,p.depth))>1e-9){
      retained.add(g);return;
    }
    const id=[p.width,p.height,p.depth,s.x,s.y,s.z].join('/');
    if(!cache.has(id))cache.set(id,bevelGeometry(g,s));
    part.geometry=cache.get(id);
    old.add(g);
    if(materials.has(m)) return;
    materials.add(m);
    if(m.metalness>.6){m.metalness=.82;m.roughness=.32;}
    // Match known enclosure paints only. Never re-colour a spectrum or a sensor.
    const enamel=new Map([[0x203d4d,0x183788],[0xdae8e9,0xedece4],[0x4a6679,0x2042b4],
      [0x253f54,0x183888],[0x304c60,0x233963],[0xdce9ee,0xedece4]]);
    const next=enamel.get(m.color.getHex());
    if(next) {m.color.setHex(next);m.roughness=.44;}
  });
  for(const geometry of old) if(!retained.has(geometry))geometry.dispose();
}
