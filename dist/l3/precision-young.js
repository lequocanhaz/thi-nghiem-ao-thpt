import {youngPractice as base,slitPattern} from './slit-optics-practice.js?v=103';
import {extendPractice,tabletop,fail,msg,part,field,op} from './precision-panel.js?v=193';

export const pattern=s=>slitPattern('young',s);
const setup=s=>s.laser&&s.apertureUm!==null&&s.distanceCm!==null;
const noLaser=['Gắn laser vào đầu ray trước.','Fit the laser at the start of the rail first.'];
const unsafe=['Tắt laser trước khi tháo dụng cụ.','Switch off the laser before removing equipment.'];
const mounted=s=>s.distanceCm!==null&&s.apertureUm!==null;
const model=extendPractice(base,{laser:false},{laser:true},
  s=>typeof s.laser==='boolean'&&(s.laser||!s.lamp&&s.firstUm===null),
  (s,a)=>{
    if(a.type==='fit'&&a.part==='laser'){
      if(s.lamp)return fail(unsafe);
      return {state:{...s,laser:!s.laser,firstUm:null,secondUm:null}};
    }
    if(a.type==='lamp'&&!s.laser)return fail(noLaser);
    if(s.lamp&&(a.type==='plate'&&a.value===null||a.type==='screen'&&s.distanceCm!==null))return fail(unsafe);
    if(a.type==='step-fringe'){
      if(!s.lamp||!setup(s))return fail(['Lắp đủ bộ và bật laser.','Complete the setup and turn on the laser.']);
      if(![1,-1].includes(a.sign))return fail();
      const next=adjacent(s,a.sign);
      if(Math.abs(next)>12000)return fail(['Đã chạm mép màn. Giảm D hoặc tăng a.','At the screen edge. Reduce D or increase a.']);
      return {state:{...s,probeUm:next}};
    }
  },{
    prompt:['Lắp laser, khe đôi và màn trên ray. Dò tâm hai vân sáng liền kề để đo khoảng vân.',
      'Fit the laser, double slit and screen. Locate two neighbouring bright centres to measure the fringe spacing.']
  });
export function adjacent(s,sign){
  const {scaleUm}=pattern(s);
  const nextOrder=Math.round(s.probeUm/scaleUm)+sign;
  return Math.round(nextOrder*scaleUm/10)*10;
}
export function nearest(s,value){
  const q=pattern(s);
  const probe=Math.max(-12000,Math.min(12000,Math.round(value/10)*10));
  if(!q||!s.lamp)return probe;
  const near=q.scaleUm*Math.round(probe/q.scaleUm);
  return Math.abs(near-probe)<Math.min(215,q.scaleUm*.21)&&Math.abs(near)<=12000?
    Math.round(near/10)*10:probe;
}
function guide(s,fmt,str){
  if(!s.laser)return str('Chạm khối laser màu đỏ để lắp vào đầu ray.','Tap the red laser to fit it to the end of the rail.');
  if(s.apertureUm===null)return str('Đặt bản hai khe vào giá trước đầu laser.','Seat the double-slit plate in front of the laser.');
  if(!s.distanceCm)return str('Lắp màn trắng rồi kéo chân màn để đổi khoảng cách D.','Fit the white screen. Drag its base to adjust distance D.');
  if(!s.lamp)return str('Chạm công tắc trên laser để chiếu sáng hai khe.','Tap the laser switch to illuminate the slits.');
  const q=pattern(s);
  if(q.scaleUm>12015)return str('Vân kề nằm ngoài màn. Giảm D hoặc tăng khoảng cách a.','The next fringe is outside the screen. Reduce D or increase a.');
  if(s.secondUm!==null)return str(...msg.ready);
  return s.firstUm===null?str('Đưa con trỏ tới vân giữa rồi đánh dấu. Có thể chạm trực tiếp lên màn.','Move to the central fringe and mark it. Tap the screen to position the cursor.'):
    str('Dò vân sáng liền kề. Chọn Tăng bậc hoặc kéo con trỏ rồi đánh dấu lần hai.','Find an adjacent bright fringe. Use Higher order or drag the cursor, then mark again.');
}
const blocked=s=>!mounted(s)||!s.lamp;
export const youngPractice=tabletop(model,{
  parts:[part('laser','Laser','Laser',s=>s.laser),
    part('plate','Khe đôi','Double slit',s=>!!s.apertureUm,s=>({type:'plate',value:s.apertureUm?null:400})),
    part('screen','Màn','Screen',s=>!!s.distanceCm,()=>({type:'screen'}))],
  fields:[
    field('wavelengthNm','Bước sóng λ','Wavelength λ','nm',380,750,10,{act:value=>({type:'wavelength',value})}),
    field('apertureUm','Khoảng cách khe a','Slit separation a','µm',100,1000,50,{fallback:400,act:value=>({type:'plate',value})}),
    field('distanceCm','Khe đến màn D','Screen distance D','cm',50,300,10,{fallback:150,act:value=>({type:'distance',value})}),
    field('probeMm','Con trỏ x','Pointer x','mm',-12,12,.01,{get:s=>s.probeUm/1000,act:value=>({type:'probe',value:Math.round(value*1000)}),off:s=>!s.distanceCm})
  ],
  ops:[
    {...op('lamp'),label:s=>s.lamp?['Tắt laser','Switch off']:['Bật laser','Switch on'],pressed:s=>s.lamp},
    op('clear','Xóa mốc','Clear marks',undefined,{off:s=>s.firstUm===null}),
    op('left','← Giảm bậc','← Lower order',()=>({type:'step-fringe',sign:-1}),{below:true,off:blocked}),
    op('right','Tăng bậc →','Higher order →',()=>({type:'step-fringe',sign:1}),{below:true,off:blocked}),
    {...op('mark','','',undefined,{below:true,main:true,off:s=>s.secondUm!==null}),
      label:s=>s.firstUm===null?['Đánh dấu vân 1','Mark fringe 1']:['Đánh dấu vân 2','Mark fringe 2']}
  ],
  next:s=>({type:!s.lamp?'lamp':s.secondUm===null?'mark':'clear'}),
  views:[['plate','Khe đôi','Slits'],['fringes','Vân sáng','Fringes'],['monitor','Đồ thị','Graph']],
  guide,formula:'i = λD / a  ·  iđo = |x₂ − x₁|',
  limit:['Độ chia 0,01 mm. Chỉ nhận hai cực đại liền nhau. Hình ảnh khe và vân được phóng đại.',
    'Resolution 0.01 mm. Only neighbouring maxima are accepted. Slits and fringes are enlarged.'],
  values(s,fmt,str){
    const q=pattern(s),row=model.measure(s);
    return [['x',s.distanceCm?fmt(s.probeUm/1000,2)+' mm':'—'],[str('Cường độ','Intensity'),q&&s.lamp?fmt(100*q.intensity,1)+'%':'—'],
      [str('Khoảng vân','Spacing'),row?fmt(row.spacingMm,2)+' mm':'—']];
  }
});
