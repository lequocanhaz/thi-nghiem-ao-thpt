import {labels as commonLabels, hints as commonHints} from './heat-lab-model.js?v=149';

// Open calorimeter, 1 atm. Use SI quantities in the two energy balances.
// Only the water is weighed after taring the complete dry assembly.
const C = 4180;        // J/(kg·K)
const L = 2260000;     // J/kg
const cold = 80, hot = 100; // °C
const sequence = Object.freeze(['vessel','heater','probe','tare','water','red','black','outRed','outBlack']);
export const parts = mode => mode === 'vapor' ? sequence : undefined;
export const labels = Object.fromEntries(sequence.map(key=>[key,commonLabels[key]]));
export function hints(mode,key) {
  switch(key) {
    case 'vessel': return ['Đặt bình cách nhiệt rỗng lên cân. Để hở miệng bình cho hơi thoát ra.',
      'Set the empty insulated vessel on the balance. Keep the steam outlet open.'];
    case 'heater': return ['Gắn dây nung gần đáy bình. Giữ nguồn điện ở trạng thái tắt.',
      'Fit the heating coil near the bottom. Keep the power off.'];
    case 'probe': return ['Gắn nhiệt kế sao cho đầu dò nằm giữa bình, cách dây nung và thành bình.',
      'Fit the thermometer with the probe clear of the heater and the vessel wall.'];
    case 'tare': return ['Trừ bì cả bình khô, dây nung và nhiệt kế. Kiểm tra cân chỉ 0,0 g.',
      'Tare the dry vessel, heater and thermometer together. Check that the balance reads 0.0 g.'];
    case 'water': return ['Rót nước ở 80 °C cho ngập dây nung và đầu dò. Đọc số chỉ cân.',
      'Pour in water at 80 °C to cover the coil and probe. Read the balance.'];
    default: return commonHints(mode,key);
  }
}

function initial() {
  return {mode:'vapor',step:0,phase:'ready',time:0,power:48,mass:200,duration:600,recorded:false};
}
const reset = s => ({...s,phase:'ready',time:0,recorded:false});
const assembled = s => s.step === sequence.length;
const boilingTime = s => s.mass*C*(hot-cold)/(1000*s.power);
const endTime = s => boilingTime(s)+s.duration;

export function read(s,time=s.time) {
  const boil=boilingTime(s),end=boil+s.duration;
  const t=Math.max(0,Math.min(time,end));
  const elapsed=t===end ? s.duration : Math.max(0,t-boil);
  const temp=t>=boil ? hot : Math.round(100*(cold+(hot-cold)*t/boil))/100;
  // The clock is zeroed at boiling. Half ticks must survive subtracting two
  // large floating-point timestamps. The balance measures *remaining* mass
  // from the continuous process, independently of the timer's resolution.
  const ticks=Math.round(10*(elapsed+Number.EPSILON*t));
  const remainingTicks=Math.round((s.mass-s.power*elapsed*1000/L)*10);
  const lossTicks=10*s.mass-remainingTicks;
  const dt=ticks/10, energy=s.power*ticks/10;
  // Compute the estimate strictly from the displayed readings, in J/kg.
  const result=assembled(s) && ticks>0 && lossTicks>0
    ? Math.round(s.power*ticks*1000/lossTicks) : null;
  return {t,end,boil,dt,temp,energy,remaining:remainingTicks/10,loss:lossTicks/10,result};
}

const plain = x=>x!==null && typeof x==='object' && Object.getPrototypeOf(x)===Object.prototype;
const range = (x,lo,hi,step)=>Number.isInteger(x) && x>=lo && x<=hi && (x-lo)%step===0;
function setting(key,x) {
  switch(key) {
    case 'mass': return range(x,120,300,10);
    case 'power': return range(x,12,60,1);
    case 'duration': return range(x,120,900,60);
    default: return false;
  }
}
const keys=Object.keys(initial());
function validate(s) {
  if(!plain(s) || Object.keys(s).length!==keys.length || !keys.every(k=>Object.hasOwn(s,k)) ||
     s.mode!=='vapor' || !range(s.step,0,sequence.length,1) || !Number.isFinite(s.time) || s.time<0 ||
     typeof s.recorded!=='boolean' || !['mass','power','duration'].every(k=>setting(k,s[k])))return false;
  if(s.phase==='ready')return s.time===0 && !s.recorded;
  if(!assembled(s) || (s.recorded && read(s).result===null))return false;
  const end=endTime(s);
  if(s.phase==='done')return s.time===end;
  return s.time<end && (s.phase==='running'||(s.phase==='paused' && s.time>0));
}

const invalid={message:['Kiểm tra thao tác và thông số đo.','Check the action and settings.']};
const stopFirst={message:['Đặt lại lượt đo trước khi đổi thiết lập.','Reset this trial before changing the settings.']};
function stop(s,time) {
  const end=endTime(s);
  if(!Number.isFinite(time) || time<s.time || time>end)return invalid;
  if(time===0)return {state:reset(s)};
  const r=read(s,time);
  const state={...s,time,phase:time===end?'done':'paused',recorded:s.recorded && r.dt===read(s).dt};
  if(time<r.boil)return {state,message:[
    'Nước đang nóng lên. Đợi nước sôi ở 100 °C rồi mới tính thời gian hóa hơi.',
    'The water is warming up. Start timing vaporization at the boiling point of 100 °C.'
  ]};
  if(r.result===null)return {state,message:[
    'Lấy số cân lúc nước bắt đầu sôi làm m₀. Tiếp tục đun cho đến khi số cân giảm ít nhất 0,1 g.',
    'Use the mass at boiling as m₀. Continue until the balance reading drops by at least 0.1 g.'
  ]};
  return {state};
}
function apply(s,action) {
  if(!validate(s) || !plain(action))return invalid;
  const {type,key,value,time}=action;
  if(type==='clear')return {state:initial()};
  if(type==='reset')return {state:reset(s)};
  if(s.phase==='running'){
    if(type==='finish')return stop(s,endTime(s));
    return type==='pause'?stop(s,time):stopFirst;
  }
  if(type==='set'){
    if(s.phase==='paused')return stopFirst;
    if(!setting(key,value))return invalid;
    return {state:s[key]===value?s:reset({...s,[key]:value})};
  }
  if(!assembled(s)){
    const next=sequence[s.step];
    if(type!=='part' || key!==next)return {message:hints(s.mode,next)};
    return {state:{...s,step:s.step+1}};
  }
  if(type==='start')return {state:{...(s.phase==='paused'?s:reset(s)),phase:'running'}};
  return invalid;
}

const columns=[
  ['timeS','Thời gian sôi Δt','Boiling time Δt','s'],
  ['remainingG','Nước còn lại m','Remaining water m','g'],
  ['latentHeat','Nhiệt hóa hơi riêng L','Specific latent heat L','J/kg'],
  ['lossG','Khối lượng hóa hơi Δm','Vaporized mass Δm','g'],
  ['energyJ','Nhiệt lượng hóa hơi Q','Heat for vaporization Q','J'],
  ['initialG','Lúc bắt đầu sôi m₀','At boiling onset m₀','g'],
  ['powerW','Công suất P','Power P','W'],
  ['tempC','Nhiệt độ','Temperature','°C']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));
function measure(s) {
  if(!validate(s) || !['paused','done'].includes(s.phase))return null;
  const r=read(s);
  if(r.result===null)return null;
  return {lossG:r.loss,energyJ:r.energy,latentHeat:r.result,timeS:r.dt,
    initialG:s.mass,remainingG:r.remaining,powerW:s.power,tempC:r.temp};
}
const canRecord=s=>Boolean(measure(s) && !s.recorded);
export const vaporizationPractice={
  id:'vaporization',sessionKey:'quanh-practice-vaporization-heat-v1',
  name:['Đo nhiệt hóa hơi riêng của nước','Measuring the specific latent heat of vaporization of water'],
  prompt:[
    'Lắp bình, trừ bì rồi rót nước. Khi nước sôi, theo dõi khối lượng giảm trên cân và công suất trên oát kế.',
    'Assemble and tare the vessel, then add water. Once boiling starts, track the falling mass and the wattmeter reading.'
  ],
  task:[
    'Đọc m₀ lúc nước bắt đầu sôi. Cứ 120 s, ghi khối lượng còn lại m và công suất P. Tính L = PΔt/(m₀ − m) với khối lượng tính bằng kg. Giữ P không đổi. Từ đồ thị m theo thời gian sôi, lấy độ lớn độ dốc k (g/s). Đối chiếu với L = 1 000 P/k (J/kg).',
    'Read m₀ at the onset of boiling. Every 120 s, record the remaining mass m and power P. Compute L = PΔt/(m₀ − m) with masses in kg. At fixed power P, find the absolute slope k (g/s) of the remaining mass versus boiling time. Compare with L = 1,000 P/k (J/kg).'
  ],
  limitations:[
    'Ở 1 atm, nước được đun từ 80 °C đến 100 °C rồi sôi ở nhiệt độ không đổi. Đồng hồ đo Δt từ lúc bắt đầu sôi. Bỏ qua bay hơi trước khi sôi, nhiệt dung dụng cụ, ảnh hưởng của dây nối lên cân và nhiệt thất thoát. Cân chia 0,1 g, nhiệt kế 0,01 °C, đồng hồ 0,1 s và oát kế 1 W. Khi Δm nhỏ, sai số tương đối do làm tròn lớn.',
    'At 1 atm, water heats from 80 °C to 100 °C and boils at constant temperature. The timer starts at boiling. The model neglects evaporation during warm-up, apparatus heat capacity, lead forces on the balance and heat losses. Resolutions are 0.1 g, 0.01 °C, 0.1 s and 1 W. Small mass changes amplify relative rounding errors.'
  ],
  columns,initial,validate,apply,measure,canRecord,
  afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
  restoreState:s=>s.phase==='running'?{...s,phase:s.time>0?'paused':'ready'}:s,
  validateReading(s,values) {
    const expected=measure(s);
    return Boolean(expected && plain(values) && Object.keys(values).length===columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && values[key]===expected[key]));
  }
};
