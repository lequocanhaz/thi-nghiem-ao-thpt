import * as THREE from '../vendor/three.module.min.js';
import {OrbitControls} from '../vendor/OrbitControls.js';

import {laboratoryStudio, finishInstruments} from './laboratory-studio.js?v=139';
import {makeQuality} from './laboratory-quality.js?v=123';
import {inMotion} from './practice-clock.js?v=123';
import {mountPanel} from './instrument-panel.js?v=122';

export function practiceInstrumentIds(canvas) {
  return toolsByCanvas.get(canvas)?.ids() ?? [];
}

const toolsByCanvas = new WeakMap();

export function projectPracticeInstrument(canvas, id) {
  return toolsByCanvas.get(canvas)?.project(id) ?? null;
}

function fitDistance(bounds, target, direction, verticalFov, aspect, padding = 1.09) {
  const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
  const up = direction.clone().cross(right);
  const vertical = Math.tan(verticalFov / 2);
  const horizontal = vertical * aspect;
  let distance = 0;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const offset = new THREE.Vector3(x, y, z).sub(target);
        distance = Math.max(distance, offset.dot(direction) + padding *
          Math.max(Math.abs(offset.dot(right)) / horizontal, Math.abs(offset.dot(up)) / vertical));
      }
    }
  }
  return Math.max(distance, 1);
}

export function createPracticeThree(host, mountBench, options) {
  const {getState, dispatch, t, apparatus, onUnavailable, cameraState} = options;
  const canvas = document.createElement('canvas');
  canvas.className = 'practice-webgl';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', t(['Mô hình 3D của bàn thực hành', '3D model of the practice bench']));
  canvas.dataset.practiceCanvas = '';
  host.append(canvas);
  // A calibrated paper scale and phase circle share a fixed projection.
  if (options.aligned) {
    try {
      const view = mountBench({...options, canvas, stage:host});
      toolsByCanvas.set(canvas, {project:view.project, ids:view.ids});
      return {...view, destroy() {
        toolsByCanvas.delete(canvas);
        view.destroy();
        canvas.remove();
      }};
    } catch (error) {
      canvas.remove();
      throw error;
    }
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'default'});
  } catch (error) {
    canvas.remove();
    throw error;
  }

  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .94;
  renderer.shadowMap.enabled = true;
  // Orbiting the camera does not move either the light or the experiment.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  const group = new THREE.Group();
  scene.add(group);
  const studio=laboratoryStudio(renderer,scene,matchMedia('(max-width: 620px)').matches);
  const camera = new THREE.PerspectiveCamera(36, 1, .06, 200);
  const controls = new OrbitControls(camera, canvas);
  let orbitOnly = false, lastTap = null, inspecting=false, selectedEntry=null;
  // Keep the orbit camera fluid when students drag or pinch the bench.
  // The render loop below advances the damping only while the camera is still
  // settling, so idle benches keep the same low-cost render behaviour.
  controls.enableDamping = true;
  controls.dampingFactor = .105;
  controls.enablePan = true;
  controls.minPolarAngle = .45;
  controls.maxPolarAngle = Math.PI / 2 - .06;
  controls.rotateSpeed = .58;
  controls.zoomSpeed = .7;
  const registrations = new Map(), byId = new Map();
  const raycaster = new THREE.Raycaster(), normalized = new THREE.Vector2();
  const events = new AbortController();
  const tagEntries = [];
  const smallScreen = matchMedia('(max-width: 620px)');
  let tagLayer;
  let bench, dragging, frameId = 0, disposed = false, lost = false, autoFit = !cameraState;
  const quality=makeQuality(renderer,studio,canvas,options.quality,requestRender,
    {exact4k:options.exact4k});
  const {livePlot,labTime} = options;
  let graph, display, uploaded=-1;
  // Keep the graph out of the pick list, the bench geometry and its shadows.
  function placePlot(bounds) {
    if (!livePlot || bench.ownDisplay) return;
    const map = new THREE.CanvasTexture(livePlot.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
    const size = bounds.getSize(new THREE.Vector3());
    const width = bench.view?.plotWidth ?? Math.max(5, size.x, size.y*1.6);
    graph = new THREE.Mesh(new THREE.PlaneGeometry(width,width/3),
      new THREE.MeshBasicMaterial({map,toneMapped:false}));
    if(bench.placeDisplay){
      display=bench.placeDisplay(THREE,scene,graph,studio.floorY);
    }else{
      graph.rotation.x = -Math.PI/2;
      graph.position.set((bounds.max.x+bounds.min.x)/2,studio.floorY+.012,bounds.max.z+.12+width/6);
      scene.add(graph);
      display=graph;
    }
    display.visible=graph.visible=livePlot.visible && !apparatus?.dockedPlot?.();
    bench.bindPlot?.(graph,livePlot);
  }
  const halo=document.createElement('div');
  halo.className='practice-hover-ring';
  halo.hidden=true;
  halo.setAttribute('aria-hidden','true');
  host.append(halo);
  let hoverFrame=0, pendingMove=null;
  const centers=new Map();
  let previousSize = '';

  function register(object, handler) {
    registrations.set(object, handler);
    byId.set(handler.id, object);
  }
  function tag(object, text, {priority=0}={}) {
    if (!tagLayer) {
      tagLayer = document.createElement('div');
      tagLayer.className = 'practice-screen-labels';
      tagLayer.setAttribute('aria-hidden','true');
      host.append(tagLayer);
    }
    const label = document.createElement('span');
    label.className = 'practice-screen-label';
    label.hidden = true;
    const caption = document.createElement('span');
    caption.className = 'practice-screen-caption';
    const reading = document.createElement('span');
    reading.className = 'practice-screen-value';
    label.append(caption,reading);
    tagLayer.append(label);
    tagEntries.push({object, text, label, caption, reading, priority, lastText:null});
    tagEntries.sort((a,b)=>b.priority-a.priority);
  }
  const splitValues=Boolean(host.closest('[data-experiment="ohm"]'));
  function paintTags() {
    if (!tagLayer || !smallScreen.matches) return;
    let visible=0;
    for (const entry of tagEntries) {
      const {object,label,caption,reading,text}=entry;
      const content=typeof text==='function'?text():text;
      label.hidden=visible>=4 || !visibleInStage(object) || content==null || content==='';
      if(label.hidden) continue;
      visible++;
      const value=String(content);
      if(entry.lastText===value) continue;
      const separator=value.lastIndexOf(' · ');
      caption.textContent=separator<0?value:value.slice(0,separator);
      reading.textContent=separator<0?'':value.slice(separator+(splitValues?3:0));
      entry.lastText=value;
    }
  }
  function syncTheme() {
    const dark = document.documentElement.dataset.appearance === 'dark';
    studio.theme(dark && !bench.view?.daylight);
    requestRender();
  }
  function render() {
    frameId = 0;
    if (disposed || lost || document.hidden) return;
    const cameraSettling = controls.enableDamping && controls.update();
    flushMove();
    const moving = bench?.frame?.() === true && !labTime?.paused;
    livePlot?.update();
    if (graph?.visible && !bench?.bindPlot && uploaded!==livePlot.revision) {
      uploaded=livePlot.revision;
      graph.material.map.needsUpdate=true;
    }
    centers.clear();
    if (moving) quality.moving();
    if((moving&&!bench?.staticShadow)||(dragging&&!dragging.entry.staticShadow))renderer.shadowMap.needsUpdate=true;
    studio.beforeRender(camera);
    bench?.beforeRender?.(camera);
    if(bench?.renderScene)bench.renderScene(renderer,scene,camera,autoFit,dragging?.entry.id);
    else renderer.render(scene, camera);
    paintTags();
    if (cameraSettling || moving || (!labTime?.paused && inMotion(getState()))) requestRender();
  }
  function requestRender() {
    if (!disposed && !lost && !frameId) frameId = requestAnimationFrame(render);
  }
  function fit() {
    bench?.invalidateFrame?.();
    group.updateMatrixWorld(true);
    const bounds = bench?.fitBounds?.clone() ?? new THREE.Box3().setFromObject(group);
    if (bounds.isEmpty()) return;
    const plotBox = graph?.visible && new THREE.Box3().setFromObject(display);
    const toVector = values => new THREE.Vector3().fromArray(values);
    const view = bench.view;
    const target = plotBox && view?.plotTarget ? toVector(view.plotTarget)
      : plotBox ? bounds.clone().union(plotBox).getCenter(new THREE.Vector3())
      : view?.target ? toVector(view.target) : bounds.getCenter(new THREE.Vector3());
    const direction = plotBox && view?.plotDirection ? toVector(view.plotDirection).normalize()
      : plotBox ? new THREE.Vector3(.045,.93,1).normalize()
      : view?.position ? toVector(view.position).sub(target).normalize() : new THREE.Vector3(3, 3.4, 8).normalize();
    const fov=THREE.MathUtils.degToRad(camera.fov);
    const distance = plotBox ? Math.max(...[bounds,plotBox].map(box=>fitDistance(box,target,direction,fov,camera.aspect,1.055)))
      : fitDistance(bounds,target,direction,fov,camera.aspect,view?.padding);
    controls.minDistance = Math.max(.6, distance * (view?.minZoomRatio ?? .43));
    controls.maxDistance = Math.min(100, distance * 2.4);
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction, distance);
    controls.update();
    autoFit = true;
    requestRender();
  }
  function focus(object) {
    if(!object)return;
    group.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(object);
    if(bounds.isEmpty())return;
    const target=bounds.getCenter(new THREE.Vector3());
    const direction = camera.position.clone().sub(controls.target).normalize();
    const closeup=bench.focusDirection?.(object);
    if(closeup)direction.copy(closeup).normalize();
    else if (object===bench.views?.board) direction.set(0,1,.29).normalize();
    if (object===bench.views?.V || object===bench.views?.A) direction.set(0,.53,1).normalize();
    const distance=Math.max(controls.minDistance*.6,
      fitDistance(bounds,target,direction,THREE.MathUtils.degToRad(camera.fov),camera.aspect,1.16));
    controls.minDistance=Math.min(distance*.56,controls.minDistance);
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction,distance);
    autoFit=false;
    controls.update();
    requestRender();
  }
  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (width < 2 || height < 2 || disposed || lost) return;
    const size = Math.round(width) + '/' + Math.round(height);
    if (previousSize === size) return;
    previousSize = size;
    bench?.invalidateFrame?.();
    quality.resize(width,height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (autoFit) fit();
    requestRender();
  }
  function pointerRay(event) {
    const rect = canvas.getBoundingClientRect();
    normalized.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(normalized, camera);
  }
  function visibleInStage(object) {
    for (let node=object; node; node=node.parent) {
      if (!node.visible) return false;
      if (node===group) return true;
    }
    return false;
  }
  function hitAt(event, exclude) {
    pointerRay(event);
    if (Math.abs(normalized.x) > 1 || Math.abs(normalized.y) > 1) return null;
    let previewHit=null;
    for (const hit of raycaster.intersectObjects([...registrations.keys()], true)) {
      let node = hit.object;
      let entry;
      while (node) {
        if (!entry && registrations.has(node)) entry = registrations.get(node);
        if (node === group) break;
        node = node.parent;
      }
      if (entry && entry !== exclude && visibleInStage(hit.object)) {
        if(!entry.preview)return {entry, point: hit.point};
        previewHit??={entry,point:hit.point};
      }
    }
    // Snap within a small screen-space radius when a thin 3D handle is missed.
    let nearest = null, limit = event.pointerType === 'touch' ? 22 : 16;
    for (const [object, entry] of registrations) {
      if (entry.preview || entry === exclude || !visibleInStage(object)) continue;
      const mapped = projection(entry.id);
      const distance = Math.hypot(mapped.x - event.clientX, mapped.y - event.clientY);
      if (distance < limit) { limit = distance; nearest = {entry, point:mapped.world}; }
    }
    return nearest??previewHit;
  }
  function inspectEntry(entry){
    if(!entry)return;
    const object=entry.focusObject || byId.get(entry.id);
    if(!object||!visibleInStage(object))return;
    focus(object);
    options.onInspect?.();
  }
  function selectEntry(step){
    const visible=[...registrations].filter(([object,entry])=>entry.up&&visibleInStage(object));
    if(!visible.length)return;
    const pos=visible.findIndex(([,entry])=>entry===selectedEntry);
    selectedEntry=visible[(pos+step+visible.length)%visible.length][1];
    indicate({entry:selectedEntry});
  }
  function pointerDown(event) {
    halo.hidden=true;
    if (dragging) {
      event.stopImmediatePropagation();
      return;
    }
    if (event.isPrimary === false || event.button !== 0) return;
    if(inspecting) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const hit=hitAt(event);
      if(hit)inspectEntry(hit.entry);
      else {
        // Scales and instrument faces are separate meshes in many labs.
        const face=raycaster.intersectObject(group,true).find(h=>visibleInStage(h.object)&&h.object.isMesh);
        if(face){
          const v=camera.position.clone().sub(controls.target);
          controls.target.copy(face.point);
          camera.position.copy(controls.target).add(v.setLength(controls.minDistance));
          autoFit=false;
          controls.update();
          requestRender();
          options.onInspect?.();
        }
      }
      return;
    }
    if(orbitOnly) {
      const previous=lastTap;
      lastTap={time:event.timeStamp,x:event.clientX,y:event.clientY};
      if(previous && event.timeStamp-previous.time<350 &&
        Math.hypot(previous.x-event.clientX,previous.y-event.clientY)<12) {
        const hit=hitAt(event);
        event.stopImmediatePropagation();
        if(hit)focus(hit.entry.focusObject || byId.get(hit.entry.id));else fit();
        lastTap=null;
      }
      return;
    }
    const hit = hitAt(event);
    if (!hit?.entry.up) return;
    if (hit.entry.down?.(hit.point.clone()) === false) {
      event.stopImmediatePropagation();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    canvas.focus({preventScroll: true});
    const plane = typeof hit.entry.plane === 'function' ? hit.entry.plane(hit.point.clone()) : hit.entry.plane;
    dragging = {
      entry: hit.entry, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, point: hit.point.clone(),
      plane: plane || new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), hit.point)
    };
    try { canvas.setPointerCapture(event.pointerId); }
    catch { cancel(); return; }
    controls.enabled=false;
    canvas.dataset.dragging = '';
  }
  function indicate(hit) {
    const p=hit && projection(hit.entry.id);
    halo.hidden=!p;
    if (!p) return;
    const bounds=host.getBoundingClientRect();
    halo.style.transform='translate('+Math.round(p.x-bounds.left-17)+'px,'+Math.round(p.y-bounds.top-17)+'px)';
  }
  function pointerMove(event) {
    if(lastTap && Math.hypot(event.clientX-lastTap.x,event.clientY-lastTap.y)>8)lastTap=null;
    if (dragging?.id !== event.pointerId) {
      if (!dragging && !orbitOnly && !event.buttons && event.pointerType==='mouse' && !hoverFrame) {
        hoverFrame=requestAnimationFrame(()=>{
          hoverFrame=0;
          if(!dragging && canvas.matches(':hover'))indicate(hitAt(event));
        });
      }
      return;
    }
    event.preventDefault();
    pendingMove=event;
    requestRender();
  }
  function flushMove() {
    const event=pendingMove;
    pendingMove=null;
    if(!event||dragging?.id!==event.pointerId)return;
    quality.moving();
    pointerRay(event);
    const point = raycaster.ray.intersectPlane(dragging.plane, new THREE.Vector3());
    if (!point) return;
    dragging.point.copy(point);
    dragging.moved ||= Math.hypot(event.clientX - dragging.x, event.clientY - dragging.y) > 4;
    if (dragging.moved) {
      dragging.entry.move?.(point,event);
      if(/^(lead|clip|wire)/.test(dragging.entry.id)) {
        const target=hitAt(event,dragging.entry);
        indicate(target && /socket|terminal|jack|post/.test(target.entry.id) ? target : null);
      }
    }
  }
  function releaseCapture() {
    const token = dragging;
    dragging = null;
    pendingMove=null;
    halo.hidden=true;
    controls.enabled=true;
    delete canvas.dataset.dragging;
    if(token)renderer.shadowMap.needsUpdate=true;
    if (token && canvas.hasPointerCapture(token.id)) canvas.releasePointerCapture(token.id);
    return token;
  }
  function pointerUp(event) {
    if (dragging?.id !== event.pointerId) return;
    flushMove();
    const token = releaseCapture();
    token.moved ||= Math.hypot(event.clientX-token.x,event.clientY-token.y)>4;
    const target = hitAt(event, token.moved ? token.entry : undefined);
    const point = raycaster.ray.intersectPlane(token.plane, new THREE.Vector3()) || token.point;
    token.entry.up(point, {targetId:target?.entry.id ?? null, moved: token.moved,
      clientX:event.clientX,clientY:event.clientY,pointerType:event.pointerType});
    requestRender();
  }
  function cancel() {
    const token = releaseCapture();
    token?.entry.cancel?.();
    if (token) requestRender();
  }
  function cancelPointer(event) {
    if (dragging?.id === event.pointerId) cancel();
  }
  function escape(event) {
    if (event.key === 'Escape' && (dragging || event.target===canvas && bench?.clearSelection?.())) {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      requestRender();
    }
  }
  function projection(id) {
    const object = byId.get(id);
    if (!object) return null;
    camera.updateMatrixWorld();
    let world=centers.get(object);
    if (!world) {
      world=new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
      centers.set(object,world);
    }
    const point = world.clone().project(camera);
    const {left, top, width, height} = canvas.getBoundingClientRect();
    return {x: left + width * (point.x + 1) / 2, y: top + height * (1 - point.y) / 2, world};
  }

  const sizeObserver = new ResizeObserver(resize);
  const themeObserver = new MutationObserver(syncTheme);
  function disposeMaterials() {
    const materials = new Set(), geometry = new Set(), textures = new Set();
    scene.traverse(object => {
      if (object.isInstancedMesh) object.dispose();
      if (object.geometry) geometry.add(object.geometry);
      for (const material of [object.material].flat().filter(Boolean)) materials.add(material);
    });
    for (const material of materials) {
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      if (material.uniforms) {
        for (const uniform of Object.values(material.uniforms)) if (uniform.value?.isTexture) textures.add(uniform.value);
      }
      // Some shared scene helpers attach a lightweight material-like marker
      // to a mesh. Dispose only real Three.js materials so switching trials
      // cannot abort the rebuild with `material.dispose is not a function`.
      if (typeof material.dispose === 'function') material.dispose();
    }
    for (const texture of textures) texture.dispose();
    for (const item of geometry) item.dispose();
  }
  function destroy() {
    if (disposed) return;
    cancel();
    disposed = true;
    events.abort();
    bench?.destroy?.();
    sizeObserver.disconnect();
    themeObserver.disconnect();
    controls.dispose();
    cancelAnimationFrame(frameId);
    toolsByCanvas.delete(canvas);
    disposeMaterials();
    studio.dispose();
    quality.dispose();
    halo.remove();
    cancelAnimationFrame(hoverFrame);
    renderer.dispose();
    if (!lost) renderer.forceContextLoss();
    tagLayer?.remove();
    canvas.remove();
  }

  try {
    bench = mountBench({THREE, renderer, group, getState, dispatch, t, apparatus, register, tag, requestRender,
      project:projection,focus,fit,camera,controls,labTime,stage:host,folded:options.folded});
    // Transparent floor-sized helper planes are used by some legacy room
    // decorations for contact occlusion. They can become opaque black on
    // SwiftShader and hide the worktop. Keep the small instrument labels and
    // graph panels, while removing only oversized transparent planes.
    group.traverse(object=>{
      if(!object.isMesh||object.geometry?.type!=='PlaneGeometry'||!object.material?.transparent)return;
      const bounds=new THREE.Box3().setFromObject(object), size=bounds.getSize(new THREE.Vector3());
      if(size.x*size.z>20||size.x*size.y>20||size.y*size.z>20)object.visible=false;
    });
    if(bench.view?.fov)camera.fov=bench.view.fov;
    bench.paint(getState());
    group.userData.syncOptics?.();
  // Precision benches carry their own machined chassis and labels. The old
  // add-on nameplate frame makes the apparatus look like a nested 3D box and
  // steals useful pixels on phone and close-up views.
  const panel=options.skipLegacyFrame ? null : mountPanel(group,options.lessonId,options.lessonTitle);
    if(!splitValues)finishInstruments(group, renderer);
    const bounds = new THREE.Box3().setFromObject(group);
    // Invisible drag targets can extend below the feet of a real apparatus.
    // A bench with an explicit base supplies the actual contact plane.
    const contactY=bench.support && new THREE.Box3().setFromObject(bench.support).min.y;
    // Precision benches can provide a real tabletop footprint even when the
    // legacy nameplate panel is intentionally omitted. Falling back to the
    // full apparatus bounds paints a large black contact rectangle under the
    // room, so prefer the instrument's own contactBounds when available.
    studio.place(bounds,splitValues,panel?.base ?? bench.contactBounds,contactY);
    if(bench.mountRoom)bench.mountRoom(scene,studio.scenery);
    else studio.decorate(options.lessonTopic);
    placePlot(bounds);
    if (cameraState) {
      camera.position.fromArray(cameraState.position);
      controls.target.fromArray(cameraState.target);
      controls.minDistance = cameraState.minDistance;
      controls.maxDistance = cameraState.maxDistance;
      controls.update();
    }
    resize();
    sizeObserver.observe(host);
    themeObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-appearance']});
    syncTheme();
    const on = (node, type, listener, capture = false) => node.addEventListener(type, listener, {signal: events.signal, capture});
    on(canvas, 'pointerdown', pointerDown, true);
    on(canvas,'pointerleave',()=>{if(!dragging)halo.hidden=true;});
    on(canvas,'dblclick',event=>{
      if(orbitOnly)return;
      const hit=hitAt(event);
      if(hit && !hit.entry.up)focus(hit.entry.focusObject||byId.get(hit.entry.id));
      else if(!hit)fit();
    });
    on(canvas,'keydown',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey||dragging)return;
      if(inspecting && ['ArrowLeft','ArrowRight','Enter',' '].includes(event.key)){
        event.preventDefault();
        if(event.key==='Enter'||event.key===' ')inspectEntry(selectedEntry);
        else selectEntry(event.key==='ArrowRight'?1:-1);
        return;
      }
      const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','=','-'];
      if(!keys.includes(event.key))return;
      event.preventDefault();
      if(event.key==='Home')return fit();
      const v=camera.position.clone().sub(controls.target);
      const s=new THREE.Spherical().setFromVector3(v);
      if(event.key==='ArrowLeft')s.theta-=.115;
      if(event.key==='ArrowRight')s.theta+=.115;
      if(event.key==='ArrowUp')s.phi-=.115;
      if(event.key==='ArrowDown')s.phi+=.115;
      if(event.key==='+'||event.key==='=')s.radius*=.82;
      if(event.key==='-')s.radius*=1.22;
      autoFit=false;
      camera.position.setFromSpherical(s).add(controls.target);
      controls.update();
    });
    on(canvas, 'pointermove', pointerMove);
    on(canvas, 'pointerup', pointerUp);
    on(canvas, 'pointercancel', cancelPointer);
    on(canvas, 'lostpointercapture', cancelPointer);
    on(window, 'blur', cancel);
    on(document, 'keydown', escape, true);
    on(document, 'visibilitychange', () => { if (document.hidden) cancel(); else requestRender(); });
    on(canvas, 'webglcontextlost', event => {
      event.preventDefault();
      lost = true;
      onUnavailable();
    });
    controls.addEventListener('change', () => {
      bench?.invalidateFrame?.();
      halo.hidden=true;
      if(!autoFit)quality.moving();
      requestRender();
    });
    controls.addEventListener('start', () => { autoFit = false; });
    toolsByCanvas.set(canvas, {project: projection,
      ids:()=>[...byId].filter(([,obj])=>visibleInStage(obj)).map(([id])=>id)});
  } catch (error) {
    destroy();
    throw error;
  }
  return {
    paint(state) {
      if(disposed || lost)return;
      centers.clear();
      renderer.shadowMap.needsUpdate=true;
      bench.paint(state);
      group.userData.syncOptics?.();
      requestRender();
    },
    setQuality(mode) {renderer.shadowMap.needsUpdate=true;quality.select(mode);},
    redraw:requestRender,
    showPlot() {
      if (disposed) return;
      if (bench.ownDisplay) return requestRender();
      if (!graph) return;
      display.visible=graph.visible=livePlot.visible && !apparatus?.dockedPlot?.();
      renderer.shadowMap.needsUpdate=true;
      fit();
    },
    focus(name) {focus(bench.views?.[name]||byId.get(name));},
    inspect(enabled) {
      cancel();
      inspecting=enabled;
      canvas.dataset.inspect=String(enabled);
      selectedEntry=null;
      halo.hidden=true;
      if(enabled){canvas.focus({preventScroll:true});selectEntry(1);}
    },
    setOrbit(enabled) { cancel(); lastTap=null; orbitOnly = enabled; canvas.dataset.orbit = String(enabled); },
    fit,
    zoom(factor) {
      autoFit = false;
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(offset);
      controls.update();
      requestRender();
    },
    snapshot() {
      return autoFit || lost ? null : {position:camera.position.toArray(),target:controls.target.toArray(),
        minDistance:controls.minDistance,maxDistance:controls.maxDistance};
    },
    destroy
  };
}
