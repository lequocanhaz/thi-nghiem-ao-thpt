// VinaMTSC, Thiết bị chứng minh định luật Charles, IV–V.
// The charge includes the air in the hose. Turning the spindle changes only
// the cylinder volume. Closed-valve states conserve pV/T, including on the
// way to equilibrium when p can differ substantially from the target.
const room = 27, absoluteOffset = 273.15, referenceK = room + absoluteOffset;
const referenceKPa = 100, toleranceKPa = .1;
const cylinderMl = 40, hoseMl = 3, referenceMl = cylinderMl + hoseMl;
const microlitresPerTurn = 825, ticksPerTurn = 16;
const mlPerTick = microlitresPerTurn / (1000 * ticksPerTurn);
export const minTicks = -96, maxTicks = 224;

export const parts = Object.freeze(['base','bath','cylinder','piston','meter','hose','probe','water','valve']);
export const labels = {
  base: ['Đế và giá đỡ','Stand'],
  bath: ['Bể nước','Water bath'],
  cylinder: ['Xi lanh','Cylinder'],
  piston: ['Pít-tông','Piston'],
  meter: ['Áp kế','Pressure gauge'],
  hose: ['Ống nối','Hose'],
  probe: ['Nhiệt kế','Thermometer'],
  water: ['Rót nước','Pour water'],
  valve: ['Đóng van','Close valve']
};
export const hints = {
  base: ['Đặt đế và giá đỡ lên bàn.', 'Place the stand on the table.'],
  bath: ['Đặt bể nước lên đế, bên dưới giá đỡ.', 'Place the bath on the base under the stand.'],
  cylinder: ['Giữ xi lanh thẳng đứng trong bể, hướng vạch chia về phía bạn.',
    'Mount the cylinder upright in the bath with the scale facing you.'],
  piston: ['Lắp pít-tông và tay quay để pít-tông ở vạch 40 mL.',
    'Fit the piston and crank. Start at the 40 mL mark.'],
  meter: ['Gắn áp kế để theo dõi áp suất tuyệt đối của khí.',
    'Fit the gauge to monitor absolute gas pressure.'],
  hose: ['Nối áp kế với xi lanh. Ống nối chứa thêm 3 mL khí.',
    'Connect the gauge to the cylinder. The hose holds another 3 mL of air.'],
  probe: ['Gắn đầu dò nhiệt độ cạnh xi lanh.', 'Fit the temperature probe beside the cylinder.'],
  water: ['Rót nước 27 °C vào bể để phần xi lanh chứa khí ngập trong nước.',
    'Fill the bath with water at 27 °C to cover the gas-filled part of the cylinder.'],
  valve: ['Kiểm tra áp kế chỉ 100 kPa rồi đóng van để giữ lượng khí cố định.',
    'Check that the gauge reads 100 kPa, then close the valve to trap the air sample.']
};

const initial = () => ({step:0,bath:room,ticks:0,delta:0,recorded:false});
const stateKeys = Object.keys(initial());
const plain = x => x !== null && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const integerIn = (x,min,max) => Number.isInteger(x) && x >= min && x <= max;
const complete = s => s.step === parts.length;
const validBath = x => integerIn(x,0,95);
const validTicks = x => integerIn(x,minTicks,maxTicks);

// Target position at the bath setpoint. The water and gas can still differ
// in temperature, so reaching this tick alone cannot authorize a reading.
export function idealTicks(s) {
  return Math.round(referenceMl * (s.bath - room) / referenceK / mlPerTick);
}

const temperature = (s,fraction) => s.bath + s.delta * fraction;
export function read(s,fraction=1) {
  const gasC = temperature(s,Math.max(0,Math.min(1,fraction)));
  const exactMl = referenceMl + s.ticks * mlPerTick;
  const absoluteKPa = referenceKPa * (gasC + absoluteOffset) / referenceK * referenceMl / exactMl;
  // Round at the instrument, never in the equation of state. Use the same
  // volume increment for both displays, including half-microlitre ties.
  const shift = Math.round(s.ticks * microlitresPerTurn / ticksPerTurn);
  const volume = (1000 * referenceMl + shift) / 1000;
  const cylinder = (1000 * cylinderMl + shift) / 1000;
  const centiC = Math.round(gasC * 100);
  const kelvin = (centiC + 27315) / 100;
  return {
    temp:centiC / 100, kelvin, volume, cylinder, pressure:Math.round(absoluteKPa * 100) / 100,
    ratio:volume / kelvin, balanced:Math.abs(absoluteKPa - referenceKPa) <= toleranceKPa
  };
}
function validate(s) {
  if (!plain(s) || Object.keys(s).length !== stateKeys.length || !stateKeys.every(k=>Object.hasOwn(s,k)) ||
      !integerIn(s.step,0,parts.length) || !validBath(s.bath) || !validTicks(s.ticks) ||
      typeof s.recorded !== 'boolean' || !Number.isFinite(s.delta)) return false;
  if (!complete(s)) return s.bath === room && !s.ticks && !s.delta && !s.recorded;
  if (s.delta < -s.bath || s.delta > 95 - s.bath) return false;
  return !s.recorded || (s.delta === 0 && read(s).balanced);
}

const invalid = {message:['Kiểm tra thao tác và thứ tự lắp dụng cụ.', 'Check the action and assembly order.']};
function apply(s,action) {
  if (!validate(s) || !plain(action)) return invalid;
  const {type,key,value,fraction=1} = action;
  if (type === 'clear') return {state:initial()};
  if (type === 'reset') return {state:{...initial(),step:s.step}};
  if (!complete(s)) {
    if (type !== 'part' || key !== parts[s.step]) return {message:hints[parts[s.step]]};
    return {state:{...s,step:s.step+1}};
  }
  if (type === 'settle') return {state:s.delta === 0 ? s : {...s,delta:0}};
  if (type !== 'bath' && type !== 'ticks') return invalid;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return invalid;
  if (type === 'bath' && !validBath(value)) return {message:[
    'Chọn nhiệt độ nước từ 0 đến 95 °C, mỗi bước 1 °C.', 'Choose a bath temperature from 0 to 95 °C in 1 °C steps.']};
  if (type === 'ticks' && !validTicks(value)) return {message:[
    'Tay quay chỉ dịch chuyển từ −96 đến 224 nấc.', 'The crank travels from −96 to 224 ticks.']};
  if (s[type] === value) return {state:s};
  // Start a new thermal transition at the gas temperature currently visible.
  // One UI settle event finishes it, without persisting intermediate frames.
  const bath = type === 'bath' ? value : s.bath;
  const delta = type === 'ticks' ? s.delta * fraction : temperature(s,fraction) - bath;
  return {state:{...s,[type]:value,delta,recorded:false}};
}

const columns = [
  ['kelvin','Nhiệt độ tuyệt đối T','Absolute temperature T','K'],
  ['volumeMl','Tổng thể tích V','Total volume V','mL'],
  ['pressureKPa','Áp suất tuyệt đối p','Absolute pressure p','kPa'],
  ['tempC','Nhiệt độ t','Temperature t','°C'],
  ['ratio','Tỉ số V/T','Ratio V/T','mL/K'],
  ['cylinderMl','Thể tích trong xi lanh','Cylinder volume','mL'],
  ['ticks','Vị trí tay quay','Crank position','1/16 rev']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));
function measure(s) {
  if (!validate(s) || !complete(s) || s.delta !== 0) return null;
  const r = read(s);
  if (!r.balanced) return null;
  return {kelvin:r.kelvin,volumeMl:r.volume,pressureKPa:r.pressure,tempC:r.temp,
    ratio:r.ratio,cylinderMl:r.cylinder,ticks:s.ticks};
}
const canRecord = s => measure(s) !== null && !s.recorded;
export const model = {
  id:'isobaric', sessionKey:'quanh-practice-charles-lab-v1',
  name:['Định luật Charles','Charles’s law'],
  prompt:['Lắp bộ thí nghiệm và đổi nhiệt độ nước. Chờ cân bằng nhiệt rồi dùng tay quay để đưa áp suất về 100 kPa.',
    'Assemble the apparatus and change the bath temperature. Wait for thermal equilibrium, then turn the crank to restore 100 kPa.'],
  task:['Dự đoán pít-tông cần dịch chuyển theo chiều nào khi nước nóng lên. Ghi ít nhất bốn cặp T và V ở cùng áp suất. Cộng 3 mL khí trong ống nối vào thể tích đọc trên xi lanh. Vẽ V theo T tính bằng kelvin và so sánh các tỉ số V/T.',
    'Predict which way the piston must move as the water heats up. Record at least four T and V pairs at the same pressure. Add the 3 mL of air in the hose to the cylinder reading. Plot V against T in kelvins and compare the V/T ratios.'],
  limitations:['Lúc đóng van, khí lí tưởng chiếm 43 mL ở 27 °C và 100 kPa. Giả sử toàn bộ khí trong xi lanh và ống nối có cùng nhiệt độ, không rò khí. Thời gian trao đổi nhiệt được rút ngắn. Khi quay chậm, coi nhiệt độ khí không đổi trong mỗi lần chỉnh. Mỗi vòng quay thay đổi 0,825 mL, mỗi nấc bằng 1/16 vòng. Chỉ so sánh các trạng thái đã cân bằng nhiệt với áp suất lệch tối đa 0,10 kPa trước khi làm tròn. T = t + 273,15. Dùng tổng thể tích khí để tính V/T.',
    'At closure the ideal gas occupies 43 mL at 27 °C and 100 kPa. All gas in the cylinder and hose shares a common temperature, with no leaks. Heat exchange is accelerated. Each slow crank adjustment is treated as isothermal. A full turn changes the volume by 0.825 mL in 16 ticks. Only compare thermally equilibrated states within 0.10 kPa of the target before rounding. T = t + 273.15. Use total gas volume for V/T.'],
  columns,initial,validate,apply,measure,canRecord,
  afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
  validateReading(s,values) {
    const expected = measure(s);
    return expected !== null && plain(values) && Object.keys(values).length === columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && values[key] === expected[key]);
  }
};
