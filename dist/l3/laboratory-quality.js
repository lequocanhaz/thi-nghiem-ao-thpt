export const modes = {auto:0,eco:960,hd:1280,fhd:1920,qhd:2560,'4k':3840};

// Keep the CSS aspect ratio. Pixel budgets cap off-screen memory even
// on portrait tablets with very high device pixel ratios.
export function drawingSize(w,h,mode,dpr,interacting,maxSide) {
  const target=Object.hasOwn(modes,mode)?modes[mode]:0;
  // Fine markings need supersampling even on 1× screens. On small canvases
  // keep the backing store stable while dragging to avoid reallocations.
  const pixelBudget=target?target*target*9/16:interacting?2_400_000:6_000_000;
  const native=Math.min(3,Math.max(2,dpr));
  const factor=target?target/Math.max(w,h):native;
  const ratio=Math.min(factor,Math.sqrt(pixelBudget/(w*h)),maxSide/w,maxSide/h);
  return [Math.max(1,Math.round(w*ratio)), Math.max(1,Math.round(h*ratio))];
}

export function makeQuality(renderer,studio,canvas,mode,requestRender,options={}) {
  const gl=renderer.getContext();
  const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  const glWidth=()=>gl.drawingBufferWidth, glHeight=()=>gl.drawingBufferHeight;
  let w=1,h=1,active=false,restoreTimer=0;
  function update() {
    if(mode==='4k' && options.exact4k) {
      if(canvas.width!==3840 || canvas.height!==2160) renderer.setSize(3840,2160,false);
      canvas.dataset.quality=mode;
      canvas.dataset.buffer=glWidth()+'×'+glHeight();
      requestRender();
      return;
    }
    const [x,y]=drawingSize(w,h,mode,window.devicePixelRatio||1,active,limit);
    if(canvas.width!==x||canvas.height!==y)renderer.setSize(x,y,false);
    canvas.dataset.quality=mode;
    canvas.dataset.buffer=glWidth()+'×'+glHeight();
    requestRender();
  }
  function select(next) {
    mode=Object.hasOwn(modes,next)?next:'auto';
    active=false;
    studio.quality(mode);
    update();
  }
  studio.quality(mode);
  return {
    resize(width,height) {w=width;h=height;update();},
    select,
    moving() {
      if(mode!=='auto')return;
      if(!active) {active=true; update();}
      clearTimeout(restoreTimer);
      restoreTimer=setTimeout(()=>{active=false;update();},220);
    },
    dispose(){clearTimeout(restoreTimer);}
  };
}
