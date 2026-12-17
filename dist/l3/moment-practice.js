import {practice as original} from './torque-angle-practice.js?v=123';
import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {mount} from './moment-controls.js?v=179';

const order=['arm','tether','meter'];
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const invalid=['Kiểm tra lại thiết lập của thanh đòn.','Check the lever settings.'];
const missing={
  arm:['Lắp thanh đòn vào trục O trước.','Fit the lever to pivot O first.'],
  tether:['Móc dây lực kế vào vòng trên thanh.','Hook the spring gauge to the ring on the lever.'],
  meter:['Gắn đầu đo moment vào trục O.','Attach the torque sensor to pivot O.']
};

// v105 uses integer centimetres and half-newton ticks. Use the same unrounded
// model for the live diagram, even before the student captures a reading.
export function torque(s){
  const distance=s.distance/100,force=s.force/2,angle=s.angle;
  const {arm,perpendicular,torque:moment}=evaluateAtlas(original.id,{length:distance,force,angle});
  return {distance,angle,force,arm,perpendicular,moment};
}

// Old sessions allowed an arbitrary assembly order. Only show the connected
// prefix on the new rig. Loading a session never rewrites its stored snapshots.
export function normalize(s){
  const tether=s.arm&&s.tether,meter=tether&&s.meter;
  return tether===s.tether&&meter===s.meter?s:{...s,tether,meter};
}

// The runner snapshots each row after recording. Reconstruct the captured
// v105 state for validation while keeping the save button locked until a new read.
function capture(s){
  if(s?.recorded!==true||s.sampled!==false)return s;
  const {recorded,...rest}=s;
  return {...rest,sampled:true};
}
const validate=s=>plain(s)&&original.validate(capture(s));
const canRecord=s=>validate(s)&&s.sampled;

function apply(state,action){
  if(!validate(state)||!plain(action))return {message:invalid};
  if(action.type==='clear')return {state:original.initial()};
  const s=normalize(capture(state));
  const next=order.find(key=>!s[key]);
  if(action.type==='part'&&(!next||action.part!==next))return {message:missing[next]??invalid};
  if(action.type==='set'&&typeof action.key!=='string')return {message:invalid};
  if(action.type==='read'&&next)return {message:missing[next]};
  return original.apply(s,action);
}

export const practice={
  ...original,
  name:['Moment lực theo góc đặt lực','Torque at different force angles'],
  prompt:[
    'Lắp thanh vào trục O, móc lực kế rồi gắn đầu đo. Trượt vòng để đổi điểm đặt lực. Kéo lực kế để thay đổi góc và độ lớn của lực.',
    'Fit the lever to pivot O, hook on the spring gauge and attach the sensor. Slide the ring to move the point of application. Drag the gauge to vary the angle and pull.'
  ],
  task:[
    'Đặt vòng cách O 1 m và giữ lực kéo 10 N. Dự đoán rồi đo moment khi góc kéo bằng 0°, 30° và 90°. Khi nào cánh tay đòn d bằng khoảng cách r?',
    'Place the ring 1 m from O and keep the pull at 10 N. Predict and measure the torque at 0°, 30° and 90°. When does the moment arm d equal the distance r?'
  ],
  limitations:[
    'Thanh nhẹ nằm ngang, trục O giữ thanh đứng yên. Góc α tính từ chiều dọc theo thanh sang phải đến dây kéo hướng lên. Đầu đo đổi dấu moment giữ để hiển thị độ lớn moment của lực kéo. Bỏ qua ma sát. Độ phân giải 0,001 N·m.',
    'A light horizontal lever is held at rest about O. The angle α runs from the rightward lever to the upward pull. The sensor reverses the holding torque to show the magnitude of the applied torque. Friction is neglected. Resolution is 0.001 N·m.'
  ],
  validate,apply,canRecord,
  afterRecord:s=>canRecord(s)?{...s,sampled:false,recorded:true}:s,
  measure:s=>validate(s)?original.measure(capture(s)):null,
  validateReading:(s,values)=>validate(s)&&original.validateReading(capture(s),values),
  mount:(host,api)=>mount(host,{...api,normalize,torque})
};
