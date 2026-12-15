// A vertical tube, open at the bottom. All ruler readings are integral mm.
export const parts=['stand','tube','piston','pulley','speaker','generator','red','black'];
export const labels=[
  ['Giá đỡ','Stand'],['Ống và thước','Tube and scale'],['Pít-tông','Piston'],['Ròng rọc','Pulley'],
  ['Loa','Speaker'],['Máy phát âm','Generator'],['Dây đỏ','Red lead'],['Dây đen','Black lead']
];
export const hints=[
  ['Đặt giá đỡ ba chân giữa bàn.','Place the tripod stand in the centre.'],
  ['Kẹp ống vào giá, vạch 0 mm ở miệng dưới.','Clamp the tube with the 0 mm mark at the lower opening.'],
  ['Đưa pít-tông vào ống, vạch đỏ ở mặt dưới.','Insert the piston with the red index at its lower face.'],
  ['Gắn ròng rọc trên đỉnh và luồn dây kéo pít-tông.','Mount the pulley and thread the piston cord.'],
  ['Đưa loa sát miệng dưới, chừa khe hở cho không khí.','Fit the speaker below the tube, leaving the lower end open.'],
  ['Đặt máy phát âm tần bên trái ống.','Place the sine generator on the left.'],
  ['Nối cọc đỏ của máy phát với cọc đỏ của loa.','Connect the red generator output to the red speaker terminal.'],
  ['Nối hai cọc đen để khép mạch loa.','Connect the two black terminals to complete the circuit.']
];
const defaults={frequency:500,temp:20,repeat:1};
const initial=()=>({...defaults,step:0,length:40,powered:false,marks:[],recorded:false,armed:true});
const plain=o=>!!o&&Object.getPrototypeOf(o)===Object.prototype;
const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const round=(x,n=2)=>Number(x.toFixed(n));
const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
// Approximation for dry air. One free end adds 0.6 times the radius to L.
// The unknown constant correction cancels between consecutive peaks.
export const endCorrection=12;
export const soundSpeed=temp=>331.5+.607*temp;
export const spacing=s=>500*soundSpeed(s.temp)/s.frequency;
export const peak=(s,index)=>(index+.5)*spacing(s)-endCorrection;
export const nearest=(s,l=s.length)=>Math.floor((l+endCorrection)/spacing(s));
export const atPeak=(s,l=s.length)=>Math.abs(peak(s,nearest(s,l))-l)<=2;
export const amplitude=(s,l=s.length)=>s.powered?
  1/Math.sqrt(1+60*Math.cos(Math.PI*(l+endCorrection)/spacing(s))**2):0;
export const complete=s=>s.marks.length===s.repeat*2;
export function validate(s){
  if(!plain(s)||Object.keys(s).length!==9||!integer(s.step,0,parts.length)||
    !integer(s.length,0,660)||!integer(s.frequency,400,1200)||!integer(s.temp,0,40)||
    ![1,3].includes(s.repeat)||!Array.isArray(s.marks)||s.marks.length>2*s.repeat||
    !['powered','recorded','armed'].every(k=>typeof s[k]==='boolean'))return false;
  if(s.step<parts.length)return Object.entries(initial()).every(([k,v])=>
    k==='step'||(k==='marks'?s.marks.length===0:s[k]===v));
  if(s.recorded&&!complete(s))return false;
  if(!s.marks.length)return s.armed;
  const first=nearest(s,s.marks[0]);
  if(peak(s,first+1)>660)return false;
  return s.marks.every((l,i)=>integer(l,0,660)&&atPeak(s,l)&&nearest(s,l)===first+Number(i>=s.repeat));
}

export function issue(s){
  if(s.step<parts.length)return hints[s.step];
  if(complete(s))return ['Bấm Đo lại để bắt đầu cặp mốc khác.','Repeat to start a new pair of readings.'];
  if(!s.powered)return ['Bật máy phát âm trước khi đánh dấu.','Switch on the generator before marking.'];
  if(!s.armed)return ['Dịch pít-tông ra khỏi đỉnh ít nhất 8 mm rồi dò lại.','Move at least 8 mm off the peak, then find it again.'];
  if(!atPeak(s))return ['Âm chưa đạt cực đại. Dịch pít-tông đến khi chỉ báo chuyển xanh.','Not at a peak. Move the piston until the indicator turns green.'];
  const i=nearest(s);
  if(!s.marks.length){
    if(peak(s,i+1)>660)return ['Không còn đỉnh kế tiếp trong ống. Hạ pít-tông để chọn đỉnh trước.','No further peak fits. Lower the piston to an earlier peak.'];
  }else{
    const next=s.marks.length>=s.repeat;
    const wanted=nearest(s,s.marks[0])+Number(next);
    if(i!==wanted){
      if(next&&i<wanted)return ['Tăng chiều dài cột khí tới cực đại kế tiếp.','Increase the length to the next peak.'];
      if(next&&i>wanted)return ['Bạn đã bỏ qua một cực đại. Hạ pít-tông về đỉnh liền trước.','A peak was skipped. Lower the piston to the preceding peak.'];
      return ['Hãy đo lặp tại cùng đỉnh cộng hưởng.','Repeat the reading at the same resonance peak.'];
    }
  }
  return null;
}

const invalid={message:['Kiểm tra lại dụng cụ và thông số.','Check the apparatus and settings.']};
function apply(s,a){
  if(!validate(s)||!plain(a))return invalid;
  const {type,value}=a;
  if(type==='clear')return {state:initial()};
  if(s.step<parts.length){
    if(type!=='part'||a.key!==parts[s.step])return {message:hints[s.step]};
    return {state:{...s,step:s.step+1}};
  }
  if(type==='power')return {state:{...s,powered:!s.powered}};
  if(type==='mark'){
    const message=issue(s);
    if(message)return {message};
    const marks=[...s.marks,s.length];
    return {state:{...s,marks,armed:false}};
  }
  if(type==='undo'&&s.marks.length&&!s.recorded)return {state:{...s,marks:s.marks.slice(0,-1),armed:true}};
  if(type==='length'&&integer(value,0,660)){
    const armed=s.armed||Math.abs(value-s.marks.at(-1))>=8;
    return {state:{...s,length:value,armed}};
  }
  const clean={...s,marks:[],recorded:false,armed:true};
  if(type==='reset')return {state:{...clean,length:40}};
  if(['frequency','temp','repeat'].includes(type)){
    const next={...clean,[type]:value};
    return validate(next)?{state:s[type]===value?s:next}:invalid;
  }
  return invalid;
}
const columns=[
  ['distanceMm','Khoảng cách d','Spacing d','mm'],['speedMps','Tốc độ v','Speed v','m/s'],
  ['frequencyHz','Tần số f','Frequency f','Hz'],['tempC','Nhiệt độ','Temperature','°C'],
  ['firstMm','Trung bình L₁','Mean L₁','mm'],['secondMm','Trung bình L₂','Mean L₂','mm'],
  ['wavelengthMm','Bước sóng λ','Wavelength λ','mm'],['count','Số lần mỗi mốc','Readings per peak',''],
  ['uncertaintyMps','Sai số ước tính Δv','Estimated Δv','m/s']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));
export function measure(s){
  if(!validate(s)||!complete(s))return null;
  const a=s.marks.slice(0,s.repeat),b=s.marks.slice(s.repeat);
  const l1=mean(a),l2=mean(b),d=l2-l1,v=2*s.frequency*d/1000;
  const mad=(arr,mu)=>mean(arr.map(v=>Math.abs(v-mu)));
  // Absolute error estimate: mean absolute deviation plus half a division
  // for each length, plus half of the generator's 1 Hz step.
  const dd=mad(a,l1)+mad(b,l2)+1;
  return {distanceMm:round(d),speedMps:round(v),frequencyHz:s.frequency,tempC:s.temp,
    firstMm:round(l1),secondMm:round(l2),wavelengthMm:round(2*d),count:s.repeat,
    uncertaintyMps:round(v*(dd/d+.5/s.frequency))};
}
const canRecord=s=>!s.recorded&&measure(s)!==null;
export const model={
  id:'closed_pipe',sessionKey:'quanh-practice-air-column-v1',
  name:['Đo tốc độ truyền âm trong không khí','Measuring the speed of sound in air'],
  prompt:['Tìm hai vị trí liên tiếp mà âm to nhất trong ống cộng hưởng. Dùng khoảng cách giữa hai vị trí để đo tốc độ truyền âm.',
    'Find consecutive sound maxima in a resonance tube and use their spacing to measure the speed of sound.'],
  task:['Đặt máy phát ở 500 Hz. Kéo pít-tông từ dưới lên. Đánh dấu hai cực đại liên tiếp L₁, L₂ và tính v = 2f(L₂ − L₁) với chiều dài tính bằng mét. Đo lại mỗi mốc ba lần, lấy trung bình rồi thử một tần số khác.',
    'Set 500 Hz. Raise the piston from below. Mark successive peaks L₁ and L₂ and calculate v = 2f(L₂ − L₁) in SI units. Repeat each reading three times, take the means and try a different frequency.'],
  limitations:['Ống dài 670 mm, đường kính trong 40 mm, hiệu chỉnh đầu hở 12 mm. Mô hình không khí khô với c ≈ 331,5 + 0,607T (m/s, T tính bằng °C). Chỉ báo độ lớn tương đối dùng đường cong cộng hưởng minh họa. Chấp nhận vị trí cách đỉnh tối đa 2 mm. Ước tính Δv = v(Δd/d + 0,5/f), trong đó Δd là tổng độ lệch tuyệt đối trung bình của hai mốc cộng 1 mm do thước.',
    '670 mm tube, 40 mm bore, 12 mm open-end correction. Dry air approximation c ≈ 331.5 + 0.607T in m/s for T in °C. Relative level uses an illustrative resonance curve. Marks within 2 mm of a peak are accepted. Estimated Δv = v(Δd/d + 0.5/f), using the sum of both mean absolute deviations plus 1 mm for ruler resolution.'],
  initial,validate,apply,columns,measure,canRecord,
  afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
  validateReading(s,v){
    const expected=measure(s);
    return !!expected&&plain(v)&&Object.keys(v).length===columns.length&&columns.every(({key})=>v[key]===expected[key]);
  }
};
