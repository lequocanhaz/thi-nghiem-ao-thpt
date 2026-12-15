import {electricRoom} from './electric-room.js?v=139';
import {connectElectricScreen} from './electric-screen.js?v=139';

// The panel and its pick plane are the same mesh. Tilt it towards the
// initial camera, so centimetres have the same scale in both directions.
const tilt = .064;
const height = 4.4;
const centre = height / 2 + .42;

function makeTelevision(T, group, width) {
  const face = new T.Group();
  face.rotation.x = -tilt;
  face.position.y = centre;
  group.add(face);
  const satin = (color, metalness, roughness) => new T.MeshStandardMaterial({color, metalness, roughness});
  const edge = satin(0xa9b9c8, .87, .24);
  const shell = satin(0x243548, .45, .38);
  const inset = satin(0x0b1624, .16, .52);
  const trim = satin(0x566f87, .74, .33);
  function place(parent, geometry, material, x, y, z, shadow = true) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    parent.add(mesh);
    return mesh;
  }
  function slab(material, w, h, d, y, z) {
    return place(face, new T.BoxGeometry(w,h,d), material, 0, y, z);
  }
  // Brushed rim, recessed inner lip, anodised chin and rear electronics.
  slab(shell, width-.16, height-.12, .135, -.08, -.205);
  slab(edge, width+.128, height+.244, .144, -.058, -.107);
  slab(inset, width+.092, height+.20, .03, -.054, -.02);
  slab(trim, width+.087, .127, .019, -height/2-.095, -.002);
  slab(shell, width*.68, height*.38, .19, -.85, -.327);
  const vents = new T.InstancedMesh(new T.BoxGeometry(.022,.185,.008), inset, 48);
  for (let i=0; i<48; i++) vents.setMatrixAt(i,new T.Matrix4().makeTranslation((i-23.5)*width*.012,-.24,-.425));
  face.add(vents);

  const wordmark = document.createElement('canvas');
  wordmark.width=512;
  wordmark.height=64;
  const pen=wordmark.getContext('2d');
  pen.fillStyle='#f2f8ff';
  pen.font='bold 51px Arial';
  pen.textAlign='center';
  pen.fillText('Q U A N H   L A B',256,51);
  const print=new T.CanvasTexture(wordmark);
  print.colorSpace=T.SRGBColorSpace;
  place(face,new T.PlaneGeometry(.87,.109),
    new T.MeshBasicMaterial({map:print,transparent:true,depthWrite:false,toneMapped:false}),
    0,-height/2-.095,.009,false);
  place(face,new T.CircleGeometry(.023,20),
    new T.MeshBasicMaterial({color:0x62ffd1,toneMapped:false}),width*.474,-height/2-.095,.009,false);

  // Two splayed feet with non-slip pads in actual contact with the worktop.
  const feet=new T.Group();
  group.add(feet);
  const up=new T.Vector3(0,1,0);
  for(const side of [-1,1]){
    const joint=new T.Vector3(side*width*.318,.385,-.058);
    for(const front of [-1,1]){
      const end=new T.Vector3(joint.x+side*.31,.053,front*.39);
      const delta=joint.clone().sub(end);
      const support=place(feet,new T.CylinderGeometry(.084,.046,delta.length(),12),
        front===1?trim:shell,0,0,0);
      support.position.lerpVectors(end,joint,.5);
      support.quaternion.setFromUnitVectors(up,delta.normalize());
      place(feet,new T.CylinderGeometry(.072,.086,.035,24),inset,end.x,.0175,end.z);
    }
  }
  const lcd=place(face,new T.PlaneGeometry(width,height),
    new T.MeshBasicMaterial({toneMapped:false}),0,0,0,false);
  return {lcd, feet};
}

export function mountElectricField3D(ctx) {
  const {THREE:T,group,t,register,stage,requestRender,folded}=ctx;
  const canvas=stage.querySelector('[data-practice-canvas]');
  canvas.setAttribute('aria-label',t([
    'TV điện trường. Kéo điện tích hoặc chạm một điểm để xem số liệu.',
    'Electric field TV. Drag a charge or tap a point to see its values.'
  ]));
  const ratio=canvas.clientWidth/canvas.clientHeight;
  const aspect=Number.isFinite(ratio)&&ratio>0
    ? T.MathUtils.clamp(ratio*(folded?1.17:1.095),1.03,2.1)
    : folded?1.1:1.85;
  const width=height*aspect;
  const {lcd,feet}=makeTelevision(T,group,width);
  let camera, room, texture, textureWidth, textureHeight;
  function update(image) {
    if (!texture || textureWidth!==image.width || textureHeight!==image.height) {
      texture?.dispose();
      textureWidth=image.width;
      textureHeight=image.height;
      texture=new T.CanvasTexture(image);
      texture.colorSpace=T.SRGBColorSpace;
      // The TV updates while the pointer moves. Avoid rebuilding a pyramid
      // of mipmaps for every frame when viewed nearly head-on.
      texture.generateMipmaps=false;
      texture.minFilter=T.LinearFilter;
      lcd.material.map=texture;
      lcd.material.needsUpdate=true;
    }
    texture.image=image;
    texture.needsUpdate=true;
    requestRender();
  }
  const screen=connectElectricScreen(ctx,{aspect,update});
  // Entering fullscreen resizes the drawing buffer. Refresh the source
  // texture too, without waiting for another charge to move.
  let lastWidth=stage.clientWidth;
  const sizeObserver=new ResizeObserver(()=>{
    if(!stage.clientWidth || lastWidth===stage.clientWidth)return;
    lastWidth=stage.clientWidth;
    screen.paint(ctx.getState());
  });
  sizeObserver.observe(stage);
  const events=new AbortController();
  const ray=new T.Raycaster();
  const ndc=new T.Vector2();
  let hoverFrame=0, pointer=null, hovering=false;
  function leave(){
    cancelAnimationFrame(hoverFrame);
    hoverFrame=0;
    if(hovering)screen.hover(null);
    hovering=false;
  }
  function projection(clientX,clientY){
    if(!camera)return null;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return null;
    ndc.set((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2);
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObject(lcd,false)[0];
    return hit?[hit.uv.x,1-hit.uv.y]:null;
  }
  const detachProjection=ctx.apparatus.bindProjection?.(projection);
  function hover(){
    hoverFrame=0;
    if(!camera || transition || canvas.dataset.orbit==='true' || canvas.dataset.inspect==='true' ||
      canvas.hasAttribute('data-dragging'))return leave();
    const at=projection(pointer.clientX,pointer.clientY);
    if(!at)return leave();
    hovering=true;
    screen.hover(...at);
  }
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||event.buttons)return;
    pointer=event;
    if(!hoverFrame)hoverFrame=requestAnimationFrame(hover);
  },{signal:events.signal});
  canvas.addEventListener('pointerleave',leave,{signal:events.signal});
  canvas.addEventListener('pointerdown',leave,{signal:events.signal,capture:true});
  canvas.addEventListener('wheel',leave,{signal:events.signal,passive:true});
  const uv=world=>{
    const p=lcd.worldToLocal(world.clone());
    return [T.MathUtils.clamp(.5+p.x/width,0,1),T.MathUtils.clamp(.5-p.y/height,0,1)];
  };
  register(lcd,{
    id:'field-grid',staticShadow:true,
    plane:point=>new T.Plane().setFromNormalAndCoplanarPoint(lcd.getWorldDirection(new T.Vector3()),point),
    down:point=>screen.down(...uv(point)),
    move:point=>screen.move(...uv(point)),
    up:point=>screen.up(...uv(point)),
    cancel:()=>screen.cancel()
  });
  // Fixed corners give the screen's projected extent even after zooming.
  const marker=new T.MeshBasicMaterial({visible:false});
  for(const [id,x,y] of [['field-top-left',-1,1],['field-bottom-right',1,-1],
    ['field-top-right',1,1],['field-bottom-left',-1,-1]]){
    const corner=new T.Mesh(new T.PlaneGeometry(.001,.001),marker);
    corner.position.set(x*width/2,y*height/2,0);
    corner.raycast=()=>{};
    lcd.add(corner);
    register(corner,{id,preview:true});
  }
  let transition=0;
  const view={target:[0,2.44,0],position:[0,2.44+10*Math.tan(tilt),10],padding:folded ? .968 : 1.085,fov:32,daylight:true};
  const front={...view};
  const wideView={target:[.3,2.28,0],position:[3.85,4.65,10],padding:folded?1.235:1.29};
  const {controls}=ctx;
  function stop(){
    cancelAnimationFrame(transition);
    transition=0;
  }
  function setRoom(wide){
    stop();
    leave();
    const camera=ctx.camera;
    const origin=controls.target.clone();
    const start=new T.Spherical().setFromVector3(camera.position.clone().sub(origin));
    Object.assign(view,wide?wideView:front);
    ctx.apparatus.roomChanged?.(wide);
    // bindRoom can also restore a preferred view before the first fit.
    if(!room)return;
    ctx.fit();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    // Travel along the shortest orbit, including when the user previously
    // spun around the back. A straight chord could cross the screen.
    const target=controls.target.clone();
    const end=new T.Spherical().setFromVector3(camera.position.clone().sub(target));
    const offset=T.MathUtils.euclideanModulo(end.theta-start.theta+Math.PI,2*Math.PI)-Math.PI;
    const begin=performance.now();
    function step(now){
      const t=T.MathUtils.clamp((now-begin)/380,0,1);
      const ease=t*t*(3-2*t);
      controls.target.lerpVectors(origin,target,ease);
      camera.position.setFromSphericalCoords(
        T.MathUtils.lerp(start.radius,end.radius,ease),
        T.MathUtils.lerp(start.phi,end.phi,ease),start.theta+offset*ease
      ).add(controls.target);
      controls.update();
      requestRender();
      transition=t<1?requestAnimationFrame(step):0;
    }
    step(begin);
  }
  const detachRoom=ctx.apparatus.bindRoom?.(setRoom);
  canvas.addEventListener('pointerdown',stop,{signal:events.signal,capture:true});
  canvas.addEventListener('wheel',stop,{signal:events.signal,passive:true});
  return {
    support:feet,staticShadow:true,view,
    mountRoom(scene,scenery){
      room=electricRoom(T,scene,scenery,width,t(['vi','en'])==='en');
    },
    beforeRender(view){camera=view;room.beforeRender(view)},
    paint(state){screen.paint(state)},
    clearSelection(){return screen.clearSelection()},
    destroy(){
      stop();
      detachRoom?.();
      detachProjection?.();
      events.abort();
      sizeObserver.disconnect();
      cancelAnimationFrame(hoverFrame);
      screen.dispose();
      room?.dispose();
    }
  };
}
