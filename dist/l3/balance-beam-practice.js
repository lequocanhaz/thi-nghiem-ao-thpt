import {G} from '../physics.js?v=17';
import {practice as original,leverHooksM} from './lever-practice.js?v=94';
import {mount} from './balance-beam-controls.js?v=180';

const stop=Math.PI/15;
const initial=()=>({v:180,loads:[]});
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const validHook=h=>Number.isInteger(h)&&h!==0&&Math.abs(h)<=4;
const validMass=m=>Number.isFinite(m)&&m>=.2&&m<=3&&Math.round(m*10)/10===m;
const copy={
  invalid:['Chọn móc cách trục 30, 60, 90 hoặc 120 cm.','Choose a hook 30, 60, 90 or 120 cm from the pivot.'],
  mass:['Chọn khối lượng từ 0,2 đến 3,0 kg, mỗi bước 0,1 kg.','Choose a mass from 0.2 to 3.0 kg in steps of 0.1 kg.'],
  full:['Móc này đã đủ ba quả cân. Hãy chọn móc khác.','This hook already carries three weights. Choose another one.'],
  limit:['Đã treo đủ 12 quả cân. Hạ bớt một quả trước khi treo thêm.','All 12 weights are in use. Remove a weight before adding another.'],
  missing:['Chọn một quả cân đang treo trên đòn.','Choose a weight already on the beam.'],
  same:['Quả cân đang ở móc này. Chọn móc khác để di chuyển.','This weight is already on that hook. Choose a different hook to move it.']
};

function validate(s){
  if(!plain(s)||!Array.isArray(s.loads))return false;
  // v94 stored three named weights, including unused ones with a null hook.
  if(!Object.hasOwn(s,'v'))return Object.keys(s).length===1&&original.validate(s);
  if(s.v!==180||Object.keys(s).length!==2||s.loads.length>12)return false;
  const counts=new Map();
  for(const weight of s.loads){
    if(!plain(weight)||Object.keys(weight).length!==2||!validHook(weight.hook)||!validMass(weight.massKg))return false;
    const n=(counts.get(weight.hook)||0)+1;
    if(n>3)return false;
    counts.set(weight.hook,n);
  }
  return true;
}

// v94 used hook indices 0…5 with no ±0.90 m positions. Convert only the
// active rig, never renumber the A/B/C slots on an existing notebook row.
export function normalize(s){
  if(s.v===180)return s;
  const loads=s.loads.filter(w=>w.hook!==null).map(({hook,massKg})=>({
    hook:Math.round(leverHooksM[hook]/.30),massKg
  }));
  return {v:180,loads};
}

function apply(raw,action){
  if(!validate(raw)||!plain(action))return {message:copy.invalid};
  const {type,hook,load,massKg}=action;
  if(type==='clear')return {state:initial()};
  const {loads}=normalize(raw);
  if(type==='move'||type==='remove'){
    if(!Number.isInteger(load)||load<0||load>=loads.length)return {message:copy.missing};
    if(type==='remove')return {state:{v:180,loads:loads.filter((_,i)=>i!==load)}};
    if(loads[load].hook===hook)return {message:copy.same};
  }else if(type==='add'){
    if(!validMass(massKg))return {message:copy.mass};
    if(loads.length>=12)return {message:copy.limit};
  }else return {message:copy.invalid};
  if(!validHook(hook))return {message:copy.invalid};
  if(loads.filter(w=>w.hook===hook).length>=3)return {message:copy.full};
  const next=type==='add'?[...loads,{hook,massKg}]:
    loads.map((w,i)=>i===load?{...w,hook}:w);
  return {state:{v:180,loads:next}};
}

export function observe(s,angleRad){
  const {loads}=normalize(s);
  // Compare integer mass ticks × signed hook numbers before projecting.
  // A tenths-of-a-kilogram tick times one hook pitch is 0.03 kg·m.
  let left=0,right=0,ml=0,mr=0;
  for(const {hook,massKg} of loads){
    const units=Math.round(massKg*10);
    if(hook<0){left-=units*hook;ml+=units}
    else{right-=units*hook;mr+=units}
  }
  const net=left+right;
  const angle=angleRad??Math.sign(net)*stop;
  const cosine=Math.cos(angle),scale=3*G*cosine/100;
  return {
    angleRad:angle,netNm:net*scale,leftNm:left*scale,rightNm:right*scale,
    balanced:net===0,loaded:loads.length>0,leftKg:ml/10,rightKg:mr/10,
    armsM:loads.map(w=>Math.abs(w.hook)*3/10*cosine)
  };
}

function measure(s){
  if(!validate(s))return null;
  if(s.v!==180)return original.measure(s);
  const {loaded,leftNm,rightNm,netNm,armsM}=observe(s);
  if(!loaded)return null;
  const [armAM=0,armBM=0,armCM=0]=armsM;
  return {armAM,armBM,armCM,leftNm,rightNm,netNm};
}

export const practice={
  id:original.id,name:original.name,columns:original.columns,
  prompt:[
    'Chọn quả cân rồi chạm một móc để treo. Di chuyển các quả cân để đòn nằm ngang, sau đó so sánh moment lực hai bên.',
    'Choose a weight, then tap a hook to hang it. Move the weights to level the beam and compare the moments on each side.'
  ],
  task:[
    'Treo 0,5 kg cách trục 120 cm bên trái. Dự đoán vị trí treo 1 kg bên phải để cân bằng. Thử thay quả cân bên phải bằng nhiều quả nhỏ hơn.',
    'Hang 0.5 kg at 120 cm to the left. Predict where a 1 kg weight will balance it on the right. Try replacing the right weight with several smaller ones.'
  ],
  limitations:[
    'Đòn nhẹ, cứng, trục không ma sát, g = 9,81 m/s². Khi cân bằng, đòn được đặt ngang. Khi lệch, đòn tựa vào chốt ở 12°. Sổ chỉ tính moment của các quả cân, trái dương và phải âm, với cánh tay đòn là khoảng cách ngang đến trục. Cột A, B, C ghi cánh tay đòn của ba quả đầu trong danh sách, ô bằng 0 nếu thiếu quả. Tổng moment tính đủ mọi quả cân.',
    'The light, rigid beam has a frictionless pivot and g = 9.81 m/s². A balanced beam is shown level. Otherwise it rests on a 12° stop. Only moments due to the weights are included, positive on the left and negative on the right. Arms are horizontal distances to the pivot. A, B and C show the first three arms, with zero for an empty slot. Totals include every weight.'
  ],
  initial,validate,apply,measure,
  canRecord:s=>validate(s)&&normalize(s).loads.length>0,
  validateReading(s,values){
    const expected=measure(s);
    return Boolean(expected&&plain(values)&&Object.keys(values).length===original.columns.length&&
      original.columns.every(({key})=>Number.isFinite(values[key])&&Math.abs(values[key]-expected[key])<1e-12));
  },
  mount:(host,api)=>mount(host,{...api,normalize,observe})
};
