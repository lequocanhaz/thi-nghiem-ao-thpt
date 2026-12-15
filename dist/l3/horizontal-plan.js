// Side elevation of the same bench for browsers without WebGL2.
// Plan coordinates are centimetres, with x = 0 under the orange ball.
export function buildPlan({canvas,options,en,adjust,getState,cancel}){
  const g=canvas.getContext('2d'), life=new AbortController();
  const on=(type,handler)=>canvas.addEventListener(type,handler,{signal:life.signal});
  const ink='#102e58', blue='#0857c9', gold='#ffbd20', orange='#e85b00';
  const radius=3.78, dropX=-11.2;
  let state,shot,time,scale,targets,drag;
  function box(x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h);
  }
  function line(x,y,u,v,color,size){
    g.strokeStyle=color;g.lineWidth=size;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function disk(x,y,r,fill){
    g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function ball(x,y,tint,dark){
    const c=g.createRadialGradient(x-1.4,y-1.6,.04,x,y,radius);
    c.addColorStop(0,'white');c.addColorStop(.37,tint);c.addColorStop(1,dark);
    disk(x,y,radius,c);
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!state||!w||!h)return;
    // Use one scale factor for both axes, including narrow phone layouts.
    scale=Math.min(w/216,h/130);
    const ox=w/2-56*scale,oy=h/2+49*scale;
    const level=-state.heightCm-2*radius, target=state.targetCm;
    targets={heightCm:[ox-43*scale,oy-state.heightCm*scale],targetCm:[ox+target*scale,oy]};
    const json=JSON.stringify(targets);
    if(canvas.dataset.targets!==json)canvas.dataset.targets=json;
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const bg=g.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#dfedfc');bg.addColorStop(1,'#fcfdff');
    box(0,0,w,h,bg);
    g.save();g.translate(ox,oy);g.scale(scale,scale);
    const small=scale<2.6;
    const font=Math.max(3.25,Math.min(7.5,11/scale));
    g.font='bold '+font+'px system-ui,sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    function text(label,x,y,color=ink){
      g.fillStyle=color;g.fillText(label,x,y);
    }
    box(-47,0,207,13.5,blue);
    box(-46,1.7,39,10,ink);
    text(time.toFixed(3).replace('.',en?'.':',')+' s',-26.5,6.7,'#8ceaff');
    box(-4,1.7,162,9.6,'#f9fbff');
    box(-39,-109,16,109,'#879fb5');
    box(-38,-108,14,108,'#fbfdff');
    box(-40,-110,18,2,blue);
    text(en?'Side view · 2D · cm':'Nhìn ngang · 2D · cm',96,-104.6,'#4e6885');
    const step=small?5:1;
    for(let i=0;i<=150;i+=step){
      const mark=i%10===0, len=mark?3:i%5===0?2:1;
      const label=small?i%25===0:mark;
      box(i-.12,1.7,.24,len,ink);
      if(label)text(i,i,7.8);
      if(mark)box(i,-98,.22,98,'#bed5ee');
      if(i>100)continue;
      box(-38,-i-.12,len,.24,ink);
      if(i&&mark&&(!small||i%20===0))text(i,-30,-i);
      if(mark&&i<100)box(-22,-i,172,.22,'#bed5ee');
    }
    // The height pointer marks the bottom of each ball at release.
    const knob=-state.heightCm;
    box(-43,knob-1.4,6,2.8,ink);
    disk(-43,knob,4.8,'#b35a00');disk(-43,knob,4.1,gold);
    line(-44.5,knob,-41.5,knob,'#934a12',.95);
    box(-24,level-3.4,27,3.4,ink);box(-23,level-2.7,25,.85,'#c4d7e8');
    box(-25,level-4,4,11.5,blue);
    box(-15,level-4,18,3.5,blue);
    for(const x of [dropX,0])disk(x,level-2.2,.95,'#57ffd5');
    box(-37,knob-.5,3.5,1,orange);
    box(target-5.6,-.75,11.2,2,orange);
    box(target-4,-.62,8,1.55,gold);
    box(target-.39,.9,.78,3.6,orange);box(target-5,11.3,10,3.2,orange);
    box(target-4.4,11.9,8.8,2,gold);
    const point=shot.at(time), y=-100*point.y-radius;
    const n=Math.round(13+shot.rangeM*17);
    for(let i=1;i<=n;i++){
      const t=i*shot.duration/n;
      if(t>time&&!options.guide)break;
      const p=shot.at(t),px=100*p.x,py=-100*p.y-radius;
      disk(px,py,1.02,'white');disk(px,py,.73,t<=time?orange:'#c00091');
    }
    const fallMarks=Math.round(state.heightCm*.32);
    for(let i=1;i<=fallMarks;i++){
      const py=level+radius+state.heightCm*i/fallMarks;
      if(py>y&&!options.guide)break;
      disk(dropX,py,.91,'white');disk(dropX,py,.65,py<=y?blue:'#6994dc');
    }
    if(options.compare){
      g.setLineDash([1.8,1]);line(dropX,y,point.x*100,y,ink,.44);g.setLineDash([]);
    }
    ball(dropX,y,'#2274fd','#052ca2');ball(point.x*100,y,'#ff9017','#d64500');
    g.restore();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(3840/w,2160/h,Math.max(2,window.devicePixelRatio||1));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);draw();
  }
  function pick(e){
    if(!targets||state.phase==='flying')return null;
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const [knobX,knobY]=targets.heightCm,[ringX,ringY]=targets.targetCm;
    if(Math.abs(x-knobX)<=Math.max(23,7*scale)&&Math.abs(y-knobY)<=Math.max(23,7*scale))return 'heightCm';
    if(Math.abs(x-ringX)<=Math.max(23,7*scale)&&y>=ringY-Math.max(23,5*scale)&&y<=ringY+16*scale)return 'targetCm';
    return null;
  }
  on('pointerdown',e=>{
    if(drag||e.button!==0||!e.isPrimary)return;
    const key=pick(e);
    if(!key)return;
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,key,x:e.clientX,y:e.clientY,scale,start:getState()};
  });
  on('pointermove',e=>{
    if(!drag){
      const key=pick(e);
      canvas.style.cursor=key==='heightCm'?'ns-resize':key?'ew-resize':'default';
      return;
    }
    if(drag.id!==e.pointerId||getState().phase==='flying')return;
    const delta=drag.key==='heightCm'?drag.y-e.clientY:e.clientX-drag.x;
    drag.value=drag.start[drag.key]+delta/drag.scale;
    adjust(drag.key,drag.value,false);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,e=>{
    if(e.pointerId!==drag?.id)return;
    const {key,value,start}=drag;drag=null;
    if(type==='pointerup'&&Number.isFinite(value)&&getState()===start)adjust(key,value,true);
    else cancel();
  });
  on('keydown',e=>{
    if(e.key!=='Escape'||!drag)return;
    const id=drag.id;drag=null;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    cancel();
  });
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {
    spatial:false,resize,reset:draw,
    show(s,plan,t){state=s;shot=plan;time=t;draw()},
    destroy(){observer.disconnect();life.abort()}
  };
}
