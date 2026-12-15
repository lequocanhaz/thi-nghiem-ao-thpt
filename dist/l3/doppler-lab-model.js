export const parts=['rail','cart','speaker','mic','gate','red','teal','signal'];
export const labels={
  rail:['Ray trượt','Track'],cart:['Xe và cờ chắn','Cart and flag'],speaker:['Loa','Speaker'],
  mic:['Micrô','Microphone'],gate:['Cổng quang','Photogate'],red:['Dây đỏ','Red lead'],
  teal:['Dây xanh','Teal lead'],signal:['Dây vàng','Yellow lead']
};
export function instructions(mode){
  const src=mode==='source';
  return {
    rail:['Đặt ray nằm ngang giữa bàn.','Place the track horizontally on the bench.'],
    cart:['Cho bánh xe vào rãnh ray, cờ chắn hướng về phía bạn.','Set the wheels on the track, flag facing you.'],
    speaker:src?['Gắn loa lên xe, hướng về bên phải.','Fit the speaker to the cart facing right.']:
      ['Gắn loa lên giá cố định bên trái.','Fit the speaker to the fixed stand on the left.'],
    mic:src?['Gắn micrô lên giá bên phải, ngang tầm loa.','Mount the microphone on the right at speaker height.']:
      ['Gắn micrô lên xe, đối diện loa.','Mount the microphone on the cart facing the speaker.'],
    gate:['Đặt cổng quang ở giữa ray cho cờ chắn đi qua khe.','Fit the gate at mid-track so the flag passes through the slot.'],
    red:['Nối đầu ra máy phát với loa bằng dây đỏ.','Connect the generator output to the speaker with the red lead.'],
    teal:['Nối micrô với ngõ IN trên bộ đếm bằng dây xanh.','Connect the microphone to IN on the counter with the teal lead.'],
    signal:['Nối cổng quang với ngõ GATE của bộ đếm bằng dây vàng.','Connect the photogate to GATE on the counter with the yellow lead.']
  };
}
const c=343, length=1.20,flag=.050;
const round=(n,places)=>Number(n.toFixed(places));
const plain=s=>!!s&&Object.getPrototypeOf(s)===Object.prototype;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const columns=[
  ['speedMps','Tốc độ xe','Cart speed','m/s'],['shiftHz','Độ lệch Δf','Shift Δf','Hz'],
  ['frequencyHz','Tần số phát f','Emitted f','Hz'],['receivedHz','Tần số thu f′','Received f′','Hz'],
  ['gateMs','Thời gian chắn','Gate interval','ms'],['approach','Gần (1), xa (0)','Towards (1), away (0)','']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

export function motion(s,t=0){
  const src=s.mode==='source',speed=s.speed/100,direction=s.approach?1:-1;
  const end=length/speed, vx=(src?1:-1)*direction*speed;
  const x=vx*(Math.max(0,Math.min(end,t))-end/2);
  const speakerX=src?x:-.84, micX=src?.84:x;
  const enter=(length-flag)/(2*speed),exit=(length+flag)/(2*speed);
  // Adjacent crests are emitted one period apart. The microphone crosses
  // that spacing at the speed of the sound relative to the microphone.
  const wavelength=(c-(src?vx:0))/s.frequency;
  const received=(c-(src?0:vx))/wavelength;
  return {x,end,vx,speakerX,micX,enter,exit,blocked:t>=enter&&t<exit,
    wavelength,received,shift:received-s.frequency,gateMs:round((exit-enter)*1000,2)};
}
export function makeModel(id){
  if(!['doppler_source','doppler_observer'].includes(id))throw Error('Unknown Doppler mode');
  const source=id==='doppler_source',mode=source?'source':'observer',hints=instructions(mode);
  const initial=()=>({mode,step:0,frequency:6000,speed:30,approach:true,phase:'setup',recorded:false});
  function validate(s){
    if(!plain(s)||Object.keys(s).length!==7||s.mode!==mode||!integer(s.step,0,parts.length)||
      typeof s.recorded!=='boolean'||typeof s.approach!=='boolean'||!integer(s.speed,6,60)||
      !integer(s.frequency,500,10000)||s.frequency%100!==0)return false;
    if(s.step<parts.length)return !s.recorded&&s.phase==='setup'&&s.speed===30&&s.frequency===6000&&s.approach;
    return ['ready','running','captured'].includes(s.phase)&&(!s.recorded||s.phase==='captured');
  }
  const invalid={message:['Kiểm tra lại cách lắp và thông số.','Check the assembly and instrument settings.']};
  function apply(s,a){
    if(!validate(s)||!plain(a))return invalid;
    const {type,key,value}=a;
    if(s.phase==='running'){
      if(type==='finish'||type==='stop')return {state:{...s,phase:type==='finish'?'captured':'ready'}};
      return {message:['Dừng xe trước khi điều chỉnh.','Stop the cart before making adjustments.']};
    }
    if(type==='clear')return {state:initial()};
    if(s.step<parts.length){
      if(type!=='part'||key!==parts[s.step])return {message:hints[parts[s.step]]};
      const step=s.step+1;
      return {state:{...s,step,phase:step===parts.length?'ready':'setup'}};
    }
    if(type==='start'||type==='reset')return {state:{...s,phase:type==='start'?'running':'ready',recorded:false}};
    if(!['frequency','speed','approach'].includes(type))return invalid;
    const next={...s,[type]:value,phase:'ready',recorded:false};
    return validate(next)?{state:s[type]===value?s:next}:invalid;
  }
  function measure(s){
    if(!validate(s)||s.phase!=='captured')return null;
    const {received,gateMs}=motion(s),receivedHz=round(received,2);
    return {speedMps:round(1000*flag/gateMs,4),shiftHz:round(receivedHz-s.frequency,2),
      frequencyHz:s.frequency,receivedHz,gateMs,approach:Number(s.approach)};
  }
  const canRecord=s=>measure(s)!==null&&!s.recorded;
  return {id,sessionKey:'quanh-practice-'+id+'-lab-v1',
    name:source?['Hiệu ứng Doppler khi loa chuyển động','Doppler effect with a moving speaker']:
      ['Hiệu ứng Doppler khi micrô chuyển động','Doppler effect with a moving microphone'],
    prompt:source?['Đặt loa lên xe. So sánh âm thu được khi loa tiến lại gần và rời xa micrô.','Move the speaker towards and away from the microphone. Compare the received tones.']:
      ['Đặt micrô lên xe và đo tần số khi micrô tiến lại gần rồi rời xa loa.','Move the microphone towards and away from the speaker and measure the frequency.'],
    task:['Giữ nguyên tần số phát, đo ở ba tốc độ xe. Đảo chiều chuyển động và so sánh dấu của Δf. Sau đó đổi thiết bị trên xe. Vì sao hai kết quả gần bằng nhau?',
      'Keep the emitted frequency constant and measure at three speeds. Reverse direction and compare the signs of Δf. Then swap the moving instrument. Why are the results close?'],
    limitations:['Âm truyền dọc ray trong không khí đứng yên, c = 343 m/s. Xe chạy đều trên đoạn 1,20 m. Cổng quang đo thời gian chắn sáng của cờ 50 mm, độ chia 0,01 ms. Bộ đếm lí tưởng đọc đến 0,01 Hz. Bỏ qua phản xạ và giai đoạn tăng tốc. Các vệt sóng được làm chậm để dễ quan sát. Dải thông số được mở rộng cho mô phỏng.',
      'Sound travels along the track in still air at 343 m/s. The cart travels 1.20 m at constant speed. The photogate times a 50 mm flag to 0.01 ms. The ideal counter resolves 0.01 Hz. Acceleration and reflections are neglected. Wavefronts move in slow motion. The simulation extends the equipment ranges.'],
    columns,initial,validate,apply,measure,canRecord,
    restoreState:s=>s.phase==='running'?{...s,phase:'ready'}:s,
    afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
    validateReading(s,values){
      const expected=measure(s);
      return expected!==null&&plain(values)&&Object.keys(values).length===columns.length&&
        columns.every(({key})=>values[key]===expected[key]);
    }};
}
