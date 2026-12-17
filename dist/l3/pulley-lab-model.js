import {practice as legacy} from './pulley-practice.js?v=123';

const gravity=9.81,maxLiftCm=30;
const initial=()=>({mode:'fixed',step:0,massG:500,wheelG:0,ropeCm:0});
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const isMode=mode=>mode==='fixed'||mode==='movable';
const strands=mode=>mode==='movable'?2:1;
const invalid=['Kiểm tra thông số của bộ ròng rọc.','Check the pulley settings.'];
const assemble=['Lắp đủ sáu bộ phận theo thứ tự trên bàn.','Fit all six parts in the order shown on the bench.'];
const lower=['Hạ tải về vạch 0 trước khi đổi khối lượng.','Lower the load to zero before changing the mass.'];

// Preserve the original readings, including the old three- and four-strand rigs.
// Reopen their apparatus at the first assembly step of the single-pulley kit.
export const current=s=>s&&Object.hasOwn(s,'step')?s:initial();

export function plan(s){
  // The fixed axle is supported by the stand. Only a moving wheel rises
  // with the load. In steady motion each vertical strand has tension F.
  const n=strands(s.mode),movingG=n===2?s.wheelG:0;
  const weight=s.massG/1000*gravity,totalWeight=(s.massG+movingG)/1000*gravity;
  const force=totalWeight/n;
  // Length conservation holds throughout a drag, including fractional previews.
  const ropeCm=s.ropeCm,liftCm=ropeCm/n;
  const work=force*ropeCm/100,useful=weight*liftCm/100;
  // At zero displacement this is the predicted ratio for a nonzero lift.
  const efficiency=s.massG/(s.massG+movingG);
  return {n,force,weight,totalWeight,liftCm,maxCm:n*maxLiftCm,work,useful,efficiency,ropeCm};
}

function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  const recorded=Object.hasOwn(s,'recorded');
  return Object.keys(s).length===5+Number(recorded)&&isMode(s.mode)&&inRange(s.step,0,6)&&
    inRange(s.massG,100,1000)&&s.massG%10===0&&inRange(s.wheelG,0,100)&&s.wheelG%10===0&&
    inRange(s.ropeCm,0,maxLiftCm*strands(s.mode))&&(!s.ropeCm||s.step===6)&&
    (!recorded||(s.recorded===true&&s.ropeCm>0));
}

function apply(saved,action){
  const reject={message:invalid};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved),{type,mode,index,key,value}=action;
  function update(change){
    const state={...s,...change};
    delete state.recorded;
    return validate(state)?{state}:reject;
  }
  if(type==='mode')return isMode(mode)?update({mode,step:0,ropeCm:0}):reject;
  if(type==='clear')return update({step:0,ropeCm:0});
  if(type==='reset')return update({ropeCm:0});
  if(type==='defaults')return {state:{...initial(),mode:s.mode,step:s.step}};
  if(s.step<6){
    if(type!=='fit'||index!==s.step)return {message:assemble};
    return update({step:s.step+1});
  }
  if(type!=='set')return reject;
  if(key==='massG'||key==='wheelG'){
    if(s.ropeCm)return {message:lower};
    if(key==='wheelG'&&s.mode==='fixed')return reject;
  }else if(key!=='ropeCm')return reject;
  // A pointer release without movement does not create a new measurement.
  return value===s[key]?{state:s}:update({[key]:value});
}

const columns=[
  ['massKg','Khối lượng tải','Load mass','kg'],
  ['forceN','Lực kéo','Pulling force','N'],
  ['branches','Số nhánh đỡ','Supporting strands','1'],
  ['liftM','Độ nâng','Lift','m'],
  ['ropeM','Dây đã kéo','Rope pulled','m'],
  ['workJ','Công kéo','Input work','J'],
  ['wheelKg','Khối lượng ròng rọc động','Moving pulley mass','kg',true],
  ['usefulJ','Công nâng tải','Useful work','J',true],
  ['efficiencyPct','Hiệu suất nâng tải','Lifting efficiency','%',true]
].map(([key,vi,en,unit,nullable=false])=>({key,label:[vi,en],unit,nullable}));

function measure(s){
  if(!validate(s)||s.step!==6||!s.ropeCm)return null;
  const p=plan(s);
  return {massKg:s.massG/1000,forceN:p.force,branches:p.n,liftM:p.liftCm/100,
    ropeM:p.ropeCm/100,workJ:p.work,wheelKg:p.n===2?s.wheelG/1000:0,
    usefulJ:p.useful,efficiencyPct:p.efficiency*100};
}

export const pulleyModel={
  id:'pulley',name:['Ròng rọc cố định và ròng rọc động','Fixed and movable pulleys'],
  initial,validate,apply,measure,columns,
  canRecord:s=>Boolean(s?.step===6&&s.ropeCm&&!s.recorded&&validate(s)),
  afterRecord:s=>({...s,recorded:true}),
  validateReading(s,row){
    if(!plain(s)||!plain(row))return false;
    if(!Object.hasOwn(s,'step'))return legacy.validateReading(s,row);
    const expected=measure(s);
    return Boolean(expected&&Object.keys(row).length===columns.length&&
      columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
  },
  prompt:[
    'Lắp bộ ròng rọc, kéo đầu dây tự do và đọc lực kế. Kéo xuống với ròng rọc cố định, kéo lên với ròng rọc động.',
    'Assemble the pulley, pull the free end and read the force gauge. Pull down with the fixed pulley and up with the movable pulley.'
  ],
  task:[
    'Dùng lần lượt hai bộ để nâng cùng tải lên 20 cm. So sánh lực kéo, quãng đường kéo dây và công. Thử tăng khối lượng ròng rọc động rồi giải thích phần công tăng thêm.',
    'Use both setups to lift the same load by 20 cm. Compare the pulling force, rope travel and work. Increase the mass of the moving pulley and account for the extra work.'
  ],
  limitations:[
    'Lấy g = 9,81 m/s². Kéo đều, dây nhẹ và không dãn, bỏ qua ma sát. Với n nhánh dây thẳng đứng đỡ vật, s = nh và F = (m + M)g/n. m là khối lượng tải, M là khối lượng ròng rọc cùng đi lên với tải. Với ròng rọc cố định, n = 1 và M = 0. Với ròng rọc động, n = 2. Công kéo Fs bằng tổng độ tăng thế năng của tải và ròng rọc động. Công có ích chỉ tính cho tải.',
    'Use g = 9.81 m/s². Assume steady lifting, a light inextensible rope and no friction. For n vertical supporting strands, s = nh and F = (m + M)g/n. Here m is the load mass and M is the pulley mass raised with it. For a fixed pulley n = 1 and M = 0. For a movable pulley n = 2. Input work Fs raises the potential energy of the load and the moving pulley. Useful work counts the load alone.'
  ]
};
