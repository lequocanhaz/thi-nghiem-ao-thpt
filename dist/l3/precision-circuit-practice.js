import {evaluate} from '../models.js?v=74';

const entry=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const setting=(label,min,max,initial,step=1,scale=1,unit='Ω')=>({label,min,max,initial,step,scale,unit});
const voltage=entry('voltage','Điện áp bộ đo','Meter voltage','mV');
const ohms=entry('resistance','Điện trở đo','Measured resistance','Ω');
const tolerance=.02;
const round=v=>Number(v.toFixed(7))||0;
const known=Object.hasOwn;
const isObject=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const refLengths=[20,40,70],sampleFifths=[2,6,7],referenceMv=1018;
const circuits={
  emf_compensation:{
    title:['Đo suất điện động bằng phương pháp bù','EMF by the compensation method'],
    parts:{rail:['Nguồn và dây bù','Slide-wire supply'],reference:['Nguồn chuẩn','Reference cell'],test:['Nguồn cần đo','Test cell']},
    ports:{G:['Điện kế','Galvanometer'],COM:['COM','COM'],X:['Nguồn dây','Wire supply']},leads:['red','blue'],
    fields:{railSetting:setting(['Mức nguồn dây','Wire supply setting'],1,3,2,1,1,''),
      sampleSetting:setting(['Mẫu nguồn cần đo','Test-cell cartridge'],1,3,2,1,1,'')},
    columns:[entry('unknownLength','Chiều dài cân bằng mẫu','Test balance length','cm'),
      entry('emf','Suất điện động mẫu','Test EMF','V'),entry('referenceLength','Chiều dài cân bằng chuẩn','Reference balance length','cm'),
      entry('gradient','Độ giảm thế trên dây','Slide-wire gradient','mV/cm'),entry('ratio','Tỉ số chiều dài','Length ratio',''),
      entry('railSetting','Mức nguồn dây','Wire supply setting',''),entry('sampleSetting','Mẫu nguồn','Test cartridge','')],
    prompt:['Lắp nguồn dây bù và hai pin. Cắm dây đỏ vào Điện kế, dây xanh vào COM. Kéo con trượt cho điện kế về 0.',
      'Fit the slide-wire supply and both cells. Clip red to Galvanometer and blue to COM. Slide the contact until the meter reads zero.'],
    task:['Dùng nguồn chuẩn 1,018 V tìm chiều dài cân bằng. Chuyển qua nguồn cần đo, cân bằng lần nữa rồi ghi suất điện động.',
      'Find the balance length with the 1.018 V reference. Switch to the test cell, rebalance, and record its EMF.'],
    limits:['Dây bù đồng chất. Nguồn chuẩn là 1,018 V. Bộ dò sai lệch có độ phân giải 0,1 mV.',
      'The slide wire is uniform. The reference cell is 1.018 V. The null detector resolves 0.1 mV.'],
  },
  kelvin_four_wire:{
    title:['Đo điện trở bằng bốn dây Kelvin','Four-wire Kelvin resistance measurement'],
    parts:{supply:['Nguồn dòng','Current source'],specimen:['Mẫu điện trở','Resistor sample']},
    ports:{FP:['I+','I+'],FN:['I−','I−'],SP:['U+ mẫu','Sample U+'],SN:['U− mẫu','Sample U−']},
    leads:['forceRed','forceBlue','senseRed','senseBlue'],
    fields:{sample:setting(['Điện trở mẫu','Sample resistance'],1,500,10,1,100),
      lead:setting(['Điện trở mỗi dây dòng','Resistance per force lead'],1,200,20,1,100),
      current:setting(['Dòng đo','Test current'],1,20,10,1,10,'A')},
    columns:[entry('lead','Điện trở mỗi dây dòng','Resistance per force lead','Ω'),ohms,voltage,
      entry('method','Phép đo (2 hoặc 4 dây)','Measurement (2 or 4 wires)',''),
      entry('sample','Điện trở mẫu','Sample resistance','Ω'),entry('current','Dòng đo','Test current','A')],
    prompt:['Lắp nguồn dòng và mẫu. Nối dây I màu đỏ và xanh dương vào I+, I−. Dùng hai dây U màu cam và xanh lục để đo tại cổng dòng hoặc hai đầu mẫu.',
      'Fit the current source and sample. Connect the red and blue I leads to I+ and I−. Use the orange and teal U clips at the force posts or across the sample.'],
    task:['Giữ điện trở mẫu cố định. So sánh hai cách kẹp dây U khi thay điện trở dây cấp dòng.',
      'Hold sample resistance fixed. Compare the two sense-clip placements when the force-lead resistance changes.'],
    limits:['Nguồn dòng và vôn kế lý tưởng. Dây cảm biến bỏ qua dòng, tự nung nóng và điện áp tiếp xúc. Bộ đo tới 6 chữ số có nghĩa.',
      'The current source and meter are ideal. Sense current, self-heating, and contact voltage are omitted. The meter displays up to six significant digits.'],
  },
  star_delta:{
    title:['Biến đổi điện trở sao–tam giác','Star–delta resistor conversion'],
    parts:{R1:['Điện trở 1','Resistor 1'],R2:['Điện trở 2','Resistor 2'],R3:['Điện trở 3','Resistor 3']},
    ports:{A:['A','A'],B:['B','B'],C:['C','C']},leads:['red','blue'],
    fields:{r1:setting(['Nhánh sao A','Star branch A'],10,100,30,5),
      r2:setting(['Nhánh sao B','Star branch B'],10,100,40,5),
      r3:setting(['Nhánh sao C','Star branch C'],10,100,50,5)},
    columns:[entry('pair','Cặp đo (1 AB · 2 BC · 3 CA)','Port pair (1 AB · 2 BC · 3 CA)',''),ohms,
      entry('model','Mạch (1 sao · 2 tam giác)','Network (1 star · 2 delta)',''),
      entry('part1','Điện trở A hoặc AB','Resistance A or AB','Ω'),
      entry('part2','Điện trở B hoặc BC','Resistance B or BC','Ω'),
      entry('part3','Điện trở C hoặc CA','Resistance C or CA','Ω')],
    prompt:['Lắp ba điện trở vào tấm sao hoặc tấm tam giác. Kẹp ôm kế vào hai cực và để cực còn lại hở.',
      'Fit three resistors to the star or delta board. Clip the ohmmeter to any two terminals and leave the third open.'],
    task:['So sánh điện trở giữa AB, BC và CA khi đổi từ tấm sao sang tấm tam giác tương đương.',
      'Compare the resistances across AB, BC, and CA when replacing the star board with its equivalent delta.'],
    limits:['Ba điện trở tuyến tính. Ôm kế lý tưởng với tối đa 6 chữ số có nghĩa. Mỗi lần chỉ lắp một tấm mạch.',
      'All three resistors are linear. The ideal ohmmeter displays up to six significant digits. One board is connected at a time.'],
  },
};
export {circuits};
export const captions={
  reference:['Nguồn chuẩn','Reference'],test:['Nguồn cần đo','Test cell'],
  star:['Tấm sao','Star board'],delta:['Tấm tam giác','Delta board'],
  red:['Dây đỏ','Red clip'],blue:['Dây xanh','Blue clip'],
  forceRed:['Dây I+','Force I+'],forceBlue:['Dây I−','Force I−'],
  senseRed:['Dây U+','Sense U+'],senseBlue:['Dây U−','Sense U−'],
};
const messages={
  parts:['Lắp đủ linh kiện trước khi đóng nguồn.','Fit the required components before applying power.'],
  open:['Còn dây chưa cắm.','One or more leads are unplugged.'],
  same:['Hai đầu kẹp thuộc cùng một cặp đang ở cùng cổng.','Both clips of the same pair are on the same terminal.'],
  wrong:['Nối lại vào đúng cổng theo sơ đồ.','Reconnect the clips to the terminals in the instructions.'],
  mixed:['Hai dây U phải cùng ở cặp I hoặc cùng ở cặp U trên mẫu.','Connect both sense clips across the force pair or both directly across the sample.'],
  off:['Đóng nguồn để đọc bộ đo.','Apply power to read the meter.'],
  live:['Ngắt nguồn trước khi thay linh kiện hoặc đổi dây.','Switch power off before moving clips or replacing parts.'],
  rail:['Kéo con trượt cho bộ dò về 0 rồi đọc lại.','Move the contact until the null detector reads zero.'],
  reference:['Cân bằng và đọc nguồn chuẩn trước.','Find and capture the reference null first.'],
  calibration:['Đã lưu điểm bù chuẩn. Chuyển sang nguồn cần đo.','Reference null captured. Select the test cell.'],
  captured:['Đã đọc bộ đo, có thể ghi số.','Reading captured. Record the trial.'],
  invalid:['Thiết lập không nằm trong thang đo.','The setting is outside the valid range.'],
};

const format=(t,value)=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6}).format(value);
const fieldValue=(state,config,key)=>state[key]/config.fields[key].scale;
const pairOf=(a,b)=>['AB','BC','AC'].indexOf([a,b].sort().join(''));
const isContactPosition=value=>Number.isInteger(value)&&value>=0&&value<=100&&value%2===0;
function starParts(state){
  if(state.model==='star')return [state.r1,state.r2,state.r3];
  const delta=evaluate('star_delta',state);
  return [delta.rab,delta.rbc,delta.rca];
}
function emfOffset(state){
  const reference=refLengths[state.railSetting-1];
  const target=state.source==='reference'?reference:reference*sampleFifths[state.sampleSetting-1]/5;
  return referenceMv*(state.contact-target)/reference;
}

function makePrecision(id){
  const config=circuits[id],nullRail=id==='emf_compensation',kelvin=id==='kelvin_four_wire',star=id==='star_delta';
  const partKeys=Object.keys(config.parts),fieldKeys=Object.keys(config.fields);
  const complete=(1<<partKeys.length)-1,ports=['out',...Object.keys(config.ports)];
  const initial=()=>({...Object.fromEntries(fieldKeys.map(key=>[key,config.fields[key].initial])),
    ...Object.fromEntries(config.leads.map(key=>[key,'out'])),power:false,sampled:false,mounted:0,
    ...(star?{model:'star',delta:0}:nullRail?{source:'reference',contact:0,referenceMark:null}:{})});
  const mask=state=>star&&state.model==='delta'?'delta':'mounted';
  const fitted=(state,key)=>Boolean(state[mask(state)]&(1<<partKeys.indexOf(key)));
  const allForces=state=>state.forceRed==='FP'&&state.forceBlue==='FN';
  function diagnose(state){
    if(state[mask(state)]!==complete)return 'parts';
    if(config.leads.some(lead=>state[lead]==='out'))return 'open';
    if(kelvin){
      if(state.forceRed===state.forceBlue||state.senseRed===state.senseBlue)return 'same';
      if(!allForces(state)||!['FP','SP'].includes(state.senseRed)||!['FN','SN'].includes(state.senseBlue))return 'wrong';
      if((state.senseRed==='FP')!==(state.senseBlue==='FN'))return 'mixed';
      return null;
    }
    if(state.red===state.blue)return 'same';
    if(nullRail&&(state.red!=='G'||state.blue!=='COM'))return 'wrong';
    return null;
  }
  function validField(key,value){
    if(!known(config.fields,key)||!Number.isInteger(value))return false;
    const {min,max,step}=config.fields[key];
    return value>=min&&value<=max&&(value-min)%step===0;
  }
  const validMask=value=>Number.isInteger(value)&&value>=0&&value<=complete;
  function validate(state){
    return isObject(state)&&Object.keys(state).length===fieldKeys.length+config.leads.length+3+(nullRail?3:star?2:0)&&
      fieldKeys.every(key=>validField(key,state[key]))&&config.leads.every(key=>ports.includes(state[key]))&&validMask(state.mounted)&&
      typeof state.power==='boolean'&&typeof state.sampled==='boolean'&&(!state.power||!diagnose(state))&&(!state.sampled||state.power)&&
      (!star||['star','delta'].includes(state.model)&&validMask(state.delta))&&
      (!nullRail||['reference','test'].includes(state.source)&&isContactPosition(state.contact)&&
        (state.referenceMark===null||state.referenceMark===refLengths[state.railSetting-1])&&
        (!state.sampled||state.source==='test'&&state.referenceMark!==null&&Math.abs(emfOffset(state))<tolerance));
  }
  const failure=code=>({message:messages[code]});
  function apply(state,action){
    if(!validate(state)||!isObject(action))return failure('invalid');
    const {type,key,value}=action;
    if(type==='power'){
      const issue=state.power?null:diagnose(state);
      return issue?failure(issue):{state:{...state,power:!state.power,sampled:false}};
    }
    if(type==='read'){
      if(!state.power)return failure(diagnose(state)??'off');
      if(nullRail){
        if(Math.abs(emfOffset(state))>=tolerance)return failure('rail');
        if(state.source==='reference')return {state:{...state,referenceMark:state.contact},message:messages.calibration};
        if(state.referenceMark===null)return failure('reference');
      }
      return {state:{...state,sampled:true},message:messages.captured};
    }
    if(type==='contact'&&nullRail&&isContactPosition(value))return {state:{...state,contact:value,sampled:false}};
    if(type==='field'&&validField(key,value)){
      if(state.power&&!(kelvin&&key==='current'))return failure('live');
      return {state:{...state,[key]:value,sampled:false,...(key==='railSetting'?{referenceMark:null}:{})}};
    }
    if(state.power)return failure('live');
    if(type==='part'&&known(config.parts,key)){
      const active=mask(state);
      return {state:{...state,[active]:state[active]^(1<<partKeys.indexOf(key)),
        ...(nullRail&&key!=='test'?{referenceMark:null}:{})}};
    }
    if(type==='lead'&&config.leads.includes(key)&&ports.includes(value))return {state:{...state,[key]:value}};
    if(type==='model'&&star)return {state:{...state,model:state.model==='star'?'delta':'star'}};
    if(type==='model'&&nullRail)return {state:{...state,source:state.source==='reference'?'test':'reference'}};
    if(type==='unplug')return {state:{...state,...Object.fromEntries(config.leads.map(lead=>[lead,'out']))}};
    return failure('invalid');
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const fields=Object.fromEntries(fieldKeys.map(key=>[key,fieldValue(state,config,key)]));
    let result;
    if(nullRail){
      const input={unknownLength:state.contact,referenceLength:state.referenceMark};
      result={...fields,...input,...evaluate(id,input)};
    }else if(kelvin){
      const values=evaluate(id,fields),four=state.senseRed==='SP',resistance=four?values.fourWire:values.twoWire;
      result={...fields,resistance,voltage:1000*fields.current*resistance,method:four?4:2};
    }else{
      const pair=pairOf(state.red,state.blue),parts=starParts(state),delta=state.model==='delta';
      const other=parts[(pair+1)%3]+parts[(pair+2)%3];
      const resistance=delta?parts[pair]*other/(parts[pair]+other):parts[pair]+parts[(pair+1)%3];
      result={pair:pair+1,resistance,model:delta?2:1,part1:parts[0],part2:parts[1],part3:parts[2]};
    }
    return Object.fromEntries(config.columns.map(({key})=>[key,round(result[key])]));
  }
  function readout(state,t){
    const row=measure(state);
    if(nullRail&&state.power)return row?`${format(t,row.emf)} V`:`${format(t,Math.round(emfOffset(state)*10)/10)} mV`;
    if(row)return kelvin?`${format(t,row.voltage)} mV`:`${format(t,row.resistance)} Ω`;
    return '—';
  }
  return {id,name:config.title,prompt:config.prompt,task:config.task,columns:config.columns,limitations:config.limits,
    initial,validate,apply,measure,fitted,readout,partValues:starParts,
    mount:(host,api)=>attachPrecision(host,api,id,diagnose),
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&isObject(row)&&Object.keys(row).length===config.columns.length&&
        config.columns.every(({key})=>row[key]===expected[key]));
    }};
}

export const emf_compensationPractice=makePrecision('emf_compensation');
export const kelvin_four_wirePractice=makePrecision('kelvin_four_wire');
export const star_deltaPractice=makePrecision('star_delta');
const labs={emf_compensation:emf_compensationPractice,kelvin_four_wire:kelvin_four_wirePractice,star_delta:star_deltaPractice};

function attachPrecision(host,{getState,dispatch,t},id,diagnose){
  const practice=labs[id],config=circuits[id],rail=id==='emf_compensation',star=id==='star_delta';
  const partKeys=Object.keys(config.parts),length=partKeys.length+config.leads.length;
  const total=length+(rail?8:3);
  const example=rail?{red:'G',blue:'COM'}:star?{red:'A',blue:'B'}:
    {forceRed:'FP',forceBlue:'FN',senseRed:'SP',senseBlue:'SN'};
  const empty=s=>!s.power&&!s.mounted&&!s.delta&&!s.referenceMark&&config.leads.every(key=>s[key]==='out');
  const abort=new AbortController(),listener={signal:abort.signal};
  const button=(key,caption,part='')=>`<button type="button" data-precision-action="${key}" ${part}>${t(caption)}</button>`;
  host.innerHTML=`<div class="practice-precision-circuit">
    <div class="precision-guide" data-precision-guide>
      <div class="precision-progress">
        <strong data-precision-step></strong>
        <progress data-precision-progress max="${total}" value="1" aria-label="${t(['Bước thực hành','Experiment step'])}"></progress>
        <span data-precision-count></span>
      </div>
      <div class="precision-directions" role="status" aria-atomic="true">
        <strong data-precision-route></strong>
        <span data-precision-instruction></span>
      </div>
      <button type="button" data-precision-assemble title="${t(['Lắp linh kiện và nối dây, giữ nguồn tắt','Fit parts and leads with power off'])}">${t(['Lắp mẫu','Quick setup'])}</button>
    </div>
    <div data-precision-circuit-stage>
      <svg viewBox="0 0 420 165" role="img" aria-label="${t(config.title)}"><g data-precision-diagram></g></svg>
      <output data-precision-meter aria-live="polite">—</output>
    </div>
    <div class="practice-precision-controls">
      ${Object.entries(config.parts).map(([key,name])=>button('part',name,`data-precision-part="${key}"`)).join('')}
      ${rail||star?button('model',rail?['Đổi nguồn so sánh','Switch cell']:['Đổi tấm mạch','Switch board']):''}
      ${button('unplug',['Rút dây','Unplug clips'])}
      ${button('power',['Đóng nguồn','Apply power'])}
      ${button('read',['Đọc bộ đo','Read meter'],'class="practice-primary"')}
    </div>
    <div class="practice-precision-controls">
      ${rail?`<label>${t(['Con trượt dây bù (cm)','Slide-wire contact (cm)'])}<input type="range" min="0" max="100" step="2" data-precision-contact></label>`:''}
      ${Object.entries(config.fields).map(([key,{label,min,max,step,scale,unit}])=>
        `<label>${t(label)}${unit?' ('+unit+')':''}<input type="number" min="${min/scale}" max="${max/scale}" step="${step/scale}" data-precision-field="${key}"></label>`).join('')}
      ${config.leads.map(key=>`<label>${t(captions[key])}<select data-precision-lead="${key}">
        <option value="out">${t(['Chưa nối','Unplugged'])}</option>${Object.entries(config.ports).map(([name,caption])=>
          `<option value="${name}">${t(caption)}</option>`).join('')}</select></label>`).join('')}
    </div>
    <output data-precision-status aria-live="off"></output>
  </div>`;
  const q=selector=>host.querySelector(selector);
  const parts=[...host.querySelectorAll('[data-precision-part]')],settings=[...host.querySelectorAll('[data-precision-field]')];
  const wires=[...host.querySelectorAll('[data-precision-lead]')],position=q('[data-precision-contact]'),power=q('[data-precision-action=power]');
  const model=q('[data-precision-action=model]'),unplug=q('[data-precision-action=unplug]');
  const panel=q('[data-precision-guide]'),assemble=q('[data-precision-assemble]'),read=q('[data-precision-action=read]');
  const step=q('[data-precision-step]'),progress=q('[data-precision-progress]'),count=q('[data-precision-count]');
  const route=q('[data-precision-route]'),instruction=q('[data-precision-instruction]');
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  let previous;
  function show(index,title,detail,next,warning=false){
    text(step,t(['Bước ','Step '])+index+'/'+total);
    progress.value=index;
    text(route,title);
    text(instruction,t(detail));
    panel.dataset.warning=String(warning);
    previous?.removeAttribute('data-precision-next');
    next?.setAttribute('data-precision-next','');
    previous=next;
  }
  function guideRail(s){
    const marked=s.referenceMark!==null,reference=s.source==='reference';
    if((reference&&marked)||(!reference&&!marked)){
      const action=marked?['Chọn nguồn cần đo','Select the test cell']:['Chọn nguồn chuẩn','Select the reference cell'];
      const title=marked?t(['Đã lưu điểm chuẩn','Reference saved'])+' · '+s.referenceMark+' cm':
        t(['Cần đo nguồn chuẩn trước','Measure the reference first']);
      return show(marked?9:6,title,s.power?
        ['Bấm Ngắt nguồn trước khi đổi nguồn so sánh.','Select Power off before switching cells.']:
        [action[0]+' bằng nút đổi nguồn.',action[1]+' using the cell switch.'],s.power?power:model,!marked);
    }
    const cell=t(captions[s.source]);
    if(!s.power)return show(reference?6:10,cell+(reference?' · '+format(t,referenceMv/1000)+' V':' · Eₓ'),
      ['Bấm Đóng nguồn để tìm điểm cân bằng.','Select Apply power to find the balance point.'],power);
    const offset=emfOffset(s),title=cell+' · '+s.contact+' cm · '+practice.readout(s,t);
    if(Math.abs(offset)>=tolerance)return show(reference?7:11,title,offset<0?
      ['Tăng chiều dài dây bù đến khi điện kế chỉ 0 mV.','Increase the contact length until the meter reads 0 mV.']:
      ['Giảm chiều dài dây bù đến khi điện kế chỉ 0 mV.','Decrease the contact length until the meter reads 0 mV.'],position);
    return show(reference?8:12,title,reference?
      ['Bấm Đọc bộ đo để lưu chiều dài cân bằng chuẩn.','Select Read meter to save the reference length.']:
      ['Bấm Đọc bộ đo để tìm suất điện động của nguồn cần đo.','Select Read meter to determine the test EMF.'],read);
  }
  function guide(s){
    assemble.hidden=!empty(s);
    const plugged=config.leads.filter(k=>s[k]!=='out').length;
    text(count,plugged+'/'+config.leads.length+t([' dây',' leads']));
    const missing=partKeys.filter(k=>!practice.fitted(s,k));
    if(missing.length){
      const key=missing[0],i=partKeys.indexOf(key);
      let detail;
      if(star){
        const branch=(s.model==='star'?['A','B','C']:['AB','BC','CA'])[i];
        detail=s.model==='star'?
          ['Lắp vào nhánh nối '+branch+' với tâm của tấm sao.','Fit the branch from '+branch+' to the star centre.']:
          ['Lắp vào cạnh '+branch+' của tấm tam giác.','Fit side '+branch+' of the delta board.'];
      }else detail={
        rail:['Lắp dây bù dọc theo thước 0–100 cm.','Fit the slide wire along the 0–100 cm scale.'],
        reference:['Gắn nguồn chuẩn 1,018 V để hiệu chuẩn dây bù.','Fit the 1.018 V cell to calibrate the slide wire.'],
        test:['Gắn nguồn cần đo. Hãy cân bằng nguồn chuẩn trước.','Fit the test cell. Balance the reference first.'],
        supply:['Lắp nguồn dòng và giữ nguồn tắt khi nối dây.','Fit the current source. Leave it off while wiring.'],
        specimen:['Gắn điện trở mẫu vào giá đo Kelvin.','Fit the sample resistor to the Kelvin fixture.']
      }[key];
      return show(partKeys.length-missing.length+1,t(['Lắp dụng cụ','Fit component'])+' · '+t(config.parts[key]),detail,parts[i]);
    }
    // Keep every valid pair, even when the student starts with the second clip.
    let targets;
    if(star){
      const ports=Object.keys(config.ports);
      targets={red:ports.filter(p=>s.red!=='out'||p!==s.blue),blue:ports.filter(p=>p!==s.red)};
    }else if(rail)targets={red:['G'],blue:['COM']};
    else{
      const four=s.senseRed==='SP',two=s.senseRed==='FP';
      targets={forceRed:['FP'],forceBlue:['FN'],
        senseRed:four||two?[s.senseRed]:s.senseBlue==='SN'?['SP']:s.senseBlue==='FN'?['FP']:['SP','FP'],
        senseBlue:four?['SN']:two?['FN']:['SN','FN']};
    }
    const needed=config.leads.filter(k=>!targets[k].includes(s[k]));
    if(needed.length){
      const key=needed.find(k=>s[k]!=='out')??needed[0],wrong=s[key]!=='out',options=targets[key].map(p=>t(config.ports[p]));
      const lead=t(captions[key]),target=options.join(t([' hoặc ',' or ']));
      const detail=star?(wrong?['Hai kẹp đang trùng cọc. Chuyển kẹp xanh sang cọc khác.','Both clips share a post. Move blue to another post.']:
        ['Chọn hai cọc khác nhau và để cọc thứ ba hở.','Choose any two distinct posts. Leave the third open.']):
        rail?['Dây đỏ vào Điện kế, dây xanh vào COM. Để trống cọc Nguồn dây.','Connect red to Galvanometer and blue to COM. Leave Wire supply open.']:
        key.startsWith('force')?['Nối dây dòng màu đỏ vào I+, màu xanh dương vào I−.','Connect red to I+ and blue to I− for the current path.']:
        ['Kẹp U+ cam và U− xanh lục vào hai đầu mẫu (4 dây) hoặc cặp I (2 dây).','Clip orange U+ and teal U− across the sample (4 wires) or both I posts (2 wires).'];
      return show(length-needed.length+1,(wrong?t(['Sửa dây · ','Correct · ']):'')+lead+' → '+target,
        detail,wires[config.leads.indexOf(key)],wrong);
    }
    if(s.sampled){
      const row=practice.measure(s);
      const result=rail?'Eₓ = '+format(t,row.emf)+' V':'R = '+format(t,row.resistance)+' Ω';
      return show(total,result,rail?
        ['Bấm Ghi số đo để lưu hai chiều dài cân bằng và suất điện động.','Select Record reading to save both lengths and the EMF.']:
        star?['Bấm Ghi số đo, ngắt nguồn rồi so sánh cùng cặp cực trên tấm kia.','Record the reading, power off and compare the same pair on the other board.']:
        ['Bấm Ghi số đo, ngắt nguồn rồi đổi cách kẹp hai dây U.','Record the reading, power off and change the sense-clip pair.']);
    }
    if(rail)return guideRail(s);
    const method=star?t(captions[s.model])+' · '+['AB','BC','CA'][pairOf(s.red,s.blue)]:
      t(s.senseRed==='SP'?['Kelvin · 4 dây','Kelvin · 4 wires']:['Đo 2 dây','2-wire measurement']);
    if(!s.power)return show(total-2,method,['Đã nối đúng. Bấm Đóng nguồn.','Wiring ready. Select Apply power.'],power);
    return show(total-1,method,star?['Bấm Đọc bộ đo để đo điện trở giữa hai cực.','Select Read meter to measure the resistance across the pair.']:
      ['Bấm Đọc bộ đo để lấy điện áp và tính R = U/I.','Select Read meter to capture voltage and calculate R = U/I.'],read);
  }
  assemble.addEventListener('click',()=>{
    if(!empty(getState()))return;
    for(const key of partKeys)if(!dispatch({type:'part',key}))return;
    for(const key of config.leads)if(!dispatch({type:'lead',key,value:example[key]}))return;
  },listener);
  function paint(state){
    const issue=diagnose(state);
    for(const installed of parts){
      installed.setAttribute('aria-pressed',String(practice.fitted(state,installed.dataset.precisionPart)));
      installed.disabled=state.power;
    }
    for(const field of settings){
      const key=field.dataset.precisionField;
      if(field.ownerDocument.activeElement!==field)field.value=fieldValue(state,config,key);
      field.disabled=state.power&&key!=='current';
    }
    for(const wire of wires){
      wire.value=state[wire.dataset.precisionLead];
      wire.disabled=state.power;
    }
    if(position)position.value=state.contact;
    guide(state);
    if(model){
      const target=rail?(state.source==='reference'?['Đổi sang nguồn cần đo','Switch to test cell']:['Đổi sang nguồn chuẩn','Switch to reference']):
        state.model==='star'?['Đổi sang tấm tam giác','Switch to delta']:['Đổi sang tấm sao','Switch to star'];
      model.textContent=t(state.power?captions[state.source??state.model]:target);
      model.disabled=state.power;
    }
    unplug.disabled=state.power;
    power.textContent=t(state.power?['Ngắt nguồn','Power off']:['Đóng nguồn','Apply power']);
    power.setAttribute('aria-pressed',String(state.power));
    q('[data-precision-meter]').value=practice.readout(state,t);
    q('[data-precision-status]').value=issue?t(messages[issue]):instruction.textContent;
    q('[data-precision-diagram]').innerHTML=schematic(id,state,practice,t);
  }
  host.addEventListener('click',event=>{
    const control=event.target.closest('[data-precision-action]');
    if(!control)return;
    const type=control.dataset.precisionAction;
    dispatch(type==='part'?{type,key:control.dataset.precisionPart}:{type});
  },listener);
  host.addEventListener('change',event=>{
    const control=event.target,key=control.dataset.precisionField,clip=control.dataset.precisionLead;
    if(key){
      const value=Math.round(control.valueAsNumber*config.fields[key].scale);
      if(Number.isFinite(value))dispatch({type:'field',key,value});
      control.value=fieldValue(getState(),config,key);
    }else if(clip){
      dispatch({type:'lead',key:clip,value:control.value});
      control.value=getState()[clip];
    }
  },listener);
  position?.addEventListener('input',()=>dispatch({type:'contact',value:position.valueAsNumber}),listener);
  paint(getState());
  return {paint,connectView(_shell,stage){stage.before(panel);},destroy:()=>abort.abort()};
}

function schematic(id,state,practice,t){
  const trace=path=>`<path d="${path}" stroke="#98efdd" stroke-width="3" fill="none"/>`;
  const label=(x,z,name)=>`<text x="${x}" y="${z}" fill="#eefcfc" text-anchor="middle">${name}</text>`;
  const item=(x,z,name,part)=>`<g opacity="${practice.fitted(state,part)?1:.45}">
    <rect x="${x-26}" y="${z-14}" width="52" height="25" rx="5" fill="#eab969"/>${label(x,z+3,name)}</g>`;
  const rail=id==='emf_compensation';
  let diagram;
  if(rail){
    const x=80+2.55*state.contact;
    diagram=trace(`M80 30H335M${x} 30v18V74H334V113H80V30`)+
      item(210,30,'0–100 cm','rail')+item(162,113,state.source==='reference'?format(t,1.018)+' V':'Eₓ',state.source)+
      label(300,68,'G')+`<circle cx="${x}" cy="34" r="6" fill="#ffa544"/>`;
  }else if(id==='kelvin_four_wire'){
    diagram=trace('M58 53H365V110H58Z M114 53V82H306V53')+
      item(214,53,'Rₓ','specimen')+item(211,110,'I','supply')+label(78,39,'I+')+label(344,39,'I−')+
      label(126,101,'U+')+label(297,101,'U−');
  }else{
    const [a,b,c]=practice.partValues(state).map(value=>format(t,value)+' Ω');
    diagram=trace(state.model==='star'?'M76 24L210 66L346 24 M210 66V117':'M76 24H346L210 117Z')+
      item(142,state.model==='star'?46:24,a,'R1')+item(277,state.model==='star'?46:69,b,'R2')+
      item(state.model==='star'?210:140,state.model==='star'?89:69,c,'R3')+label(70,43,'A')+label(356,43,'B')+label(210,134,'C');
  }
  const config=circuits[id];
  const leads=config.leads.map(key=>t(config.ports[state[key]]??['−','−'])).join(' · ');
  return `<rect width="420" height="165" rx="10" fill="#183949"/>${diagram}${label(210,151,leads)}`;
}
