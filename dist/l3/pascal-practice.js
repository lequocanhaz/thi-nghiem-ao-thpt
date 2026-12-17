import {practice as original,observeHydraulicPress} from './hydraulic-press-practice.js?v=103';
import {mount} from './pascal-controls.js?v=181';

const steps=['input','output','hose','gauge','fill','valve'];
const flags=['input','output','hose','gauge','filled','open'];
const missing={
  input:['Lắp pít-tông vào trước.','Fit the input piston first.'],
  output:['Lắp pít-tông ra vào đế bên phải.','Fit the output piston to the right base.'],
  hose:['Nối ống dẫn giữa hai xi lanh.','Connect the two cylinders with the hose.'],
  gauge:['Gắn áp kế và cảm biến lực.','Fit the gauge and force sensor.'],
  fill:['Nạp dầu và xả khí khỏi ống.','Fill the circuit with oil and bleed the air.'],
  valve:['Mở van để dầu đi qua ống.','Open the valve to let oil flow through the hose.']
};
const release=['Đưa tay ép về vạch 0 trước khi đổi thiết lập.','Return the handle to zero before changing the setup.'];
const invalid=['Kiểm tra lại thiết lập máy ép.','Check the press settings.'];
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;

// Keep the integer ticks of v100 (cm² × 20, cm² × 10 and N × 20).
const initial=()=>({...original.initial(),v:181,hose:false,small:80,large:120,force:400});
function previousShape({v,hose,...rest}){return rest}

function validate(s){
  if(!plain(s))return false;
  if(!Object.hasOwn(s,'v'))return original.validate(s);
  if(s.v!==181||typeof s.hose!=='boolean'||!original.validate(previousShape(s)))return false;
  const gap=flags.findIndex(key=>!s[key]);
  if(gap>=0&&flags.slice(gap+1).some(key=>s[key]))return false;
  return s.stroke===0||(gap===-1&&s.force>0);
}

// Earlier benches had a permanent hose and allowed arbitrary assembly order.
// Restore only seated parts on the active bench. Preserve every historical
// snapshot verbatim, even old zero-force readings that cannot be repeated.
export function normalize(raw){
  if(raw.v===181)return raw;
  const s={...raw,v:181,hose:true};
  for(let i=1;i<flags.length;i++)if(!s[flags[i-1]])s[flags[i]]=false;
  if(!s.open||!s.force){s.stroke=0;s.sampled=false}
  return s;
}

export function nextStep(raw){
  const s=normalize(raw);
  return steps[flags.findIndex(key=>!s[key])]??null;
}

export function observe(s,stroke=s.stroke){
  // Travel is imposed against a matching resisting force. At zero the press
  // is unloaded, regardless of the force selected for the next stroke.
  return observeHydraulicPress({...s,stroke,force:stroke>0?s.force:0});
}

function apply(raw,action){
  if(!validate(raw)||!plain(action))return {message:invalid};
  const s=normalize(raw),{type}=action;
  if(s.stroke&&type!=='stroke'&&type!=='read')return {message:release};
  if(type==='clear')return {state:{...initial(),small:s.small,large:s.large,force:s.force}};
  const i=steps.indexOf(type),next=nextStep(s);
  if(i>=0){
    const key=flags[i];
    if(!s[key]&&type!==next)return {message:missing[next]};
    const state={...s,[key]:!s[key]};
    if(s[key])for(const part of flags.slice(i+1))state[part]=false;
    return {state};
  }
  if(type==='stroke'||type==='read'){
    if(next)return {message:missing[next]};
    if(!s.force)return {message:['Chọn lực ép lớn hơn 0 N.','Set a pressing force greater than 0 N.']};
  }else if(type!=='setting'||typeof action.key!=='string')return {message:invalid};
  const result=original.apply(previousShape(s),action);
  if(!result.state)return result;
  return {...result,state:{...result.state,v:181,hose:s.hose}};
}

export const practice={
  ...original,id:'hydraulic_press',
  prompt:[
    'Chạm lần lượt vào hai pít-tông, ống dẫn và áp kế. Nạp dầu, mở van rồi kéo tay ép xuống. Đọc đồng hồ và ghi số đo.',
    'Tap the two pistons, the hose and the gauge in order. Fill with oil, open the valve, then lower the handle. Read the instruments and record the result.'
  ],
  task:[
    'Đặt S₁ = 4 cm², S₂ = 12 cm² và F₁ = 20 N. Ép xuống 60 mm. Đo lực nâng và hành trình ra. Đưa tay ép về 0, tăng S₂ lên 24 cm² rồi lặp lại. So sánh F₁/S₁ với F₂/S₂ và S₁h₁ với S₂h₂.',
    'Set S₁ = 4 cm², S₂ = 12 cm² and F₁ = 20 N. Press down 60 mm. Measure the output force and travel. Reset the handle, increase S₂ to 24 cm² and repeat. Compare F₁/S₁ with F₂/S₂ and S₁h₁ with S₂h₂.'
  ],
  limitations:[
    'Dầu không nén được. Bỏ qua ma sát, quán tính và chênh lệch áp suất do độ cao. Ở vạch 0 máy chưa chịu lực. Khi ép, tải cản tự điều chỉnh để cân bằng lực nâng. Để đối chiếu với áp kế, đổi 1 N/cm² = 10 kPa. Kích thước trên bàn chỉ minh họa. Hành trình vào chia 1 mm. Số đo lực, áp suất dư và hành trình ra làm tròn đến 0,001 đơn vị.',
    'The oil is incompressible. Friction, inertia and hydrostatic head are neglected. The press is unloaded at zero. During a stroke the resisting load balances the lifting force. To compare with the gauge, use 1 N/cm² = 10 kPa. Apparatus dimensions are illustrative. The input scale has 1 mm divisions. Force, gauge pressure and output travel are rounded to 0.001 of the displayed unit.'
  ],
  initial,validate,apply,
  measure:s=>validate(s)&&s.sampled?observe(s):null,
  canRecord:s=>validate(s)&&normalize(s).sampled,
  validateReading:(s,row)=>validate(s)&&original.validateReading(previousShape(s),row),
  mount:(host,api)=>mount(host,{...api,normalize,observe,nextStep})
};
