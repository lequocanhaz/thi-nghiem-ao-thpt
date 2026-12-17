import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {vector_componentsPractice as original} from './force-table-practice.js?v=105';
import {mount} from './vector-components-controls.js?v=176';

const order=['first','sensorX','sensorY'];
const invalid=['Kiểm tra lại thiết lập của bảng lực.','Check the force board configuration.'];
const nextStep={
  first:['Gắn lực kế vào vòng trước.','Attach the spring gauge to the ring first.'],
  sensorX:['Gắn cảm biến X vào bên trái vòng.','Fit the X load cell to the left of the ring.'],
  sensorY:['Gắn cảm biến Y vào phía dưới vòng.','Fit the Y load cell below the ring.']
};

export function components({forceA,angle}){
  // Saved force settings count half-newton steps. The drawing uses the unrounded projections.
  const force=forceA/2;
  const {fx,fy}=evaluateAtlas(original.id,{force,angle});
  return {force,angle,fx:angle===90?0:fx,fy};
}

// The runner stores the state after recording in each row. For validation and display,
// a committed measurement corresponds to the same sampled state as the v105 notebook.
function snapshot(state){
  if(state?.recorded!==true||state.sampled!==false)return state;
  const {recorded,...rest}=state;
  return {...rest,sampled:true};
}

function validate(state){
  return state!=null&&Object.getPrototypeOf(state)===Object.prototype&&original.validate(snapshot(state));
}

function apply(state,action){
  if(!validate(state)||!action||Object.getPrototypeOf(action)!==Object.prototype)return {message:invalid};
  if(action.type==='clear')return {state:original.initial()};
  const next=order.find(key=>!state[key]);
  if(action.type==='part'&&(!next||action.part!==next))return {message:nextStep[next]??invalid};
  if(action.type==='read'&&next)return {message:nextStep[next]};
  const result=original.apply(snapshot(state),action);
  if(action.type==='read'&&result.state)result.message=[
    'Đã đọc hai cảm biến. Ghi số đo trước khi đổi thiết lập.',
    'Both load cells have been read. Record the values before changing settings.'
  ];
  return result;
}

export const vector_componentsPractice={
  ...original,
  name:['Phân tích vectơ lực','Resolving a force vector'],
  prompt:[
    'Gắn lực kế vào vòng trên bảng từ, rồi lắp hai cảm biến theo trục X và Y. Chỉnh lực kéo và góc α so với chiều dương trục X.',
    'Attach the spring gauge to the ring on the magnetic board, then fit the X and Y load cells. Set the pull and its angle α from the positive X axis.'
  ],
  task:[
    'Giữ lực kéo ở 10 N. Dự đoán và đo hai thành phần ở 0°, 30°, 45° và 90°. Ở góc nào hai số chỉ bằng nhau?',
    'Keep the pull at 10 N. Predict and measure both components at 0°, 30°, 45° and 90°. At what angle are the readings equal?'
  ],
  limitations:[
    'Bảng từ thẳng đứng, vòng và dây có khối lượng không đáng kể. Khi vòng cân bằng, hai cảm biến kéo theo chiều âm của hai trục. Màn hình hiển thị độ lớn của các lực này, bằng Fₓ và Fᵧ trong khoảng 0°–90°. Lực kéo điều chỉnh từng 0,5 N, góc từng 1°. Cảm biến lí tưởng có độ phân giải 0,001 N.',
    'The magnetic board is vertical. The ring and cords have negligible mass. At equilibrium the load cells pull along the negative axes. Their displayed magnitudes equal Fₓ and Fᵧ for angles from 0° to 90°. The gauge adjusts in 0.5 N steps and the angle in 1° steps. Ideal load cells resolve 0.001 N.'
  ],
  validate,apply,
  measure:s=>validate(s)?original.measure(snapshot(s)):null,
  canRecord:s=>validate(s)&&s.sampled,
  afterRecord:s=>s.sampled?{...s,sampled:false,recorded:true}:s,
  validateReading:(s,values)=>validate(s)&&original.validateReading(snapshot(s),values),
  mount:(host,api)=>mount(host,{...api,components})
};

export {vector_componentsPractice as practice};
