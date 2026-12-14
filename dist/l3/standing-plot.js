// The chart and its hit target are the same surface. In screen-local coordinates
// the chart's top left is (-270, 117), with +Y pointing up the tilted display.
export function makeStandingPlot(T, parent, canvas) {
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
  const pixels = new T.MeshBasicMaterial({map, toneMapped:false, transparent:true, depthWrite:false});
  const screen = part(frame, new T.PlaneGeometry(width, height), pixels, 0, 0, 0);
  screen.name = 'Standing wave plot';
  return {group, screen, refresh() { map.needsUpdate = true; }};
}
