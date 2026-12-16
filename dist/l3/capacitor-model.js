import {capacitor} from '../physics.js?v=17';

export const parts=['selector','resistor','capacitor','meter'];
export const labels=[['Công tắc K','Switch K'],['Điện trở R','Resistor R'],['Tụ điện C','Capacitor C'],['Vôn kế','Voltmeter']];
export const built=s=>s.kit??parts.length; // pre-v157 notebooks already had the components installed
export const maxQuarters = 40;
const terminals = {
  common: ['Cọc chung công tắc', 'Switch common'],
  input: ['Đầu vào điện trở', 'Resistor input'],
  output: ['Đầu ra điện trở', 'Resistor output'],
  positive: ['Cực dương của tụ', 'Capacitor positive'],
  ground: ['Cọc về chung', 'Common return'],
};
const leads = {
  orange: {anchor:'input', tone:'#ca622b', label:['Dây cam từ đầu vào điện trở', 'Orange lead from resistor input']},
  blue: {anchor:'output', tone:'#236caa', label:['Dây xanh từ đầu ra điện trở', 'Blue lead from resistor output']},
  probe: {anchor:'meter', tone:'#874eb1', label:['Que đo vôn kế', 'Voltmeter probe']},
};
const modes = {
  charge: ['Nạp', 'Charge'],
  off: ['Mở', 'Open'],
  discharge: ['Phóng', 'Discharge'],
};
const settings = {
  supplyV: {min:1,max:12,step:.5,label:['Nguồn','Supply'],unit:'V'},
  resistanceOhm: {min:1000,max:10000,step:500,label:['Điện trở','Resistance'],unit:'Ω'},
  capacitanceUf: {min:100,max:2000,step:100,label:['Điện dung','Capacitance'],unit:'µF'},
};
const message = {
  invalid:['Thao tác này nằm ngoài miền của dụng cụ.', 'This action is outside the instrument range.'],
  open:['Mạch đang hở. Nối công tắc và tụ qua điện trở rồi gạt sang Nạp hoặc Phóng.', 'The circuit is open. Wire the switch and capacitor through the resistor, then select Charge or Discharge.'],
  short:['Đoản mạch hoặc nối tắt điện trở. Giữ công tắc ở Mở và sửa dây nối.', 'A short or a bypass of the resistor is present. Keep the switch open and correct the wiring.'],
  protected:['Chuyển công tắc về Mở trước khi thay dây hoặc đổi dụng cụ.', 'Open the switch before rewiring or changing equipment.'],
  bypass:['Dùng vị trí Phóng để xả tụ qua điện trở. Bàn chặn kết nối đi vòng qua công tắc.', 'Use Discharge to empty the capacitor through the resistor. The bench blocks connections that bypass the switch.'],
  charged:['Xả tụ qua điện trở đến khi điện áp dưới 0,001 V rồi mới thay tụ.', 'Discharge the capacitor through the resistor below 0.001 V before replacing it.'],
  probe:['Đặt que đo vào nút cực dương của tụ để đo điện áp trên tụ.', 'Place the voltmeter probe on the capacitor’s positive node to measure across it.'],
  sampled:['Đã giữ số đọc. Có thể ghi vào sổ tay.', 'Sample held. You can record it in the notebook.'],
  limit:['Đồng hồ đã tới 10τ. Lấy mẫu hoặc gạt công tắc để khảo sát pha tiếp theo.', 'The clock reached 10τ. Take a sample or throw the switch to start the next phase.'],
};
const isObject = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const has = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
const validValue = (value, {min,max,step}) => Number.isFinite(value) && value >= min && value <= max && Number.isInteger((value - min) / step);
const voltage = value => Number.isFinite(value) && value >= 0 && value <= settings.supplyV.max;
const round = (value, digits) => Number(value.toFixed(digits));
const reject = copy => ({message:copy});

function initial() {
  return {
    kit:0, switchMode:'off', quarters:0, startV:0, sampled:false,
    supplyV:6, resistanceOhm:2000, capacitanceUf:1000,
    links:{orange:null, blue:null, probe:null}
  };
}

function circuit(links) {
  const nodes = Object.fromEntries(Object.keys(terminals).map(id => [id,id]));
  for (const id of ['orange','blue']) {
    const target = links[id];
    if (!target) continue;
    const sourceNode = nodes[leads[id].anchor], targetNode = nodes[target];
    for (const item of Object.keys(nodes)) if (nodes[item] === targetNode) nodes[item] = sourceNode;
  }
  const {common, input, output, positive, ground} = nodes;
  const short = input === output || common === ground || positive === ground || common === positive;
  const forward = input === common && output === positive;
  const reverse = output === common && input === positive;
  const bypassSwitch = input === ground && output === positive || output === ground && input === positive;
  return {
    status:short ? 'short' : forward || reverse ? 'ready' : 'open',
    probeValid:links.probe !== null && nodes[links.probe] === positive,
    bypassSwitch
  };
}

function validate(state) {
  if (!isObject(state) || !has(modes,state.switchMode) || !voltage(state.startV) ||
      !Number.isFinite(state.quarters) || state.quarters < 0 || state.quarters > maxQuarters ||
      typeof state.sampled !== 'boolean' || !Object.entries(settings).every(([key,range]) => validValue(state[key],range)) ||
      !isObject(state.links) || Object.keys(state.links).length !== Object.keys(leads).length ||
      !Object.entries(leads).every(([id,lead]) => Object.hasOwn(state.links,id) &&
        (state.links[id] === null || has(terminals,state.links[id]) && state.links[id] !== lead.anchor))) return false;
  if(Object.hasOwn(state,'kit')&&(!Number.isInteger(state.kit)||state.kit<0||state.kit>parts.length))return false;
  if(built(state)<parts.length&&(state.switchMode!=='off'||state.startV||Object.values(state.links).some(Boolean)))return false;
  if(Object.hasOwn(state,'saved')&&(typeof state.saved!=='boolean'||state.saved&&!state.sampled))return false;
  const wiring = circuit(state.links);
  if (wiring.bypassSwitch) return false;
  if (state.switchMode === 'off') return state.quarters === 0 && !state.sampled;
  return wiring.status === 'ready' && (!state.sampled || wiring.probeValid);
}

// The bidirectional LED belongs to the powered current sensor. It samples
// the RC branch without inserting a diode (or a voltage drop) in the loop.
// A shared logarithmic response keeps weak currents visible across R ranges.
export function indicator(currentA){
  const microamps=Math.abs(currentA)*1e6;
  if(microamps<1)return {direction:'off',level:0};
  return {direction:currentA>0?'charge':'discharge',
    level:Math.min(1,Math.log1p(microamps/50)/Math.log1p(12000/50))};
}

function model(state) {
  const resistance = state.resistanceOhm, capacitance = state.capacitanceUf * 1e-6;
  const tau = resistance * capacitance;
  const time = state.quarters * tau / 4;
  if (state.switchMode === 'off') return {tau,time,uc:state.startV,current:0};
  const target = state.switchMode === 'charge' ? state.supplyV : 0;
  const {uc:decay} = capacitor(1,resistance,capacitance,time,'discharge');
  const uc = state.quarters === 0 ? state.startV : target + (state.startV - target) * decay;
  return {tau,time,uc,current:(target - uc) / resistance};
}

// Replay automatic 5τ half-cycles without accumulating a notebook event
// per switch. Beyond 10 turns the remaining transient is below 1e-20 V.
export function cycled(state,turns,firstEnd){
  let s=state;
  const count=Math.min(turns,10+turns%2);
  for(let i=0;i<count;i++){
    const {uc}=model({...s,quarters:i?20:firstEnd});
    s={...s,switchMode:s.switchMode==='charge'?'discharge':'charge',startV:uc,quarters:0};
  }
  return s;
}
function transition(state, action) {
  if (!validate(state) || !isObject(action)) return reject(message.invalid);
  if(action.type==='clear')return {state:initial()};
  if(built(state)<parts.length){
    const i=built(state);
    if(action.type==='fit'&&action.part===parts[i])return {state:{...state,kit:i+1}};
    return reject(['Hãy lắp '+labels[i][0].toLowerCase()+' vào vị trí đánh dấu.','Fit the '+labels[i][1].toLowerCase()+' in the marked position.']);
  }
  switch (action.type) {
    case 'reset':
      return {state:{...state,quarters:0,startV:0,switchMode:'off',sampled:false}};
    case 'resume':
    case 'time': {
      if(state.switchMode==='off')return reject(message.open);
      const {quarters}=action;
      if(!Number.isFinite(quarters)||quarters<0||quarters>maxQuarters)return reject(message.invalid);
      const {turns=0,firstEnd=20}=action;
      if(!Number.isSafeInteger(turns)||turns<0||!Number.isFinite(firstEnd)||firstEnd<20||firstEnd>40)return reject(message.invalid);
      const current=cycled(state,turns,firstEnd);
      return {state:{...current,quarters,sampled:action.type==='time'&&circuit(state.links).probeValid}};
    }
    case 'connect': {
      const {lead,terminal} = action;
      if (state.switchMode !== 'off') return reject(message.protected);
      if (!has(leads,lead) || terminal !== null && (!has(terminals,terminal) || leads[lead].anchor === terminal)) return reject(message.invalid);
      const links = {...state.links,[lead]:terminal};
      if (circuit(links).bypassSwitch) return reject(message.bypass);
      return {state:{...state,links}};
    }
    case 'switch': {
      if (!has(modes,action.mode)) return reject(message.invalid);
      if (action.mode === state.switchMode) return {state};
      if (action.mode !== 'off') {
        const {status} = circuit(state.links);
        if (status !== 'ready') return reject(message[status]);
      }
      return {state:{...state,startV:model(state).uc,quarters:0,switchMode:action.mode,sampled:false}};
    }
    case 'setting': {
      const {key,value} = action;
      if (state.switchMode !== 'off') return reject(message.protected);
      if (!has(settings,key) || !validValue(value,settings[key])) return reject(message.invalid);
      if (key === 'capacitanceUf' && value !== state.capacitanceUf) {
        if (state.startV >= .001) return reject(message.charged);
        return {state:{...state,capacitanceUf:value,startV:0}};
      }
      return {state:{...state,[key]:value}};
    }
    case 'step': {
      if (state.switchMode === 'off') return reject(message.open);
      if (state.quarters === maxQuarters) return reject(message.limit);
      if (![1,4].includes(action.quarters)) return reject(message.invalid);
      return {state:{...state,quarters:Math.min(maxQuarters,state.quarters + action.quarters),sampled:false}};
    }
    case 'sample':
      if (state.switchMode === 'off') return reject(message.open);
      if (!circuit(state.links).probeValid) return reject(message.probe);
      return {state:{...state,sampled:true},message:message.sampled};
    default:
      return reject(message.invalid);
  }
}

function apply(state,action){
  const result=transition(state,action);
  if(result.state&&result.state!==state&&result.state.saved)result.state.saved=false;
  return result;
}
function measure(state) {
  if (!validate(state) || !state.sampled) return null;
  const {time,uc,current} = model(state);
  return {
    timeS:round(time,5), voltageV:round(uc,3), currentMa:round(current * 1000,3),
    energyMj:round(.5 * state.capacitanceUf * 1e-3 * uc ** 2,3),
    supplyV:state.supplyV, resistanceOhm:state.resistanceOhm, capacitanceUf:state.capacitanceUf,
    mode:state.switchMode === 'charge' ? 1 : -1
  };
}

const columns = [
  {key:'timeS',label:['Thời gian từ lúc gạt','Time since switching'],unit:'s'},
  {key:'voltageV',label:['Điện áp tụ Uc','Capacitor voltage Uc'],unit:'V'},
  {key:'currentMa',label:['Dòng điện I','Current I'],unit:'mA'},
  {key:'energyMj',label:['Năng lượng tụ','Stored energy'],unit:'mJ'},
  {key:'supplyV',label:['Điện áp nguồn','Supply voltage'],unit:'V'},
  {key:'resistanceOhm',label:['Điện trở R','Resistance R'],unit:'Ω'},
  {key:'capacitanceUf',label:['Điện dung C','Capacitance C'],unit:'µF'},
  {key:'mode',label:['Pha (+1 nạp, −1 phóng)','Phase (+1 charge, −1 discharge)'],unit:''},
];

export {terminals,leads,modes,settings,message,circuit,model};
export const rc = {
  id:'capacitor',
  name:['Nạp và phóng tụ điện','Capacitor charging and discharging'],
  prompt:['Nối công tắc với tụ qua điện trở, cắm que đo và theo dõi điện áp khi gạt công tắc.',
    'Wire the switch to the capacitor through the resistor, connect the probe, and watch the voltage after throwing the switch.'],
  task:['Ghi Uc tại 0, τ, 2τ và 3τ khi nạp. Gạt sang Phóng, so sánh số đọc ngay lúc gạt với số đo trước đó, rồi lặp lại khi đổi R hoặc C.',
    'Record Uc at 0, τ, 2τ and 3τ while charging. Switch to Discharge, compare the immediate reading with the previous value, then repeat with a different R or C.'],
  limitations:['Mạch RC lí tưởng, vôn kế có trở kháng vô hạn, nguồn và công tắc lí tưởng. Vôn kế đọc đến 0,001 V. Dòng điện dương đi vào cực dương tụ. LED hai màu do cảm biến dòng lí tưởng có nguồn riêng điều khiển, không làm thay đổi RC. Độ sáng minh họa theo độ lớn dòng điện, đèn tắt dưới 1 µA. Đèn tắt không có nghĩa là tụ đã hết điện.',
    'Ideal RC circuit with an infinite-impedance voltmeter and ideal source and switch. Voltage resolution is 0.001 V. Positive current enters the capacitor’s positive terminal. A separately powered ideal current sensor drives the two-colour LED without loading the RC circuit. Brightness illustrates current magnitude. Below 1 µA the LED is dark even if the capacitor still holds charge.'],
  columns,initial,validate,apply,measure,preview:state=>({...model(state),probeValid:circuit(state.links).probeValid}),
  afterRecord:state=>({...state,saved:true}),
  canRecord:state=>state.sampled&&!state.saved,
  validateReading(state,values) {
    const actual = measure(state);
    return Boolean(actual && isObject(values) && Object.keys(values).length === columns.length &&
      columns.every(({key}) => actual[key] === values[key]));
  },
};
