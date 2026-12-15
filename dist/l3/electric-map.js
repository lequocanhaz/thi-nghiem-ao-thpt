import {K} from '../physics.js?v=17';

// The display uses centimetres, the saved state metres and charges signed nC.
export const SOURCE_KEYS = Object.freeze(Array.from('ABCDEFGHIJKL', key => 'source' + key));
export const sourceKeys = state => SOURCE_KEYS.filter(piece => state[piece]);
export function charge(state, piece) {
  if (!state[piece]) return 0;
  if (piece === 'sourceA') return state.aSign * (state.aNC ?? 2);
  if (piece === 'sourceB') return state.bSign * (state.bNC ?? 2);
  return state[piece].q;
}

// Unlike a recorded sample (minimum distance 1.2 cm), the map is defined
// everywhere except exactly at a charge. V is relative to infinity.
export function fieldAt(state, xCM, yCM) {
  let ex = 0, ey = 0, V = 0;
  const parts = [];
  for (const piece of SOURCE_KEYS) {
    const source = state[piece];
    if (!source) continue;
    const dx = xCM / 100 - source.xM, dy = yCM / 100 - source.yM;
    const r2 = dx * dx + dy * dy;
    if (r2 < 1e-24) return null;
    const potential = K * 1e-9 * charge(state, piece) / Math.sqrt(r2);
    const x = dx * potential / r2, y = dy * potential / r2;
    ex += x;
    ey += y;
    V += potential;
    parts.push({ex: x, ey: y, piece});
  }
  return {ex, ey, E: Math.hypot(ex, ey), V, parts};
}

// Trace unit E with midpoint integration. Smaller steps near either charge
// resolve the tightest turns; no per-step field objects are needed.
function trace(lines, start, other, angle, {xmin, xmax, ymin, ymax}) {
  const sign = Math.sign(start.q);
  const points = [[start.x, start.y]];
  let x = start.x, y = start.y, ux = Math.cos(angle), uy = Math.sin(angle);
  let h = .04, reached = false;
  // E also turns rapidly near the axial cancellation point, where the two
  // individual source fields can both still be large.
  const ratio = other ? other.q / start.q : -1;
  const offset = 1 + Math.sign(ratio) * Math.sqrt(Math.abs(ratio));
  const nullX = offset ? start.x + (other.x - start.x) / offset : Infinity;
  const nullY = offset ? start.y + (other.y - start.y) / offset : Infinity;
  function direction(px, py) {
    const ax = px - start.x, ay = py - start.y;
    const ar2 = ax * ax + ay * ay;
    const a = start.q / (ar2 * Math.sqrt(ar2));
    let ex = ax * a, ey = ay * a, nearest2 = ar2;
    if (other) {
      const bx = px - other.x, by = py - other.y;
      const br2 = bx * bx + by * by;
      const b = other.q / (br2 * Math.sqrt(br2));
      ex += bx * b;
      ey += by * b;
      nearest2 = Math.min(ar2, br2, (px - nullX) ** 2 + (py - nullY) ** 2);
    }
    const length = Math.sqrt(ex * ex + ey * ey);
    if (!(length > 1e-12)) return 0;
    ux = sign * ex / length;
    uy = sign * ey / length;
    return Math.min(.2, .25 * Math.sqrt(nearest2));
  }
  for (let i = 0; i < 1024; i++) {
    const dx = h * ux, dy = h * uy;
    let fraction = 1;
    if (x + dx < xmin) fraction = (xmin - x) / dx;
    if (x + dx > xmax) fraction = (xmax - x) / dx;
    if (y + dy < ymin) fraction = Math.min(fraction, (ymin - y) / dy);
    if (y + dy > ymax) fraction = Math.min(fraction, (ymax - y) / dy);
    if (fraction <= 0) break;
    x += dx * fraction;
    y += dy * fraction;
    points.push([x, y]);
    if (fraction < 1) break;
    if (other && (x - other.x) ** 2 + (y - other.y) ** 2 < .04 ** 2) {
      // Returning to the opposite charge. End at its centre, under its badge.
      points.push([other.x, other.y]);
      reached = true;
      break;
    }
    h = direction(x, y);
    if (!h) break;
    if (!direction(x + .5 * h * ux, y + .5 * h * uy)) break;
  }
  if (points.length > 1) lines.push(sign > 0 ? points : points.reverse());
  return reached;
}

// For three or more charges there is no single dipole axis. Seed a fixed
// angular fan per charge. A branch already arriving within a fraction of a
// sector reserves that direction at its other end, so a reverse integration
// does not draw a second line on top of the first. The seed angles depend
// only on the charges and density, and stay still during a drag.
function traceMany(sources, {xmin, xmax, ymin, ymax}, density) {
  const total = sources.reduce((sum, s) => sum + Math.abs(s.q), 0);
  const factor = Math.min(5, 72 / total) * density;
  for (const s of sources) {
    s.count = Math.max(4, 2 * Math.round(.5 * Math.abs(s.q) * factor));
    s.cosGap = Math.cos(2 * Math.PI * .58 / s.count);
    s.used = [];
  }
  function occupied(s, dx, dy) {
    for (let i = 0; i < s.used.length; i += 2) {
      if (s.used[i] * dx + s.used[i + 1] * dy > s.cosGap) return true;
    }
    return false;
  }

  // Integrate dR/ds = ±E/|E| with the explicit midpoint method. The local
  // sum of |q|/r³ bounds changes of E, so the step shrinks even near a field
  // null far from all charges. k and the units cancel on normalisation.
  const lines = [];
  let ux, uy, terminal;
  function direction(x, y, sign) {
    let ex = 0, ey = 0, gradient = 0;
    for (let j = 0; j < sources.length; j++) {
      const s = sources[j], dx = x - s.x, dy = y - s.y;
      const r2 = dx * dx + dy * dy;
      if (r2 < .05 ** 2 && sign * s.q < 0) {
        terminal = s;
        return 0;
      }
      if (r2 < 1e-20) return 0;
      const a = s.q / (r2 * Math.sqrt(r2));
      ex += a * dx;
      ey += a * dy;
      gradient += Math.abs(a);
    }
    const norm = Math.sqrt(ex * ex + ey * ey);
    if (norm < .0005 * gradient) return 0;
    ux = sign * ex / norm;
    uy = sign * ey / norm;
    return Math.min(.30, .28 * norm / gradient);
  }
  function branch(start, dx0, dy0) {
    if (occupied(start, dx0, dy0)) return;
    const sign = Math.sign(start.q);
    const path = [[start.x, start.y]];
    let x = start.x, y = start.y;
    let dx = dx0 * .05, dy = dy0 * .05;
    terminal = null;
    for (let i = 0; i < 512; i++) {
      let fraction = 1;
      if (x + dx < xmin) fraction = (xmin - x) / dx;
      if (x + dx > xmax) fraction = (xmax - x) / dx;
      if (y + dy < ymin) fraction = Math.min(fraction, (ymin - y) / dy);
      if (y + dy > ymax) fraction = Math.min(fraction, (ymax - y) / dy);
      if (fraction <= 0) break;
      x += dx * fraction;
      y += dy * fraction;
      path.push([x, y]);
      if (fraction < 1) break;
      const h = direction(x, y, sign);
      if (!h || !direction(x + .5 * h * ux, y + .5 * h * uy, sign)) break;
      dx = h * ux;
      dy = h * uy;
    }
    if (path.length < 2) return;
    if (terminal) {
      const end = terminal, distance = Math.hypot(x - end.x, y - end.y);
      const ax = (x - end.x) / distance, ay = (y - end.y) / distance;
      // A weak source surrounded by stronger charges can feed into an
      // exceptionally narrow angular range at a sink. Keep two distinct
      // rays at that source even if the sink's preferred slots are full.
      if (start.used.length >= 4 && occupied(end, ax, ay)) return;
      end.used.push(ax, ay);
      path.push([end.x, end.y]);
    }
    start.used.push(dx0, dy0);
    lines.push(sign > 0 ? path : path.reverse());
  }
  for (const start of sources) {
    for (let i = 0; i < start.count; i++) {
      const theta = (i + .5) * 2 * Math.PI / start.count;
      branch(start, Math.cos(theta), Math.sin(theta));
    }
  }
  return lines;
}

// Screen coordinates have +y upwards. Polyline order gives the direction
// to use for arrowheads, including on curves traced from a negative charge.
export function fieldLines(state, bounds, {density = 1} = {}) {
  const lines = [], sources = [];
  for (const piece of SOURCE_KEYS) {
    const source = state[piece];
    if (source) sources.push({
      x: source.xM * 100, y: source.yM * 100,
      q: charge(state, piece),
    });
  }
  if (!sources.length) return lines;
  density = Number.isFinite(density) ? Math.min(1.4, Math.max(.65, density)) : 1;
  sources.sort((u, v) => Math.abs(v.q) - Math.abs(u.q));
  if (sources.length > 2) return traceMany(sources, bounds, density);
  const [a, b] = sources;
  const perNC = 2 * Math.round(4 * density);
  const axis = b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
  // By default eight lines per nC. Offset by half a sector to avoid the axial field null.
  function fan(start, other, low, high, count) {
    for (let i = 0; i < count; i++) {
      const theta = low + (i + .5) * (high - low) / count;
      trace(lines, start, other, axis + theta, bounds);
    }
  }
  if (!b || a.q * b.q > 0) {
    fan(a, b, 0, 2 * Math.PI, perNC * Math.abs(a.q));
    if (b) fan(b, a, 0, 2 * Math.PI, perNC * Math.abs(b.q));
    return lines;
  }

  // For unequal opposite charges, only the inner cone connects the pair.
  // Matching the solid-angle flux |q| (1 − cos θ) at the two ends gives
  // the corresponding angle at A for each angle at B. If a curve exits the
  // screen, trace its visible tail from B without duplicating closed arcs.
  const ratio = Math.abs(b.q / a.q);
  const cone = Math.acos(1 - 2 * ratio);
  const half = perNC * Math.abs(b.q) / 2;
  for (let i = 0; i < half; i++) {
    const beta = (i + .5) * Math.PI / half;
    const theta = Math.acos(1 - ratio * (1 - Math.cos(beta)));
    for (const side of [-1, 1]) {
      const before = lines.length;
      const reached = trace(lines, a, b, axis + side * theta, bounds);
      if (!reached && trace(lines, b, a, axis + Math.PI - side * beta, bounds)) {
        // Numerical drift can make just one pass graze an edge. Keep the
        // complete arc in that case, discarding the overlapping fragment.
        if (lines.length === before + 2) lines.splice(before, 1);
      }
    }
  }
  fan(a, b, cone, 2 * Math.PI - cone, perNC * (Math.abs(a.q) - Math.abs(b.q)));
  return lines;
}
