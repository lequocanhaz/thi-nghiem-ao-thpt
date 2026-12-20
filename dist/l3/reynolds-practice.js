import {instrument,col,step,complete,running,go,start,wait,round} from './measurement-practice.js?v=194';
import {fail,msg,op,field} from './precision-panel.js?v=193';

const defaults={pipe:false,dye:false,cylinder:false,water:false,inject:false,flowMlS:20,
  diameterMm:10,tempC:20,collectTime:5,phase:'idle',volumeMl:0,read:false};
const parts=[['pipe','Ống thủy tinh','Test pipe'],['dye','Bình màu','Dye reservoir'],['cylinder','Ống đong','Measuring cylinder']];
const temperatures=[10,20,30,40];
// Kinematic viscosity of water in m²/s. A fixed round bore (10 mm) mirrors
// the precision test section. Unit conversion 1 mL/s = 10⁻⁶ m³/s.
export const viscosity=temp=>({10:1.307,20:1.004,30:.801,40:.658})[temp]*1e-6;
export function flow(s,q=s.flowMlS){
  const D=s.diameterMm*.001;
  const velocity=4*q*1e-6/(Math.PI*D*D);
  const re=velocity*D/viscosity(s.tempC);
  return {velocity,re,regime:re<2300?1:re<4000?2:3};
}
export const regimeName=(n,str)=>str(...[null,['Tầng','Laminar'],['Chuyển tiếp','Transition'],['Rối','Turbulent']][n]);
const pipe=['Chạm ống thử để đặt vào giá dưới bể ổn áp.','Tap the test pipe to seat it below the constant-head tank.'];
const colour=['Lắp bình màu với kim dẫn vào miệng ống.','Seat the dye reservoir with the needle at the inlet.'];
const receiver=['Đặt ống đong 500 mL dưới vòi hứng.','Place the 500 mL cylinder under the spout.'];
const water=['Mở van nước. Chỉnh lưu lượng bằng cách kéo núm van.','Open the water valve. Drag the valve knob to adjust the flow.'];
const inject=['Chạm van bình màu để tạo vệt màu trong ống thử.','Tap the dye valve to introduce a coloured filament.'];
const overflow=['Sẽ tràn ống đong 500 mL. Giảm lưu lượng hoặc thời gian hứng.','The cylinder would overflow at 500 mL. Reduce the flow or collection time.'];
const capture=['Quan sát vệt màu rồi bấm Hứng nước để đo thể tích trong thời gian đã chọn.','Observe the dye, then press Collect to measure volume over the selected interval.'];
const close=['Khóa nước trước khi tháo dụng cụ.','Close the water valve before removing equipment.'];
function fault(s){
  if(!s.pipe)return pipe;
  if(!s.dye)return colour;
  if(!s.cylinder)return receiver;
  if(!s.water)return water;
  if(!s.inject)return inject;
  if(s.flowMlS*s.collectTime>500)return overflow;
  return null;
}
function valid(s){
  return step(s.flowMlS,1,80)&&s.diameterMm===10&&temperatures.includes(s.tempC)&&step(s.collectTime,1,20)&&
    (!s.dye||s.pipe)&&(!s.water||s.pipe)&&(!s.inject||s.dye&&s.water)&&
    (s.phase==='idle'||!fault(s))&&s.volumeMl===(complete(s)?s.flowMlS*s.collectTime:0);
}
function apply(s,a){
  const clear=delta=>({state:{...s,...delta,read:false,volumeMl:0,phase:'idle'}});
  if(running(s)){
    if(a.type==='finish')return {state:{...s,phase:'complete',volumeMl:s.flowMlS*s.collectTime}};
    return a.type==='stop'?clear({}):fail(wait);
  }
  switch(a.type){
    case 'fit':
      if(!parts.some(([id])=>a.part===id))break;
      if(s.water)return fail(close);
      if(a.part==='dye'&&!s.pipe)return fail(pipe);
      if(a.part==='pipe'&&s.dye)return fail(['Tháo bình màu trước khi cất ống thử.','Remove the dye reservoir before the pipe.']);
      return clear({[a.part]:!s[a.part]});
    case 'water':return s.pipe?clear({water:!s.water,inject:false}):fail(pipe);
    case 'inject':
      if(!s.dye)return fail(colour);
      return s.water?clear({inject:!s.inject}):fail(water);
    case 'flowMlS':if(step(a.value,1,80))return clear({flowMlS:a.value});break;
    case 'collectTime':if(step(a.value,1,20))return clear({collectTime:a.value});break;
    case 'tempC':if(temperatures.includes(a.value))return clear({tempC:a.value});break;
    case 'start':return fault(s)?fail(fault(s)):{state:{...s,phase:'running',read:false,volumeMl:0}};
    case 'read':return complete(s)?{state:{...s,read:true}}:fail(fault(s)??capture);
    case 'reset':return clear({water:false,inject:false});
  }
}
function reading(s){
  const flowMlS=s.volumeMl/s.collectTime;
  const {re,velocity,regime}=flow(s,flowMlS);
  return {flowMlS,re:Math.round(re),regime,volumeMl:s.volumeMl,timeS:s.collectTime,diameterMm:s.diameterMm,
    velocity:round(velocity,5),tempC:s.tempC,nu:round(viscosity(s.tempC)*1e6,3)};
}
function guide(s,fmt,str){
  if(fault(s))return str(...fault(s));
  if(running(s))return str('Đang hứng nước. Đồng hồ và mực nước chạy nhanh cùng tỉ lệ.','Collecting water. The timer and level advance at the same accelerated rate.');
  if(!complete(s))return str(...capture);
  return str(...(s.read?msg.ready:['Đọc V và t để tính Q, vận tốc trung bình và Re.','Read V and t to calculate flow rate, mean velocity and Re.']));
}
export const practice=instrument('reynolds',{
  defaults,parts,valid,apply,reading,guide,duration:s=>s.collectTime*300,
  columns:[col('flowMlS','Lưu lượng Q','Measured flow','mL/s'),col('re','Số Reynolds','Reynolds number'),
    col('regime','1 tầng · 2 chuyển tiếp · 3 rối','1 laminar · 2 transition · 3 turbulent'),
    col('volumeMl','Thể tích','Volume','mL'),col('timeS','Thời gian','Time','s'),col('diameterMm','Đường kính','Bore','mm'),
    col('velocity','Tốc độ trung bình','Mean speed','m/s'),col('tempC','Nhiệt độ','Temperature','°C'),
    col('nu','Độ nhớt động học ν','Kinematic viscosity ν','mm²/s')],
  fields:[field('flowMlS','Chỉnh van','Valve setting','mL/s',1,80,1,{off:running}),
    field('collectTime','Thời gian hứng','Collection time','s',1,20,1,{off:running}),
    field('tempC','Nhiệt độ nước','Water temperature','°C',10,40,10,{options:temperatures,off:running})],
  ops:[{...op('water'),label:s=>s.water?['Khóa nước','Close water']:['Mở nước','Open water'],off:running,pressed:s=>s.water},
    {...op('inject'),label:s=>s.inject?['Ngắt màu','Stop dye']:['Bơm màu','Inject dye'],off:running,pressed:s=>s.inject},
    start('Hứng nước','Collect'),op('read','Đọc thể tích','Read volume',undefined,{main:true,below:true})],
  next:s=>!s.water?{type:'water'}:!s.inject?{type:'inject'}:complete(s)&&!s.read?{type:'read'}:go(s),
  views:[['pipe','Vệt màu','Dye streak'],['dye','Bình màu','Injector'],['cylinder','Ống đong','Cylinder'],['monitor','Đồ thị','Graph']],
  values(s,fmt,str){
    const q=s.read?reading(s):null;
    return [['V',s.cylinder?fmt(s.liveMl??s.volumeMl,0)+' mL':'—'],['t',fmt(s.seconds??(complete(s)?s.collectTime:0),1)+' s'],
      ['Re',q?q.re+' · '+regimeName(q.regime,str):s.inject?str('Quan sát','Observe'):'—']];
  }
});
