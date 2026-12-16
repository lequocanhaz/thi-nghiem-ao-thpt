import {collisionPractice as legacy} from './mechanical-events-practice.js?v=123';

// SI units. The carts travel on a 2.20 m rail. Coordinates mark centres,
// so the front faces meet when the centres are one cart length apart.
const length=.18, left=length/2, right=2.11, sampleWindow=.12, eps=1e-12;
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const invalid=(reason,reasonEn)=>({valid:false,reason,reasonEn});
function timeToStop(x,v){
  if(v>0)return (right-x)/v;
  if(v<0)return (left-x)/v;
  return Infinity;
}

export function plan(cfg){
  const {m1,m2,u1,u2,x1,x2,e}=cfg??{};
  if(![m1,m2,u1,u2,x1,x2,e].every(Number.isFinite))
    return invalid('Kiểm tra khối lượng, vị trí, vận tốc và hệ số hồi phục.','Check the masses, positions, velocities and coefficient of restitution.');
  if(m1<=0||m2<=0)return invalid('Khối lượng mỗi xe phải lớn hơn 0.','Each mass must be positive.');
  if(e<0||e>1)return invalid('Chọn hệ số hồi phục từ 0 đến 1.','Choose a coefficient of restitution between 0 and 1.');
  if(x1<left||x1>right||x2<left||x2>right)
    return invalid('Đặt tâm mỗi xe trong khoảng 0,09–2,11 m trên ray.','Place both centres between 0.09 and 2.11 m.');
  if(x2-x1<=length+eps)
    return invalid('Đặt A bên trái B và cách hai tâm xe hơn 18 cm.','Put A to the left of B, with the centres over 18 cm apart.');
  const approach=u1-u2;
  if(approach<=0)
    return invalid('Hai xe không tiến lại gần nhau. Chỉnh vận tốc để vA > vB.','The carts are not approaching. Set the initial velocities so that vA > vB.');
  // A slider at 0.94 s must be on the same side of contact as the exact
  // 94 cm gap at 1 m/s, despite binary subtraction of the centre marks.
  const tHit=Number(((x2-x1-length)/approach).toFixed(12));
  if(tHit<sampleWindow-eps)
    return invalid('Va chạm quá sớm. Đặt hai xe xa nhau hơn hoặc giảm tốc độ.','Impact is too early. Move the carts farther apart or reduce their speeds.');
  if(!Number.isFinite(tHit)||tHit>=Math.min(timeToStop(x1,u1),timeToStop(x2,u2))-eps)
    return invalid('Một xe sẽ đến chặn trước khi hai xe va chạm. Dời điểm gặp về giữa ray.','A cart will reach a stop before impact. Move the meeting point towards the middle of the rail.');

  function totals(a,b){
    const p1=m1*a,p2=m2*b;
    return {p1,p2,p:p1+p2,K:(p1*a+p2*b)/2};
  }
  // Solve both momentum conservation and vB - vA = e (uA - uB).
  const before=totals(u1,u2),separation=e*approach;
  const v1=(before.p-m2*separation)/(m1+m2);
  const v2=(before.p+m1*separation)/(m1+m2);
  const after=totals(v1,v2);
  if(![v1,v2,before.p,before.K,after.p,after.K].every(Number.isFinite))
    return invalid('Giảm khối lượng hoặc tốc độ.','Reduce the masses or speeds.');
  const a=x1+u1*tHit,b=a+length;
  // End the measurement before either stop can supply an external impulse.
  const coast=Math.min(1.6,timeToStop(a,v1)-.001,timeToStop(b,v2)-.001);
  if(coast<sampleWindow-eps)
    return invalid('Xe sẽ chạm chặn quá sớm sau va chạm. Dời điểm gặp về giữa ray.','A cart will reach the stop too soon after impact. Move the meeting point towards the middle of the rail.');
  const duration=tHit+coast;
  function at(t=0){
    t=Math.max(0,Math.min(t,duration));
    if(t<tHit)return {x1:x1+u1*t,x2:x2+u2*t,v1:u1,v2:u2,hit:false};
    const dt=t-tHit;
    return {x1:a+v1*dt,x2:b+v2*dt,v1,v2,hit:true};
  }
  return {valid:true,reason:'',reasonEn:'',tHit,duration,v1,v2,before,after,at};
}

const defaults={m1:.25,m2:.50,x1:.50,x2:1.62,u1:.80,u2:-.20,e:1};
const initial=()=>({step:0,...defaults,phase:'ready'});
const onGrid=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(v*100-Math.round(v*100))<1e-8;
const allowed={
  m1:v=>[.25,.50,.75,1].includes(v),
  m2:v=>[.25,.50,.75,1].includes(v),
  x1:v=>onGrid(v,left,right),
  x2:v=>onGrid(v,left,right),
  u1:v=>onGrid(v,-1.2,1.2),
  u2:v=>onGrid(v,-1.2,1.2),
  e:v=>[0,.55,1].includes(v)
};
const keys=Object.keys(defaults);
function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  if(!Number.isInteger(s.step)||s.step<0||s.step>5||!['ready','running','done'].includes(s.phase))return false;
  const recorded=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==(recorded?10:9)||recorded&&(s.recorded!==true||s.phase!=='done'))return false;
  if(s.step<5)return s.phase==='ready'&&keys.every(k=>s[k]===defaults[k]);
  if(!keys.every(k=>allowed[k](s[k]))||s.x2-s.x1<=length+eps)return false;
  return s.phase==='ready'||plan(s).valid;
}

// Old measurements used a different track and optical gates. Their saved
// states and values must stay paired. A fresh setup uses the new apparatus.
export function current(s){
  return s&&Object.hasOwn(s,'step')?s:initial();
}

function apply(saved,action){
  const reject={message:['Kiểm tra bước lắp và thông số của xe.','Check the assembly step and cart settings.']};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved);
  const {type,index,key,value}=action;
  if(type==='clear')return {state:initial()};
  if(type==='reset'){
    const state={...s,phase:'ready'};
    delete state.recorded;
    return {state};
  }
  if(s.step<5){
    if(type!=='fit'||index!==s.step)
      return {message:['Lắp dụng cụ theo số thứ tự trên bàn.','Follow the numbered assembly steps on the bench.']};
    return {state:{...s,step:s.step+1}};
  }
  if(s.phase==='running'){
    if(type!=='finish'||Object.hasOwn(action,'elapsedS')&&(!Number.isFinite(action.elapsedS)||action.elapsedS<plan(s).tHit-eps))
      return {message:['Chờ hai xe va chạm hoặc đặt lại lượt đo.','Wait for impact or reset the trial.']};
    return {state:{...s,phase:'done'}};
  }
  if(type==='defaults')return {state:{...initial(),step:5}};
  if(type==='set'&&typeof key==='string'&&Object.hasOwn(allowed,key)&&allowed[key](value)){
    if(s[key]===value)return {state:s};
    const state={...s,[key]:value,phase:'ready'};
    delete state.recorded;
    if(state.x2-state.x1<=length+eps)
      return {message:['Hai tâm xe phải cách nhau hơn 18 cm.','Keep the cart centres over 18 cm apart.']};
    return {state};
  }
  if(type==='start'&&s.phase==='ready'){
    const p=plan(s);
    return p.valid?{state:{...s,phase:'running'}}:{message:[p.reason,p.reasonEn]};
  }
  return reject;
}

// Round only the published measurements. A small tolerance at a half-unit
// prevents two numerically equivalent totals from rounding in opposite ways.
const rounded=(v,scale=1000)=>Math.sign(v)*Math.round((Math.abs(v)+eps)*scale)/scale||0;
function measure(s){
  if(!validate(s)||s.phase!=='done')return null;
  const p=plan(s),impact=p.at(p.tHit);
  return {
    pBefore:rounded(p.before.p),pAfter:rounded(p.after.p),
    before1Ms:s.u1,before2Ms:s.u2,after1Ms:rounded(p.v1),after2Ms:rounded(p.v2),
    mass1Kg:s.m1,mass2Kg:s.m2,restitution:s.e,
    kBeforeJ:rounded(p.before.K),kAfterJ:rounded(p.after.K),
    lostJ:rounded(Math.max(0,p.before.K-p.after.K),10000),
    timeS:rounded(p.tHit),impactM:rounded((impact.x1+impact.x2)/2)
  };
}

const columns=[
  ['pBefore','Tổng động lượng trước','Total momentum before','kg·m/s'],
  ['pAfter','Tổng động lượng sau','Total momentum after','kg·m/s'],
  ['before1Ms','Vận tốc A trước','Initial velocity A','m/s'],
  ['before2Ms','Vận tốc B trước','Initial velocity B','m/s'],
  ['after1Ms','Vận tốc A sau','Final velocity A','m/s'],
  ['after2Ms','Vận tốc B sau','Final velocity B','m/s'],
  ['mass1Kg','Khối lượng A','Mass A','kg'],
  ['mass2Kg','Khối lượng B','Mass B','kg'],
  ['restitution','Hệ số hồi phục e','Coefficient of restitution e',''],
  ['kBeforeJ','Động năng trước','Initial kinetic energy','J'],
  ['kAfterJ','Động năng sau','Final kinetic energy','J'],
  ['lostJ','Động năng giảm','Kinetic energy lost','J'],
  ['timeS','Thời điểm va chạm','Impact time','s'],
  ['impactM','Vị trí tiếp xúc','Contact position','m']
].map(([key,vi,en,unit])=>({key,label:[vi,en],unit}));

export const collisionModel={
  id:'collision',name:['Đo động lượng trước và sau va chạm','Measuring momentum before and after impact'],
  prompt:[
    'Lắp ray, hai xe, đầu đệm và bộ thu. Chọn khối lượng, vị trí và vận tốc đầu rồi thả xe để so sánh tổng động lượng trước và sau va chạm.',
    'Fit the rail, carts, bumpers and receiver. Set the masses, positions and launch velocities. Release the carts to compare total momentum before and after impact.'
  ],
  task:[
    'Dự đoán chiều chuyển động của từng xe sau va chạm. Giữ nguyên khối lượng và vận tốc đầu, đo lần lượt với đệm từ, đệm cao su và miếng dính. So sánh tổng động lượng p = mA vA + mB vB và độ giảm động năng ở ba lượt đo.',
    'Predict the direction of each cart after impact. Keep the masses and launch velocities fixed. Test magnetic, rubber and sticking bumpers. Compare total momentum p = mA vA + mB vB and the loss of kinetic energy across the three trials.'
  ],
  limitations:[
    'Ray ngang dài 2,20 m. Mỗi xe dài 18 cm. Vạch vị trí chỉ tâm xe, chiều dương hướng sang phải. Bỏ qua lực cản và động năng quay của bánh xe. Hai cảm biến đo vận tốc ngay trước và sau lần va chạm đầu tiên. Cần ít nhất 0,12 s quan sát ở mỗi phía của thời điểm va chạm. Phép đo kết thúc trước khi xe chạm chặn. Vận tốc hiển thị đến 0,001 m/s, các phép tính dùng số chưa làm tròn.',
    'The level track is 2.20 m long. Each cart is 18 cm long. Positions refer to cart centres and rightward motion is positive. Drag and wheel rotation are neglected. Sensors sample velocities immediately before and after the first impact, with at least 0.12 s of observation on each side. The trial ends before either cart hits a stop. Velocities are displayed to 0.001 m/s. Calculations use unrounded values.'
  ],
  initial,validate,apply,columns,measure,
  canRecord:s=>s.phase==='done'&&!s.recorded,
  afterRecord:s=>({...s,recorded:true}),
  validateReading(s,row){
    if(!plain(s))return false;
    if(!Object.hasOwn(s,'step'))return legacy.validateReading(s,row);
    const expected=measure(s);
    return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&
      columns.every(({key})=>Object.hasOwn(row,key)&&row[key]===expected[key]));
  },
  csvColumns:()=>['x1','x2'].map(key=>({
    key:key==='x1'?'initial1M':'initial2M',unit:'m',value:s=>s[key]??''
  }))
};
