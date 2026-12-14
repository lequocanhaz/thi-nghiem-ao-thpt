import {sourcePair} from './wave-field-practice.js?v=137';

const width=6,depth=3.76,back=-.28;
const tau=2*Math.PI,frequency=1.25,wavelength=.6,k=tau/wavelength;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

// A monotonic displacement ramp: shaded troughs, turquoise water, bright crests.
// Use a packed pixel LUT so the animation runs without per-frame colour parsing.
function waterRamp(){
  const stops=[[8,68,119],[15,121,167],[66,172,200],[123,202,221],[165,222,232],
    [175,228,239],[202,241,248],[239,253,255],[255,255,255]];
  const bytes=new Uint8ClampedArray(1025*4);
  for(let i=0;i<=1024;i++){
    const n=i/128,j=Math.min(7,Math.floor(n)),f=n-j;
    for(let c=0;c<3;c++)bytes[4*i+c]=stops[j][c]*(1-f)+stops[j+1][c]*f;
    bytes[4*i+3]=255;
  }
  return new Uint32Array(bytes.buffer);
}
const water=waterRamp();

// For each pixel precompute the quadrature components once. Probe motion
// never rebuilds the field, and time enters only as cos(ωt) and sin(ωt).
function makeField(canvas,pair){
  const w=Math.min(1280,canvas.width),h=Math.round(w*depth/width);
  const plate=canvas.ownerDocument.createElement('canvas');
  plate.width=w;plate.height=h;
  const ctx=plate.getContext('2d',{alpha:false}),data=ctx.createImageData(w,h);
  const rgba=new Uint32Array(data.data.buffer);
  const c=new Float32Array(w*h),s=new Float32Array(w*h);
  let p=0;
  for(let j=0;j<h;j++){
    const z=back+(j+.5)*depth/h;
    const za=(z-pair.az)**2;
    for(let i=0;i<w;i++,p++){
      const x=(i+.5)*width/w-width/2;
      const a=k*Math.sqrt((x-pair.ax)**2+za);
      c[p]=Math.cos(a);s[p]=Math.sin(a);
    }
  }
  // Both rigs are mirror-symmetric. B's propagation delay is the mirrored
  // A delay; its own drive phase can therefore change without a new field.
  return (g,t,phase)=>{
    const angle=tau*frequency*t;
    const u=256*Math.cos(angle),v=256*Math.sin(angle);
    const m=256*Math.cos(angle+phase),n=256*Math.sin(angle+phase);
    for(let row=0;row<rgba.length;row+=w){
      for(let i=row,j=row+w-1;j>=row;i++,j--)
        rgba[i]=water[(512.5+c[i]*u+s[i]*v+c[j]*m+s[j]*n)|0];
    }
    ctx.putImageData(data,0,0);
    g.drawImage(plate,0,0,canvas.width,canvas.height);
  };
}

// The exact loci satisfy rB-rA=λ(φ/2π-n/2). Even n means a maximum.
// The limiting cases are rays from the foci, not entire transverse lines.
function fringes(ctx,pair,phase,unit,pixels){
  const half=(pair.bx-pair.ax)/2,origin=pair.az;
  ctx.save();
  ctx.translate(width*unit/2,(origin-back)*unit);
  for(const odd of [0,1]){
    ctx.beginPath();
    for(let n=-20;n<=20;n++){
      if(Math.abs(n%2)!==odd)continue;
      const a=.5*wavelength*(n/2-phase/tau),b2=half*half-a*a;
      if(b2< -1e-9)continue;
      if(b2<1e-9){
        ctx.moveTo(a*unit,0);ctx.lineTo(Math.sign(a)*unit*width/2,0);
      }else{
        for(let i=0;i<=192;i++){
          const z=back+i*depth/192-origin,x=a*Math.sqrt(1+z*z/b2);
          if(i)ctx.lineTo(x*unit,z*unit);else ctx.moveTo(x*unit,z*unit);
        }
      }
    }
    ctx.setLineDash(odd?[pixels*6,pixels*3.5]:[]);
    ctx.strokeStyle=odd?'#fcfeffda':'#6b42139e';ctx.lineWidth=pixels*3.2;ctx.stroke();
    ctx.strokeStyle=odd?'#7631c5':'#ffce33';ctx.lineWidth=pixels*1.85;ctx.stroke();
  }
  ctx.restore();
}

export function createRipplePlan(canvas,{getState,dispatch,labTime,english,lines,previewProbe}){
  const ctx=canvas.getContext('2d'),abort=new AbortController();
  const on=(type,fn)=>canvas.addEventListener(type,fn,{signal:abort.signal});
  let visible=false,state=getState(),field,signature='',frame=0,drag=null,unit=1,px=1;
  let overlay,guideId='';
  canvas.style.aspectRatio='6 / 3.76';
  canvas.style.touchAction='none';
  canvas.style.cursor='crosshair';
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label',english?
    'Wave tank from above. Drag probe M or use the arrow keys. Tap M or press Enter to read.':
    'Bể sóng nhìn từ trên. Kéo M hoặc dùng phím mũi tên để di chuyển. Chạm M hoặc nhấn Enter để đọc số.');
  const X=x=>(x+width/2)*unit,Z=z=>(z-back)*unit;
  function marker(x,z,label,color,fitted){
    ctx.save();
    ctx.translate(X(x),Z(z));
    const radius=12*px;
    if(!fitted)ctx.globalAlpha=.55;
    ctx.beginPath();ctx.arc(0,0,radius,0,tau);
    ctx.shadowOffsetY=px*1.5;ctx.shadowColor='#00385680';ctx.shadowBlur=px*4;
    ctx.fillStyle=color;ctx.fill();
    ctx.shadowColor='transparent';
    ctx.lineWidth=px*1.8;ctx.strokeStyle='#fff';ctx.stroke();
    ctx.fillStyle=label==='M'?'#423212':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold '+14*px+'px Arial';ctx.fillText(label,0,px*.65);
    ctx.restore();
  }
  function draw(){
    if(!visible||!canvas.width)return;
    const s=state,pair=sourcePair(s),phase=s.phase*Math.PI/180;
    const w=canvas.width,h=canvas.height;
    unit=w/width;px=Math.min(.020*w,Math.max(w/920,w/(canvas.clientWidth||w)));
    if(s.running){
      const id=[s.layout,w].join('/');
      if(signature!==id){
        field=makeField(canvas,pair);
        signature=id;
      }
      field(ctx,labTime.performance.now()/1000,phase);
    }else{
      ctx.fillStyle='#b3e9f2';ctx.fillRect(0,0,w,h);
    }
    const light=ctx.createLinearGradient(0,0,w,h);
    for(const [at,tint] of [[0,'#0053824d'],[.14,'#eafcff55'],[.22,'#eafcff15'],
      [.43,'#ffffff00'],[.8,'#0058900f'],[1,'#00486e4a']])light.addColorStop(at,tint);
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    ctx.beginPath();
    for(let x=-2.5;x<=2.5;x+=.5){ctx.moveTo(X(x),0);ctx.lineTo(X(x),h);}
    for(let z=0;z<=3;z+=.5){ctx.moveTo(0,Z(z));ctx.lineTo(w,Z(z));}
    ctx.strokeStyle='#08577930';ctx.lineWidth=px*.8;ctx.stroke();
    if(s.running&&lines()){
      const id=signature+'/'+s.phase;
      if(guideId!==id){
        overlay??=canvas.ownerDocument.createElement('canvas');
        overlay.width=w;overlay.height=h;
        fringes(overlay.getContext('2d'),pair,phase,unit,px);
        guideId=id;
      }
      ctx.drawImage(overlay,0,0);
    }
    ctx.strokeStyle='#154462aa';ctx.lineWidth=px*5;ctx.strokeRect(0,0,w,h);
    ctx.fillStyle='#eefbfff2';ctx.fillRect(0,h-19*px,w,19*px);
    ctx.fillStyle='#124462';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold '+11*px+'px Arial';
    for(let i=-2;i<=2;i++)ctx.fillText(String(i),X(i),h-8.5*px);
    ctx.fillText('x (m)',w-20*px,h-8.5*px);
    marker(pair.ax,pair.az,'A','#0953c4',s.driver);
    marker(pair.bx,pair.bz,'B','#ca4b0b',s.part);
    marker((drag?.x??s.x)/100,(drag?.z??s.z)/100,'M','#ffcd35',s.probe);
  }
  function animate(){
    frame=0;
    draw();
    if(visible&&state.running)frame=labTime.requestAnimationFrame(animate);
  }
  function paint(s){
    state=s;
    if(frame)labTime.cancelAnimationFrame(frame);
    animate();
  }
  function resize(){
    if(!visible||!canvas.clientWidth)return;
    const w=Math.min(3840,Math.round(canvas.clientWidth*Math.max(1.5,window.devicePixelRatio||1)));
    if(canvas.width!==w){
      canvas.width=w;canvas.height=Math.round(w*depth/width);
    }
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const position=event=>{
    const r=canvas.getBoundingClientRect();
    return {x:(event.clientX-r.left)/r.width*width-width/2,z:back+(event.clientY-r.top)/r.height*depth};
  };
  function update(event){
    const p=position(event);
    drag.x=clamp(Math.round(100*p.x),-250,250);
    drag.z=clamp(Math.round(100*p.z),35,285);
    previewProbe?.({x:drag.x,z:drag.z});
  }
  on('pointerdown',event=>{
    if(event.button!==0||drag||!visible)return;
    const p=position(event),pair=sourcePair(state);
    const hit=event.pointerType==='touch'?22:16;
    const near=(x,z)=>Math.hypot(p.x-x,p.z-z)<hit*px/unit;
    const overProbe=near(state.x/100,state.z/100);
    if(!overProbe||!state.probe){
      const part=near(pair.ax,pair.az)?'driver':near(pair.bx,pair.bz)?'part':null;
      if(part){dispatch({type:'fit',part});return;}
    }
    if(!state.probe&&!dispatch({type:'fit',part:'probe'}))return;
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:state.x,z:state.z,overProbe,startX:event.clientX,startY:event.clientY};
    if(!overProbe)update(event);
    draw();
  });
  on('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    if(drag.overProbe&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<4)return;
    drag.overProbe=false;
    update(event);
    if(!state.running||labTime.paused)draw();
  });
  on('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    const {x,z,overProbe}=drag;
    drag=null;
    if(x!==state.x||z!==state.z)dispatch({type:'probe',x,z});
    else if(overProbe&&state.running)dispatch({type:'read'});
    previewProbe?.(null);
    draw();
  });
  const cancel=event=>{
    if(drag?.id===event.pointerId){drag=null;previewProbe?.(null);draw();}
  };
  on('pointercancel',cancel);on('lostpointercapture',cancel);
  on('keydown',event=>{
    if(event.key==='Enter'&&state.running){
      event.preventDefault();dispatch({type:'read'});return;
    }
    const step=event.shiftKey?10:1;
    const arrow={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
    if(!arrow||event.altKey||event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    if(!state.probe&&!dispatch({type:'fit',part:'probe'}))return;
    dispatch({type:'probe',x:clamp(state.x+arrow[0],-250,250),z:clamp(state.z+arrow[1],35,285)});
  });
  return {
    paint,
    setVisible(show){
      visible=show;
      if(drag){drag=null;previewProbe?.(null);}
      if(show)resize();
      else{field=overlay=null;signature=guideId='';}
      paint(getState());
    },
    destroy(){
      visible=false;
      if(frame)labTime.cancelAnimationFrame(frame);
      observer.disconnect();abort.abort();field=overlay=null;
    }
  };
}
