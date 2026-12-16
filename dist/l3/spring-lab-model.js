import {spring_periodPractice as legacy} from './oscillator-station-practice.js?v=123';

const gravity=9.81;
const modes=['horizontal','vertical'];
const limits={massG:[100,500],k:[15,60],pull:[-12,12],gate:[-10,10],cycles:[1,5]};
const keys=Object.keys(limits);
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const initial=(mode='horizontal')=>({mode,step:0,phase:'ready',massG:250,k:25,pull:0,gate:0,cycles:3});
const bad=['Kiểm tra thông số của bộ con lắc.','Check the spring and mass settings.'];
const rest=['Kéo vật lệch khỏi vị trí cân bằng trước khi thả.','Pull the mass away from equilibrium before release.'];
const miss=['Đặt cổng quang giữa hai biên. Tại biên, vật đổi chiều và không cắt tia.','Place the photogate strictly between the turning points. The mass reverses at each end without crossing the beam.'];
const slack=['Lò xo sẽ chùng ở phía trên. Giảm biên độ hoặc tăng khối lượng treo.','The spring will go slack at the top. Reduce the amplitude or increase the suspended mass.'];

function settings(s){
  return s&&modes.includes(s.mode)&&keys.every(key=>{
    const [min,max]=limits[key];
    return Number.isInteger(s[key])&&s[key]>=min&&s[key]<=max;
  });
}

function issue(s){
  if(!s.pull)return rest;
  // Compare k*A with mg using the centimetre and gram inputs. Equality
  // means zero tension only at the turning point, not a slack interval.
  if(s.mode==='vertical'&&s.k*Math.abs(s.pull)*1000>s.massG*981)return slack;
  if(Math.abs(s.gate)>=Math.abs(s.pull))return miss;
  return null;
}

export function plan(s){
  const problem=settings(s)?issue(s):bad;
  const {mode,massG,k,pull,gate,cycles}=problem===bad?initial():s;
  const vertical=mode==='vertical',mass=massG/1000,x0=pull/100;
  const omega=Math.sqrt(k/mass),period=2*Math.PI/omega;
  const extension=vertical?mass*gravity/k:0;
  const passes=[];
  if(!problem){
    // The first crossing after release can be in either direction.
    // One complete turn of phase separates successive matching crossings.
    const first=Math.acos(gate/pull)/omega;
    for(let i=0;i<=cycles;i++)passes.push(first+i*period);
  }
  const duration=passes.at(-1)??0;
  const elapsed=problem?null:(Math.round(duration*1000)-Math.round(passes[0]*1000))/1000;
  const measuredPeriod=problem?null:elapsed/cycles;
  function at(time=0){
    const phase=omega*(problem?0:time);
    const x=x0*Math.cos(phase),v=-omega*x0*Math.sin(phase)||0;
    // Horizontally, the opposite 15 cm preloads cancel, leaving -k*x.
    // Vertically, tension at equilibrium cancels weight. Include gravity
    // in the potential and choose the equilibrium height as the zero.
    const loose=vertical&&x < -extension;
    const force=loose?mass*gravity:-k*x||0;
    const potential=loose?mass*gravity*(-x-extension/2):.5*k*x*x;
    return {x,v,a:force/mass,force,kinetic:.5*mass*v*v,potential};
  }
  return {valid:!problem,reason:problem?.[0]??'',reasonEn:problem?.[1]??'',
    duration,extension,period,omega,passes,elapsed,measuredPeriod,
    frequency:problem?null:1/measuredPeriod,at};
}

// Old runs used a gate switch and different slider units. Leave their
// state and recorded readings intact. Begin new work with the new kit.
export const current=s=>s&&Object.hasOwn(s,'step')?s:initial();
function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'step'))return legacy.validate(s);
  if(!Number.isInteger(s.step)||s.step<0||s.step>6||!settings(s))return false;
  const recorded=Object.hasOwn(s,'recorded');
  if(Object.keys(s).length!==(recorded?9:8)||recorded&&(s.recorded!==true||s.phase!=='done'))return false;
  if(s.step<6)return s.phase==='ready'&&s.pull===0&&s.gate===0;
  return s.phase==='ready'||(s.phase==='running'||s.phase==='done')&&!issue(s);
}

function apply(saved,action){
  const reject={message:bad};
  if(!validate(saved)||!plain(action))return reject;
  const s=current(saved);
  const {type,index,mode,key,value,elapsedS}=action;
  if(type==='clear')return {state:initial(s.mode)};
  if(type==='reset'){
    const state={...s,phase:'ready'};
    delete state.recorded;
    return {state};
  }
  if(type==='mode'&&modes.includes(mode)){
    const {massG,k,cycles}=s;
    return {state:mode===s.mode?s:{...initial(mode),massG,k,cycles}};
  }
  if(s.step<6){
    if(type!=='fit'||index!==s.step)
      return {message:['Lắp các dụng cụ đúng thứ tự trên bàn.','Fit the parts in the order shown on the bench.']};
    return {state:{...s,step:s.step+1}};
  }
  if(s.phase==='running'){
    if(type!=='finish'||!Number.isFinite(elapsedS)||Math.abs(elapsedS-plan(s).duration)>1e-8)
      return {message:['Chờ cổng quang đếm đủ lượt hoặc đặt lại để dừng.','Wait for the photogate to finish counting or reset to stop.']};
    return {state:{...s,phase:'done'}};
  }
  if(type==='defaults')return {state:{...initial(s.mode),step:6}};
  if(type==='set'&&typeof key==='string'&&Object.hasOwn(limits,key)){
    const state={...s,[key]:value,phase:'ready'};
    delete state.recorded;
    return settings(state)?{state}:reject;
  }
  if(type==='start'&&s.phase==='ready'){
    const message=issue(s);
    return message?{message}:{state:{...s,phase:'running'}};
  }
  return reject;
}

const columns=[
  ['mass','Khối lượng','Mass','kg'],
  ['period','Chu kì đo','Measured period','s'],
  ['elapsed','Thời gian đo','Timed interval','s'],
  ['frequency','Tần số đo','Measured frequency','Hz'],
  ['stiffness','Độ cứng hiệu dụng','Effective stiffness','N/m'],
  ['cycles','Số chu kì','Cycles',''],
  ['mode','Bộ ngang (1) hoặc đứng (2)','Horizontal (1) or vertical (2)','',true],
  ['amplitude','Biên độ','Amplitude','m',true],
  ['extension','Độ dãn cân bằng do trọng lực','Static extension due to gravity','m',true],
  ['gate','Vị trí cổng','Gate position','m',true],
  ['periodSquared','Bình phương chu kì','Period squared','s²',true]
].map(([key,vi,en,unit,nullable=false])=>({key,label:[vi,en],unit,nullable}));

function measure(s){
  if(!validate(s)||s.phase!=='done')return null;
  const p=plan(s);
  return {mass:s.massG/1000,period:p.measuredPeriod,elapsed:p.elapsed,frequency:p.frequency,
    stiffness:s.k,cycles:s.cycles,mode:s.mode==='vertical'?2:1,amplitude:Math.abs(s.pull)/100,
    extension:p.extension,gate:s.gate/100,periodSquared:p.measuredPeriod**2};
}

export const springModel={
  id:'spring_period',name:['Con lắc lò xo','Spring–mass oscillator'],
  initial:()=>initial(),validate,apply,measure,columns,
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
    'Lắp bộ ngang hoặc đứng. Kéo vật khỏi vị trí cân bằng, đặt cổng giữa hai biên rồi thả. Đếm các lần vật qua cổng cùng chiều để đo chu kì.',
    'Assemble the horizontal or vertical kit. Displace the mass, set the gate between the turning points and release. Time successive crossings in the same direction.'
  ],
  task:[
    'Giữ độ cứng k và biên độ. Thay đổi khối lượng rồi vẽ T² theo m. Lắp bộ còn lại với cùng m và k. Vị trí cân bằng và chu kì thay đổi thế nào?',
    'Keep stiffness and amplitude fixed. Vary the mass and plot T² against m. Assemble the other kit using the same m and k. How do the equilibrium position and period change?'
  ],
  limitations:[
    'Bỏ qua ma sát và khối lượng lò xo. Ở bộ ngang, mỗi lò xo có độ cứng k/2 và dãn sẵn 15 cm, chiều dương sang phải. Ở bộ đứng, lò xo có độ cứng k, dãn mg/k tại cân bằng và chiều dương hướng xuống. Lấy g = 9,81 m/s². Li độ x và thế năng tính từ cân bằng. Lực kéo về F = −kx. Đồng hồ ghi các mốc đến 0,001 s. Lấy hiệu mốc cuối và đầu chia cho số chu kì đã chọn.',
    'Neglect friction and spring mass. Each horizontal spring has stiffness k/2 and is prestretched 15 cm. Right is positive. The vertical spring has stiffness k and extends by mg/k at equilibrium. Down is positive. Gravity is 9.81 m/s². Displacement x and potential energy are measured from equilibrium. The restoring force is −kx. The timer resolves 0.001 s. Divide the difference between final and initial timestamps by the selected cycle count.'
  ]
};
