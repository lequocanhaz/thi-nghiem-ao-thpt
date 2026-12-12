import {RGAS} from '../physics.js?v=17';

const amountMol = .2;
const startVolumeL = 1;
const gamma = 5/3;
const links = ['open','hot','cold','insulated'];
const strokes = [
  {link:'hot',direction:'expand',name:['Giãn đẳng nhiệt ở Tₙ','Hot isothermal expansion']},
  {link:'insulated',direction:'expand',name:['Giãn đoạn nhiệt đến Tₗ','Adiabatic expansion to the cold temperature']},
  {link:'cold',direction:'compress',name:['Nén đẳng nhiệt ở Tₗ','Cold isothermal compression']},
  {link:'insulated',direction:'compress',name:['Nén đoạn nhiệt đến Tₙ','Adiabatic compression to Tₕ']},
];
const directions = ['expand','compress'];
const fields = {
  hotK:{min:400,max:1000,step:10,label:['Nguồn nóng Tₙ','Hot reservoir Tₕ'],unit:'K'},
  coldK:{min:200,max:350,step:10,label:['Nguồn lạnh Tₗ','Cold reservoir T꜀'],unit:'K'},
  heatInJ:{min:100,max:1000,step:20,label:['Nhiệt lượng nhận Qₙ','Heat input Qₕ'],unit:'J'}
};
const fixtures = ['piston','gauges'];
const fixtureLabels = {
  piston:['Pít-tông','Piston'],
  gauges:['Cảm biến p và V','p and V sensors']
};
const linkLabels = {
  open:['Tháo áo tiếp xúc','Remove the jacket'],
  hot:['Gắn nguồn nóng','Attach hot reservoir'],
  cold:['Gắn nguồn lạnh','Attach cold reservoir'],
  insulated:['Gắn áo cách nhiệt','Fit insulation']
};
const gates = {
  invalid:['Thao tác không phù hợp với bàn đo.','That action is unavailable on this bench.'],
  fit:['Lắp pít-tông vào xi lanh trước khi dịch chuyển.','Fit the piston before moving it.'],
  gauges:['Lắp cảm biến để theo dõi áp suất và thể tích.','Fit the sensors to track pressure and volume.'],
  setup:['Mở lượt chu trình mới trước khi đổi tải nhiệt hoặc tháo dụng cụ.','Begin a new cycle before changing the heat settings or removing equipment.'],
  hot:['Đặt xi lanh tiếp xúc nguồn nóng để giữ nhiệt độ cao không đổi.','Connect the hot reservoir to keep the high temperature constant.'],
  cold:['Đặt xi lanh tiếp xúc nguồn lạnh để giữ nhiệt độ thấp không đổi.','Connect the cold reservoir to keep the low temperature constant.'],
  insulated:['Gắn áo cách nhiệt để chặn trao đổi nhiệt trong hành trình đoạn nhiệt.','Fit the insulating jacket to stop heat exchange during the adiabatic stroke.'],
  expand:['Kéo pít-tông ra để khí giãn trong hành trình này.','Pull the piston out to expand the gas on this stroke.'],
  compress:['Đẩy pít-tông vào để nén khí trong hành trình này.','Push the piston in to compress the gas on this stroke.'],
  incomplete:['Hoàn thành cả bốn hành trình để đo công và hiệu suất của chu trình.','Complete all four strokes to measure the cycle’s work and efficiency.'],
  complete:['Pít-tông đã về trạng thái đầu. Chốt số đo hoặc mở chu trình mới.','The piston has returned to its initial state. Read the cycle or begin another.'],
  sampled:['Đã chốt công, nhiệt thải và hiệu suất. Có thể ghi vào sổ tay.','Work, rejected heat and efficiency are held. Record them in the notebook.'],
  placePiston:['Đưa đĩa pít-tông vào đầu xi lanh.','Insert the piston head into the cylinder opening.'],
  placeGauges:['Đưa cảm biến tới cổng trên xi lanh.','Place the sensors on the cylinder port.'],
  placeJacket:['Đưa áo đến vòng tiếp xúc quanh xi lanh.','Place the jacket on the cylinder’s contact collar.'],
};
const plain = value => !!value && Object.getPrototypeOf(value) === Object.prototype;
const stateKeys = [...Object.keys(fields),...fixtures,'link','step','sampled'];
const round = (value,digits) => Number(value.toFixed(digits));

function initial() {
  return {hotK:600,coldK:300,heatInJ:500,piston:false,gauges:false,link:'open',step:0,sampled:false};
}

function inField(key,value) {
  if (!Object.hasOwn(fields,key)) return false;
  const {min,max,step}=fields[key];
  return Number.isInteger(value) && value>=min && value<=max && (value-min)%step===0;
}

export function validateCarnot(state) {
  return plain(state) && Object.keys(state).length===stateKeys.length && stateKeys.every(key=>Object.hasOwn(state,key))
    && Object.keys(fields).every(key=>inField(key,state[key]))
    && fixtures.every(key=>typeof state[key]==='boolean')
    && links.includes(state.link) && (state.piston || state.link==='open')
    && Number.isInteger(state.step) && state.step>=0 && state.step<=strokes.length
    && (!state.step || state.piston && state.gauges)
    && (state.step!==strokes.length || state.link==='insulated')
    && typeof state.sampled==='boolean' && (!state.sampled || state.step===strokes.length);
}

const point = (temperatureK,volumeL) => ({
  temperatureK,volumeL,pressureKPa:amountMol*RGAS*temperatureK/volumeL
});

export function observeCarnot(state) {
  const {hotK,coldK,heatInJ,step}=state;
  const thermalRatio=coldK/hotK;
  const hotExpansion=Math.exp(heatInJ/(amountMol*RGAS*hotK));
  const adiabaticExpansion=(hotK/coldK)**(1/(gamma-1));
  const A=point(hotK,startVolumeL);
  const B=point(hotK,A.volumeL*hotExpansion);
  const C=point(coldK,B.volumeL*adiabaticExpansion);
  const D=point(coldK,A.volumeL*adiabaticExpansion);
  const corners=[A,B,C,D,A];
  const heatOutJ=heatInJ*thermalRatio;
  return {
    corners,current:corners[step],next:strokes[step]??null,thermalRatio,heatOutJ,
    workJ:heatInJ-heatOutJ,efficiencyPercent:100*(1-thermalRatio)
  };
}

export function traceCarnot(state,segments=20) {
  const {corners}=observeCarnot(state);
  return strokes.map(({link},index)=>{
    const from=corners[index],to=corners[index+1];
    return Array.from({length:segments+1},(_,step)=>{
      const volumeL=from.volumeL*(to.volumeL/from.volumeL)**(step/segments);
      const temperatureK=link==='insulated' ? from.temperatureK*(from.volumeL/volumeL)**(gamma-1) : from.temperatureK;
      return point(temperatureK,volumeL);
    });
  });
}

export function applyCarnot(state, action) {
  const reject = key => ({message:gates[key]});
  if (!validateCarnot(state) || !plain(action)) return reject('invalid');
  const update = patch => ({state:{...state,...patch,sampled:false}});
  const {type,key,value,part,link,direction}=action;
  switch(type){
    case 'setting':
      if (!inField(key,value)) return reject('invalid');
      if (state.step) return reject('setup');
      return update({[key]:value});
    case 'fit':
      if (!fixtures.includes(part)) return reject('invalid');
      if (state.step) return reject('setup');
      return update({[part]:!state[part],link:part==='piston' && state.piston?'open':state.link});
    case 'link':
      if (!links.includes(link)) return reject('invalid');
      if (!state.piston) return reject('fit');
      if (state.step===strokes.length) return reject('complete');
      return update({link});
    case 'stroke': {
      if (!directions.includes(direction)) return reject('invalid');
      if (!state.piston) return reject('fit');
      if (!state.gauges) return reject('gauges');
      const stroke=strokes[state.step];
      if (!stroke) return reject('complete');
      if (state.link!==stroke.link) return reject(stroke.link);
      if (direction!==stroke.direction) return reject(stroke.direction);
      const changed=update({step:state.step+1});
      return changed.state.step===strokes.length ? {...changed,message:gates.complete} : changed;
    }
    case 'sample':
      return state.step===strokes.length
        ? {state:{...state,sampled:true},message:gates.sampled}
        : reject('incomplete');
    case 'cycle-reset':
      return update({step:0,link:'open'});
    case 'placement':
      return reject(part==='piston'?'placePiston':part==='gauges'?'placeGauges':'placeJacket');
    default:
      return reject('invalid');
  }
}

export function measureCarnot(state) {
  if (!validateCarnot(state) || !state.sampled) return null;
  const {thermalRatio,heatOutJ,workJ,efficiencyPercent,corners}=observeCarnot(state);
  return {
    thermalRatio:round(thermalRatio,6),efficiencyPercent:round(efficiencyPercent,2),
    hotK:state.hotK,coldK:state.coldK,heatInJ:state.heatInJ,heatOutJ:round(heatOutJ,2),workJ:round(workJ,2),
    maxVolumeL:round(corners[2].volumeL,3),finalVolumeL:round(corners[4].volumeL,3)
  };
}

const column=(key,label,unit='')=>({key,label,unit});
const columns=[
  column('thermalRatio',['Tỉ số Tₗ/Tₙ','Temperature ratio T꜀/Tₕ']),
  column('efficiencyPercent',['Hiệu suất giới hạn','Efficiency limit'],'%'),
  column('hotK',fields.hotK.label,'K'),column('coldK',fields.coldK.label,'K'),
  column('heatInJ',fields.heatInJ.label,'J'),column('heatOutJ',['Nhiệt thải Qₗ','Rejected heat Q꜀'],'J'),
  column('workJ',['Công ròng W','Net work W'],'J'),column('maxVolumeL',['Thể tích lớn nhất','Maximum volume'],'L'),
  column('finalVolumeL',['Thể tích cuối','Final volume'],'L'),
];

const palette=['#cf5539','#266f9e','#208c77','#7259a0'];
function drawCycle(canvas, state) {
  const ctx=canvas.getContext('2d');
  const {width,height}=canvas;
  const left=56,top=22,right=12,bottom=35;
  const trace=traceCarnot(state);
  const {current,corners}=observeCarnot(state);
  const maximumVolume=corners[2].volumeL*1.06;
  const maximumPressure=corners[0].pressureKPa*1.08;
  const x=value=>left+value/maximumVolume*(width-left-right);
  const y=value=>height-bottom-value/maximumPressure*(height-top-bottom);
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle='#f8fbfd';
  ctx.fillRect(0,0,width,height);
  ctx.font='13px system-ui';
  ctx.fillStyle='#23445c';
  ctx.fillText('p (kPa)',6,15);
  ctx.fillText('V (L)',width-39,height-8);
  for(let i=0;i<=4;i++){
    const fraction=i/4;
    const sx=x(fraction*maximumVolume),sy=y(fraction*maximumPressure);
    ctx.beginPath();
    ctx.strokeStyle='#cfdae3';
    ctx.moveTo(sx,y(0));ctx.lineTo(sx,y(maximumPressure));
    ctx.moveTo(x(0),sy);ctx.lineTo(x(maximumVolume),sy);
    ctx.stroke();
    ctx.fillText(String(round(fraction*maximumVolume,1)),sx-10,height-18);
    if(i)ctx.fillText(String(round(fraction*maximumPressure,0)),6,sy+4);
  }
  for(const [index,stroke] of trace.entries()){
    const complete=index<state.step;
    ctx.beginPath();
    ctx.setLineDash(complete?[]:[4,4]);
    ctx.strokeStyle=complete?palette[index]:'#9db3c2';
    ctx.lineWidth=complete?3:1;
    for(const [i,point] of stroke.entries()){
      ctx[i?'lineTo':'moveTo'](x(point.volumeL),y(point.pressureKPa));
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle='#19384c';
  corners.slice(0,4).forEach(({volumeL,pressureKPa},index)=>ctx.fillText('ABCD'[index],x(volumeL)+5,y(pressureKPa)-5));
  if(state.piston&&state.gauges){
    ctx.beginPath();
    ctx.arc(x(current.volumeL),y(current.pressureKPa),4.5,0,Math.PI*2);
    ctx.fill();
  }
}

function mount(host,{getState,dispatch,t}) {
  const controller=new AbortController();
  const listen={signal:controller.signal};
  const button=(type,label,value='')=>'<button type="button" data-carnot-action="'+type+'" data-value="'+value+'">'+t(label)+'</button>';
  const read=(key,label)=>'<div><dt>'+label+'</dt><dd data-carnot-value="'+key+'">—</dd></div>';
  const inputs=Object.entries(fields).map(([key,{min,max,step,label,unit}])=>
    '<label>'+t(label)+' ('+unit+')<input type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="'+step+'" data-carnot-field="'+key+'"></label>').join('');
  host.innerHTML='<div class="carnot-bench"><div class="carnot-section" data-carnot-stage aria-hidden="true">'+
      '<div class="carnot-cylinder"><div class="carnot-gas"></div><div class="carnot-piston"></div></div><div class="carnot-collar"></div></div>'+
    '<div class="carnot-live"><dl>'+read('temperature','T')+read('volume','V')+read('pressure','p')+'</dl>'+
      '<p data-carnot-progress role="status"></p></div>'+
    '<div class="carnot-tools">'+fixtures.map(key=>button('fit',fixtureLabels[key],key)).join('')+'</div>'+
    '<div class="carnot-tools">'+links.map(link=>button('link',linkLabels[link],link)).join('')+'</div>'+
    '<div class="carnot-tools">'+button('stroke',['Kéo pít-tông (→)','Pull piston (→)'],'expand')+
      button('stroke',['Đẩy pít-tông (←)','Push piston (←)'],'compress')+button('sample',['Chốt số đo','Read cycle'])+
      button('cycle-reset',['Làm chu trình mới','Start new cycle'])+'</div>'+
    '<div class="carnot-fields">'+inputs+'</div><figure class="carnot-plot"><figcaption>'+
      t(['Đồ thị p–V của chu trình','Cycle p–V diagram'])+'</figcaption><canvas width="460" height="220" aria-hidden="true"></canvas>'+
      '<ol class="carnot-corners" aria-label="'+t(['Các trạng thái đã đo','Measured states'])+'"></ol></figure></div>';
  const find=selector=>host.querySelector(selector);
  const stage=find('[data-carnot-stage]'),progress=find('[data-carnot-progress]');
  const plot=find('canvas'), corners=find('.carnot-corners');
  const settings=[...host.querySelectorAll('[data-carnot-field]')];
  const setup=[...host.querySelectorAll('[data-carnot-action=link], [data-carnot-action=fit]')];
  const fmt=(number,digits)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  }).format(number);
  function paint(state) {
    const observations=observeCarnot(state);
    const {current}=observations;
    stage.dataset.piston=String(state.piston);
    stage.dataset.link=state.link;
    stage.style.setProperty('--carnot-volume',(21+61*Math.log(current.volumeL)/Math.log(Math.max(1.2,observations.corners[2].volumeL)))+'%');
    for(const [key,value,unit,digits] of [
      ['temperature',current.temperatureK,'K',0],['volume',current.volumeL,'L',3],['pressure',current.pressureKPa,'kPa',2]
    ])find('[data-carnot-value='+key+']').textContent=state.gauges&&state.piston?fmt(value,digits)+' '+unit:'—';
    progress.textContent=state.step+'/4 · '+t(observations.next?.name??gates.complete);
    for(const element of settings)element.value=state[element.dataset.carnotField];
    for(const element of setup)element.setAttribute('aria-pressed',String(
      element.dataset.carnotAction==='fit'?state[element.dataset.value]:state.link===element.dataset.value
    ));
    drawCycle(plot,state);
    corners.textContent='';
    if(state.gauges&&state.piston)observations.corners.slice(0,state.step+1).forEach(({volumeL,pressureKPa},index)=>{
      const piece=host.ownerDocument.createElement('li');
      piece.textContent='ABCDA'[index]+' · '+fmt(volumeL,3)+' L · '+fmt(pressureKPa,2)+' kPa';
      corners.append(piece);
    });
  }
  host.addEventListener('click',event=>{
    const item=event.target.closest('[data-carnot-action]');
    if (!item) return;
    const {carnotAction:type,value}=item.dataset;
    dispatch({type,...(type==='fit'?{part:value}:type==='link'?{link:value}:type==='stroke'?{direction:value}:{})});
  },listen);
  host.addEventListener('change',event=>{
    const {carnotField:key}=event.target.dataset;
    if(!key)return;
    if(!dispatch({type:'setting',key,value:Number(event.target.value)}))paint(getState());
  },listen);
  paint(getState());
  return {paint,destroy:()=>controller.abort()};
}

export const practice={
  id:'carnot',
  name:['Giới hạn hiệu suất động cơ nhiệt','The efficiency limit of a heat engine'],
  prompt:['Lắp pít-tông và cảm biến. Lần lượt đổi tiếp xúc nhiệt và kéo hoặc đẩy pít-tông qua bốn hành trình của chu trình.',
    'Fit the piston and sensors. Change the thermal contacts and pull or push the piston through all four strokes.'],
  task:['Giữ nguồn nóng ở 600 K. Đo η và Qₗ khi nguồn lạnh ở 300 K, rồi lặp ở một nhiệt độ nguồn lạnh khác. Đối chiếu diện tích vòng kín trên đồ thị p–V với dấu của công.',
    'Keep the hot reservoir at 600 K. Measure efficiency and rejected heat with a 300 K cold reservoir, then repeat at another cold temperature. Compare the p–V loop orientation with the sign of work.'],
  limitations:['Khí lí tưởng đơn nguyên tử, 0,20 mol, bắt đầu ở 1,000 L tại nhiệt độ nguồn nóng. Các hành trình thuận nghịch. Pít-tông dùng thang logarit để thể hiện hết hành trình, đồ thị p–V dùng thang tuyến tính. Áp suất chia 0,01 kPa, thể tích chia 0,001 L và nhiệt lượng chia 0,01 J.',
    'An ideal monatomic gas, 0.20 mol, starts at 1.000 L and the hot reservoir temperature. All strokes are reversible. The piston uses a logarithmic scale to fit the full travel, and the p–V plot uses linear axes. Pressure, volume and heat display to 0.01 kPa, 0.001 L and 0.01 J.'],
  initial,validate:validateCarnot,apply:applyCarnot,measure:measureCarnot,columns,mount,
  validateReading(state,values) {
    const expected=measureCarnot(state);
    return expected!==null && columns.every(({key})=>values[key]===expected[key]);
  }
};
