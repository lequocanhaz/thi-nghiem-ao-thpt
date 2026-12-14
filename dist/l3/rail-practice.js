import {reading, D} from './rail-model.js?v=135';
import {mountRail} from './rail-controls.js?v=135';

export const parts={stand:1,rail:1,a:1,b:1,timer:1,wa:1,wb:2,ball:1};
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const columns=[
  col('gateBCm','Cổng B','Gate B','cm'),col('timeS','Thời gian A → B','A → B time','s'),
  col('gateACm','Cổng A','Gate A','cm'),col('diameterMm','Đường kính bi','Diameter','mm'),
  col('blockAS','Chắn tia A','Beam A blocked','s'),col('speedAMs','Tốc độ tại A','Speed at A','m/s'),
  col('blockBS','Chắn tia B','Beam B blocked','s'),col('speedBMs','Tốc độ tại B','Speed at B','m/s'),
  col('meanMs','Tốc độ TB','Mean speed','m/s'),col('accelerationMs2','Gia tốc','Acceleration','m/s²'),
  col('angleDeg','Góc nghiêng','Angle','°'),col('heightCm','Độ cao lấy đà','Release height','cm')
];
const integer=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const assembled=s=>Object.keys(parts).every(k=>s.built[k]===parts[k]);
const ready=s=>assembled(s)&&s.b-s.a>=6&&s.diameter===D*1000;
function build(id){
  const inclined=id==='acceleration';
  const initial=()=>({angle:inclined?10:0,height:5,a:25,b:75,built:{},diameter:null,phase:'idle'});
  function validate(s){
    const b=s?.built;
    if(!b||Object.getPrototypeOf(b)!==Object.prototype||
        !Object.keys(b).every(k=>Object.hasOwn(parts,k)&&b[k]===parts[k]))return false;
    if((b.rail&&!b.stand)||((b.a||b.b||b.ball)&&!b.rail)||
       (b.wa&&(!b.a||!b.timer))||(b.wb&&(!b.b||!b.timer)))return false;
    if(b.ball?s.diameter!==D*1000:s.diameter!==null)return false;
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
        s.built={...parts};delete s.built.ball;s.diameter=null;break;
      case 'place':{
        const k=action.part;
        if(!Object.hasOwn(parts,k)||s.built[k]||k==='ball')return {};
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
        if(k==='ball')s.diameter=null;
        delete s.built[k];break;
      }
      case 'caliper':
        if(!s.built.rail||action.gap!==D*1000)return {};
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
  return {
    id,sessionKey:'quanh-practice-'+id+'-rail-v1',
    name:inclined?['Chuyển động thẳng biến đổi đều','Uniformly accelerated motion']:['Chuyển động thẳng đều','Uniform linear motion'],
    prompt:inclined?
      ['Lắp máng nghiêng, đo đường kính bi và so sánh tốc độ tại hai cổng quang.','Build the inclined track, measure the ball and compare its speeds at both gates.']:
      ['Lắp máng ngang, đo đường kính bi và kiểm tra tốc độ tại hai cổng quang.','Build the level track, measure the ball and check its speed at both gates.'],
    task:inclined?
      ['Giữ hai cổng cố định. Đo ở 5°, 10° và 15°. So sánh gia tốc với 5g sin α / 7. Tại sao thời gian chắn tia B ngắn hơn ở A?',
       'Keep the gates fixed. Measure at 5°, 10° and 15°. Compare acceleration to 5g sin α / 7. Why is the time at B shorter?']:
      ['Giữ nguyên độ cao lấy đà. Đặt A ở 20 cm, lần lượt đưa B tới 40, 60 và 80 cm. So sánh d/τ tại hai cổng với tốc độ trung bình AB/Δt.',
       'Keep release height fixed. Put A at 20 cm and B at 40, 60 and 80 cm. Compare d/τ at each gate with AB/Δt.'],
    limitations:['Bi đặc lăn không trượt, g = 9,81 m/s². Sau đoạn lấy đà 16,5 cm, vị trí tâm bi được tính từ vạch 0. Mỗi tia ngang tâm bi. Tốc độ d/τ là tốc độ tức thời ở giữa khoảng thời gian chắn tia khi gia tốc không đổi. Độ cao lấy đà đo vuông góc với máng. Dùng thời gian chưa làm tròn để tính.',
      'A solid sphere rolls without slipping, g = 9.81 m/s². Position is measured from zero after a 16.5 cm starter ramp. Beams pass at centre height. For constant acceleration d/τ is the instantaneous speed at the midpoint in time of the interruption. Release height is normal to the rail. Calculations use unrounded times.'],
    columns:inclined?[columns[10],columns[9],...columns.slice(0,9),columns[11]]:columns,
    initial,validate,apply,measure,
    restoreState:s=>s.phase==='running'?{...s,phase:'idle'}:s,
    validateReading(s,values){
      const expected=measure(s);
      return !!expected&&!!values&&Object.keys(values).length===columns.length&&
        columns.every(({key})=>Number.isFinite(values[key])&&Math.abs(expected[key]-values[key])<1e-8);
    },
    mount:(host,env)=>mountRail(host,env,inclined,parts)
  };
}
export const uniformPractice=build('uniform');
export const accelerationPractice=build('acceleration');
