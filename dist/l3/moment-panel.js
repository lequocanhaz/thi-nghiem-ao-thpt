const ink='#203944',blue='#116aa9',violet='#7839c7',orange='#bd4a00',green='#007862';
const rad=Math.PI/180;
function pen(g){
 function text(s,x,y,h,c=ink,w=1850,align='center'){
  g.font='bold '+h+'px "Be Vietnam Pro",Arial,sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
 }
 function blob(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 function line(x,y,u,v,c,width=2){
  g.beginPath();g.strokeStyle=c;g.lineWidth=width;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 return {text,blob,line,rect};
}

export function board(g,w,h){
 const {line,rect}=pen(g),a=g.createLinearGradient(0,0,w,h);
 a.addColorStop(0,'#fcfeff');a.addColorStop(.6,'#f0faff');a.addColorStop(1,'#e1f4ff');
 rect(0,0,w,h,a);
 const pitch=w/47;
 for(let j=0;j<48;j++){
  const x=j*pitch,c=j%4?'#dbeef8':'#c0e2f3';
  line(x,0,x,h,c,1.5);line(0,x,w,x,c,1.5);
 }
}
export function graduation(g,w,h,en){
 const {rect,text,line}=pen(g);
 rect(0,0,w,h,'#f6fcff');
 for(let i=0;i<=60;i++){
  const x=w*i/60;
  line(x,0,x,h*(i%10===0?.43:i%5===0?.34:.2),i%10?ink:blue,i%10?3:7);
  if(i&&i%5===0){
   const major=i%10===0;
   text((i/20).toString().replace('.',en?'.':','),Math.min(x,w-40),h*.775,h*(major?.434:.391),major?blue:ink,w/14);
  }
 }
}
export function quadrant(g,w,h){
 const {line,text}=pen(g),r=w*.96;
 g.translate(.016*w,.984*h);
 g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-Math.PI/2,0);g.closePath();
 g.fillStyle='#ffffffc8';g.fill();g.strokeStyle='#3e9edb';g.lineWidth=9;g.stroke();
 for(let n=0;n<=90;n++){
  const co=Math.cos(n*rad),si=-Math.sin(n*rad),l=n%5?.95:n%15?.9:.845;
  line(r*l*co,r*l*si,r*co,r*si,n%15?ink:orange,n%5?2:6);
  if(n%15===0&&n>0&&n<90)text(n+'°',r*.706*co,r*.706*si,.121*r,ink,.258*r);
 }
}
export function springScale(g,w,h){
 const {rect,line,text}=pen(g);rect(0,0,w,h,'#fff9e7');
 for(let i=0;i<=30;i++){
  const x=w*(.921-.842*i/30);
  line(x,0,x,i%5?h*.19:h*.315,ink,i%5?2:4);
  if(i%5===0)text(i,x,h*.683,h*.52,ink,w*.118);
 }
}
export function logger(g,w,h,en,p,n,s){
 const {text,line,blob,rect}=pen(g),tr=(v,e)=>en?e:v;
 const fmt=(v,k=3)=>v.toFixed(k).replace('.',en?'.':',');
 g.scale(w/1200,h/1240);
 rect(0,0,1200,1240,'#ffffff');
 const sky=g.createLinearGradient(0,0,1200,0);
 sky.addColorStop(0,'#91d8ff');sky.addColorStop(1,'#dcf2ff');
 rect(0,0,1200,177,sky);
 if(n<3){
  text(tr('LẮP DỤNG CỤ','ASSEMBLY'),67,92,79,ink,825,'left');
  text((n+1)+' / 3',1024,92,82,blue);
  const names=en?['Lever arm','Spring scale','Torque sensor']:['Thanh đòn','Lực kế lò xo','Đầu đo moment'];
  names.forEach((v,i)=>{
   const y=356+259*i;
   rect(47,y-109,1106,214,n===i?'#fff1cf':i<n?'#dbfaf0':'#eef8ff');
   blob(170,y,69,n===i?'#ffac38':i<n?'#36e2af':'#9ddaff');
   text(i<n?'✓':i+1,170,y,82);
   text(v,301,y,82,ink,805,'left');
  });
  text(tr('Chạm theo thứ tự trên khay','Tap the parts in order'),600,1114,63,blue,1110);return;
 }
 text('M = '+fmt(p.moment)+' N·m',600,92,102,violet,1095);
 const max=p.force*p.distance,x=a=>146+992*a/90,y=m=>759-450*m/(max||1);
 text('M (N·m)',60,238,53,ink,370,'left');text('α = '+p.angle+'°',1134,238,60,orange,468,'right');
 for(let i=0;i<=6;i++){
  const a=i*15;
  line(x(a),307,x(a),759,'#bcd9ec',3);text(a+'°',x(a),818,48,ink,110);
 }
 for(let i=0;i<=4;i++){
  const value=(max||1)*i/4;
  line(146,y(value),1138,y(value),'#bcd9ec',3);
  if(i%2===0)text(fmt(value).replace(/[.,]?0+$/,'')||'0',126,y(value),48,ink,119,'right');
 }
 line(146,302,146,759,ink,5);line(146,759,1143,759,ink,5);
 g.beginPath();g.lineWidth=13;g.strokeStyle=violet;
 for(let a=0;a<=90;a++)g.lineTo(x(a),y(max*Math.sin(a*rad)));
 g.stroke();
 const xx=x(p.angle),yy=y(p.moment);
 g.setLineDash([15,10]);line(xx,yy,146,yy,orange,6);line(xx,yy,xx,759,orange,6);g.setLineDash([]);
 blob(xx,yy,27,'white');blob(xx,yy,20,orange);
 rect(0,890,1200,350,'#e4f6ff');
 text('d = '+fmt(p.arm)+' m',55,962,75,green,891,'left');
 text('F⊥ = '+fmt(p.perpendicular)+' N',55,1069,72,orange,980,'left');
 text(s.sampled||s.recorded?tr('ĐÃ ĐỌC','HELD'):tr('ĐANG ĐO','LIVE'),1137,1173,54,blue,415,'right');
 text('M = F × d',55,1174,67,violet,561,'left');
}
