import {K} from '../physics.js?v=17';
import {sourceKeys, charge} from './electric-map.js?v=139';
import {sample, pairForce3D} from './electric-volume.js?v=140';
import {trace, fieldAt} from './electric-projector-field.js?v=140';

const box = {xmin:-36, xmax:36, ymin:-20, ymax:20, zmin:0, zmax:44};
const red = '#d63822', blue = '#1258cb', green = '#007962', gold = '#c47000';
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

// Same 3D field and probe as the projector. Lines and vectors are orthogonal
// projections onto xy. The potential and direction map sample the plane z=Pz.
export function mountPlan(canvas, {getState, dispatch, t, api}) {
  const ctx = canvas.getContext('2d');
  const heat = canvas.ownerDocument.createElement('canvas');
  heat.width = 144; heat.height = 80;
  const layer = heat.getContext('2d');
  const pixels = layer.createImageData(heat.width, heat.height);
  const events = new AbortController();
  const on = (el, name, fn) => el.addEventListener(name, fn, {signal:events.signal});
  canvas.setAttribute('aria-label', t(['Hình chiếu lên xy. Kéo điện tích hoặc P, chạm để đặt P.',
    'Projection on xy. Drag charges or P. Tap to place P.']));
  let current = getState(), drag, width, height, unit, cx, cy, radius, frame;
  const px = x => cx + unit*x, py = y => cy - unit*y;
  const position = p => [px(p.xM*100), py(p.yM*100)];

  function voltage(sources, z) {
    let i = 0;
    for (let y=19.75; y>-20; y-=.5) for (let x=-35.75; x<36; x+=.5) {
      let v = 0;
      for (const q of sources) {
        const dx=x-q.x, dy=y-q.y, dz=z-q.z;
        v += K*1e-7*q.q / Math.sqrt(dx*dx + dy*dy + dz*dz);
      }
      const a = Math.abs(v);
      pixels.data[i++] = v > 0 ? 255 : 24;
      pixels.data[i++] = v > 0 ? 68 : 106;
      pixels.data[i++] = v > 0 ? 34 : 252;
      pixels.data[i++] = Number.isFinite(a) ? 130*a/(a+105) : 130;
    }
    layer.putImageData(pixels,0,0);
    ctx.drawImage(heat,px(-36),py(20),72*unit,40*unit);
  }

  function arrow(x, y, dx, dy, color, weight, headOnly=false) {
    const length = Math.hypot(dx,dy);
    if (!(length > 1)) return;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(Math.atan2(dy,dx));
    const tip = headOnly ? weight * 4 : Math.min(length*.48, weight*3.5);
    if (!headOnly) {
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length-tip*.5,0);
      ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(length,0);ctx.lineTo(length-tip,-tip*.53);ctx.lineTo(length-tip,tip*.53);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
    ctx.restore();
  }

  function lines(sources) {
    const paths = trace(sources,box,sources.length>4 ? .44 : .72);
    const weight = clamp(.12*unit,1.25,3.5);
    ctx.lineWidth = weight;
    ctx.strokeStyle = '#375ca5';
    ctx.globalAlpha = .79;
    for (const path of paths) {
      ctx.beginPath();
      for (const [x,y] of path) ctx.lineTo(px(x),py(y));
      ctx.stroke();
      const mid = Math.floor(path.length/2);
      const [x,y] = path[mid];
      const [a,b] = path[Math.max(0,mid-3)];
      arrow(px(a),py(b),(x-a)*unit,(b-y)*unit,'#183e82',weight,true);
    }
    ctx.globalAlpha = 1;
  }

  function vectors(s) {
    const o=api.options;
    if (o.mode === 'pair') {
      const f = pairForce3D(s);
      if (!f) return;
      const span = Math.min(8,Math.hypot(s.sourceA.xM-s.sourceB.xM,s.sourceA.yM-s.sourceB.yM)*40);
      const factor = unit*span/Math.abs(f.nN);
      arrow(...position(s.sourceA), factor*f.x, -factor*f.y, gold, 3.5);
      arrow(...position(s.sourceB), -factor*f.x, factor*f.y, gold, 3.5);
      return;
    }
    const f = o.point && sample(s);
    if (!f) return;
    const parts = o.components ? f.parts : [];
    const max = Math.max(f.E,...parts.map(p=>Math.hypot(p.ex,p.ey,p.ez)));
    if (max < 1e-6) return;
    const factor = (o.mode==='negative' ? -1 : 1)*unit*10/max;
    const p = position(s.probe);
    for (const v of parts) arrow(...p, v.ex*factor, -v.ey*factor, charge(s,v.piece)>0 ? red : blue, 2.5);
    arrow(...p, f.ex*factor, -f.ey*factor, o.mode==='field' ? green : gold, 4);
  }

  function marker(piece) {
    const [x,y]=position(current[piece]);
    const isP=piece==='probe', positive=charge(current,piece)>0;
    const color=isP?green:positive?red:blue;
    ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    if (piece===api.selected) {
      ctx.beginPath();ctx.arc(x,y,radius+2.7,0,2*Math.PI);
      ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.fillStyle='#fff';
    ctx.font='bold '+Math.round(radius*(isP?1.15:1.45))+'px Arial';
    ctx.fillText(isP?'P':positive?'+':'−',x,y+1);
    if (!isP) {
      ctx.font='bold '+clamp(radius,12,20)+'px Arial';
      ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.fillStyle='#12385e';
      const label=piece.slice(-1), dy=y<radius+18 ? 1 : -1;
      ctx.strokeText(label,x,y+dy*(radius+10));ctx.fillText(label,x,y+dy*(radius+10));
    }
  }

  function draw() {
    frame=0;
    const s=current, o=api.options, keys=sourceKeys(s);
    width=canvas.clientWidth; height=canvas.clientHeight;
    if (!(width>40 && height>72)) return;
    const quality={hd:1280,fhd:1920,'4k':3840}[o.quality];
    const ratio=quality ? Math.min(quality/width,Math.sqrt(8294400/(width*height))) :
      Math.min(window.devicePixelRatio||1,2,Math.sqrt(8294400/(width*height)));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.setTransform(w/width,0,0,h/height,0,0);
    unit=Math.min((width-24)/72,(height-58)/40);
    cx=width*.5;cy=height*.5-10;
    radius=clamp(unit*1.5,10,24);
    ctx.fillStyle='#edf7fc';ctx.fillRect(0,0,width,height);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin=ctx.lineCap='round';
    const sources=keys.map(k=>({x:s[k].xM*100,y:s[k].yM*100,z:s[k].zM*100,q:charge(s,k)}));
    const z=(s.probe?.zM??.15)*100;
    if (o.voltage && sources.length) voltage(sources,z);
    if (o.grid) {
      for(let i=-36;i<=36;i++) {
        ctx.beginPath();ctx.moveTo(px(i),py(-20));ctx.lineTo(px(i),py(20));
        if(Math.abs(i)<=20){ctx.moveTo(px(-36),py(i));ctx.lineTo(px(36),py(i));}
        ctx.lineWidth=i===0?1.6:1;
        ctx.strokeStyle=i===0?'#507f9b':i%5?'#8cb8d544':'#679bc78a';ctx.stroke();
      }
    }
    ctx.strokeStyle='#83abce';ctx.lineWidth=1;ctx.strokeRect(px(-36),py(20),72*unit,40*unit);
    if (o.arrows) for(let x=-30;x<=30;x+=6) for(let y=-16;y<=16;y+=8) {
      const [dx,dy,dz]=fieldAt(sources,x,y,z);
      const n=Math.hypot(dx,dy,dz);
      if(n>1e-8)arrow(px(x),py(y),3*unit*dx/n,-3*unit*dy/n,'#075273',1.8);
    }
    if(o.lines)lines(sources);
    vectors(s);
    const visible=o.point && s.probe ? [...keys,'probe'] : keys;
    for(const piece of visible)if(piece!==api.selected)marker(piece);
    if(visible.includes(api.selected))marker(api.selected);
    ctx.font='600 '+clamp(width/50,12,18)+'px Arial';
    ctx.fillStyle='#184967';
    ctx.fillText(t(['Hình chiếu xy · Số đo 3D','xy projection · 3D readings']),cx,height-14);
  }
  function paint(s) {
    current=s;
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function local(x,y) {
    const rect=canvas.getBoundingClientRect();
    return [(x-rect.left)*width/rect.width,(y-rect.top)*height/rect.height];
  }
  function fromPixel(x,y,zM) {
    return {xM:clamp(Math.round((x-cx)*10/unit),-340,340)/1000,
      yM:clamp(Math.round((cy-y)*10/unit),-180,180)/1000,zM};
  }
  function projectPoint(clientX,clientY) {
    if(!unit)return null;
    const [x,y]=local(clientX,clientY);
    return x<0 || x>width || y<0 || y>height ? null : fromPixel(x,y,.15);
  }
  function begin(e) {
    if(!unit || drag || e.button!==0 || !e.isPrimary)return;
    const s=getState(),[x,y]=local(e.clientX,e.clientY);
    const pieces=sourceKeys(s);
    if(api.options.point && s.probe)pieces.push('probe');
    let chosen, best=Math.max(radius+5,e.pointerType==='touch'?22:15);
    for(const piece of pieces){
      const [a,b]=position(s[piece]),dist=Math.hypot(x-a,y-b);
      if(dist<best || dist===best && piece===api.selected){best=dist;chosen=piece;}
    }
    if(!chosen && (!api.options.point || !s.probe))return;
    const piece=chosen||'probe';
    const [a,b]=chosen?position(s[piece]):[x,y];
    canvas.focus({preventScroll:true});
    api.select(piece);
    drag={id:e.pointerId,piece,dx:x-a,dy:y-b,z:s[piece].zM};
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e) {
    if(drag?.id!==e.pointerId)return;
    const [x,y]=local(e.clientX,e.clientY);
    const s=getState(),piece=drag.piece;
    drag.point=fromPixel(x-drag.dx,y-drag.dy,drag.z);
    const preview={...s,[piece]:{...s[piece],...drag.point}};
    api.preview(preview);paint(preview);
  }
  function end(e) {
    if(drag?.id!==e.pointerId)return;
    if(e.type==='pointerup')move(e);
    const {piece,point}=drag;
    drag=null;
    if(e.type==='pointerup' && point){
      const old=getState()[piece];
      if(old && (old.xM!==point.xM || old.yM!==point.yM) &&
         !dispatch({type:'place-piece',piece,point})){
        api.paint(getState());api.crowded();return;
      }
    }
    api.paint(getState());
  }
  on(canvas,'pointerdown',begin);
  on(canvas,'pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture'])on(canvas,type,end);
  const observer=new ResizeObserver(()=>paint(current));
  observer.observe(canvas);
  draw();
  return {spatial:false,paint,projectPoint,home:()=>paint(getState()),spin(){},
    destroy(){events.abort();observer.disconnect();cancelAnimationFrame(frame);drag=null;}};
}
