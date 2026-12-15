import {mount} from './horizontal-controls.js?v=144';

const g = 9.81;
export const settings = {
  heightCm: {min:20, max:100, step:1},
  speedMs: {min:.5, max:3.25, step:.05},
  targetCm: {min:10, max:148, step:1}
};

const columns = [
  ['speedMs','Tốc độ đầu','Launch speed','m/s'],
  ['rangeM','Tầm xa','Horizontal range','m'],
  ['timeS','Thời gian bi cam','Orange ball flight time','s'],
  ['heightM','Độ cao thả','Release height','m'],
  ['vxMs','Vận tốc ngang','Horizontal velocity','m/s'],
  ['vyMs','Vận tốc đứng khi chạm','Vertical impact velocity','m/s'],
  ['trayM','Tâm vòng đích','Target center','m'],
  ['offsetM','Độ lệch có dấu','Signed offset','m'],
  ['freeFallS','Thời gian bi xanh','Blue ball fall time','s'],
  ['hit','Trúng đích','On target','0/1']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

// SI throughout the flight. Both balls start with zero vertical velocity
// and share this exact vertical solution. Only the orange ball moves in x.
export function simulate({heightCm,speedMs,targetCm}) {
  const h = heightCm / 100;
  const duration = Math.sqrt(2*h/g);
  const rangeM = speedMs * duration;
  const offsetCm = 100*rangeM - targetCm;
  const hit = Math.abs(offsetCm) <= 4 + 1e-10;
  function at(seconds) {
    const t = Math.max(0,Math.min(seconds,duration));
    return {
      x:speedMs*t, y:t===duration ? 0 : Math.max(0,h-g*t*t/2),
      vx:speedMs, vy:t===0 ? 0 : -g*t
    };
  }
  return {duration,rangeM,offsetCm,hit,at};
}

const initial = () => ({heightCm:80,speedMs:3,targetCm:121,phase:'ready'});
const plain = o => o!==null && typeof o==='object' && Object.getPrototypeOf(o)===Object.prototype;
function inRange(key,value) {
  if(typeof key!=='string'||!Object.hasOwn(settings,key)||!Number.isFinite(value))return false;
  const {min,max,step}=settings[key];
  const tick=(value-min)/step;
  return value>=min && value<=max && Math.abs(tick-Math.round(tick))<1e-8;
}
function validate(s) {
  return plain(s) && Object.keys(s).length===4 && ['ready','flying','done'].includes(s.phase)
    && Object.keys(settings).every(key=>inRange(key,s[key]));
}

function apply(s,a) {
  const invalid={message:['Kiểm tra độ cao, tốc độ đầu và vị trí vòng đích.','Check the height, launch speed and target position.']};
  if(!validate(s)||!plain(a))return invalid;
  if(a.type==='reset')return {state:{...s,phase:'ready'}};
  if(s.phase==='flying'){
    if(a.type!=='finish'||!Number.isFinite(a.elapsedS)||Math.abs(a.elapsedS-simulate(s).duration)>1e-7)
      return {message:['Chờ hai bi chạm mặt đo hoặc đặt lại để đổi thông số.','Wait for both balls to land or reset before changing settings.']};
    return {state:{...s,phase:'done'}};
  }
  if(a.type==='setting'&&inRange(a.key,a.value))
    return {state:{...s,[a.key]:a.value,phase:'ready'}};
  if(a.type==='release')return {state:{...s,phase:'flying'}};
  return invalid;
}

// The whole deck measures impact. A miss is a valid trial. Classify against
// the unrounded position before recording to millimetres and milliseconds.
const round = n=>Number(n.toFixed(3))||0;
function measure(s) {
  if(!validate(s)||s.phase!=='done')return null;
  const shot=simulate(s), impact=shot.at(shot.duration);
  return {
    speedMs:s.speedMs, rangeM:round(shot.rangeM), timeS:round(shot.duration), heightM:s.heightCm/100,
    vxMs:impact.vx, vyMs:round(impact.vy), trayM:s.targetCm/100, offsetM:round(shot.offsetCm/100),
    freeFallS:round(shot.duration), hit:Number(shot.hit)
  };
}

export const practice = {
  id:'horizontal',sessionKey:'quanh-practice-horizontal-pair-v1',
  name:['Ném ngang và rơi tự do','Horizontal launch and free fall'],
  prompt:['Đặt vòng đích ở nơi em dự đoán bi cam sẽ rơi. Thả cả hai bi và quan sát xem bi nào chạm mặt đo trước.',
    'Place the target where you expect the orange ball to land. Release both balls and watch which one lands first.'],
  task:['Giữ độ cao 80 cm, lần lượt ném ngang với tốc độ 1, 2 và 3 m/s. Ghi thời gian của hai bi và tầm xa sau mỗi lần, kể cả khi trượt đích. Sau đó giữ tốc độ 2 m/s và giảm độ cao từ 80 cm xuống 20 cm. Thời gian rơi và tầm xa thay đổi thế nào?',
    'Keep the height at 80 cm and launch at 1, 2 and 3 m/s. Record both times and the range for each trial, including misses. Then keep the speed at 2 m/s and lower the height from 80 cm to 20 cm. How do the fall time and range change?'],
  limitations:[
    'Hai bi rời giá cùng lúc, từ cùng độ cao đo từ đáy bi đến mặt đo. Bi cam được ném ngang, bi xanh rơi tự do. Bỏ qua sức cản không khí. Lấy g = 9,81 m/s², chiều dương hướng lên. Vạch 0 nằm dưới điểm thả bi cam. Độ lệch bằng tầm xa trừ vị trí tâm vòng. Trúng đích (1) khi độ lệch tuyệt đối trước khi làm tròn không quá 4 cm, trượt (0) nếu lớn hơn. Sổ tay ghi đến 0,001 m và 0,001 s.',
    'Both balls leave at the same instant and height, measured from the bottom of each ball to the deck. The orange ball starts horizontally and the blue ball drops from rest. Air resistance is neglected. Take g = 9.81 m/s² and upward as positive. Zero lies below the orange ball’s release point. Offset is range minus target position. An absolute offset of at most 4 cm before rounding counts as a hit (1), otherwise a miss (0). The notebook records to 0.001 m and 0.001 s.'
  ],
  initial,validate,apply,measure,columns,
  mount:(host,env)=>mount(host,env,settings,simulate),
  validateReading(s,values) {
    const expected=measure(s);
    return Boolean(expected && plain(values) && Object.keys(values).length===columns.length &&
      columns.every(({key})=>values[key]===expected[key]));
  }
};
