// Orthographic laboratory coordinates. Distances along the scale are rest
// positions. The drawing exaggerates displacements, never measured values.
export const screenW=540, screenH=778, angle=8*Math.PI/180;
export const top=screenH/2-(682-screenH/2)*Math.cos(angle), span=480*Math.cos(angle);
export const axis=266;
export const yAt=f=>top+span*f;
export function stringShift(s,a) {
  return Math.min(15, 255/(a.halfWaves*a.peak));
}
export function coilShift(s,a) {
  // Keep every material element ordered, even on the shortest spring.
  const q=a?.halfWaves??s.mode, peak=a?.peak??1.2;
  return Math.min(4*480/s.length,.66*480/(q*Math.PI*peak),
    Number.isInteger(q)?Infinity:650/(s.length*peak));
}
const tau=2*Math.PI, blue='#0a51d0', orange='#cc5106', teal='#007b76', navy='#163654';
const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
export const fmt=(n,en)=>en?String(Number(n.toFixed(2))):number.format(Math.abs(n)<.005?0:n);
function context(canvas,width,height){
  const g=canvas.getContext('2d');
  g.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  g.clearRect(0,0,width,height);
  return g;
}
function line(g,x,y,X,Y,c,w=1,dash=[]){
  g.beginPath();g.setLineDash(dash);g.lineWidth=w;g.strokeStyle=c;
  g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.setLineDash([]);
}
function dot(g,x,y,r,c,outline='#fff'){
  g.fillStyle=c;g.strokeStyle=outline;g.lineWidth=2.2;
  g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.stroke();
}
function text(g,label,x,y,c,size,align='center',weight=600) {
  g.font=weight+' '+size+'px "Be Vietnam Pro",sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;
  if(weight===700){g.strokeStyle='#fff';g.lineWidth=5;g.lineJoin='round';g.strokeText(label,x,y);}
  g.fillText(label,x,y);
}
function path(g,fn,n=144){
  g.beginPath();
  for(let i=0;i<=n;i++){
    const [x,y]=fn(i/n);
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
}
export function rulerTexture(canvas,s){
  const g=context(canvas,48,span*512/480);
  g.translate(-320,span/30-top);
  ruler(g,s,true);
}
function ruler(g,s,physical=false){
  const gradient=g.createLinearGradient(320,0,364,0);
  gradient.addColorStop(0,'#e9f3ff');gradient.addColorStop(.56,'#fff');gradient.addColorStop(1,'#ccdeef');
  g.fillStyle=gradient;g.strokeStyle='#9dbae0';g.lineWidth=1.5;
  g.beginPath();g.roundRect(320,top-15,48,span+30,5);g.fill();g.stroke();
  const major=s.length>120?25:physical||s.length>60?10:5;
  for(let n=0;n<=s.length;n++) {
    const long=n%major===0, y=yAt(n/s.length);
    line(g,320,y,320+(long?11:n%5===0?8:4),y,long?navy:'#657e9e',long?1.7:.85);
    if(long){
      g.save();g.translate(363,y);
      if(physical)g.scale(1,100/s.length);
      text(g,String(n),0,0,navy,n>=100?15:17,'right');
      g.restore();
    }
  }
  if(!physical)text(g,'cm',343,top+span+29,navy,17);
}
const ports={
  'source-red':[98,655], 'source-black':[183,655],
  'driver-red':[244,603], 'driver-black':[288,603]
};
export function portAt(x,y){
  return Object.keys(ports).find(id=>Math.hypot(ports[id][0]-x,ports[id][1]-y)<=22);
}
function diagramGenerator(g,s,a,en,pending,drag){
  g.fillStyle=blue;g.fillRect(axis-41,yAt(1),82,54);
  g.fillStyle=navy;g.fillRect(48,655,214,85);
  if(s.running)text(g,fmt(a.frequency,en)+' Hz',145,701,'#fff',a.frequency>=100?17:20);
  dot(g,76,702,13,s.running?'#00b877':'#465a74');
  text(g,'⏻',76,702,'white',17);
  dot(g,228,702,22,blue);
  const angle=s.medium?(a.frequency/1000*1.5-.25)*Math.PI:(s.mode-2)*Math.PI/4;
  line(g,228,702,228-16*Math.cos(angle),702-16*Math.sin(angle),'#fff',4);
  for(const color of ['red','black']){
    const m=color==='red'?'#db1623':'#151c2e';
    const src='source-'+color,end='driver-'+color;
    const [x,y]=ports[src],[X,Y]=ports[end];
    if(s[color]!==false){
      g.strokeStyle=m;g.lineWidth=7;g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x,522+(color==='black'?99:0),X-58,Y-16,X,Y);g.stroke();
    }
    for(const id of [src,end]){
      const [u,v]=ports[id];
      if(pending===id)dot(g,u,v,20,'#ffb901');
      dot(g,u,v,14,m);
      if(s[color]===false)dot(g,u,v,6,'#182032','#e4ae55');
      if(drag?.port===id)line(g,u,v,drag.tx,drag.ty,m,6);
    }
  }
}
// Draw the waveform and every guide from the same instant.
export function drawScale(canvas,s,a,labels,t,en,pending,drag,exposure=0){
  const g=context(canvas,screenW,screenH);
  const spring=s.medium==='spring',shift=coilShift(s,a),factor=stringShift(s,a),fraction=a.fraction;
  const q=a.halfWaves;
  const x=f=>axis-(spring?0:a.u(f)*factor),y=f=>yAt(f)+(spring?shift*a.u(f)*Math.cos(angle):0);
  const highlight=spring?teal:blue;
  {
    line(g,axis,top-13,402,top-13,navy,8);line(g,402,top-34,402,screenH-65,navy,8);
    line(g,axis,yAt(1)+30,402,yAt(1)+30,navy,8);
    line(g,314,screenH-64,476,screenH-64,blue,20);
    diagramGenerator(g,s,a,en,pending,drag);
    line(g,axis,top-13,axis,top,navy,6);
    if(s.part&&s.running&&!Number.isInteger(q)){
      line(g,axis,yAt(1)+3,x(1),y(1),'#415271',6);
      dot(g,x(1),y(1),5,blue);
    }
    if(spring&&s.part){
      path(g,f=>[axis+22*Math.sin(42*tau*f),y(f)-3*Math.sin(42*tau*f)],Math.max(1350,Math.ceil(q*8)));
      g.strokeStyle=teal;g.lineWidth=3;g.stroke();
    }
  }
  ruler(g,s);
  if(!s.part)return null;
  if(!spring){
    line(g,axis,top,axis,yAt(1),'#7498c1',1.5,[4,6]);
    const steps=Math.max(180,Math.ceil(q*12));
    if(exposure>0){
      const A=f=>a.peak*factor*Math.sin(q*Math.PI*f);
      g.save();
      g.globalAlpha=exposure;
      path(g,f=>[axis-A(f),yAt(f)],steps);
      for(let i=steps;i>=0;i--)g.lineTo(axis+A(i/steps),yAt(i/steps));
      g.closePath();g.fillStyle='rgba(244,154,0,.22)';g.fill();
      g.strokeStyle='rgba(227,143,0,.32)';g.lineWidth=1.3;g.stroke();
      g.restore();
    }
    g.save();
    g.globalAlpha=1-.46*exposure;
    path(g,f=>[x(f),y(f)],steps);
    g.lineWidth=Math.min(3.25,145/q);g.strokeStyle='#9b5905';g.stroke();
    g.lineWidth=Math.min(2.05,92/q);g.strokeStyle='#ffca0c';g.stroke();
    g.restore();
  }
  function callout(label,xEnd,yy,c){
    const left=158;
    text(g,label,left,yy,c,23,'right',700);
    line(g,left+10,yy,xEnd,yy,c,2);
  }
  if(labels&&s.running&&q<=10){
    if(spring){
      // Strain has the sign of cos(nπs) cos(ωt), not of displacement.
      if(Math.abs(a.cos)>.13) {
        const start=q>=3?1:0;
        for(const i of [start,start+1]){
          if(i>q)continue;
          const f=i/q,compressed=(i%2?-1:1)*a.cos<0;
          const label=t(compressed?['Vùng nén','Compression']:['Vùng giãn','Stretch']);
          const yy=yAt(f===0?.04:f===1?.96:f);
          const c=compressed?teal:orange;
          callout(label,axis-25,yy,c);dot(g,axis-25,yy,5.6,c);
        }
      }
    }else{
      const f=.5/q;
      if(f<=1){
        callout(t(['Bụng sóng','Antinode']),x(f)-4,y(f),orange);
        dot(g,x(f),y(f),4.3,'#ff851d');
      }
      callout(t(['Nút sóng','Node']),axis-3,yAt(q<1?0:1/q),blue);
    }
    for(let i=0;i<a.nodes;i++)dot(g,axis,yAt(i/q),spring?6.4:3.7,highlight);
  }
  if(s.probe){
    const px=x(fraction),py=y(fraction);
    line(g,px+9,py,316,yAt(fraction),'#c06608',2,[5,3]);
    g.strokeStyle='#ff830c';g.lineWidth=4;g.beginPath();g.arc(px,py,11,0,tau);g.stroke();
    g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
    g.fillStyle='#f7740b';g.beginPath();g.moveTo(317,yAt(fraction));g.lineTo(307,yAt(fraction)-7);
    g.lineTo(307,yAt(fraction)+7);g.fill();
  }
  if(!s.medium)text(g,t(['Dây cũ','Legacy']),82,69,navy,21);
  return s.probe?{x:x(fraction),y:y(fraction)}:null;
}
export function drawGraph(canvas,s,a,en,wide,spatial=false,components=false){
  const g=context(canvas,480,208);
  const start=a.plotStart, span=a.plotSpan, at=x=>start+x*span;
  const limit=graphLimit(a.peak), scale=graphScale(a.peak,wide);
  const zoom=span<1?'×'+fmt(1/span,en):'';
  if(spatial){
    g.fillStyle='#f9fcff';g.fillRect(0,0,480,208);
    text(g,en?'Displacement (cm)':'Li độ u (cm)',11,15,navy,17,'left');
    text(g,en?'Position (cm)':'Vị trí x (cm)',468,15,navy,17,'right');
    if(zoom)text(g,zoom,240,15,blue,17);
    g.translate(0,24);g.scale(1,184/208);
  }else if(zoom)text(g,zoom,254,7,blue,14);
  const X=x=>56+396*x, Y=u=>95-u*scale;
  const color=s.medium==='spring'?teal:blue;
  for(let i=0;i<=16;i++)line(g,X(i/16),15,X(i/16),175,i%4?'#e9eff8':'#c5d8ef');
  for(let i=-4;i<=4;i++)line(g,X(0),Y(i*limit/4),X(1),Y(i*limit/4),i?'#dbe6f7':'#7899bb',i?1:1.6);
  for(let i=0;i<=4;i++)text(g,fmt(s.length*at(i/4),en),X(i/4),193,navy,zoom?15:16);
  for(const n of [-limit,0,limit])text(g,(n>0?'+':'')+fmt(n,en),48,Y(n),navy,16,'right');
  if(!s.part||!s.running)return;
  for(const k of [-1,1]){
    path(g,x=>[X(x),Y(k*a.peak*Math.sin(Math.PI*a.halfWaves*at(x)))],240);
    g.strokeStyle='#85b7db';g.lineWidth=1.7;g.setLineDash([5,4]);g.stroke();g.setLineDash([]);
  }
  if(spatial)return; // GPU draws the signal directly on the calibrated screen.
  if(components)for(const [fn,c] of [[a.incident,'#764ade'],[a.reflected,'#d42c54']]){
    path(g,x=>[X(x),Y(fn(at(x)))],240);g.strokeStyle=c;g.lineWidth=2.4;g.stroke();
  }
  path(g,x=>[X(x),Y(a.u(at(x)))],240);g.strokeStyle=color;g.lineWidth=3.8;g.stroke();
  const first=Math.ceil(a.halfWaves*start-1e-9),last=Math.floor(a.halfWaves*at(1)+1e-9);
  for(let i=first;i<=last;i++){
    dot(g,X((i/a.halfWaves-start)/span),Y(0),4.9,color);
  }
  if(s.probe){
    const x=X((a.fraction-start)/span);
    line(g,x,9,x,174,'#df780c',1.6,[5,4]);dot(g,x,Y(a.u(a.fraction)),7.1,'#ff8211');
  }
}

// Round the displayed range outwards to a hundredth of a centimetre.
// The paper chart and the shader must use exactly the same tick spacing.
function graphLimit(peak){return Math.max(1,Math.ceil(peak*100))/100;}
export function graphScale(peak,wide){return (wide?42:67.2)/graphLimit(peak);}
