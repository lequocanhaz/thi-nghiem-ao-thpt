import {expansionExperiments} from '../expansion-catalog.js?v=54';

const copy=(vi,en)=>[vi,en];
const field=(label,min,max,step,initial,unit)=>({label,min,max,step,initial,unit});
const config={
  vapor_pressure:{
    name:copy('Áp suất hơi và Clausius–Clapeyron','Vapor pressure and Clausius–Clapeyron'),
    tools:['cell','liquid','bath','probe'],
    inputs:{
      temperature:field(copy('Nhiệt độ bể ổn nhiệt','Thermostatic bath temperature'),280,400,5,330,'K'),
      latent:field(copy('Nhiệt hóa hơi mol','Molar heat of vaporization'),20,60,.1,40.7,'kJ/mol')
    },
    prompt:copy('Nạp mẫu lỏng, hút khí ngoài khỏi bình rồi khóa van, gia nhiệt và đo áp suất hơi.',
      'Add liquid, purge the outside air, close the valve, heat the cell and measure the vapor pressure.'),
    task:copy('Dùng một chất lỏng, đo ít nhất hai nhiệt độ rồi dựng ln(p/p₀) theo 1/T.',
      'Use one liquid, measure at two or more temperatures, and plot ln(p/p₀) against 1/T.'),
    model:copy('Hơi lí tưởng, có pha lỏng còn lại và nhiệt hóa hơi mol coi như không đổi. Mốc p₀ = 101,325 kPa tại T₀ = 373,15 K.',
      'Ideal vapor, with liquid still present and constant molar heat of vaporization. The reference is p₀ = 101.325 kPa at T₀ = 373.15 K.')
  },
  van_der_waals:{
    name:copy('Đẳng nhiệt khí Van der Waals','Van der Waals gas isotherm'),
    tools:['cell','piston','bath','probe'],
    inputs:{
      temperature:field(copy('Nhiệt độ bể ổn nhiệt','Thermostatic bath temperature'),250,500,10,300,'K'),
      volume:field(copy('Thể tích mol','Molar volume'),.15,2,.01,.3,'L/mol')
    },
    prompt:copy('Lắp xi lanh, pít-tông, bộ ổn nhiệt và đầu dò. Dịch pít-tông rồi chờ để đọc áp suất.',
      'Fit the cylinder, piston, thermostatic bath and probe. Move the piston and wait to measure pressure.'),
    task:copy('Giữ nhiệt độ và thay thể tích mol. So sánh áp suất đo với khí lí tưởng. Tìm thiết lập mà pha đồng nhất mất ổn định.',
      'Keep temperature fixed and vary the molar volume. Compare pressure with the ideal-gas value. Find a point where the uniform phase becomes unstable.'),
    model:copy('Pha đồng nhất theo mô hình với a = 0,364 Pa·m⁶/mol² và b = 4,267 × 10⁻⁵ m³/mol. Nhánh dốc không âm không cho phép đo ổn định. Chưa dựng cân bằng lỏng–hơi.',
      'Uniform phase with a = 0.364 Pa·m⁶/mol² and b = 4.267 × 10⁻⁵ m³/mol. A nonnegative slope cannot produce a stable reading. Liquid–vapor coexistence is outside the model.')
  }
};
export const pressureCellTools={
  cell:copy('Buồng mẫu','Sample chamber'),liquid:copy('Mẫu lỏng','Liquid sample'),
  piston:copy('Pít-tông','Piston'),bath:copy('Bể ổn nhiệt','Thermostatic bath'),
  probe:copy('Đầu dò áp suất và nhiệt','Pressure and temperature probe')
};
const instructions={
  invalid:copy('Thao tác hoặc giá trị vượt thang dụng cụ.','That action or value exceeds the instrument limits.'),
  fitCell:copy('Lắp buồng mẫu trước.','Fit the sample chamber first.'),
  incorrectPlace:copy('Đưa dụng cụ vào vị trí có ngàm trên bàn.','Move the instrument onto its mounting slot.'),
  incomplete:copy('Lắp đủ dụng cụ trên bàn trước.','Fit all instruments on the bench first.'),
  open:copy('Mở van để hút lượng không khí trong bình.','Open the valve to purge the air in the chamber.'),
  purge:copy('Hút khí ngoài để áp kế chỉ đo áp suất riêng phần của hơi.','Purge the outside air so the gauge measures only the vapor pressure.'),
  seal:copy('Khóa van để giữ hơi trong buồng.','Close the valve to keep vapor inside the chamber.'),
  start:copy('Bật bể ổn nhiệt để bắt đầu lượt đo.','Switch on the thermostatic bath to begin the trial.'),
  wait:copy('Chờ đến khi số đọc ổn định.','Wait for the readings to stabilize.'),
  unstable:copy('Pha đồng nhất mất ổn định ở đây. Đổi nhiệt độ hoặc thể tích rồi chờ lại.',
    'The uniform phase is unstable here. Change temperature or volume and wait again.'),
  reset:copy('Đặt lại lượt đo trước khi tháo dụng cụ hoặc đổi mẫu.','Reset the trial before removing instruments or changing the sample.'),
  ready:copy('Đã đọc áp kế. Có thể ghi vào sổ tay.','The pressure reading is held. Record it in the notebook.')
};
const instrumentSource=Object.fromEntries(expansionExperiments.filter(item=>Object.hasOwn(config,item.id)).map(item=>[item.id,item.compute]));
const plain=value=>!!value&&Object.getPrototypeOf(value)===Object.prototype;
const round=(value,places)=>Number(value.toFixed(places));
export const pressureCellConfig=id=>config[id];
export const observePressureCell=(id,state)=>instrumentSource[id](state);

function validField(input,value){
  if(!input||!Number.isFinite(value))return false;
  const {min,max,step}=input;
  const count=(value-min)/step;
  return value>=min&&value<=max&&Math.abs(count-Math.round(count))<1e-9;
}

function definePractice(id){
  const schema=config[id],vapor=id==='vapor_pressure';
  const fields=Object.entries(schema.inputs);
  const defaults=Object.fromEntries(fields.map(([key,{initial}])=>[key,initial]));
  const fixed=['installed','running','settled','sampled'];
  const keys=[...fixed,...Object.keys(defaults),...(vapor?['valveOpen','purged']:[])];
  const initial=()=>({
    ...defaults,installed:Object.fromEntries(schema.tools.map(tool=>[tool,false])),
    running:false,settled:0,sampled:false,...(vapor?{valveOpen:true,purged:false}:{})
  });
  const full=state=>schema.tools.every(tool=>state.installed[tool]);
  function runBlocker(state){
    if(!full(state))return 'incomplete';
    if(vapor&&!state.purged)return 'purge';
    if(vapor&&state.valveOpen)return 'seal';
    return null;
  }
  function readBlocker(state){
    return runBlocker(state)??(!state.running?'start':!vapor&&!observePressureCell(id,state).stable?'unstable':
      state.settled<3?'wait':null);
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===keys.length&&keys.every(key=>Object.hasOwn(state,key))
      &&fields.every(([key,input])=>validField(input,state[key]))
      &&plain(state.installed)&&Object.keys(state.installed).length===schema.tools.length
      &&schema.tools.every(tool=>Object.hasOwn(state.installed,tool)&&typeof state.installed[tool]==='boolean')
      &&(state.installed.cell||schema.tools.every(tool=>!state.installed[tool]))
      &&typeof state.running==='boolean'&&typeof state.sampled==='boolean'
      &&(!vapor||typeof state.valveOpen==='boolean'&&typeof state.purged==='boolean'&&(!state.purged||state.installed.liquid))
      &&Number.isInteger(state.settled)&&state.settled>=0&&state.settled<=3
      &&(state.running?!runBlocker(state):state.settled===0)
      &&(!state.sampled||!readBlocker(state));
  }
  function apply(state,action){
    const reject=key=>({message:instructions[key]});
    if(!validate(state)||!plain(action))return reject('invalid');
    const update=changes=>({state:{...state,...changes,sampled:false}});
    switch(action.type){
      case 'fit':{
        if(state.running)return reject('reset');
        const {tool}=action;
        if(!schema.tools.includes(tool))return reject('invalid');
        if(tool!=='cell'&&!state.installed.cell)return reject('fitCell');
        if(tool==='cell'&&state.installed.cell)return update({
          installed:initial().installed,...(vapor?{purged:false,valveOpen:true}:{})
        });
        const installed={...state.installed,[tool]:!state.installed[tool]};
        return update({installed,...(vapor&&tool==='liquid'?{purged:false,valveOpen:true}:{})});
      }
      case 'setting':
        if(!Object.hasOwn(schema.inputs,action.key)||!validField(schema.inputs[action.key],action.value))return reject('invalid');
        if(vapor&&action.key==='latent'&&state.running)return reject('reset');
        return update({[action.key]:action.value,settled:0});
      case 'valve':
        if(!vapor)return reject('invalid');
        if(!state.installed.cell)return reject('fitCell');
        if(state.valveOpen)return update({valveOpen:false});
        return update({valveOpen:true,purged:false,running:false,settled:0});
      case 'purge':
        if(!vapor)return reject('invalid');
        if(!state.installed.liquid)return reject('incomplete');
        if(!state.valveOpen)return reject('open');
        return update({purged:true});
      case 'start':{
        const reason=runBlocker(state);
        return reason?reject(reason):update({running:true,settled:0});
      }
      case 'wait':
        return state.running?update({settled:Math.min(3,state.settled+1)}):reject('start');
      case 'sample':{
        const reason=readBlocker(state);
        return reason?reject(reason):{state:{...state,sampled:true},message:instructions.ready};
      }
      case 'reset':
        return update({running:false,settled:0});
      case 'placement':
        return reject('incorrectPlace');
      default:
        return reject('invalid');
    }
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const observed=observePressureCell(id,state);
    return vapor?{
      temperatureK:state.temperature,inverseT:round(1/state.temperature,8),latentKJMol:state.latent,
      pressure:round(observed.pressure,3),logRatio:round(observed.logRatio,5),ratio:round(observed.ratio,5)
    }:{
      volume:state.volume,temperatureK:state.temperature,pressure:round(observed.pressure,3),ideal:round(observed.ideal,3),
      deviation:round(observed.pressure-observed.ideal,3),compressibility:round(observed.pressure/observed.ideal,5)
    };
  }
  const col=(key,label,unit='')=>({key,label,unit});
  const temp=col('temperatureK',schema.inputs.temperature.label,'K');
  const columns=vapor?[
    col('inverseT',copy('1/T','1/T'),'K⁻¹'),col('logRatio',copy('ln(p/p₀)','ln(p/p₀)')),
    temp,col('pressure',copy('Áp suất hơi','Vapor pressure'),'kPa'),
    col('ratio',copy('Tỉ số p/p₀','Ratio p/p₀')),col('latentKJMol',schema.inputs.latent.label,'kJ/mol')
  ]:[
    col('volume',schema.inputs.volume.label,'L/mol'),col('pressure',copy('Áp suất khí thực','Real-gas pressure'),'bar'),
    col('ideal',copy('Áp suất khí lí tưởng','Ideal-gas pressure'),'bar'),temp,
    col('deviation',copy('Chênh lệch áp suất','Pressure difference'),'bar'),
    col('compressibility',copy('Hệ số nén Z','Compressibility factor Z'))
  ];
  return {
    id,name:schema.name,prompt:schema.prompt,task:schema.task,
    limitations:[
      schema.model[0]+' Áp kế đọc đến 0,001 '+(vapor?'kPa.':'bar.'),
      schema.model[1]+' Pressure reads to 0.001 '+(vapor?'kPa.':'bar.')
    ],
    columns,initial,validate,apply,measure,mount:mountCell(id,readBlocker),
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
    }
  };
}

function mountCell(id,readBlocker){
  const {tools,inputs}=config[id],vapor=id==='vapor_pressure';
  const action={
    valve:copy('Đóng hoặc mở van','Close or open valve'),purge:copy('Hút khí ngoài','Purge air'),
    start:copy('Bật bể ổn nhiệt','Switch on bath'),wait:copy('Chờ một bước','Wait one step'),
    sample:copy('Đọc áp kế','Read gauges'),reset:copy('Đặt lại lượt','Reset trial')
  };
  return (host,{getState,dispatch,t})=>{
    const controller=new AbortController(),listeners={signal:controller.signal};
    const locale=t(copy('vi-VN','en-US'));
    const button=(type,label,key='')=>`<button type="button" data-cell-action="${type}" data-cell-tool="${key}">${t(label)}</button>`;
    host.innerHTML=`<div class="pressure-cell-bench">
      <div data-pressure-cell-stage class="pressure-cell-diagram" aria-hidden="true">
        <div class="pressure-cell-shell"><i></i><b></b></div>
      </div>
      <div class="pressure-cell-controls">${tools.map(tool=>button('fit',pressureCellTools[tool],tool)).join('')}</div>
      <div class="pressure-cell-fields">${Object.entries(inputs).map(([key,{label,min,max,step,unit}])=>`<label>${t(label)} (${unit})
        <input type="number" min="${min}" max="${max}" step="${step}" data-cell-setting="${key}"></label>`).join('')}</div>
      <div class="pressure-cell-controls">${(vapor?Object.keys(action):['start','wait','sample','reset']).map(key=>button(key,action[key])).join('')}</div>
      <dl class="pressure-cell-metres">
        <div><dt>T</dt><dd data-cell-reading="temperature">—</dd></div>
        <div><dt>${vapor?'pₕ':'p'}</dt><dd data-cell-reading="pressure">—</dd></div>
        <div><dt>${vapor?'p/p₀':'pₗᵗ'}</dt><dd data-cell-reading="reference">—</dd></div>
      </dl><p data-cell-status role="status"></p></div>`;
    const stage=host.querySelector('[data-pressure-cell-stage]');
    const settings=[...host.querySelectorAll('[data-cell-setting]')];
    const buttons=[...host.querySelectorAll('[data-cell-action]')];
    const displays=[...host.querySelectorAll('[data-cell-reading]')];
    const status=host.querySelector('[data-cell-status]');
    function paint(state){
      stage.dataset.vapor=String(vapor);
      stage.dataset.mounted=String(state.installed.cell);
      stage.dataset.charged=String(vapor?state.installed.liquid:state.installed.piston);
      stage.dataset.running=String(state.running);
      stage.style.setProperty('--cell-length',(vapor?80:state.volume/2*100)+'%');
      for(const input of settings)input.value=state[input.dataset.cellSetting];
      for(const item of buttons){
        if(item.dataset.cellAction==='fit')item.setAttribute('aria-pressed',String(state.installed[item.dataset.cellTool]));
        if(item.dataset.cellAction==='valve')item.setAttribute('aria-pressed',String(!state.valveOpen));
      }
      const reason=readBlocker(state);
      const detail=observePressureCell(id,state);
      const values=[state.temperature,detail.pressure,vapor?detail.ratio:detail.ideal];
      displays.forEach((item,index)=>{
        const unit=index===0?' K':vapor?(index===1?' kPa':''):' bar';
        const digits=index===0?0:vapor&&index===2?5:3;
        item.textContent=reason?'—':round(values[index],digits).toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits})+unit;
      });
      status.textContent=reason?t(instructions[reason]):state.sampled?t(instructions.ready):t(copy('Số đọc ổn định. Đọc áp kế.','The readings are stable. Read the gauges.'));
    }
    host.addEventListener('click',event=>{
      const item=event.target.closest('[data-cell-action]');
      if(!item)return;
      const {cellAction:type,cellTool:tool}=item.dataset;
      dispatch(type==='fit'?{type,tool}:{type});
    },listeners);
    host.addEventListener('change',event=>{
      const key=event.target.dataset.cellSetting;
      if(key&&!dispatch({type:'setting',key,value:Number(event.target.value)}))paint(getState());
    },listeners);
    paint(getState());
    return {paint,destroy:()=>controller.abort()};
  };
}

export const vapor_pressurePractice=definePractice('vapor_pressure');
export const van_der_waalsPractice=definePractice('van_der_waals');
