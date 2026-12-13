import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,step,value)=>({...col(key,vi,en,unit),min,max,step,value});
const period=col('period','Chu kì đo','Measured period','s');
const length=field('length','Chiều dài','Length','m',.2,3,.05,1);
const amplitude=field('amplitude','Góc thả','Release angle','°',5,120,5,60);
const pivot=field('pivot','Khoảng cách tới trọng tâm','Pivot offset from center of mass','m',.05,.60,.01,.25);
const torsion=field('torsion','Độ cứng xoắn','Torsional stiffness','N·m/rad',.02,1,.02,.2);
const inertia=field('inertia','Mômen quán tính','Moment of inertia','kg·m²',.01,.2,.01,.05);
const crossing1=col('first','Lần qua cổng cùng chiều thứ nhất','First same-direction crossing','s');
const crossing2=col('second','Lần qua cổng cùng chiều thứ hai','Second same-direction crossing','s');
const deg=Math.PI/180;
const smallAngle=8*deg;
const twistAngle=.3;
const definitions={
  large_pendulum:{
    name:['Con lắc đơn biên độ lớn','Large-amplitude simple pendulum'],
    prompt:['Móc quả nặng, gắn thước góc và đặt cổng quang ở vị trí thấp nhất. Kéo quả nặng hoặc chỉnh núm góc rồi đồng bộ cổng để đo.',
      'Hang the bob, fit the protractor, and mount the photogate at the bottom. Pull the bob or adjust the angle slider, then synchronize the gate.'],
    task:['Giữ chiều dài và đo ở 5°, 60° và 120°. So sánh thời gian đo với công thức gần đúng góc nhỏ.',
      'Keep the length fixed and measure at 5°, 60°, and 120°. Compare the measured period with the small-angle approximation.'],
    limitations:['Dây không giãn, quả nặng coi như chất điểm, bỏ qua cản. Mô hình dùng phương trình sin góc và tính chu kì từ tích phân elliptic.',
      'A massless inextensible link and point bob move without damping. The model uses the sine equation and evaluates the period through an elliptic integral.'],
    parts:{body:['Móc quả nặng','Hang the bob'],accessory:['Lắp thước góc','Fit the protractor'],gate:['Gắn cổng quang','Fit the photogate']},
    arm:['Đồng bộ cổng quang','Sync the photogate'],start:['Thả quả nặng','Release bob'],
    fields:[amplitude,length],primary:'amplitude',
    columns:[amplitude,period,length,col('smallPeriod','Chu kì góc nhỏ','Small-angle period','s'),
      col('deviation','Độ tăng chu kì','Period increase','%'),crossing1,crossing2],
  },
  physical_pendulum:{
    name:['Con lắc vật lí','Physical pendulum'],
    prompt:['Gắn thanh, chốt điểm treo và lắp cổng đọc. Dời chốt so với dấu trọng tâm, chỉnh chiều dài và gài thanh tới góc 8°.',
      'Fit the rod, pivot clamp, and readout gate. Move the clamp relative to the center mark, set the length, and latch the rod at 8°.'],
    task:['Giữ chiều dài, thử đặt chốt gần, vừa và xa trọng tâm. Tìm vùng có chu kì ngắn nhất.',
      'Keep the rod length fixed and try a pivot near, midway from, and far from the center of mass. Find where the period is shortest.'],
    limitations:['Thanh đồng chất và dao động góc nhỏ. Giá cứng có khối lượng bỏ qua cho phép đặt chốt ngoài phần thân thanh.',
      'A uniform rod undergoes small-angle motion. A rigid support of negligible mass allows the pivot to sit outside the rod.'],
    parts:{body:['Gắn thanh đồng chất','Fit uniform rod'],accessory:['Lắp chốt điểm treo','Fit pivot clamp'],gate:['Gắn cổng đọc','Fit readout gate']},
    arm:['Gài thanh ở 8°','Latch the rod at 8°'],start:['Thả thanh','Release rod'],
    fields:[pivot,length],primary:'pivot',
    columns:[pivot,period,length,col('equivalent','Chiều dài tương đương','Equivalent length','m'),
      col('frequency','Tần số','Frequency','Hz'),col('specificInertia','Mômen quán tính trên một đơn vị khối lượng','Moment of inertia per mass','m²'),crossing1,crossing2],
  },
  torsion_pendulum:{
    name:['Con lắc xoắn','Torsion pendulum'],
    prompt:['Lắp đĩa, gắn dây xoắn và đặt cảm biến ở vạch 0. Chỉnh hệ số xoắn, xoắn đĩa 0,3 rad rồi nhả.',
      'Fit the disk, torsion wire, and zero-angle sensor. Set the spring stiffness, twist the disk by 0.3 rad, and release.'],
    task:['Giữ độ cứng và đổi mômen quán tính để so sánh chu kì. Sau đó giữ quán tính và thử dây xoắn cứng hơn.',
      'Keep stiffness fixed and change inertia to compare periods. Then hold inertia constant and try a stiffer torsion wire.'],
    limitations:['Mômen hồi phục tỉ lệ với góc xoắn, bỏ ma sát. Biên độ 0,3 rad.',
      'Restoring torque is proportional to twist. Friction is ignored and the amplitude is 0.3 rad.'],
    parts:{body:['Đặt đĩa quán tính','Mount inertia disk'],accessory:['Gắn dây xoắn','Fit the torsion wire'],gate:['Gắn cảm biến góc','Fit the angle sensor']},
    arm:['Xoắn đĩa 0,3 rad','Twist disk by 0.3 rad'],start:['Nhả đĩa','Release disk'],
    fields:[torsion,inertia],primary:'torsion',
    columns:[torsion,period,inertia,col('energy','Cơ năng','Mechanical energy','J'),
      col('torque','Độ lớn mômen hồi phục cực đại','Peak restoring torque','N·m'),crossing1,crossing2],
  },
};
const running=['Đang dao động. Cổng cần hai lần qua cùng chiều.','Oscillating. The gate needs two crossings in the same direction.'];
const finished=['Đã chốt hai mốc qua cổng. Có thể ghi chu kì.','Both crossings are latched. The period is ready to record.'];
const invalid=['Thiết lập nằm ngoài thang đo.','This setting falls outside the measuring range.'];
const wrong=['Sai khớp lắp. Đưa dụng cụ đến dấu cùng màu.','Wrong mount. Move the instrument to the matching marker.'];
const available=['Có thể thả con lắc.','Ready to release.'];
export const pendulumBenchDuration=2150;

export function pendulumBenchValues(id,p){
  const data=evaluate(id,{...p,t:0});
  const first=data.period/4,second=5*data.period/4;
  const extra=id==='physical_pendulum'?{specificInertia:p.length**2/12+p.pivot**2}
    :id==='torsion_pendulum'?{torque:p.torsion*twistAngle}:{};
  return {...p,...data,...extra,first,second,period:second-first};
}

export function pendulumBenchPose(id,p,progress,armed=true,values=pendulumBenchValues(id,p)){
  const phase=Math.min(1,Math.max(0,progress));
  const time=phase*values.second;
  let angle=0;
  if(id==='large_pendulum'){
    angle=phase===1?0:evaluate(id,{...p,t:time}).theta;
  }else if(armed){
    angle=(id==='physical_pendulum'?smallAngle:twistAngle)*Math.cos(2*Math.PI*time/values.period);
  }
  return {time,angle:Math.abs(angle)<1e-12?0:angle,gates:time>=values.second?2:time>=values.first?1:0};
}

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const inRange=(value,{min,max,step})=>Number.isFinite(value)&&value>=min&&value<=max&&
  Math.abs((value-min)/step-Math.round((value-min)/step))<1e-7;
const round=n=>Number(n.toFixed(8))||0;

function makePractice(id){
  const def=definitions[id],parts=Object.keys(def.parts);
  const initial=()=>({params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(parts.map(key=>[key,false])),phase:'setup',armed:false});
  const needArm=[def.arm[0]+' trước khi thả.',def.arm[1]+' before release.'];
  const missing=s=>parts.find(key=>!s.fitted[key]);
  const guard=s=>def.parts[missing(s)]??(!s.armed?needArm:null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===def.fields.length&&
      def.fields.every(f=>inRange(s.params[f.key],f))&&plain(s.fitted)&&Object.keys(s.fitted).length===parts.length&&
      parts.every(key=>typeof s.fitted[key]==='boolean')&&typeof s.armed==='boolean'&&(!s.armed||!missing(s))&&
      ['setup','swinging','latched'].includes(s.phase)&&(s.phase==='setup'||!guard(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:invalid};
    const rebuild=patch=>({state:{...s,...patch}});
    if(s.phase==='swinging'){
      if(a.type==='finish'&&a.crossings===2)return {...rebuild({phase:'latched'}),message:finished};
      return {message:running};
    }
    if(a.type==='wrong'&&parts.includes(a.key))return {message:wrong};
    if(a.type==='fit'&&parts.includes(a.key)&&!s.fitted[a.key])
      return rebuild({fitted:{...s.fitted,[a.key]:true},phase:'setup'});
    if(a.type==='arm'){
      const part=missing(s);
      return part?{message:def.parts[part]}:rebuild({armed:true,phase:'setup'});
    }
    if(a.type==='set'){
      const f=def.fields.find(f=>f.key===a.key);
      if(f&&inRange(a.value,f))return rebuild({params:{...s.params,[a.key]:a.value},armed:false,phase:'setup'});
    }
    if(a.type==='start'){
      const issue=guard(s);
      return issue?{message:issue}:{...rebuild({phase:'swinging'}),message:running};
    }
    return {message:invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const values=pendulumBenchValues(id,s.params);
    return Object.fromEntries(def.columns.map(c=>[c.key,round(values[c.key])]));
  }

  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,controller=new win.AbortController(),opts={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:8});
    const button=([key,label])=>'<button type="button" data-pendulum-bench-action="'+key+'"'+
      (key==='start'?' class="practice-primary"':'')+'>'+t(label)+'</button>';
    const field=f=>'<label>'+t(f.label)+'<span><input type="number" min="'+f.min+'" max="'+f.max+'" step="'+
      f.step+'" data-pendulum-bench-field="'+f.key+'"> '+f.unit+'</span></label>';
    host.innerHTML='<section class="pendulum-bench" aria-label="'+t(def.name)+'"><div data-pendulum-bench-stage>'+
      '<svg viewBox="0 0 380 200" aria-hidden="true"><rect width="380" height="200" rx="11" fill="#dcedf0"/>'+
      '<path d="M58 166V37H313V166 M43 166H329" stroke="#496880" stroke-width="5" fill="none"/>'+
      '<line data-pendulum-bench-rod stroke="#4b7384" stroke-width="4"/>'+
      '<ellipse data-pendulum-bench-disk fill="#d4702e" rx="17" ry="17"/>'+
      '<line data-pendulum-bench-needle stroke="#21415b" stroke-width="4"/>'+
      '<circle cx="171" cy="45" r="6" fill="#22a396"/></svg></div>'+
      '<div class="pendulum-bench-controls">'+[...Object.entries(def.parts),['arm',def.arm],['start',def.start]].map(button).join('')+
      '</div><div class="pendulum-bench-fields">'+def.fields.map(field).join('')+
      '</div><div class="pendulum-bench-reading"><span data-pendulum-bench-reading></span><small>'+
      t(['Độ chia đồng hồ 3D 0,001 s','3D clock resolution 0.001 s'])+
      '</small></div><p role="status" data-pendulum-bench-status></p></section>';
    const q=selector=>host.querySelector(selector);
    const fields=[...host.querySelectorAll('[data-pendulum-bench-field]')],buttons=[...host.querySelectorAll('[data-pendulum-bench-action]')];
    const large=id==='large_pendulum',twist=id==='torsion_pendulum';
    const rod=q('[data-pendulum-bench-rod]'),disk=q('[data-pendulum-bench-disk]'),needle=q('[data-pendulum-bench-needle]');
    let frame=0,progress=0,values,last=null;
    const getPose=s=>pendulumBenchPose(id,s.params,progress,s.armed,values);
    function line(el,x1,y1,x2,y2){
      el.setAttribute('x1',x1);el.setAttribute('y1',y1);el.setAttribute('x2',x2);el.setAttribute('y2',y2);
    }
    function draw(s){
      const pose=getPose(s);
      const axis=171,top=45,dist=twist?77:46+18*(large?s.params.length:s.params.pivot);
      const x=twist?axis:axis+dist*Math.sin(pose.angle),y=twist?122:top+dist*Math.cos(pose.angle);
      line(rod,axis,top,x,y);
      disk.setAttribute('cx',x);disk.setAttribute('cy',y);
      disk.setAttribute('rx',twist?49:large?15:10);
      disk.setAttribute('ry',twist?17:large?15:22);
      disk.style.opacity=s.fitted.body?'1':'.23';
      line(needle,x,y,twist?x+46*Math.cos(pose.angle):x,twist?y+14*Math.sin(pose.angle):y);
      q('[data-pendulum-bench-reading]').textContent=(pose.gates===2?fmt.format(values.period)+' s':'— s')+
        ' · '+t(['Qua cổng','Crossings'])+' '+pose.gates+'/2';
    }
    function play(s){
      const start=labTime.performance.now(),reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=reduce?440:pendulumBenchDuration;
      const next=now=>{
        if(getState().phase!=='swinging'){frame=0;return;}
        const fraction=Math.min(1,(now-start)/duration);
        progress=reduce?(fraction<1?0:1):fraction;
        draw(s);
        if(fraction<1)frame=labTime.requestAnimationFrame(next);
        else{frame=0;dispatch({type:'finish',crossings:getPose(s).gates});}
      };
      frame=labTime.requestAnimationFrame(next);
    }
    function paint(s){
      if(last!==s.params){last=s.params;values=pendulumBenchValues(id,s.params);}
      const busy=s.phase==='swinging',row=measure(s);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const item of buttons)item.disabled=busy||Boolean(s.fitted[item.dataset.pendulumBenchAction]);
      for(const item of fields){
        item.disabled=busy;
        if(item.ownerDocument.activeElement!==item)item.value=s.params[item.dataset.pendulumBenchField];
      }
      q('[data-pendulum-bench-status]').textContent=t(busy?running:row?finished:guard(s)??available);
      if(!busy){progress=s.phase==='latched'?1:0;draw(s);}
      else if(!frame){progress=0;draw(s);play(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('[data-pendulum-bench-action]')?.dataset.pendulumBenchAction;
      if(key)dispatch(parts.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.pendulumBenchField;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,pose:()=>getPose(getState()),destroy(){
      controller.abort();
      if(frame)labTime.cancelAnimationFrame(frame);
    }};
  }
  return {id,...def,initial,validate,apply,mount,measure,validateReading(state,row){
    const values=measure(state);
    return Boolean(values&&plain(row)&&Object.keys(row).length===def.columns.length&&
      def.columns.every(({key})=>row[key]===values[key]));
  }};
}
export const large_pendulumPractice=makePractice('large_pendulum');
export const physical_pendulumPractice=makePractice('physical_pendulum');
export const torsion_pendulumPractice=makePractice('torsion_pendulum');
