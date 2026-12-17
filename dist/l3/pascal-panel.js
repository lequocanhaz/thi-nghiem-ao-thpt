// Printed instrument faces. The pressure scale follows the selected full load.
const ink='#153750',aqua='#0873bf',rust='#be4c06',mint='#006b61';
const pi=Math.PI;
export const turn=pi*1.5;
export const zero=pi*.75;
export function gaugeMax(pressure){
 const power=10**Math.floor(Math.log10(Math.max(1,pressure)));
 return [1,2,5,10].find(n=>power*n>=pressure)*power;
}
function tools(g){
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function line(x,y,b,d,c=ink,w=3){
  g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(b,d);g.stroke();
 }
 function text(s,x,y,h,c=ink,w=1200,align='center'){
  g.font='bold '+h+'px "Be Vietnam Pro",Arial,sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
 }
 return {box,line,text};
}
export function dial(g,W,H,max){
 const {line,text}=tools(g);
 g.translate(W/2,H/2);g.scale(W/1200,H/1200);
 g.beginPath();g.arc(0,0,597,0,2*pi);
 const shade=g.createRadialGradient(40,-90,280,10,0,610);
 shade.addColorStop(0,'white');shade.addColorStop(.9,'#f0f9ff');shade.addColorStop(1,'#bbd8e8');
 g.fillStyle=shade;g.fill();
 g.lineWidth=16;
 for(const [color,lo,hi] of [['#2797ea',0,.78],['#ff9d18',.78,.9],['#fa5133',.9,1]]){
   g.beginPath();g.strokeStyle=color;g.arc(0,0,548,zero+lo*turn,zero+hi*turn);g.stroke();
 }
 for(let i=0;i<=100;i++){
   const a=zero+i*turn/100,x=Math.cos(a),y=Math.sin(a);
   const r=i%10===0?447:i%5===0?476:503;
   line(r*x,r*y,530*x,530*y,ink,i%10===0?9:i%5===0?6:3.5);
   if(i%10===0)text(+(i*max/100).toFixed(2),379*x,379*y,67,ink,157);
 }
 text('kPa',0,153,80,aqua);
 text('QUANH LAB',0,260,47,ink,350);
 text('P   /   01',0,336,36,'#587492');
}
export function rule(g,w,h,left){
 const {box,line,text}=tools(g);
 box(0,0,w,h,'#f5fbff');
 const c=left?aqua:rust;
 for(let i=0;i<=90;i++){
   const y=(.087+.826*(left?i:90-i)/90)*h;
   const n=i%10===0?.446:i%5===0?.32:.18;
   line(left?w:0,y,left?w*(1-n):w*n,y,c,i%10===0?6:i%5===0?4:2);
   if(i%10===0)text(i,w*(left?.257:.747),y,w*.39,ink,w*.44);
 }
 text('mm',w*.5,h*.031,w*.33,c,w*.855);
}
export function display(g,w,h,p,en,state){
 const {box,line,text}=tools(g);
 const tr=(vi,eng)=>en?eng:vi;
 const fmt=v=>String(+v.toFixed(3)).replace('.',en?'.':',');
 const ratio=p.largeAreaCm2/p.smallAreaCm2,available=state.gauge&&state.filled;
 g.scale(w/1200,h/1360);
 box(0,0,1200,1360,'#fcfeff');
 box(0,0,1200,171,state.sampled?'#b1f6db':'#d4efff');
 text(state.sampled?tr('Đã đọc đồng hồ','Reading captured'):tr('Máy ép thủy lực','Hydraulic press'),600,88,88,ink,1120);
 const dash='—';
 for(let i=0;i<2;i++){
  const c=i?rust:aqua,x=i?887:312;
  box(x-273,201,546,258,i?'#ffeed7':'#e1f4ff');
  text(i?tr('F₂  ·  Lực nâng','F₂  ·  Output'):tr('F₁  ·  Lực ép','F₁  ·  Input'),x,262,63,c,514);
  text(available?fmt(i?p.outputForceN:p.inputForceN)+' N':dash,x,371,99,c,505);
 }
 // F2 versus F1 for the fitted pair. The dot follows the applied force.
 const dx=893,dy=347,x0=203,y0=947;
 const max=Math.max(30,Math.ceil(state.force/400)*30);
 text('F₂ (N)',45,540,56,ink,165,'left');
 for(let i=0;i<=3;i++){
  const x=x0+dx*i/3,y=y0-dy*i/3;
  line(x,y0,x,y0-dy,'#cae2f2',4);line(x0,y,x0+dx,y,'#cae2f2',4);
  text(fmt(max*i/3),x,y0+49,50,aqua,187);
  text(fmt(max*i/3*ratio),x0-23,y,50,rust,163,'right');
 }
 text('F₁ (N)',1161,y0+112,54,ink,161,'right');
 line(x0,y0,x0+dx+26,y0,ink,7);line(x0,y0,x0,y0-dy-24,ink,7);
 line(x0,y0,x0+dx,y0-dy,'#009c99',11);
 text('F₂ = '+fmt(ratio)+' × F₁',733,530,63,mint,805);
 if(available){
  const t=p.inputForceN/max,x=x0+t*dx,y=y0-t*dy;
  g.setLineDash([14,12]);line(x,y,x,y0,'#e56b13',6);line(x0,y,x,y,'#e56b13',6);g.setLineDash([]);
  g.beginPath();g.arc(x,y,24,0,2*pi);g.fillStyle='#fb6018';g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.stroke();
 }
 box(0,1100,1200,260,'#e3f7f5');
 text('p = '+(available?fmt(p.pressureKPa)+' kPa':dash),600,1173,80,mint,1104);
 text('↓ '+(available?fmt(p.inputStrokeMm):dash)+' mm',303,1284,67,aqua,548);
 text('↑ '+(available?fmt(p.outputStrokeMm):dash)+' mm',897,1284,67,rust,548);
}
