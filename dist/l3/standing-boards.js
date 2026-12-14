/** Printed surfaces only. The classroom supplies the frames and lighting. */
export function boardPrint(kind,english=false){
  const board=kind==='board',optics=kind==='light';
  const canvas=document.createElement('canvas');
  const W=canvas.width=board?1536:480,H=canvas.height=board?608:720;
  const g=canvas.getContext('2d');
  const ink='#24466a',blue='#1766a5',cyan='#12899b',red='#c45239',axis='#8299ac';
  g.lineCap=g.lineJoin='round';
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function draw(c,w,fill,dash=[]){
    if(fill){g.fillStyle=fill;g.fill();}
    g.setLineDash(dash);g.strokeStyle=c;g.lineWidth=w;g.stroke();g.setLineDash([]);
  }
  function line(points,c=ink,w=5,dash=[],fill){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    draw(c,w,fill,dash);
  }
  function arc(x,y,r,from,to,c,w=4,dash=[],fill){
    g.beginPath();g.arc(x,y,r,from,to);draw(c,w,fill,dash);
  }
  const dot=(x,y,r,c,fill=c)=>arc(x,y,r,0,2*Math.PI,c,3,[],fill);
  function arrow(x,y,X,Y,c=ink,w=4){
    line([x,y,X,Y],c,w);
    g.save();g.translate(X,Y);g.rotate(Math.atan2(Y-y,X-x));
    line([-12,-6,0,0,-12,6],c,w);g.restore();
  }
  function text(s,x,y,size=30,c=ink,bold=false){
    g.font=(bold?'700 ':'italic ')+size+'px '+(bold?'"Be Vietnam Pro", Arial, sans-serif':'Georgia, serif');
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y);
  }
  rect(0,0,W,H,board?'#fffef8':'#fcfdff');
  if(board){
    // Pendulum at a turning point. Positive canvas y points down.
    const a=.55,L=226,x=217+L*Math.sin(a),y=100+L*Math.cos(a);
    for(let i=0;i<8;i++)line([161+15*i,99,173+15*i,84],axis,3);
    line([151,100,283,100]);
    line([217,100,217,355],axis,3,[12,11]);
    arc(217,100,L,Math.PI/2-a,Math.PI/2+a,blue,4,[10,11]);
    arc(217,100,70,Math.PI/2-a,Math.PI/2,red);
    line([217,100,x,y]);dot(217,100,6,ink);dot(x,y,17,blue);
    arrow(x,y+17,x,y+94,red);
    text('θ',245,198,33,red);text('ℓ',299,196,36);text('mg',x+39,y+75,27,red);
    text('T ≈ 2π √(ℓ/g)',232,444,40,blue);

    // Refract a single incident ray at both faces of a 60-degree prism.
    const t=Math.PI/6,m=Math.tan(t),y0=223,h=138;
    const entry=760-(y0-88)*m;
    line([760,88,760-h,88+h/m,760+h,88+h/m,760,88],blue,5,[],'#eaf6fa');
    const rayX=504,rayY=y0+(entry-rayX)*Math.tan(Math.PI/10);
    line([rayX,rayY,entry,y0],ink,9);line([rayX,rayY,entry,y0],'#ffdb68',5);
    ['#ce3b34','#ea7a23','#dbb42a','#38a564','#288aca','#4856a8','#873db0'].forEach((color,i)=>{
      const n=1.48+.02*i, r=t-Math.asin(Math.sin(t+Math.PI/10)/n);
      const dx=2*(760-entry)/(1-m*Math.tan(r)),X=entry+dx,Y=y0+dx*Math.tan(r);
      const out=Math.asin(n*Math.sin(t+r))-t;
      line([entry,y0,X,Y,999,Y+(999-X)*Math.tan(out)],color,4);
    });
    text('n₁ sin i = n₂ sin r',760,444,37,blue);

    // Open switch, battery and resistor in series.
    line([1204,134,1110,134,1110,335,1248,335]);
    line([1290,134,1422,134,1422,335,1270,335]);
    line([1204,134,1277,95],blue,6);
    for(const X of [1204,1290])dot(X,134,7,ink,'#fffef8');
    line([1248,300,1248,370],ink,6);line([1270,316,1270,354],ink,8);
    line([1403,182,1441,182,1441,286,1403,286,1403,182],ink,5,[],'#fffef8');
    text('+',1220,305,30,red);text('−',1298,305);text('R',1370,235,35);
    text('U',1192,444,40,blue);text('R',1213,458,23,blue);text('= R I',1288,444,40,blue);
    return canvas;
  }

  // Blue series header, graph paper and two figures on each teaching chart.
  rect(0,0,W,108,'#145394');rect(0,104,W,6,'#40b7ce');
  const title=optics?(english?'OPTICS':'QUANG HỌC'):(english?'MECHANICS':'CƠ HỌC');
  text(title,240,55,47,'#ffffff',true);
  for(let x=40;x<460;x+=20)rect(x,142,1,530,'#e7f1f9');
  for(let y=152;y<=672;y+=20)rect(34,y,414,1,'#e7f1f9');
  rect(34,400,412,2,'#b6d5eb');rect(0,702,480,18,blue);
  if(optics){
    // For the same object, construct the real and virtual images.
    for(const sign of [1,-1]){
      const Y=sign>0?264:546,F=sign*75,D=150,d=F*D/(D-F);
      line([38,Y,442,Y],axis,3,[9,6]);
      for(const X of [165,315])dot(X,Y,4,blue);
      text('F',240-F,Y+25,22);
      g.beginPath();g.moveTo(227,Y-98);
      g.quadraticCurveTo(227-sign*30,Y,227,Y+98);g.lineTo(253,Y+98);
      g.quadraticCurveTo(253+sign*30,Y,253,Y-98);g.closePath();
      draw(blue,3,'#c7ebf7');
      arrow(90,Y,90,Y-55,ink);
      line([90,Y-55,240,Y-55,240+sign*d,Y-55+55*sign*d/F],red,3);
      if(sign<0)line([240,Y-55,240+d,Y+55*d/D],red,3,[5,5]);
      line([90,Y-55,390,Y+55],cyan,3);
      arrow(240+d,Y,240+d,Y+55*d/D,blue);
    }
  }else{
    arrow(66,348,434,348);arrow(66,348,66,150);
    g.beginPath();g.moveTo(66,348);g.quadraticCurveTo(232,32,398,348);
    draw(blue,5);
    for(let i=0;i<=6;i++)dot(66+i*332/6,348-632*(i/6)*(1-i/6),7,blue);
    arrow(232,200,232,272,red);text('g',257,244,28,red);
    text('y',43,160,24);text('x',427,373,24);
    arrow(66,524,434,524);arrow(66,622,66,434);
    line([66,458,398,590],cyan,5);

    text('vᵧ',39,447,25);text('0',45,524,21);text('t',432,548,25);
    text('vᵧ = v₀ᵧ − gt',240,664,29,blue);
  }
  return canvas;
}
