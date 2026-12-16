import {format} from './pendulum-lab-panel.js?v=167';
export const steps=(en,v)=>en?(v?
  ['Level the base','Fit the upright','Hang the spring','Add the suspended mass','Fit the photogate','Pair the timer']:
  ['Level the track','Place the cart','Hook the left spring','Hook the right spring','Fit the photogate','Pair the timer']):(v?
  ['Đặt đế','Lắp trụ và thước','Treo lò xo','Móc quả cân','Gắn cổng quang','Kết nối đồng hồ']:
  ['Đặt ray ngang','Đặt xe lên ray','Móc lò xo trái','Móc lò xo phải','Gắn cổng quang','Kết nối đồng hồ']);

function display(g,w,h){
  return (text,x,y,size,color,align='left',limit=w)=>{
    g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y,limit);
  };
}
export function drawClock(g,w,h,s,p,t,en){
  const text=display(g,w,h);
  g.fillStyle='#082647';g.fillRect(0,0,w,h);
  const hits=p.passes.filter(stamp=>stamp<=t+1e-9).length;
  const elapsed=hits?(Math.round(t*1000)-Math.round(p.passes[0]*1000))/1000:0;
  text(s.step<6?'—':format(elapsed,en,3),35,129,168,'#9cfff1','left',562);
  text('s',618,151,99,'#9cfff1');
  text('N',819,66,86,'#ffe588','center');
  text(Math.max(0,hits-1)+'/'+s.cycles,819,174,88,'white','center',205);
}

export function drawPanel(g,W,H,s,p,f,t,en){
  const vertical=s.mode==='vertical',tr=(a,b)=>en?b:a;
  const fmt=(n,d=2)=>format(n,en,d),text=display(g,W,H);
  const navy='#0b3054',blue='#115bb5',teal='#007965',orange='#be460c';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  rect(0,0,W,H,'#f6fbff');
  rect(0,0,W,172,navy);
  text(vertical?tr('LÒ XO THẲNG ĐỨNG','VERTICAL SPRING'):tr('LÒ XO NẰM NGANG','HORIZONTAL SPRINGS'),60,93,80,'white','left',1085);
  text(fmt(t,3)+' s',W-50,93,84,'#7bffe9','right',489);
  if(s.step<6){
    text(tr('LẮP DỤNG CỤ','ASSEMBLY'),W/2,333,79,blue,'center');
    text(steps(en,vertical)[s.step],W/2,518,132,navy,'center',1550);
    for(let i=0;i<6;i++){
      const x=201+i*265;
      g.fillStyle=i<s.step?teal:i===s.step?blue:'#d7e5f3';g.beginPath();g.arc(x,774,97,0,Math.PI*2);g.fill();
      text(i<s.step?'✓':String(i+1),x,780,97,i<=s.step?'white':navy,'center');
    }
    return;
  }
  const hits=p.passes.filter(stamp=>stamp<=t+1e-9).length;
  text('x = '+fmt(f.x*100,1)+' cm',58,278,95,blue,'left',856);
  text(tr('Cổng ','Gate ')+hits+' / '+(s.cycles+1),W-67,278,85,teal,'right',705);
  const X=220,Y=570,B=1650,U=189,limit=Math.max(2,Math.abs(s.pull)),duration=p.duration||1;
  for(let i=-2;i<=2;i++){
    rect(X,Y+i*U/2,B-X,i===0?6:4,i===0?'#5981a2':'#c2d7e6');
    if(i%2===0)text(String(-i*limit/2||0),X-25,Y+i*U/2,64,navy,'right',176);
  }
  for(let i=0;i<=6;i++)rect(X+(B-X)*i/6,Y-U,3,2*U,'#c9dce7');
  for(let i=0;i<=2;i++)text(fmt(duration*i/2,2),X+(B-X)*i/2,819,58,navy,i===2?'right':'center');
  text('t (s)',B-225,819,56,navy,'right');
  if(s.gate&&Math.abs(s.gate)<limit)rect(X,Y-U*s.gate/limit,B-X,5,'#ef9d64');
  for(const hit of p.passes)if(hit<=t+1e-9)rect(X+(B-X)*hit/duration-5,Y-U,10,2*U,'#42bd94');
  const samples=Math.ceil(440*t/duration)||1;
  g.lineJoin='round';g.strokeStyle=blue;g.lineWidth=15;g.beginPath();
  for(let i=0;i<=samples;i++){
    const u=t*i/samples;
    const x=X+(B-X)*u/duration,y=Y-U*p.at(u).x*100/limit;
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.stroke();g.fillStyle=orange;g.beginPath();g.arc(X+(B-X)*t/duration,Y-U*f.x*100/limit,23,0,Math.PI*2);g.fill();
  rect(0,871,W,H-871,'#e1f4f6');
  const done=s.phase==='done'&&t>=duration-1e-6;
  text(done?'T = '+fmt(p.measuredPeriod,4)+' s':'v = '+fmt(f.v,2)+' m/s',54,961,86,navy,'left',824);
  text(done?'f = '+fmt(p.frequency,3)+' Hz':'F = '+fmt(f.force,2)+' N',W-47,961,86,orange,'right',765);
}
