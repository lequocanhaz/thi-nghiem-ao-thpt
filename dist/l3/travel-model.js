// The string is under uniform tension F, with linear density μ.
// For the spring k is the effective axial stiffness of the whole 3 m section.
// See https://www.usna.edu/Users/physics/mungan/_files/documents/Publications/PhysEd19.pdf#page=4
const lengthM = 3, densityKgPerM = .04, massKg = .12;
const tensionN = [.04, .09, .16];
const stiffnessNPerM = [1/75, .03, 4/75];

export const parts = Object.freeze(['rail','driver','absorber','medium','cable','a','b']);
export const labels = {
  rail:['Ray và thước','Rail and ruler'],
  driver:['Nguồn rung','Driver'],
  absorber:['Bộ hấp thụ','Absorber'],
  medium:['Dây / lò xo','String / spring'],
  cable:['Dây nối','Cable'],
  a:['Đầu dò A','Probe A'],
  b:['Đầu dò B','Probe B']
};
export const hints = {
  rail:['Đặt ray lên bàn, quay mặt thước về phía bạn.', 'Place the rail on the bench with the scale facing you.'],
  driver:['Lắp nguồn rung ở vạch 0 cm.', 'Mount the driver at the 0 cm mark.'],
  absorber:['Gắn bộ hấp thụ ở cuối ray để tránh sóng phản xạ.', 'Fit the absorber at the far end to prevent reflections.'],
  medium:['Mắc dây hoặc lò xo giữa nguồn rung và bộ hấp thụ.', 'Stretch the string or spring between the driver and the absorber.'],
  cable:['Nối máy phát tín hiệu với nguồn rung.', 'Connect the signal generator to the driver.'],
  a:['Gắn đầu dò A để theo dõi phần tử thứ nhất.', 'Attach probe A to track the first particle.'],
  b:['Gắn đầu dò B cách A ít nhất 20 cm về phía cuối ray.', 'Place probe B at least 20 cm beyond A towards the absorber.']
};

export function initial(){
  return {step:0,mode:'string',frequency:2,amplitude:20,setting:2,a:50,b:200,phase:'setup',recorded:false};
}
const stateKeys = Object.keys(initial());
const plain = x=>x !== null && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const integerIn = (n,min,max)=>Number.isInteger(n) && n >= min && n <= max;
const validMode = v=>v === 'string' || v === 'spring';
const settings = ['frequency','amplitude','setting','a','b'];

function validate(s){
  if(!plain(s) || Object.keys(s).length !== stateKeys.length || !stateKeys.every(k=>Object.hasOwn(s,k)) ||
      !integerIn(s.step,0,parts.length) || !validMode(s.mode) || typeof s.recorded !== 'boolean')return false;
  if(s.step < parts.length){
    const defaults=initial();
    return s.phase === 'setup' && !s.recorded && settings.every(k=>s[k] === defaults[k]);
  }
  return ['ready','running','captured'].includes(s.phase) && (!s.recorded || s.phase === 'captured') &&
    Number.isFinite(s.frequency) && integerIn(s.frequency*10,15,40) && integerIn(s.amplitude,5,25) &&
    integerIn(s.setting,0,2) && integerIn(s.a,10,270) && integerIn(s.b,s.a+20,290);
}

export function speed(s){
  return s.mode === 'string' ? Math.sqrt(tensionN[s.setting]/densityKgPerM)
    : lengthM*Math.sqrt(stiffnessNPerM[s.setting]/massKg);
}

// x denotes a material point's equilibrium coordinate in metres. In the
// spring the actual coordinate is x + u. Compression peaks where ∂u/∂x is
// most negative, one quarter wavelength ahead of a positive u maximum.
export function displacement(s,x,t){
  const lag = t - x/speed(s);
  return lag <= 0 ? 0 : s.amplitude/1000 * Math.sin(2*Math.PI*s.frequency*lag);
}

export function times(s){
  const v = speed(s), T = 1/s.frequency;
  const firstA = s.a/100/v + T/4, firstB = s.b/100/v + T/4;
  // Freeze after the second positive maximum at B even when B is at 2.9 m.
  // A crest (string) or a compression (spring) is at x = L − λ/4.
  const end = lengthM/v + (s.mode === 'string' ? 2 : 1.75)*T;
  return {firstA, firstB, secondB:firstB+T, end};
}

const invalid = {message:['Kiểm tra dụng cụ và thông số đo.', 'Check the apparatus and measurement settings.']};
function apply(s,action){
  if(!validate(s) || !plain(action))return invalid;
  const {type,key,value} = action;
  if(type === 'clear')return {state:initial()};
  if(type === 'reset')return {state:{...initial(),mode:s.mode,step:s.step,phase:s.step === parts.length ? 'ready' : 'setup'}};
  if(s.phase === 'running'){
    if(type === 'stop')return {state:{...s,phase:'ready'}};
    if(type === 'finish')return {state:{...s,phase:'captured'}};
    return {message:['Dừng nguồn rung trước khi đổi thiết lập.', 'Stop the driver before changing the setup.']};
  }
  if(s.phase === 'setup'){
    if(type === 'mode' && validMode(value))return {state:{...s,mode:value}};
    if(type !== 'part' || key !== parts[s.step])return {message:hints[parts[s.step]]};
    const step = s.step+1;
    return {state:{...s,step,phase:step === parts.length ? 'ready' : 'setup'}};
  }
  if(type === 'start')return {state:{...s,phase:'running',recorded:false}};
  if(type !== 'mode' && !settings.includes(type))return invalid;
  if(s[type] === value)return {state:s};
  const next = {...s,[type]:value,phase:'ready',recorded:false};
  if(validate(next))return {state:next};
  if(type === 'a' || type === 'b')return {message:[
    'Đặt hai đầu dò trong khoảng 10–290 cm, B ở sau A ít nhất 20 cm theo chiều truyền sóng.',
    'Place both probes between 10 and 290 cm, with B at least 20 cm farther from the driver than A.']};
  return invalid;
}

const columns = [
  ['distanceM','Khoảng cách AB','Distance AB','m'],
  ['travelTimeS','Độ trễ Δt','Delay Δt','s'],
  ['speedMPerS','Tốc độ truyền v','Wave speed v','m/s'],
  ['periodS','Chu kì T','Period T','s'],
  ['wavelengthM','Bước sóng λ','Wavelength λ','m'],
  ['frequencyHz','Tần số f','Frequency f','Hz'],
  ['amplitudeMm','Biên độ A','Amplitude A','mm'],
  ['longitudinal','Ngang (0), dọc (1)','Transverse (0), longitudinal (1)','']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

// Timers measure intervals directly. Guard half-ms ties (3.2 Hz ⇒ 312.5 ms)
// against cancellation in the difference of two timestamps under five seconds.
// Keep integer cm and ms until the final divisions to avoid double rounding λ.
const durationMs = (start,stop)=>Math.round((stop-start + 8*Number.EPSILON)*1000);
function measure(s){
  if(!validate(s) || s.phase !== 'captured')return null;
  const {firstA,firstB,secondB} = times(s), cm = s.b-s.a;
  const dt = durationMs(firstA,firstB), period = durationMs(firstB,secondB);
  return {distanceM:cm/100,travelTimeS:dt/1000,speedMPerS:Math.round(cm*10000/dt)/1000,
    periodS:period/1000,wavelengthM:Math.round(cm*10*period/dt)/1000,
    frequencyHz:s.frequency,amplitudeMm:s.amplitude,longitudinal:Number(s.mode === 'spring')};
}
const canRecord = s=>measure(s) !== null && !s.recorded;
export const model = {
  id:'wave', sessionKey:'quanh-practice-travel-v1',
  name:['Sóng cơ và bước sóng','Mechanical waves and wavelength'],
  prompt:['Lắp bộ truyền sóng, đặt hai đầu dò A và B rồi phát sóng. Quan sát phương dao động của từng phần tử khi sóng truyền từ A đến B.',
    'Assemble the apparatus, position probes A and B and start the driver. Watch how each particle moves as the wave travels from A to B.'],
  task:['Giữ nguyên môi trường và tần số, đo độ trễ Δt ở ba khoảng cách AB. Tính v = AB/Δt, λ = vT rồi so với khoảng cách giữa hai đỉnh hoặc hai vùng nén liên tiếp. Tăng tần số và dự đoán đại lượng nào thay đổi.',
    'Keep the medium and frequency fixed. Measure the delay Δt at three probe separations. Calculate v = AB/Δt and λ = vT, then compare λ with the spacing of successive crests or compressions. Predict what changes when you increase the frequency.'],
  limitations:['Mô hình tuyến tính dài 3 m, bỏ qua độ võng, tán sắc và suy hao. Đầu cuối hấp thụ hoàn toàn. Với dây, v = √(F/μ), μ = 0,04 kg/m. Với lò xo khối lượng m = 0,12 kg, v = L√(k/m), k là độ cứng của cả lò xo. Thước chia 1 cm đo vị trí cân bằng. Hai đồng hồ chia 0,001 s đo độ trễ giữa hai cực đại li độ dương đầu tiên tại A và B và chu kì tại B. Tâm vùng nén của lò xo có li độ bằng 0. Số đo v và λ có thể lệch nhẹ do làm tròn thời gian.',
    'The linear 3 m model neglects sag, dispersion and attenuation. The far end absorbs the wave. On the string v = √(F/μ), with μ = 0.04 kg/m. On the 0.12 kg spring v = L√(k/m), where k is the stiffness of the whole spring. The ruler marks equilibrium positions every 1 cm. Timers resolve 0.001 s and measure the delay between the first positive displacement maxima at A and B and the period at B. Displacement is zero at the centre of a compression. Timing resolution can slightly affect measured v and λ.'],
  columns,initial,validate,apply,measure,canRecord,
  csvColumns:()=>[
    {key:'probeA',unit:'cm',value:s=>s.a},
    {key:'probeB',unit:'cm',value:s=>s.b},
    {key:'tension',unit:'N',value:s=>s.mode === 'string' ? tensionN[s.setting] : ''},
    {key:'stiffness',unit:'N/m',value:s=>s.mode === 'spring' ? stiffnessNPerM[s.setting] : ''}
  ],
  restoreState:s=>s.phase === 'running' ? {...s,phase:'ready'} : s,
  afterRecord:s=>canRecord(s) ? {...s,recorded:true} : s,
  validateReading(s,values){
    const expected = measure(s);
    return expected !== null && plain(values) && Object.keys(values).length === columns.length &&
      columns.every(({key})=>Object.hasOwn(values,key) && values[key] === expected[key]);
  }
};
