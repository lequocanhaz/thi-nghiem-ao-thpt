import {liveMotion} from './live-motion.js?v=125';
import {inMotion} from './practice-clock.js?v=123';
import {fallDurationS} from './freefall-practice.js?v=123';

// The floor shows the instantaneous motion. The notebook keeps its own axes
// (for example h versus t² for an estimate of g) and only measured points.
const position=['Vị trí (m)','Position (m)'];
const height=['Độ cao (m)','Height (m)'];
const distance=['Quãng đường (m)','Distance (m)'];
const automatic=new Map(Object.entries({
  freefall:height, horizontal:height, projectile:height,
  uniform:position, acceleration:position, newton:position, incline:position, braking:position,
  energy:['Thế năng (J)','Potential energy (J)'], collision:['Vị trí xe 1 (m)','Cart 1 position (m)'],
  drag_fall:distance, average_speed:distance, relative_motion:['Vị trí tương đối (m)','Relative position (m)'],
  oscillation:['Li độ (m)','Displacement (m)'], pendulum:['Li độ góc (°)','Angular displacement (°)']
}));
const finite=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y);

export function limits(values,wide=false){
  let low=Math.min(0,...values), high=Math.max(0,...values);
  if(low===high)high=1;
  const magnitude=Math.pow(10,Math.floor(Math.log10(high-low)));
  const step=[.1,.2,.5,1,2,5,10].map(f=>magnitude*f).find(s=>s>=(high-low)/5);
  const pad=wide?1:0;
  return [(Math.floor(low/step)-pad)*step,(Math.ceil(high/step)+pad)*step];
}

export function createPlot({practice,t,axes,rows,device,getState}) {
  const canvas=document.createElement('canvas');
  canvas.width=1536;
  canvas.height=512;
  canvas.className='practice-flat-plot';
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d');
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:4});
  const fmt=n=>Math.abs(n)>1e5||n!==0&&Math.abs(n)<1e-4?n.toExponential(2):number.format(n);
  const timeFormat=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const formatX=x=>practice.id==='freefall'?timeFormat.format(x):fmt(x);
  // The small Ohm display sits next to the meters. Use the same symbols
  // as the circuit and leave enough room for the numbers in portrait.
  const meter=practice.id==='ohm';
  const symbols={voltage:'U',current:'I',resistance:'R'};
  let visible=automatic.has(practice.id), wide=false;
  let trace=[], last, recorded=[], output, revision=0, render=()=>{}, lastTime=-Infinity, dirty=true;
  function reading(state){
    if(automatic.has(practice.id)){
      recorded=[];
      return {xLabel:t(['Thời gian (s)','Time (s)']),yLabel:t(automatic.get(practice.id))};
    }
    const [x,y]=axes().map(key=>practice.columns.find(c=>c.key===key));
    const caption=c=>(meter?symbols[c.key]:t(c.label))+(c.unit?' ('+c.unit+')':'');
    const values=practice.measure(state);
    if(dirty)recorded=rows().map(p=>({x:p[x.key],y:p[y.key]})).filter(finite);
    return {x:values?.[x.key],y:values?.[y.key],xLabel:caption(x),yLabel:caption(y)};
  }
  function paint(point,samples,motion) {
    const positions=finite(point)?[...samples,point]:[...samples];
    if(practice.id==='freefall'){
      // Fixed bounds keep the path still while the ball is falling.
      const height=getState().heightCm/100;
      positions.push({x:fallDurationS(height),y:height});
    }
    const [x0,x1]=limits(positions.map(v=>v.x),wide);
    const [y0,y1]=limits(positions.map(v=>v.y),wide);
    const left=meter?246:166,right=meter?1400:1444,top=meter?148:112,bottom=meter?377:399;
    const X=x=>left+(right-left)*(x-x0)/(x1-x0);
    const Y=y=>bottom-(bottom-top)*(y-y0)/(y1-y0);
    const line=(x,y,u,v,color,width=2)=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    };
    const text=(s,x,y,width,size,align='left',ink='#162d58')=>{
      g.font='700 '+size+'px "Be Vietnam Pro",system-ui,sans-serif';
      g.fillStyle=ink;g.textAlign=align;g.textBaseline='middle';
      g.fillText(s,x,y,width);
    };
    g.fillStyle='#182f65';g.fillRect(0,0,1536,512);
    g.fillStyle='#f7fbff';g.fillRect(9,9,1518,494);
    text(point.yLabel,32,meter?65:56,710,meter?82:47);
    if(meter)text(point.xLabel,left+.75*(right-left),454,290,76,'center');
    else text(point.xLabel,805,478,1000,39,'center');
    for(let i=0;i<=4;i++){
      const v=i/4;
      const x=left+(right-left)*v,y=bottom-(bottom-top)*v;
      line(x,top,x,bottom,'#bed1e6',2);
      line(left,y,right,y,'#bed1e6',2);
      if(!meter||i%2===0)text(fmt(y0+(y1-y0)*v),left-(meter?20:16),y,meter?204:132,meter?74:37,'right');
      if(i%2===0)text(fmt(x0+(x1-x0)*v),x,meter?454:434,meter?222:204,meter?74:35,'center');
    }
    line(X(0),top,X(0),bottom,'#476084',4);
    line(left,Y(0),right,Y(0),'#476084',4);
    const dot=(p,color,r)=>{g.fillStyle=color;g.beginPath();g.arc(X(p.x),Y(p.y),r,0,Math.PI*2);g.fill();};
    if(motion&&trace.length>1) {
      g.beginPath();
      for(const [i,p] of trace.entries())g[i?'lineTo':'moveTo'](X(p.x),Y(p.y));
      g.strokeStyle='#1051be';g.lineWidth=8;g.lineJoin='round';g.stroke();
    } else if(!motion)for(const item of samples)dot(item,'#194dc1',meter?15:10);
    if(finite(point)){
      dot(point,'#fff',meter?25:18);dot(point,'#e24c16',meter?19:13);
      text(formatX(point.x)+'   ·   '+fmt(point.y),1488,meter?65:57,meter?920:632,meter?76:51,'right','#a63816');
    }else{
      text(t(['Chờ số liệu','Waiting for data']),1488,meter?65:57,meter?920:650,meter?66:40,'right','#536783');
    }
    revision++;
  }
  function update(force=false){
    const now=performance.now();
    if(!force&&now-lastTime<48)return;
    lastTime=now;
    if(practice.tabletop)return; // These instruments draw their own axes and readouts.
    const state=getState();
    const apparatus=device();
    if(apparatus?.skateSample){
      // The 3D instrument has its own static axes and GPU cursor.
      if(canvas.hidden)return;
      const sample=apparatus.skateSample();
      if(visible && (dirty || sample!==last)){
        apparatus.drawSkatePlot(g,sample,t,wide,fmt);
        revision++;
      }
      last=sample;
      dirty=false;
      return;
    }
    const live=liveMotion(practice.id,state,apparatus,t,practice);
    const motion=finite(live);
    if(!motion&&inMotion(state)&&last?.motion)return;
    const p=motion?live:reading(state);
    if(!dirty&&!force&&last&&last.x===p.x&&last.y===p.y&&last.motion===motion&&last.xLabel===p.xLabel&&last.yLabel===p.yLabel)return;
    if(motion){
      const cursor=state.mode==='complete' && ('cursor' in state||practice.id==='brownian_motion') && trace.length>1;
      if(last?.xLabel!==p.xLabel||last?.yLabel!==p.yLabel||
          (!cursor && /^(Thời gian|Time) \(/.test(p.xLabel) && last.x>p.x))trace=[];
      if(!cursor&&(!trace.length||trace.at(-1).x!==p.x||trace.at(-1).y!==p.y))trace.push({x:p.x,y:p.y});
      if(trace.length>640)trace=trace.filter((_,i)=>i%2===0);
    }
    last={...p,motion};
    if(output){
      output.hidden=!(finite(p)&&(motion||visible));
      const caption=finite(p)?p.xLabel+' = '+formatX(p.x)+'   ·   '+p.yLabel+' = '+fmt(p.y):'';
      if(output.textContent!==caption)output.textContent=caption;
    }
    if(visible)paint(p,motion?trace:recorded,motion);
    dirty=false;
  }
  function refresh(){dirty=true;update(true);render();}
  return {
    canvas,update,refresh,
    get moving(){
      const s=getState();
      return inMotion(s)||s.running===true||Boolean(s.released&&device()?.getMotion?.()?.running);
    },
    reset(){trace=[];last=null;dirty=true;},
    bind(node,request){output=node;render=request;refresh();},
    get visible(){return visible;}, get wide(){return wide;}, get revision(){return revision;},
    setVisible(on){visible=on;refresh();},
    setWide(on){wide=on;refresh();}
  };
}
