// Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219
// Lucian UX/UI Prompt #308 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#308
// Motion is optional. Never duplicate editable DOM, delay saving or animate on every keystroke.
const quiet=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
let motionEnabled=true;
export const canAnimate=()=>motionEnabled&&!quiet.matches&&typeof Element.prototype.animate==='function';
export function setMotion(enabled){
  motionEnabled=enabled;
  document.documentElement.classList.toggle('qo-still',!enabled);
  if(!enabled)stopMotion();
}

let reveal;
export function revealTheme(button,apply){
  if(!document.startViewTransition||!canAnimate()||document.hidden)return apply();
  reveal?.skipTransition();
  const root=document.documentElement,b=button.getBoundingClientRect();
  const x=b.left+b.width/2,y=b.top+b.height/2;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  root.style.setProperty('--reveal-origin',x+'px '+y+'px');
  root.style.setProperty('--reveal-size',Math.ceil(radius)+'px');
  root.classList.add('qo-reveal');
  const transition=reveal=document.startViewTransition(apply);
  // The browser can skip a snapshot, for instance when the tab loses visibility.
  transition.ready.catch(()=>{});
  const cleanup=()=>{
    if(reveal!==transition)return;
    reveal=null;root.classList.remove('qo-reveal');
    root.style.removeProperty('--reveal-origin');root.style.removeProperty('--reveal-size');
  };
  transition.finished.then(cleanup,cleanup);
  return transition.updateCallbackDone;
}
function stopMotion(){
  reveal?.skipTransition();
  for(const animation of document.getAnimations?.()||[])if(animation.id.startsWith('qo-'))animation.cancel();
  document.querySelectorAll('.tiles .tile.lit').forEach(card=>card.classList.remove('lit'));
}
quiet.addEventListener('change',()=>{if(quiet.matches)stopMotion()});

// Measure the cards before and after one synchronous layout change. Rows retain
// their links, buttons and focus. Only animate the items near the viewport.
export function changeLayout(list,apply){
  if(!canAnimate())return apply();
  for(const animation of list.getAnimations({subtree:true}))if(animation.id==='qo-layout')animation.cancel();
  const first=[];
  for(const row of list.children){
    if(!row.classList.contains('entry'))continue;
    const box=row.getBoundingClientRect();
    if(box.top>innerHeight)break;
    if(box.bottom>0)first.push({row,box});
    if(first.length===24)break;
  }
  apply();
  const last=first.map(({row})=>row.getBoundingClientRect());
  first.forEach(({row,box:a},i)=>{
    const b=last[i];
    if(!b.width||!b.height||b.top>innerHeight||b.bottom<0)return;
    // Keep text and icons at their natural aspect ratio. A list row can be
    // four times wider than its card, so move it a short distance and fade in.
    const dx=Math.max(-42,Math.min(42,a.left-b.left)),dy=Math.max(-48,Math.min(48,a.top-b.top));
    const move='translate('+dx+'px,'+dy+'px) scale(.975)';
    row.animate([{transform:move,opacity:.35},{transform:'none',opacity:1}],{
      id:'qo-layout',duration:340,delay:Math.min(i,5)*18,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'
    });
  });
}

// One light across the six app launchers. Read all rectangles before painting
// the nearby edges, including both sides of the gap between two launchers.
export function highlightTiles(tiles){
  if(!tiles)return;
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const controller=new AbortController(),{signal}=controller;
  let pointer,frame;
  function clear(){
    cancelAnimationFrame(frame);pointer=null;frame=0;
    for(const card of tiles.children)card.classList.remove('lit');
  }
  function paint(){
    frame=0;
    if(!pointer||!canAnimate()||!fine.matches||tiles.hidden||document.querySelector('dialog[open]'))return clear();
    const boxes=Array.from(tiles.children,card=>card.getBoundingClientRect());
    boxes.forEach((r,i)=>{
      const card=tiles.children[i],x=pointer.x-r.left,y=pointer.y-r.top;
      const near=Math.hypot(Math.max(-x,0,x-r.width),Math.max(-y,0,y-r.height))<165;
      card.classList.toggle('lit',near);
      if(near)card.style.setProperty('--spot',Math.round(x)+'px '+Math.round(y)+'px');
    });
  }
  function schedule(){if(pointer&&!frame)frame=requestAnimationFrame(paint)}
  tiles.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||!canAnimate()||!fine.matches)return;
    pointer={x:e.clientX,y:e.clientY};schedule();
  },{signal,passive:true});
  for(const event of ['pointerleave','pointercancel','click'])tiles.addEventListener(event,clear,{signal});
  for(const event of ['scroll','resize'])window.addEventListener(event,schedule,{signal,passive:true});
  window.addEventListener('blur',clear,{signal});
  quiet.addEventListener('change',clear,{signal});
  return ()=>{controller.abort();clear()};
}
