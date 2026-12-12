import {evaluate} from '../models.js?v=74';

const messages={
  source:['Lắp nguồn hai tia song song vào đầu ray.','Fit the parallel-beam source to the end of the rail.'],
  lens:['Lắp thấu kính thứ nhất.','Fit the first lens.'],
  second:['Lắp thấu kính thứ hai.','Fit the second lens.'],
  clamp:['Kẹp hai thấu kính sát nhau để dùng mô hình kính mỏng.','Clamp the two lenses in contact to use the thin-lens model.'],
  screen:['Lắp màn đo có thể trượt dọc ray.','Fit the sliding measurement screen.'],
  dark:['Bật nguồn sáng trước khi đọc.','Turn on the source before taking readings.'],
  focus:['Dịch màn cho hai vết sáng chập nhau.','Slide the screen until the two light spots coincide.'],
  diverging:['Hai tia ló phân kì. Đọc khoảng cách vết sáng ở mốc 10 cm và 30 cm.','The emerging rays diverge. Read the spot separation at the 10 cm and 30 cm marks.'],
  afocal:['Hai tia ló song song. Đối chiếu khoảng cách vết sáng ở mốc 10 cm và 30 cm.','The emerging rays are parallel. Compare the spot separation at the 10 cm and 30 cm marks.'],
  one:['Đã đọc một mốc. Dịch màn tới mốc còn lại và đọc lại.','One mark read. Move the screen to the other mark and read again.'],
  ready:['Có thể ghi kết quả vào sổ tay.','The result can be recorded in the notebook.'],
  invalid:['Thiết lập nằm ngoài tầm dụng cụ.','The setting lies outside the instrument range.'],
};

const settings={
  focalCm:{label:['Tiêu cự danh định (cm)','Nominal focal length (cm)'],scale:1,min:-100,max:100,step:1},
  powerFirst:{label:['Độ tụ kính 1 (D)','Lens 1 power (D)'],scale:2,min:-20,max:20,step:.5},
  powerSecond:{label:['Độ tụ kính 2 (D)','Lens 2 power (D)'],scale:2,min:-20,max:20,step:.5},
  screenTenth:{label:['Màn cách giá kính (cm)','Screen distance from holder (cm)'],scale:10,min:50,max:2000,step:.1},
};
const parts={
  source:['Lắp nguồn','Fit source'],first:['Lắp kính 1','Fit lens 1'],second:['Lắp kính 2','Fit lens 2'],
  clamped:['Kẹp sát hai kính','Clamp lenses in contact'],screen:['Lắp màn đo','Fit screen'],
  power:['Bật nguồn','Switch on'],read:['Đọc màn','Read the screen'],
};
const stages={near:100,far:300};
const gapMm=40;
const column=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const baseKeys=['source','lit','first','screen','screenTenth','focused','near','far'];
const contactKeys=['second','clamped','powerFirst','powerSecond'];
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const fixed=(x,places)=>Number(x.toFixed(places))||0;

export function lensPowers(id,s) {
  if(id==='lens_power'){
    const model=evaluate(id,{focal:s.focalCm});
    return {first:model.power,second:0,total:model.power};
  }
  const first=s.powerFirst/2,second=s.powerSecond/2;
  return {first,second,total:evaluate(id,{power1:first,power2:second}).power};
}

export function spotGapMm(power,distanceCm) {
  return fixed(gapMm*Math.abs(1-power*distanceCm/100),1);
}

function prerequisites(id,s) {
  if(!s.source)return messages.source;
  if(!s.first)return messages.lens;
  if(id==='lenses_contact'&&!s.second)return messages.second;
  if(id==='lenses_contact'&&!s.clamped)return messages.clamp;
  if(!s.screen)return messages.screen;
  if(!s.lit)return messages.dark;
  return null;
}

function focusAligned(power,screenTenth) {
  // Mechanical scale resolves 0.1 cm and two spots cannot be distinguished
  // within 0.5 mm. Use both limits before accepting a focus reading.
  return Math.abs(1000/power-screenTenth)<=2.5 && spotGapMm(power,screenTenth/10)<=.5;
}

function station(screenTenth) {
  return Object.keys(stages).find(key=>Math.abs(stages[key]-screenTenth)<=1)??null;
}

function status(id,s) {
  const error=prerequisites(id,s);
  if(error)return error;
  if(s.focused||s.near!==null&&s.far!==null)return messages.ready;
  if(s.near!==null||s.far!==null)return messages.one;
  const {total}=lensPowers(id,s);
  return total>0?messages.focus:total<0?messages.diverging:messages.afocal;
}

function createPractice(id){
  const contact=id==='lenses_contact';
  const allowedSettings=contact?['powerFirst','powerSecond','screenTenth']:['focalCm','screenTenth'];
  const keys=[...baseKeys,...(contact?contactKeys:['focalCm'])];
  const title=contact?['Hệ hai thấu kính sát nhau','Lenses in contact']:['Độ tụ của thấu kính','Optical power of a lens'];
  const initial=()=>({source:false,lit:false,first:false,screen:false,screenTenth:100,
    focused:false,near:null,far:null,...(contact?{second:false,clamped:false,powerFirst:8,powerSecond:4}:{focalCm:25})});
  const columns=[
    ...(contact?[column('firstD','Độ tụ kính 1','Lens 1 power','D'),column('secondD','Độ tụ kính 2','Lens 2 power','D')]:
      [column('labelFocusCm','Tiêu cự danh định','Nominal focal length','cm')]),
    column('powerD','Độ tụ đo được','Measured power','D'),
    ...(contact?[column('focusSide','Phía tiêu điểm (0 = vô tiêu)','Focus side (0 = afocal)')]:
      [column('focusCm','Tiêu cự đo được','Measured focal length','cm')]),
  ];
  function validReading(s,sample,key,total){
    if(sample===null)return true;
    return total<=0&&plain(sample)&&Object.keys(sample).length===2&&station(sample.position)===key&&
      sample.gap===spotGapMm(total,sample.position/10)&&!prerequisites(id,s);
  }
  function validate(s){
    if(!plain(s)||Object.keys(s).length!==keys.length||!keys.every(k=>Object.hasOwn(s,k)))return false;
    const switches=['source','lit','first','screen','focused',...(contact?['second','clamped']:[])];
    if(!switches.every(key=>typeof s[key]==='boolean')||s.lit&&!s.source||
      s.clamped&&(!s.first||!s.second)||!allowedSettings.every(key=>integer(s[key],settings[key].min,settings[key].max))||
      !contact&&Math.abs(s.focalCm)<5)return false;
    const {total}=lensPowers(id,s);
    return (!s.focused||total>0&&!prerequisites(id,s)&&focusAligned(total,s.screenTenth))&&
      validReading(s,s.near,'near',total)&&validReading(s,s.far,'far',total);
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:messages.invalid};
    const {type,value}=action;
    const changed=(patch,clear=true)=>({state:{...s,...(clear?{near:null,far:null}:{}),...patch,focused:false}});
    switch(type){
      case 'source':return changed({source:!s.source,lit:false});
      case 'first':return changed({first:!s.first,...(contact?{clamped:false}:{})});
      case 'second':if(contact)return changed({second:!s.second,clamped:false});break;
      case 'screen':return changed({screen:!s.screen});
      case 'power':return s.source?changed({lit:!s.lit}):{message:messages.source};
      case 'clamped':
        if(contact){
          if(!s.first)return {message:messages.lens};
          if(!s.second)return {message:messages.second};
          return changed({clamped:!s.clamped});
        }
        break;
      case 'screenTenth':
      case 'focalCm':
      case 'powerFirst':
      case 'powerSecond':{
        const setting=settings[type];
        const fitted=type==='screenTenth'?s.screen:type==='powerSecond'?s.second:s.first;
        if(fitted&&allowedSettings.includes(type)&&integer(value,setting.min,setting.max)&&
          (type!=='focalCm'||Math.abs(value)>=5)){
          return value===s[type]?{state:s}:changed({[type]:value},type!=='screenTenth');
        }
        break;
      }
      case 'read':{
        const error=prerequisites(id,s);
        if(error)return {message:error};
        const {total}=lensPowers(id,s);
        if(total>0){
          if(!focusAligned(total,s.screenTenth))return {message:messages.focus};
          return {state:{...s,focused:true},message:messages.ready};
        }
        const key=station(s.screenTenth);
        if(!key)return {message:total<0?messages.diverging:messages.afocal};
        const next={...s,[key]:{position:s.screenTenth,gap:spotGapMm(total,s.screenTenth/10)}};
        return {state:next,message:status(id,next)};
      }
    }
    return {message:messages.invalid};
  }
  function observed(s){
    if(!validate(s))return null;
    if(s.focused)return 1000/s.screenTenth;
    if(s.near&&s.far)return -1000*(s.far.gap-s.near.gap)/((s.far.position-s.near.position)*gapMm)||0;
    return null;
  }
  function measure(s){
    const power=observed(s);
    if(power===null)return null;
    return contact?{firstD:s.powerFirst/2,secondD:s.powerSecond/2,powerD:fixed(power,3),focusSide:Math.sign(power)}:
      {labelFocusCm:s.focalCm,powerD:fixed(power,3),focusCm:fixed(100/power,2)};
  }

  function mount(host,{getState,dispatch,t}){
    const abort=new AbortController(),options={signal:abort.signal};
    const selectedParts=contact?['source','first','second','clamped','screen']:['source','first','screen'];
    const button=type=>`<button type="button" data-focal-action="${type}">${t(parts[type])}</button>`;
    const field=key=>{
      const {label,min,max,step,scale}=settings[key];
      return `<label>${t(label)} <input type="number" data-focal-setting="${key}" min="${min/scale}" max="${max/scale}" step="${step}"></label>`;
    };
    host.innerHTML=`<div class="focal-rail-bench">
      <div class="focal-rail-controls">${selectedParts.map(button).join('')}</div>
      <div class="focal-rail-stage"><canvas width="620" height="260" aria-hidden="true"></canvas></div>
      <div class="focal-rail-controls">${allowedSettings.map(field).join('')}</div>
      <div class="focal-rail-controls">${button('power')}${button('read')}</div>
      <p role="status" data-focal-status></p><output data-focal-result></output></div>`;
    const controls=[...host.querySelectorAll('[data-focal-action]')];
    const inputs=[...host.querySelectorAll('[data-focal-setting]')];
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
    const result=host.querySelector('[data-focal-result]'),feedback=host.querySelector('[data-focal-status]');
    const format=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
    function paint(){
      const s=getState(),power=observed(s),distance=s.screenTenth/10,{total}=lensPowers(id,s);
      for(const control of controls){
        const type=control.dataset.focalAction;
        if(type==='power')control.textContent=t(s.lit?['Tắt nguồn','Switch off']:parts.power);
        if(type!=='read')control.setAttribute('aria-pressed',String(Boolean(s[type==='power'?'lit':type])));
      }
      for(const input of inputs){
        const key=input.dataset.focalSetting;
        if(input.ownerDocument.activeElement!==input)input.value=String(s[key]/settings[key].scale);
        input.disabled=key==='screenTenth'?!s.screen:key==='powerSecond'?!s.second:!s.first;
      }
      result.value=power===null?'':format.format(fixed(power,3))+' D · '+(power===0?t(['Vô tiêu','Afocal']):
        t(['Tiêu cự','Focal length'])+' '+format.format(fixed(100/power,2))+' cm');
      const readout=s.screen&&s.lit?' · '+(prerequisites(id,s)?'—':format.format(spotGapMm(total,distance))+' mm'):'';
      feedback.textContent=t(status(id,s))+readout;
      if(ctx){
        ctx.fillStyle='#183547';ctx.fillRect(0,0,620,260);
        ctx.fillStyle='#647e8e';ctx.fillRect(24,205,572,8);
        if(s.source){ctx.fillStyle='#eb9c56';ctx.fillRect(46,105,62,50);}
        if(s.first){ctx.fillStyle='#7cdddc';ctx.fillRect(164,82,10,98);}
        if(s.second){ctx.fillStyle='#ae9df2';ctx.fillRect(s.clamped?174:209,82,10,98);}
        const sx=192+distance*1.96;
        if(s.screen){ctx.fillStyle='#d6e3e8';ctx.fillRect(sx,68,7,126);}
        if(s.lit){
          ctx.strokeStyle='#ffc873';ctx.lineWidth=3;
          const depth=total*distance/100;
          for(const side of [-1,1]){
            ctx.beginPath();ctx.moveTo(108,130+side*18);ctx.lineTo(169,130+side*18);
            if(s.first&&(!contact||s.clamped))ctx.lineTo(sx,130+side*18*(1-depth));
            ctx.stroke();
          }
        }
      }
    }
    host.addEventListener('click',event=>{
      const type=event.target.closest('[data-focal-action]')?.dataset.focalAction;
      if(type)dispatch({type});
    },options);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.focalSetting;
      if(!key)return;
      const scale=settings[key].scale;
      dispatch({type:key,value:Math.round(input.valueAsNumber*scale)});
      input.value=String(getState()[key]/scale);
    },options);
    paint();
    return {paint,destroy:()=>abort.abort()};
  }
  return {id,name:title,columns,initial,apply,validate,measure,mount,
    prompt:contact?['Lắp hai thấu kính vào giá, kẹp sát nhau, bật nguồn và dịch màn đọc hai tia ló.',
      'Fit both lenses, clamp them in contact, switch on the source and move the screen to read the two emerging beams.']:
      ['Lắp thấu kính và màn. Bật nguồn hai tia song song rồi dịch màn để đo độ tụ.',
        'Fit the lens and screen. Turn on the two parallel beams and move the screen to measure optical power.'],
    task:contact?['Giữ một kính. Thay kính còn lại để tạo hệ hội tụ, phân kì và vô tiêu. Đối chiếu độ tụ của cả hệ với tổng độ tụ từng kính.',
      'Keep one lens in place. Change the second lens to make converging, diverging and afocal pairs. Compare the measured power with the sum of the individual powers.']:
      ['Đo hai tiêu cự dương khác nhau. Thử kính phân kì và so sánh dấu của độ tụ. Đổi tiêu cự sang mét trước khi đối chiếu.',
        'Measure two positive focal lengths, then try a diverging lens. Convert focal length to metres before comparing optical power.'],
    limitations:['Thấu kính mỏng, tia gần trục, khe nguồn cách nhau 40 mm. Màn đọc đến 0,1 mm. Với tia phân kì hoặc song song, so khoảng cách hai vết tại hai mốc sau kính để suy độ tụ.',
      'Thin lenses and paraxial rays with an input separation of 40 mm. The screen measures to 0.1 mm. For diverging or parallel rays, compare spot separation at two stations downstream to infer optical power.'],
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected)&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]);
    }
  };
}

export const lens_powerPractice=createPractice('lens_power');
export const lenses_contactPractice=createPractice('lenses_contact');
