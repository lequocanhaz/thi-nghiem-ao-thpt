import {drawGraph, graphScale} from './standing-draw.js?v=129';

// The chart and its hit target are the same surface. In screen-local coordinates
// the chart's top left is (-270, 117), with +Y pointing up the tilted display.
export function makeStandingPlot(T, parent, canvas, en) {
  const width = 540, height = width * 208 / 480;
  const tilt = 0.77;
  const group = new T.Group(), frame = new T.Group();
  group.name = 'Standing wave display';
  group.position.set(825, 52, 10);
  frame.position.y = 28 + height / 2 * Math.cos(tilt);
  frame.rotation.x = -tilt;
  group.add(frame);
  parent.add(group);

  const finish = (color, roughness, metalness) =>
    new T.MeshStandardMaterial({color, roughness, metalness});
  const ivory = finish(0xfaf9f0, .33, .09);
  const aluminium = finish(0xc5d3df, .32, .69);
  const cobalt = finish(0x1559ce, .28, .28);
  const steel = finish(0x68798d, .26, .72);
  const rubber = finish(0x1a293b, .58, .05);
  const paper = new T.MeshBasicMaterial({color:0xffffff, toneMapped:false});
  const led = new T.MeshBasicMaterial({color:0x13dcb6, toneMapped:false});

  function part(target, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
    target.add(mesh);
    return mesh;
  }

  // The front lip is rounded in both its outline and its depth profile.
  function plate(material, w, h, r, front, depth, bevel) {
    const x = w / 2 - r, y = h / 2 - r, radius = r - bevel;
    const path = new T.Shape();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      path.absarc(i === 1 || i === 2 ? -x : x, i < 2 ? y : -y, radius, a, a + Math.PI / 2);
    }
    path.closePath();
    const geometry = new T.ExtrudeGeometry(path, {
      depth:depth - 2 * bevel, curveSegments:6, bevelSegments:3,
      bevelThickness:bevel, bevelSize:bevel
    });
    part(frame, geometry, material, 0, 0, front - depth + bevel);
  }

  // Two matching aluminium rails rest on non-slip pads. The rear stays meet
  // the actual back plane of the case, independent of the selected tilt.
  const pad = new T.CylinderGeometry(11, 12, 6, 24);
  const rail = new T.BoxGeometry(24, 7, 165);
  const screw = new T.CylinderGeometry(3.35, 3.75, 1.7, 24);
  const socket = new T.CylinderGeometry(1.7, 1.7, .5, 6);
  const anchor = new T.Vector3(0, 61, -20).applyEuler(frame.rotation).add(frame.position);
  const start = new T.Vector3(0, 11, -75);
  const rise = anchor.clone().sub(start);
  const stay = new T.BoxGeometry(18, rise.length(), 12);
  const centre = start.clone().lerp(anchor, .5);
  for (const side of [-1, 1]) {
    const x = 232 * side;
    for (const z of [-74, 71]) part(group, pad, rubber, x, 3, z);
    part(group, rail, aluminium, x, 9.5, -2);
    part(group, stay, cobalt, x, centre.y, centre.z).rotation.x = Math.atan2(rise.z, rise.y);
    for (const y of [-119, 119]) {
      part(frame, screw, steel, 278 * side, y, -2).rotation.x = Math.PI / 2;
      part(frame, socket, rubber, 278 * side, y, -1).rotation.x = Math.PI / 2;
    }
  }
  plate(ivory, 575, 260, 13, -8, 14, 4);
  plate(cobalt, 576, 261, 13, -5, 6, 1.6);
  plate(aluminium, 573, 258, 12, -2.4, 4.6, 1.6);
  plate(rubber, 547, 241, 5, -1, 2.8, .8);
  // The 2D plot may clear to transparent between frames.
  part(frame, new T.PlaneGeometry(width + 1, height + 1), paper, 0, 0, -.5);
  part(frame, new T.BoxGeometry(24, 4.5, 1.5), steel, 246, -124.5, -2);
  part(frame, new T.BoxGeometry(19, 2.5, 1), led, 246, -124.5, -1.1);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  // The grid is a static texture. Animate only the phase coefficients on the
  // GPU, using the same basis as standingFrame and the two travelling waves.
  const signal = new T.Vector4(), probe = new T.Vector3();
  const colour = new T.Color(), layers = {value:false};
  const pixels = new T.MeshBasicMaterial({map, toneMapped:false});
  pixels.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      signal:{value:signal}, probe:{value:probe}, ink:{value:colour}, layers
    });
    shader.fragmentShader = `
      uniform vec4 signal;
      uniform vec3 probe, ink;
      uniform bool layers;
      float stroke(float delta, float radius) {
        float aa = max(0.3, 0.5*fwidth(delta));
        return 1.0-smoothstep(radius-aa,radius+aa,abs(delta));
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      // Undo the title strip and the margins of drawGraph.
      vec2 xy=vec2(vMapUv.x*480.-56., vMapUv.y*208.*208./184.-113.);
      float x=xy.x/396.;
      float halfWave=signal.x+x*signal.w;
      float a=3.14159265*halfWave;
      float y=signal.y*sin(a);
      float z=signal.z*cos(a);
      vec3 c=diffuseColor.rgb;
      if (signal.w>0. && x>=0. && x<=1.) {
        // Measure distance normal to the trace for legible steep slopes.
        float k=3.14159265*signal.w/396.;
        float dy=k*signal.y*cos(a);
        if(layers){
          float dz=-k*signal.z*sin(a);
          c=mix(c, vec3(.18,.07,.76), stroke((xy.y-.5*(y+z))/length(vec2(1.,.5*(dy+dz))),1.25));
          c=mix(c, vec3(.70,.03,.10), stroke((xy.y-.5*(y-z))/length(vec2(1.,.5*(dy-dz))),1.25));
        }
        c=mix(c,ink,stroke((xy.y-y)/length(vec2(1.,dy)),2.0));
      }
      float node=round(halfWave)-signal.x;
      if(signal.w>0. && node>=-0.000001 && node<=signal.w+0.000001){
        float dx=xy.x-node*396./signal.w;
        c=mix(c,ink,stroke(length(vec2(dx,xy.y)),4.0));
      }
      if(probe.z>0.) {
        vec2 d=xy-probe.xy;
        if(abs(xy.y)<81. && mod(xy.y,10.)<6.)
          c=mix(c,vec3(.88,.24,.003),stroke(d.x,1.0));
        c=mix(c,vec3(1.),stroke(length(d),8.6));
        c=mix(c,vec3(1.,.23,.006),stroke(length(d),6.6));
      }
      diffuseColor.rgb=c;
    `);
  };
  const screen = part(frame, new T.PlaneGeometry(width, height), pixels, 0, 0, 0);
  screen.name = 'Standing wave plot';
  let previous;
  return {group, screen, refresh(s,a,wide,components) {
    const layout = [s.running,s.part,s.length,s.medium,a.halfWaves,a.plotStart,a.plotSpan,a.peak,wide].join('/');
    if(layout!==previous){
      drawGraph(canvas,s,a,en,wide,true);
      previous=layout;
      map.needsUpdate=true;
      colour.setHex(s.medium==='spring'?0x007b76:0x0a51d0);
    }
    const scale=graphScale(a.peak,wide), active=s.running&&s.part;
    // Reduce the starting phase modulo a full wavelength before floating
    // point conversion. The probe and grid retain their absolute coordinates.
    signal.set((a.halfWaves*a.plotStart)%2,a.peak*a.cos*scale,2*a.incident(0)*scale,
      active?a.halfWaves*a.plotSpan:0);
    probe.set((a.fraction-a.plotStart)/a.plotSpan*396,scale*a.u(a.fraction),s.probe&&s.part?1:0);
    layers.value=active&&components;
  }};

}
