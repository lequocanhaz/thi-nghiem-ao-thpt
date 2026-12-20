import {instrument,col,step,round,running,complete,go,start,wait} from './measurement-practice.js?v=194';
import {field,op,msg,fail} from './precision-panel.js?v=193';

const defaults={gauge:false,ring:false,dish:false,tare:false,dipped:false,diameterMm:40,
  tempC:20,liquid:1,phase:'idle',peakMn:0,read:false};
const parts=[['gauge','Lực kế mN','Force gauge'],['ring','Vòng đo','Measuring ring'],['dish','Cốc chất lỏng','Liquid dish']];
const gauge=['Chạm lực kế để gắn vào bàn trượt trên giá.','Tap the gauge to mount it on the carriage.'];
const ring=['Treo vòng vào móc phía dưới lực kế.','Hang the ring from the force gauge.'];
const dish=['Đặt cốc chất lỏng lên đế tròn dưới vòng.','Seat the dish on the round base under the ring.'];
const zero=['Trừ bì khi vòng còn khô để loại trọng lượng của vòng.','Tare the dry ring to remove its weight.'];
const dip=['Chạm nút Nhúng để hạ vòng qua mặt chất lỏng.','Tap Immerse to lower the ring below the surface.'];
const lift=['Nhấn Kéo vòng. Theo dõi lực khi màng dâng lên và đứt.','Press Lift ring. Follow the force as the film stretches and breaks.'];
const peak=['Màng đã đứt. Đọc lực cực đại trên lực kế.','Film broken. Read the peak on the force gauge.'];
const active=['Vòng đang nhúng. Nhấc vòng ra trước khi chỉnh dụng cụ.','Ring immersed. Withdraw the ring before changing the setup.'];

// Surface tension in mN/m. IAPWS R1-76 (2014) for water, local linear
// classroom approximation for ethanol near room temperature.
export function tension(s){
  const t=1-(273.15+s.tempC)/647.096;
  return s.liquid===1?235.8*t**1.256*(1-.625*t):22.39-.0832*(s.tempC-20);
}
export const peakForce=s=>round(tension(s)*2*Math.PI*s.diameterMm/1000,2);
export const breakAt=.788;
// The stroke is schematic. The same parametrisation drives the moving ring,
// the meniscus and the plotted force, with a held sample at detachment.
export function trace(s,u){
  if(u<.16||u>breakAt)return 0;
  return peakForce(s)*Math.sin((u-.16)/(breakAt-.16)*Math.PI/2);
}
const missing=s=>!s.gauge?gauge:!s.ring?ring:!s.dish?dish:!s.tare?zero:null;
function valid(s){
  return step(s.diameterMm,20,60)&&step(s.tempC,10,40)&&[1,2].includes(s.liquid)&&
    (!s.ring||s.gauge)&&(!s.tare||s.ring)&&(!s.dipped||!missing(s))&&
    (!running(s)||s.dipped)&&(!complete(s)||!s.dipped&&!missing(s))&&
    s.peakMn===(complete(s)?peakForce(s):0);
}
function apply(s,a){
  const clear=d=>({state:{...s,...d,dipped:false,phase:'idle',read:false,peakMn:0}});
  if(running(s)){
    if(a.type==='finish')return {state:{...s,phase:'complete',dipped:false,peakMn:peakForce(s)}};
    return a.type==='stop'?clear({}):fail(wait);
  }
  if(s.dipped&&['fit','tare','diameterMm','tempC','liquid'].includes(a.type))return fail(active);
  switch(a.type){
    case 'fit':
      if(!parts.some(([name])=>name===a.part))break;
      if(a.part==='ring'&&!s.gauge)return fail(gauge);
      if(a.part==='gauge'&&s.ring)return fail(['Tháo vòng trước khi cất lực kế.','Unhook the ring before removing the gauge.']);
      return clear({[a.part]:!s[a.part],tare:a.part==='dish'&&s.tare});
    case 'diameterMm':if(step(a.value,20,60))return clear({diameterMm:a.value,tare:false});break;
    case 'tempC':if(step(a.value,10,40))return clear({tempC:a.value});break;
    case 'liquid':if([1,2].includes(a.value))return clear({liquid:a.value});break;
    case 'tare':return !s.gauge?fail(gauge):!s.ring?fail(ring):clear({tare:true});
    case 'dip':
      if(missing(s))return fail(missing(s));
      return s.dipped?clear({}):{state:{...clear({}).state,dipped:true}};
    case 'start':
      if(!s.dipped)return fail(missing(s)??dip);
      return {state:{...s,phase:'running'}};
    case 'read':return complete(s)?{state:{...s,read:true}}:fail(missing(s)??(s.dipped?lift:dip));
    case 'reset':return clear({tare:false});
  }
}
function reading(s){
  return {diameterMm:s.diameterMm,forceMn:s.peakMn,
    gammaMnM:round(s.peakMn/(2*Math.PI*s.diameterMm/1000),2),liquid:s.liquid,temperatureC:s.tempC};
}
function guide(s,fmt,str){
  if(running(s))return str('Theo dõi đỉnh lực ngay trước khi màng đứt.','Watch for the peak just before the film breaks.');
  if(complete(s))return str(...(s.read?msg.ready:peak));
  return str(...(missing(s)??(s.dipped?lift:dip)));
}
export const practice=instrument('surface_tension',{
  defaults,parts,valid,apply,reading,guide,duration:()=>1600,
  columns:[col('diameterMm','Đường kính vòng','Ring diameter','mm'),col('forceMn','Lực cực đại đã trừ bì','Tared peak force','mN'),
    col('gammaMnM','Hệ số căng bề mặt','Surface tension','mN/m'),col('liquid','1 nước · 2 etanol','1 water · 2 ethanol'),
    col('temperatureC','Nhiệt độ','Temperature','°C')],
  fields:[field('liquid','Chất lỏng','Liquid','',1,2,1,{options:[1,2],off:running,
      describe:(v,t)=>t(v===1?['Nước','Water']:['Etanol','Ethanol'])}),
    field('diameterMm','Đường kính vòng','Ring diameter','mm',20,60,1,{off:running}),
    field('tempC','Nhiệt độ','Temperature','°C',10,40,1,{off:running})],
  ops:[op('tare','Trừ bì','Tare',undefined,{off:running,pressed:s=>s.tare}),
    {...op('dip'),label:s=>s.dipped?['Nhấc ra','Withdraw']:['Nhúng vòng','Immerse'],off:running,pressed:s=>s.dipped},
    start('Kéo vòng','Lift ring'),op('read','Đọc lực cực đại','Read peak force',undefined,{below:true,main:true})],
  next:s=>!s.tare?{type:'tare'}:complete(s)&&!s.read?{type:'read'}:!s.dipped?{type:'dip'}:go(s),
  views:[['gauge','Lực kế','Gauge'],['ring','Vòng đo','Ring'],['dish','Mặt thoáng','Surface'],['monitor','Đồ thị','Graph']],
  values(s,fmt,str){
    return [['D',s.diameterMm+' mm'],[complete(s)?'Fₘₐₓ':'F',s.tare?fmt(s.liveMn??s.peakMn,2)+' mN':str('Chưa trừ bì','Not tared')],
      ['γ',s.read?fmt(reading(s).gammaMnM,2)+' mN/m':'—']];
  }
});
