import {practice} from './gas-practice.js?v=94';
import {evaluateIdealGasPractice} from './ideal-gas-practice.js?v=123';

const minVolumeM3 = .002;
const maxVolumeM3 = .010;
const depthScale = 480;
const chamberStart = -3.15;
const chamberEnd = chamberStart + maxVolumeM3 * depthScale;
const axisY = 1.23;
const boreRadius = .61;

export function mountBench3D(api) {
  return mountCylinder(api, false);
}

export function mountIdealGas3D(api) {
  return mountCylinder(api, true);
}

function mountCylinder({THREE, group, getState, dispatch, t, register, tag, requestRender}, ideal) {
  const locale = t(['vi-VN', 'en-US']);
  const volumeFormat = new Intl.NumberFormat(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const pressureFormat = new Intl.NumberFormat(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const materials = {
    paint: new THREE.MeshStandardMaterial({color: 0x1d3c97, roughness: .4}),
    rubber: new THREE.MeshStandardMaterial({color: 0x101e28, roughness: .86}),
    steel: new THREE.MeshStandardMaterial({color: 0x93b2c1, metalness: .53, roughness: .34}),
    bronze: new THREE.MeshStandardMaterial({color: 0xffb75c, metalness: .36, roughness: .35, emissive: 0xff9b31, emissiveIntensity: .08}),
    shell: new THREE.MeshStandardMaterial({color: 0x8cc6d8, emissive: 0x164250, emissiveIntensity: .12, transparent: true, opacity: .40, side: THREE.DoubleSide, depthWrite: false, roughness: .23}),
    gas: new THREE.MeshStandardMaterial({color: 0x2eabc4, transparent: true, opacity: .20, depthWrite: false, side: THREE.FrontSide, roughness: .36}),
    tracer: new THREE.MeshStandardMaterial({color: 0x78ebed, emissive: 0x2d9da6, emissiveIntensity: .22, roughness: .42})
  };
  const mesh = (geometry, material, x, y, z, parent = group) => {
    const result = new THREE.Mesh(geometry, material);
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  };
  const box = (w, h, d, material, x, y, z, parent) =>
    mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const cylinder = (radius, length, arc = Math.PI * 2, start = 0, open = false) =>
    new THREE.CylinderGeometry(radius, radius, length, 72, 1, open, start, arc).rotateZ(-Math.PI / 2);
  function ring(radius, thickness, x, material) {
    const geometry = new THREE.TorusGeometry(radius, thickness, 12, 72).rotateY(Math.PI / 2);
    return mesh(geometry, material, x, axisY, 0);
  }
  function face(width, height, pixelsWide, pixelsHigh, x, y, z, parent) {
    const canvas = document.createElement('canvas');
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({map: texture, toneMapped: false});
    const plate = mesh(new THREE.PlaneGeometry(width, height), material, x, y, z, parent);
    return {context: canvas.getContext('2d'), texture, plate};
  }

  const baseZ = ideal ? .50 : -.03;
  box(7.05, .18, ideal ? 4 : 2.05, materials.paint, -.06, .14, baseZ).receiveShadow = true;
  box(6.65, .04, ideal ? 3.80 : 1.92, materials.steel, -.06, .25, baseZ);
  for (const x of [-2.9, 2.9]) for (const z of [-.72, .68]) {
    box(.44, .10, .34, materials.rubber, x, .04, z);
  }
  box(.35, .37, .87, materials.paint, chamberStart - .10, .43, 0);
  const tubeLength = chamberEnd - chamberStart + .23;
  const mid = chamberStart + tubeLength / 2;
  // The open arc represents a section through the vessel. The inner gas stays sealed by the piston.
  const shell = mesh(cylinder(boreRadius + .09, tubeLength, Math.PI * 1.12, Math.PI * .44, true), materials.shell, mid, axisY, 0);
  shell.renderOrder = 3;
  mesh(cylinder(boreRadius + .13, .19), materials.paint, chamberStart - .11, axisY, 0);
  mesh(cylinder(boreRadius + .06, .06), materials.steel, chamberStart - .22, axisY, 0);
  ring(boreRadius + .074, .044, chamberStart - .012, materials.steel);
  ring(boreRadius + .075, .034, chamberEnd + .19, materials.steel);
  for (const y of [axisY - .69, axisY + .69]) {
    box(tubeLength, .037, .06, materials.steel, mid, y, -.1);
  }
  box(.29, .35, 1.17, materials.paint, chamberEnd + .25, .43, 0);
  box(.24, .90, .44, materials.paint, 2.38, .69, 0);
  box(.33, .24, .34, materials.paint, 2.38, axisY, 0);
  const actuator = mesh(cylinder(.098, 1), materials.steel, 0, axisY, 0);
  const gas = mesh(cylinder(boreRadius - .02, 1), materials.gas, 0, axisY, 0);
  gas.renderOrder = 2;

  const piston = new THREE.Group();
  piston.position.y = axisY;
  group.add(piston);
  mesh(cylinder(boreRadius -.032, .16), materials.bronze, .083, 0, 0, piston);
  mesh(cylinder(boreRadius -.01, .038), materials.rubber, .03, 0, 0, piston);
  mesh(cylinder(boreRadius -.014, .046), materials.rubber, .15, 0, 0, piston);
  mesh(cylinder(.19, .16), materials.bronze, .23, 0, 0, piston);
  // Enlarge the hit area around the visible rim without changing the gas or piston geometry.
  const hitMaterial = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  box(.47, 1.20, .72, hitMaterial, .08, 0, .38, piston);

  const tracerCapacity = ideal ? 84 : 36;
  const tracers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.033, 1), materials.tracer, tracerCapacity);
  group.add(tracers);
  const dotCoordinates = Array.from({length: tracerCapacity}, (_, i) => {
    const angle = i * 2.3999632297;
    const radius = (boreRadius - .11) * Math.sqrt(((i * 17 + 3) % tracerCapacity + .5) / tracerCapacity);
    return {along: ((i * 19 + 7) % tracerCapacity + .5) / tracerCapacity, y: Math.sin(angle) * radius,
      z: Math.cos(angle) * radius, speed: (i % 2 ? -1 : 1) * (.28 + (i * 7) % 13 / 45)};
  });
  const dotPose = new THREE.Matrix4();

  const gaugeX = -.74;
  box(.18, 1.83, .17, materials.steel, gaugeX + .94, 1.16, -.83);
  box(.18, .12, .70, materials.steel, gaugeX + .94, 2.075, -.48);
  box(3.07, .85, .26, materials.paint, gaugeX, 2.31, -.08);
  box(2.92, .73, .08, materials.rubber, gaugeX, 2.31, .071);
  const meter = face(2.86, .677, 900, 216, gaugeX, 2.31, .114);
  let gaugeReading;
  tag?.(meter.plate,()=>gaugeReading,{priority:3});
  const scale = face(5.10, .264, 1100, 58, -.75, .47, .887);
  scale.context.fillStyle = '#192d3b';
  scale.context.fillRect(0, 0, 1100, 58);
  scale.context.textAlign = 'center';
  scale.context.font = '600 23px "Be Vietnam Pro",system-ui,sans-serif';
  for (let halfLitre = 4; halfLitre <= 20; halfLitre++) {
    const x = (chamberStart + halfLitre * .0005 * depthScale + .75) / 5.10 * 1100 + 550;
    const major = halfLitre % 4 === 0;
    scale.context.fillStyle = major ? '#c4e3eb' : '#6c969f';
    scale.context.fillRect(x - 1, 0, major ? 3 : 2, major ? 19 : 10);
    if (major) scale.context.fillText(halfLitre === 20 ? '10 L' : (halfLitre / 2).toString(), x, 46);
  }
  scale.texture.needsUpdate = true;

  function benchTools() {
    const blue = new THREE.MeshStandardMaterial({color: 0x17699b, roughness: .42});
    const red = new THREE.MeshStandardMaterial({color: 0xcb5b34, roughness: .52});
    const teal = new THREE.MeshStandardMaterial({color: 0x258678, roughness: .47});
    const liquid = new THREE.MeshStandardMaterial({color: 0x66b6bc, roughness: .36,
      transparent: true, opacity: .62, depthWrite: false});
    box(4.38, .20, 1.50, materials.paint, -1.00, .36, 0);
    box(4.24, .08, 1.40, liquid, -1.00, .47, 0);
    const bath = face(1.50, .215, 330, 49, -2.26, .65, .91);
    const bathColors = {250: 0x67addc, 300: 0x66b6bc, 350: 0xb3bf73, 400: 0xe1a064, 450: 0xde8569};

    const pipeAt = (x1, x2, z) => mesh(cylinder(.046, x2 - x1), materials.bronze, (x1 + x2) / 2, .40, z);
    pipeAt(-2.64, 1.35, 1.25);
    mesh(new THREE.CylinderGeometry(.046, .046, .91, 20).rotateX(Math.PI / 2), materials.bronze, -2.65, .40, .81);

    function tool(id, action, caption, x, make) {
      const holder = new THREE.Group();
      holder.position.set(x, 0, 1.66);
      group.add(holder);
      box(1.21, .095, .78, materials.paint, 0, .31, .04, holder);
      const plate = face(1.15, .24, 320, 68, 0, .364, .31, holder);
      plate.plate.rotation.x = -Math.PI / 2;
      plate.context.fillStyle = '#173446';
      plate.context.fillRect(0, 0, 320, 68);
      plate.context.fillStyle = '#e9fff6';
      plate.context.font = 'bold 49px "Be Vietnam Pro",system-ui,sans-serif';
      plate.context.textAlign = 'center';
      plate.context.fillText(t(caption), 160, 51, 300);
      plate.texture.needsUpdate = true;
      register(holder, {id, up: (_, {moved}) => { if (!moved) dispatch({type: action}); }});
      return make(holder);
    }
    const valve = tool('gas-valve', 'toggle-valve', ['Van nạp', 'Valve'], -2.54, holder => {
      box(.53, .22, .46, materials.bronze, 0, .47, -.10, holder);
      const wheel = new THREE.Group();
      wheel.position.set(0, .67, -.11);
      holder.add(wheel);
      mesh(new THREE.TorusGeometry(.23, .046, 10, 32).rotateX(Math.PI / 2), red, 0, 0, 0, wheel);
      box(.44, .058, .083, red, 0, 0, 0, wheel);
      return wheel;
    });
    const pump = tool('gas-pump', 'pump-dose', ['Bơm khí', 'Pump'], -.90, holder => {
      mesh(new THREE.CylinderGeometry(.18, .21, .26, 24), blue, 0, .48, -.10, holder);
      mesh(new THREE.CylinderGeometry(.054, .20, .20, 20), materials.steel, 0, .65, -.10, holder);
      return box(.43, .097, .21, blue, 0, .76, -.10, holder);
    });
    const vent = tool('gas-vent', 'vent-dose', ['Xả khí', 'Vent'], .74, holder => {
      mesh(cylinder(.142, .53), materials.steel, 0, .54, -.10, holder);
      return box(.34, .094, .27, red, 0, .70, -.10, holder);
    });
    const sample = tool('gas-sample', 'sample', ['Lấy số đo', 'Sample'], 2.38, holder => {
      box(.59, .19, .44, materials.rubber, 0, .44, -.10, holder);
      return box(.43, .10, .30, teal, 0, .57, -.10, holder);
    });
    let shownBath;
    return (state, reading) => {
      const target = state.bathK ?? 300;
      if (target !== shownBath) {
        shownBath = target;
        liquid.color.setHex(bathColors[target]);
        const ctx = bath.context;
        ctx.fillStyle = '#173446';
        ctx.fillRect(0, 0, 330, 49);
        ctx.fillStyle = '#e6fff9';
        ctx.font = 'bold 32px "Be Vietnam Pro",system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t(['Bể nhiệt', 'Bath']) + ' · ' + target + ' K', 165, 36, 318);
        bath.texture.needsUpdate = true;
      }
      valve.rotation.y = state.valveOpen ? Math.PI / 2 : 0;
      pump.position.y = state.valveOpen ? .70 : .76;
      vent.material.emissive.setHex(state.valveOpen ? 0x6b3413 : 0x000000);
      sample.material.emissive.setHex(state.sampled || state.bathK === undefined ? 0x116c50 : 0x000000);
      materials.gas.color.setHex(bathColors[Math.round(reading.temperatureK / 50) * 50] ?? bathColors[300]);
    };
  }
  const paintTools = ideal ? benchTools() : null;

  let drag = null;
  let displayed = '';
  let particleLength = 0;
  let particleSpeed = 0;
  let particlePhase = 0;
  function paintDots() {
    for (let i = 0; i < tracers.count; i++) {
      const dot = dotCoordinates[i];
      const travel = dot.along + particlePhase * dot.speed;
      const excursion = travel - 2 * Math.floor(travel / 2);
      const along = 1 - Math.abs(1 - excursion);
      const angle = particlePhase * (1 + 3 * dot.speed);
      const y = Math.cos(angle) * dot.y - Math.sin(angle) * dot.z;
      const z = Math.cos(angle) * dot.z + Math.sin(angle) * dot.y;
      dotPose.makeTranslation(chamberStart + .044 + (particleLength - .088) * along, axisY + y, z);
      tracers.setMatrixAt(i, dotPose);
    }
    tracers.instanceMatrix.needsUpdate = true;
    tracers.computeBoundingSphere();
  }
  const window = document.defaultView;
  const reducedMotion = ideal && window.matchMedia('(prefers-reduced-motion: reduce)');
  const animation = ideal && window.setInterval(() => {
    if (document.hidden || reducedMotion.matches) return;
    particlePhase += particleSpeed / 14000;
    paintDots();
    requestRender();
  }, 110);

  function paintMeter(reading, preview) {
    const pressure = pressureFormat.format(reading.pressureKPa);
    const volume = volumeFormat.format(reading.volumeL);
    gaugeReading=pressure+' kPa · '+volume+' L';
    const temperature = ideal ? pressureFormat.format(reading.temperatureK) : reading.temperatureK;
    const speed = ideal ? '    ·    ' + Math.round(reading.rmsMps) + ' m/s' : '';
    const footer = preview
      ? t(['Xem trước · Thả tay để đo', 'Preview · Release to measure'])
      : temperature + ' K    ·    ' + volumeFormat.format(reading.amountMol) + ' mol' + speed;
    const signature = [pressure, volume, footer].join('|');
    if (signature === displayed) return;
    displayed = signature;
    const ctx = meter.context;
    ctx.fillStyle = '#0e212b';
    ctx.fillRect(0, 0, 900, 216);
    ctx.fillStyle = '#284755';
    ctx.fillRect(449, 17, 2, 134);
    ctx.fillRect(19, 165, 859, 2);
    ctx.fillStyle = '#a7c9d4';
    ctx.font = '600 29px "Be Vietnam Pro",system-ui,sans-serif';
    ctx.fillText(t(['ÁP SUẤT · kPa', 'PRESSURE · kPa']), 29, 46);
    ctx.fillText(t(['THỂ TÍCH · L', 'VOLUME · L']), 480, 46);
    ctx.fillStyle = preview ? '#ffd49a' : '#92ebe6';
    ctx.font = '650 73px monospace';
    ctx.fillText(pressure, 26, 132);
    ctx.fillText(volume, 477, 132);
    ctx.fillStyle = '#a7c9d4';
    ctx.font = '500 25px "Be Vietnam Pro",system-ui,sans-serif';
    ctx.fillText(footer, 30, 201);
    meter.texture.needsUpdate = true;
  }
  function paint(state) {
    const volumeM3 = drag?.volumeM3 ?? state.volumeM3;
    const length = volumeM3 * depthScale;
    const x = chamberStart + length;
    piston.position.x = x;
    actuator.position.x = (x + .29 + 2.38) / 2;
    actuator.scale.x = 2.38 - (x + .29);
    gas.position.x = chamberStart + length / 2;
    gas.scale.x = length;
    particleLength = length;
    materials.bronze.emissiveIntensity = drag ? .24 : .08;
    const observation = ideal ? evaluateIdealGasPractice({ ...state, volumeM3 }) : null;
    const readings = observation ? { ...observation, pressureKPa: observation.pressurePa / 1000,
      volumeL: volumeM3 * 1000 } : practice.measure({volumeM3});
    if (observation) {
      tracers.count = Math.round(observation.amountMol * 25) * 7;
      particleSpeed = observation.rmsMps;
      paintTools(state, observation);
    }
    paintDots();
    if (readings) paintMeter(readings, Boolean(drag));
  }
  function planVolume(point) {
    const x = group.worldToLocal(point.clone()).x;
    const volume = drag.original + (x - drag.startX) / depthScale;
    return Math.min(maxVolumeM3, Math.max(minVolumeM3, Math.round(volume * 1e5) / 1e5));
  }
  register(piston, {
    id: 'piston',
    plane(point) {
      return new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), point);
    },
    down(point) {
      const volumeM3 = getState().volumeM3;
      drag = {startX: group.worldToLocal(point.clone()).x, original: volumeM3, volumeM3};
      paint(getState());
      requestRender();
    },
    move(point) {
      if (!drag) return;
      drag.volumeM3 = planVolume(point);
      paint(getState());
      requestRender();
    },
    up(point, {moved}) {
      if (!drag) return;
      const volumeM3 = point ? planVolume(point) : drag.volumeM3;
      drag = null;
      if (moved && volumeM3 !== getState().volumeM3) dispatch({type: 'move-piston', volumeM3});
      paint(getState());
      requestRender();
    },
    cancel() {
      drag = null;
      paint(getState());
      requestRender();
    }
  });
  return {paint, stageSelector: ideal ? '.ideal-cylinder-tube' : '.gas-mechanism',
    destroy() { if (animation) window.clearInterval(animation); },
    view: ideal ? {position: [2.1, 5.0, 8.1], target: [0, 1.1, .50]} : null};
}
