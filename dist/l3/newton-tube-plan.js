// Side elevation. The ruler measures the gap below each object, even
// though the objects themselves are enlarged for readability on phones.
export function buildPlan({canvas,en,options,act,getState,setting}){
  const g=canvas.getContext('2d'),life=new AbortController();
  canvas.style.webkitTapHighlightColor='transparent';
  const on=(type,fn)=>canvas.addEventListener(type,fn,{signal:life.signal});
  const tr=(vi,us)=>en?us:vi;
  const number=(x,d)=>x.toFixed(d).replace('.',en?'.':',');
  const ink='#102f55',blue='#0a51c7',teal='#006a70',orange='#ba4200',white='#fff';
  const parts=['tube','heavy','light','lid','hose'];
  const bottom=475,top=70,atCm=cm=>bottom-1.8*cm;
  let state,sim,time,drag,scale,center,radius,small,boxes;
  function rect(x,y,w,h,color,r=0,stroke){
    g.beginPath();g.roundRect(x,y,w,h,r);
    g.fillStyle=color;g.fill();
    if(stroke){g.strokeStyle=stroke;g.lineWidth=1.6;g.stroke()}
  }
  function dot(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function line(x,y,u,v,color,size=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=size;g.stroke();
  }
  function text(label,x,y,size,max,color=ink){
    g.fillStyle=color;g.font='bold '+Math.max(size,Math.min(size*1.32,12/scale))+'px "Be Vietnam Pro",system-ui,sans-serif';
    g.fillText(label,x,y,max);
  }
  function gradient(x,y,w,h,...stops){
    const grad=g.createLinearGradient(x,y,x+w,y+h);
    stops.forEach((color,i)=>grad.addColorStop(i/(stops.length-1),color));
    return grad;
  }
  function hose(x,y,u,v){
    g.beginPath();g.moveTo(x,y);
    g.bezierCurveTo(x,y+42,u,v+42,u,v);
    g.strokeStyle='#372c25';g.lineWidth=10;g.stroke();
    g.strokeStyle='#89644f';g.lineWidth=3;g.stroke();
    for(const [a,b] of [[x,y],[u,v]])rect(a-7,b-6,14,15,'#e49109',3,'#99540d');
  }
  function object(x,y,r,light){
    if(light&&state.pair==='feather'){
      // Broadside orientation matches the constant frontal area in the model.
      g.save();g.translate(x,y+r-9*r/17);g.scale(r/17,r/17);
      g.fillStyle='#d78716';g.beginPath();g.moveTo(-16,0);
      g.bezierCurveTo(-9,-14,8,-9,21,-2);
      g.bezierCurveTo(6,8,-6,14,-16,0);g.fill();
      line(-21,2,17,-2,'#06495e',2.2);
      for(let i=0;i<4;i++){
        line(-12+i*5,-1-i*.4,-5+i*5,-7+i*.6,'#ffeac4',1.6);
        line(-12+i*5,2-i*.4,-5+i*5,7-i,'#ffeac4',1.6);
      }
      g.restore();
    }else{
      const paint=g.createRadialGradient(x-r*.32,y-r*.49,r*.03,x,y,r);
      paint.addColorStop(0,white);paint.addColorStop(.4,light?'#fff8e2':'#a1b2bc');
      paint.addColorStop(.61,light?'#f6f0e2':'#2b3543');paint.addColorStop(.85,light?'#d9d4c8':'#687887');paint.addColorStop(1,light?'#908e89':'#121c29');
      dot(x,y,r,paint);
    }
  }
  function icon(key,x,y){
    if(key==='tube'){
      rect(x-10,y-17,20,34,'#97e5ff',4,'#127eac');
      rect(x-6,y-14,5,28,white,2);
    }else if(key==='lid'){
      rect(x-11,y-10,22,8,'#ffac17',4);
      rect(x-19,y-4,38,15,'#9d722f',3);
      rect(x-15,y+2,30,3,'#f8d399',1);
    }else if(key==='hose'){
      g.save();g.translate(x,y-10);g.scale(.75,.75);hose(-19,0,19,0);g.restore();
    }else object(x,y,16,key==='light');
  }

  function tube(){
    const c=center,r=radius,left=c-r,right=c+r,cm=drag?.height??state.heightCm,h=atCm(cm),attached=state.stage>0;
    const steel=gradient(left,0,2*r,0,'#6580a7','#ebf4ff','#7b98b9','#d3e2ed','#607895');
    if(!attached)g.setLineDash([7,6]);
    rect(left,top,2*r,bottom-top,attached?
      gradient(left,0,2*r,0,'#96ceef','#e6f8ff','#f9fdff','#e6f8ff','#96ceef'):'#f7fbff90',8,'#4384bb');
    g.setLineDash([]);
    if(attached){
      rect(left+6,top+5,5,bottom-top-10,'#ffffffc9',3);
      rect(right-10,top+5,3,bottom-top-10,'#ffffffc9',3);
      rect(left-2,top-4,2*r+4,10,steel,3);
    }
    text('cm',left-29,top+12,16,31);
    for(let i=0;i<=200;i+=5){
      const y=atCm(i),label=i%25===0&&(!small||i%50===0);
      line(left-9,y,left+(label?9:3),y,'#376696',label?2:1);
      if(label)text(String(i),left-30,y,15,30);
      if(i%50===0&&i!==0)line(left+10,y,right-10,y,'#b7d8ec');
    }
    g.setLineDash([6,4]);
    line(left-8,h,right-4,h,'#174fab',2);
    g.setLineDash([]);
    const x1=c-r*.43,x2=c+r*.43,b=small?15:18;
    if(attached){
      for(const x of [x1,x2]){
        const holder=x===x2&&state.pair==='feather'?1.1*b:2*b;
        rect(x-b-3,h-holder-7,b*2+6,6,'#406283',2);
        rect(x-b-2,bottom-3,b*2+4,3,x===x1?orange:teal,1);
      }
      const pos=drag?.height?{heavyM:cm/100,lightM:cm/100}:sim.at(time);
      if(state.stage>=2)object(x1,atCm(pos.heavyM*100)-b,b,false);
      if(state.stage>=3)object(x2,atCm(pos.lightM*100)-b,b,true);
    }
    if(attached&&setting&&state.phase!=='falling'){
      dot(left,h,12,ink);dot(left,h,10,'#ffbd29');
      for(const sign of [-1,1]){
        line(left-4,h+sign*2,left,h+sign*6,ink,2);
        line(left+4,h+sign*2,left,h+sign*6,ink,2);
      }
      boxes.heightCm=[left,h,31,31];
    }
    if(state.stage>=4){
      rect(left-5,top-29,2*r+10,29,gradient(left,0,2*r,0,'#996930','#efcd91','#ad7331'),7);
      for(const x of [left+10,right-10])dot(x,top-14,4,'#c7eaff');
      const ready=state.stage===5&&state.phase!=='falling';
      rect(c-r*.65,top-48,r*1.3,38,ready?'#ffbd29':'#e0eaf2',10,'#123f7b');
      text(tr('Thả','Drop'),c,top-29,19,r*1.1);
      if(ready)boxes.release=[c,top-29,r+5,37];
    }else{
      text('NEWTON',c,41,18,2*r,blue);
    }
    rect(left-6,bottom,2*r+12,9,steel,2);
    rect(left-12,bottom+8,2*r+24,38,'#074391',8);
    text('h = '+cm+' cm',c,bottom+27,18,2*r+8,white);
    rect(left-2,bottom+46,22,6,ink,2);rect(right-20,bottom+46,22,6,ink,2);
  }

  function pump(x,w){
    const left=x-w/2,ready=state.stage===5&&state.phase!=='falling',vac=state.vacuum;
    const dial=Math.min(w*.46,72);
    const environment=vac?tr('Chân không','Vacuum'):tr('Không khí','Air');
    text(environment,x,41,small?17:22,w+4,ink);
    rect(x-9,164,18,144,gradient(x-9,0,18,0,'#6686a9','#fbffff','#6888ab'),2);
    dot(x,158,dial+2,'#6888ab');dot(x,158,dial,white);
    for(let i=0;i<=20;i++){
      const a=(.75+.075*i)*Math.PI;
      const dx=Math.cos(a),dy=Math.sin(a),r=dial*(i%5===0?.67:.74);
      line(x+r*dx,158+r*dy,x+dial*.87*dx,158+dial*.87*dy,ink,i%5===0?2.8:1.5);
    }
    const a=(.75+1.5*sim.pressureKPa/120)*Math.PI;
    line(x,158,x+dial*.72*Math.cos(a),158+dial*.72*Math.sin(a),'#d54a1c',4);
    dot(x,158,6,ink);text('kPa',x,158+dial*.61,13,dial*.8);
    rect(left,234,w,50,'#e8f5ff',9,'#799dbf');
    text(number(sim.pressureKPa,1),x,259,small?23:29,w-5,blue);
    rect(left+4,318,w-8,90,gradient(left,318,0,90,'#dceaf6','#8ba6c1'),10,'#426181');
    for(let k=1;k<8;k++)rect(left+w*k/8-2,329,4,35,'#56758d',2);
    rect(x-w*.29,300,w*.58,20,ink,6);
    rect(left,375,w,110,gradient(left,375,0,110,'#1567d2','#053578'),13);
    text(tr('Bơm','Pump'),x,398,17,w-8,white);
    rect(left+8,418,w-16,45,ready?'#6bffe0':'#cddff4',8);
    text(vac?tr('Nạp khí','Vent'):tr('Hút khí','Evacuate'),x,441,18,w-24,ink);
    rect(left+7,485,w-14,9,ink,2);
    if(ready)boxes.pump=[x,430,w/2,54];
    const port=x+w*.25,end=center-radius*.6;
    if(state.stage===5)hose(port,489,end,517);
    else rect(port-6,488,12,13,'#cc7906',2);
  }
  function tray(x,w){
    const left=x-w/2,light=state.pair==='feather'?tr('Lông vũ','Feather'):tr('Bi xốp','Foam ball');
    const labels=[tr('Ống','Tube'),tr('Bi thép','Steel ball'),light,tr('Nắp','Lid'),tr('Dây hút','Hose')];
    if(state.stage===5){
      text(tr('Thời gian','Time'),x,41,small?17:22,w,ink);
      const pos=sim.at(time);
      for(let i=0;i<=1;i++){
        const y=85+181*i,stop=i?sim.lightTime:sim.heavyTime;
        rect(left,y,w,163,white,13,'#a5c1df');
        icon(parts[i+1],x,y+35);
        text(labels[i+1],x,y+74,18,w-10,i?teal:orange);
        text(state.phase==='ready'||drag?.height?'—':number(Math.min(stop,time),3)+' s',x,y+113,small?22:27,w-10);
        rect(left+9,y+143,w-18,6,'#e5edf6',3);
        const fraction=1-(i?pos.lightM:pos.heavyM)*100/state.heightCm;
        if(!drag?.height&&fraction>0)rect(left+9,y+143,(w-18)*fraction,6,i?teal:orange,3);
      }
      return;
    }
    text(tr('Lắp ráp','Assembly')+' '+state.stage+'/5',x,41,small?16:22,w);
    parts.forEach((key,i)=>{
      const y=119+i*89,active=state.stage===i,done=i<state.stage;
      rect(left,y-40,w,80,active?'#e1efff':done?'#e7faf5':white,13,active?blue:done?'#93d7c4':'#bbd0e4');
      const badgeX=left+18;
      dot(badgeX,y-20,12,done?teal:active?blue:'#5f7790');
      text(done?'✓':String(i+1),badgeX,y-19,15,19,white);
      icon(key,small?x+5:left+72,small?y-13:y);
      text(labels[i],small?x:left+w*.64,small?y+21:y,18,small?w-10:w*.52,active?blue:ink);
      if(!done)boxes[key]=[x,y,w/2,43];
    });
  }
  function draw(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height||!state)return;
    scale=height/560;
    const w=width/scale;
    small=w<720;center=w/2;radius=Math.min(w*.13,102);
    boxes={};
    g.setTransform(canvas.width/w,0,0,canvas.height/560,0,0);
    g.textAlign='center';g.textBaseline='middle';
    rect(0,0,w,560,gradient(0,0,0,560,'#edf6ff','#d2e6f9'));
    rect(0,453,w,107,gradient(0,453,0,107,'#f9fcff','#c6dbee'));
    rect(0,546,w,14,'#7191b9');
    tube();pump(w*.127,w*.21);tray(w*.847,w*.264);
    if(drag?.moving){
      g.save();g.globalAlpha=.95;
      dot(drag.x,drag.y,29,white);icon(drag.key,drag.x,drag.y);g.restore();
    }
    const targets=Object.fromEntries(Object.entries(boxes).map(([key,[x,y]])=>[key,[x*scale,y*scale]]));
    const json=JSON.stringify(targets);
    if(canvas.dataset.targets!==json)canvas.dataset.targets=json;
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const requested=options.quality==='4k'?3840:options.quality==='fhd'?1920:0;
    const long=Math.max(w,h),ratio=(requested||Math.min(3840,long*Math.max(2,devicePixelRatio)))/long;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);draw();
  }
  function point(event){
    const r=canvas.getBoundingClientRect();
    return {x:(event.clientX-r.left)/scale,y:(event.clientY-r.top)/scale};
  }
  function pick({x,y}){
    return Object.keys(boxes||{}).find(key=>{
      const [cx,cy,rx,ry]=boxes[key];
      return Math.abs(x-cx)<=rx&&Math.abs(y-cy)<=ry;
    });
  }
  on('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    const p=point(e),key=pick(p);
    if(!key)return;
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,key,start:p,state:getState()};
  });
  const heightAt=y=>Math.max(20,Math.min(200,drag.state.heightCm+5*Math.round((drag.start.y-y)/9)));
  on('pointermove',e=>{
    const p=point(e);
    if(!drag){
      const key=pick(p);
      canvas.style.cursor=key==='heightCm'?'ns-resize':key?'pointer':'default';
      return;
    }
    if(e.pointerId!==drag.id)return;
    if(drag.key==='heightCm'){
      if(drag.height!==heightAt(p.y)){drag.height=heightAt(p.y);draw()}
      return;
    }
    if(!parts.includes(drag.key))return;
    if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)*scale>7)drag.moving=true;
    if(drag.moving){Object.assign(drag,p);draw()}
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,e=>{
    if(e.pointerId!==drag?.id)return;
    const {key,start,state:before,moving}=drag;
    const height=key==='heightCm'?heightAt(point(e).y):null;
    drag=null;
    if(moving||height)draw();
    if(type!=='pointerup'||before!==getState())return;
    if(height)return setting('heightCm',height);
    const p=point(e),overTube=Math.abs(p.x-center)<=radius+30;
    const dropped=parts.includes(key)&&p.y>=0&&p.y<=550&&(overTube||key==='hose'&&p.x>0&&p.x<center&&p.y>290);
    if(pick(p)===key||dropped||Math.hypot(p.x-start.x,p.y-start.y)*scale<=7)act(key);
  });
  on('keydown',e=>{
    if(e.key==='Escape'&&drag){
      const {id}=drag;drag=null;
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
      draw();
    }
  });
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {
    spatial:false,resize,reset:draw,
    show(s,model,t){state=s;sim=model;time=t;draw()},
    destroy(){observer.disconnect();life.abort()}
  };
}
