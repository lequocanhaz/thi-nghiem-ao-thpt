import {energyPractice as drop} from './mechanical-events-practice.js?v=123';
import {skateAt,skateFields} from './energy-sample.js?v=124';
import {mountSkate} from './energy-skate-controls.js?v=133';

const initial=()=>({
  settings:{massKg:skateFields.massKg.initial,releaseM:skateFields.releaseM.initial},
  progress:0,phase:'setup'
});
const plain=value=>value && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype;
const valid=s=>Boolean(plain(s) && plain(s.settings) && Object.keys(s.settings).length===2 &&
  ['setup','running','sampled'].includes(s.phase) && (s.phase!=='setup'||s.progress===0) &&
  (s.phase!=='running'||s.progress<1) && skateAt(s.settings,s.progress) &&
  (Object.keys(s).length===3 || (Object.keys(s).length===4 && drop.validate(s.previousDrop))));
const round=x=>Number(x.toFixed(3));

function apply(s,a) {
  const invalid={message:['Chọn một vị trí trên máng và kiểm tra lại thông số.','Choose a position on the ramp and check the settings.']};
  if(!valid(s)||!plain(a))return invalid;
  // A user pause during Loop first exits replay. The real trial is already
  // at mark 5, so latch the position the learner saw before replay stopped.
  const canPause=s.phase==='running'||(s.phase==='sampled'&&s.progress===1);
  if(a.type==='seek' || (a.type==='pause' && canPause)){
    if(!skateAt(s.settings,a.progress))return invalid;
    return {state:{...s,progress:a.progress,phase:'sampled'}};
  }
  if(s.phase==='running'){
    if(a.type==='finish' && a.elapsedS===skateAt(s.settings,1).timeS){
      return {state:{...s,progress:1,phase:'sampled'}};
    }
    return {message:['Dừng người trượt trước khi thay thông số.','Pause the skater before changing settings.']};
  }
  if(a.type==='start')return {state:{...s,progress:s.progress===1?0:s.progress,phase:'running'}};
  if(a.type==='setting' && Object.hasOwn(skateFields,a.key)){
    const settings={...s.settings,[a.key]:a.value};
    if(skateAt(settings,0))return {state:{...s,settings,progress:0,phase:'setup'}};
    const {min,max,step,unit}=skateFields[a.key];
    return {message:['Nhập từ '+min+' đến '+max+' '+unit+', bước '+step+' '+unit+'.',
      'Enter '+min+' to '+max+' '+unit+' in steps of '+step+' '+unit+'.']};
  }
  return invalid;
}

function measure(s) {
  if(!valid(s)||s.phase!=='sampled')return null;
  const {progress,...sample}=skateAt(s.settings,s.progress);
  return {...Object.fromEntries(Object.entries(sample).map(([key,value])=>[key,round(value)])),...s.settings};
}

export const energyPractice={
  id:'energy', name:['Cơ năng và sự chuyển hóa','Conservation of mechanical energy'],
  prompt:['Bấm Trượt hoặc chọn một mốc từ 1 đến 5. Dừng ở vị trí cần đo rồi ghi số vào sổ tay.',
    'Select Ride or a position from 1 to 5. Pause at the point you want to measure, then record the reading.'],
  task:['Dự đoán vị trí có tốc độ lớn nhất. So sánh động năng và thế năng ở mốc 2 và 4, rồi kiểm tra tổng của chúng tại cả năm mốc. Tăng khối lượng và thử lại.',
    'Predict where the speed peaks. Compare kinetic and potential energy at marks 2 and 4. Check their sum at all five marks, increase the mass and repeat.'],
  limitations:['Coi người và ván là một chất điểm tại điểm tiếp xúc trên máng nửa elip. Bắt đầu từ nghỉ ở mốc 1. Đáy máng là mốc 0 m. Bỏ qua ma sát, lực cản và chuyển động quay. g = 9,81 m/s². Chiều rộng máng bằng 4 lần độ cao thả. Thay độ cao sẽ đổi tỉ lệ mô hình.',
    'The rider and board are a point mass at the contact point on a half ellipse. The rider starts from rest at mark 1. Height is zero at the bottom. Friction, drag and rotation are ignored. g = 9.81 m/s². Ramp width is four times release height. Changing height rescales the model.'],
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
