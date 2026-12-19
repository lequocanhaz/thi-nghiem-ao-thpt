import {solenoidPractice as base} from './magnetic-field-practice.js?v=104';
import {extendPractice,tabletop,fail,msg,part,port,field,op} from './precision-panel.js?v=193';

const coilFirst=['Gắn ống dây vào hai gối đỡ trước.','Seat the solenoid on the two cradles first.'];
const mountHall=['Gắn đầu dò Hall lên ray trượt trước.','Mount the Hall probe on the rail first.'];
export const central=s=>Math.abs(s.positionCm)<=12;
export function fieldReading(s){
  if(!s.closed||!s.hall||!central(s))return null;
  const {coil,hall,...state}=s;
  return base.measure({...state,read:true})?.fieldMicroT??null;
}
const model=extendPractice(base,{coil:false,hall:false},{coil:true,hall:true},
  s=>typeof s.hall==='boolean'&&typeof s.coil==='boolean'&&
    (s.coil||(!s.hall&&!s.positive&&!s.negative&&!s.closed))&&(!s.read||s.hall),
  (s,a)=>{
    if(a.type==='fit'&&['coil','hall'].includes(a.part)){
      if(s.closed)return fail(msg.live);
      if(a.part==='hall'&&!s.coil)return fail(coilFirst);
      if(a.part==='coil'&&s.coil&&(s.hall||s.positive||s.negative))return fail(
        ['Rút đầu dò và tháo hai dây trước khi thay ống.','Remove the probe and both leads before changing coils.']);
      return {state:{...s,[a.part]:!s[a.part],read:false}};
    }
    if(['connect-lead','toggle-current'].includes(a.type)&&!s.coil)return fail(coilFirst);
    if(['read-probe','turn-probe','move-probe'].includes(a.type)&&!s.hall)return fail(mountHall);
  });

function guide(s,fmt,str){
  if(!s.coil)return str('Chạm ống dây đồng trên khay để lắp vào gối đỡ.','Tap the copper solenoid to fit it on its supports.');
  if(!s.hall)return str('Chạm đầu dò Hall để đưa vào trục ống dây.','Tap the Hall probe to insert it along the axis.');
  if(!s.positive||!s.negative)return str('Nối hai dây nguồn vào A và B. Đảo dây để đổi chiều từ trường.','Wire the supply to A and B. Swapping leads reverses the field.');
  if(s.positive===s.negative)return str(...msg.short);
  if(!s.closed)return str('Đóng công tắc trên nguồn điện.','Close the switch on the power supply.');
  if(!central(s))return str('Ngoài vùng đo. Kéo con trượt về giữa hai vạch ±12 cm.','Out of range. Slide the probe between the ±12 cm marks.');
  return s.read?str(...msg.ready):str('Kéo con trượt, xoay đầu dò rồi chạm máy đo để đọc B.','Slide or turn the probe, then tap the meter to read B.');
}
export const solenoidPractice=tabletop(model,{
  parts:[part('coil','Ống dây','Solenoid',s=>s.coil),part('hall','Đầu dò Hall','Hall probe',s=>s.hall)],
  ports:['positive','negative'].map((id,i)=>port(id,i?'Dây đen':'Dây đỏ',i?'Black lead':'Red lead',i?'B':'A',
    post=>post?{type:'connect-lead',lead:id,post}:{type:'disconnect-lead',lead:id})),
  ops:[
    {...op('toggle-current'),label:s=>s.closed?['Ngắt nguồn','Switch off']:['Đóng nguồn','Switch on'],pressed:s=>s.closed},
    op('read-probe','Đọc đầu dò','Read probe',undefined,{main:true}),
    op('center','Đưa đầu dò về tâm','Center probe',()=>({type:'move-probe',value:0}),{below:true,off:s=>!s.hall})
  ],
  fields:[
    field('currentA','Dòng điện','Current','A',0,5,1,{act:value=>({type:'select-current',value})}),
    field('positionCm','Vị trí đầu dò','Probe position','cm',-30,30,1,{act:value=>({type:'move-probe',value}),off:s=>!s.hall}),
    field('orientation','Góc đầu dò','Probe angle','°',0,180,90,{options:[0,90,180],act:value=>({type:'turn-probe',value}),off:s=>!s.hall}),
    field('turns','Số vòng dây','Turns','',300,700,200,{options:[300,500,700],act:value=>({type:'select-winding',value}),off:s=>s.closed})
  ],
  guide,next:s=>({type:s.closed?'read-probe':'toggle-current'}),
  views:[['coil','Ống dây','Solenoid'],['probe','Đầu dò','Probe'],['monitor','Đồ thị','Graph']],
  formula:'Bđo = μ₀ (N/L) I cos α',
  limit:['L = 0,50 m. Đo trong vùng ±12 cm, độ chia 0,1 µT. Ngắt điện trước khi đổi số vòng.',
    'L = 0.50 m. Read to 0.1 µT within ±12 cm. Switch off before changing turns.'],
  values(s,fmt,str){
    const b=fieldReading(s);
    return [['I',s.closed?fmt((s.positive==='A'?1:-1)*s.currentA,0)+' A':'—'],
      [str('Vị trí','Position'),s.hall?s.positionCm+' cm':'—'],[str('Đầu dò Hall','Hall probe'),b===null?'—':fmt(b)+' µT']];
  }
});
