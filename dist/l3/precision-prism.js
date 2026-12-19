import {prismPractice as base,prismTrace} from './image-optics-practice.js?v=104';
import {tabletop,fail,part,field,op,msg} from './precision-panel.js?v=193';

export const rad=Math.PI/180;
export const index=(s,portion)=>s.indexPct/100+(portion-.5)*s.dispersionMils/1000;
export function symmetry(s){
  const n=index(s,s.color==='red'?0:1);
  return Math.round(10*Math.asin(n*Math.sin(.5*s.apexDeg*rad))/rad);
}
export const symmetric=q=>Math.abs(q.first-q.second)<=.1800000001;
export const aligned=(s,q)=>q.delta!==null&&Math.abs(s.detectorTenth/10-q.delta)<=.3500000001;
export const stored=s=>s[s.color]?.incidenceTenth===s.incidenceTenth&&s[s.color].detectorTenth===s.detectorTenth;
const full=s=>s.source&&s.optic&&s.detector&&s.lit;
const miss=['Phản xạ toàn phần tại mặt ra. Tăng góc tới hoặc giảm góc chiết quang.',
  'Total internal reflection at the exit face. Increase incidence or reduce the prism angle.'];
const notSet=['Gắn đủ đèn, lăng kính, ống ngắm và bật đèn.','Fit the lamp, prism and telescope, then switch on.'];

const model={...base,
  prompt:['Lắp máy quang phổ. Xoay lăng kính và ống ngắm để đo góc lệch cực tiểu của tia đỏ rồi tia tím.',
    'Build the spectrometer. Rotate the prism and telescope to measure minimum deviation for red and violet.'],
  apply(s,a){
    if(!base.validate(s)||!a)return fail();
    if(a.type==='fit'&&s.lit&&s[a.part])return fail(
      ['Tắt đèn trước khi tháo dụng cụ.','Switch off the lamp before removing equipment.']);
    if(a.type==='symmetry'||a.type==='aim'){
      if(!full(s))return fail(notSet);
      if(a.type==='symmetry')return base.apply(s,{type:'incidenceTenth',value:symmetry(s)});
      const q=prismTrace(s);
      if(q.delta===null)return fail(miss);
      if(q.delta>110)return fail(['Góc lệch vượt thang đo. Xoay lăng kính.','Deviation exceeds the scale. Rotate the prism.']);
      return base.apply(s,{type:'detectorTenth',value:Math.round(q.delta*10)});
    }
    return base.apply(s,a);
  }
};

function guide(s,fmt,str){
  if(!s.source)return str('Chạm đèn để lắp bộ chuẩn trực vào giá bên trái.','Tap the lamp to fit the collimator on the left.');
  if(!s.optic)return str('Đặt lăng kính thủy tinh lên đĩa chia độ.','Place the glass prism on the graduated circle.');
  if(!s.detector)return str('Gắn ống ngắm vào tay quay của máy quang phổ.','Attach the telescope to the rotating arm.');
  if(!s.lit)return str('Bật đèn, quan sát chùm tia qua lăng kính.','Turn on the lamp to trace the light through the prism.');
  const q=prismTrace(s);
  if(q.delta===null)return str(...miss);
  if(!symmetric(q))return str('Xoay lăng kính đến khi r₁ = r₂ hoặc chọn Căn đối xứng.','Rotate the prism until r₁ = r₂, or use Align prism.');
  if(!aligned(s,q))return str('Xoay ống ngắm trùng tia đã chọn hoặc chạm Bắt tia.','Rotate the telescope to line up with the selected ray, or tap Aim.');
  if(!stored(s))return str('Chạm thị kính hoặc chọn Đọc góc để lấy số đo của màu này.','Tap the eyepiece or Read angle to sample this colour.');
  return s.red&&s.violet?str(...msg.ready):s.red?
    str('Đã đo đỏ. Chọn Tím và căn lại cả lăng kính lẫn ống ngắm.','Red measured. Select Violet and realign both instruments.'):
    str('Đã đo tím. Chọn Đỏ và căn lại hai dụng cụ.','Violet measured. Select Red and realign both instruments.');
}
const colors=['red','violet'];
const scale=(id,vi,en,min,max,key)=>field(id,vi,en,'°',min,max,.1,{
  get:s=>s[id]/10,off:s=>!s[key],act:value=>({type:id,value:Number((value*10).toFixed(7))})
});
export const prismPractice=tabletop(model,{
  guide,
  parts:[part('source','Đèn','Lamp',s=>s.source),part('optic','Lăng kính','Prism',s=>s.optic),part('detector','Ống ngắm','Telescope',s=>s.detector)],
  ops:[
    {...op('power'),label:s=>s.lit?['Tắt đèn','Switch off']:['Bật đèn','Switch on'],pressed:s=>s.lit},
    op('read','Đọc góc','Read angle',undefined,{main:true}),
    ...colors.map((color,i)=>({...op(color,'','',()=>({type:'color',value:color})),
      label:s=>[(i?'Tím':'Đỏ')+(s[color]?' ✓':''),(i?'Violet':'Red')+(s[color]?' ✓':'')],pressed:s=>s.color===color})),
    op('symmetry','Căn đối xứng','Align prism',undefined,{below:true,off:s=>!full(s)}),
    op('aim','Bắt tia','Aim',undefined,{below:true,off:s=>!full(s)})
  ],
  fields:[
    scale('incidenceTenth','Góc tới i','Incidence i',0,89.5,'optic'),
    scale('detectorTenth','Ống ngắm','Telescope',0,110,'detector'),
    field('apexDeg','Góc chiết quang A','Apex angle A','°',20,70,1,{off:s=>!s.optic,advanced:true}),
    field('indexPct','Chiết suất giữa','Mean index','',1.3,1.7,.01,{advanced:true,off:s=>!s.optic,
      get:s=>s.indexPct/100,act:value=>({type:'indexPct',value:Number((value*100).toFixed(7))})}),
    field('dispersionMils','Chênh lệch Δn','Index difference','',0,.08,.005,{off:s=>!s.optic,
      get:s=>s.dispersionMils/1000,act:value=>({type:'dispersionMils',value:Number((value*1000).toFixed(7))})})
  ],
  extraTitle:['Hình dạng và thủy tinh','Shape and glass'],
  next:s=>{
    if(!s.lit)return {type:'power'};
    const q=prismTrace(s);
    if(!symmetric(q))return {type:'symmetry'};
    if(!aligned(s,q))return {type:'aim'};
    if(stored(s)&&!(s.red&&s.violet))return {type:'color',value:s.color==='red'?'violet':'red'};
    return {type:'read'};
  },
  views:[['disc','Bàn chia độ','Circle'],['telescope','Phổ màu','Spectrum'],['monitor','Đồ thị','Graph']],
  formula:'δ = i + e − A  ·  δmin ⇔ r₁ = r₂',
  limit:['Độ chia 0,1°. Đo từng màu tại cực tiểu riêng. Sai lệch cho phép ±0,35°. Phổ phóng đại ±5° quanh trục ngắm.',
    'Resolution 0.1°. Align each colour separately for minimum deviation. Telescope tolerance ±0.35°. The enlarged spectrum spans ±5° about the sight axis.'],
  values(s,fmt,str){
    const q=prismTrace(s),lit=s.lit&&s.optic;
    return [['r₁ / r₂',lit?fmt(q.first)+'° / '+fmt(q.second)+'°':'—'],
      [str('Góc lệch δ','Deviation δ'),!lit?'—':q.delta===null?str('PXTP','TIR'):fmt(q.delta)+'°'],
      [str('Độ tách','Spread'),model.measure(s)?fmt(model.measure(s).spreadDeg)+'°':'—']];
  }
});
