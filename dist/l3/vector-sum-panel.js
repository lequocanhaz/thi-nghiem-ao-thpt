// The table is rotated towards the student so both hangers can be seen at 90°.
const ink='#0f3054',purple='#7929c9',blue='#005ac2',orange='#c84805',teal='#007463';
const rad=Math.PI/180;
export const zero=-135;

function tools(g){
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function text(s,x,y,h,c=ink,align='center',width=1650){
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
export function dial(g,w){
 const {text,rect,line,arc}=tools(g),tau=Math.PI*2;
 g.translate(w/2,w/2);g.scale(w/2400,w/2400);
 const satin=g.createRadialGradient(-350,-400,30,0,0,1200);
 satin.addColorStop(0,'#fff');satin.addColorStop(1,'#d6edf9');
 rect(-1200,-1200,2400,2400,satin);
 for(let i=1;i<=8;i++)arc(0,0,116*i,0,tau,i%2===0?3:2,i%2===0?'#8dbbd7':'#b6d4e7');
 arc(0,0,1077,0,tau,224,ink);
 arc(0,0,1189,0,tau,19,'#31c4fa');
 arc(0,0,956,0,tau,8,'#0d81cd');
 for(let i=0;i<360;i++){
  const x=Math.cos((zero+i)*rad),y=-Math.sin((zero+i)*rad);
  if(!(i%15))line(0,0,x*951,y*951,i%90?2:5,i%90?'#9ec4df':'#6997b4');
  const major=!(i%15),minor=!(i%5),l=major?1078:minor?1104:1143;
  line(x*l,y*l,x*1179,y*1179,major?7:minor?5:2.7,major?'#ffcd58':'#e0f7ff');
  if(major)text(i+'°',x*1022,y*1022,i%30?47:57,i%30?'#cdeaff':'#fff');
 }
 for(const [angle,c] of [[0,orange],[90,blue],[180,blue],[270,teal]]){
  const a=(zero+angle)*rad;
  arc(0,0,932,-a-.064,-a+.064,26,c);
 }
 arc(0,0,103,0,tau,6,ink);
 arc(0,0,144,0,tau,4,'#3182ba');
}
export function logger(g,w,h,en,p,n,s){
 const {text,rect,line,dot}=tools(g),tr=(vi,english)=>en?english:vi;
 const fmt=(v,d=1)=>Number(v).toFixed(d).replace('.',en?'.':',');
 g.scale(w/1440,h/1020);
 rect(0,0,1440,1020,'#f5fbff');
 rect(0,0,1440,146,ink);
 if(n<4){
  text(tr('LẮP BÀN LỰC','FORCE TABLE'),55,76,69,'#fff','left');
  text((n+1)+' / 4',1368,76,74,'#87ffe4','right');
  const titles=en?['Centre ring','Pulley A','Pulley B','Force sensor C']:['Vòng tâm','Ròng rọc A','Ròng rọc B','Cảm biến C'];
  titles.forEach((v,i)=>{
   const y=272+183*i,c=[ink,orange,blue,teal][i];
   rect(60,y-74,1320,148,i===n?'#dbeeff':'#fff');rect(60,y-74,14,148,c);
   dot(190,y,54,i<n?teal:c);text(i<n?'✓':i+1,190,y,66,'white');
   text(v,302,y,72,i===n?ink:'#3a5876','left');
   if(i===n)text('←',1240,y,104,c);
  });
  text(tr('Chạm vào dụng cụ theo thứ tự','Tap the parts in order'),720,956,55,blue);
  return;
 }
 text('R = '+fmt(p.result,3)+' N',52,77,75,'white','left');
 text('α = '+p.angle+'°',1394,77,76,'#ffdb72','right');
 const L=166,H=1308,B=684,T=229,top=Math.max(1,p.a+p.b);
 const x=v=>L+(H-L)*v/180,y=v=>B-(B-T)*v/top;
 rect(L,T,H-L,B-T,'white');
 for(let a=0;a<=180;a+=30){
  line(x(a),T,x(a),B,3,'#c3d9e9');
  text(a+'°',x(a),741,48,ink);
 }
 for(let i=0;i<=4;i++)line(L,y(top*i/4),H,y(top*i/4),3,'#c3d9e9');
 for(let i=0;i<=2;i++)text(fmt(top*i/2,2).replace(/[.,]?0+$/,'')||'0',140,y(top*i/2),47,ink,'right',128);
 line(L,T,L,B,5,ink);line(L,B,H,B,5,ink);
 g.beginPath();g.strokeStyle=purple;g.lineWidth=13;g.lineCap='round';
 for(let a=0;a<=180;a++)g.lineTo(x(a),y(Math.hypot(p.a+p.b*Math.cos(a*rad),p.b*Math.sin(a*rad))));
 g.stroke();
 const px=x(p.angle),py=y(p.result);
 g.setLineDash([17,13]);line(px,py,px,B,7,purple);line(L,py,px,py,7,purple);g.setLineDash([]);
 dot(px,py,29,'#fff');dot(px,py,21,purple);
 rect(0,806,1440,214,p.balanced?'#d1faee':'#fff0d8');
 const accent=p.balanced?teal:'#a13b00';
 text('C = '+fmt(p.c,2)+' N',56,875,63,accent,'left',658);
 text('β = '+fmt(p.beta,1)+'°',56,958,60,ink,'left',658);
 text(p.balanced?(s.sampled||s.recorded?tr('ĐÃ ĐỌC','HELD'):tr('CÂN BẰNG','BALANCED')):tr('LỆCH TÂM','OFF CENTRE'),1380,879,68,accent,'right',629);
 text(tr('Lệch ','Error ')+fmt(p.error,3)+' N',1380,958,54,ink,'right',650);
}
