// Side elevation. All timing and stopping positions come from the shared model.
// Only the vertical travel is compressed to keep the hanger in the diagram.
export function buildPlan({canvas,handlers,en}){
  const g=canvas.getContext('2d'),life=new AbortController();
  const on=(name,fn)=>canvas.addEventListener(name,fn,{signal:life.signal});
  const parts=['cart','A','B','pulley','line','plugA','plugB'],bins=['load','hung','bank'];
  const ink='#183658',blue='#125cca',green='#067d73',gold='#ebb249',orange='#f16a13';
  const fmt=(x,n=3)=>x.toFixed(n).replace('.',en?'.':',');
  let s,sim,time,w,h,scale,grab,swatch=0;
  const src={},dst={};
  function dot(x,y,r,fill){
    g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function box(x,y,a,b,r,fill){
    g.fillStyle=fill;g.beginPath();g.roundRect(x,y,a,b,r);g.fill();
  }
  function line(pts,color=ink,size=3){
    g.strokeStyle=color;g.lineWidth=size;g.beginPath();
    pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function label(str,x,y,size=20,color=ink,max=240){
    g.fillStyle=color;g.font='bold '+size+'px "Be Vietnam Pro",system-ui,sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,max);
  }
  function circle(x,y,r,color){
    g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
  }
  function disks(x,y,count){
    line([[x,y],[x,y-47]],'#627a91',5);
    for(let j=0;j<count;j++){
      box(x-19,y-7*(j+1),38,6,2,'#b3740e');
      box(x-19,y-7*(j+1),36,4,2,gold);
    }
  }
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function match(key,pt){
    const d=dist(pt,dst[key]);
    if(key==='line'&&dist(pt,dst.pulley)<65)return true;
    return d<Math.max(45,26/scale)&&(!key.startsWith('plug')||d<dist(pt,dst[key==='plugA'?'plugB':'plugA']));
  }
  function layout(){
    const step=s.step,offset=sim.at(time),rail=205,base=h-90,origin=140;
    const B=grab?.b??s.b;
    const marker=x=>origin+x*8;
    src.cart=step?[marker(100*offset),rail-32]:[105,base-7];
    src.A=step>1?[marker(18),rail-137]:[256,base-46];
    src.B=step>2?[marker(B),rail-137]:[385,base-46];
    src.pulley=step>3?[846,rail-9]:[517,base-26];
    src.line=step>4?[870,rail+38]:[674,base-22];
    const tx=426,ty=base;
    src.plugA=step>=6?[tx-153,ty]:[136,base+15];
    src.plugB=step>=7?[tx+153,ty]:[711,base+15];
    src.load=[src.cart[0]+32,src.cart[1]-47];
    src.hung=step>=5?[870,rail+91+(h-364)*offset/.68]:[836,base-12];
    src.bank=[127,rail+112];
    Object.assign(dst,{
      cart:[origin,rail-32],A:[marker(18),rail-137],B:[marker(B),rail-137],
      pulley:[846,rail-9],line:[870,rail+34],plugA:[tx-153,ty],plugB:[tx+153,ty]
    });
    return {rail,base,tx,ty,marker,step};
  }
  function draw(){
    if(!w||!s||!canvas.isConnected)return;
    const {rail,base,tx,ty,marker,step}=layout();
    const big=w<580,fs=big?29:20,shown=parts[step];
    const where=key=>grab?.moved&&grab.key===key&&key===shown?grab.pt:src[key];
    g.setTransform(canvas.width/960,0,0,canvas.height/h,0,0);
    g.fillStyle='#f3f8ff';g.fillRect(0,0,960,h);g.lineJoin='round';g.lineCap='round';
    if(step<7){
      box(30,base-90,892,155,25,'#dfebfa');
      if(step<5&&h>600)label(en?'Parts':'Dụng cụ',135,base-116,fs,ink,176);
    }
    box(38,rail,762,48,6,'#205786');box(38,rail+6,762,36,3,'white');
    for(let i=0;i<=80;i++){
      const x=marker(i);
      line([[x,rail+6],[x,rail+(i%10?13:19)]],i%10?ink:blue,i%10?1.3:3);
      if(i%10===0)label(String(i),x,rail+30,big?22:15,ink,62);
    }
    label('cm',85,rail+27,fs);
    for(const x of [82,728])box(x,rail+48,40,16,3,ink);
    box(741,rail-41,15,42,4,orange);
    for(const [i,key] of ['A','B'].entries()){
      const [x,y]=where(key),fixed=step>1+i,c=i?green:blue;
      if(fixed){
        line([[x,rail],[x,y+10]],'#8ca6bb',10);
        g.setLineDash([7,5]);line([[x,y+22],[x,rail-51]],'#dc4519',4);g.setLineDash([]);
        box(x-4,rail-6,8,21,2,c);
        if(step>=5){
          const lead=i?'plugB':'plugA',[u,v]=where(lead);
          line([[x+20,y],[x+25,y],[x+25,rail-5],[x+25,rail+64],[u+(i?28:-28),rail+91],[u+(i?28:-28),v],[u,v]],c,4);
        }
      }else{
        line([[x,y],[x,y+81]],'#658399',9);box(x-25,y+78,50,10,3,ink);
      }
      box(x-23,y-22,46,44,9,c);label(key,x,y,27,'white');
      dot(x+13,y+15,5,step<6+i?'#98aab9':time>=sim[key].entry&&time<sim[key].exit?'#ffb32a':'#65ffd0');
    }
    const [cx,cy]=where('cart'),[hx,hy]=src.hung;
    if(step>=5){
      line([[cx+57,cy],[846,cy],[862,cy+6],[870,cy+23],[870,hy]],'#654111',4);
    }else{
      const [x,y]=where('line');for(const r of [17,23,29])circle(x,y,r,'#91571d');
      line([[x+27,y],[x+42,y+19]],'#91571d',4);
    }
    box(cx-57,cy-22,114,40,9,orange);
    label(sim.M+' g',cx,cy-4,big?22:18,'#251500',92);
    for(const x of [cx-35,cx+35]){dot(x,cy+19,13,ink);dot(x,cy+19,6,'#c9deeb')}
    box(cx-40,cy-83,40,61,2,'#263447');box(cx-40,cy-84,40,5,1,orange);
    disks(cx+32,cy-22,s.load);
    const [px,py]=where('pulley');
    if(step>3)line([[796,rail+24],[px,py]],ink,12);
    dot(px,py,24,'#bee2f9');circle(px,py,23,blue);dot(px,py,7,ink);
    line([[hx,hy-54],[hx,hy+12]],ink,4);box(hx-26,hy+12,52,8,3,ink);
    disks(hx,hy+12,s.hung);label(sim.m+' g',hx,hy+43,fs);
    if(step>=7){
      const [x,y]=src.bank;box(x-46,y+9,92,17,4,ink);disks(x,y+9,6-s.load-s.hung);
      label(en?'Tray':'Khay',x,y+52,fs);
    }
    if(step>=5){
      box(tx-144,ty-60,288,119,13,'#173450');box(tx-135,ty-51,270,100,9,'#062136');
      for(const [i,key] of ['A','B'].entries()){
        const c=i?'#72f2d6':'#abe0ff',x=tx+(i?67:-67),gate=sim[key];
        label(key+' · ms',x,ty-26,fs,c,113);
        const reading=Math.min(gate.blocked,Math.max(0,time-gate.entry));
        label(step<6+i||i&&!sim.valid&&time>=sim.duration?'—':fmt(reading*1000),x,ty+17,big?29:25,c,123);
        const plug=i?'plugB':'plugA',[u,v]=where(plug);
        dot(...dst[plug],10,ink);
        box(u-21,v-13,42,26,6,i?green:blue);label(key,u,v,21,'white');
      }
    }
    if(shown){
      const target=dst[shown];
      g.setLineDash([7,6]);circle(...target,30,grab&&match(shown,grab.pt)?green:'#3684ef');g.setLineDash([]);
    }
    if(handlers.choice())circle(...src[handlers.choice()],33,blue);
    if(s.phase!=='running'){
      const css=pts=>JSON.stringify(Object.fromEntries(Object.entries(pts).map(([key,p])=>[key,p.map(x=>x*scale)])));
      canvas.dataset.points=css(src);canvas.dataset.drop=css(dst);
      handlers.mark(shown?src[shown].map(x=>x*scale):null,!!grab);
    }
  }
  function resize(){
    w=canvas.clientWidth;
    if(!w||!canvas.clientHeight)return;
    scale=w/960;h=canvas.clientHeight/scale;
    const dpr=Math.min(3,Math.max(1.5,window.devicePixelRatio||1));
    canvas.width=Math.min(3840,Math.round(w*dpr));canvas.height=Math.round(canvas.width*h/960);
    draw();
  }
  function local(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale];
  }
  on('pointerdown',e=>{
    if(!s||s.phase==='running'||grab||!e.isPrimary||e.button!==0)return;
    const pt=local(e),next=parts[s.step],keys=next?
      parts.slice(s.step,s.step<5?5:7):[...bins,'B','cart'];
    let key=keys.sort((a,b)=>dist(src[a],pt)-dist(src[b],pt))[0];
    if(dist(src[key],pt)>Math.max(53,23/scale))return;
    if(!next&&key==='cart')key='load';
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    grab={id:e.pointerId,key,start:pt,pt,moved:false};draw();
  });
  on('pointermove',e=>{
    if(!grab||grab.id!==e.pointerId)return;
    grab.pt=local(e);grab.moved||=dist(grab.pt,grab.start)*scale>4;
    if(s.step===7&&grab.key==='B')grab.b=Math.max(25,Math.min(65,Math.round(s.b+(grab.pt[0]-grab.start[0])/8)));
    if(!swatch)swatch=requestAnimationFrame(()=>{swatch=0;draw()});
  });
  function end(e){
    if(!grab||e.pointerId!==grab.id)return;
    const {key,moved,pt,b}=grab;grab=null;
    if(e.type==='pointerup'){
      if(s.step<7)handlers.attach(key,!moved||match(key,pt));
      else if(key==='B'){if(b!==undefined)handlers.adjust(b)}
      else if(!moved)handlers.select(key);
      else{
        const dest=bins.find(k=>key!==k&&dist(src[k],pt)<Math.max(52,27/scale));
        if(dest)handlers.move(key,dest);
      }
    }
    draw();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,end);
  const sizes=new ResizeObserver(resize);sizes.observe(canvas);resize();
  return {spatial:false,resize,reset:draw,
    show(state,model,elapsed){s=state;sim=model;time=elapsed;draw()},
    destroy(){life.abort();sizes.disconnect();cancelAnimationFrame(swatch)}
  };
}
