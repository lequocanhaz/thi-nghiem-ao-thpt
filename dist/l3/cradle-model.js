import {newton_cradlePractice as legacy} from './impact-lab-practice.js?v=123';

export const cradleSpec=Object.freeze({length:.18,diameter:.0223,mass:.0456,gravity:9.81});
const {length:L,mass,gravity:g}=cradleSpec;
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const settings=s=>s&&(s.side===-1||s.side===1)&&Number.isInteger(s.count)&&s.count>=1&&s.count<=5&&
  Number.isFinite(s.angle)&&s.angle>=0&&s.angle<=60;
const initial=()=>({step:0,side:-1,count:1,angle:0,phase:'ready'});
const group=()=>[0,0,0,0,0];
const rest=()=>({angles:group(),velocities:group(),hits:0,kinetic:0,potential:0});
const together=[
  'Cả năm bi dao động cùng nhau. Nâng từ một đến bốn bi để đo va chạm.',
  'All five balls swing together. Raise one to four balls to measure an impact.'
];
const lift=[
  'Kéo một bi sang trái hoặc phải để nâng nhóm bi rồi thả.',
  'Drag a ball left or right to raise a group, then release it.'
];
const invalid=['Chọn từ một đến năm bi và góc nâng từ 0° đến 60°.','Select one to five balls and a release angle from 0° to 60°.'];

// Energy gives sin(theta/2) = k sin(phi), k = sin(amplitude/2).
// Time from the bottom is sqrt(L/g) times the incomplete elliptic integral
// F(phi,k). Compute its quarter period once by the arithmetic-geometric
// mean and invert it at each requested time by descending Landen steps.
function swing(k){
  let a=1,b=Math.sqrt(1-k*k);
  const ratios=[];
  while(a-b>1e-15){
    ratios.push((a-b)/(a+b));
    [a,b]=[(a+b)/2,Math.sqrt(a*b)];
  }
  const quarter=Math.PI/(2*a)*Math.sqrt(L/g);
  const scale=2**ratios.length*Math.PI/2;
  function phase(fraction){
    if(fraction<=0)return 0;
    if(fraction>=1)return Math.PI/2;
    let phi=fraction*scale;
    for(let i=ratios.length-1;i>=0;i--)phi=(phi+Math.asin(ratios[i]*Math.sin(phi)))/2;
    return phi;
  }
  return {quarter,phase};
}

export function plan(s){
  if(!settings(s)||s.angle===0){
    const [reason,reasonEn]=settings(s)?lift:invalid;
    return {valid:false,recordable:false,reason,reasonEn,tHit:0,duration:0,height:0,speed:0,momentum:0,energy:0,at:rest};
  }
  const {count,side,angle}=s;
  const k=Math.sin(angle*Math.PI/360),height=2*L*k*k,speed=Math.sqrt(2*g*height);
  const movingMass=count*mass,energy=movingMass*g*height;
  const {quarter:tHit,phase}=swing(k);
  const duration=12*tHit;
  function at(time=0){
    const t=Math.max(0,Math.min(duration,time))||0;
    // At an exact passage through the bottom, report the outgoing group.
    // Consecutive passages occur at 1, 3, 5, 7, 9 and 11 quarter periods.
    let hits=0;
    while(hits<6&&t+1e-14>=(2*hits+1)*tHit)hits++;
    const edge=hits%2?-side:side;
    const offset=t/tHit-2*hits;  // -1..0 going up, 0..1 coming down
    const phi=Math.abs(offset)>1-1e-14?0:phase(1-Math.abs(offset));
    const halfSine=k*Math.sin(phi);
    const theta=edge*2*Math.asin(halfSine)||0;
    const v=Math.abs(offset)<1e-14?0:-edge*Math.sign(offset)*speed*Math.cos(phi);
    const first=edge<0?0:5-count;
    const angles=group().fill(theta,first,first+count);
    const velocities=group().fill(v,first,first+count);
    return {angles,velocities,hits,kinetic:movingMass*v*v/2,potential:2*movingMass*g*L*halfSine*halfSine};
  }
  const recordable=count<5;
  const [reason,reasonEn]=recordable?['','']:together;
  return {valid:true,recordable,reason,reasonEn,tHit,duration,height,speed,momentum:-side*movingMass*speed,energy,at};
}

// Historical rows retain the earlier speed-controlled model and its mass.
// A new measurement on that notebook begins with the physical kit unmounted.
export const current=s=>s&&Object.hasOwn(s,'step')?s:initial();

function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  if(!Number.isInteger(s.step)||s.step<0||s.step>8||!settings(s)||!Number.isInteger(s.angle))return false;
  const recorded=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==(recorded?6:5)||recorded&&(s.recorded!==true||s.phase!=='done'||s.count===5))return false;
  if(s.step<8)return s.phase==='ready'&&s.angle===0&&s.count===1&&s.side===-1;
  return s.phase==='ready'||(s.phase==='running'||s.phase==='done')&&s.angle>0;
}

function apply(saved,action){
  const reject={message:invalid};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved);
  const {type,index,side,count,angle,elapsedS}=action;
  if(type==='clear')return {state:initial()};
  if(type==='reset'){
    const state={...s,phase:'ready'};
    delete state.recorded;
    return {state};
  }
  if(s.step<8){
    if(type!=='fit'||index!==s.step)
      return {message:['Lắp lần lượt các bộ phận theo hướng dẫn trên bàn.','Fit the parts in the order shown on the bench.']};
    return {state:{...s,step:s.step+1}};
  }
  if(s.phase==='running'){
    if(type!=='finish'||!Number.isFinite(elapsedS)||Math.abs(plan(s).duration-elapsedS)>1e-8)
      return {message:['Chờ hết lượt dao động hoặc đặt lại để dừng.','Wait for the trial to finish or reset to stop.']};
    return {state:{...s,phase:'done'},message:s.count===5?together:undefined};
  }
  if(type==='defaults')return {state:{...initial(),step:8}};
  if(type==='raise'){
    if(!settings(action)||!Number.isInteger(angle))return reject;
    return {state:{step:8,side,count,angle,phase:'ready'}};
  }
  if(type==='start'&&s.phase==='ready'){
    if(!s.angle)return {message:lift};
    return {state:{...s,phase:'running'},message:s.count===5?together:undefined};
  }
  return reject;
}

const round=n=>Number(n.toFixed(7))||0;
const canRecord=s=>s?.phase==='done'&&!s.recorded&&s.count<5&&validate(s);
function measure(s){
  if(!validate(s)||s.phase!=='done'||s.count===5)return null;
  const {speed,height,momentum,energy}=plan(s);
  return {input:s.count,output:s.count,speed:round(speed),ballMass:mass,
    momentum:round(momentum),energy:round(energy),height:round(height)};
}
const columns=[
  ['input','Số bi thả','Balls released',''],
  ['output','Số bi bật lên','Balls moving out',''],
  ['speed','Tốc độ tại đáy','Speed at the bottom','m/s'],
  ['ballMass','Khối lượng mỗi bi','Mass per ball','kg'],
  ['momentum','Động lượng tại đáy lần đầu','Momentum at first passage','kg·m/s'],
  ['energy','Động năng truyền','Transferred kinetic energy','J'],
  ['height','Độ cao nâng','Release height','m']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

export const cradleModel={
  id:'newton_cradle',name:['Dãy bi Newton','Newton’s cradle'],
  prompt:[
    'Lắp giá và năm bi thép. Kéo một bi ra ngoài để nâng cả nhóm ở phía đó. Thả nhóm bi và đếm số bi bật lên ở đầu kia.',
    'Assemble the frame and five steel balls. Drag any ball outwards to lift the group on that side. Release it and count how many balls swing out at the opposite end.'
  ],
  task:[
    'Giữ góc nâng, lần lượt thả một, hai, ba rồi bốn bi. So sánh số bi bật lên, động lượng và động năng tại đáy. Đổi bên thả, đại lượng nào đổi dấu? Thử nâng cả năm bi và giải thích vì sao không có va chạm.',
    'At one release angle, let go of one, two, three and four balls in turn. Compare the outgoing counts, momentum and kinetic energy at the bottom. Which quantity changes sign if you change sides? Raise all five and explain why there is no impact.'
  ],
  limitations:[
    'Năm bi giống nhau, mỗi bi có khối lượng 45,6 g và đường kính 22,3 mm. Tâm bi cách trục treo 18 cm. Bỏ qua ma sát, lực cản và biến dạng kéo dài. Ở đáy, va chạm đàn hồi lí tưởng truyền chuyển động cho cùng số bi ở đầu kia. Động lượng tại lần qua đáy đầu tiên lấy chiều dương sang phải. Mỗi lượt quan sát sáu lần qua đáy, với g = 9,81 m/s².',
    'Each of the five identical balls weighs 45.6 g, is 22.3 mm in diameter and hangs 18 cm from pivot to centre. Friction, drag and finite contact duration are neglected. At the bottom, ideal elastic impacts transfer motion to the same number of balls at the opposite end. Momentum is recorded at the first passage, positive to the right. Each trial covers six passages with g = 9.81 m/s².'
  ],
  initial,validate,apply,measure,columns,
  canRecord,
  afterRecord:s=>canRecord(s)?{...s,recorded:true}:s,
  validateReading(s,row){
    if(!plain(s))return false;
    if(!Object.hasOwn(s,'step'))return legacy.validateReading(s,row);
    const expected=measure(s);
    return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&
      columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
  },
  csvColumns:()=>[
    {key:'releaseAngle',unit:'°',value:s=>s.angle??''},
    {key:'releaseSide',unit:'',value:s=>s.side??''},
    {key:'firstPassage',unit:'s',value:s=>s.step===8?round(plan(s).tHit):''}
  ]
};
