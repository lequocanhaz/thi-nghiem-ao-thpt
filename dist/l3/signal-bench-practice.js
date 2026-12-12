import {evaluate} from '../models.js?v=74';

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const round=(value,digits)=>Number(value.toFixed(digits))||0;
const config=(vi,en,min,max,initial,scale=1)=>({label:[vi,en],min,max,initial,scale});
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
export const signalLayouts={
  sound:{
    name:['Độ cao và biên độ âm','Pitch and sound pressure amplitude'],
    params:{f:config('Tần số loa (Hz)','Speaker frequency (Hz)',120,880,440),a:config('Biên độ áp suất (Pa)','Pressure amplitude (Pa)',10,100,50,100)},
    columns:[col('frequencyHz','Tần số','Frequency','Hz'),col('cycleMS','Chu kì','Period','ms'),
      col('pressurePa','Biên độ áp suất','Pressure amplitude','Pa'),col('wavelengthM','Bước sóng','Wavelength','m')],
    task:['Giữ biên độ, đổi tần số rồi nghe. Sau đó giữ tần số và thử hai biên độ.','Keep amplitude fixed and compare two pitches. Then keep frequency fixed and compare amplitudes.'],
  },
  beat:{
    name:['Phách của hai tần số gần nhau','Beats between nearby frequencies'],
    params:{f1:config('Tần số A (Hz)','Frequency A (Hz)',10,50,30,10),
      difference:config('Chênh lệch tần số (Hz)','Frequency difference (Hz)',10,100,30,100)},
    columns:[col('beatHz','Tần số phách','Beat frequency','Hz'),col('cycleS','Chu kì phách','Beat period','s'),
      col('leftHz','Tần số A','Frequency A','Hz'),col('rightHz','Tần số B','Frequency B','Hz')],
    task:['Giữ tần số A và đổi tần số B. So sánh khoảng thời gian giữa hai đỉnh bao liên tiếp.','Keep frequency A fixed and change frequency B. Compare the time between successive envelope peaks.'],
  },
  harmonic_timbre:{
    name:['Tổng hợp họa âm tạo âm sắc','Harmonic synthesis and timbre'],
    params:{second:config('Biên độ tương đối họa âm 2','Relative amplitude of harmonic 2',0,100,40,100),
      third:config('Biên độ tương đối họa âm 3','Relative amplitude of harmonic 3',0,100,20,100),
      phase:config('Vị trí con trỏ trên chu kì (°)','Cursor phase (°)',0,360,60)},
    columns:[col('second','Họa âm 2','Second harmonic',''),col('rms','Biên độ hiệu dụng','RMS amplitude',''),
      col('third','Họa âm 3','Third harmonic',''),col('fundamentalHz','Tần số cơ bản','Fundamental','Hz'),
      col('phaseDegrees','Pha của con trỏ','Cursor phase','°'),col('instant','Li độ tại con trỏ','Signal at the cursor','')],
    task:['Quan sát dạng sóng chỉ có âm cơ bản. Lắp bộ họa âm và thay từng biên độ, giữ tần số cơ bản.','Observe the fundamental alone. Fit the harmonic bank and vary one amplitude at a time while keeping the fundamental fixed.'],
  },
};
const copy={
  a:['Gắn nguồn tín hiệu A trước.','Fit signal source A first.'],
  b:['Gắn thêm nguồn B để thu được phách.','Fit source B to observe beats.'],
  scope:['Kết nối bộ đo với đầu thu.','Connect the measuring instrument to the receiver.'],
  zero:['Đặt mốc khi nguồn đang tắt.','Zero the measurement while the source is off.'],
  off:['Tắt nguồn trước khi tháo dụng cụ hoặc đặt mốc.','Switch off before removing equipment or zeroing.'],
  on:['Bật nguồn sau khi đặt mốc.','Switch on after zeroing.'],
  capture:['Nguồn đang phát. Đọc bộ đo để lấy số.','The source is on. Read the instrument to capture a value.'],
  valid:['Đã đọc bộ đo. Có thể ghi số liệu.','The instrument has been read. Record the result.'],
  bad:['Thiết lập nằm ngoài thang đo.','The value is outside the instrument range.'],
};
export function buildSignalPractice(id){
  const layout=signalLayouts[id], isBeat=id==='beat', timbre=id==='harmonic_timbre', audio=!isBeat;
  const keys=Object.keys(layout.params);
  const initial=()=>({a:false,...(id!=='sound'?{b:false}:{}),scope:false,zero:false,on:false,read:false,
    ...Object.fromEntries(keys.map(key=>['adjust_'+key,layout.params[key].initial]))});
  const settings=s=>Object.fromEntries(keys.map(key=>[key,s['adjust_'+key]/layout.params[key].scale]));
  function observe(s){
    const params=settings(s);
    if(timbre&&!s.b){params.second=0;params.third=0;}
    return evaluate(id,params);
  }
  function preflight(s){return !s.a?'a':isBeat&&!s.b?'b':!s.scope?'scope':!s.zero?'zero':null;}
  function validate(s){
    return plain(s)&&Object.keys(s).length===keys.length+(id==='sound'?5:6)&&
      ['a','scope','zero','on','read',...(id==='sound'?[]:['b'])].every(key=>typeof s[key]==='boolean')&&
      keys.every(key=>integer(s['adjust_'+key],layout.params[key].min,layout.params[key].max))&&
      (!s.zero||s.scope)&&(!s.on||!preflight(s))&&(!s.read||s.on);
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:copy.bad};
    const reset=patch=>({state:{...s,...patch,read:false}});
    switch(action.type){
      case 'fit':
        if(['a','scope',...(id==='sound'?[]:['b'])].includes(action.part))
          return s.on?{message:copy.off}:reset({[action.part]:!s[action.part],...(action.part==='scope'?{zero:false}:{})});
        break;
      case 'field': {
        const key=action.key,f=layout.params[key];
        if(Object.hasOwn(layout.params,key)&&integer(action.value,f.min,f.max))return reset({['adjust_'+key]:action.value});
        break;
      }
      case 'zero':
        if(s.on)return {message:copy.off};
        return s.scope?reset({zero:true}):{message:copy.scope};
      case 'power': {
        const problem=preflight(s);
        return problem?{message:copy[problem]}:reset({on:!s.on});
      }
      case 'read': {
        const problem=preflight(s);
        if(problem)return {message:copy[problem]};
        return s.on?{state:{...s,read:true},message:copy.valid}:{message:copy.on};
      }
    }
    return {message:copy.bad};
  }
  function measure(s){
    if(!validate(s)||!s.read)return null;
    const data=observe(s), params=settings(s);
    if(isBeat)return {beatHz:round(data.beat,2),cycleS:round(1/data.beat,4),leftHz:params.f1,rightHz:round(params.f1+params.difference,2)};
    if(timbre)return {second:data.second,rms:round(data.rms,6),third:data.third,fundamentalHz:data.fundamental,
      phaseDegrees:data.phase,instant:round(data.signal,6)};
    return {frequencyHz:data.f,cycleMS:round(1000*data.period,5),pressurePa:data.amplitude,wavelengthM:round(data.lambda,5)};
  }
  function waveform(s,u){
    const a=settings(s), phase=2*Math.PI*u;
    if(isBeat){
      const t=u*2/a.difference;
      return .5*(Math.cos(2*Math.PI*a.f1*t)+Math.cos(2*Math.PI*(a.f1+a.difference)*t));
    }
    if(timbre)return (Math.sin(phase)+Number(s.b)*(a.second*Math.sin(2*phase)+a.third*Math.sin(3*phase)))/3;
    return a.a*Math.sin(phase*a.f*.01);
  }
  function mount(host,{getState,dispatch,t}){
    const page=host.ownerDocument.defaultView;
    const abort=new page.AbortController(),external={signal:abort.signal};
    const tr=(vi,en)=>t([vi,en]);
    const fmt=new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumSignificantDigits:7});
    const fitParts={a:tr('Gắn nguồn A','Fit source A'),
      ...(id==='sound'?{}:{b:timbre?tr('Gắn bộ họa âm','Fit harmonic bank'):tr('Gắn nguồn B','Fit source B')}),
      scope:tr('Gắn bộ đo','Fit measuring instrument')};
    host.innerHTML=`<div class="practice-force-table">
      <div data-signal-stage><svg viewBox="0 0 400 175" role="img" aria-label="${t(layout.name)}">
        <rect width="400" height="175" rx="12" fill="#163a52"/>
        <path d="M25 90H374M197 19V154" stroke="#7598aa" stroke-width="1"/>
        <path data-signal-trace stroke="#9af2de" stroke-width="2.5" fill="none"/>
        <path data-signal-cursor stroke="#ffc969" stroke-width="2" fill="none"/>
      </svg></div>
      <div class="practice-force-controls">
        ${Object.entries(fitParts).map(([key,text])=>`<button type="button" data-signal-fit="${key}">${text}</button>`).join('')}
        ${keys.map(key=>{const f=layout.params[key];return `<label>${t(f.label)}<input type="number" min="${f.min/f.scale}"
          max="${f.max/f.scale}" step="${1/f.scale}" data-signal-adjust="${key}"></label>`;}).join('')}
        <button type="button" data-signal-act="zero">${tr('Đặt mốc','Zero')}</button>
        <button type="button" data-signal-act="power"></button>
        ${audio?`<button type="button" data-signal-listen aria-pressed="false">${tr('Nghe âm','Listen')}</button>`:''}
        <button type="button" data-signal-act="read" class="practice-primary">${tr('Đọc bộ đo','Read the instrument')}</button>
      </div><output data-signal-status role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const fields=[...host.querySelectorAll('[data-signal-adjust]')];
    const listenButton=q('[data-signal-listen]');
    let context=null, voices=[], listening=false, previous='';
    function tones(state){
      const p=settings(state);
      return timbre?[[220,1],[440,state.b?p.second:0],[660,state.b?p.third:0]]:[[p.f,p.a]];
    }
    function silence(){
      for(const {oscillator,gain} of voices){
        oscillator.stop();
        oscillator.disconnect();
        gain.disconnect();
      }
      voices=[];
      listening=false;
      previous='';
      listenButton?.setAttribute('aria-pressed','false');
      if(listenButton)listenButton.textContent=tr('Nghe âm','Listen');
    }
    function listen(){
      if(!audio||!getState().on)return;
      if(listening){silence();return;}
      const AudioContext=page.AudioContext||page.webkitAudioContext;
      if(!AudioContext){q('[data-signal-status]').textContent=tr('Trình duyệt chưa phát được âm.','Sound playback is unavailable in this browser.');return;}
      try{
        context??=new AudioContext();
        const layers=tones(getState());
        for(const [frequency,amplitude] of layers){
          const tone=context.createOscillator(),gain=context.createGain();
          tone.frequency.value=frequency;
          gain.gain.value=amplitude*.021;
          tone.connect(gain).connect(context.destination);
          tone.start();
          voices.push({oscillator:tone,gain});
        }
        previous=JSON.stringify(layers);
        listening=true;
        listenButton.setAttribute('aria-pressed','true');
        listenButton.textContent=tr('Dừng âm','Stop sound');
        context.resume().catch(silence);
      }catch{silence();}
    }
    function paint(s){
      if(listening&&!s.on)silence();
      if(listening){
        const layers=tones(s),signature=JSON.stringify(layers);
        if(signature!==previous){
          previous=signature;
          layers.forEach(([frequency,amplitude],index)=>{
            const voice=voices[index];
            voice.oscillator.frequency.setTargetAtTime(frequency,context.currentTime,.018);
            voice.gain.gain.setTargetAtTime(amplitude*.021,context.currentTime,.018);
          });
        }
      }
      if(listenButton)listenButton.disabled=!s.on;
      for(const button of host.querySelectorAll('[data-signal-fit]'))button.setAttribute('aria-pressed',String(s[button.dataset.signalFit]));
      for(const input of fields){
        const key=input.dataset.signalAdjust;
        if(input.ownerDocument.activeElement!==input)input.value=s['adjust_'+key]/layout.params[key].scale;
      }
      const power=q('[data-signal-act=power]');
      power.textContent=t(s.on?['Tắt nguồn','Switch off']:['Bật nguồn','Switch on']);
      power.setAttribute('aria-pressed',String(s.on));
      q('[data-signal-trace]').setAttribute('d',s.on?Array.from({length:401},(_,i)=>{
        const f=i/400;
        return `${i?'L':'M'}${25+349*f} ${90-55*waveform(s,f)}`;
      }).join(''):'');
      const cursor=timbre?25+349*s.adjust_phase/360:0;
      q('[data-signal-cursor]').setAttribute('d',s.on&&timbre?`M${cursor} 20V154`:'');
      const row=measure(s), column=layout.columns[1];
      q('[data-signal-status]').textContent=row?t(column.label)+' '+fmt.format(row[column.key])+' '+column.unit:
        t(copy[preflight(s)??(s.on?'capture':'on')]);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.signalFit)dispatch({type:'fit',part:button.dataset.signalFit});
      if(button?.dataset.signalAct)dispatch({type:button.dataset.signalAct});
      if(button?.hasAttribute('data-signal-listen'))listen();
    },external);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.signalAdjust;
      if(!key)return;
      const setting=layout.params[key];
      dispatch({type:'field',key,value:Math.round(field.valueAsNumber*setting.scale)});
      field.value=getState()['adjust_'+key]/setting.scale;
    },external);
    paint(getState());
    return {paint,listen,destroy(){
      abort.abort();
      silence();
      if(context)context.close().catch(()=>{});
    }};
  }
  return {id,name:layout.name,columns:layout.columns,initial,observe,waveform,validate,apply,measure,mount,task:layout.task,
    prompt:['Lắp nguồn và bộ đo. Đặt mốc khi nguồn tắt, sau đó bật tín hiệu để quan sát và đọc số.',
      'Fit the sources and receiver. Zero with the source off, then switch on to display and measure the signal.'],
    limitations:isBeat?['Hai tín hiệu sin có biên độ bằng nhau. Đo chu kì đỉnh bao, dải này dùng quan sát trên máy hiện sóng.',
      'Two equal-amplitude sine signals. The envelope is read on the oscilloscope.']:
      ['Bộ đo lí tưởng. Âm nghe được chỉ minh họa; dùng số đọc áp suất hoặc biên độ trên bộ đo để định lượng.',
      'The detector is ideal. Audio illustrates the signal; use the instrument reading for quantitative comparisons.'],
    validateReading(s,row){
      const result=measure(s);
      return Boolean(result&&plain(row)&&Object.keys(row).length===layout.columns.length&&layout.columns.every(({key})=>row[key]===result[key]));
    },
  };
}

export const soundPractice=buildSignalPractice('sound');
export const beatPractice=buildSignalPractice('beat');
export const harmonic_timbrePractice=buildSignalPractice('harmonic_timbre');
