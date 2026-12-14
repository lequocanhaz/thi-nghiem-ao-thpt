import {energyPractice as drop} from './mechanical-events-practice.js?v=123';
import {skateAt,skateFields} from './energy-sample.js?v=134';
import {mountSkate} from './energy-skate-controls.js?v=134';

const initial=()=>({
  settings:{massKg:skateFields.massKg.initial,releaseM:skateFields.releaseM.initial},
  progress:0,leg:0,phase:'setup'
});
const plain=value=>value && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
function valid(s) {
  if(!plain(s) || !plain(s.settings) || Object.keys(s.settings).length!==2 ||
      !['setup','running','sampled'].includes(s.phase))return false;
  const hasLeg=Object.hasOwn(s,'leg'), hasDrop=Object.hasOwn(s,'previousDrop');
  if(Object.keys(s).length!==3+Number(hasLeg)+Number(hasDrop) ||
      (hasDrop&&!drop.validate(s.previousDrop)))return false;
  // v124 rows have no leg field and retain their original outbound times.
  const sample=skateAt(s.settings,s.progress,s.leg);
  return !!sample && (!hasLeg||sample.leg===s.leg) &&
    (s.phase!=='setup'||sample.timeS===0);
}
const round=x=>Number(x.toFixed(3));

function apply(s,a) {
  const invalid={message:['Chọn một vị trí trên máng và kiểm tra lại thông số.','Choose a position on the ramp and check the settings.']};
  if(!valid(s)||!plain(a))return invalid;
  if(a.type==='seek' || (a.type==='pause' && s.phase==='running')){
    const point=skateAt(s.settings,a.progress,a.leg);
    if(!point)return invalid;
    return {state:{...s,progress:point.progress,leg:point.leg,phase:'sampled'}};
  }
  if(s.phase==='running'){
    if(a.type==='finish' && Number.isSafeInteger(a.leg) && a.leg%2===0 && a.leg>(s.leg??0) &&
        Number.isFinite(a.elapsedS) && a.elapsedS===skateAt(s.settings,0,a.leg)?.timeS){
      return {state:{...s,progress:0,leg:a.leg,phase:'sampled'}};
    }
    return {message:['Dừng Chiikawa trước khi thay thông số.','Pause Chiikawa before changing settings.']};
  }
  if(a.type==='start'){
    const leg=s.progress===0?0:skateAt(s.settings,s.progress,s.leg).leg;
    return {state:{...s,leg,phase:'running'}};
  }
  if(a.type==='setting' && Object.hasOwn(skateFields,a.key)){
    const settings={...s.settings,[a.key]:a.value};
    if(skateAt(settings,0))return {state:{...s,settings,progress:0,leg:0,phase:'setup'}};
    const {min,max,step,unit}=skateFields[a.key];
    return {message:['Nhập từ '+min+' đến '+max+' '+unit+', bước '+step+' '+unit+'.',
      'Enter '+min+' to '+max+' '+unit+' in steps of '+step+' '+unit+'.']};
  }
  return invalid;
}

function measure(s) {
  if(!valid(s)||s.phase!=='sampled')return null;
  const {progress,leg,...sample}=skateAt(s.settings,s.progress,s.leg);
  return {...Object.fromEntries(Object.entries(sample).map(([key,value])=>[key,round(value)])),...s.settings};
}

export const energyPractice={
  id:'energy', name:['Cơ năng và sự chuyển hóa','Conservation of mechanical energy'],
  prompt:['Bấm Trượt để Chiikawa đi từ mốc 1 đến 5 rồi trượt về. Dừng hoặc chọn một mốc để ghi số đo.',
    'Select Ride to send Chiikawa from mark 1 to 5 and back. Pause or select a mark to record a reading.'],
  task:['Dự đoán vị trí có tốc độ lớn nhất. So sánh động năng và thế năng ở mốc 2 và 4, rồi kiểm tra tổng của chúng tại cả năm mốc. Tăng khối lượng và thử lại.',
    'Predict where the speed peaks. Compare kinetic and potential energy at marks 2 and 4. Check their sum at all five marks, increase the mass and repeat.'],
  limitations:['Coi Chiikawa và ván là một chất điểm tại điểm tiếp xúc trên máng nửa elip. Bắt đầu từ nghỉ ở mốc 1. Đáy máng là mốc 0 m. Bỏ qua ma sát, lực cản và chuyển động quay. g = 9,81 m/s². Chiều rộng máng bằng 4 lần độ cao thả. Thay độ cao sẽ đổi tỉ lệ mô hình.',
    'Chiikawa and the board are a point mass at the contact point on a half ellipse. Chiikawa starts from rest at mark 1. Height is zero at the bottom. Friction, drag and rotation are ignored. g = 9.81 m/s². Ramp width is four times release height. Changing height rescales the model.'],
  fields:skateFields,columns:drop.columns.map(c=>c.key==='timeS'?{...c,label:['Thời gian','Time']}:c),
  initial, apply, measure, mount:mountSkate,
  // Existing rows keep their original timing model, settings and CSV columns.
  // Preserve an unfinished v123 apparatus, too, without presenting its fall time as a ride.
  validate:s=>valid(s)||drop.validate(s),
  restoreState:s=>drop.validate(s)?{...initial(),previousDrop:s}:s,
  validateReading(s,values){
    if(drop.validate(s))return drop.validateReading(s,values);
    const expected=measure(s);
    return !!expected && plain(values) && Object.keys(values).length===drop.columns.length &&
      drop.columns.every(({key})=>values[key]===expected[key]);
  }
};
