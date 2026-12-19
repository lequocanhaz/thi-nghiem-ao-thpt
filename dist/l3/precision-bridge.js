import {bridgePractice as base} from './bridge-practice.js?v=103';
import {extendPractice,tabletop,fail,msg,part,port,field,op} from './precision-panel.js?v=193';

const arms=['r1','r2','r3','r4'];
const ids=['R₁','R₂','R₃','R₄'];
const nodes=['P','N'];
const terminals=['P','A','B','N'];
const connected=s=>s.positive==='P'&&s.negative==='N';
const pairs={positive:'P',negative:'N',red:'A',black:'B'};
const ready=s=>s.powered&&s.red==='A'&&s.black==='B';
export const balanced=s=>s.r1*s.r4===s.r2*s.r3;
export function potential(s){
  const a=s.sourceV*s.r2/(s.r1+s.r2),b=s.sourceV*s.r4/(s.r3+s.r4);
  const node={P:s.sourceV,N:0,A:a,B:b};
  return {a,b,delta:a-b,volts:s.powered&&s.red&&s.black?node[s.red]-node[s.black]:null};
}

const model=extendPractice(base,{positive:null,negative:null},{positive:'P',negative:'N'},
  s=>[s.positive,s.negative].every(k=>k===null||nodes.includes(k))&&(!s.powered||connected(s)),
  (s,a)=>{
    if(a.type==='lead'){
      if(!['positive','negative'].includes(a.lead)||!(a.post===null||nodes.includes(a.post)))return fail();
      if(s.powered)return fail(msg.live);
      return {state:{...s,[a.lead]:a.post,sampled:false}};
    }
    if(a.type==='power'&&!s.powered&&s.slots.every(Boolean)&&!connected(s)){
      return fail(!s.positive||!s.negative?msg.open:s.positive===s.negative?msg.short:
        ['Cực nguồn bị đảo. Nối dây đỏ vào + và dây đen vào −.','Supply reversed. Connect red to + and black to −.']);
    }
  },{
    prompt:['Lắp bốn điện trở, nối nguồn và đặt hai que đo. Chỉnh R₄ để tìm điểm cân bằng của cầu.',
      'Fit four resistors, connect the supply and position the probes. Adjust R₄ to balance the bridge.']
  });

function guide(s,fmt,str){
  const i=s.slots.indexOf(false);
  if(i!==-1)return str('Chạm '+ids[i]+' trên khay hoặc kéo vào vị trí '+ids[i]+' trên bảng.',
    'Tap '+ids[i]+' on the tray or drag it onto its matching socket.');
  if(!s.positive||!s.negative)return str('Chạm từng dây nguồn ở bên trái để nối vào + và −.','Tap each supply lead on the left to connect + and −.');
  if(!connected(s))return str('Kiểm tra hai dây nguồn. Đặt đỏ ở + và đen ở −.','Check the supply leads. Put red at + and black at −.');
  if(s.red!=='A'||s.black!=='B')return str('Chạm hoặc kéo que đỏ vào A và que đen vào B.','Tap or drag the red probe to A and the black one to B.');
  if(!s.powered)return str('Đóng công tắc nguồn. Quan sát chiều lệch của kim.','Switch on and check the direction of the needle.');
  if(s.sampled)return str('Ghi số đo. Đổi R₄ và đo lại để tìm hai phía của điểm cân bằng.','Record the voltage. Vary R₄ to investigate both sides of balance.');
  if(Math.abs(potential(s).delta)<.0005)return str('UAB bằng 0 trong độ chia. Chạm mặt đồng hồ để đọc.','UAB reads zero at this resolution. Tap the meter to sample.');
  return str('Kéo núm R₄ sang trái hoặc phải để chỉnh. Chạm đồng hồ để đọc cả khi cầu lệch.','Drag the R₄ dial left or right. Tap the meter to sample, even off balance.');
}
export const bridgePractice=tabletop(model,{
  parts:arms.map((id,i)=>part(id,ids[i],ids[i],s=>s.slots[i],()=>({type:'fit',key:id}))),
  ports:Object.entries(pairs).map(([id,to],i)=>port(id,['Nguồn +','Nguồn −','Que đỏ','Que đen'][i],
    ['Power +','Power −','Red (+)','Black (−)'][i],to,post=>i<2?{type:'lead',lead:id,post}:{type:'place',probe:id,node:post},
    i<2?nodes:terminals)),
  ops:[
    {...op('power'),label:s=>s.powered?['Ngắt nguồn','Switch off']:['Đóng nguồn','Switch on'],pressed:s=>s.powered},
    op('read','Đọc đồng hồ','Read meter',undefined,{main:true}),
  ],
  fields:['r4','sourceV','r1','r2','r3'].map((id,i)=>{
    const volts=id==='sourceV',name=ids[arms.indexOf(id)];
    return field(id,volts?'Nguồn':i===0?'Biến trở R₄':name,volts?'Supply':i===0?'Adjustable R₄':name,volts?'V':'Ω',
      volts?.1:.5,volts?60:500,volts?.05:.5,{advanced:i>1,noSlider:i>1,
        off:s=>!volts&&!s.slots[arms.indexOf(id)],act:value=>({type:'setting',key:id,value})});
  }),
  extraTitle:['Chỉnh R₁, R₂, R₃','Adjust R₁, R₂, R₃'],
  guide,views:[['board','Bảng cầu','Bridge'],['dial','Núm R₄','R₄ dial'],['meter','Vôn kế','Voltmeter']],
  next:s=>({type:s.powered?'read':'power'}),
  formula:'UAB = 0 ⇔ R₁/R₂ = R₃/R₄',
  limit:['Vôn kế lí tưởng, độ chia 0,001 V. Mỗi nấc R₄ là 0,5 Ω.','Ideal voltmeter, resolution 0.001 V. Each R₄ step is 0.5 Ω.'],
  values(s,fmt,str){
    const p=potential(s);
    return [['R₄',s.slots[3]?fmt(s.r4)+' Ω':'—'],[str('Số chỉ','Meter'),p.volts===null?'—':fmt(p.volts,3)+' V'],
      [str('Trạng thái','Bridge'),!s.powered?str('Tắt','Off'):!ready(s)?str('Kiểm tra que','Probes'):
        balanced(s)?str('Cân bằng','Balanced'):Math.abs(p.delta)<.0005?str('Dưới độ chia','Below resolution'):str('Lệch','Unbalanced')]];
  }
});
