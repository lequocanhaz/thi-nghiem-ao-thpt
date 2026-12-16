import {mount} from './newton-dynamics-controls.js?v=164';

export const parts = Object.freeze(['cart','A','B','pulley','line','plugA','plugB']);
export const flag = .05, gateA = .18, stop = .68;
const drop = .72, g = 9.81, disks = 6;
const initial = () => ({step:0, load:3, hung:2, b:54, phase:'ready'});

// M and m are the loaded masses in grams. mg drives the two-body system
// along the string, while only the tension acts horizontally on the cart.
export function motion(s) {
  const M = 250+10*s.load, m = 20+10*s.hung, total = M+m;
  const force = m*g/1000, a = force*1000/total, tension = M*a/1000;
  const end = Math.min(stop,drop);
  const time = x => Math.sqrt(2*x/a);
  function gate(x) {
    // The leading edge starts at zero. Closing and opening the beam are
    // timed exactly, even when both happen between two animation frames.
    const entry = time(x), exit = time(x+flag), blocked = exit-entry;
    return {x, entry, exit, blocked, mid:(entry+exit)/2, v:flag/blocked};
  }
  const A = gate(gateA), B = gate(s.b/100);
  // Require both beam transitions strictly BEFORE contact, in whole cm.
  const valid = s.b < Math.round((end-flag)*100);
  const measured = valid ? (B.v-A.v)/(B.mid-A.mid) : null;
  const duration = time(end);
  const at = t => t >= duration ? end : .5*a*Math.max(0,t)**2;
  return {M, m, total, force, a, tension, A, B, valid, measured, duration, at};
}

const plain = v => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const gateInRange = cm => Number.isInteger(cm) && cm >= 25 && cm <= 65;
const count = n => Number.isInteger(n) && n >= 0 && n <= disks;
function validate(s) {
  if (!plain(s) || Object.keys(s).length !== (s.recorded===true?6:5) ||
      (Object.hasOwn(s,'recorded') && (s.recorded!==true || s.phase!=='done' || s.b>62)) || !Number.isInteger(s.step) ||
      s.step < 0 || s.step > parts.length || !count(s.load) || !count(s.hung) ||
      s.load+s.hung > disks || !gateInRange(s.b)) return false;
  if (s.step === parts.length) return ['ready','running','done'].includes(s.phase);
  const preset = initial();
  return s.phase === 'ready' && s.load === preset.load && s.hung === preset.hung && s.b === preset.b;
}

const steps = [
  ['Đặt xe lên ray với mép trước của cờ ở vạch 0.', 'Place the cart with the front edge of its flag at zero.'],
  ['Lắp cổng A ở vạch 18 cm.', 'Mount gate A at 18 cm.'],
  ['Lắp cổng B ở vạch 54 cm.', 'Mount gate B at 54 cm.'],
  ['Kẹp ròng rọc vào đầu ray nhô ra ngoài mép bàn.', 'Clamp the pulley to the end of the track beyond the table edge.'],
  ['Nối xe với móc treo bằng dây vắt qua ròng rọc.', 'Pass the string over the pulley and connect the cart to the hanger.'],
  ['Cắm dây cổng A vào ngõ A của đồng hồ.', 'Connect gate A to timer input A.'],
  ['Cắm dây cổng B vào ngõ B của đồng hồ.', 'Connect gate B to timer input B.']
];
const incomplete = [
  'Cờ chưa qua hết cổng B trước khi xe chạm chặn. Đưa B về vạch 62 cm hoặc nhỏ hơn rồi đo lại.',
  'The flag did not clear gate B before impact. Move B to 62 cm or less and try again.'
];

function apply(s,action) {
  const invalid = {message:['Kiểm tra lại thao tác và vị trí dụng cụ.', 'Check the action and the equipment positions.']};
  if (!validate(s) || !plain(action)) return invalid;
  const {type,from,to,key,value} = action;
  if(s.recorded){
    if(type==='setting'&&key==='b'&&value===s.b)return {state:s};
    s={...s};delete s.recorded;
  }
  if (type === 'reset') return {state:{...s, phase:'ready'}};
  if (s.phase === 'running') {
    const run = motion(s);
    if (type !== 'finish' || !Number.isFinite(action.elapsedS) || Math.abs(action.elapsedS-run.duration) > 1e-8)
      return {message:['Chờ xe tới chặn hoặc đặt lại để dừng lượt đo.', 'Wait for the cart to reach the bumper or reset to stop.']};
    const state = {...s, phase:'done'};
    return run.valid ? {state} : {state, message:incomplete};
  }
  if (type === 'disassemble') return {state:initial()};
  if (s.step < parts.length) {
    if (type !== 'attach' || action.part !== parts[s.step]) return {message:steps[s.step]};
    return {state:{...s, step:s.step+1}};
  }
  if (type === 'setting' && key === 'b') {
    if (!gateInRange(value)) return {message:['Đặt cổng B từ 25 đến 65 cm, mỗi vạch 1 cm.', 'Set gate B between 25 and 65 cm in 1 cm steps.']};
    const state = value === s.b ? s : {...s, b:value, phase:'ready'};
    return motion(state).valid ? {state} : {state, message:incomplete};
  }
  if (type === 'move') {
    const bins = {load:s.load, hung:s.hung, bank:disks-s.load-s.hung};
    if (typeof from !== 'string' || typeof to !== 'string' || from === to ||
        !Object.hasOwn(bins,from) || !Object.hasOwn(bins,to)) return invalid;
    if (!bins[from]) return {message:['Nơi này đã hết đĩa. Hãy chọn nơi còn đĩa.', 'This stack is empty. Choose a stack with a disk.']};
    bins[from]--;
    bins[to]++;
    return {state:{...s, load:bins.load, hung:bins.hung, phase:'ready'}};
  }
  if (type === 'release') return {state:{...s, phase:'running'}};
  return invalid;
}

const columns = [
  ['forceN','Lực kéo hệ mg','Driving force mg','N'],
  ['acceleration','Gia tốc đo được','Measured acceleration','m/s²'],
  ['cartMassG','Xe và đĩa M','Loaded cart M','g'],
  ['hangingMassG','Móc và đĩa m','Loaded hanger m','g'],
  ['totalMassG','Khối lượng hệ M + m','Moving mass M + m','g'],
  ['gateBCm','Vị trí cổng B','Gate B position','cm'],
  ['speedA','Tốc độ tại A','Speed at A','m/s'],
  ['speedB','Tốc độ tại B','Speed at B','m/s'],
  ['blockedAMs','Thời gian chắn A','Gate A blocked','ms'],
  ['blockedBMs','Thời gian chắn B','Gate B blocked','ms'],
  ['intervalMs','Khoảng thời gian giữa hai trung điểm','Time between midpoints','ms'],
  ['tensionN','Lực căng dây T','String tension T','N']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

const rounded = (v,digits=3) => Number(v.toFixed(digits));
function measure(s) {
  if (!validate(s) || s.phase !== 'done') return null;
  const run = motion(s);
  if (!run.valid) return null;
  const {M,m,total,force,A,B,measured,tension} = run;
  return {
    forceN:rounded(force,4), acceleration:rounded(measured),
    cartMassG:M, hangingMassG:m, totalMassG:total, gateBCm:s.b,
    speedA:rounded(A.v), speedB:rounded(B.v),
    blockedAMs:rounded(A.blocked*1000), blockedBMs:rounded(B.blocked*1000),
    intervalMs:rounded((B.mid-A.mid)*1000), tensionN:rounded(tension,4)
  };
}

export const practice = {
  id:'newton', sessionKey:'quanh-practice-newton-dynamics-v1',
  name:['Định luật II Newton','Newton’s second law'],
  prompt:[
    'Lắp xe, hai cổng quang và ròng rọc. Nối dây với móc treo, cắm hai cổng vào đồng hồ rồi thả xe để đo gia tốc.',
    'Fit the cart, two photogates and pulley. Connect the hanger, plug both gates into the timer and release the cart to measure acceleration.'
  ],
  task:[
    'Ghi số đo ban đầu. Chuyển từng đĩa 10 g từ xe sang móc để tăng lực kéo mà vẫn giữ tổng khối lượng. Đồ thị gia tốc theo lực kéo có dạng gì? Tiếp theo, giữ nguyên móc và chuyển đĩa giữa xe và khay. Khối lượng hệ ảnh hưởng thế nào đến gia tốc?',
    'Record the first trial. Move 10 g disks from the cart to the hanger to increase the driving force at constant total mass. What shape is the acceleration versus force graph? Next, keep the hanger unchanged and move disks between the cart and tray. How does moving mass affect acceleration?'
  ],
  limitations:[
    'Xe xuất phát từ nghỉ trên ray ngang. Cờ rộng 5 cm phải qua hết hai cổng trước khi xe chạm chặn ở 68 cm. Cổng A ở 18 cm, cổng B chỉnh theo vạch 1 cm. Lấy 0,050 m chia cho thời gian chắn mỗi cổng (s) để tìm tốc độ tại thời điểm giữa lần chắn. Chia hiệu hai tốc độ cho khoảng thời gian giữa hai thời điểm đó để tìm gia tốc. Đồng hồ hiển thị đến 0,001 ms, phép tính dùng giá trị chưa làm tròn. Với M là khối lượng xe và đĩa trên xe, m là khối lượng móc và đĩa treo, a = mg/(M + m) và lực căng dây kéo xe T = Ma. Lấy g = 9,81 m/s². Dây nhẹ, căng, không dãn. Bỏ qua lực cản và quán tính quay. Móc treo được phóng to.',
    'The cart starts from rest on a level track. The 5 cm flag must clear both gates before the bumper at 68 cm. Gate A is at 18 cm. Gate B moves in 1 cm steps. Divide 0.050 m by each blocking time (s) to get speed at the midpoint in time. Divide the change in speed by the time between those midpoints to find acceleration. The timer displays 0.001 ms steps. Calculations use unrounded values. For loaded cart mass M and loaded hanger mass m, a = mg/(M + m) and the tension pulling the cart is T = Ma. Take g = 9.81 m/s². The string is light, taut and inextensible. Resistance and rotational inertia are neglected. The hanger is enlarged.'
  ],
  initial, validate, apply, measure, columns,
  canRecord:s=>!s.recorded,
  afterRecord:s=>({...s,recorded:true}),
  mount:(host,env)=>mount(host,env,motion,parts),
  validateReading(s,values) {
    const expected = measure(s);
    return Boolean(expected && plain(values) && Object.keys(values).length === columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && values[key] === expected[key]));
  }
};
