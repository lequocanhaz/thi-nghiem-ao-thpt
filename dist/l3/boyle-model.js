// A 65 mL school cylinder with an absolute pressure gauge. The reference
// volume is the volume of this sample at ambient pressure and temperature.
const ambient = 100; // kPa
const roomC = 27;
const roomK = roomC + 273.15;
const minV = 20, maxV = 65; // mL
const exponent = .12; // n - 1 for the illustrative polytropic stroke

export const parts = Object.freeze(['base','cylinder','piston','gauge','tube','probe','valve']);
export const labels = {
  base: ['Đế và giá đỡ','Stand'],
  cylinder: ['Xi lanh','Cylinder'],
  piston: ['Pít-tông','Piston'],
  gauge: ['Áp kế','Gauge'],
  tube: ['Ống nối','Hose'],
  probe: ['Nhiệt kế','Thermometer'],
  valve: ['Đóng van','Close valve']
};
export const hints = {
  base: ['Đặt đế và giá đỡ lên mặt bàn.', 'Place the stand on the table.'],
  cylinder: ['Cố định xi lanh vào giá, hướng thang thể tích về phía bạn.',
    'Secure the cylinder to the stand with its volume scale facing you.'],
  piston: ['Lắp pít-tông và trục quay vào xi lanh.',
    'Fit the piston and screw drive to the cylinder.'],
  gauge: ['Gắn áp kế lên giá. Áp kế đo áp suất tuyệt đối.',
    'Mount the gauge on its support. It reads absolute pressure.'],
  tube: ['Nối ống từ xi lanh tới áp kế để đo áp suất khí bên trong.',
    'Connect the hose from the cylinder to the gauge to read the gas pressure.'],
  probe: ['Gắn đầu dò nhiệt độ vào xi lanh và đọc nhiệt độ phòng.',
    'Fit the temperature probe in the cylinder and read the room temperature.'],
  valve: ['Chọn thể tích ban đầu rồi đóng van để giữ một lượng khí xác định.',
    'Choose the starting volume, then close the valve to trap a fixed amount of air.']
};

const initial = () => ({step:0, volume:60, sealed:false, reference:60, delta:0, recorded:false});
const keys = Object.keys(initial());
const plain = x => x !== null && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const validVolume = v => Number.isInteger(v) && v >= minV && v <= maxV;
const complete = s => s.step === parts.length;
const limit = (from,to) => roomK * ((from/to)**exponent - 1);
function validate(s) {
  if (!plain(s) || Object.keys(s).length !== keys.length || !keys.every(k=>Object.hasOwn(s,k)) ||
      !Number.isInteger(s.step) || s.step < 0 || s.step > parts.length ||
      !validVolume(s.volume) || !validVolume(s.reference) ||
      typeof s.sealed !== 'boolean' || typeof s.recorded !== 'boolean' ||
      !Number.isFinite(s.delta)) return false;
  if (!s.sealed) {
    return !s.recorded && s.delta === 0 && s.volume === s.reference &&
      (s.step >= parts.length-1 || s.volume === 60);
  }
  // Relaxation toward room temperature always keeps T in this envelope,
  // even if the piston is moved again before the last stroke equilibrates.
  return complete(s) && (!s.recorded || s.delta === 0) &&
    s.delta >= limit(minV,s.volume)-1e-8 && s.delta <= limit(maxV,s.volume)+1e-8;
}

// fraction is the residual share of the initial temperature offset. The UI
// animates that share, then commits one settle event when equilibrium returns.
export function read(s,fraction=1) {
  const delta = s.sealed ? s.delta * Math.max(0,Math.min(1,fraction)) : 0;
  const {volume,reference} = s;
  const pressure = s.sealed ? ambient * reference / volume * (1+delta/roomK) : ambient;
  const ticks = Math.round(10*pressure);
  return {volume, inverse:1/volume, pressure:ticks/10,
    temp:Math.round(10*(roomC+delta))/10, product:ticks*volume/10};
}

const invalid = {message:['Vui lòng kiểm tra thao tác và thứ tự lắp.', 'Check the action and assembly order.']};
const next = s => ({message:hints[parts[s.step]]});
function apply(s,action) {
  if (!validate(s) || !plain(action)) return invalid;
  const {type,key,value,fraction=1} = action;
  if (type === 'clear') return {state:initial()};
  if (type === 'reset') return {state:{...initial(),step:s.step,sealed:complete(s)}};
  if (type === 'part') {
    if (complete(s)) return invalid;
    if (key !== parts[s.step]) return next(s);
    return {state:{...s,step:s.step+1,sealed:key==='valve'}};
  }
  if (s.step < parts.length-1) return next(s);
  if (type === 'valve') {
    // Opening to atmosphere discards the previous sample. A fresh sample
    // always starts at 100 kPa, even when captured at a different volume.
    return {state:{...s,step:parts.length,sealed:!s.sealed,reference:s.volume,delta:0,recorded:false}};
  }
  if (type === 'volume') {
    if (!validVolume(value)) return {message:['Chọn thể tích từ 20 đến 65 mL, mỗi vạch 1 mL.',
      'Choose a volume from 20 to 65 mL in steps of 1 mL.']};
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return invalid;
    if (s.volume === value) return {state:s};
    if (!s.sealed) return {state:{...s,volume:value,reference:value}};
    const delta = (roomK + s.delta*fraction) * (s.volume/value)**exponent - roomK;
    return {state:{...s,volume:value,delta:Math.abs(delta)<1e-9?0:delta,recorded:false}};
  }
  if (type === 'settle' && s.sealed) return {state:s.delta === 0 ? s : {...s,delta:0}};
  return invalid;
}

const columns = [
  ['inverseVolume','Nghịch đảo 1/V','Reciprocal 1/V','mL⁻¹'],
  ['pressureKPa','Áp suất tuyệt đối p','Absolute pressure p','kPa'],
  ['volumeMl','Thể tích V','Volume V','mL'],
  ['product','Tích pV','Product pV','kPa·mL'],
  ['tempC','Nhiệt độ','Temperature','°C'],
  ['referenceMl','Thể tích lúc đóng van','Volume at closure','mL']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));
function measure(s) {
  if (!validate(s) || !s.sealed || s.delta !== 0) return null;
  const r = read(s);
  return {inverseVolume:r.inverse,pressureKPa:r.pressure,volumeMl:r.volume,
    product:r.product,tempC:r.temp,referenceMl:s.reference};
}
const canRecord = s => measure(s)!==null && !s.recorded;

export const model = {
  id:'boyle', sessionKey:'quanh-practice-boyle-lab-v1',
  name:['Định luật Boyle','Boyle’s law'],
  prompt:['Lắp xi lanh và áp kế, đóng van rồi thay đổi thể tích. Chờ nhiệt độ về 27 °C trước khi ghi số đo.',
    'Assemble the cylinder and gauge, close the valve and change the volume. Wait for the gas to return to 27 °C before recording.'],
  task:['Dự đoán áp suất khi giảm một nửa thể tích. Giữ van đóng, đo ít nhất bốn cặp V và p ở 27 °C. So sánh các tích pV và vẽ p theo 1/V. Nếu mở van và lấy lượng khí mới, hãy so sánh riêng từng nhóm có cùng thể tích lúc đóng van.',
    'Predict what happens to pressure when the volume halves. Keep the valve closed and record at least four V and p pairs at 27 °C. Compare pV and plot p against 1/V. After venting, group the readings by volume at valve closure.'],
  limitations:['Khí lí tưởng, áp suất khí quyển 100 kPa, nhiệt độ phòng 27 °C. Bỏ qua rò khí và thể tích ống nối. Khi di chuyển pít-tông, mô hình minh họa sự thay đổi nhiệt độ bằng quá trình đa biến có số mũ 1,12. Thời gian chờ cân bằng được rút ngắn. Đọc V theo vạch 1 mL, áp suất tuyệt đối và nhiệt độ theo số hiện đến 0,1 kPa và 0,1 °C. Việc làm tròn p khiến tích pV có thể chênh lệch nhỏ.',
    'Ideal gas at 100 kPa ambient pressure and 27 °C room temperature. Leakage and hose volume are neglected. Piston motion uses an illustrative polytropic exponent of 1.12, with accelerated thermal equilibration. Volume divisions are 1 mL. Absolute pressure and temperature read to 0.1 kPa and 0.1 °C. Rounding pressure can cause small variations in pV.'],
  columns,initial,validate,apply,measure,canRecord,
  afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
  validateReading(s,values) {
    const expected = measure(s);
    return expected !== null && plain(values) && Object.keys(values).length === columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && values[key] === expected[key]);
  }
};
