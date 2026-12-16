// Keep signs and decimal separators identical on the bench and in the controls.
export function fmt(n,en=false,d=2){
 const rounded=Math.sign(n)*Math.round((Math.abs(n)+1e-12)*10**d)/10**d;
 const fixed=rounded.toFixed(d).replace('-','−');
 return en?fixed:fixed.replace('.',',');
}
export const sign=(n,en=false,d=3)=>(n>=.5*10**-d?'+':'')+fmt(n,en,d);

export function drawPanel(g,w,h,step,p,t,en=false){
 const tr=(vi,english)=>en?english:vi;
 g.save();
 g.scale(w/2400,h/1208);
 try{renderPanel(g,2400,1208,step,p,t,en,tr)}
 finally{g.restore()}
}
function renderPanel(g,w,h,step,p,t,en,tr){
 const ready=step===5&&p.valid,hit=ready&&t>=p.tHit;
 const navy='#102d51',dim='#385d80',red='#df370f',blue='#005bea',green='#007761',rule='#c2daef';
 const fill=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
 function txt(s,x,y,z,c=navy,a='left',weight=660){
  g.textAlign=a;g.textBaseline='middle';g.fillStyle=c;g.font=weight+' '+z+'px "Be Vietnam Pro",Arial,sans-serif';g.fillText(s,x,y)
 }
 function line(x,y,X,Y,c,d=5){
  g.strokeStyle=c;g.lineWidth=d;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 if(step!==5){
  const back=g.createLinearGradient(0,0,w,h);
  back.addColorStop(0,'#062046');back.addColorStop(1,'#085679');
  fill(0,0,w,h,back);
  for(let i=0;i<w;i+=99)line(i,0,i,h,'#ffffff0b',3);
  for(let i=0;i<h;i+=99)line(0,i,w,i,'#ffffff0b',3);
  txt('QUANH LAB',110,146,84,'#93edff','left',840);
  txt(tr('LẮP DỤNG CỤ','ASSEMBLY')+'     '+(step+1)+' / 5',w-110,145,70,'#e3f5ff','right');
  const msg=en
    ?['Set the rail on both feet','Fit cart A on the left','Fit cart B on the right','Attach both bumpers','Dock the receiver']
    :['Đặt ray lên hai chân đỡ','Đặt xe A bên trái','Đặt xe B bên phải','Gắn hai đầu đệm','Đặt bộ thu lên đế'];
  txt(msg[step],w/2,365,122,'white','center',730);
  const round=(x,y,a,b,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,a,b,r);g.fill()};
  for(let i=0;i<2;i++){
   const sel=i+1<=step,xx=i?1622:782,sgn=i?-1:1,col=i?'#1693ff':'#ff602e';
   if(i+1===step){g.save();g.shadowBlur=80;g.shadowColor=col}
   round(xx-225,573,450,196,37,sel?col:'#5487a0');
   round(xx-184,544,368,35,13,sel?'#e4f3ff':'#9ab8c6');
   if(i+1===step)g.restore();
   txt(i?'B':'A',xx,663,98,'white','center',870);
   for(const b of [-1,1]){
    round(xx+133*b-61,696,122,122,61,'#051e3d');
    round(xx+133*b-36,721,72,72,36,'#c6e8fd')
   }
   round(xx+(i?-263:222),604,41,100,12,step>=3?'#ffca61':'#6392ac');
   round(i?1807:406,862,187,68,18,'#96c1dc')
  }
  round(285,817,1830,57,15,step?'#d4f0ff':'#ffc55e');
  for(let i=0;i<5;i++)round(124+i*434,1062,406,27,12,i===step?'#ffbe53':i<step?'#4be4bb':'#417693');
  return
 }
 const hdr=g.createLinearGradient(0,0,w,0);
 hdr.addColorStop(0,'#063788');hdr.addColorStop(.59,'#0054ae');hdr.addColorStop(1,'#006c89');
 fill(0,0,w,h,'#fcfdff');fill(0,0,w,197,hdr);
 fill(0,194,w,10,'#23caf0');
 txt(tr('ĐỘNG LƯỢNG','MOMENTUM'),76,103,88,'#fff','left',830);
 txt('kg·m/s',879,107,73,'#c0e7ff','left',570);
 const status=hit?tr('SAU VA CHẠM','AFTER IMPACT'):tr('TRƯỚC VA CHẠM','BEFORE IMPACT');
 txt(ready?status:tr('KIỂM TRA','CHECK SETUP'),2326,102,76,'#bcffea','right',790);
 const X=1280;
 line(X,236,X,987,rule);
 txt(tr('Xe','Cart'),76,301,71,dim);txt(tr('Trước','Before'),571,301,75,dim,'center');txt(tr('Sau','After'),1000,301,75,dim,'center');
 line(67,385,1211,385,rule);
 fill(38,780,1197,190,'#d6f9f0');fill(38,780,16,190,'#02b493');
 for(const [i,key,name,col] of [[0,'p1','A',red],[1,'p2','B',blue],[2,'p',tr('Tổng','Total'),green]]){
   const y=485+i*195;
   if(i<2){fill(79,y-50,103,104,col);txt(name,130,y+4,80,'white','center',820)}
   else txt(name,77,y,88,col);
   txt(ready?sign(p.before[key],en):'—',571,y,102,col,'center',760);
   txt(hit?sign(p.after[key],en):'—',1000,y,102,col,'center',760)
 }
 const a=1462,b=2306,top=398,end=878,mid=638;
 txt('v (m/s)',1345,296,73);
 line(1869,295,1947,295,red,16);txt('A',1980,298,73,red);
 line(2125,295,2203,295,blue,16);txt('B',2236,298,73,blue);
 const initial=ready&&p.at(0);
 const vmax=ready?Math.max(1,Math.ceil(Math.max(Math.abs(initial.v1),Math.abs(initial.v2),Math.abs(p.v1),Math.abs(p.v2)))):1;
 for(let i=0;i<5;i++){
  const r=top+i*(end-top)/4,x=a+i*(b-a)/4;
  line(a,r,b,r,rule,4);line(x,top,x,end,rule,4);
  if(i%2===0)txt(String(vmax*(1-i/2)).replace('-','−'),a-27,r,62,dim,'right')
 }
 line(a,top,a,end,dim);line(a,mid,b,mid,dim);txt('t (s)',b+6,950,67,navy,'right');
 if(ready){
  const X=t=>a+(b-a)*t/p.duration,Y=v=>mid-v*240/vmax;
  const x=X(p.tHit),stop=X(t);
  g.save();g.setLineDash([19,17]);line(x,top,x,end,'#f07d0d',7);g.restore();
  txt(fmt(p.tHit,en),Math.min(b-202,Math.max(a+48,x)),950,64,'#a44b09','center');
  for(const [j,col] of [[1,red],[2,blue]]){
    const u=initial['v'+j],v=p['v'+j],y=Y(u),y2=Y(v);
    line(a,y,hit?x:stop,y,col,14);
    if(hit){
      line(x+(j===1?-6:6),y,x+(j===1?-6:6),y2,col,9);
      g.save();if(p.v1===p.v2&&j===2){g.setLineDash([29,32])}
      line(x,y2,stop,y2,col,14);g.restore()
    }
    g.fillStyle=col;g.beginPath();g.arc(stop,hit?y2:y,18,0,2*Math.PI);g.fill()
  }
 }
 fill(0,1020,w,188,'#eaf3fc');
 txt(ready?'t = '+fmt(t,en)+' s':'QUANH LAB',70,1117,82,navy,'left',770);
 txt(ready?'K = '+fmt(p.before.K,en,3)+(hit?'  →  '+fmt(p.after.K,en,3):'')+' J':tr('Kiểm tra vị trí và vận tốc','Check positions and velocities'),w-70,1117,80,navy,'right');
}
