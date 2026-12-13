import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,step,value)=>({...col(key,vi,en,unit),min,max,step,value});
const angle=field('angle','Góc từ cận điểm','Angle from periapsis','°',0,360,5,60);
const eccentricity=field('eccentricity','Độ lệch tâm','Eccentricity','',0,.7,.02,.3);
const axis=field('axis','Bán trục lớn','Semimajor axis','km',8000,30000,500,12000);
const ratio=field('massRatio','Tỉ số khối lượng M₂/M₁','Mass ratio M₂/M₁','',.1,2,.05,.5);
const separation=field('separation','Khoảng cách hai tâm','Separation','10⁸ m',.5,5,.1,2);
const target=field('target','Bán kính đích','Destination radius','km',8000,42000,500,14000);
const start=field('start','Bán kính đầu','Initial radius','km',6500,7500,100,7000);
const distance=field('distance','Khoảng cách tới nguồn triều','Distance to tidal source','10⁸ m',2,10,.01,3.84);
const halfSize=field('halfSize','Nửa chiều dài thanh dò','Probe baseline half-length','10⁶ m',1,10,.001,6.371);
const speed=col('speed','Tốc độ vệ tinh','Satellite speed','km/s');
const period=col('period','Chu kì chung','Common orbital period','h');
const transfer=col('transferTime','Thời gian chuyển','Transfer time','h');
const near=col('near','Gia tốc tương đối đầu gần','Near probe relative acceleration','µm/s²');
const definitions={
  elliptic_orbit:{
    name:['Vệ tinh trên quỹ đạo elip','Satellite on an elliptic orbit'],
    parts:{host:['Lắp Trái Đất','Mount Earth'],body:['Đặt vệ tinh tại cận điểm','Stage satellite at periapsis'],probe:['Đặt cổng theo dõi','Fit tracking gate']},
    prompt:['Lắp Trái Đất và vệ tinh. Đổi vị trí cổng quanh đường quỹ đạo rồi căn cổng. Phóng từ cận điểm để đo khi vệ tinh đến đúng góc.',
      'Fit Earth and the satellite. Reposition and align the gate on the orbital path. Launch from periapsis and measure when the satellite reaches the gate.'],
    task:['Giữ bán trục và độ lệch tâm. Đo tại cận điểm và viễn điểm rồi kiểm tra tốc độ quét diện tích.',
      'Keep the semimajor axis and eccentricity fixed. Compare periapsis and apoapsis speeds and the area swept per second.'],
    limitations:['Bỏ qua khối lượng vệ tinh, lực cản và nhiễu loạn. Cận điểm phải cách tâm Trái Đất ít nhất 6.371 km.',
      'Satellite mass, drag and perturbations are neglected. Periapsis must be at least 6,371 km from Earth’s center.'],
    align:['Căn cổng theo dõi','Align tracking gate'],go:['Phóng vệ tinh','Launch satellite'],
    fields:[angle,eccentricity,axis],primary:'angle',metric:'speed',columns:[angle,speed,eccentricity,axis,
      col('radius','Khoảng cách đến tâm','Distance to Earth’s center','km'),col('pericenter','Khoảng cách cận điểm','Periapsis distance','km'),
      col('areaRate','Tốc độ quét diện tích','Areal velocity','km²/s'),col('arrival','Thời gian từ cận điểm','Time since periapsis','h')],
  },
  binary_orbit:{
    name:['Hai thiên thể quanh khối tâm','Two bodies around their barycenter'],
    parts:{host:['Đặt thiên thể 1','Mount body 1'],body:['Đặt thiên thể 2','Mount body 2'],probe:['Lắp trục khối tâm','Fit barycenter axle']},
    prompt:['Lắp hai thiên thể và trục. Đổi tỉ số khối lượng để thấy trục khối tâm chia lại hai bán kính. Căn vạch rồi theo dõi hai vật quay đủ một vòng.',
      'Fit both bodies and the axle. Change the mass ratio to change the two radii around the barycenter. Align the index and track one complete revolution.'],
    task:['Giữ khoảng cách hai tâm, đo ở ba tỉ số khối lượng. Tìm vật gần khối tâm hơn và so sánh chu kì.',
      'Hold the separation fixed and measure three mass ratios. Identify the body closer to the barycenter and compare periods.'],
    limitations:['Hai chất điểm quay tròn, thiên thể 1 có khối lượng Trái Đất. Kích thước quả cầu trong hình chỉ để phân biệt hai vật.',
      'Two point masses on circular orbits. Body 1 has Earth’s mass. The displayed sphere sizes help distinguish the bodies.'],
    align:['Căn mốc khối tâm','Align barycenter marker'],go:['Cho hai vật quay','Start the two-body orbit'],
    fields:[ratio,separation],primary:'massRatio',metric:'period',columns:[ratio,period,separation,
      col('r1','Bán kính quỹ đạo vật 1','Orbital radius of body 1','10⁸ m'),col('r2','Bán kính quỹ đạo vật 2','Orbital radius of body 2','10⁸ m')],
  },
  hohmann:{
    name:['Chuyển quỹ đạo Hohmann','Hohmann transfer'],
    parts:{host:['Lắp Trái Đất','Mount Earth'],body:['Đặt vệ tinh ở quỹ đạo đầu','Stage satellite in initial orbit'],probe:['Lắp cổng ở quỹ đạo đích','Fit destination orbit gate']},
    prompt:['Đặt vệ tinh ở vòng trong và chỉnh vòng đích. Căn cổng, bấm xung 1 và chờ vệ tinh tới viễn điểm. Bấm xung 2 để vào quỹ đạo tròn đích.',
      'Stage the satellite on the inner ring and set the destination. Align the gate, fire burn 1, and wait for apoapsis. Fire burn 2 to circularize.'],
    task:['Giữ bán kính đầu và chọn ba bán kính đích. So sánh độ tăng vận tốc ở hai xung và thời gian bay.',
      'Keep the initial radius fixed and choose three destination radii. Compare the two velocity changes and time of flight.'],
    limitations:['Hai quỹ đạo tròn đồng phẳng. Xung tức thời và tiếp tuyến theo chiều bay. Bỏ qua lực cản và chỉ khảo sát chuyển lên cao.',
      'Two coplanar circular orbits. Burns are instantaneous, prograde, and tangent to the orbit. Drag is neglected and only outward transfers are modeled.'],
    align:['Căn cổng đích','Align destination gate'],go:['Bật xung 1','Fire burn 1'],
    fields:[target,start],primary:'target',metric:'transferTime',columns:[target,transfer,start,col('deltaV','Tổng độ tăng vận tốc','Total velocity change','km/s'),
      col('firstBurn','Độ tăng vận tốc xung 1','First velocity change','km/s'),col('secondBurn','Độ tăng vận tốc xung 2','Second velocity change','km/s')],
  },
  tidal_gradient:{
    name:['Chênh lệch hấp dẫn và thủy triều','Differential gravity and tides'],
    parts:{host:['Đặt thiên thể gây triều','Mount tidal source'],body:['Gắn thanh ba đầu dò','Fit three-probe beam'],probe:['Lắp bộ đo vi sai','Mount differential meter']},
    prompt:['Đặt nguồn triều và thanh đầu dò. Chỉnh khoảng cách, lấy đầu dò giữa làm mốc rồi đọc chênh lệch ở đầu gần và đầu xa.',
      'Fit the tidal source and probe beam. Set the distance and use the center probe as the reference before comparing the near and far probes.'],
    task:['Giữ kích thước vật và tăng khoảng cách nguồn. Kiểm tra dấu của hai đầu dò và đối chiếu với gần đúng tỉ lệ nghịch với lập phương khoảng cách.',
      'Keep the body size fixed and move the source farther away. Compare the probe signs and the inverse-cube approximation.'],
    limitations:['Cả ba đầu dò chịu lực hấp dẫn về phía Mặt Trăng mô hình. Đồng hồ trừ gia tốc tại tâm thanh và hiển thị theo trục dương hướng về nguồn.',
      'All three probes are attracted toward the model Moon. The meter subtracts the center acceleration and reports positive toward the source.'],
    align:['Lấy mốc đầu dò giữa','Zero to center probe'],go:['Đo chênh lệch','Read acceleration difference'],
    fields:[distance,halfSize],primary:'distance',metric:'near',columns:[distance,near,halfSize,
      col('far','Gia tốc tương đối đầu xa','Far probe relative acceleration','µm/s²'),
      col('linear','Độ lớn gần đúng','Linear approximation magnitude','µm/s²'),col('center','Gia tốc tại tâm','Center acceleration','µm/s²')],
  },
};
const twoPi=2*Math.PI,radians=Math.PI/180;
const u=6.67430e-11*5.972e24,moon=6.67430e-11*7.342e22;
const earth=['Quỹ đạo đi vào Trái Đất. Tăng bán trục lớn hoặc giảm độ lệch tâm.','The orbit enters Earth. Increase the semimajor axis or reduce eccentricity.'];
const mismatch=['Sai vị trí lắp. Đưa dụng cụ đến dấu khớp.','Wrong mount. Move the instrument to its marked slot.'];
const busy=['Đang quan sát. Chờ dụng cụ chốt số.','Observation in progress. Wait for the instrument to latch.'];
const done=['Đã chốt số đo.','The reading is ready to record.'];
const ready=['Có thể bắt đầu quan sát.','Ready to observe.'];
const burnTwo=['Bật xung 2','Fire burn 2'];
const waitBurn=['Đã đến viễn điểm. Bật xung 2 để vào quỹ đạo đích.','At apoapsis. Fire burn 2 to enter the destination orbit.'];
const earlyBurn=['Chỉ bật xung 2 khi vệ tinh đến viễn điểm.','Fire burn 2 only after the satellite reaches apoapsis.'];
const bad=['Thiết lập nằm ngoài thang đo.','The setting is outside the allowed range.'];
const animationTime=1900;
function meanAt(angle,e){
  if(angle===360)return twoPi;
  const phi=angle*radians;
  const wrapped=Math.atan2(Math.sqrt(1-e*e)*Math.sin(phi),e+Math.cos(phi));
  const eccentric=wrapped<0?wrapped+twoPi:wrapped;
  return eccentric-e*Math.sin(eccentric);
}
function ellipse(mean,e,a){
  let E=mean;
  for(let i=0;i<9;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
  return [a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E)];
}

export function orbitalSurveyValues(id,p){
  const v=evaluate(id,p);
  if(id==='elliptic_orbit'){
    return {...p,...v,arrival:meanAt(p.angle,p.eccentricity)*Math.sqrt((p.axis*1000)**3/u)/3600};
  }
  if(id==='hohmann')return {...p,...v,secondBurn:v.deltaV-v.firstBurn};
  if(id==='tidal_gradient')return {...p,...v,center:moon/(p.distance*1e8)**2*1e6};
  return {...p,...v};
}
export function orbitalSurveyPose(id,p,progress,phase='setup',values=orbitalSurveyValues(id,p)){
  const n=Math.min(1,Math.max(0,progress));
  if(id==='elliptic_orbit'){
    const theta=p.angle*radians, radial=p.axis*(1-p.eccentricity**2)/(1+p.eccentricity*Math.cos(theta));
    return {body:ellipse(meanAt(p.angle,p.eccentricity)*n,p.eccentricity,p.axis),
      probe:[radial*Math.cos(theta),radial*Math.sin(theta)],elapsed:n*values.arrival};
  }
  if(id==='binary_orbit'){
    const x=Math.cos(twoPi*n),z=Math.sin(twoPi*n);
    return {host:[-values.r1*x,-values.r1*z],body:[values.r2*x,values.r2*z],elapsed:n*values.period};
  }
  if(id==='hohmann'){
    const total=p.start+p.target;
    return {body:ellipse(Math.PI*n,(p.target-p.start)/total,total/2),elapsed:n*values.transferTime,circular:phase==='latched'};
  }
  return {center:0,near:p.halfSize,far:-p.halfSize,source:p.distance*100,signal:n};
}

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const inRange=(value,f)=>Number.isFinite(value)&&value>=f.min&&value<=f.max&&
  Math.abs((value-f.min)/f.step-Math.round((value-f.min)/f.step))<1e-7;
const round=value=>Number(value.toFixed(8))||0;
function makePractice(id){
  const def=definitions[id],keys=Object.keys(def.parts),transfer=id==='hohmann',elliptic=id==='elliptic_orbit';
  const initial=()=>({params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(keys.map(key=>[key,false])),armed:false,phase:'setup'});
  const missing=s=>keys.find(key=>!s.fitted[key]);
  const crash=s=>elliptic&&!orbitalSurveyValues(id,s.params).domainValid;
  const armHint=[def.align[0]+' trước khi bắt đầu.',def.align[1]+' before starting.'];
  const issue=s=>def.parts[missing(s)]??(crash(s)?earth:!s.armed?armHint:null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===def.fields.length&&
      def.fields.every(field=>inRange(s.params[field.key],field))&&plain(s.fitted)&&Object.keys(s.fitted).length===keys.length&&
      keys.every(key=>typeof s.fitted[key]==='boolean')&&typeof s.armed==='boolean'&&(!s.armed||!missing(s)&&!crash(s))&&
      ['setup','running','latched',...(transfer?['arrival']:[])].includes(s.phase)&&(s.phase==='setup'||!issue(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:bad};
    const change=patch=>({state:{...s,...patch}});
    if(a.type==='second'){
      return transfer&&s.phase==='arrival'?{...change({phase:'latched'}),message:done}:{message:earlyBurn};
    }
    if(s.phase==='running'){
      if(a.type==='complete'&&a.full===true)return {...change({phase:transfer?'arrival':'latched'}),message:transfer?waitBurn:done};
      return {message:busy};
    }
    if(s.phase==='arrival'&&a.type!=='set')return {message:waitBurn};
    if(a.type==='wrong'&&keys.includes(a.key))return {message:mismatch};
    if(a.type==='fit'&&keys.includes(a.key)&&!s.fitted[a.key])
      return change({fitted:{...s.fitted,[a.key]:true},phase:'setup'});
    if(a.type==='set'){
      const f=def.fields.find(f=>f.key===a.key);
      if(f&&inRange(a.value,f))return change({params:{...s.params,[a.key]:a.value},armed:false,phase:'setup'});
    }
    if(a.type==='arm'){
      const p=def.parts[missing(s)]??(crash(s)?earth:null);
      return p?{message:p}:change({armed:true,phase:'setup'});
    }
    if(a.type==='start'){
      const problem=issue(s);
      return problem?{message:problem}:{...change({phase:'running'}),message:busy};
    }
    return {message:bad};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const values=orbitalSurveyValues(id,s.params);
    return Object.fromEntries(def.columns.map(c=>[c.key,round(values[c.key])]));
  }
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,controller=new win.AbortController(),opts={signal:controller.signal};
    const metric=def.columns.find(c=>c.key===def.metric);
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const button=([key,copy])=>'<button type="button" data-orbital-action="'+key+'"'+
      (key==='start'?' class="practice-primary"':'')+'>'+t(copy)+'</button>';
    const field=f=>'<label>'+t(f.label)+'<span><input type="number" min="'+f.min+'" max="'+f.max+'" step="'+
      f.step+'" data-orbital-field="'+f.key+'"> '+f.unit+'</span></label>';
    const actions=[...Object.entries(def.parts),['arm',def.align],['start',def.go],...(transfer?[['second',burnTwo]]:[])];
    host.innerHTML='<section class="orbital-survey" aria-label="'+t(def.name)+'"><div data-orbital-survey-stage>'+
      '<svg viewBox="0 0 388 205" aria-hidden="true"><rect width="388" height="205" rx="11" fill="#dcedf0"/>'+
      '<path data-orbital-path fill="none" stroke="#397690" stroke-width="2"/><g data-orbital-draw></g></svg></div>'+
      '<div class="orbital-survey-controls">'+actions.map(button).join('')+'</div>'+
      '<div class="orbital-survey-fields">'+def.fields.map(field).join('')+'</div>'+
      '<div class="orbital-survey-reading"><span data-orbital-reading></span><small>'+
      t(['Độ chia màn hình 3D 0,001','3D display resolution 0.001'])+' '+metric.unit+
      '</small></div><p role="status" data-orbital-status></p></section>';
    const q=s=>host.querySelector(s);
    const buttons=[...host.querySelectorAll('[data-orbital-action]')],fields=[...host.querySelectorAll('[data-orbital-field]')];
    let handle=0,n=0,last,values;
    const current=s=>orbitalSurveyPose(id,s.params,n,s.phase,values);
    function circle(x,y,r,color){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';}
    function draw(s){
      const p=s.params,pose=current(s),blue=s.fitted.host?'#2b75a1':'#a9bcc8',orange=s.fitted.body?'#cf7635':'#cbbeb6';
      const trace=q('[data-orbital-path]'),body=q('[data-orbital-draw]');
      if(id==='tidal_gradient'){
        const center=105,half=26+3.8*p.halfSize;
        const source=195+(p.distance-2)*16;
        trace.setAttribute('d','M'+(center-half)+' 101H'+(center+half)+' M'+center+' 87V116');
        body.innerHTML=circle(source,103,22,blue)+[-1,0,1].map(i=>circle(center+i*half,101,7,orange)).join('');
      }else if(id==='binary_orbit'){
        const fit=68/Math.max(values.r1,values.r2);
        trace.setAttribute('d',[values.r1,values.r2].map(r=>{
          const px=r*fit;
          return 'M'+(150+px)+' 103a'+px+' '+px+' 0 1 0 '+(-2*px)+' 0a'+px+' '+px+' 0 1 0 '+(2*px)+' 0';
        }).join(' '));
        body.innerHTML=circle(150,103,4,'#295d5a')+circle(150+fit*pose.host[0],103+fit*pose.host[1],13,blue)+
          circle(150+fit*pose.body[0],103+fit*pose.body[1],11,orange);
      }else{
        const a=elliptic?p.axis:(p.start+p.target)/2,e=elliptic?p.eccentricity:(p.target-p.start)/(p.target+p.start);
        const scale=70/(a*(1+e)),focus=155,eccentric=focus-a*e*scale;
        const ry=a*Math.sqrt(1-e*e)*scale,rx=a*scale;
        trace.setAttribute('d','M'+(eccentric+rx)+' 103a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0a'+rx+' '+ry+' 0 1 0 '+(2*rx)+' 0');
        trace.setAttribute('stroke',crash(s)?'#b8443b':'#397690');
        body.innerHTML=circle(focus,103,17,blue)+circle(focus+scale*pose.body[0],103+scale*pose.body[1],7,orange);
      }
    }
    function play(s){
      const at=labTime.performance.now(),reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const length=reduce?420:animationTime;
      const next=now=>{
        if(getState().phase!=='running'){handle=0;return;}
        const fraction=Math.min(1,(now-at)/length);
        n=reduce&&fraction<1?0:fraction;
        draw(s);
        if(fraction<1)handle=labTime.requestAnimationFrame(next);
        else{handle=0;dispatch({type:'complete',full:true});}
      };
      handle=labTime.requestAnimationFrame(next);
    }
    function paint(s){
      if(last!==s.params){last=s.params;values=orbitalSurveyValues(id,s.params);}
      const active=s.phase==='running',row=measure(s);
      if(!active&&handle){labTime.cancelAnimationFrame(handle);handle=0;}
      for(const item of buttons){
        const action=item.dataset.orbitalAction;
        item.disabled=action==='second'?false:active||Boolean(s.fitted[action]);
      }
      for(const item of fields){
        item.disabled=active;
        if(item.ownerDocument.activeElement!==item)item.value=s.params[item.dataset.orbitalField];
      }
      q('[data-orbital-reading]').textContent=(row?fmt.format(row[def.metric]):'—')+' '+metric.unit;
      q('[data-orbital-status]').textContent=t(active?busy:row?done:s.phase==='arrival'?waitBurn:issue(s)??ready);
      if(!active){n=s.phase==='setup'?0:1;draw(s);}
      else if(!handle){n=0;draw(s);play(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('[data-orbital-action]')?.dataset.orbitalAction;
      if(key)dispatch(keys.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.orbitalField;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,pose:()=>current(getState()),destroy(){
      controller.abort();
      if(handle)labTime.cancelAnimationFrame(handle);
    }};
  }
  return {id,...def,burnTwo,initial,validate,apply,measure,mount,validateReading(state,row){
    const values=measure(state);
    return Boolean(values&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(c=>row[c.key]===values[c.key]));
  }};
}
export const elliptic_orbitPractice=makePractice('elliptic_orbit');
export const binary_orbitPractice=makePractice('binary_orbit');
export const hohmannPractice=makePractice('hohmann');
export const tidal_gradientPractice=makePractice('tidal_gradient');
