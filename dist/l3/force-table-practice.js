import {evaluateAtlas} from '../atlas-catalog.js?v=54';

const configs={
  vector_sum:{
    name:['Tổng hợp hai lực','Resultant of two forces'],
    task:['Giữ hai lực kéo rồi đổi góc giữa hai dây. So sánh hai thành phần và độ lớn của hợp lực.',
      'Keep both tensions constant while changing the angle between the cords. Compare the components and magnitude of the resultant.'],
    parts:['first','second','meter'],
  },
  vector_components:{
    name:['Phân tích lực theo hai trục','Resolution of a force into components'],
    task:['Giữ độ lớn lực kéo rồi đổi hướng. So sánh số đo hai đầu dò tại 0°, 45° và 90°.',
      'Keep the tension constant while changing its direction. Compare the two load-cell readings at 0°, 45°, and 90°.'],
    parts:['first','sensorX','sensorY'],
  },
};
export const partNames={
  first:['Lực kế A','Spring gauge A'],second:['Lực kế B','Spring gauge B'],
  meter:['Cụm đầu dò X–Y','X–Y load cells'],sensorX:['Đầu dò X','X load cell'],sensorY:['Đầu dò Y','Y load cell'],
};
const missing={
  first:['Gắn lực kế A vào vòng nối.','Connect spring gauge A to the ring.'],
  second:['Gắn thêm lực kế B vào vòng nối.','Connect spring gauge B to the ring.'],
  meter:['Gắn cụm đầu dò X–Y để giữ vòng ở tâm bàn.','Fit the X–Y load cells to hold the ring at the center.'],
  sensorX:['Gắn đầu dò vào ray X.','Fit a load cell to the X rail.'],
  sensorY:['Gắn đầu dò vào ray Y.','Fit a load cell to the Y rail.'],
};
const limits={forceA:[0,60],forceB:[0,60],angle:[0,90]};
const settings={
  forceA:['Lực kéo A (N)','Tension A (N)'],
  forceB:['Lực kéo B (N)','Tension B (N)'],
  angle:['Góc của dây kéo (°)','Pull direction (°)'],
};
const invalid=['Thiết lập vượt quá thang của dụng cụ.','The setting is outside the instrument range.'];
const required=['Gắn lực kế vào vòng nối trước khi kéo.','Connect the gauge to the ring before pulling.'];
const ready=['Có thể đọc số chỉ trên bộ đo.','The load-cell panel is ready to read.'];
const sampled=['Đã đọc đầu dò. Ghi số đo rồi thay thiết lập cho lượt tiếp theo.','The load cells have been read. Record the readings before changing the setup.'];
const inRange=(key,value)=>Object.hasOwn(limits,key)&&Number.isInteger(value)&&value>=limits[key][0]&&value<=limits[key][1];
const record=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const round=value=>Number(value.toFixed(3))||0;
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});

export function createPractice(id){
  const {name,task,parts}=configs[id], sum=id==='vector_sum';
  const inputs=sum?['forceA','forceB','angle']:['forceA','angle'];
  const issue=state=>parts.find(part=>!state[part]);
  const initial=()=>({forceA:20,...(sum?{forceB:30}:{}),angle:30,sampled:false,
    ...Object.fromEntries(parts.map(part=>[part,false]))});
  function validate(state){
    return record(state)&&Object.keys(state).length===inputs.length+parts.length+1&&
      inputs.every(key=>inRange(key,state[key]))&&parts.every(key=>typeof state[key]==='boolean')&&
      typeof state.sampled==='boolean'&&(!state.sampled||!issue(state));
  }
  function apply(state,action){
    if(!validate(state)||!record(action))return {message:invalid};
    const update=changes=>({state:{...state,...changes,sampled:false}});
    switch(action.type){
      case 'part':
        if(parts.includes(action.part))return update({[action.part]:!state[action.part]});
        break;
      case 'set':
        if(inputs.includes(action.key)&&inRange(action.key,action.value))return update({[action.key]:action.value});
        break;
      case 'pull':{
        const force=action.part==='first'?'forceA':'forceB';
        if(!inputs.includes(force)||!inRange(force,action.force)||!inRange('angle',action.angle))break;
        if(!state[action.part])return {message:required};
        return update({[force]:action.force,...(!sum||action.part==='second'?{angle:action.angle}:{})});
      }
      case 'read':{
        const problem=issue(state);
        return problem?{message:missing[problem]}:{state:{...state,sampled:true},message:sampled};
      }
    }
    return {message:invalid};
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const {forceA,forceB,angle}=state;
    const {fx,fy,result}=evaluateAtlas(id,{force:forceA/2,second:forceB/2,angle});
    return {angle,forceA:forceA/2,...(sum?{forceB:forceB/2}:{}),fx:round(fx),fy:round(fy),result:round(result)};
  }
  const columns=[col('angle','Góc dây kéo','Pull direction','°'),col('forceA','Lực kéo A','Tension A','N'),
    ...(sum?[col('forceB','Lực kéo B','Tension B','N')]:[]),
    col('fx','Thành phần X','X component','N'),col('fy','Thành phần Y','Y component','N'),
    col('result',sum?'Hợp lực':'Độ lớn lực kéo',sum?'Resultant':'Pull magnitude','N')];

  function mount(host,{getState,dispatch,t}){
    const controller=new AbortController(), options={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
    host.innerHTML=`<div class="practice-force-table">
      <div data-force-stage><svg viewBox="0 0 400 250" role="img" aria-label="${t(['Bàn kéo vòng nối','Force table and connection ring'])}">
        <rect fill="#164058" width="400" height="250" rx="12"/>
        <circle cx="179" cy="133" r="94" fill="#214f65" stroke="#b4d8e8" stroke-width="2"/>
        <path d="M54 133H305M179 232V25" stroke="#a3c3d4" stroke-dasharray="4 4"/>
        <g fill="none" stroke-linecap="round">
          <path data-force-line="first" stroke="#ffc15c" stroke-width="8"/>
          <path data-force-line="second" stroke="#75d8ff" stroke-width="8"/>
        </g>
        <circle cx="179" cy="133" r="9" fill="#143c4f" stroke="#f8f1dd" stroke-width="4"/>
        <g fill="#eaf7ff" font-size="16" font-family="system-ui"><text x="309" y="139">+X</text><text x="190" y="30">+Y</text></g>
      </svg></div>
      <div class="practice-force-controls">
        ${parts.map(part=>`<button type="button" data-force-part="${part}" aria-pressed="false">${t(partNames[part])}</button>`).join('')}
        ${inputs.map(key=>`<label>${t(settings[key])} <input type="number" data-force-setting="${key}" min="0"
           max="${key==='angle'?90:30}" step="${key==='angle'?1:.5}"></label>`).join('')}
        <button type="button" class="practice-primary" data-force-read>${t(['Đọc bộ đo','Read the load cells'])}</button>
      </div><output data-force-output role="status"></output>
    </div>`;
    const partButtons=[...host.querySelectorAll('[data-force-part]')];
    const inputsByKey=[...host.querySelectorAll('[data-force-setting]')];
    const output=host.querySelector('[data-force-output]');
    function paint(state){
      for(const button of partButtons)button.setAttribute('aria-pressed',String(state[button.dataset.forcePart]));
      for(const field of inputsByKey){
        const key=field.dataset.forceSetting;
        if(field.ownerDocument.activeElement!==field)field.value=state[key]/(key==='angle'?1:2);
      }
      for(const path of host.querySelectorAll('[data-force-line]')){
        const first=path.dataset.forceLine==='first';
        const bearing=sum&&first?0:state.angle*Math.PI/180;
        const length=33+(first?state.forceA:state.forceB)*1.13;
        path.setAttribute('d',state[path.dataset.forceLine]?`M179 133l${length*Math.cos(bearing)} ${-length*Math.sin(bearing)}`:'');
      }
      const row=measure(state), problem=issue(state);
      output.textContent=row?`X ${fmt.format(row.fx)} N · Y ${fmt.format(row.fy)} N · |F| ${fmt.format(row.result)} N`:t(problem?missing[problem]:ready);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.hasAttribute('data-force-read'))dispatch({type:'read'});
      else if(button?.dataset.forcePart)dispatch({type:'part',part:button.dataset.forcePart});
    },options);
    host.addEventListener('change',event=>{
      const field=event.target, key=field.dataset.forceSetting;
      if(!key)return;
      dispatch({type:'set',key,value:field.valueAsNumber*(key==='angle'?1:2)});
      field.value=getState()[key]/(key==='angle'?1:2);
    },options);
    paint(getState());
    return {paint,destroy:()=>controller.abort()};
  }
  return {id,name,task,
    prompt:['Gắn dây của lực kế vào vòng. Kéo tay cầm để đặt lực và hướng. Gắn đầu dò rồi đọc số chỉ.',
      'Connect the spring gauge to the ring. Pull the handle to set the tension and direction. Fit the load cells before reading.'],
    limitations:['Vòng đứng yên tại tâm bàn. Hai đầu dò ghi phản lực theo trục, màn hình đã đổi dấu để hiện lực kéo lên vòng. Dây và cảm biến lí tưởng, độ chia 0,001 N.',
      'The ring remains stationary at the center. The display reverses the two support reactions to show the applied force. Ideal cords and sensors with a resolution of 0.001 N.'],
    columns,initial,validate,apply,measure,mount,
    validateReading(state,reading){
      const expected=measure(state);
      return Boolean(expected&&record(reading)&&Object.keys(reading).length===columns.length&&columns.every(({key})=>reading[key]===expected[key]));
    }
  };
}

export const vector_sumPractice=createPractice('vector_sum');
export const vector_componentsPractice=createPractice('vector_components');
