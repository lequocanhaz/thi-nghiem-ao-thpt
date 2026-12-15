import {mount} from './newton-tube-controls.js?v=146';

const g = 9.81;
const radius = .015; // m, same cross-section for the two balls
const ball = {area:Math.PI * radius ** 2, volume:4/3 * Math.PI * radius ** 3, cd:.47};
const steel = {...ball, massG:111};
const foam = {...ball, massG:.3};
// A broadside feather is modelled as a thin sheet of constant projected area.
const feather = {massG:.1, area:.002, volume:0, cd:1.2};
const toMs = seconds => Math.round(seconds * 1000);

// Downward speed obeys dv/dt = a - k v², with buoyancy included in a.
// Integrate from rest and invert the distance at h to latch each detector.
// Both the animation and the measurement use these same independent clocks.
function fall(body, h, rho) {
  if (!rho) {
    const time = Math.sqrt(2*h/g);
    return {time, clearance:t => t >= time ? 0 : h - g*t*t/2};
  }
  const mass = body.massG / 1000;
  const a = g * (1 - rho*body.volume/mass);
  const k = rho * body.cd * body.area / (2*mass);
  const rate = Math.sqrt(a*k);
  const time = Math.acosh(Math.exp(k*h)) / rate;
  return {time, clearance:t => t >= time ? 0 : Math.max(0, h - Math.log(Math.cosh(rate*t))/k)};
}

export function simulate({heightCm, pair, vacuum}) {
  const h = heightCm / 100;
  const light = pair === 'feather' ? feather : foam;
  const rho = vacuum ? 0 : 1.2;
  const a = fall(steel, h, rho), b = fall(light, h, rho);
  return {
    duration:Math.max(a.time,b.time), heavyTime:a.time, lightTime:b.time,
    massHeavyG:steel.massG, massLightG:light.massG, pressureKPa:vacuum ? 0 : 101.3,
    deltaS:(toMs(b.time)-toMs(a.time))/1000,
    at(seconds) {
      const t = Math.max(0,seconds);
      return {heavyM:a.clearance(t), lightM:b.clearance(t)};
    }
  };
}

const parts = ['tube','heavy','light','lid','hose'];
const nextSteps = [
  ['Gắn ống Newton vào đế trước.', 'Fit the Newton tube into its base first.'],
  ['Đặt bi thép vào chốt thả bên trái.', 'Load the steel ball into the left holder.'],
  ['Gắn vật nhẹ vào chốt thả bên phải.', 'Load the light object into the right holder.'],
  ['Đậy nắp để làm kín ống.', 'Fit the lid to seal the tube.'],
  ['Nối ống dẫn với bơm trước khi thí nghiệm.', 'Connect the hose to the pump before starting.']
];
const initial = () => ({heightCm:100, stage:0, vacuum:false, phase:'ready', pair:'balls'});
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const validHeight = cm => Number.isInteger(cm) && cm >= 20 && cm <= 200 && cm % 5 === 0;
const validPair = value => value === 'balls' || value === 'feather';
function validate(s) {
  return plain(s) && Object.keys(s).length === 5 && validHeight(s.heightCm) && validPair(s.pair)
    && Number.isInteger(s.stage) && s.stage >= 0 && s.stage <= parts.length
    && typeof s.vacuum === 'boolean' && ['ready','falling','done'].includes(s.phase)
    && (s.stage === parts.length || (!s.vacuum && s.phase === 'ready'));
}

function apply(s,action) {
  const invalid = {message:['Kiểm tra dụng cụ và thử lại.', 'Check the apparatus and try again.']};
  if (!validate(s) || !plain(action)) return invalid;
  const {type,key,value} = action;
  if (type === 'reset') return {state:{...s, phase:'ready'}};
  if (s.phase === 'falling') {
    if (type !== 'finish' || !Number.isFinite(action.elapsedS)
        || Math.abs(action.elapsedS - simulate(s).duration) > 1e-8)
      return {message:['Chờ cả hai vật chạm đệm hoặc đặt lại để dừng lượt thả.', 'Wait for both objects to land or reset to stop the drop.']};
    return {state:{...s, phase:'done'}};
  }
  if (type === 'disassemble') return {state:initial()};
  if (type === 'setting' && key === 'heightCm') {
    if (!validHeight(value)) return {message:['Chọn từ 20 đến 200 cm theo vạch 5 cm.', 'Choose a 5 cm mark between 20 and 200 cm.']};
    return {state:value === s.heightCm ? s : {...s, heightCm:value, phase:'ready'}};
  }
  if (type === 'setting' && key === 'pair' && validPair(value)) {
    if (value === s.pair) return {state:s};
    // Vent and open the tube before replacing the specimen.
    return {state:{...s, pair:value, phase:'ready', stage:Math.min(s.stage,2), vacuum:false}};
  }
  if (s.stage < parts.length) {
    if (type === 'attach' && action.part === parts[s.stage]) return {state:{...s, stage:s.stage+1}};
    return {message:nextSteps[s.stage]};
  }
  if (type === 'setting' && key === 'vacuum' && typeof value === 'boolean')
    return {state:value === s.vacuum ? s : {...s, vacuum:value, phase:'ready'}};
  if (type === 'release') return {state:{...s, phase:'falling'}};
  return invalid;
}

const columns = [
  ['timeSquaredS2','Bình phương thời gian bi thép t₁²','Squared steel ball time t₁²','s²'],
  ['heightM','Độ cao h','Drop height h','m'],
  ['timeS','Bi thép t₁','Steel ball t₁','s'],
  ['lightTimeS','Vật nhẹ t₂','Light object t₂','s'],
  ['deltaS','Chênh lệch t₂ − t₁','Difference t₂ − t₁','s'],
  ['massHeavyG','Khối lượng bi thép','Steel ball mass','g'],
  ['massLightG','Khối lượng vật nhẹ','Light object mass','g'],
  ['pressureKPa','Áp suất trong ống','Tube pressure','kPa']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

function measure(s) {
  if (!validate(s) || s.phase !== 'done') return null;
  const {heavyTime,lightTime,deltaS,massHeavyG,massLightG,pressureKPa} = simulate(s);
  const ms = toMs(heavyTime);
  return {
    timeSquaredS2:ms*ms/1e6, heightM:s.heightCm/100, timeS:ms/1000,
    lightTimeS:toMs(lightTime)/1000, deltaS, massHeavyG, massLightG, pressureKPa
  };
}

export const practice = {
  id:'freefall', sessionKey:'quanh-practice-freefall-tube-v1',
  name:['Rơi tự do trong ống Newton','Free fall in a Newton tube'],
  prompt:['Lắp ống, đặt hai vật vào chốt, đậy nắp và nối bơm. Thả đồng thời hai vật trong không khí rồi hút chân không và thả lại từ cùng độ cao.',
    'Fit the tube, load both objects, close the lid and connect the pump. Release both in air, then evacuate the tube and repeat from the same height.'],
  task:['So sánh thời gian rơi của hai bi cùng đường kính nhưng khác khối lượng. Thử thay bi xốp bằng lông vũ. Trong chân không, vật nào chạm đệm trước? Đo ở ba độ cao trong chân không rồi nhân đôi độ dốc đồ thị h theo t₁² để ước lượng g.',
    'Compare two balls of equal diameter but different masses. Replace the foam ball with a feather. Which object lands first in vacuum? Measure at three heights in vacuum, then double the slope of h versus t₁² to estimate g.'],
  limitations:[
    'Hai vật được thả từ trạng thái nghỉ. Độ cao đo từ đáy mỗi vật đến đệm, chia vạch 5 cm. Hình vật được phóng to. Chênh lệch thời gian tính từ hai số chỉ đến 0,001 s. Trong chân không lí tưởng, h = gt²/2 với g = 9,81 m/s². Trong không khí (ρ = 1,2 kg/m³), lực cản có độ lớn ρCᴅAv²/2. Hai bi đường kính 3 cm có Cᴅ = 0,47 và chịu lực đẩy Ác-si-mét. Lông vũ được coi như tấm mỏng nằm ngang (A = 20 cm², Cᴅ = 1,2), bỏ qua lực đẩy, sự xoay và chao đảo. Các hệ số là giả định của mô hình.',
    'Both objects start from rest. Height is the clearance below each object, marked every 5 cm. Objects are enlarged for visibility. The difference uses the two timer readings to 0.001 s. In ideal vacuum, h = gt²/2 with g = 9.81 m/s². In air (ρ = 1.2 kg/m³), drag has magnitude ρCᴅAv²/2. Both 3 cm balls have Cᴅ = 0.47 and experience buoyancy. The feather is a horizontal thin sheet (A = 20 cm², Cᴅ = 1.2), neglecting buoyancy, rotation and flutter. The coefficients are model assumptions.'
  ],
  columns, initial, validate, apply, measure,
  mount:(host,env)=>mount(host,env,simulate),
  validateReading(s,values) {
    const expected = measure(s);
    return Boolean(expected && plain(values) && Object.keys(values).length === columns.length
      && columns.every(({key})=>values[key] === expected[key]));
  }
};
