const ink='#213b50',cool='#1169a5',orange='#ae4609',green='#007255';
const pi=Math.PI,rad=pi/180;
function tool(g){
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function line(x,y,u,v,c=ink,w=3){
  g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function text(s,x,y,h,c=ink,w=1450,align='center'){
  g.font='bold '+h+'px "Be Vietnam Pro",Arial,sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
 }
 return {box,line,text};
}
export function ruler(g,w,h){
 const {box,text,line}=tool(g);
 box(0,0,w,h,'#f8fcff');
 const start=w*.5,pitch=w/8.8;
 for(let i=-132;i<=132;i++){
  const x=start+i*pitch/30,c=i<0?cool:orange;
  const tick=i%10===0?.337:i%5===0?.238:.143;
  line(x,0,x,h*tick,c,i%10?2:5);
  if(i!==0&&i%30===0)text(Math.abs(i),x,h*.671,h*.584,c,pitch*.891);
 }
 for(const dir of [-1,1])text('cm',start+dir*pitch*4.285,h*.455,h*.28,ink,pitch*.192);
}
export function inclinometer(g,w,h){
 const {text,line}=tool(g);
 const R=w*.493;
 g.translate(w/2,h*.975);
 g.beginPath();g.moveTo(0,0);g.arc(0,0,R,-pi,0);g.closePath();
 g.fillStyle='#f9fdff';g.fill();g.strokeStyle='#35a5f5';g.lineWidth=16;g.stroke();
 // The pointer sweeps the same ±12° as the beam, with its zero vertical.
 for(let i=-60;i<=60;i+=2){
  const a=i*rad,c=i===0?green:Math.abs(i)===12?orange:cool;
  const k=i%6===0?.815:.923;
  line(R*k*Math.sin(a),-R*k*Math.cos(a),R*.984*Math.sin(a),-R*.984*Math.cos(a),c,i%6===0?9:4);
 }
 for(const d of [-36,-24,-12,0,12,24,36]){
  const a=d*rad;
  text(Math.abs(d)+'°',.723*R*Math.sin(a),-.723*R*Math.cos(a),R*.099,d===0?green:ink,R*.144);
 }
}
export function monitor(g,w,h,p,stage,en){
 const {box,text,line}=tool(g);
 const tr=(v,e)=>en?e:v,fmt=(x,n=3)=>Math.abs(x).toFixed(n).replace('.',en?'.':',');
 const waiting=stage==='flying',still=stage==='rest',equal=p.balanced&&p.loaded;
 g.scale(w/1320,h/1240);
 box(0,0,1320,1240,'#fbfdff');
 const head=g.createLinearGradient(0,0,1320,80);
 head.addColorStop(0,equal&&still?'#79ebc1':'#92d7ff');head.addColorStop(1,equal&&still?'#dcfff0':'#e2f5ff');
 box(0,0,1320,198,head);
 const status=!still?tr('Đang chuyển động','In motion'):!p.loaded?tr('Chưa treo quả cân','No weights'):
  equal?tr('Cân bằng','Balanced'):p.netNm>0?tr('Trái hạ xuống','Left down'):tr('Phải hạ xuống','Right down');
 text(status,660,103,106,equal&&still?green:ink,1218);
 text(tr('Moment lực','Moment')+' (N·m)',660,281,69,ink);
 const max=Math.max(.001,p.leftNm,-p.rightNm);
 const sides=[[p.leftNm,p.leftKg,cool,'#2199f6',tr('TRÁI','LEFT')],[-p.rightNm,p.rightKg,orange,'#ff902d',tr('PHẢI','RIGHT')]];
 sides.forEach(([mag,mass,color,shade,name],i)=>{
  const y=413+i*274;
  text(name,68,y,75,color,360,'left');
  text(waiting?'…':(mag>0?(i?'−':'+'):'')+fmt(mag),1252,y,92,color,444,'right');
  box(70,y+76,1180,74,'#e3f0f7');
  if(!waiting)box(70,y+76,1180*mag/max,74,shade);
  for(let j=1;j<=9;j++)line(70+j*118,y+78,70+j*118,y+148,'#ffffff8c',4);
  text(waiting?'':fmt(mass,1)+' kg',578,y+2,64,ink,302);
 });
 box(0,919,1320,321,equal&&still?'#dcfbef':'#edf6ff');
 text('ΣM = '+(waiting?'…':(p.netNm<0?'−':'')+fmt(p.netNm))+' N·m',660,1015,91,equal&&still?green:ink,1234);
 text(!p.loaded&&still?tr('Chọn quả cân rồi chạm móc','Choose a weight, then tap a hook'):
  tr('Trái (+)     •     Phải (−)','Left (+)     •     Right (−)'),660,1157,62,ink,1218);
}
