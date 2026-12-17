import {format} from './pendulum-lab-panel.js?v=167';

export function steps(en,moving){
  return en?[
    'Set up the frame','Clip on the ruler',
    moving?'Fit the travelling wheel':'Hang the fixed wheel',
    moving?'Anchor left, route below':'Loop the rope over the wheel',
    moving?'Hang the mass from the axle':'Hang the mass on the left',
    moving?'Hook the gauge facing up':'Hook the gauge facing down'
  ]:[
    'Dựng khung đỡ','Gắn thước đo độ cao',
    moving?'Lắp bánh động vào móc tải':'Treo bánh cố định lên xà',
    moving?'Neo dây trái, luồn dưới bánh':'Vắt dây qua đỉnh bánh',
    moving?'Treo tải dưới trục bánh':'Treo tải vào đầu dây trái',
    moving?'Móc lực kế hướng lên':'Móc lực kế hướng xuống'
  ];
}

// The dashed slope is a theoretical guide. The solid segment follows the actual pull.
export function drawPanel(g,W,H,s,p,en){
  const tr=(vi,english)=>en?english:vi,fmt=(n,d)=>format(n,en,d);
  const moving=s.mode==='movable',navy='#102e53',blue='#005bc6',teal='#007969',orange='#be4204';
  const color=moving?teal:blue;
  function text(value,x,y,size,ink,align='left',limit=W){
    g.fillStyle=ink;g.textAlign=align;g.textBaseline='middle';
    g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.fillText(value,x,y,limit);
  }
  function line(x,y,u,v,ink,width=5,dash=[]){
    g.strokeStyle=ink;g.lineWidth=width;g.setLineDash(dash);
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();g.setLineDash([]);
  }
  function dot(x,y,r,ink){
    g.fillStyle=ink;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  g.fillStyle='#f9fcff';g.fillRect(0,0,W,H);
  g.fillStyle=navy;g.fillRect(0,0,W,179);
  text(moving?tr('RÒNG RỌC ĐỘNG','MOVABLE PULLEY'):tr('RÒNG RỌC CỐ ĐỊNH','FIXED PULLEY'),62,90,90,'white','left',1190);
  text('n = '+p.n,W-52,90,99,'#76ffdf','right');
  if(s.step<6){
    text(tr('LẮP DỤNG CỤ','ASSEMBLY')+'    '+(s.step+1)+' / 6',W/2,322,85,color,'center');
    text(steps(en,moving)[s.step],W/2,508,118,navy,'center',W-146);
    for(let i=0;i<6;i++){
      const x=202+i*264;
      dot(x,773,94,i<s.step?teal:i===s.step?blue:'#dce8f6');
      text(i<s.step?'✓':String(i+1),x,773,93,i<=s.step?'white':navy,'center');
    }
    return;
  }
  const x=d=>175+23.2*d,y=h=>752-h*13.1;
  text('h (cm)',58,264,81,navy);
  text('F = '+fmt(p.force,4)+' N',W-62,266,99,orange,'right');
  for(let i=0;i<=6;i++){
    const u=x(i*10);
    line(u,y(0),u,y(30),'#c3d8ed',4);
    text(i*10,u,810,58,navy,'center');
  }
  for(let i=0;i<=30;i+=10){
    line(x(0),y(i),x(60),y(i),'#c3d8ed',4);
    text(i,131,y(i),58,navy,'right');
  }
  line(x(0),y(0),x(60),y(0),navy,6);
  line(x(0),y(0),x(0),y(30),navy,6);
  text('s (cm)',W-40,696,63,navy,'right');
  line(x(0),y(0),x(p.maxCm),y(30),color,9,[21,19]);
  const u=x(p.ropeCm),v=y(p.liftCm);
  if(p.ropeCm){
    line(x(0),v,u,v,orange,6,[15,12]);
    line(u,v,u,y(0),orange,6,[15,12]);
    line(x(0),y(0),u,v,color,18);
  }
  dot(u,v,30,'white');dot(u,v,23,orange);
  g.fillStyle='#e4f2fc';g.fillRect(0,879,W,H-879);
  text('s = '+fmt(p.ropeCm,1)+' cm',48,965,92,blue,'left',764);
  text('h = '+fmt(p.liftCm,1)+' cm',W-48,965,92,teal,'right',764);
}
