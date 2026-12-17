import {format} from './pendulum-lab-panel.js?v=167';
export const steps=en=>en?
  ['Place the folding base','Lock the track on the hinge','Mount photogate A','Mount photogate B','Set the block at 12 cm','Pair the timer']:
  ['Đặt đế và giá nâng','Gắn máng vào bản lề','Lắp cổng quang A','Lắp cổng quang B','Đặt khối ở vạch 12 cm','Kết nối đồng hồ'];

function display(g,w,h){
  return (text,x,y,size,color,align='left',limit=w)=>{
    g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y,limit);
  };
}
export function drawClock(g,w,h,s,p,t,en){
  const text=display(g,w,h);
  g.fillStyle='#082647';g.fillRect(0,0,w,h);
  for(let i=0;i<2;i++){
    const offset=470*i,seen=s.step===6&&t+1e-9>=p.passes[i];
    text(i?'B':'A',offset+65,62,72,i?'#ffce68':'#6cfff4','center');
    text('s',offset+407,62,68,'white','center');
    text(seen?format(i?p.timeB:p.timeA,en,3):'—',offset+235,159,135,i?'#ffce68':'#6cfff4','center',423);
  }
  g.fillStyle='#44789a';g.fillRect(467,40,6,171);
}

export function drawPanel(g,W,H,s,p,f,t,en){
  const tr=(a,b)=>en?b:a;
  const fmt=(n,d=2)=>format(n,en,d),text=display(g,W,H);
  const navy='#0b3054',blue='#115bb5',teal='#007965',orange='#be460c';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  rect(0,0,W,H,'#f6fbff');
  rect(0,0,W,172,navy);
  text(tr('MẶT PHẲNG NGHIÊNG','INCLINED PLANE'),60,92,86,'white','left',1110);
  text('α = '+s.angle+'°',W-53,91,100,'#7bffe9','right',439);
  if(s.step<6){
    text(tr('LẮP DỤNG CỤ','ASSEMBLY'),W/2,333,79,blue,'center');
    text(steps(en)[s.step],W/2,518,132,navy,'center',1550);
    for(let i=0;i<6;i++){
      const x=201+i*265;
      g.fillStyle=i<s.step?teal:i===s.step?blue:'#d7e5f3';g.beginPath();g.arc(x,774,97,0,Math.PI*2);g.fill();
      text(i<s.step?'✓':String(i+1),x,780,97,i<=s.step?'white':navy,'center');
    }
    return;
  }
  if(!p.valid){
    text(p.stuck&&s.muK<=s.muS&&s.gateB>=s.gateA+10?tr('VẬT ĐỨNG YÊN','AT REST'):tr('KIỂM TRA THIẾT LẬP','CHECK SETUP'),W/2,329,107,orange,'center',1552);
    if(s.muK>s.muS)text('μₖ ≤ μₛ',W/2,600,144,navy,'center');
    else if(s.gateB<s.gateA+10)text('xB − xA ≥ 10 cm',W/2,600,134,navy,'center');
    else {
      text('mg sin α  ≤  μₛ N',W/2,525,108,navy,'center');
      text(fmt(p.parallel)+' N  ≤  '+fmt(p.normal*s.muS/100)+' N',W/2,691,95,blue,'center');
      text(tr('Góc giới hạn','Critical angle')+'  '+fmt(p.critical,2)+'°',W/2,907,88,teal,'center');
    }
    return;
  }
  const x=188,end=1620,base=760,height=373;
  const X=u=>x+u/p.duration*(end-x),Y=d=>base-height*d;
  text('s (m)',61,275,83,navy);
  text('t = '+fmt(t,3)+' s',W-58,275,83,teal,'right',715);
  for(let i=0;i<=4;i++){
    const u=X(p.duration*i/4),v=Y(i/4);
    rect(u,v-(1-i/4)*height,3,height,'#c2d7e6');
    rect(x,v,end-x,i?4:6,i?'#c2d7e6':'#5780a5');
    if(i%2===0){
      text(fmt(i/4,1),x-24,v,55,navy,'right',145);
      text(fmt(p.duration*i/4,2),u,819,55,navy,i===4?'right':'center');
    }
  }
  text('t (s)',end-266,821,56,navy,'right');
  // The curve uses distance from release. Gate labels on the rail use absolute marks.
  for(const [i,d] of [s.gateA,s.gateB].entries()){
    const v=Y((d-12)/100),color=i?orange:teal;
    g.strokeStyle=color;g.lineWidth=4;g.setLineDash([16,14]);g.beginPath();g.moveTo(x,v);g.lineTo(end,v);g.stroke();g.setLineDash([]);
    text(i?'B':'A',end+54,v,Math.min(58,3.65*(s.gateB-s.gateA)),color,'center');
    if(t+1e-9>=p.passes[i]){
      const u=X(p.passes[i]);rect(u-4,v,8,base-v,color);
      g.beginPath();g.arc(u,v,22,0,Math.PI*2);g.fillStyle=color;g.fill();
    }
  }
  g.lineJoin='round';g.strokeStyle=blue;g.lineWidth=15;g.beginPath();
  const n=Math.max(1,Math.ceil(140*t/p.duration));
  for(let i=0;i<=n;i++){
    const u=i*t/n;
    if(i)g.lineTo(X(u),Y(p.at(u).distance));else g.moveTo(x,base);
  }
  g.stroke();g.fillStyle=orange;g.beginPath();g.arc(X(t),Y(f.distance),22,0,Math.PI*2);g.fill();
  rect(0,871,W,H-871,'#e1f4f6');
  const passed=t+1e-9>=p.passes[1];
  text('v = '+fmt(f.v,2)+' m/s',54,961,82,navy,'left',754);
  text(passed?'a = '+fmt(p.measuredAcceleration,2)+' m/s²':'s = '+fmt(f.distance,3)+' m',W-47,961,82,blue,'right',834);
}
