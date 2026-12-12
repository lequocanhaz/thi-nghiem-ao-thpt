import {evaluate} from '../models.js?v=74';

const field=(key,vi,en,unit,min,max,step,initial)=>({key,label:[vi,en],unit,min,max,step,initial});
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const brake=field('brake','Điện áp hãm','Retarding voltage','V',0,6,.01,0);
const voltage=col('voltage','Điện áp tăng tốc','Accelerating voltage','V');
const bearing=field('angle','Góc thu','Detector angle','°',0,180,.1,60);
const electronTube=['Ống điện tử','Electron tube'];
const analyzer=['Bộ phân tích','Analyzer'];
const spectrometer=['Quang phổ kế','Spectrometer'];
const beam=['Nguồn sáng','Lamp'];
const calibration=['Chỉnh 0','Tare'];
const failure=['Giá trị ngoài thang đo hoặc thao tác chưa hợp lệ.','Out of range or invalid operation.'];
const installed=s=>s.source&&s.sample&&s.receiver;
const plain=s=>s!==null&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype;
const precise=v=>Math.abs(v)<1e-12?0:Number(v.toPrecision(9));
const within=(n,{min,max,step})=>Number.isFinite(n)&&n>=min&&n<=max&&Math.abs((n-min)/step-Math.round((n-min)/step))<1e-7;
const tune=(value,target,tolerance,low,high)=>Math.abs(value-target)<=tolerance+1e-10?null:value<target?low:high;
const stopAt=(s,target,tol)=>tune(s.brake,target,tol,
  ['Electron còn đến cực thu. Tăng điện áp hãm.','Electrons still reach the collector. Raise the retarding voltage.'],
  ['Đã vượt ngưỡng dừng. Giảm điện áp hãm.','Past the stopping point. Lower the retarding voltage.']);

export const quantumBenches={
  photoelectric:{
    name:['Hiệu ứng quang điện ngoài','External photoelectric effect'],
    parts:[beam,['Catôt','Cathode'],['Cực thu','Collector']],
    prompt:['Lắp đèn, catôt và cực thu. Bật đèn rồi kéo con chạy màu vàng đến lúc electron vừa ngừng tới cực thu.','Fit the lamp, cathode and collector. Switch on and drag the gold slider until electrons just stop reaching the collector.'],
    task:['Giữ nguyên kim loại và lập đồ thị điện áp hãm theo tần số ánh sáng. Thay catôt để khảo sát giới hạn quang điện.','Keep the metal fixed and plot stopping voltage against light frequency. Change the cathode and locate its cutoff.'],
    limit:['Mỗi photon truyền năng lượng cho một electron. Vôn kế hãm chia 0,01 V. Dưới ngưỡng phát electron không xác định được điện áp hãm.','One photon transfers energy to one electron. The brake reads to 0.01 V. There is no stopping voltage below the emission threshold.'],
    fields:[field('wavelength','Bước sóng','Wavelength','nm',200,800,10,400),field('workFunction','Công thoát','Work function','eV',1,5,.1,2),brake],
    columns:[col('frequency','Tần số','Frequency','THz'),col('stopping','Điện áp hãm','Stopping voltage','V'),col('kinetic','Động năng cực đại','Maximum kinetic energy','eV'),col('threshold','Giới hạn quang điện','Cutoff wavelength','nm')],
    issue:(s,d)=>!d.emitted?['Không có electron bật ra. Giảm bước sóng hoặc công thoát.','No photoelectrons. Shorten the wavelength or lower the work function.']:stopAt(s,d.stopping,.005),
    values:(s,d)=>({frequency:299792.458/s.wavelength,stopping:s.brake,kinetic:d.kinetic,threshold:d.threshold})
  },
  debroglie:{
    name:['Bước sóng de Broglie của electron','Electron de Broglie wavelength'],
    parts:[electronTube,['Màn sóng','Wave display'],['Thước đo','Caliper']],
    prompt:['Lắp ống điện tử, màn sóng và thước. Bật nguồn rồi kéo vạch vàng từ đỉnh gốc tới đỉnh kế tiếp.','Fit the electron tube, wave display and caliper. Power up and slide the gold marker from the origin crest to the next crest.'],
    task:['Thay điện áp từ 1 V đến 1000 V và đo một chu kì không gian mỗi lần. Kiểm tra λ tỉ lệ với 1/√U.','Vary the voltage from 1 V to 1000 V and measure one spatial period each time. Test proportionality to 1/√U.'],
    limit:['Sóng phẳng biểu diễn pha, dùng xấp xỉ phi tương đối tính. Thước tự đổi tầm theo điện áp, chia 1 pm.','The plane wave depicts phase in the nonrelativistic approximation. The caliper auto-ranges with voltage and reads to 1 pm.'],
    fields:[field('voltage','Điện áp tăng tốc','Accelerating voltage','V',1,1000,1,100),field('probePm','Vạch đo','Marker','pm',0,1500,1,0)],
    columns:[col('inverseRoot','1/√U','1/√U','V⁻½'),col('periodPm','Bước sóng đo','Measured wavelength','pm'),voltage,col('speed','Tốc độ','Speed','10⁶ m/s'),col('wavelength','Bước sóng tính','Calculated wavelength','nm')],
    issue:(s,d)=>tune(s.probePm,d.wavelength*1000,.5,['Dịch vạch sang phải đến đỉnh kế tiếp.','Move right to the next crest.'],['Đã qua đỉnh kế tiếp. Dịch vạch sang trái.','Past the next crest. Move left.']),
    values:(s,d)=>({inverseRoot:1/Math.sqrt(s.voltage),periodPm:s.probePm,speed:d.speed,wavelength:d.wavelength})
  },
  hydrogen_lines:{
    name:['Chuyển mức hydrogen và phổ vạch','Hydrogen line spectrum'],
    parts:[['Ống H','H tube'],['Cách tử','Grating'],spectrometer],
    prompt:['Lắp ống hydrogen, cách tử và máy đo. Chọn hai mức rồi bật nguồn. Kéo cửa sổ máy đo tới vạch sáng trên thang logarit.','Fit the hydrogen tube, grating and spectrometer. Select two levels and switch on. Drag the slit to the emission line on the logarithmic scale.'],
    task:['Giữ mức cuối n = 2 rồi so sánh các vạch Balmer. Đổi mức cuối sang 1 và tìm vạch tử ngoại.','Set the final level to 2 and compare Balmer lines. Switch the final level to 1 to locate a UV line.'],
    limit:['Vạch phát khi mức đầu cao hơn mức cuối. Không xét cấu trúc tinh tế. Khe đo chia 0,1 nm và thu trong ±0,1 nm. Màu ngoài vùng thấy được là màu quy ước.','Emission requires a higher initial level. Fine structure is ignored. Slit resolution 0.1 nm, acceptance ±0.1 nm. Nonvisible lines use false colour.'],
    fields:[field('initial','Mức đầu','Initial level','',2,10,1,3),field('final','Mức cuối','Final level','',1,5,1,2),field('slitNm','Khe quét','Scanning slit','nm',90,7600,.1,380)],
    columns:[col('energy','Năng lượng photon','Photon energy','eV'),col('lineNm','Vạch đo','Line position','nm'),col('frequency','Tần số','Frequency','THz'),col('wavelength','Bước sóng tính','Predicted wavelength','nm')],
    issue:(s,d)=>!d.allowed?['Mức đầu phải cao hơn mức cuối để phát photon.','Emission requires the initial level to exceed the final one.']:tune(s.slitNm,d.wavelength,.1,['Khe đang ở phía bước sóng ngắn. Dịch sang phải.','The slit is on the short-wave side. Move right.'],['Khe đang ở phía bước sóng dài. Dịch sang trái.','The slit is on the long-wave side. Move left.']),
    values:(s,d)=>({energy:d.energy,lineNm:s.slitNm,frequency:d.frequency,wavelength:d.wavelength})
  },
  franck_hertz:{
    name:['Franck–Hertz và mất năng lượng','Franck–Hertz energy loss'],
    parts:[electronTube,['Bình khí','Gas cell'],analyzer],
    prompt:['Lắp ống điện tử, bình khí và bộ phân tích. Bật điện rồi kéo thế hãm để tìm ngưỡng dừng sau các va chạm kích thích.','Fit the tube, gas cell and analyzer. Switch on and drag the retarding potential to the stopping threshold after excitation collisions.'],
    task:['Quét điện áp tăng tốc qua hai ngưỡng kích thích. Giải thích vì sao năng lượng còn lại giảm đột ngột.','Scan the accelerating voltage across two excitations. Explain the sudden drops in residual energy.'],
    limit:['Chỉ xét số kích thích tối đa và điện thế hãm chia 0,1 V. Bỏ qua va chạm đàn hồi và điện thế tiếp xúc.','Models the maximum excitation count with a 0.1 V analyzer. Elastic collisions and contact potentials are neglected.'],
    fields:[field('voltage','Điện áp tăng tốc','Accelerating voltage','V',0,30,.5,12),field('excitation','Năng lượng kích thích','Excitation energy','eV',3,8,.1,4.9),{...brake,max:8,step:.1}],
    columns:[voltage,col('remaining','Năng lượng còn lại','Residual energy','eV'),col('collisions','Số kích thích','Excitations'),col('lost','Năng lượng truyền','Transferred energy','eV')],
    issue:(s,d)=>stopAt(s,d.remaining,.05),
    values:(s,d)=>({remaining:d.remaining,collisions:d.collisions,lost:d.collisions*s.excitation})
  },
  compton_scattering:{
    name:['Tán xạ Compton','Compton scattering'],
    parts:[['Nguồn tia X','X-ray source'],['Bia tán xạ','Scatterer'],['Đầu thu','Detector']],
    prompt:['Lắp nguồn, bia tán xạ và đầu thu. Bật nguồn rồi kéo đầu thu dọc vòng chia độ để lấy phổ photon tán xạ.','Fit the source, scatterer and detector. Switch on and drag the detector along the arc to sample scattered photons.'],
    task:['Quét từ 0° tới 180°, so sánh năng lượng photon ra và năng lượng electron giật lùi. Lặp với bước sóng khác.','Scan from 0° to 180° and compare photon and recoil energies. Repeat at another incident wavelength.'],
    limit:['Electron tự do ban đầu đứng yên. Đầu dò lí tưởng chia 0,1°, bỏ qua liên kết và hấp thụ.','Free electron initially at rest. Ideal detector with 0.1° divisions. Binding and absorption are neglected.'],
    fields:[field('wavelength','Bước sóng tới','Incident wavelength','pm',1,20,.5,5),bearing],
    columns:[col('angle','Góc thu','Detector angle','°'),col('shift','Độ dịch bước sóng','Wavelength shift','pm'),col('scattered','Năng lượng photon ra','Scattered photon energy','keV'),col('recoil','Năng lượng giật lùi','Recoil energy','keV')],
    values:(s,d)=>({shift:d.shift,scattered:d.scattered,recoil:d.recoil})
  },
  electron_bragg:{
    name:['Nhiễu xạ electron trên tinh thể','Electron diffraction in a crystal'],
    parts:[electronTube,['Tinh thể','Crystal'],['Đầu thu','Detector']],
    prompt:['Lắp ống điện tử, tinh thể và đầu thu. Đặt bậc nhiễu xạ rồi bật điện. Kéo đầu thu trên cung đến cực đại ứng với góc 2θ.','Fit the electron tube, crystal and detector. Select an order, energize the tube and sweep the receiver to the peak at 2θ.'],
    task:['Giữ khoảng cách mặt mạng và bậc cố định. Khảo sát góc nhiễu xạ theo điện áp rồi tìm một bậc không thể quan sát.','Hold spacing and order fixed. Measure diffraction angles versus voltage and find an inaccessible order.'],
    limit:['Động lượng tương đối tính và tinh thể lí tưởng có nhiều hướng mặt mạng. Vòng chia 0,1° thu trong ±0,2°.','Relativistic momentum, ideal crystallites with multiple orientations. Detector divisions of 0.1°, acceptance ±0.2°.'],
    fields:[field('voltage','Điện áp tăng tốc','Accelerating voltage','V',1000,20000,500,5000),field('spacing','Khoảng cách mặt mạng','Plane spacing','nm',.02,.5,.01,.1),field('order','Bậc','Order','',1,3,1,1),{...bearing,initial:75}],
    columns:[voltage,col('scattering','Góc lệch đo được','Measured deflection','°'),col('bragg','Góc Bragg tính','Calculated Bragg angle','°'),col('wavelength','Bước sóng','Wavelength','pm')],
    issue:(s,d)=>!d.allowed?['Bậc này có nλ > 2d. Giảm bậc hoặc tăng khoảng cách mặt mạng.','This order has nλ > 2d. Reduce order or increase spacing.']:tune(s.angle,d.scattering,.2,['Tăng góc đầu thu đến vệt sáng.','Increase the detector angle to the bright spot.'],['Giảm góc đầu thu đến vệt sáng.','Reduce the detector angle to the bright spot.']),
    values:(s,d)=>({scattering:s.angle,bragg:d.angle,wavelength:d.wavelength})
  },
  quantum_box:{
    name:['Giếng thế lượng tử','Quantum well'],
    parts:[['Bộ kích','Exciter'],['Vách giếng','Walls'],['Đầu quét','Scanner']],
    prompt:['Lắp bộ kích, hai vách và đầu quét. Chọn mức năng lượng rồi bật bộ kích. Kéo đầu quét để lấy mẫu mật độ xác suất.','Fit the exciter, walls and scanning head. Select an energy level, switch on and drag the head to sample probability density.'],
    task:['Quét từ vách trái sang vách phải. Đếm số nút bên trong giếng và đo xác suất tích lũy tại mỗi nút.','Scan between walls. Count the interior nodes and measure cumulative probability at each one.'],
    limit:['Electron trong giếng thế vuông vô hạn một chiều ở trạng thái riêng. Vạch quét chia 0,02 L. Đồ thị biểu diễn mật độ xác suất.','Stationary electron state in a one-dimensional infinite well. Probe pitch 0.02 L. The trace represents probability density.'],
    fields:[field('level','Mức năng lượng','Energy level','',1,5,1,2),field('length','Bề rộng giếng','Well width','nm',.5,3,.1,1),field('position','Vị trí x/L','Position x/L','',0,1,.02,.3)],
    columns:[col('position','Vị trí x/L','Position x/L'),col('density','Mật độ xác suất','Probability density','nm⁻¹'),col('energy','Năng lượng','Energy','eV'),col('cumulative','Xác suất tích lũy','Cumulative probability')],
    values:(s,d)=>({density:d.density,energy:d.energy,cumulative:d.cumulative})
  },
  radiation_pressure:{
    name:['Áp suất ánh sáng','Radiation pressure'],
    parts:[beam,['Tấm hứng','Target'],['Vi cân','Balance']],
    prompt:['Lắp nguồn sáng, tấm hứng và vi cân. Kéo cần để mặt tấm vuông góc với tia tới. Chỉnh 0 khi tắt đèn, sau đó chiếu sáng.','Fit the light source, target and microbalance. Drag the arm for normal incidence, tare with the lamp off, then illuminate.'],
    task:['So sánh lực khi thay tấm hấp thụ bằng gương cùng diện tích. Chỉnh 0 sau mỗi lần thay tấm.','Compare an absorber with a mirror of equal area. Tare again after each target change.'],
    limit:['Mặt phẳng không truyền sáng, chiếu vuông góc. Bỏ qua tái bức xạ nhiệt. Góc chia 1°, vi cân chia 0,001 µN.','Opaque surface, normal incidence. Thermal reradiation ignored. Angular pitch 1°, force resolution 0.001 µN.'],
    fields:[field('reflectivity','Hệ số phản xạ','Reflectivity','',0,1,.05,.5),field('area','Diện tích','Area','m²',.01,1,.01,.1),field('intensity','Cường độ','Intensity','W/m²',10,2000,10,1000),field('tilt','Góc lệch pháp tuyến','Normal offset','°',-45,45,1,20)],
    columns:[col('reflectivity','Hệ số phản xạ','Reflectivity'),col('force','Lực đo','Measured force','µN'),col('pressure','Áp suất','Pressure','µPa'),col('absorbed','Công suất hấp thụ','Absorbed power','W')],
    issue:s=>s.tilt!==0?['Đặt góc lệch về 0° để chiếu vuông góc.','Set the normal offset to 0°.']:!s.tared?['Tắt đèn rồi chỉnh 0 cho vi cân.','Switch off and tare the balance.']:null,
    values:(s,d)=>({force:Math.round(1000*d.force)/1000,pressure:d.pressure,absorbed:d.absorbed})
  }
};

export function quantumSignal(id,s) {
  // Use tenths of an eV for exact integer thresholds (e.g. 14.7 / 4.9).
  if(id==='franck_hertz'){
    const energy=Math.round(s.voltage*10),quantum=Math.round(s.excitation*10);
    return {collisions:Math.floor(energy/quantum),remaining:energy%quantum/10};
  }
  return evaluate(id,s);
}

export function cursorField(id,s) {
  const f=quantumBenches[id].fields.at(-1);
  if(id!=='debroglie')return f;
  return {...f,max:s.voltage<12?1500:s.voltage<100?400:150};
}
export function normalized(f,x) {
  return f.key==='slitNm'?Math.log(x/f.min)/Math.log(f.max/f.min):(x-f.min)/(f.max-f.min);
}
export function dialValue(f,fraction) {
  const raw=f.key==='slitNm'?f.min*(f.max/f.min)**fraction:f.min+(f.max-f.min)*fraction;
  return precise(Math.max(f.min,Math.min(f.max,Math.round((raw-f.min)/f.step)*f.step+f.min)));
}
export function traceData(id,s,p) {
  if(id==='debroglie')return .52+.36*Math.cos(2*Math.PI*p*cursorField(id,s).max/(quantumSignal(id,s).wavelength*1000));
  if(id==='quantum_box')return .08+.82*Math.sin(s.level*Math.PI*p)**2;
  return null;
}
export function markerPoint(id,s,d) {
  const k=cursorField(id,s);
  if(id==='hydrogen_lines')return d.allowed?normalized(k,d.wavelength):null;
  if(id==='photoelectric')return d.emitted?normalized(k,d.stopping):null;
  if(id==='franck_hertz')return normalized(k,d.remaining);
  if(id==='radiation_pressure')return .5;
  if(id==='electron_bragg')return d.allowed?normalized(k,d.scattering):null;
  return null;
}
const labels=['source','sample','receiver'];
const setup=['Chạm vào từng dụng cụ mờ hoặc dùng nút để lắp đủ ba bộ phận.','Tap the translucent instruments or use the buttons to fit all three parts.'];
const off=['Bật nguồn để bắt đầu đo.','Switch on to begin.'];
const ready=['Đầu đo sẵn sàng. Bấm đọc số.','Ready. Take a reading.'];
const done=['Đã đọc số. Ghi vào sổ tay để so sánh.','Reading ready. Record it in the notebook for comparison.'];
export function controlsFor(id) {
  const def=quantumBenches[id];
  const controls=labels.map((key,i)=>[key,def.parts[i]]);
  if(id==='radiation_pressure')controls.push(['tare',calibration]);
  return [...controls,['power',['Bật / tắt','Power']],['read',['Đọc số','Read']]];
}

function makePractice(id){
  const def=quantumBenches[id],pressure=id==='radiation_pressure';
  const columns=[...def.columns,...def.fields.filter(f=>!def.columns.some(c=>c.key===f.key)).map(({key,label,unit})=>({key,label,unit}))];
  const flags=[...labels,'power','read',...(pressure?['tared']:[])];
  const initial=()=>({...Object.fromEntries(flags.map(k=>[k,false])),...Object.fromEntries(def.fields.map(f=>[f.key,f.initial]))});
  const issue=s=>!installed(s)?setup:pressure&&def.issue(s)||(!s.power?off:def.issue?.(s,quantumSignal(id,s)));
  const valid=s=>plain(s)&&Object.keys(s).length===flags.length+def.fields.length&&flags.every(k=>typeof s[k]==='boolean')&&
    def.fields.every(f=>within(s[f.key],f))&&s[def.fields.at(-1).key]<=cursorField(id,s).max&&
    (!s.power||installed(s))&&(!pressure||!s.tared||installed(s)&&s.tilt===0)&&(!s.read||!issue(s));
  function apply(s,a) {
    if(!valid(s)||!plain(a))return {message:failure};
    const {type,value}=a;
    const next={...s,read:false};
    if(labels.includes(type)){
      next[type]=!s[type];next.power=false;
      if(pressure)next.tared=false;
    }else if(type==='power'){
      if(!installed(s))return {message:setup};
      next.power=!s.power;
    }else if(type==='tare'&&pressure){
      if(!installed(s)||s.power||s.tilt!==0)return {message:!installed(s)?setup:s.tilt?def.issue(s):['Tắt đèn trước khi chỉnh 0.','Switch off the lamp before taring.']};
      next.tared=true;
    }else if(type==='read'){
      const problem=issue(s);
      return problem?{message:problem}:{state:{...s,read:true},message:done};
    }else{
      const f=def.fields.find(item=>item.key===type);
      if(!f||!within(value,f)||type===def.fields.at(-1).key&&(!s.receiver||value>cursorField(id,s).max))return {message:failure};
      if(s[type]===value)return {state:s};
      next[type]=precise(value);
      if(id==='debroglie'&&type==='voltage')next.probePm=0;
      if(pressure&&type!=='intensity'){next.tared=false;next.power=false;}
    }
    return {state:next,message:issue(next)||ready};
  }
  function measure(s){
    if(!valid(s)||!s.read)return null;
    const row=def.values(s,quantumSignal(id,s));
    return Object.fromEntries(columns.map(({key})=>[key,precise(row[key]??s[key])]));
  }
  function mount(host,{getState,dispatch,t}){
    const controller=new AbortController(),options={signal:controller.signal};
    const actions=controlsFor(id).map(([key,copy])=>'<button type="button" data-quantum-action="'+key+'">'+t(copy)+'</button>').join('');
    const fields=def.fields.map(f=>'<label>'+t(f.label)+(f.unit?' ('+f.unit+')':'')+'<input type="number" data-quantum-setting="'+f.key+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'"><small>Δ '+f.step+' '+f.unit+'</small></label>').join('');
    const snap=['quantum_box','compton_scattering','radiation_pressure'].includes(id)?'':
      '<small>'+t(['Khi kéo gần vạch tín hiệu, đầu đo tự căn vào vạch. Nhập số để chỉnh tay.','Drag near the signal to snap to it. Enter a number for fine adjustment.'])+'</small>';
    host.innerHTML='<div data-quantum-stage><canvas width="630" height="250" aria-hidden="true"></canvas><div data-quantum-controls><output aria-live="polite"></output><div>'+actions+'</div><div>'+fields+'</div>'+snap+'</div></div>';
    const controls=host.querySelector('[data-quantum-controls]'),ctx=host.querySelector('canvas').getContext('2d');
    const status=controls.querySelector('output');
    function paint(s){
      const active=cursorField(id,s);
      for(const b of controls.querySelectorAll('button')){
        const k=b.dataset.quantumAction;
        b.setAttribute('aria-pressed',String(s[k==='tare'?'tared':k]));
      }
      for(const input of controls.querySelectorAll('input')){
        const k=input.dataset.quantumSetting;
        if(k===active.key){input.max=String(active.max);input.disabled=!s.receiver;}
        input.value=String(s[k]);
      }
      status.textContent=t(s.read?done:issue(s)||ready);
      if(ctx)drawDiagram(ctx,id,s,t);
    }
    controls.addEventListener('click',e=>{
      const key=e.target.closest('button')?.dataset.quantumAction;
      if(key)dispatch({type:key});
    },options);
    controls.addEventListener('change',e=>{
      const key=e.target.dataset.quantumSetting;
      if(key&&(!Number.isFinite(e.target.valueAsNumber)||!dispatch({type:key,value:e.target.valueAsNumber})))paint(getState());
    },options);
    paint(getState());
    return {id,paint,destroy(){controller.abort();}};
  }
  return {id,columns,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limit,initial,validate:valid,apply,measure,mount,
    validateReading(s,row){
      const expected=measure(s);
      return !!expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]);
    }};
}

function drawDiagram(ctx,id,s,t){
  const def=quantumBenches[id],f=cursorField(id,s),progress=normalized(f,s[f.key]);
  ctx.fillStyle='#132f42';ctx.fillRect(0,0,630,250);ctx.textAlign='center';ctx.font='600 21px system-ui';
  for(const [i,key] of labels.entries()){
    ctx.fillStyle=s[key]?'#66ead6':'#90aabc';ctx.fillText(t(def.parts[i]),105+210*i,32,200);
  }
  const line=(points,color,width=3)=>{
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  };
  const x=p=>40+550*p;
  if(f.key==='angle'){
    const at=p=>[315+145*Math.cos(p*Math.PI),201-145*Math.sin(p*Math.PI)];
    line(Array.from({length:121},(_,i)=>at(i/120)),'#678499');
    if(s.receiver)line([[315,201],at(progress)],'#ffca65',6);
    if(s.power){
      line([[38,201],[315,201]],'#66ead6');
      const hit=id==='compton_scattering'?progress:markerPoint(id,s,quantumSignal(id,s));
      if(hit!==null)line([[315,201],at(hit)],'#89fcff',2);
    }
  }else{
    line([[x(0),201],[x(1),201]],'#73909f');
    if(s.power){
      if(traceData(id,s,0)!==null)line(Array.from({length:301},(_,i)=>[x(i/300),201-152*traceData(id,s,i/300)]),'#78eeff');
      const pos=markerPoint(id,s,quantumSignal(id,s));
      if(pos!==null)line([[x(pos),65],[x(pos),201]],'#78eeff',7);
    }
    if(s.receiver)line([[x(progress),50],[x(progress),210]],'#ffca65',3);
  }
  ctx.fillStyle='#ffe2ab';ctx.fillText(t(f.label)+' · '+s[f.key]+' '+f.unit,315,236,570);
}
export const photoelectricPractice=makePractice('photoelectric');
export const debrogliePractice=makePractice('debroglie');
export const hydrogen_linesPractice=makePractice('hydrogen_lines');
export const franck_hertzPractice=makePractice('franck_hertz');
export const compton_scatteringPractice=makePractice('compton_scattering');
export const electron_braggPractice=makePractice('electron_bragg');
export const quantum_boxPractice=makePractice('quantum_box');
export const radiation_pressurePractice=makePractice('radiation_pressure');
