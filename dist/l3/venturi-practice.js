import {venturiPractice as base} from './pipe-flow-practice.js?v=197';
import {tabletop,part,port,field,op} from './precision-panel.js?v=193';
import {precisionEntries} from '../precision-entries.js?v=198';
import {experiments} from '../experiments.js?v=59';

// Keep the v1 pipe model as the source of truth for old sessions and readings.
// This adapter gives the lesson the same precision-panel controls as Rutherford.
const params=Object.fromEntries(experiments.find(item=>item.id==='venturi').params.map(p=>[p.key,p]));
const tapNames={inlet:'A',throat:'B',outlet:'C'};
const asTicks=(key,value)=>Math.round(value*(key==='ratio'?10:100));
const asUnits=(key,value)=>value/(key==='ratio'?10:100);
const remap=action=>action?.type==='fit'&&action.part==='tube'?{...action,part:'fit'}:action;
const apply=(state,action)=>base.apply(state,remap(action));
const canMeasure=s=>Boolean(s?.installed&&s.primed&&s.high&&s.low&&s.high!==s.low&&
  (s.high==='throat'||s.low==='throat')&&s.zeroed&&s.powered);

export function liveReading(state){
  if(!canMeasure(state))return null;
  return base.measure({...state,sampled:true});
}
export function pressureLabel(value,format=(v)=>String(v)){
  if(!Number.isFinite(value))return '—';
  return Math.abs(value)<.1 ? format(value*1000)+' Pa' : format(value)+' kPa';
}

const model={...base,apply,tabletop:true,sessionTools:true,readingNotes:true,
  prompt:precisionEntries.venturi?.intro ?? base.prompt,
  task:precisionEntries.venturi?.goal ?? base.task,
  limitations:precisionEntries.venturi?.limit ?? base.limitations,
  formula:precisionEntries.venturi?.formula ?? 'Δp=½ρ(v₂²−v₁²)',
  liveReading,pressureLabel};

const spec={
  parts:[part('tube','Ống Venturi','Venturi tube',s=>s.installed,()=>({type:'fit',part:'tube'}))],
  ports:[
    port('high','Dây áp kế +','Manometer hose +','inlet',value=>({type:'connect',hose:'high',port:value}),['inlet','throat','outlet']),
    port('low','Dây áp kế −','Manometer hose −','throat',value=>({type:'connect',hose:'low',port:value}),['inlet','throat','outlet'])
  ],
  fields:[
    field('ratio','Tỉ số tiết diện S₁/S₂','Area ratio S₁/S₂','',params.ratio.min,params.ratio.max,params.ratio.step,{get:s=>asUnits('ratio',s.ratio),act:v=>({type:'setting',key:'ratio',value:asTicks('ratio',v)})}),
    field('speed','Tốc độ vào v₁','Inlet speed v₁','m/s',params.speed.min,params.speed.max,params.speed.step,{get:s=>asUnits('speed',s.speed),act:v=>({type:'setting',key:'speed',value:asTicks('speed',v)})})
  ],
  ops:[
    op('prime','Mồi đầy ống','Prime tube',undefined,{pressed:s=>s.primed}),
    op('zero','Đặt mốc 0','Zero manometer',undefined,{pressed:s=>s.zeroed}),
    op('power','Bật nguồn','Start pump',undefined,{pressed:s=>s.powered}),
    op('read','Đọc áp kế','Read gauge',undefined,{main:true})
  ],
  views:[['tube','Ống Venturi','Venturi tube'],['bank','Cột áp','Pressure bank'],['monitor','Đồ thị','Graph']],
  formula:model.formula,
  limit:precisionEntries.venturi?.limit ?? base.limitations,
  guide(state,_,str){
    if(!state.installed)return str('Chạm ống trong khay để lắp vào hai gối đỡ.','Tap the tube in the tray to fit it into both holders.');
    if(!state.primed)return str('Nhấn Mồi để đẩy không khí ra khỏi ống.','Press Prime to fill the test section with water.');
    if(!state.high||!state.low)return str('Nối dây đỏ (+) tới A và dây xanh (−) tới B.','Connect red (+) to A and blue (−) to B.');
    if(!(state.high!==state.low&&(state.high==='throat'||state.low==='throat')))return str('Chọn một cửa rộng A/C và cửa cổ B.','Choose one wide tap A/C and the throat tap B.');
    if(!state.zeroed)return state.powered?str('Tắt bơm trước khi đặt mốc 0.','Stop the pump before zeroing.'):str('Bơm đang tắt. Nhấn Đặt mốc 0.','Pump is stopped. Press Zero.');
    if(!state.powered)return str('Bật bơm và quan sát cột nước.','Start the pump and watch the water columns.');
    if(!state.sampled)return str('Nhấn Đọc áp kế để lấy chênh áp có dấu.','Press Read gauge to capture the signed pressure difference.');
    return str('Đã có kết quả. Ghi số đo để so sánh các lần thử.','Reading ready. Record it to compare trials.');
  },
  next(state){
    if(!state.installed)return {type:'fit',part:'tube'};
    if(!state.primed)return {type:'prime'};
    if(!state.high)return {type:'connect',hose:'high',port:'inlet'};
    if(!state.low)return {type:'connect',hose:'low',port:'throat'};
    if(!state.zeroed&&!state.powered)return {type:'zero'};
    if(!state.powered)return {type:'power'};
    return {type:'read'};
  },
  values(state,fmt,str){
    const row=liveReading(state);
    return [[str('Đầu vào','Inlet'),fmt(state.powered?asUnits('speed',state.speed):0,2)+' m/s'],
      [str('Cổ B','Throat B'),fmt(state.powered?asUnits('ratio',state.ratio)*asUnits('speed',state.speed):0,3)+' m/s'],
      ['Δp (+ − −)',pressureLabel(row?.pressureDropKPa,fmt)]];
  }
};

export const practice={...tabletop(model,spec),id:'venturi',liveReading,pressureLabel,
  mount(host,api){
    const panel=tabletop(model,spec).mount(host,api);
    let selected=null;
    panel.selectHose=hose=>{selected=hose;panel.refresh?.();};
    panel.getHoseSelection=()=>selected;
    panel.tapNames=tapNames;
    return panel;
  }
};
export const venturiPractice=practice;
