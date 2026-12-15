import {reading, D} from './rail-model.js?v=136';
import {mountRail} from './rail-controls.js?v=148';

export const parts={stand:1,rail:1,a:1,b:1,timer:1,wa:1,wb:2,ball:1};
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const A=col('gateACm','Cổng A','Gate A','cm'), B=col('gateBCm','Cổng B','Gate B','cm');
const angle=col('angleDeg','Góc nghiêng','Angle','°');
const height=col('heightCm','Độ cao lấy đà','Release height','cm');
const speedA=col('speedAMs','Tốc độ tại A','Speed at A','m/s');
const speedB=col('speedBMs','Tốc độ tại B','Speed at B','m/s');
const diameter=col('diameterMm','Đường kính bi','Diameter','mm');
const tauA=col('blockAS','Thời gian chắn tia A','Beam A blocked','s');
const tauB=col('blockBS','Thời gian chắn tia B','Beam B blocked','s');
const acceleration=col('accelerationMs2','Gia tốc','Acceleration','m/s²');
const span=col('distanceM','Quãng đường AB','Distance AB','m');
const elapsed=col('timeS','Thời gian A → B','A → B time','s');
const mean=col('meanMs','Tốc độ trung bình','Average speed','m/s');
const integer=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const assembled=s=>Object.keys(parts).every(k=>s.built[k]===parts[k]);
const matches=(expected,values)=>!!expected&&!!values&&Object.keys(values).length===Object.keys(expected).length&&
  Object.keys(expected).every(key=>Number.isFinite(values[key])&&Math.abs(expected[key]-values[key])<1e-8);

function build(id,mode){
  const inclined=id==='acceleration',instant=mode==='instant';
  const ready=s=>assembled(s)&&s.b-s.a>=6&&(!instant||s.diameter===D*1000);
  const initial=()=>({mode,angle:inclined?10:0,height:5,a:25,b:75,built:{},...(instant?{diameter:null}:{}),phase:'idle'});
  // The first two columns select the notebook's initial graph axes.
  const columns=instant
    ? inclined?[angle,acceleration,A,B,diameter,tauA,speedA,tauB,speedB,height]
              : [B,speedB,A,diameter,tauA,speedA,tauB,acceleration,angle,height]
    : inclined?[angle,mean,A,B,span,elapsed,height]:[elapsed,span,A,B,mean,angle,height];
  function validate(s){
    const b=s?.built;
    if(!b||Object.getPrototypeOf(b)!==Object.prototype||
        !Object.keys(b).every(k=>Object.hasOwn(parts,k)&&b[k]===parts[k]))return false;
    if((b.rail&&!b.stand)||((b.a||b.b||b.ball)&&!b.rail)||
       (b.wa&&(!b.a||!b.timer))||(b.wb&&(!b.b||!b.timer)))return false;
    if(s.mode!==mode)return false;
    if(instant?s.diameter!==(b.ball?D*1000:null):Object.hasOwn(s,'diameter'))return false;
    return (inclined?integer(s.angle,1,15)&&s.height===5:s.angle===0&&integer(s.height*2,4,12)&&typeof s.height==='number')&&
      integer(s.a,10,90)&&integer(s.b,10,90)&&Math.abs(s.a-s.b)>=5&&
      (s.phase==='idle'||(['running','done'].includes(s.phase)&&ready(s)));
  }
  function apply(state,action){
    const s={...state,built:{...state.built},phase:'idle'};
    if(state.phase==='running'&&!['finish','reset'].includes(action.type))return {};
    switch(action.type){
      case 'clear':return {state:initial()};
      case 'assemble':
        s.built={...parts};
        if(instant){delete s.built.ball;s.diameter=null}
        break;
      case 'place':{
        const k=action.part;
        if(!Object.hasOwn(parts,k)||s.built[k]||(instant&&k==='ball'))return {};
        if(k==='wa'||k==='wb'){
          if(action.socket!==parts[k])return {};
        }
        s.built[k]=parts[k];break;
      }
      case 'remove':{
        const k=action.part;
        if(!Object.hasOwn(parts,k)||!s.built[k])return {};
        if(k==='a'||k==='b')delete s.built['w'+k];
        if(k==='timer'){delete s.built.wa;delete s.built.wb}
        if(instant&&k==='ball')s.diameter=null;
        delete s.built[k];break;
      }
      case 'caliper':
        if(!instant||!s.built.rail||action.gap!==D*1000)return {};
        s.diameter=action.gap;s.built.ball=1;break;
      case 'adjust':
        if(!['a','b',inclined?'angle':'height'].includes(action.key))return {};
        s[action.key]=action.value;break;
      case 'release':
        if(!ready(s))return {};
        s.phase='running';break;
      case 'finish':
        if(state.phase!=='running')return {};
        s.phase='done';break;
      case 'reset':break;
      default:return {};
    }
    return validate(s)?{state:s}:{};
  }
  const measure=s=>validate(s)?reading(s):null;
  // Import a v135 notebook only after verifying its original combined
  // readings. Keep the source document intact in its own storage key.
  function upgradeSession(session){
    if(session?.labId!==id||!Array.isArray(session.runs))return;
    function migrate(s){
      if(!s||Object.hasOwn(s,'mode')||!Object.hasOwn(s,'diameter')||
         s.diameter!==(s.built?.ball?D*1000:null))throw new TypeError('Legacy rail setup');
      s.mode=mode;
      if(!instant)delete s.diameter;
    }
    if(!session.runs.every(run=>run?.state&&!Object.hasOwn(run.state,'mode')))return;
    for(const run of session.runs){
      migrate(run.state);
      for(const row of run.readings){
        if(!matches(reading(row.state),row.values))throw new TypeError('Legacy rail reading');
        migrate(row.state);
        row.values=measure(row.state);
      }
    }
  }
  return {
    id,mode,sessionKey:'quanh-practice-'+id+'-rail-'+(instant?'instant':'mean')+'-v1',
    name:inclined?['Chuyển động thẳng biến đổi đều','Uniformly accelerated motion']:['Chuyển động thẳng đều','Uniform linear motion'],
    prompt:instant?
      ['Dùng thước cặp đo đường kính bi, rồi đo thời gian bi chắn tia tại từng cổng quang.','Measure the ball diameter with the caliper, then time each beam interruption.']:
      ['Đặt hai cổng quang trên máng, đo quãng đường AB và thời gian bi đi từ A đến B.','Set the two gates on the rail and measure distance AB and travel time from A to B.'],
    task:instant?(inclined?
      ['Giữ hai cổng cố định. Đo ở 5°, 10° và 15°. Vì sao bi chắn tia tại B trong thời gian ngắn hơn tại A? So sánh gia tốc với 5g sin α / 7.',
       'Fix both gates and measure at 5°, 10° and 15°. Why is the beam blocked for less time at B than at A? Compare acceleration with 5g sin α / 7.']:
      ['Giữ nguyên độ cao lấy đà. Đặt A ở 20 cm, lần lượt đưa B tới 40, 60 và 80 cm. So sánh thời gian chắn tia và tốc độ tại hai cổng.',
       'Keep release height fixed. Put A at 20 cm and B at 40, 60 and 80 cm. Compare interruption times and speeds at the two gates.']):
      (inclined?
      ['Giữ A ở 25 cm và B ở 75 cm. Lần lượt đặt máng nghiêng 5°, 10° và 15°. So sánh thời gian đi hết đoạn AB và tốc độ trung bình của bi.',
       'Set A to 25 cm and B to 75 cm. Try 5°, 10° and 15° slopes. Compare travel times and average speeds over AB.']:
      ['Giữ nguyên độ cao lấy đà. Đặt A ở 20 cm, lần lượt đưa B tới 40, 60 và 80 cm. Tính AB/Δt và đối chiếu với độ dốc của đồ thị quãng đường theo thời gian.',
       'Keep release height fixed. Put A at 20 cm and B at 40, 60 and 80 cm. Calculate AB/Δt and compare it with the slope of the distance–time graph.']),
    limitations:instant?
      ['Bi đặc lăn không trượt. Tia quang đi ngang tâm bi. Với gia tốc không đổi, d/τ là tốc độ tức thời ở giữa khoảng thời gian chắn tia. Gia tốc được tính từ độ biến thiên tốc độ giữa hai thời điểm giữa đó. Các phép tính dùng thời gian chưa làm tròn.',
       'A solid sphere rolls without slipping. The beams pass at centre height. With constant acceleration, d/τ is the instantaneous speed halfway through each interruption. Acceleration uses the time between these two midpoints. Calculations use unrounded times.']:
      ['Bi đặc lăn không trượt. Đồng hồ bắt đầu khi bi vừa chắn tia A và dừng khi bi vừa chắn tia B. Đổi khoảng cách AB sang mét rồi chia cho Δt tính bằng giây. Đồng hồ hiển thị đến 0,001 s và phép tính dùng thời gian chưa làm tròn.',
       'A solid sphere rolls without slipping. Timing starts on the leading edge at A and stops on the leading edge at B. Divide AB in metres by Δt in seconds. The display resolves 0.001 s and calculations use unrounded time.'],
    columns,initial,validate,apply,measure,upgradeSession,
    restoreState:s=>s.phase==='running'?{...s,phase:'idle'}:s,
    validateReading:(s,values)=>matches(measure(s),values),
    mount:(host,env)=>mountRail(host,env,inclined,parts)
  };
}
export const uniformPractice=build('uniform','average');
export const accelerationPractice=build('acceleration','average');
export const uniformInstantPractice=build('uniform','instant');
export const accelerationInstantPractice=build('acceleration','instant');
