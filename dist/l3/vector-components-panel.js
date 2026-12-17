// Printed scale and the data logger are mapped onto their physical surfaces.
const ink='#112f55',blue='#115ee5',green='#007c69',orange='#d84206';
const rad=Math.PI/180;
function tools(g){
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function text(s,x,y,h,c=ink,align='center',width=1750){
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;
    g.font='bold '+h+'px "Be Vietnam Pro",Arial,sans-serif';
    g.fillText(s,x,y,width);
  }
  function line(x,y,u,v,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function arc(x,y,r,start,end,w,c){
    g.beginPath();g.arc(x,y,r,start,end);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  return {text,rect,line,arc,dot};
}
// 16.6 × 13.0 face, local origin at (-2.8, -2.0).
export function dial(g,w,h,en){
  const {text,rect,line,arc}=tools(g);
  g.scale(w/1660,h/1300);
  const paper=g.createLinearGradient(0,0,950,1370);
  paper.addColorStop(0,'#f8fcff');paper.addColorStop(.64,'#eff9ff');paper.addColorStop(1,'#deeffb');
  rect(0,0,1660,1300,paper);
  g.translate(550,850);
  for(let x=-500;x<=1080;x+=25)line(x,-815,x,418,x%100?1:2,x%100?'#d8e9f2':'#bcd5e7');
  for(let y=-800;y<=415;y+=25)line(-516,y,1077,y,y%100?1:2,y%100?'#d8e9f2':'#bcd5e7');
  for(let i=1;i<=3;i++)arc(0,0,i*100,-Math.PI/2,0,2,'#9dbdd8');
  g.save();g.scale(.755,.755);
  for(let a=0;a<=90;a+=15)line(0,0,482*Math.cos(a*rad),-482*Math.sin(a*rad),2,'#9ab9d2');
  for(const [r,d,c] of [[524,87,'#153f72'],[571,6,'#1699dd'],[481,5,'#6fbbe8']])
    arc(0,0,r,-Math.PI/2-.076,.076,d,c);
  for(let i=0;i<=90;i++){
    const x=Math.cos(i*rad),y=-Math.sin(i*rad),long=i%5===0;
    const r=i%15===0?518:long?530:548;
    line(r*x,r*y,565*x,565*y,long?4:2,i%15?'#effaff':'#ffd45c');
    if(i%15===0)text(i+'°',501*x,501*y,36,'#fff');
  }
  g.restore();
  for(const [x,y,c,axis] of [[1,0,blue,'+X'],[0,-1,green,'+Y']]){
    line(-405*x,-405*y,361*x,361*y,4,c);
    line(432*x,432*y,803*x,803*y,5,c);
    for(const sign of [-1,1])line(803*x,803*y,778*x+sign*14*y,778*y+sign*14*x,7,c);
    text(axis,854*x-63*y,777*y+59*x,43,c);
  }
  rect(-504,-788,391,70,'#0b3b74');
  rect(-504,-788,14,70,'#08c6ec');
  text('QUANH LAB',-305,-750,46,'white');
  text('VS–30   /   0 – 30 N',-494,-661,33,'#365877','left');
  line(-498,-619,-150,-619,4,'#9cbcd6');
  text('Fₓ = F cos α',-495,-549,49,blue,'left');
  text('Fᵧ = F sin α',-495,-472,49,green,'left');
  text(en?'FORCE COMPONENTS':'PHÂN TÍCH LỰC',1048,329,42,'#2f5780','right');
  line(469,375,1048,375,7,'#1699dd');
  for(let x=520;x<=1041;x+=14)line(x,375,x,387,3,'#769dbb');
}
export function display(g,w,h,en,p,stage,s){
  const {text,rect,line,dot}=tools(g),tr=(vi,english)=>en?english:vi;
  const fmt=(n,d=3)=>n.toFixed(d).replace('.',en?'.':',');
  g.scale(w/1400,h/1000);
  rect(0,0,1400,1000,'#f5fbff');
  rect(0,0,1400,137,ink);
  if(stage<3){
    text(tr('LẮP DỤNG CỤ','ASSEMBLY'),61,72,67,'#fff','left');
    text((stage+1)+' / 3',1335,72,68,'#8af2dd','right');
    const labels=en?['Spring scale','X load cell','Y load cell']:['Lực kế lò xo','Cảm biến X','Cảm biến Y'];
    labels.forEach((name,i)=>{
      const y=290+i*226,c=[orange,blue,green][i];
      rect(55,y-91,1290,182,i===stage?'#dfecfc':'#fff');
      rect(55,y-91,16,182,c);
      dot(188,y,61,i<stage?'#048264':c);
      text(i<stage?'✓':i+1,188,y,78,'white');
      text(name,312,y,75,i===stage?ink:'#395271','left');
      if(i===stage)text('←',1220,y-4,95,blue);
    });
    text(tr('Chạm dụng cụ theo số','Tap the numbered part'),700,926,60,blue);
    return;
  }
  text('F = '+fmt(p.force,1)+' N',58,73,72,'#ffba67','left');
  text('α = '+p.angle+'°',743,73,72,'white');
  text(s.sampled||s.recorded?tr('ĐÃ ĐỌC','HELD'):tr('ĐO','LIVE'),1340,73,53,'#68f6cf','right');
  const L=186,R=1289,T=212,B=690,max=Math.max(1,p.force);
  const x=a=>L+(R-L)*a/90,y=f=>B-(B-T)*f/max;
  rect(L,T,R-L,B-T,'white');
  for(let i=0;i<=6;i++)line(x(i*15),T,x(i*15),B,3,'#bfd5e4');
  for(let i=0;i<=4;i++)line(L,y(max*i/4),R,y(max*i/4),3,'#bfd5e4');
  for(const a of [0,30,45,60,90])text(a+'°',x(a),752,51,'#274661');
  for(const f of [0,max/2,max])text(fmt(f,2).replace(/[.,]?0+$/,'')||'0',L-22,y(f),48,ink,'right',151);
  line(L,T,L,B,6,ink);line(L,B,R,B,6,ink);
  g.setLineDash([16,12]);line(x(p.angle),T-15,x(p.angle),B+12,7,orange);g.setLineDash([]);
  for(const [fn,c,v] of [[Math.cos,blue,p.fx],[Math.sin,green,p.fy]]){
    g.beginPath();g.lineWidth=13;g.strokeStyle=c;
    for(let i=0;i<=90;i++)g.lineTo(x(i),y(p.force*fn(i*rad)));
    g.stroke();
    const radius=c===blue&&Math.abs(p.fx-p.fy)<1e-8?34:19;
    dot(x(p.angle),y(v),radius+6,'white');dot(x(p.angle),y(v),radius,c);
  }
  rect(0,818,700,182,'#dfedff');rect(700,818,700,182,'#d0f6ec');
  text('Fₓ  '+fmt(p.fx)+' N',350,916,80,blue,'center',630);
  text('Fᵧ  '+fmt(p.fy)+' N',1050,916,80,green,'center',630);
}
