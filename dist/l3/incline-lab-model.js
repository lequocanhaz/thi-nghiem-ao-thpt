import {inclinePractice as legacy} from './cart-track-practice.js?v=123';

const gravity=9.81,release=.12,stop=1.05;
const limits={angle:[0,45],massG:[100,500],muS:[0,80],muK:[0,80],gateA:[20,95],gateB:[20,95]};
const keys=Object.keys(limits);
const initial=()=>({step:0,phase:'ready',angle:25,massG:250,muS:35,muK:25,gateA:30,gateB:80});
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const bad=['Kiểm tra các thông số trên mặt phẳng nghiêng.','Check the inclined plane settings.'];
const pair=['Giảm μₖ hoặc tăng μₛ để μₖ ≤ μₛ.','Decrease μₖ or increase μₛ so that μₖ ≤ μₛ.'];
const overlap=['Đặt cổng B phía dưới cổng A ít nhất 10 cm dọc theo ray.','Place gate B at least 10 cm downhill from gate A.'];
const level=['Máng nằm ngang. Nâng đầu máng để vật bắt đầu trượt.','The track is level. Raise one end to start the block sliding.'];
const rest=['Ma sát nghỉ giữ vật đứng yên. Tăng góc nghiêng hoặc giảm hệ số ma sát nghỉ.','Static friction holds the block at rest. Raise the incline or reduce the static friction coefficient.'];

function settings(s){
  return plain(s)&&keys.every(key=>{
    const [min,max]=limits[key];
    return Number.isInteger(s[key])&&s[key]>=min&&s[key]<=max;
  });
}

export function plan(s){
  const ok=settings(s);
  const {massG,angle,muS,muK,gateA,gateB}=ok?s:initial();
  const rad=angle*Math.PI/180,m=massG/1000,weight=m*gravity;
  const normal=weight*Math.cos(rad),parallel=weight*Math.sin(rad);
  const critical=Math.atan(muS/100)*180/Math.PI;
  const stuck=angle<=critical;
  const problem=!ok?bad:muK>muS?pair:gateB<gateA+10?overlap:stuck?(angle===0?level:rest):null;
  // Static friction supplies only the force needed to balance the weight.
  // The acceleration of a sliding block is independent of its mass.
  const friction=stuck?parallel:normal*(muK/100);
  const acceleration=stuck?0:gravity*(Math.sin(rad)-muK/100*Math.cos(rad));
  const arrival=x=>Math.sqrt(2*(x-release)/acceleration);
  const duration=problem?0:arrival(stop);
  const passes=problem?[]:[arrival(gateA/100),arrival(gateB/100)];
  // One clock starts at release. Both timestamps are read to 1 ms.
  const [a,b]=passes.map(t=>Math.round(1000*t));
  const timeA=problem?null:a/1000,timeB=problem?null:b/1000;
  const elapsed=problem?null:(b-a)/1000;
  const measuredAcceleration=problem?null:2*((gateB-gateA)/100)/(timeB**2-timeA**2);
  function at(time=0){
    const t=Math.max(0,Math.min(duration,time));
    // The last frame is the instant just before the bumper collision.
    const x=t===duration&&!problem?stop:release+.5*acceleration*t*t;
    const distance=x-release,v=acceleration*t||0;
    return {x,distance,v,kinetic:.5*m*v*v,potential:parallel*(stop-x),heat:friction*distance};
  }
  return {valid:!problem,reason:problem?.[0]??'',reasonEn:problem?.[1]??'',
    stuck,weight,normal,parallel,friction,critical,acceleration,duration,passes,
    timeA,timeB,elapsed,measuredAcceleration,at};
}

// Older tracks used a single friction coefficient and a different origin.
// Preserve their saved readings and start the new kit at the assembly step.
export const current=s=>s&&Object.hasOwn(s,'step')?s:initial();
function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  if(!settings(s)||!Number.isInteger(s.step)||s.step<0||s.step>6)return false;
  const recorded=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==keys.length+2+Number(recorded))return false;
  if(recorded&&(s.recorded!==true||s.phase!=='done'))return false;
  return s.phase==='ready'||(s.step===6&&(s.phase==='running'||s.phase==='done')&&plan(s).valid);
}

function apply(saved,action){
  const reject={message:bad};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved),{type,index,key,value,elapsedS}=action;
  if(type==='clear')return {state:initial()};
  if(type==='reset'){
    const state={...s,phase:'ready'};
    delete state.recorded;
    return {state};
  }
  if(s.step<6){
    if(type!=='fit'||index!==s.step)
      return {message:['Lắp dụng cụ theo thứ tự trên bàn.','Fit the equipment in the order shown on the bench.']};
    return {state:{...s,step:s.step+1}};
  }
  if(s.phase==='running'){
    if(type!=='finish'||!Number.isFinite(elapsedS)||Math.abs(elapsedS-plan(s).duration)>1e-8)
      return {message:['Chờ vật đến chốt cuối ray hoặc đưa vật về đầu.','Wait for the bumper or return the block to the start.']};
    return {state:{...s,phase:'done'}};
  }
  if(type==='defaults')return {state:{...initial(),step:6}};
  if(type==='set'&&typeof key==='string'&&Object.hasOwn(limits,key)){
    const state={...s,[key]:value,phase:'ready'};
    delete state.recorded;
    return settings(state)?{state}:reject;
  }
  if(type==='start'&&s.phase==='ready'){
    const p=plan(s);
    return p.valid?{state:{...s,phase:'running'}}:{message:[p.reason,p.reasonEn]};
  }
  return reject;
}

const columns=[
  ['angleDeg','Góc nghiêng','Incline angle','°'],
  ['accelerationMs2','Gia tốc đo','Measured acceleration','m/s²'],
  ['frictionMu','Hệ số ma sát trượt','Kinetic friction coefficient',''],
  ['massKg','Khối lượng','Mass','kg'],
  ['timeS','Thời gian từ lúc thả','Time since release','s'],
  ['positionM','Quãng đường','Distance travelled','m'],
  ['velocityMs','Vận tốc cuối','Final velocity','m/s'],
  ['frictionN','Lực ma sát','Friction force','N'],
  ['normalN','Phản lực','Normal force','N'],
  ['staticMu','Hệ số ma sát nghỉ','Static friction coefficient','',true],
  ['gateACm','Vạch A','Gate A position','cm',true],
  ['gateBCm','Vạch B','Gate B position','cm',true],
  ['timeAS','Thời điểm qua A','Time at gate A','s',true],
  ['timeBS','Thời điểm qua B','Time at gate B','s',true],
  ['elapsedS','Thời gian A–B','Travel time A–B','s',true],
  ['theoryMs2','Gia tốc lí thuyết','Theoretical acceleration','m/s²',true]
].map(([key,vi,en,unit,nullable=false])=>({key,label:[vi,en],unit,nullable}));

function measure(s){
  if(!validate(s)||s.phase!=='done')return null;
  const p=plan(s),end=p.at(p.duration);
  return {angleDeg:s.angle,accelerationMs2:p.measuredAcceleration,frictionMu:s.muK/100,massKg:s.massG/1000,
    timeS:Math.round(p.duration*1000)/1000,positionM:end.distance,velocityMs:end.v,
    frictionN:p.friction,normalN:p.normal,staticMu:s.muS/100,gateACm:s.gateA,gateBCm:s.gateB,
    timeAS:p.timeA,timeBS:p.timeB,elapsedS:p.elapsed,theoryMs2:p.acceleration};
}

export const inclineModel={
  id:'incline',name:['Mặt phẳng nghiêng','Inclined plane'],
  initial,validate,apply,measure,columns,
  canRecord:s=>s?.phase==='done'&&!s.recorded&&validate(s),
  afterRecord:s=>({...s,recorded:true}),
  validateReading(s,row){
    if(!plain(s)||!plain(row))return false;
    if(!Object.hasOwn(s,'step'))return legacy.validateReading(s,row);
    const expected=measure(s);
    return Boolean(expected&&Object.keys(row).length===columns.length&&
      columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
  },
  prompt:[
    'Lắp mặt phẳng nghiêng, chỉnh góc và đặt hai cổng quang. Thả vật từ nghỉ để đo gia tốc.',
    'Assemble the ramp, set its angle and position both photogates. Release the block from rest to measure acceleration.'
  ],
  task:[
    'Tăng góc từng độ để tìm góc nhỏ nhất làm vật trượt. So sánh với arctan(μₛ). Giữ góc và bề mặt, thay khối lượng rồi so sánh gia tốc và lực ma sát.',
    'Increase the angle by one degree at a time until the block slides. Compare with arctan(μₛ). Keep angle and surface fixed, change the mass and compare acceleration and friction.'
  ],
  limitations:[
    'Lấy g = 9,81 m/s². Bỏ qua sức cản không khí. Vật đứng yên khi tan α ≤ μₛ. Khi trượt, a = g(sin α − μₖ cos α). Tâm vật mang một vạch chuẩn, xuất phát tại 12 cm và dừng mô phỏng ngay trước chốt ở 105 cm. Thế năng bằng 0 ở vạch cuối. Đồng hồ tính từ lúc thả với độ chia 0,001 s. Đổi các vị trí sang mét rồi tính a = 2(xB − xA)/(tB² − tA²).',
    'Use g = 9.81 m/s² and neglect air resistance. The block stays at rest if tan α ≤ μₛ. In motion, a = g(sin α − μₖ cos α). A mark at the centre starts at 12 cm. The simulation ends just before contact at 105 cm, the zero of potential energy. Both gates use a clock started at release with 0.001 s resolution. Use metres to calculate a = 2(xB − xA)/(tB² − tA²).'
  ]
};
