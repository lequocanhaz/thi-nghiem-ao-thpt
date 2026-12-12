import {RGAS} from '../physics.js?v=17';

const amountMol=.1, largeVolumeL=3, roomK=300;
const field=(label,min,max,initial,step,unit='')=>({label,min,max,initial,step,unit});
const compression=field(['Tỉ số nén','Compression ratio'],2,12,8,.5);
const adiabaticIn={link:'insulated',direction:'compress',kind:'adiabatic',label:['Nén đoạn nhiệt','Adiabatic compression']};
const adiabaticOut={link:'insulated',direction:'expand',kind:'adiabatic',label:['Giãn đoạn nhiệt','Adiabatic expansion']};
const fixedHot={link:'hot',direction:'transfer',kind:'isochoric',label:['Cấp nhiệt đẳng tích','Isochoric heat input']};
const fixedCool={link:'cold',direction:'transfer',kind:'isochoric',label:['Thải nhiệt đẳng tích','Isochoric heat rejection']};
const config={
  otto_cycle:{
    label:['Chu trình Otto lí tưởng','Ideal Otto cycle'],
    inputs:{compression,peakK:field(['Nhiệt độ đỉnh','Peak temperature'],900,2000,1500,50,'K')},
    gamma:1.4,strokes:[adiabaticIn,fixedHot,adiabaticOut,fixedCool],
    facilities:['insulated','hot','cold'],
    task:['Giữ nhiệt độ đỉnh cố định. Thay tỉ số nén, đối chiếu nhiệt độ cuối nén và công ròng.',
      'Keep the peak temperature fixed. Change the compression ratio and compare the temperature after compression and the net work.']
  },
  diesel_cycle:{
    label:['Chu trình Diesel và tỉ số cắt','Diesel cycle and cutoff ratio'],
    inputs:{
      cutoff:field(['Tỉ số cắt thể tích','Cutoff volume ratio'],1.1,3,2,.1),
      compression:field(['Tỉ số nén','Compression ratio'],5,20,12,.5)
    },
    gamma:1.4,strokes:[
      adiabaticIn,{link:'hot',direction:'expand',kind:'isobaric',label:['Cấp nhiệt đẳng áp','Isobaric heat input']},
      adiabaticOut,fixedCool
    ],
    facilities:['insulated','hot','cold'],
    task:['Giữ tỉ số nén cố định. Thay tỉ số cắt, kiểm tra áp suất trong lúc cấp nhiệt và sự thay đổi hiệu suất.',
      'Keep the compression ratio fixed. Change the cutoff ratio, check the pressure during heating, and compare efficiencies.']
  },
  stirling_regenerator:{
    label:['Chu trình Stirling và bộ hồi nhiệt','Stirling cycle with a regenerator'],
    inputs:{
      regeneration:field(['Hiệu quả hồi nhiệt','Regenerator effectiveness'],0,100,80,5,'%'),
      hotK:field(['Nhiệt độ nguồn nóng','Hot reservoir temperature'],400,900,600,20,'K'),
      coldK:field(['Nhiệt độ nguồn lạnh','Cold reservoir temperature'],250,350,300,10,'K'),
      ratio:field(['Tỉ số thể tích','Volume ratio'],1.2,4,2,.1)
    },
    gamma:5/3,strokes:[
      {link:'hot',direction:'expand',kind:'isothermal',label:['Giãn đẳng nhiệt nóng','Hot isothermal expansion']},
      {link:'regenerator',direction:'transfer',kind:'regenerative',label:['Làm nguội và tích nhiệt','Cool gas and store heat']},
      {link:'cold',direction:'compress',kind:'isothermal',label:['Nén đẳng nhiệt lạnh','Cold isothermal compression']},
      {link:'regenerator',direction:'transfer',kind:'regenerative',label:['Trả nhiệt cho khí','Return stored heat to the gas']}
    ],
    facilities:['hot','cold','regenerator'],
    task:['Giữ hai nhiệt độ và tỉ số thể tích cố định. So sánh hồi nhiệt 0% và 100% để kiểm tra công và nhiệt cấp bù.',
      'Keep both reservoir temperatures and the volume ratio fixed. Compare 0% and 100% regeneration to check work and supplemental heat.']
  },
};
export const engineLinks={
  none:['Ngắt tiếp xúc nhiệt','Disconnect thermal contact'],
  insulated:['Áo cách nhiệt','Insulating jacket'],
  hot:['Nguồn nóng','Heater'],
  cold:['Nguồn lạnh','Cooler'],
  regenerator:['Bộ hồi nhiệt','Regenerator']
};
export const engineControl={
  piston:['Pít-tông','Piston'],probes:['Cảm biến p–V–T','p–V–T sensors'],
  lock:['Chốt thể tích','Volume lock'],load:['Tải giữ áp suất','Constant-pressure load'],
  transfer:['Trao đổi nhiệt','Transfer heat'],compress:['Đẩy pít-tông','Push piston'],
  expand:['Kéo pít-tông','Pull piston'],
  sample:['Đọc chu trình','Read cycle'],reset:['Đặt lại chu trình','Reset cycle']
};
const feedback={
  invalid:['Thao tác hoặc giá trị nằm ngoài miền của bàn.','The action or value is outside the bench limits.'],
  piston:['Lắp pít-tông vào xi lanh.','Fit the piston into the cylinder.'],
  probes:['Lắp cụm cảm biến áp suất, thể tích và nhiệt độ.','Fit the pressure, volume and temperature sensors.'],
  reset:['Đặt lại chu trình để thay thiết lập hoặc tháo dụng cụ.','Reset the cycle before changing settings or removing instruments.'],
  insulated:['Gắn áo cách nhiệt để làm hành trình đoạn nhiệt.','Fit the insulating jacket for the adiabatic stroke.'],
  hot:['Gắn nguồn nóng cho hành trình này.','Attach the hot source for this stroke.'],
  cold:['Gắn nguồn lạnh cho hành trình này.','Attach the cold source for this stroke.'],
  regenerator:['Gắn bộ hồi nhiệt.','Attach the regenerator.'],
  hold:['Khóa chốt để giữ nguyên thể tích trước khi trao đổi nhiệt.','Engage the lock to hold the volume fixed before transferring heat.'],
  unlock:['Nhả chốt thể tích để dịch chuyển pít-tông.','Release the volume lock to move the piston.'],
  addLoad:['Đặt tải lên pít-tông để giữ áp suất không đổi khi cấp nhiệt.','Fit the load to hold pressure constant during heat input.'],
  removeLoad:['Tháo tải giữ áp suất trước khi làm hành trình tiếp theo.','Remove the constant-pressure load before taking the next stroke.'],
  compress:['Đẩy pít-tông vào để giảm thể tích ở bước này.','Push the piston in to reduce volume on this stroke.'],
  expand:['Kéo pít-tông ra để tăng thể tích ở bước này.','Pull the piston out to increase volume on this stroke.'],
  transfer:['Giữ vị trí pít-tông và dùng bộ trao đổi nhiệt ở bước này.','Keep the piston fixed and use the heat-transfer control on this stroke.'],
  incomplete:['Thực hiện đủ bốn hành trình để đo công và hiệu suất.','Complete all four strokes to measure work and efficiency.'],
  complete:['Chu trình đã khép kín. Có thể đọc số đo.','The cycle is closed. Read the instruments.'],
  recorded:['Đã đọc công và hiệu suất, có thể ghi sổ tay.','Work and efficiency are held. Record the cycle in the notebook.'],
  placement:['Đưa dụng cụ tới ngàm tương ứng trên bàn.','Move the instrument onto its matching mount.']
};

export function engineConfig(id){
  return config[id];
}
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const rounded=(value,digits)=>Number(value.toFixed(digits));
const point=(temperatureK,volumeL)=>({temperatureK,volumeL,pressureKPa:amountMol*RGAS*temperatureK/volumeL});

export function observeEngine(id,state){
  const {gamma,strokes}=config[id];
  const stirling=id==='stirling_regenerator';
  const diesel=id==='diesel_cycle';
  const smallVolumeL=largeVolumeL/(stirling?state.ratio:state.compression);
  let corners;
  if(stirling){
    const {hotK,coldK}=state;
    corners=[
      point(hotK,smallVolumeL),point(hotK,largeVolumeL),
      point(coldK,largeVolumeL),point(coldK,smallVolumeL)
    ];
  }else{
    const afterCompression=roomK*state.compression**(gamma-1);
    const hotVolumeL=diesel?smallVolumeL*state.cutoff:smallVolumeL;
    const peakK=diesel?afterCompression*state.cutoff:state.peakK;
    corners=[
      point(roomK,largeVolumeL),point(afterCompression,smallVolumeL),point(peakK,hotVolumeL),
      point(peakK*(hotVolumeL/largeVolumeL)**(gamma-1),largeVolumeL)
    ];
  }
  corners.push(corners[0]);
  const heatCapacity=amountMol*RGAS/(gamma-1);
  const energies=strokes.map(({kind},index)=>{
    const from=corners[index],to=corners[index+1];
    const internalJ=heatCapacity*(to.temperatureK-from.temperatureK);
    let workJ=0;
    if(kind==='adiabatic')workJ=-internalJ;
    else if(kind==='isobaric')workJ=from.pressureKPa*(to.volumeL-from.volumeL);
    else if(kind==='isothermal')workJ=amountMol*RGAS*from.temperatureK*Math.log(to.volumeL/from.volumeL);
    const recoveredJ=kind==='regenerative'?internalJ*state.regeneration/100:0;
    return {workJ,heatJ:internalJ+workJ-recoveredJ,recoveredJ};
  });
  const heatInJ=energies.reduce((sum,stroke)=>sum+Math.max(0,stroke.heatJ),0);
  const heatOutJ=energies.reduce((sum,stroke)=>sum+Math.max(0,-stroke.heatJ),0);
  const workJ=energies.reduce((sum,stroke)=>sum+stroke.workJ,0);
  return {corners,energies,current:corners[state.step],heatInJ,heatOutJ,workJ,efficiencyPercent:100*workJ/heatInJ};
}

export function traceEngine(id,state,segments=18,corners=observeEngine(id,state).corners){
  const {strokes,gamma}=config[id];
  return strokes.map(({kind},index)=>{
    const from=corners[index],to=corners[index+1];
    return Array.from({length:segments+1},(_,step)=>{
      const fraction=step/segments;
      const volumeL=from.volumeL+fraction*(to.volumeL-from.volumeL);
      const temperatureK=kind==='adiabatic'
        ?from.temperatureK*(from.volumeL/volumeL)**(gamma-1)
        :from.temperatureK+fraction*(to.temperatureK-from.temperatureK);
      return point(temperatureK,volumeL);
    });
  });
}

function configuredField(input,value){
  if(!input||!Number.isFinite(value))return false;
  const {min,max,step}=input;
  const interval=(value-min)/step;
  return value>=min&&value<=max&&Math.abs(interval-Math.round(interval))<1e-9;
}

function defineEngine(id){
  const {label,inputs,strokes,facilities,task}=config[id];
  const diesel=id==='diesel_cycle',stirling=id==='stirling_regenerator';
  const baseKeys=['piston','probes','locked','loaded','link','step','sampled'];
  const initial=()=>({
    piston:false,probes:false,locked:false,loaded:false,link:'none',step:0,sampled:false,
    ...Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.initial]))
  });
  function validate(state){
    return plain(state)&&Object.keys(state).length===baseKeys.length+Object.keys(inputs).length
      && ['piston','probes','locked','loaded','sampled'].every(key=>Object.hasOwn(state,key)&&typeof state[key]==='boolean')
      && Object.entries(inputs).every(([key,input])=>Object.hasOwn(state,key)&&configuredField(input,state[key]))
      && (state.link==='none'||facilities.includes(state.link))
      && (state.piston||state.link==='none'&&!state.locked&&!state.loaded)
      && (diesel||!state.loaded)
      && Number.isInteger(state.step)&&state.step>=0&&state.step<=strokes.length
      && (!state.step||state.piston&&state.probes)
      && (state.step<strokes.length||state.link===strokes.at(-1).link&&state.locked&&!state.loaded)
      && (!state.sampled||state.step===strokes.length);
  }
  function apply(state,action){
    const reject=key=>({message:feedback[key]});
    if(!validate(state)||!plain(action))return reject('invalid');
    const update=patch=>({state:{...state,...patch,sampled:false}});
    switch(action.type){
      case 'setting':
        if(state.step)return reject('reset');
        return configuredField(inputs[action.key],action.value)?update({[action.key]:action.value}):reject('invalid');
      case 'fit':
        if(state.step)return reject('reset');
        if(action.part==='piston')return state.piston
          ?update({piston:false,link:'none',locked:false,loaded:false}):update({piston:true});
        return action.part==='probes'?update({probes:!state.probes}):reject('invalid');
      case 'link':
        if(!state.piston)return reject('piston');
        if(state.step===strokes.length)return reject('complete');
        if(action.link==='none'||facilities.includes(action.link))return update({link:state.link===action.link?'none':action.link});
        return reject('invalid');
      case 'lock':
      case 'load':{
        if(!state.piston)return reject('piston');
        if(state.step===strokes.length)return reject('complete');
        if(action.type==='lock')return update({locked:!state.locked});
        return diesel?update({loaded:!state.loaded}):reject('invalid');
      }
      case 'stroke':{
        if(!state.piston)return reject('piston');
        if(!state.probes)return reject('probes');
        const step=strokes[state.step];
        if(!step)return reject('complete');
        if(step.link!==state.link)return reject(step.link);
        if(step.direction!==action.direction)return reject(step.direction);
        if(step.direction==='transfer'&&!state.locked)return reject('hold');
        if(step.direction!=='transfer'&&state.locked)return reject('unlock');
        if(step.kind==='isobaric'&&!state.loaded)return reject('addLoad');
        if(step.kind!=='isobaric'&&state.loaded)return reject('removeLoad');
        return update({step:state.step+1});
      }
      case 'sample':
        return state.step===strokes.length?{state:{...state,sampled:true},message:feedback.recorded}:reject('incomplete');
      case 'reset':
        return update({step:0,link:'none',locked:false,loaded:false});
      case 'placement':
        return reject('placement');
      default:
        return reject('invalid');
    }
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const {corners,heatInJ,heatOutJ,workJ,efficiencyPercent,energies}=observeEngine(id,state);
    const shared={
      efficiencyPercent:rounded(efficiencyPercent,2),workJ:rounded(workJ,2),
      heatInJ:rounded(heatInJ,2),heatOutJ:rounded(heatOutJ,2),endVolumeL:rounded(corners[4].volumeL,3)
    };
    if(stirling)return {...shared,regeneration:state.regeneration,hotK:state.hotK,coldK:state.coldK,ratio:state.ratio,
      recoveredJ:rounded(energies[3].recoveredJ,2),extraHeatJ:rounded(energies[3].heatJ,2)};
    if(diesel)return {...shared,compression:state.compression,cutoff:state.cutoff,peakK:rounded(corners[2].temperatureK,1),
      holdPressureKPa:rounded(corners[1].pressureKPa,2),cutoffVolumeL:rounded(corners[2].volumeL,3)};
    return {...shared,compression:state.compression,peakK:state.peakK,afterCompressionK:rounded(corners[1].temperatureK,1)};
  }
  const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
  const settingCol=key=>({key,label:inputs[key].label,unit:inputs[key].unit});
  const efficiency=col('efficiencyPercent','Hiệu suất','Efficiency','%');
  const columns=[
    settingCol(stirling?'regeneration':diesel?'cutoff':'compression'),efficiency,
    col('workJ','Công ròng','Net work','J'),col('heatInJ','Nhiệt nhận','Heat input','J'),
    col('heatOutJ','Nhiệt thải','Rejected heat','J'),col('endVolumeL','Thể tích cuối','Final volume','L'),
    ...(stirling?[settingCol('hotK'),settingCol('coldK'),settingCol('ratio'),
      col('recoveredJ','Nhiệt hồi lại','Recovered heat','J'),col('extraHeatJ','Nhiệt cấp bù','Supplemental heat','J')]
      :diesel?[settingCol('compression'),col('peakK','Nhiệt độ sau cấp nhiệt','Temperature after heat input','K'),
        col('holdPressureKPa','Áp suất khi cấp nhiệt','Pressure during heat input','kPa'),
        col('cutoffVolumeL','Thể tích cuối cấp nhiệt','Volume at cutoff','L')]
      :[settingCol('peakK'),col('afterCompressionK','Nhiệt độ cuối nén','Temperature after compression','K')])
  ];
  return {
    id,name:label,
    prompt:['Lắp xi lanh và cảm biến. Chọn tiếp xúc nhiệt, thao tác pít-tông hoặc giữ chốt để đi hết chu trình.',
      'Fit the piston and sensors. Choose the thermal contact and move or lock the piston to complete the cycle.'],
    task,
    limitations:[
      `Khí lí tưởng 0,1 mol, thể tích lớn nhất 3,000 L, γ = ${stirling?'5/3':'1,4'}. Bỏ ma sát và tổn thất ngoài mô hình. Pít-tông dừng ở mốc thể tích đặt trước. Nhiệt và công đọc đến 0,01 J.`,
      `Ideal gas, 0.1 mol, maximum volume 3.000 L, γ = ${stirling?'5/3':'1.4'}. Friction and losses outside the model are ignored. The piston stops at prescribed target volumes. Heat and work read to 0.01 J.`
    ],
    columns,initial,validate,apply,measure,mount:mountEngine(id),
    validateReading(state,reading){
      const expected=measure(state);
      return Boolean(expected&&plain(reading)&&Object.keys(reading).length===columns.length&&columns.every(({key})=>reading[key]===expected[key]));
    }
  };
}

const palette=['#b04b33','#216c9a','#24765f','#624a98'];
function drawChart(canvas,id,state,observation){
  const width=Math.round(canvas.clientWidth),height=194;
  if(width<20)return;
  const ratio=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
  }
  const ctx=canvas.getContext('2d'),left=45,top=19,right=12,bottom=31;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const {corners,current}=observation;
  const maxP=Math.max(...corners.map(item=>item.pressureKPa))*1.10;
  const x=value=>left+(width-left-right)*value/3.14;
  const y=value=>height-bottom-(height-top-bottom)*value/maxP;
  ctx.fillStyle='#f7fafc';
  ctx.fillRect(0,0,width,height);
  ctx.font='12px system-ui';
  ctx.fillStyle='#20374c';
  ctx.fillText('p (kPa)',7,13);
  ctx.fillText('V (L)',width-34,height-3);
  for(let index=0;index<4;index++){
    const pressure=index*maxP/3;
    ctx.strokeStyle='#c6d6df';
    ctx.beginPath();
    ctx.moveTo(x(index),y(0));ctx.lineTo(x(index),y(maxP));
    ctx.moveTo(x(0),y(pressure));ctx.lineTo(width-right,y(pressure));
    ctx.stroke();
    ctx.fillText(String(index),x(index)-4,height-bottom+14);
    ctx.fillText(String(Math.round(pressure)),6,y(pressure)+3);
  }
  const trace=traceEngine(id,state,28,corners);
  trace.forEach((line,index)=>{
    ctx.strokeStyle=index<state.step?palette[index]:'#879dae';
    ctx.lineWidth=index<state.step?2.3:1;
    ctx.setLineDash(index<state.step?[]:[4,4]);
    ctx.beginPath();
    line.forEach((item,i)=>{
      const position=[x(item.volumeL),y(item.pressureKPa)];
      if(i)ctx.lineTo(...position);
      else ctx.moveTo(...position);
    });
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x(current.volumeL),y(current.pressureKPa),4.2,0,2*Math.PI);
  ctx.fillStyle='#20374c';
  ctx.fill();
}

function mountEngine(id){
  const {inputs,facilities,strokes}=config[id];
  return (host,{getState,dispatch,t})=>{
    const controller=new AbortController(),listeners={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
    const action=(type,copy,value='')=>`<button type="button" data-engine-action="${type}" data-engine-value="${value}">${t(copy)}</button>`;
    const tools=['piston','probes'].map(part=>action('fit',engineControl[part],part));
    const links=facilities.map(link=>action('link',engineLinks[link],link));
    const motions=['compress','expand','transfer'].map(key=>action('stroke',engineControl[key],key));
    host.innerHTML=`<div class="engine-cycle-bench">
      <div data-engine-cycle-stage class="engine-cycle-schematic" aria-hidden="true">
        <div class="engine-cycle-cylinder"><div class="engine-cycle-gas"></div><div class="engine-cycle-piston"></div></div>
      </div>
      <div class="engine-cycle-actions">${tools.join('')}${links.join('')}${action('lock',engineControl.lock)}
        ${id==='diesel_cycle'?action('load',engineControl.load):''}</div>
      <div class="engine-cycle-controls">
        ${Object.entries(inputs).map(([key,{label,min,max,step,unit}])=>`<label>${t(label)}${unit?' ('+unit+')':''}
          <input type="number" min="${min}" max="${max}" step="${step}" data-engine-setting="${key}"></label>`).join('')}
      </div>
      <div class="engine-cycle-actions">${motions.join('')}${action('sample',engineControl.sample)}${action('reset',engineControl.reset)}</div>
      <p class="engine-cycle-progress" data-engine-progress role="status"></p>
      <dl class="engine-cycle-readouts">
        <div><dt>p</dt><dd data-engine-display="pressureKPa">—</dd></div>
        <div><dt>V</dt><dd data-engine-display="volumeL">—</dd></div>
        <div><dt>T</dt><dd data-engine-display="temperatureK">—</dd></div>
      </dl>
      <figure class="engine-cycle-plot"><figcaption>${t(['Đường p–V và trạng thái đang đo','p–V path and current state'])}</figcaption>
        <canvas aria-label="${t(['Đồ thị áp suất theo thể tích','Pressure versus volume plot'])}"></canvas>
        <ol>${strokes.map(({label})=>`<li>${t(label)}</li>`).join('')}</ol></figure>
    </div>`;
    const stage=host.querySelector('[data-engine-cycle-stage]');
    const fields=[...host.querySelectorAll('[data-engine-setting]')];
    const buttons=[...host.querySelectorAll('[data-engine-action]')];
    const progress=host.querySelector('[data-engine-progress]');
    const displays=[...host.querySelectorAll('[data-engine-display]')];
    const chart=host.querySelector('canvas'),steps=[...host.querySelectorAll('.engine-cycle-plot li')];
    function paint(state){
      const observation=observeEngine(id,state);
      const {current}=observation;
      stage.dataset.piston=String(state.piston);
      stage.dataset.link=state.link;
      stage.style.setProperty('--engine-volume',current.volumeL/3*100+'%');
      for(const input of fields){
        input.value=state[input.dataset.engineSetting];
        input.disabled=state.step>0;
      }
      for(const button of buttons){
        const {engineAction,engineValue}=button.dataset;
        const pressed=engineAction==='fit'?state[engineValue]:engineAction==='link'?state.link===engineValue:
          engineAction==='lock'?state.locked:engineAction==='load'?state.loaded:null;
        if(pressed!==null)button.setAttribute('aria-pressed',String(pressed));
      }
      for(const [index,output] of displays.entries()){
        const scale=[2,3,1][index];
        output.textContent=state.probes&&state.piston
          ?fmt.format(rounded(current[output.dataset.engineDisplay],scale))+' '+['kPa','L','K'][index]:'—';
      }
      const hint=strokes[state.step];
      progress.textContent=state.step+'/4 · '+t(hint?.label??(state.sampled?feedback.recorded:feedback.complete));
      steps.forEach((item,index)=>{item.dataset.done=String(index<state.step);});
      drawChart(chart,id,state,observation);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('[data-engine-action]');
      if(!button)return;
      const {engineAction:type,engineValue:value}=button.dataset;
      const keys={fit:'part',link:'link',stroke:'direction'};
      dispatch(keys[type]?{type,[keys[type]]:value}:{type});
    },listeners);
    host.addEventListener('change',event=>{
      const key=event.target.dataset.engineSetting;
      if(key&&!dispatch({type:'setting',key,value:Number(event.target.value)}))paint(getState());
    },listeners);
    const resize=new ResizeObserver(()=>drawChart(chart,id,getState(),observeEngine(id,getState())));
    resize.observe(chart);
    paint(getState());
    return {paint,destroy(){resize.disconnect();controller.abort();}};
  };
}

export const otto_cyclePractice=defineEngine('otto_cycle');
export const diesel_cyclePractice=defineEngine('diesel_cycle');
export const stirling_regeneratorPractice=defineEngine('stirling_regenerator');
