// Electrical calorimetry. SI energy balances are evaluated analytically.
// The balance and thermometer round their signals independently. Estimates
// are obtained from the instrument digits available to the student.
const C_WATER = 4180;    // J/(kg K)
const FUSION = 334000;   // J/kg
const AMBIENT_W = 6.68; // same heat leak into each funnel at 0 °C

const leads = ['red','black','outRed','outBlack'];
const immersion = ['heater','probe','stir',...leads];
const stages = {
  water: Object.freeze(['vessel','tare','water',...immersion]),
  ice: Object.freeze(['cups','tare','funnels','ice','heater',...leads,'align']),
  melt: Object.freeze(['vessel','tare','ice','water',...immersion])
};
export const parts = mode => stages[mode];

export const labels = {
  vessel: ['Đặt bình','Set vessel'],
  cups: ['Hai cốc','Cups A & B'],
  tare: ['Trừ bì','Tare'],
  funnels: ['Hai phễu','Funnels'],
  ice: ['Thêm đá','Add ice'],
  water: ['Rót nước','Pour water'],
  heater: ['Dây nung','Heater'],
  probe: ['Nhiệt kế','Thermometer'],
  stir: ['Que khuấy','Stirrer'],
  red: ['Nguồn +','Supply +'],
  black: ['Nguồn −','Supply −'],
  outRed: ['Tải +','Load +'],
  outBlack: ['Tải −','Load −'],
  align: ['Hứng nước','Collect']
};
const instructions = {
  vessel:['Đặt bình nhiệt lượng kế rỗng lên cân.','Set the empty calorimeter on the balance.'],
  cups:['Đặt hai cốc khô A và B lên hai cân riêng.','Put dry cups A and B on separate balances.'],
  funnels:['Gắn hai phễu lọc lên giá, tạm để nước chảy ra ngoài cốc.',
    'Clamp the funnels to the stand. Let them drain outside the cups for now.'],
  probe:['Cắm đầu dò vào giữa nước, tránh thành bình và dây nung.',
    'Immerse the probe away from the wall and heater.'],
  stir:['Lắp que khuấy để khuấy đều suốt thời gian đo.',
    'Fit the stirrer to keep the sample mixed throughout the run.'],
  red:['Nối cực dương của nguồn với cổng vào (+) trên oát kế.',
    'Connect the positive supply terminal to the (+) input of the wattmeter.'],
  black:['Nối cực âm của nguồn với cổng vào (−) trên oát kế.',
    'Connect the negative supply terminal to the (−) input of the wattmeter.'],
  outRed:['Nối cổng ra (+) của oát kế với chốt đỏ của dây nung.',
    'Connect the (+) output of the wattmeter to the red heater terminal.'],
  outBlack:['Nối cổng ra (−) của oát kế với chốt đen của dây nung.',
    'Connect the (−) output of the wattmeter to the black heater terminal.'],
  align:['Sau khi giọt chảy đều, đưa hai cốc vào hứng cùng lúc ở mốc 0 s.',
    'Once the drips are steady, align both cups for simultaneous collection at 0 s.']
};
export function hints(mode,key) {
  const pair = mode==='ice';
  switch(key) {
    case 'tare': return pair
      ? ['Trừ bì cả hai cốc để mỗi cân chỉ 0,0 g.','Tare both cups so each balance reads 0.0 g.']
      : ['Trừ bì bình rỗng để cân chỉ 0,0 g.','Tare the empty vessel to read 0.0 g.'];
    case 'ice': return pair
      ? ['Cho lượng đá vụn bằng nhau ở 0 °C vào hai phễu.','Add equal masses of crushed ice at 0 °C to both funnels.']
      : ['Cân riêng lượng nước đá đang tan ở 0 °C trước khi thêm nước.','Weigh the melting ice at 0 °C before adding water.'];
    case 'water': return mode==='melt'
      ? ['Thêm 100 g nước ở 0 °C để ngập dây nung. Giữ số cân đá ban đầu.','Add 100 g of water at 0 °C to cover the heater. Keep the initial ice reading.']
      : ['Rót nước ở 25 °C và đọc khối lượng nước trên cân.','Pour water at 25 °C and read its mass on the balance.'];
    case 'heater': return pair
      ? ['Đặt dây nung vào đá trong phễu A. Phễu B để đối chứng.','Place the heater in the ice in A. Leave B unheated as the control.']
      : ['Nhúng ngập phần dây nung trong bình.','Immerse the heating coil fully in the vessel.'];
    default: return instructions[key];
  }
}

const massLimits = {water:[100,300], ice:[160,300], melt:[20,100]};
function initial(mode) {
  return {mode,step:0,phase:'ready',time:0,power:48,mass:mode==='melt'?50:200,duration:600,recorded:false};
}
function reset(s) {
  return {...s,phase:'ready',time:0,recorded:false};
}
const endTime = s => s.mode==='melt' ? (FUSION/1000)*s.mass/s.power : s.duration;
const round = (x,digits) => Math.round(x*10**digits)/10**digits;
// Match the live timer's toFixed(1) at a half tick, even at fractional pauses.
const clockReading = seconds => Number(seconds.toFixed(1));
const netGrams = (a,b) => round(a-b,1);
const complete = s => s.step===parts(s.mode).length;

export function read(s,time=s.time) {
  const end=endTime(s), t=Math.max(0,Math.min(time,end));
  const water=s.mode==='water', pair=s.mode==='ice';
  const t0=water?25:0, seconds=clockReading(t);
  const energy=round(s.power*seconds,1);
  // In the stirred bath at 0 °C the cold water and ice start in equilibrium.
  // All net power goes to fusion until the last ice melts. In the two-funnel
  // rig the control receives the same steady environmental heat as A.
  const ambient=pair?AMBIENT_W*t:0;
  const meltA=water?0:Math.min(s.mass,(s.power*t+ambient)*1000/FUSION);
  const meltB=pair?Math.min(s.mass,ambient*1000/FUSION):0;
  const a=round(meltA,1), b=round(meltB,1);
  const left=water || (!pair && t===end)?0:Math.max(0,s.mass-meltA);
  const leftB=pair?s.mass-meltB:0;
  const temp=water?round(t0+1000*s.power*t/(s.mass*C_WATER),2):0;
  const delta=water?round(temp-t0,2):0;
  const grams=netGrams(a,b);
  let result=null;
  if (complete(s) && seconds>0) {
    if (water && delta>0 && temp<100) result=Math.round(energy*1000/(s.mass*delta));
    if (pair && grams>0 && left>0) result=Math.round(energy*1000/grams);
    if (s.mode==='melt' && t===end) result=Math.round(energy*1000/s.mass);
  }
  return {t,end,temp,t0,energy,a,b,left,leftB,result};
}

const plain = x => x!==null && typeof x==='object' && Object.getPrototypeOf(x)===Object.prototype;
const inRange = (n,min,max,step) => Number.isInteger(n) && n>=min && n<=max && (n-min)%step===0;
function validSetting(mode,key,value) {
  switch (key) {
    case 'power': return inRange(value,12,60,1);
    case 'duration': return inRange(value,120,900,60);
    case 'mass': return inRange(value,...massLimits[mode],10);
    default: return false;
  }
}
function blocked(s) {
  if(s.mode==='water' && read(s,s.duration).temp>=100) {
    return ['Nước sẽ đạt 100 °C. Giảm công suất, rút ngắn thời gian hoặc tăng lượng nước.',
      'Water would reach 100 °C. Lower the power, shorten the run or add more water.'];
  }
  if(s.mode==='ice' && (s.power+AMBIENT_W)*s.duration>=FUSION/1000*s.mass) {
    return ['Đá trong phễu A sẽ tan hết. Tăng lượng đá, giảm công suất hoặc rút ngắn thời gian.',
      'The ice in A would run out. Add more ice, lower the power or shorten the run.'];
  }
  return null;
}
const fixedKeys=Object.keys(initial('water'));
function validState(s,modes) {
  if(!plain(s) || Object.keys(s).length!==fixedKeys.length || !fixedKeys.every(k=>Object.hasOwn(s,k)) ||
     !modes.includes(s.mode) || !inRange(s.step,0,parts(s.mode).length,1) ||
     !['power','duration','mass'].every(k=>validSetting(s.mode,k,s[k])) ||
     typeof s.recorded!=='boolean' || !Number.isFinite(s.time) || s.time<0) return false;
  if(s.phase==='ready') return s.time===0 && !s.recorded;
  if(!complete(s) || blocked(s)) return false;
  const end=endTime(s);
  if(s.recorded && read(s).result===null) return false;
  if(s.phase==='done')return s.time===end;
  return s.time<end && (s.phase==='running' || (s.phase==='paused' && s.time>0));
}
const invalid={message:['Kiểm tra thao tác và thông số đo.','Check the action and measurement settings.']};
const stopFirst={message:['Đặt lại lượt đo trước khi đổi thiết lập.','Reset this trial before changing the settings.']};
function transition(s,action,modes) {
  if (!validState(s,modes) || !plain(action)) return invalid;
  const {type,key,value,time,mode}=action;
  if (type==='reset') return {state:reset(s)};
  if (type==='clear') return {state:initial(s.mode)};
  if (s.phase==='running') {
    const end=endTime(s);
    if(type==='finish')return {state:{...s,time:end,phase:'done',recorded:s.recorded&&clockReading(end)===clockReading(s.time)}};
    if(type!=='pause')return stopFirst;
    if(!Number.isFinite(time) || time<s.time || time>end)return invalid;
    const state={...s,time,phase:time===end?'done':'paused',
      recorded:s.recorded&&clockReading(time)===clockReading(s.time)};
    if(time===0)return {state:reset(s)};
    if(read(state).result===null) {
      const message=s.mode==='melt'
        ? ['Còn đá trong bình. Tiếp tục đến khi viên cuối cùng vừa tan.',
           'Ice remains. Continue until the last piece just melts.']
        : ['Chênh lệch chưa đủ một vạch chia. Tiếp tục đo thêm.',
           'The change is too small to resolve. Continue the run.'];
      return {state,message};
    }
    return {state};
  }
  if(type==='mode' && modes.includes(mode))return {state:mode===s.mode?s:initial(mode)};
  if(type==='set'){
    if(s.phase==='paused')return stopFirst;
    if(!validSetting(s.mode,key,value) || (key==='duration' && s.mode==='melt'))return invalid;
    if(s[key]===value)return {state:s};
    return {state:reset({...s,[key]:value})};
  }
  if(!complete(s)){
    const next=parts(s.mode)[s.step];
    if(type!=='part'||key!==next)return {message:hints(s.mode,next)};
    return {state:{...s,step:s.step+1}};
  }
  if(type==='start'){
    const message=blocked(s);
    if(message)return {message};
    return {state:{...(s.phase==='paused'?s:reset(s)),phase:'running'}};
  }
  return invalid;
}

const copy = {
  calorimetry:{
    name:['Đo nhiệt dung riêng của nước','Measuring the specific heat capacity of water'],
    prompt:[
      'Cân nước, lắp dây nung, nhiệt kế và que khuấy. Nối oát kế rồi đo nhiệt độ theo thời gian.',
      'Weigh the water and fit the heater, thermometer and stirrer. Connect the wattmeter and measure temperature over time.'
    ],
    task:[
      'Giữ nguyên công suất và khối lượng. Ghi ít nhất ba cặp thời gian và nhiệt độ. Tính c = Pt/(mΔT) với m tính bằng kg. Nếu tăng gấp đôi lượng nước, độ dốc của đồ thị thay đổi ra sao?',
      'Keep power and mass constant. Record at least three time and temperature pairs. Find c = Pt/(mΔT) with m in kg. How would doubling the water mass change the slope?'
    ],
    limitations:[
      'Nước ban đầu ở 25 °C, được khuấy đều và chưa sôi. Bỏ qua thất thoát nhiệt và nhiệt dung của dụng cụ. Tính nhiệt lượng từ công suất và thời gian đã đọc. Cân chia 0,1 g, nhiệt kế 0,01 °C, oát kế 1 W và đồng hồ 0,1 s. Nếu độ tăng nhiệt độ quá nhỏ, sai số tương đối do làm tròn sẽ lớn.',
      'Water starts at 25 °C and is stirred below boiling. Heat loss and the heat capacity of the apparatus are neglected. Energy uses the power and time readings. Resolutions are 0.1 g, 0.01 °C, 1 W and 0.1 s. A small temperature rise magnifies relative rounding errors.'
    ]
  },
  phasechange:{
    name:['Đo nhiệt nóng chảy riêng của nước đá','Measuring the specific latent heat of fusion of ice'],
    prompt:[
      'Cân hai cốc, lắp phễu và đặt dây nung ở A. Khi nước nhỏ đều, hứng cùng lúc để đo chênh lệch khối lượng. Với bình khuấy, đo thời gian đến khi đá vừa tan hết.',
      'Tare the cups, fit both funnels and heat A. Collect steady drips simultaneously to measure the mass difference. In the stirred vessel, time the melting of the last ice.'
    ],
    task:[
      'Tính λ = Pt/Δm với Δm tính bằng kg. Hai phễu cho Δm = mA − mB. Nếu chỉ dùng mA, giá trị λ sẽ lớn hơn hay nhỏ hơn? Đổi sang bình khuấy, lấy Δm bằng khối lượng đá ban đầu và so sánh hai kết quả.',
      'Calculate λ = Pt/Δm with Δm in kg. For the two funnels, Δm = mA − mB. Would using mA alone give a larger or smaller λ? Switch to the stirred vessel, use the initial ice mass for Δm and compare.'
    ],
    limitations:[
      'Đá và nước ở 0 °C. Cả hai phễu nhận nhiệt môi trường như nhau và còn đá khi dừng. Bình khuấy cách nhiệt chứa thêm 100 g nước ở 0 °C. Bỏ qua nhiệt dung dụng cụ. Cân chia 0,1 g, oát kế 1 W, đồng hồ 0,1 s. Sổ tay dùng mã 2 cho hai phễu và mã 1 cho bình khuấy. Với bình khuấy, A là lượng đá vừa tan hết và B quy ước bằng 0.',
      'Ice and water are at 0 °C. Both funnels absorb equal heat from the surroundings and retain ice throughout. The insulated stirred vessel contains an extra 100 g of water at 0 °C. Apparatus heat capacity is neglected. Resolutions are 0.1 g, 1 W and 0.1 s. In the notebook, 2 denotes the funnels and 1 the stirred vessel. For the vessel, A is the melted ice mass and B is set to zero.'
    ]
  }
};
const waterColumns = [
  ['timeS','Thời gian','Time','s'],
  ['tempC','Nhiệt độ','Temperature','°C'],
  ['specificHeat','Nhiệt dung riêng c','Specific heat capacity c','J/(kg·K)'],
  ['massG','Nước','Water','g'],
  ['deltaK','Độ tăng ΔT','Rise ΔT','K'],
  ['initialC','Nhiệt độ đầu','Initial temperature','°C'],
  ['powerW','Công suất','Power','W'],
  ['energyJ','Nhiệt lượng','Heat','J']
];
const iceColumns = [
  ['netMassG','Khối lượng Δm','Net mass Δm','g'],
  ['energyJ','Nhiệt lượng do dây nung','Heat from heater','J'],
  ['latentHeat','Nhiệt nóng chảy riêng λ','Specific latent heat λ','J/kg'],
  ['powerW','Công suất','Power','W'],
  ['timeS','Thời gian','Time','s'],
  ['massG','Đá ban đầu mỗi bên','Initial ice per vessel','g'],
  ['aG','Đá tan A','Melted ice A','g'],
  ['bG','Đá tan B','Melted ice B','g'],
  ['method','Phương pháp','Method','1/2']
];

export function makeModel(id) {
  if (typeof id!=='string' || !Object.hasOwn(copy,id)) throw new RangeError('Unknown calorimetry experiment');
  const water=id==='calorimetry', modes=water?['water']:['ice','melt'];
  const columns=(water?waterColumns:iceColumns).map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));
  const validate=s=>validState(s,modes);
  function measure(s) {
    if(!validate(s) || !['paused','done'].includes(s.phase))return null;
    const {t,temp,t0,a,b,energy,result}=read(s);
    if(result===null)return null;
    const common={timeS:clockReading(t),energyJ:energy,powerW:s.power,massG:s.mass};
    return water
      ? {...common,tempC:temp,initialC:t0,deltaK:round(temp-t0,2),specificHeat:result}
      : {...common,netMassG:netGrams(a,b),aG:a,bG:b,latentHeat:result,method:s.mode==='ice'?2:1};
  }
  const canRecord=s=>Boolean(measure(s) && !s.recorded);
  return {
    id, sessionKey:'quanh-practice-'+id+'-heat-v1', ...copy[id],
    columns, initial:()=>initial(modes[0]), validate, measure, canRecord,
    apply:(s,action)=>transition(s,action,modes),
    restoreState:s=>s.phase==='running'?{...s,phase:s.time>0?'paused':'ready'}:s,
    afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
    validateReading(s,values) {
      const expected=measure(s);
      return Boolean(expected && plain(values) && Object.keys(values).length===columns.length &&
        columns.every(({key})=>Object.hasOwn(values,key) && values[key]===expected[key]));
    }
  };
}
