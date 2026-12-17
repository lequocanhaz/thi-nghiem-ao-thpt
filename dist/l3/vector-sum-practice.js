import {vector_sumPractice as original} from './force-table-practice.js?v=105';
import {mount} from './vector-sum-controls.js?v=178';

const order=['ring','first','second','meter'];
const limits={a:[0,30,1],b:[0,30,1],angle:[0,180,0],c:[0,60,2],beta:[180,360,1]};
const invalid=['Kiểm tra thang lực và góc đặt trên bàn.','Check the force range and angles on the table.'];
const missing={
  ring:['Đặt vòng vào chốt tâm.','Fit the ring around the centre pin.'],
  first:['Gắn ròng rọc A tại 0°.','Mount pulley A at 0°.'],
  second:['Gắn ròng rọc B vào vành bàn.','Attach pulley B to the rim.'],
  meter:['Nối cảm biến C với vòng.','Connect sensor C to the ring.']
};
const initial=()=>({
  a:3,b:4,angle:90,c:4.5,beta:220,
  ring:false,first:false,second:false,meter:false,sampled:false,recorded:false
});
const fields=Object.keys(initial());
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const round=(x,places=3)=>Number(x.toFixed(places))||0;
const clean=x=>Math.abs(x)<1e-12?0:x;
const radians=degrees=>degrees*Math.PI/180;
const nextPart=s=>order.find(k=>!s[k]);
function inRange(key,value){
  if(typeof key!=='string'||!Object.hasOwn(limits,key)||!Number.isFinite(value))return false;
  const [min,max,places]=limits[key];
  return value>=min&&value<=max&&round(value,places)===value;
}

// A defines +X. B is above the axis and C below. The residual is the vector
// sum of all three pulls, not just the difference between their magnitudes.
export function resultant({a,b,angle,c,beta,ring,first,second,meter}){
  const alpha=radians(angle),phi=radians(beta);
  const fx=clean(a+b*Math.cos(alpha)),fy=clean(b*Math.sin(alpha));
  const result=Math.hypot(fx,fy);
  const direction=result===0?null:Math.atan2(fy,fx)*180/Math.PI;
  const dx=clean(fx+c*Math.cos(phi)),dy=clean(fy+c*Math.sin(phi));
  const error=Math.hypot(dx,dy);
  const targetC=round(result,2);
  const targetBeta=direction===null?beta:round(direction+180,1);
  // At 60 N, half a 0.1° tick can contribute 0.0524 N. Allow another
  // 0.005 N for rounding the load-cell setting, then compare before display rounding.
  const balanced=Boolean(ring&&first&&second&&meter&&error<=.06+1e-12);
  return {a,b,angle,c,beta,fx,fy,result,direction,targetC,targetBeta,dx,dy,error,balanced};
}

function align(s){
  const {targetC,targetBeta}=resultant(s);
  return {...s,c:targetC,beta:targetBeta,sampled:false,recorded:false};
}

// v105 stored half-newton counts and allowed the gauges in any order.
// Project only the working state into the new rig. Leave old row snapshots intact.
export function normalize(s){
  if(!original.validate(s))return s;
  const state={
    ...initial(),a:s.forceA/2,b:s.forceB/2,angle:s.angle,ring:s.first||s.second||s.meter,
    first:s.first,second:s.first&&s.second,meter:s.first&&s.second&&s.meter
  };
  return state.meter?{...align(state),sampled:s.sampled}:state;
}

function validate(s){
  if(original.validate(s))return true;
  if(!plain(s)||Object.keys(s).length!==fields.length||!fields.every(k=>Object.hasOwn(s,k)))return false;
  if(!Object.keys(limits).every(k=>inRange(k,s[k])))return false;
  if(!order.every((key,i)=>typeof s[key]==='boolean'&&(!s[key]||!i||s[order[i-1]])))return false;
  if(typeof s.sampled!=='boolean'||typeof s.recorded!=='boolean'||s.sampled&&s.recorded)return false;
  return !(s.sampled||s.recorded)||resultant(s).balanced;
}

function apply(state,action){
  if(!validate(state)||!plain(action))return {message:invalid};
  if(action.type==='clear')return {state:initial()};
  const s=normalize(state),next=nextPart(s);
  if(next){
    if(action.type==='part'&&action.part===next)return {state:{...s,[next]:true}};
    return {message:missing[next]};
  }
  if(action.type==='set'&&inRange(action.key,action.value)){
    return {state:{...s,[action.key]:action.value,sampled:false,recorded:false}};
  }
  if(action.type==='align')return {state:align(s)};
  if(action.type==='read'){
    if(!resultant(s).balanced)return {message:[
      'Vòng chưa cân bằng. Chỉnh góc và lực căng C để độ lệch không quá 0,06 N.',
      'The ring is out of balance. Adjust the direction and tension of C until the residual is at most 0.06 N.'
    ]};
    return {state:{...s,sampled:true,recorded:false},message:[
      'Đã đọc cảm biến. Ghi số đo để so sánh với lần tiếp theo.',
      'Sensor read. Record the reading to compare it with the next trial.'
    ]};
  }
  return {message:invalid};
}

// The six notebook columns describe A + B. The actual C and β settings
// (including any residual within tolerance) stay in the recorded state.
function measure(s){
  if(!validate(s)||(!s.sampled&&!s.recorded))return null;
  if(original.validate(s))return original.measure(s);
  const {a,b,angle,fx,fy,result}=resultant(s);
  return {angle,forceA:a,forceB:b,fx:round(fx),fy:round(fy),result:round(result)};
}
const canRecord=s=>validate(s)&&s.sampled;
export const vector_sumPractice={
  id:original.id,name:original.name,columns:original.columns,
  prompt:[
    'Đặt vòng vào tâm bàn, gắn hai ròng rọc rồi nối cảm biến C. Chỉnh C để cân bằng hai lực kéo A và B.',
    'Fit the ring at the centre, mount the two pulleys and connect sensor C. Adjust C to balance pulls A and B.'
  ],
  task:[
    'Giữ A = 3 N và B = 4 N. Dự đoán hợp lực tại 0°, 90° và 180°. Cân bằng vòng rồi đo ở từng góc. Thử tiếp với hai lực bằng nhau, ngược chiều.',
    'Keep A at 3 N and B at 4 N. Predict the resultant at 0°, 90° and 180°. Balance the ring and measure at each angle. Then try equal and opposite pulls.'
  ],
  limitations:[
    'Mô hình tĩnh học gần tâm bàn dùng dây nhẹ và ròng rọc không ma sát. A và B bằng trọng lượng của cả móc và quả cân, lấy g = 10 m/s². Thang tải mở rộng dùng cho mô phỏng. Khi cân bằng, lực C ngược chiều hợp lực R của A và B nếu R khác 0. Chấp nhận độ lệch tối đa 0,06 N. Sổ ghi R tính từ A, B và góc giữa hai lực.',
    'This static model near the centre assumes light strings and frictionless pulleys. A and B include the weights of the hangers and masses, with g = 10 m/s². The extended load range is virtual. At equilibrium C opposes the nonzero resultant R of A and B. The allowed residual is 0.06 N. The notebook calculates R from A, B and the included angle.'
  ],
  initial,validate,apply,measure,canRecord,
  afterRecord:s=>canRecord(s)?{...normalize(s),sampled:false,recorded:true}:s,
  validateReading(s,values){
    const expected=measure(s);
    return Boolean(expected&&plain(values)&&Object.keys(values).length===original.columns.length&&
      original.columns.every(({key})=>values[key]===expected[key]));
  },
  mount:(host,api)=>mount(host,{...api,normalize,resultant})
};

export {vector_sumPractice as practice};
