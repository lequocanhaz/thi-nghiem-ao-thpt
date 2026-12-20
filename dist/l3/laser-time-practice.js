import {instrument,col,step,complete,running,go,start,wait} from './measurement-practice.js?v=194';
import {field,port,op,msg,fail} from './precision-panel.js?v=193';

// Scope samples are integer hundredths of a ns. Subtract the two displayed
// readings, including the same fixed electronic latency in both captures.
export const ticks=cm=>Math.round(100*(1.50+2*(cm/100)*1.00027*1e9/299792458));
export function result(s){
  if(!s.refCm)return null;
  const delta=ticks(s.distanceCm)-ticks(s.refCm);
  if(s.distanceCm-s.refCm<20)return null;
  const dd=(s.distanceCm-s.refCm)/100;
  return {deltaM:dd,delayNs:delta/100,speedKmS:Math.round(2*dd*1e8/delta),
    distanceCm:s.distanceCm,refCm:s.refCm,timeNs:ticks(s.distanceCm)/100,refNs:ticks(s.refCm)/100,offsetMm:s.offsetMm};
}
const defaults={source:false,mirror:false,scope:false,red:null,black:null,distanceCm:30,
  offsetMm:0,refCm:null,cursorNs:0,phase:'idle',read:false};
const parts=[['source','Đầu phát thu','Transceiver'],['mirror','Gương hồi quy','Retroreflector'],
  ['scope','Mô-đun CH1/CH2','Scope inputs']];
const needsRef=['Đặt gương ở 30–80 cm rồi bấm Lấy mốc.','Set the reflector to 30–80 cm and press Set reference.'];
const further=['Trượt gương xa mốc thêm ít nhất 20 cm. Thử đặt ở 150 cm.','Slide the reflector at least 20 cm beyond the reference. Try 150 cm.'];
const center=['Mất xung phản hồi. Chỉnh lệch tâm trong khoảng ±2 mm.','No return. Set the alignment offset within ±2 mm.'];
const align=['Kéo con trỏ tới đỉnh xung thu hoặc bấm Bắt đỉnh rồi đọc Δt.','Drag the cursor to the return peak or use Snap to peak, then read Δt.'];
const atPeak=s=>Math.round(s.cursorNs*100)===ticks(s.distanceCm);
function fault(s){
  if(!s.source)return ['Chạm đầu phát thu trên khay để gắn vào đầu ray.','Tap the transceiver to fit it at the rail origin.'];
  if(!s.mirror)return ['Chạm gương hồi quy. Sau khi lắp, kéo chân gương dọc ray.','Tap the retroreflector. Once fitted, drag its foot along the rail.'];
  if(!s.scope)return ['Gắn mô-đun CH1/CH2 vào dao động kí phía sau ray.','Seat the input module in the scope behind the rail.'];
  if(!s.red||!s.black)return ['Chạm dây đỏ để nối CH1 (A) và dây đen để nối CH2 (B).','Tap red for CH1 (A), black for CH2 (B).'];
  if(s.red===s.black)return msg.short;
  if(s.red!=='A')return ['Hai kênh bị đảo. Đặt dây đỏ ở A, đen ở B.','Channels reversed. Put red in A, black in B.'];
  return Math.abs(s.offsetMm)>2?center:null;
}
function valid(s){
  return step(s.distanceCm,30,200)&&step(s.offsetMm,-10,10)&&step(s.cursorNs,0,16,.01)&&
    [s.red,s.black].every(v=>v===null||(s.source&&s.scope&&['A','B'].includes(v)))&&
    (s.refCm===null||step(s.refCm,30,80)&&s.source&&s.mirror&&s.scope&&s.red==='A'&&s.black==='B')&&
    (s.phase==='idle'||(!fault(s)&&!!result(s)))&&(complete(s)?(!s.read||atPeak(s)):s.cursorNs===0);
}
function apply(s,a){
  const clear=delta=>({state:{...s,...delta,phase:'idle',read:false,cursorNs:0}});
  if(running(s)){
    if(a.type==='stop')return clear({});
    if(a.type==='finish')return {state:{...s,phase:'complete',cursorNs:ticks(s.refCm)/100}};
    return fail(wait);
  }
  switch(a.type){
    case 'fit':
      if(!parts.some(([id])=>id===a.part))break;
      if((a.part==='source'||a.part==='scope')&&(s.red||s.black))
        return fail(['Rút hai đầu dây trước.','Unplug both leads first.']);
      return clear({[a.part]:!s[a.part],refCm:null});
    case 'wire':
      if(!s.source||!s.scope)return fail(['Gắn đầu phát thu và dao động kí trước.','Mount the transceiver and scope first.']);
      if(['red','black'].includes(a.lead)&&[null,'A','B'].includes(a.post))return clear({[a.lead]:a.post,refCm:null});
      break;
    case 'distanceCm':if(step(a.value,30,200))return clear({distanceCm:a.value});break;
    case 'offsetMm':if(step(a.value,-10,10))return clear({offsetMm:a.value});break;
    case 'mark':
      if(fault(s))return fail(fault(s));
      return s.distanceCm<=80?clear({refCm:s.distanceCm}):fail(needsRef);
    case 'start':
      if(fault(s))return fail(fault(s));
      if(!s.refCm)return fail(needsRef);
      if(!result(s))return fail(further);
      return {state:{...s,phase:'running',read:false,cursorNs:0}};
    case 'cursorNs':
      if(complete(s)&&step(a.value,0,16,.01))return {state:{...s,cursorNs:a.value,read:false}};
      break;
    case 'peak':
      if(complete(s))return {state:{...s,cursorNs:ticks(s.distanceCm)/100,read:false}};
      break;
    case 'read':
      if(!complete(s))return fail(fault(s)??(!s.refCm?needsRef:!result(s)?further:['Phát xung trước khi đọc.','Send a pulse before reading.']));
      return atPeak(s)?{state:{...s,read:true}}:fail(align);
    case 'reset':return clear({});
  }
}
function guide(s,fmt,str){
  if(fault(s))return str(...fault(s));
  if(!s.refCm)return str(...needsRef);
  if(!result(s))return str(...further);
  if(running(s))return str('Theo dõi xung đi và về ở tốc độ chiếu chậm.','Follow the round trip in slow motion.');
  if(!complete(s))return str('Bấm Phát xung. So sánh hai đỉnh thu trên kênh CH2.','Press Send pulse. Compare the two return peaks on CH2.');
  return str(...(s.read?msg.ready:atPeak(s)?['Đã khớp đỉnh. Đọc Δt trên dao động kí.','Peak aligned. Read Δt on the scope.']:align));
}
export const next=s=>!s.refCm?{type:'mark'}:!result(s)?{type:'distanceCm',value:150}:
  complete(s)?{type:atPeak(s)?'read':'peak'}:go(s);
export const practice=instrument('laser_time',{
  defaults,parts,apply,valid,reading:result,duration:s=>780+s.distanceCm*5,
  columns:[col('deltaM','Độ dời gương','Mirror displacement','m'),col('delayNs','Độ trễ Δt','Delay Δt','ns'),
    col('speedKmS','Tốc độ','Speed','km/s'),col('distanceCm','Gương','Reflector','cm'),col('refCm','Mốc','Reference','cm'),
    col('timeNs','Thời điểm thu','Arrival','ns'),col('refNs','Thời điểm mốc','Reference time','ns'),col('offsetMm','Lệch tâm','Offset','mm')],
  ports:['red','black'].map((id,i)=>port(id,i?'Đen · CH2':'Đỏ · CH1',i?'Black · CH2':'Red · CH1',i?'B':'A',post=>({type:'wire',lead:id,post}))),
  fields:[field('distanceCm','Vị trí gương','Reflector','cm',30,200,1,{off:running}),
    field('offsetMm','Lệch tâm','Alignment offset','mm',-10,10,1,{off:running}),
    field('cursorNs','Con trỏ t','Time cursor','ns',0,16,.01,{off:s=>!complete(s)})],
  ops:[op('mark','Lấy mốc','Set reference',undefined,{off:running}),
    op('slide','Đến 150 cm','Move to 150 cm',()=>({type:'distanceCm',value:150}),{off:s=>running(s)||!s.refCm}),
    start('Phát xung','Send pulse'),op('peak','Bắt đỉnh','Snap to peak',undefined,{below:true,off:s=>!complete(s)}),
    op('read','Đọc Δt','Read Δt',undefined,{below:true,main:true})],
  views:[['source','Đầu phát thu','Transceiver'],['mirror','Gương','Reflector'],['scale','Thước','Ruler'],['monitor','Dao động kí','Scope']],
  next,guide,
  values(s,fmt,str){
    const q=complete(s)&&result(s);
    return [[str('Mốc → gương','Ref → mirror'),(s.refCm??'—')+' → '+s.distanceCm+' cm'],
      ['Δt',q?fmt(s.cursorNs-q.refNs,2)+' ns':'—'],[str('Tốc độ','Speed'),s.read?fmt(q.speedKmS,0)+' km/s':'—']];
  }
});
