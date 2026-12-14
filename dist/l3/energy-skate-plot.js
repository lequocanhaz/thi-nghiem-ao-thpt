const kinetic = '#e55513', potential = '#2058d3', total = '#008373';
const ink = '#122e54', left = 252, right = 1444, top = 142, bottom = 390;
const X = progress => left + (right - left) * progress;

// Positions 1–5 divide the ellipse angle into quarters. The fraction of
// gravitational energy converted to kinetic energy is the vertical drop / H.
const curve = Array.from({length: 121}, (_, i) => {
  const p = i / 120;
  return {x: X(p), drop: Math.sin(Math.PI * Math.min(p, 1 - p))};
});

export function drawSkatePlot(g, sample, t, wide, fmt) {
  const {progress, totalJ, kineticJ, potentialJ} = sample;
  const span = totalJ * (wide ? 1.25 : 1);
  const Y = joules => bottom - (bottom - top) * joules / span;
  const cursor = X(progress);
  const line = (x, y, u, v, color, width) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  };
  const label = (s, x, y, width, size, align = 'left') => {
    g.font = '700 ' + size + 'px "Be Vietnam Pro",system-ui,sans-serif';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = ink;
    g.fillText(s, x, y, width);
  };
  const trace = (color, descending) => {
    g.beginPath();
    for (const {x, drop} of curve) {
      const y = Y(totalJ * (descending ? 1 - drop : drop));
      if (x === left) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.lineJoin = 'round';
    g.strokeStyle = color;
    g.lineWidth = 17;
    g.stroke();
  };
  const point = (y, color, radius) => {
    g.beginPath();
    g.arc(cursor, y, radius, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.stroke();
    g.beginPath();
    g.arc(cursor, y, 9, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
  };

  g.save?.();
  g.fillStyle = ink;
  g.fillRect(0, 0, 1536, 512);
  g.fillStyle = '#fff';
  g.fillRect(9, 9, 1518, 494);
  g.fillStyle = '#eaf3ff';
  g.fillRect(9, 9, 1518, 93);
  label(t(['Năng lượng (J)', 'Energy (J)']), 36, 56, 388, 62);
  line(470, 56, 542, 56, kinetic, 16);
  label(t(['Động năng', 'Kinetic']), 558, 56, 248, 62);
  line(835, 56, 907, 56, potential, 16);
  label(t(['Thế năng', 'Potential']), 923, 56, 234, 62);
  line(1182, 56, 1213, 56, total, 16);
  line(1226, 56, 1257, 56, total, 16);
  label(t(['Cơ năng', 'Total']), 1273, 56, 228, 62);

  label(t(['Vị trí', 'Position']), 36, 458, 164, 60);
  for (let i = 0; i <= 4; i++) {
    const x = X(i / 4);
    line(x, top, x, bottom, '#c6d9ee', 4);
    label(String(i + 1), x, 458, 96, 66, 'center');
  }
  for (const value of [0, totalJ / 2, totalJ]) {
    const y = Y(value);
    line(left, y, right, y, '#c6d9ee', 4);
    label(fmt(value), left - 40, y, 184, 58, 'right');
  }
  line(left, top, left, bottom, '#536d8e', 6);
  line(left, bottom, right, bottom, '#536d8e', 6);
  line(cursor, 116, cursor, bottom + 18, ink, 7);
  trace(potential, true);
  trace(kinetic, false);

  const full = Y(totalJ), k = Y(kineticJ), u = Y(potentialJ);
  g.setLineDash?.([40, 25]);
  line(left, full, right, full, total, 12);
  g.setLineDash?.([]);
  // Concentric rings keep both colors visible when energies coincide.
  const ring = gap => 22 + Math.max(0, 13 - gap / 2);
  point(full, total, ring(Math.min(Math.abs(full - u), Math.abs(full - k))));
  point(u, potential, ring(Math.abs(u - k)));
  point(k, kinetic, 22);
  g.restore?.();
}
