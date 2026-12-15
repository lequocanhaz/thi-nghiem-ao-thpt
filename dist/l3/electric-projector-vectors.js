import {K} from '../physics.js?v=17';
import {sourceKeys, charge} from './electric-map.js?v=139';
import {sample, pairForce3D} from './electric-volume.js?v=140';

// Distances here are in cm. The same right-handed rotation maps every
// measured vector, the probe and the sources from lab z-up to Three y-up.
const net = 0x007867, force = 0xe78800, pos = 0xe63724, neg = 0x1258d8;

function potentialPlane(T, scene, terms) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    uniforms: {sources: {value: terms}, count: {value: 0}},
    vertexShader: `
      varying vec3 where;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        where = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec4 sources[12];
      uniform int count;
      varying vec3 where;
      void main() {
        float potential = 0.;
        for (int i=0; i<12; ++i) {
          if (i>=count) break;
          float r = distance(sources[i].xyz, where);
          potential += sources[i].w / max(r, .001);
        }
        // Symmetric diverging palette with a transparent neutral level.
        // Lines are spaced in volts. Fade out unresolved lines near a pole.
        float amplitude = abs(potential);
        float level = potential / 100.;
        float pixel = max(fwidth(level), .0001);
        float gap = abs(fract(level + .5) - .5);
        float isoline = (1. - smoothstep(.3, 1.3, gap/pixel)) * (1. - smoothstep(.12, .45, pixel));
        float edge = min(36.-abs(where.x), 20.-abs(where.z));
        float strength = amplitude / (amplitude + 105.);
        float alpha = smoothstep(0., 3., edge) * strength * (.36 + .4 * isoline);
        vec3 tint = potential > 0. ? vec3(1.,.24,.10) : vec3(.03,.35,.99);
        gl_FragColor = vec4(tint, alpha);
      }`
  });
  material.forceSinglePass = true;
  const plane = new T.Mesh(new T.PlaneGeometry(72, 40), material);
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = 1;
  scene.add(plane);
  return plane;
}

// Two reusable draws per arrow layer. Only the instance matrices and
// colours change while dragging. No scene rebuild on camera movement.
function arrowLayer(T, scene, capacity, order, opacity) {
  const material = new T.MeshBasicMaterial({transparent:true, opacity, depthWrite:opacity===1, toneMapped:false});
  const shafts = new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10), material, capacity);
  const tips = new T.InstancedMesh(new T.ConeGeometry(1,1,16), material, capacity);
  const up = new T.Vector3(0,1,0), dir = new T.Vector3();
  const part = new T.Object3D(), ink = new T.Color();
  let n = 0;
  for (const batch of [shafts, tips]) {
    batch.count = 0;
    batch.renderOrder = order;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.setColorAt(0,ink);
    scene.add(batch);
  }
  function add(start, v, length, radius, color, edge=0) {
    if (length < .025 || !v.lengthSq() || n >= capacity) return;
    dir.copy(v).normalize();
    const head = Math.min(length*.5, 8*radius);
    const stem = length-head;
    part.quaternion.setFromUnitVectors(up,dir);
    ink.setHex(color);
    part.position.copy(start).addScaledVector(dir,stem*.5);
    part.scale.set(radius+edge,stem,radius+edge);
    part.updateMatrix();
    shafts.setMatrixAt(n,part.matrix);
    shafts.setColorAt(n,ink);
    part.position.copy(start).addScaledVector(dir,length-head*.5);
    const width = Math.min(3.3*radius,head*.61)+edge*1.15;
    part.scale.set(width,head,width);
    part.updateMatrix();
    tips.setMatrixAt(n,part.matrix);
    tips.setColorAt(n,ink);
    n++;
  }
  function flush() {
    for (const batch of [shafts, tips]) {
      batch.count = n;
      batch.visible = n>0;
      if (n) batch.instanceMatrix.needsUpdate = batch.instanceColor.needsUpdate = true;
    }
    n = 0;
  }
  return {add,flush};
}

function badge(T, scene, text, probe = false) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 192;
  const pen = sheet.getContext('2d');
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map:tex, transparent:true, depthWrite:false, depthTest:false, toneMapped:false
  }));
  sprite.renderOrder = probe ? 12 : 11;
  sprite.visible = false;
  scene.add(sprite);
  let ink;
  function paint(color) {
    if (ink === color) return;
    ink = color;
    pen.clearRect(0,0,192,192);
    pen.beginPath();
    pen.arc(96,96,85,0,2*Math.PI);
    pen.fillStyle = ink;
    pen.fill();
    pen.lineWidth = 11;
    pen.strokeStyle = 'white';
    pen.stroke();
    pen.fillStyle = 'white';
    pen.font = 'bold 120px Arial';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text,96,103);
    tex.needsUpdate = true;
  }
  return {sprite,paint};
}

export function makeVectors(T,scene,canvas) {
  const V = T.Vector3;
  const vector = (x,y,z) => new V(x,z,-y);
  const world = p => vector(p.xM,p.yM,p.zM).multiplyScalar(100);
  const terms = Array.from({length:12},()=>new T.Vector4());
  const voltage = potentialPlane(T,scene,terms);
  const directions = arrowLayer(T,scene,55,5,.86);
  const vectors = arrowLayer(T,scene,14,9,1);
  const halo = arrowLayer(T,scene,14,8,.9);
  const addVector = (start,v,length,width,color)=>{
    halo.add(start,v,length,width,0xffffff,.076);
    vectors.add(start,v,length,width,color);
  };
  const badgeP = badge(T,scene,'P',true);
  const labels = Array.from('ABCDEFGHIJKL',letter => ({
    ...badge(T,scene,letter), center:new V()
  }));
  const mark = new T.Group();
  const drop = new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V(0,1,0)]),
    new T.LineDashedMaterial({color:0x005f52,dashSize:.4,gapSize:.26,toneMapped:false}));
  drop.computeLineDistances();
  mark.add(drop);
  for (const [outer,inner,color] of [[1.12,.91,0xffffff],[.91,0,0x008773]]) {
    const ring = new T.Mesh(new T.RingGeometry(inner,outer,48),
      new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));
    ring.rotation.x = -Math.PI/2;
    ring.position.y = .09;
    mark.add(ring);
  }
  scene.add(mark);
  const probe = badgeP.sprite;
  const here = new V(), total = new V(), delta = new V();

  function sampleDirections(count,height) {
    // Normalise only *after* superposing in 3D; a uniform arrow length
    // indicates direction alone. Leave space around charges and the probe.
    for (let x=-30;x<=30;x+=6) for (let z=-16;z<=16;z+=8) {
      here.set(x,height,z);
      if (probe.visible && here.distanceToSquared(probe.position)<12) continue;
      total.setScalar(0);
      let near = false;
      for (let i=0;i<count;i++) {
        const q = terms[i];
        delta.subVectors(here,q);
        const r2 = delta.lengthSq();
        if (r2 < 12) {near = true; break}
        total.addScaledVector(delta,q.w/(r2*Math.sqrt(r2)));
      }
      if (near || total.lengthSq()<1e-16) continue;
      total.normalize();
      here.addScaledVector(total,-1.44);
      if (here.y<.16) here.y = .16;
      if (here.y+2.88*total.y<.16) here.y = .16-2.88*total.y;
      directions.add(here,total,2.88,.105,0x075273);
    }
  }

  function showPair(state) {
    const f = pairForce3D(state);
    if (!f) return;
    const a = world(state.sourceA), b = world(state.sourceB);
    const separation = a.distanceTo(b);
    const dir = vector(f.x,f.y,f.z).normalize();
    const attract = f.nN<0;
    const margin = probe.visible ? 1.55 : .4;
    const length = attract ? Math.min(8,separation*.5-margin) : 8;
    // At close range place the arrowheads just behind the spheres,
    // so opposite forces remain visible even if the markers touch.
    const outside = attract && length < 3.3;
    for (const p of [a,b]) {
      const span = outside ? 5 : length;
      const start = outside ? p.addScaledVector(dir,-span-1.9) : p;
      addVector(start,dir,span,.195,force);
      dir.negate();
    }
  }

  function showAtP(state, options) {
    const f = sample(state);
    if (!f) return;
    const test = options.mode==='negative' || options.mode==='positive';
    const sign = options.mode==='negative' ? -1 : 1;
    const netVector = vector(f.ex,f.ey,f.ez).multiplyScalar(sign);
    const parts = options.components ? f.parts.map(part=>({
      v:vector(part.ex,part.ey,part.ez).multiplyScalar(sign),
      color:charge(state,part.piece)>0 ? pos : neg
    })) : [];
    // All arrows share one linear scale, including for a cancelling sum.
    const peak = Math.max(f.E,...parts.map(p=>p.v.length()));
    if (peak<1e-8) return;
    const origin = probe.position;
    // A clear vector can use the full length even when P lies behind a
    // nearby source. Shorten only rays that actually enter a marker.
    let scale = 10/peak;
    for (const v of [netVector,...parts.map(p=>p.v)]) {
      const magnitude = v.length();
      if (magnitude < 1e-8) continue;
      for (let i=0; i<f.parts.length; i++) {
        delta.subVectors(terms[i],origin);
        const d = v.dot(delta)/magnitude;
        if (d>0 && delta.lengthSq()-d*d<5) scale = Math.min(scale,Math.max(3.15,d-1.92)/magnitude);
      }
    }
    function arrow(v,width,color,offset=0) {
      const length = v.length()*scale;
      if (length<.025) return;
      const start = origin.clone();
      if (offset) {
        // Parallel contributions would otherwise lie under the resultant.
        const perpendicular = new V().crossVectors(netVector,new V(0,0,1));
        if (perpendicular.lengthSq()<1e-12) perpendicular.set(1,0,0);
        start.addScaledVector(perpendicular.normalize(),offset);
      }
      if (start.y+v.y*scale<.15) start.addScaledVector(v,-scale);
      addVector(start,v,length,width,color);
    }
    let parallel = 0;
    for (const {v,color} of parts) {
      const aligned = f.E>1e-8 && v.dot(netVector)>.993*v.length()*f.E;
      arrow(v,.115,color,aligned ? (++parallel%2 ? -1.43 : 1.43) : 0);
    }
    arrow(netVector,.195,test ? force : net);
  }

  function update(state,options,selected) {
    const keys = sourceKeys(state);
    const height = state.probe ? state.probe.zM*100 : 15;
    labels.forEach(({sprite})=>{sprite.visible=false});
    keys.forEach((piece,i)=>{
      const center = world(state[piece]);
      const q = charge(state,piece);
      terms[i].set(center.x,center.y,center.z,K*1e-7*q);
      const tag = labels[piece.slice(-1).charCodeAt(0)-65];
      tag.center.copy(center);
      tag.side = center.x<0 ? -1 : 1;
      tag.paint(q>0 ? '#bf361c' : '#0753b9');
      tag.sprite.visible = true;
    });
    mark.visible = probe.visible = Boolean(options.point && state.probe);
    if (probe.visible) {
      probe.position.copy(world(state.probe));
      mark.position.set(probe.position.x,0,probe.position.z);
      drop.scale.y = drop.material.scale = height;
      badgeP.paint(selected==='probe' ? '#005343' : '#007867');
    }
    voltage.visible = !!options.voltage && keys.length>0;
    voltage.position.y = height;
    voltage.material.uniforms.count.value = keys.length;
    if (options.arrows && keys.length) sampleDirections(keys.length,height);
    if (options.mode==='pair') showPair(state);
    else if (probe.visible) showAtP(state,options);
    directions.flush();
    halo.flush();
    vectors.flush();
  }

  // Try positions around the projected sphere. Avoid putting an opaque
  // letter over a nearby sign, over P, or beyond the edge of the canvas.
  const up = new V(), right = new V();
  const positions = [[.6,.8],[0,1],[.96,.28],[-.6,.8],[-.96,.28],[.6,-.8],[0,-1],[-.6,-.8]];
  const dots = Array.from({length:25},()=>new V());
  const cameraPoint = new V();
  function orient(camera) {
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld,0);
    up.setFromMatrixColumn(camera.matrixWorld,1);
    const height = canvas?.clientHeight || 640;
    const width = canvas?.clientWidth || height*camera.aspect;
    const ratio = 2*Math.tan(camera.fov*Math.PI/360)/height;
    let count=0;
    function project(center,radius,minPx) {
      cameraPoint.copy(center).applyMatrix4(camera.matrixWorldInverse);
      const scale = Math.max(.001,-cameraPoint.z*ratio);
      cameraPoint.applyMatrix4(camera.projectionMatrix);
      dots[count++].set((cameraPoint.x+1)*width*.5,(cameraPoint.y+1)*height*.5,Math.max(minPx,radius/scale));
      return scale;
    }
    if (probe.visible) probe.scale.setScalar(Math.max(2.75,18*project(probe.position,1.38,9)));
    for (const label of labels) if (label.sprite.visible) {
      label.dot = dots[count];
      label.scale = project(label.center,Math.min(1.88,label.center.y),0);
    }
    for (const {sprite,center,side,dot,scale} of labels) {
      if (!sprite.visible) continue;
      const size = Math.max(2,17*scale);
      const r = size/(2*scale);
      const offset = dot.z+r+1.5;
      let best=Infinity, dx=0, dy=0;
      for (const [u,v] of positions) {
        const x=dot.x+u*side*offset, y=dot.y+v*offset;
        let penalty=Math.max(0,r-x,x+r-width,r-y,y+r-height);
        for (let i=0;i<count;i++) {
          const q=dots[i];
          if (q!==dot) penalty+=Math.max(0,r+q.z-Math.hypot(q.x-x,q.y-y));
        }
        if (penalty<best) {
          best=penalty;dx=x-dot.x;dy=y-dot.y;
          if (!penalty) break;
        }
      }
      dots[count++].set(dot.x+dx,dot.y+dy,r);
      sprite.scale.setScalar(size);
      sprite.position.copy(center).addScaledVector(up,dy*scale).addScaledVector(right,dx*scale);
    }
  }
  return {update,orient};
}
