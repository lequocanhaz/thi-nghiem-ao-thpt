import {capacitor} from '../physics.js?v=17';

export const parts=['selector','resistor','capacitor','meter'];
export const labels=[['Công tắc K','Switch K'],['Điện trở R','Resistor R'],['Tụ điện C','Capacitor C'],['Vôn kế','Voltmeter']];
export const built=s=>s.kit??parts.length; // pre-v157 notebooks already had the components installed
export const maxQuarters = 40;
const terminals = {
  anode: ['Chân dương LED','LED anode'],
  cathode: ['Chân âm LED','LED cathode'],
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
  red: {anchor:'drain', tone:'#cd2836', label:['Dây đỏ từ tiếp điểm phóng D', 'Red lead from discharge contact D']},
  black: {anchor:'ground', tone:'#172635', label:['Dây đen từ C−', 'Black return from C−']},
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
  incomplete:['Nhánh phóng hở. Chọn Mở rồi nối dây đỏ D vào LED+ và dây đen C− vào LED−.', 'Open discharge path. Select Open, then wire red D to LED+ and black C− to LED−.'],
  reversed:['LED ngược cực. Chọn Mở, chuyển dây đỏ D sang LED+ và dây đen C− sang LED−.', 'Reversed LED. Select Open, then move red D to LED+ and black C− to LED−.'],
  bridged:['Hai dây đang chung một chân LED. Chuyển dây đỏ vào LED+ và dây đen vào LED−.', 'Both leads share one LED pin. Move red to LED+ and black to LED−.'],
  wrongPort:['Cọc không phù hợp. Nối dây đỏ D vào LED+ và dây đen C− vào LED−. Muốn chỉ xả qua R, nối D vào C−.', 'Wrong socket. Connect red D to LED+ and black C− to LED−. Connect D to C− for R only.'],
  charged:['Để thay tụ, nối dây đỏ D vào C−, chọn Phóng qua R đến 10τ rồi chọn Mở.', 'To change C, wire red D to C−, select Discharge and 10τ, then select Open.'],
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
    links:{orange:null, blue:null, probe:null, red:null, black:null}
  };
}

// Archived RC notebooks have a fixed return on the discharge throw.
// Show it as a removable D–C− jumper without rewriting recorded states.
export function wiring(links){
  return Object.hasOwn(links,'red')?links:{...links,red:'ground',black:null};
}
export function portAllowed(lead,terminal){
  if(!has(leads,lead)||!has(terminals,terminal)||leads[lead].anchor===terminal)return false;
  if(lead==='red'&&terminal==='ground')return true;
  return (lead==='red'||lead==='black')===(terminal==='anode'||terminal==='cathode');
}
export function dischargePath(links){
  const {red,black}=wiring(links);
  if(red==='ground')return 'resistor';
  if(!red||!black)return 'incomplete';
  if(red===black)return 'bridged';
  return red==='anode'?'led':'reversed';
}
export const pathError=links=>message[dischargePath(links)];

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
      !isObject(state.links))return false;
  const legacy=!Object.hasOwn(state.links,'red')&&!Object.hasOwn(state.links,'black');
  const keys=Object.keys(state.links);
  if(keys.length!==(legacy?3:5)||!keys.every(id=>has(leads,id)&&
    (state.links[id]===null||portAllowed(id,state.links[id]))))return false;
  if(state.switchMode==='discharge'&&pathError(state.links))return false;
  if(Object.hasOwn(state,'kit')&&(!Number.isInteger(state.kit)||state.kit<0||state.kit>parts.length))return false;
  if(built(state)<parts.length&&(state.switchMode!=='off'||state.startV||Object.values(state.links).some(Boolean)))return false;
  if(Object.hasOwn(state,'saved')&&(typeof state.saved!=='boolean'||state.saved&&!state.sampled))return false;
  const wiring = circuit(state.links);
  if (wiring.bypassSwitch) return false;
  if (state.switchMode === 'off') return state.quarters === 0 && !state.sampled;
  return wiring.status === 'ready' && (!state.sampled || wiring.probeValid);
}

// Red LED in series with R on the discharge throw. Constant forward drop
// approximation. Below Vf the ideal diode blocks and the capacitor holds.
export const forwardV=1.9;
export function indicator(ledA){
  const ma=ledA*1000;
  if(ma<.001)return {direction:'off',level:0};
  return {direction:'discharge',level:Math.min(1,Math.sqrt(ma/(ma+1)*1.099))};
}

function model(state) {
  const resistance=state.resistanceOhm, capacitance=state.capacitanceUf*1e-6;
  const tau=resistance*capacitance, time=state.quarters*tau/4;
  const led=state.switchMode==='discharge'&&dischargePath(state.links)==='led';
  if(state.switchMode==='off'||(state.switchMode==='discharge'&&pathError(state.links)))
    return {tau,time,uc:state.startV,current:0,ledA:0};
  const target=state.switchMode==='charge'?state.supplyV:led?Math.min(state.startV,forwardV):0;
  const {uc:decay} = capacitor(1,resistance,capacitance,time,'discharge');
  const uc = state.quarters === 0 ? state.startV : target + (state.startV - target) * decay;
  const current=(target-uc)/resistance;
  return {tau,time,uc,current,ledA:led?Math.max(0,-current):0};
}

// Replay automatic 5τ half-cycles without accumulating a notebook event
// per switch. Even when the diode blocks, each charge half-cycle reduces
// the initial-voltage error by at least exp(-5). Keep the parity.
export function cycled(state,turns,firstEnd){
  let s=state;
  const count=Math.min(turns,20+turns%2);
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
      if(turns&&pathError(state.links))return reject(pathError(state.links));
      const current=cycled(state,turns,firstEnd);
      return {state:{...current,quarters,sampled:action.type==='time'&&circuit(state.links).probeValid}};
    }
    case 'connect': {
      const {lead,terminal} = action;
      if (state.switchMode !== 'off') return reject(message.protected);
      if(!has(leads,lead))return reject(message.invalid);
      if(terminal!==null&&!portAllowed(lead,terminal))return reject(message.wrongPort);
      const links={...wiring(state.links),[lead]:terminal};
      if (circuit(links).bypassSwitch) return reject(message.bypass);
      return {state:{...state,links}};
    }
    case 'switch': {
      if (!has(modes,action.mode)) return reject(message.invalid);
      if (action.mode === state.switchMode) return {state};
      if (action.mode !== 'off') {
        const {status} = circuit(state.links);
        if (status !== 'ready') return reject(message[status]);
        if(action.mode==='discharge'&&pathError(state.links))return reject(pathError(state.links));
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
    mode:state.switchMode==='charge'?1:dischargePath(state.links)==='led'?-2:-1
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
  {key:'mode',label:['Pha (+1 nạp, −1 xả R, −2 xả R và LED)','Phase (+1 charge, −1 R, −2 R and LED)'],unit:''},
];

export {terminals,leads,modes,settings,message,circuit,model};
export const rc = {
  id:'capacitor',
  name:['Nạp và phóng tụ điện','Capacitor charging and discharging'],
  prompt:['Nối dây vào hai chân LED, nạp tụ rồi quan sát độ sáng khi tụ phóng điện qua điện trở và LED.',
    'Wire both LED pins, charge the capacitor and watch the LED fade as the capacitor discharges through the resistor and LED.'],
  task:['Nạp đến 3τ, chọn Phóng rồi ghi Uc và I tại 0, τ và 3τ. So sánh độ sáng với độ lớn dòng điện. Thử nối D vào C− để so sánh với khi chỉ xả qua R.',
    'Charge to 3τ, discharge and record Uc and I at 0, τ and 3τ. Compare brightness with current magnitude. Wire D to C− and repeat with R alone.'],
  limitations:['LED đỏ có điện áp thuận xấp xỉ 1,9 V. Mô hình bỏ qua dòng rò, điện trở trong và sự thay đổi điện áp thuận theo dòng. Độ sáng minh họa theo dòng qua LED, tắt dưới 1 µA. Tụ vẫn có thể còn điện khi đèn tắt. Vôn kế lí tưởng, độ chia 0,001 V. I dương khi đi vào cực dương tụ.',
    'The red LED uses a constant 1.9 V drop. Leakage, internal resistance and variation of forward voltage with current are neglected. Brightness follows LED current and goes dark below 1 µA. Charge can remain. The ideal voltmeter resolves 0.001 V. Positive current enters C+.'],
  columns,initial,validate,apply,measure,preview:state=>({...model(state),probeValid:circuit(state.links).probeValid}),
  afterRecord:state=>({...state,saved:true}),
  canRecord:state=>state.sampled&&!state.saved,
  validateReading(state,values) {
    const actual = measure(state);
    return Boolean(actual && isObject(values) && Object.keys(values).length === columns.length &&
      columns.every(({key}) => actual[key] === values[key]));
  },
};
