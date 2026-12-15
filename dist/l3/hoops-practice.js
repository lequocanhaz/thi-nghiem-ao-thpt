import {simulate} from './hoops-motion.js?v=142';
import {mount} from './hoops-controls.js?v=145';

export const settings = {
  angleDeg: {min:15, max:80, step:1},
  distanceM: {min:1.5, max:11, step:.01},
  speedMs: {min:3, max:13, step:.01}
};
const columns = [
  ['angleDeg','Góc ném','Angle','°'],
  ['peakM','Độ cao cực đại','Peak height','m'],
  ['distanceM','Cự ly ném','Distance to hoop','m'],
  ['speedMs','Tốc độ đầu','Launch speed','m/s'],
  ['timeS','Thời gian bay','Flight time','s'],
  ['hitRim','Chạm vành','Rim contact','0/1'],
  ['hitBoard','Chạm bảng','Board contact','0/1'],
  ['basket','Vào rổ','Basket','0/1']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

const initial = () => ({angleDeg:55,distanceM:4.19,speedMs:7.29,phase:'ready',attempts:0,baskets:0});
const valid = (k,n) => {
  if(!Object.hasOwn(settings,k)||!Number.isFinite(n))return false;
  const {min,max,step} = settings[k];
  return n>=min && n<=max && Math.abs(Math.round(n/step)-n/step)<1e-8;
};
const validate = s => s!==null && typeof s==='object' && Object.keys(s).length===6 &&
  ['ready','flying','done'].includes(s.phase) && Object.keys(settings).every(k=>valid(k,s[k])) &&
  Number.isSafeInteger(s.attempts) && s.attempts>=0 && s.attempts<=400 &&
  Number.isSafeInteger(s.baskets) && s.baskets>=0 && s.baskets<=s.attempts &&
  (s.phase!=='done'||(s.attempts>0&&(simulate(s).scored?s.baskets>0:s.baskets<s.attempts)));

function apply(s,a) {
  const invalid={message:['Kiểm tra góc, cự ly và tốc độ ném.','Check the angle, distance and launch speed.']};
  if(!validate(s)||!a)return invalid;
  if(s.phase==='flying'){
    const shot=simulate(s);
    if(a.type!=='finish'||!Number.isFinite(a.elapsedS)||Math.abs(a.elapsedS-shot.duration)>1e-7)
      return {message:['Chờ bóng dừng để đổi thông số.','Wait for the ball to stop before adjusting.']};
    return {state:{...s,phase:'done',attempts:s.attempts+1,baskets:s.baskets+Number(shot.scored)}};
  }
  if(a.type==='release')return {state:{...s,phase:'flying'}};
  if(a.type==='setting'&&valid(a.key,a.value))
    return {state:{...s,[a.key]:a.value,phase:'ready'}};
  return invalid;
}

function measure(s){
  if(!validate(s)||s.phase!=='done')return null;
  const shot=simulate(s);
  return {angleDeg:s.angleDeg,peakM:+shot.peakM.toFixed(2),distanceM:s.distanceM,
    speedMs:s.speedMs,timeS:+shot.duration.toFixed(3),hitRim:+shot.hitRim,
    hitBoard:+shot.hitBoard,basket:+shot.scored};
}
export const practice={
  id:'projectile',sessionKey:'quanh-practice-projectile-hoops-v1',
  name:['Ném xiên · Bóng rổ','Projectile motion · Basketball'],
  prompt:['Kéo Chiikawa để chọn cự ly, kéo đầu mũi tên để đổi góc rồi ném bóng.',
    'Drag Chiikawa to set the distance, drag the arrow tip to aim, then shoot.'],
  task:['Từ vạch ném phạt, giữ tốc độ đầu cố định và thử ba góc khác nhau. Ghi cả cú trượt và cú vào rổ. So sánh độ cao cực đại và thời gian bay. Thử lại ở vạch ba điểm.',
    'From the free-throw line, keep speed fixed and try three different angles. Record misses and baskets. Compare peak heights and flight times. Repeat from the three-point line.'],
  limitations:[
    'Tâm bóng rời tay ở độ cao 2 m, vành cao 3,048 m. Cự ly tính theo phương ngang đến tâm vành. Bóng và vành được phóng to cùng 15% để dễ quan sát. Bán kính bóng 13,8 cm, đường kính trong của vành 52,58 cm. Lấy g = 9,81 m/s². Bỏ qua sức cản và ảnh hưởng của xoáy. Công thức ném xiên áp dụng từ khi rời tay đến lần chạm đầu tiên hoặc đến lúc bóng vào lưới. Va chạm và lực cản của lưới được mô phỏng gần đúng. Thời gian tính từ lúc rời tay đến khi chạm sân, ra biên hoặc dừng. Trong bảng, 1 là có, 0 là không.',
    'Release height 2 m, rim height 3.048 m. Distance is horizontal to the rim center. Ball and rim are both enlarged by 15% for visibility. Ball radius 13.8 cm, inside rim diameter 52.58 cm, g = 9.81 m/s². Air drag and spin effects are neglected. The free-flight equations apply until contact or entry into the net. Rebounds and net damping are approximate. Timing ends at the floor, out of bounds or rest. In the table, 1 means yes, 0 means no.'
  ],
  initial,validate,apply,measure,columns,mount:(host,env)=>mount(host,env,settings),
  validateReading(s,values){
    const expected=measure(s);
    return Boolean(expected&&values&&Object.keys(values).length===columns.length&&
      columns.every(({key})=>values[key]===expected[key]));
  }
};
