import {instrument,col,step,round,running,complete,go,start,wait} from './measurement-practice.js?v=194';
import {field,op,msg,fail} from './precision-panel.js?v=193';

const defaults={source:false,foil:false,detector:false,lid:false,material:79,angleDeg:60,energyMeV:5,
  countTime:10,count:0,seed:0,phase:'idle',read:false};
const parts=[['source','Cụm phát α ảo','Virtual α emitter'],['foil','Lá kim loại','Target foil'],['detector','Đầu dò','Detector']];
const ready=s=>s.source&&s.foil&&s.detector;
const assembly=['Đặt cụm phát, lá kim loại và đầu dò vào buồng.','Install the emitter, foil and detector in the chamber.'];
const open=['Mở nắp buồng trước khi đổi lá hoặc nhấc dụng cụ.','Open the lid before changing the foil or removing hardware.'];
const close=['Chạm tay cầm để đóng nắp buồng đo.','Tap the handle to close the chamber.'];
const run=['Chọn góc đầu dò rồi bấm Đếm hạt.','Choose the detector angle and press Count.'];

// dσ/dΩ (fm²/sr), small ideal detector, single scattering. The same areal
// number density for both targets isolates the dependence on nuclear charge.
export function rate(s,angle=s.angleDeg){
  const fm=1.43996455*2*s.material/(4*s.energyMeV);
  const crossSection=fm**2/Math.sin(angle*Math.PI/360)**4;
  return crossSection*1e-30*1e22*1e8*.01;
}
export const impact=s=>1.43996455*s.material/(s.energyMeV*Math.tan(s.angleDeg*Math.PI/360));

// Exponential arrival times of a homogeneous Poisson process. Sum in log
// space so even the highest count setting cannot underflow. Build once per
// acquisition, and keep just a compact running total, not a particle list.
const bins=512;
let cached;
function counts(s){
  const mean=rate(s)*s.countTime;
  if(cached?.mean===mean&&cached.seed===s.seed)return cached.values;
  const values=new Uint32Array(bins+1);
  let x=s.seed|0;
  function uniform(){
    x=x+0x6d2b79f5|0;
    let t=Math.imul(x^x>>>15,1|x);
    t^=t+Math.imul(t^t>>>7,61|t);
    return ((t^t>>>14)>>>0)+.5;
  }
  let time=0;
  for(;;){
    time-=Math.log(uniform()/4294967296);
    if(time>mean)break;
    values[Math.ceil(time*bins/mean)]++;
  }
  for(let i=1;i<=bins;i++)values[i]+=values[i-1];
  cached={mean,seed:s.seed,values};
  return values;
}
export const countAt=(s,p)=>complete(s)?s.count:running(s)?counts(s)[Math.floor(Math.min(1,Math.max(0,p))*bins)]:0;

function valid(s){
  return [79,13].includes(s.material)&&step(s.angleDeg,20,150)&&step(s.energyMeV,4,8,.1)&&step(s.countTime,5,60)&&
    step(s.seed,0,4294967295)&&(!s.lid||ready(s))&&(s.phase==='idle'||s.lid&&s.seed!==0)&&
    Number.isSafeInteger(s.count)&&s.count>=0&&(complete(s)?s.count===counts(s)[bins]:s.count===0);
}
function apply(s,a){
  const clear=delta=>({state:{...s,...delta,count:0,phase:'idle',read:false}});
  if(running(s)){
    if(a.type==='finish')return {state:{...s,count:counts(s)[bins],phase:'complete'}};
    return a.type==='stop'?clear({}):fail(wait);
  }
  switch(a.type){
    case 'fit':
      if(s.lid)return fail(open);
      if(parts.some(([id])=>id===a.part))return clear({[a.part]:!s[a.part]});
      break;
    case 'lid':return ready(s)?clear({lid:!s.lid}):fail(assembly);
    case 'material':
      if(s.lid)return fail(open);
      if([79,13].includes(a.value))return clear({material:a.value});
      break;
    case 'angleDeg':if(step(a.value,20,150))return clear({angleDeg:a.value});break;
    case 'energyMeV':if(step(a.value,4,8,.1))return clear({energyMeV:a.value});break;
    case 'countTime':if(step(a.value,5,60))return clear({countTime:a.value});break;
    case 'start':
      if(!ready(s))return fail(assembly);
      if(!s.lid)return fail(close);
      return {state:{...s,phase:'running',count:0,read:false,seed:(s.seed+1)>>>0||1}};
    case 'read':
      return complete(s)?{state:{...s,read:true}}:fail(!ready(s)?assembly:!s.lid?close:run);
    case 'reset':return clear({});
  }
}
function guide(s,fmt,str){
  if(!s.source)return str('Chạm cụm phát α ảo để gắn vào phía trái buồng.','Tap the simulated emitter to install it on the left.');
  if(!s.foil)return str('Gắn khung lá kim loại vào tâm đĩa chia độ.','Mount the target frame at the centre of the dial.');
  if(!s.detector)return str('Lắp đầu dò vào tay quay rồi kéo dọc cung chia độ.','Fit the detector to the arm and drag along the arc.');
  if(!s.lid)return str(...close);
  if(running(s))return str('Bộ đếm đang chạy nhanh. Các vệt chỉ minh họa một số hạt.','Counting in accelerated time. Tracks illustrate selected particles.');
  if(!complete(s))return str(...run);
  return s.read?str(...msg.ready):str('Đọc N rồi so sánh N/t với tốc độ kì vọng.','Read N, then compare N/t with the expected rate.');
}
function reading(s){
  return {angleDeg:s.angleDeg,rate:round(s.count/s.countTime,4),material:s.material,energyMeV:s.energyMeV,
    count:s.count,countTime:s.countTime,expected:round(rate(s),4),impactFm:round(impact(s),2)};
}
export const practice=instrument('rutherford',{
  defaults,parts,valid,apply,reading,guide,duration:s=>1200+30*s.countTime,
  columns:[col('angleDeg','Góc tán xạ','Scattering angle','°'),col('rate','Tốc độ đo','Measured rate','s⁻¹'),
    col('material','Điện tích hạt nhân Z','Atomic number Z'),col('energyMeV','Năng lượng α','Alpha energy','MeV'),
    col('count','Số đếm N','Counts N'),col('countTime','Thời gian','Time','s'),col('expected','Kì vọng','Expected rate','s⁻¹'),
    col('impactFm','Tham số va chạm b','Impact parameter b','fm')],
  fields:[field('material','Lá kim loại','Target foil','',13,79,1,{options:[79,13],off:running,
    describe:(v,t)=>t(v===79?['Au · Vàng (79)','Au · Gold (79)']:['Al · Nhôm (13)','Al · Aluminium (13)'])}),
    field('angleDeg','Góc đầu dò','Detector angle','°',20,150,1,{off:running}),
    field('energyMeV','Năng lượng α','Alpha energy','MeV',4,8,.1,{off:running}),
    field('countTime','Thời gian đếm','Count time','s',5,60,1,{off:running})],
  ops:[{...op('lid'),label:s=>s.lid?['Mở nắp','Open lid']:['Đóng nắp','Close lid'],off:running,pressed:s=>s.lid},
    start('Đếm hạt','Count'),op('read','Đọc số đếm','Read counter',undefined,{main:true,below:true})],
  next:s=>!s.lid?{type:'lid'}:complete(s)&&!s.read?{type:'read'}:go(s),
  views:[['dial','Thang góc','Dial'],['foil','Lá kim loại','Target'],['detector','Đầu dò','Detector'],['monitor','Đồ thị','Graph']],
  values(s,fmt,str){
    const n=s.liveCount??s.count;
    return [['θ',(s.material===79?'Au':'Al')+' · '+s.angleDeg+'°'],[str('Số đếm N','Counts N'),s.phase==='idle'?'—':String(n)],
      [running(s)?str('Thời gian','Time'):'N / t',running(s)?fmt(s.seconds??0,1)+' s':complete(s)?fmt(n/s.countTime,2)+' s⁻¹':'—']];
  }
});
