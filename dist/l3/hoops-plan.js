// Side elevation for devices without WebGL2. Use the exact same motion
// and shot clock; students can still change the settings and record shots.
export function buildPlan({canvas,options,en,adjust,getState,cancel}){
  const g=canvas.getContext('2d');
  let s,shot,t,w,hit,k,ox,oy,x,y,drag;
  const life=new AbortController();
  const on=(ev,fn)=>canvas.addEventListener(ev,fn,{signal:life.signal});
  function draw(){
    if(!s)return;
    const a=canvas.clientWidth,b=canvas.clientHeight;
    const scale=canvas.width/a;
    g.setTransform(scale,0,0,scale,0,0);
    const sky=g.createLinearGradient(0,0,0,b);
    sky.addColorStop(0,'#ceedff');sky.addColorStop(1,'#fcfcfc');
    g.fillStyle=sky;g.fillRect(0,0,a,b);
    if(!drag){
      k=Math.min(a/(s.distanceM+4.1),(b-44)/Math.max(5,shot.peakM+.5));
      ox=a/2+s.distanceM*k/2;oy=b-32;
    }
    g.fillStyle='#deb076';g.fillRect(0,oy,a,32);
    g.fillStyle='#0b3568';g.font='bold 13px system-ui';g.fillText(en?'Side view · 2D':'Nhìn ngang · 2D',12,21);
    g.save();g.translate(ox,oy);g.scale(k,-k);
    function disk(x,y,r,color){
      g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
    function line(x0,y0,x1,y1,c,size){
      g.strokeStyle=c;g.lineWidth=size;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
    }
    line(1,0,1,3.5,'#195790',.19);line(1,3.4,.4,3.4,'#195790',.12);
    line(.39,2.9,.39,3.96,'#082952',.065);
    for(let i=-3;i<=3;i++)line(i*.088,3.04,i*.052,2.522,'#788b9a',.014);
    line(-.275,3.04,.381,3.04,'#f34b0c',.055);
    const d=-s.distanceM,u=d-.68,v=1.44-.09*Math.sin(Math.PI*w);
    disk(u,.56,.56,'#225ab1');
    for(const j of [-1,1]){
      disk(u+j*.24,.095,.16,'#e84c15');
      disk(u+j*.41,v+.54,.145,'#ffffff');
    }
    disk(u,v,.685,'#ffffff');
    for(const j of [-1,1]){
      disk(u+j*.23,v+.05,.065,'#49281a');disk(u+j*.32,v-.09,.083,'#fba7a4');
      line(u,v-.08,u+j*.082,v-.13,'#49281a',.024);
    }
    g.fillStyle='#ffffff';g.font='bold .224px Arial';g.textAlign='center';
    g.save();g.scale(1,-1);g.fillText('29',u,-.55);g.restore();g.textAlign='left';
    for(const dir of [-1,1])disk(u+dir*.512,.805,.133,'white');
    if(s.phase!=='flying'){
      x=d+Math.cos(s.angleDeg*Math.PI/180);y=2+Math.sin(s.angleDeg*Math.PI/180);
      line(d,2,x,y,'white',.085);line(d,2,x,y,'#bb008c',.05);disk(x,y,.13,'white');disk(x,y,.1,'#c00091');
    }
    const until=shot.firstImpactTime??shot.scoreTime??shot.duration;
    for(let i=1;i<42;i++){
      const tau=i*until/42,p=shot.at(tau);
      if(tau<=t)disk(p.x,p.y,.035,'#d44c06');
      else if(options.guide){disk(p.x,p.y,.049,'white');disk(p.x,p.y,.035,'#c00091');}
    }
    const p=shot.at(t);
    const cy=t>0?p.y:1.02+.98*w;
    disk(p.x,cy,.145,'#853811');disk(p.x,cy,.132,'#f47318');
    g.restore();
  }
  function resize(){
    canvas.width=canvas.clientWidth*2;canvas.height=canvas.clientHeight*2;draw();
  }
  on('pointerdown',e=>{
    if(!s||drag||s.phase==='flying'||e.button!==0)return;
    const angle=s.phase!=='flying'&&Math.hypot(e.offsetX-ox-x*k,e.offsetY-oy+y*k)<24;
    if(!angle&&Math.abs((e.offsetX-ox)/k+s.distanceM+.68)>.85)return;
    drag={key:angle?'angleDeg':'distanceM',x:e.clientX,d:s.distanceM,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  on('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    drag.value=drag.key==='distanceM'?drag.d-(e.clientX-drag.x)/k:
      Math.atan2((oy-e.offsetY)/k-2,Math.max(.01,(e.offsetX-ox)/k+drag.d))*180/Math.PI;
    adjust(drag.key,drag.value,false);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,e=>{
    if(e.pointerId!==drag?.id)return;
    const {key,value}=drag;drag=null;
    if(type==='pointerup'&&Number.isFinite(value)&&getState().phase!=='flying')adjust(key,value,true);
    else cancel();
  });
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {spatial:false,resize,reset:draw,show(...args){[s,shot,t,w,hit]=args;draw()},destroy(){observer.disconnect();life.abort()}};
}