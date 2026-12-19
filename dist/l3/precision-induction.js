import {tabletop,fail,msg,part,port,field,op} from './precision-panel.js?v=193';
import {G} from '../physics.js?v=17';

// Axial point dipole and a thin circular pickup coil. Let x point down
// from the coil centre. Flux is per turn and dΦ/dt=(dΦ/dx) v.
export const radius=.035,fluxPeak=.000045,below=.10,slowdown=8;
export const duration=s=>Math.sqrt(2*(s.heightCm/100+below)/G);
export const limitMs=s=>Math.floor(1000*duration(s));
export function signalAt(s,t){
  const v=G*t,x=.5*G*t*t-s.heightCm/100;
  const q=1+(x/radius)**2;
  const phi=s.pole*fluxPeak/q**1.5;
  const emf=(s.red==='B'?-1:1)*3*s.turns*phi*x*v/(radius*radius*q);
  return {x,v,phi,emf};
}
const first=['Gắn ống dẫn và cuộn dây trước khi thả.','Install the guide tube and coil before release.'];
const needMagnet=['Đặt nam châm vào chốt nhả phía trên cuộn.','Place the magnet in the release clip above the coil.'];
const wait=['Đang rơi. Đợi nam châm tới đệm hứng hoặc bấm Dừng.','Falling. Wait for the catch pad or press Stop.'];
const needRun=['Thả nam châm trước khi đọc xung điện áp.','Release the magnet before sampling a pulse.'];
const initial=()=>({tube:false,coil:false,magnet:false,red:null,black:null,turns:500,pole:1,heightCm:20,
  phase:'idle',sampleMs:0,read:false});
const isInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const parts=['tube','coil','magnet'];
const mounted=s=>s.tube&&s.coil&&s.magnet;
function fault(s){
  if(!s.tube||!s.coil)return first;
  if(!s.magnet)return needMagnet;
  if(!s.red||!s.black)return msg.open;
  if(s.red===s.black)return msg.short;
  return null;
}
function validate(s){
  return !!s&&Object.getPrototypeOf(s)===Object.prototype&&Object.keys(s).length===11&&
    [...parts,'read'].every(k=>typeof s[k]==='boolean')&&(!s.coil||s.tube)&&(!s.magnet||s.coil)&&
    ['red','black'].every(k=>s[k]===null||s.coil&&['A','B'].includes(s[k]))&&
    [300,500,700].includes(s.turns)&&[1,-1].includes(s.pole)&&isInt(s.heightCm,8,30)&&
    ['idle','running','complete'].includes(s.phase)&&isInt(s.sampleMs,0,limitMs(s))&&
    (s.phase==='idle'||!fault(s))&&(s.phase==='complete'||(!s.read&&s.sampleMs===0));
}
export function peak(s,after){
  // 1 ms acquisition grid. Use the same samples students can inspect.
  let best=0,max=0;
  for(let ms=1;ms<=limitMs(s);ms++){
    const v=signalAt(s,ms/1000);
    if((v.x>=0)===after&&Math.abs(v.emf)>max){best=ms;max=Math.abs(v.emf);}
  }
  return best;
}
function apply(s,a){
  if(!validate(s)||!a)return fail();
  const reset=delta=>({state:{...s,...delta,phase:'idle',sampleMs:0,read:false}});
  if(s.phase==='running'){
    if(a.type==='finish')return {state:{...s,phase:'complete',sampleMs:peak(s,true)}};
    return a.type==='stop'?reset({}):fail(wait);
  }
  switch(a.type){
    case 'fit':{
      if(!parts.includes(a.part))return fail();
      if(a.part==='tube'&&s.coil)return fail(['Tháo cuộn dây trước khi cất ống dẫn.','Remove the coil before returning the tube.']);
      if(a.part==='coil'&&(s.magnet||s.red||s.black))return fail(
        ['Tháo nam châm và hai dây trước khi nhấc cuộn.','Remove the magnet and leads before lifting the coil.']);
      if((a.part==='coil'&&!s.tube)||(a.part==='magnet'&&!s.coil))return fail(first);
      return reset({[a.part]:!s[a.part]});
    }
    case 'wire':
      if(!s.coil)return fail(first);
      if(['red','black'].includes(a.lead)&&[null,'A','B'].includes(a.post))return reset({[a.lead]:a.post});
      break;
    case 'heightCm':if(isInt(a.value,8,30))return reset({heightCm:a.value});break;
    case 'turns':if([300,500,700].includes(a.value))return reset({turns:a.value});break;
    case 'flip':return reset({pole:-s.pole});
    case 'start':return fault(s)?fail(fault(s)):{state:{...s,phase:'running',read:false,sampleMs:0}};
    case 'reset':return reset({});
    case 'cursor':
      if(s.phase!=='complete')return fail(needRun);
      if(!isInt(a.value,0,limitMs(s)))break;
      return {state:{...s,sampleMs:a.value,read:false}};
    case 'read':
      return s.phase==='complete'?{state:{...s,read:true}}:fail(fault(s)??needRun);
  }
  return fail();
}
function measure(s){
  if(!validate(s)||!s.read)return null;
  const {x,v,phi,emf}=signalAt(s,s.sampleMs/1000);
  const round=(v,n)=>Number(v.toFixed(n))||0;
  return {timeMs:s.sampleMs,emfV:round(emf,3),turns:s.turns,heightCm:s.heightCm,positionCm:round(x*100,2),
    speed:round(v,3),fluxMicroWb:round(phi*1e6,2),polarity:s.pole,leads:s.red==='A'?1:-1};
}
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const model={
  id:'induction',sessionKey:'quanh-practice-induction-drop-v1',
  name:['Cảm ứng điện từ','Electromagnetic induction'],
  prompt:['Thả nam châm xuyên qua cuộn dây và đo hai xung điện áp. Đảo cực nam châm để kiểm tra định luật Lenz.',
    'Drop a magnet through a coil and sample both voltage pulses. Reverse the magnet to test Lenz’s law.'],
  task:['So sánh hai đỉnh của xung khi nam châm đi vào và đi ra. Đảo cực, thay độ cao rồi lặp lại với cùng cuộn dây.',
    'Compare both peaks as the magnet enters and leaves. Reverse the pole and repeat from a different height with the same winding.'],
  limitations:['Nam châm lưỡng cực điểm rơi dọc trục, g = 9,81 m/s². Cuộn mỏng bán kính 3,5 cm, từ thông cực đại mỗi vòng 45 µWb. Bỏ qua lực cản và tải của vôn kế. x dương hướng xuống. Với N xuống và đỏ ở A, từ thông dương. Đổi dây chỉ đảo dấu số chỉ. Lấy mẫu mỗi 1 ms. Chuyển động hiển thị chậm 8 lần ở 1×.',
    'Point dipole in free fall along the axis, g = 9.81 m/s². Thin coil of radius 3.5 cm, peak flux per turn 45 µWb. Neglects drag and meter loading. Down is positive x. With N down and red on A the flux is positive. Swapping leads reverses only the measured voltage. Samples every 1 ms. Motion slowed by 8 at 1×.'],
  columns:[col('timeMs','Thời gian','Time','ms'),col('emfV','Điện áp đo','Measured emf','V'),col('turns','Số vòng','Turns',''),
    col('heightCm','Độ cao thả','Drop height','cm'),col('positionCm','Tọa độ x','Position x','cm'),col('speed','Tốc độ','Speed','m/s'),
    col('fluxMicroWb','Từ thông mỗi vòng','Flux per turn','µWb'),col('polarity','N xuống (+1)','N down (+1)',''),col('leads','Đỏ ở A (+1)','Red on A (+1)','')],
  initial,apply,validate,measure,validateReading(s,row){
    const q=measure(s);return !!q&&!!row&&Object.keys(row).length===model.columns.length&&model.columns.every(c=>q[c.key]===row[c.key]);
  }
};

function controller({labTime,dispatch,getState,redraw}){
  let epoch=0,job=0;
  function elapsed(s){
    return s.phase==='running'?Math.min(duration(s),(labTime.performance.now()-epoch)/(slowdown*1000)):
      s.phase==='complete'?s.sampleMs/1000:0;
  }
  function stop(){if(job)labTime.clearTimeout(job);job=0;}
  function onPaint(s){
    stop();
    if(s.phase==='running'){
      epoch=labTime.performance.now();
      job=labTime.setTimeout(()=>{
        job=0;
        if(getState().phase==='running')dispatch({type:'finish'});
        redraw();
      },duration(s)*slowdown*1000);
    }
  }
  return {elapsed,onPaint,destroy:stop};
}

function guide(s,fmt,str){
  if(!s.tube)return str('Đặt ống dẫn trong suốt vào giá bằng cách chạm hoặc kéo.','Tap or drag the transparent guide tube to the stand.');
  if(!s.coil)return str('Chạm cuộn dây để đưa lên vòng đỡ quanh ống.','Tap the coil to slide it onto the guide.');
  if(!s.magnet)return str(...needMagnet);
  if(fault(s))return str(...fault(s));
  if(s.phase==='running')return str(...wait);
  if(s.phase==='idle')return str('Kéo chốt đặt độ cao. Chạm nút vàng để thả nam châm.','Drag the height stop. Tap the yellow release button.');
  return s.read?str(...msg.ready):str('Chọn đỉnh vào hoặc đỉnh ra rồi chạm vôn kế. Dùng con trỏ để xem lại vị trí tương ứng.','Select either peak, then tap the meter. Scrub the trace to inspect the matching position.');
}
const run=s=>({type:s.phase==='running'?'stop':'start'});
const polarity=s=>s.pole===1?['N xuống ↓','N down ↓']:['S xuống ↓','S down ↓'];
export const inductionPractice=tabletop(model,{
  controller,guide,
  parts:[part('tube','Ống dẫn','Tube',s=>s.tube),part('coil','Cuộn dây','Coil',s=>s.coil),part('magnet','Nam châm','Magnet',s=>s.magnet)],
  ports:['red','black'].map((id,i)=>port(id,i?'Dây đen':'Dây đỏ',i?'Black lead':'Red lead',i?'B':'A',post=>({type:'wire',lead:id,post}))),
  fields:[
    field('heightCm','Độ cao thả','Release height','cm',8,30,1,{off:s=>s.phase==='running'}),
    field('turns','Số vòng','Turns','',300,700,200,{options:[300,500,700],off:s=>s.phase==='running'}),
    field('sampleMs','Thời điểm đo','Sample time','ms',0,286,1,{maxFor:limitMs,off:s=>s.phase!=='complete',act:value=>({type:'cursor',value})})
  ],
  ops:[
    {...op('start','','',run,{main:true}),label:s=>s.phase==='running'?['Dừng','Stop']:s.phase==='complete'?['Thả lại','Drop again']:['Thả nam châm','Release']},
    {...op('flip'),label:s=>['Đảo cực · '+polarity(s)[0],'Reverse · '+polarity(s)[1]],off:s=>s.phase==='running'},
    op('in','Đỉnh vào','Entry peak',s=>({type:'cursor',value:peak(s,false)}),{below:true,off:s=>s.phase!=='complete'}),
    op('out','Đỉnh ra','Exit peak',s=>({type:'cursor',value:peak(s,true)}),{below:true,off:s=>s.phase!=='complete'}),
    op('read','Đọc vôn kế','Read voltage',undefined,{main:true,below:true})
  ],
  next:s=>s.phase==='complete'?{type:'read'}:run(s),
  views:[['magnet','Nam châm','Magnet'],['coil','Cuộn dây','Coil'],['monitor','Đồ thị','Graph']],
  formula:'e = −N dΦ/dt',
  limit:['Vôn kế 0,001 V · Bước lấy mẫu 1 ms. Phát chậm 8 lần ở 1×. Xem lại từng vị trí sau khi thả.',
    'Voltmeter 0.001 V · Sampling every 1 ms. Slowed by 8 at 1×. Review each position after release.'],
  values(s,fmt,str){
    const t=s.time??s.sampleMs/1000,q=signalAt(s,t),ready=mounted(s)&&!fault(s);
    return [[str('Thời gian','Time'),fmt(1000*t,0)+' ms'],
      [str('Từ thông','Flux'),mounted(s)?fmt(q.phi*1e6,2)+' µWb':'—'],
      [str('Điện áp','Voltage'),ready?fmt(q.emf,3)+' V':'—']];
  }
});
