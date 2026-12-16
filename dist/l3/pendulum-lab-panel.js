import {labKit} from './heat-kit.js?v=151';

export const format=(value,en,d=2)=>(Math.abs(value)<.5*10**(-d)?0:value).toFixed(d).replace('.',en?'.':',');
export const degrees=a=>Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI;
export const steps=(en,double)=>en?
  ['Place the base','Fit the stand',...(double?['Fit the upper arm','Fit the lower arm']:['Hang the bob','Mount the photogate']),'Attach the encoder']:
  ['Đặt đế','Lắp giá treo',...(double?['Lắp thanh trên','Lắp thanh dưới']:['Treo quả nặng','Gắn cổng quang']),'Gắn cảm biến góc'];
export const crossings=(model,time)=>model.passes?.filter(t=>time+1e-9>=t).length||0;

export function instrument(renderer,scene,en){
  const {group,box,cyl,bolt,paint,panel,label,navy,chrome,dark}=labKit(renderer,en);
  const blue=paint(0x1362bf,.34,.24),silver=paint(0xc8d9e9,.64,.24),white=paint(0xe7f0f9,.24,.38);
  const root=group(scene,10.76,0,-1.2);
  root.rotation.y=-.15;
  for(const x of [-3.96,3.96])for(const z of [-1.07,1.07])cyl(root,dark,x,.094,z,.31,.188);
  box(root,navy,0,.29,0,9.78,.27,3.05,.125);
  box(root,blue,0,.54,0,9.65,.33,2.97,.14);
  for(const x of [-2.91,2.91]){
    box(root,silver,x,1.46,-.25,.52,2.2,.6,.12);
    bolt(root,x,.47,1.51);
  }
  const unit=group(root,0,4.88,-.07);
  unit.rotation.x=-.143;
  box(unit,navy,0,0,-.11,10.38,7.13,.87,.24);
  box(unit,blue,0,0,.16,10.4,7.12,.57,.22);
  box(unit,white,0,0,.388,10.13,6.91,.22,.105);
  box(unit,dark,0,.2,.505,9.59,5.92,.087,.042);
  const screen=panel(unit,0,.2,.556,9.29,5.64,1728,1050);
  for(const side of [-1,1])for(const y of [-3.18,3.18])bolt(unit,4.85*side,y,.507);
  label(unit,-3.34,-3.06,.51,2.53,.348,'QUANH LAB','#125596','white',.83);
  for(let i=0;i<8;i++)box(unit,navy,.37*i-1.295,-3.06,.51,.152,.215,.06,.03);
  for(let i=0;i<3;i++){
    const x=3.05+i*.57;
    cyl(unit,chrome,x,-3.06,.544,.192,.103,'z');
    cyl(unit,paint([0x0bdba1,0xffac25,0x2878e5][i],.12,.18),x,-3.06,.611,.147,.07,'z');
  }
  return screen;
}

// The monitor draws only the observed part of the trial. Angles are signed
// from the downward vertical, with a break at the ±180° wrap.
export function drawPanel(g,W,H,s,p,f,t,en){
  const double=s.mode==='double',tr=(vi,eng)=>en?eng:vi;
  const fmt=(n,d=2)=>format(n,en,d);
  const navy='#0c2c50',blue='#105fc2',orange='#bf470c',teal='#00755f';
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const text=(msg,x,y,size,fill,align='left',limit=W)=>{
    g.font='bold '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.fillStyle=fill;g.textAlign=align;g.textBaseline='middle';g.fillText(msg,x,y,limit);
  };
  rect(0,0,W,H,'#f4faff');
  rect(0,0,W,175,navy);
  text(double?tr('CON LẮC KÉP','DOUBLE PENDULUM'):tr('CON LẮC ĐƠN','SIMPLE PENDULUM'),64,92,83,'white','left',1090);
  text(fmt(t,3)+' s',W-65,92,80,'#76f9ec','right',460);
  if(s.step<5){
    const title=steps(en,double)[s.step];
    text(tr('LẮP DỤNG CỤ','ASSEMBLY'),W/2,345,72,blue,'center');
    text(title,W/2,520,137,navy,'center',1570);
    for(let i=0;i<5;i++){
      const x=240+i*312;
      g.fillStyle=i<s.step?teal:i===s.step?blue:'#d7e5f3';g.beginPath();g.arc(x,798,102,0,Math.PI*2);g.fill();
      text(i<s.step?'✓':String(i+1),x,807,106,i<=s.step?'white':navy,'center');
    }
    return;
  }
  const n=crossings(p,t),ready=s.phase==='done'&&t>=p.duration-1e-6;
  text('θ₁  '+fmt(degrees(f.a1),1)+'°',64,287,96,orange,'left',700);
  if(double)text('θ₂  '+fmt(degrees(f.a2),1)+'°',W-60,287,96,blue,'right',800);
  else text(tr('Cổng  ','Gate  ')+n+' / 3',W-60,287,90,teal,'right');
  const X=225,Y=600,B=1557,U=198,limit=double?180:Math.max(10,Math.ceil(Math.abs(s.a1)/10)*10);
  const seconds=p.duration|| (double?10:5);
  for(let i=-2;i<=2;i++){
    rect(X,Y+i*U/2,B-X,i===0?7:4,i===0?'#506b8b':'#c9dce7');
    if(i%2===0)text(String(-i*limit/2||0)+'°',X-17,Y+i*U/2,63,navy,'right',195);
  }
  for(let i=0;i<=10;i++)rect(X+(B-X)*i/10,Y-U,3,2*U,'#c9dce7');
  text('t (s)',W-18,Y+3,64,navy,'right',145);
  if(!double)for(const hit of p.passes||[]){
    if(hit<=t+1e-9)rect(X+(B-X)*hit/seconds-4,Y-U,8,2*U,'#69c5ac');
  }
  const total=Math.max(1,Math.ceil(420*t/seconds)),frames=[];
  for(let i=0;i<=total;i++)frames.push(t?p.at(t*i/total):f);
  for(const k of (double?['a1','a2']:['a1'])){
    g.beginPath();g.lineWidth=14;g.lineJoin='round';g.strokeStyle=k==='a1'?orange:blue;
    let previous;
    for(let i=0;i<=total;i++){
      const a=degrees(frames[i][k]),x=X+(B-X)*t*i/(total*seconds),y=Y-U*a/limit;
      if(!i||Math.abs(a-previous)>180)g.moveTo(x,y);else g.lineTo(x,y);
      previous=a;
    }
    g.stroke();g.beginPath();g.arc(X+(B-X)*t/seconds,Y-U*previous/limit,21,0,Math.PI*2);
    g.fillStyle=g.strokeStyle;g.fill();
  }
  rect(0,865,W,185,'#dff3f5');
  const value=double?'v₂  '+fmt(f.v2,2)+' m/s':ready?'T  '+fmt(p.measuredPeriod,4)+' s':'v  '+fmt(f.v1,2)+' m/s';
  text(value,57,959,86,navy,'left',825);
  text('E  '+fmt(f.kinetic+f.potential,3)+' J',W-57,959,85,teal,'right',790);
}
