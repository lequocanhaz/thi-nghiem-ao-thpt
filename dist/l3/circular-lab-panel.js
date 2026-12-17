// The screen supplied by instrument() has a 1728 × 1050 pixel drawing surface.
// Distances are the horizontal projection of the rotating mass, never the gate radius.
const navy='#102f53',blue='#075bc6',teal='#00786b',orange='#bf4505',grid='#c4d9eb';
const count=240;
const cosine=Float64Array.from({length:count+1},(_,i)=>Math.cos(4*Math.PI*i/count));

export function drawPanel(g,s,p,en){
  const W=1728,H=1050;
  const tr=(vi,eng)=>en?eng:vi;
  const fmt=(n,places)=>n.toFixed(places).replace('.',en?'.':',');
  function rect(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function dot(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function text(label,x,y,size,color,align='left',maxWidth=W){
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';
    g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.fillText(label,x,y,maxWidth);
  }
  rect(0,0,W,H,'#f9fcff');
  rect(0,0,W,164,navy);

  const parts=[s.arm,s.locked,s.gate!==null];
  const next=parts.indexOf(false);
  if(next!==-1){
    const steps=en?['Fit the rotating arm','Lock the mass','Mount the photogate']:
      ['Lắp tay quay vào trục','Khóa quả nặng','Gắn cổng quang'];
    text(tr('BÀN QUAY','TURNTABLE'),58,87,88,'white');
    text(tr('Lắp ráp','Assembly')+'   '+(next+1)+' / 3',W-55,87,82,'#85ffdb','right');
    text(steps[next],W/2,417,137,navy,'center',W-142);
    rect(344,740,W-688,15,grid);
    parts.forEach((fitted,i)=>{
      const x=344+i*520;
      if(i===next)dot(x,748,141,'#d9ecff');
      dot(x,748,112,fitted?teal:i===next?blue:'#dbe7f2');
      text(fitted?'✓':String(i+1),x,751,105,fitted||i===next?'white':navy,'center');
    });
    return;
  }

  const captured=s.phase==='captured'&&p.pulses===2;
  const missed=s.phase==='missed';
  text(tr('HÌNH CHIẾU','PROJECTION')+'   x(t)',54,86,84,'white','left',986);
  text(tr('Xung','Pulses')+'   '+p.pulses+' / 2',W-53,86,82,missed?'#ffb678':'#85ffdb','right',590);
  text('x (m)',46,248,78,navy);
  if(captured){
    const force=p.force<.001?fmt(p.force*1e6,2)+' µN':fmt(p.force,p.force<.1?4:3)+' N';
    text('F = '+force,W-54,248,85,orange,'right',1240);
  }else{
    text('r = '+fmt(s.radius,2)+' m',W-54,248,85,teal,'right',1240);
  }

  // Normalise to the chosen radius and show two revolutions. The dashed
  // reference is replaced by a solid trace only as the mass actually moves.
  const left=248,right=1556,width=right-left,axis=524,amp=179;
  const X=f=>left+width*f,Y=v=>axis-amp*v;
  for(let i=0;i<=8;i++)rect(X(i/8)-2,Y(1),4,amp*2,grid);
  for(const v of [-1,0,1]){
    rect(left,Y(v)-2,width,v?4:7,v?grid:navy);
    text(v===0?'0':(v<0?'−':'')+fmt(s.radius,2),left-24,Y(v),65,navy,'right',206);
  }
  rect(left-3,Y(1),6,amp*2,navy);
  text('t',right+47,axis,78,navy);
  for(const [i,label] of ['0','T','2T'].entries()){
    text(label,X(i/2),787,75,navy,'center');
    if(i&&i<=p.pulses)rect(X(i/2)-4,Y(1),8,2*amp,teal);
  }
  const phase=Math.min(1,Math.max(0,p.theta/(4*Math.PI)));
  const x=X(phase),y=Y(Math.cos(p.theta));
  g.lineJoin='round';
  g.beginPath();g.moveTo(left,Y(1));
  for(let i=1;i<=count;i++)g.lineTo(X(i/count),Y(cosine[i]));
  g.setLineDash([18,16]);g.strokeStyle='#84acd5';g.lineWidth=9;g.stroke();g.setLineDash([]);
  if(phase>0){
    g.beginPath();g.moveTo(left,Y(1));
    for(let i=1;i<count*phase;i++)g.lineTo(X(i/count),Y(cosine[i]));
    g.lineTo(x,y);g.strokeStyle=blue;g.lineWidth=16;g.stroke();
    if(p.pulses)dot(X(.5),Y(1),20,teal);
  }
  dot(x,y,32,'white');dot(x,y,25,orange);

  // The gate starts occupied. Only the two following passages determine T.
  rect(0,865,W,H-865,missed?'#ffeddf':'#e0f2fb');
  if(missed){
    text(tr('Căn lại cổng quang','Realign the photogate'),W/2,962,96,orange,'center',W-108);
  }else if(captured){
    text('T = '+fmt(p.period,3)+' s',52,962,90,blue,'left',741);
    text('ω = '+fmt(p.omega,p.omega<.1?4:2)+' rad/s',W-52,962,88,teal,'right',825);
  }else{
    text('t = '+fmt(p.t,3)+' s',52,962,86,blue,'left',756);
    text('v = '+fmt(s.v,2)+' m/s',W-52,962,86,teal,'right',818);
  }
}
