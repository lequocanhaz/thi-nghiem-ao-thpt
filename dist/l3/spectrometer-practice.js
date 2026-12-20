import {instrument,col,round,step,go,start,running,complete,wait} from './measurement-practice.js?v=194';
import {fail,msg,field,op} from './precision-panel.js?v=193';

// Selected air wavelengths (nm) from the NIST Handbook of Basic Atomic
// Spectroscopic Data. Amplitudes illustrate the display, not line strengths.
// Multiplet components much closer than the instrument resolution are grouped.
export const gases={
  1:{symbol:'H',name:['Hiđrô','Hydrogen'],colour:0xff659e,
    lines:[[397.007,.122],[410.174,.241],[434.046,.39],[486.136,.68],[656.285,1]]},
  2:{symbol:'He',name:['Heli','Helium'],colour:0xffbf6e,
    lines:[[388.865,.34],[402.619,.16],[447.148,.58],[471.315,.19],[492.193,.16],[501.568,.38],
      [587.561,1],[667.815,.58],[706.518,.41],[728.135,.18]]},
  10:{symbol:'Ne',name:['Neon','Neon'],colour:0xff5122,
    lines:[[533.078,.143],[540.056,.27],[576.442,.28],[585.249,.89],[588.19,.44],[594.483,.33],
      [597.553,.29],[603,.48],[607.434,.32],[609.616,.27],[614.306,.69],[616.359,.38],
      [621.728,.56],[626.65,.62],[633.443,.77],[638.299,.58],[640.225,1]]},
  80:{symbol:'Hg',name:['Thủy ngân','Mercury'],colour:0x65d8ff,
    lines:[[404.656,.48],[435.833,1],[546.074,.84],[576.96,.47],[579.066,.5],[708.19,.08]]}
};
const choices=[1,2,10,80],fwhm=3;
const parts=[['lamp','Ống khí','Discharge tube'],['spectrometer','Máy CCD','CCD spectrometer'],['fibre','Sợi quang','Optical fibre']];
const defaults={lamp:false,spectrometer:false,fibre:false,gas:1,integrationMs:50,
  powered:false,dark:false,phase:'idle',wavelengthNm:380,read:false};
const fitted=s=>s.lamp&&s.fibre&&s.spectrometer;
const connect=['Lắp ống khí và máy CCD trước khi cắm sợi quang.','Fit both the tube and the spectrometer before plugging in the fibre.'];
const dark=['Tắt đèn rồi đo tín hiệu tối ở thời gian tích phân đang chọn.','Turn off the lamp and measure the dark signal at this integration time.'];
const hot=['Tắt đèn trước khi thay ống hoặc rút đầu nối.','Switch the lamp off before changing the tube or unplugging a connector.'];
const on=['Bật đèn để chiếu sáng đầu thu của sợi quang.','Switch on the lamp to illuminate the fibre tip.'];
const saturated=['Cảm biến bão hòa. Tắt đèn, giảm thời gian tích phân về 50 ms và đo tối lại.',
  'Sensor saturated. Turn off the lamp, reduce integration to 50 ms and capture a new dark frame.'];
const choose=['Kéo con trỏ đến cực đại hoặc bấm Vạch kế tiếp.','Drag to a local maximum or press Next line.'];
const scan=['Bấm Quét phổ để thu các vạch phát xạ.','Press Scan to acquire the emission spectrum.'];

// One 12-bit readout per 1 nm pixel, with a 3 nm Gaussian line spread
// function. Cache a single illuminated and dark pair across cursor drags.
let cache;
export function spectrum(s){
  if(cache&&cache.gas===s.gas&&cache.ms===s.integrationMs)return cache;
  const baseline=Math.round(32+.41*s.integrationMs),channels=new Uint16Array(381);
  const peaks=[];
  let clipped=false,strongest=0;
  for(let i=0;i<=380;i++){
    const nm=380+i;
    let light=0;
    for(const [centre,amplitude] of gases[s.gas].lines){
      const z=(nm-centre)/fwhm;
      light+=amplitude*Math.exp(-4*Math.LN2*z*z);
    }
    const adc=baseline+Math.round(62*s.integrationMs*light);
    clipped||=adc>=4095;
    channels[i]=Math.min(4095,adc)-baseline;
    if(channels[i]>channels[strongest])strongest=i;
  }
  for(let i=1;i<380;i++)if(channels[i]>0&&channels[i]>channels[i-1]&&channels[i]>=channels[i+1])peaks.push(380+i);
  return cache={gas:s.gas,ms:s.integrationMs,baseline,channels,clipped,peaks,strongest:380+strongest};
}
function valid(s){
  return choices.includes(s.gas)&&step(s.integrationMs,10,200,5)&&step(s.wavelengthNm,380,760)&&
    (!s.fibre||s.lamp&&s.spectrometer)&&(!s.powered&&!s.dark||fitted(s))&&
    (s.phase==='idle'||s.powered&&s.dark)&&(complete(s)||s.wavelengthNm===380)&&
    (!s.read||(!spectrum(s).clipped&&spectrum(s).peaks.includes(s.wavelengthNm)));
}
export function reading(s){
  const q=spectrum(s);
  return {wavelengthNm:s.wavelengthNm,intensity:q.channels[s.wavelengthNm-380],energyEv:round(1239.841984/s.wavelengthNm,3),
    gas:s.gas,integrationMs:s.integrationMs,darkCounts:q.baseline,fwhmNm:fwhm};
}
function apply(s,a){
  const clear=delta=>({state:{...s,...delta,wavelengthNm:380,phase:'idle',read:false}});
  const select=value=>({state:{...s,wavelengthNm:value,read:false}});
  if(running(s)){
    if(a.type==='stop')return clear({});
    if(a.type==='finish')return {state:{...s,phase:'complete'}};
    return fail(wait);
  }
  switch(a.type){
    case 'fit':{
      if(!parts.some(([id])=>id===a.part))break;
      if(s.powered)return fail(hot);
      if(a.part==='fibre'&&(!s.lamp||!s.spectrometer))return fail(connect);
      if(a.part!=='fibre'&&s.fibre)return fail(['Rút sợi quang trước khi cất dụng cụ.','Unplug the fibre before removing the equipment.']);
      return clear({[a.part]:!s[a.part],dark:false});
    }
    case 'gas':
      if(s.powered)return fail(hot);
      if(choices.includes(a.value))return clear({gas:a.value,dark:false});
      break;
    case 'integrationMs':
      if(s.powered)return fail(['Tắt đèn để thay thời gian tích phân và đo tối lại.','Turn the lamp off before changing integration and recalibrating.']);
      if(step(a.value,10,200,5))return clear({integrationMs:a.value,dark:false});
      break;
    case 'dark':
      if(!fitted(s))return fail(connect);
      if(s.powered)return fail(dark);
      return clear({dark:true});
    case 'lamp':
      if(!fitted(s))return fail(connect);
      return clear({powered:!s.powered});
    case 'start':
      if(!fitted(s))return fail(connect);
      if(!s.dark)return fail(dark);
      if(!s.powered)return fail(on);
      return {state:{...s,wavelengthNm:380,phase:'running',read:false}};
    case 'wavelengthNm':
      if(!complete(s))return fail(scan);
      if(step(a.value,380,760))return select(a.value);
      break;
    case 'next':{
      if(!complete(s))return fail(scan);
      const q=spectrum(s);if(q.clipped)return fail(saturated);
      const idx=q.peaks.indexOf(s.wavelengthNm);
      return select(idx<0?q.strongest:q.peaks[(idx+1)%q.peaks.length]);
    }
    case 'read':
      if(!complete(s))return fail(!s.dark?dark:!s.powered?on:scan);
      if(spectrum(s).clipped)return fail(saturated);
      if(!spectrum(s).peaks.includes(s.wavelengthNm))return fail(choose);
      return {state:{...s,read:true}};
    case 'reset':return clear({powered:false,dark:false});
  }
}
function guide(s,fmt,str){
  if(!s.lamp)return str('Chạm ống khí để lắp vào đế đèn.','Tap the discharge tube to seat it in the lamp holder.');
  if(!s.spectrometer)return str('Đặt máy CCD lên đế bên dưới màn hình.','Place the CCD spectrometer beneath the display.');
  if(!s.fibre)return str('Chạm sợi quang để nối đầu thu với cổng SMA.','Tap the fibre to couple the pickup to the SMA input.');
  if(!s.dark)return str(...dark);
  if(!s.powered)return str(...on);
  if(running(s))return str('Đang đọc các kênh CCD từ tím đến đỏ.','Reading CCD pixels from violet to red.');
  if(!complete(s))return str(...scan);
  if(spectrum(s).clipped)return str(...saturated);
  if(s.read)return str(...msg.ready);
  if(spectrum(s).peaks.includes(s.wavelengthNm))return str('Đã chọn đỉnh. Đọc vạch để tính năng lượng photon.','Peak selected. Read the line to calculate the photon energy.');
  return str(...choose);
}
export const practice=instrument('spectrometer',{
  defaults,parts,valid,apply,reading,guide,duration:s=>1100+s.integrationMs*3,
  columns:[col('wavelengthNm','Bước sóng','Wavelength','nm'),col('intensity','Số đếm sau trừ tối','Net counts'),
    col('energyEv','Năng lượng photon','Photon energy','eV'),col('gas','Số hiệu nguyên tử Z','Atomic number Z'),
    col('integrationMs','Tích phân','Integration','ms'),col('darkCounts','Số đếm tối','Dark counts'),col('fwhmNm','FWHM máy','Instrument FWHM','nm')],
  fields:[field('gas','Ống khí','Gas tube','',1,80,1,{options:choices,off:running,describe:(v,t)=>gases[v].symbol+' · '+t(gases[v].name)}),
    field('integrationMs','Thời gian tích phân','Integration time','ms',10,200,5,{off:running}),
    field('wavelengthNm','Vị trí con trỏ','Wavelength cursor','nm',380,760,1,{off:s=>!complete(s)})],
  ops:[op('dark','Đo tối','Dark frame',undefined,{off:running}),{...op('lamp'),off:running,pressed:s=>s.powered,
    label:s=>s.powered?['Tắt đèn','Lamp off']:['Bật đèn','Lamp on']},start('Quét phổ','Scan'),
    op('next','Vạch kế tiếp','Next line',undefined,{below:true,off:s=>!complete(s)}),
    op('read','Đọc vạch','Read line',undefined,{below:true,main:true})],
  next:s=>!s.dark?{type:s.powered?'lamp':'dark'}:!s.powered?{type:'lamp'}:!complete(s)?go(s):
    {type:spectrum(s).clipped?'lamp':s.read||!spectrum(s).peaks.includes(s.wavelengthNm)?'next':'read'},
  views:[['lamp','Ống khí','Tube'],['sensor','Đầu thu','Fibre tip'],['meter','Máy CCD','CCD meter'],['monitor','Phổ','Spectrum']],
  values(s,fmt,str){
    const q=spectrum(s),nm=s.pixel??s.wavelengthNm,acquired=running(s)||complete(s);
    return [[str('Ống khí','Tube'),gases[s.gas].symbol+' · '+s.integrationMs+' ms'],
      ['λ',acquired?nm+' nm':'—'],[s.read?'ΔE':q.clipped&&complete(s)?str('Bão hòa','Clipping'):str('Số đếm','Counts'),
        s.read?fmt(reading(s).energyEv,3)+' eV':acquired?String(q.channels[nm-380]):s.dark?str('Tối ','Dark ')+q.baseline:'—']];
  }
});
