import {evaluate} from '../models.js?v=74';

const input=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const p=(n,digits=6)=>Number(n.toFixed(digits))||0;
const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const area=input('Diện tích bản (cm²)','Plate area (cm²)',10,200,100);
const gap=input('Khe hở (mm)','Plate gap (mm)',2,50,10,10);
const voltage=input('Điện áp nguồn (V)','Supply voltage (V)',0,48,24,2);
const dielectric=input('Hằng số điện môi','Relative permittivity',10,80,30,10);
const gapColumn=col('gapMM','Khe hở','Gap','mm'),fieldColumn=col('fieldKV','Điện trường','Electric field','kV/m');
const chargeColumn=col('chargeNC','Điện tích','Charge','nC'),capacityColumn=col('capacityPF','Điện dung','Capacitance','pF');
const voltageColumn=col('voltageV','Điện áp','Voltage','V'),energyColumn=col('energyNJ','Năng lượng','Energy','nJ');
const kColumn=col('permittivity','Hằng số điện môi','Relative permittivity','');
export const plateCells={
  capacitor_plate:{
    name:['Tụ điện phẳng theo hình học','Capacitance of parallel plates'],kind:'empty',
    fields:{area,gap,voltage},columns:[gapColumn,capacityColumn,chargeColumn,fieldColumn,voltageColumn,col('areaCM2','Diện tích','Area','cm²')],
    task:['Giữ diện tích và điện áp. Dịch bản tụ rồi so sánh điện dung ở hai khe khác nhau.','Keep area and voltage fixed. Move a plate and compare capacitance at two gaps.'],
    row:d=>({gapMM:d.gap,capacityPF:p(d.capacity),chargeNC:p(d.charge),fieldKV:p(d.field),voltageV:d.voltage,areaCM2:d.area}),
  },
  capacitor_force:{
    name:['Lực hút giữa hai bản tụ','Attraction between capacitor plates'],kind:'force',
    fields:{area,gap,voltage},columns:[gapColumn,col('forceUN','Lực hút','Attractive force','µN'),fieldColumn,
      col('pressureMPA','Áp suất điện','Electric pressure','mPa'),voltageColumn,col('areaCM2','Diện tích','Area','cm²')],
    task:['Đặt mốc lực khi chưa cấp điện. Với cùng điện áp, giảm khe còn một nửa rồi so sánh lực hút.','Zero the force sensor with power off. Keep voltage fixed, halve the gap, and compare the force.'],
    row:d=>({gapMM:d.gap,forceUN:p(d.force),fieldKV:p(d.field),pressureMPA:p(d.pressure),voltageV:d.voltage,areaCM2:d.area}),
  },
  dielectric:{
    name:['Điện môi khi tụ nối nguồn','Dielectric with a connected voltage supply'],kind:'insert',
    fields:{dielectric,base:input('Điện dung không khí (pF)','Air-filled capacitance (pF)',10,200,100),voltage},
    columns:[kColumn,chargeColumn,capacityColumn,energyColumn,voltageColumn,col('basePF','Điện dung lúc đầu','Initial capacitance','pF')],
    task:['Đo lần đầu khi khe còn không khí. Giữ nguồn điện áp rồi chèn tấm vào khe và đo lại.','Measure first with air in the gap. Keep the voltage supply on, insert the dielectric and measure again.'],
    row:d=>({permittivity:d.dielectric,chargeNC:p(d.charge),capacityPF:p(d.capacity),energyNJ:p(d.energy),voltageV:d.voltage,basePF:d.base}),
  },
  isolated_dielectric:{
    name:['Chèn điện môi khi tụ đã ngắt nguồn','Dielectric in an isolated capacitor'],kind:'isolated',
    fields:{dielectric:{...dielectric,max:60},capacity:input('Điện dung không khí (pF)','Air-filled capacitance (pF)',10,200,50),
      charge:input('Điện tích đã nạp (nC)','Initial charge (nC)',1,50,10,10)},
    columns:[kColumn,voltageColumn,chargeColumn,energyColumn,col('releasedNJ','Năng lượng giảm','Energy released','nJ'),
      col('basePF','Điện dung lúc đầu','Initial capacitance','pF')],
    task:['Nạp và cô lập tụ trước khi chèn tấm. So sánh điện áp ở hai trạng thái có cùng điện tích.','Charge and isolate before inserting the sheet. Compare voltages at the same stored charge.'],
    row:d=>({permittivity:d.dielectric,voltageV:p(d.voltage),chargeNC:d.charge,energyNJ:p(d.energy),releasedNJ:p(d.released),basePF:d.capacity}),
  },
  layered_dielectric:{
    name:['Hai lớp điện môi trong khe tụ','Two dielectric layers in a capacitor gap'],kind:'layers',
    fields:{fraction:input('Tỉ phần bề dày lớp 1','Thickness fraction of layer 1',10,90,50,100),
      dielectric:{...dielectric,initial:40},gap:{...gap,min:5,initial:20},voltage:{...voltage,min:2}},
    columns:[col('fraction','Tỉ phần lớp 1','Layer 1 thickness fraction',''),col('field2','Điện trường lớp 2','Field in layer 2','V/mm'),
      col('field1','Điện trường lớp 1','Field in layer 1','V/mm'),capacityColumn,kColumn,gapColumn,voltageColumn],
    task:['Lắp hai lớp chồng theo bề dày rồi đo trường trong từng lớp. So sánh tổng độ giảm điện thế với nguồn.',
      'Stack the two dielectrics through the gap. Measure each field and compare the total potential drop with the supply voltage.'],
    row:d=>({fraction:d.fraction,field1:p(d.field1),field2:p(d.field2),capacityPF:p(d.capacity),
      permittivity:d.dielectric,gapMM:d.gap,voltageV:d.voltage}),
  },
};
const messages={
  plates:['Lắp cả hai bản tụ trước.','Fit both plates first.'],
  sensor:['Gắn cảm biến vào giá bên.','Fit the instrument to its stand.'],
  layers:['Gắn đủ hai lớp theo chiều dày khe.','Fit both layers through the gap.'],
  zero:['Đặt mốc lực khi nguồn tắt.','Zero the force gauge with the supply off.'],
  lock:['Tắt nguồn hoặc bắt đầu lại trước khi tháo dụng cụ.','Switch off or restart before removing equipment.'],
  isolate:['Ngắt nguồn nạp trước khi đặt tấm điện môi.','Isolate the charging supply before inserting a dielectric.'],
  charge:['Nạp tụ trước rồi ngắt nguồn.','Charge the capacitor before isolating it.'],
  remove:['Rút tấm điện môi ra trước khi nạp ban đầu.','Remove the dielectric before the initial charge.'],
  ready:['Đọc bộ đo sau khi thiết lập mạch.','Read the instrument after completing the circuit.'],
  captured:['Đã đọc bộ đo, có thể ghi số.','Instrument reading captured. Record the trial.'],
  invalid:['Thiết lập ngoài thang bộ đo.','Setting outside the calibrated range.'],
};
export const partLabels={
  first:['Bản trái','Left plate'],second:['Bản phải','Right plate'],sensor:['Gắn bộ đo','Fit the instrument'],
  sheet:['Tấm điện môi','Dielectric sheet'],extra:['Lớp điện môi 2','Dielectric layer 2'],
};
export const actionLabels={
  power:['Đóng/ngắt nguồn','Power switch'],zero:['Đặt mốc lực','Zero the force gauge'],
  charge:['Nạp trước','Charge'],isolate:['Cô lập tụ','Isolate'],read:['Đọc bộ đo','Read the instrument'],reset:['Lượt mới','New trial'],
};

export function buildPlateCell(id){
  const def=plateCells[id], kind=def.kind;
  const isolated=kind==='isolated',force=kind==='force',layers=kind==='layers',hasSheet=kind==='insert'||isolated||layers;
  const parts=['first','second','sensor',...(hasSheet?['sheet']:[]),...(layers?['extra']:[])];
  const actions=isolated?['charge','isolate','read','reset']:force?['power','zero','read']:['power','read'];
  const keys=Object.keys(def.fields);
  const initial=()=>({phase:'off',sampled:false,...(force?{zero:false}:{}),
    ...Object.fromEntries(parts.map(key=>[key,false])),...Object.fromEntries(keys.map(key=>[key,def.fields[key].initial]))});
  const allowed=(key,n)=>Object.hasOwn(def.fields,key)&&integer(n,def.fields[key].min,def.fields[key].max);
  function observe(s){
    const params=Object.fromEntries(keys.map(key=>[key,s[key]/def.fields[key].scale]));
    if(hasSheet&&!layers&&!s.sheet)params.dielectric=1;
    return evaluate(id,params);
  }
  function obstruction(s){
    if(!s.first||!s.second)return 'plates';
    if(!s.sensor)return 'sensor';
    if(layers&&(!s.sheet||!s.extra))return 'layers';
    if(force&&!s.zero)return 'zero';
    return null;
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===keys.length+parts.length+2+(force?1:0)&&parts.every(key=>typeof s[key]==='boolean')&&
      keys.every(key=>allowed(key,s[key]))&&typeof s.sampled==='boolean'&&(!force||typeof s.zero==='boolean')&&
      (isolated?['off','charged','isolated']:['off','live']).includes(s.phase)&&(s.phase!=='charged'||!s.sheet)&&
      (s.phase==='off'||!obstruction(s))&&(!s.sampled||['live','isolated'].includes(s.phase));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:messages.invalid};
    const patch=fields=>({state:{...s,...fields,sampled:false}});
    switch(a.type){
      case 'part':
        if(!parts.includes(a.key))break;
        if(a.key==='sheet'&&isolated){
          return s.phase==='isolated'?patch({sheet:!s.sheet}):{message:messages.isolate};
        }
        if(a.key==='sheet'&&kind==='insert')return patch({sheet:!s.sheet});
        if(s.phase!=='off')return {message:messages.lock};
        return patch({[a.key]:!s[a.key],...(force?{zero:false}:{})});
      case 'field':
        if(!allowed(a.key,a.value))break;
        if(isolated&&s.phase!=='off'&&a.key!=='dielectric')return {message:messages.lock};
        if(a.key==='area'&&s.phase!=='off')return {message:messages.lock};
        return patch({[a.key]:a.value,...(force&&a.key==='area'?{zero:false}:{})});
      case 'zero':
        if(!force)break;
        if(s.phase!=='off')return {message:messages.lock};
        if(!s.first||!s.second)return {message:messages.plates};
        if(!s.sensor)return {message:messages.sensor};
        return patch({zero:true});
      case 'power':
        if(isolated)break;
        if(s.phase==='live')return patch({phase:'off'});
        return obstruction(s)?{message:messages[obstruction(s)]}:patch({phase:'live'});
      case 'charge':
        if(!isolated)break;
        if(s.sheet)return {message:messages.remove};
        if(s.phase!=='off')return {message:messages.lock};
        return obstruction(s)?{message:messages[obstruction(s)]}:patch({phase:'charged'});
      case 'isolate':
        if(!isolated)break;
        return s.phase!=='charged'?{message:messages.charge}:patch({phase:'isolated'});
      case 'read':
        if(obstruction(s))return {message:messages[obstruction(s)]};
        if(!['live','isolated'].includes(s.phase))return {message:messages[isolated?'isolate':'ready']};
        return {state:{...s,sampled:true},message:messages.captured};
      case 'reset':
        if(isolated)return patch({phase:'off',sheet:false});
        break;
    }
    return {message:messages.invalid};
  }
  function measure(s){return validate(s)&&s.sampled?def.row(observe(s)):null;}
  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),opts={signal:abort.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:7});
    host.innerHTML=`<div class="practice-force-table">
      <div data-plate-stage><svg viewBox="0 0 400 190" role="img" aria-label="${t(def.name)}">
        <rect width="400" height="190" rx="12" fill="#163a51"/>
        <rect data-plate-sheet x="169" y="54" width="36" height="84" fill="#80cad7"/>
        <rect data-plate-extra x="205" y="54" width="36" height="84" fill="#ad9dcc"/>
        <path data-plate-first d="M135 48V146" stroke="#e9aa5f" stroke-width="12"/>
        <path data-plate-second d="M256 48V146" stroke="#b7dce9" stroke-width="12"/>
      </svg></div><div class="practice-force-controls">
        ${parts.map(part=>`<button type="button" data-plate-part="${part}">${t(partLabels[part])}</button>`).join('')}
        ${keys.map(key=>{const f=def.fields[key];return `<label>${t(f.label)}<input type="number" data-plate-field="${key}"
          min="${f.min/f.scale}" max="${f.max/f.scale}" step="${1/f.scale}"></label>`;}).join('')}
        ${actions.map(action=>`<button type="button" data-plate-action="${action}"${action==='read'?' class="practice-primary"':''}>
          ${t(actionLabels[action])}</button>`).join('')}
      </div><output data-plate-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const adjust=[...host.querySelectorAll('[data-plate-field]')];
    function paint(s){
      for(const button of host.querySelectorAll('[data-plate-part]'))button.setAttribute('aria-pressed',String(s[button.dataset.platePart]));
      for(const part of ['first','second','sheet','extra']){
        q('[data-plate-'+part+']').style.opacity=s[part]?'1':part==='first'||part==='second'?'.22':'0';
      }
      const plate=161+2.42*(s.gap??40);
      q('[data-plate-second]').setAttribute('d',`M${plate} 48V146`);
      const width=plate-154;
      const split=layers?s.fraction/100:1;
      for(const [name,start,fraction] of [['sheet',0,split],['extra',split,1-split]]){
        const block=q('[data-plate-'+name+']');
        block.setAttribute('x',String(146+width*start));
        block.setAttribute('width',String(width*fraction));
      }
      for(const field of adjust){
        const key=field.dataset.plateField;
        field.disabled=s.phase!=='off'&&(key==='area'||isolated&&key!=='dielectric');
        if(field.ownerDocument.activeElement!==field)field.value=s[key]/def.fields[key].scale;
      }
      const row=measure(s), column=def.columns[1];
      q('[data-plate-status]').textContent=row?fmt.format(row[column.key])+' '+column.unit:t(messages[obstruction(s)??'ready']);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.platePart)dispatch({type:'part',key:button.dataset.platePart});
      if(button?.dataset.plateAction)dispatch({type:button.dataset.plateAction});
    },opts);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.plateField;
      if(!key)return;
      const {scale}=def.fields[key];
      dispatch({type:'field',key,value:Math.round(field.valueAsNumber*scale)});
      field.value=getState()[key]/scale;
    },opts);
    paint(getState());
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:def.name,task:def.task,columns:def.columns,initial,validate,apply,observe,measure,mount,
    prompt:['Đặt hai bản tụ lên ray, gắn bộ đo rồi thiết lập nguồn và khe theo bài.',
      'Fit both plates and the instrument. Set the supply and gap for the selected experiment.'],
    limitations:['Bản song song lí tưởng. Tấm lấp đầy khe theo mô hình, bỏ qua hiệu ứng mép và rò điện.',
      'Ideal parallel plates. In the model, the dielectric fills the gap. Edge effects and leakage are neglected.'],
    validateReading(s,row){
      const exact=measure(s);
      return Boolean(exact&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(({key})=>exact[key]===row[key]));
    }};
}

export const capacitor_platePractice=buildPlateCell('capacitor_plate');
export const capacitor_forcePractice=buildPlateCell('capacitor_force');
export const dielectricPractice=buildPlateCell('dielectric');
export const isolated_dielectricPractice=buildPlateCell('isolated_dielectric');
export const layered_dielectricPractice=buildPlateCell('layered_dielectric');
