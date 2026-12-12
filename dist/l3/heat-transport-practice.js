import {expansionExperiments} from '../expansion-catalog.js?v=54';

const field=(label,min,max,initial,step,unit)=>({label,min,max,initial,step,unit});
const L=(vi,en)=>[vi,en];
const models={
  layered_wall:{
    label:L('Dẫn nhiệt qua tường hai lớp','Heat conduction through a two-layer wall'),
    instruments:['layer1','layer2','hot','cold','probe','flux'],
    settings:{
      thickness1:field(L('Bề dày lớp nóng','Hot-side thickness'),.01,.2,.05,.01,'m'),
      conductivity1:field(L('Độ dẫn nhiệt lớp nóng','Hot-side conductivity'),.05,1,.2,.05,'W/(m·K)'),
      thickness2:field(L('Bề dày lớp lạnh','Cold-side thickness'),.02,.4,.15,.01,'m'),
      conductivity2:field(L('Độ dẫn nhiệt lớp lạnh','Cold-side conductivity'),.1,2,.8,.1,'W/(m·K)')
    },
    prompt:L('Lắp hai lớp áp sát nhau và gắn mâm nóng, lạnh. Đặt đầu dò tại mặt tiếp giáp trước khi đo.',
      'Fit both layers in contact and attach the hot and cold plates. Place the probe at the interface before measuring.'),
    task:L('Giữ lớp lạnh. Tăng bề dày lớp nóng rồi so sánh nhiệt độ mặt tiếp giáp, điện trở nhiệt và mật độ dòng nhiệt.',
      'Keep the cold layer fixed. Increase the hot-layer thickness and compare interface temperature, thermal resistance and heat flux.'),
    limits:L('Hai mặt ngoài giữ 30 °C và 10 °C, tiếp xúc lí tưởng và dòng nhiệt một chiều. Thao tác chờ mô phỏng kiểm tra ổn định.',
      'The outside faces stay at 30 °C and 10 °C, with ideal contact and one-dimensional heat flow. Waiting simulates a stability check.'),
    steady:true
  },
  transient_heat_bar:{
    label:L('Thanh dẫn nhiệt: suy giảm phân bố ban đầu','Heat bar: decay of the initial temperature profile'),
    instruments:['bar','leftBath','rightBath','probe'],
    settings:{
      diffusivity:field(L('Hệ số khuếch tán nhiệt','Thermal diffusivity'),.5,5,2,.1,'10⁻⁵ m²/s'),
      length:field(L('Chiều dài thanh','Bar length'),.1,1,.4,.05,'m')
    },
    prompt:L('Đặt thanh nóng lên giá hai đầu lạnh. Trượt đầu dò và đọc số đo sau từng khoảng thời gian.',
      'Fit the warm bar between both cold end blocks. Slide the probe and take readings after measured intervals.'),
    task:L('Đo ở tâm thanh khi bắt đầu và sau một khoảng chờ. Sau đó dịch đầu dò sang nửa trái và nửa phải để so dấu dòng nhiệt.',
      'Measure at the center initially and after a waiting interval. Then move the probe to each half and compare the sign of heat flow.'),
    limits:L('Hai đầu giữ 20 °C và ban đầu T = 20 + 80 sin(πx/L). Nhiệt dung thể tích 3,5 MJ/(m³·K). Mỗi bước chờ là 0,5 thời hằng τ.',
      'Both ends stay at 20 °C and initially T = 20 + 80 sin(πx/L). Volumetric heat capacity is 3.5 MJ/(m³·K). Each wait step is half a time constant τ.')
  },
  convection_radiation:{
    label:L('Làm nguội do đối lưu và bức xạ','Cooling by convection and radiation'),
    instruments:['sample','coating','airGuard','probe'],
    settings:{
      emissivity:field(L('Hệ số phát xạ','Emissivity'),.1,1,.8,.05,''),
      initial:field(L('Nhiệt độ ban đầu','Initial temperature'),350,500,420,5,'K'),
      mass:field(L('Khối lượng vật','Sample mass'),.2,2,1,.1,'kg')
    },
    prompt:L('Đặt mẫu nóng, gắn lớp phủ và đầu dò. Tháo cản nhiệt bằng nút chạy rồi xem nhiệt độ giảm theo thời gian.',
      'Install the hot sample, its coating and the probe. Release the thermal cover using Start and observe cooling over time.'),
    task:L('Giữ khối lượng và nhiệt độ ban đầu. So sánh công suất đối lưu và bức xạ tại cùng thời điểm với hai lớp phủ.',
      'Keep the mass and initial temperature fixed. Compare convection and radiation powers at the same time with two coatings.'),
    limits:L('Nhiệt độ môi trường 300 K, nhiệt dung riêng 400 J/(kg·K), diện tích 0,1 m² và h = 8 W/(m²·K). Mỗi bước chờ 40 s.',
      'Ambient temperature is 300 K, specific heat is 400 J/(kg·K), exposed area is 0.1 m², and h = 8 W/(m²·K). Each wait step is 40 s.')
  },
  radiative_balance:{
    label:L('Cân bằng hấp thụ và phát xạ nhiệt','Balance of thermal absorption and emission'),
    instruments:['sample','lamp','shield','probe'],
    settings:{
      absorptivity:field(L('Hệ số hấp thụ','Absorptivity'),.1,1,.7,.05,''),
      emissivity:field(L('Hệ số phát xạ hồng ngoại','Infrared emissivity'),.1,1,.8,.05,''),
      intensity:field(L('Suất chiếu bức xạ','Irradiance'),100,1500,800,50,'W/m²')
    },
    prompt:L('Lắp tấm mẫu và buồng chân không. Xoay đèn về phía mẫu, bật đèn rồi đợi cân bằng.',
      'Fit the plate and vacuum chamber. Aim the lamp at the plate, switch it on, and wait for equilibrium.'),
    task:L('Giữ suất chiếu và hệ số hấp thụ. Thay hệ số phát xạ để đo nhiệt độ cân bằng và so công suất hấp thụ với phát xạ.',
      'Keep irradiance and absorptivity fixed. Change emissivity, measure equilibrium temperature and compare absorbed and emitted flux.'),
    limits:L('Môi trường 300 K, chiếu và phát xạ một mặt, bỏ qua dẫn nhiệt và đối lưu. Hấp thụ ánh sáng tới và phát xạ hồng ngoại thuộc hai dải phổ.',
      'The surroundings are at 300 K. Heating and emission occur on one face, with conduction and convection omitted. Incident absorption and infrared emission belong to separate spectral bands.'),
    steady:true
  }
};
export const heatTransportTools={
  layer1:L('Lớp phía nóng','Hot-side layer'),layer2:L('Lớp phía lạnh','Cold-side layer'),
  hot:L('Mâm 30 °C','Plate at 30 °C'),cold:L('Mâm 10 °C','Plate at 10 °C'),
  bar:L('Thanh nhiệt','Heat bar'),leftBath:L('Mâm trái 20 °C','Left plate at 20 °C'),
  rightBath:L('Mâm phải 20 °C','Right plate at 20 °C'),probe:L('Đầu dò nhiệt','Thermal probe'),
  flux:L('Cảm biến dòng nhiệt','Heat-flow sensor'),sample:L('Mẫu thử','Sample'),
  coating:L('Tấm phủ phát xạ','Emissive coating'),airGuard:L('Khung ổn định không khí','Airflow guard'),
  lamp:L('Đèn chiếu','Radiant lamp'),shield:L('Buồng chân không','Vacuum chamber')
};
const feedback={
  invalid:L('Thao tác ngoài thang dụng cụ.','The action is outside the instrument range.'),
  slot:L('Đặt dụng cụ đúng ngàm trên bàn.','Move the instrument into its matching mount.'),
  incomplete:L('Lắp đủ dụng cụ trước khi bắt đầu.','Fit all instruments before starting.'),
  off:L('Bắt đầu lượt đo trước.','Start the trial first.'),
  reset:L('Đặt lại lượt đo trước khi đổi cấu hình dụng cụ.','Reset the trial before changing the equipment setup.'),
  interface:L('Đặt đầu dò tại mặt tiếp giáp giữa hai lớp.','Place the probe at the interface between the layers.'),
  probe:L('Gắn đầu dò trước khi chọn vị trí.','Fit the probe before choosing its position.'),
  aim:L('Hướng đèn chiếu thẳng vào tấm mẫu.','Aim the lamp directly at the sample plate.'),
  lamp:L('Lắp đèn trước khi chỉnh hướng.','Fit the lamp before aiming it.'),
  waiting:L('Chờ số đọc ổn định trước khi chốt phép đo.','Wait for the readings to stabilize before capturing them.'),
  ready:L('Đã chốt số đọc. Có thể ghi vào sổ tay.','The readings are held. Record them in the notebook.'),
  limit:L('Đã đến cuối thang thời gian của lượt đo.','The trial has reached the end of its time range.')
};
const core=[
  'installed','running','sampled','clock','probePosition','aimed'
];
const sources=Object.fromEntries(expansionExperiments.filter(item=>Object.hasOwn(models,item.id)).map(item=>[item.id,item.compute]));
const wallStations=['hot','interface','cold'];
const channel=(symbol,result,source,digits,unit)=>({symbol,result,source,digits,unit});
const channels={
  layered_wall:[
    channel('T','temperature','interface',2,'°C'),channel('j','heatFlux','flux',3,'W/m²'),
    channel('R′','resistance','thermalResistance',5,'m²·K/W')
  ],
  transient_heat_bar:[
    channel('T','temperature','temperature',2,'°C'),channel('j','heatFlux','heatFlux',3,'W/m²'),
    channel('A','amplitude','amplitude',3,'K')
  ],
  convection_radiation:[
    channel('T','temperature','temperature',2,'K'),channel(L('Đối lưu','Convection'),'convection','convection',3,'W'),
    channel(L('Bức xạ','Radiation'),'radiation','radiation',3,'W')
  ],
  radiative_balance:[
    channel('T','temperature','temperature',2,'K'),channel('αI','absorbed','absorbed',3,'W/m²'),
    channel('Pₑ','emitted','netEmission',3,'W/m²')
  ]
};
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const round=(value,digits)=>Number(value.toFixed(digits));
const full=(model,state)=>model.instruments.every(tool=>state.installed[tool]);
function inputValid(input,value){
  if(!input||!Number.isFinite(value))return false;
  const {min,max,step}=input;
  const ratio=(value-min)/step;
  return value>=min&&value<=max&&Math.abs(ratio-Math.round(ratio))<1e-9;
}
function timeValue(id,state){
  if(id==='convection_radiation')return 4*state.clock;
  if(id==='transient_heat_bar'){
    const timeConstant=state.length**2/(state.diffusivity*1e-5*Math.PI**2);
    return timeConstant*state.clock/20;
  }
  return 0;
}

export function heatTransportConfig(id){
  return models[id];
}

export function heatTransportChannels(id){
  return channels[id];
}

export function observeHeatTransport(id,state){
  const timeS=timeValue(id,state);
  const probe=Number.isFinite(state.probePosition)?state.probePosition/100:.5;
  return {...sources[id]({...state,probe,t:timeS}),timeS,probe};
}

function definePractice(id){
  const model=models[id];
  const wall=id==='layered_wall',bar=id==='transient_heat_bar',balance=id==='radiative_balance';
  const settings=Object.entries(model.settings);
  const topClock=model.steady?3:100;
  function initial(){
    return {
      installed:Object.fromEntries(model.instruments.map(tool=>[tool,false])),
      running:false,sampled:false,clock:0,probePosition:wall?'hot':50,aimed:false,
      ...Object.fromEntries(settings.map(([key,value])=>[key,value.initial]))
    };
  }
  function blocker(state){
    if(!full(model,state))return 'incomplete';
    if(balance&&!state.aimed)return 'aim';
    return null;
  }
  function sampleBlocker(state){
    return blocker(state)??(!state.running?'off':wall&&state.probePosition!=='interface'?'interface':
      model.steady&&state.clock<topClock?'waiting':null);
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===core.length+settings.length
      &&core.every(key=>Object.hasOwn(state,key))
      &&settings.every(([key,input])=>Object.hasOwn(state,key)&&inputValid(input,state[key]))
      &&plain(state.installed)&&Object.keys(state.installed).length===model.instruments.length
      &&model.instruments.every(tool=>Object.hasOwn(state.installed,tool)&&typeof state.installed[tool]==='boolean')
      &&['running','sampled','aimed'].every(key=>typeof state[key]==='boolean')
      &&(!state.aimed||balance&&state.installed.lamp)
      &&(wall?wallStations.includes(state.probePosition):bar?Number.isInteger(state.probePosition)&&
        state.probePosition>=10&&state.probePosition<=90&&state.probePosition%5===0:state.probePosition===50)
      &&Number.isInteger(state.clock)&&state.clock>=0&&state.clock<=topClock
      &&(state.running?!blocker(state):state.clock===0)
      &&(!state.sampled||!sampleBlocker(state));
  }
  function apply(state,action){
    const reject=key=>({message:feedback[key]});
    if(!validate(state)||!plain(action))return reject('invalid');
    const update=patch=>({state:{...state,...patch,sampled:false}});
    switch(action.type){
      case 'setting':
        if(state.running)return reject('reset');
        return inputValid(model.settings[action.key],action.value)?update({[action.key]:action.value}):reject('invalid');
      case 'fit':{
        if(state.running)return reject('reset');
        if(!model.instruments.includes(action.tool))return reject('invalid');
        const installed={...state.installed,[action.tool]:!state.installed[action.tool]};
        return update({installed,aimed:action.tool==='lamp'&&!installed.lamp?false:state.aimed});
      }
      case 'position':
        if(!state.installed.probe)return reject('probe');
        if(wall&&wallStations.includes(action.value)||bar&&Number.isInteger(action.value)&&action.value>=10&&action.value<=90&&action.value%5===0){
          return update({probePosition:action.value});
        }
        return reject('invalid');
      case 'aim':
        if(state.running)return reject('reset');
        if(!balance||!state.installed.lamp)return reject('lamp');
        return typeof action.value==='boolean'?update({aimed:action.value}):reject('invalid');
      case 'start':{
        const blocked=blocker(state);
        if(blocked)return reject(blocked);
        return state.running?reject('reset'):update({running:true});
      }
      case 'wait':
        if(!state.running)return reject('off');
        if(state.clock===topClock)return reject('limit');
        return update({clock:Math.min(topClock,state.clock+(model.steady?1:10))});
      case 'clock':
        if(!state.running)return reject('off');
        return !model.steady&&Number.isInteger(action.value)&&action.value>=0&&action.value<=topClock
          ?update({clock:action.value}):reject('invalid');
      case 'sample':{
        const blocked=sampleBlocker(state);
        return blocked?reject(blocked):{state:{...state,sampled:true},message:feedback.ready};
      }
      case 'reset':
        return update({running:false,clock:0});
      case 'placement':
        return reject('slot');
      default:
        return reject('invalid');
    }
  }
  const col=(key,label,unit='')=>({key,label,unit});
  const settingColumns=settings.map(([key,field])=>col(key,field.label,field.unit));
  const temperature=col('temperature',L('Nhiệt độ đo','Measured temperature'),wall||bar?'°C':'K');
  const flux=col('heatFlux',L('Mật độ dòng nhiệt','Heat flux'),'W/m²');
  const columns=wall?[settingColumns[0],flux,temperature,...settingColumns.slice(1),
    col('resistance',L('Điện trở nhiệt theo diện tích','Area-specific thermal resistance'),'m²·K/W')]
    :bar?[col('timeS',L('Thời gian chờ','Elapsed time'),'s'),temperature,flux,
      col('probe',L('Vị trí đầu dò x/L','Probe position x/L')),col('amplitude',L('Biên độ chênh nhiệt','Temperature amplitude'),'K'),
      col('tau',L('Thời hằng τ','Time constant τ'),'s'),...settingColumns]
    :balance?[settingColumns[1],temperature,
      col('absorbed',L('Mật độ hấp thụ','Absorbed flux'),'W/m²'),col('emitted',L('Mật độ phát xạ thuần','Net emitted flux'),'W/m²'),
      settingColumns[0],settingColumns[2]]
    :[col('timeS',L('Thời gian chờ','Elapsed time'),'s'),temperature,col('radiation',L('Công suất bức xạ','Net radiated power'),'W'),
      col('convection',L('Công suất đối lưu','Convection power'),'W'),...settingColumns];
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const observed=observeHeatTransport(id,state);
    const settingsValues=Object.fromEntries(settings.map(([key])=>[key,state[key]]));
    const measured=Object.fromEntries(channels[id].map(({result,source,digits})=>[result,round(observed[source],digits)]));
    if(bar)return {...settingsValues,...measured,timeS:round(observed.timeS,3),probe:observed.probe,tau:round(observed.tau,3)};
    if(!model.steady)return {...settingsValues,...measured,timeS:observed.timeS};
    return {...settingsValues,...measured};
  }

  return {
    id,name:model.label,prompt:model.prompt,task:model.task,columns,initial,validate,apply,measure,
    limitations:[
      model.limits[0]+' Nhiệt độ đọc đến 0,01 '+(wall||bar?'°C':'K')+
        (wall?' và điện trở nhiệt đến 0,00001 m²·K/W.':'.'),
      model.limits[1]+' Temperature reads to 0.01 '+(wall||bar?'°C':'K')+
        (wall?' and thermal resistance to 0.00001 m²·K/W.':'.')
    ],
    mount:mountTools(id,blocker,sampleBlocker),
    validateReading(state,reading){
      const expected=measure(state);
      return Boolean(expected&&plain(reading)&&Object.keys(reading).length===columns.length&&
        columns.every(({key})=>reading[key]===expected[key]));
    }
  };
}

const actions={
  start:L('Bắt đầu','Start'),wait:L('Chờ một bước','Wait one step'),sample:L('Đọc bộ đo','Read instruments'),
  reset:L('Đặt lại lượt','Reset trial'),aim:L('Chỉnh đèn về tâm tấm','Aim the lamp at the plate')
};
const locations={
  hot:L('Mặt nóng','Hot side'),interface:L('Mặt tiếp giáp','Interface'),cold:L('Mặt lạnh','Cold side')
};
function mountTools(id,blocker,sampleBlocker){
  const {instruments,settings,steady}=models[id];
  const wall=id==='layered_wall',bar=id==='transient_heat_bar',balance=id==='radiative_balance';
  return (host,{getState,dispatch,t})=>{
    const controller=new AbortController(),listeners={signal:controller.signal};
    const locale=t(L('vi-VN','en-US'));
    const format=new Intl.NumberFormat(locale,{maximumFractionDigits:3});
    const button=(action,label,tool='')=>`<button type="button" data-heat-transport-action="${action}" data-heat-tool="${tool}">${t(label)}</button>`;
    host.innerHTML=`<div class="heat-transport-bench">
      <div data-heat-transport-stage class="heat-transport-diagram" aria-hidden="true"></div>
      <div class="heat-transport-actions">${instruments.map(tool=>button('fit',heatTransportTools[tool],tool)).join('')}</div>
      <div class="heat-transport-controls">
        ${Object.entries(settings).map(([key,{min,max,step,unit,label}])=>`<label>${t(label)}${unit?' ('+unit+')':''}
          <input type="number" min="${min}" max="${max}" step="${step}" data-heat-transport-setting="${key}"></label>`).join('')}
        ${wall?`<label>${t(L('Vị trí đầu dò','Probe position'))}
          <select data-heat-transport-probe>${Object.entries(locations).map(([key,copy])=>`<option value="${key}">${t(copy)}</option>`).join('')}</select></label>`:''}
        ${bar?`<label>${t(L('Vị trí đầu dò x/L (%)','Probe position x/L (%)'))}
          <input type="range" min="10" max="90" step="5" data-heat-transport-probe>
          <output data-heat-transport-position></output></label>`:''}
        ${!steady?`<label>${t(L('Xem lại thời điểm trong lượt','Time within the trial'))}
          <input type="range" min="0" max="100" step="1" data-heat-transport-clock>
          <output data-heat-transport-timer></output></label>`:''}
      </div>
      <div class="heat-transport-actions">${balance?button('aim',actions.aim):''}
        ${['start','wait','sample','reset'].map(key=>button(key,actions[key])).join('')}</div>
      <dl class="heat-transport-meters">
        <div><dt>${t(L('Nhiệt độ','Temperature'))}</dt><dd data-heat-transport-reading>—</dd></div>
        <div><dt>${t(wall||bar?L('Mật độ dòng nhiệt','Heat flux'):balance?L('Hấp thụ','Absorption'):L('Đối lưu','Convection'))}</dt>
          <dd data-heat-transport-reading>—</dd></div>
        <div><dt>${t(wall?L('Điện trở nhiệt','Thermal resistance'):bar?L('Biên độ','Amplitude'):L('Phát xạ','Emission'))}</dt>
          <dd data-heat-transport-reading>—</dd></div>
      </dl>
      <p data-heat-transport-progress role="status"></p>
    </div>`;
    const stage=host.querySelector('[data-heat-transport-stage]');
    const probeInput=host.querySelector('[data-heat-transport-probe]');
    const clock=host.querySelector('[data-heat-transport-clock]');
    const progress=host.querySelector('[data-heat-transport-progress]');
    const fields=[...host.querySelectorAll('[data-heat-transport-setting]')];
    const buttons=[...host.querySelectorAll('[data-heat-transport-action]')];
    const meters=[...host.querySelectorAll('[data-heat-transport-reading]')];
    function paint(state){
      const observed=observeHeatTransport(id,state);
      stage.dataset.active=String(state.running);
      const shown=key=>state.installed[key]?'true':'false';
      if(wall){
        stage.innerHTML=`<div class="ht-layered"><i data-fitted="${shown('hot')}"></i><b data-fitted="${shown('layer1')}"
          style="flex-grow:${state.thickness1*100}"></b><b data-fitted="${shown('layer2')}"
          style="flex-grow:${state.thickness2*100}"></b><i data-fitted="${shown('cold')}"></i></div>`;
      }else if(bar){
        stage.innerHTML=`<div class="ht-rod" data-fitted="${shown('bar')}" style="--ht-probe:${state.probePosition}%">
          <b data-fitted="${shown('probe')}"></b></div>`;
      }else{
        stage.innerHTML=`<div class="ht-exposure"><b data-fitted="${shown(balance?'lamp':'coating')}"></b><i data-fitted="${shown('sample')}"></i></div>`;
      }
      for(const input of fields){
        input.value=state[input.dataset.heatTransportSetting];
        input.disabled=state.running;
      }
      for(const item of buttons){
        if(item.dataset.heatTransportAction==='fit')item.setAttribute('aria-pressed',String(state.installed[item.dataset.heatTool]));
        if(item.dataset.heatTransportAction==='aim')item.setAttribute('aria-pressed',String(state.aimed));
      }
      if(probeInput){
        probeInput.value=state.probePosition;
        probeInput.disabled=!state.installed.probe;
        if(bar)host.querySelector('[data-heat-transport-position]').value=format.format(state.probePosition)+' %';
      }
      if(clock){
        clock.value=state.clock;
        clock.disabled=!state.running;
        host.querySelector('[data-heat-transport-timer]').value=format.format(round(observed.timeS,2))+' s';
      }
      const ready=state.running&&(!steady||state.clock===3)&&(!wall||state.probePosition==='interface');
      meters.forEach((output,index)=>{
        const {source,digits,unit}=channels[id][index];
        const value=round(observed[source],digits);
        output.textContent=ready?value.toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits})+' '+unit:'—';
      });
      const reason=sampleBlocker(state);
      progress.textContent=reason?t(feedback[reason]):state.sampled?t(feedback.ready):t(L('Có thể đọc bộ đo.','The instruments are ready to read.'));
      if(!state.running&&blocker(state)===null)progress.textContent=t(feedback.off);
    }
    host.addEventListener('click',event=>{
      const target=event.target.closest('[data-heat-transport-action]');
      if(!target)return;
      const {heatTransportAction:type,heatTool:tool}=target.dataset;
      if(type==='fit')dispatch({type,tool});
      else if(type==='aim')dispatch({type,value:!getState().aimed});
      else dispatch({type});
    },listeners);
    host.addEventListener('change',event=>{
      const input=event.target;
      const key=input.dataset.heatTransportSetting;
      const action=key?{type:'setting',key,value:Number(input.value)}:input===clock?{type:'clock',value:Number(input.value)}:
        input===probeInput?{type:'position',value:wall?input.value:Number(input.value)}:null;
      if(action&&!dispatch(action))paint(getState());
    },listeners);
    paint(getState());
    return {paint,destroy:()=>controller.abort()};
  };
}

export const layered_wallPractice=definePractice('layered_wall');
export const transient_heat_barPractice=definePractice('transient_heat_bar');
export const convection_radiationPractice=definePractice('convection_radiation');
export const radiative_balancePractice=definePractice('radiative_balance');
