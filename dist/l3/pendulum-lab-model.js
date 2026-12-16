import {practice as legacy} from './pendulum-practice.js?v=123';

const g=9.81,rad=Math.PI/180;
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const modes=['single','double'];
const initial=(mode='single')=>({mode,step:0,phase:'ready',L1:mode==='single'?80:45,L2:40,m1:150,m2:100,a1:0,a2:0,gate:0});
const limits={
  single:{L1:[30,100],m1:[50,300],a1:[-80,80],gate:[-25,25]},
  double:{L1:[20,50],L2:[20,50],m1:[50,300],m2:[50,300],a1:[-179,179],a2:[-179,179]}
};
const keys=['L1','L2','m1','m2','a1','a2','gate'];
const idle=['Kéo quả nặng lệch khỏi phương thẳng đứng trước khi thả.','Pull a bob away from the vertical before release.'];
const miss=['Quả nặng không cắt tia. Đặt cổng giữa hai vị trí biên của con lắc.','The bob will miss the beam. Move the gate strictly between the two turning points.'];
const invalid=['Kiểm tra thiết lập của con lắc.','Check the pendulum settings.'];

function settings(s,preview=false){
  if(!s||!modes.includes(s.mode))return false;
  const ranges=limits[s.mode],base=initial(s.mode);
  return keys.every(key=>{
    const range=ranges[key];
    if(!range)return s[key]===base[key];
    return (preview?Number.isFinite(s[key]):Number.isInteger(s[key]))&&s[key]>=range[0]&&s[key]<=range[1];
  });
}

function issue(s){
  if(s.a1===0&&s.a2===0)return idle;
  if(s.mode==='single'&&Math.abs(s.gate)>=Math.abs(s.a1))return miss;
  return null;
}

// Absolute angles from downward vertical, SI units. Each bob is a point
// mass. The energy reference is the pose with both links vertically down.
function pose(l1,l2,m1,m2,a1,a2,w1,w2){
  const x1=l1*Math.sin(a1),y1=-l1*Math.cos(a1);
  const dx=l2*Math.sin(a2),dy=-l2*Math.cos(a2);
  const v1=Math.abs(l1*w1);
  const v2=l2?Math.hypot(y1*w1+dy*w2,x1*w1+dx*w2):0;
  const kinetic=(m1*v1*v1+m2*v2*v2)/2;
  const potential=g*((m1+m2)*(l1+y1)+m2*(l2+dy));
  return {a1,a2,x1,y1,x2:x1+dx,y2:y1+dy,v1,v2,kinetic,potential};
}

// Use the actual finite-amplitude solution. For k = sin(A/2), the quarter
// period is K(k)*sqrt(l/g). Invert the elliptic integral at arbitrary times
// by descending Landen transformations, starting from the AGM.
function singleMotion(s){
  const l=s.L1/100,m=s.m1/1000,k=Math.sin(s.a1*rad/2),omega=Math.sqrt(g/l);
  let a=1,b=Math.sqrt(1-k*k);
  const ratios=[];
  while(a-b>1e-15){
    ratios.push((a-b)/(a+b));
    [a,b]=[(a+b)/2,Math.sqrt(a*b)];
  }
  const period=2*Math.PI/(a*omega);
  const scale=2**ratios.length;
  function at(time=0){
    let phi=(Math.PI/2+omega*a*time)*scale;
    for(let i=ratios.length-1;i>=0;i--)phi=(phi+Math.asin(ratios[i]*Math.sin(phi)))/2;
    return pose(l,0,m,0,2*Math.asin(k*Math.sin(phi)),0,2*k*omega*Math.cos(phi),0);
  }
  // Monotonic first half swing. Skip the intervening opposite-direction
  // crossing and capture the same direction twice more.
  let lo=0,hi=period/2;
  for(let i=0;i<46;i++){
    const mid=(lo+hi)/2;
    if((at(mid).a1-s.gate*rad)*s.a1>0)lo=mid;
    else hi=mid;
  }
  const first=s.gate===0?period/4:(lo+hi)/2;
  const passes=[first,first+period,first+2*period];
  const measuredPeriod=(Math.round(passes[2]*1000)-Math.round(first*1000))/2000;
  return {at,period,measuredPeriod,passes,duration:passes[2]};
}

// Solve the 2x2 inertial system for angular accelerations. Equivalent to
// the absolute-angle equations at https://www.myphysicslab.com/pendulum/double-pendulum-en.html
function doubleMotion(s){
  const l1=s.L1/100,l2=s.L2/100,m1=s.m1/1000,m2=s.m2/1000,r=m2/(m1+m2);
  const duration=10,hz=m2>3*m1?4000:2000,dt=1/hz;
  const buffer=new Float64Array((duration*hz+1)*4);
  const k1=new Float64Array(4),k2=new Float64Array(4),k3=new Float64Array(4),k4=new Float64Array(4);
  function slope(out,a,b,u,v){
    const sin=Math.sin(a-b),cos=Math.cos(a-b),det=1-r*cos*cos;
    const f1=-g*Math.sin(a)-r*l2*v*v*sin;
    const f2=-g*Math.sin(b)+l1*u*u*sin;
    out[0]=u;
    out[1]=v;
    out[2]=(f1-r*cos*f2)/(l1*det);
    out[3]=(f2-cos*f1)/(l2*det);
  }
  // Reuse the same stage vectors throughout integration. Never advance
  // physics by a variable frame interval or integrate backward on seek.
  function advance(i,h,out,j){
    const a=buffer[i],b=buffer[i+1],u=buffer[i+2],v=buffer[i+3],q=h/2;
    slope(k1,a,b,u,v);
    slope(k2,a+q*k1[0],b+q*k1[1],u+q*k1[2],v+q*k1[3]);
    slope(k3,a+q*k2[0],b+q*k2[1],u+q*k2[2],v+q*k2[3]);
    slope(k4,a+h*k3[0],b+h*k3[1],u+h*k3[2],v+h*k3[3]);
    for(let k=0;k<4;k++)out[j+k]=buffer[i+k]+h*(k1[k]+2*k2[k]+2*k3[k]+k4[k])/6;
  }
  buffer[0]=s.a1*rad;
  buffer[1]=s.a2*rad;
  const start=pose(l1,l2,m1,m2,buffer[0],buffer[1],0,0);
  let peakSquared=0,energyDrift=0,previous=0,previous2=0,peakTime=0;
  for(let j=4;j<buffer.length;j+=4){
    advance(j-4,dt,buffer,j);
    const a=buffer[j],b=buffer[j+1],u=l1*buffer[j+2],v=l2*buffer[j+3];
    const speedSq=u*u+v*v+2*u*v*Math.cos(a-b);
    const U=g*((m1+m2)*l1*(1-Math.cos(a))+m2*l2*(1-Math.cos(b)));
    const K=(m1*u*u+m2*speedSq)/2;
    energyDrift=Math.max(energyDrift,Math.abs(K+U-start.potential));
    // Resolve an interior maximum between samples. Estimate its time
    // from three neighbouring points, then evaluate the actual pose there.
    if(previous>previous2&&previous>=speedSq&&previous>peakSquared){
      const offset=.5*(speedSq-previous2)/(2*previous-previous2-speedSq);
      peakTime=(j/4-1+offset)*dt;
      peakSquared=previous;
    }
    previous2=previous;
    previous=speedSq;
  }
  const residual=new Float64Array(4);
  function at(time=0){
    const n=Math.min(duration,Math.max(0,time))*hz;
    const i=Math.floor(n);
    if(i===duration*hz)return pose(l1,l2,m1,m2,...buffer.subarray(4*i));
    advance(4*i,(n-i)*dt,residual,0);
    return pose(l1,l2,m1,m2,...residual);
  }
  const speed2Max=Math.max(Math.sqrt(Math.max(peakSquared,previous)),at(peakTime).v2);
  return {duration,period:null,passes:[],at,speed2Max,energyDrift};
}

let latestKey,latestPlan;
export function plan(s,preview=false){
  const error=settings(s,true)?issue(s):invalid;
  const pair=s?.mode==='double';
  if(preview||error){
    const cfg=error===invalid?initial():s;
    const start=pose(cfg.L1/100,pair?cfg.L2/100:0,cfg.m1/1000,pair?cfg.m2/1000:0,cfg.a1*rad,cfg.a2*rad,0,0);
    return {valid:!error,reason:error?.[0]??'',reasonEn:error?.[1]??'',duration:0,period:null,passes:[],at:()=>start};
  }
  const key=[s.mode,s.L1,s.L2,s.m1,s.m2,s.a1,s.a2,s.gate].join('/');
  if(key===latestKey)return latestPlan;
  latestPlan={valid:true,reason:'',reasonEn:'',...(pair?doubleMotion(s):singleMotion(s))};
  latestKey=key;
  return latestPlan;
}

export const current=s=>s&&Object.hasOwn(s,'step')?s:initial();

function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  if(!Number.isInteger(s.step)||s.step<0||s.step>5||!settings(s))return false;
  const saved=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==(saved?11:10)||saved&&(s.recorded!==true||s.phase!=='done'))return false;
  if(s.step<5){
    const d=initial(s.mode);
    return s.phase==='ready'&&keys.every(k=>s[k]===d[k]);
  }
  return s.phase==='ready'||(s.phase==='running'||s.phase==='done')&&!issue(s);
}

function apply(saved,action){
  const reject={message:invalid};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved);
  const {type,mode,index,key,value,elapsedS}=action;
  if(type==='clear')return {state:initial(s.mode)};
  if(type==='reset'){
    const state={...s,phase:'ready'};
    delete state.recorded;
    return {state};
  }
  if(type==='mode'&&modes.includes(mode))
    return {state:mode===s.mode?s:{...initial(mode),step:Math.min(s.step,2)}};
  if(s.step<5){
    if(type!=='fit'||s.step!==index)
      return {message:['Lắp đủ các bộ phận theo thứ tự trên bàn.','Fit all parts in the order shown on the bench.']};
    return {state:{...s,step:s.step+1}};
  }
  if(s.phase==='running'){
    if(type!=='finish'||!Number.isFinite(elapsedS)||Math.abs(plan(s).duration-elapsedS)>1e-8)
      return {message:['Chờ phép đo kết thúc hoặc đặt lại để dừng.','Wait for completion or reset to stop.']};
    return {state:{...s,phase:'done'}};
  }
  if(type==='defaults')return {state:{...initial(s.mode),step:5}};
  if(type==='set'||type==='pose'){
    if(type==='set'&&(typeof key!=='string'||!Object.hasOwn(limits[s.mode],key)))return reject;
    const patch=type==='set'?{[key]:value}:{a1:action.a1,a2:action.a2??s.a2};
    const state={...s,...patch,phase:'ready'};
    delete state.recorded;
    if(!settings(state))return reject;
    return {state};
  }
  if(type==='start'&&s.phase==='ready'){
    const message=issue(s);
    return message?{message}:{state:{...s,phase:'running'}};
  }
  return reject;
}

const columns=[
  ['lengthM','Chiều dài 1','Length 1','m'],
  ['periodSquaredS2','T²','T²','s²',true],
  ['massKg','Khối lượng 1','Mass 1','kg'],
  ['launchDeg','Góc thả 1','Release angle 1','°'],
  ['durationS','Thời gian đo','Measured interval','s'],
  ['periodS','Chu kì đo','Measured period','s',true],
  ['mode','Số con lắc','Pendulums','',true],
  ['length2M','Chiều dài 2','Length 2','m',true],
  ['mass2Kg','Khối lượng 2','Mass 2','kg',true],
  ['launch2Deg','Góc thả 2','Release angle 2','°',true],
  ['gateDeg','Góc cổng','Gate angle','°',true],
  ['speed2Max','Tốc độ lớn nhất của quả 2','Peak speed of bob 2','m/s',true],
  ['energyDrift','Sai lệch cơ năng lớn nhất','Maximum energy drift','J',true]
].map(([key,vi,en,unit,nullable=false])=>({key,label:[vi,en],unit,nullable}));

function measure(s){
  if(!validate(s)||s.phase!=='done')return null;
  const p=plan(s),pair=s.mode==='double';
  const interval=pair?p.duration:2*p.measuredPeriod;
  return {lengthM:s.L1/100,periodSquaredS2:pair?null:(interval/2)**2,massKg:s.m1/1000,launchDeg:s.a1,
    durationS:interval,periodS:pair?null:interval/2,mode:pair?2:1,length2M:pair?s.L2/100:null,
    mass2Kg:pair?s.m2/1000:null,launch2Deg:pair?s.a2:null,gateDeg:pair?null:s.gate,
    speed2Max:pair?Number(p.speed2Max.toFixed(4)):null,energyDrift:pair?Number(p.energyDrift.toPrecision(4)):null};
}

export const pendulumModel={
  id:'pendulum',name:['Con lắc đơn và con lắc kép','Simple and double pendulums'],
  initial:()=>initial(),validate,apply,columns,measure,
  canRecord:s=>s?.phase==='done'&&!s.recorded&&validate(s),
  afterRecord:s=>({...s,recorded:true}),
  validateReading(s,row){
    if(!plain(s)||!plain(row))return false;
    if(!Object.hasOwn(s,'step'))return Object.keys(row).length===legacy.columns.length&&legacy.validateReading(s,row);
    const expected=measure(s);
    if(!expected||Object.keys(row).length!==columns.length)return false;
    return columns.every(({key})=>{
      if(!Object.hasOwn(row,key))return false;
      if(key==='energyDrift'&&s.mode==='double')
        return Number.isFinite(row[key])&&row[key]>=0&&Math.abs(row[key]-expected[key])<=1e-8;
      return row[key]===expected[key];
    });
  },
  prompt:[
    'Lắp con lắc rồi kéo quả nặng và thả. Với con lắc đơn, đặt cổng giữa hai biên. Với con lắc kép, chọn góc ban đầu cho từng thanh.',
    'Assemble the pendulum, pull a bob aside and release it. For one bob, place the gate between the turning points. For two, set both initial rod angles.'
  ],
  task:[
    'Đổi chiều dài và góc thả để so sánh chu kì của con lắc đơn. Ở chế độ kép, chỉ đổi góc thứ hai 1° rồi so sánh quỹ đạo và tốc độ lớn nhất của quả thứ hai trong 10 s.',
    'Vary length and release angle to compare simple pendulum periods. In double mode, change only the second angle by 1° and compare paths and peak speeds of the second bob over 10 s.'
  ],
  limitations:[
    'Hai quả là chất điểm. Bỏ qua khối lượng dây, thanh và ma sát. Các góc đo từ phương thẳng đứng hướng xuống, dương sang phải. Lấy g = 9,81 m/s². Cổng đơn ghi ba lần cắt cùng chiều, chia hiệu thời gian cuối và đầu cho hai. Đồng hồ chia 0,001 s. Con lắc kép dùng hai thanh cứng nối tiếp. Sai lệch cơ năng do tính số được so với lúc thả.',
    'Point masses, massless links, no friction. Both angles are measured from vertical down, positive to the right. Gravity is 9.81 m/s². Three same-direction crossings span two periods, measured with a 0.001 s clock. The double pendulum has two rigid links in series. Numerical energy drift is relative to release energy.'
  ]
};
