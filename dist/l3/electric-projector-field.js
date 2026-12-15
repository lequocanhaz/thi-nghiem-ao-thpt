// Positions in cm, charges in nC. The drawing radius is not a softening
// length: the point-charge field is unchanged outside the visible markers.
const K = 8.9875517923e9 * 1e-9 / (1e-2 * 1e-2);
const R = 0.94, R2 = R * R, TAU = Math.PI * 2;

function sum(charges, x, y, z, out, normalize) {
  let ex = 0, ey = 0, ez = 0, scale = 0;
  for (let i = 0; i < charges.length; i++) {
    const c = charges[i];
    if (!c.q) continue;
    const dx = x - c.x, dy = y - c.y, dz = z - c.z;
    const rr = dx * dx + dy * dy + dz * dz;
    if (!rr) {
      out[0] = out[1] = out[2] = NaN;
      return false;
    }
    const w = c.q / rr;
    const f = w / Math.sqrt(rr);
    ex += f * dx;
    ey += f * dy;
    ez += f * dz;
    scale += Math.abs(w);
  }
  const mag = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (normalize && mag <= 1e-12 * scale) return false; // field null
  const factor = normalize ? 1 / mag : K;
  out[0] = ex * factor;
  out[1] = ey * factor;
  out[2] = ez * factor;
  return true;
}

export function fieldAt(charges, x, y, z) {
  const out = [0, 0, 0];
  sum(charges, x, y, z, out, false);
  return out;
}

// Symmetric cones around the dipole. The reflected seeds on the sink
// reproduce the incoming pieces of lines that leave the projected volume.
function pairSeeds(c, other, density, emit) {
  let ax = other.x - c.x, ay = other.y - c.y, az = other.z - c.z;
  const d = Math.hypot(ax, ay, az);
  if (d < 1e-8) return;
  ax /= d; ay /= d; az /= d;
  const side = c.q > 0 ? 1 : -1;
  const span = Math.hypot(ax, az);
  const ux = span > 1e-8 ? -az * side / span : 1;
  const uz = span > 1e-8 ? ax * side / span : 0;
  const vx = -uz * ay, vy = uz * ax - ux * az, vz = ux * ay;
  emit(ax, ay, az);
  for (const [angle, count, offset] of [[39,5,.26], [71,7,.50], [114,6,.48]]) {
    const n = Math.max(3, Math.round(count * density));
    const along = Math.cos(angle * Math.PI / 180);
    const radial = Math.sin(angle * Math.PI / 180);
    for (let k = 0; k < n; k++) {
      const phi = TAU * (k + offset) / n;
      const a = radial * Math.cos(phi), b = radial * Math.sin(phi) * side;
      emit(ax * along + ux * a + vx * b, ay * along + vy * b, az * along + uz * a + vz * b);
    }
  }
  emit(-ax, -ay, -az);
}

export function trace(charges, bounds, density = 1) {
  const sources = charges.filter(c => c.q && Number.isFinite(c.q));
  const lines = [];
  if (!sources.length || !(density > 0)) return lines;
  const {xmin, xmax, ymin, ymax, zmin, zmax} = bounds;
  const isPair = sources.length === 2 && sources[0].q === -sources[1].q;
  const weight = sources.reduce((s, c) => s + Math.abs(c.q), 0);
  const count = Math.min(94, 17 * sources.length + 4) * density;
  const a = [0,0,0], b = [0,0,0], c = [0,0,0], d = [0,0,0];

  for (const source of sources) {
    const sign = Math.sign(source.q);
    function emit(sx, sy, sz) {
      let x = source.x + sx * R, y = source.y + sy * R, z = source.z + sz * R;
      if (x < xmin || x > xmax || y < ymin || y > ymax || z < zmin || z > zmax) return;
      const path = [[x, y, z]];
      const h = sign * .245;
      // RK4 along the unit field. Stop at nulls, surfaces, or the volume
      // boundary. No line is allowed to turn back across a field null.
      for (let i = 0; i < 600; i++) {
        if (!sum(sources, x, y, z, a, true)) break;
        if (!sum(sources, x+h*a[0]/2, y+h*a[1]/2, z+h*a[2]/2, b, true)) break;
        if (!sum(sources, x+h*b[0]/2, y+h*b[1]/2, z+h*b[2]/2, c, true)) break;
        if (!sum(sources, x+h*c[0], y+h*c[1], z+h*c[2], d, true)) break;
        if (a[0]*d[0]+a[1]*d[1]+a[2]*d[2] < .7) break;
        const dx = h*(a[0]+2*b[0]+2*c[0]+d[0])/6;
        const dy = h*(a[1]+2*b[1]+2*c[1]+d[1])/6;
        const dz = h*(a[2]+2*b[2]+2*c[2]+d[2])/6;
        let t = 1;
        if (x+dx < xmin || x+dx > xmax) t = ((dx > 0 ? xmax : xmin) - x) / dx;
        if (y+dy < ymin || y+dy > ymax) t = Math.min(t, ((dy > 0 ? ymax : ymin) - y) / dy);
        if (z+dz < zmin || z+dz > zmax) t = Math.min(t, ((dz > 0 ? zmax : zmin) - z) / dz);
        let hit;
        for (let j = 0; j < sources.length; j++) {
          const target = sources[j];
          const rx = x-target.x, ry = y-target.y, rz = z-target.z;
          const approach = -(rx*dx + ry*dy + rz*dz);
          if (approach <= 0) continue;
          const excess = rx*rx+ry*ry+rz*rz-R2;
          if (excess > .55) continue;
          const disc = approach*approach - excess*(dx*dx+dy*dy+dz*dz);
          if (disc < 0) continue;
          const near = excess / (approach + Math.sqrt(disc));
          if (near <= t) { t = near; hit = target; }
        }
        // Paths joining charges were already seeded at the positive end.
        if (hit && sign < 0 && hit.q > 0) return;
        if (t < 1e-5) break;
        x += dx*t; y += dy*t; z += dz*t;
        path.push([x, y, z]);
        if (hit || t < 1) break;
      }
      if (path.length >= 3) lines.push(sign > 0 ? path : path.reverse());
    }
    if (isPair) {
      pairSeeds(source, sources[0] === source ? sources[1] : sources[0], density, emit);
    } else {
      // Equal solid angles, distributed in proportion to charge magnitude.
      const n = Math.max(3, Math.round(count * Math.abs(source.q) / weight));
      for (let k = 0; k < n; k++) {
        const v = 1 - 2 * (k + .5) / n;
        const r = Math.sqrt(1 - v*v), phi = k * 2.399963229728653;
        emit(r * Math.cos(phi), v, r * Math.sin(phi));
      }
    }
  }
  return lines;
}


// A charge centre can reach 30 cm. Field lines continue above it, and
// past the sides when a source is placed on the outermost tick.
export function projectionBounds(sources) {
  let x=36,z=20,top=32.6;
  for(const p of sources){
    x=Math.max(x, Math.abs(p.x)+7);
    z=Math.max(z, Math.abs(p.z)+7);
    top=Math.max(top,p.y+14);
  }
  return {xmin:-x,xmax:x,ymin:.08,ymax:top,zmin:-z,zmax:z};
}
