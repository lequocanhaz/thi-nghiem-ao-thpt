const kinetic = '#e55513', potential = '#2058d3', total = '#008373';
const ink = '#122e54', left = 252, right = 1444, top = 142, bottom = 390;
const X = progress => left + (right - left) * progress;

// Positions 1–5 divide the ellipse angle into quarters. The fraction of
// gravitational energy converted to kinetic energy is the vertical drop / H.
const curve = Array.from({length: 121}, (_, i) => {
  const p = i / 120;
  return {x: X(p), drop: Math.sin(Math.PI * Math.min(p, 1 - p))};
});

export function drawSkatePlot(g, sample, t, wide, fmt, markers=true) {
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
  if(markers)line(cursor, 116, cursor, bottom + 18, ink, 7);
  trace(potential, true);
  trace(kinetic, false);

  const full = Y(totalJ), k = Y(kineticJ), u = Y(potentialJ);
  g.setLineDash?.([40, 25]);
  line(left, full, right, full, total, 12);
  g.setLineDash?.([]);
  if(!markers){g.restore?.();return;}
  // Concentric rings keep both colors visible when energies coincide.
  const ring = gap => 22 + Math.max(0, 13 - gap / 2);
  point(full, total, ring(Math.min(Math.abs(full - u), Math.abs(full - k))));
  point(u, potential, ring(Math.abs(u - k)));
  point(k, kinetic, 22);
  g.restore?.();
}

// The printed axes and curves stay fixed during a ride. On the tabletop,
// move just the cursor and the rings, using the same sample as the wheels.
// The separate 2D and phone canvas continues to use the full drawing above.
export function bindSkateGraph(T,graph,plot,t){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=512;
  const ctx=canvas.getContext('2d'),material=graph.material;
  material.map.image=canvas;
  const cursor=new T.Vector4();
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:4});
  material.onBeforeCompile=shader=>{
    shader.uniforms.cursor={value:cursor};
    shader.fragmentShader=`
      uniform vec4 cursor;
      vec3 mark(vec3 base,vec2 d,float radius,vec3 color,float aa){
        float r=length(d);
        float edge=1.-smoothstep(radius+2.-aa,radius+2.+aa,r);
        float rim=smoothstep(9.-aa,9.+aa,r)*(1.-smoothstep(radius-2.-aa,radius-2.+aa,r));
        return mix(base,mix(vec3(1.),color,rim),edge);
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uvPx=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1536.,512.);
      float dx=uvPx.x-cursor.x;
      float aa=max(.6,.5*fwidth(uvPx.x));
      float band=step(116.,uvPx.y)*step(uvPx.y,408.);
      vec3 c=mix(diffuseColor.rgb,vec3(.006,.028,.088),
                 band*(1.-smoothstep(3.5-aa,3.5+aa,abs(dx))));
      float gap=min(abs(cursor.y-cursor.z),abs(cursor.y-cursor.w));
      float r=22.+max(0.,13.-.5*gap);
      c=mark(c,vec2(dx,uvPx.y-cursor.y),r,vec3(.0,.228,.174),aa);
      r=22.+max(0.,13.-.5*abs(cursor.w-cursor.z));
      c=mark(c,vec2(dx,uvPx.y-cursor.w),r,vec3(.014,.098,.652),aa);
      diffuseColor.rgb=mark(c,vec2(dx,uvPx.y-cursor.z),22.,vec3(.784,.091,.007),aa);
    `);
  };
  let printedTotal,printedWide;
  return sample=>{
    if(!graph.visible)return;
    if(printedTotal!==sample.totalJ || printedWide!==plot.wide){
      printedTotal=sample.totalJ;printedWide=plot.wide;
      drawSkatePlot(ctx,sample,t,plot.wide,number.format,false);
      material.map.needsUpdate=true;
    }
    const span=(bottom-top)/(plot.wide?1.25:1);
    cursor.set(X(sample.progress),bottom-span,bottom-span*sample.kineticJ/sample.totalJ,
      bottom-span*sample.potentialJ/sample.totalJ);
  };
}
