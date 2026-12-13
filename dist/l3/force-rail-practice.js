import {evaluate} from '../models.js?v=74';

const c=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const f=(key,vi,en,unit,min,max,step,value)=>({...c(key,vi,en,unit),min,max,step,value});
const force=f('force','Lực đẩy','Applied force','N',0,150,.05,10);
const angle=f('angle','Góc đặt lực','Force angle','°',0,120,1,30);
const contact=f('contact','Thời gian đặt lực','Pulse duration','s',.01,10,.01,.8);
const hanging=f('hanging','Khối lượng treo','Hanging load mass','kg',.01,15,.01,1);
const mass=f('mass','Khối lượng xe','Cart mass','kg',.02,25,.01,1);
const distance=f('distance','Quãng đường','Travel distance','m',.02,25,.01,3);
const wait=f('seconds','Thời gian','Travel time','s',.05,50,.05,3);
const impulseForce=f('force','Lực dọc ray','Force along track','N',-100,100,.05,8);
const velocity=f('v0','Vận tốc đầu','Initial velocity','m/s',-10,10,.01,0);
const impulseMass=f('m','Khối lượng xe','Cart mass','kg',.05,15,.01,1);
const friction=f('friction','Hệ số ma sát','Friction coefficient','',0,.5,.01,.15);
const second=f('second','Khối lượng xe trước','Front cart mass','kg',.02,25,.01,2);
const strength=f('force','Độ lớn lực','Force magnitude','N',.1,150,.05,10);
const work=c('work','Công của lực','Work by applied force','J');
const impulse=c('impulse','Xung lượng lực','Force impulse','N·s');
const acceleration=c('acc','Gia tốc','Acceleration','m/s²');
const contactForce=c('contact','Lực tiếp xúc','Contact force','N');
const displacement=c('x','Độ dời dọc ray','Displacement along track','m');
const speed=c('v','Vận tốc khi chốt số','Velocity at capture','m/s');
const elapsed=c('elapsed','Thời điểm chốt số','Capture time','s');

const labs={
  work:{
    name:['Công của lực trên đường ray','Work done by a force'],
    parts:{cart:['Đặt xe tại vạch đầu','Stage cart at start'],drive:['Lắp tay kéo xoay','Fit rotary pull arm'],sensor:['Gắn cảm biến lực','Fit force sensor']},
    prompt:['Lắp xe, tay kéo và cảm biến. Xoay tay kéo để chọn góc. Căn cảm biến rồi cho động cơ đưa xe đi đúng quãng đường đã đặt.',
      'Install the cart, rotary arm, and force sensor. Set the force direction, zero the sensor, and use the drive to move the cart the specified distance.'],
    task:['Giữ độ lớn lực và quãng đường. Đo tại 0°, 90° và 120° để so sánh công dương, bằng không và âm.',
      'Keep the force magnitude and distance fixed. Compare positive, zero, and negative work at 0°, 90°, and 120°.'],
    limitations:['Động cơ giữ xe đi theo chiều dương của ray. Số đo là công của lực đặt lên xe. Ma sát và công của động cơ nằm ngoài phép đo.',
      'The drive keeps the cart moving forward. The meter records work by the applied force. Friction and work by the drive are outside this measurement.'],
    align:['Căn cảm biến lực','Zero force sensor'],go:['Chạy xe qua ray','Drive cart along track'],fields:[angle,strength,distance,wait],primary:'angle',metric:'work',
    meter:['Công','Work'],columns:[angle,work,strength,distance,wait,c('fx','Lực theo đường đi','Force along travel','N'),c('power','Công suất trung bình','Mean power','W')],
  },
  impulse:{
    name:['Xung lượng trên đường ray','Impulse on the track'],
    parts:{cart:['Đặt xe đo xung','Stage impulse cart'],drive:['Lắp bộ phát xung','Fit pulse actuator'],sensor:['Đặt cổng đo vận tốc','Fit speed gate']},
    prompt:['Lắp xe, bộ phát xung và cổng đo. Đặt lực dọc ray và thời gian xung. Đồng bộ cổng rồi kích xung để so sánh động lượng trước và sau.',
      'Stage the cart, pulse actuator, and speed gate. Set the signed force and pulse duration. Synchronize the gate, fire the pulse, and compare momentum before and after.'],
    task:['Giữ khoảng thời gian và đổi dấu lực. So sánh xung lượng với độ biến thiên động lượng.',
      'Hold pulse duration constant and reverse the force. Compare impulse with the change in momentum.'],
    limitations:['Lực dọc ray không đổi trong xung và bằng không sau xung. Ray nhẵn. Đọc động lượng ngay khi xung kết thúc.',
      'Force is constant during the pulse and zero afterward. The track is frictionless. Momentum is captured at the end of the pulse.'],
    align:['Đồng bộ cổng','Sync speed gate'],go:['Kích xung','Fire pulse'],fields:[impulseForce,contact,impulseMass,velocity],primary:'force',metric:'impulse',
    meter:['Xung lượng','Impulse'],columns:[impulseForce,impulse,contact,impulseMass,velocity,
      c('before','Động lượng trước xung','Momentum before','kg·m/s'),c('momentum','Động lượng sau xung','Momentum after','kg·m/s'),
      c('change','Độ biến thiên động lượng','Change in momentum','kg·m/s'),speed,displacement],
  },
  table_hanging:{
    name:['Xe nối vật treo qua ròng rọc','Cart connected to a hanging load'],
    parts:{cart:['Đặt xe lên bàn','Stage cart on track'],drive:['Treo quả tải','Hang the load'],sensor:['Lắp lực kế dây','Fit inline tension gauge']},
    prompt:['Đặt xe lên bàn, treo tải và lắp lực kế. Mắc dây qua ròng rọc, chỉnh tải hoặc ma sát rồi thả chốt.',
      'Stage the cart, hang the load, and fit the tension gauge. Thread the cord over the pulley, adjust the load or friction, and release the latch.'],
    task:['Giữ khối lượng xe và ma sát. Tìm tải nhỏ nhất làm xe chuyển động rồi so sánh lực căng ở hai phía của ngưỡng.',
      'Hold cart mass and friction constant. Find the minimum load that starts motion and compare tension on both sides of the threshold.'],
    limitations:['Dây và ròng rọc lí tưởng. Hệ số ma sát tĩnh và trượt được lấy bằng nhau. Chốt số sau 0,55 s.',
      'The cord and pulley are ideal. Static and kinetic friction coefficients are equal. Readings are captured after 0.55 s.'],
    align:['Mắc dây qua ròng rọc','Thread the pulley cord'],go:['Thả chốt','Release latch'],fields:[hanging,mass,friction],primary:'hanging',metric:'acc',
    meter:['Gia tốc','Acceleration'],columns:[hanging,acceleration,mass,friction,c('tension','Lực căng dây','Cord tension','N'),
      c('frictionForce','Lực ma sát','Friction force','N'),displacement,speed,elapsed],
  },
  contact_carts:{
    name:['Lực tiếp xúc giữa hai xe','Contact force between two carts'],
    parts:{cart:['Đặt xe cam phía sau','Stage rear cart'],drive:['Đặt xe xanh phía trước','Stage front cart'],sensor:['Lắp cảm biến giữa hai xe','Fit contact sensor']},
    prompt:['Lắp hai xe và cảm biến giữa chúng. Khép khe hở rồi đẩy xe cam. Đọc lực tiếp xúc và so sánh với lực đẩy cả hệ.',
      'Stage both carts and place the sensor between them. Close the gap, then push the orange cart. Compare the contact force with the applied force on the system.'],
    task:['Giữ lực đẩy và đổi khối lượng xe trước. Dự đoán lực cảm biến và gia tốc chung.',
      'Keep the applied force fixed and change the front cart mass. Predict the sensor reading and common acceleration.'],
    limitations:['Ray nhẵn, xe tiếp xúc và không biến dạng. Lực đẩy đặt lên xe sau. Bộ ghi chốt số sau 0,45 s.',
      'The ideal carts remain in rigid contact on a frictionless track. The force acts on the rear cart. Readings are captured after 0.45 s.'],
    align:['Khép khe hở','Close the gap'],go:['Đẩy xe cam','Push rear cart'],fields:[force,mass,second],primary:'force',metric:'contact',
    meter:['Lực tiếp xúc','Contact force'],columns:[force,contactForce,mass,second,acceleration,
      c('net','Hợp lực lên xe sau','Net force on rear cart','N'),displacement,speed,elapsed],
  },
};
const ready=['Có thể bắt đầu phép đo.','Ready to measure.'];
const invalid=['Thiết lập ngoài miền của bàn thí nghiệm.','The setting is outside the bench range.'];
const active=['Đang chạy. Chờ dụng cụ chốt số.','Trial running. Wait for the instrument to latch.'];
const done=['Đã chốt số. Có thể ghi.','The reading is ready to record.'];
const rest=['Lực ma sát cân bằng lực kéo. Xe đứng yên, gia tốc bằng 0.','Friction balances the pull. The cart remains at rest with zero acceleration.'];
const wrong=['Đặt dụng cụ vào đúng khớp lắp được đánh dấu.','Move the instrument to its marked mount.'];

export function forceRailValues(id,p){
  if(id==='impulse'){
    const m=evaluate(id,{...p,t:p.contact}),before=p.m*p.v0;
    return {...p,...m,before,change:m.momentum-before,elapsed:p.contact};
  }
  const sample=evaluate(id,p);
  if(id==='work')return {...p,...sample,x:p.distance,elapsed:p.seconds,v:p.distance/p.seconds};
  const elapsed=id==='table_hanging'?.55:.45;
  return {...p,...sample,x:.5*sample.acc*elapsed**2,v:sample.acc*elapsed,elapsed};
}

export function forceRailPose(id,p,progress,sample=forceRailValues(id,p)){
  const n=Math.min(1,Math.max(0,progress)),t=n*sample.elapsed;
  if(id==='work')return {x:p.distance*n,force:sample.fx,t};
  if(id==='impulse'){
    const fast=p.v0+p.force*t/p.m;
    return {x:p.v0*t+.5*p.force/p.m*t*t,v:fast,force:n<1?p.force:0,t};
  }
  return {x:.5*sample.acc*t*t,v:sample.acc*t,force:sample.contact??sample.tension,t};
}

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const range=(value,f)=>Number.isFinite(value)&&value>=f.min&&value<=f.max&&
  Math.abs((value-f.min)/f.step-Math.round((value-f.min)/f.step))<1e-7;
const round=n=>Number(n.toFixed(8))||0;

function practiceFor(id){
  const def=labs[id],parts=Object.keys(def.parts),hanging=id==='table_hanging';
  const initial=()=>({params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(parts.map(role=>[role,false])),armed:false,phase:'setup'});
  const missing=s=>parts.find(role=>!s.fitted[role]);
  const before=[def.align[0]+' trước khi chạy.',def.align[1]+' before running.'];
  const issue=s=>def.parts[missing(s)]??(!s.armed?before:null);
  const completion=s=>hanging&&Math.abs(forceRailValues(id,s.params).acc)<1e-11?rest:done;
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===def.fields.length&&
      def.fields.every(f=>range(s.params[f.key],f))&&plain(s.fitted)&&Object.keys(s.fitted).length===parts.length&&
      parts.every(key=>typeof s.fitted[key]==='boolean')&&typeof s.armed==='boolean'&&(!s.armed||!missing(s))&&
      ['setup','running','latched'].includes(s.phase)&&(s.phase==='setup'||!issue(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:invalid};
    const update=patch=>({state:{...s,...patch}});
    if(s.phase==='running'){
      if(a.type==='finish'&&a.elapsed===forceRailValues(id,s.params).elapsed)
        return {...update({phase:'latched'}),message:completion(s)};
      return {message:active};
    }
    if(a.type==='wrong'&&parts.includes(a.key))return {message:wrong};
    if(a.type==='fit'&&parts.includes(a.key)&&!s.fitted[a.key])
      return update({fitted:{...s.fitted,[a.key]:true},phase:'setup'});
    if(a.type==='arm'){
      const part=missing(s);
      return part?{message:def.parts[part]}:update({armed:true,phase:'setup'});
    }
    if(a.type==='set'){
      const field=def.fields.find(f=>f.key===a.key);
      if(field&&range(a.value,field))return update({params:{...s.params,[a.key]:a.value},armed:false,phase:'setup'});
    }
    if(a.type==='start'){
      const message=issue(s);
      return message?{message}:{...update({phase:'running'}),message:active};
    }
    return {message:invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const v=forceRailValues(id,s.params);
    return Object.fromEntries(def.columns.map(c=>[c.key,round(v[c.key])]));
  }

  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,controller=new win.AbortController(),opt={signal:controller.signal};
    const metric=def.columns.find(c=>c.key===def.metric);
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const button=([key,copy])=>'<button type="button" data-force-rail-action="'+key+'"'+
      (key==='start'?' class="practice-primary"':'')+'>'+t(copy)+'</button>';
    const field=f=>'<label>'+t(f.label)+'<span><input type="number" min="'+f.min+'" max="'+f.max+'" step="'+
      f.step+'" data-force-rail-field="'+f.key+'"> '+f.unit+'</span></label>';
    host.innerHTML='<section class="force-rail" aria-label="'+t(def.name)+'"><div data-force-rail-stage>'+
      '<svg viewBox="0 0 390 191" aria-hidden="true"><rect width="390" height="191" rx="10" fill="#d9edf2"/>'+
      '<path d="M27 123H330 M27 130H330" fill="none" stroke="#4a7890" stroke-width="5"/>'+
      '<path data-rail-wire stroke="#315a70" stroke-width="2" fill="none"/>'+
      '<g data-rail-live></g></svg></div>'+
      '<div class="force-rail-actions">'+[...Object.entries(def.parts),['arm',def.align],['start',def.go]].map(button).join('')+
      '</div><div class="force-rail-fields">'+def.fields.map(field).join('')+'</div>'+
      '<div class="force-rail-reading"><span data-force-rail-value></span><small>'+
      t(['Độ chia màn hình 3D 0,001','3D display resolution 0.001'])+' '+metric.unit+
      '</small></div><p data-force-rail-status role="status"></p></section>';
    const q=s=>host.querySelector(s);
    const fields=[...host.querySelectorAll('[data-force-rail-field]')],buttons=[...host.querySelectorAll('[data-force-rail-action]')];
    let frame=0,n=0,last,values;
    const pose=s=>forceRailPose(id,s.params,n,values);
    const rect=(x,y,w,h,ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+ink+'"/>';
    function draw(s){
      const location=pose(s),direction=id==='impulse'?1.4:1;
      const start=id==='impulse'?166:49;
      const scale=90/Math.max(1,Math.abs(values.x),id==='impulse'?Math.abs(s.params.v0*s.params.contact):0);
      const cart=start+direction*scale*location.x;
      const wire=q('[data-rail-wire]');
      const rear=rect(cart,100,31,20,s.fitted.cart?'#cf6f36':'#c6c0bc');
      const body=q('[data-rail-live]');
      wire.setAttribute('d','');
      body.innerHTML=rear;
      if(hanging&&s.fitted.drive){
        const y=105+Math.min(41,scale*location.x/2);
        if(s.armed)wire.setAttribute('d','M'+(cart+31)+' 109H323V'+y);
        body.innerHTML+='<circle cx="323" cy="109" r="8" fill="#254853"/>'+rect(315,y,16,17,'#277f80');
      }else if(id==='contact_carts'&&s.fitted.drive){
        const x=cart+(s.armed?35:59);
        body.innerHTML+=rect(x,100,31,20,'#287ab0');
        if(s.fitted.sensor)body.innerHTML+=rect(x-5,106,5,8,'#188980');
      }else if(id==='work'&&s.fitted.drive){
        const a=s.params.angle*Math.PI/180;
        wire.setAttribute('d','M'+(cart+15)+' 98 l'+(50*Math.cos(a))+' '+(-50*Math.sin(a)));
      }else if(id==='impulse'&&s.fitted.drive){
        const color=location.force<0?'#c54d51':'#278579';
        body.innerHTML+=rect(cart+5,82,19,10,color);
      }
    }
    function play(s){
      const started=labTime.performance.now(),reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=reduce?410:1730;
      const step=now=>{
        if(getState().phase!=='running'){frame=0;return;}
        const ratio=Math.min(1,(now-started)/duration);
        n=reduce&&ratio<1?0:ratio;
        draw(s);
        if(ratio<1)frame=labTime.requestAnimationFrame(step);
        else{frame=0;dispatch({type:'finish',elapsed:values.elapsed});}
      };
      frame=labTime.requestAnimationFrame(step);
    }
    function paint(s){
      if(last!==s.params){last=s.params;values=forceRailValues(id,s.params);}
      const busy=s.phase==='running',row=measure(s);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const button of buttons)button.disabled=busy||Boolean(s.fitted[button.dataset.forceRailAction]);
      for(const input of fields){
        input.disabled=busy;
        if(input.ownerDocument.activeElement!==input)input.value=s.params[input.dataset.forceRailField];
      }
      q('[data-force-rail-value]').textContent=(row?fmt.format(row[def.metric]):'—')+' '+metric.unit;
      q('[data-force-rail-status]').textContent=t(busy?active:row?completion(s):issue(s)??ready);
      if(!busy){n=s.phase==='latched'?1:0;draw(s);}
      else if(!frame){n=0;draw(s);play(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.forceRailAction;
      if(key)dispatch(parts.includes(key)?{type:'fit',key}:{type:key});
    },opt);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.forceRailField;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opt);
    paint(getState());
    return {paint,pose:()=>pose(getState()),destroy(){
      controller.abort();
      if(frame)labTime.cancelAnimationFrame(frame);
    }};
  }
  return {id,...def,initial,validate,apply,measure,mount,validateReading(state,row){
    const values=measure(state);
    return Boolean(values&&plain(row)&&Object.keys(row).length===def.columns.length&&def.columns.every(c=>row[c.key]===values[c.key]));
  }};
}
export const workPractice=practiceFor('work');
export const impulsePractice=practiceFor('impulse');
export const table_hangingPractice=practiceFor('table_hanging');
export const contact_cartsPractice=practiceFor('contact_carts');
