import {experiments} from '../experiments.js?v=59';
import {evaluate} from '../models.js?v=74';
import {mount} from './circular-lab-controls.js?v=175';

const id='circular';
const defaults={radius:.3,v:1.2,m:.2};
const fields=Object.fromEntries(experiments.find(experiment=>experiment.id===id).params
  .filter(({key})=>key!=='t').map(field=>[field.key,{...field,value:defaults[field.key]}]));
const spans=[.5,3,15];
const columns=[
  {key:'speedSquared',label:['Bình phương tốc độ','Speed squared'],unit:'m²/s²'},
  {key:'forceN',label:['Lực hướng tâm','Centripetal force'],unit:'N'},
  {key:'radiusM',label:['Bán kính','Radius'],unit:'m'},
  {key:'speedMs',label:['Tốc độ tiếp tuyến','Tangential speed'],unit:'m/s'},
  {key:'massKg',label:['Khối lượng','Mass'],unit:'kg'},
  {key:'accelerationMs2',label:['Gia tốc hướng tâm','Centripetal acceleration'],unit:'m/s²'},
  {key:'periodS',label:['Chu kì từ hai xung','Period from two pulses'],unit:'s'},
  {key:'sampleTimeS',label:['Thời điểm xung thứ hai','Second pulse time'],unit:'s'}
];
const copy={
  invalid:['Thông số nằm ngoài giới hạn của bàn quay.','The setting is outside the turntable limits.'],
  arm:['Gắn tay quay vào trục trước.','Fit the arm to the axle first.'],
  object:['Khóa quả nặng vào con trượt trước khi chạy.','Lock the mass on its carriage before starting.'],
  gate:['Gắn cổng quang trên thanh cố định trước khi chạy.','Fit the photogate to the stationary guide before starting.'],
  align:['Cổng quang nằm lệch quỹ đạo. Dời cổng về đúng bán kính rồi chạy lại.','The beam missed the orbit. Align the gate radius and try again.'],
  busy:['Bàn đang quay. Chờ lấy đủ hai xung.','The turntable is running. Wait for two pulses.'],
  done:['Cổng quang đã chốt hai xung liên tiếp.','The photogate has latched two successive pulses.'],
  span:['Chọn thang lớn hơn hoặc thu bán kính và cổng quang lại trước.','Choose a wider span, or move the mass and gate inward first.'],
  drop:['Đưa dụng cụ đến đúng ngàm lắp trên bàn quay.','Drop the instrument on its mount on the turntable.']
};
const initial=()=>({arm:false,locked:false,gate:null,span:spans[0],...defaults,phase:'setup'});
const round=(n,digits=3)=>Number(n.toFixed(digits))||0;
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const onGrid=(n,{min,max,step})=>Number.isFinite(n)&&n>=min&&n<=max
  &&Math.abs((n-min)/step-Math.round((n-min)/step))<1e-8;
export const circularAperture=span=>Math.max(.015,span/100);
export const circularAligned=state=>state.gate!==null&&Math.abs(state.gate-state.radius)<=circularAperture(state.span)+1e-12;
export const circularSample=(state,t=0)=>evaluate(id,{radius:state.radius,v:state.v,m:state.m,t});

// The flag starts under the beam. Ignore the initial occupation and count
// re-entries at T and 2T. A missed gate still leaves the motion observable.
export function circularPose(s,elapsedS) {
  const omega=s.v/s.radius,period=2*Math.PI/omega;
  const atRest=s.phase==='captured'||s.phase==='missed';
  const t=Math.min(2*period,Math.max(0,elapsedS??(atRest?2*period:0)));
  // 2πr/v and 2π/(v/r) can straddle a pulse by a few floating-point ulps.
  const turns=t/period+4*Number.EPSILON;
  const pulses=circularAligned(s)?Math.floor(turns):0;
  return {...circularSample(s,t),omega,pulses};
}

function validate(s) {
  if(!plain(s))return false;
  // Legacy states have exactly eight fields. Recorded runs remain readable
  // after a reload, but need a new rotation before they can be recorded again.
  const recorded=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==(recorded?9:8)||recorded&&(s.phase!=='captured'||s.recorded!==true))return false;
  if(typeof s.arm!=='boolean'||typeof s.locked!=='boolean'||s.locked&&!s.arm
      ||!spans.includes(s.span)||!['setup','running','missed','captured'].includes(s.phase)
      ||!Object.entries(fields).every(([key,field])=>onGrid(s[key],field))
      ||s.radius>s.span||s.gate!==null&&(!onGrid(s.gate,fields.radius)||s.gate>s.span)) return false;
  if(s.phase==='setup') return true;
  if(!s.locked||s.gate===null) return false;
  return s.phase==='running'||(s.phase==='captured')===circularAligned(s);
}

function apply(s,action) {
  if(!validate(s)||!plain(action)) return {message:copy.invalid};
  const change=patch=>{
    const state={...s,phase:'setup',...patch};
    delete state.recorded;
    return {state};
  };
  if(s.phase==='running') {
    if(action.type==='cancel')return change({});
    const arrival=2*circularSample(s).period;
    if(action.type!=='finish'||!Number.isFinite(action.elapsedS)||action.elapsedS<arrival-1e-10||action.elapsedS>arrival+.01) {
      return {message:copy.busy};
    }
    const aligned=circularAligned(s);
    return {...change({phase:aligned?'captured':'missed'}),message:aligned?copy.done:copy.align};
  }
  switch(action.type) {
    case 'clear':
      return {state:initial()};
    case 'defaults':
      return change({...defaults,span:spans[0],gate:s.gate===null?null:defaults.radius});
    case 'fit':
      if(action.part==='arm'&&!s.arm) return change({arm:true});
      if(action.part==='mass'&&!s.locked) return s.arm?change({locked:true}):{message:copy.arm};
      if(action.part==='gate'&&s.gate===null) return change({gate:s.radius});
      break;
    case 'setting':
      if(Object.hasOwn(fields,action.key)&&onGrid(action.value,fields[action.key])) {
        if(action.key==='radius'&&action.value>s.span) return {message:copy.span};
        return change({[action.key]:action.value});
      }
      break;
    case 'gate':
      if(s.gate===null) return {message:copy.gate};
      if(onGrid(action.radius,fields.radius)&&action.radius<=s.span) return change({gate:action.radius});
      break;
    case 'span':
      if(spans.includes(action.value)) return s.radius<=action.value&&(s.gate??0)<=action.value?change({span:action.value}):{message:copy.span};
      break;
    case 'missed-drop':
      return {message:copy.drop};
    case 'start':
      if(!s.arm) return {message:copy.arm};
      if(!s.locked) return {message:copy.object};
      if(s.gate===null) return {message:copy.gate};
      return change({phase:'running'});
  }
  return {message:copy.invalid};
}
function measure(s) {
  if(!validate(s)||s.phase!=='captured') return null;
  const reading=circularSample(s);
  return {
    speedSquared:round(s.v**2,4),forceN:round(reading.force,reading.force<.001?8:4),
    radiusM:s.radius,speedMs:s.v,massKg:s.m,
    accelerationMs2:round(reading.acc,4),periodS:round(reading.period),sampleTimeS:round(reading.period*2)
  };
}

export const circularModel={
  id,name:['Chuyển động tròn đều','Uniform circular motion'],
  prompt:['Lắp tay quay vào trục, khóa quả nặng trên tay quay và đưa cổng quang đến quỹ đạo. Cho bàn quay để thu hai xung.','Fit the arm to the axle, lock on the mass and move the photogate into the orbit. Start turning to capture two pulses.'],
  task:['Giữ bán kính và khối lượng. Đo ở hai tốc độ có tỉ số 2:1 rồi so lực hướng tâm. Đổi bán kính, lặp lại và quan sát hướng của lực và vận tốc.','Keep the radius and mass fixed. Measure with a 2:1 speed ratio and compare centripetal force. Change radius, repeat and observe the force and velocity directions.'],
  limitations:['Mô hình chuyển động tròn đều trong mặt phẳng ngang. Mũi tên chỉ hướng. Cổng quang ghi hai lần vật trở lại sau khi xuất phát. T = t₂ − t₁, ω = 2π/T, gia tốc hướng tâm a = v²/r và lực hướng tâm F = ma. Đồng hồ hiển thị đến 0,001 s. Phép tính dùng thời gian chưa làm tròn. Hình động có thể nhanh hoặc chậm hơn thời gian đo.','The model describes uniform circular motion in a horizontal plane. Arrows show directions. The gate registers the first two returns after launch. T = t₂ − t₁, ω = 2π/T, a = v²/r and F = ma. The timer displays to 0.001 s. Calculations use unrounded times. Animation speed can differ from the measurement clock.'],
  columns,initial,validate,apply,measure,
  canRecord:s=>validate(s)&&s.phase==='captured'&&!s.recorded,
  afterRecord:s=>({...s,recorded:true}),
  validateReading(s,values) {
    const expected=measure(s);
    if(!expected||!plain(values)||Object.keys(values).length!==columns.length)return false;
    return columns.every(({key})=>{
      if(values[key]===expected[key])return true;
      // Original transfers rounded very small forces to 0.0000 N.
      return key==='forceN'&&!s.recorded&&values[key]===round(circularSample(s).force,4);
    });
  }
};

export const practice={
  ...circularModel,
  mount(host,api){
    return mount(host,{...api,fields,spans,circularSample,circularPose,circularAligned,circularAperture});
  }
};
